// Boedak Berdasi — Alpha-26W3.3 Full Playtest Deck (50 Cards × 4 Core Types = 200 Core Cards)
// Plus Industri, CEO, and Departemen expansion modules.

window.BoedakData = (function () {
  const QUARTER_RULES = [
    {
      quarter: 1,
      label: 'Q1',
      turns: 6,
      tableLimit: 3,
      handTotal: 7,
      handBounds: { kinerja: [0, 4], kelalaian: [1, 3], sikap: [1, 4] },
      playBounds: { kinerja: [0, 2], kelalaian: [1, 3], sikap: [0, 2] },
      endBonus: 1,
      startBonus: 1,
      rerolls: 0,
      crisisKpiCutoff: 3
    },
    {
      quarter: 2,
      label: 'Q2',
      turns: 5,
      tableLimit: 3,
      handTotal: 7,
      handBounds: { kinerja: [0, 4], kelalaian: [2, 3], sikap: [1, 3] },
      playBounds: { kinerja: [1, 2], kelalaian: [1, 3], sikap: [0, 2] },
      endBonus: 1,
      startBonus: 1,
      rerolls: 0,
      crisisKpiCutoff: 4
    },
    {
      quarter: 3,
      label: 'Q3',
      turns: 4,
      tableLimit: 5,
      handTotal: 10,
      handBounds: { kinerja: [0, 5], kelalaian: [3, 5], sikap: [1, 3] },
      playBounds: { kinerja: [1, 3], kelalaian: [2, 5], sikap: [0, 1] },
      endBonus: 2,
      startBonus: 0,
      rerolls: 1,
      crisisKpiCutoff: 5
    },
    {
      quarter: 4,
      label: 'Q4',
      turns: 3,
      tableLimit: 5,
      handTotal: 10,
      handBounds: { kinerja: [0, 5], kelalaian: [3, 5], sikap: [1, 3] },
      playBounds: { kinerja: [1, 3], kelalaian: [2, 5], sikap: [0, 1] },
      endBonus: 0,
      startBonus: 0,
      rerolls: 2,
      crisisKpiCutoff: 'lowest'
    }
  ];

  const FIRED_SCALING = {
    0: {
      1: { bonusDelta: 0, extraKin: 0, extraKel: 0, extraKelOnHand: 0 },
      2: { bonusDelta: 0, extraKin: 0, extraKel: 0, extraKelOnHand: 0 },
      3: { bonusDelta: 0, extraKin: 0, extraKel: 0, extraKelOnHand: 0 },
      4: { bonusDelta: 0, extraKin: 0, extraKel: 0, extraKelOnHand: 0 }
    },
    1: {
      1: { bonusDelta: 1, extraKin: 0, extraKel: 0, extraKelOnHand: 0 },
      2: { bonusDelta: 0, extraKin: 1, extraKel: 1, extraKelOnHand: 0 },
      3: { bonusDelta: 0, extraKin: 1, extraKel: 1, extraKelOnHand: 0 },
      4: { bonusDelta: 0, extraKin: 1, extraKel: 1, extraKelOnHand: 0 }
    },
    2: {
      1: { bonusDelta: 2, extraKin: 0, extraKel: 0, extraKelOnHand: 0 },
      2: { bonusDelta: 1, extraKin: 1, extraKel: 1, extraKelOnHand: 0 },
      3: { bonusDelta: 1, extraKin: 2, extraKel: 2, extraKelOnHand: 0 },
      4: { bonusDelta: 1, extraKin: 2, extraKel: 2, extraKelOnHand: 0 }
    },
    3: {
      1: { bonusDelta: 3, extraKin: 1, extraKel: 1, extraKelOnHand: 0 },
      2: { bonusDelta: 2, extraKin: 1, extraKel: 1, extraKelOnHand: 0 },
      3: { bonusDelta: 2, extraKin: 2, extraKel: 2, extraKelOnHand: 0 },
      4: { bonusDelta: 2, extraKin: 0, extraKel: 3, extraKelOnHand: 3 }
    }
  };

  const D6_FACES = [
    {
      id: 'red_crisis',
      name: 'Krisis Berat',
      color: '#ef4444',
      textColor: '#ffffff',
      situations: 2,
      kpiDelta: -2,
      repDelta: -2,
      isPayday: false,
      isSunnyDay: false,
      desc: '2 Situasi | -2 KPI semua manajer | -2 Reputasi'
    },
    {
      id: 'payday',
      name: 'Payday',
      color: '#65a30d',
      textColor: '#ffffff',
      situations: 0,
      kpiDelta: 0,
      repDelta: 1,
      isPayday: true,
      isSunnyDay: false,
      desc: 'Cairkan Bonus & Sikap sesuai KPI (+1 Rep). Tidak dihitung turn!'
    },
    {
      id: 'normal_1',
      name: '1 Situasi',
      color: '#fb923c',
      textColor: '#1f2937',
      situations: 1,
      kpiDelta: 0,
      repDelta: 0,
      isPayday: false,
      isSunnyDay: false,
      desc: 'Buka 1 Kartu Situasi.'
    },
    {
      id: 'normal_2',
      name: '1 Situasi',
      color: '#fb923c',
      textColor: '#1f2937',
      situations: 1,
      kpiDelta: 0,
      repDelta: 0,
      isPayday: false,
      isSunnyDay: false,
      desc: 'Buka 1 Kartu Situasi.'
    },
    {
      id: 'busy_2',
      name: '2 Situasi',
      color: '#e5e7eb',
      textColor: '#111827',
      situations: 2,
      kpiDelta: 0,
      repDelta: 0,
      isPayday: false,
      isSunnyDay: false,
      desc: 'Buka 2 Kartu Situasi sekaligus.'
    },
    {
      id: 'sunny_day',
      name: 'SunnyDay',
      color: '#facc15',
      textColor: '#111827',
      situations: 1,
      kpiDelta: 0,
      repDelta: 0,
      isPayday: false,
      isSunnyDay: true,
      desc: '1 Situasi | Tidak ada pengurangan KPI di turn ini!'
    }
  ];

  // --- EXPANSION MODULES (Industri, CEO, Departemen) ---
  const INDUSTRI_CARDS = [
    { id: 'ind_none', name: 'Korporat Standar (Core Alpha)', category: 'industri', effectText: 'Tanpa modifier industri khusus — ideal untuk uji coba core loop.', modifiers: {} },
    { id: 'ind_startup', name: 'Tech Startup (Bakar Uang)', category: 'industri', effectText: 'Start Bonus +1 ekstra. Setiap Dadu Merah mengurangi -1 Reputasi tambahan.', modifiers: { extraStartBonus: 1, redExtraRepLoss: 1 } },
    { id: 'ind_bumn', name: 'BUMN / Korporasi Lama', category: 'industri', effectText: 'Kartu Tag [Dokumen] beri +1 KPI ekstra. Sogok Boss hanya butuh 4 Bonus, tetapi penalti Etika digandakan.', modifiers: { dokumenBonusKpi: 1, bribeBossCost: 4, doubleEtiquettePenalty: true } },
    { id: 'ind_manufaktur', name: 'Manufaktur / Pabrik', category: 'industri', effectText: 'Kelalaian [Fatal] kurangi -1 Reputasi tambahan. Kinerja [Sempurna] pulihkan +1 Reputasi.', modifiers: { fatalExtraRepLoss: 1, sempurnaExtraRepGain: 1 } },
    { id: 'ind_agensi', name: 'Agensi Kreatif / Media', category: 'industri', effectText: 'Reputasi awal mulai di 13 (-2). Setiap Payday, semua manajer menarik +1 Kartu Sikap ekstra.', modifiers: { startRepDelta: -2, paydayExtraSikap: 1 } }
  ];

  const CEO_CARDS = [
    { id: 'ceo_none', name: 'Direksi Netral (Core Alpha)', category: 'ceo', effectText: 'Tanpa aturan CEO khusus.', modifiers: {} },
    { id: 'ceo_micro', name: 'CEO Micromanager', category: 'ceo', effectText: 'Setiap kelalaian yang dilaporkan menurunkan -1 Reputasi jika KPI presenter di bawah 8.', modifiers: { microAuditRepLoss: true } },
    { id: 'ceo_efisiensi', name: 'CEO Potong Anggaran', category: 'ceo', effectText: 'Bonus Payday berkurang -1 (min 0), namun Kinerja [Baik] beri +1 Reputasi.', modifiers: { paydayBonusPenalty: 1, baikExtraRep: 1 } },
    { id: 'ceo_pilih_kasih', name: 'CEO Pilih Kasih', category: 'ceo', effectText: 'Manajer dengan KPI tertinggi kebal terhadap efek negatif Tunjuk Bos & dapat +1 Bonus akhir triwulan.', modifiers: { highestKpiImmuneBossRng: true, highestKpiEndQuarterBonus: 1 } },
    { id: 'ceo_rotasi', name: 'CEO Target Brutal', category: 'ceo', effectText: 'Pada turn 2 Situasi, semua manajer di zona Pengawasan/Kritis langsung -1 KPI tambahan.', modifiers: { doubleSitCrunchKpi: -1 } }
  ];

  const DEPARTEMEN_CARDS = [
    { id: 'dept_hr', name: 'HR (Human Resources)', short: 'HR', category: 'departemen', effectText: 'Dapat +1 Bonus setiap kali ada manajer dipecat atau melanggar Etika.', trait: 'hr_bonus_on_fired' },
    { id: 'dept_finance', name: 'Finance', short: 'FIN', category: 'departemen', effectText: 'Biaya Hak Pilih Eksekutif turun jadi 2 Bonus. Dapat +1 Bonus ekstra tiap Payday jika KPI ≥ 10.', trait: 'finance_discount' },
    { id: 'dept_ehs', name: 'EHS (Safety & Compliance)', short: 'EHS', category: 'departemen', effectText: 'Sekali per triwulan, otomatis meredam +1 KPI & +1 Rep dari Kelalaian Fatal.', trait: 'ehs_mitigate_fatal' },
    { id: 'dept_sales', name: 'Sales & Marketing', short: 'SLS', category: 'departemen', effectText: 'Jika maju presentasi PERTAMA di turn ini, langsung mendapat +1 KPI dan +1 Reputasi.', trait: 'sales_first_presenter' },
    { id: 'dept_legal', name: 'Legal & Compliance', short: 'LGL', category: 'departemen', effectText: 'Sekali per triwulan, otomatis mengabaikan 1 efek negatif yang menargetkan dirinya.', trait: 'legal_ignore_once' },
    { id: 'dept_it', name: 'IT & Operations', short: 'IT', category: 'departemen', effectText: 'Setiap memainkan kartu Tag [Dokumen], mendapat +1 Bonus (maks 1× per turn).', trait: 'it_dokumen_bonus' }
  ];

  // --- v2.2 PROYEK & MEMO TRIWULAN (Shared Quarterly Project + Buff/Debuff Tied to 4 Tags) ---
  const MEMO_TRIWULAN = [
    {
      id: 'memo_audit_iso',
      name: 'Proyek Audit ISO Nasional',
      projectTag: 'Dokumen',
      buffText: '#Dokumen Kinerja +1 Rep',
      debuffText: '#Dokumen Kelalaian -1 KPI ekstra',
      mods: { kinRepTag: 'Dokumen', kinRepBonus: 1, kelKpiTag: 'Dokumen', kelKpiPenalty: -1 }
    },
    {
      id: 'memo_efisiensi',
      name: 'Proyek Efisiensi Anggaran',
      projectTag: 'Keuangan',
      buffText: '#Keuangan Kinerja +1 Bonus',
      debuffText: 'Biaya Draw/Scry +1 Bonus',
      mods: { kinBonusTag: 'Keuangan', bonusActionSurcharge: 1 }
    },
    {
      id: 'memo_politik',
      name: 'Proyek Lobi & Mutasi Direksi',
      projectTag: 'Politisi',
      buffText: '#Politisi Kinerja +1 KPI ekstra',
      debuffText: '#Politisi Kinerja -1 Rep',
      mods: { kinKpiTag: 'Politisi', kinKpiBonus: 1, kinRepPenaltyTag: 'Politisi', kinRepPenalty: -1 }
    },
    {
      id: 'memo_produksi',
      name: 'Proyek Target Produksi Massal',
      projectTag: 'Operasional',
      buffText: '#Operasional Kinerja +1 KPI ekstra',
      debuffText: '#Operasional Kelalaian -1 Rep ekstra',
      mods: { kinKpiTag: 'Operasional', kinKpiBonus: 1, kelRepTag: 'Operasional', kelRepPenalty: -1 }
    },
    {
      id: 'memo_hemat_kertas',
      name: 'Proyek Digitalisasi Arsip',
      projectTag: 'Dokumen',
      buffText: '#Dokumen Kinerja +1 KPI Shield',
      debuffText: '#Keuangan Kelalaian hangus 1 Bonus',
      mods: { kinShieldTag: 'Dokumen', kelBonusLossTag: 'Keuangan' }
    },
    {
      id: 'memo_rapat_maraton',
      name: 'Proyek Konferensi Pers Krisis',
      projectTag: 'Politisi',
      buffText: 'Interupsi "Maaf, Pak!" beri +1 Bonus',
      debuffText: 'Kelalaian Ringan -1 KPI jika KPI > 10',
      mods: { interruptBonus: 1, ringanHighKpiPenalty: -1 }
    },
    {
      id: 'memo_kampanye_rep',
      name: 'Proyek Ekspansi Cabang Baru',
      projectTag: 'Operasional',
      buffText: '#Operasional Kinerja +1 Rep ekstra',
      debuffText: 'Sogok Boss +1 Bonus lebih mahal',
      mods: { kinRepTag: 'Operasional', kinRepBonus: 1, bribeSurcharge: 1 }
    },
    {
      id: 'memo_lobi_dividen',
      name: 'Proyek Tutup Buku & Dividen',
      projectTag: 'Keuangan',
      buffText: '#Keuangan Kinerja +1 Rep ekstra',
      debuffText: '#Politisi Kelalaian -1 Rep ekstra',
      mods: { kinRepTag: 'Keuangan', kinRepBonus: 1, kelRepTag: 'Politisi', kelRepPenalty: -1 }
    }
  ];

  // --- v2.0 4 STICKY NOTES (Memo Tempel Fisik — 1 per Tag) ---
  const STICKY_NOTES = {
    revisi: {
      id: 'revisi',
      label: 'REVISI',
      tag: 'Dokumen',
      color: '#fef08a',
      ink: '#713f12',
      desc: 'Kinerja non-#Dokumen berkurang -1 KPI. Copot dengan memainkan Kinerja #Dokumen!'
    },
    diincer: {
      id: 'diincer',
      label: 'DIINCER BOS',
      tag: 'Politisi',
      color: '#fbcfe8',
      ink: '#831843',
      desc: 'Otomatis jadi target Tunjuk Bos berikutnya. Copot dengan memainkan Kinerja #Politisi!'
    },
    lembur: {
      id: 'lembur',
      label: 'LEMBUR',
      tag: 'Operasional',
      color: '#fed7aa',
      ink: '#7c2d12',
      desc: 'Wajib mainkan +1 Kelalaian tertutup ekstra. Copot dengan memainkan Kinerja #Operasional!'
    },
    beku_budget: {
      id: 'beku_budget',
      label: 'BEKU BUDGET',
      tag: 'Keuangan',
      color: '#bfdbfe',
      ink: '#1e3a8a',
      desc: 'Tidak bisa memakai Token Bonus (Draw/Scry/Sogok). Copot dengan Kinerja #Keuangan!'
    }
  };

  // --- v2.1 OKR RAHASIA PER TRIWULAN (Refreshed Every Q1-Q4 + Instant Rewards!) ---
  const HIDDEN_AGENDAS = [
    {
      id: 'okr_arsiparis',
      name: 'Arsiparis Teladan',
      tag: 'Dokumen',
      desc: 'Mainkan ≥ 2 kartu #Dokumen di triwulan ini.',
      rewardText: '+2 KPI & +1 KPI Shield',
      reward: { kpi: 2, shield: 1 }
    },
    {
      id: 'okr_pahlawan',
      name: 'Pahlawan Lapangan',
      tag: 'Operasional',
      desc: 'Mainkan ≥ 2 kartu #Operasional di triwulan ini.',
      rewardText: '+2 Reputasi Perusahaan & +1 KPI',
      reward: { rep: 2, kpi: 1 }
    },
    {
      id: 'okr_sidak',
      name: 'Tukang Sidak',
      tag: 'Politisi',
      desc: 'Picu ≥ 1 Interupsi "Maaf, Pak!" atau tempel Sticky Note di triwulan ini.',
      rewardText: '+2 Token Bonus & +1 KPI',
      reward: { bonus: 2, kpi: 1 }
    },
    {
      id: 'okr_cuan',
      name: 'Kolektor Dana Taktis',
      tag: 'Keuangan',
      desc: 'Mainkan ≥ 2 kartu #Keuangan (atau pegang ≥ 4 Bonus) di triwulan ini.',
      rewardText: '+2 KPI & Draw +1 Kartu Sikap',
      reward: { kpi: 2, drawSikap: 1 }
    },
    {
      id: 'okr_pemulihan',
      name: 'Pemulihan Karier',
      tag: 'Dokumen',
      desc: 'Copot ≥ 1 Sticky Note dari meja Anda (atau tetap hidup dengan KPI ≥ 6 saat punya SP3).',
      rewardText: '+2 KPI & Hapus Status SP3!',
      reward: { kpi: 2, clearSp3: true }
    },
    {
      id: 'okr_maju_duluan',
      name: 'Berani Maju Pertama',
      tag: 'Politisi',
      desc: 'Maju presentasi PERTAMA minimal 1× di triwulan ini.',
      rewardText: '+1 KPI & +2 Token Bonus',
      reward: { kpi: 1, bonus: 2 }
    },
    {
      id: 'okr_kinerja_bersih',
      name: 'Kinerja Bersih',
      tag: 'Operasional',
      desc: 'Akhiri triwulan di zona Aman (KPI ≥ 11) tanpa Sticky Note menempel.',
      rewardText: '+2 Token Bonus & +1 KPI Shield',
      reward: { bonus: 2, shield: 1 },
      endOfQuarterOnly: true
    },
    {
      id: 'okr_mata_mata',
      name: 'Si Mata-Mata Kompetitor',
      tag: 'Politisi',
      isSaboteur: true,
      q4Only: true,
      desc: 'KHUSUS Q4: Menang SOLO jika Anda bertahan sampai akhir Q4 sementara Perusahaan jatuh ke zona Krisis (1–5)!',
      rewardText: 'MENANG SOLO (Sabotase Q4)'
    }
  ];

  // --- HELPER FACTORIES (Compact, Clean, 100% Unique 50 Cards per Deck) ---
  function mkKin(id, name, level, tag, kpi, rep, formula, conditionText, effectText, condition, effect) {
    return { id, name, category: 'kinerja', level, tag, kpi, rep, timing: 'TT', formula, conditionText, effectText, condition: condition || null, effect: effect || null, copies: 1 };
  }

  function mkKel(id, name, level, tag, kpi, rep, formula, conditionText, effectText, condition, effect) {
    return { id, name, category: 'kelalaian', level, tag, kpi, rep, timing: 'TT', formula, conditionText, effectText, condition: condition || null, effect: effect || null, copies: 1 };
  }

  function mkSik(id, name, level, tag, kpi, rep, timing, formula, conditionText, effectText, condition, effect) {
    return { id, name, category: 'sikap', level, tag, kpi, rep, timing, formula, conditionText, effectText, condition: condition || null, effect: effect || null, copies: 1 };
  }

  function mkSit(id, name, effectText, apply, tag) {
    return { id, name, category: 'situasi', tag: tag || 'Operasional', effectText, apply, copies: 1 };
  }

  // Bounded Workload Die for Mode Simpel (how many total cards each manager plays this turn!)
  const WORKLOAD_DIE = {
    early: [2, 2, 2, 3, 3, 3], // Q1-Q2: fast & accessible (2-3 cards)
    late: [3, 3, 3, 4, 4, 4]   // Q3-Q4: rising intensity (3-4 cards)
  };

  // =========================================================================
  // 1. KARTU KINERJA — 50 UNIQUE CARDS (Balanced: Selfish vs Team Dilemmas)
  // =========================================================================
  const KINERJA_TEMPLATES = [
    // --- 12 Sempurna: Egois / Politik (+2 KPI, trade-off 0/-1 Rep or ding rival) ---
    mkKin('kin_01', 'Poles Angka Laporan', 'Sempurna', 'Politisi', 2, -1, 'F2', 'Langsung (Egois)', '+2 KPI Anda, -1 Reputasi karena manipulasi data.'),
    mkKin('kin_02', 'Klaim Ide Anak Magang', 'Sempurna', 'Politisi', 2, 0, 'F2', 'Langsung (Egois)', '+2 KPI Anda (tidak menyumbang Reputasi perusahaan).'),
    mkKin('kin_03', 'Deck Presentasi 80 Slide', 'Sempurna', 'Dokumen', 2, 0, 'F2', 'Langsung (Kosmetik)', '+2 KPI Anda (tidak menyumbang Reputasi perusahaan).'),
    mkKin('kin_04', 'Pangkas Kualitas Demi Target', 'Sempurna', 'Operasional', 2, -1, 'F2', 'Langsung (Pintasan)', '+2 KPI Anda, -1 Reputasi akibat komplain terselubung.'),
    mkKin('kin_05', 'Klaim Hasil Kerja Tim Lain', 'Sempurna', 'Politisi', 2, 0, 'F2', 'Langsung (Politik)', '+2 KPI Anda, Tunjuk Bos -1 KPI ke 1 rekan lain.', null, { type: 'lose_kpi', amount: 1, target: 'boss_rng_other' }),
    mkKin('kin_06', 'Laporan Keuangan Kreatif', 'Sempurna', 'Keuangan', 2, -1, 'F2', 'Langsung (Egois)', '+2 KPI Anda, -1 Reputasi, +1 Bonus pribadi.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_07', 'Potong Budget Divisi Tetangga', 'Sempurna', 'Keuangan', 2, 0, 'F2', 'Langsung (Politik)', '+2 KPI Anda, Manajer setelah Anda -1 KPI.', null, { type: 'lose_kpi', amount: 1, target: 'after_you' }),
    mkKin('kin_08', 'Janji Manis ke Klien', 'Sempurna', 'Politisi', 2, 0, 'F2', 'Langsung (Egois)', '+2 KPI Anda (tanpa kontribusi Reputasi nyata).'),
    mkKin('kin_09', 'Target Palsu Terpenuhi', 'Sempurna', 'Dokumen', 2, -1, 'F2', 'Langsung (Kosmetik)', '+2 KPI Anda, -1 Reputasi Perusahaan.'),
    mkKin('kin_10', 'Bypass Prosedur Approval', 'Sempurna', 'Operasional', 2, 0, 'F2', 'Langsung (Pintasan)', '+2 KPI Anda (tidak menambah Reputasi).'),
    mkKin('kin_11', 'Lembur Paksa Tim Bawah', 'Sempurna', 'Operasional', 2, -1, 'F2', 'Langsung (Egois)', '+2 KPI Anda, -1 Reputasi karena turnover tim.'),
    mkKin('kin_12', 'Tunda Pengakuan Kerugian', 'Sempurna', 'Keuangan', 2, 0, 'F2', 'Langsung (Kosmetik)', '+2 KPI Anda (tidak menambah Reputasi).'),

    // --- 10 Sempurna: Strategis / Team Hero (High Value) ---
    mkKin('kin_13', 'Closing Proyek Strategis', 'Sempurna', 'Politisi', 2, 1, 'F2', 'Langsung', '+2 KPI, +1 Reputasi Perusahaan.'),
    mkKin('kin_14', 'Audit Transparan Klien', 'Sempurna', 'Dokumen', 1, 2, 'F1', 'Jika 2 Laporan [Dokumen]', 'Maka +1 Reputasi ekstra.', { type: 'tag_count_played', tag: 'Dokumen', count: 2 }, { type: 'gain_rep', amount: 1, target: 'direct' }),
    mkKin('kin_15', 'Negosiasi Ulang Kontrak VIP', 'Sempurna', 'Keuangan', 2, 1, 'F2', 'Langsung', '+2 KPI, +1 Reputasi Perusahaan.'),
    mkKin('kin_16', 'Selamatkan Server Produksi', 'Sempurna', 'Operasional', 1, 2, 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka +1 KPI tambahan.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'gain_kpi', amount: 1, target: 'self' }),
    mkKin('kin_17', 'Inovasi Produk Unggulan', 'Sempurna', 'Operasional', 2, 1, 'F2', 'Langsung', '+2 KPI, +1 Reputasi Perusahaan.'),
    mkKin('kin_18', 'Raih Sertifikasi ISO', 'Sempurna', 'Dokumen', 1, 2, 'F2', 'Langsung', '+1 KPI, +2 Reputasi Perusahaan.'),
    mkKin('kin_19', 'Restrukturisasi Biaya Sehat', 'Sempurna', 'Keuangan', 1, 2, 'F2', 'Langsung', '+1 KPI, +2 Reputasi, +1 Bonus.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_20', 'Pitching Investor Sukses', 'Sempurna', 'Politisi', 2, 1, 'F1', 'Jika KPI Anda Kritis/Pengawasan', 'Maka +1 Reputasi ekstra.', { type: 'self_kpi_zone', zones: ['Kritis', 'Pengawasan'] }, { type: 'gain_rep', amount: 1, target: 'direct' }),
    mkKin('kin_21', 'Peluncuran Tepat Waktu', 'Sempurna', 'Operasional', 2, 1, 'F2', 'Langsung', '+2 KPI, +1 Reputasi Perusahaan.'),
    mkKin('kin_22', 'Kontrak Multi-Tahun Disetujui', 'Sempurna', 'Keuangan', 2, 1, 'F2', 'Langsung', '+2 KPI, +1 Reputasi Perusahaan.'),

    // --- 16 Baik: Seimbang & Sinergi Formula 1 ---
    mkKin('kin_23', 'Optimasi SOP Departemen', 'Baik', 'Operasional', 1, 1, 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka +1 Reputasi tambahan.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'gain_rep', amount: 1, target: 'direct' }),
    mkKin('kin_24', 'Arsip Dokumen Lengkap', 'Baik', 'Dokumen', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi, +1 Bonus.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_25', 'Slide Presentasi Meyakinkan', 'Baik', 'Politisi', 1, 1, 'F1', 'Jika KPI Anda Kritis/Pengawasan', 'Maka +1 KPI tambahan.', { type: 'self_kpi_zone', zones: ['Kritis', 'Pengawasan'] }, { type: 'gain_kpi', amount: 1, target: 'self' }),
    mkKin('kin_26', 'Rekonsiliasi Kas Rapi', 'Baik', 'Keuangan', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_27', 'Pelatihan Staf Baru', 'Baik', 'Operasional', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_28', 'Notulen Rapat Rinci', 'Baik', 'Dokumen', 1, 1, 'F1', 'Jika 2 Laporan [Dokumen]', 'Maka +1 Bonus.', { type: 'tag_count_played', tag: 'Dokumen', count: 2 }, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_29', 'Follow-Up Klien Proaktif', 'Baik', 'Politisi', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_30', 'Automasi Spreadsheet Bulanan', 'Baik', 'Operasional', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_31', 'Negosiasi Diskon Vendor', 'Baik', 'Keuangan', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi, +1 Bonus.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_32', 'Laporan Kepatuhan Tepat Waktu', 'Baik', 'Dokumen', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_33', 'Koordinasi Lintas Cabang', 'Baik', 'Operasional', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_34', 'Review Kontrak Anti-Rugi', 'Baik', 'Dokumen', 1, 1, 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka +1 KPI tambahan.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'gain_kpi', amount: 1, target: 'self' }),
    mkKin('kin_35', 'Dashboard KPI Real-Time', 'Baik', 'Dokumen', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_36', 'Audit Internal Sukarela', 'Baik', 'Keuangan', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_37', 'Evaluasi Vendor Berkala', 'Baik', 'Operasional', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkKin('kin_38', 'Rencana Kontinjensi Krisis', 'Baik', 'Politisi', 1, 1, 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka +1 Reputasi ekstra.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'gain_rep', amount: 1, target: 'direct' }),

    // --- 12 Biasa: Rutin & Team-Player Rep Savers ---
    mkKin('kin_39', 'Tangani Komplain Klien VIP', 'Biasa', 'Operasional', 0, 2, 'F2', 'Langsung (Team Player)', '+2 Reputasi Perusahaan & +1 Bonus (tanpa KPI pribadi).', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_40', 'Bersihkan Backlog Tiket', 'Biasa', 'Operasional', 0, 2, 'F2', 'Langsung (Team Player)', '+2 Reputasi Perusahaan (tanpa KPI pribadi).'),
    mkKin('kin_41', 'Tutup Celah Keamanan Data', 'Biasa', 'Dokumen', 0, 2, 'F2', 'Langsung (Team Player)', '+2 Reputasi Perusahaan & +1 Bonus.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_42', 'Mediasi Konflik Antar Divisi', 'Biasa', 'Politisi', 0, 2, 'F2', 'Langsung (Team Player)', '+2 Reputasi Perusahaan.'),
    mkKin('kin_43', 'Laporan Rutin Mingguan', 'Biasa', 'Dokumen', 1, 0, 'F2', 'Langsung', '+1 KPI (Tidak menambah Reputasi).'),
    mkKin('kin_44', 'Rekap Absensi Tim', 'Biasa', 'Dokumen', 1, 0, 'F2', 'Langsung', '+1 KPI.'),
    mkKin('kin_45', 'Cek Stok Gudang Rutin', 'Biasa', 'Operasional', 1, 0, 'F2', 'Langsung', '+1 KPI.'),
    mkKin('kin_46', 'Input Invoice Harian', 'Biasa', 'Keuangan', 1, 0, 'F2', 'Langsung', '+1 KPI.'),
    mkKin('kin_47', 'Update Status Kanban', 'Biasa', 'Operasional', 1, 0, 'F2', 'Langsung', '+1 KPI.'),
    mkKin('kin_48', 'Balas Email Klien Standar', 'Biasa', 'Dokumen', 1, 0, 'F2', 'Langsung', '+1 KPI.'),
    mkKin('kin_49', 'Bereskan File SharePoint', 'Biasa', 'Dokumen', 1, 0, 'F2', 'Langsung', '+1 KPI & +1 Bonus.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkKin('kin_50', 'Lembur Tutup Bulan', 'Biasa', 'Operasional', 1, 1, 'F2', 'Langsung', '+1 KPI, +1 Reputasi.')
  ];

  // =========================================================================
  // 2. KARTU KELALAIAN — 50 UNIQUE CARDS (12 Fatal, 18 Berat, 20 Ringan)
  // =========================================================================
  const KELALAIAN_TEMPLATES = [
    // --- 12 Fatal (-3 KPI, -2 Rep + extra sting) ---
    mkKel('kel_01', 'Kebocoran Data Klien', 'Fatal', 'Dokumen', -3, -2, 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka Tunjuk Bos -2 KPI ke 1 manajer lain.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'lose_kpi', amount: 2, target: 'boss_rng_other' }),
    mkKel('kel_02', 'Salah Transfer Anggaran', 'Fatal', 'Keuangan', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi, hangus 1 Bonus.', null, { type: 'lose_bonus', amount: 1, target: 'self' }),
    mkKel('kel_03', 'Hapus Database Produksi', 'Fatal', 'Operasional', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi Perusahaan.'),
    mkKel('kel_04', 'Kena Denda Regulator', 'Fatal', 'Dokumen', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi, hangus 1 Bonus.', null, { type: 'lose_bonus', amount: 1, target: 'self' }),
    mkKel('kel_05', 'Kontrak Tanpa Tanda Tangan', 'Fatal', 'Dokumen', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi.'),
    mkKel('kel_06', 'Kecelakaan Kerja di Pabrik', 'Fatal', 'Operasional', -3, -2, 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka Tunjuk Bos -1 KPI ke 1 rekan.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'lose_kpi', amount: 1, target: 'boss_rng_other' }),
    mkKel('kel_07', 'Bocor Rahasia Gaji ke Publik', 'Fatal', 'Politisi', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi.'),
    mkKel('kel_08', 'Gagal Bayar Vendor Utama', 'Fatal', 'Keuangan', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi, hangus 1 Bonus.', null, { type: 'lose_bonus', amount: 1, target: 'self' }),
    mkKel('kel_09', 'Produk Cacat Lolos QC', 'Fatal', 'Operasional', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi.'),
    mkKel('kel_10', 'Salah Kirim Proposal ke Kompetitor', 'Fatal', 'Dokumen', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi.'),
    mkKel('kel_11', 'Skandal Pengadaan Fiktif', 'Fatal', 'Keuangan', -3, -2, 'F1', 'Jika KPI Anda Aman', 'Maka Tunjuk Bos -1 KPI ke rekan lain.', { type: 'self_kpi_zone', zones: ['Aman'] }, { type: 'lose_kpi', amount: 1, target: 'boss_rng_other' }),
    mkKel('kel_12', 'Ghosting Klien VIP Saat Krisis', 'Fatal', 'Politisi', -3, -2, 'F2', 'Langsung', '-3 KPI, -2 Reputasi.'),

    // --- 18 Berat (-2 KPI, -1 Rep + conditional splashes) ---
    mkKel('kel_13', 'Deadline Proyek Molor', 'Berat', 'Operasional', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_14', 'Miskomunikasi Vendor', 'Berat', 'Politisi', -2, -1, 'F1', 'Jika Manajer berikutnya Aman/Pengawasan', 'Maka Manajer setelah Anda -1 KPI.', { type: 'after_kpi_zone', zones: ['Aman', 'Pengawasan'] }, { type: 'lose_kpi', amount: 1, target: 'after_you' }),
    mkKel('kel_15', 'Salah Hitung Margin Profit', 'Berat', 'Keuangan', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_16', 'Reply All Email Gibah', 'Berat', 'Politisi', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_17', 'Stok Barang Habis Saat Promo', 'Berat', 'Operasional', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_18', 'Lupa Perpanjang Domain Web', 'Berat', 'Operasional', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_19', 'Laporan Pajak Terlambat', 'Berat', 'Keuangan', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi, hangus 1 Bonus.', null, { type: 'lose_bonus', amount: 1, target: 'self' }),
    mkKel('kel_20', 'Salah Cetak Brosur 10 Ribu', 'Berat', 'Dokumen', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_21', 'Double Booking Klien Besar', 'Berat', 'Politisi', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_22', 'Overbudget Acara Kantor', 'Berat', 'Keuangan', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_23', 'Lupa Backup File Tender', 'Berat', 'Dokumen', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_24', 'Tim Salah Paham Brief', 'Berat', 'Operasional', -2, -1, 'F1', 'Jika Manajer berikutnya Aman', 'Maka Manajer setelah Anda -1 KPI.', { type: 'after_kpi_zone', zones: ['Aman'] }, { type: 'lose_kpi', amount: 1, target: 'after_you' }),
    mkKel('kel_25', 'Approval Macet 2 Minggu', 'Berat', 'Politisi', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_26', 'Salah Input Nomor Rekening', 'Berat', 'Keuangan', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_27', 'Komplain Klien Masuk Sosmed', 'Berat', 'Politisi', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_28', 'Dokumen Legal Kedaluwarsa', 'Berat', 'Dokumen', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_29', 'Pengiriman Logistik Nyasar', 'Berat', 'Operasional', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),
    mkKel('kel_30', 'Salah Baca Grafik Presentasi', 'Berat', 'Dokumen', -2, -1, 'F2', 'Langsung', '-2 KPI, -1 Reputasi.'),

    // --- 20 Ringan (-1 KPI / 0 Rep or -1 KPI / -1 Rep) ---
    mkKel('kel_31', 'Typo Angka Laporan', 'Ringan', 'Dokumen', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_32', 'Terlambat Rapat Direksi', 'Ringan', 'Politisi', -1, -1, 'F2', 'Langsung', '-1 KPI, -1 Reputasi.'),
    mkKel('kel_33', 'Lupa Attach File di Email', 'Ringan', 'Dokumen', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_34', 'Salah Nama Klien di Slide', 'Ringan', 'Dokumen', -1, -1, 'F2', 'Langsung', '-1 KPI, -1 Reputasi.'),
    mkKel('kel_35', 'Mic Bocor Saat Zoom', 'Ringan', 'Politisi', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_36', 'Lupa Isi Timesheet', 'Ringan', 'Dokumen', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_37', 'Salah Kirim Chat ke Grup Bos', 'Ringan', 'Politisi', -2, 0, 'F2', 'Langsung', '-2 KPI.'),
    mkKel('kel_38', 'Nota Reimbursement Hilang', 'Ringan', 'Keuangan', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_39', 'Salah Versi File Final_v9', 'Ringan', 'Dokumen', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_40', 'Lupa Follow-Up Tiket Kecil', 'Ringan', 'Operasional', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_41', 'Salah Jadwal Meeting Internal', 'Ringan', 'Operasional', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_42', 'Salah CC Orang di Email', 'Ringan', 'Politisi', -1, -1, 'F2', 'Langsung', '-1 KPI, -1 Reputasi.'),
    mkKel('kel_43', 'Print Dokumen Salah Halaman', 'Ringan', 'Dokumen', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_44', 'Lupa Absen Fingerprint', 'Ringan', 'Operasional', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_45', 'Salah Ketik Nominal Koma', 'Ringan', 'Keuangan', -1, -1, 'F2', 'Langsung', '-1 KPI, -1 Reputasi.'),
    mkKel('kel_46', 'Kopi Tumpah di Berkas', 'Ringan', 'Dokumen', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_47', 'Lupa Matikan Share Screen', 'Ringan', 'Politisi', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_48', 'Salah Pesan Katering Rapat', 'Ringan', 'Operasional', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_49', 'Telat Submit Evaluasi Staf', 'Ringan', 'Dokumen', -1, 0, 'F2', 'Langsung', '-1 KPI.'),
    mkKel('kel_50', 'Salah Sebut Jabatan Direksi', 'Ringan', 'Politisi', -2, 0, 'F2', 'Langsung', '-2 KPI.')
  ];

  // =========================================================================
  // 3. KARTU AKSI / SIKAP — 50 UNIQUE CARDS (38 TT + 12 NT 90°)
  // =========================================================================
  const SIKAP_TEMPLATES = [
    // --- 14 Sabotase / Politik Kantor (TT) ---
    mkSik('skp_01', 'Lempar Tanggung Jawab', 'Negatif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Anda +1 KPI, Manajer KPI Tertinggi -3 KPI (-1 Rep).', null, { type: 'shift_blame_highest', selfGain: 1, targetLoss: 3, target: 'highest_kpi' }),
    mkSik('skp_02', 'CC Direksi Secara Halus', 'Negatif', 'Politisi', 0, 0, 'TT', 'F2', 'Langsung (Sabotase)', 'Tunjuk Bos menunjuk 1 rival terkena -2 KPI.', null, { type: 'lose_kpi', amount: 2, target: 'boss_rng_other' }),
    mkSik('skp_03', 'Bocor Masalah ke Grup WA', 'Negatif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Manajer KPI Tertinggi -2 KPI, Anda +1 KPI (-1 Rep).', null, { type: 'shift_blame_highest', selfGain: 1, targetLoss: 2, target: 'highest_kpi' }),
    mkSik('skp_04', 'Tanya Jebakan Saat Q&A', 'Negatif', 'Politisi', 0, 0, 'TT', 'F2', 'Langsung (Sabotase)', 'Manajer setelah Anda langsung -2 KPI.', null, { type: 'lose_kpi', amount: 2, target: 'after_you' }),
    mkSik('skp_05', 'Kambing Hitamkan Divisi Sebelah', 'Negatif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Anda +1 KPI, Manajer KPI Tertinggi -2 KPI (-1 Rep).', null, { type: 'shift_blame_highest', selfGain: 1, targetLoss: 2, target: 'highest_kpi' }),
    mkSik('skp_06', 'Ungkit Kesalahan Bulan Lalu', 'Negatif', 'Dokumen', 0, 0, 'TT', 'F2', 'Langsung (Sabotase)', 'Tunjuk Bos menunjuk 1 rival terkena -2 KPI.', null, { type: 'lose_kpi', amount: 2, target: 'boss_rng_other' }),
    mkSik('skp_07', 'Tahan Approval Rekan Kerja', 'Negatif', 'Dokumen', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Manajer setelah Anda -2 KPI (-1 Rep).', null, { type: 'lose_kpi', amount: 2, target: 'after_you' }),
    mkSik('skp_08', 'Bandingkan KPI di Depan Bos', 'Negatif', 'Politisi', 0, 0, 'TT', 'F2', 'Langsung (Sabotase)', 'Anda +1 KPI, Manajer KPI Tertinggi -2 KPI.', null, { type: 'shift_blame_highest', selfGain: 1, targetLoss: 2, target: 'highest_kpi' }),
    mkSik('skp_09', 'Screenshot Bukti Chat Lama', 'Negatif', 'Dokumen', 0, 0, 'TT', 'F2', 'Langsung (Sabotase)', 'Tunjuk Bos menunjuk 1 rival -2 KPI.', null, { type: 'lose_kpi', amount: 2, target: 'boss_rng_other' }),
    mkSik('skp_10', 'Gosip Restrukturisasi Divisi', 'Negatif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Manajer KPI Tertinggi -3 KPI, Anda +1 KPI (-1 Rep).', null, { type: 'shift_blame_highest', selfGain: 1, targetLoss: 3, target: 'highest_kpi' }),
    mkSik('skp_11', 'Tarik Dukungan Proyek', 'Negatif', 'Operasional', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Manajer setelah Anda -2 KPI (-1 Rep).', null, { type: 'lose_kpi', amount: 2, target: 'after_you' }),
    mkSik('skp_12', 'Usul Audit ke Tim Sebelah', 'Negatif', 'Keuangan', 0, 0, 'TT', 'F2', 'Langsung (Sabotase)', 'Tunjuk Bos menunjuk 1 rival -2 KPI.', null, { type: 'lose_kpi', amount: 2, target: 'boss_rng_other' }),
    mkSik('skp_13', 'Koreksi Presentasi di Depan Klien', 'Negatif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Anda +1 KPI, Manajer KPI Tertinggi -2 KPI (-1 Rep).', null, { type: 'shift_blame_highest', selfGain: 1, targetLoss: 2, target: 'highest_kpi' }),
    mkSik('skp_14', 'Bikin Rapat Tandingan', 'Negatif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Sabotase)', 'Tunjuk Bos menunjuk 1 rival -2 KPI (-1 Rep).', null, { type: 'lose_kpi', amount: 2, target: 'boss_rng_other' }),

    // --- 14 Defensif / Cuci Tangan (TT) ---
    mkSik('skp_15', 'Bukan Ranah Saya, Pak', 'Defensif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Cuci Tangan)', 'Redam 1 Kelalaian (+2 KPI recovery), -1 Reputasi.', null, { type: 'mitigate_kelalaian', amount: 1, target: 'self' }),
    mkSik('skp_16', 'Sesuai Email Saya Sebelumnya', 'Defensif', 'Dokumen', 0, 0, 'TT', 'F2', 'Langsung (Alibi)', 'Redam 1 Kelalaian (+2 KPI recovery).', null, { type: 'mitigate_kelalaian', amount: 1, target: 'self' }),
    mkSik('skp_17', 'Tutup Buku Cepat', 'Defensif', 'Keuangan', 0, -1, 'TT', 'F2', 'Langsung (Cuci Tangan)', 'Redam 1 Kelalaian (+2 KPI recovery), -1 Reputasi.', null, { type: 'mitigate_kelalaian', amount: 1, target: 'self' }),
    mkSik('skp_18', 'Cari Muka ke Direksi', 'Positif', 'Politisi', 1, 0, 'TT', 'F2', 'Langsung', '+1 KPI dan +1 Token Bonus.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkSik('skp_19', 'Bawain Kopi ke Direksi', 'Positif', 'Politisi', 1, 0, 'TT', 'F2', 'Langsung', '+1 KPI dan +1 Token Bonus.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkSik('skp_20', 'Pura-Pura Sibuk di Slack', 'Defensif', 'Operasional', 1, 0, 'TT', 'F2', 'Langsung', '+1 KPI (menjaga citra kerja keras).'),
    mkSik('skp_21', 'Lampirkan Disposisi Lama', 'Defensif', 'Dokumen', 0, 0, 'TT', 'F2', 'Langsung (Alibi)', 'Redam 1 Kelalaian (+2 KPI recovery).', null, { type: 'mitigate_kelalaian', amount: 1, target: 'self' }),
    mkSik('skp_22', 'Klaim Sedang Proses Koordinasi', 'Defensif', 'Politisi', 0, -1, 'TT', 'F2', 'Langsung (Ulur Waktu)', 'Redam 1 Kelalaian (+2 KPI recovery), -1 Rep.', null, { type: 'mitigate_kelalaian', amount: 1, target: 'self' }),
    mkSik('skp_23', 'Uang Lembur Fiktif', 'Negatif', 'Keuangan', 0, -1, 'TT', 'F2', 'Langsung', 'Dapat +2 Token Bonus, tetapi -1 Reputasi.', null, { type: 'gain_bonus', amount: 2, target: 'self' }),
    mkSik('skp_24', 'Mark-Up Dana Operasional', 'Negatif', 'Keuangan', 0, -1, 'TT', 'F2', 'Langsung', 'Dapat +2 Token Bonus, tetapi -1 Reputasi.', null, { type: 'gain_bonus', amount: 2, target: 'self' }),
    mkSik('skp_25', 'Minta Perpanjangan SLA', 'Defensif', 'Operasional', 1, 0, 'TT', 'F1', 'Jika KPI Anda Kritis/Pengawasan', 'Maka +1 KPI tambahan.', { type: 'self_kpi_zone', zones: ['Kritis', 'Pengawasan'] }, { type: 'gain_kpi', amount: 1, target: 'self' }),
    mkSik('skp_26', 'Lobi Sekretaris Direksi', 'Positif', 'Politisi', 0, 0, 'TT', 'F2', 'Langsung', 'Dapat +2 Token Bonus.', null, { type: 'gain_bonus', amount: 2, target: 'self' }),
    mkSik('skp_27', 'Minta Maaf Secara Elegan', 'Defensif', 'Politisi', 1, 0, 'TT', 'F2', 'Langsung', '+1 KPI.'),
    mkSik('skp_28', 'Siapkan Plan B Darurat', 'Defensif', 'Operasional', 0, 0, 'TT', 'F2', 'Langsung', 'Redam 1 Kelalaian (+2 KPI recovery).', null, { type: 'mitigate_kelalaian', amount: 1, target: 'self' }),

    // --- 10 Positif / Penyelamat Perusahaan (TT) ---
    mkSik('skp_29', 'PR Damage Control', 'Positif', 'Dokumen', 0, 0, 'TT', 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka +2 Reputasi & +1 Bonus.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'gain_rep_and_bonus', rep: 2, bonus: 1, target: 'self' }),
    mkSik('skp_30', 'Klarifikasi Resmi ke Media', 'Positif', 'Politisi', 0, 0, 'TT', 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka +2 Reputasi & +1 Bonus.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'gain_rep_and_bonus', rep: 2, bonus: 1, target: 'self' }),
    mkSik('skp_31', 'Konsolidasi Lintas Divisi', 'Positif', 'Operasional', 0, 1, 'TT', 'F2', 'Langsung', '+1 Reputasi & semua manajer Kritis +1 KPI.', null, { type: 'heal_kritis_all', kpiGain: 1, repGain: 1, target: 'all_kritis' }),
    mkSik('skp_32', 'Townhall Transparan', 'Positif', 'Politisi', 0, 2, 'TT', 'F2', 'Langsung', '+2 Reputasi Perusahaan.'),
    mkSik('skp_33', 'Bantu Tutup Masalah Rekan', 'Positif', 'Operasional', 0, 1, 'TT', 'F2', 'Langsung', '+1 Reputasi & semua manajer Kritis +1 KPI.', null, { type: 'heal_kritis_all', kpiGain: 1, repGain: 1, target: 'all_kritis' }),
    mkSik('skp_34', 'CSR Kilat Perusahaan', 'Positif', 'Keuangan', 0, 2, 'TT', 'F2', 'Langsung', '+2 Reputasi Perusahaan.'),
    mkSik('skp_35', 'Apresiasi Tim di Forum Besar', 'Positif', 'Politisi', 0, 1, 'TT', 'F2', 'Langsung', '+1 Reputasi & +1 Bonus Anda.', null, { type: 'gain_bonus', amount: 1, target: 'self' }),
    mkSik('skp_36', 'Bentuk Satgas Penyelamat', 'Positif', 'Operasional', 0, 0, 'TT', 'F1', 'Jika Perusahaan Evaluasi/Krisis', 'Maka +2 Reputasi & +1 Bonus.', { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] }, { type: 'gain_rep_and_bonus', rep: 2, bonus: 1, target: 'self' }),
    mkSik('skp_37', 'Sumbang Ide Efisiensi Nyata', 'Positif', 'Keuangan', 1, 1, 'TT', 'F2', 'Langsung', '+1 KPI, +1 Reputasi.'),
    mkSik('skp_38', 'Rangkul Klien yang Kecewa', 'Positif', 'Politisi', 0, 2, 'TT', 'F2', 'Langsung', '+2 Reputasi Perusahaan.'),

    // --- 12 KARTU INTERUPSI ("MA'AF, PAK!") & STICKY NOTE TRAPS ---
    mkSik('skp_39', 'Cek Typo & Lampiran! (INT)', 'Interupsi', 'Dokumen', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Dokumen', '✋ Batalkan +1 KPI & tempel Sticky Note [REVISI]!', { type: 'interrupt_tag', tag: 'Dokumen' }, { type: 'int_counter_dokumen', sticky: 'revisi', kpiLoss: 1 }),
    mkSik('skp_40', 'Minta Bukti Asli! (INT)', 'Interupsi', 'Dokumen', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Dokumen', '✋ Batalkan +1 KPI & tempel Sticky Note [REVISI]!', { type: 'interrupt_tag', tag: 'Dokumen' }, { type: 'int_counter_dokumen', sticky: 'revisi', kpiLoss: 1 }),
    mkSik('skp_41', 'Audit Berkas Mendadak! (INT)', 'Interupsi', 'Dokumen', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Dokumen', '✋ Rival -1 KPI & tempel Sticky Note [REVISI]!', { type: 'interrupt_tag', tag: 'Dokumen' }, { type: 'int_counter_dokumen', sticky: 'revisi', kpiLoss: 1 }),
    mkSik('skp_42', 'Bukan Begitu Ceritanya! (INT)', 'Interupsi', 'Politisi', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Politisi', '✋ Pantulkan -2 KPI ke pengirim & tempel [DIINCER BOS]!', { type: 'interrupt_tag', tag: 'Politisi' }, { type: 'int_counter_politisi', sticky: 'diincer', kpiLoss: 2 }),
    mkSik('skp_43', 'Bongkar Agenda di Rapat! (INT)', 'Interupsi', 'Politisi', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Politisi', '✋ Pengirim -2 KPI & tempel Sticky Note [DIINCER BOS]!', { type: 'interrupt_tag', tag: 'Politisi' }, { type: 'int_counter_politisi', sticky: 'diincer', kpiLoss: 2 }),
    mkSik('skp_44', 'Lapor ke HRD Sekarang! (INT)', 'Interupsi', 'Politisi', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Politisi', '✋ Pengirim -2 KPI & tempel Sticky Note [DIINCER BOS]!', { type: 'interrupt_tag', tag: 'Politisi' }, { type: 'int_counter_politisi', sticky: 'diincer', kpiLoss: 2 }),
    mkSik('skp_45', 'Sidak Lapangan! (INT)', 'Interupsi', 'Operasional', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Operasional', '✋ Anda +1 KPI, rival ditempel Sticky Note [LEMBUR]!', { type: 'interrupt_tag', tag: 'Operasional' }, { type: 'int_counter_operasional', sticky: 'lembur', selfGain: 1 }),
    mkSik('skp_46', 'Stop Produksi Darurat! (INT)', 'Interupsi', 'Operasional', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Operasional', '✋ Anda +1 KPI, rival ditempel Sticky Note [LEMBUR]!', { type: 'interrupt_tag', tag: 'Operasional' }, { type: 'int_counter_operasional', sticky: 'lembur', selfGain: 1 }),
    mkSik('skp_47', 'Cek SOP Lapangan! (INT)', 'Interupsi', 'Operasional', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Operasional', '✋ Anda +1 KPI, rival ditempel Sticky Note [LEMBUR]!', { type: 'interrupt_tag', tag: 'Operasional' }, { type: 'int_counter_operasional', sticky: 'lembur', selfGain: 1 }),
    mkSik('skp_48', 'Tahan Pencairan Dana! (INT)', 'Interupsi', 'Keuangan', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Keuangan', '✋ Curi 1 Bonus & tempel Sticky Note [BEKU BUDGET]!', { type: 'interrupt_tag', tag: 'Keuangan' }, { type: 'int_counter_keuangan', sticky: 'beku_budget', stealBonus: 1 }),
    mkSik('skp_49', 'Bekukan Budget Divisi! (INT)', 'Interupsi', 'Keuangan', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Keuangan', '✋ Curi 1 Bonus & tempel Sticky Note [BEKU BUDGET]!', { type: 'interrupt_tag', tag: 'Keuangan' }, { type: 'int_counter_keuangan', sticky: 'beku_budget', stealBonus: 1 }),
    mkSik('skp_50', 'Potong Pajak Mendadak! (INT)', 'Interupsi', 'Keuangan', 0, 0, 'INT', 'MA\'AF!', 'Saat rival main #Keuangan', '✋ Curi 1 Bonus & tempel Sticky Note [BEKU BUDGET]!', { type: 'interrupt_tag', tag: 'Keuangan' }, { type: 'int_counter_keuangan', sticky: 'beku_budget', stealBonus: 1 })
  ];

  // =========================================================================
  // 4. KARTU SITUASI — 50 UNIQUE CARDS (40 Crises/Pressure + 10 Rare Relief)
  // =========================================================================
  const SITUASI_TEMPLATES = [
    // --- 14 Krisis Reputasi Berat (Tuned for ~1 Crisis/game drama, evenly tagged across 4 Office Tags!) ---
    mkSit('sit_01', 'Klien Besar Membatalkan Kontrak', '-2 Reputasi Perusahaan. Manajer KPI terendah -1 KPI.', { rep: -2, lowestKpi: -1 }, 'Politisi'),
    mkSit('sit_02', 'Skandal Viral di Media Sosial', '-2 Reputasi Perusahaan & semua manajer -1 KPI.', { rep: -2, allKpi: -1 }, 'Politisi'),
    mkSit('sit_03', 'Server Down Saat Jam Puncak', '-2 Reputasi. Tunjuk Bos (Acak): 1 manajer -2 KPI.', { rep: -2, bossRngKpi: -2, bossRngCount: 1 }, 'Operasional'),
    mkSit('sit_04', 'Denda Kepatuhan Pajak', '-2 Reputasi Perusahaan.', { rep: -2 }, 'Keuangan'),
    mkSit('sit_05', 'Kompetitor Banting Harga 50%', '-2 Reputasi & semua manajer -1 KPI.', { rep: -2, allKpi: -1 }, 'Keuangan'),
    mkSit('sit_06', 'Recall Produk Massal', '-2 Reputasi. Tunjuk Bos (Acak): 1 manajer -2 KPI.', { rep: -2, bossRngKpi: -2, bossRngCount: 1 }, 'Operasional'),
    mkSit('sit_07', 'Review Buruk Mantan Karyawan Viral', '-2 Reputasi. Manajer Pengawasan/Kritis -1 KPI.', { rep: -2, warnKritisKpi: -1 }, 'Politisi'),
    mkSit('sit_08', 'Investor Tarik Pendanaan Tahap 2', '-3 Reputasi Perusahaan.', { rep: -3 }, 'Keuangan'),
    mkSit('sit_09', 'Gugatan Hukum dari Mantan Mitra', '-2 Reputasi & Tunjuk Bos (Acak): 1 manajer -1 KPI.', { rep: -2, bossRngKpi: -1, bossRngCount: 1 }, 'Dokumen'),
    mkSit('sit_10', 'Serangan Ransomware Internal', '-2 Reputasi & semua manajer -1 KPI.', { rep: -2, allKpi: -1 }, 'Operasional'),
    mkSit('sit_11', 'Gagal Penuhi SLA Nasional', '-1 Reputasi. Manajer KPI tertinggi & terendah -1 KPI.', { rep: -1, highestKpi: -1, lowestKpi: -1 }, 'Operasional'),
    mkSit('sit_12', 'Berita Negatif di Portal Bisnis', '-2 Reputasi Perusahaan.', { rep: -2 }, 'Politisi'),
    mkSit('sit_13', 'Kantor Cabang Ditutup Mendadak', '-2 Reputasi & Manajer KPI terendah -1 KPI.', { rep: -2, lowestKpi: -1 }, 'Keuangan'),
    mkSit('sit_14', 'Partner Distribusi Pailit', '-1 Reputasi & Tunjuk Bos (Acak): 1 manajer tarik +1 Kelalaian.', { rep: -1, bossRngKpi: -1, bossRngDrawKel: 1, bossRngCount: 1 }, 'Operasional'),

    // --- 14 Tekanan KPI Massal ---
    mkSit('sit_15', 'Deadline Dimajukan Sepihak', 'Semua manajer -1 KPI (batal jika SunnyDay) & -1 Reputasi.', { allKpi: -1, rep: -1 }, 'Operasional'),
    mkSit('sit_16', 'Audit Eksternal Mendadak', 'Semua manajer -1 KPI; jika Reputasi ≤ 10, -1 Reputasi.', { allKpi: -1, condRepBelow: 10, extraRep: -1 }, 'Dokumen'),
    mkSit('sit_17', 'Gosip PHK Massal Menyebar', '-1 Reputasi. Semua manajer Pengawasan/Kritis -1 KPI.', { rep: -1, warnKritisKpi: -1 }, 'Politisi'),
    mkSit('sit_18', 'Rapat Maraton 6 Jam Tanpa Hasil', 'Semua manajer -1 KPI.', { allKpi: -1 }, 'Politisi'),
    mkSit('sit_19', 'Pemotongan Anggaran Lembur', 'Semua manajer -1 KPI & -1 Reputasi.', { allKpi: -1, rep: -1 }, 'Keuangan'),
    mkSit('sit_20', 'Target Triwulan Dinaikkan 40%', 'Semua manajer -1 KPI.', { allKpi: -1 }, 'Keuangan'),
    mkSit('sit_21', 'Resign Massal Staf Senior', '-1 Reputasi & semua manajer -1 KPI.', { rep: -1, allKpi: -1 }, 'Politisi'),
    mkSit('sit_22', 'Migrasi Sistem ERP Kacau', 'Semua manajer -1 KPI & -1 Reputasi.', { allKpi: -1, rep: -1 }, 'Operasional'),
    mkSit('sit_23', 'AC Kantor & Wi-Fi Mati Total', 'Semua manajer -1 KPI.', { allKpi: -1 }, 'Operasional'),
    mkSit('sit_24', 'Kebijakan WFO Ketat Mendadak', '-1 Reputasi. Manajer Pengawasan/Kritis -1 KPI.', { rep: -1, warnKritisKpi: -1 }, 'Dokumen'),
    mkSit('sit_25', 'Evaluasi Tengah Tahun Dipercepat', 'Semua manajer -1 KPI.', { allKpi: -1 }, 'Dokumen'),
    mkSit('sit_26', 'Direksi Minta Laporan Harian', 'Tunjuk Bos (Acak): 2 manajer -1 KPI.', { bossRngKpi: -1, bossRngCount: 2 }, 'Dokumen'),
    mkSit('sit_27', 'Tekanan Pemegang Saham', '-1 Reputasi. KPI tertinggi & terendah -1 KPI.', { rep: -1, highestKpi: -1, lowestKpi: -1 }, 'Keuangan'),
    mkSit('sit_28', 'Krisis Likuiditas Kas Kantor', '-2 Reputasi & semua manajer Pengawasan/Kritis -1 KPI.', { rep: -2, warnKritisKpi: -1 }, 'Keuangan'),

    // --- 12 Sidak & Target Acak (Tunjuk Bos) ---
    mkSit('sit_29', 'Direksi Sidak Mendadak', 'Tunjuk Bos (Acak): 1 manajer -2 KPI & tarik +1 Kelalaian.', { bossRngKpi: -2, bossRngDrawKel: 1, bossRngCount: 1 }, 'Dokumen'),
    mkSit('sit_30', 'Vendor Utama Kabur', '-1 Reputasi & Tunjuk Bos (Acak): 2 manajer -1 KPI.', { rep: -1, bossRngKpi: -1, bossRngCount: 2 }, 'Operasional'),
    mkSit('sit_31', 'Komisaris Telepon Malam-Malam', 'Tunjuk Bos (Acak): 1 manajer -2 KPI & -1 Reputasi.', { rep: -1, bossRngKpi: -2, bossRngCount: 1 }, 'Politisi'),
    mkSit('sit_32', 'Klien Minta Revisi Total H-1', 'Tunjuk Bos (Acak): 1 manajer -1 KPI & tarik +1 Kelalaian.', { bossRngKpi: -1, bossRngDrawKel: 1, bossRngCount: 1 }, 'Dokumen'),
    mkSit('sit_33', 'Inspeksi HRD Soal Etika', 'Tunjuk Bos (Acak): 2 manajer -1 KPI.', { bossRngKpi: -1, bossRngCount: 2 }, 'Dokumen'),
    mkSit('sit_34', 'Peralatan Operasional Rusak', '-1 Reputasi & Tunjuk Bos (Acak): 1 manajer -1 KPI.', { rep: -1, bossRngKpi: -1, bossRngCount: 1 }, 'Operasional'),
    mkSit('sit_35', 'Divisi Terpilih Jadi Kelinci Percobaan', 'Tunjuk Bos (Acak): 1 manajer -2 KPI.', { bossRngKpi: -2, bossRngCount: 1 }, 'Operasional'),
    mkSit('sit_36', 'Klaim Asuransi Ditolak', '-1 Reputasi & Tunjuk Bos (Acak): 1 manajer -1 KPI.', { rep: -1, bossRngKpi: -1, bossRngCount: 1 }, 'Keuangan'),
    mkSit('sit_37', 'Rotasi Mendadak Proyek Bermasalah', 'Tunjuk Bos (Acak): 1 manajer tarik +1 Kelalaian & -1 KPI.', { bossRngKpi: -1, bossRngDrawKel: 1, bossRngCount: 1 }, 'Operasional'),
    mkSit('sit_38', 'Presentasi Dadakan Tanpa Slide', 'Tunjuk Bos (Acak): 1 manajer -2 KPI.', { bossRngKpi: -2, bossRngCount: 1 }, 'Dokumen'),
    mkSit('sit_39', 'Manajer Bintang Jadi Sasaran Iri', 'Manajer KPI tertinggi -2 KPI.', { highestKpi: -2 }, 'Politisi'),
    mkSit('sit_40', 'Sorotan Rapor Merah HRD', 'Manajer KPI terendah -1 KPI & -1 Reputasi.', { lowestKpi: -1, rep: -1 }, 'Dokumen'),

    // --- 10 Angin Segar / Peluang Langka ---
    mkSit('sit_41', 'Menang Tender Besar!', '+2 Reputasi & semua manajer dapat +1 Bonus.', { rep: 2, allBonus: 1 }, 'Keuangan'),
    mkSit('sit_42', 'Kampanye Kantor Viral Positif', '+2 Reputasi & semua manajer +1 KPI.', { rep: 2, allKpi: 1 }, 'Politisi'),
    mkSit('sit_43', 'Investor Puas Laporan Triwulan', '+2 Reputasi & Manajer KPI tertinggi +1 Bonus.', { rep: 2, highestBonus: 1 }, 'Dokumen'),
    mkSit('sit_44', 'Penghargaan Industri Terbaik', '+3 Reputasi Perusahaan.', { rep: 3 }, 'Operasional'),
    mkSit('sit_45', 'Klien Lama Perpanjang Kontrak', '+2 Reputasi & semua manajer +1 Bonus.', { rep: 2, allBonus: 1 }, 'Politisi'),
    mkSit('sit_46', 'Kompetitor Utama Tersandung Skandal', '+2 Reputasi & semua manajer +1 KPI.', { rep: 2, allKpi: 1 }, 'Politisi'),
    mkSit('sit_47', 'Insentif Pemerintah Turun', '+1 Reputasi & semua manajer +1 Bonus.', { rep: 1, allBonus: 1 }, 'Keuangan'),
    mkSit('sit_48', 'Outing Kantor Tingkatkan Morale', '+1 Reputasi & semua manajer +1 KPI.', { rep: 1, allKpi: 1 }, 'Politisi'),
    mkSit('sit_49', 'Rapat Direksi Dibatalkan!', 'Semua manajer +1 KPI (hari tenang langka).', { allKpi: 1 }, 'Dokumen'),
    mkSit('sit_50', 'Liputan Positif Media Nasional', '+2 Reputasi Perusahaan.', { rep: 2 }, 'Politisi')
  ];

  const CUSTOM_STORAGE_KEY = 'boedak_custom_cards_v1';

  const NAME_PARTS = {
    kinerja: {
      Dokumen: {
        prefixes: ['Audit', 'SOP', 'Notulen', 'Arsip', 'Laporan', 'Proposal', 'Dokumentasi', 'Verifikasi'],
        topics: ['Kepatuhan ISO', 'Direksi Presisi', 'Kontrak Vendor', 'Digital Terpadu', 'Rapat Tanpa Cacat', 'Pajak Bersih', 'Revisi Kilat', 'Data Backup']
      },
      Politisi: {
        prefixes: ['Lobi', 'Presentasi', 'Koordinasi', 'Kolaborasi', 'Diplomasi', 'Negosiasi', 'Sinergi', 'Pitching'],
        topics: ['Lintas Divisi', 'Klien VIP', 'Direksi Utama', 'Stakeholder Kunci', 'Komisaris', 'Tim Strategis', 'Mitra Baru', 'RUPS Mulus']
      },
      Operasional: {
        prefixes: ['Eksekusi', 'Optimasi', 'Perbaikan', 'Peluncuran', 'Automasi', 'Pengiriman', 'Stabilisasi', 'Maintenance'],
        topics: ['Zero Downtime', 'Target H-3', 'Alur Produksi', 'Layanan 24/7', 'Sistem ERP', 'Logistik Kilat', 'KPI Lapangan', 'SLA 100%']
      },
      Keuangan: {
        prefixes: ['Efisiensi', 'Penghematan', 'Optimalisasi', 'Pencairan', 'Margin', 'Restrukturisasi', 'Cashflow', 'Closing'],
        topics: ['Budget Q4', 'Biaya Vendor', 'Dividen Positif', 'Piutang Macet', 'Dana Taktis', 'Tender Besar', 'Profit Bersih', 'ROI Maksimal']
      }
    },
    kelalaian: {
      Dokumen: {
        prefixes: ['Lupa', 'Salah', 'Hilang', 'Bocor', 'Terlambat', 'Typo Fatal', 'File Corrupt', 'Duplikat'],
        topics: ['Lampiran Kontrak', 'Tanda Tangan Bos', 'Arsip Audit', 'Draft Proposal', 'Notulen Direksi', 'Slide Presentasi', 'Dokumen Legal', 'Data Pelanggan']
      },
      Politisi: {
        prefixes: ['Miskomunikasi', 'Salah CC', 'Gosip Panas', 'Beda Narasi', 'Janji Kosong', 'Konflik', 'Salah Kirim', 'Blunder'],
        topics: ['Grup WA Kantor', 'Email Direksi', 'Klien Utama', 'Rapat Komisaris', 'Antar Divisi', 'Partner Strategis', 'Pernyataan Media', 'Lobbying Gagal']
      },
      Operasional: {
        prefixes: ['Server Down', 'Salah Kirim', 'Telat Produksi', 'Stok Kosong', 'Error Sistem', 'Gagal Uji', 'Alat Rusak', 'Deadline Jebol'],
        topics: ['Saat Jam Sibuk', 'Orderan VIP', 'Cabang Utama', 'Jelang Launching', 'Migrasi Database', 'Gudang Pusat', 'Shift Malam', 'SLA Nasional']
      },
      Keuangan: {
        prefixes: ['Salah Input', 'Budget Jebol', 'Faktur Telat', 'Kwitansi Hilang', 'Overbudget', 'Transfer Nyasar', 'Denda Pajak', 'Selisih Kas'],
        topics: ['Nol di Invoice', 'Perjalanan Dinas', 'Proyek Triwulan', 'Vendor Utama', 'Reimburse Tim', 'Laporan Laba Rugi', 'Tagihan Klien', 'Anggaran Operasional']
      }
    },
    sikap: {
      Dokumen: {
        prefixes: ['Buka Arsip', 'Lempar Revisi', 'Tunjukkan Bukti', 'Minta Tanda Tangan', 'Kirim Memo', 'Audit Balik', 'Maaf, Pak!'],
        topics: ['Sesuai SOP', 'Bukan Ranah Saya', 'Cek Lampiran B', 'Jejak Email Lama', 'Data Tidak Valid', 'Dokumen Belum ACC', 'Notulen Minggu Lalu']
      },
      Politisi: {
        prefixes: ['Cari Muka', 'CC Bos Besar', 'Giring Opini', 'Alihkan Isu', 'Puji Direksi', 'Sikut Halus', 'Maaf, Pak!'],
        topics: ['Di Depan RUPS', 'Bukan Salah Tim Saya', 'Ceritanya Beda', 'Koordinasi Sepihak', 'Klaim Kredit Proyek', 'Bisik ke Komisaris', 'Rapat Tertutup']
      },
      Operasional: {
        prefixes: ['Lembur Paksa', 'Tarik Tim', 'Kerja Cepat', 'Backup Darurat', 'Alihkan Beban', 'Sidak Lapangan', 'Maaf, Pak!'],
        topics: ['Tutup Kebocoran', 'Kejar Tayang', 'Tanggung Jawab Bersama', 'Overtime Akhir Pekan', 'Tim Sebelah Kosong', 'Progres Belum Jalan', 'Mitigasi Krisis']
      },
      Keuangan: {
        prefixes: ['Bekukan Budget', 'Potong Anggaran', 'Dana Taktis', 'Nego Vendor', 'Tahan Pencairan', 'Audit Nota', 'Maaf, Pak!'],
        topics: ['Demi Efisiensi', 'Reimburse Ditunda', 'Cairkan Insentif', 'Salah Pos Biaya', 'Anggaran Melebihi Pagu', 'Barter Bonus', 'Saving Darurat']
      }
    },
    situasi: {
      Dokumen: {
        prefixes: ['Audit Mendadak', 'Sidak ISO', 'Bocornya', 'Regulasi Baru', 'Tuntutan', 'Penghargaan'],
        topics: ['Kepatuhan Nasional', 'Dokumen Rahasia', 'Standar Industri', 'Pemerintah Pusat', 'Arsip Digital', 'Legalitas Perusahaan']
      },
      Politisi: {
        prefixes: ['Viral di Medsos', 'Gosip Panas', 'Kunjungan', 'Pergantian', 'Konflik', 'Liputan Positif'],
        topics: ['Komisaris Utama', 'Pemegang Saham', 'Mantan Karyawan', 'Media Nasional', 'Klien Strategis', 'Rapat Direksi']
      },
      Operasional: {
        prefixes: ['Gangguan Total', 'Deadline Maju', 'Recall Produk', 'Peluncuran Sukses', 'Outage', 'Lonjakan Order'],
        topics: ['Sistem ERP', 'Pabrik Pusat', 'Layanan Nasional', 'Aplikasi Utama', 'Jaringan Kantor', 'Gudang Logistik']
      },
      Keuangan: {
        prefixes: ['Krisis Kas', 'Menang Tender', 'Investor', 'Pemotongan', 'Insentif', 'Kompetitor'],
        topics: ['Pendanaan Seri B', 'Banting Harga 50%', 'Anggaran Lembur', 'Dividen Akhir Tahun', 'Pajak Korporasi', 'Kontrak Multi-Tahun']
      }
    }
  };

  function generateCardName(category, tag) {
    const catPool = NAME_PARTS[category] || NAME_PARTS.kinerja;
    const pool = catPool[tag] || catPool.Dokumen;
    const p = pool.prefixes[Math.floor(Math.random() * pool.prefixes.length)];
    const t = pool.topics[Math.floor(Math.random() * pool.topics.length)];
    return `${p} ${t}`;
  }

  function getDeckArrayForCategory(category) {
    if (category === 'kinerja') return KINERJA_TEMPLATES;
    if (category === 'kelalaian') return KELALAIAN_TEMPLATES;
    if (category === 'sikap') return SIKAP_TEMPLATES;
    if (category === 'situasi') return SITUASI_TEMPLATES;
    return null;
  }

  function readCustomCardsFromStorage() {
    try {
      const raw = window.localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeCustomCardsToStorage(list) {
    try {
      window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(list));
    } catch (_) {
      // Ignore storage quota / private mode failures
    }
  }

  function saveCustomCard(card) {
    const targetArr = getDeckArrayForCategory(card.category);
    if (!targetArr) return false;
    const clean = Object.assign({}, card, { isCustom: true });
    // Remove from any deck if category changed during edit
    for (const arr of [KINERJA_TEMPLATES, KELALAIAN_TEMPLATES, SIKAP_TEMPLATES, SITUASI_TEMPLATES]) {
      const idx = arr.findIndex((c) => c.id === clean.id);
      if (idx !== -1) arr.splice(idx, 1);
    }
    targetArr.unshift(clean);

    const saved = readCustomCardsFromStorage().filter((c) => c.id !== clean.id);
    saved.unshift(clean);
    writeCustomCardsToStorage(saved);
    return true;
  }

  function deleteCustomCard(cardId) {
    for (const arr of [KINERJA_TEMPLATES, KELALAIAN_TEMPLATES, SIKAP_TEMPLATES, SITUASI_TEMPLATES]) {
      const idx = arr.findIndex((c) => c.id === cardId && c.isCustom);
      if (idx !== -1) arr.splice(idx, 1);
    }
    const saved = readCustomCardsFromStorage().filter((c) => c.id !== cardId);
    writeCustomCardsToStorage(saved);
  }

  // Hydrate saved custom cards into the live decks on boot
  (function hydrateCustomCards() {
    const saved = readCustomCardsFromStorage();
    for (let i = saved.length - 1; i >= 0; i--) {
      const c = saved[i];
      const arr = getDeckArrayForCategory(c.category);
      if (arr && !arr.some((x) => x.id === c.id)) {
        arr.unshift(Object.assign({}, c, { isCustom: true }));
      }
    }
  })();

  function expandDeck(templates) {
    const out = [];
    let uid = 1;
    for (const tpl of templates) {
      const count = tpl.copies || 1;
      for (let i = 0; i < count; i++) {
        out.push(Object.assign({}, tpl, { uid: `${tpl.id}_${uid++}` }));
      }
    }
    return out;
  }

  return {
    QUARTER_RULES,
    FIRED_SCALING,
    D6_FACES,
    WORKLOAD_DIE,
    MEMO_TRIWULAN,
    STICKY_NOTES,
    HIDDEN_AGENDAS,
    INDUSTRI_CARDS,
    CEO_CARDS,
    DEPARTEMEN_CARDS,
    KINERJA_TEMPLATES,
    KELALAIAN_TEMPLATES,
    SIKAP_TEMPLATES,
    SITUASI_TEMPLATES,
    generateCardName,
    saveCustomCard,
    deleteCustomCard,
    expandDeck
  };
})();
