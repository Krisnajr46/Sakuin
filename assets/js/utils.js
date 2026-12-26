/* Konstanta kategori, palet grafik, format Rupiah/tanggal, kalkulasi, filter, dan ekspor CSV */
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

  const EXPENSE_PALETTE = [
    { stroke: "#EAB308", textLight: "#9A6700", textDark: "#FACC15" },
    { stroke: "#2563EB", textLight: "#1D4ED8", textDark: "#60A5FA" },
    { stroke: "#EC4899", textLight: "#BE185D", textDark: "#F472B6" },
    { stroke: "#F97316", textLight: "#C2410C", textDark: "#FB923C" },
    { stroke: "#16A34A", textLight: "#15803D", textDark: "#4ADE80" },
    { stroke: "#0D9488", textLight: "#0F766E", textDark: "#2DD4BF" },
    { stroke: "#64748B", textLight: "#475569", textDark: "#94A3B8" }
  ];

  const INCOME_PALETTE = [
    { stroke: "#16A34A", textLight: "#15803D", textDark: "#4ADE80" },
    { stroke: "#0D9488", textLight: "#0F766E", textDark: "#2DD4BF" },
    { stroke: "#2563EB", textLight: "#1D4ED8", textDark: "#60A5FA" },
    { stroke: "#EAB308", textLight: "#9A6700", textDark: "#FACC15" }
  ];

  const VIEW_META = {
    overview: {
      title: "Ringkasan Keuangan",
      subtitle: "Pantau saldo, jatah harian, dan tagihan kos bulan ini"
    },
    transactions: {
      title: "Riwayat Transaksi",
      subtitle: "Cari, filter, ubah, dan ekspor catatan pemasukan maupun pengeluaran"
    },
    analysis: {
      title: "Analisis",
      subtitle: "Rincian kategori pengeluaran dan pemasukan bulan aktif"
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

  function formatCompactRupiah(amount) {
    const val = Number(amount) || 0;
    if (val === 0) return "0";
    if (val >= 1000000) {
      const jt = val / 1000000;
      const formatted = Number.isInteger(jt) ? String(jt) : jt.toFixed(1).replace(".", ",");
      return `Rp ${formatted}jt`;
    }
    if (val >= 1000) {
      return `Rp ${Math.round(val / 1000)}rb`;
    }
    return `Rp ${val}`;
  }

  function formatMonthLabel(monthKey) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return "";
    const [year, month] = monthKey.split("-").map(Number);
    return new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric"
    }).format(new Date(year, month - 1, 1));
  }

  function formatDateDisplay(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || "";
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(new Date(year, month - 1, day));
  }

  function shiftMonth(monthKey, delta) {
    const [year, month] = monthKey.split("-").map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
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

  function computeTypeBreakdown(transactions, monthKey, type) {
    const map = new Map();
    let grandTotal = 0;

    for (const tx of transactions) {
      if (!tx.date || !tx.date.startsWith(monthKey) || tx.type !== type) continue;
      const amt = Number(tx.amount) || 0;
      const cat = tx.category || "Lainnya";
      const prev = map.get(cat) || { amount: 0, count: 0 };
      map.set(cat, { amount: prev.amount + amt, count: prev.count + 1 });
      grandTotal += amt;
    }

    const palette = type === "pemasukan" ? INCOME_PALETTE : EXPENSE_PALETTE;
    const items = Array.from(map.entries())
      .map(([category, info]) => ({
        category,
        amount: info.amount,
        count: info.count,
        percent: grandTotal > 0 ? Number(((info.amount / grandTotal) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.amount - a.amount)
      .map((item, idx) => ({
        ...item,
        color: palette[idx % palette.length]
      }));

    return { items, grandTotal };
  }

  function computeCategoryBreakdown(transactions, monthKey) {
    return computeTypeBreakdown(transactions, monthKey, "pengeluaran");
  }

  function computeWeeklyCashflow(transactions, monthKey) {
    const buckets = [
      { label: "1-7", income: 0, expense: 0 },
      { label: "8-14", income: 0, expense: 0 },
      { label: "15-21", income: 0, expense: 0 },
      { label: "22-28", income: 0, expense: 0 },
      { label: "29-31", income: 0, expense: 0 }
    ];

    for (const tx of transactions) {
      if (!tx.date || !tx.date.startsWith(monthKey)) continue;
      const day = Number(tx.date.slice(8, 10)) || 1;
      const idx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : day <= 28 ? 3 : 4;
      const amt = Number(tx.amount) || 0;
      if (tx.type === "pemasukan") buckets[idx].income += amt;
      else buckets[idx].expense += amt;
    }

    let rawMax = 0;
    for (const b of buckets) {
      rawMax = Math.max(rawMax, b.income, b.expense);
    }

    let niceMax = 400000;
    if (rawMax > 0) {
      const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
      const normalized = rawMax / magnitude;
      let ceilFactor = 1;
      if (normalized <= 1) ceilFactor = 1;
      else if (normalized <= 2) ceilFactor = 2;
      else if (normalized <= 4) ceilFactor = 4;
      else if (normalized <= 5) ceilFactor = 5;
      else if (normalized <= 8) ceilFactor = 8;
      else ceilFactor = 10;
      niceMax = ceilFactor * magnitude;
    }

    return { buckets, rawMax, maxVal: niceMax };
  }

  function getBillStatus(bill, monthKey, todayDate) {
    const paidMonths = Array.isArray(bill.paidMonths) ? bill.paidMonths : [];
    if (paidMonths.includes(monthKey)) {
      return {
        key: "paid",
        priority: 3,
        badge: "Sudah Lunas",
        detail: `Lunas untuk ${formatMonthLabel(monthKey)}`,
        className: "status-safe",
        cardClass: "is-paid"
      };
    }

    const [year, month] = monthKey.split("-").map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const effectiveDueDay = Math.min(Math.max(1, Number(bill.dueDay) || 1), daysInMonth);

    const ref = todayDate || new Date();
    const refMonthKey = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`;

    if (monthKey < refMonthKey) {
      return {
        key: "overdue",
        priority: 1,
        badge: "Lewat Jatuh Tempo",
        detail: `Jatuh tempo tanggal ${effectiveDueDay} sudah lewat`,
        className: "status-danger",
        cardClass: "is-overdue"
      };
    }

    if (monthKey === refMonthKey) {
      const todayDay = ref.getDate();
      if (todayDay > effectiveDueDay) {
        return {
          key: "overdue",
          priority: 1,
          badge: `Lewat ${todayDay - effectiveDueDay} hari`,
          detail: `Jatuh tempo tanggal ${effectiveDueDay}`,
          className: "status-danger",
          cardClass: "is-overdue"
        };
      }
      if (todayDay === effectiveDueDay) {
        return {
          key: "overdue",
          priority: 1,
          badge: "Jatuh Tempo Hari Ini",
          detail: `Segera bayar hari ini (tgl ${effectiveDueDay})`,
          className: "status-danger",
          cardClass: "is-overdue"
        };
      }
      return {
        key: "unpaid",
        priority: 2,
        badge: "Belum Bayar",
        detail: `Jatuh tempo tanggal ${effectiveDueDay} (H-${effectiveDueDay - todayDay})`,
        className: "status-warning",
        cardClass: "is-unpaid"
      };
    }

    return {
      key: "unpaid",
      priority: 2,
      badge: "Belum Bayar",
      detail: `Jatuh tempo tanggal ${effectiveDueDay}`,
      className: "status-warning",
      cardClass: "is-unpaid"
    };
  }

  function computeMonthSummary(transactions, bills, budgetLimit, monthKey) {
    const monthTx = transactions.filter((tx) => tx.date && tx.date.startsWith(monthKey));
    let income = 0;
    let expense = 0;

    for (const tx of monthTx) {
      if (tx.type === "pemasukan") income += Number(tx.amount) || 0;
      else expense += Number(tx.amount) || 0;
    }

    const balance = income - expense;
    const limit = Number(budgetLimit) || 0;

    let budgetPercent = 0;
    let budgetStatus = "unset";
    if (limit > 0) {
      budgetPercent = Math.round((expense / limit) * 100);
      if (expense > limit) budgetStatus = "exceeded";
      else if (budgetPercent >= 75) budgetStatus = "warning";
      else budgetStatus = "safe";
    }

    let unpaidCount = 0;
    let unpaidTotal = 0;
    let overdueCount = 0;
    let pendingCount = 0;
    let paidCount = 0;
    for (const bill of bills) {
      const st = getBillStatus(bill, monthKey);
      if (st.key === "paid") {
        paidCount += 1;
      } else {
        unpaidCount += 1;
        unpaidTotal += Number(bill.amount) || 0;
        if (st.key === "overdue") overdueCount += 1;
        else pendingCount += 1;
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
      overdueCount,
      pendingCount,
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
      if (!tx.date || !tx.date.startsWith(monthKey)) return false;
      if (type !== "all" && tx.type !== type) return false;
      if (category !== "all" && tx.category !== category) return false;
      if (query) {
        const haystack = `${tx.title} ${tx.note || ""} ${tx.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = filtered.slice();
    sorted.sort((a, b) => {
      if (sort === "oldest") return a.date.localeCompare(b.date);
      if (sort === "highest") return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      if (sort === "lowest") return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      const dateCmp = b.date.localeCompare(a.date);
      return dateCmp !== 0 ? dateCmp : String(b.id).localeCompare(String(a.id));
    });

    return sorted;
  }

  function buildCsvContent(transactions) {
    const headers = ["Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal", "Catatan"];
    const escapeCell = (value) => `"${String(value == null ? "" : value).replace(/"/g, '""')}"`;
    const rows = [headers.map(escapeCell).join(",")];
    for (const tx of transactions) {
      rows.push([tx.date, tx.type, tx.category, tx.title, tx.amount, tx.note || ""].map(escapeCell).join(","));
    }
    return "\uFEFF" + rows.join("\r\n");
  }

  const api = {
    CATEGORIES,
    ALL_CATEGORIES,
    EXPENSE_PALETTE,
    INCOME_PALETTE,
    VIEW_META,
    createId,
    formatRupiah,
    formatCompactRupiah,
    formatMonthLabel,
    formatDateDisplay,
    shiftMonth,
    getRemainingDaysInMonth,
    getBillStatus,
    computeTypeBreakdown,
    computeCategoryBreakdown,
    computeWeeklyCashflow,
    computeMonthSummary,
    filterAndSortTransactions,
    buildCsvContent
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.SakuinUtils = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
