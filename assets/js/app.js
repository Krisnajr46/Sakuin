(function (global) {
  "use strict";

  const CATEGORIES = {
    pengeluaran: [
      "Makan & Minum",
      "Kos & Utilitas",
      "Kuliah & Print",
      "Transportasi",
      "Kuota & Langganan",
      "Hiburan",
      "Lainnya"
    ],
    pemasukan: [
      "Kiriman / Uang Saku",
      "Beasiswa",
      "Freelance / Kerja Paruh Waktu",
      "Lainnya"
    ]
  };

  const ALL_CATEGORIES = Array.from(
    new Set([...CATEGORIES.pengeluaran, ...CATEGORIES.pemasukan])
  );

  const VIEW_META = {
    overview: {
      title: "Ringkasan Keuangan",
      subtitle: "Pantau saldo, jatah harian, dan tagihan kos bulan ini"
    },
    transactions: {
      title: "Riwayat Transaksi",
      subtitle: "Cari, filter, ubah, dan ekspor catatan pemasukan maupun pengeluaran"
    },
    bills: {
      title: "Tagihan Rutin",
      subtitle: "Kelola sewa kos, listrik, dan langganan bulanan agar tidak terlewat"
    },
    goals: {
      title: "Target Tabungan",
      subtitle: "Sisihkan uang saku secara bertahap untuk tujuan penting Anda"
    }
  };

  function createId(prefix) {
    const rand = Math.random().toString(36).slice(2, 7);
    return `${prefix}_${Date.now()}_${rand}`;
  }

  function formatRupiah(amount) {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  }

  function formatMonthLabel(monthKey) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) {
      return "";
    }
    const [year, month] = monthKey.split("-").map(Number);
    const date = new Date(year, month - 1, 1);
    return new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric"
    }).format(date);
  }

  function formatDateDisplay(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr || "";
    }
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function shiftMonth(monthKey, delta) {
    const [year, month] = monthKey.split("-").map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }

  function getRemainingDaysInMonth(monthKey, todayDate) {
    const [year, month] = monthKey.split("-").map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const ref = todayDate || new Date();
    const currentMonthKey = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`;
    if (monthKey === currentMonthKey) {
      return Math.max(1, daysInMonth - ref.getDate() + 1);
    }
    return daysInMonth;
  }

  function computeCategoryBreakdown(transactions, monthKey) {
    const totals = new Map();
    let grandTotal = 0;

    for (const tx of transactions) {
      if (!tx.date || !tx.date.startsWith(monthKey) || tx.type !== "pengeluaran") {
        continue;
      }
      const amt = Number(tx.amount) || 0;
      const cat = tx.category || "Lainnya";
      totals.set(cat, (totals.get(cat) || 0) + amt);
      grandTotal += amt;
    }

    const items = Array.from(totals.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percent: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0
      }))
      .sort((a, b) => b.amount - a.amount);

    return { items, grandTotal };
  }

  function computeMonthSummary(transactions, bills, budgetLimit, monthKey) {
    const monthTx = transactions.filter((tx) => tx.date && tx.date.startsWith(monthKey));
    let income = 0;
    let expense = 0;

    for (const tx of monthTx) {
      if (tx.type === "pemasukan") {
        income += Number(tx.amount) || 0;
      } else {
        expense += Number(tx.amount) || 0;
      }
    }

    const balance = income - expense;
    const limit = Number(budgetLimit) || 0;

    let budgetPercent = 0;
    let budgetStatus = "unset";
    if (limit > 0) {
      budgetPercent = Math.round((expense / limit) * 100);
      if (expense > limit) {
        budgetStatus = "exceeded";
      } else if (budgetPercent >= 75) {
        budgetStatus = "warning";
      } else {
        budgetStatus = "safe";
      }
    }

    let unpaidCount = 0;
    let unpaidTotal = 0;
    let paidCount = 0;
    for (const bill of bills) {
      const paidMonths = Array.isArray(bill.paidMonths) ? bill.paidMonths : [];
      if (paidMonths.includes(monthKey)) {
        paidCount += 1;
      } else {
        unpaidCount += 1;
        unpaidTotal += Number(bill.amount) || 0;
      }
    }

    const remainingDays = getRemainingDaysInMonth(monthKey);
    const disposableAfterBills = balance - unpaidTotal;
    const dailySafe = disposableAfterBills > 0
      ? Math.floor(disposableAfterBills / remainingDays)
      : 0;

    return {
      income,
      expense,
      balance,
      monthTxCount: monthTx.length,
      limit,
      budgetPercent,
      budgetStatus,
      unpaidCount,
      unpaidTotal,
      paidCount,
      totalBills: bills.length,
      remainingDays,
      dailySafe,
      disposableAfterBills
    };
  }

  function filterAndSortTransactions(transactions, monthKey, filters) {
    const query = (filters.query || "").trim().toLowerCase();
    const type = filters.type || "all";
    const category = filters.category || "all";
    const sort = filters.sort || "newest";

    const filtered = transactions.filter((tx) => {
      if (!tx.date || !tx.date.startsWith(monthKey)) {
        return false;
      }
      if (type !== "all" && tx.type !== type) {
        return false;
      }
      if (category !== "all" && tx.category !== category) {
        return false;
      }
      if (query) {
        const haystack = `${tx.title} ${tx.note || ""} ${tx.category}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const sorted = filtered.slice();
    sorted.sort((a, b) => {
      if (sort === "oldest") {
        return a.date.localeCompare(b.date);
      }
      if (sort === "highest") {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      }
      if (sort === "lowest") {
        return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      }
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return String(b.id).localeCompare(String(a.id));
    });

    return sorted;
  }

  function buildCsvContent(transactions) {
    const headers = ["Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal", "Catatan"];
    const escapeCell = (value) => {
      const str = String(value == null ? "" : value).replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = [headers.map(escapeCell).join(",")];
    for (const tx of transactions) {
      rows.push(
        [tx.date, tx.type, tx.category, tx.title, tx.amount, tx.note || ""]
          .map(escapeCell)
          .join(",")
      );
    }
    return "\uFEFF" + rows.join("\r\n");
  }

  const logicApi = {
    CATEGORIES,
    ALL_CATEGORIES,
    createId,
    formatRupiah,
    formatMonthLabel,
    formatDateDisplay,
    shiftMonth,
    getRemainingDaysInMonth,
    computeCategoryBreakdown,
    computeMonthSummary,
    filterAndSortTransactions,
    buildCsvContent
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = logicApi;
  }

  if (typeof document === "undefined") {
    return;
  }

  const Storage = global.SakuinStorage;

  const state = {
    activeView: "overview",
    activeMonth: Storage.getCurrentMonthKey(),
    transactions: [],
    bills: [],
    budgets: {},
    goals: [],
    theme: "light",
    filters: {
      query: "",
      type: "all",
      category: "all",
      sort: "newest"
    },
    editingTxId: null,
    editingBillId: null,
    editingGoalId: null,
    depositGoalId: null,
    pendingDelete: null,
    lastTriggerEl: null
  };

  const dom = {};
  let toastTimer = null;

  function cacheDom() {
    dom.errorBanner = document.getElementById("app-error-banner");
    dom.errorMessage = document.getElementById("app-error-message");
    dom.dismissErrorBtn = document.getElementById("dismiss-error-btn");
    dom.loadingState = document.getElementById("app-loading-state");

    dom.pageTitle = document.getElementById("page-title");
    dom.pageSubtitle = document.getElementById("page-subtitle");
    dom.navButtons = Array.from(document.querySelectorAll("[data-view-target]"));
    dom.navBillsCount = document.getElementById("nav-bills-count");
    dom.views = {
      overview: document.getElementById("view-overview"),
      transactions: document.getElementById("view-transactions"),
      bills: document.getElementById("view-bills"),
      goals: document.getElementById("view-goals")
    };

    dom.activeMonthInput = document.getElementById("active-month");
    dom.activeMonthLabel = document.getElementById("active-month-label");
    dom.billsMonthLabel = document.getElementById("bills-month-label");
    dom.prevMonthBtn = document.getElementById("prev-month-btn");
    dom.nextMonthBtn = document.getElementById("next-month-btn");
    dom.themeToggleBtn = document.getElementById("theme-toggle-btn");
    dom.mobileThemeBtn = document.getElementById("mobile-theme-btn");
    dom.themeLabel = dom.themeToggleBtn.querySelector(".theme-label");

    dom.sidebarAddTxBtn = document.getElementById("sidebar-add-tx-btn");
    dom.openAddTxBtn = document.getElementById("open-add-tx-btn");
    dom.overviewEmptyAddBtn = document.getElementById("overview-empty-add-btn");
    dom.openBudgetBtn = document.getElementById("open-budget-btn");
    dom.openAddBillBtn = document.getElementById("open-add-bill-btn");
    dom.emptyAddBillBtn = document.getElementById("empty-add-bill-btn");
    dom.openAddGoalBtn = document.getElementById("open-add-goal-btn");
    dom.emptyAddGoalBtn = document.getElementById("empty-add-goal-btn");

    dom.summaryBalance = document.getElementById("summary-balance");
    dom.summaryIncome = document.getElementById("summary-income");
    dom.summaryExpense = document.getElementById("summary-expense");
    dom.heroUnpaidBills = document.getElementById("hero-unpaid-bills");
    dom.dailySafePill = document.getElementById("daily-safe-pill");
    dom.dailySafeNote = document.getElementById("daily-safe-note");

    dom.categoryChartEmpty = document.getElementById("category-chart-empty");
    dom.categoryChartList = document.getElementById("category-chart-list");

    dom.budgetCaption = document.getElementById("budget-caption");
    dom.budgetBadge = document.getElementById("budget-badge");
    dom.budgetPercentText = document.getElementById("budget-percent-text");
    dom.budgetProgressWrap = document.getElementById("budget-progress-wrap");
    dom.budgetProgressFill = document.getElementById("budget-progress-fill");

    dom.overviewBillsSubtitle = document.getElementById("overview-bills-subtitle");
    dom.overviewBillsEmpty = document.getElementById("overview-bills-empty");
    dom.overviewBillsList = document.getElementById("overview-bills-list");

    dom.overviewGoalsSubtitle = document.getElementById("overview-goals-subtitle");
    dom.overviewGoalsEmpty = document.getElementById("overview-goals-empty");
    dom.overviewGoalsList = document.getElementById("overview-goals-list");

    dom.overviewRecentSubtitle = document.getElementById("overview-recent-subtitle");
    dom.overviewLoadDemoBtn = document.getElementById("overview-load-demo-btn");
    dom.overviewEmptyDemoBtn = document.getElementById("overview-empty-demo-btn");
    dom.overviewTxEmpty = document.getElementById("overview-tx-empty");
    dom.overviewTxList = document.getElementById("overview-tx-list");

    dom.ledgerCountText = document.getElementById("ledger-count-text");
    dom.loadDemoBtn = document.getElementById("load-demo-btn");
    dom.exportCsvBtn = document.getElementById("export-csv-btn");
    dom.resetAllBtn = document.getElementById("reset-all-btn");

    dom.searchInput = document.getElementById("search-input");
    dom.typeButtons = Array.from(document.querySelectorAll("[data-filter-type]"));
    dom.categoryFilter = document.getElementById("category-filter");
    dom.sortSelect = document.getElementById("sort-select");

    dom.txEmptyState = document.getElementById("tx-empty-state");
    dom.txEmptyTitle = document.getElementById("tx-empty-title");
    dom.txEmptyDesc = document.getElementById("tx-empty-desc");
    dom.emptyAddTxBtn = document.getElementById("empty-add-tx-btn");
    dom.emptyResetFilterBtn = document.getElementById("empty-reset-filter-btn");
    dom.emptyLoadDemoBtn = document.getElementById("empty-load-demo-btn");
    dom.txList = document.getElementById("tx-list");

    dom.billsSummaryText = document.getElementById("bills-summary-text");
    dom.billsProgressWrap = document.getElementById("bills-progress-wrap");
    dom.billsProgressFill = document.getElementById("bills-progress-fill");
    dom.billsEmptyState = document.getElementById("bills-empty-state");
    dom.billsList = document.getElementById("bills-list");

    dom.goalsSummaryText = document.getElementById("goals-summary-text");
    dom.goalsTotalSaved = document.getElementById("goals-total-saved");
    dom.goalsTotalTarget = document.getElementById("goals-total-target");
    dom.goalsEmptyState = document.getElementById("goals-empty-state");
    dom.goalsList = document.getElementById("goals-list");

    dom.toast = document.getElementById("toast-region");
    dom.storageStatusText = document.getElementById("storage-status-text");

    dom.txModal = document.getElementById("tx-modal");
    dom.txModalTitle = document.getElementById("tx-modal-title");
    dom.txForm = document.getElementById("tx-form");
    dom.txType = document.getElementById("tx-type");
    dom.txTitle = document.getElementById("tx-title");
    dom.txAmount = document.getElementById("tx-amount");
    dom.txDate = document.getElementById("tx-date");
    dom.txCategory = document.getElementById("tx-category");
    dom.txNote = document.getElementById("tx-note");
    dom.txSubmitBtn = document.getElementById("tx-submit-btn");
    dom.txTitleError = document.getElementById("tx-title-error");
    dom.txAmountError = document.getElementById("tx-amount-error");
    dom.txDateError = document.getElementById("tx-date-error");

    dom.billModal = document.getElementById("bill-modal");
    dom.billModalTitle = document.getElementById("bill-modal-title");
    dom.billForm = document.getElementById("bill-form");
    dom.billName = document.getElementById("bill-name");
    dom.billAmount = document.getElementById("bill-amount");
    dom.billDueDay = document.getElementById("bill-due-day");
    dom.billSubmitBtn = document.getElementById("bill-submit-btn");
    dom.billNameError = document.getElementById("bill-name-error");
    dom.billAmountError = document.getElementById("bill-amount-error");
    dom.billDueError = document.getElementById("bill-due-error");

    dom.goalModal = document.getElementById("goal-modal");
    dom.goalModalTitle = document.getElementById("goal-modal-title");
    dom.goalForm = document.getElementById("goal-form");
    dom.goalName = document.getElementById("goal-name");
    dom.goalTarget = document.getElementById("goal-target");
    dom.goalSaved = document.getElementById("goal-saved");
    dom.goalDeadline = document.getElementById("goal-deadline");
    dom.goalSubmitBtn = document.getElementById("goal-submit-btn");
    dom.goalNameError = document.getElementById("goal-name-error");
    dom.goalTargetError = document.getElementById("goal-target-error");
    dom.goalSavedError = document.getElementById("goal-saved-error");

    dom.depositModal = document.getElementById("deposit-modal");
    dom.depositForm = document.getElementById("deposit-form");
    dom.depositGoalLabel = document.getElementById("deposit-goal-label");
    dom.depositAmount = document.getElementById("deposit-amount");
    dom.depositAmountError = document.getElementById("deposit-amount-error");

    dom.budgetModal = document.getElementById("budget-modal");
    dom.budgetModalMonth = document.getElementById("budget-modal-month");
    dom.budgetForm = document.getElementById("budget-form");
    dom.budgetLimitInput = document.getElementById("budget-limit");
    dom.budgetLimitError = document.getElementById("budget-limit-error");
    dom.clearBudgetBtn = document.getElementById("clear-budget-btn");

    dom.confirmModal = document.getElementById("confirm-modal");
    dom.confirmModalDesc = document.getElementById("confirm-modal-desc");
    dom.confirmDeleteBtn = document.getElementById("confirm-delete-btn");
  }

  function showError(message) {
    if (!message) {
      dom.errorBanner.hidden = true;
      dom.errorMessage.textContent = "";
      return;
    }
    dom.errorMessage.textContent = message;
    dom.errorBanner.hidden = false;
  }

  function showToast(message) {
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 3200);
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    const isDark = state.theme === "dark";
    dom.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    dom.themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Aktifkan tema terang" : "Aktifkan tema gelap"
    );
    dom.mobileThemeBtn.setAttribute("aria-pressed", String(isDark));
    dom.themeLabel.textContent = isDark ? "Tema Terang" : "Tema Gelap";
  }

  function switchView(viewName) {
    if (!dom.views[viewName]) {
      return;
    }
    state.activeView = viewName;
    for (const [key, section] of Object.entries(dom.views)) {
      section.hidden = key !== viewName;
    }
    const meta = VIEW_META[viewName];
    dom.pageTitle.textContent = meta.title;
    dom.pageSubtitle.textContent = meta.subtitle;

    for (const btn of dom.navButtons) {
      if (!btn.classList.contains("nav-item") && !btn.classList.contains("bottom-nav-item")) {
        continue;
      }
      const active = btn.dataset.viewTarget === viewName;
      btn.classList.toggle("is-active", active);
      if (active) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function populateCategoryFilter() {
    dom.categoryFilter.innerHTML = "";
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "all";
    defaultOpt.textContent = "Semua Kategori";
    dom.categoryFilter.appendChild(defaultOpt);

    for (const cat of ALL_CATEGORIES) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      dom.categoryFilter.appendChild(opt);
    }
    dom.categoryFilter.value = state.filters.category;
  }

  function populateTxCategories(type, selectedCategory) {
    const list = CATEGORIES[type] || CATEGORIES.pengeluaran;
    dom.txCategory.innerHTML = "";
    for (const cat of list) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      dom.txCategory.appendChild(opt);
    }
    if (selectedCategory && list.includes(selectedCategory)) {
      dom.txCategory.value = selectedCategory;
    }
  }

  function openModal(modalEl, focusTarget, triggerEl) {
    state.lastTriggerEl = triggerEl || document.activeElement;
    modalEl.hidden = false;
    if (focusTarget) {
      focusTarget.focus();
    }
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === "function") {
      state.lastTriggerEl.focus();
    }
    state.lastTriggerEl = null;
  }

  function getOpenModal() {
    const modals = [
      dom.txModal,
      dom.billModal,
      dom.goalModal,
      dom.depositModal,
      dom.budgetModal,
      dom.confirmModal
    ];
    return modals.find((m) => !m.hidden) || null;
  }

  function setFieldError(inputEl, errorEl, msg) {
    errorEl.textContent = msg;
    inputEl.classList.toggle("input-invalid", Boolean(msg));
  }

  function openTxModalForCreate(triggerEl) {
    state.editingTxId = null;
    setFieldError(dom.txTitle, dom.txTitleError, "");
    setFieldError(dom.txAmount, dom.txAmountError, "");
    setFieldError(dom.txDate, dom.txDateError, "");
    dom.txModalTitle.textContent = "Catat Transaksi";
    dom.txSubmitBtn.textContent = "Simpan Transaksi";
    dom.txForm.reset();
    dom.txType.value = "pengeluaran";
    populateTxCategories("pengeluaran");

    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    dom.txDate.value = todayIso.startsWith(state.activeMonth) ? todayIso : `${state.activeMonth}-01`;
    openModal(dom.txModal, dom.txTitle, triggerEl);
  }

  function openTxModalForEdit(txId, triggerEl) {
    const tx = state.transactions.find((item) => item.id === txId);
    if (!tx) {
      return;
    }
    state.editingTxId = tx.id;
    setFieldError(dom.txTitle, dom.txTitleError, "");
    setFieldError(dom.txAmount, dom.txAmountError, "");
    setFieldError(dom.txDate, dom.txDateError, "");
    dom.txModalTitle.textContent = "Edit Transaksi";
    dom.txSubmitBtn.textContent = "Perbarui Transaksi";
    dom.txType.value = tx.type;
    populateTxCategories(tx.type, tx.category);
    dom.txTitle.value = tx.title;
    dom.txAmount.value = tx.amount;
    dom.txDate.value = tx.date;
    dom.txNote.value = tx.note || "";
    openModal(dom.txModal, dom.txTitle, triggerEl);
  }

  function openBillModalForCreate(triggerEl) {
    state.editingBillId = null;
    setFieldError(dom.billName, dom.billNameError, "");
    setFieldError(dom.billAmount, dom.billAmountError, "");
    setFieldError(dom.billDueDay, dom.billDueError, "");
    dom.billModalTitle.textContent = "Tambah Tagihan Rutin";
    dom.billSubmitBtn.textContent = "Simpan Tagihan";
    dom.billForm.reset();
    dom.billDueDay.value = "5";
    openModal(dom.billModal, dom.billName, triggerEl);
  }

  function openBillModalForEdit(billId, triggerEl) {
    const bill = state.bills.find((item) => item.id === billId);
    if (!bill) {
      return;
    }
    state.editingBillId = bill.id;
    setFieldError(dom.billName, dom.billNameError, "");
    setFieldError(dom.billAmount, dom.billAmountError, "");
    setFieldError(dom.billDueDay, dom.billDueError, "");
    dom.billModalTitle.textContent = "Edit Tagihan Rutin";
    dom.billSubmitBtn.textContent = "Perbarui Tagihan";
    dom.billName.value = bill.name;
    dom.billAmount.value = bill.amount;
    dom.billDueDay.value = bill.dueDay;
    openModal(dom.billModal, dom.billName, triggerEl);
  }

  function openGoalModalForCreate(triggerEl) {
    state.editingGoalId = null;
    setFieldError(dom.goalName, dom.goalNameError, "");
    setFieldError(dom.goalTarget, dom.goalTargetError, "");
    setFieldError(dom.goalSaved, dom.goalSavedError, "");
    dom.goalModalTitle.textContent = "Tambah Target Tabungan";
    dom.goalSubmitBtn.textContent = "Simpan Target";
    dom.goalForm.reset();
    dom.goalSaved.value = "0";
    openModal(dom.goalModal, dom.goalName, triggerEl);
  }

  function openGoalModalForEdit(goalId, triggerEl) {
    const goal = state.goals.find((item) => item.id === goalId);
    if (!goal) {
      return;
    }
    state.editingGoalId = goal.id;
    setFieldError(dom.goalName, dom.goalNameError, "");
    setFieldError(dom.goalTarget, dom.goalTargetError, "");
    setFieldError(dom.goalSaved, dom.goalSavedError, "");
    dom.goalModalTitle.textContent = "Edit Target Tabungan";
    dom.goalSubmitBtn.textContent = "Perbarui Target";
    dom.goalName.value = goal.name;
    dom.goalTarget.value = goal.targetAmount;
    dom.goalSaved.value = goal.savedAmount;
    dom.goalDeadline.value = goal.deadline || "";
    openModal(dom.goalModal, dom.goalName, triggerEl);
  }

  function openDepositModal(goalId, triggerEl) {
    const goal = state.goals.find((item) => item.id === goalId);
    if (!goal) {
      return;
    }
    state.depositGoalId = goal.id;
    setFieldError(dom.depositAmount, dom.depositAmountError, "");
    const remaining = Math.max(0, Number(goal.targetAmount) - Number(goal.savedAmount));
    dom.depositGoalLabel.textContent =
      remaining > 0
        ? `Target "${goal.name}" masih kurang ${formatRupiah(remaining)}.`
        : `Target "${goal.name}" sudah tercapai. Anda tetap dapat menambah tabungan.`;
    dom.depositForm.reset();
    openModal(dom.depositModal, dom.depositAmount, triggerEl);
  }

  function openBudgetModal(triggerEl) {
    setFieldError(dom.budgetLimitInput, dom.budgetLimitError, "");
    dom.budgetModalMonth.textContent = formatMonthLabel(state.activeMonth);
    const currentLimit = state.budgets[state.activeMonth];
    dom.budgetLimitInput.value = currentLimit ? String(currentLimit) : "";
    dom.clearBudgetBtn.hidden = !currentLimit;
    openModal(dom.budgetModal, dom.budgetLimitInput, triggerEl);
  }

  function openDeleteConfirm(kind, id, labelText, triggerEl) {
    state.pendingDelete = { kind, id };
    if (kind === "all") {
      dom.confirmModalDesc.textContent =
        "Semua transaksi, tagihan rutin, anggaran, dan target tabungan yang tersimpan di browser ini akan dihapus permanen.";
    } else if (kind === "bill") {
      dom.confirmModalDesc.textContent = `Hapus tagihan "${labelText}" dari daftar tagihan rutin?`;
    } else if (kind === "goal") {
      dom.confirmModalDesc.textContent = `Hapus target tabungan "${labelText}"?`;
    } else {
      dom.confirmModalDesc.textContent = `Hapus transaksi "${labelText}" dari catatan bulan ini?`;
    }
    openModal(dom.confirmModal, dom.confirmDeleteBtn, triggerEl);
  }

  function createActionIcons(editAction, delAction, id, label) {
    const wrap = document.createElement("div");
    wrap.className = "icon-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-icon";
    editBtn.dataset.action = editAction;
    editBtn.dataset.id = id;
    editBtn.setAttribute("aria-label", `Edit ${label}`);
    editBtn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M11.3 2.7a1.5 1.5 0 0 1 2.1 2.1L5.2 13l-2.7.5.5-2.7 8.3-8.1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-icon btn-delete-icon";
    delBtn.dataset.action = delAction;
    delBtn.dataset.id = id;
    delBtn.setAttribute("aria-label", `Hapus ${label}`);
    delBtn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 4.5h10M6 4.5V3h4v1.5M5 4.5v8.5h6V4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    wrap.append(editBtn, delBtn);
    return wrap;
  }

  function buildTxRow(tx) {
    const li = document.createElement("li");
    li.className = "tx-row";

    const mainDiv = document.createElement("div");
    mainDiv.className = "tx-main";

    const titleLine = document.createElement("div");
    titleLine.className = "tx-title-line";
    const titleEl = document.createElement("p");
    titleEl.className = "tx-title";
    titleEl.textContent = tx.title;
    const catBadge = document.createElement("span");
    catBadge.className = "category-tag";
    catBadge.textContent = tx.category;
    titleLine.append(titleEl, catBadge);

    const metaEl = document.createElement("p");
    metaEl.className = "tx-meta";
    const dateText = formatDateDisplay(tx.date);
    metaEl.textContent = tx.note ? `${dateText} | ${tx.note}` : dateText;
    mainDiv.append(titleLine, metaEl);

    const rightDiv = document.createElement("div");
    rightDiv.className = "tx-right";
    const amountEl = document.createElement("span");
    const isIncome = tx.type === "pemasukan";
    amountEl.className = `tx-amount tabular-nums ${isIncome ? "flow-income" : "flow-expense"}`;
    amountEl.textContent = `${isIncome ? "+" : "-"}${formatRupiah(tx.amount)}`;

    rightDiv.append(amountEl, createActionIcons("edit-tx", "delete-tx", tx.id, `transaksi ${tx.title}`));
    li.append(mainDiv, rightDiv);
    return li;
  }

  function renderSummary(summary) {
    const monthLabel = formatMonthLabel(state.activeMonth);
    dom.activeMonthInput.value = state.activeMonth;
    dom.activeMonthLabel.textContent = monthLabel;
    dom.billsMonthLabel.textContent = monthLabel;

    const sign = summary.balance < 0 ? "-" : "";
    dom.summaryBalance.textContent = `${sign}${formatRupiah(Math.abs(summary.balance))}`;
    dom.summaryIncome.textContent = `+${formatRupiah(summary.income)}`;
    dom.summaryExpense.textContent = `-${formatRupiah(summary.expense)}`;
    dom.heroUnpaidBills.textContent = formatRupiah(summary.unpaidTotal);

    if (summary.disposableAfterBills > 0) {
      dom.dailySafePill.textContent = `Jatah harian: ${formatRupiah(summary.dailySafe)}`;
      dom.dailySafeNote.textContent =
        `Berdasarkan sisa saldo dikurangi tagihan belum lunas, dibagi ${summary.remainingDays} hari tersisa.`;
    } else if (summary.balance === 0 && summary.unpaidTotal === 0) {
      dom.dailySafePill.textContent = "Jatah harian: Rp 0";
      dom.dailySafeNote.textContent = "Catat pemasukan bulan ini untuk menghitung batas aman jajan harian.";
    } else {
      dom.dailySafePill.textContent = "Perlu hemat";
      dom.dailySafeNote.textContent =
        "Sisa saldo belum mencukupi seluruh tagihan yang belum lunas bulan ini.";
    }

    if (summary.unpaidCount > 0) {
      dom.navBillsCount.hidden = false;
      dom.navBillsCount.textContent = String(summary.unpaidCount);
    } else {
      dom.navBillsCount.hidden = true;
    }

    dom.budgetProgressFill.classList.remove("is-safe", "is-warning", "is-danger");
    dom.budgetBadge.className = "status-pill";
    if (summary.budgetStatus === "unset") {
      dom.budgetCaption.textContent = "Batas pengeluaran belum diatur";
      dom.budgetBadge.textContent = "Belum Diatur";
      dom.budgetBadge.classList.add("status-neutral");
      dom.budgetPercentText.textContent = "0%";
      dom.budgetProgressFill.style.width = "0%";
      dom.budgetProgressWrap.setAttribute("aria-valuenow", "0");
    } else {
      const clamped = Math.min(summary.budgetPercent, 100);
      dom.budgetCaption.textContent = `${formatRupiah(summary.expense)} dari ${formatRupiah(summary.limit)}`;
      dom.budgetPercentText.textContent = `${summary.budgetPercent}%`;
      dom.budgetProgressFill.style.width = `${clamped}%`;
      dom.budgetProgressWrap.setAttribute("aria-valuenow", String(clamped));

      if (summary.budgetStatus === "exceeded") {
        dom.budgetBadge.textContent = "Melebihi Batas";
        dom.budgetBadge.classList.add("status-danger");
        dom.budgetProgressFill.classList.add("is-danger");
      } else if (summary.budgetStatus === "warning") {
        dom.budgetBadge.textContent = "Mendekati Batas";
        dom.budgetBadge.classList.add("status-warning");
        dom.budgetProgressFill.classList.add("is-warning");
      } else {
        dom.budgetBadge.textContent = "Aman";
        dom.budgetBadge.classList.add("status-safe");
        dom.budgetProgressFill.classList.add("is-safe");
      }
    }
  }

  function renderCategoryChart() {
    const { items } = computeCategoryBreakdown(state.transactions, state.activeMonth);
    dom.categoryChartList.innerHTML = "";
    if (items.length === 0) {
      dom.categoryChartEmpty.hidden = false;
      return;
    }
    dom.categoryChartEmpty.hidden = true;
    items.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "chart-row";

      const meta = document.createElement("div");
      meta.className = "chart-meta";
      const name = document.createElement("span");
      name.className = "chart-name";
      name.textContent = item.category;
      const val = document.createElement("span");
      val.className = "chart-val tabular-nums";
      val.textContent = `${formatRupiah(item.amount)} (${item.percent}%)`;
      meta.append(name, val);

      const track = document.createElement("div");
      track.className = "chart-track";
      const fill = document.createElement("div");
      fill.className = `chart-fill${index === 0 ? " is-gold" : ""}`;
      fill.style.width = `${Math.max(4, item.percent)}%`;
      track.appendChild(fill);

      li.append(meta, track);
      dom.categoryChartList.appendChild(li);
    });
  }

  function renderBills(summary) {
    dom.billsList.innerHTML = "";
    dom.overviewBillsList.innerHTML = "";

    const sortedBills = state.bills.slice().sort((a, b) => Number(a.dueDay) - Number(b.dueDay));

    if (sortedBills.length === 0) {
      dom.billsSummaryText.textContent = "Belum ada tagihan terdaftar";
      dom.overviewBillsSubtitle.textContent = "Belum ada tagihan terdaftar";
      dom.billsEmptyState.hidden = false;
      dom.overviewBillsEmpty.hidden = false;
      dom.billsProgressFill.style.width = "0%";
      dom.billsProgressWrap.setAttribute("aria-valuenow", "0");
      return;
    }

    dom.billsEmptyState.hidden = true;
    dom.overviewBillsEmpty.hidden = true;
    const paidPct = Math.round((summary.paidCount / summary.totalBills) * 100);
    dom.billsProgressFill.style.width = `${paidPct}%`;
    dom.billsProgressWrap.setAttribute("aria-valuenow", String(paidPct));

    const summaryStr =
      summary.unpaidCount > 0
        ? `${summary.unpaidCount} belum lunas (${formatRupiah(summary.unpaidTotal)})`
        : "Semua tagihan bulan ini sudah lunas";
    dom.billsSummaryText.textContent = summaryStr;
    dom.overviewBillsSubtitle.textContent = summaryStr;

    for (const bill of sortedBills) {
      const paidMonths = Array.isArray(bill.paidMonths) ? bill.paidMonths : [];
      const isPaid = paidMonths.includes(state.activeMonth);

      const li = document.createElement("li");
      li.className = `bill-card${isPaid ? " is-paid" : ""}`;

      const top = document.createElement("div");
      top.className = "card-row-top";
      const left = document.createElement("div");
      const name = document.createElement("p");
      name.className = "card-name";
      name.textContent = bill.name;
      const meta = document.createElement("p");
      meta.className = "card-meta";
      meta.textContent = `Jatuh tempo tanggal ${bill.dueDay}`;
      left.append(name, meta);

      const amt = document.createElement("span");
      amt.className = "card-amount tabular-nums";
      amt.textContent = formatRupiah(bill.amount);
      top.append(left, amt);

      const actions = document.createElement("div");
      actions.className = "card-actions";
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn-secondary btn-sm";
      toggleBtn.dataset.action = "toggle-bill";
      toggleBtn.dataset.id = bill.id;
      toggleBtn.setAttribute("aria-pressed", String(isPaid));
      toggleBtn.textContent = isPaid ? "Lunas (Batalkan)" : "Tandai Lunas";

      actions.append(toggleBtn, createActionIcons("edit-bill", "delete-bill", bill.id, `tagihan ${bill.name}`));
      li.append(top, actions);
      dom.billsList.appendChild(li);
    }

    const previewBills = sortedBills.slice(0, 3);
    for (const bill of previewBills) {
      const paidMonths = Array.isArray(bill.paidMonths) ? bill.paidMonths : [];
      const isPaid = paidMonths.includes(state.activeMonth);
      const li = document.createElement("li");
      li.className = "compact-item";
      const left = document.createElement("div");
      const title = document.createElement("p");
      title.className = "compact-title";
      title.textContent = bill.name;
      const meta = document.createElement("p");
      meta.className = "compact-meta";
      meta.textContent = `Tgl ${bill.dueDay} | ${isPaid ? "Lunas" : "Belum Lunas"}`;
      left.append(title, meta);
      const amt = document.createElement("span");
      amt.className = `compact-amount tabular-nums ${isPaid ? "flow-income" : ""}`;
      amt.textContent = formatRupiah(bill.amount);
      li.append(left, amt);
      dom.overviewBillsList.appendChild(li);
    }
  }

  function renderGoals() {
    dom.goalsList.innerHTML = "";
    dom.overviewGoalsList.innerHTML = "";

    let totalSaved = 0;
    let totalTarget = 0;
    for (const g of state.goals) {
      totalSaved += Number(g.savedAmount) || 0;
      totalTarget += Number(g.targetAmount) || 0;
    }

    dom.goalsTotalSaved.textContent = formatRupiah(totalSaved);
    dom.goalsTotalTarget.textContent = formatRupiah(totalTarget);

    if (state.goals.length === 0) {
      dom.goalsEmptyState.hidden = false;
      dom.overviewGoalsEmpty.hidden = false;
      dom.goalsSummaryText.textContent = "Belum ada dana terkumpul";
      dom.overviewGoalsSubtitle.textContent = "Belum ada target dibuat";
      return;
    }

    dom.goalsEmptyState.hidden = true;
    dom.overviewGoalsEmpty.hidden = true;
    const totalPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    dom.goalsSummaryText.textContent = `${state.goals.length} target aktif (${totalPct}% tercapai)`;
    dom.overviewGoalsSubtitle.textContent = `${formatRupiah(totalSaved)} terkumpul`;

    for (const goal of state.goals) {
      const saved = Number(goal.savedAmount) || 0;
      const target = Number(goal.targetAmount) || 1;
      const pct = Math.min(100, Math.round((saved / target) * 100));
      const isDone = saved >= target;

      const li = document.createElement("li");
      li.className = "goal-card";

      const top = document.createElement("div");
      top.className = "card-row-top";
      const left = document.createElement("div");
      const name = document.createElement("p");
      name.className = "card-name";
      name.textContent = goal.name;
      const meta = document.createElement("p");
      meta.className = "card-meta";
      meta.textContent = goal.deadline
        ? `Target: ${formatDateDisplay(goal.deadline)}`
        : "Tanpa batas tanggal";
      left.append(name, meta);

      const badge = document.createElement("span");
      badge.className = `status-pill ${isDone ? "status-safe" : "status-warning"}`;
      badge.textContent = isDone ? "Tercapai" : `${pct}%`;
      top.append(left, badge);

      const track = document.createElement("div");
      track.className = "progress-track";
      const fill = document.createElement("div");
      fill.className = `progress-fill ${isDone ? "is-safe" : "is-warning"}`;
      fill.style.width = `${pct}%`;
      track.appendChild(fill);

      const figures = document.createElement("p");
      figures.className = "card-meta tabular-nums";
      figures.textContent = `${formatRupiah(saved)} dari ${formatRupiah(target)}`;

      const actions = document.createElement("div");
      actions.className = "card-actions";
      const depositBtn = document.createElement("button");
      depositBtn.type = "button";
      depositBtn.className = "btn-secondary btn-sm";
      depositBtn.dataset.action = "deposit-goal";
      depositBtn.dataset.id = goal.id;
      depositBtn.textContent = "Setor Dana";

      actions.append(depositBtn, createActionIcons("edit-goal", "delete-goal", goal.id, `target ${goal.name}`));
      li.append(top, track, figures, actions);
      dom.goalsList.appendChild(li);
    }

    for (const goal of state.goals.slice(0, 2)) {
      const saved = Number(goal.savedAmount) || 0;
      const target = Number(goal.targetAmount) || 1;
      const pct = Math.min(100, Math.round((saved / target) * 100));
      const li = document.createElement("li");
      li.className = "compact-item compact-item-col";
      const top = document.createElement("div");
      top.className = "compact-top";
      const title = document.createElement("p");
      title.className = "compact-title";
      title.textContent = goal.name;
      const pctText = document.createElement("span");
      pctText.className = "compact-meta tabular-nums";
      pctText.textContent = `${pct}%`;
      top.append(title, pctText);

      const track = document.createElement("div");
      track.className = "progress-track";
      const fill = document.createElement("div");
      fill.className = `progress-fill ${saved >= target ? "is-safe" : "is-warning"}`;
      fill.style.width = `${pct}%`;
      track.appendChild(fill);
      li.append(top, track);
      dom.overviewGoalsList.appendChild(li);
    }
  }

  function renderTransactions(summary) {
    const visibleTx = filterAndSortTransactions(
      state.transactions,
      state.activeMonth,
      state.filters
    );

    const monthRecent = filterAndSortTransactions(state.transactions, state.activeMonth, {
      query: "",
      type: "all",
      category: "all",
      sort: "newest"
    }).slice(0, 4);

    dom.overviewTxList.innerHTML = "";
    if (monthRecent.length === 0) {
      dom.overviewTxEmpty.hidden = false;
      dom.overviewRecentSubtitle.textContent = "0 catatan pada bulan aktif";
    } else {
      dom.overviewTxEmpty.hidden = true;
      dom.overviewRecentSubtitle.textContent = `${monthRecent.length} catatan terakhir pada ${formatMonthLabel(state.activeMonth)}`;
      for (const tx of monthRecent) {
        dom.overviewTxList.appendChild(buildTxRow(tx));
      }
    }

    dom.txList.innerHTML = "";
    dom.ledgerCountText.textContent = `${visibleTx.length} transaksi ditampilkan`;
    dom.exportCsvBtn.disabled = visibleTx.length === 0;
    dom.resetAllBtn.disabled =
      state.transactions.length === 0 &&
      state.bills.length === 0 &&
      state.goals.length === 0 &&
      Object.keys(state.budgets).length === 0;

    if (visibleTx.length === 0) {
      dom.txEmptyState.hidden = false;
      const hasActiveFilters =
        state.filters.query.trim() !== "" ||
        state.filters.type !== "all" ||
        state.filters.category !== "all";

      if (summary.monthTxCount > 0 && hasActiveFilters) {
        dom.txEmptyTitle.textContent = "Tidak ada transaksi yang cocok dengan filter.";
        dom.txEmptyDesc.textContent = "Ubah kata kunci pencarian atau reset filter untuk melihat semua catatan bulan ini.";
        dom.emptyResetFilterBtn.hidden = false;
        dom.emptyAddTxBtn.hidden = true;
        dom.emptyLoadDemoBtn.hidden = true;
      } else {
        dom.txEmptyTitle.textContent = `Belum ada transaksi pada ${formatMonthLabel(state.activeMonth)}.`;
        dom.txEmptyDesc.textContent = "Mulai catat uang masuk atau pengeluaran harian agar arus kas tercatat rapi.";
        dom.emptyResetFilterBtn.hidden = true;
        dom.emptyAddTxBtn.hidden = false;
        dom.emptyLoadDemoBtn.hidden = false;
      }
      return;
    }

    dom.txEmptyState.hidden = true;
    for (const tx of visibleTx) {
      dom.txList.appendChild(buildTxRow(tx));
    }
  }

  function renderAll() {
    const budgetLimit = state.budgets[state.activeMonth] || 0;
    const summary = computeMonthSummary(
      state.transactions,
      state.bills,
      budgetLimit,
      state.activeMonth
    );
    renderSummary(summary);
    renderCategoryChart();
    renderBills(summary);
    renderGoals();
    renderTransactions(summary);
  }

  function handleTxSubmit(event) {
    event.preventDefault();
    const type = dom.txType.value;
    const title = dom.txTitle.value.trim();
    const amount = Number(dom.txAmount.value);
    const date = dom.txDate.value;
    const category = dom.txCategory.value;
    const note = dom.txNote.value.trim();

    let hasError = false;
    setFieldError(dom.txTitle, dom.txTitleError, title ? "" : "Keterangan transaksi wajib diisi.");
    if (!title) hasError = true;

    const validAmt = Number.isFinite(amount) && amount > 0;
    setFieldError(dom.txAmount, dom.txAmountError, validAmt ? "" : "Masukkan nominal lebih dari Rp 0.");
    if (!validAmt) hasError = true;

    setFieldError(dom.txDate, dom.txDateError, date ? "" : "Pilih tanggal transaksi.");
    if (!date) hasError = true;
    if (hasError) return;

    if (state.editingTxId) {
      const idx = state.transactions.findIndex((item) => item.id === state.editingTxId);
      if (idx !== -1) {
        state.transactions[idx] = { ...state.transactions[idx], type, title, amount, category, date, note };
      }
      showToast("Transaksi diperbarui.");
    } else {
      state.transactions.push({ id: createId("tx"), type, title, amount, category, date, note });
      state.activeMonth = date.slice(0, 7);
      showToast("Transaksi baru tersimpan.");
    }

    const res = Storage.saveTransactions(state.transactions);
    if (!res.ok) showError(res.error);
    state.editingTxId = null;
    closeModal(dom.txModal);
    renderAll();
  }

  function handleBillSubmit(event) {
    event.preventDefault();
    const name = dom.billName.value.trim();
    const amount = Number(dom.billAmount.value);
    const dueDay = Number(dom.billDueDay.value);

    let hasError = false;
    setFieldError(dom.billName, dom.billNameError, name ? "" : "Nama tagihan wajib diisi.");
    if (!name) hasError = true;

    const validAmt = Number.isFinite(amount) && amount > 0;
    setFieldError(dom.billAmount, dom.billAmountError, validAmt ? "" : "Masukkan nominal lebih dari Rp 0.");
    if (!validAmt) hasError = true;

    const validDue = Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 31;
    setFieldError(dom.billDueDay, dom.billDueError, validDue ? "" : "Tanggal jatuh tempo harus antara 1 sampai 31.");
    if (!validDue) hasError = true;
    if (hasError) return;

    if (state.editingBillId) {
      const idx = state.bills.findIndex((item) => item.id === state.editingBillId);
      if (idx !== -1) {
        state.bills[idx] = { ...state.bills[idx], name, amount, dueDay };
      }
      showToast("Tagihan rutin diperbarui.");
    } else {
      state.bills.push({ id: createId("bill"), name, amount, dueDay, paidMonths: [] });
      showToast("Tagihan rutin ditambahkan.");
    }

    const res = Storage.saveBills(state.bills);
    if (!res.ok) showError(res.error);
    state.editingBillId = null;
    closeModal(dom.billModal);
    renderAll();
  }

  function handleGoalSubmit(event) {
    event.preventDefault();
    const name = dom.goalName.value.trim();
    const targetAmount = Number(dom.goalTarget.value);
    const savedAmount = Number(dom.goalSaved.value || 0);
    const deadline = dom.goalDeadline.value;

    let hasError = false;
    setFieldError(dom.goalName, dom.goalNameError, name ? "" : "Nama target wajib diisi.");
    if (!name) hasError = true;

    const validTarget = Number.isFinite(targetAmount) && targetAmount >= 1000;
    setFieldError(dom.goalTarget, dom.goalTargetError, validTarget ? "" : "Minimal target Rp 1.000.");
    if (!validTarget) hasError = true;

    const validSaved = Number.isFinite(savedAmount) && savedAmount >= 0;
    setFieldError(dom.goalSaved, dom.goalSavedError, validSaved ? "" : "Saldo awal tidak boleh negatif.");
    if (!validSaved) hasError = true;
    if (hasError) return;

    if (state.editingGoalId) {
      const idx = state.goals.findIndex((item) => item.id === state.editingGoalId);
      if (idx !== -1) {
        state.goals[idx] = { ...state.goals[idx], name, targetAmount, savedAmount, deadline };
      }
      showToast("Target tabungan diperbarui.");
    } else {
      state.goals.push({ id: createId("goal"), name, targetAmount, savedAmount, deadline });
      showToast("Target tabungan ditambahkan.");
    }

    const res = Storage.saveGoals(state.goals);
    if (!res.ok) showError(res.error);
    state.editingGoalId = null;
    closeModal(dom.goalModal);
    renderAll();
  }

  function handleDepositSubmit(event) {
    event.preventDefault();
    const amount = Number(dom.depositAmount.value);
    if (!Number.isFinite(amount) || amount < 1000) {
      setFieldError(dom.depositAmount, dom.depositAmountError, "Minimal setoran Rp 1.000.");
      return;
    }
    const goal = state.goals.find((item) => item.id === state.depositGoalId);
    if (!goal) {
      closeModal(dom.depositModal);
      return;
    }
    goal.savedAmount = (Number(goal.savedAmount) || 0) + amount;
    const res = Storage.saveGoals(state.goals);
    if (!res.ok) showError(res.error);
    state.depositGoalId = null;
    closeModal(dom.depositModal);
    renderAll();
    showToast(`Setoran ${formatRupiah(amount)} ditambahkan ke "${goal.name}".`);
  }

  function handleBudgetSubmit(event) {
    event.preventDefault();
    const limit = Number(dom.budgetLimitInput.value);
    if (!Number.isFinite(limit) || limit < 1000) {
      setFieldError(dom.budgetLimitInput, dom.budgetLimitError, "Masukkan batas anggaran minimal Rp 1.000.");
      return;
    }
    state.budgets[state.activeMonth] = limit;
    const res = Storage.saveBudgets(state.budgets);
    if (!res.ok) showError(res.error);
    closeModal(dom.budgetModal);
    renderAll();
    showToast("Batas anggaran disimpan.");
  }

  function handleClearBudget() {
    delete state.budgets[state.activeMonth];
    const res = Storage.saveBudgets(state.budgets);
    if (!res.ok) showError(res.error);
    closeModal(dom.budgetModal);
    renderAll();
    showToast("Batas anggaran bulan ini dihapus.");
  }

  function handleConfirmDelete() {
    if (!state.pendingDelete) return;
    const { kind, id } = state.pendingDelete;
    state.pendingDelete = null;

    if (kind === "tx") {
      state.transactions = state.transactions.filter((item) => item.id !== id);
      const res = Storage.saveTransactions(state.transactions);
      if (!res.ok) showError(res.error);
      showToast("Transaksi dihapus.");
    } else if (kind === "bill") {
      state.bills = state.bills.filter((item) => item.id !== id);
      const res = Storage.saveBills(state.bills);
      if (!res.ok) showError(res.error);
      showToast("Tagihan dihapus.");
    } else if (kind === "goal") {
      state.goals = state.goals.filter((item) => item.id !== id);
      const res = Storage.saveGoals(state.goals);
      if (!res.ok) showError(res.error);
      showToast("Target tabungan dihapus.");
    } else if (kind === "all") {
      state.transactions = [];
      state.bills = [];
      state.budgets = {};
      state.goals = [];
      const res = Storage.clearAllData();
      if (!res.ok) showError(res.error);
      showToast("Semua data lokal telah dibersihkan.");
    }

    closeModal(dom.confirmModal);
    renderAll();
  }

  function handleToggleBill(billId) {
    const bill = state.bills.find((item) => item.id === billId);
    if (!bill) return;
    const paidMonths = Array.isArray(bill.paidMonths) ? bill.paidMonths.slice() : [];
    const idx = paidMonths.indexOf(state.activeMonth);
    if (idx === -1) {
      paidMonths.push(state.activeMonth);
      showToast(`Tagihan "${bill.name}" ditandai lunas.`);
    } else {
      paidMonths.splice(idx, 1);
      showToast(`Status lunas "${bill.name}" dibatalkan.`);
    }
    bill.paidMonths = paidMonths;
    const res = Storage.saveBills(state.bills);
    if (!res.ok) showError(res.error);
    renderAll();
  }

  function handleLoadSimulation() {
    const sim = Storage.buildSimulationData(state.activeMonth);
    state.transactions = sim.transactions;
    state.bills = sim.bills;
    state.budgets = { ...state.budgets, ...sim.budgets };
    state.goals = sim.goals;

    const results = [
      Storage.saveTransactions(state.transactions),
      Storage.saveBills(state.bills),
      Storage.saveBudgets(state.budgets),
      Storage.saveGoals(state.goals)
    ];
    const failed = results.find((r) => !r.ok);
    if (failed) showError(failed.error);
    renderAll();
    showToast("Data simulasi dimuat untuk bulan aktif.");
  }

  function handleExportCsv() {
    const visibleTx = filterAndSortTransactions(
      state.transactions,
      state.activeMonth,
      state.filters
    );
    if (visibleTx.length === 0) {
      showToast("Tidak ada transaksi untuk diekspor.");
      return;
    }
    const csv = buildCsvContent(visibleTx);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sakuin-transaksi-${state.activeMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Berhasil mengekspor ${visibleTx.length} transaksi ke CSV.`);
  }

  function resetFilters() {
    state.filters.query = "";
    state.filters.type = "all";
    state.filters.category = "all";
    state.filters.sort = "newest";
    dom.searchInput.value = "";
    dom.categoryFilter.value = "all";
    dom.sortSelect.value = "newest";
    for (const btn of dom.typeButtons) {
      const isAll = btn.dataset.filterType === "all";
      btn.classList.toggle("is-active", isAll);
      btn.setAttribute("aria-pressed", String(isAll));
    }
    renderAll();
  }

  function handleDelegatedAction(e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "edit-tx") {
      openTxModalForEdit(id, btn);
    } else if (action === "delete-tx") {
      const tx = state.transactions.find((item) => item.id === id);
      if (tx) openDeleteConfirm("tx", id, tx.title, btn);
    } else if (action === "toggle-bill") {
      handleToggleBill(id);
    } else if (action === "edit-bill") {
      openBillModalForEdit(id, btn);
    } else if (action === "delete-bill") {
      const bill = state.bills.find((item) => item.id === id);
      if (bill) openDeleteConfirm("bill", id, bill.name, btn);
    } else if (action === "deposit-goal") {
      openDepositModal(id, btn);
    } else if (action === "edit-goal") {
      openGoalModalForEdit(id, btn);
    } else if (action === "delete-goal") {
      const goal = state.goals.find((item) => item.id === id);
      if (goal) openDeleteConfirm("goal", id, goal.name, btn);
    }
  }

  function bindEvents() {
    dom.dismissErrorBtn.addEventListener("click", () => showError(null));

    for (const btn of dom.navButtons) {
      btn.addEventListener("click", () => switchView(btn.dataset.viewTarget));
    }

    dom.activeMonthInput.addEventListener("change", (e) => {
      if (e.target.value) {
        state.activeMonth = e.target.value;
        renderAll();
      }
    });

    dom.prevMonthBtn.addEventListener("click", () => {
      state.activeMonth = shiftMonth(state.activeMonth, -1);
      renderAll();
    });

    dom.nextMonthBtn.addEventListener("click", () => {
      state.activeMonth = shiftMonth(state.activeMonth, 1);
      renderAll();
    });

    const toggleTheme = () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      const res = Storage.saveTheme(nextTheme);
      if (!res.ok) showError(res.error);
    };
    dom.themeToggleBtn.addEventListener("click", toggleTheme);
    dom.mobileThemeBtn.addEventListener("click", toggleTheme);

    dom.sidebarAddTxBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));
    dom.openAddTxBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));
    dom.overviewEmptyAddBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));
    dom.emptyAddTxBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));

    dom.openAddBillBtn.addEventListener("click", (e) => openBillModalForCreate(e.currentTarget));
    dom.emptyAddBillBtn.addEventListener("click", (e) => openBillModalForCreate(e.currentTarget));

    dom.openAddGoalBtn.addEventListener("click", (e) => openGoalModalForCreate(e.currentTarget));
    dom.emptyAddGoalBtn.addEventListener("click", (e) => openGoalModalForCreate(e.currentTarget));

    dom.openBudgetBtn.addEventListener("click", (e) => openBudgetModal(e.currentTarget));
    dom.clearBudgetBtn.addEventListener("click", handleClearBudget);

    dom.loadDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.overviewLoadDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.overviewEmptyDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.emptyLoadDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.exportCsvBtn.addEventListener("click", handleExportCsv);
    dom.resetAllBtn.addEventListener("click", (e) => openDeleteConfirm("all", null, "", e.currentTarget));

    dom.txType.addEventListener("change", (e) => populateTxCategories(e.target.value));
    dom.txForm.addEventListener("submit", handleTxSubmit);
    dom.billForm.addEventListener("submit", handleBillSubmit);
    dom.goalForm.addEventListener("submit", handleGoalSubmit);
    dom.depositForm.addEventListener("submit", handleDepositSubmit);
    dom.budgetForm.addEventListener("submit", handleBudgetSubmit);
    dom.confirmDeleteBtn.addEventListener("click", handleConfirmDelete);

    dom.searchInput.addEventListener("input", (e) => {
      state.filters.query = e.target.value;
      renderAll();
    });

    for (const btn of dom.typeButtons) {
      btn.addEventListener("click", () => {
        state.filters.type = btn.dataset.filterType;
        for (const item of dom.typeButtons) {
          const active = item === btn;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        }
        renderAll();
      });
    }

    dom.categoryFilter.addEventListener("change", (e) => {
      state.filters.category = e.target.value;
      renderAll();
    });

    dom.sortSelect.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      renderAll();
    });

    dom.emptyResetFilterBtn.addEventListener("click", resetFilters);

    dom.txList.addEventListener("click", handleDelegatedAction);
    dom.overviewTxList.addEventListener("click", handleDelegatedAction);
    dom.billsList.addEventListener("click", handleDelegatedAction);
    dom.goalsList.addEventListener("click", handleDelegatedAction);

    document.addEventListener("click", (e) => {
      const closeBtn = e.target.closest("[data-close-modal]");
      if (closeBtn) {
        const modal = document.getElementById(closeBtn.dataset.closeModal);
        if (modal) closeModal(modal);
        return;
      }
      if (e.target.classList.contains("modal-backdrop")) {
        closeModal(e.target);
      }
    });

    document.addEventListener("keydown", (e) => {
      const open = getOpenModal();
      if (!open) return;
      if (e.key === "Escape") {
        closeModal(open);
        return;
      }
      if (e.key === "Tab") {
        const focusable = Array.from(
          open.querySelectorAll(
            'button:not([hidden]):not(:disabled), input:not([hidden]):not(:disabled), select:not([hidden]):not(:disabled)'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  function init() {
    cacheDom();
    dom.loadingState.hidden = false;

    const loaded = Storage.loadAllState();
    state.transactions = loaded.transactions;
    state.bills = loaded.bills;
    state.budgets = loaded.budgets;
    state.goals = loaded.goals;

    applyTheme(loaded.theme);
    populateCategoryFilter();
    populateTxCategories("pengeluaran");
    bindEvents();

    if (loaded.error) {
      showError(loaded.error);
      dom.storageStatusText.textContent = "Gangguan penyimpanan lokal terdeteksi";
    }

    dom.loadingState.hidden = true;
    switchView("overview");
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})(typeof window !== "undefined" ? window : globalThis);
