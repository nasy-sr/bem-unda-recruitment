/* ==========================================================================
   KONFIGURASI TERPUSAT — UBAH CUKUP DI BAGIAN INI
   ========================================================================== */
const CONFIG = {
  // Tempel URL Web App hasil Deploy Google Apps Script di sini
  SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwnWfBYJDNJqqnFLJUPdXTNSUiDyHWjn-3iShcl80BpEwaL20f6UypeFhhDuwagWMj0QA/exec',

  CABINET_NAME: 'Kabinet KITA',
  PAGE_TITLE: 'PEMILIHAN DIVISI CALON ANGGOTA BEM',
  EMAIL: 'bem@unda.ac.id',
  INSTAGRAM: '@bemunda_official',
  INSTAGRAM_URL: 'https://instagram.com/bemunda_official',

  // Daftar 7 divisi. Properti "positions" hanya dimiliki BEM Inti.
  DIVISIONS: [
    { name: 'BEM Inti', positions: ['Sekretaris', 'Bendahara'] },
    { name: 'Hubungan Masyarakat' },
    { name: 'Media & Kreatif' },
    { name: 'Sarana & Prasarana' },
    { name: 'Koordinator UKM' },
    { name: 'Kinerja & Apresiasi' },
    { name: 'Pusat Aspirasi & Kesejahteraan Mahasiswa' }
  ],

  // Nama divisi yang memicu pertanyaan khusus (langkah 5)
  MEDIA_DIVISION: 'Media & Kreatif',

  // Opsi keterampilan untuk pertanyaan khusus Media & Kreatif
  MEDIA_SKILLS: [
    'Fotografi',
    'Videografi',
    'Desain',
    'Belum punya keterampilan yang relevan',
    'Yang lain'
  ],
  NONE_SKILL_LABEL: 'Belum punya keterampilan yang relevan',
  OTHER_SKILL_LABEL: 'Yang lain'
};

// Ekspos CONFIG agar bisa dibaca oleh admin.js
window.BEM_CONFIG = CONFIG;

/* ==========================================================================
   INISIALISASI UMUM (HEADER & FOOTER)
   ========================================================================== */
(function initSharedBranding() {
  const emailEl = document.getElementById('footerEmail');
  const igEl = document.getElementById('footerIg');
  const yearEl = document.getElementById('footerYear');
  const titleEl = document.getElementById('pageTitle');
  const cabinetEl = document.getElementById('cabinetLabel');

  if (emailEl) {
    emailEl.textContent = CONFIG.EMAIL;
    emailEl.href = 'mailto:' + CONFIG.EMAIL;
  }
  if (igEl) {
    igEl.textContent = CONFIG.INSTAGRAM;
    igEl.href = CONFIG.INSTAGRAM_URL;
  }
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
  if (titleEl) {
    titleEl.textContent = CONFIG.PAGE_TITLE;
  }
  if (cabinetEl && document.getElementById('registrationForm')) {
    cabinetEl.textContent = CONFIG.CABINET_NAME.toUpperCase();
  }
})();

/* ==========================================================================
   LOGIKA FORMULIR PENDAFTARAN (HANYA BERJALAN DI index.html)
   ========================================================================== */
