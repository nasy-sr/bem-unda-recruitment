/* ==========================================================================
   HALAMAN PORTAL ANGGOTA DIVISI (admin.html)
   Sandi diverifikasi 100% di Google Apps Script (server-side).
   ========================================================================== */
(function initAdminPortal() {
  const CONFIG = window.BEM_CONFIG;
  const loginSection = document.getElementById('loginSection');
  const dashboardSection = document.getElementById('dashboardSection');
  if (!loginSection || !dashboardSection || !CONFIG) return;

  // Kunci penyimpanan sementara (hilang saat tab ditutup)
  const SESSION_KEY = 'bem_unda_divisi_session_v1';
  const FAIL_KEY = 'bem_unda_login_fail_v1';
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_SECONDS = 30;

  // Elemen Login
  const loginForm = document.getElementById('loginForm');
  const loginDivisi = document.getElementById('loginDivisi');
  const loginPassword = document.getElementById('loginPassword');
  const btnTogglePass = document.getElementById('btnTogglePass');
  const btnLogin = document.getElementById('btnLogin');
  const loginError = document.getElementById('loginError');
  const lockoutMsg = document.getElementById('lockoutMsg');

  // Elemen Dashboard
  const activeDivisiTitle = document.getElementById('activeDivisiTitle');
  const lastUpdatedText = document.getElementById('lastUpdatedText');
  const btnRefresh = document.getElementById('btnRefresh');
  const btnExportCsv = document.getElementById('btnExportCsv');
  const btnLogout = document.getElementById('btnLogout');
  const statsGrid = document.getElementById('statsGrid');

  // Filter & Pencarian
  const searchInput = document.getElementById('searchInput');
  const filterProdi = document.getElementById('filterProdi');
  const filterSemester = document.getElementById('filterSemester');
  const filterKelas = document.getElementById('filterKelas');
  const filterStatus = document.getElementById('filterStatus');
  const filterPendaftaranKe = document.getElementById('filterPendaftaranKe');
  const filterPosisiWrap = document.getElementById('filterPosisiWrap');
  const filterPosisi = document.getElementById('filterPosisi');
  const filterMediaSkill = document.getElementById('filterMediaSkill');
  const filterMediaPengalaman = document.getElementById('filterMediaPengalaman');
  const filterMediaAlat = document.getElementById('filterMediaAlat');
  const mobileSort = document.getElementById('mobileSort');
  const btnResetFilter = document.getElementById('btnResetFilter');
  const resultCountText = document.getElementById('resultCountText');

  // Tabel & Status
  const loadingState = document.getElementById('loadingState');
  const dashErrorBox = document.getElementById('dashErrorBox');
  const emptyState = document.getElementById('emptyState');
  const tableWrap = document.getElementById('tableWrap');
  const tableHead = document.getElementById('tableHead');
  const tableBody = document.getElementById('tableBody');

  // Modal Detail
  const detailModal = document.getElementById('detailModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const modalBody = document.getElementById('modalBody');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const btnCloseModalFooter = document.getElementById('btnCloseModalFooter');

  // State aplikasi admin
  let currentSession = null; // { divisi, password }
  let rawRows = [];
  let filteredRows = [];
  let sortState = { key: 'timestamp', dir: 'desc' };
  let lockoutTimer = null;

  /* -------------------- INISIALISASI DROPDOWN DIVISI -------------------- */
  function populateDivisionSelect() {
    CONFIG.DIVISIONS.forEach(function (div) {
      const opt = document.createElement('option');
      opt.value = div.name;
      opt.textContent = div.name;
      loginDivisi.appendChild(opt);
    });
  }

  /* -------------------- PROTEKSI SALAH SANDI (5x -> 30 DETIK) -------------------- */
  function getFailState() {
    try {
      return JSON.parse(sessionStorage.getItem(FAIL_KEY)) || { count: 0, until: 0 };
    } catch (_) {
      return { count: 0, until: 0 };
    }
  }

  function saveFailState(state) {
    sessionStorage.setItem(FAIL_KEY, JSON.stringify(state));
  }

  function clearFailState() {
    sessionStorage.removeItem(FAIL_KEY);
  }

  function recordFailedAttempt() {
    const state = getFailState();
    state.count += 1;
    if (state.count >= MAX_FAILED_ATTEMPTS) {
      state.until = Date.now() + LOCKOUT_SECONDS * 1000;
      state.count = 0;
    }
    saveFailState(state);
    checkLockout();
  }

  function checkLockout() {
    if (lockoutTimer) {
      clearInterval(lockoutTimer);
      lockoutTimer = null;
    }

    const state = getFailState();
    const remainingMs = state.until - Date.now();
    if (remainingMs <= 0) {
      lockoutMsg.hidden = true;
      btnLogin.disabled = false;
      return false;
    }

    btnLogin.disabled = true;
    lockoutMsg.hidden = false;

    const updateCountdown = function () {
      const left = Math.ceil((state.until - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(lockoutTimer);
        lockoutTimer = null;
        lockoutMsg.hidden = true;
        btnLogin.disabled = false;
      } else {
        lockoutMsg.textContent =
          'Terlalu banyak percobaan sandi salah. Silakan tunggu ' + left + ' detik sebelum mencoba lagi.';
      }
    };

    updateCountdown();
    lockoutTimer = setInterval(updateCountdown, 500);
    return true;
  }

  /* -------------------- KOMUNIKASI DENGAN APPS SCRIPT -------------------- */
  async function fetchDivisionData(divisi, password) {
    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'getData',
        divisi: divisi,
        password: password
      })
    });
    return await res.json();
  }

  /* -------------------- LOGIN & LOGOUT -------------------- */
  async function handleLogin(e) {
    e.preventDefault();
    loginError.hidden = true;

    if (checkLockout()) return;

    const divisi = loginDivisi.value;
    const password = loginPassword.value;

    if (!divisi || !password) {
      loginError.textContent = 'Pilih divisi dan masukkan sandi terlebih dahulu.';
      loginError.hidden = false;
      return;
    }

    setLoginLoading(true);
    try {
      const result = await fetchDivisionData(divisi, password);
      if (!result.ok) {
        recordFailedAttempt();
        throw new Error(result.message || 'Divisi atau sandi tidak sesuai.');
      }

      clearFailState();
      currentSession = { divisi: divisi, password: password };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(currentSession));
      loginPassword.value = '';

      enterDashboard(result.data || []);
    } catch (err) {
      loginError.textContent = err.message || 'Gagal menghubungi server.';
      loginError.hidden = false;
    } finally {
      setLoginLoading(false);
    }
  }

  function setLoginLoading(loading) {
    btnLogin.disabled = loading || checkLockout();
    btnLogin.querySelector('.btn-text').textContent = loading ? 'Memverifikasi...' : 'Masuk ke Dashboard';
    btnLogin.querySelector('.btn-spinner').hidden = !loading;
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    currentSession = null;
    rawRows = [];
    filteredRows = [];
    dashboardSection.hidden = true;
    loginSection.hidden = false;
    loginError.hidden = true;
  }

  /* -------------------- DASHBOARD & KONFIGURASI KOLOM -------------------- */
  function isBemInti() {
    return currentSession && currentSession.divisi === 'BEM Inti';
  }

  function isMediaDivisi() {
    return currentSession && currentSession.divisi === CONFIG.MEDIA_DIVISION;
  }

  function enterDashboard(rows) {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    activeDivisiTitle.textContent = currentSession.divisi;

    // Tampilkan filter khusus sesuai divisi yang login
    filterPosisiWrap.hidden = !isBemInti();
    document.querySelectorAll('.media-filter').forEach(function (el) {
      el.hidden = !isMediaDivisi();
    });

    resetFilters(false);
    setData(rows);
  }

  function setData(rows) {
    rawRows = Array.isArray(rows) ? rows : [];
    lastUpdatedText.textContent =
      'Terakhir dimuat: ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    renderStats(rawRows);
    applyFiltersAndRender();
  }

  async function reloadData() {
    if (!currentSession) return;
    dashErrorBox.hidden = true;
    loadingState.hidden = false;
    tableWrap.hidden = true;
    emptyState.hidden = true;

    try {
      const result = await fetchDivisionData(currentSession.divisi, currentSession.password);
      if (!result.ok) {
        throw new Error(result.message || 'Gagal memuat ulang data.');
      }
      setData(result.data || []);
    } catch (err) {
      dashErrorBox.textContent = err.message || 'Terjadi kesalahan saat memuat data.';
      dashErrorBox.hidden = false;
    } finally {
      loadingState.hidden = true;
    }
  }

  /* -------------------- RINGKASAN STATISTIK -------------------- */
  function countBy(rows, getter) {
    const map = {};
    rows.forEach(function (r) {
      const key = getter(r) || '-';
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map).sort(function (a, b) { return b[1] - a[1]; });
  }

  function renderStatListCard(title, entries) {
    const itemsHtml = entries.length
      ? entries.map(function (pair) {
          return '<li><span>' + escapeHtml(pair[0]) + '</span><strong>' + pair[1] + '</strong></li>';
        }).join('')
      : '<li><span>Belum ada data</span><strong>0</strong></li>';

    return (
      '<div class="stat-card">' +
        '<h3 class="stat-title">' + escapeHtml(title) + '</h3>' +
        '<ul class="stat-list">' + itemsHtml + '</ul>' +
      '</div>'
    );
  }

  function renderStats(rows) {
    let html =
      '<div class="stat-card stat-card-highlight">' +
        '<h3 class="stat-title">Total Pendaftar</h3>' +
        '<div class="stat-big-number">' + rows.length + '</div>' +
      '</div>';

    if (isBemInti()) {
      html += renderStatListCard('Posisi BEM Inti', countBy(rows, function (r) { return r.posisi; }));
    }

    html += renderStatListCard('Per Program Studi', countBy(rows, function (r) { return r.prodi; }));
    html += renderStatListCard('Semester & Kelas', [
      ['Semester 1', rows.filter(function (r) { return String(r.semester) === '1'; }).length],
      ['Semester 3', rows.filter(function (r) { return String(r.semester) === '3'; }).length],
      ['Kelas Pagi', rows.filter(function (r) { return r.kelas === 'Pagi'; }).length],
      ['Kelas Malam', rows.filter(function (r) { return r.kelas === 'Malam'; }).length]
    ]);
    html += renderStatListCard('Status Mahasiswa', [
      ['KIP', rows.filter(function (r) { return r.status === 'KIP'; }).length],
      ['Mahasiswa Reguler', rows.filter(function (r) { return r.status === 'Mahasiswa Reguler'; }).length]
    ]);
    html += renderStatListCard('Sebaran Divisi Pilihan Kedua', countBy(rows, function (r) { return r.divisiKedua; }));

    if (isMediaDivisi()) {
      const skillCount = {
        Fotografi: 0,
        Videografi: 0,
        Desain: 0,
        'Belum punya': 0,
        Lainnya: 0
      };
      rows.forEach(function (r) {
        const s = String(r.keterampilanMedia || '');
        if (s.includes('Fotografi')) skillCount.Fotografi++;
        if (s.includes('Videografi')) skillCount.Videografi++;
        if (s.includes('Desain')) skillCount.Desain++;
        if (s.includes('Belum punya')) skillCount['Belum punya']++;
        if (s.includes('Lainnya:')) skillCount.Lainnya++;
      });

      html += renderStatListCard('Keterampilan Media', Object.entries(skillCount));
      html += renderStatListCard('Pengalaman & Alat', [
        ['Berpengalaman', rows.filter(function (r) { return r.pengalamanKonten === 'Ya, saya berpengalaman'; }).length],
        ['Belum Berpengalaman', rows.filter(function (r) { return r.pengalamanKonten === 'Saya belum berpengalaman'; }).length],
        ['Punya Kamera/Alat', rows.filter(function (r) { return r.punyaAlat === 'Ya'; }).length],
        ['Tidak Punya Alat', rows.filter(function (r) { return r.punyaAlat === 'Tidak'; }).length]
      ]);
    }

    statsGrid.innerHTML = html;
  }

  /* -------------------- FILTER, SORT & RENDER TABEL -------------------- */
  function getTableColumns() {
    const cols = [
      { key: 'timestamp', label: 'Waktu' },
      { key: 'pendaftaranKe', label: 'Daftar ke-' },
      { key: 'nama', label: 'Nama' },
      { key: 'npm', label: 'NPM' },
      { key: 'prodi', label: 'Prodi' },
      { key: 'semester', label: 'Smt' },
      { key: 'kelas', label: 'Kelas' },
      { key: 'status', label: 'Status' }
    ];

    if (isBemInti()) {
      cols.push({ key: 'posisi', label: 'Posisi' });
    }

    cols.push(
      { key: 'alasan', label: 'Alasan' },
      { key: 'sikap', label: 'Sikap Jika Tidak Diterima' },
      { key: 'divisiKedua', label: 'Divisi Pilihan Kedua' },
      { key: 'alasanKedua', label: 'Alasan Pilihan Kedua' }
    );

    if (isMediaDivisi()) {
      cols.push(
        { key: 'keterampilanMedia', label: 'Keterampilan' },
        { key: 'pengalamanKonten', label: 'Pengalaman Konten' },
        { key: 'punyaAlat', label: 'Kamera/Alat' }
      );
    }

    return cols;
  }

  function applyFiltersAndRender() {
    const q = searchInput.value.trim().toLowerCase();
    const prodi = filterProdi.value;
    const smt = filterSemester.value;
    const kelas = filterKelas.value;
    const status = filterStatus.value;
    const regKe = filterPendaftaranKe.value;
    const posisi = filterPosisi.value;
    const skill = filterMediaSkill.value;
    const exp = filterMediaPengalaman.value;
    const alat = filterMediaAlat.value;

    filteredRows = rawRows.filter(function (r) {
      if (prodi && r.prodi !== prodi) return false;
      if (smt && String(r.semester) !== smt) return false;
      if (kelas && r.kelas !== kelas) return false;
      if (status && r.status !== status) return false;
      if (regKe === '1' && Number(r.pendaftaranKe) !== 1) return false;
      if (regKe === 'repeat' && Number(r.pendaftaranKe) < 2) return false;
      if (isBemInti() && posisi && r.posisi !== posisi) return false;

      if (isMediaDivisi()) {
        if (skill) {
          const sText = String(r.keterampilanMedia || '');
          if (skill === '__LAINNYA__') {
            if (!sText.includes('Lainnya:')) return false;
          } else if (!sText.includes(skill)) {
            return false;
          }
        }
        if (exp && r.pengalamanKonten !== exp) return false;
        if (alat && r.punyaAlat !== alat) return false;
      }

      if (q) {
        const haystack = [
          r.nama, r.npm, r.prodi, r.posisi, r.alasan, r.sikap,
          r.divisiKedua, r.alasanKedua, r.keterampilanMedia
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    // Pengurutan
    filteredRows.sort(function (a, b) {
      const k = sortState.key;
      let va = a[k] == null ? '' : a[k];
      let vb = b[k] == null ? '' : b[k];

      if (k === 'pendaftaranKe' || k === 'semester') {
        va = Number(va) || 0;
        vb = Number(vb) || 0;
      } else if (k === 'timestamp') {
        va = new Date(va).getTime() || 0;
        vb = new Date(vb).getTime() || 0;
      } else {
        va = String(va).toLowerCase();
        vb = String(vb).toLowerCase();
      }

      if (va < vb) return sortState.dir === 'asc' ? -1 : 1;
      if (va > vb) return sortState.dir === 'asc' ? 1 : -1;
      return 0;
    });

    resultCountText.textContent = 'Menampilkan ' + filteredRows.length + ' dari ' + rawRows.length + ' pendaftar';
    renderTable();
  }

  function renderTable() {
    const cols = getTableColumns();

    // Render Header Tabel
    tableHead.innerHTML = '<tr>' + cols.map(function (c) {
      const arrow = sortState.key === c.key ? (sortState.dir === 'asc' ? ' &#9650;' : ' &#9660;') : '';
      return '<th data-sort="' + c.key + '">' + escapeHtml(c.label) + arrow + '</th>';
    }).join('') + '</tr>';

    if (filteredRows.length === 0) {
      tableWrap.hidden = true;
      emptyState.hidden = false;
      tableBody.innerHTML = '';
      return;
    }

    emptyState.hidden = true;
    tableWrap.hidden = false;

    tableBody.innerHTML = filteredRows.map(function (row, idx) {
      const tds = cols.map(function (c) {
        let content = '';
        if (c.key === 'timestamp') {
          content = escapeHtml(formatDateTime(row.timestamp));
        } else if (c.key === 'pendaftaranKe') {
          const ke = Number(row.pendaftaranKe) || 1;
          content = ke > 1
            ? '<span class="badge-repeat">Pendaftaran ke-' + ke + '</span>'
            : '1';
        } else if (c.key === 'nama') {
          const ke = Number(row.pendaftaranKe) || 1;
          content = '<strong>' + escapeHtml(row.nama) + '</strong>' +
            (ke > 1 ? '<span class="badge-repeat">Ke-' + ke + '</span>' : '');
        } else if (c.key === 'posisi') {
          content = '<span class="badge-pos">' + escapeHtml(row.posisi || '-') + '</span>';
        } else if (c.key === 'divisiKedua') {
          const d2 = row.divisiKedua + (row.posisiKedua ? ' (' + row.posisiKedua + ')' : '');
          content = escapeHtml(d2);
        } else if (c.key === 'alasan' || c.key === 'sikap' || c.key === 'alasanKedua') {
          content = '<span class="cell-truncate">' + escapeHtml(row[c.key] || '-') + '</span>';
        } else {
          content = escapeHtml(row[c.key] || '-');
        }

        return '<td data-label="' + escapeHtml(c.label) + '">' + content + '</td>';
      }).join('');

      return '<tr data-row-index="' + idx + '">' + tds + '</tr>';
    }).join('');
  }

  /* -------------------- MODAL DETAIL PENDAFTAR -------------------- */
  function openDetailModal(row) {
    const ke = Number(row.pendaftaranKe) || 1;
    modalTitle.textContent = row.nama || 'Detail Pendaftar';
    modalSubtitle.textContent =
      'NPM ' + row.npm + ' • ' + formatDateTime(row.timestamp) + ' • Pendaftaran ke-' + ke;

    const item = function (label, val) {
      return (
        '<div class="summary-row">' +
          '<span class="summary-key">' + escapeHtml(label) + '</span>' +
          '<span class="summary-val">' + escapeHtml(val || '-') + '</span>' +
        '</div>'
      );
    };

    let html = '<div class="summary-box">';
    html += '<h4 class="summary-section-title">Data Diri</h4>';
    html += item('Nama Lengkap', row.nama);
    html += item('NPM', row.npm);
    html += item('Program Studi', row.prodi);
    html += item('Semester', row.semester);
    html += item('Kelas', row.kelas);
    html += item('Status Mahasiswa', row.status);
    html += item('Pendaftaran ke-', String(ke));

    html += '<h4 class="summary-section-title">Pilihan Divisi</h4>';
    html += item('Divisi Utama', row.divisi + (row.posisi ? ' (' + row.posisi + ')' : ''));
    html += item('Alasan Masuk Divisi Utama', row.alasan);
    html += item('Sikap Jika Tidak Diterima', row.sikap);
    html += item('Divisi Pilihan Kedua', row.divisiKedua + (row.posisiKedua ? ' (' + row.posisiKedua + ')' : ''));
    html += item('Alasan Divisi Kedua', row.alasanKedua);

    if (isMediaDivisi()) {
      html += '<h4 class="summary-section-title">Khusus Media &amp; Kreatif</h4>';
      html += item('Keterampilan', row.keterampilanMedia);
      html += item('Pengalaman Konten/Dokumentasi', row.pengalamanKonten);
      html += item('Memiliki Kamera/Alat', row.punyaAlat);
    }
    html += '</div>';

    modalBody.innerHTML = html;
    detailModal.hidden = false;
  }

  function closeDetailModal() {
    detailModal.hidden = true;
  }

  /* -------------------- UNDUH CSV -------------------- */
  function exportToCsv() {
    if (filteredRows.length === 0) return;

    const headers = [
      'Waktu', 'Pendaftaran Ke', 'Nama Lengkap', 'NPM', 'Prodi', 'Semester',
      'Kelas', 'Status', 'Divisi Utama', 'Posisi', 'Alasan',
      'Sikap Jika Tidak Diterima', 'Divisi Kedua', 'Posisi Kedua', 'Alasan Divisi Kedua'
    ];
    if (isMediaDivisi()) {
      headers.push('Keterampilan Media', 'Pengalaman Konten', 'Punya Alat Dokumentasi');
    }

    const csvEscape = function (v) {
      const s = String(v == null ? '' : v).replace(/"/g, '""');
      return '"' + s + '"';
    };

    const lines = [headers.map(csvEscape).join(',')];
    filteredRows.forEach(function (r) {
      const cols = [
        formatDateTime(r.timestamp), r.pendaftaranKe, r.nama, r.npm, r.prodi,
        r.semester, r.kelas, r.status, r.divisi, r.posisi, r.alasan,
        r.sikap, r.divisiKedua, r.posisiKedua, r.alasanKedua
      ];
      if (isMediaDivisi()) {
        cols.push(r.keterampilanMedia, r.pengalamanKonten, r.punyaAlat);
      }
      lines.push(cols.map(csvEscape).join(','));
    });

    // BOM UTF-8 agar Excel membaca karakter Indonesia dengan benar
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = currentSession.divisi.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = 'pendaftar-' + safeName + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function resetFilters(rerender) {
    searchInput.value = '';
    filterProdi.value = '';
    filterSemester.value = '';
    filterKelas.value = '';
    filterStatus.value = '';
    filterPendaftaranKe.value = '';
    filterPosisi.value = '';
    filterMediaSkill.value = '';
    filterMediaPengalaman.value = '';
    filterMediaAlat.value = '';
    if (rerender !== false) applyFiltersAndRender();
  }

  /* -------------------- UTILITAS -------------------- */
  function formatDateTime(val) {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* -------------------- EVENT LISTENERS -------------------- */
  loginForm.addEventListener('submit', handleLogin);

  btnTogglePass.addEventListener('click', function () {
    const isPass = loginPassword.type === 'password';
    loginPassword.type = isPass ? 'text' : 'password';
    btnTogglePass.textContent = isPass ? 'Tutup' : 'Lihat';
  });

  btnLogout.addEventListener('click', handleLogout);
  btnRefresh.addEventListener('click', reloadData);
  btnExportCsv.addEventListener('click', exportToCsv);
  btnResetFilter.addEventListener('click', function () { resetFilters(true); });

  [
    searchInput, filterProdi, filterSemester, filterKelas, filterStatus,
    filterPendaftaranKe, filterPosisi, filterMediaSkill, filterMediaPengalaman, filterMediaAlat
  ].forEach(function (el) {
    el.addEventListener('input', applyFiltersAndRender);
    el.addEventListener('change', applyFiltersAndRender);
  });

  mobileSort.addEventListener('change', function () {
    const parts = mobileSort.value.split(':');
    sortState = { key: parts[0], dir: parts[1] };
    applyFiltersAndRender();
  });

  tableHead.addEventListener('click', function (e) {
    const th = e.target.closest('th[data-sort]');
    if (!th) return;
    const key = th.dataset.sort;
    if (sortState.key === key) {
      sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
    } else {
      sortState = { key: key, dir: 'asc' };
    }
    applyFiltersAndRender();
  });

  tableBody.addEventListener('click', function (e) {
    const tr = e.target.closest('tr[data-row-index]');
    if (!tr) return;
    const row = filteredRows[Number(tr.dataset.rowIndex)];
    if (row) openDetailModal(row);
  });

  btnCloseModal.addEventListener('click', closeDetailModal);
  btnCloseModalFooter.addEventListener('click', closeDetailModal);
  detailModal.addEventListener('click', function (e) {
    if (e.target === detailModal) closeDetailModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !detailModal.hidden) closeDetailModal();
  });

  /* -------------------- STARTUP & CEK SESI -------------------- */
  populateDivisionSelect();
  checkLockout();

  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (saved && saved.divisi && saved.password) {
      currentSession = saved;
      enterDashboard([]);
      reloadData();
    }
  } catch (_) {
    sessionStorage.removeItem(SESSION_KEY);
  }
})();
