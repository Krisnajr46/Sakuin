# Sakuin

Sakuin adalah aplikasi web catatan keuangan pribadi dan pengingat tagihan rutin mahasiswa berbasis HTML5, CSS3, JavaScript, dan `localStorage`. Proyek ini dibuat untuk memenuhi Ujian Praktikum Pemrograman Web (PTA 2025/2026).

## Fitur Utama

1. **Manajemen Transaksi (CRUD):** Mencatat pemasukan dan pengeluaran harian lengkap dengan kategori mahasiswa, tanggal, dan catatan tambahan, serta mengubah dan menghapus data.
2. **Tagihan Rutin Bulanan (CRUD):** Mengelola daftar tagihan wajib (sewa kos, listrik, paket data), menandai status lunas per bulan, serta mengedit atau menghapus tagihan.
3. **Anggaran Bulanan (CRUD):** Menetapkan batas pengeluaran per bulan dengan indikator progres dan status (Aman, Mendekati Batas, Melebihi), mengubah batas, atau menghapusnya.
4. **Filter, Pencarian, dan Urutan:** Menyaring transaksi berdasarkan kata kunci, jenis (Semua, Masuk, Keluar), kategori, serta mengurutkan berdasarkan tanggal atau nominal.
5. **Ekspor CSV & Data Simulasi:** Mengekspor daftar transaksi yang tampil ke file `.csv`, memuat contoh data untuk simulasi demo, dan membersihkan seluruh data lokal.
6. **Tema Terang & Gelap:** Mendukung pergantian tema terang dan gelap yang tersimpan otomatis di browser.

## Struktur Proyek

```text
sakuin/
├── index.html
├── README.md
└── assets/
    ├── css/
    │   └── style.css
    ├── img/
    │   └── sakuin-logo.png
    └── js/
        ├── storage.js
        └── app.js
```

## Cara Menjalankan

Aplikasi berjalan langsung di sisi klien tanpa instalasi server atau database eksternal:

1. Unduh atau *clone* repository ini.
2. Buka file `index.html` langsung di browser (Chrome, Edge, atau Firefox), atau jalankan menggunakan ekstensi **Live Server** di VS Code.
3. Seluruh data tersimpan otomatis di `localStorage` pada browser Anda.
