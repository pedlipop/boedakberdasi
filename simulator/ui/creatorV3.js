// Boedak Berdasi — Card Creator v3.1 Studio (Kotak 1:1 · 65×65 mm · Deck per Departemen)
// Features: 1:1 Square Preview, 6 Department Decks (50/50 ratio), 104-Card Full Kit Generator,
// Stack/Order Jika->Maka Logic, List/Grid View, Effect Bar, & 12-per-A4 (3×4 · 65×65 mm) Print Sheet!

(function () {
  const STORAGE_KEY = 'boedak_v3_1_cards';

  const DEPTS = [
    { id: 'umum', label: 'Deck Tengah (Situasi / Kelalaian)', short: 'TENGAH' },
    { id: 'it', label: '📄 Legal / IT (#Dokumen)', short: 'LEGAL/IT', main: 'Dokumen' },
    { id: 'mkt', label: '🗣️ Marketing / PR (#Politisi)', short: 'MKT/PR', main: 'Politisi' },
    { id: 'ops', label: '⚙️ Operasional (#Operasional)', short: 'OPS', main: 'Operasional' },
    { id: 'fin', label: '💰 Finance (#Keuangan)', short: 'FINANCE', main: 'Keuangan' },
    { id: 'hrd', label: '👔 HRD (#Dok + #Pol)', short: 'HRD', main: 'Dokumen' },
    { id: 'sls', label: '📈 Sales (#Keu + #Ops)', short: 'SALES', main: 'Keuangan' }
  ];

  const TAG_NUM = { Dokumen: 1, Operasional: 2, Keuangan: 3, Politisi: 4 };

  const MEMO_BY_TAG = {
    Dokumen: { id: 'revisi', label: '[REVISI]', desc: 'Putar 90° kartu Meja target (-1 KPI saat maju)' },
    Politisi: { id: 'diincer', label: '[DIINCER BOS]', desc: 'Turn depan target otomatis kena Tunjuk Bos (Acak)' },
    Operasional: { id: 'lembur', label: '[LEMBUR]', desc: 'Ronde Lembur (Akhir Fase 2): Wajib main +1 kartu!' },
    Keuangan: { id: 'beku_budget', label: '[BEKU BUDGET]', desc: 'Turn depan target tidak bisa pakai Token Bonus' }
  };

  const V3_NAME_POOLS = {
    kinerja: {
      Dokumen: { p: ['Audit SOP', 'Arsip Digital', 'Notulen Direksi', 'Draft Kontrak', 'Laporan ISO', 'Verifikasi Data', 'Revisi Kilat'], s: ['Tanpa Cacat', 'Siap ACC', 'Tepat Waktu', 'Versi Final', 'Full Lampiran', 'Anti Revisi'] },
      Politisi: { p: ['Lobi Direksi', 'Koordinasi Divisi', 'Pitching VIP', 'Diplomasi Rapat', 'Presentasi Kunci', 'Sinergi Tim'], s: ['Tepuk Tangan', 'Dapat ACC Cepat', 'Mulus di RUPS', 'Naik Daun', 'Diapresiasi Bos', 'Satu Suara'] },
      Operasional: { p: ['Eksekusi Cepat', 'Zero Downtime', 'Stabilisasi ERP', 'Pengiriman Kilat', 'Automasi Kerja', 'Target Produksi'], s: ['Tuntas H-2', 'SLA 100%', 'Bebas Komplain', 'Skala Nasional', 'Shift Mulus', 'Rekor Baru'] },
      Keuangan: { p: ['Efisiensi Budget', 'Closing Tender', 'Optimalisasi Kas', 'Nego Vendor', 'Pencairan Dividen', 'Audit Pajak'], s: ['Surplus 20%', 'Profit Bersih', 'ROI Maksimal', 'Kas Aman', 'Hemat Biaya', 'Cair Tepat'] }
    },
    aksi: {
      Dokumen: { p: ['Cek Lampiran B!', 'Lempar Revisi', 'Buka Jejak Email', 'Audit Berkas Balik', 'Maaf, Pak! Typo!'], s: ['Sesuai SOP', 'Bukan Ranah Saya', 'Wajib Perbaikan', 'Cek Versi Asli'] },
      Politisi: { p: ['Klaim Kredit Proyek', 'CC Bos Besar', 'Giring Opini', 'Alihkan Sorotan', 'Maaf, Pak! Beda Cerita!'], s: ['Di Depan Direksi', 'Ambil Panggung', 'Lempar Isu', 'Bongkar Agenda'] },
      Operasional: { p: ['Oper Lembur!', 'Sidak Lapangan!', 'Shift Malam', 'Tarik Tim Sebelah', 'Maaf, Pak! Belum Jalan!'], s: ['Kejar Tayang', 'Beban Ekstra', 'H-1 Launching', 'Overtime Wajib'] },
      Keuangan: { p: ['Bekukan Budget!', 'Tahan Pencairan', 'Potong Anggaran', 'Dana Taktis', 'Maaf, Pak! Overbudget!'], s: ['Demi Efisiensi', 'Melebihi Pagu', 'Barter Bonus', 'Saving Darurat'] }
    },
    kelalaian: {
      Dokumen: { p: ['Salah Lampiran', 'Lupa Tanda Tangan', 'File Corrupt', 'Typo Fatal', 'Dokumen Bocor'], s: ['Saat Audit', 'Ke Klien VIP', 'Jelang RUPS', 'Tanpa Backup'] },
      Politisi: { p: ['Salah Kirim Chat', 'Beda Narasi', 'Salah CC Email', 'Blunder Rapat'], s: ['Ke Grup Direksi', 'Di Depan Bos', 'Viral Kantor', 'Antar Divisi'] },
      Operasional: { p: ['Server Down', 'Salah Kirim', 'Deadline Jebol', 'Error ERP', 'Alat Rusak'], s: ['Jam Puncak', 'Orderan VIP', 'H-1 Launching', 'SLA Gagal'] },
      Keuangan: { p: ['Salah Input Nol', 'Kwitansi Hilang', 'Budget Jebol', 'Telat Pajak'], s: ['Di Invoice', 'Perjalanan Dinas', 'Kena Denda', 'Selisih Kas'] }
    },
    situasi: {
      Dokumen: { p: ['Audit Eksternal', 'Sidak ISO', 'Regulasi Baru', 'Tuntutan Legal'], s: ['Mendadak!', 'Wajib Beres', 'Skala Nasional', 'Kantor Pusat'] },
      Politisi: { p: ['Viral Medsos', 'Sidak Komisaris', 'Gosip Mutasi', 'Liputan Positif'], s: ['Heboh Kantor', 'Sorotan Saham', 'Rapat Darurat', 'Media Nasional'] },
      Operasional: { p: ['ERP Tumbang', 'Deadline Maju', 'Recall Produk', 'Lonjakan Order'], s: ['Semua Siaga', 'Tanpa Info', 'Jam Sibuk', 'Target +40%'] },
      Keuangan: { p: ['Krisis Kas', 'Potong Budget', 'Menang Tender!', 'Perang Harga'], s: ['Efisiensi Ketat', 'Investor Tunggu', 'Anggaran Beku', 'Bonus Turun'] }
    }
  };

  // Build balanced 104-card Full Playtest Kit (6 Dept × 12 = 72 + 16 Situasi + 16 Kelalaian)
  function buildFullPlaytestKit104() {
    const out = [];
    let seq = 1;
    const mk = (dept, category, name, tag, level, timing, kpi, rep, copies, condType, effectType, effectAmt, conditionText, effectText) => {
      out.push({
        id: `v31_kit_${seq++}`,
        dept,
        category,
        name,
        tag,
        level,
        timing: timing || 'TT',
        kpi,
        rep,
        copies,
        condType,
        effectType,
        effectAmt: effectAmt || 1,
        conditionText,
        effectText,
        isV3: true
      });
    };

    // Helper: 12 cards per Department (50% specialist + 50% general across 3 other tags)
    const addDeptDeck = (deptId, specTags, sigKinName, sigAksName, sigIntName) => {
      const allTags = ['Dokumen', 'Politisi', 'Operasional', 'Keuangan'];
      const mainTag = specTags[0];
      const secondTag = specTags[1] || mainTag;
      const others = allTags.filter((t) => !specTags.includes(t));

      if (specTags.length === 1) {
        // 6 Specialist cards: 2× Signature Kin, 2× Core Kin, 1× Aksi Memo, 1× Interupsi SET
        mk(deptId, 'kinerja', sigKinName, mainTag, 'Unggulan', 'TT', 2, 1, 2, 'prev_same_tag', 'gain_bonus', 1,
          `Jika kartu sebelumnya #${mainTag}`, `+2 KPI, +1 Rep. Maka +1 Bonus (Jurus Khas!).`);
        mk(deptId, 'kinerja', `Laporan ${mainTag} Solid`, mainTag, 'Kinerja', 'TT', 1, 1, 2, 'has_memo', 'peel_memo', 1,
          'Jika ada Memo menempel', `+1 KPI, +1 Rep. Maka copot Memo Anda.`);
        mk(deptId, 'aksi', sigAksName, mainTag, 'Aksi Giliran', 'TT', 0, 0, 1, 'prev_same_tag', 'trigger_memo', 1,
          `Jika di atas Kinerja #${mainTag}`, `Terbit Memo ${MEMO_BY_TAG[mainTag].label} ke target!`);
        mk(deptId, 'aksi', sigIntName, mainTag, 'Interupsi', 'INT', 0, 0, 1, 'interrupt_tag', 'counter_interrupt', 1,
          `✋ SET Tertutup · Counter #${mainTag}`, `Batal Kinerja rival, rival -1 KPI & ${MEMO_BY_TAG[mainTag].label} (+1 Kel).`);
        // 6 General cards (2 per other tag: 1 Kin + 1 Aksi/Kin)
        others.forEach((ot, i) => {
          mk(deptId, 'kinerja', `Bantu ${ot} Lintas Divisi`, ot, 'Kinerja', 'TT', 1, 1, 1, 'company_low', 'gain_rep', 1,
            'Jika Rep ≤ 7', '+1 KPI, +1 Rep. Maka +1 Rep ekstra.');
          if (i === 0) {
            mk(deptId, 'aksi', `Koordinasi ${ot} Cepat`, ot, 'Aksi Giliran', 'TT', 1, 0, 1, 'stack_tag_2', 'hit_prev_player', 1,
              `Jika ada 2+ #${ot} di tumpukan`, '+1 KPI & kartu sebelum Anda -1 KPI!');
          } else {
            mk(deptId, 'kinerja', `Eksekusi ${ot} Standar`, ot, 'Kinerja', 'TT', 1, 0, 1, 'first_in_stack', 'gain_bonus', 1,
              'Jika Kartu #1 di tumpukan', '+1 KPI. Maka +1 Bonus.');
          }
        });
      } else {
        // Dual-specialty Dept (HRD: 4 Dok + 4 Pol; Sales: 4 Keu + 4 Ops) + 2+2 others = 12 cards
        [mainTag, secondTag].forEach((st, idx) => {
          mk(deptId, 'kinerja', idx === 0 ? sigKinName : `Eksekusi ${st} Unggulan`, st, 'Unggulan', 'TT', 2, 1, 2, 'prev_same_tag', 'gain_bonus', 1,
            `Jika kartu sebelumnya #${st}`, `+2 KPI, +1 Rep. Maka +1 Bonus.`);
          mk(deptId, 'aksi', idx === 0 ? sigAksName : `Tekanan ${st} Mendadak`, st, 'Aksi Giliran', 'TT', 0, 0, 1, 'prev_same_tag', 'trigger_memo', 1,
            `Jika di atas Kinerja #${st}`, `Terbit Memo ${MEMO_BY_TAG[st].label} ke target!`);
          mk(deptId, 'aksi', idx === 0 ? sigIntName : `Ma'af, Pak! Cek ${st}!`, st, 'Interupsi', 'INT', 0, 0, 1, 'interrupt_tag', 'counter_interrupt', 1,
            `✋ SET Tertutup · Counter #${st}`, `Batal Kinerja rival, rival -1 KPI & ${MEMO_BY_TAG[st].label} (+1 Kel).`);
        });
        others.forEach((ot) => {
          mk(deptId, 'kinerja', `Dukungan ${ot} Umum`, ot, 'Kinerja', 'TT', 1, 1, 2, 'none', 'none', 1,
            'Langsung', '+1 KPI, +1 Reputasi.');
        });
      }
    };

    // 6 Departments × 12 cards = 72 cards
    addDeptDeck('it', ['Dokumen'], 'Audit ISO Tanpa Cacat', 'Lempar Revisi Berkas!', "Ma'af, Pak! Lampiran Kurang!");
    addDeptDeck('mkt', ['Politisi'], 'Lobi Direksi Mulus', 'Klaim Kredit Proyek!', "Ma'af, Pak! Beda Cerita!");
    addDeptDeck('ops', ['Operasional'], 'Stabilisasi ERP Zero Downtime', 'Oper Pekerjaan Lembur!', "Ma'af, Pak! Belum Jalan!");
    addDeptDeck('fin', ['Keuangan'], 'Efisiensi Budget Surplus', 'Bekukan Budget Divisi!', "Ma'af, Pak! Overbudget!");
    addDeptDeck('hrd', ['Dokumen', 'Politisi'], 'Audit Etika & Kepatuhan', 'Sidak Disiplin Kantor!', "Ma'af, Pak! Lapor HRD!");
    addDeptDeck('sls', ['Keuangan', 'Operasional'], 'Closing Tender VIP', 'Kejar Target Akhir Bulan!', "Ma'af, Pak! Harga Jebol!");

    // 16 Situasi cards (4 per Tag: 3 Crisis + 1 Relief)
    const sitSpecs = [
      ['Audit Eksternal Mendadak', 'Dokumen', 'Krisis', -1, -1, 'Semua -1 KPI, -1 Rep. Fokus #Dokumen!'],
      ['Gugatan Hukum Mantan Mitra', 'Dokumen', 'Krisis', -1, -2, 'Tunjuk Bos (Acak) -1 KPI, -2 Rep. Fokus #Dokumen!'],
      ['Presentasi Dadakan Tanpa Slide', 'Dokumen', 'Krisis', -2, 0, 'Tunjuk Bos (Acak) -2 KPI. Fokus #Dokumen!'],
      ['Investor Puas Laporan Rapi!', 'Dokumen', 'Peluang', 1, 2, 'Semua +1 KPI, +2 Rep! Fokus #Dokumen!'],
      ['Skandal Viral di Medsos', 'Politisi', 'Krisis', -1, -2, 'Semua -1 KPI, -2 Rep. Fokus #Politisi!'],
      ['Gosip PHK Massal Menyebar', 'Politisi', 'Krisis', -1, -1, 'Pengawasan/Kritis -1 KPI, -1 Rep. Fokus #Politisi!'],
      ['Manajer Bintang Jadi Sasaran Iri', 'Politisi', 'Krisis', -2, 0, 'KPI Tertinggi -2 KPI. Fokus #Politisi!'],
      ['Liputan Positif Media Nasional!', 'Politisi', 'Peluang', 1, 2, 'Semua +1 KPI, +2 Rep! Fokus #Politisi!'],
      ['Server Down Saat Jam Puncak', 'Operasional', 'Krisis', -2, -2, 'Tunjuk Bos (Acak) -2 KPI, -2 Rep. Fokus #Operasional!'],
      ['Deadline Dimajukan Sepihak', 'Operasional', 'Krisis', -1, -1, 'Semua -1 KPI, -1 Rep. Fokus #Operasional!'],
      ['Migrasi Sistem ERP Kacau', 'Operasional', 'Krisis', -1, -1, 'Semua -1 KPI, -1 Rep. Fokus #Operasional!'],
      ['Penghargaan Industri Terbaik!', 'Operasional', 'Peluang', 0, 3, '+3 Reputasi Perusahaan! Fokus #Operasional!'],
      ['Krisis Likuiditas Kas Kantor', 'Keuangan', 'Krisis', -1, -2, 'Pengawasan/Kritis -1 KPI, -2 Rep. Fokus #Keuangan!'],
      ['Pemotongan Anggaran Lembur', 'Keuangan', 'Krisis', -1, -1, 'Semua -1 KPI, -1 Rep. Fokus #Keuangan!'],
      ['Denda Kepatuhan Pajak', 'Keuangan', 'Krisis', 0, -2, '-2 Reputasi Perusahaan. Fokus #Keuangan!'],
      ['Menang Tender Besar!', 'Keuangan', 'Peluang', 0, 2, '+2 Rep & semua +1 Bonus! Fokus #Keuangan!']
    ];
    sitSpecs.forEach(([n, t, lvl, k, r, txt]) => {
      mk('umum', 'situasi', n, t, lvl, 'TT', k, r, 1, 'none', 'none', 1, `Fokus Turn: #${t}`, txt);
    });

    // 16 Kelalaian cards (8 Ringan, 6 Berat, 2 Fatal — evenly tagged!)
    const kelSpecs = [
      ['Typo di Slide Direksi', 'Dokumen', 'Ringan', -1, 0, 2, 'backfire_same_tag', '-1 KPI. Senjata Makan Tuan jika cocok Interupsi!'],
      ['Salah Kirim Chat Grup', 'Politisi', 'Ringan', -1, 0, 2, 'backfire_same_tag', '-1 KPI. Senjata Makan Tuan jika cocok Interupsi!'],
      ['Telat Update Progres', 'Operasional', 'Ringan', -1, 0, 2, 'backfire_same_tag', '-1 KPI. Senjata Makan Tuan jika cocok Interupsi!'],
      ['Kwitansi Reimburse Hilang', 'Keuangan', 'Ringan', -1, 0, 2, 'backfire_same_tag', '-1 KPI. Senjata Makan Tuan jika cocok Interupsi!'],
      ['File Kontrak Corrupt', 'Dokumen', 'Berat', -2, -1, 2, 'leak_stack', '-2 KPI, -1 Rep. Tumpukan Bocor -1 KPI #Dokumen!'],
      ['Salah CC ke Komisaris', 'Politisi', 'Berat', -2, -1, 2, 'leak_stack', '-2 KPI, -1 Rep. Tumpukan Bocor -1 KPI #Politisi!'],
      ['Salah Input Nol Invoice', 'Keuangan', 'Berat', -2, -1, 2, 'leak_stack', '-2 KPI, -1 Rep. Tumpukan Bocor -1 KPI #Keuangan!'],
      ['Server Produksi Tumbang', 'Operasional', 'Fatal', -3, -2, 1, 'backfire_same_tag', '-3 KPI, -2 Rep! BAHAYA BESAR!'],
      ['Budget Proyek Jebol 50%', 'Keuangan', 'Fatal', -3, -2, 1, 'backfire_same_tag', '-3 KPI, -2 Rep! BAHAYA BESAR!']
    ];
    kelSpecs.forEach(([n, t, lvl, k, r, qty, eff, txt]) => {
      mk('umum', 'kelalaian', n, t, lvl, 'TT', k, r, qty, 'none', eff, 1, 'Buka Akhir Turn', txt);
    });

    return out;
  }

  let v3Cards = [];
  let v3Filter = 'all';
  let v3DeptFilter = 'all';
  let v3TagFilter = 'all';
  let v3View = 'list';
  let v3Search = '';
  let v3ManualText = false;

  function loadV3Cards() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          v3Cards = parsed;
          return;
        }
      }
    } catch (_) {}
    v3Cards = buildFullPlaytestKit104();
    persistV3Cards();
  }

  function persistV3Cards() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(v3Cards));
    } catch (_) {}
  }

  function genV3Name(category, tag) {
    const cPool = V3_NAME_POOLS[category] || V3_NAME_POOLS.kinerja;
    const tPool = cPool[tag] || cPool.Dokumen;
    const a = tPool.p[Math.floor(Math.random() * tPool.p.length)];
    const b = tPool.s[Math.floor(Math.random() * tPool.s.length)];
    return `${a} ${b}`;
  }

  function getDeptShort(deptId) {
    return (DEPTS.find((d) => d.id === deptId) || DEPTS[0]).short;
  }

  const LEVEL_OPTS_V3 = {
    kinerja: [
      { value: 'Kinerja', label: 'Kinerja Standar' },
      { value: 'Unggulan', label: 'Kinerja Unggulan (Signature)' },
      { value: 'Egois', label: 'Kinerja Egois (Politik)' }
    ],
    aksi: [
      { value: 'TT', label: 'Aksi Giliran (Baris Depan)' },
      { value: 'INT', label: "✋ Interupsi SET Tertutup (+1 Kelalaian)" },
      { value: 'NT', label: '📌 Memo / Efek Next Turn' }
    ],
    kelalaian: [
      { value: 'Ringan', label: 'Ringan (-1 KPI)' },
      { value: 'Berat', label: 'Berat (-2 KPI, -1 Rep)' },
      { value: 'Fatal', label: 'Fatal (-3 KPI, -2 Rep)' }
    ],
    situasi: [
      { value: 'Krisis', label: 'Krisis / Tekanan Kantor' },
      { value: 'Peluang', label: 'Peluang / Angin Segar' }
    ]
  };

  function syncV3Levels(cat, desired) {
    const sel = document.getElementById('v3-level');
    if (!sel) return;
    const opts = LEVEL_OPTS_V3[cat] || LEVEL_OPTS_V3.kinerja;
    sel.innerHTML = opts.map((o) => `<option value="${o.value}">${o.label}</option>`).join('');
    if (desired && opts.some((o) => o.value === desired)) sel.value = desired;
  }

  function buildV3CardFromForm() {
    const editId = (document.getElementById('v3-editing-id')?.value || '').trim();
    const dept = document.getElementById('v3-dept')?.value || 'it';
    const category = document.getElementById('v3-category')?.value || 'kinerja';
    const tag = document.getElementById('v3-tag')?.value || 'Dokumen';
    const levelVal = document.getElementById('v3-level')?.value || 'Kinerja';
    const copies = Math.max(1, Math.min(8, parseInt(document.getElementById('v3-copies')?.value, 10) || 1));
    const name = (document.getElementById('v3-name')?.value || '').trim() || 'Kartu 1:1 Baru';
    const kpi = parseInt(document.getElementById('v3-kpi')?.value, 10) || 0;
    const rep = parseInt(document.getElementById('v3-rep')?.value, 10) || 0;
    const condType = document.getElementById('v3-cond-type')?.value || 'none';
    const effectType = document.getElementById('v3-effect-type')?.value || 'none';
    const effectAmt = parseInt(document.getElementById('v3-eff-amt')?.value, 10) || 1;
    const memoInfo = MEMO_BY_TAG[tag] || MEMO_BY_TAG.Dokumen;

    let timing = category === 'aksi' ? levelVal : 'TT';
    if (condType === 'interrupt_tag') timing = 'INT';

    let conditionText = 'Langsung';
    if (category === 'situasi') {
      conditionText = `Fokus Turn: #${tag}`;
    } else if (category === 'kelalaian') {
      conditionText = 'Buka Akhir Turn';
    } else {
      const condMap = {
        none: 'Langsung',
        prev_same_tag: `Jika kartu sebelumnya #${tag}`,
        prev2_same_tag: `Jika 2 kartu sebelumnya #${tag}`,
        stack_tag_2: `Jika ada 2+ #${tag} di tumpukan`,
        stack_len_3: 'Jika ada 3+ kartu di tumpukan',
        first_in_stack: 'Jika Kartu #1 di tumpukan',
        self_kritis: 'Jika KPI Anda Kritis (1–3)',
        self_aman: 'Jika KPI Anda Aman (8–10)',
        company_low: 'Jika Rep Perusahaan ≤ 7',
        has_memo: 'Jika ada Memo menempel',
        interrupt_tag: `✋ SET Tertutup · Counter #${tag}`
      };
      conditionText = condMap[condType] || 'Langsung';
    }

    const statParts = [];
    if (kpi !== 0) statParts.push(`${kpi > 0 ? '+' : ''}${kpi} KPI`);
    if (rep !== 0) statParts.push(`${rep > 0 ? '+' : ''}${rep} Rep`);

    let effDesc = '';
    switch (effectType) {
      case 'gain_kpi': effDesc = `Maka +${effectAmt} KPI ekstra.`; break;
      case 'gain_rep': effDesc = `Maka +${effectAmt} Reputasi.`; break;
      case 'gain_bonus': effDesc = `Maka +${effectAmt} Bonus.`; break;
      case 'peel_memo': effDesc = 'Maka copot 1 Memo Anda.'; break;
      case 'trigger_memo': effDesc = `Terbit ${memoInfo.label} (${memoInfo.desc})!`; break;
      case 'hit_prev_player': effDesc = `Pemilik kartu sebelum Anda -${effectAmt} KPI!`; break;
      case 'hit_next_player': effDesc = `Pemain berikutnya -${effectAmt} KPI!`; break;
      case 'counter_interrupt': effDesc = `Batal Kinerja rival, rival -${effectAmt} KPI & ${memoInfo.label} (+1 Kel).`; break;
      case 'force_kel': effDesc = `Target tarik +${effectAmt} Kelalaian Tertutup!`; break;
      case 'steal_prev_bonus': effDesc = `Curi ${effectAmt} Bonus dari kartu sebelumnya${timing === 'INT' ? ` (+1 Kel)` : ''}.`; break;
      case 'backfire_same_tag': effDesc = 'Senjata Makan Tuan: cocok Interupsi → -1 KPI ekstra!'; break;
      case 'leak_stack': effDesc = `Tumpukan Bocor: pemain lain #${tag} ikut -${effectAmt} KPI!`; break;
      default:
        if (category === 'situasi') effDesc = `Beda Tag #${tag} → tarik 1 Kelalaian tertutup!`;
        break;
    }

    const autoText = [statParts.join(', '), effDesc].filter(Boolean).join('. ') || 'Efek dasar kartu.';
    const textInput = document.getElementById('v3-effect-text');
    const effectText = v3ManualText && textInput?.value.trim() ? textInput.value.trim() : autoText;
    if (!v3ManualText && textInput) textInput.value = autoText;

    return {
      id: editId || `v31_${category.slice(0, 3)}_${Date.now()}`,
      dept: category === 'situasi' || category === 'kelalaian' ? 'umum' : dept,
      category,
      name,
      tag,
      level: category === 'aksi' ? (timing === 'INT' ? 'Interupsi' : timing === 'NT' ? 'Memo NT' : 'Aksi Giliran') : levelVal,
      timing,
      kpi,
      rep,
      copies,
      condType,
      effectType,
      effectAmt,
      conditionText,
      effectText,
      isV3: true
    };
  }

  // TRUE 1:1 SQUARE CARD VISUAL (Sticky-Note 65×65 mm proportion!)
  function renderV3CardVisual(card) {
    const cssCat = card.category === 'aksi' ? 'sikap' : card.category;
    const memo = MEMO_BY_TAG[card.tag] || MEMO_BY_TAG.Dokumen;
    const dShort = getDeptShort(card.dept);

    let badges = `<span class="tag-badge">[${TAG_NUM[card.tag] || 1}] #${card.tag}</span>`;
    if (card.kpi) badges += `<span class="tag-badge ${card.kpi > 0 ? 'stat-pos' : 'stat-neg'}">${card.kpi > 0 ? '+' : ''}${card.kpi} KPI</span>`;
    if (card.rep) badges += `<span class="tag-badge ${card.rep > 0 ? 'stat-pos' : 'stat-neg'}">${card.rep > 0 ? '+' : ''}${card.rep} Rep</span>`;
    if (card.timing === 'INT') badges += `<span class="tag-badge int-badge">✋ SET</span>`;

    let strip = '';
    if (card.category === 'aksi' && card.timing === 'INT') {
      strip = `<div class="v3-card-strip strip-int">✋ SET · Buka = +1 Kelalaian</div>`;
    } else if (card.category === 'aksi' || card.category === 'kinerja') {
      strip = `<div class="v3-card-strip strip-memo">⚡ Kombo #${card.tag} → ${memo.label}</div>`;
    } else if (card.category === 'kelalaian') {
      strip = `<div class="v3-card-strip strip-kel">🃏 Deck Tengah · Buka Akhir Turn</div>`;
    } else {
      strip = `<div class="v3-card-strip strip-sit">🎯 Fokus Turn: #${card.tag}</div>`;
    }

    return `
      <div class="game-card cat-${cssCat} v3-sq-card">
        <div class="game-card-banner">
          <span>${card.category.toUpperCase()} · ${dShort}</span>
          <span>×${card.copies || 1}</span>
        </div>
        <div class="game-card-body">
          <div class="game-card-name">${card.name}</div>
          <div class="game-card-meta">${badges}</div>
          <div class="game-card-effect">
            ${card.conditionText && card.conditionText !== 'Langsung' ? `<div class="cond-line">${card.conditionText}</div>` : ''}
            <div>${card.effectText}</div>
          </div>
          ${strip}
        </div>
      </div>
    `;
  }

  function renderV3EffectBar(card, compact) {
    const kpi = card.kpi || 0;
    const rep = card.rep || 0;
    let attack = 0;
    const chips = [{ cls: 'custom', text: getDeptShort(card.dept) }];
    const memo = MEMO_BY_TAG[card.tag];

    if (card.timing === 'INT') chips.push({ cls: 'sabotage', text: '✋ SET (+1 Kel)' });
    if (card.condType && card.condType !== 'none' && card.condType !== 'interrupt_tag') {
      const cShort = {
        prev_same_tag: `Jika -1 #${card.tag}`,
        prev2_same_tag: `Jika -2 #${card.tag}`,
        stack_tag_2: `Jika 2+ #${card.tag}`,
        stack_len_3: 'Jika 3+ Tumpukan',
        first_in_stack: 'Jika #1',
        self_kritis: 'Jika KPI 1–3',
        self_aman: 'Jika KPI 8–10',
        company_low: 'Jika Rep ≤ 7',
        has_memo: 'Jika Kena Memo'
      }[card.condType];
      if (cShort) chips.push({ cls: 'logic', text: cShort });
    }
    if (card.effectType === 'trigger_memo' && memo) chips.push({ cls: 'sticky', text: `📌 ${memo.label}` });
    if (card.effectType === 'peel_memo') chips.push({ cls: 'shield', text: '✨ Copot Memo' });
    if (card.effectType === 'gain_bonus') chips.push({ cls: 'shield', text: `+${card.effectAmt || 1} Bonus` });
    if (['hit_prev_player', 'hit_next_player', 'counter_interrupt', 'force_kel', 'steal_prev_bonus', 'leak_stack'].includes(card.effectType)) {
      attack = card.effectAmt || 1;
      chips.push({ cls: 'sabotage', text: `⚔️ -${attack}` });
    }

    const bar = (label, val, maxAbs, posCls, negCls) => {
      const clamped = Math.max(-maxAbs, Math.min(maxAbs, val));
      const pct = (Math.abs(clamped) / maxAbs) * 50;
      const fillStyle = clamped >= 0 ? `left:50%; width:${pct.toFixed(1)}%;` : `left:${(50 - pct).toFixed(1)}%; width:${pct.toFixed(1)}%;`;
      return `
        <div class="eb-row">
          <span class="eb-label">${label}</span>
          <div class="eb-track"><div class="eb-mid"></div>${val !== 0 ? `<div class="eb-fill ${clamped >= 0 ? posCls : negCls}" style="${fillStyle}"></div>` : ''}</div>
          <span class="eb-num ${val > 0 ? 'pos' : val < 0 ? 'neg' : 'neu'}">${val > 0 ? `+${val}` : val}</span>
        </div>
      `;
    };

    let html = `<div class="effect-bar-box ${compact ? 'compact' : ''}">`;
    html += bar('KPI/10', kpi, 3, 'pos-kpi', 'neg-kpi');
    html += bar('REP/15', rep, 3, 'pos-rep', 'neg-rep');
    if (attack > 0) {
      html += `<div class="eb-row"><span class="eb-label">SERANG</span><div class="eb-track"><div class="eb-fill pos-atk" style="left:0; width:${Math.min(100, (attack / 3) * 100).toFixed(1)}%;"></div></div><span class="eb-num neg">-${attack}</span></div>`;
    }
    html += `<div class="eb-chips">${chips.map((c) => `<span class="eb-chip ${c.cls}">${c.text}</span>`).join('')}</div>`;
    html += '</div>';
    return html;
  }

  function updateV3Preview() {
    const kEl = document.getElementById('v3-kpi');
    const rEl = document.getElementById('v3-rep');
    const aEl = document.getElementById('v3-eff-amt');
    if (kEl) document.getElementById('v3-kpi-val').textContent = kEl.value > 0 ? `+${kEl.value}` : kEl.value;
    if (rEl) document.getElementById('v3-rep-val').textContent = rEl.value > 0 ? `+${rEl.value}` : rEl.value;
    if (aEl) document.getElementById('v3-eff-amt-val').textContent = aEl.value;

    const card = buildV3CardFromForm();
    const cardSlot = document.getElementById('v3-live-card-slot');
    const barSlot = document.getElementById('v3-live-effect-bar');
    if (cardSlot) cardSlot.innerHTML = renderV3CardVisual(card);
    if (barSlot) barSlot.innerHTML = renderV3EffectBar(card, false);
  }

  function getFilteredV3Cards() {
    let visible = v3Filter === 'all' ? v3Cards : v3Cards.filter((c) => c.category === v3Filter);
    if (v3DeptFilter !== 'all') visible = visible.filter((c) => c.dept === v3DeptFilter);
    if (v3TagFilter !== 'all') visible = visible.filter((c) => c.tag === v3TagFilter);
    if (v3Search) {
      visible = visible.filter((c) =>
        `${c.name} ${c.tag} ${c.dept} ${c.level} ${c.conditionText} ${c.effectText}`.toLowerCase().includes(v3Search)
      );
    }
    return visible;
  }

  function renderV3DeckList() {
    const visible = getFilteredV3Cards();
    const totalCopies = visible.reduce((s, c) => s + (c.copies || 1), 0);
    const allCopies = v3Cards.reduce((s, c) => s + (c.copies || 1), 0);
    const head = document.getElementById('v3-deck-heading');
    if (head) {
      head.textContent = `Deck Playtest v3.1 Kotak 1:1 (${allCopies} Total Lembar · ${Math.ceil(allCopies / 12)} Lembar A4 · Tampil: ${totalCopies} kartu)`;
    }

    const cats = [
      { id: 'all', label: `Semua (${v3Cards.length})` },
      { id: 'kinerja', label: `Kinerja (${v3Cards.filter((c) => c.category === 'kinerja').length})` },
      { id: 'aksi', label: `Aksi / INT (${v3Cards.filter((c) => c.category === 'aksi').length})` },
      { id: 'kelalaian', label: `Kelalaian (${v3Cards.filter((c) => c.category === 'kelalaian').length})` },
      { id: 'situasi', label: `Situasi (${v3Cards.filter((c) => c.category === 'situasi').length})` }
    ];

    const filterEl = document.getElementById('v3-filters');
    if (filterEl) {
      filterEl.innerHTML = cats
        .map((c) => `<button class="btn btn-sm ${v3Filter === c.id ? 'btn-accent' : 'btn-ghost'}" data-cat="${c.id}">${c.label}</button>`)
        .join('');
      filterEl.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => {
          v3Filter = b.dataset.cat;
          renderV3DeckList();
        });
      });
    }

    const box = document.getElementById('v3-deck-container');
    if (!box) return;
    if (visible.length === 0) {
      box.innerHTML = '<div style="color:var(--muted);font-size:13px;padding:12px;">Tidak ada kartu yang cocok dengan filter ini.</div>';
      return;
    }

    if (v3View === 'list') {
      box.innerHTML = `
        <div class="db-table-wrap">
          <table class="db-table">
            <thead>
              <tr>
                <th>Nama Kartu &amp; Dept</th>
                <th>Kategori / Tag</th>
                <th style="min-width:200px;">Effect Impact Bar (v3.1)</th>
                <th>Syarat (Jika) &amp; Efek (Maka)</th>
                <th>Qty</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${visible
                .map((c) => {
                  const cssCat = c.category === 'aksi' ? 'sikap' : c.category;
                  return `
                    <tr>
                      <td>
                        <div style="font-weight:800; color:var(--ink);">${c.name}</div>
                        <div style="display:flex; gap:4px; margin-top:3px; flex-wrap:wrap;">
                          <span class="eb-chip custom">${getDeptShort(c.dept)}</span>
                          ${c.timing === 'INT' ? '<span class="tag-badge int-badge">✋ SET</span>' : ''}
                        </div>
                      </td>
                      <td>
                        <span class="db-cat-pill c-${cssCat}">${c.category}</span>
                        <div style="margin-top:3px;"><span class="tag-badge">#${c.tag}</span></div>
                      </td>
                      <td>${renderV3EffectBar(c, true)}</td>
                      <td class="db-logic-cell">
                        ${c.conditionText && c.conditionText !== 'Langsung' ? `<div class="db-logic-cond">${c.conditionText}</div>` : ''}
                        <div>${c.effectText}</div>
                      </td>
                      <td style="font-weight:800;">×${c.copies || 1}</td>
                      <td>
                        <div style="display:flex; gap:5px;">
                          <button class="btn btn-ghost btn-sm v3-act-edit" data-id="${c.id}">Edit</button>
                          <button class="btn btn-danger btn-sm v3-act-del" data-id="${c.id}">Hapus</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="db-grid v3-sq-grid">
          ${visible
            .map(
              (c) => `
              <div class="db-card-wrap">
                ${renderV3CardVisual(c)}
                ${renderV3EffectBar(c, true)}
                <div class="db-card-actions">
                  <span style="font-size:10.5px; color:var(--muted); font-weight:700;">×${c.copies || 1} lembar</span>
                  <div style="display:flex; gap:5px;">
                    <button class="btn btn-ghost btn-sm v3-act-edit" data-id="${c.id}" style="padding:3px 8px;font-size:11px;">Edit</button>
                    <button class="btn btn-danger btn-sm v3-act-del" data-id="${c.id}" style="padding:3px 8px;font-size:11px;">Hapus</button>
                  </div>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    }

    box.querySelectorAll('.v3-act-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = v3Cards.find((x) => x.id === btn.dataset.id);
        if (!card) return;
        v3ManualText = true;
        document.getElementById('v3-editing-id').value = card.id;
        document.getElementById('v3-dept').value = card.dept || 'umum';
        document.getElementById('v3-category').value = card.category;
        document.getElementById('v3-tag').value = card.tag;
        syncV3Levels(card.category, card.category === 'aksi' ? card.timing || 'TT' : card.level);
        document.getElementById('v3-name').value = card.name;
        document.getElementById('v3-copies').value = card.copies || 1;
        document.getElementById('v3-kpi').value = card.kpi || 0;
        document.getElementById('v3-rep').value = card.rep || 0;
        document.getElementById('v3-cond-type').value = card.condType || 'none';
        document.getElementById('v3-effect-type').value = card.effectType || 'none';
        document.getElementById('v3-eff-amt').value = card.effectAmt || 1;
        document.getElementById('v3-effect-text').value = card.effectText || '';
        document.getElementById('v3-status-msg').textContent = `Mode Edit: "${card.name}"`;
        updateV3Preview();
        document.getElementById('tab-creator-v3')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    box.querySelectorAll('.v3-act-del').forEach((btn) => {
      btn.addEventListener('click', () => {
        v3Cards = v3Cards.filter((x) => x.id !== btn.dataset.id);
        persistV3Cards();
        renderV3DeckList();
      });
    });
  }

  // EXACT 65×65 mm SQUARE CARDS · 3×4 = 12 CARDS PER A4 SHEET!
  function openPrintSheetSquare12A4() {
    const source = getFilteredV3Cards();
    const expanded = [];
    for (const c of source) {
      const qty = Math.max(1, c.copies || 1);
      for (let i = 0; i < qty; i++) expanded.push(c);
    }
    if (expanded.length === 0) return;

    const colors = {
      kinerja: { bg: '#15803d', light: '#f0fdf4', border: '#16a34a' },
      aksi: { bg: '#be185d', light: '#fdf2f8', border: '#db2777' },
      kelalaian: { bg: '#b91c1c', light: '#fef2f2', border: '#dc2626' },
      situasi: { bg: '#b45309', light: '#fffbeb', border: '#d97706' }
    };

    const cardsHtml = expanded
      .map((c) => {
        const pal = colors[c.category] || colors.kinerja;
        const memo = MEMO_BY_TAG[c.tag] || MEMO_BY_TAG.Dokumen;
        const strip =
          c.category === 'aksi' && c.timing === 'INT'
            ? '✋ SET · Buka = +1 Kelalaian'
            : c.category === 'aksi' || c.category === 'kinerja'
            ? `⚡ Kombo #${c.tag} → ${memo.label}`
            : c.category === 'kelalaian'
            ? '🃏 Deck Tengah · Buka Akhir Turn'
            : `🎯 Fokus Turn: #${c.tag}`;
        return `
          <div class="sq-print-card" style="border-color:${pal.border};">
            <div class="sp-banner" style="background:${pal.bg};">
              <span>${c.category.toUpperCase()} · ${getDeptShort(c.dept)}</span>
              <span>[${TAG_NUM[c.tag] || 1}] #${c.tag}</span>
            </div>
            <div class="sp-body" style="background:${pal.light};">
              <div class="sp-name">${c.name}</div>
              <div class="sp-stats">
                ${c.kpi ? `<span class="sp-pill ${c.kpi > 0 ? 'pos' : 'neg'}">${c.kpi > 0 ? '+' : ''}${c.kpi} KPI</span>` : ''}
                ${c.rep ? `<span class="sp-pill ${c.rep > 0 ? 'pos' : 'neg'}">${c.rep > 0 ? '+' : ''}${c.rep} Rep</span>` : ''}
                ${c.timing === 'INT' ? '<span class="sp-pill neg">✋ SET</span>' : ''}
              </div>
              <div class="sp-text">
                ${c.conditionText && c.conditionText !== 'Langsung' ? `<div class="sp-cond">${c.conditionText}</div>` : ''}
                <div>${c.effectText}</div>
              </div>
              <div class="sp-strip">${strip}</div>
            </div>
          </div>
        `;
      })
      .join('');

    const sheets = Math.ceil(expanded.length / 12);
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/><title>Boedak Berdasi v3.1 — Cetak Kartu Kotak 1:1 (65×65 mm · 12/A4)</title><style>
      @page { size: A4 portrait; margin: 7mm 6mm; }
      * { box-sizing: border-box; }
      body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; background: #fff; color: #0f172a; }
      .no-print { padding: 10px 14px; background: #0f172a; color: #fff; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
      .no-print button { background: #f59e0b; color: #111827; border: none; padding: 7px 14px; border-radius: 7px; font-weight: 800; cursor: pointer; }
      @media print { .no-print { display: none; } }
      .sheet { display: grid; grid-template-columns: repeat(3, 65mm); gap: 2mm; justify-content: center; }
      .sq-print-card { width: 65mm; height: 65mm; border: 1.5pt solid #334155; border-radius: 2.8mm; overflow: hidden; display: flex; flex-direction: column; break-inside: avoid; page-break-inside: avoid; }
      .sp-banner { color: #fff; font-size: 6.8pt; font-weight: 900; padding: 3px 6px; display: flex; justify-content: space-between; letter-spacing: 0.3px; }
      .sp-body { flex: 1; padding: 5px 6px; display: flex; flex-direction: column; gap: 3px; }
      .sp-name { font-size: 9pt; font-weight: 900; line-height: 1.15; color: #0f172a; }
      .sp-stats { display: flex; flex-wrap: wrap; gap: 2.5px; }
      .sp-pill { font-size: 6.8pt; font-weight: 800; padding: 1px 4px; border-radius: 3px; background: #e2e8f0; color: #1e293b; }
      .sp-pill.pos { background: #dcfce7; color: #166534; }
      .sp-pill.neg { background: #fee2e2; color: #991b1b; }
      .sp-text { flex: 1; font-size: 7pt; line-height: 1.25; color: #1e293b; }
      .sp-cond { font-weight: 800; color: #3730a3; margin-bottom: 1.5px; }
      .sp-strip { font-size: 6.4pt; font-weight: 800; padding: 2.5px 4px; border-radius: 3px; background: #0f172a; color: #fbbf24; text-align: center; }
    </style></head><body>
      <div class="no-print">
        <div><strong>Boedak Berdasi v3.1 — Kartu Kotak 1:1 (${expanded.length} Kartu · ${sheets} Lembar A4 · Ukuran Asli 65×65 mm)</strong></div>
        <button onclick="window.print()">🖨️ Print / Simpan PDF</button>
      </div>
      <div class="sheet">${cardsHtml}</div>
    </body></html>`);
    w.document.close();
  }

  function initCreatorV3() {
    if (!document.getElementById('tab-creator-v3')) return;
    loadV3Cards();
    syncV3Levels('kinerja', 'Kinerja');
    document.getElementById('v3-name').value = genV3Name('kinerja', 'Dokumen');
    updateV3Preview();
    renderV3DeckList();

    document.getElementById('btn-v3-gen-name').addEventListener('click', () => {
      document.getElementById('v3-name').value = genV3Name(
        document.getElementById('v3-category').value,
        document.getElementById('v3-tag').value
      );
      updateV3Preview();
    });

    document.getElementById('btn-v3-random-all').addEventListener('click', () => {
      v3ManualText = false;
      const cats = ['kinerja', 'aksi', 'kelalaian', 'situasi'];
      const tags = ['Dokumen', 'Politisi', 'Operasional', 'Keuangan'];
      const depts = ['it', 'mkt', 'ops', 'fin', 'hrd', 'sls'];
      const cat = cats[Math.floor(Math.random() * cats.length)];
      const tag = tags[Math.floor(Math.random() * tags.length)];
      document.getElementById('v3-editing-id').value = '';
      document.getElementById('v3-dept').value = cat === 'situasi' || cat === 'kelalaian' ? 'umum' : depts[Math.floor(Math.random() * depts.length)];
      document.getElementById('v3-category').value = cat;
      document.getElementById('v3-tag').value = tag;
      const lvl = LEVEL_OPTS_V3[cat][Math.floor(Math.random() * LEVEL_OPTS_V3[cat].length)].value;
      syncV3Levels(cat, lvl);
      document.getElementById('v3-name').value = genV3Name(cat, tag);

      if (cat === 'kinerja') {
        document.getElementById('v3-kpi').value = 1 + Math.floor(Math.random() * 2);
        document.getElementById('v3-rep').value = Math.floor(Math.random() * 3) - (lvl === 'Egois' ? 1 : 0);
        document.getElementById('v3-cond-type').value = ['prev_same_tag', 'stack_tag_2', 'first_in_stack', 'company_low', 'has_memo'][Math.floor(Math.random() * 5)];
        document.getElementById('v3-effect-type').value = ['gain_bonus', 'gain_kpi', 'gain_rep', 'peel_memo'][Math.floor(Math.random() * 4)];
      } else if (cat === 'aksi') {
        document.getElementById('v3-kpi').value = lvl === 'INT' ? 0 : Math.floor(Math.random() * 2);
        document.getElementById('v3-rep').value = 0;
        document.getElementById('v3-cond-type').value = lvl === 'INT' ? 'interrupt_tag' : ['prev_same_tag', 'prev2_same_tag', 'stack_tag_2'][Math.floor(Math.random() * 3)];
        document.getElementById('v3-effect-type').value = lvl === 'INT' ? 'counter_interrupt' : ['trigger_memo', 'hit_prev_player', 'steal_prev_bonus'][Math.floor(Math.random() * 3)];
      } else if (cat === 'kelalaian') {
        document.getElementById('v3-kpi').value = lvl === 'Fatal' ? -3 : lvl === 'Berat' ? -2 : -1;
        document.getElementById('v3-rep').value = lvl === 'Fatal' ? -2 : lvl === 'Berat' ? -1 : 0;
        document.getElementById('v3-cond-type').value = 'none';
        document.getElementById('v3-effect-type').value = Math.random() < 0.5 ? 'backfire_same_tag' : 'leak_stack';
      } else {
        document.getElementById('v3-kpi').value = lvl === 'Peluang' ? 1 : -1;
        document.getElementById('v3-rep').value = lvl === 'Peluang' ? 2 : -1;
        document.getElementById('v3-cond-type').value = 'none';
        document.getElementById('v3-effect-type').value = 'none';
      }
      document.getElementById('v3-eff-amt').value = 1;
      document.getElementById('v3-status-msg').textContent = '🎲 Kartu kotak 1:1 acak siap diedit / disimpan!';
      updateV3Preview();
    });

    document.getElementById('v3-category').addEventListener('change', (e) => {
      v3ManualText = false;
      const cat = e.target.value;
      syncV3Levels(cat);
      if (cat === 'kelalaian' || cat === 'situasi') document.getElementById('v3-dept').value = 'umum';
      if (cat === 'kelalaian') {
        document.getElementById('v3-kpi').value = -2;
        document.getElementById('v3-rep').value = -1;
        document.getElementById('v3-cond-type').value = 'none';
        document.getElementById('v3-effect-type').value = 'backfire_same_tag';
      } else if (cat === 'aksi') {
        document.getElementById('v3-kpi').value = 0;
        document.getElementById('v3-rep').value = 0;
        document.getElementById('v3-cond-type').value = 'prev_same_tag';
        document.getElementById('v3-effect-type').value = 'trigger_memo';
      } else if (cat === 'situasi') {
        document.getElementById('v3-kpi').value = -1;
        document.getElementById('v3-rep').value = -1;
        document.getElementById('v3-cond-type').value = 'none';
        document.getElementById('v3-effect-type').value = 'none';
      } else {
        document.getElementById('v3-kpi').value = 1;
        document.getElementById('v3-rep').value = 1;
        document.getElementById('v3-cond-type').value = 'prev_same_tag';
        document.getElementById('v3-effect-type').value = 'gain_bonus';
      }
      document.getElementById('v3-name').value = genV3Name(cat, document.getElementById('v3-tag').value);
      updateV3Preview();
    });

    ['v3-dept', 'v3-name', 'v3-tag', 'v3-level', 'v3-copies', 'v3-kpi', 'v3-rep', 'v3-cond-type', 'v3-effect-type', 'v3-eff-amt'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const handler = () => {
        if (id !== 'v3-name' && id !== 'v3-copies' && id !== 'v3-dept') v3ManualText = false;
        updateV3Preview();
      };
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });

    document.getElementById('v3-effect-text').addEventListener('input', () => {
      v3ManualText = true;
      updateV3Preview();
    });

    document.getElementById('btn-v3-save').addEventListener('click', () => {
      const card = buildV3CardFromForm();
      const idx = v3Cards.findIndex((x) => x.id === card.id);
      if (idx !== -1) v3Cards[idx] = card;
      else v3Cards.unshift(card);
      persistV3Cards();
      document.getElementById('v3-editing-id').value = '';
      document.getElementById('v3-status-msg').textContent = `✓ "${card.name}" (${getDeptShort(card.dept)}) tersimpan!`;
      renderV3DeckList();
    });

    document.getElementById('btn-v3-reset').addEventListener('click', () => {
      v3ManualText = false;
      document.getElementById('v3-editing-id').value = '';
      document.getElementById('v3-dept').value = 'it';
      document.getElementById('v3-category').value = 'kinerja';
      document.getElementById('v3-tag').value = 'Dokumen';
      syncV3Levels('kinerja', 'Kinerja');
      document.getElementById('v3-name').value = genV3Name('kinerja', 'Dokumen');
      document.getElementById('v3-copies').value = 2;
      document.getElementById('v3-kpi').value = 1;
      document.getElementById('v3-rep').value = 1;
      document.getElementById('v3-cond-type').value = 'prev_same_tag';
      document.getElementById('v3-effect-type').value = 'gain_bonus';
      document.getElementById('v3-eff-amt').value = 1;
      document.getElementById('v3-status-msg').textContent = '';
      updateV3Preview();
    });

    document.getElementById('btn-v3-print-sheet').addEventListener('click', openPrintSheetSquare12A4);

    document.getElementById('btn-v3-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(v3Cards, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'boedak_berdasi_v3_1_deck_1x1.json';
      a.click();
      URL.revokeObjectURL(url);
      document.getElementById('v3-status-msg').textContent = '📤 Deck v3.1 diexport ke JSON!';
    });

    document.getElementById('btn-v3-load-starter').addEventListener('click', () => {
      v3Cards = buildFullPlaytestKit104();
      persistV3Cards();
      renderV3DeckList();
      document.getElementById('v3-status-msg').textContent = '⚡ Full Playtest Kit 6 Departemen (104 Kartu 1:1 = 9 A4) siap cetak!';
    });

    document.getElementById('v3-dept-filter').addEventListener('change', (e) => {
      v3DeptFilter = e.target.value;
      renderV3DeckList();
    });
    document.getElementById('v3-tag-filter').addEventListener('change', (e) => {
      v3TagFilter = e.target.value;
      renderV3DeckList();
    });
    document.getElementById('v3-search').addEventListener('input', (e) => {
      v3Search = e.target.value.trim().toLowerCase();
      renderV3DeckList();
    });
    document.querySelectorAll('#v3-view-toggle .vt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        v3View = btn.dataset.view || 'list';
        document.querySelectorAll('#v3-view-toggle .vt-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderV3DeckList();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initCreatorV3);
})();
