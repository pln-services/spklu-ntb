<p align="center"><img src="PLNSxSPKLU.png" width="50%" alt="Logo PLN Services dan SPKLU"></p>

# ⚡ Command Center SPKLU PLN Services NTB

Helpdesk berbasis GitHub Pages untuk menghubungkan pengguna SPKLU dengan teknisi piket melalui WhatsApp menggunakan QR Code. Repository ini juga menyediakan halaman generator jadwal piket mingguan otomatis.

## Fitur

- Helpdesk QR dengan parameter lokasi, contoh `?id=SPKLU01`.
- Pemetaan lokasi dari `list_SPKLU.csv`.
- Pencocokan jadwal harian dari `jadwal.csv` menggunakan zona waktu **Asia/Makassar (WITA)**.
- Pengalihan ke WhatsApp teknisi piket dengan pesan kendala yang sudah disiapkan.
- Deteksi jadwal kosong, jadwal bentrok, format CSV bermasalah, dan nomor WhatsApp yang belum valid.
- Generator jadwal mingguan untuk dua teknisi, termasuk preview dan unduh CSV.
- Pengujian otomatis untuk aturan rotasi.

## Struktur repository

```text
SPKLU_NDNTB/
├── index.html                 # Halaman Helpdesk QR
├── helpdesk.js                # Logika lokasi, jadwal, dan WhatsApp
├── admin.html                 # Halaman Generator Jadwal Piket
├── admin.js                   # UI generator dan ekspor CSV
├── schedule-core.js           # Mesin rotasi mingguan (dipakai admin dan pengujian)
├── jadwal.csv                 # Jadwal piket yang dibaca Helpdesk
├── list_SPKLU.csv             # Database ID dan nama lokasi SPKLU
├── style.css                  # Tampilan Helpdesk dan Admin
├── tests/
│   └── schedule-core.test.js  # Pengujian algoritma jadwal
└── README.md
```

## Aturan jadwal default

- Teknisi: **Islah** dan **Ilham**.
- Satu shift per hari, pukul **00:00–23:59 WITA**.
- Rotasi berganti setiap Senin.
- Minggu acuan **7–13 Desember 2026**: Islah piket, Ilham libur.
- Minggu **14–20 Desember 2026**: Ilham piket, Islah libur.
- Pola berulang bergantian setiap minggu.
- Tanggal acuan harus hari Senin.

`jadwal.csv` awal disiapkan untuk 1 Desember 2026 sampai 31 Desember 2027. Tanggal 1–6 Desember mengikuti rotasi minggu sebelumnya, sehingga Ilham yang tercatat bertugas; mulai Senin 7 Desember giliran Islah.

> **Penting:** Nomor WhatsApp Islah dipertahankan dari file proyek sebelumnya. Nomor WhatsApp Ilham belum tersedia, sehingga kolomnya masih kosong. Isi nomor Ilham di halaman admin sebelum menerbitkan CSV agar Helpdesk dapat mengarahkan laporan kepada Ilham.

## Cara menggunakan Generator Jadwal

1. Buka `https://islahulanwar.github.io/SPKLU_NDNTB/admin.html` setelah GitHub Pages aktif.
2. Periksa nama dan nomor WhatsApp kedua teknisi.
3. Isi nomor WhatsApp dengan format `62xxxxxxxxxx`, tanpa `+`, spasi, atau tanda baca.
4. Atur tanggal Senin acuan, tanggal mulai/akhir, dan jam shift bila diperlukan.
5. Klik **Generate jadwal** dan periksa pratinjau.
6. Klik **Unduh jadwal.csv**.
7. Unggah file hasil unduhan untuk menggantikan `jadwal.csv` di root repository GitHub.
8. Tunggu GitHub Pages selesai deploy, lalu uji QR Helpdesk.

Generator berjalan di browser. Karena situs GitHub Pages bersifat statis, halaman admin **tidak menulis langsung ke repository GitHub**. Penggantian `jadwal.csv` dilakukan melalui GitHub (atau alur commit/deploy lain yang sudah dikonfigurasi).

## Cara kerja Helpdesk

1. Pengguna memindai QR Code di unit SPKLU.
2. QR membuka URL dengan parameter lokasi, misalnya:
   `https://islahulanwar.github.io/SPKLU_NDNTB/?id=SPKLU01`
3. Helpdesk membaca `list_SPKLU.csv` dan `jadwal.csv`.
4. Tanggal dan jam diperiksa dalam zona waktu `Asia/Makassar`.
5. Jika tepat satu teknisi aktif dan nomor WhatsApp valid, Helpdesk menyiapkan pesan dan mencoba membuka WhatsApp. Tombol manual juga tersedia sebagai fallback.
6. Jika jadwal bentrok, tidak tersedia, atau nomor belum diisi, pesan penjelasan ditampilkan.

## Format `jadwal.csv`

Header wajib:

```csv
tanggal,jam_mulai,jam_selesai,teknisi,nomor
07-12-2026,00:00,23:59,Islah,6283119911807
14-12-2026,00:00,23:59,Ilham,628xxxxxxxxxx
```

Generator menghasilkan satu baris per tanggal agar mudah dibaca Helpdesk. Tanggal menggunakan `dd-mm-yyyy`, jam menggunakan `HH:MM`, dan nomor WhatsApp diawali `62`.

## Pengujian lokal

Membutuhkan Node.js 18 atau lebih baru. Dari root repository jalankan:

```bash
node --test tests/schedule-core.test.js
```

## Deploy GitHub Pages

1. Push seluruh isi repository ke branch `main`.
2. Buka **Settings → Pages**.
3. Pilih **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Simpan dan tunggu proses deployment selesai.
5. Helpdesk: `https://islahulanwar.github.io/SPKLU_NDNTB/`
6. Generator: `https://islahulanwar.github.io/SPKLU_NDNTB/admin.html`

## Catatan keamanan dan operasional

- Jangan menaruh token GitHub, API key, atau kredensial rahasia di file JavaScript publik.
- Halaman admin bersifat publik dan tidak memiliki autentikasi. Halaman ini hanya menghasilkan file CSV di perangkat admin; tidak dapat mengubah repository secara langsung.
- Pastikan nomor WhatsApp teknisi diperiksa sebelum jadwal dipublikasikan.
- Perubahan `jadwal.csv` baru berlaku setelah file tersebut di-commit/push dan GitHub Pages selesai diperbarui.

## Riwayat pembaruan

- Memperbaiki normalisasi tanggal dan penggunaan waktu lokal WITA.
- Memperbaiki pembacaan CSV dan validasi jadwal.
- Menambahkan deteksi bentrok teknisi.
- Menambahkan generator rotasi mingguan Islah–Ilham.
- Menambahkan preview dan ekspor `jadwal.csv`.
- Menambahkan pengujian otomatis algoritma rotasi.
