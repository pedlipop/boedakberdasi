// Boedak Berdasi — Core Game & Monte Carlo Simulation Engine
// Supports both Interactive Step-by-Step Tabletop Mode and High-Speed Batch Simulation.

window.BoedakEngine = (function () {
  const Data = window.BoedakData;

  const DEFAULT_CONFIG = {
    playerCount: 6,
    humanSeats: [0], // indices of human-controlled players in Interactive Mode (empty = all AI)
    turnsPerQuarter: [6, 5, 4, 3], // 18 turns baseline
    startingCompanyRep: 15,
    startingPlayerKpi: 10,
    paydayGivesRep: true,
    redRepPenalty: -2,
    enableIndustri: false,
    industriId: 'ind_none',
    enableCeo: false,
    ceoId: 'ceo_none',
    enableDepartemen: false,
    threePlayerSp3: true,
    etiquetteSlipChance: 0.08, // 8% chance AI forgets "Bapak"/"Terima kasih"
    difficulty: 'tegang', // 'santai' | 'tegang' | 'brutal'
    enableSp3: true, // Surat Peringatan (SP3) first-strike grace before Fired
    enableTagSynergy: true, // 4-Tag Synergy (Combo, Tutup Lubang, Skandal)
    blindKelalaian: true, // Kelalaian cards in hand are FACE DOWN
    enableMemoTriwulan: true, // Random Quarterly Buff & Debuff tied to 4 Tags
    enableHiddenAgendas: true, // Secret per-manager Hidden Agenda mission
    enableStickyNotes: true, // 4 Tag-based Sticky Notes & "Maaf, Pak!" Interrupts
    simpleMode: false, // Mode Simpel: Situasi Tag Fokus + Dadu Beban Kerja (2-4 kartu)
    evalEndsAsWin: false, // false = Evaluasi is Partial/Restrukturisasi, true = counts as Group Win
    secPerPresentation: 45
  };

  const MANAGER_NAMES = [
    'Pak Budi',
    'Pak Andi',
    'Pak Reza',
    'Pak Dimas',
    'Pak Fajar',
    'Pak Hendra'
  ];

  const AI_PERSONAS = ['Balanced', 'Coop', 'Licik', 'Agresif', 'Opportunis', 'Defensif'];

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function makeRng(seed) {
    if (seed == null) return Math.random;
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getCompanyZone(rep) {
    if (rep >= 16) return 'Sangat Baik';
    if (rep >= 11) return 'Stabil';
    if (rep >= 6) return 'Evaluasi';
    return 'Krisis';
  }

  function getKpiZone(kpi) {
    if (kpi <= 0) return 'Fired';
    if (kpi <= 5) return 'Kritis';
    if (kpi <= 10) return 'Pengawasan';
    return 'Aman';
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function createGame(userConfig, seed) {
    const config = Object.assign({}, DEFAULT_CONFIG, userConfig || {});
    const rng = makeRng(seed);

    // Select Industri & CEO
    let industri = Data.INDUSTRI_CARDS[0];
    if (config.enableIndustri) {
      if (config.industriId && config.industriId !== 'random' && config.industriId !== 'ind_none') {
        industri = Data.INDUSTRI_CARDS.find((c) => c.id === config.industriId) || Data.INDUSTRI_CARDS[1];
      } else {
        const pool = Data.INDUSTRI_CARDS.slice(1);
        industri = pool[Math.floor(rng() * pool.length)];
      }
    }

    let ceoDeck = shuffle(Data.CEO_CARDS.slice(1), rng);
    let ceo = Data.CEO_CARDS[0];
    if (config.enableCeo) {
      if (config.ceoId && config.ceoId !== 'random' && config.ceoId !== 'ceo_none') {
        ceo = Data.CEO_CARDS.find((c) => c.id === config.ceoId) || ceoDeck.pop();
        ceoDeck = ceoDeck.filter((c) => c.id !== ceo.id);
      } else {
        ceo = ceoDeck.pop();
      }
    }

    const deptPool = shuffle(Data.DEPARTEMEN_CARDS, rng);
    const memoDeck = shuffle(Data.MEMO_TRIWULAN || [], rng);
    const activeMemo = config.enableMemoTriwulan && memoDeck.length > 0 ? memoDeck.pop() : null;

    // Build decks
    const decks = {
      kinerja: shuffle(Data.expandDeck(Data.KINERJA_TEMPLATES), rng),
      kelalaian: shuffle(Data.expandDeck(Data.KELALAIAN_TEMPLATES), rng),
      sikap: shuffle(Data.expandDeck(Data.SIKAP_TEMPLATES), rng),
      situasi: shuffle(Data.expandDeck(Data.SITUASI_TEMPLATES), rng)
    };
    const discards = { kinerja: [], kelalaian: [], sikap: [], situasi: [] };

    const startRep = clamp(
      config.startingCompanyRep + (industri.modifiers.startRepDelta || 0),
      3,
      20
    );

    const players = [];
    for (let i = 0; i < config.playerCount; i++) {
      players.push({
        id: i,
        name: MANAGER_NAMES[i] || `Pak Manajer ${i + 1}`,
        isHuman: Array.isArray(config.humanSeats) && config.humanSeats.includes(i),
        persona: AI_PERSONAS[i % AI_PERSONAS.length],
        department: config.enableDepartemen ? deptPool[i % deptPool.length] : null,
        agenda: null,
        okrClaimed: false,
        okrsCompletedTotal: 0,
        qStats: {
          tagsPlayed: { Dokumen: 0, Politisi: 0, Operasional: 0, Keuangan: 0 },
          interrupts: 0,
          stickiesPeeled: 0,
          firstPresented: 0
        },
        tagsPlayed: { Dokumen: 0, Politisi: 0, Operasional: 0, Keuangan: 0 },
        interruptsTriggered: 0,
        bribeSucceeded: false,
        stickyNotes: [], // active sticky note IDs ('revisi', 'diincer', 'lembur', 'beku_budget')
        kpi: config.startingPlayerKpi,
        bonus: 1 + (industri.modifiers.extraStartBonus || 0), // Q1 start bonus +1
        fired: false,
        firedQuarter: null,
        hasSp3: false,
        sp3Count: 0,
        hand: { kinerja: [], kelalaian: [], sikap: [] },
        table: [], // cards played this turn
        lastSynergies: [], // synergies triggered on last presentation
        ntCards: [], // active 90°-rotated Next Turn cards waiting to trigger
        forcedKelNextTurn: 0, // from Sogok Boss backfire or Etiquette penalty
        mustPlayForcedKel: false,
        deptUsedThisQuarter: false,
        itDokumenBonusThisTurn: false,
        presentedThisTurn: false,
        shieldBuffer: 0,
        etiquetteSlips: 0
      });
    }

    const totalTurns = config.turnsPerQuarter.reduce((a, b) => a + b, 0);

    const state = {
      config,
      rng,
      industri,
      ceo,
      ceoDeck,
      memoDeck,
      activeMemo,
      project: null, // Shared Proyek Triwulan: { name, tag, target, progress, contributors }
      decks,
      discards,
      players,
      companyRep: startRep,
      quarter: 1,
      turnInQuarter: 1,
      globalTurn: 1,
      totalTurns,
      phase: 'kabar_pimpinan', // 'kabar_pimpinan' | 'rapat_select' | 'rapat_report' | 'turn_end' | 'game_over'
      lastDice: null,
      activeSituations: [],
      workloadCount: null, // Mode Simpel: Dadu Beban Kerja result (2-4 cards)
      situationFocusTag: null, // Mode Simpel: Active Situasi #Tag demand
      sunnyDayActive: false,
      presentationQueue: [],
      currentPresenterId: null,
      forcedFirstNextTurn: null,
      presentationsDoneCount: 0,
      firedCount: 0,
      lastReveal: null,
      lastPlayedTable: null,
      pendingInterrupt: null, // { interrupterId, targetId, card, matchedTag }
      stats: {
        paydays: 0,
        corporateCrises: 0,
        sp3Issued: 0,
        tagCombos: 0,
        coverUps: 0,
        scandals: 0,
        interrupts: 0,
        stickiesApplied: 0,
        agendasCompleted: 0,
        contradictions: 0,
        projectsSucceeded: 0,
        projectsFailed: 0,
        focusMatches: 0,
        focusChecks: 0,
        bribeAttempts: 0,
        bribeSuccess: 0,
        bribeBackfire: 0,
        etiquettePenalties: 0,
        totalPresentations: 0,
        firedByQuarter: { 1: 0, 2: 0, 3: 0, 4: 0 },
        repTrajectory: [],
        avgKpiTrajectory: [],
        survivorsTrajectory: []
      },
      log: [],
      outcome: null
    };

    // Deal initial Q1 hands, Q1 Secret OKRs, & Q1 Shared Project
    for (const p of state.players) {
      replenishHand(state, p);
    }
    dealQuarterlyOkrs(state);
    initQuarterlyProject(state);

    addLog(
      state,
      'system',
      `Permainan dimulai! ${config.playerCount} Manajer, ${totalTurns} Turn (${config.turnsPerQuarter.join('/')}). Reputasi Awal: ${state.companyRep} (${getCompanyZone(state.companyRep)}).`
    );
    if (config.enableIndustri) addLog(state, 'system', `Industri: ${industri.name} — ${industri.effectText}`);
    if (config.enableCeo) addLog(state, 'system', `CEO Aktif: ${ceo.name} — ${ceo.effectText}`);
    if (activeMemo) addLog(state, 'quarter', `📋 Memo Q1: ${activeMemo.name} — Buff: ${activeMemo.buffText} | Debuff: ${activeMemo.debuffText}`);

    return state;
  }

  function addLog(state, type, msg) {
    if (state.config._headless) return;
    state.log.unshift({
      turn: `Q${state.quarter}-T${state.turnInQuarter}`,
      type,
      msg
    });
    if (state.log.length > 160) state.log.pop();
  }

  function getQuarterRule(state) {
    const base = Data.QUARTER_RULES[state.quarter - 1];
    return Object.assign({}, base, {
      turns: state.config.turnsPerQuarter[state.quarter - 1]
    });
  }

  function getFiredScaling(state) {
    const capped = Math.min(3, state.firedCount);
    return Data.FIRED_SCALING[capped][state.quarter];
  }

  function drawCard(state, deckName) {
    const deck = state.decks[deckName];
    const discard = state.discards[deckName];
    if (deck.length === 0) {
      if (discard.length > 0) {
        const reshuffled = shuffle(discard, state.rng);
        deck.push(...reshuffled);
        discard.length = 0;
      } else {
        // Fallback regenerate
        const map = {
          kinerja: Data.KINERJA_TEMPLATES,
          kelalaian: Data.KELALAIAN_TEMPLATES,
          sikap: Data.SIKAP_TEMPLATES,
          situasi: Data.SITUASI_TEMPLATES
        };
        deck.push(...shuffle(Data.expandDeck(map[deckName]), state.rng));
      }
    }
    return deck.pop();
  }

  function discardCard(state, card) {
    if (!card || !state.discards[card.category]) return;
    state.discards[card.category].push(card);
  }

  function getAlivePlayers(state) {
    return state.players.filter((p) => !p.fired);
  }

  function replenishHand(state, player) {
    if (player.fired) return;
    const qr = getQuarterRule(state);
    const fs = getFiredScaling(state);

    const minKin = qr.handBounds.kinerja[0];
    const maxKin = qr.handBounds.kinerja[1];
    const minKel = qr.handBounds.kelalaian[0] + (fs.extraKelOnHand || 0);
    const maxKel = qr.handBounds.kelalaian[1] + (fs.extraKelOnHand || 0);
    const minSik = qr.handBounds.sikap[0];
    const maxSik = qr.handBounds.sikap[1];

    // Ensure minimum Kelalaian first (keeps pressure authentic)
    while (player.hand.kelalaian.length < minKel) {
      player.hand.kelalaian.push(drawCard(state, 'kelalaian'));
    }
    while (player.hand.sikap.length < minSik) {
      player.hand.sikap.push(drawCard(state, 'sikap'));
    }
    while (player.hand.kinerja.length < minKin) {
      player.hand.kinerja.push(drawCard(state, 'kinerja'));
    }

    // Fill up to total hand size respecting category caps
    let guard = 0;
    const targetTotal = qr.handTotal + (fs.extraKelOnHand || 0);
    while (getHandSize(player) < targetTotal && guard++ < 25) {
      const options = [];
      if (player.hand.kinerja.length < maxKin) options.push('kinerja', 'kinerja'); // slight bias to keep Kinerja playable
      if (player.hand.kelalaian.length < maxKel) options.push('kelalaian');
      if (player.hand.sikap.length < maxSik) options.push('sikap');
      if (options.length === 0) break;
      const pick = options[Math.floor(state.rng() * options.length)];
      player.hand[pick].push(drawCard(state, pick));
    }

    // Apply forced Kelalaian from previous Sogok Boss backfire or etiquette penalty
    if (player.forcedKelNextTurn > 0) {
      for (let i = 0; i < player.forcedKelNextTurn; i++) {
        player.hand.kelalaian.push(drawCard(state, 'kelalaian'));
      }
      addLog(state, 'penalty', `${player.name} menarik +${player.forcedKelNextTurn} Kelalaian sanksi di awal turn.`);
      player.forcedKelNextTurn = 0;
    }
  }

  function getHandSize(player) {
    return player.hand.kinerja.length + player.hand.kelalaian.length + player.hand.sikap.length;
  }

  function adjustKpi(state, player, delta, reason, options) {
    if (player.fired || delta === 0) return;
    const opts = options || {};

    if (delta < 0 && state.sunnyDayActive && !opts.bypassSunnyDay) {
      addLog(state, 'sunny', `SunnyDay melindungi ${player.name} dari ${delta} KPI (${reason}).`);
      return;
    }

    // Legal Department once-per-quarter negate
    if (
      delta < 0 &&
      opts.isTargetedNegative &&
      player.department &&
      player.department.trait === 'legal_ignore_once' &&
      !player.deptUsedThisQuarter
    ) {
      player.deptUsedThisQuarter = true;
      addLog(state, 'dept', `[Legal] ${player.name} mengabaikan efek negatif (${reason})!`);
      return;
    }

    // NT Shield buffer
    if (delta < 0 && player.shieldBuffer > 0) {
      const absorbed = Math.min(player.shieldBuffer, Math.abs(delta));
      player.shieldBuffer -= absorbed;
      delta += absorbed;
      addLog(state, 'nt', `[Tameng Kebijakan NT] ${player.name} menyerap ${absorbed} pengurangan KPI.`);
      if (delta === 0) return;
    }

    const prev = player.kpi;
    player.kpi = clamp(player.kpi + delta, 0, 15);
    if (player.kpi !== prev) {
      addLog(state, delta > 0 ? 'gain' : 'loss', `${player.name} KPI ${delta > 0 ? '+' : ''}${delta} (${prev} → ${player.kpi}) [${reason}]`);
    }

    if (player.kpi <= 0) {
      handlePlayerZeroKpi(state, player, reason);
    }
  }

  function handlePlayerZeroKpi(state, player, reason) {
    if (player.fired) return;
    // Special 3-player repeated SP3 in Q1-Q2
    if (state.config.playerCount === 3 && state.config.threePlayerSp3 && state.quarter <= 2) {
      player.kpi = 5;
      player.bonus = 0;
      player.hasSp3 = true;
      player.sp3Count += 1;
      state.stats.sp3Issued += 1;
      addLog(state, 'sp3', `⚠️ [3P SP3/Demosi] ${player.name} menyentuh KPI 0 di Q${state.quarter}! KPI → 5, Bonus → 0, Reputasi -2.`);
      adjustRep(state, -2, `SP3 ${player.name}`);
      return;
    }
    // Universal Surat Peringatan (SP3) First-Strike Protection (DISABLED in Q4 RUPS Climax!)
    if (state.config.enableSp3 && !player.hasSp3 && state.quarter < 4) {
      player.hasSp3 = true;
      player.sp3Count += 1;
      player.kpi = 4;
      player.bonus = 0;
      state.stats.sp3Issued += 1;
      addLog(
        state,
        'sp3',
        `⚠️ SURAT PERINGATAN (SP3)! ${player.name} menyentuh KPI 0 (${reason}) — belum dipecat! KPI → 4 (Kritis), semua Bonus hangus, Reputasi -1. Kesalahan berikutnya = FIRED!`
      );
      adjustRep(state, -1, `Surat Peringatan SP3 (${player.name})`);
      return;
    }
    firePlayer(state, player, `KPI menyentuh 0 (${reason})${state.quarter === 4 ? ' [Mode RUPS Q4: Tanpa SP3]' : ''}`);
  }

  function firePlayer(state, player, reason) {
    if (player.fired) return;
    player.fired = true;
    player.kpi = 0;
    player.firedQuarter = state.quarter;
    state.firedCount += 1;
    state.stats.firedByQuarter[state.quarter] = (state.stats.firedByQuarter[state.quarter] || 0) + 1;
    addLog(state, 'fired', `🔥 FIRED! ${player.name} dipecat di Q${state.quarter} (${reason}). Total dipecat: ${state.firedCount}.`);

    // HR Department passive trait: +1 Bonus when anyone is fired
    for (const p of getAlivePlayers(state)) {
      if (p.department && p.department.trait === 'hr_bonus_on_fired') {
        p.bonus += 1;
        addLog(state, 'dept', `[HR] ${p.name} mendapat +1 Bonus dari proses PHK.`);
      }
    }

    // Check if everyone is fired
    if (getAlivePlayers(state).length === 0) {
      finishGame(state, 'Semua manajer telah dipecat!');
    }
  }

  function adjustRep(state, delta, reason) {
    if (state.phase === 'game_over' || delta === 0) return;
    const prev = state.companyRep;
    state.companyRep = clamp(state.companyRep + delta, 0, 20);
    addLog(
      state,
      delta > 0 ? 'rep_gain' : 'rep_loss',
      `Reputasi Perusahaan ${delta > 0 ? '+' : ''}${delta} (${prev} → ${state.companyRep} | ${getCompanyZone(state.companyRep)}) [${reason}]`
    );

    if (state.companyRep < 3) {
      triggerCorporateCrisis(state);
    }
  }

  function triggerCorporateCrisis(state) {
    if (state.phase === 'game_over') return;
    state.stats.corporateCrises += 1;
    addLog(state, 'crisis', `🚨 CORPORATE CRISIS! Reputasi < 3! Turn saat ini dihentikan untuk Rolling Pimpinan & Layoff Massal.`);

    // Rolling Pimpinan (swap CEO if enabled)
    if (state.config.enableCeo) {
      if (state.ceoDeck.length === 0) {
        state.ceoDeck = shuffle(Data.CEO_CARDS.slice(1).filter((c) => c.id !== state.ceo.id), state.rng);
      }
      const nextCeo = state.ceoDeck.pop();
      if (nextCeo) {
        state.ceo = nextCeo;
        addLog(state, 'crisis', `Rolling Pimpinan! CEO baru: ${state.ceo.name} — ${state.ceo.effectText}`);
      }
    }

    // Mass Layoff by Quarter
    const qr = getQuarterRule(state);
    const alive = getAlivePlayers(state);
    if (qr.crisisKpiCutoff === 'lowest') {
      if (alive.length > 0) {
        const minKpi = Math.min(...alive.map((p) => p.kpi));
        let candidates = alive.filter((p) => p.kpi === minKpi);
        if (candidates.length > 1) {
          const minBonus = Math.min(...candidates.map((p) => p.bonus));
          candidates = candidates.filter((p) => p.bonus === minBonus);
        }
        const victim = candidates[Math.floor(state.rng() * candidates.length)];
        firePlayer(state, victim, 'Corporate Crisis Q4 (KPI Terendah)');
      }
    } else {
      const victims = alive.filter((p) => p.kpi <= qr.crisisKpiCutoff);
      if (victims.length === 0) {
        addLog(state, 'crisis', `Tidak ada manajer dengan KPI ≤ ${qr.crisisKpiCutoff}. Semua lolos dari Layoff Massal!`);
      } else {
        for (const v of victims) {
          // In Q1 (Masa Percobaan), SP3 shields a manager once against Corporate Crisis instead of instant elimination!
          if (state.quarter === 1 && state.config.enableSp3 && !v.hasSp3) {
            v.hasSp3 = true;
            v.sp3Count += 1;
            v.kpi = 4;
            v.bonus = 0;
            state.stats.sp3Issued += 1;
            addLog(state, 'sp3', `⚠️ [SP3 Krisis Q1] ${v.name} lolos dari Layoff Q1 dengan Surat Peringatan (KPI → 4, Bonus → 0)!`);
          } else {
            firePlayer(state, v, `Corporate Crisis Q${state.quarter} (KPI ≤ ${qr.crisisKpiCutoff})`);
          }
        }
      }
    }

    if (state.phase === 'game_over') return;

    // Reset Company Reputation to 7 (Evaluasi) — investor relief after restructuring
    state.companyRep = 7;
    addLog(state, 'crisis', `Reputasi Perusahaan di-reset ke 7 (Evaluasi). Permainan berlanjut dengan ${getAlivePlayers(state).length} manajer.`);

    // Halt current turn immediately and jump to turn end
    state.presentationQueue = [];
    state.currentPresenterId = null;
    state.phase = 'turn_end';
  }

  function resolvePayday(state) {
    state.stats.paydays += 1;
    const fs = getFiredScaling(state);
    const ceoPenalty = state.ceo.modifiers.paydayBonusPenalty || 0;
    const indExtraSikap = state.industri.modifiers.paydayExtraSikap || 0;

    addLog(state, 'payday', `💰 PAYDAY! (Tidak dihitung sebagai turn). Pencairan Bonus & Kartu Sikap berdasarkan KPI:`);

    if (state.config.paydayGivesRep) {
      adjustRep(state, 1, 'Payday Morale');
    }

    for (const p of getAlivePlayers(state)) {
      let bonusGain = 1;
      let sikapDraw = 0;
      if (p.kpi >= 13) {
        bonusGain = 2;
        sikapDraw = 1;
      } else if (p.kpi >= 10) {
        bonusGain = 1;
        sikapDraw = 1;
      }
      bonusGain = Math.max(0, bonusGain + fs.bonusDelta - ceoPenalty);
      if (p.department && p.department.trait === 'finance_discount' && p.kpi >= 10) {
        bonusGain += 1;
      }
      sikapDraw += indExtraSikap;

      p.bonus += bonusGain;
      for (let i = 0; i < sikapDraw; i++) {
        p.hand.sikap.push(drawCard(state, 'sikap'));
      }
      addLog(state, 'payday', `• ${p.name} (KPI ${p.kpi}): +${bonusGain} Bonus${sikapDraw > 0 ? `, +${sikapDraw} Sikap` : ''}.`);
    }
  }

  // --- PHASE 1: KABAR PIMPINAN (Roll D6) ---
  function rollSituasiDice(state) {
    if (state.phase !== 'kabar_pimpinan') return null;
    const face = Data.D6_FACES[Math.floor(state.rng() * Data.D6_FACES.length)];
    state.lastDice = face;
    state.sunnyDayActive = face.isSunnyDay;
    state.activeSituations = [];
    state.lastPlayedTable = null;

    addLog(state, 'dice', `🎲 Dadu Situasi: [${face.name}] — ${face.desc}`);

    if (face.isPayday) {
      resolvePayday(state);
      // Payday does NOT count as a turn — stay in 'kabar_pimpinan' to roll again!
      return face;
    }

    if (face.id === 'red_crisis') {
      const repLoss = state.config.redRepPenalty - (state.industri.modifiers.redExtraRepLoss || 0);
      for (const p of getAlivePlayers(state)) {
        adjustKpi(state, p, face.kpiDelta, 'Dadu Merah');
      }
      adjustRep(state, repLoss, 'Dadu Merah');
      if (state.phase === 'game_over' || state.phase === 'turn_end') return face;
    }

    // CEO Target Brutal on 2-situation turns
    if (face.situations === 2 && state.ceo.modifiers.doubleSitCrunchKpi) {
      for (const p of getAlivePlayers(state)) {
        if (p.kpi <= 10) adjustKpi(state, p, state.ceo.modifiers.doubleSitCrunchKpi, state.ceo.name);
      }
    }

    // Draw & resolve Situasi cards
    for (let i = 0; i < face.situations; i++) {
      if (state.phase === 'game_over' || state.phase === 'turn_end') break;
      const sit = drawCard(state, 'situasi');
      state.activeSituations.push(sit);
      applySituasiCard(state, sit);
      discardCard(state, sit);
    }

    if (state.phase === 'game_over' || state.phase === 'turn_end') return face;

    // MODE SIMPEL: Roll Bounded Workload Die (how many cards to play) + set Situasi Focus #Tag!
    if (state.config.simpleMode) {
      const dieFaces = state.quarter >= 3 ? Data.WORKLOAD_DIE.late : Data.WORKLOAD_DIE.early;
      state.workloadCount = dieFaces[Math.floor(state.rng() * dieFaces.length)];
      state.situationFocusTag = (state.activeSituations[0] && state.activeSituations[0].tag) || 'Operasional';
      addLog(
        state,
        'dice',
        `⚡ [MODE SIMPEL] Dadu Beban Kerja: ${state.workloadCount} Kartu · Fokus Situasi: #${state.situationFocusTag}! (Main #${state.situationFocusTag} → +1 KPI; tanpa Tag & tanpa Sikap → -1 KPI)`
      );
    } else {
      state.workloadCount = null;
      state.situationFocusTag = null;
    }

    // Activate any NT shields for start of turn & reset per-turn flags
    for (const p of getAlivePlayers(state)) {
      p.presentedThisTurn = false;
      p.itDokumenBonusThisTurn = false;
      p.table = [];
      // Resolve passive NT cards that trigger at start of turn (like Tameng Kebijakan)
      const remainingNt = [];
      for (const nt of p.ntCards) {
        if (nt.effect && nt.effect.type === 'nt_shield_self') {
          p.shieldBuffer += nt.effect.shieldAmount;
          addLog(state, 'nt', `[NT 90° Aktif] ${p.name} mengaktifkan ${nt.name} (+${nt.effect.shieldAmount} pelindung KPI).`);
          discardCard(state, nt);
        } else {
          remainingNt.push(nt);
        }
      }
      p.ntCards = remainingNt;
    }

    state.presentationQueue = getAlivePlayers(state).map((p) => p.id);
    state.presentationsDoneCount = 0;
    state.phase = 'rapat_select';
    return face;
  }

  function getHighestKpiPlayer(state, excludeId) {
    const alive = getAlivePlayers(state).filter((p) => p.id !== excludeId);
    if (alive.length === 0) return null;
    const maxKpi = Math.max(...alive.map((p) => p.kpi));
    const tied = alive.filter((p) => p.kpi === maxKpi);
    return tied[Math.floor(state.rng() * tied.length)];
  }

  function getLowestKpiPlayer(state, excludeId) {
    const alive = getAlivePlayers(state).filter((p) => p.id !== excludeId);
    if (alive.length === 0) return null;
    const minKpi = Math.min(...alive.map((p) => p.kpi));
    const tied = alive.filter((p) => p.kpi === minKpi);
    return tied[Math.floor(state.rng() * tied.length)];
  }

  function pickBossRngTarget(state, excludeId) {
    let pool = getAlivePlayers(state).filter((p) => p.id !== excludeId);
    if (pool.length === 0) return null;

    // Sticky Note [DIINCER BOS] automatically locks Tunjuk Bos onto that manager & peels off!
    if (state.config.enableStickyNotes) {
      const marked = pool.find((p) => p.stickyNotes && p.stickyNotes.includes('diincer'));
      if (marked) {
        marked.stickyNotes = marked.stickyNotes.filter((s) => s !== 'diincer');
        addLog(state, 'sticky', `📌 [DIINCER BOS] ${marked.name} otomatis menjadi sasaran Tunjuk Bos (Sticky Note copot)!`);
        return marked;
      }
    }

    if (state.ceo.modifiers.highestKpiImmuneBossRng && pool.length > 1) {
      const maxKpi = Math.max(...pool.map((p) => p.kpi));
      const filtered = pool.filter((p) => p.kpi < maxKpi);
      if (filtered.length > 0) pool = filtered;
    }
    return pool[Math.floor(state.rng() * pool.length)];
  }

  function addStickyNote(state, targetPlayer, stickyId, sourceName) {
    if (!state.config.enableStickyNotes || !targetPlayer || targetPlayer.fired) return;
    if (!Data.STICKY_NOTES || !Data.STICKY_NOTES[stickyId]) return;
    if (!targetPlayer.stickyNotes.includes(stickyId)) {
      targetPlayer.stickyNotes.push(stickyId);
      state.stats.stickiesApplied += 1;
      const meta = Data.STICKY_NOTES[stickyId];
      addLog(state, 'sticky', `📌 Tempel Sticky Note [${meta.label}] ke ${targetPlayer.name} (${sourceName}) — copot dengan Kinerja #${meta.tag}!`);
    }
  }

  function applySituasiCard(state, sit) {
    const q = state.quarter;
    const isMildQ1 = q === 1;
    const isEscalated = q >= 3;
    addLog(
      state,
      'situasi',
      `📢 Situasi${isEscalated ? ' [ESKALASI Q' + q + ']' : ''}: ${sit.name} — ${sit.effectText}`
    );
    const a = sit.apply || {};

    let repHit = a.rep || 0;
    if (repHit < 0 && isMildQ1) {
      repHit = Math.max(-1, repHit);
    }
    if (repHit) adjustRep(state, repHit, sit.name);
    if (state.phase === 'game_over' || state.phase === 'turn_end') return;

    if (a.condRepBelow && state.companyRep <= a.condRepBelow && a.extraRep) {
      adjustRep(state, a.extraRep, `${sit.name} (Bonus Risiko)`);
    }
    if (state.phase === 'game_over' || state.phase === 'turn_end') return;

    let allKpiHit = a.allKpi || 0;
    if (allKpiHit < 0) {
      if (isMildQ1) allKpiHit = Math.max(-1, allKpiHit);
      else if (q === 4) allKpiHit -= 1;
    }
    if (allKpiHit) {
      for (const p of getAlivePlayers(state)) {
        adjustKpi(state, p, allKpiHit, sit.name);
      }
    }
    if (a.allBonus) {
      for (const p of getAlivePlayers(state)) {
        p.bonus += a.allBonus;
      }
    }
    if (a.warnKritisKpi) {
      const wk = isEscalated ? a.warnKritisKpi - 1 : a.warnKritisKpi;
      for (const p of getAlivePlayers(state)) {
        if (p.kpi <= 10) adjustKpi(state, p, wk, sit.name);
      }
    }
    if (a.lowestKpi) {
      const low = getLowestKpiPlayer(state, null);
      const lk = isEscalated ? a.lowestKpi - 1 : a.lowestKpi;
      if (low) adjustKpi(state, low, lk, sit.name);
    }
    if (a.highestKpi) {
      const high = getHighestKpiPlayer(state, null);
      if (high) adjustKpi(state, high, a.highestKpi, sit.name);
    }
    if (a.highestBonus) {
      const high = getHighestKpiPlayer(state, null);
      if (high) high.bonus += a.highestBonus;
    }
    if (a.bossRngKpi) {
      const count = a.bossRngCount || 1;
      const bHit = isMildQ1 ? Math.max(-1, a.bossRngKpi) : isEscalated ? a.bossRngKpi - 1 : a.bossRngKpi;
      for (let i = 0; i < count; i++) {
        const target = pickBossRngTarget(state, null);
        if (target) {
          adjustKpi(state, target, bHit, `${sit.name} (Tunjuk Bos)`, { isTargetedNegative: true });
          if (a.bossRngDrawKel && !target.fired) {
            target.hand.kelalaian.push(drawCard(state, 'kelalaian'));
          }
        }
      }
    }
  }

  // --- PHASE 2A: SELECT PRESENTER (Volunteer or WheelSpin Tunjuk Bos) ---
  function selectPresenter(state, volunteerId) {
    if (state.phase !== 'rapat_select') return null;
    const remaining = state.presentationQueue.filter((id) => !state.players[id].fired);
    if (remaining.length === 0) {
      state.phase = 'turn_end';
      return null;
    }

    let chosenId;
    let method = 'Tunjuk Bos (Roda Acak)';

    if (state.forcedFirstNextTurn != null && remaining.includes(state.forcedFirstNextTurn)) {
      chosenId = state.forcedFirstNextTurn;
      state.forcedFirstNextTurn = null;
      method = 'Efek NT Presentation ReOrder';
    } else if (volunteerId != null && remaining.includes(volunteerId)) {
      chosenId = volunteerId;
      method = 'Mengajukan Diri (Volunteer)';
    } else {
      chosenId = remaining[Math.floor(state.rng() * remaining.length)];
    }

    state.currentPresenterId = chosenId;
    state.presentationQueue = remaining.filter((id) => id !== chosenId);
    state.phase = 'rapat_report';

    const p = state.players[chosenId];
    addLog(state, 'present', `🎤 Giliran Presentasi: ${p.name} [${method}]`);

    if (state.presentationsDoneCount === 0) {
      p.qStats.firstPresented += 1;
      checkAndClaimOkr(state, p, false);
    }

    // Sales & Marketing Department trait: presenting FIRST gives +1 KPI & +1 Rep
    if (
      state.presentationsDoneCount === 0 &&
      p.department &&
      p.department.trait === 'sales_first_presenter'
    ) {
      adjustKpi(state, p, 1, 'Trait Sales (Presentasi Pertama)');
      adjustRep(state, 1, 'Trait Sales (Presentasi Pertama)');
    }

    return p;
  }

  // Compute required play bounds for a given player this turn
  function getPlayRequirements(state, player) {
    const qr = getQuarterRule(state);
    const fs = getFiredScaling(state);
    const lemburExtra = state.config.enableStickyNotes && player.stickyNotes.includes('lembur') ? 1 : 0;

    // MODE SIMPEL: No Quarter category-bounds table! Just Dadu Beban Kerja (2-4 cards) + 1-2 Kelalaian!
    if (state.config.simpleMode) {
      const limit = state.workloadCount || (state.quarter >= 3 ? 3 : 2);
      const baseKel = (state.quarter >= 3 && limit >= 3 ? 2 : 1) + (player.mustPlayForcedKel ? 2 : 0) + lemburExtra;
      const minKel = Math.min(player.hand.kelalaian.length, limit, baseKel);
      const freeSlots = Math.max(0, limit - minKel);
      return {
        tableLimit: limit,
        simpleMode: true,
        workloadCount: limit,
        focusTag: state.situationFocusTag || null,
        kinerja: [0, Math.min(player.hand.kinerja.length, freeSlots)],
        kelalaian: [minKel, Math.min(player.hand.kelalaian.length, limit)],
        sikap: [0, Math.min(player.hand.sikap.length, freeSlots)]
      };
    }

    const minKin = Math.min(player.hand.kinerja.length, qr.playBounds.kinerja[0]);
    const maxKin = Math.min(player.hand.kinerja.length, qr.playBounds.kinerja[1] + fs.extraKin);
    const minKelBase = qr.playBounds.kelalaian[0] + (player.mustPlayForcedKel ? 2 : 0) + lemburExtra;
    const tableLimit = qr.tableLimit + fs.extraKin + fs.extraKel;
    const minKel = Math.min(player.hand.kelalaian.length, tableLimit, minKelBase);
    const maxKel = Math.min(player.hand.kelalaian.length, qr.playBounds.kelalaian[1] + fs.extraKel + lemburExtra);
    const minSik = 0; // allow 0 if player doesn't want/have sikap, max bounded by Quarter rule
    const maxSik = Math.min(player.hand.sikap.length, qr.playBounds.sikap[1]);

    return {
      tableLimit,
      kinerja: [minKin, Math.max(minKin, maxKin)],
      kelalaian: [minKel, Math.max(minKel, maxKel)],
      sikap: [minSik, maxSik]
    };
  }

  // --- BONUS ACTIONS (Usable during player's report phase; blocked by [BEKU BUDGET] Sticky Note!) ---
  function isBudgetFrozen(state, player) {
    return state.config.enableStickyNotes && player.stickyNotes && player.stickyNotes.includes('beku_budget');
  }

  function getBonusSurcharge(state) {
    return state.activeMemo && state.activeMemo.mods ? state.activeMemo.mods.bonusActionSurcharge || 0 : 0;
  }

  function actionBuyRandomCard(state, player, deckName) {
    const cost = 1 + getBonusSurcharge(state);
    if (isBudgetFrozen(state, player) || player.bonus < cost || player.fired) return null;
    player.bonus -= cost;
    const card = drawCard(state, deckName);
    player.hand[deckName].push(card);
    addLog(state, 'bonus', `🪙 ${player.name} tukar ${cost} Bonus → menarik 1 kartu ${deckName}: "${card.name}".`);
    return card;
  }

  function actionScryThree(state, player, deckName) {
    const baseCost = player.department && player.department.trait === 'finance_discount' ? 2 : 3;
    const cost = baseCost + getBonusSurcharge(state);
    if (isBudgetFrozen(state, player) || player.bonus < cost || player.fired) return null;
    player.bonus -= cost;
    const preview = [drawCard(state, deckName), drawCard(state, deckName), drawCard(state, deckName)];
    addLog(state, 'bonus', `🪙 ${player.name} bayar ${cost} Bonus untuk Hak Pilih Eksekutif (${deckName}).`);
    return { cost, deckName, cards: preview };
  }

  function completeScryChoice(state, player, deckName, cards, chosenIndex) {
    const picked = cards[chosenIndex] || cards[0];
    player.hand[deckName].push(picked);
    cards.forEach((c, idx) => {
      if (idx !== chosenIndex) state.decks[deckName].unshift(c);
    });
    addLog(state, 'bonus', `• ${player.name} memilih "${picked.name}" ke tangan (2 kartu dikembalikan).`);
    return picked;
  }

  function actionBribePlayer(state, fromPlayer, toPlayer, amount) {
    if (isBudgetFrozen(state, fromPlayer) || amount <= 0 || fromPlayer.bonus < amount || fromPlayer.fired || toPlayer.fired) return false;
    fromPlayer.bonus -= amount;
    toPlayer.bonus += amount;
    addLog(state, 'bonus', `🤝 Sogok Pemain: ${fromPlayer.name} mengirim ${amount} Bonus ke ${toPlayer.name}.`);
    return true;
  }

  function actionBribeBoss(state, player) {
    const memoExtra = state.activeMemo && state.activeMemo.mods ? state.activeMemo.mods.bribeSurcharge || 0 : 0;
    const cost = (state.industri.modifiers.bribeBossCost || 5) + memoExtra;
    if (isBudgetFrozen(state, player) || player.bonus < cost || player.fired) return null;
    player.bonus -= cost;
    state.stats.bribeAttempts += 1;

    const success = state.rng() < 1 / 3;
    if (success) {
      state.stats.bribeSuccess += 1;
      player.bribeSucceeded = true;
      const prev = player.kpi;
      player.kpi = Math.max(player.kpi, 11);
      addLog(state, 'bonus', `💼 SOGOK BOSS BERHASIL! ${player.name} bayar ${cost} Bonus → KPI melompat ${prev} → ${player.kpi} (Aman)!`);
      return { success: true, cost };
    } else {
      state.stats.bribeBackfire += 1;
      player.bonus = 0;
      player.forcedKelNextTurn += 2;
      player.mustPlayForcedKel = true;
      addLog(state, 'crisis', `💥 SOGOK BOSS GAGAL (BACKFIRE)! Semua Bonus ${player.name} hangus jadi 0 & wajib tarik+mainkan 2 Kelalaian di turn berikutnya!`);
      return { success: false, cost };
    }
  }

  function applyEtiquettePenalty(state, player, note) {
    if (player.fired) return;
    state.stats.etiquettePenalties += 1;
    player.etiquetteSlips += 1;
    const mult = state.industri.modifiers.doubleEtiquettePenalty ? 2 : 1;
    if (player.bonus >= mult) {
      player.bonus -= mult;
      addLog(state, 'penalty', `🗣️ Pelanggaran Etika (${note || 'Cara Bicara'}): ${player.name} kehilangan ${mult} Bonus.`);
    } else {
      player.bonus = 0;
      player.forcedKelNextTurn += mult;
      addLog(state, 'penalty', `🗣️ Pelanggaran Etika (${note || 'Cara Bicara'}): Bonus habis — ${player.name} wajib tarik +${mult} Kelalaian turn depan.`);
    }

    // HR passive
    for (const p of getAlivePlayers(state)) {
      if (p.id !== player.id && p.department && p.department.trait === 'hr_bonus_on_fired') {
        p.bonus += 1;
      }
    }
  }

  // --- PHASE 2B: RESOLVE PLAYER REPORT (4-Step Resolusi Efek) ---
  function submitReport(state, playerId, selectedUids) {
    if (state.phase !== 'rapat_report' || state.currentPresenterId !== playerId) return false;
    const player = state.players[playerId];
    if (player.fired) {
      advanceAfterReport(state);
      return true;
    }

    state.stats.totalPresentations += 1;
    state.presentationsDoneCount += 1;
    player.mustPlayForcedKel = false;

    // Extract selected cards in dramatic 2-step order: Kinerja -> Aksi/Sikap -> Kelalaian LAST!
    const played = [];
    for (const cat of ['kinerja', 'sikap', 'kelalaian']) {
      const keep = [];
      for (const c of player.hand[cat]) {
        if (selectedUids.includes(c.uid)) {
          played.push(c);
        } else {
          keep.push(c);
        }
      }
      player.hand[cat] = keep;
    }

    player.table = played.slice();
    player.lastSynergies = [];

    // Count tags played for Formula 1 & 4-Tag Synergy
    const tagCounts = {};
    const posTagCounts = {}; // Kinerja + Sikap
    const kinTagCounts = {}; // Kinerja only (for Tutup Lubang)
    const kelTagCounts = {}; // Kelalaian only (for Skandal)
    const flippedKel = [];
    let kelalaianPlayedCount = 0;
    for (const c of played) {
      if (c.tag) tagCounts[c.tag] = (tagCounts[c.tag] || 0) + 1;
      if (c.category === 'kelalaian') {
        kelalaianPlayedCount += 1;
        flippedKel.push(c);
        if (c.tag) kelTagCounts[c.tag] = (kelTagCounts[c.tag] || 0) + 1;
      } else {
        if (c.tag) posTagCounts[c.tag] = (posTagCounts[c.tag] || 0) + 1;
        if (c.category === 'kinerja' && c.tag) {
          kinTagCounts[c.tag] = (kinTagCounts[c.tag] || 0) + 1;
        }
      }
    }

    // Log blind Face-Down Kelalaian Reveal!
    if (flippedKel.length > 0 && state.config.blindKelalaian) {
      const names = flippedKel.map((c) => `"${c.name}" [${c.level} · #${c.tag}]`).join(', ');
      addLog(state, 'reveal', `🃏 ${player.name} membuka Laporan Kelalaian tertutup: ${names}`);
    }

    // STEP 1: Check other players' active NT (90°) interrupts ("Maaf!")
    if (kelalaianPlayedCount > 0) {
      for (const other of getAlivePlayers(state)) {
        if (other.id === player.id) continue;
        const remainingNt = [];
        for (const nt of other.ntCards) {
          if (nt.effect && (nt.effect.type === 'nt_punish_highest' || nt.effect.type === 'nt_punish_rival')) {
            const matches =
              nt.effect.type === 'nt_punish_rival' ||
              (getHighestKpiPlayer(state, null)?.id === player.id);
            if (matches) {
              addLog(state, 'nt', `✋ "Maaf!" ${other.name} memicu [NT 90°] ${nt.name} ke ${player.name}!`);
              adjustKpi(state, player, -nt.effect.kpiLoss, `${nt.name} (NT)`, { isTargetedNegative: true });
              if (!player.fired) {
                player.hand.kelalaian.push(drawCard(state, 'kelalaian'));
              }
              discardCard(state, nt);
              continue;
            }
          }
          remainingNt.push(nt);
        }
        other.ntCards = remainingNt;
      }
    }

    if (state.phase === 'game_over' || state.phase === 'turn_end') return true;

    // STEP 2: PRE-EVALUATE KONTRADIKSI DEBUFF (Blind Kelalaian flipped LAST vs Kinerja & Aksi of SAME Tag!)
    // Cap at 1 strongest Kontradiksi per presentation (Fatal > Berat > Ringan) for clean tabletop math.
    let mitigatedKel = 0;
    const hasMitigate = played.some((c) => c.effect && c.effect.type === 'mitigate_kelalaian');
    let insuranceCharges = hasMitigate ? 1 : 0;
    const blockedComboTags = new Set();
    const blockedF1Tags = new Set();
    const cancelledSikapTags = new Set();
    const weakenedKinTags = new Set();
    let hadContradiction = false;
    let cleanRepCushionUsed = false;

    if (state.config.enableTagSynergy && flippedKel.length > 0) {
      const severityRank = { Fatal: 3, Berat: 2, Ringan: 1 };
      const colliding = flippedKel
        .filter((k) => k.tag && posTagCounts[k.tag] > 0)
        .sort((a, b) => (severityRank[b.level] || 0) - (severityRank[a.level] || 0));

      if (colliding.length > 0) {
        const worst = colliding[0];
        if (insuranceCharges > 0) {
          insuranceCharges -= 1;
          player.lastSynergies.push(`Asuransi Meredam Kontradiksi #${worst.tag}`);
          addLog(state, 'synergy', `🛡️ [ASURANSI SIKAP] ${player.name} melindungi presentasi dari Kontradiksi #${worst.tag} (${worst.name})!`);
        } else {
          hadContradiction = true;
          state.stats.contradictions += 1;
          if (worst.level === 'Ringan') {
            blockedComboTags.add(worst.tag);
            blockedF1Tags.add(worst.tag);
            player.lastSynergies.push(`Kontradiksi Ringan #${worst.tag} (Combo Batal!)`);
            addLog(state, 'penalty', `💥 [KONTRADIKSI Ringan · #${worst.tag}] ${worst.name} membatalkan Combo & efek Formula-1 #${worst.tag}!`);
          } else if (worst.level === 'Berat') {
            cancelledSikapTags.add(worst.tag);
            blockedComboTags.add(worst.tag);
            if (state.project && state.project.tag === worst.tag && state.project.progress > 0) {
              state.project.progress -= 1;
            }
            player.lastSynergies.push(`Kontradiksi Berat #${worst.tag} (Aksi Batal & Proyek -1!)`);
            addLog(state, 'penalty', `💥 [KONTRADIKSI Berat · #${worst.tag}] ${worst.name} membatalkan Aksi/Sikap #${worst.tag} & mundurkan Proyek!`);
          } else if (worst.level === 'Fatal') {
            weakenedKinTags.add(worst.tag);
            blockedComboTags.add(worst.tag);
            cancelledSikapTags.add(worst.tag);
            player.lastSynergies.push(`KONTRADIKSI FATAL #${worst.tag} (Kinerja -1 KPI & 0 Rep!)`);
            addLog(state, 'crisis', `💀 [KONTRADIKSI FATAL · #${worst.tag}] Skandal ${worst.name} memangkas -1 KPI & hanguskan Reputasi Kinerja #${worst.tag}!`);
          }
        }
      } else {
        player.lastSynergies.push('Laporan Konsisten (Redam 1 KPI & 1 Rep)');
      }
    }

    for (const card of played) {
      if (state.phase === 'game_over' || state.phase === 'turn_end' || player.fired) break;

      // NT Sikap cards rotate 90° and stay on table for next turn
      if (card.timing === 'NT') {
        if (card.effect && card.effect.type === 'nt_reorder_first_and_ding') {
          const target = pickBossRngTarget(state, player.id);
          if (target) {
            state.forcedFirstNextTurn = target.id;
            adjustKpi(state, target, -card.effect.kpiLoss, `${card.name} (NT)`, { isTargetedNegative: true });
            addLog(state, 'nt', `↻ [NT 90°] ${player.name} memutar ${card.name}: ${target.name} wajib maju Pertama di turn berikutnya!`);
          }
          discardCard(state, card);
        } else {
          player.ntCards.push(card);
          addLog(state, 'nt', `↻ [NT 90°] ${player.name} memutar ${card.name} horizontal untuk aktif di turn berikutnya.`);
        }
        continue;
      }

      // Proactive play of an Interupsi (INT) card during own turn -> slaps Sticky Note onto Highest-KPI rival!
      if (card.timing === 'INT') {
        const rival = getHighestKpiPlayer(state, player.id);
        if (rival && card.effect && card.effect.sticky) {
          addStickyNote(state, rival, card.effect.sticky, `${card.name} oleh ${player.name}`);
          player.interruptsTriggered += 1;
          player.qStats.interrupts += 1;
        }
        discardCard(state, card);
        continue;
      }

      // Track tags played for Quarterly OKRs
      if (card.tag && player.tagsPlayed && player.tagsPlayed[card.tag] != null) {
        player.tagsPlayed[card.tag] += 1;
        player.qStats.tagsPlayed[card.tag] += 1;
      }

      // Base KPI & Rep stats (check Kontradiksi Fatal / Berat debuff!)
      let kpiDelta = card.kpi || 0;
      let repDelta = card.rep || 0;
      const memo = state.activeMemo && state.activeMemo.mods ? state.activeMemo.mods : {};
      const isKinWeakened = card.category === 'kinerja' && card.tag && weakenedKinTags.has(card.tag);
      const isSikCancelled = card.category === 'sikap' && card.tag && cancelledSikapTags.has(card.tag);

      if (isKinWeakened) {
        kpiDelta = Math.max(0, kpiDelta - 1);
        repDelta = 0;
      }
      if (isSikCancelled) {
        kpiDelta = 0;
        repDelta = 0;
      }

      // Industri & Department & CEO & Memo Triwulan & Sticky Note modifiers
      if (card.category === 'kinerja') {
        // Contribute to Shared Proyek Triwulan (blocked only if Kontradiksi Fatal hit this tag)!
        if (!isKinWeakened && state.project && card.tag === state.project.tag) {
          state.project.progress += 1;
          state.project.contributors[player.id] = (state.project.contributors[player.id] || 0) + 1;
          addLog(state, 'synergy', `🏗️ [PROYEK Q${state.quarter}] ${player.name} menyumbang #${card.tag} (${state.project.progress}/${state.project.target})!`);
        }

        // Auto-peel matching Tag Sticky Note!
        if (state.config.enableStickyNotes && card.tag && player.stickyNotes.length > 0) {
          const peeled = [];
          player.stickyNotes = player.stickyNotes.filter((sid) => {
            const meta = Data.STICKY_NOTES[sid];
            if (meta && meta.tag === card.tag) {
              peeled.push(meta.label);
              return false;
            }
            return true;
          });
          if (peeled.length > 0) {
            player.qStats.stickiesPeeled += peeled.length;
            addLog(state, 'sticky', `✨ ${player.name} mencopot Sticky Note [${peeled.join(', ')}] dengan Kinerja #${card.tag}!`);
          }
        }
        // [REVISI] Sticky Note penalty on non-Dokumen Kinerja
        if (state.config.enableStickyNotes && player.stickyNotes.includes('revisi') && card.tag !== 'Dokumen') {
          kpiDelta = Math.max(0, kpiDelta - 1);
          addLog(state, 'sticky', `📌 [REVISI] mengurangi -1 KPI dari ${card.name} (${player.name}).`);
        }

        if (card.tag === 'Dokumen' && state.industri.modifiers.dokumenBonusKpi) {
          kpiDelta += state.industri.modifiers.dokumenBonusKpi;
        }
        if (card.level === 'Sempurna' && state.industri.modifiers.sempurnaExtraRepGain) {
          repDelta += state.industri.modifiers.sempurnaExtraRepGain;
        }
        if (card.level === 'Baik' && state.ceo.modifiers.baikExtraRep) {
          repDelta += state.ceo.modifiers.baikExtraRep;
        }
        // Memo Triwulan Kinerja buffs/debuffs
        if (memo.kinRepTag === card.tag) repDelta += memo.kinRepBonus || 1;
        if (memo.kinKpiTag === card.tag) kpiDelta += memo.kinKpiBonus || 1;
        if (memo.kinRepPenaltyTag === card.tag) repDelta += memo.kinRepPenalty || -1;
        if (memo.kinBonusTag === card.tag) player.bonus += 1;
        if (memo.kinShieldTag === card.tag) player.shieldBuffer += 1;
      }

      if (card.category === 'kelalaian') {
        if (card.level === 'Fatal' && state.industri.modifiers.fatalExtraRepLoss) {
          repDelta -= state.industri.modifiers.fatalExtraRepLoss;
        }
        if (state.ceo.modifiers.microAuditRepLoss && player.kpi < 8) {
          repDelta -= 1;
        }
        // Memo Triwulan Kelalaian debuffs
        if (memo.kelKpiTag === card.tag) kpiDelta += memo.kelKpiPenalty || -1;
        if (memo.kelRepTag === card.tag) repDelta += memo.kelRepPenalty || -1;
        if (memo.kelBonusLossTag === card.tag && player.bonus > 0) player.bonus -= 1;
        if (memo.ringanHighKpiPenalty && card.level === 'Ringan' && player.kpi > 10) {
          kpiDelta += memo.ringanHighKpiPenalty;
        }
        // EHS passive: once per quarter soften Fatal
        if (
          card.level === 'Fatal' &&
          player.department &&
          player.department.trait === 'ehs_mitigate_fatal' &&
          !player.deptUsedThisQuarter
        ) {
          player.deptUsedThisQuarter = true;
          kpiDelta += 1;
          repDelta += 1;
          addLog(state, 'dept', `[EHS] ${player.name} meredam dampak Kelalaian Fatal (+1 KPI, +1 Rep).`);
        }
        // Laporan Konsisten (0 Kontradiksi): cushions +1 KPI & +1 Rep (up to 0) on the first non-contradicting Kelalaian
        if (state.config.enableTagSynergy && !hadContradiction && !cleanRepCushionUsed) {
          cleanRepCushionUsed = true;
          if (kpiDelta < 0) kpiDelta = Math.min(0, kpiDelta + 1);
          if (repDelta < 0) repDelta = Math.min(0, repDelta + 1);
        }
        // If player used "Bukan Ranah Saya, Pak" on this report, absorb 1 Kelalaian penalty
        if (hasMitigate && mitigatedKel === 0) {
          mitigatedKel += 1;
          kpiDelta = Math.min(0, kpiDelta + 1);
        }
      }

      // IT Department trait: +1 Bonus once per turn when playing Dokumen
      if (
        card.tag === 'Dokumen' &&
        player.department &&
        player.department.trait === 'it_dokumen_bonus' &&
        !player.itDokumenBonusThisTurn
      ) {
        player.itDokumenBonusThisTurn = true;
        player.bonus += 1;
        addLog(state, 'dept', `[IT] ${player.name} dapat +1 Bonus dari kartu Dokumen.`);
      }

      if (kpiDelta !== 0) adjustKpi(state, player, kpiDelta, card.name);
      if (repDelta !== 0 && state.phase !== 'turn_end' && state.phase !== 'game_over') {
        adjustRep(state, repDelta, card.name);
      }
      if (state.phase === 'game_over' || state.phase === 'turn_end' || player.fired) {
        discardCard(state, card);
        break;
      }

      // Formula 1 Condition check & TT Effect (skipped if cancelled by Kontradiksi!)
      const f1Blocked = card.tag && (blockedF1Tags.has(card.tag) || weakenedKinTags.has(card.tag) || isSikCancelled);
      if (card.effect && !f1Blocked && checkCondition(state, player, card.condition, tagCounts)) {
        resolveCardEffect(state, player, card);
      }

      discardCard(state, card);
    }

    // STEP 3A: MODE SIMPEL — SITUASI TAG MATCH RESOLUTION!
    if (
      state.config.simpleMode &&
      state.situationFocusTag &&
      state.phase !== 'game_over' &&
      state.phase !== 'turn_end' &&
      !player.fired
    ) {
      const fTag = state.situationFocusTag;
      state.stats.focusChecks += 1;
      const focusHits = weakenedKinTags.has(fTag) ? 0 : posTagCounts[fTag] || 0;
      const playedValidSikap = played.some(
        (c) => c.category === 'sikap' && !(c.tag && cancelledSikapTags.has(c.tag))
      );
      if (focusHits >= 1) {
        state.stats.focusMatches += 1;
        adjustKpi(state, player, 1, `Respon Tepat Situasi #${fTag}`);
        if (focusHits >= 2 && state.phase !== 'game_over' && state.phase !== 'turn_end') {
          adjustRep(state, 1, `Respon Ganda Situasi #${fTag}`);
          player.lastSynergies.push(`⚡ Fokus #${fTag} ×2 (+1 KPI & +1 Rep!)`);
        } else {
          player.lastSynergies.push(`⚡ Sesuai Situasi #${fTag} (+1 KPI!)`);
        }
      } else if (playedValidSikap) {
        player.lastSynergies.push(`🗣️ Alihkan Isu #${fTag} (Bebas Denda)`);
        addLog(state, 'synergy', `🗣️ [MODE SIMPEL] ${player.name} tanpa #${fTag}, tapi berhasil mengalihkan isu pakai Aksi/Sikap!`);
      } else {
        player.lastSynergies.push(`❌ Salah Fokus #${fTag} (-1 KPI)`);
        addLog(state, 'penalty', `❌ [MODE SIMPEL] ${player.name} tidak merespons Situasi #${fTag} → -1 KPI!`);
        adjustKpi(state, player, -1, `Salah Fokus Situasi #${fTag}`);
      }
    }

    // STEP 3B: 4-TAG SYNERGY — COMBO 2+ TAG SAMA & SKANDAL 2+ KELALAIAN
    if (state.config.enableTagSynergy && state.phase !== 'game_over' && state.phase !== 'turn_end' && !player.fired) {
      // A) Positive Combo: 2+ Kinerja/Sikap of same Tag (unless cancelled by Kontradiksi!)
      for (const tag of ['Dokumen', 'Politisi', 'Operasional', 'Keuangan']) {
        const cnt = posTagCounts[tag] || 0;
        if (cnt >= 2 && !blockedComboTags.has(tag)) {
          state.stats.tagCombos += 1;
          if (tag === 'Dokumen') {
            player.shieldBuffer += 1;
            player.lastSynergies.push('Combo #Dokumen (+1 KPI Shield)');
            addLog(state, 'synergy', `📄 [Combo #Dokumen] ${player.name} Jejak Kertas Aman: +1 KPI Shield.`);
          } else if (tag === 'Politisi') {
            const rival = getHighestKpiPlayer(state, player.id);
            if (rival) {
              adjustKpi(state, rival, -1, `Combo #Politisi (${player.name})`, { isTargetedNegative: true });
              player.lastSynergies.push(`Combo #Politisi (${rival.name} -1 KPI)`);
              addLog(state, 'synergy', `🗣️ [Combo #Politisi] ${player.name} Serangan Halus: ${rival.name} -1 KPI.`);
            }
          } else if (tag === 'Operasional') {
            const repBoost = state.companyRep <= 10 ? 2 : 1;
            adjustRep(state, repBoost, `Combo #Operasional (${player.name})`);
            player.lastSynergies.push(`Combo #Operasional (+${repBoost} Rep)`);
            addLog(state, 'synergy', `⚙️ [Combo #Operasional] ${player.name} Eksekusi Solid: +${repBoost} Reputasi!`);
          } else if (tag === 'Keuangan') {
            const bGain = cnt >= 3 ? 2 : 1;
            player.bonus += bGain;
            player.lastSynergies.push(`Combo #Keuangan (+${bGain} Bonus)`);
            addLog(state, 'synergy', `💰 [Combo #Keuangan] ${player.name} Dana Taktis: +${bGain} Token Bonus.`);
          }
          if (state.phase === 'game_over' || state.phase === 'turn_end' || player.fired) break;
        }
      }

      // B) Skandal Terstruktur: 2+ Kelalaian of same Tag flipped together
      if (state.phase !== 'game_over' && state.phase !== 'turn_end' && !player.fired) {
        for (const tag of ['Dokumen', 'Politisi', 'Operasional', 'Keuangan']) {
          if ((kelTagCounts[tag] || 0) >= 2) {
            state.stats.scandals += 1;
            if (tag === 'Dokumen') {
              player.forcedKelNextTurn += 1;
              player.lastSynergies.push('Skandal #Dokumen (+1 Kelalaian NT)');
              addLog(state, 'penalty', `⚠️ [Skandal 2× #Dokumen] Temuan Audit! ${player.name} wajib tarik +1 Kelalaian turn depan.`);
            } else if (tag === 'Politisi') {
              adjustRep(state, -1, `Skandal 2× #Politisi (${player.name})`);
              player.lastSynergies.push('Skandal #Politisi (-1 Rep)');
              addLog(state, 'penalty', `⚠️ [Skandal 2× #Politisi] Kantor Gaduh! Reputasi -1 tambahan.`);
            } else if (tag === 'Operasional') {
              adjustRep(state, -1, `Skandal 2× #Operasional (${player.name})`);
              player.lastSynergies.push('Skandal #Operasional (-1 Rep)');
              addLog(state, 'penalty', `⚠️ [Skandal 2× #Operasional] Operasional Lumpuh! Reputasi -1 tambahan.`);
            } else if (tag === 'Keuangan') {
              if (player.bonus >= 1) {
                player.bonus -= 1;
                player.lastSynergies.push('Skandal #Keuangan (-1 Bonus)');
                addLog(state, 'penalty', `⚠️ [Skandal 2× #Keuangan] Defisit Anggaran! ${player.name} kehilangan 1 Bonus.`);
              } else {
                adjustKpi(state, player, -1, 'Skandal 2× #Keuangan (Bonus Kosong)');
                player.lastSynergies.push('Skandal #Keuangan (-1 KPI)');
              }
            }
            if (state.phase === 'game_over' || state.phase === 'turn_end' || player.fired) break;
          }
        }
      }
    }

    // Store reveal & table cards snapshot for Interactive Mode felt display
    if (!state.config._headless) {
      state.lastReveal = {
        playerName: player.name,
        flippedKel: flippedKel.map((c) => ({ name: c.name, level: c.level, tag: c.tag, kpi: c.kpi, rep: c.rep })),
        synergies: player.lastSynergies.slice()
      };
      state.lastPlayedTable = {
        playerId: player.id,
        playerName: player.name,
        cards: played.slice(),
        synergies: player.lastSynergies.slice()
      };
    }

    // STEP 4: REACTIVE "MA'AF, PAK!" INTERRUPTS (Tag-Matched Instant Counter + Sticky Note!)
    if (state.config.enableStickyNotes && state.phase !== 'game_over' && state.phase !== 'turn_end' && !player.fired) {
      const playedPosTags = Object.keys(posTagCounts);
      if (playedPosTags.length > 0) {
        checkReactiveInterrupts(state, player, playedPosTags);
      }
    }

    // Check Instant Quarterly OKR Reward for presenter!
    if (!player.fired && state.phase !== 'game_over') {
      checkAndClaimOkr(state, player, false);
    }

    player.presentedThisTurn = true;
    advanceAfterReport(state);
    return true;
  }

  function checkReactiveInterrupts(state, presenter, playedPosTags) {
    state.pendingInterrupt = null;
    for (const other of getAlivePlayers(state)) {
      if (other.id === presenter.id) continue;
      const matchCard = other.hand.sikap.find(
        (c) => c.timing === 'INT' && c.condition && playedPosTags.includes(c.condition.tag)
      );
      if (!matchCard) continue;

      if (other.isHuman && !state.config._headless) {
        // Pause with a non-blocking interactive "MA'AF, PAK!" prompt button for the Human!
        state.pendingInterrupt = {
          interrupterId: other.id,
          targetId: presenter.id,
          card: matchCard,
          matchedTag: matchCard.condition.tag
        };
        return;
      } else if (!other.isHuman && state.rng() < 0.55) {
        // AI triggers "MA'AF, PAK!" counter automatically
        executeInterrupt(state, other, presenter, matchCard);
        return;
      }
    }
  }

  function executeInterrupt(state, interrupter, target, card) {
    if (!interrupter || interrupter.fired || !target || target.fired) return;
    // Remove card from interrupter's hand
    interrupter.hand.sikap = interrupter.hand.sikap.filter((c) => c.uid !== card.uid);
    discardCard(state, card);

    state.stats.interrupts += 1;
    interrupter.interruptsTriggered += 1;
    interrupter.qStats.interrupts += 1;
    const ef = card.effect || {};
    addLog(state, 'nt', `✋ "MA'AF, PAK!" ${interrupter.name} membanting [${card.name}] terhadap ${target.name}!`);

    if (ef.kpiLoss) {
      adjustKpi(state, target, -ef.kpiLoss, `Interupsi ${card.name} (${interrupter.name})`, { isTargetedNegative: true });
    }
    if (ef.selfGain) {
      adjustKpi(state, interrupter, ef.selfGain, `Interupsi ${card.name}`);
    }
    if (ef.stealBonus && target.bonus > 0) {
      const amt = Math.min(target.bonus, ef.stealBonus);
      target.bonus -= amt;
      interrupter.bonus += amt;
      addLog(state, 'bonus', `💰 ${interrupter.name} mencuri ${amt} Bonus dari ${target.name} via Interupsi!`);
    }
    if (ef.sticky && !target.fired) {
      addStickyNote(state, target, ef.sticky, `Interupsi ${interrupter.name}`);
    }
    if (state.activeMemo && state.activeMemo.mods && state.activeMemo.mods.interruptBonus) {
      interrupter.bonus += state.activeMemo.mods.interruptBonus;
    }
    checkAndClaimOkr(state, interrupter, false);
  }

  function resolvePendingInterrupt(state, accept) {
    const pi = state.pendingInterrupt;
    state.pendingInterrupt = null;
    if (!pi || !accept) return false;
    const interrupter = state.players[pi.interrupterId];
    const target = state.players[pi.targetId];
    executeInterrupt(state, interrupter, target, pi.card);
    return true;
  }

  function checkCondition(state, player, cond, tagCounts) {
    if (!cond) return true;
    switch (cond.type) {
      case 'tag_count_played':
        return (tagCounts[cond.tag] || 0) >= cond.count;
      case 'company_zone':
        return cond.zones.includes(getCompanyZone(state.companyRep));
      case 'self_kpi_zone':
        return cond.zones.includes(getKpiZone(player.kpi));
      case 'after_kpi_zone': {
        const nextId = state.presentationQueue[0];
        if (nextId == null) return false;
        const nextP = state.players[nextId];
        return !nextP.fired && cond.zones.includes(getKpiZone(nextP.kpi));
      }
      default:
        return true;
    }
  }

  function resolveCardEffect(state, player, card) {
    const ef = card.effect;
    if (!ef) return;
    switch (ef.type) {
      case 'gain_rep':
        adjustRep(state, ef.amount, `${card.name} (Efek)`);
        break;
      case 'gain_kpi':
        adjustKpi(state, player, ef.amount, `${card.name} (Efek)`);
        break;
      case 'gain_bonus':
        player.bonus += ef.amount;
        addLog(state, 'bonus', `${player.name} +${ef.amount} Bonus [${card.name}].`);
        break;
      case 'lose_bonus':
        player.bonus = Math.max(0, player.bonus - ef.amount);
        break;
      case 'lose_kpi': {
        let target = null;
        if (ef.target === 'boss_rng_other') target = pickBossRngTarget(state, player.id);
        if (ef.target === 'after_you' && state.presentationQueue.length > 0) {
          target = state.players[state.presentationQueue[0]];
        }
        if (target && !target.fired) {
          adjustKpi(state, target, -ef.amount, `${card.name} (${player.name})`, { isTargetedNegative: true });
        }
        break;
      }
      case 'mitigate_kelalaian':
        adjustKpi(state, player, ef.amount, card.name);
        break;
      case 'shift_blame_highest': {
        adjustKpi(state, player, ef.selfGain, card.name);
        const highest = getHighestKpiPlayer(state, player.id);
        if (highest) {
          adjustKpi(state, highest, -ef.targetLoss, `${card.name} dari ${player.name}`, { isTargetedNegative: true });
        }
        break;
      }
      case 'gain_rep_and_bonus':
        adjustRep(state, ef.rep, card.name);
        player.bonus += ef.bonus;
        break;
      case 'gain_kpi_and_bonus':
        adjustKpi(state, player, ef.kpi, card.name);
        player.bonus += ef.bonus;
        break;
      case 'heal_kritis_all':
        for (const p of getAlivePlayers(state)) {
          if (p.kpi <= 5) adjustKpi(state, p, ef.kpiGain || ef.amount || 1, card.name);
        }
        break;
      case 'lose_rep':
        adjustRep(state, -(ef.amount || 1), `${card.name} (Efek)`);
        break;
      case 'gain_shield':
        player.shieldBuffer += ef.amount || 1;
        addLog(state, 'nt', `🛡️ ${player.name} mendapat +${ef.amount || 1} KPI Shield [${card.name}].`);
        break;
      case 'apply_sticky': {
        const rival = getHighestKpiPlayer(state, player.id);
        if (rival && ef.sticky) {
          addStickyNote(state, rival, ef.sticky, `${card.name} (${player.name})`);
        }
        break;
      }
      case 'force_draw_kel': {
        const target = ef.target === 'self' ? player : getHighestKpiPlayer(state, player.id);
        const amt = ef.amount || 1;
        if (target && !target.fired) {
          for (let i = 0; i < amt; i++) target.hand.kelalaian.push(drawCard(state, 'kelalaian'));
          addLog(state, 'penalty', `🃏 ${target.name} dipaksa menarik +${amt} Kelalaian [${card.name}].`);
        }
        break;
      }
      case 'steal_bonus': {
        const rival = getHighestKpiPlayer(state, player.id);
        if (rival && rival.bonus > 0) {
          const amt = Math.min(rival.bonus, ef.amount || 1);
          rival.bonus -= amt;
          player.bonus += amt;
          addLog(state, 'bonus', `💰 ${player.name} mencuri ${amt} Bonus dari ${rival.name} [${card.name}].`);
        }
        break;
      }
      default:
        break;
    }
  }

  function advanceAfterReport(state) {
    if (state.phase === 'game_over' || state.phase === 'turn_end') return;
    state.currentPresenterId = null;
    const remaining = state.presentationQueue.filter((id) => !state.players[id].fired);
    state.presentationQueue = remaining;
    if (remaining.length === 0) {
      state.phase = 'turn_end';
    } else {
      state.phase = 'rapat_select';
    }
  }

  // --- PHASE 3: END TURN & ADVANCE QUARTER ---
  function endTurn(state) {
    if (state.phase !== 'turn_end') return;

    // Apply Difficulty Corporate Pressure (Q1 Grace -> Q4 Climax Escalation!)
    const diff = state.config.difficulty || 'tegang';
    const hoardLimit = diff === 'brutal' ? 3 : diff === 'tegang' ? 4 : 5;
    if (state.quarter >= 2) {
      for (const p of getAlivePlayers(state)) {
        if (p.hand.kelalaian.length >= hoardLimit) {
          adjustKpi(state, p, -1, `Tumpukan ${p.hand.kelalaian.length} Kelalaian tak dilaporkan`, { bypassSunnyDay: true });
        }
      }
      if (state.phase === 'game_over') return;
    }

    let repBurn = 0;
    if (diff === 'santai' || diff === 'tegang') repBurn = 0;
    else if (diff === 'brutal') repBurn = state.quarter <= 2 ? -1 : -2;

    if (repBurn < 0 && state.companyRep >= 3) {
      adjustRep(state, repBurn, `Beban Operasional Q${state.quarter}`);
      if (state.phase === 'game_over') return;
    }

    // Q4 MODE RUPS: Sorotan Direksi at end of EVERY Q4 turn (Lowest KPI takes -2 KPI!)
    if (state.quarter === 4) {
      const low = getLowestKpiPlayer(state, null);
      if (low) {
        addLog(state, 'crisis', `⚖️ [SOROTAN RUPS Q4] ${low.name} (KPI terendah: ${low.kpi}) disorot dewan direksi: -2 KPI!`);
        adjustKpi(state, low, -2, 'Sorotan RUPS Q4', { bypassSunnyDay: true });
        if (state.phase === 'game_over') return;
      }
    }

    // Record telemetry snapshot
    const alive = getAlivePlayers(state);
    state.stats.repTrajectory.push(state.companyRep);
    const avgKpi = alive.length > 0 ? alive.reduce((s, p) => s + p.kpi, 0) / alive.length : 0;
    state.stats.avgKpiTrajectory.push(avgKpi);
    state.stats.survivorsTrajectory.push(alive.length);

    if (alive.length === 0) {
      finishGame(state, 'Seluruh manajer telah dipecat!');
      return;
    }

    const qr = getQuarterRule(state);
    const isLastTurnOfQuarter = state.turnInQuarter >= qr.turns;

    if (isLastTurnOfQuarter) {
      // Check End-of-Quarter OKRs (like Kinerja Bersih) before advancing!
      for (const p of alive) {
        checkAndClaimOkr(state, p, true);
        if (state.phase === 'game_over') return;
      }

      // Resolve Shared Proyek Triwulan (Reward contributors, penalize freeriders, +2/-2 Rep!)
      resolveQuarterlyProject(state);
      if (state.phase === 'game_over') return;

      // End of Q4 -> Final Cut RUPS + Game Over!
      if (state.quarter >= 4) {
        // Final Cut RUPS: unless Company ended Sangat Baik (16-20), any manager ending in Kritis bawah (KPI 1-4) is laid off!
        if (state.companyRep < 16) {
          const kritisEnd = getAlivePlayers(state).filter((p) => p.kpi <= 4);
          for (const kv of kritisEnd) {
            firePlayer(state, kv, 'Final Cut RUPS Q4 (KPI Kritis ≤ 4)');
            if (state.phase === 'game_over') return;
          }
        }
        finishGame(state, 'Triwulan IV (Q4) selesai!');
        return;
      }

      // End of Quarter payouts
      const fs = getFiredScaling(state);
      const bonusEnd = qr.endBonus + fs.bonusDelta;
      if (bonusEnd > 0) {
        for (const p of getAlivePlayers(state)) p.bonus += bonusEnd;
        addLog(state, 'quarter', `📅 Akhir ${qr.label}! Semua penyintas mendapat +${bonusEnd} Bonus Akhir Triwulan.`);
      }

      // CEO Pilih Kasih end-of-quarter bonus
      if (state.ceo.modifiers.highestKpiEndQuarterBonus) {
        const high = getHighestKpiPlayer(state, null);
        if (high) {
          high.bonus += state.ceo.modifiers.highestKpiEndQuarterBonus;
          addLog(state, 'quarter', `[${state.ceo.name}] ${high.name} (KPI tertinggi) mendapat +1 Bonus ekstra.`);
        }
      }

      // Advance Quarter
      state.quarter += 1;
      state.turnInQuarter = 1;
      state.globalTurn += 1;
      const nextQr = getQuarterRule(state);

      for (const p of alive) {
        p.deptUsedThisQuarter = false;
        if (nextQr.startBonus > 0) p.bonus += nextQr.startBonus;
      }

      // Flip new Memo Triwulan (Random Quarterly Buff & Debuff)
      if (state.config.enableMemoTriwulan) {
        if (state.memoDeck.length === 0) {
          state.memoDeck = shuffle(Data.MEMO_TRIWULAN || [], state.rng);
        }
        state.activeMemo = state.memoDeck.pop() || null;
        if (state.activeMemo) {
          addLog(state, 'quarter', `📋 Memo ${nextQr.label}: ${state.activeMemo.name} — Buff: ${state.activeMemo.buffText} | Debuff: ${state.activeMemo.debuffText}`);
        }
      }

      // Deal fresh Quarterly Secret OKRs & Shared Project for the new quarter!
      dealQuarterlyOkrs(state);
      initQuarterlyProject(state);

      addLog(state, 'quarter', `🚀 Memasuki ${nextQr.label} (${nextQr.turns} Turn, Hand ${nextQr.handTotal}, Meja ${nextQr.tableLimit}${state.quarter >= 3 ? ', Wajib 2 Kelalaian & Eskalasi Situasi!' : ''}).`);
    } else {
      state.turnInQuarter += 1;
      state.globalTurn += 1;
    }

    // Replenish hands for next turn
    for (const p of getAlivePlayers(state)) {
      replenishHand(state, p);
    }

    state.sunnyDayActive = false;
    state.lastDice = null;
    state.activeSituations = [];
    state.workloadCount = null;
    state.situationFocusTag = null;
    state.phase = 'kabar_pimpinan';
  }

  function initQuarterlyProject(state) {
    if (!state.config.enableMemoTriwulan || !state.activeMemo) {
      state.project = null;
      return;
    }
    const aliveCount = Math.max(2, getAlivePlayers(state).length);
    const target = Math.max(2, Math.round(aliveCount * (state.quarter >= 3 ? 1.25 : 1.0)));
    state.project = {
      name: state.activeMemo.name,
      tag: state.activeMemo.projectTag || 'Dokumen',
      target,
      progress: 0,
      contributors: {}
    };
  }

  function resolveQuarterlyProject(state) {
    const proj = state.project;
    if (!proj) return;
    const succeeded = proj.progress >= proj.target;
    const freeriderPenalty = state.quarter <= 2 ? -1 : -2;

    if (succeeded) {
      state.stats.projectsSucceeded += 1;
      const overdelivered = proj.progress >= proj.target + 2;
      const repReward = overdelivered ? 4 : 3;
      addLog(state, 'gain', `🏆 PROYEK Q${state.quarter} ${overdelivered ? 'OVERDELIVERY!' : 'SUKSES!'} [${proj.name}] tercapai (${proj.progress}/${proj.target} #${proj.tag}) → +${repReward} Reputasi & kontributor +2 KPI +1 Bonus!`);
      adjustRep(state, repReward, `Proyek Q${state.quarter} ${overdelivered ? 'Overdelivery' : 'Sukses'}`);
      if (state.phase === 'game_over') return;
      for (const p of getAlivePlayers(state)) {
        if ((proj.contributors[p.id] || 0) >= 1) {
          adjustKpi(state, p, 2, `Kontributor Proyek Q${state.quarter}`);
          p.bonus += 1;
        } else {
          addLog(state, 'penalty', `🚫 [NUMPANG NAMA] ${p.name} 0 kontribusi #${proj.tag} di Proyek Q${state.quarter} → ${freeriderPenalty} KPI!`);
          adjustKpi(state, p, freeriderPenalty, `Absen Proyek Q${state.quarter}`, { bypassSunnyDay: true });
        }
      }
    } else {
      state.stats.projectsFailed += 1;
      addLog(state, 'crisis', `💥 PROYEK Q${state.quarter} GAGAL! [${proj.name}] cuma ${proj.progress}/${proj.target} #${proj.tag} → -2 Reputasi!`);
      adjustRep(state, -2, `Proyek Q${state.quarter} Gagal`);
      if (state.phase === 'game_over') return;
      for (const p of getAlivePlayers(state)) {
        if (!(proj.contributors[p.id] >= 1)) {
          addLog(state, 'penalty', `🚫 [ABSEN PROYEK] ${p.name} tidak menyumbang #${proj.tag} → ${freeriderPenalty} KPI!`);
          adjustKpi(state, p, freeriderPenalty, `Absen Proyek Q${state.quarter}`, { bypassSunnyDay: true });
        }
      }
    }
  }

  function dealQuarterlyOkrs(state) {
    if (!state.config.enableHiddenAgendas) return;
    const pool = (Data.HIDDEN_AGENDAS || []).filter((a) => {
      if (a.q4Only) return state.quarter === 4 && state.config.playerCount >= 5;
      return true;
    });
    const shuffled = shuffle(pool, state.rng);
    let idx = 0;
    for (const p of getAlivePlayers(state)) {
      p.agenda = shuffled[idx % shuffled.length] || null;
      idx += 1;
      p.okrClaimed = false;
      p.qStats = {
        tagsPlayed: { Dokumen: 0, Politisi: 0, Operasional: 0, Keuangan: 0 },
        interrupts: 0,
        stickiesPeeled: 0,
        firstPresented: 0
      };
    }
  }

  function evaluatePlayerAgenda(state, p, isQuarterEnd) {
    if (!p || !p.agenda) return { completed: false, progressText: '' };
    const ag = p.agenda;
    const survived = !p.fired;
    const qs = p.qStats || { tagsPlayed: {}, interrupts: 0, stickiesPeeled: 0, firstPresented: 0 };

    if (p.okrClaimed) {
      return { completed: true, progressText: `TERCAPAI & REWARD DIKLAIM (${ag.rewardText})` };
    }

    switch (ag.id) {
      case 'okr_arsiparis': {
        const cnt = qs.tagsPlayed.Dokumen || 0;
        return { completed: survived && cnt >= 2, progressText: `${cnt}/2 #Dokumen di Q${state.quarter}` };
      }
      case 'okr_pahlawan': {
        const cnt = qs.tagsPlayed.Operasional || 0;
        return { completed: survived && cnt >= 2, progressText: `${cnt}/2 #Operasional di Q${state.quarter}` };
      }
      case 'okr_sidak': {
        const cnt = qs.interrupts || 0;
        return { completed: survived && cnt >= 1, progressText: `${cnt}/1 Interupsi "Maaf, Pak!" di Q${state.quarter}` };
      }
      case 'okr_cuan': {
        const cnt = qs.tagsPlayed.Keuangan || 0;
        return { completed: survived && (cnt >= 2 || p.bonus >= 4), progressText: `${cnt}/2 #Keuangan atau ${p.bonus}/4 Bonus` };
      }
      case 'okr_pemulihan': {
        const ok = survived && (qs.stickiesPeeled >= 1 || (p.hasSp3 && p.kpi >= 6));
        return { completed: ok, progressText: `${qs.stickiesPeeled}/1 Copot Sticky Note${p.hasSp3 ? ` · SP3 KPI ${p.kpi}/6` : ''}` };
      }
      case 'okr_maju_duluan': {
        const cnt = qs.firstPresented || 0;
        return { completed: survived && cnt >= 1, progressText: `${cnt}/1 Presentasi Pertama di Q${state.quarter}` };
      }
      case 'okr_kinerja_bersih': {
        const ok = survived && !!isQuarterEnd && p.kpi >= 11 && p.stickyNotes.length === 0;
        return {
          completed: ok,
          progressText: `Akhir Q${state.quarter}: KPI ${p.kpi}/11 · Sticky: ${p.stickyNotes.length}`
        };
      }
      case 'okr_mata_mata': {
        const ok = survived && state.quarter === 4 && state.companyRep <= 5;
        return { completed: ok, progressText: `Sabotase Rep ≤ 5 (Kini: ${state.companyRep})` };
      }
      default:
        return { completed: false, progressText: '' };
    }
  }

  function checkAndClaimOkr(state, p, isQuarterEnd) {
    if (!state.config.enableHiddenAgendas || !p || p.fired || !p.agenda || p.okrClaimed) return;
    if (p.agenda.isSaboteur) return; // evaluated at Game Over
    if (p.agenda.endOfQuarterOnly && !isQuarterEnd) return;

    const ev = evaluatePlayerAgenda(state, p, isQuarterEnd);
    if (!ev.completed) return;

    p.okrClaimed = true;
    p.okrsCompletedTotal += 1;
    state.stats.agendasCompleted += 1;
    const ag = p.agenda;
    const r = ag.reward || {};

    addLog(state, 'gain', `🏆 OKR Q${state.quarter} TERCAPAI! ${p.name} membuka [${ag.name}] → Reward: ${ag.rewardText}!`);

    if (r.clearSp3 && p.hasSp3) {
      p.hasSp3 = false;
      addLog(state, 'gain', `✨ Status SP3 milik ${p.name} resmi DIHAPUS lewat OKR Pemulihan Karier!`);
    }
    if (r.kpi) adjustKpi(state, p, r.kpi, `Reward OKR ${ag.name}`);
    if (r.rep && state.phase !== 'game_over' && state.phase !== 'turn_end') {
      adjustRep(state, r.rep, `Reward OKR ${ag.name}`);
    }
    if (r.bonus) p.bonus += r.bonus;
    if (r.shield) p.shieldBuffer += r.shield;
    if (r.drawSikap && !p.fired) p.hand.sikap.push(drawCard(state, 'sikap'));
  }

  function finishGame(state, summary) {
    state.phase = 'game_over';
    state.pendingInterrupt = null;
    const alive = getAlivePlayers(state);
    const zone = getCompanyZone(state.companyRep);

    // Evaluate final Q4 Saboteur / OKR summary for all players
    const agendaResults = state.players.map((p) => {
      const ev = evaluatePlayerAgenda(state, p, true);
      if (p.agenda && p.agenda.isSaboteur && ev.completed) {
        state.stats.agendasCompleted += 1;
      }
      return {
        id: p.id,
        name: p.name,
        fired: p.fired,
        agendaName: p.agenda ? p.agenda.name : null,
        isSaboteur: !!(p.agenda && p.agenda.isSaboteur),
        completed: ev.completed || p.okrClaimed,
        okrsTotal: p.okrsCompletedTotal || 0,
        progressText: ev.progressText
      };
    });
    const saboteurWin = agendaResults.find((a) => a.isSaboteur && a.completed);

    let resultType = 'group_lose';
    let headline = 'KALAH GRUP (Perusahaan Krisis)';
    if (alive.length === 0) {
      resultType = 'all_fired';
      headline = 'KALAH TOTAL (Semua Manajer Dipecat)';
    } else if (saboteurWin) {
      resultType = 'group_lose';
      headline = `🕵️ MATA-MATA MENANG SOLO! (${saboteurWin.name} menghancurkan perusahaan!)`;
    } else if (state.companyRep >= 11) {
      resultType = 'group_win';
      headline = `MENANG GRUP (${zone})! ${alive.length} Manajer Bertahan`;
    } else if (state.companyRep >= 6) {
      resultType = state.config.evalEndsAsWin ? 'group_win' : 'evaluasi';
      headline = `RESTRUKTURISASI (Zona Evaluasi) — ${alive.length} Manajer Bertahan`;
    }

    const estMinutes = Math.round(
      (state.stats.totalPresentations * state.config.secPerPresentation +
        state.stats.paydays * 35 +
        state.stats.corporateCrises * 60) /
        60
    );

    state.outcome = {
      resultType,
      headline,
      summary,
      finalRep: state.companyRep,
      finalZone: zone,
      survivors: alive.map((p) => ({ id: p.id, name: p.name, kpi: p.kpi, bonus: p.bonus })),
      agendaResults,
      firedCount: state.firedCount,
      estimatedMinutes: estMinutes
    };

    addLog(state, 'end', `🏁 SELESAI! ${headline}. Reputasi Akhir: ${state.companyRep} (${zone}). Est. Durasi Meja: ~${estMinutes} menit.`);
  }

  // --- AI DECISION MAKING ---
  function runAiTurnAction(state) {
    if (state.pendingInterrupt) {
      resolvePendingInterrupt(state, false);
    }
    if (state.phase === 'kabar_pimpinan') {
      rollSituasiDice(state);
      return;
    }

    if (state.phase === 'rapat_select') {
      // Check if Sales or a high-KPI AI wants to volunteer
      const remaining = state.presentationQueue.map((id) => state.players[id]).filter((p) => !p.fired);
      let volunteer = null;
      if (state.presentationsDoneCount === 0) {
        volunteer = remaining.find((p) => p.department && p.department.trait === 'sales_first_presenter');
      }
      if (!volunteer && state.rng() < 0.35) {
        volunteer = remaining.find((p) => p.kpi >= 11);
      }
      selectPresenter(state, volunteer ? volunteer.id : null);
      return;
    }

    if (state.phase === 'rapat_report') {
      const p = state.players[state.currentPresenterId];
      if (!p || p.fired) {
        advanceAfterReport(state);
        return;
      }
      aiPlayReport(state, p);
      return;
    }

    if (state.phase === 'turn_end') {
      endTurn(state);
    }
  }

  function aiPlayReport(state, player) {
    // 1. Panic button: Sogok Boss if KPI <= 4 and has enough Bonus
    const bribeCost = state.industri.modifiers.bribeBossCost || 5;
    if (player.kpi <= 4 && player.bonus >= bribeCost) {
      actionBribeBoss(state, player);
    }

    // 2. Spend Bonus if low on Kinerja and rich on Bonus
    const scryCost = player.department && player.department.trait === 'finance_discount' ? 2 : 3;
    if (player.hand.kinerja.length < 2 && player.bonus >= scryCost && player.kpi <= 8) {
      const scry = actionScryThree(state, player, 'kinerja');
      if (scry) {
        let bestIdx = 0;
        let bestScore = -99;
        scry.cards.forEach((c, idx) => {
          const score = scoreKinerjaForAi(state, player, c);
          if (score > bestScore) {
            bestScore = score;
            bestIdx = idx;
          }
        });
        completeScryChoice(state, player, 'kinerja', scry.cards, bestIdx);
      }
    } else if (player.hand.kinerja.length === 0 && player.bonus >= 1 && player.kpi <= 9) {
      actionBuyRandomCard(state, player, 'kinerja');
    }

    // 3. Random etiquette slip simulation
    if (state.config.etiquetteSlipChance > 0 && state.rng() < state.config.etiquetteSlipChance) {
      applyEtiquettePenalty(state, player, 'Lupa panggil Bapak / Terima kasih');
    }

    // 4. Choose cards strictly respecting Quarter Play Requirements AND tableLimit!
    const req = getPlayRequirements(state, player);
    const chosen = [];

    // Reserve minimum required Kelalaian FIRST (BLIND random pick when blindKelalaian is enabled!)
    let kelPool;
    if (state.config.blindKelalaian) {
      kelPool = shuffle(player.hand.kelalaian, state.rng);
    } else {
      kelPool = player.hand.kelalaian
        .slice()
        .sort((a, b) => (b.kpi || 0) * 2 + (b.rep || 0) - ((a.kpi || 0) * 2 + (a.rep || 0)));
    }
    const wantKel = Math.min(req.kelalaian[0], req.tableLimit, kelPool.length);
    for (let i = 0; i < wantKel; i++) chosen.push(kelPool[i]);

    // Count tags among visible Kinerja + Sikap so AI intentionally chases 2-Tag Synergies!
    const visibleTagCount = {};
    if (state.config.enableTagSynergy) {
      for (const c of [...player.hand.kinerja, ...player.hand.sikap]) {
        if (c.tag) visibleTagCount[c.tag] = (visibleTagCount[c.tag] || 0) + 1;
      }
    }

    // Check if AI wants to reserve 1 slot for a strong Sikap card
    let bestSikap = null;
    const hasFocusKin =
      state.config.simpleMode &&
      state.situationFocusTag &&
      player.hand.kinerja.some((c) => c.tag === state.situationFocusTag);
    if (req.sikap[1] > 0 && player.hand.sikap.length > 0 && chosen.length < req.tableLimit) {
      const sortedSik = player.hand.sikap
        .slice()
        .sort((a, b) => {
          const focusA = state.config.simpleMode && a.tag === state.situationFocusTag ? 5 : 0;
          const focusB = state.config.simpleMode && b.tag === state.situationFocusTag ? 5 : 0;
          const sa = scoreSikapForAi(state, player, a) + ((visibleTagCount[a.tag] || 0) >= 2 ? 2.5 : 0) + focusA;
          const sb = scoreSikapForAi(state, player, b) + ((visibleTagCount[b.tag] || 0) >= 2 ? 2.5 : 0) + focusB;
          return sb - sa;
        });
      const topScore =
        scoreSikapForAi(state, player, sortedSik[0]) +
        ((visibleTagCount[sortedSik[0].tag] || 0) >= 2 ? 2.5 : 0) +
        (state.config.simpleMode && sortedSik[0].tag === state.situationFocusTag ? 5 : 0);
      // In Mode Simpel, if AI lacks matching Kinerja, play a Sikap card to dodge the -1 KPI Out-of-Context penalty!
      if (topScore >= 5.5 || (state.config.simpleMode && state.situationFocusTag && !hasFocusKin)) {
        bestSikap = sortedSik[0];
      }
    }

    const slotsLeftForKin = Math.max(0, req.tableLimit - chosen.length - (bestSikap ? 1 : 0));
    const sortedKin = player.hand.kinerja
      .slice()
      .sort((a, b) => {
        const synA = state.config.enableTagSynergy && (bestSikap?.tag === a.tag || (visibleTagCount[a.tag] || 0) >= 2) ? 2.2 : 0;
        const synB = state.config.enableTagSynergy && (bestSikap?.tag === b.tag || (visibleTagCount[b.tag] || 0) >= 2) ? 2.2 : 0;
        return scoreKinerjaForAi(state, player, b) + synB - (scoreKinerjaForAi(state, player, a) + synA);
      });
    const wantKin = Math.min(req.kinerja[1], slotsLeftForKin, sortedKin.length);
    for (let i = 0; i < wantKin; i++) chosen.push(sortedKin[i]);

    if (bestSikap && chosen.length < req.tableLimit) {
      chosen.push(bestSikap);
    }

    submitReport(state, player.id, chosen.map((c) => c.uid));
  }

  function scoreKinerjaForAi(state, player, card) {
    // Also respect AI Saboteur agenda & peeling own Sticky Notes!
    const isSaboteur = player.agenda && player.agenda.isSaboteur;
    const isSelfish = isSaboteur || player.persona === 'Licik' || player.persona === 'Agresif' || player.kpi <= 5;
    const companyInDanger = state.companyRep <= 7;
    let score = (card.kpi || 0) * 2 + (card.rep || 0) * 1.5;
    if (isSaboteur) {
      score = (card.kpi || 0) * 3 - (card.rep || 0) * 2;
    } else if (companyInDanger && !isSelfish) {
      score = (card.rep || 0) * 3 + (card.kpi || 0);
    } else if (isSelfish) {
      score = (card.kpi || 0) * 3 + (card.rep || 0) * 0.5;
    }
    // Bonus priority if this Kinerja peels a Sticky Note off the player!
    if (state.config.enableStickyNotes && player.stickyNotes.some((sid) => Data.STICKY_NOTES[sid]?.tag === card.tag)) {
      score += 4;
    }
    // Mode Simpel priority: strongly prefer cards matching current Situasi Focus #Tag!
    if (state.config.simpleMode && state.situationFocusTag && card.tag === state.situationFocusTag) {
      score += 6;
    }
    // Bonus priority if this Kinerja contributes to Shared Proyek Triwulan (avoids Freerider -2 KPI!)
    if (state.project && !isSaboteur && card.tag === state.project.tag) {
      if (!(state.project.contributors[player.id] >= 1)) score += 4.5;
      else if (state.project.progress < state.project.target) score += 2.5;
    }
    return score;
  }

  function scoreSikapForAi(state, player, card) {
    if (!card.effect) return 1;
    const aggressive = player.persona === 'Licik' || player.persona === 'Agresif' || player.persona === 'Opportunis';
    switch (card.effect.type) {
      case 'gain_rep_and_bonus':
        return state.companyRep <= 10 ? 11 : 1;
      case 'mitigate_kelalaian':
        return player.kpi <= 9 ? 9 : 4;
      case 'gain_bonus':
        return 6;
      case 'heal_kritis_all':
        return state.companyRep <= 10 || player.kpi <= 6 ? 7 : 2;
      case 'nt_shield_self':
        return player.kpi <= 9 ? 8 : 4;
      case 'shift_blame_highest':
        return (aggressive || player.kpi <= 7) && state.companyRep >= 5 ? 8 : 2;
      case 'nt_punish_rival':
      case 'nt_punish_highest':
      case 'nt_reorder_first_and_ding':
        return aggressive ? 8 : 5;
      case 'int_counter_dokumen':
      case 'int_counter_politisi':
      case 'int_counter_operasional':
      case 'int_counter_keuangan':
        return 1; // Keep INT cards in hand for reactive "MA'AF, PAK!" counters!
      default:
        return 2;
    }
  }

  function stepFullTurnAi(state) {
    const startTurn = state.globalTurn;
    let safety = 0;
    while (state.phase !== 'game_over' && state.globalTurn === startTurn && safety++ < 60) {
      runAiTurnAction(state);
    }
  }

  // --- MONTE CARLO BATCH RUNNER ---
  function runMonteCarlo(userConfig, iterations) {
    const n = Math.max(10, Math.min(5000, iterations || 500));
    const batchConfig = Object.assign({}, userConfig, { humanSeats: [], _headless: true });
    const totalTurns = (batchConfig.turnsPerQuarter || [6, 5, 4, 3]).reduce((a, b) => a + b, 0);

    const agg = {
      iterations: n,
      totalTurns,
      playerCount: batchConfig.playerCount || 6,
      groupWins: 0,
      evaluasiEnds: 0,
      groupLosses: 0,
      allFired: 0,
      totalSurvivors: 0,
      totalFired: 0,
      totalCrises: 0,
      totalPaydays: 0,
      totalSp3: 0,
      totalTagCombos: 0,
      totalCoverUps: 0,
      totalScandals: 0,
      totalInterrupts: 0,
      totalStickies: 0,
      totalAgendas: 0,
      totalContradictions: 0,
      totalProjSuccess: 0,
      totalProjFail: 0,
      totalFocusMatches: 0,
      totalFocusChecks: 0,
      totalBribeAttempts: 0,
      totalBribeSuccess: 0,
      totalBribeBackfire: 0,
      totalMinutes: 0,
      minMinutes: Infinity,
      maxMinutes: 0,
      firedByQuarter: { 1: 0, 2: 0, 3: 0, 4: 0 },
      repSumByTurn: new Array(totalTurns).fill(0),
      repCountByTurn: new Array(totalTurns).fill(0),
      kpiSumByTurn: new Array(totalTurns).fill(0),
      survSumByTurn: new Array(totalTurns).fill(0)
    };

    for (let i = 0; i < n; i++) {
      const st = createGame(batchConfig, null);
      let guard = 0;
      while (st.phase !== 'game_over' && guard++ < 500) {
        runAiTurnAction(st);
      }

      const out = st.outcome;
      if (!out) continue;

      if (out.resultType === 'group_win') agg.groupWins += 1;
      else if (out.resultType === 'evaluasi') agg.evaluasiEnds += 1;
      else if (out.resultType === 'all_fired') agg.allFired += 1;
      else agg.groupLosses += 1;

      agg.totalSurvivors += out.survivors.length;
      agg.totalFired += out.firedCount;
      agg.totalCrises += st.stats.corporateCrises;
      agg.totalPaydays += st.stats.paydays;
      agg.totalSp3 += st.stats.sp3Issued || 0;
      agg.totalTagCombos += st.stats.tagCombos || 0;
      agg.totalCoverUps += st.stats.coverUps || 0;
      agg.totalScandals += st.stats.scandals || 0;
      agg.totalInterrupts += st.stats.interrupts || 0;
      agg.totalStickies += st.stats.stickiesApplied || 0;
      agg.totalAgendas += st.stats.agendasCompleted || 0;
      agg.totalContradictions += st.stats.contradictions || 0;
      agg.totalProjSuccess += st.stats.projectsSucceeded || 0;
      agg.totalProjFail += st.stats.projectsFailed || 0;
      agg.totalFocusMatches += st.stats.focusMatches || 0;
      agg.totalFocusChecks += st.stats.focusChecks || 0;
      agg.totalBribeAttempts += st.stats.bribeAttempts;
      agg.totalBribeSuccess += st.stats.bribeSuccess;
      agg.totalBribeBackfire += st.stats.bribeBackfire;

      agg.totalMinutes += out.estimatedMinutes;
      if (out.estimatedMinutes < agg.minMinutes) agg.minMinutes = out.estimatedMinutes;
      if (out.estimatedMinutes > agg.maxMinutes) agg.maxMinutes = out.estimatedMinutes;

      for (let q = 1; q <= 4; q++) {
        agg.firedByQuarter[q] += st.stats.firedByQuarter[q] || 0;
      }

      for (let t = 0; t < st.stats.repTrajectory.length && t < totalTurns; t++) {
        agg.repSumByTurn[t] += st.stats.repTrajectory[t];
        agg.kpiSumByTurn[t] += st.stats.avgKpiTrajectory[t];
        agg.survSumByTurn[t] += st.stats.survivorsTrajectory[t];
        agg.repCountByTurn[t] += 1;
      }
    }

    const avgRepCurve = agg.repSumByTurn.map((s, t) =>
      agg.repCountByTurn[t] > 0 ? +(s / agg.repCountByTurn[t]).toFixed(2) : 0
    );
    const avgKpiCurve = agg.kpiSumByTurn.map((s, t) =>
      agg.repCountByTurn[t] > 0 ? +(s / agg.repCountByTurn[t]).toFixed(2) : 0
    );

    const groupWinPct = +((agg.groupWins / n) * 100).toFixed(1);
    const evaluasiPct = +((agg.evaluasiEnds / n) * 100).toFixed(1);
    const groupLosePct = +(((agg.groupLosses + agg.allFired) / n) * 100).toFixed(1);
    const avgSurvivors = +(agg.totalSurvivors / n).toFixed(2);
    const survivalRatePct = +((avgSurvivors / agg.playerCount) * 100).toFixed(1);
    const avgMinutes = Math.round(agg.totalMinutes / n);
    const avgCrises = +(agg.totalCrises / n).toFixed(2);
    const avgPaydays = +(agg.totalPaydays / n).toFixed(2);
    const earlyEliminationPct = +(((agg.firedByQuarter[1] + agg.firedByQuarter[2]) / Math.max(1, agg.totalFired)) * 100).toFixed(1);

    // Automated Balance Diagnostics
    const insights = [];
    if (avgMinutes > 75) {
      insights.push({
        level: 'warn',
        text: `Estimasi durasi rata-rata ~${avgMinutes} menit (${agg.minMinutes}–${agg.maxMinutes} mnt). Untuk game kartu bertahan hidup, coba uji preset 12 Turn (4/3/3/2) agar mendekati sweet spot 45–60 menit.`
      });
    } else {
      insights.push({
        level: 'good',
        text: `Estimasi durasi meja ~${avgMinutes} menit berada di zona nyaman (${agg.minMinutes}–${agg.maxMinutes} mnt).`
      });
    }

    if (groupWinPct < 30) {
      insights.push({
        level: 'warn',
        text: `Win Rate Grup rendah (${groupWinPct}%). Reputasi Perusahaan terlalu sering tertekan—pertimbangkan menaikkan Reputasi awal, mengaktifkan Payday +1 Rep, atau melonggarkan penalti Dadu Merah.`
      });
    } else if (groupWinPct > 80) {
      insights.push({
        level: 'warn',
        text: `Win Rate Grup terlalu tinggi (${groupWinPct}%). Tensi ancaman krisis masih kurang menggigit—pertimbangkan memperberat Kartu Situasi atau Kelalaian.`
      });
    } else {
      insights.push({
        level: 'good',
        text: `Win Rate Grup (${groupWinPct}%) berada di zona seimbang yang menegangkan (target ideal semi-coop: 35%–70%).`
      });
    }

    if (earlyEliminationPct > 45 && agg.totalFired / n >= 0.5) {
      insights.push({
        level: 'warn',
        text: `${earlyEliminationPct}% pemecatan terjadi di Q1–Q2. Pertimbangkan mengaktifkan Surat Peringatan (SP3) atau melonggarkan Q1.`
      });
    } else if (agg.totalFired / n >= 0.5) {
      insights.push({
        level: 'good',
        text: `Kurva pemecatan sehat! Mayoritas layoff terjadi di Q3–Q4 (hanya ${earlyEliminationPct}% di Q1–Q2) berkat Surat Peringatan (SP3).`
      });
    }

    if (avgCrises < 0.25) {
      insights.push({
        level: 'info',
        text: `Corporate Crisis jarang terpicu (${avgCrises}×/game). Jika ingin drama "Rolling Pimpinan" sering muncul, turunkan Reputasi awal atau perkuat dampak negatif Situasi.`
      });
    }

    return {
      iterations: n,
      totalTurns,
      playerCount: agg.playerCount,
      groupWinPct,
      evaluasiPct,
      groupLosePct,
      allFiredPct: +((agg.allFired / n) * 100).toFixed(1),
      avgSurvivors,
      survivalRatePct,
      avgFired: +(agg.totalFired / n).toFixed(2),
      avgCrises,
      avgPaydays,
      avgSp3: +(agg.totalSp3 / n).toFixed(2),
      avgTagCombos: +(agg.totalTagCombos / n).toFixed(1),
      avgCoverUps: +(agg.totalCoverUps / n).toFixed(1),
      avgScandals: +(agg.totalScandals / n).toFixed(2),
      avgInterrupts: +(agg.totalInterrupts / n).toFixed(1),
      avgStickies: +(agg.totalStickies / n).toFixed(1),
      avgAgendas: +(agg.totalAgendas / n).toFixed(2),
      avgContradictions: +(agg.totalContradictions / n).toFixed(1),
      focusMatchPct:
        agg.totalFocusChecks > 0 ? +((agg.totalFocusMatches / agg.totalFocusChecks) * 100).toFixed(1) : null,
      projectSuccessPct:
        agg.totalProjSuccess + agg.totalProjFail > 0
          ? +((agg.totalProjSuccess / (agg.totalProjSuccess + agg.totalProjFail)) * 100).toFixed(1)
          : 0,
      avgMinutes,
      minMinutes: agg.minMinutes === Infinity ? 0 : agg.minMinutes,
      maxMinutes: agg.maxMinutes,
      bribeAttemptsPerGame: +(agg.totalBribeAttempts / n).toFixed(2),
      bribeSuccessPct:
        agg.totalBribeAttempts > 0 ? +((agg.totalBribeSuccess / agg.totalBribeAttempts) * 100).toFixed(1) : 0,
      firedByQuarter: {
        1: +(agg.firedByQuarter[1] / n).toFixed(2),
        2: +(agg.firedByQuarter[2] / n).toFixed(2),
        3: +(agg.firedByQuarter[3] / n).toFixed(2),
        4: +(agg.firedByQuarter[4] / n).toFixed(2)
      },
      avgRepCurve,
      avgKpiCurve,
      insights
    };
  }

  return {
    DEFAULT_CONFIG,
    getCompanyZone,
    getKpiZone,
    getQuarterRule,
    getFiredScaling,
    getPlayRequirements,
    createGame,
    rollSituasiDice,
    selectPresenter,
    submitReport,
    endTurn,
    actionBuyRandomCard,
    actionScryThree,
    completeScryChoice,
    actionBribePlayer,
    actionBribeBoss,
    applyEtiquettePenalty,
    resolvePendingInterrupt,
    evaluatePlayerAgenda,
    isBudgetFrozen,
    runAiTurnAction,
    stepFullTurnAi,
    runMonteCarlo
  };
})();
