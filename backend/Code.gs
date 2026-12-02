/* ==========================================================================
   BACKEND PENDAFTARAN CALON ANGGOTA BEM UNDA (KABINET KITA)
   Tempel seluruh kode ini ke Extensions > Apps Script pada Google Sheet.
   ========================================================================== */

const SHEET_PENDAFTAR = 'Pendaftar';
const SHEET_CONFIG = 'Config';
const MEDIA_DIVISION = 'Media & Kreatif';

const ALLOWED_DIVISIONS = [
  'BEM Inti',
  'Hubungan Masyarakat',
  'Media & Kreatif',
  'Sarana & Prasarana',
  'Koordinator UKM',
  'Kinerja & Apresiasi',
  'Pusat Aspirasi & Kesejahteraan Mahasiswa'
];

const ALLOWED_BEM_INTI_POSITIONS = ['Sekretaris', 'Bendahara'];
const ALLOWED_PRODI = [
  'Manajemen',
  'Sistem Informasi',
  'Agribisnis',
  'Agroteknologi',
  'Bisnis Digital',
  'Akuntansi Perpajakan'
];
const ALLOWED_SEMESTER = ['1', '3'];
const ALLOWED_KELAS = ['Pagi', 'Malam'];
const ALLOWED_STATUS = ['KIP', 'Mahasiswa Reguler'];
const ALLOWED_PENGALAMAN = ['Ya, saya berpengalaman', 'Saya belum berpengalaman'];
const ALLOWED_ALAT = ['Ya', 'Tidak'];

const DUPLICATE_WINDOW_MS = 2 * 60 * 1000; // 2 menit

/**
 * Endpoint utama untuk menerima request POST dari website (index.html & admin.html).
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, message: 'Permintaan tidak valid (body kosong).' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = String(payload.action || '').trim();

    if (action === 'submit') {
      return handleSubmit(payload);
    }

    if (action === 'getData') {
      return handleGetData(payload);
    }

    return jsonResponse({ ok: false, message: 'Aksi tidak dikenali.' });
  } catch (err) {
    return jsonResponse({
      ok: false,
      message: 'Terjadi kesalahan server: ' + err.message
    });
  }
}

/**
 * Endpoint GET opsional untuk mengecek apakah Web App aktif saat dibuka di browser.
 */
function doGet() {
  return jsonResponse({
    ok: true,
    message: 'API Pendaftaran Calon Anggota BEM UNDA aktif.'
  });
}

/* ==========================================================================
   AKSI 1: SIMPAN PENDAFTARAN (submit)
   ========================================================================== */
