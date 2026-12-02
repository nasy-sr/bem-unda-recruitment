# Pemilihan Divisi Calon Anggota BEM - UNDA University (Kabinet KITA)

Aplikasi web resmi untuk proses pemilihan divisi calon anggota **Badan Eksekutif Mahasiswa (BEM) Universitas Darwan Ali (UNDA)** periode **Kabinet KITA**.

Dibangun menggunakan **HTML, CSS, dan JavaScript murni** tanpa framework atau build tool, dengan backend **Google Apps Script** yang terhubung ke **Google Sheets** sebagai arsip terpusat.

## Tautan Aktif
* **Formulir Calon Anggota (Publik):** [bem-unda-recruitment.vercel.app](https://bem-unda-recruitment.vercel.app/)
* **Portal Anggota Divisi (Internal):** [bem-unda-recruitment.vercel.app/admin.html](https://bem-unda-recruitment.vercel.app/admin.html)

---

## Fitur Utama

### 1. Halaman Pengisi (`index.html`)
* **Formulir Bertahap (Multi-Step):** Dilengkapi *progress bar* dinamis yang menyesuaikan alur pilihan divisi.
* **7 Pilihan Divisi:**
  1. BEM Inti *(pilihan posisi: Sekretaris / Bendahara)*
  2. Hubungan Masyarakat
  3. Media & Kreatif
  4. Sarana & Prasarana
  5. Koordinator UKM
  6. Kinerja & Apresiasi
  7. Pusat Aspirasi & Kesejahteraan Mahasiswa
* **Pertanyaan Khusus Otomatis:** Bagian keterampilan, pengalaman konten, dan kepemilikan alat dokumentasi hanya muncul apabila calon memilih **Media & Kreatif** (sebagai pilihan utama maupun kedua).
* **Dukungan Daftar Ulang & Anti-Spam:** Mendukung pendaftaran ulang dengan NPM yang sama (otomatis tercatat sebagai *Pendaftaran ke-2, ke-3*, dst.) serta proteksi kiriman ganda dalam rentang 2 menit.

### 2. Halaman Anggota Divisi (`admin.html`)
* **Akses Terisolasi per Divisi:** Login dilindungi sandi per divisi yang diverifikasi langsung di server Google Apps Script. Tiap divisi hanya menerima data pendaftar pilihan utamanya.
* **Ringkasan & Filter Lengkap:** Statistik pendaftar per prodi, semester, kelas, status mahasiswa, sebaran pilihan kedua, serta filter khusus BEM Inti dan Media & Kreatif.
* **Responsif & Ekspor Data:** Tampilan tabel penuh di desktop, tampilan kartu di perangkat seluler, modal detail jawaban lengkap, serta fitur **Unduh CSV**.

---

## Struktur Proyek

```text
bem-unda-recruitment/
├── index.html                  # Halaman formulir pendaftaran publik
├── admin.html                  # Halaman login & dashboard anggota divisi
├── style.css                   # Styling & tema visual Kabinet KITA
├── script.js                   # Konfigurasi terpusat & logika formulir
├── admin.js                    # Logika autentikasi & dashboard divisi
├── assets/                     # Aset logo resmi (BEM, Kabinet KITA, Kemdiktisaintek)
│   ├── logo-bem.png
│   ├── logo-kabinet.png
│   └── logo-kemdiktisaintek.png
├── backend/
│   └── Code.gs                 # Kode Google Apps Script (disalin ke Spreadsheet)
└── README.md
```

---

## Konfigurasi Singkat

Seluruh pengaturan utama berada pada objek `CONFIG` di bagian atas **`script.js`**:
* `SCRIPT_URL`: URL Web App (`/exec`) dari Google Apps Script.
* `DIVISIONS`: Daftar divisi beserta sub-posisi untuk BEM Inti.
* `MEDIA_DIVISION` & `MEDIA_SKILLS`: Pengaturan pemicu dan opsi pertanyaan khusus Media & Kreatif.

---

## Kontak
* **Email:** bem@unda.ac.id
* **Instagram:** [@bemunda_official](https://instagram.com/bemunda_official)
