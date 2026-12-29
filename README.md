# Sakuin

Sakuin adalah aplikasi web catatan keuangan pribadi, analisis pengeluaran/pemasukan, pengingat tagihan rutin, dan pemindai struk belanja berbasis HTML5, CSS3, JavaScript, dan `localStorage`. Proyek ini dibuat untuk memenuhi Ujian Praktikum Pemrograman Web (PTA 2025/2026).

## Fitur Utama

1. **Ringkasan & Jatah Harian Aman:** Menampilkan sisa saldo, pemasukan, pengeluaran, tagihan belum lunas, dan estimasi jatah harian aman bagi anak kos.
2. **Grafik Interaktif (`Cashflow`, `Pengeluaran`, `Pemasukan`):** Grafik batang mingguan *Cashflow* serta grafik *donut* distribusi kategori yang terhubung ke halaman **Analisis**.
3. **Manajemen Transaksi (CRUD):** Mencatat, mengubah, menghapus, mencari, memfilter, mengurutkan, dan mengekspor transaksi ke file `.csv`.
4. **Tagihan Rutin Bulanan (CRUD):** Mengelola tagihan kos/listrik/kuota dengan penanda visual 3 warna (**Merah** jatuh tempo/lewat, **Kuning** belum bayar, **Hijau** sudah lunas) dan bilah progres pelunasan.
5. **Scan Struk (OCR Tesseract.js):** Memilih jenis transaksi (`Pengeluaran` / `Pemasukan`), memindai foto struk atau bukti transfer lewat kamera belakang atau upload galeri (bahasa Indonesia), menampilkan form verifikasi tanpa isian *default* palsu, serta langsung membuang gambar setelah dipindai agar tidak membebani `localStorage`.
6. **Tema Terang & Gelap:** Mendukung pergantian tema terang dan gelap yang tersimpan otomatis di browser.

## Struktur Proyek & Fungsi Tiap File

```text
sakuin/
├── index.html                 # Struktur halaman utama, 4 menu view, dan modal form
├── README.md                  # Dokumentasi proyek
└── assets/
    ├── img/
    │   └── sakuin-logo.png    # Logo resmi aplikasi Sakuin
    ├── css/
    │   ├── base.css           # Variabel warna (light/dark), reset, tombol, dan form
    │   ├── layout.css         # App shell, sidebar desktop, topbar, bottom nav, dan breakpoint
    │   ├── components.css     # Kartu saldo, grafik Cashflow/Donut, list, modal, dan toast
    │   ├── receipt.css        # Stylesheet khusus fitur Scan Struk (OCR)
    │   └── style.css          # Entry point CSS (@import seluruh modul)
    └── js/
        ├── storage.js         # Khusus baca, simpan, hapus localStorage dan data simulasi
        ├── utils.js           # Konstanta kategori, palet warna, format Rupiah/tanggal, hitung & filter
        ├── charts.js          # Khusus menggambar grafik SVG (Donut & Cashflow bar chart)
        ├── views.js           # Khusus merender tampilan Ringkasan, Analisis, Transaksi, Tagihan
        ├── receipt-parser.js  # Ekstraksi nama toko, tanggal, total, item, & kategori dari teks OCR
        ├── receipt-ocr.js     # Akses kamera belakang, preview sementara, OCR Tesseract.js, & cleanup
        └── app.js             # Controller utama: state, modal CRUD, event listener, dan init
```

## Cara Menjalankan

Aplikasi berjalan langsung di sisi klien tanpa instalasi server atau database eksternal:

1. Unduh atau *clone* repository ini.
2. Buka file `index.html` langsung di browser (Chrome, Edge, atau Firefox), atau jalankan menggunakan ekstensi **Live Server** di VS Code.
3. Seluruh data tersimpan otomatis di `localStorage` pada browser Anda.