function handleSubmit(data) {
  // 1. Sanitasi dan batasi panjang teks
  const clean = {
    namaLengkap: sanitizeText(data.namaLengkap, 120),
    npm: String(data.npm || '').replace(/\D/g, '').slice(0, 15),
    prodi: sanitizeText(data.prodi, 60),
    semester: sanitizeText(data.semester, 10),
    kelas: sanitizeText(data.kelas, 20),
    statusMahasiswa: sanitizeText(data.statusMahasiswa, 30),
    divisi: sanitizeText(data.divisi, 80),
    posisi: sanitizeText(data.posisi, 30),
    alasan: sanitizeText(data.alasan, 1500),
    sikapTidakDiterima: sanitizeText(data.sikapTidakDiterima, 1000),
    divisiKedua: sanitizeText(data.divisiKedua, 80),
    posisiKedua: sanitizeText(data.posisiKedua, 30),
    alasanKedua: sanitizeText(data.alasanKedua, 1500),
    keterampilanMedia: sanitizeText(data.keterampilanMedia, 300),
    pengalamanKonten: sanitizeText(data.pengalamanKonten, 60),
    punyaAlat: sanitizeText(data.punyaAlat, 20)
  };

  // 2. Validasi sisi server
  const validationError = validateSubmission(clean);
  if (validationError) {
    return jsonResponse({ ok: false, message: validationError });
  }

  // Kosongkan posisi jika bukan BEM Inti
  if (clean.divisi !== 'BEM Inti') clean.posisi = '';
  if (clean.divisiKedua !== 'BEM Inti') clean.posisiKedua = '';

  // Kosongkan field Media & Kreatif jika tidak dipilih sebagai utama maupun kedua
  const isMedia = clean.divisi === MEDIA_DIVISION || clean.divisiKedua === MEDIA_DIVISION;
  if (!isMedia) {
    clean.keterampilanMedia = '';
    clean.pengalamanKonten = '';
    clean.punyaAlat = '';
  }

  // 3. Kunci proses tulis agar tidak bentrok saat banyak pendaftar bersamaan
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return jsonResponse({
      ok: false,
      message: 'Server sedang sibuk. Silakan klik kirim sekali lagi.'
    });
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_PENDAFTAR);
    if (!sheet) {
      return jsonResponse({ ok: false, message: 'Tab "Pendaftar" tidak ditemukan di Spreadsheet.' });
    }

    const lastRow = sheet.getLastRow();
    let existingRows = [];
    if (lastRow > 1) {
      existingRows = sheet.getRange(2, 1, lastRow - 1, 18).getValues();
    }

    const now = new Date();
    const nowMs = now.getTime();
    let npmCount = 0;

    // 4. Hitung jumlah pendaftaran NPM ini & cek kiriman dobel dalam 2 menit terakhir
    for (let i = 0; i < existingRows.length; i++) {
      const row = existingRows[i];
      const rowNpm = stripLeadingQuote(row[3]);

      if (rowNpm === clean.npm) {
        npmCount++;

        const rowTime = row[0] instanceof Date ? row[0].getTime() : new Date(row[0]).getTime();
        const withinWindow = !isNaN(rowTime) && (nowMs - rowTime) <= DUPLICATE_WINDOW_MS;

        if (withinWindow && isDuplicateRow(row, clean)) {
          return jsonResponse({
            ok: false,
            message: 'Jawabanmu sudah terkirim.'
          });
        }
      }
    }

    const pendaftaranKe = npmCount + 1;

    // 5. Susun 18 kolom sesuai urutan tab "Pendaftar" dengan proteksi formula injection
    const newRow = [
      now,
      pendaftaranKe,
      preventFormulaInjection(clean.namaLengkap),
      "'" + clean.npm, // Simpan NPM sebagai teks agar angka 0 di depan tidak hilang
      preventFormulaInjection(clean.prodi),
      clean.semester,
      preventFormulaInjection(clean.kelas),
      preventFormulaInjection(clean.statusMahasiswa),
      preventFormulaInjection(clean.divisi),
      preventFormulaInjection(clean.posisi),
      preventFormulaInjection(clean.alasan),
      preventFormulaInjection(clean.sikapTidakDiterima),
      preventFormulaInjection(clean.divisiKedua),
      preventFormulaInjection(clean.posisiKedua),
      preventFormulaInjection(clean.alasanKedua),
      preventFormulaInjection(clean.keterampilanMedia),
      preventFormulaInjection(clean.pengalamanKonten),
      preventFormulaInjection(clean.punyaAlat)
    ];

    sheet.appendRow(newRow);

    // Buat nomor pendaftaran unik yang mudah dibaca
    const rowNumber = sheet.getLastRow() - 1;
    const nomorPendaftaran =
      'BEM-' +
      now.getFullYear() +
      '-' +
      String(rowNumber).padStart(4, '0') +
      '-K' +
      pendaftaranKe;

    return jsonResponse({
      ok: true,
      nomorPendaftaran: nomorPendaftaran,
      pendaftaranKe: pendaftaranKe,
      message: 'Pendaftaran berhasil disimpan.'
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Validasi seluruh aturan formulir di sisi server.
 */
function validateSubmission(d) {
  if (!d.namaLengkap || d.namaLengkap.length < 2) {
    return 'Nama lengkap wajib diisi (minimal 2 karakter).';
  }
  if (!/^\d{8,15}$/.test(d.npm)) {
    return 'NPM harus berupa angka 8 sampai 15 digit.';
  }
  if (ALLOWED_PRODI.indexOf(d.prodi) === -1) {
    return 'Program studi tidak valid.';
  }
  if (ALLOWED_SEMESTER.indexOf(d.semester) === -1) {
    return 'Semester tidak valid.';
  }
  if (ALLOWED_KELAS.indexOf(d.kelas) === -1) {
    return 'Pilihan kelas tidak valid.';
  }
  if (ALLOWED_STATUS.indexOf(d.statusMahasiswa) === -1) {
    return 'Status mahasiswa tidak valid.';
  }
  if (ALLOWED_DIVISIONS.indexOf(d.divisi) === -1) {
    return 'Divisi utama tidak valid.';
  }
  if (d.divisi === 'BEM Inti' && ALLOWED_BEM_INTI_POSITIONS.indexOf(d.posisi) === -1) {
    return 'Posisi BEM Inti (Sekretaris/Bendahara) wajib dipilih.';
  }
  if (d.alasan.length < 30) {
    return 'Alasan masuk divisi utama minimal 30 karakter.';
  }
  if (d.sikapTidakDiterima.length < 20) {
    return 'Sikap jika tidak diterima minimal 20 karakter.';
  }
  if (ALLOWED_DIVISIONS.indexOf(d.divisiKedua) === -1) {
    return 'Divisi pilihan kedua tidak valid.';
  }
  if (d.divisiKedua === d.divisi) {
    return 'Divisi pilihan kedua tidak boleh sama dengan divisi utama.';
  }
  if (d.divisiKedua === 'BEM Inti' && ALLOWED_BEM_INTI_POSITIONS.indexOf(d.posisiKedua) === -1) {
    return 'Posisi BEM Inti untuk pilihan kedua wajib dipilih.';
  }
  if (d.alasanKedua.length < 30) {
    return 'Alasan memilih divisi kedua minimal 30 karakter.';
  }

  // Validasi wajib untuk pertanyaan khusus Media & Kreatif
  const isMedia = d.divisi === MEDIA_DIVISION || d.divisiKedua === MEDIA_DIVISION;
  if (isMedia) {
    if (!d.keterampilanMedia) {
      return 'Keterampilan Media & Kreatif wajib dipilih.';
    }
    if (ALLOWED_PENGALAMAN.indexOf(d.pengalamanKonten) === -1) {
      return 'Jawaban pengalaman konten/dokumentasi wajib dipilih.';
    }
    if (ALLOWED_ALAT.indexOf(d.punyaAlat) === -1) {
      return 'Jawaban kepemilikan kamera/alat wajib dipilih.';
    }
  }

  return null;
}

/**
 * Mengecek apakah baris lama memiliki NPM, divisi, dan isi jawaban yang persis sama.
 */
function isDuplicateRow(row, clean) {
  return (
    stripLeadingQuote(row[8]) === clean.divisi &&
    stripLeadingQuote(row[9]) === clean.posisi &&
    stripLeadingQuote(row[10]) === clean.alasan &&
    stripLeadingQuote(row[11]) === clean.sikapTidakDiterima &&
    stripLeadingQuote(row[12]) === clean.divisiKedua &&
    stripLeadingQuote(row[13]) === clean.posisiKedua &&
    stripLeadingQuote(row[14]) === clean.alasanKedua &&
    stripLeadingQuote(row[15]) === clean.keterampilanMedia &&
    stripLeadingQuote(row[16]) === clean.pengalamanKonten &&
    stripLeadingQuote(row[17]) === clean.punyaAlat
  );
}

/* ==========================================================================
   AKSI 2: AMBIL DATA PER DIVISI (getData) — FILTER 100% DI SERVER
   ========================================================================== */
function handleGetData(payload) {
  const divisi = sanitizeText(payload.divisi, 80);
  const password = String(payload.password || '');

  if (!divisi || !password) {
    return jsonResponse({ ok: false, message: 'Divisi dan sandi wajib diisi.' });
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const configSheet = ss.getSheetByName(SHEET_CONFIG);
  if (!configSheet) {
    return jsonResponse({ ok: false, message: 'Tab "Config" tidak ditemukan di Spreadsheet.' });
  }

  // Cocokkan divisi + sandi dengan tab Config
  const configLastRow = configSheet.getLastRow();
  if (configLastRow < 2) {
    return jsonResponse({ ok: false, message: 'Konfigurasi sandi divisi belum diisi.' });
  }

  const configValues = configSheet.getRange(2, 1, configLastRow - 1, 2).getValues();
  let authorized = false;

  for (let i = 0; i < configValues.length; i++) {
    const cfgDiv = String(configValues[i][0] || '').trim();
    const cfgPass = String(configValues[i][1] || '');
    if (cfgDiv === divisi && cfgPass === password) {
      authorized = true;
      break;
    }
  }

  if (!authorized) {
    return jsonResponse({ ok: false, message: 'Divisi atau sandi salah.' });
  }

  // Jika sandi benar, baca tab Pendaftar dan FILTER hanya divisi utama yang cocok
  const pendaftarSheet = ss.getSheetByName(SHEET_PENDAFTAR);
  if (!pendaftarSheet) {
    return jsonResponse({ ok: false, message: 'Tab "Pendaftar" tidak ditemukan.' });
  }

  const lastRow = pendaftarSheet.getLastRow();
  if (lastRow < 2) {
    return jsonResponse({ ok: true, data: [] });
  }

  const values = pendaftarSheet.getRange(2, 1, lastRow - 1, 18).getValues();
  const filtered = [];

  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const rowDivisi = stripLeadingQuote(r[8]);

    // Hanya kirim baris yang pilihan utamanya sama dengan divisi yang login
    if (rowDivisi !== divisi) continue;

    filtered.push({
      timestamp: r[0] instanceof Date ? r[0].toISOString() : String(r[0] || ''),
      pendaftaranKe: Number(r[1]) || 1,
      nama: stripLeadingQuote(r[2]),
      npm: stripLeadingQuote(r[3]),
      prodi: stripLeadingQuote(r[4]),
      semester: String(r[5] || ''),
      kelas: stripLeadingQuote(r[6]),
      status: stripLeadingQuote(r[7]),
      divisi: rowDivisi,
      posisi: stripLeadingQuote(r[9]),
      alasan: stripLeadingQuote(r[10]),
      sikap: stripLeadingQuote(r[11]),
      divisiKedua: stripLeadingQuote(r[12]),
      posisiKedua: stripLeadingQuote(r[13]),
      alasanKedua: stripLeadingQuote(r[14]),
      keterampilanMedia: stripLeadingQuote(r[15]),
      pengalamanKonten: stripLeadingQuote(r[16]),
      punyaAlat: stripLeadingQuote(r[17])
    });
  }

  return jsonResponse({
    ok: true,
    divisi: divisi,
    total: filtered.length,
    data: filtered
  });
}

/* ==========================================================================
   UTILITAS KEAMANAN & RESPONS JSON
   ========================================================================== */
function sanitizeText(val, maxLen) {
  const s = String(val == null ? '' : val).trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

/**
 * Mencegah Formula Injection di Google Sheets / Excel.
 * Jika teks diawali =, +, -, atau @, tambahkan tanda petik satu (') di depannya.
 */
function preventFormulaInjection(str) {
  const s = String(str == null ? '' : str);
  if (/^[=+\-@]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function stripLeadingQuote(val) {
  const s = String(val == null ? '' : val);
  return s.startsWith("'") ? s.slice(1) : s;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
