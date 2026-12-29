/* Ekstraksi data terstruktur dari teks hasil OCR struk belanja Indonesia */
(function (global) {
  "use strict";

  const MONTH_MAP = {
    jan: "01", januari: "01",
    feb: "02", februari: "02",
    mar: "03", maret: "03",
    apr: "04", april: "04",
    mei: "05", may: "05",
    jun: "06", juni: "06",
    jul: "07", juli: "07",
    agu: "08", ags: "08", agustus: "08", aug: "08",
    sep: "09", sept: "09", september: "09",
    okt: "10", oktober: "10", oct: "10",
    nov: "11", november: "11",
    des: "12", desember: "12", dec: "12"
  };

  function parseAmountToken(token) {
    if (!token) return 0;
    let clean = String(token).replace(/\s+/g, "").replace(/[^\d.,]/g, "");
    if (!clean) return 0;

    // Hapus desimal ",00" atau ".00" di akhir nominal struk Indonesia
    clean = clean.replace(/[.,]00$/, "");
    // Jika masih ada koma & titik, buang semua pemisah ribuan
    const digits = clean.replace(/[^\d]/g, "");
    const val = Number(digits);
    return Number.isFinite(val) ? val : 0;
  }

  function extractLastAmount(line) {
    const matches = String(line).match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+(?:[.,]00)?|\d{4,}(?:[.,]00)?)/gi);
    if (!matches || matches.length === 0) return 0;
    return parseAmountToken(matches[matches.length - 1]);
  }

  function isValidDateParts(year, month, day) {
    if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
      return false;
    }
    const d = new Date(year, month - 1, day);
    return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
  }

  function extractDate(text) {
    const source = String(text || "");

    // Format YYYY-MM-DD atau YYYY/MM/DD
    const isoMatch = source.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
    if (isoMatch) {
      const y = Number(isoMatch[1]);
      const m = Number(isoMatch[2]);
      const d = Number(isoMatch[3]);
      if (isValidDateParts(y, m, d)) {
        return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      }
    }

    // Format DD/MM/YYYY, DD-MM-YYYY, DD.MM.YY
    const dmyMatch = source.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
    if (dmyMatch) {
      const d = Number(dmyMatch[1]);
      const m = Number(dmyMatch[2]);
      let y = Number(dmyMatch[3]);
      if (y < 100) y += 2000;
      if (isValidDateParts(y, m, d)) {
        return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      }
    }

    // Format teks: "27 Des 2026" atau "5 Januari 2026"
    const textMatch = source.match(/\b(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|may|jun|jul|agu|ags|aug|sep|sept|okt|oct|nov|des|dec)\s+(20\d{2}|\d{2})\b/i);
    if (textMatch) {
      const d = Number(textMatch[1]);
      const m = Number(MONTH_MAP[textMatch[2].toLowerCase()]);
      let y = Number(textMatch[3]);
      if (y < 100) y += 2000;
      if (isValidDateParts(y, m, d)) {
        return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      }
    }

    return "";
  }

  function extractStoreName(lines) {
    const skipPattern = /^(struk|nota|bon|kwitansi|receipt|terima\s*kasih|thank|kasir|no\.?|tgl|tanggal|npwp|jl\.?|jalan|telp|hp|wa|fax|www\.|http)/i;
    for (const raw of lines.slice(0, 6)) {
      const line = raw.replace(/\s+/g, " ").trim();
      if (line.length < 3) continue;
      if (skipPattern.test(line)) continue;
      // Lewati baris yang mayoritas angka atau tanda baca
      const alphaCount = (line.match(/[a-zA-Z]/g) || []).length;
      if (alphaCount < 3) continue;
      if (/^[0-9\s\-/:.,+()]+$/.test(line)) continue;
      return line.slice(0, 60);
    }
    return "";
  }

  function extractTotal(lines) {
    const excludePattern = /\b(sub\s*total|subtotal|diskon|discount|potongan|hemat|kembali|kembalian|change|tunai|cash|debit|kredit|qris|bayar\s*tunai|uang|ppn|pajak|tax|charge)\b/i;
    const priorityPattern = /\b(grand\s*total|total\s*bayar|total\s*belanja|total\s*tagihan|jumlah\s*bayar|total\s*akhir|net\s*total|total)\b/i;

    let bestPriority = 0;
    let bestFallback = 0;

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (excludePattern.test(line)) continue;

      if (priorityPattern.test(line)) {
        let amt = extractLastAmount(line);
        // Beberapa struk menaruh nominal TOTAL di baris tepat berikutnya
        if (amt === 0 && i + 1 < lines.length) {
          amt = extractLastAmount(lines[i + 1]);
        }
        if (amt >= 100 && amt <= 100000000) {
          bestPriority = Math.max(bestPriority, amt);
        }
      } else {
        const amt = extractLastAmount(line);
        if (amt >= 500 && amt <= 100000000) {
          bestFallback = Math.max(bestFallback, amt);
        }
      }
    }

    return bestPriority || bestFallback || 0;
  }

  function extractItems(lines, totalAmount) {
    const ignoreLine = /\b(total|sub\s*total|subtotal|diskon|discount|hemat|kembali|kembalian|change|tunai|cash|debit|kredit|qris|ppn|pajak|tax|kasir|no\.?\s*struk|tanggal|tgl|jl\.?|telp|terima\s*kasih|npwp|item|qty)\b/i;
    const items = [];

    for (const raw of lines) {
      const line = raw.replace(/\s+/g, " ").trim();
      if (line.length < 4) continue;
      if (ignoreLine.test(line)) continue;
      const amt = extractLastAmount(line);
      if (amt < 500 || (totalAmount > 0 && amt > totalAmount)) continue;

      // Ambil nama barang sebelum nominal terakhir
      const namePart = line
        .replace(/(?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+(?:[.,]00)?\s*$/i, "")
        .replace(/(?:rp\.?\s*)?\d{4,}(?:[.,]00)?\s*$/i, "")
        .replace(/[\s\-:]+$/, "")
        .trim();

      if (namePart.length >= 2 && /[a-zA-Z]{2,}/.test(namePart)) {
        items.push({ name: namePart.slice(0, 40), amount: amt });
      }
      if (items.length >= 6) break;
    }

    return items;
  }

  function guessCategory(storeName, fullText, type) {
    const sample = `${storeName} ${fullText}`.toLowerCase();
    if (type === "pemasukan") {
      if (/(beasiswa|kip|lpdp|scholarship)/.test(sample)) {
        return "Beasiswa";
      }
      if (/(freelance|gaji|honor|salary|upah|project|proyek|komisi|fee)/.test(sample)) {
        return "Freelance / Kerja Paruh Waktu";
      }
      if (/(kiriman|orang\s*tua|ortu|mama|papa|ayah|ibu|uang\s*saku|transfer\s*masuk|dana\s*masuk)/.test(sample)) {
        return "Kiriman / Uang Saku";
      }
      return "Lainnya";
    }
    if (/(bensin|pertamina|spbu|shell|grab|gojek|ojek|parkir|kereta|kai|krl|transjakarta|bus|tol)/.test(sample)) {
      return "Transportasi";
    }
    if (/(fotokopi|fotocopy|print|atk|gramedia|buku|kampus|kertas|jilid|stationery|snapy)/.test(sample)) {
      return "Kuliah & Print";
    }
    if (/(listrik|pln|token|pdam|kos|kontrakan|air|gas|laundry)/.test(sample)) {
      return "Kos & Utilitas";
    }
    if (/(kuota|pulsa|telkomsel|indosat|xl|tri|smartfren|wifi|internet|indihome|spotify|netflix)/.test(sample)) {
      return "Kuota & Langganan";
    }
    if (/(bioskop|xxi|cgv|game|steam|voucher|tiket|konser)/.test(sample)) {
      return "Hiburan";
    }
    if (/(indomaret|alfamart|alfamidi|warung|warteg|makan|kopi|coffee|cafe|resto|bakso|mie|ayam|nasi|burger|kfc|mcd|mixue|chatime|roti|superindo|hypermart|familymart|lawson)/.test(sample)) {
      return "Makan & Minum";
    }
    return "Lainnya";
  }

  function formatItemsNote(items) {
    if (!Array.isArray(items) || items.length === 0) return "";
    const joined = items.map((i) => i.name).join(", ");
    return joined.length > 118 ? `${joined.slice(0, 115)}...` : joined;
  }

  function parseReceiptText(rawText, type) {
    const txType = type === "pemasukan" ? "pemasukan" : "pengeluaran";
    const text = String(rawText || "").replace(/\r\n/g, "\n");
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const storeName = extractStoreName(lines);
    const date = extractDate(text);
    const total = extractTotal(lines);
    const items = txType === "pengeluaran" ? extractItems(lines, total) : [];
    const category = guessCategory(storeName, text, txType);

    return {
      rawText: text,
      type: txType,
      storeName,
      date,
      total,
      items,
      itemsNote: formatItemsNote(items),
      category,
      hasUsefulData: Boolean(total > 0 || storeName || date)
    };
  }

  const api = {
    parseAmountToken,
    extractDate,
    extractStoreName,
    extractTotal,
    extractItems,
    guessCategory,
    parseReceiptText
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.SakuinReceiptParser = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
