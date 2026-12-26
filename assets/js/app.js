/* Controller utama Sakuin: state aplikasi, kontrol modal CRUD, event listener, dan inisialisasi */
(function (global) {
  "use strict";

  const Storage = global.SakuinStorage;
  const Utils = global.SakuinUtils;
  const Views = global.SakuinViews;

  const state = {
    activeView: "overview",
    activeMonth: Storage.getCurrentMonthKey(),
    chartMode: "cashflow",
    analysisType: "pengeluaran",
    transactions: [],
    bills: [],
    budgets: {},
    goals: [],
    theme: "light",
    filters: { query: "", type: "all", category: "all", sort: "newest" },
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
    const byId = (id) => document.getElementById(id);

    dom.errorBanner = byId("app-error-banner");
    dom.errorMessage = byId("app-error-message");
    dom.dismissErrorBtn = byId("dismiss-error-btn");
    dom.loadingState = byId("app-loading-state");

    dom.pageTitle = byId("page-title");
    dom.pageSubtitle = byId("page-subtitle");
    dom.navButtons = Array.from(document.querySelectorAll("[data-view-target]"));
    dom.navBillsCount = byId("nav-bills-count");
    dom.views = {
      overview: byId("view-overview"),
      transactions: byId("view-transactions"),
      analysis: byId("view-analysis"),
      bills: byId("view-bills"),
      goals: byId("view-goals")
    };

    dom.activeMonthInput = byId("active-month");
    dom.activeMonthLabel = byId("active-month-label");
    dom.billsMonthLabel = byId("bills-month-label");
    dom.prevMonthBtn = byId("prev-month-btn");
    dom.nextMonthBtn = byId("next-month-btn");
    dom.themeToggleBtn = byId("theme-toggle-btn");
    dom.mobileThemeBtn = byId("mobile-theme-btn");
    dom.themeLabel = dom.themeToggleBtn.querySelector(".theme-label");

    dom.sidebarAddTxBtn = byId("sidebar-add-tx-btn");
    dom.openAddTxBtn = byId("open-add-tx-btn");
    dom.overviewEmptyAddBtn = byId("overview-empty-add-btn");
    dom.openBudgetBtn = byId("open-budget-btn");
    dom.openAddBillBtn = byId("open-add-bill-btn");
    dom.emptyAddBillBtn = byId("empty-add-bill-btn");
    dom.openAddGoalBtn = byId("open-add-goal-btn");
    dom.emptyAddGoalBtn = byId("empty-add-goal-btn");

    dom.summaryBalance = byId("summary-balance");
    dom.summaryIncome = byId("summary-income");
    dom.summaryExpense = byId("summary-expense");
    dom.heroUnpaidBills = byId("hero-unpaid-bills");
    dom.dailySafePill = byId("daily-safe-pill");
    dom.dailySafeNote = byId("daily-safe-note");

    dom.chartModeButtons = Array.from(document.querySelectorAll("[data-chart-mode]"));
    dom.chartPanelCashflow = byId("chart-panel-cashflow");
    dom.chartPanelDonut = byId("chart-panel-donut");
    dom.cashflowChartWrap = byId("cashflow-chart-wrap");
    dom.cfTotalExpense = byId("cf-total-expense");
    dom.cfTotalIncome = byId("cf-total-income");
    dom.cfDiffNote = byId("cf-diff-note");
    dom.overviewDonutLabel = byId("overview-donut-label");
    dom.overviewDonutTop = byId("overview-donut-top");
    dom.overviewDonutWrap = byId("overview-donut-wrap");
    dom.openAnalysisDetailBtn = byId("open-analysis-detail-btn");

    dom.analysisSubtitle = byId("analysis-subtitle");
    dom.analysisTypeButtons = Array.from(document.querySelectorAll("[data-analysis-type]"));
    dom.analysisDonutWrap = byId("analysis-donut-wrap");
    dom.analysisEmptyState = byId("analysis-empty-state");
    dom.analysisEmptyTitle = byId("analysis-empty-title");
    dom.analysisEmptyAddBtn = byId("analysis-empty-add-btn");
    dom.analysisCategoryList = byId("analysis-category-list");

    dom.budgetCaption = byId("budget-caption");
    dom.budgetBadge = byId("budget-badge");
    dom.budgetPercentText = byId("budget-percent-text");
    dom.budgetProgressWrap = byId("budget-progress-wrap");
    dom.budgetProgressFill = byId("budget-progress-fill");

    dom.overviewBillsSubtitle = byId("overview-bills-subtitle");
    dom.overviewBillsEmpty = byId("overview-bills-empty");
    dom.overviewBillsList = byId("overview-bills-list");

    dom.overviewGoalsSubtitle = byId("overview-goals-subtitle");
    dom.overviewGoalsEmpty = byId("overview-goals-empty");
    dom.overviewGoalsList = byId("overview-goals-list");

    dom.overviewRecentSubtitle = byId("overview-recent-subtitle");
    dom.overviewLoadDemoBtn = byId("overview-load-demo-btn");
    dom.overviewEmptyDemoBtn = byId("overview-empty-demo-btn");
    dom.overviewTxEmpty = byId("overview-tx-empty");
    dom.overviewTxList = byId("overview-tx-list");

    dom.ledgerCountText = byId("ledger-count-text");
    dom.loadDemoBtn = byId("load-demo-btn");
    dom.exportCsvBtn = byId("export-csv-btn");
    dom.resetAllBtn = byId("reset-all-btn");

    dom.searchInput = byId("search-input");
    dom.typeButtons = Array.from(document.querySelectorAll("[data-filter-type]"));
    dom.categoryFilter = byId("category-filter");
    dom.sortSelect = byId("sort-select");

    dom.txEmptyState = byId("tx-empty-state");
    dom.txEmptyTitle = byId("tx-empty-title");
    dom.txEmptyDesc = byId("tx-empty-desc");
    dom.emptyAddTxBtn = byId("empty-add-tx-btn");
    dom.emptyResetFilterBtn = byId("empty-reset-filter-btn");
    dom.emptyLoadDemoBtn = byId("empty-load-demo-btn");
    dom.txList = byId("tx-list");

    dom.billsSummaryText = byId("bills-summary-text");
    dom.billsCountOverdue = byId("bills-count-overdue");
    dom.billsCountPending = byId("bills-count-pending");
    dom.billsCountPaid = byId("bills-count-paid");
    dom.billsProgressWrap = byId("bills-progress-wrap");
    dom.billsProgressFill = byId("bills-progress-fill");
    dom.billsEmptyState = byId("bills-empty-state");
    dom.billsList = byId("bills-list");

    dom.goalsSummaryText = byId("goals-summary-text");
    dom.goalsTotalSaved = byId("goals-total-saved");
    dom.goalsTotalTarget = byId("goals-total-target");
    dom.goalsEmptyState = byId("goals-empty-state");
    dom.goalsList = byId("goals-list");

    dom.toast = byId("toast-region");
    dom.storageStatusText = byId("storage-status-text");

    dom.txModal = byId("tx-modal");
    dom.txModalTitle = byId("tx-modal-title");
    dom.txForm = byId("tx-form");
    dom.txType = byId("tx-type");
    dom.txTitle = byId("tx-title");
    dom.txAmount = byId("tx-amount");
    dom.txDate = byId("tx-date");
    dom.txCategory = byId("tx-category");
    dom.txNote = byId("tx-note");
    dom.txSubmitBtn = byId("tx-submit-btn");
    dom.txTitleError = byId("tx-title-error");
    dom.txAmountError = byId("tx-amount-error");
    dom.txDateError = byId("tx-date-error");

    dom.billModal = byId("bill-modal");
    dom.billModalTitle = byId("bill-modal-title");
    dom.billForm = byId("bill-form");
    dom.billName = byId("bill-name");
    dom.billAmount = byId("bill-amount");
    dom.billDueDay = byId("bill-due-day");
    dom.billSubmitBtn = byId("bill-submit-btn");
    dom.billNameError = byId("bill-name-error");
    dom.billAmountError = byId("bill-amount-error");
    dom.billDueError = byId("bill-due-error");

    dom.goalModal = byId("goal-modal");
    dom.goalModalTitle = byId("goal-modal-title");
    dom.goalForm = byId("goal-form");
    dom.goalName = byId("goal-name");
    dom.goalTarget = byId("goal-target");
    dom.goalSaved = byId("goal-saved");
    dom.goalDeadline = byId("goal-deadline");
    dom.goalSubmitBtn = byId("goal-submit-btn");
    dom.goalNameError = byId("goal-name-error");
    dom.goalTargetError = byId("goal-target-error");
    dom.goalSavedError = byId("goal-saved-error");

    dom.depositModal = byId("deposit-modal");
    dom.depositForm = byId("deposit-form");
    dom.depositGoalLabel = byId("deposit-goal-label");
    dom.depositAmount = byId("deposit-amount");
    dom.depositAmountError = byId("deposit-amount-error");

    dom.budgetModal = byId("budget-modal");
    dom.budgetModalMonth = byId("budget-modal-month");
    dom.budgetForm = byId("budget-form");
    dom.budgetLimitInput = byId("budget-limit");
    dom.budgetLimitError = byId("budget-limit-error");
    dom.clearBudgetBtn = byId("clear-budget-btn");

    dom.confirmModal = byId("confirm-modal");
    dom.confirmModalDesc = byId("confirm-modal-desc");
    dom.confirmDeleteBtn = byId("confirm-delete-btn");
  }

  function showError(message) {
    dom.errorMessage.textContent = message || "";
    dom.errorBanner.hidden = !message;
  }

  function showToast(message) {
    if (toastTimer) clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 3200);
  }

  function setFieldError(inputEl, errorEl, msg) {
    errorEl.textContent = msg;
    inputEl.classList.toggle("input-invalid", Boolean(msg));
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    const isDark = state.theme === "dark";
    dom.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    dom.themeToggleBtn.setAttribute("aria-label", isDark ? "Aktifkan tema terang" : "Aktifkan tema gelap");
    dom.mobileThemeBtn.setAttribute("aria-pressed", String(isDark));
    dom.themeLabel.textContent = isDark ? "Tema Terang" : "Tema Gelap";
  }

  function switchView(viewName) {
    if (!dom.views[viewName]) return;
    state.activeView = viewName;
    for (const [key, section] of Object.entries(dom.views)) {
      section.hidden = key !== viewName;
    }
    const meta = Utils.VIEW_META[viewName];
    dom.pageTitle.textContent = meta.title;
    dom.pageSubtitle.textContent = meta.subtitle;

    for (const btn of dom.navButtons) {
      if (!btn.classList.contains("nav-item") && !btn.classList.contains("bottom-nav-item")) continue;
      const active = btn.dataset.viewTarget === viewName;
      btn.classList.toggle("is-active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function populateCategoryFilter() {
    dom.categoryFilter.innerHTML = "";
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "all";
    defaultOpt.textContent = "Semua Kategori";
    dom.categoryFilter.appendChild(defaultOpt);
    for (const cat of Utils.ALL_CATEGORIES) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      dom.categoryFilter.appendChild(opt);
    }
    dom.categoryFilter.value = state.filters.category;
  }

  function populateTxCategories(type, selectedCategory) {
    const list = Utils.CATEGORIES[type] || Utils.CATEGORIES.pengeluaran;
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

  function renderAll() {
    const budgetLimit = state.budgets[state.activeMonth] || 0;
    const summary = Utils.computeMonthSummary(state.transactions, state.bills, budgetLimit, state.activeMonth);
    Views.renderSummary(dom, state, summary);
    Views.renderAnalyticsCard(dom, state, summary);
    Views.renderAnalysisView(dom, state);
    Views.renderBills(dom, state, summary);
    Views.renderGoals(dom, state);
    Views.renderTransactions(dom, state, summary);
  }

  // Kontrol modal & fokus keyboard
  function openModal(modalEl, focusTarget, triggerEl) {
    state.lastTriggerEl = triggerEl || document.activeElement;
    modalEl.hidden = false;
    if (focusTarget) focusTarget.focus();
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === "function") {
      state.lastTriggerEl.focus();
    }
    state.lastTriggerEl = null;
  }

  function getOpenModal() {
    const modals = [dom.txModal, dom.billModal, dom.goalModal, dom.depositModal, dom.budgetModal, dom.confirmModal];
    return modals.find((m) => !m.hidden) || null;
  }

  // Pembuka modal CRUD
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
    if (!tx) return;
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
    if (!bill) return;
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
    if (!goal) return;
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
    if (!goal) return;
    state.depositGoalId = goal.id;
    setFieldError(dom.depositAmount, dom.depositAmountError, "");
    const remaining = Math.max(0, Number(goal.targetAmount) - Number(goal.savedAmount));
    dom.depositGoalLabel.textContent = remaining > 0
      ? `Target "${goal.name}" masih kurang ${Utils.formatRupiah(remaining)}.`
      : `Target "${goal.name}" sudah tercapai. Anda tetap dapat menambah tabungan.`;
    dom.depositForm.reset();
    openModal(dom.depositModal, dom.depositAmount, triggerEl);
  }

  function openBudgetModal(triggerEl) {
    setFieldError(dom.budgetLimitInput, dom.budgetLimitError, "");
    dom.budgetModalMonth.textContent = Utils.formatMonthLabel(state.activeMonth);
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

  // Handler submit formulir CRUD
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
      state.transactions.push({ id: Utils.createId("tx"), type, title, amount, category, date, note });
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
      if (idx !== -1) state.bills[idx] = { ...state.bills[idx], name, amount, dueDay };
      showToast("Tagihan rutin diperbarui.");
    } else {
      state.bills.push({ id: Utils.createId("bill"), name, amount, dueDay, paidMonths: [] });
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
      if (idx !== -1) state.goals[idx] = { ...state.goals[idx], name, targetAmount, savedAmount, deadline };
      showToast("Target tabungan diperbarui.");
    } else {
      state.goals.push({ id: Utils.createId("goal"), name, targetAmount, savedAmount, deadline });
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
    showToast(`Setoran ${Utils.formatRupiah(amount)} ditambahkan ke "${goal.name}".`);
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

    const failed = [
      Storage.saveTransactions(state.transactions),
      Storage.saveBills(state.bills),
      Storage.saveBudgets(state.budgets),
      Storage.saveGoals(state.goals)
    ].find((r) => !r.ok);
    if (failed) showError(failed.error);
    renderAll();
    showToast("Data simulasi dimuat untuk bulan aktif.");
  }

  function handleExportCsv() {
    const visibleTx = Utils.filterAndSortTransactions(state.transactions, state.activeMonth, state.filters);
    if (visibleTx.length === 0) {
      showToast("Tidak ada transaksi untuk diekspor.");
      return;
    }
    const blob = new Blob([Utils.buildCsvContent(visibleTx)], { type: "text/csv;charset=utf-8;" });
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
    state.filters = { query: "", type: "all", category: "all", sort: "newest" };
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
    if (action === "edit-tx") openTxModalForEdit(id, btn);
    else if (action === "delete-tx") {
      const tx = state.transactions.find((item) => item.id === id);
      if (tx) openDeleteConfirm("tx", id, tx.title, btn);
    } else if (action === "toggle-bill") handleToggleBill(id);
    else if (action === "edit-bill") openBillModalForEdit(id, btn);
    else if (action === "delete-bill") {
      const bill = state.bills.find((item) => item.id === id);
      if (bill) openDeleteConfirm("bill", id, bill.name, btn);
    } else if (action === "deposit-goal") openDepositModal(id, btn);
    else if (action === "edit-goal") openGoalModalForEdit(id, btn);
    else if (action === "delete-goal") {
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
      state.activeMonth = Utils.shiftMonth(state.activeMonth, -1);
      renderAll();
    });
    dom.nextMonthBtn.addEventListener("click", () => {
      state.activeMonth = Utils.shiftMonth(state.activeMonth, 1);
      renderAll();
    });

    const toggleTheme = () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      const res = Storage.saveTheme(nextTheme);
      if (!res.ok) showError(res.error);
      renderAll();
    };
    dom.themeToggleBtn.addEventListener("click", toggleTheme);
    dom.mobileThemeBtn.addEventListener("click", toggleTheme);

    for (const btn of dom.chartModeButtons) {
      btn.addEventListener("click", () => {
        state.chartMode = btn.dataset.chartMode;
        renderAll();
      });
    }
    dom.openAnalysisDetailBtn.addEventListener("click", () => {
      state.analysisType = state.chartMode === "pemasukan" ? "pemasukan" : "pengeluaran";
      switchView("analysis");
      Views.renderAnalysisView(dom, state);
    });
    for (const btn of dom.analysisTypeButtons) {
      btn.addEventListener("click", () => {
        state.analysisType = btn.dataset.analysisType;
        Views.renderAnalysisView(dom, state);
      });
    }
    dom.analysisEmptyAddBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));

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
      if (e.target.classList.contains("modal-backdrop")) closeModal(e.target);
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
          open.querySelectorAll('button:not([hidden]):not(:disabled), input:not([hidden]):not(:disabled), select:not([hidden]):not(:disabled)')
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
