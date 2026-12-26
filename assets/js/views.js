/* Modul khusus render tampilan tiap halaman: Ringkasan, Analisis, Transaksi, Tagihan, Target Tabungan */
(function (global) {
  "use strict";

  const Utils = global.SakuinUtils;
  const Charts = global.SakuinCharts;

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
    const dateText = Utils.formatDateDisplay(tx.date);
    metaEl.textContent = tx.note ? `${dateText} | ${tx.note}` : dateText;
    mainDiv.append(titleLine, metaEl);

    const rightDiv = document.createElement("div");
    rightDiv.className = "tx-right";
    const amountEl = document.createElement("span");
    const isIncome = tx.type === "pemasukan";
    amountEl.className = `tx-amount tabular-nums ${isIncome ? "flow-income" : "flow-expense"}`;
    amountEl.textContent = `${isIncome ? "+" : "-"}${Utils.formatRupiah(tx.amount)}`;

    rightDiv.append(amountEl, createActionIcons("edit-tx", "delete-tx", tx.id, `transaksi ${tx.title}`));
    li.append(mainDiv, rightDiv);
    return li;
  }

  function renderSummary(dom, state, summary) {
    const monthLabel = Utils.formatMonthLabel(state.activeMonth);
    dom.activeMonthInput.value = state.activeMonth;
    dom.activeMonthLabel.textContent = monthLabel;
    dom.billsMonthLabel.textContent = monthLabel;

    const sign = summary.balance < 0 ? "-" : "";
    dom.summaryBalance.textContent = `${sign}${Utils.formatRupiah(Math.abs(summary.balance))}`;
    dom.summaryIncome.textContent = `+${Utils.formatRupiah(summary.income)}`;
    dom.summaryExpense.textContent = `-${Utils.formatRupiah(summary.expense)}`;
    dom.heroUnpaidBills.textContent = Utils.formatRupiah(summary.unpaidTotal);

    if (summary.disposableAfterBills > 0) {
      dom.dailySafePill.textContent = `Jatah harian: ${Utils.formatRupiah(summary.dailySafe)}`;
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
      dom.budgetCaption.textContent = `${Utils.formatRupiah(summary.expense)} dari ${Utils.formatRupiah(summary.limit)}`;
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

  function renderAnalyticsCard(dom, state, summary) {
    const mode = state.chartMode;
    for (const btn of dom.chartModeButtons) {
      const active = btn.dataset.chartMode === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    }

    if (mode === "cashflow") {
      dom.chartPanelCashflow.hidden = false;
      dom.chartPanelDonut.hidden = true;

      const cf = Utils.computeWeeklyCashflow(state.transactions, state.activeMonth);
      Charts.renderCashflowBarChart(dom.cashflowChartWrap, cf);
      dom.cfTotalExpense.textContent = Utils.formatRupiah(summary.expense);
      dom.cfTotalIncome.textContent = Utils.formatRupiah(summary.income);

      const prevMonth = Utils.shiftMonth(state.activeMonth, -1);
      const prevSummary = Utils.computeMonthSummary(state.transactions, state.bills, 0, prevMonth);
      if (prevSummary.monthTxCount > 0) {
        const diff = summary.balance - prevSummary.balance;
        dom.cfDiffNote.hidden = false;
        dom.cfDiffNote.classList.remove("is-up", "is-down");
        if (diff >= 0) {
          dom.cfDiffNote.classList.add("is-up");
          dom.cfDiffNote.textContent = `Selisih bersih vs bulan lalu: +${Utils.formatRupiah(diff)}`;
        } else {
          dom.cfDiffNote.classList.add("is-down");
          dom.cfDiffNote.textContent = `Selisih bersih vs bulan lalu: -${Utils.formatRupiah(Math.abs(diff))}`;
        }
      } else {
        dom.cfDiffNote.hidden = true;
      }
      return;
    }

    dom.chartPanelCashflow.hidden = true;
    dom.chartPanelDonut.hidden = false;

    const isIncome = mode === "pemasukan";
    const { items, grandTotal } = Utils.computeTypeBreakdown(state.transactions, state.activeMonth, mode);
    dom.overviewDonutLabel.textContent = isIncome
      ? "Kategori Pemasukan Terbesar:"
      : "Kategori Pengeluaran Terbesar:";

    dom.overviewDonutTop.innerHTML = "";
    if (items.length === 0) {
      dom.overviewDonutTop.textContent = isIncome
        ? "Belum ada pemasukan bulan ini"
        : "Belum ada pengeluaran bulan ini";
    } else {
      items.slice(0, 3).forEach((item, idx, arr) => {
        const span = document.createElement("span");
        span.style.color = state.theme === "dark" ? item.color.textDark : item.color.textLight;
        span.textContent = item.category;
        dom.overviewDonutTop.appendChild(span);
        if (idx < arr.length - 1) {
          dom.overviewDonutTop.appendChild(document.createTextNode(", "));
        }
      });
    }

    Charts.renderDonutSvg(dom.overviewDonutWrap, items, grandTotal, "Total", "", 220);
  }

  function renderAnalysisView(dom, state) {
    const type = state.analysisType;
    const isIncome = type === "pemasukan";
    dom.analysisSubtitle.textContent = `Rincian kategori pengeluaran dan pemasukan bulan ${Utils.formatMonthLabel(state.activeMonth)}`;

    for (const btn of dom.analysisTypeButtons) {
      const active = btn.dataset.analysisType === type;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    const { items, grandTotal } = Utils.computeTypeBreakdown(state.transactions, state.activeMonth, type);
    const centerTitle = isIncome ? "Total Pemasukan" : "Total Pengeluaran";
    Charts.renderDonutSvg(dom.analysisDonutWrap, items, grandTotal, centerTitle, `${items.length} kategori`, 250);

    dom.analysisCategoryList.innerHTML = "";
    if (items.length === 0) {
      dom.analysisEmptyState.hidden = false;
      dom.analysisEmptyTitle.textContent = isIncome
        ? "Belum ada pemasukan pada bulan ini."
        : "Belum ada pengeluaran pada bulan ini.";
      return;
    }

    dom.analysisEmptyState.hidden = true;
    for (const item of items) {
      const li = document.createElement("li");
      li.className = "analysis-cat-row";

      const left = document.createElement("div");
      left.className = "analysis-cat-left";

      const badge = document.createElement("span");
      badge.className = "cat-icon-badge";
      badge.style.backgroundColor = item.color.stroke;
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = item.category.charAt(0).toUpperCase();

      const info = document.createElement("div");
      info.className = "analysis-cat-info";
      const name = document.createElement("p");
      name.className = "analysis-cat-name";
      name.textContent = item.category;
      const meta = document.createElement("p");
      meta.className = "analysis-cat-meta";
      meta.textContent = `${item.count} Transaksi (${item.percent}%)`;
      info.append(name, meta);

      left.append(badge, info);

      const amt = document.createElement("span");
      amt.className = "analysis-cat-amount tabular-nums";
      amt.textContent = `${isIncome ? "+" : "-"} ${Utils.formatRupiah(item.amount)}`;

      li.append(left, amt);
      dom.analysisCategoryList.appendChild(li);
    }
  }

  function renderBills(dom, state, summary) {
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

    const summaryStr = summary.unpaidCount > 0
      ? `${summary.unpaidCount} belum lunas (${Utils.formatRupiah(summary.unpaidTotal)})`
      : "Semua tagihan bulan ini sudah lunas";
    dom.billsSummaryText.textContent = summaryStr;
    dom.overviewBillsSubtitle.textContent = summaryStr;

    for (const bill of sortedBills) {
      const isPaid = Array.isArray(bill.paidMonths) && bill.paidMonths.includes(state.activeMonth);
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
      amt.textContent = Utils.formatRupiah(bill.amount);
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

    for (const bill of sortedBills.slice(0, 3)) {
      const isPaid = Array.isArray(bill.paidMonths) && bill.paidMonths.includes(state.activeMonth);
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
      amt.textContent = Utils.formatRupiah(bill.amount);
      li.append(left, amt);
      dom.overviewBillsList.appendChild(li);
    }
  }

  function renderGoals(dom, state) {
    dom.goalsList.innerHTML = "";
    dom.overviewGoalsList.innerHTML = "";

    let totalSaved = 0;
    let totalTarget = 0;
    for (const g of state.goals) {
      totalSaved += Number(g.savedAmount) || 0;
      totalTarget += Number(g.targetAmount) || 0;
    }

    dom.goalsTotalSaved.textContent = Utils.formatRupiah(totalSaved);
    dom.goalsTotalTarget.textContent = Utils.formatRupiah(totalTarget);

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
    dom.overviewGoalsSubtitle.textContent = `${Utils.formatRupiah(totalSaved)} terkumpul`;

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
      meta.textContent = goal.deadline ? `Target: ${Utils.formatDateDisplay(goal.deadline)}` : "Tanpa batas tanggal";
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
      figures.textContent = `${Utils.formatRupiah(saved)} dari ${Utils.formatRupiah(target)}`;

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

  function renderTransactions(dom, state, summary) {
    const visibleTx = Utils.filterAndSortTransactions(state.transactions, state.activeMonth, state.filters);
    const monthRecent = Utils.filterAndSortTransactions(state.transactions, state.activeMonth, {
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
      dom.overviewRecentSubtitle.textContent = `${monthRecent.length} catatan terakhir pada ${Utils.formatMonthLabel(state.activeMonth)}`;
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
        dom.txEmptyTitle.textContent = `Belum ada transaksi pada ${Utils.formatMonthLabel(state.activeMonth)}.`;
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

  global.SakuinViews = {
    renderSummary,
    renderAnalyticsCard,
    renderAnalysisView,
    renderBills,
    renderGoals,
    renderTransactions
  };
})(typeof window !== "undefined" ? window : globalThis);