(function initRegistrationForm() {
  const form = document.getElementById('registrationForm');
  if (!form) return; // Hentikan jika sedang berada di admin.html

  // Elemen utama
  const formSection = document.getElementById('formSection');
  const successSection = document.getElementById('successSection');
  const progressStepText = document.getElementById('progressStepText');
  const progressStepName = document.getElementById('progressStepName');
  const progressTrack = document.getElementById('progressTrack');
  const progressFill = document.getElementById('progressFill');
  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');
  const btnSubmit = document.getElementById('btnSubmit');
  const submitErrorBox = document.getElementById('submitErrorBox');

  // Elemen divisi & dinamis
  const divisiUtamaGrid = document.getElementById('divisiUtamaGrid');
  const posisiUtamaGroup = document.getElementById('posisiUtamaGroup');
  const posisiUtamaOptions = document.getElementById('posisiUtamaOptions');
  const labelAlasanUtama = document.getElementById('labelAlasanUtama');
  const alasanUtamaInput = document.getElementById('alasanUtama');
  const countAlasanUtama = document.getElementById('countAlasanUtama');

  const sikapInput = document.getElementById('sikapTidakDiterima');
  const countSikap = document.getElementById('countSikap');
  const divisiKeduaSelect = document.getElementById('divisiKedua');
  const posisiKeduaGroup = document.getElementById('posisiKeduaGroup');
  const posisiKeduaOptions = document.getElementById('posisiKeduaOptions');
  const labelAlasanKedua = document.getElementById('labelAlasanKedua');
  const alasanKeduaInput = document.getElementById('alasanKedua');
  const countAlasanKedua = document.getElementById('countAlasanKedua');

  // Elemen Media & Kreatif
  const keterampilanMediaList = document.getElementById('keterampilanMediaList');
  const otherSkillWrap = document.getElementById('otherSkillWrap');
  const keterampilanLainnyaInput = document.getElementById('keterampilanLainnya');

  // Ringkasan & sukses
  const summaryContainer = document.getElementById('summaryContainer');
  const regNumberDisplay = document.getElementById('regNumberDisplay');
  const successSummary = document.getElementById('successSummary');
  const btnRegisterAgain = document.getElementById('btnRegisterAgain');

  // State langkah aktif
  let currentStepKey = '1';

  const STEP_TITLES = {
    '1': 'Data Diri',
    '2': 'Divisi Utama',
    '3': 'Alasan Divisi Utama',
    '4': 'Rencana Cadangan',
    'media': 'Khusus Media & Kreatif',
    'confirm': 'Konfirmasi & Kirim'
  };

  /* -------------------- HELPER DIVISI & LANGKAH -------------------- */
  function getDivisionConfig(name) {
    return CONFIG.DIVISIONS.find(function (d) { return d.name === name; }) || null;
  }

  function getSelectedRadio(name) {
    const el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function isMediaSelected() {
    const utama = getSelectedRadio('divisiUtama');
    const kedua = divisiKeduaSelect.value;
    return utama === CONFIG.MEDIA_DIVISION || kedua === CONFIG.MEDIA_DIVISION;
  }

  function getActiveStepKeys() {
    const steps = ['1', '2', '3', '4'];
    if (isMediaSelected()) {
      steps.push('media');
    }
    steps.push('confirm');
    return steps;
  }

  /* -------------------- RENDER OPSI DARI CONFIG -------------------- */
  function renderDivisiUtama() {
    divisiUtamaGrid.innerHTML = CONFIG.DIVISIONS.map(function (div, idx) {
      const tag = div.positions ? '<span class="division-card-tag">2 Posisi</span>' : '';
      return (
        '<label class="division-card">' +
          '<input type="radio" name="divisiUtama" value="' + escapeHtml(div.name) + '" id="divUtama_' + idx + '">' +
          '<span class="division-card-body">' +
            '<span class="division-card-title">' + escapeHtml(div.name) + '</span>' +
            tag +
          '</span>' +
        '</label>'
      );
    }).join('');
  }

  function renderPositionOptions(container, radioName, positions, previousValue) {
    container.innerHTML = positions.map(function (pos) {
      const checked = previousValue === pos ? ' checked' : '';
      return (
        '<label class="pill-option">' +
          '<input type="radio" name="' + radioName + '" value="' + escapeHtml(pos) + '"' + checked + '>' +
          '<span class="pill-box">' + escapeHtml(pos) + '</span>' +
        '</label>'
      );
    }).join('');
  }

  function renderDivisiKeduaOptions() {
    const utama = getSelectedRadio('divisiUtama');
    const prevValue = divisiKeduaSelect.value;
    let html = '<option value="">-- Pilih Divisi Kedua --</option>';

    CONFIG.DIVISIONS.forEach(function (div) {
      if (div.name !== utama) {
        html += '<option value="' + escapeHtml(div.name) + '">' + escapeHtml(div.name) + '</option>';
      }
    });

    divisiKeduaSelect.innerHTML = html;

    // Pertahankan pilihan kedua jika masih valid (tidak sama dengan divisi utama)
    if (prevValue && prevValue !== utama) {
      divisiKeduaSelect.value = prevValue;
    } else {
      divisiKeduaSelect.value = '';
      updatePosisiKeduaVisibility();
      updateDynamicLabels();
    }
  }

  function renderMediaSkills() {
    keterampilanMediaList.innerHTML = CONFIG.MEDIA_SKILLS.map(function (skill, idx) {
      return (
        '<label class="check-card">' +
          '<input type="checkbox" name="keterampilanMedia" value="' + escapeHtml(skill) + '" id="skill_' + idx + '">' +
          '<span class="check-card-box">' +
            '<span class="check-indicator" aria-hidden="true">&#10003;</span>' +
            '<span>' + escapeHtml(skill) + '</span>' +
          '</span>' +
        '</label>'
      );
    }).join('');
  }

  /* -------------------- SINKRONISASI DINAMIS -------------------- */
  function updatePosisiUtamaVisibility() {
    const utama = getSelectedRadio('divisiUtama');
    const divCfg = getDivisionConfig(utama);
    if (divCfg && divCfg.positions) {
      const prev = getSelectedRadio('posisiUtama');
      renderPositionOptions(posisiUtamaOptions, 'posisiUtama', divCfg.positions, prev);
      posisiUtamaGroup.hidden = false;
    } else {
      posisiUtamaGroup.hidden = true;
      posisiUtamaOptions.innerHTML = '';
      setError('posisiUtama', '');
    }
  }

  function updatePosisiKeduaVisibility() {
    const kedua = divisiKeduaSelect.value;
    const divCfg = getDivisionConfig(kedua);
    if (divCfg && divCfg.positions) {
      const prev = getSelectedRadio('posisiKedua');
      renderPositionOptions(posisiKeduaOptions, 'posisiKedua', divCfg.positions, prev);
      posisiKeduaGroup.hidden = false;
    } else {
      posisiKeduaGroup.hidden = true;
      posisiKeduaOptions.innerHTML = '';
      setError('posisiKedua', '');
    }
  }

  function updateDynamicLabels() {
    const utama = getSelectedRadio('divisiUtama');
    const kedua = divisiKeduaSelect.value;

    labelAlasanUtama.innerHTML = utama
      ? 'Kenapa kamu ingin masuk Divisi ' + escapeHtml(utama) + '? <span class="req">*</span>'
      : 'Kenapa kamu ingin masuk divisi ini? <span class="req">*</span>';

    labelAlasanKedua.innerHTML = kedua
      ? 'Kenapa kamu memilih Divisi ' + escapeHtml(kedua) + ' sebagai pilihan kedua? <span class="req">*</span>'
      : 'Kenapa kamu memilih divisi kedua tersebut? <span class="req">*</span>';
  }

  function clearMediaAnswersIfNotNeeded() {
    if (isMediaSelected()) return;

    // Kosongkan semua jawaban field 12-14 jika Media & Kreatif tidak lagi dipilih
    form.querySelectorAll('input[name="keterampilanMedia"]').forEach(function (cb) {
      cb.checked = false;
      cb.disabled = false;
    });
    keterampilanLainnyaInput.value = '';
    otherSkillWrap.hidden = true;

    form.querySelectorAll('input[name="pengalamanKonten"], input[name="punyaAlat"]').forEach(function (rb) {
      rb.checked = false;
    });

    setError('keterampilanMedia', '');
    setError('pengalamanKonten', '');
    setError('punyaAlat', '');
  }

  function updateCharCounter(inputEl, counterEl, minLen) {
    const len = inputEl.value.trim().length;
    counterEl.textContent = len + ' / ' + minLen + ' karakter';
    counterEl.classList.toggle('valid', len >= minLen);
  }

  /* -------------------- ATURAN CHECKBOX MEDIA & KREATIF -------------------- */
  function handleMediaSkillChange(e) {
    const target = e.target;
    if (!target || target.name !== 'keterampilanMedia') return;

    const allChecks = Array.from(form.querySelectorAll('input[name="keterampilanMedia"]'));
    const noneCheck = allChecks.find(function (cb) { return cb.value === CONFIG.NONE_SKILL_LABEL; });
    const otherCheck = allChecks.find(function (cb) { return cb.value === CONFIG.OTHER_SKILL_LABEL; });

    if (target === noneCheck && noneCheck.checked) {
      // Jika "Belum punya..." dicentang, nonaktifkan & hapus centang opsi lain
      allChecks.forEach(function (cb) {
        if (cb !== noneCheck) {
          cb.checked = false;
          cb.disabled = true;
        }
      });
      keterampilanLainnyaInput.value = '';
      otherSkillWrap.hidden = true;
    } else if (target === noneCheck && !noneCheck.checked) {
      // Aktifkan kembali opsi lain
      allChecks.forEach(function (cb) {
        cb.disabled = false;
      });
    } else if (target !== noneCheck && target.checked) {
      // Jika opsi lain dicentang, otomatis hapus centang "Belum punya..."
      if (noneCheck) {
        noneCheck.checked = false;
      }
    }

    // Tampilkan/sembunyikan kolom teks "Yang lain"
    if (otherCheck && otherCheck.checked && !otherCheck.disabled) {
      otherSkillWrap.hidden = false;
      keterampilanLainnyaInput.focus();
    } else {
      otherSkillWrap.hidden = true;
      keterampilanLainnyaInput.value = '';
    }

    setError('keterampilanMedia', '');
  }

  /* -------------------- VALIDASI PER LANGKAH -------------------- */
  function setError(fieldKey, message) {
    const errEl = document.getElementById('err-' + fieldKey);
    if (errEl) errEl.textContent = message;
    const inputEl = document.getElementById(fieldKey);
    if (inputEl) inputEl.classList.toggle('is-invalid', Boolean(message));
  }

  function validateStep(stepKey) {
    let valid = true;

    if (stepKey === '1') {
      const nama = document.getElementById('namaLengkap').value.trim();
      const npm = document.getElementById('npm').value.trim();
      const prodi = document.getElementById('prodi').value;
      const semester = document.getElementById('semester').value;
      const kelas = getSelectedRadio('kelas');
      const status = getSelectedRadio('statusMahasiswa');

      if (!nama || nama.length < 2) {
        setError('namaLengkap', 'Nama lengkap wajib diisi (minimal 2 karakter).');
        valid = false;
      } else {
        setError('namaLengkap', '');
      }

      if (!/^\d{8,15}$/.test(npm)) {
        setError('npm', 'NPM harus berupa angka 8 sampai 15 digit tanpa spasi.');
        valid = false;
      } else {
        setError('npm', '');
      }

      if (!prodi) {
        setError('prodi', 'Silakan pilih program studi.');
        valid = false;
      } else {
        setError('prodi', '');
      }

      if (!semester) {
        setError('semester', 'Silakan pilih semester.');
        valid = false;
      } else {
        setError('semester', '');
      }

      if (!kelas) {
        setError('kelas', 'Silakan pilih kelas (Pagi atau Malam).');
        valid = false;
      } else {
        setError('kelas', '');
      }

      if (!status) {
        setError('statusMahasiswa', 'Silakan pilih status mahasiswa.');
        valid = false;
      } else {
        setError('statusMahasiswa', '');
      }
    }

    if (stepKey === '2') {
      const utama = getSelectedRadio('divisiUtama');
      if (!utama) {
        setError('divisiUtama', 'Silakan pilih satu divisi utama.');
        valid = false;
      } else {
        setError('divisiUtama', '');
      }

      const divCfg = getDivisionConfig(utama);
      if (divCfg && divCfg.positions) {
        const pos = getSelectedRadio('posisiUtama');
        if (!pos) {
          setError('posisiUtama', 'Silakan pilih posisi di BEM Inti (Sekretaris atau Bendahara).');
          valid = false;
        } else {
          setError('posisiUtama', '');
        }
      }
    }

    if (stepKey === '3') {
      const alasan = alasanUtamaInput.value.trim();
      if (alasan.length < 30) {
        setError('alasanUtama', 'Alasan masuk divisi utama minimal 30 karakter.');
        valid = false;
      } else {
        setError('alasanUtama', '');
      }
    }

    if (stepKey === '4') {
      const sikap = sikapInput.value.trim();
      const kedua = divisiKeduaSelect.value;
      const utama = getSelectedRadio('divisiUtama');
      const alasanKedua = alasanKeduaInput.value.trim();

      if (sikap.length < 20) {
        setError('sikapTidakDiterima', 'Jawaban sikap minimal 20 karakter.');
        valid = false;
      } else {
        setError('sikapTidakDiterima', '');
      }

      if (!kedua) {
        setError('divisiKedua', 'Silakan pilih divisi pilihan kedua.');
        valid = false;
      } else if (kedua === utama) {
        setError('divisiKedua', 'Divisi kedua tidak boleh sama dengan divisi utama.');
        valid = false;
      } else {
        setError('divisiKedua', '');
      }

      const divCfg2 = getDivisionConfig(kedua);
      if (divCfg2 && divCfg2.positions) {
        const pos2 = getSelectedRadio('posisiKedua');
        if (!pos2) {
          setError('posisiKedua', 'Silakan pilih posisi di BEM Inti untuk pilihan kedua.');
          valid = false;
        } else {
          setError('posisiKedua', '');
        }
      }

      if (alasanKedua.length < 30) {
        setError('alasanKedua', 'Alasan memilih divisi kedua minimal 30 karakter.');
        valid = false;
      } else {
        setError('alasanKedua', '');
      }
    }

    if (stepKey === 'media') {
      const checkedSkills = Array.from(form.querySelectorAll('input[name="keterampilanMedia"]:checked'))
        .map(function (cb) { return cb.value; });
      const otherVal = keterampilanLainnyaInput.value.trim();

      if (checkedSkills.length === 0) {
        setError('keterampilanMedia', 'Pilih minimal satu opsi keterampilan.');
        valid = false;
      } else if (checkedSkills.includes(CONFIG.OTHER_SKILL_LABEL) && otherVal.length < 2) {
        setError('keterampilanMedia', 'Isi keterangan keterampilan pada kolom "Yang lain".');
        valid = false;
      } else {
        setError('keterampilanMedia', '');
      }

      if (!getSelectedRadio('pengalamanKonten')) {
        setError('pengalamanKonten', 'Silakan pilih jawaban pengalaman konten/dokumentasi.');
        valid = false;
      } else {
        setError('pengalamanKonten', '');
      }

      if (!getSelectedRadio('punyaAlat')) {
        setError('punyaAlat', 'Silakan pilih apakah kamu memiliki kamera/alat dokumentasi.');
        valid = false;
      } else {
        setError('punyaAlat', '');
      }
    }

    return valid;
  }

  /* -------------------- KUMPULKAN DATA & RINGKASAN -------------------- */
  function collectFormData() {
    const mediaActive = isMediaSelected();
    let keterampilanList = [];

    if (mediaActive) {
      const checked = Array.from(form.querySelectorAll('input[name="keterampilanMedia"]:checked'))
        .map(function (cb) { return cb.value; });
      const otherText = keterampilanLainnyaInput.value.trim();

      keterampilanList = checked.map(function (val) {
        if (val === CONFIG.OTHER_SKILL_LABEL) {
          return 'Lainnya: ' + otherText;
        }
        return val;
      });
    }

    return {
      namaLengkap: document.getElementById('namaLengkap').value.trim(),
      npm: document.getElementById('npm').value.trim(),
      prodi: document.getElementById('prodi').value,
      semester: document.getElementById('semester').value,
      kelas: getSelectedRadio('kelas'),
      statusMahasiswa: getSelectedRadio('statusMahasiswa'),
      divisi: getSelectedRadio('divisiUtama'),
      posisi: getSelectedRadio('posisiUtama'),
      alasan: alasanUtamaInput.value.trim(),
      sikapTidakDiterima: sikapInput.value.trim(),
      divisiKedua: divisiKeduaSelect.value,
      posisiKedua: getSelectedRadio('posisiKedua'),
      alasanKedua: alasanKeduaInput.value.trim(),
      keterampilanMedia: mediaActive ? keterampilanList.join(', ') : '',
      pengalamanKonten: mediaActive ? getSelectedRadio('pengalamanKonten') : '',
      punyaAlat: mediaActive ? getSelectedRadio('punyaAlat') : ''
    };
  }

  function renderSummary(data, containerEl, compact) {
    const row = function (label, value) {
      return (
        '<div class="summary-row">' +
          '<span class="summary-key">' + escapeHtml(label) + '</span>' +
          '<span class="summary-val">' + escapeHtml(value || '-') + '</span>' +
        '</div>'
      );
    };

    let html = '<h3 class="summary-section-title">Data Diri</h3>';
    html += row('Nama Lengkap', data.namaLengkap);
    html += row('NPM', data.npm);
    html += row('Prodi / Semester', data.prodi + ' — Semester ' + data.semester);
    html += row('Kelas / Status', data.kelas + ' — ' + data.statusMahasiswa);

    html += '<h3 class="summary-section-title">Pilihan Divisi</h3>';
    html += row('Divisi Utama', data.divisi + (data.posisi ? ' (' + data.posisi + ')' : ''));
    if (!compact) html += row('Alasan Divisi Utama', data.alasan);
    if (!compact) html += row('Sikap Jika Tidak Diterima', data.sikapTidakDiterima);
    html += row('Divisi Pilihan Kedua', data.divisiKedua + (data.posisiKedua ? ' (' + data.posisiKedua + ')' : ''));
    if (!compact) html += row('Alasan Divisi Kedua', data.alasanKedua);

    if (data.keterampilanMedia || data.pengalamanKonten || data.punyaAlat) {
      html += '<h3 class="summary-section-title">Khusus Media &amp; Kreatif</h3>';
      html += row('Keterampilan', data.keterampilanMedia);
      html += row('Pengalaman Konten', data.pengalamanKonten);
      html += row('Punya Kamera/Alat', data.punyaAlat);
    }

    containerEl.innerHTML = html;
  }

  /* -------------------- NAVIGASI LANGKAH -------------------- */
  function showStep(stepKey) {
    const steps = getActiveStepKeys();
    const index = steps.indexOf(stepKey);
    if (index === -1) return;

    currentStepKey = stepKey;

    form.querySelectorAll('.form-step').forEach(function (el) {
      el.classList.toggle('active', el.dataset.step === stepKey);
    });

    const total = steps.length;
    const stepNumber = index + 1;
    const pct = Math.round((stepNumber / total) * 100);

    progressStepText.textContent = 'Langkah ' + stepNumber + ' dari ' + total;
    progressStepName.textContent = STEP_TITLES[stepKey] || '';
    progressFill.style.width = pct + '%';
    progressTrack.setAttribute('aria-valuenow', String(pct));

    btnPrev.hidden = index === 0;
    const isLast = stepKey === 'confirm';
    btnNext.hidden = isLast;
    btnSubmit.hidden = !isLast;
    submitErrorBox.hidden = true;

    if (isLast) {
      renderSummary(collectFormData(), summaryContainer, false);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* -------------------- KIRIM DATA KE APPS SCRIPT -------------------- */
  async function handleSubmit(e) {
    e.preventDefault();
    submitErrorBox.hidden = true;

    // Validasi ulang seluruh langkah aktif sebelum kirim
    const steps = getActiveStepKeys().filter(function (k) { return k !== 'confirm'; });
    for (let i = 0; i < steps.length; i++) {
      if (!validateStep(steps[i])) {
        showStep(steps[i]);
        return;
      }
    }

    const payload = collectFormData();
    payload.action = 'submit';

    setSubmitting(true);
    try {
      // Pakai text/plain agar browser tidak mengirim OPTIONS preflight CORS ke Apps Script
      const res = await fetch(CONFIG.SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (!result.ok) {
        throw new Error(result.message || 'Gagal mengirim pendaftaran.');
      }

      // Tampilkan layar sukses
      regNumberDisplay.textContent = result.nomorPendaftaran || '-';
      renderSummary(payload, successSummary, true);
      formSection.hidden = true;
      successSection.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      submitErrorBox.textContent = err.message || 'Terjadi kesalahan koneksi. Silakan coba lagi.';
      submitErrorBox.hidden = false;
    } finally {
      setSubmitting(false);
    }
  }

  function setSubmitting(loading) {
    btnSubmit.disabled = loading;
    btnPrev.disabled = loading;
    btnSubmit.querySelector('.btn-text').textContent = loading ? 'Mengirim...' : 'Kirim Pendaftaran';
    btnSubmit.querySelector('.btn-spinner').hidden = !loading;
  }

  /* -------------------- EVENT LISTENERS -------------------- */
  // Filter NPM agar hanya menerima angka saat diketik
  document.getElementById('npm').addEventListener('input', function (e) {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 15);
  });

  divisiUtamaGrid.addEventListener('change', function () {
    updatePosisiUtamaVisibility();
    renderDivisiKeduaOptions();
    updateDynamicLabels();
    clearMediaAnswersIfNotNeeded();
    setError('divisiUtama', '');
  });

  divisiKeduaSelect.addEventListener('change', function () {
    updatePosisiKeduaVisibility();
    updateDynamicLabels();
    clearMediaAnswersIfNotNeeded();
    setError('divisiKedua', '');
  });

  alasanUtamaInput.addEventListener('input', function () {
    updateCharCounter(alasanUtamaInput, countAlasanUtama, 30);
  });

  sikapInput.addEventListener('input', function () {
    updateCharCounter(sikapInput, countSikap, 20);
  });

  alasanKeduaInput.addEventListener('input', function () {
    updateCharCounter(alasanKeduaInput, countAlasanKedua, 30);
  });

  keterampilanMediaList.addEventListener('change', handleMediaSkillChange);

  btnNext.addEventListener('click', function () {
    if (!validateStep(currentStepKey)) return;
    const steps = getActiveStepKeys();
    const nextIdx = steps.indexOf(currentStepKey) + 1;
    if (nextIdx < steps.length) {
      showStep(steps[nextIdx]);
    }
  });

  btnPrev.addEventListener('click', function () {
    const steps = getActiveStepKeys();
    const prevIdx = steps.indexOf(currentStepKey) - 1;
    if (prevIdx >= 0) {
      showStep(steps[prevIdx]);
    }
  });

  form.addEventListener('submit', handleSubmit);

  btnRegisterAgain.addEventListener('click', function () {
    form.reset();
    posisiUtamaGroup.hidden = true;
    posisiUtamaOptions.innerHTML = '';
    posisiKeduaGroup.hidden = true;
    posisiKeduaOptions.innerHTML = '';
    otherSkillWrap.hidden = true;
    renderDivisiKeduaOptions();
    updateDynamicLabels();
    updateCharCounter(alasanUtamaInput, countAlasanUtama, 30);
    updateCharCounter(sikapInput, countSikap, 20);
    updateCharCounter(alasanKeduaInput, countAlasanKedua, 30);
    form.querySelectorAll('input[name="keterampilanMedia"]').forEach(function (cb) {
      cb.disabled = false;
    });
    successSection.hidden = true;
    formSection.hidden = false;
    showStep('1');
  });

  /* -------------------- UTILITAS ESCAPE HTML -------------------- */
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* -------------------- STARTUP -------------------- */
  renderDivisiUtama();
  renderDivisiKeduaOptions();
  renderMediaSkills();
  showStep('1');
})();
