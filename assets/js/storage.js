(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    transactions: "sakuin_transactions_v1",
    bills: "sakuin_bills_v1",
    budgets: "sakuin_budgets_v1",
    goals: "sakuin_goals_v1",
    theme: "sakuin_theme_v1"
  };

  function getCurrentMonthKey() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }

  function safeReadJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) {
        return { ok: true, data: fallback };
      }
      const parsed = JSON.parse(raw);
      return { ok: true, data: parsed };
    } catch (error) {
      return {
        ok: false,
        data: fallback,
        error: "Data penyimpanan lokal tidak dapat dibaca atau rusak."
      };
    }
  }

  function safeWriteJson(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: "Gagal menyimpan data ke browser. Periksa izin atau kapasitas penyimpanan lokal."
      };
    }
  }

  function loadAllState() {
    const txRes = safeReadJson(STORAGE_KEYS.transactions, []);
    const billsRes = safeReadJson(STORAGE_KEYS.bills, []);
    const budgetsRes = safeReadJson(STORAGE_KEYS.budgets, {});
    const goalsRes = safeReadJson(STORAGE_KEYS.goals, []);

    let theme = "light";
    try {
      const savedTheme = global.localStorage.getItem(STORAGE_KEYS.theme);
      if (savedTheme === "dark" || savedTheme === "light") {
        theme = savedTheme;
      }
    } catch (error) {
      theme = "light";
    }

    const errors = [txRes.error, billsRes.error, budgetsRes.error, goalsRes.error].filter(Boolean);

    return {
      transactions: Array.isArray(txRes.data) ? txRes.data : [],
      bills: Array.isArray(billsRes.data) ? billsRes.data : [],
      budgets: budgetsRes.data && typeof budgetsRes.data === "object" && !Array.isArray(budgetsRes.data)
        ? budgetsRes.data
        : {},
      goals: Array.isArray(goalsRes.data) ? goalsRes.data : [],
      theme,
      error: errors.length > 0 ? errors[0] : null
    };
  }

  function saveTransactions(transactions) {
    return safeWriteJson(STORAGE_KEYS.transactions, transactions);
  }

  function saveBills(bills) {
    return safeWriteJson(STORAGE_KEYS.bills, bills);
  }

  function saveBudgets(budgets) {
    return safeWriteJson(STORAGE_KEYS.budgets, budgets);
  }

  function saveGoals(goals) {
    return safeWriteJson(STORAGE_KEYS.goals, goals);
  }

  function saveTheme(theme) {
    try {
      global.localStorage.setItem(STORAGE_KEYS.theme, theme);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: "Gagal menyimpan preferensi tema." };
    }
  }

  function clearAllData() {
    try {
      global.localStorage.removeItem(STORAGE_KEYS.transactions);
      global.localStorage.removeItem(STORAGE_KEYS.bills);
      global.localStorage.removeItem(STORAGE_KEYS.budgets);
      global.localStorage.removeItem(STORAGE_KEYS.goals);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: "Gagal membersihkan data penyimpanan lokal." };
    }
  }

  function buildSimulationData(monthKey) {
    const targetMonth = monthKey || getCurrentMonthKey();
    const transactions = [
      {
        id: "sim_tx_1",
        type: "pemasukan",
        title: "Kiriman Uang Saku Bulanan",
        amount: 2200000,
        category: "Kiriman / Uang Saku",
        date: `${targetMonth}-01`,
        note: "Transfer awal bulan"
      },
      {
        id: "sim_tx_2",
        type: "pengeluaran",
        title: "Makan Siang Kantin",
        amount: 22000,
        category: "Makan & Minum",
        date: `${targetMonth}-05`,
        note: "Bayar tunai"
      },
      {
        id: "sim_tx_3",
        type: "pengeluaran",
        title: "Belanja Bahan Makan Kos",
        amount: 185000,
        category: "Makan & Minum",
        date: `${targetMonth}-10`,
        note: "Beras, telur, mie"
      },
      {
        id: "sim_tx_4",
        type: "pengeluaran",
        title: "Print Laporan Praktikum Web",
        amount: 45000,
        category: "Kuliah & Print",
        date: `${targetMonth}-14`,
        note: "Fotokopi kampus"
      },
      {
        id: "sim_tx_5",
        type: "pengeluaran",
        title: "Isi Bensin dan Parkir Kampus",
        amount: 60000,
        category: "Transportasi",
        date: `${targetMonth}-19`,
        note: ""
      },
      {
        id: "sim_tx_6",
        type: "pengeluaran",
        title: "Nongkrong & Kopi Tugas",
        amount: 48000,
        category: "Hiburan",
        date: `${targetMonth}-24`,
        note: "Kerja kelompok"
      }
    ];

    const bills = [
      {
        id: "sim_bill_1",
        name: "Sewa Kos Bulanan",
        amount: 850000,
        dueDay: 5,
        paidMonths: []
      },
      {
        id: "sim_bill_2",
        name: "Token Listrik Kamar",
        amount: 100000,
        dueDay: 10,
        paidMonths: [targetMonth]
      },
      {
        id: "sim_bill_3",
        name: "Paket Data Internet",
        amount: 75000,
        dueDay: 30,
        paidMonths: []
      }
    ];

    const budgets = {
      [targetMonth]: 1500000
    };

    const goals = [
      {
        id: "sim_goal_1",
        name: "Dana Darurat Anak Kos",
        targetAmount: 1500000,
        savedAmount: 650000,
        deadline: `${targetMonth}-28`
      },
      {
        id: "sim_goal_2",
        name: "Servis Motor Semester",
        targetAmount: 500000,
        savedAmount: 200000,
        deadline: ""
      }
    ];

    return { transactions, bills, budgets, goals };
  }

  const api = {
    STORAGE_KEYS,
    getCurrentMonthKey,
    loadAllState,
    saveTransactions,
    saveBills,
    saveBudgets,
    saveGoals,
    saveTheme,
    clearAllData,
    buildSimulationData
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.SakuinStorage = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
