/* Controller utama Sakuin: state aplikasi, kontrol modal CRUD, event listener, dan inisialisasi */
(function (global) {
  "use strict";

  const Storage = global.SakuinStorage;
  const Utils = global.SakuinUtils;
  const Views = global.SakuinViews;
  const ReceiptParser = global.SakuinReceiptParser;
  const ReceiptOCR = global.SakuinReceiptOCR;
  const Sidebar = global.SakuinSidebar;
  const Fab = global.SakuinFab;

  const state = {
    activeView: "overview",
    activeMonth: Storage.getCurrentMonthKey(),
    chartMode: "cashflow",
    analysisType: "pengeluaran",
    transactions: [],
    bills: [],
    theme: "light",
    filters: { query: "", type: "all", category: "all", sort: "newest" },
    editingTxId: null,
    editingBillId: null,
    scanType: "pengeluaran",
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
      bills: byId("view-bills")
    };

    dom.activeMonthInput = byId("active-month");
    dom.activeMonthLabel = byId("active-month-label");
    dom.billsMonthLabel = byId("bills-month-label");
    dom.prevMonthBtn = byId("prev-month-btn");
    dom.nextMonthBtn = byId("next-month-btn");
    dom.themeToggleBtn = byId("theme-toggle-btn");
    dom.mobileThemeBtn = byId("mobile-theme-btn");
    dom.themeLabel = dom.themeToggleBtn.querySelector(".theme-label");

    dom.sidebarScanBtn = byId("sidebar-scan-btn");
    dom.mobileScanBtn = byId("mobile-scan-btn");
    dom.txScanBtn = byId("tx-scan-btn");
    dom.openAddTxBtn = byId("open-add-tx-btn");

    dom.scanModal = byId("scan-modal");
    dom.scanErrorBox = byId("scan-error-box");
    dom.scanErrorText = byId("scan-error-text");
    dom.scanCameraFileInput = byId("scan-camera-file-input");
    dom.scanGalleryInput = byId("scan-gallery-input");
    dom.scanStageSource = byId("scan-stage-source");
    dom.scanSourceGrid = dom.scanStageSource.querySelector(".scan-source-grid");
    dom.scanTypeButtons = Array.from(document.querySelectorAll("[data-scan-type]"));
    dom.scanTypeSelect = byId("scan-type-select");
    dom.scanStageCamera = byId("scan-stage-camera");
    dom.scanStagePreview = byId("scan-stage-preview");
    dom.scanStageLoading = byId("scan-stage-loading");
    dom.scanVerifyForm = byId("scan-verify-form");
    dom.scanOpenCameraBtn = byId("scan-open-camera-btn");
    dom.scanOpenGalleryBtn = byId("scan-open-gallery-btn");
    dom.scanVideo = byId("scan-video");
    dom.scanCancelCameraBtn = byId("scan-cancel-camera-btn");
    dom.scanCaptureBtn = byId("scan-capture-btn");
    dom.scanPreviewImg = byId("scan-preview-img");
    dom.scanRetakeBtn = byId("scan-retake-btn");
    dom.scanStartOcrBtn = byId("scan-start-ocr-btn");
    dom.scanLoadingText = byId("scan-loading-text");
    dom.scanProgressWrap = byId("scan-progress-wrap");
    dom.scanProgressFill = byId("scan-progress-fill");
    dom.scanLoadingPct = byId("scan-loading-pct");
    dom.scanTitle = byId("scan-title");
    dom.scanAmount = byId("scan-amount");
    dom.scanDate = byId("scan-date");
    dom.scanCategory = byId("scan-category");
    dom.scanNote = byId("scan-note");
    dom.scanTitleError = byId("scan-title-error");
    dom.scanAmountError = byId("scan-amount-error");
    dom.scanDateError = byId("scan-date-error");
    dom.scanItemsList = byId("scan-items-list");
    dom.scanRawText = byId("scan-raw-text");
    dom.scanAgainBtn = byId("scan-again-btn");
    dom.overviewEmptyAddBtn = byId("overview-empty-add-btn");
    dom.openAddBillBtn = byId("open-add-bill-btn");
    dom.emptyAddBillBtn = byId("empty-add-bill-btn");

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
    dom.budgetNote = byId("budget-note");

    dom.overviewBillsSubtitle = byId("overview-bills-subtitle");
    dom.overviewBillsEmpty = byId("overview-bills-empty");
    dom.overviewBillsList = byId("overview-bills-list");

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
    const summary = Utils.computeMonthSummary(state.transactions, state.bills, state.activeMonth);
    Views.renderSummary(dom, state, summary);
    Views.renderAnalyticsCard(dom, state, summary);
    Views.renderAnalysisView(dom, state);
    Views.renderBills(dom, state, summary);
    Views.renderTransactions(dom, state, summary);
  }

  // Kontrol modal & fokus keyboard
  function openModal(modalEl, focusTarget, triggerEl) {
    state.lastTriggerEl = triggerEl || document.activeElement;
    modalEl.hidden = false;
    if (focusTarget) focusTarget.focus();
  }

  function closeModal(modalEl) {
    if (modalEl === dom.scanModal && ReceiptOCR) {
      ReceiptOCR.cleanupAll(dom.scanVideo, dom.scanPreviewImg);
    }
    modalEl.hidden = true;
    if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === "function") {
      state.lastTriggerEl.focus();
    }
    state.lastTriggerEl = null;
  }

  function getOpenModal() {
    const modals = [dom.txModal, dom.billModal, dom.scanModal, dom.confirmModal];
    return modals.find((m) => !m.hidden) || null;
  }

  // Alur Scan Receipt (Kamera / Galeri -> Preview -> OCR Tesseract.js -> Verifikasi -> Simpan tanpa gambar)
  function setScanStage(stage) {
    dom.scanStageSource.hidden = stage !== "source";
    dom.scanStageCamera.hidden = stage !== "camera";
    dom.scanStagePreview.hidden = stage !== "preview";
    dom.scanStageLoading.hidden = stage !== "loading";
    dom.scanVerifyForm.hidden = stage !== "verify";
  }

  function setScanError(message) {
    dom.scanErrorText.textContent = message || "";
    dom.scanErrorBox.hidden = !message;
  }

  function setScanType(type) {
    state.scanType = type === "pemasukan" ? "pemasukan" : "pengeluaran";
    for (const btn of dom.scanTypeButtons) {
      const active = btn.dataset.scanType === state.scanType;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    if (dom.scanTypeSelect) {
      dom.scanTypeSelect.value = state.scanType;
    }
  }

  function populateScanCategories(selected, typeOverride) {
    const activeType = typeOverride || state.scanType || "pengeluaran";
    const list = Utils.CATEGORIES[activeType] || Utils.CATEGORIES.pengeluaran;
    dom.scanCategory.innerHTML = "";
    for (const cat of list) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      dom.scanCategory.appendChild(opt);
    }
    if (selected && list.includes(selected)) {
      dom.scanCategory.value = selected;
    }
  }

  function resetScanVerifyFields() {
    dom.scanTitle.value = "";
    dom.scanAmount.value = "";
    dom.scanDate.value = "";
    dom.scanNote.value = "";
    dom.scanRawText.textContent = "";
    dom.scanItemsList.innerHTML = "";
    setFieldError(dom.scanTitle, dom.scanTitleError, "");
    setFieldError(dom.scanAmount, dom.scanAmountError, "");
    setFieldError(dom.scanDate, dom.scanDateError, "");
  }

  function openScanModal(triggerEl, preferredSource) {
    ReceiptOCR.cleanupAll(dom.scanVideo, dom.scanPreviewImg);
    setScanError("");
    setScanType("pengeluaran");
    resetScanVerifyFields();
    dom.scanCameraFileInput.value = "";
    dom.scanGalleryInput.value = "";

    const showCameraOnly = preferredSource === "camera";
    const showGalleryOnly = preferredSource === "gallery";
    dom.scanOpenCameraBtn.hidden = showGalleryOnly;
    dom.scanOpenGalleryBtn.hidden = showCameraOnly;
    if (dom.scanSourceGrid) {
      dom.scanSourceGrid.classList.toggle("is-single", showCameraOnly || showGalleryOnly);
    }

    setScanStage("source");
    const focusEl = showGalleryOnly
      ? dom.scanOpenGalleryBtn
      : showCameraOnly
        ? dom.scanOpenCameraBtn
        : dom.scanTypeButtons[0] || dom.scanOpenCameraBtn;
    openModal(dom.scanModal, focusEl, triggerEl);
  }

  async function handleStartCamera() {
    setScanError("");
    if (!ReceiptOCR.supportsLiveCamera()) {
      dom.scanCameraFileInput.click();
      return;
    }
    setScanStage("camera");
    try {
      await ReceiptOCR.startRearCamera(dom.scanVideo);
    } catch (error) {
      ReceiptOCR.stopCamera(dom.scanVideo);
      setScanStage("source");
      setScanError("Izin kamera ditolak atau tidak tersedia. Gunakan upload galeri atau kamera bawaan perangkat.");
    }
  }

  async function handleCapturePhoto() {
    setScanError("");
    try {
      const blob = await ReceiptOCR.captureFrameToBlob(dom.scanVideo);
      ReceiptOCR.stopCamera(dom.scanVideo);
      ReceiptOCR.setPreviewImage(blob, dom.scanPreviewImg);
      setScanStage("preview");
    } catch (error) {
      setScanError(error.message || "Gagal mengambil foto dari kamera.");
    }
  }

  function handleFileSelected(file) {
    setScanError("");
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) {
      setScanError("File yang dipilih bukan gambar. Gunakan format JPG, PNG, atau WebP.");
      return;
    }
    ReceiptOCR.stopCamera(dom.scanVideo);
    ReceiptOCR.setPreviewImage(file, dom.scanPreviewImg);
    setScanStage("preview");
  }

  async function handleStartOcr() {
    const blob = ReceiptOCR.getSelectedImage();
    if (!blob) {
      setScanError("Belum ada gambar struk untuk dipindai.");
      setScanStage("source");
      return;
    }
    setScanError("");
    setScanStage("loading");
    dom.scanProgressFill.style.width = "5%";
    dom.scanProgressWrap.setAttribute("aria-valuenow", "5");
    dom.scanLoadingPct.textContent = "5%";

    try {
      const rawText = await ReceiptOCR.runOcr(blob, (info) => {
        dom.scanLoadingText.textContent = info.status;
        dom.scanProgressFill.style.width = `${info.progress}%`;
        dom.scanProgressWrap.setAttribute("aria-valuenow", String(info.progress));
        dom.scanLoadingPct.textContent = `${info.progress}%`;
      });

      // Buang gambar segera setelah OCR selesai agar memori & storage tetap ringan
      ReceiptOCR.clearPreviewImage(dom.scanPreviewImg);

      const parsed = ReceiptParser.parseReceiptText(rawText, state.scanType);

      resetScanVerifyFields();
      dom.scanTypeSelect.value = state.scanType;
      // Hanya isi dari hasil OCR; biarkan kosong jika tidak terbaca agar pengguna mengisi sendiri
      dom.scanTitle.value = parsed.storeName || "";
      dom.scanAmount.value = parsed.total > 0 ? String(parsed.total) : "";
      dom.scanDate.value = parsed.date || "";
      populateScanCategories(parsed.category, state.scanType);
      dom.scanNote.value = parsed.itemsNote || "";
      dom.scanRawText.textContent = parsed.rawText;

      dom.scanItemsList.innerHTML = "";
      for (const item of parsed.items) {
        const li = document.createElement("li");
        li.textContent = `${item.name} (${Utils.formatRupiah(item.amount)})`;
        dom.scanItemsList.appendChild(li);
      }

      if (!parsed.hasUsefulData) {
        setScanError("Sebagian teks terbaca tetapi nominal atau nama toko belum terdeteksi. Silakan isi manual.");
      }

      setScanStage("verify");
      dom.scanTitle.focus();
    } catch (error) {
      ReceiptOCR.clearPreviewImage(dom.scanPreviewImg);
      setScanStage("source");
      setScanError(error.message || "Gagal memindai struk. Coba gunakan foto yang lebih jelas.");
    }
  }

  function handleScanVerifySubmit(event) {
    event.preventDefault();
    const title = dom.scanTitle.value.trim();
    const amount = Number(dom.scanAmount.value);
    const date = dom.scanDate.value;
    const category = dom.scanCategory.value;
    const note = dom.scanNote.value.trim();

    let hasError = false;
    setFieldError(dom.scanTitle, dom.scanTitleError, title ? "" : "Nama toko atau keterangan wajib diisi.");
    if (!title) hasError = true;
    const validAmt = Number.isFinite(amount) && amount > 0;
    setFieldError(dom.scanAmount, dom.scanAmountError, validAmt ? "" : "Masukkan nominal lebih dari Rp 0.");
    if (!validAmt) hasError = true;
    setFieldError(dom.scanDate, dom.scanDateError, date ? "" : "Pilih tanggal transaksi.");
    if (!date) hasError = true;
    if (hasError) return;

    const txType = dom.scanTypeSelect.value === "pemasukan" ? "pemasukan" : "pengeluaran";
    state.transactions.push({
      id: Utils.createId("tx"),
      type: txType,
      title,
      amount,
      category,
      date,
      note
    });
    state.activeMonth = date.slice(0, 7);

    const res = Storage.saveTransactions(state.transactions);
    if (!res.ok) showError(res.error);

    closeModal(dom.scanModal);
    renderAll();
    showToast(
      txType === "pemasukan"
        ? "Pemasukan dari bukti berhasil disimpan."
        : "Pengeluaran dari struk berhasil disimpan."
    );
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

  function openDeleteConfirm(kind, id, labelText, triggerEl) {
    state.pendingDelete = { kind, id };
    if (kind === "all") {
      dom.confirmModalDesc.textContent =
        "Semua transaksi dan tagihan rutin yang tersimpan di browser ini akan dihapus permanen.";
    } else if (kind === "bill") {
      dom.confirmModalDesc.textContent = `Hapus tagihan "${labelText}" dari daftar tagihan rutin?`;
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
    } else if (kind === "all") {
      state.transactions = [];
      state.bills = [];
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

    const failed = [
      Storage.saveTransactions(state.transactions),
      Storage.saveBills(state.bills)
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

    if (dom.sidebarScanBtn) dom.sidebarScanBtn.addEventListener("click", (e) => openScanModal(e.currentTarget));
    if (dom.mobileScanBtn) dom.mobileScanBtn.addEventListener("click", (e) => openScanModal(e.currentTarget));
    if (dom.txScanBtn) dom.txScanBtn.addEventListener("click", (e) => openScanModal(e.currentTarget));
    if (dom.openAddTxBtn) dom.openAddTxBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));

    for (const btn of dom.scanTypeButtons) {
      btn.addEventListener("click", () => setScanType(btn.dataset.scanType));
    }
    dom.scanTypeSelect.addEventListener("change", (e) => {
      setScanType(e.target.value);
      populateScanCategories("", state.scanType);
    });
    dom.scanOpenCameraBtn.addEventListener("click", handleStartCamera);
    dom.scanOpenGalleryBtn.addEventListener("click", () => dom.scanGalleryInput.click());
    dom.scanCameraFileInput.addEventListener("change", (e) => handleFileSelected(e.target.files[0]));
    dom.scanGalleryInput.addEventListener("change", (e) => handleFileSelected(e.target.files[0]));
    dom.scanCancelCameraBtn.addEventListener("click", () => {
      ReceiptOCR.stopCamera(dom.scanVideo);
      setScanStage("source");
    });
    dom.scanCaptureBtn.addEventListener("click", handleCapturePhoto);
    dom.scanRetakeBtn.addEventListener("click", () => {
      ReceiptOCR.clearPreviewImage(dom.scanPreviewImg);
      dom.scanCameraFileInput.value = "";
      dom.scanGalleryInput.value = "";
      setScanStage("source");
    });
    dom.scanAgainBtn.addEventListener("click", () => {
      setScanError("");
      resetScanVerifyFields();
      setScanStage("source");
    });
    dom.scanStartOcrBtn.addEventListener("click", handleStartOcr);
    dom.scanVerifyForm.addEventListener("submit", handleScanVerifySubmit);
    dom.overviewEmptyAddBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));
    dom.emptyAddTxBtn.addEventListener("click", (e) => openTxModalForCreate(e.currentTarget));
    dom.openAddBillBtn.addEventListener("click", (e) => openBillModalForCreate(e.currentTarget));
    dom.emptyAddBillBtn.addEventListener("click", (e) => openBillModalForCreate(e.currentTarget));

    dom.loadDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.overviewLoadDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.overviewEmptyDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.emptyLoadDemoBtn.addEventListener("click", handleLoadSimulation);
    dom.exportCsvBtn.addEventListener("click", handleExportCsv);
    dom.resetAllBtn.addEventListener("click", (e) => openDeleteConfirm("all", null, "", e.currentTarget));

    dom.txType.addEventListener("change", (e) => populateTxCategories(e.target.value));
    dom.txForm.addEventListener("submit", handleTxSubmit);
    dom.billForm.addEventListener("submit", handleBillSubmit);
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

    applyTheme(loaded.theme);
    populateCategoryFilter();
    populateTxCategories("pengeluaran");
    bindEvents();

    if (Sidebar && typeof Sidebar.init === "function") {
      Sidebar.init();
    }

    if (Fab && typeof Fab.create === "function") {
      Fab.create({
        id: "quick-action-fab",
        openLabel: "Buka menu aksi cepat",
        closeLabel: "Tutup menu aksi cepat",
        menuLabel: "Menu aksi cepat Sakuin",
        items: [
          {
            id: "fab-upload-image",
            label: "Upload Gambar",
            iconSvg:
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
              '<rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.9"/>' +
              '<circle cx="8.5" cy="9.5" r="1.5" stroke="currentColor" stroke-width="1.7"/>' +
              '<path d="M21 16l-5-5-4 4-2-2-7 7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
              "</svg>",
            onSelect: (trigger) => openScanModal(trigger, "gallery")
          },
          {
            id: "fab-take-photo",
            label: "Ambil Foto",
            iconSvg:
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
              '<path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' +
              '<circle cx="12" cy="13" r="3.5" stroke="currentColor" stroke-width="1.9"/>' +
              "</svg>",
            onSelect: (trigger) => openScanModal(trigger, "camera")
          },
          {
            id: "fab-add-tx",
            label: "Catat Transaksi",
            variant: "primary",
            iconSvg:
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
              '<path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' +
              "</svg>",
            onSelect: (trigger) => openTxModalForCreate(trigger)
          }
        ]
      });
    }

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
