// Boedak Berdasi — Interactive Playtest & Monte Carlo UI Controller (Upgraded Executive UI)

(function () {
  const Data = window.BoedakData;
  const Engine = window.BoedakEngine;

  let game = null;
  let selectedCardUids = new Set();
  let reportStep = 1; // 1 = Pamer Kinerja & Aksi FIRST, 2 = Pilih Kelalaian Tertutup LAST!
  let autoPlayTimer = null;
  let pendingScry = null;
  let activeLogFilter = 'all';
  let activeDbFilter = 'all';
  let activeDbTag = 'all';
  let activeDbView = 'grid'; // 'grid' | 'list'
  let activeDbSearch = '';
  let playedCardLookup = new Map();
  let dbCardLookup = new Map();
  let ccManualEffectText = false;

  const AVATAR_COLORS = ['#2563eb', '#0d9488', '#d97706', '#db2777', '#7c3aed', '#059669'];

  function init() {
    setupTabs();
    setupPlaytestControls();
    setupMonteCarloControls();
    setupLogFilters();
    setupDbSearch();
    setupCardCreator();
    setupRulebook();
    setupHoverPreview();
    window.addEventListener('resize', fitTableCards);
    renderCardDatabase('all');
    startNewPlaytest();
    runMonteCarloFromUi();
  }

  function setupHoverPreview() {
    const preview = document.getElementById('card-hover-preview');
    const playtestSection = document.getElementById('tab-playtest');
    if (!preview || !playtestSection) return;

    function positionPreview(x, y) {
      const pad = 16;
      const rect = preview.getBoundingClientRect();
      const pw = rect.width || 228;
      const ph = rect.height || 260;
      let left = x + 18;
      let top = y - ph / 2;
      if (left + pw + pad > window.innerWidth) left = x - pw - 18;
      if (left < pad) left = pad;
      if (top + ph + pad > window.innerHeight) top = window.innerHeight - ph - pad;
      if (top < pad) top = pad;
      preview.style.left = `${Math.round(left)}px`;
      preview.style.top = `${Math.round(top)}px`;
    }

    playtestSection.addEventListener('mouseover', (e) => {
      const trigger = e.target.closest('[data-preview-key]');
      if (!trigger) return;
      const entry = playedCardLookup.get(trigger.dataset.previewKey);
      if (!entry) return;
      preview.innerHTML = `
        <div class="preview-frame">
          <div class="preview-owner">${entry.label}</div>
          ${renderCardHtml(entry.card, false, false, false)}
          ${renderEffectBarHtml(entry.card, true)}
        </div>
      `;
      preview.classList.add('visible');
      positionPreview(e.clientX, e.clientY);
    });

    playtestSection.addEventListener('mousemove', (e) => {
      if (!preview.classList.contains('visible')) return;
      if (!e.target.closest('[data-preview-key]')) {
        preview.classList.remove('visible');
        return;
      }
      positionPreview(e.clientX, e.clientY);
    });

    playtestSection.addEventListener('mouseout', (e) => {
      const trigger = e.target.closest('[data-preview-key]');
      if (!trigger) return;
      const next = e.relatedTarget ? e.relatedTarget.closest('[data-preview-key]') : null;
      if (!next || next !== trigger) {
        preview.classList.remove('visible');
      }
    });
  }

  function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopAutoPlay();
        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === target));
      });
    });
  }

  function setupLogFilters() {
    document.querySelectorAll('#log-filters .log-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLogFilter = btn.dataset.filter;
        document.querySelectorAll('#log-filters .log-filter-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderLog();
      });
    });
  }

  function setupPlaytestControls() {
    document.getElementById('btn-new-game').addEventListener('click', () => {
      stopAutoPlay();
      startNewPlaytest();
    });

    const simpleToggle = document.getElementById('pt-simple-mode');
    if (simpleToggle) {
      simpleToggle.addEventListener('change', () => {
        stopAutoPlay();
        startNewPlaytest();
      });
    }

    document.getElementById('btn-step-ai').addEventListener('click', () => {
      if (!game || game.phase === 'game_over') return;
      Engine.runAiTurnAction(game);
      selectedCardUids.clear();
      renderPlaytest();
    });

    document.getElementById('btn-step-turn').addEventListener('click', () => {
      if (!game || game.phase === 'game_over') return;
      Engine.stepFullTurnAi(game);
      selectedCardUids.clear();
      renderPlaytest();
    });

    document.getElementById('btn-auto-play').addEventListener('click', () => {
      if (autoPlayTimer) stopAutoPlay();
      else startAutoPlay();
    });

    // Close Agenda Modal button
    const closeAg = document.getElementById('btn-close-agenda');
    if (closeAg) {
      closeAg.addEventListener('click', () => document.getElementById('agenda-modal').classList.remove('open'));
    }
    const agModal = document.getElementById('agenda-modal');
    if (agModal) {
      agModal.addEventListener('click', (e) => {
        if (e.target === agModal) agModal.classList.remove('open');
      });
    }

    // Make the D6 die itself clickable during Kabar Pimpinan!
    document.getElementById('dice-face-display').addEventListener('click', () => {
      if (!game || game.phase !== 'kabar_pimpinan') return;
      triggerDiceRoll();
    });
  }

  function triggerDiceRoll() {
    const faceEl = document.getElementById('dice-face-display');
    faceEl.classList.remove('rolling');
    void faceEl.offsetWidth;
    faceEl.classList.add('rolling');
    Engine.rollSituasiDice(game);
    renderPlaytest();
  }

  function startAutoPlay() {
    if (!game || game.phase === 'game_over') return;
    const btn = document.getElementById('btn-auto-play');
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> Pause`;
    autoPlayTimer = setInterval(() => {
      if (!game || game.phase === 'game_over') {
        stopAutoPlay();
        renderPlaytest();
        return;
      }
      if (game.phase === 'rapat_report' && game.players[game.currentPresenterId]?.isHuman) {
        stopAutoPlay();
        renderPlaytest();
        return;
      }
      Engine.runAiTurnAction(game);
      renderPlaytest();
    }, 300);
  }

  function stopAutoPlay() {
    if (autoPlayTimer) {
      clearInterval(autoPlayTimer);
      autoPlayTimer = null;
    }
    const btn = document.getElementById('btn-auto-play');
    if (btn) {
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg> Auto-Play`;
    }
  }

  function startNewPlaytest() {
    const playerCount = parseInt(document.getElementById('pt-players').value, 10) || 6;
    const mode = document.getElementById('pt-mode').value;
    const preset = document.getElementById('pt-preset').value;
    const difficulty = document.getElementById('pt-difficulty').value;
    const modules = document.getElementById('pt-modules').checked;
    const simpleMode = !!document.getElementById('pt-simple-mode')?.checked;

    let humanSeats = [0];
    if (mode === 'all_ai') humanSeats = [];
    if (mode === 'hotseat') humanSeats = Array.from({ length: playerCount }, (_, i) => i);

    const turnsPerQuarter = preset === '12' ? [4, 3, 3, 2] : [6, 5, 4, 3];

    game = Engine.createGame({
      playerCount,
      humanSeats,
      turnsPerQuarter,
      difficulty,
      simpleMode,
      enableSp3: true,
      enableTagSynergy: true,
      blindKelalaian: true,
      enableMemoTriwulan: true,
      enableHiddenAgendas: true,
      enableStickyNotes: true,
      startingCompanyRep: playerCount === 4 ? 16 : 15,
      enableIndustri: modules,
      enableCeo: modules,
      enableDepartemen: modules,
      industriId: 'random',
      ceoId: 'random'
    });
    selectedCardUids.clear();
    reportStep = 1;
    renderPlaytest();
  }

  function renderPlaytest() {
    if (!game) return;
    playedCardLookup.clear();
    const preview = document.getElementById('card-hover-preview');
    if (preview) preview.classList.remove('visible');
    renderDireksi();
    renderTableAndHand();
    renderOpponentSeats();
    renderLog();
  }

  function registerPreviewCard(key, card, label) {
    playedCardLookup.set(key, { card, label });
    return key;
  }

  function renderMiniPlayedRow(p) {
    const items = [];
    // Played cards this turn
    p.table.forEach((c, i) => {
      const key = registerPreviewCard(`tbl_${p.id}_${i}_${c.uid}`, c, `Dimainkan oleh ${p.name}`);
      items.push(renderMiniCardHtml(c, key, c.timing === 'NT'));
    });
    // Active NT cards waiting from previous turn(s) (avoid duplicates already in p.table)
    const tableUids = new Set(p.table.map((c) => c.uid));
    p.ntCards.forEach((c, i) => {
      if (tableUids.has(c.uid)) return;
      const key = registerPreviewCard(`nt_${p.id}_${i}_${c.uid}`, c, `NT 90° Aktif · ${p.name}`);
      items.push(renderMiniCardHtml(c, key, true));
    });
    if (items.length === 0) return '';
    return `<div class="seat-played-row" title="Arahkan kursor ke kartu untuk melihat detail">${items.join('')}</div>`;
  }

  function renderMiniCardHtml(card, previewKey, isNt) {
    const shortCat = card.category === 'kinerja' ? 'KIN' : card.category === 'kelalaian' ? 'KEL' : 'SKP';
    const stat = card.kpi
      ? `${card.kpi > 0 ? '+' : ''}${card.kpi}`
      : card.rep
      ? `${card.rep > 0 ? '+' : ''}${card.rep}R`
      : isNt
      ? 'NT'
      : '★';
    const tagShort = card.tag ? card.tag.slice(0, 3).toUpperCase() : '';
    const statColor = card.kpi > 0 || card.rep > 0 ? '#15803d' : card.kpi < 0 || card.rep < 0 ? '#b91c1c' : '#9d174d';

    return `
      <div class="mini-played-card mini-cat-${card.category} ${isNt ? 'mini-nt' : ''}" data-preview-key="${previewKey}">
        <div class="mini-card-top">${shortCat}</div>
        <div class="mini-card-body">
          <span style="color:${statColor}">${stat}</span>
          <span class="mini-card-tag">${tagShort}</span>
        </div>
      </div>
    `;
  }

  function renderDireksi() {
    const qr = Engine.getQuarterRule(game);
    const fs = Engine.getFiredScaling(game);
    const zone = Engine.getCompanyZone(game.companyRep);

    // Single-Number Company KPI Badge (NO 1-20 grid!)
    const numEl = document.getElementById('company-kpi-num');
    const zoneEl = document.getElementById('company-kpi-zone');
    numEl.textContent = game.companyRep;
    zoneEl.textContent = zone;
    if (game.companyRep >= 16) {
      numEl.style.color = '#34d399';
      zoneEl.style.background = 'rgba(16,185,129,0.22)';
      zoneEl.style.color = '#6ee7b7';
    } else if (game.companyRep >= 11) {
      numEl.style.color = '#4ade80';
      zoneEl.style.background = 'rgba(22,163,74,0.22)';
      zoneEl.style.color = '#86efac';
    } else if (game.companyRep >= 6) {
      numEl.style.color = '#fde047';
      zoneEl.style.background = 'rgba(234,179,8,0.22)';
      zoneEl.style.color = '#fef08a';
    } else {
      numEl.style.color = '#f87171';
      zoneEl.style.background = 'rgba(239,68,68,0.25)';
      zoneEl.style.color = '#fecaca';
    }

    document.getElementById('direksi-hud').innerHTML = `
      <span class="pill pill-gold">${qr.label} · Turn ${game.turnInQuarter}/${qr.turns}</span>
      ${
        game.config.simpleMode
          ? `<span class="pill" style="background:rgba(14,165,233,0.22);border-color:rgba(56,189,248,0.55);color:#bae6fd;">⚡ Simpel · 🎲 Beban ${game.workloadCount || (game.quarter >= 3 ? '3–4' : '2–3')}</span>`
          : `<span class="pill">Meja ${qr.tableLimit + fs.extraKin + fs.extraKel}</span>`
      }
      ${game.firedCount > 0 ? `<span class="pill pill-danger">Fired ${game.firedCount}</span>` : ''}
      ${game.sunnyDayActive ? '<span class="pill pill-warn">SunnyDay</span>' : ''}
    `;

    // Compact D6 Die on Table Rim
    const d = game.lastDice;
    const faceEl = document.getElementById('dice-face-display');
    faceEl.classList.toggle('clickable', game.phase === 'kabar_pimpinan');
    if (d) {
      faceEl.style.background = d.color;
      faceEl.style.color = d.textColor;
      faceEl.textContent = d.name;
      faceEl.title = d.desc;
    } else {
      faceEl.style.background = 'linear-gradient(145deg, #273549, #182232)';
      faceEl.style.color = '#fbbf24';
      faceEl.innerHTML = `<span style="font-size:13px;">D6</span><span style="font-size:7.5px;opacity:0.8;">ROLL</span>`;
      faceEl.title = 'Klik untuk lempar Dadu Situasi';
    }

    // Subtle Ticker (Mode Simpel Focus Tag + Proyek Triwulan Progress + Active Situasi + CEO/Industri)
    const tickerParts = [];
    if (game.config.simpleMode && game.situationFocusTag) {
      const fDesc = `Mode Simpel: Dadu Beban ${game.workloadCount} kartu · Cocokkan #${game.situationFocusTag} → +1 KPI (2× = +1 Rep!). Tanpa #${game.situationFocusTag} & tanpa Sikap → -1 KPI.`;
      tickerParts.push(
        `<span class="ticker-pill tp-focus" title="${fDesc}">⚡ <strong>Fokus #${game.situationFocusTag}</strong> · 🎲 ${game.workloadCount} Kartu</span>`
      );
    }
    if (game.project) {
      const pr = game.project;
      const done = pr.progress >= pr.target;
      const mFull = `${pr.name} | Wajib #${pr.tag} (${pr.progress}/${pr.target}) | Buff: ${game.activeMemo?.buffText || ''} | Debuff: ${game.activeMemo?.debuffText || ''} | 0 Kontribusi = Denda KPI!`;
      tickerParts.push(
        `<span class="ticker-pill ${done ? 'tp-proj-done' : 'tp-memo'}" title="${mFull.replace(/"/g, '&quot;')}"><strong>Proyek Q${game.quarter} #${pr.tag}:</strong> ${pr.progress}/${pr.target} ${done ? '✓' : ''} · ${pr.name}</span>`
      );
    } else if (game.activeMemo) {
      const mFull = `Memo Q${game.quarter}: ${game.activeMemo.name} | Buff: ${game.activeMemo.buffText} | Debuff: ${game.activeMemo.debuffText}`;
      tickerParts.push(
        `<span class="ticker-pill tp-memo" title="${mFull.replace(/"/g, '&quot;')}"><strong>Memo Q${game.quarter}:</strong> ${game.activeMemo.name} (${game.activeMemo.buffText})</span>`
      );
    }
    if (game.activeSituations.length > 0) {
      for (const s of game.activeSituations) {
        const full = `${s.name}: ${s.effectText}`;
        tickerParts.push(`<span class="ticker-pill tp-sit" title="${full.replace(/"/g, '&quot;')}"><strong>${s.name}:</strong> ${s.effectText}</span>`);
      }
    }
    if (game.config.enableCeo && game.ceo.id !== 'ceo_none') {
      tickerParts.push(`<span class="ticker-pill" title="${game.ceo.effectText.replace(/"/g, '&quot;')}">CEO: <strong>${game.ceo.name}</strong></span>`);
    }
    if (game.config.enableIndustri && game.industri.id !== 'ind_none') {
      tickerParts.push(`<span class="ticker-pill" title="${game.industri.effectText.replace(/"/g, '&quot;')}">Industri: <strong>${game.industri.name}</strong></span>`);
    }
    document.getElementById('table-ticker').innerHTML = tickerParts.join('');
  }

  function renderTableAndHand() {
    const playZone = document.getElementById('table-play-zone');
    const ctrlBar = document.getElementById('table-controls-bar');
    const handDock = document.getElementById('hand-dock');

    const activePresenter =
      game.phase === 'rapat_report' && game.currentPresenterId != null
        ? game.players[game.currentPresenterId]
        : null;
    const isHumanReporting = !!(activePresenter && activePresenter.isHuman);

    // Determine which player's hand to show in the bottom Hand Fan Dock
    const dockPlayer = isHumanReporting ? activePresenter : game.players[0];

    // --- 1. RENDER CENTER EMPTY / PLAYED CARD FELT ---
    if (game.phase === 'game_over') {
      const out = game.outcome;
      const agList = (out.agendaResults || [])
        .filter((a) => a.agendaName)
        .map(
          (a) =>
            `<span class="pill ${a.completed ? 'pill-good' : ''}" style="font-size:10px;">${a.name}: ${a.agendaName} ${a.completed ? '✓' : '✗'}</span>`
        )
        .join(' ');
      playZone.innerHTML = `
        <div style="text-align:center; max-height:100%; overflow-y:auto; padding:2px 6px;">
          <div style="font-size:15px; font-weight:800; color:var(--gold-bright); margin-bottom:4px;">${out.headline}</div>
          <div style="font-size:11.5px; color:var(--ink-soft); margin-bottom:6px;">
            Rep Akhir: <strong>${out.finalRep}/20 (${out.finalZone})</strong> · Crisis: ${game.stats.corporateCrises}× · Est. ${out.estimatedMinutes} mnt
          </div>
          <div class="hud-pills" style="justify-content:center;">${agList}</div>
        </div>
      `;
      ctrlBar.innerHTML = `<button class="btn btn-accent btn-sm" id="stage-restart">Main Lagi</button>`;
      document.getElementById('stage-restart').addEventListener('click', startNewPlaytest);
    } else if (isHumanReporting) {
      // 2-STEP PRESENTATION: Step 1 = Pamer Kinerja & Aksi/Sikap FIRST -> Step 2 = Pilih Kelalaian Tertutup LAST!
      const staged = getStagedCards(activePresenter);
      const req = Engine.getPlayRequirements(game, activePresenter);
      const counts = countSelectedByCategory(activePresenter);
      const totalSel = counts.kinerja + counts.kelalaian + counts.sikap;
      const validKin = counts.kinerja >= req.kinerja[0] && counts.kinerja <= req.kinerja[1];
      const validKel = counts.kelalaian >= req.kelalaian[0] && counts.kelalaian <= req.kelalaian[1];
      const validSik = counts.sikap >= req.sikap[0] && counts.sikap <= req.sikap[1];
      const maxPosSlots = Math.max(0, req.tableLimit - req.kelalaian[0]);
      const validStep1 = validKin && validSik && counts.kinerja + counts.sikap <= maxPosSlots;
      const canSubmit = validKin && validKel && validSik && totalSel <= req.tableLimit;

      // Live visible 2-Tag Combo detection on staged Kinerja/Sikap
      const selTagCounts = {};
      for (const c of staged) {
        if (c.category !== 'kelalaian' && c.tag) {
          selTagCounts[c.tag] = (selTagCounts[c.tag] || 0) + 1;
        }
      }
      const combos = [];
      if ((selTagCounts.Dokumen || 0) >= 2) combos.push('2× #Dokumen (+1 Shield)');
      if ((selTagCounts.Politisi || 0) >= 2) combos.push('2× #Politisi (Rival -1 KPI)');
      if ((selTagCounts.Operasional || 0) >= 2) combos.push(`2× #Operasional (+${game.companyRep <= 10 ? 2 : 1} Rep)`);
      if ((selTagCounts.Keuangan || 0) >= 2) combos.push(`2× #Keuangan (+${selTagCounts.Keuangan >= 3 ? 2 : 1} Bonus)`);

      if (staged.length === 0) {
        const simpleHint =
          game.config.simpleMode && game.situationFocusTag
            ? `Mode Simpel · 🎲 Beban <strong>${req.tableLimit} Kartu</strong> · Fokus <strong style="color:#38bdf8">#${game.situationFocusTag}</strong><br><span style="font-size:10.5px; font-weight:600; opacity:0.88;">Mainkan kartu bertag #${game.situationFocusTag} (+1 KPI) atau Aksi/Sikap dulu — lalu buka ${req.kelalaian[0]} Kelalaian terakhir!</span>`
            : `Tahap 1 · Pamer Kinerja &amp; Aksi/Sikap<br><span style="font-size:10.5px; font-weight:600; opacity:0.85;">Klik Kinerja &amp; Sikap di tangan Anda dulu — Kelalaian dibuka paling akhir!</span>`;
        playZone.innerHTML = `<div class="table-empty-hint">${simpleHint}</div>`;
      } else {
        let kelSlot = 1;
        const cardsHtml = staged
          .map((c) => {
            if (c.category === 'kelalaian' && game.config.blindKelalaian) {
              return renderFaceDownKelalaianHtml(c, kelSlot++ - 1, true);
            }
            const lockedPos = reportStep === 2;
            return renderCardHtml(c, false, !lockedPos, false, '', '', lockedPos);
          })
          .join('');
        const comboChip =
          combos.length > 0 ? `<div class="live-combo-bar" style="margin:0; padding:3px 9px; font-size:10.5px;">Sinergi Aktif: ${combos.join(' · ')} (Hati-hati Kontradiksi!)</div>` : '';
        const stepCaption =
          reportStep === 1
            ? 'Tahap 1: Klik kartu di meja untuk mengembalikannya ke tangan'
            : 'Tahap 2: Sekarang pilih Kelalaian TERTUTUP di tangan Anda — awas menabrak Tag Kinerja Anda!';
        playZone.innerHTML = `
          <div class="table-cards-stage"><div class="table-cards-spread">${cardsHtml}</div></div>
          ${comboChip}
          <div style="font-size:10px; color:${reportStep === 2 ? '#fca5a5' : 'rgba(203,213,225,0.65)'}; flex-shrink:0; font-weight:${reportStep === 2 ? '700' : '400'};">${stepCaption}</div>
        `;
        fitTableCards();
        playZone.querySelectorAll('.staged-on-table').forEach((el) => {
          el.addEventListener('click', () => {
            selectedCardUids.delete(el.dataset.uid);
            renderTableAndHand();
          });
        });
      }

      if (reportStep === 1) {
        const step1Summary = game.config.simpleMode
          ? `<strong style="color:#38bdf8">⚡ Simpel (1/2)</strong> · Beban <strong>${req.tableLimit}</strong> · Fokus <strong>#${game.situationFocusTag || '?'}</strong> · Pilih ${counts.kinerja + counts.sikap}/${maxPosSlots} kartu`
          : `<strong style="color:var(--gold-bright)">Tahap 1/2</strong> · <span style="color:${validKin ? '#4ade80' : '#f87171'}">Kin ${counts.kinerja}/${req.kinerja[0]}–${req.kinerja[1]}</span> · <span style="color:${validSik ? '#4ade80' : '#f87171'}">Sikap ${counts.sikap}/${req.sikap[1]}</span>`;
        ctrlBar.innerHTML = `
          <span class="pill" style="font-size:11px;">${step1Summary}</span>
          <button class="btn btn-ghost btn-sm" id="btn-auto-select">Pilih Otomatis</button>
          <button class="btn btn-accent btn-sm" id="btn-next-kelalaian" ${validStep1 ? '' : 'disabled'}>
            Lanjut: "Berikut Laporan Kelalaian..." →
          </button>
        `;
        document.getElementById('btn-next-kelalaian').addEventListener('click', () => {
          reportStep = 2;
          renderTableAndHand();
        });
      } else {
        ctrlBar.innerHTML = `
          <button class="btn btn-ghost btn-sm" id="btn-back-step1">← Ubah Kinerja</button>
          <span class="pill" style="font-size:11px;">
            <strong style="color:#fca5a5">Tahap 2/2</strong> ·
            <span style="color:${validKel ? '#4ade80' : '#f87171'}">Kelalaian ${counts.kelalaian}/${req.kelalaian[0]}–${req.kelalaian[1]}</span>
          </span>
          <button class="btn btn-green btn-sm" id="btn-submit-report" ${canSubmit ? '' : 'disabled'}>
            Buka Kelalaian &amp; "Terima Kasih!" (${totalSel}/${req.tableLimit})
          </button>
        `;
        document.getElementById('btn-back-step1').addEventListener('click', () => {
          // Return any staged kelalaian back to hand when stepping back to Step 1
          for (const c of activePresenter.hand.kelalaian) selectedCardUids.delete(c.uid);
          reportStep = 1;
          renderTableAndHand();
        });
        document.getElementById('btn-submit-report').addEventListener('click', () => {
          Engine.submitReport(game, activePresenter.id, Array.from(selectedCardUids));
          selectedCardUids.clear();
          reportStep = 1;
          renderPlaytest();
        });
      }

      const autoBtn = document.getElementById('btn-auto-select');
      if (autoBtn) {
        autoBtn.addEventListener('click', () => {
          selectedCardUids.clear();
          const kelPool = activePresenter.hand.kelalaian.slice();
          const kelCount = Math.min(req.kelalaian[0], req.tableLimit, kelPool.length);
          for (let i = 0; i < kelCount; i++) {
            const pickIdx = Math.floor(Math.random() * kelPool.length);
            selectedCardUids.add(kelPool.splice(pickIdx, 1)[0].uid);
          }
          const slotsLeft = Math.max(0, req.tableLimit - selectedCardUids.size);
          const focusTag = game.config.simpleMode ? game.situationFocusTag : null;
          const sortedKin = activePresenter.hand.kinerja
            .slice()
            .sort((a, b) => ((b.tag === focusTag ? 5 : 0) + (b.kpi || 0)) - ((a.tag === focusTag ? 5 : 0) + (a.kpi || 0)));
          for (let i = 0; i < Math.min(req.kinerja[1], slotsLeft, sortedKin.length); i++) {
            selectedCardUids.add(sortedKin[i].uid);
          }
          reportStep = 2;
          renderTableAndHand();
        });
      }
    } else {
      // Table shows last played cards (face-up, with NT cards rotated 90°!) or stays clean & empty!
      if (game.lastPlayedTable && game.lastPlayedTable.cards.length > 0) {
        const lp = game.lastPlayedTable;
        const cardsHtml = lp.cards
          .map((c, idx) => {
            const pKey = registerPreviewCard(`felt_${lp.playerId}_${idx}_${c.uid}`, c, `Dimainkan oleh ${lp.playerName}`);
            return renderCardHtml(c, false, false, c.timing === 'NT', '', pKey);
          })
          .join('');
        const synHtml =
          lp.synergies.length > 0
            ? `<div class="live-combo-bar" style="margin:0; padding:3px 9px; font-size:10.5px;">${lp.synergies.join(' · ')}</div>`
            : '';
        playZone.innerHTML = `
          <div style="font-size:10.5px; font-weight:800; color:#a7f3d0; letter-spacing:0.4px; flex-shrink:0;">LAPORAN ${lp.playerName.toUpperCase()} <span style="opacity:0.65;font-weight:600;">(hover untuk perbesar)</span></div>
          <div class="table-cards-stage"><div class="table-cards-spread">${cardsHtml}</div></div>
          ${synHtml}
        `;
        fitTableCards();
      } else {
        playZone.innerHTML = `
          <div class="table-empty-hint">
            Meja Laporan<br>
            <span style="font-size:10.5px; font-weight:600; opacity:0.8;">${
              game.phase === 'kabar_pimpinan'
                ? 'Lempar Dadu D6 untuk membuka turn'
                : 'Pilih manajer yang akan maju presentasi'
            }</span>
          </div>
        `;
      }

      // Contextual table controls bar (prioritize Interactive "MA'AF, PAK!" Interrupt if triggered!)
      if (game.pendingInterrupt) {
        const pi = game.pendingInterrupt;
        const target = game.players[pi.targetId];
        ctrlBar.innerHTML = `
          <button class="btn btn-pink btn-sm interrupt-flash" id="btn-fire-interrupt">
            ✋ MA'AF, PAK! (${pi.card.name} vs ${target.name} #${pi.matchedTag})
          </button>
          <button class="btn btn-ghost btn-sm" id="btn-skip-interrupt">Lewati</button>
        `;
        document.getElementById('btn-fire-interrupt').addEventListener('click', () => {
          Engine.resolvePendingInterrupt(game, true);
          renderPlaytest();
        });
        document.getElementById('btn-skip-interrupt').addEventListener('click', () => {
          Engine.resolvePendingInterrupt(game, false);
          renderPlaytest();
        });
      } else if (game.phase === 'kabar_pimpinan') {
        ctrlBar.innerHTML = `<button class="btn btn-accent" id="btn-roll-d6">Lempar Dadu Situasi (D6)</button>`;
        document.getElementById('btn-roll-d6').addEventListener('click', triggerDiceRoll);
      } else if (game.phase === 'rapat_select') {
        const remaining = game.presentationQueue.map((id) => game.players[id]).filter((p) => !p.fired);
        const volBtns = remaining
          .map((p) => `<button class="btn btn-ghost btn-sm vol-btn" data-pid="${p.id}">${p.name}</button>`)
          .join('');
        ctrlBar.innerHTML = `
          <button class="btn btn-primary btn-sm" id="btn-wheelspin">Tunjuk Bos (Roda Acak)</button>
          ${volBtns}
        `;
        document.getElementById('btn-wheelspin').addEventListener('click', () => {
          Engine.selectPresenter(game, null);
          selectedCardUids.clear();
          reportStep = 1;
          renderPlaytest();
        });
        ctrlBar.querySelectorAll('.vol-btn').forEach((b) => {
          b.addEventListener('click', () => {
            Engine.selectPresenter(game, parseInt(b.dataset.pid, 10));
            selectedCardUids.clear();
            reportStep = 1;
            renderPlaytest();
          });
        });
      } else if (game.phase === 'rapat_report' && activePresenter && !activePresenter.isHuman) {
        ctrlBar.innerHTML = `<button class="btn btn-primary" id="btn-run-ai-report">Jalankan Presentasi ${activePresenter.name}</button>`;
        document.getElementById('btn-run-ai-report').addEventListener('click', () => {
          Engine.runAiTurnAction(game);
          renderPlaytest();
        });
      } else if (game.phase === 'turn_end') {
        ctrlBar.innerHTML = `<button class="btn btn-green" id="btn-end-turn">Akhiri Turn Q${game.quarter}·T${game.turnInQuarter}</button>`;
        document.getElementById('btn-end-turn').addEventListener('click', () => {
          Engine.endTurn(game);
          renderPlaytest();
        });
      } else {
        ctrlBar.innerHTML = '';
      }
    }

    // --- 2. RENDER BOTTOM SEAT & FANNED CARD HAND DOCK ---
    renderHandDock(handDock, dockPlayer, isHumanReporting);
  }

  function fitTableCards() {
    const stage = document.querySelector('#table-play-zone .table-cards-stage');
    const spread = document.querySelector('#table-play-zone .table-cards-spread');
    if (!stage || !spread) return;
    spread.style.transform = 'scale(1)';
    const availW = Math.max(120, stage.clientWidth - 16);
    const availH = Math.max(100, stage.clientHeight - 10);
    const cards = spread.querySelectorAll('.game-card');
    const count = cards.length;
    if (count === 0) return;

    let ntCount = 0;
    cards.forEach((c) => {
      if (c.classList.contains('nt-rotated')) ntCount += 1;
    });
    const neededW = count * 150 + Math.max(0, count - 1) * 10 + ntCount * 56;
    const neededH = 212;
    const scale = Math.min(0.95, availW / neededW, availH / neededH);
    spread.style.transform = `scale(${Math.max(0.45, scale).toFixed(3)})`;
  }

  function getStagedCards(player) {
    const out = [];
    for (const cat of ['kinerja', 'kelalaian', 'sikap']) {
      for (const c of player.hand[cat]) {
        if (selectedCardUids.has(c.uid)) out.push(c);
      }
    }
    return out;
  }

  function renderHandDock(dock, p, canPlayNow) {
    if (!p) {
      dock.innerHTML = '';
      return;
    }

    const kpiClass = p.fired ? 'z-fired' : p.kpi >= 11 ? 'z-aman' : p.kpi >= 6 ? 'z-warn' : 'z-kritis';
    const memoSurcharge = game.activeMemo && game.activeMemo.mods ? game.activeMemo.mods.bonusActionSurcharge || 0 : 0;
    const drawCost = 1 + memoSurcharge;
    const scryCost = (p.department && p.department.trait === 'finance_discount' ? 2 : 3) + memoSurcharge;
    const bribeCost = (game.industri.modifiers.bribeBossCost || 5) + (game.activeMemo?.mods?.bribeSurcharge || 0);
    const frozen = Engine.isBudgetFrozen(game, p);
    const bonusDisabled = !canPlayNow || p.fired || frozen;
    const myStickyHtml = renderStickyBadges(p);
    const myAgendaBtn =
      p.agenda
        ? `<button class="btn agenda-btn btn-sm" id="btn-peek-agenda" title="Lihat OKR Rahasia Triwulan Q${game.quarter}">OKR Q${game.quarter}${p.okrClaimed ? ' ✓' : ''}</button>`
        : '';

    // Cards remaining in hand (staged cards have already moved UP onto the center table!)
    const inHandVisible = [
      ...p.hand.kinerja.filter((c) => !selectedCardUids.has(c.uid)),
      ...p.hand.sikap.filter((c) => !selectedCardUids.has(c.uid))
    ];
    const inHandKel = p.hand.kelalaian.filter((c) => !selectedCardUids.has(c.uid));

    const totalFan = inHandVisible.length + inHandKel.length;
    let fanCursor = 0;

    function fanStyle() {
      const mid = (totalFan - 1) / 2;
      const offset = fanCursor - mid;
      const rot = totalFan <= 1 ? 0 : Math.max(-11, Math.min(11, offset * 2.4));
      const y = Math.abs(offset) * Math.abs(offset) * 1.3;
      const z = ++fanCursor;
      return `--fan-rot:${rot.toFixed(1)}deg; --fan-y:${y.toFixed(1)}px; --fan-z:${z};`;
    }

    const canPickPos = canPlayNow && reportStep === 1;
    const canPickKel = canPlayNow && reportStep === 2;

    const visibleHtml = inHandVisible
      .map((c) => renderCardHtml(c, canPickPos, false, false, fanStyle(), '', false, canPlayNow && !canPickPos))
      .join('');

    const dividerHtml = inHandVisible.length > 0 && inHandKel.length > 0 ? `<div class="hand-divider"></div>` : '';

    const kelHtml = inHandKel
      .map((c, idx) =>
        game.config.blindKelalaian
          ? renderFaceDownKelalaianHtml(c, idx, false, canPickKel, fanStyle(), canPlayNow && !canPickKel)
          : renderCardHtml(c, canPickKel, false, false, fanStyle(), '', false, canPlayNow && !canPickKel)
      )
      .join('');

    const handBody =
      p.fired
        ? `<div style="padding:18px; color:#f87171; font-weight:700; text-align:center;">Anda telah dipecat di Q${p.firedQuarter}.</div>`
        : totalFan === 0
        ? `<div style="padding:18px; color:var(--muted); font-size:12.5px; text-align:center;">Semua kartu Anda sedang berada di atas meja.</div>`
        : `<div class="hand-fan ${canPlayNow ? '' : 'hand-locked'}">${visibleHtml}${dividerHtml}${kelHtml}</div>`;

    dock.innerHTML = `
      <div class="hand-dock-header">
        <div class="my-player-strip">
          <div class="avatar" style="background:${AVATAR_COLORS[p.id % AVATAR_COLORS.length]}; width:34px; height:34px; font-size:12px;">${getInitials(p.name)}</div>
          <div>
            <div style="font-weight:800; font-size:13.5px; display:flex; align-items:center; gap:6px;">
              ${p.name}
              <span style="font-size:11px; color:var(--muted); font-weight:600;">(${p.isHuman ? 'Tangan Anda' : p.persona})</span>
              ${p.department ? `<span class="dept-pill">${p.department.short}</span>` : ''}
              ${p.hasSp3 && !p.fired ? '<span class="sp3-badge">SP3</span>' : ''}
              ${p.shieldBuffer > 0 ? `<span class="pill pill-good" style="padding:1px 7px;font-size:10px;">Shield +${p.shieldBuffer}</span>` : ''}
            </div>
            <div style="font-size:11px; color:var(--muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span>Bonus: <strong style="color:var(--gold-bright)">${p.bonus}</strong>${frozen ? ' <span style="color:#93c5fd;font-weight:700;">(BEKU!)</span>' : ''}</span>
              ${
                game.project
                  ? `<span style="font-size:10px; font-weight:700; color:${game.project.contributors[p.id] ? '#4ade80' : '#fde047'};">Proyek #${game.project.tag}: ${game.project.contributors[p.id] ? '✓ Ikut' : 'Belum Sumbang'}</span>`
                  : ''
              }
              ${myStickyHtml}
            </div>
          </div>
          <div class="kpi-num-circle ${kpiClass}" title="KPI Anda (Maks 15)">
            ${p.fired ? 'OUT' : p.kpi}
            ${p.fired ? '' : '<small>KPI</small>'}
          </div>
          ${renderMiniPlayedRow(p) ? `<div style="margin-left:4px;">${renderMiniPlayedRow(p)}</div>` : ''}
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
          ${myAgendaBtn}
          <button class="btn btn-ghost btn-sm bonus-draw-btn" data-deck="kinerja" ${bonusDisabled || p.bonus < drawCost ? 'disabled' : ''}>+1 Kin (${drawCost}B)</button>
          <button class="btn btn-ghost btn-sm bonus-draw-btn" data-deck="sikap" ${bonusDisabled || p.bonus < drawCost ? 'disabled' : ''}>+1 Sikap (${drawCost}B)</button>
          <button class="btn btn-accent btn-sm" id="btn-scry-kin" ${bonusDisabled || p.bonus < scryCost ? 'disabled' : ''}>Scry Kin (${scryCost}B)</button>
          <button class="btn btn-accent btn-sm" id="btn-scry-sik" ${bonusDisabled || p.bonus < scryCost ? 'disabled' : ''}>Scry Sikap (${scryCost}B)</button>
          <button class="btn btn-pink btn-sm" id="btn-bribe-player" ${bonusDisabled || p.bonus < 1 ? 'disabled' : ''}>Sogok (1B)</button>
          <button class="btn btn-red btn-sm" id="btn-bribe-boss" ${bonusDisabled || p.bonus < bribeCost ? 'disabled' : ''}>Sogok Boss (${bribeCost}B)</button>
          <button class="btn btn-ghost btn-sm" id="btn-etiquette-slip" ${!canPlayNow || p.fired ? 'disabled' : ''} title="Catat lupa Cara Bicara (-1 Bonus)">Lupa Etika</button>
        </div>
      </div>

      <div class="hand-fan-wrap">${handBody}</div>
    `;

    const peekBtn = document.getElementById('btn-peek-agenda');
    if (peekBtn && p.agenda) {
      peekBtn.addEventListener('click', () => showAgendaModal(p));
    }

    if (canPlayNow && !p.fired) {
      dock.querySelectorAll('.game-card.selectable').forEach((el) => {
        el.addEventListener('click', () => {
          const uid = el.dataset.uid;
          selectedCardUids.add(uid);
          renderTableAndHand();
        });
      });

      document.getElementById('btn-etiquette-slip').addEventListener('click', () => {
        Engine.applyEtiquettePenalty(game, p, 'Lupa Cara Bicara (Manual)');
        renderPlaytest();
      });

      dock.querySelectorAll('.bonus-draw-btn').forEach((b) => {
        b.addEventListener('click', () => {
          Engine.actionBuyRandomCard(game, p, b.dataset.deck);
          renderPlaytest();
        });
      });

      const openScry = (deckName) => {
        const res = Engine.actionScryThree(game, p, deckName);
        if (!res) return;
        pendingScry = { player: p, deckName, cards: res.cards };
        showScryModal();
        renderPlaytest();
      };
      document.getElementById('btn-scry-kin').addEventListener('click', () => openScry('kinerja'));
      document.getElementById('btn-scry-sik').addEventListener('click', () => openScry('sikap'));

      document.getElementById('btn-bribe-player').addEventListener('click', () => {
        const others = game.players.filter((o) => !o.fired && o.id !== p.id);
        if (others.length === 0) return;
        Engine.actionBribePlayer(game, p, others[0], 1);
        renderPlaytest();
      });

      document.getElementById('btn-bribe-boss').addEventListener('click', () => {
        Engine.actionBribeBoss(game, p);
        renderPlaytest();
      });
    }
  }

  function renderStickyBadges(p) {
    if (!p.stickyNotes || p.stickyNotes.length === 0) return '';
    return `<span class="sticky-row">${p.stickyNotes
      .map((sid) => {
        const m = Data.STICKY_NOTES[sid];
        if (!m) return '';
        return `<span class="sticky-note" style="background:${m.color};color:${m.ink};" title="${m.desc}">${m.label}</span>`;
      })
      .join('')}</span>`;
  }

  function showAgendaModal(p) {
    const ev = Engine.evaluatePlayerAgenda(game, p, false);
    const ag = p.agenda;
    const modal = document.getElementById('agenda-modal');
    document.getElementById('agenda-modal-body').innerHTML = `
      <div class="agenda-card-box">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="font-size:11px; font-weight:800; color:#c4b5fd; letter-spacing:0.6px; text-transform:uppercase;">
            ${ag.isSaboteur ? 'MISI SABOTASE SOLO · Q4' : `OKR RAHASIA Q${game.quarter} · #${ag.tag}`}
          </span>
          <span class="pill ${ev.completed || p.okrClaimed ? 'pill-good' : 'pill-gold'}" style="font-size:10.5px;">
            ${p.okrClaimed ? 'REWARD DIKLAIM ✓' : ev.completed ? 'TERCAPAI ✓' : 'BERLANGSUNG'}
          </span>
        </div>
        <div style="font-size:18px; font-weight:800; margin-bottom:6px;">${ag.name}</div>
        <p style="margin:0 0 10px; font-size:13px; color:#cbd5e1;">${ag.desc}</p>
        <div style="background:rgba(22,163,74,0.16); border:1px solid rgba(74,222,128,0.35); border-radius:8px; padding:8px 10px; font-size:12px; color:#86efac; font-weight:700; margin-bottom:8px;">
          Reward Langsung: ${ag.rewardText || '-'}
        </div>
        <div style="background:rgba(255,255,255,0.06); border-radius:8px; padding:8px 10px; font-size:12px; color:#fde68a; font-weight:700;">
          Progres Q${game.quarter}: ${ev.progressText} (Total OKR Selesai: ${p.okrsCompletedTotal || 0})
        </div>
      </div>
    `;
    modal.classList.add('open');
  }

  function showScryModal() {
    if (!pendingScry) return;
    const modal = document.getElementById('scry-modal');
    const body = document.getElementById('scry-cards-container');
    body.innerHTML = pendingScry.cards
      .map((c, idx) => `<div style="cursor:pointer;" class="scry-pick" data-idx="${idx}">${renderCardHtml(c, false)}</div>`)
      .join('');
    modal.classList.add('open');

    body.querySelectorAll('.scry-pick').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.idx, 10);
        Engine.completeScryChoice(game, pendingScry.player, pendingScry.deckName, pendingScry.cards, idx);
        pendingScry = null;
        modal.classList.remove('open');
        renderPlaytest();
      });
    });
  }

  function countSelectedByCategory(player) {
    const res = { kinerja: 0, kelalaian: 0, sikap: 0 };
    for (const cat of ['kinerja', 'kelalaian', 'sikap']) {
      for (const c of player.hand[cat]) {
        if (selectedCardUids.has(c.uid)) res[cat] += 1;
      }
    }
    return res;
  }

  function renderFaceDownKelalaianHtml(card, idx, isStaged, selectable, extraStyle, stepLocked) {
    const cls = [
      isStaged ? 'staged-on-table' : selectable ? 'selectable' : '',
      stepLocked ? 'step-locked' : ''
    ]
      .filter(Boolean)
      .join(' ');
    const sub = isStaged
      ? 'Siap dibuka di meja'
      : stepLocked
      ? 'Dipilih terakhir (Tahap 2)'
      : 'Klik untuk buka terakhir';
    return `
      <div class="game-card face-down ${cls}" data-uid="${card.uid}" style="${extraStyle || ''}">
        <div class="game-card-banner">
          <span>KELALAIAN #${idx + 1}</span>
          <span>TERTUTUP</span>
        </div>
        <div class="face-down-center">
          <div class="confidential-stamp">RAHASIA</div>
          <div style="font-size:10px; color:#fca5a5; opacity:0.9;">${sub}</div>
        </div>
      </div>
    `;
  }

  function renderCardHtml(card, selectable, isStaged, ntRotated, extraStyle, previewKey, lockedOnTable, stepLocked) {
    const catLabel =
      {
        kinerja: 'KINERJA',
        kelalaian: 'KELALAIAN',
        sikap: 'AKSI / SIKAP',
        situasi: 'SITUASI',
        ceo: 'CEO',
        industri: 'INDUSTRI',
        departemen: 'DEPARTEMEN'
      }[card.category] || card.category.toUpperCase();

    let statBadges = '';
    if (card.level) statBadges += `<span class="tag-badge">${card.level}</span>`;
    if (card.tag) statBadges += `<span class="tag-badge">#${card.tag}</span>`;
    if (card.kpi) {
      statBadges += `<span class="tag-badge ${card.kpi > 0 ? 'stat-pos' : 'stat-neg'}">${card.kpi > 0 ? '+' : ''}${card.kpi} KPI</span>`;
    }
    if (card.rep) {
      statBadges += `<span class="tag-badge ${card.rep > 0 ? 'stat-pos' : 'stat-neg'}">${card.rep > 0 ? '+' : ''}${card.rep} Rep</span>`;
    }
    if (card.timing === 'INT') {
      statBadges += `<span class="tag-badge int-badge">✋ MA'AF!</span>`;
    } else if (card.timing === 'NT') {
      statBadges += `<span class="tag-badge nt-badge">↻ NT 90°</span>`;
    } else if (card.timing === 'TT') {
      statBadges += `<span class="tag-badge">TT</span>`;
    }

    const condLine =
      card.conditionText && card.conditionText !== 'Langsung'
        ? `<div class="cond-line">${card.conditionText}</div>`
        : '';

    const cls = [
      'game-card',
      `cat-${card.category}`,
      selectable ? 'selectable' : '',
      isStaged ? 'staged-on-table' : '',
      lockedOnTable ? 'locked-on-table' : '',
      stepLocked ? 'step-locked' : '',
      ntRotated ? 'nt-rotated' : '',
      selectable && game && game.config.simpleMode && game.situationFocusTag && card.tag === game.situationFocusTag && card.category !== 'kelalaian'
        ? 'focus-tag-match'
        : ''
    ]
      .filter(Boolean)
      .join(' ');

    return `
      <div class="${cls}" data-uid="${card.uid || card.id}" ${previewKey ? `data-preview-key="${previewKey}"` : ''} style="${extraStyle || ''}">
        <div class="game-card-banner">
          <span>${catLabel}</span>
          <span>${card.formula || ''}</span>
        </div>
        <div class="game-card-body">
          <div class="game-card-name">${card.name}</div>
          <div class="game-card-meta">${statBadges}</div>
          <div class="game-card-effect">
            ${condLine}
            <div>${card.effectText}</div>
          </div>
        </div>
      </div>
    `;
  }

  function getInitials(name) {
    const parts = name.replace(/^Pak\s+/i, '').trim().split(/\s+/);
    return (parts[0]?.slice(0, 2) || 'MN').toUpperCase();
  }

  function renderOpponentPod(p, idx) {
    const isPres = game.currentPresenterId === p.id && game.phase === 'rapat_report';
    const kpiClass = p.fired ? 'z-fired' : p.kpi >= 11 ? 'z-aman' : p.kpi >= 6 ? 'z-warn' : 'z-kritis';
    const avatarBg = AVATAR_COLORS[idx % AVATAR_COLORS.length];
    const totalCards = p.hand.kinerja.length + p.hand.kelalaian.length + p.hand.sikap.length;

    return `
      <div class="seat-pod ${isPres ? 'is-presenting' : ''} ${p.fired ? 'is-fired' : ''} ${p.hasSp3 && !p.fired ? 'has-sp3' : ''}">
        <div class="seat-pod-top">
          <div class="mat-identity">
            <div class="avatar" style="background:${avatarBg}; width:28px; height:28px; font-size:10.5px;">${getInitials(p.name)}</div>
            <div style="min-width:0;">
              <div class="mat-name" style="font-size:12px;">${p.name}</div>
              <div class="mat-role-sub">
                <span>${p.isHuman ? 'Human' : p.persona}</span>
                ${p.department ? `<span class="dept-pill">${p.department.short}</span>` : ''}
                ${p.hasSp3 && !p.fired ? '<span class="sp3-badge">SP3</span>' : ''}
              </div>
            </div>
          </div>
          <div class="kpi-num-circle ${kpiClass}" title="KPI ${p.kpi}/15">
            ${p.fired ? 'OUT' : p.kpi}
            ${p.fired ? '' : '<small>KPI</small>'}
          </div>
        </div>
        <div class="seat-pod-meta tabular">
          <span>Bonus <strong style="color:var(--gold-bright)">${p.bonus}</strong> ${renderStickyBadges(p)}</span>
          <span>${isPres ? '<strong style="color:var(--gold-bright)">PRESENTASI</strong>' : `${totalCards} kartu`}</span>
        </div>
        ${renderMiniPlayedRow(p)}
      </div>
    `;
  }

  function renderOpponentSeats() {
    const arena = document.getElementById('boardroom-arena');
    const n = game.players.length;
    arena.classList.toggle('seats-3', n === 3);

    // Seat 0 (YOU) is in the Bottom Hand Dock; Opponents 1..n-1 sit around Top & Sides!
    let topIdx = [];
    let leftIdx = [];
    let rightIdx = [];

    if (n === 6) {
      leftIdx = [1];
      topIdx = [2, 3, 4];
      rightIdx = [5];
    } else if (n === 5) {
      leftIdx = [1];
      topIdx = [2, 3];
      rightIdx = [4];
    } else if (n === 4) {
      leftIdx = [1];
      topIdx = [2];
      rightIdx = [3];
    } else {
      topIdx = [1, 2];
      leftIdx = [];
      rightIdx = [];
    }

    document.getElementById('seats-top').innerHTML = topIdx.map((i) => renderOpponentPod(game.players[i], i)).join('');
    document.getElementById('seats-left').innerHTML = leftIdx.map((i) => renderOpponentPod(game.players[i], i)).join('');
    document.getElementById('seats-right').innerHTML = rightIdx.map((i) => renderOpponentPod(game.players[i], i)).join('');
  }

  function renderLog() {
    const el = document.getElementById('meeting-log');
    const filtered = game.log.filter((entry) => {
      if (activeLogFilter === 'major') return ['crisis', 'fired', 'sp3', 'end', 'quarter', 'dice'].includes(entry.type);
      if (activeLogFilter === 'effects') return ['nt', 'bonus', 'payday', 'dept', 'penalty', 'synergy', 'reveal', 'sticky'].includes(entry.type);
      return true;
    });

    el.innerHTML =
      filtered
        .map(
          (entry) =>
            `<div class="log-item t-${entry.type}"><span class="log-turn">${entry.turn}</span>${entry.msg}</div>`
        )
        .join('') || '<div style="color:var(--muted);font-size:12px;padding:8px;">Belum ada catatan untuk filter ini.</div>';
  }

  // --- MONTE CARLO BALANCE LAB ---
  function setupMonteCarloControls() {
    document.getElementById('btn-run-mc').addEventListener('click', runMonteCarloFromUi);

    document.getElementById('btn-preset-18').addEventListener('click', () => {
      document.getElementById('mc-q1').value = 6;
      document.getElementById('mc-q2').value = 5;
      document.getElementById('mc-q3').value = 4;
      document.getElementById('mc-q4').value = 3;
      runMonteCarloFromUi();
    });

    document.getElementById('btn-preset-12').addEventListener('click', () => {
      document.getElementById('mc-q1').value = 4;
      document.getElementById('mc-q2').value = 3;
      document.getElementById('mc-q3').value = 3;
      document.getElementById('mc-q4').value = 2;
      runMonteCarloFromUi();
    });

    document.getElementById('btn-compare-presets').addEventListener('click', runComparison18vs12);
    const cmpSimple = document.getElementById('btn-compare-simple');
    if (cmpSimple) cmpSimple.addEventListener('click', runComparisonStandardVsSimple);
  }

  function readMcConfig() {
    return {
      playerCount: parseInt(document.getElementById('mc-players').value, 10) || 6,
      turnsPerQuarter: [
        Math.max(1, parseInt(document.getElementById('mc-q1').value, 10) || 6),
        Math.max(1, parseInt(document.getElementById('mc-q2').value, 10) || 5),
        Math.max(1, parseInt(document.getElementById('mc-q3').value, 10) || 4),
        Math.max(1, parseInt(document.getElementById('mc-q4').value, 10) || 3)
      ],
      startingCompanyRep: parseInt(document.getElementById('mc-rep').value, 10) || 15,
      difficulty: document.getElementById('mc-difficulty').value || 'tegang',
      simpleMode: !!document.getElementById('mc-simple-mode')?.checked,
      enableMemoTriwulan: document.getElementById('mc-memo').checked,
      enableHiddenAgendas: document.getElementById('mc-agenda').checked,
      enableStickyNotes: document.getElementById('mc-sticky').checked,
      enableSp3: document.getElementById('mc-sp3').checked,
      enableTagSynergy: document.getElementById('mc-synergy').checked,
      blindKelalaian: document.getElementById('mc-blind-kel').checked,
      paydayGivesRep: document.getElementById('mc-payday-rep').checked,
      redRepPenalty: parseInt(document.getElementById('mc-red-rep').value, 10) || -2,
      enableIndustri: document.getElementById('mc-modules').checked,
      enableCeo: document.getElementById('mc-modules').checked,
      enableDepartemen: document.getElementById('mc-modules').checked,
      industriId: 'random',
      ceoId: 'random',
      threePlayerSp3: document.getElementById('mc-3p-sp3').checked,
      etiquetteSlipChance: (parseInt(document.getElementById('mc-etiquette').value, 10) || 0) / 100,
      secPerPresentation: parseInt(document.getElementById('mc-sec').value, 10) || 45
    };
  }

  function runMonteCarloFromUi() {
    const cfg = readMcConfig();
    const iters = parseInt(document.getElementById('mc-iters').value, 10) || 500;
    const res = Engine.runMonteCarlo(cfg, iters);
    document.getElementById('mc-compare-container').innerHTML = '';
    renderMonteCarloResults(res);
  }

  function runComparison18vs12() {
    const base = readMcConfig();
    const iters = Math.min(1000, parseInt(document.getElementById('mc-iters').value, 10) || 500);
    const r18 = Engine.runMonteCarlo(Object.assign({}, base, { turnsPerQuarter: [6, 5, 4, 3] }), iters);
    const r12 = Engine.runMonteCarlo(Object.assign({}, base, { turnsPerQuarter: [4, 3, 3, 2] }), iters);
    renderMonteCarloResults(r18);

    document.getElementById('mc-compare-container').innerHTML = `
      <div class="card-panel" style="margin-bottom:14px;">
        <h3 style="margin:0 0 6px; font-size:14.5px; font-weight:800;">Perbandingan Langsung: 18 Turn (Alpha) vs 12 Turn (Fast) — ${iters} Simulasi</h3>
        <table class="compare-table">
          <thead>
            <tr>
              <th>Metrik</th>
              <th>18 Turn (6/5/4/3)</th>
              <th>12 Turn (4/3/3/2)</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Group Win (Stabil+)</strong></td><td>${r18.groupWinPct}%</td><td>${r12.groupWinPct}%</td></tr>
            <tr><td><strong>Restrukturisasi (Evaluasi)</strong></td><td>${r18.evaluasiPct}%</td><td>${r12.evaluasiPct}%</td></tr>
            <tr><td><strong>Group Lose (Krisis / All Fired)</strong></td><td>${r18.groupLosePct}%</td><td>${r12.groupLosePct}%</td></tr>
            <tr><td><strong>Rata-rata Penyintas</strong></td><td>${r18.avgSurvivors} / ${r18.playerCount} (${r18.survivalRatePct}%)</td><td>${r12.avgSurvivors} / ${r12.playerCount} (${r12.survivalRatePct}%)</td></tr>
            <tr><td><strong>Corporate Crisis / Game</strong></td><td>${r18.avgCrises}×</td><td>${r12.avgCrises}×</td></tr>
            <tr><td><strong>Estimasi Durasi Meja</strong></td><td><strong style="color:var(--gold-bright)">~${r18.avgMinutes} menit</strong> (${r18.minMinutes}–${r18.maxMinutes})</td><td><strong style="color:#4ade80">~${r12.avgMinutes} menit</strong> (${r12.minMinutes}–${r12.maxMinutes})</td></tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function runComparisonStandardVsSimple() {
    const base = readMcConfig();
    const iters = Math.min(1000, parseInt(document.getElementById('mc-iters').value, 10) || 500);
    const rStd = Engine.runMonteCarlo(Object.assign({}, base, { simpleMode: false }), iters);
    const rSim = Engine.runMonteCarlo(Object.assign({}, base, { simpleMode: true }), iters);
    renderMonteCarloResults(rSim);

    document.getElementById('mc-compare-container').innerHTML = `
      <div class="card-panel" style="margin-bottom:14px;">
        <h3 style="margin:0 0 6px; font-size:14.5px; font-weight:800;">⚡ Perbandingan: Mode Standard (v2.2) vs Mode Simpel (Situasi Tag + Dadu Beban) — ${iters} Simulasi</h3>
        <table class="compare-table">
          <thead>
            <tr>
              <th>Metrik</th>
              <th>Standard (Tabel Q1–Q4)</th>
              <th style="color:#38bdf8;">⚡ Mode Simpel (Tag + Dadu)</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Group Win (Stabil+)</strong></td><td>${rStd.groupWinPct}%</td><td><strong style="color:#4ade80">${rSim.groupWinPct}%</strong></td></tr>
            <tr><td><strong>Restrukturisasi (Evaluasi)</strong></td><td>${rStd.evaluasiPct}%</td><td>${rSim.evaluasiPct}%</td></tr>
            <tr><td><strong>Group Lose (Krisis / All Fired)</strong></td><td>${rStd.groupLosePct}%</td><td>${rSim.groupLosePct}%</td></tr>
            <tr><td><strong>Rata-rata Penyintas</strong></td><td>${rStd.avgSurvivors}/${rStd.playerCount} (${rStd.survivalRatePct}%)</td><td>${rSim.avgSurvivors}/${rSim.playerCount} (${rSim.survivalRatePct}%)</td></tr>
            <tr><td><strong>PHK Q1 → Q2 → Q3 → Q4</strong></td><td>${rStd.firedByQuarter[1]} → ${rStd.firedByQuarter[2]} → ${rStd.firedByQuarter[3]} → ${rStd.firedByQuarter[4]}</td><td>${rSim.firedByQuarter[1]} → ${rSim.firedByQuarter[2]} → ${rSim.firedByQuarter[3]} → ${rSim.firedByQuarter[4]}</td></tr>
            <tr><td><strong>Corporate Crisis / Game</strong></td><td>${rStd.avgCrises}×</td><td>${rSim.avgCrises}×</td></tr>
            <tr><td><strong>Proyek Triwulan Sukses</strong></td><td>${rStd.projectSuccessPct}%</td><td>${rSim.projectSuccessPct}% · Fokus Tag Cocok: <strong>${rSim.focusMatchPct ?? 0}%</strong></td></tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMonteCarloResults(res) {
    document.getElementById('mc-metrics').innerHTML = `
      <div class="metric-tile">
        <div class="m-label">Group Win (Stabil+)</div>
        <div class="m-val" style="color:#4ade80">${res.groupWinPct}%</div>
        <div class="m-sub">Eval: ${res.evaluasiPct}% · Krisis: ${res.groupLosePct}%</div>
      </div>
      <div class="metric-tile">
        <div class="m-label">Survival Rate</div>
        <div class="m-val" style="color:#60a5fa">${res.survivalRatePct}%</div>
        <div class="m-sub">${res.avgSurvivors}/${res.playerCount} bertahan (${res.avgFired} fired)</div>
      </div>
      <div class="metric-tile">
        <div class="m-label">Est. Playtime</div>
        <div class="m-val" style="color:${res.avgMinutes > 75 ? '#fbbf24' : '#f1f5f9'}">${res.avgMinutes} mnt</div>
        <div class="m-sub">${res.minMinutes}–${res.maxMinutes} mnt (${res.totalTurns} Turn)</div>
      </div>
      <div class="metric-tile">
        <div class="m-label">Corporate Crisis</div>
        <div class="m-val" style="color:#f87171">${res.avgCrises}×</div>
        <div class="m-sub">Payday: ${res.avgPaydays}× / game</div>
      </div>
      <div class="metric-tile">
        <div class="m-label">${res.focusMatchPct != null ? '⚡ Fokus Tag · Proyek' : "Proyek · Kontradiksi · Ma'af!"}</div>
        <div class="m-val" style="color:${res.focusMatchPct != null ? '#38bdf8' : '#f472b6'}">${res.focusMatchPct != null ? `${res.focusMatchPct}% <span style="font-size:12px;color:var(--muted)">Fokus</span>` : `${res.projectSuccessPct}% <span style="font-size:12px;color:var(--muted)">Proyek</span>`}</div>
        <div class="m-sub">${res.focusMatchPct != null ? `Proyek: ${res.projectSuccessPct}% · ` : ''}Kontradiksi: ${res.avgContradictions}× · Ma'af!: ${res.avgInterrupts}× · OKR: ${res.avgAgendas}</div>
      </div>
    `;

    document.getElementById('mc-trajectory-chart').innerHTML = buildTrajectorySvg(res.avgRepCurve, res.avgKpiCurve);
    document.getElementById('mc-fired-chart').innerHTML = buildFiredBarSvg(res.firedByQuarter);
    document.getElementById('mc-insights').innerHTML = res.insights
      .map((ins) => `<div class="insight-box i-${ins.level}">${ins.text}</div>`)
      .join('');
  }

  function buildTrajectorySvg(repCurve, kpiCurve) {
    const w = 520;
    const h = 215;
    const padL = 34;
    const padR = 14;
    const padT = 14;
    const padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const n = Math.max(1, repCurve.length);

    const xOf = (i) => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const yOf = (val) => padT + plotH - (Math.max(0, Math.min(20, val)) / 20) * plotH;

    const repPts = repCurve.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
    const kpiPts = kpiCurve.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');

    const yStabil = yOf(11);
    const yKrisis = yOf(5);
    const yCrisisTrigger = yOf(3);

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;">
        <rect x="${padL}" y="${padT}" width="${plotW}" height="${yStabil - padT}" fill="#16a34a" opacity="0.14" />
        <rect x="${padL}" y="${yStabil}" width="${plotW}" height="${yKrisis - yStabil}" fill="#eab308" opacity="0.12" />
        <rect x="${padL}" y="${yKrisis}" width="${plotW}" height="${padT + plotH - yKrisis}" fill="#ef4444" opacity="0.16" />

        <line x1="${padL}" y1="${yStabil}" x2="${w - padR}" y2="${yStabil}" stroke="#4ade80" stroke-dasharray="4 3" stroke-width="1" opacity="0.6" />
        <line x1="${padL}" y1="${yCrisisTrigger}" x2="${w - padR}" y2="${yCrisisTrigger}" stroke="#f87171" stroke-dasharray="3 3" stroke-width="1" opacity="0.7" />

        <text x="6" y="${yOf(20) + 4}" font-size="10" fill="#94a3b8">20</text>
        <text x="6" y="${yOf(15) + 4}" font-size="10" fill="#94a3b8">15</text>
        <text x="6" y="${yOf(11) + 4}" font-size="10" fill="#4ade80" font-weight="700">11</text>
        <text x="10" y="${yOf(5) + 4}" font-size="10" fill="#f87171">5</text>
        <text x="10" y="${yOf(0) + 2}" font-size="10" fill="#94a3b8">0</text>

        <polyline fill="none" stroke="#60a5fa" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" points="${repPts}" />
        <polyline fill="none" stroke="#f472b6" stroke-width="2.5" stroke-dasharray="6 4" stroke-linecap="round" points="${kpiPts}" />

        <text x="${padL}" y="${h - 6}" font-size="10" fill="#94a3b8">Turn 1</text>
        <text x="${w / 2 - 14}" y="${h - 6}" font-size="10" fill="#94a3b8">Mid</text>
        <text x="${w - padR - 38}" y="${h - 6}" font-size="10" fill="#94a3b8">Turn ${n}</text>
      </svg>
      <div style="display:flex; gap:16px; font-size:11px; margin-top:6px; color:var(--muted);">
        <span><strong style="color:#60a5fa">━━</strong> Avg Reputasi Perusahaan (0–20)</span>
        <span><strong style="color:#f472b6">┅┅</strong> Avg KPI Penyintas (0–15)</span>
      </div>
    `;
  }

  function buildFiredBarSvg(firedByQ) {
    const vals = [firedByQ[1], firedByQ[2], firedByQ[3], firedByQ[4]];
    const maxVal = Math.max(0.5, ...vals);
    const w = 320;
    const h = 215;
    const barW = 46;
    const gap = 24;
    const startX = 34;
    const baseY = 178;
    const maxH = 135;

    const bars = vals
      .map((v, i) => {
        const bh = Math.max(3, Math.round((v / maxVal) * maxH));
        const x = startX + i * (barW + gap);
        const y = baseY - bh;
        const color = i < 2 ? '#f59e0b' : '#ef4444';
        return `
          <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="6" fill="${color}" />
          <text x="${x + barW / 2}" y="${y - 7}" text-anchor="middle" font-size="11" font-weight="700" fill="#f1f5f9">${v}</text>
          <text x="${x + barW / 2}" y="${baseY + 17}" text-anchor="middle" font-size="12" font-weight="700" fill="#94a3b8">Q${i + 1}</text>
        `;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;">
        <line x1="20" y1="${baseY}" x2="${w - 20}" y2="${baseY}" stroke="rgba(148,163,184,0.28)" stroke-width="1.5" />
        ${bars}
      </svg>
      <div style="font-size:11px; color:var(--muted); margin-top:6px;">Rata-rata manajer dipecat per Triwulan (per game).</div>
    `;
  }

  function setupDbSearch() {
    const input = document.getElementById('db-search');
    if (input) {
      input.addEventListener('input', () => {
        activeDbSearch = input.value.trim().toLowerCase();
        renderCardDatabase(activeDbFilter);
      });
    }
    const tagSel = document.getElementById('db-tag-filter');
    if (tagSel) {
      tagSel.addEventListener('change', () => {
        activeDbTag = tagSel.value || 'all';
        renderCardDatabase(activeDbFilter);
      });
    }
    document.querySelectorAll('#db-view-toggle .vt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeDbView = btn.dataset.view || 'grid';
        document.querySelectorAll('#db-view-toggle .vt-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderCardDatabase(activeDbFilter);
      });
    });
  }

  // --- VISUAL EFFECT IMPACT BAR ---
  function computeCardImpact(card) {
    let kpi = card.kpi || 0;
    let rep = card.rep || 0;
    let attack = 0;
    const chips = [];

    if (card.isCustom) chips.push({ cls: 'custom', text: '★ CUSTOM' });
    if (card.timing === 'INT') chips.push({ cls: 'sabotage', text: "✋ MA'AF! (INT)" });
    if (card.timing === 'NT') chips.push({ cls: 'logic', text: '↻ NT 90°' });

    if (card.condition && card.condition.type) {
      const cMap = {
        self_kpi_zone: `Jika KPI ${(card.condition.zones || []).join('/')}`,
        company_zone: `Jika Corp ${(card.condition.zones || []).join('/')}`,
        tag_count_played: `Jika ${card.condition.count || 2}+ #${card.condition.tag || ''}`,
        after_kpi_zone: `Jika Next ${(card.condition.zones || []).join('/')}`,
        interrupt_tag: `Jika Rival #${card.condition.tag || ''}`
      };
      chips.push({ cls: 'logic', text: cMap[card.condition.type] || 'Syarat Jika' });
    }

    if (card.apply) {
      const a = card.apply;
      if (a.rep) rep += a.rep;
      if (a.allKpi) kpi += a.allKpi;
      if (a.bossRngKpi) attack += Math.abs(a.bossRngKpi) * (a.bossRngCount || 1);
      if (a.lowestKpi) attack += Math.abs(a.lowestKpi);
      if (a.highestKpi) attack += Math.abs(a.highestKpi);
      if (a.warnKritisKpi) attack += Math.abs(a.warnKritisKpi);
      if (a.allBonus) chips.push({ cls: 'shield', text: `+${a.allBonus} Bonus Semua` });
      if (a.highestBonus) chips.push({ cls: 'shield', text: `+${a.highestBonus} Bonus Top` });
      if (a.bossRngDrawKel) chips.push({ cls: 'sabotage', text: '+1 Kel Tunjuk Bos' });
    }

    if (card.effect) {
      const ef = card.effect;
      if (ef.type === 'gain_kpi') kpi += ef.amount || 0;
      else if (ef.type === 'gain_rep') rep += ef.amount || 0;
      else if (ef.type === 'lose_rep') rep -= ef.amount || 0;
      else if (ef.type === 'gain_bonus') chips.push({ cls: 'shield', text: `+${ef.amount || 1} Bonus` });
      else if (ef.type === 'gain_shield') chips.push({ cls: 'shield', text: `🛡️ +${ef.amount || 1} Shield` });
      else if (ef.type === 'mitigate_kelalaian') chips.push({ cls: 'shield', text: `🛡️ Asuransi +${ef.amount || 1}` });
      else if (ef.type === 'shift_blame_highest') {
        kpi += ef.selfGain || 0;
        attack += ef.targetLoss || 1;
        chips.push({ cls: 'sabotage', text: `⚔️ Rival -${ef.targetLoss || 1} KPI` });
      } else if (ef.type === 'lose_kpi') {
        attack += ef.amount || 1;
        chips.push({ cls: 'sabotage', text: `⚔️ Target -${ef.amount || 1} KPI` });
      } else if (ef.type === 'gain_rep_and_bonus') {
        rep += ef.rep || 0;
        chips.push({ cls: 'shield', text: `+${ef.bonus || 1} Bonus` });
      } else if (ef.type === 'gain_kpi_and_bonus') {
        kpi += ef.kpi || 0;
        chips.push({ cls: 'shield', text: `+${ef.bonus || 1} Bonus` });
      } else if (ef.type === 'heal_kritis_all') {
        chips.push({ cls: 'shield', text: `💚 Kritis +${ef.kpiGain || ef.amount || 1} KPI` });
      } else if (ef.type === 'force_draw_kel') {
        attack += ef.amount || 1;
        chips.push({ cls: 'sabotage', text: `🃏 +${ef.amount || 1} Kelalaian` });
      } else if (ef.type === 'steal_bonus') {
        attack += ef.amount || 1;
        chips.push({ cls: 'sabotage', text: `💰 Curi ${ef.amount || 1} Bonus` });
      } else if (ef.type === 'nt_shield_self') {
        chips.push({ cls: 'shield', text: `🛡️ +${ef.shieldAmount || 1} Shield NT` });
      } else if (ef.type === 'nt_punish_rival' || ef.type === 'nt_punish_highest') {
        attack += ef.kpiLoss || 2;
        chips.push({ cls: 'sabotage', text: `⚔️ -${ef.kpiLoss || 2} KPI & +1 Kel` });
      } else if (ef.type === 'nt_reorder_first_and_ding') {
        attack += ef.kpiLoss || 1;
        chips.push({ cls: 'sabotage', text: `↻ Maju #1 & -${ef.kpiLoss || 1}` });
      } else if (ef.type === 'interrupt_counter') {
        if (ef.kpiLoss) attack += ef.kpiLoss;
        if (ef.selfGain) kpi += ef.selfGain;
        if (ef.stealBonus) chips.push({ cls: 'sabotage', text: `💰 Curi ${ef.stealBonus}B` });
      }
      if (ef.sticky && Data.STICKY_NOTES && Data.STICKY_NOTES[ef.sticky]) {
        chips.push({ cls: 'sticky', text: `📌 ${Data.STICKY_NOTES[ef.sticky].label}` });
      }
    }

    return { kpi, rep, attack, chips };
  }

  function buildBipolarBar(label, val, maxAbs, posCls, negCls) {
    const clamped = Math.max(-maxAbs, Math.min(maxAbs, val));
    const pct = (Math.abs(clamped) / maxAbs) * 50;
    const fillStyle =
      clamped >= 0
        ? `left:50%; width:${pct.toFixed(1)}%;`
        : `left:${(50 - pct).toFixed(1)}%; width:${pct.toFixed(1)}%;`;
    const fillCls = clamped >= 0 ? posCls : negCls;
    const numCls = val > 0 ? 'pos' : val < 0 ? 'neg' : 'neu';
    const numTxt = val > 0 ? `+${val}` : `${val}`;
    return `
      <div class="eb-row">
        <span class="eb-label">${label}</span>
        <div class="eb-track">
          <div class="eb-mid"></div>
          ${val !== 0 ? `<div class="eb-fill ${fillCls}" style="${fillStyle}"></div>` : ''}
        </div>
        <span class="eb-num ${numCls}">${numTxt}</span>
      </div>
    `;
  }

  function renderEffectBarHtml(card, compact) {
    if (!card) return '';
    const imp = computeCardImpact(card);
    const maxScale = 4;
    let html = `<div class="effect-bar-box ${compact ? 'compact' : ''}">`;
    html += buildBipolarBar('KPI', imp.kpi, maxScale, 'pos-kpi', 'neg-kpi');
    html += buildBipolarBar('REP', imp.rep, maxScale, 'pos-rep', 'neg-rep');
    if (imp.attack > 0) {
      const pct = Math.min(100, (imp.attack / 4) * 100);
      html += `
        <div class="eb-row">
          <span class="eb-label">SERANG</span>
          <div class="eb-track">
            <div class="eb-fill pos-atk" style="left:0; width:${pct.toFixed(1)}%;"></div>
          </div>
          <span class="eb-num neg">-${imp.attack}</span>
        </div>
      `;
    }
    if (imp.chips.length > 0) {
      html += `<div class="eb-chips">${imp.chips.map((c) => `<span class="eb-chip ${c.cls}">${c.text}</span>`).join('')}</div>`;
    }
    html += '</div>';
    return html;
  }

  // --- CARD CREATOR STUDIO ---
  const LEVEL_OPTIONS_BY_CAT = {
    kinerja: [
      { value: 'Sempurna', label: 'Sempurna (Top)' },
      { value: 'Baik', label: 'Baik (Formula 1)' },
      { value: 'Standar', label: 'Standar' }
    ],
    kelalaian: [
      { value: 'Ringan', label: 'Ringan (Kontradiksi: Combo Batal)' },
      { value: 'Berat', label: 'Berat (Kontradiksi: Aksi Batal & Proyek -1)' },
      { value: 'Fatal', label: 'Fatal (Kontradiksi: Kinerja -1 KPI & 0 Rep)' }
    ],
    sikap: [
      { value: 'TT', label: 'TT (This Turn — Langsung)' },
      { value: 'INT', label: "INT (Interupsi MA'AF, PAK!)" },
      { value: 'NT', label: 'NT (Next Turn — Putar 90°)' }
    ],
    situasi: [
      { value: 'Krisis', label: 'Krisis / Tekanan Kantor' },
      { value: 'Peluang', label: 'Peluang / Angin Segar' }
    ]
  };

  function syncCreatorLevelOptions(cat, desiredVal) {
    const sel = document.getElementById('cc-level');
    if (!sel) return;
    const opts = LEVEL_OPTIONS_BY_CAT[cat] || LEVEL_OPTIONS_BY_CAT.kinerja;
    sel.innerHTML = opts.map((o) => `<option value="${o.value}">${o.label}</option>`).join('');
    if (desiredVal && opts.some((o) => o.value === desiredVal)) {
      sel.value = desiredVal;
    }
    const isSit = cat === 'situasi';
    const stdRow = document.getElementById('cc-stats-standard');
    const sitRow = document.getElementById('cc-stats-situasi');
    const logicBox = document.getElementById('cc-logic-box');
    if (stdRow) stdRow.style.display = isSit ? 'none' : '';
    if (sitRow) sitRow.style.display = isSit ? '' : 'none';
    if (logicBox) logicBox.style.display = isSit ? 'none' : '';
  }

  function buildCardFromCreatorForm() {
    const editId = (document.getElementById('cc-editing-id')?.value || '').trim();
    const category = document.getElementById('cc-category')?.value || 'kinerja';
    const tag = document.getElementById('cc-tag')?.value || 'Dokumen';
    const levelVal = document.getElementById('cc-level')?.value || 'Baik';
    const copies = Math.max(1, Math.min(5, parseInt(document.getElementById('cc-copies')?.value, 10) || 1));
    const name = (document.getElementById('cc-name')?.value || '').trim() || 'Kartu Kustom Baru';

    if (category === 'situasi') {
      const sRep = parseInt(document.getElementById('cc-sit-rep')?.value, 10) || 0;
      const sAllKpi = parseInt(document.getElementById('cc-sit-allkpi')?.value, 10) || 0;
      const sRng = parseInt(document.getElementById('cc-sit-rng')?.value, 10) || 0;
      const apply = {};
      const parts = [];
      if (sRep !== 0) {
        apply.rep = sRep;
        parts.push(`${sRep > 0 ? '+' : ''}${sRep} Reputasi Perusahaan`);
      }
      if (sAllKpi !== 0) {
        apply.allKpi = sAllKpi;
        parts.push(`Semua manajer ${sAllKpi > 0 ? '+' : ''}${sAllKpi} KPI`);
      }
      if (sRng !== 0) {
        apply.bossRngKpi = sRng;
        apply.bossRngCount = 1;
        parts.push(`Tunjuk Bos (Acak) 1 manajer ${sRng} KPI`);
      }
      const autoText = parts.length > 0 ? parts.join(' & ') + '.' : 'Hari tenang tanpa perubahan KPI/Rep.';
      const manualInput = document.getElementById('cc-effect-text');
      const effectText = ccManualEffectText && manualInput?.value.trim() ? manualInput.value.trim() : autoText;
      if (!ccManualEffectText && manualInput) manualInput.value = autoText;

      return {
        id: editId || `custom_sit_${Date.now()}`,
        category: 'situasi',
        name,
        tag,
        level: levelVal,
        formula: 'F2',
        copies,
        apply,
        effectText,
        isCustom: true
      };
    }

    const kpi = parseInt(document.getElementById('cc-kpi')?.value, 10) || 0;
    const rep = parseInt(document.getElementById('cc-rep')?.value, 10) || 0;
    const condType = document.getElementById('cc-cond-type')?.value || 'none';
    const effType = document.getElementById('cc-effect-type')?.value || 'none';
    const amt = parseInt(document.getElementById('cc-eff-amt')?.value, 10) || 1;
    const stickyId = document.getElementById('cc-sticky-id')?.value || 'revisi';
    const stickyMeta = Data.STICKY_NOTES && Data.STICKY_NOTES[stickyId];

    // Compile Condition object & readable text
    let condition = null;
    let conditionText = 'Langsung';
    let timing = category === 'sikap' ? levelVal : 'TT';

    switch (condType) {
      case 'self_kritis':
        condition = { type: 'self_kpi_zone', zones: ['Kritis'] };
        conditionText = 'Jika KPI Anda Kritis (1–5)';
        break;
      case 'self_pengawasan':
        condition = { type: 'self_kpi_zone', zones: ['Pengawasan', 'Kritis'] };
        conditionText = 'Jika KPI Anda Pengawasan/Kritis (≤ 10)';
        break;
      case 'self_aman':
        condition = { type: 'self_kpi_zone', zones: ['Aman'] };
        conditionText = 'Jika KPI Anda Aman (11–15)';
        break;
      case 'company_low':
        condition = { type: 'company_zone', zones: ['Evaluasi', 'Krisis'] };
        conditionText = 'Jika Perusahaan Evaluasi/Krisis (≤ 10)';
        break;
      case 'company_high':
        condition = { type: 'company_zone', zones: ['Stabil', 'Sangat Baik'] };
        conditionText = 'Jika Perusahaan Stabil/Sangat Baik';
        break;
      case 'tag_combo':
        condition = { type: 'tag_count_played', tag, count: 2 };
        conditionText = `Jika main 2+ kartu #${tag}`;
        break;
      case 'next_safe':
        condition = { type: 'after_kpi_zone', zones: ['Aman', 'Pengawasan'] };
        conditionText = 'Jika Manajer berikutnya Aman/Pengawasan';
        break;
      case 'interrupt_tag':
        condition = { type: 'interrupt_tag', tag };
        conditionText = `MA'AF, PAK! Saat rival main #${tag}`;
        timing = 'INT';
        break;
      default:
        break;
    }

    // Compile Effect mechanism object & readable text
    let effect = null;
    let effDesc = '';
    if (timing === 'INT') {
      effect = { type: 'interrupt_counter', kpiLoss: amt, sticky: stickyId };
      effDesc = `Rival -${amt} KPI & tempel [${stickyMeta ? stickyMeta.label : stickyId}].`;
    } else {
      switch (effType) {
        case 'gain_kpi':
          effect = { type: 'gain_kpi', amount: amt };
          effDesc = `Maka +${amt} KPI ekstra.`;
          break;
        case 'gain_rep':
          effect = { type: 'gain_rep', amount: amt };
          effDesc = `Maka +${amt} Reputasi Perusahaan ekstra.`;
          break;
        case 'lose_rep':
          effect = { type: 'lose_rep', amount: amt };
          effDesc = `Maka -${amt} Reputasi Perusahaan.`;
          break;
        case 'gain_bonus':
          effect = { type: 'gain_bonus', amount: amt };
          effDesc = `Maka +${amt} Token Bonus.`;
          break;
        case 'gain_shield':
          effect = { type: 'gain_shield', amount: amt };
          effDesc = `Maka +${amt} KPI Shield (Tameng).`;
          break;
        case 'mitigate_kelalaian':
          effect = { type: 'mitigate_kelalaian', amount: amt };
          effDesc = `Asuransi 1× Kontradiksi & redam +${amt} KPI Kelalaian.`;
          break;
        case 'shift_blame_highest':
          effect = { type: 'shift_blame_highest', selfGain: 1, targetLoss: amt };
          effDesc = `Lempar Salah: Anda +1 KPI, rival KPI tertinggi -${amt} KPI.`;
          break;
        case 'lose_kpi_next':
          effect = { type: 'lose_kpi', target: 'after_you', amount: amt };
          effDesc = `Maka Manajer setelah Anda -${amt} KPI.`;
          break;
        case 'lose_kpi_rng':
          effect = { type: 'lose_kpi', target: 'boss_rng_other', amount: amt };
          effDesc = `Maka Tunjuk Bos (Acak) 1 Manajer -${amt} KPI.`;
          break;
        case 'apply_sticky':
          effect = { type: 'apply_sticky', sticky: stickyId };
          effDesc = `Tempel Sticky Note [${stickyMeta ? stickyMeta.label : stickyId}] ke rival tertinggi.`;
          break;
        case 'force_draw_kel':
          effect = { type: 'force_draw_kel', target: 'highest', amount: amt };
          effDesc = `Paksa rival tertinggi tarik +${amt} Kelalaian.`;
          break;
        case 'steal_bonus':
          effect = { type: 'steal_bonus', amount: amt };
          effDesc = `Curi ${amt} Token Bonus dari rival KPI tertinggi.`;
          break;
        case 'heal_kritis_all':
          effect = { type: 'heal_kritis_all', kpiGain: amt };
          effDesc = `Semua manajer Kritis (1–5) +${amt} KPI.`;
          break;
        case 'nt_shield_self':
          timing = 'NT';
          effect = { type: 'nt_shield_self', shieldAmount: amt };
          effDesc = `[NT 90°] +${amt} KPI Shield di turn berikutnya.`;
          break;
        case 'nt_punish_rival':
          timing = 'NT';
          effect = { type: 'nt_punish_rival', kpiLoss: amt };
          effDesc = `[NT 90°] Rival berikutnya buka Kelalaian → -${amt} KPI & +1 Kelalaian.`;
          break;
        default:
          break;
      }
    }

    const statParts = [];
    if (kpi !== 0) statParts.push(`${kpi > 0 ? '+' : ''}${kpi} KPI`);
    if (rep !== 0) statParts.push(`${rep > 0 ? '+' : ''}${rep} Rep`);
    const autoText = [statParts.join(', '), effDesc].filter(Boolean).join('. ') || 'Kartu tanpa efek tambahan.';

    const manualInput = document.getElementById('cc-effect-text');
    const effectText = ccManualEffectText && manualInput?.value.trim() ? manualInput.value.trim() : autoText;
    if (!ccManualEffectText && manualInput) manualInput.value = autoText;

    const formula = condition || effect ? 'F1' : 'F2';
    return {
      id: editId || `custom_${category.slice(0, 3)}_${Date.now()}`,
      category,
      name,
      level: category === 'sikap' ? timing : levelVal,
      tag,
      kpi,
      rep,
      timing,
      formula,
      copies,
      condition,
      conditionText,
      effect,
      effectText,
      isCustom: true
    };
  }

  function updateCreatorLivePreview() {
    const kpiSlider = document.getElementById('cc-kpi');
    const repSlider = document.getElementById('cc-rep');
    const amtSlider = document.getElementById('cc-eff-amt');
    if (kpiSlider) {
      const v = parseInt(kpiSlider.value, 10) || 0;
      document.getElementById('cc-kpi-val').textContent = v > 0 ? `+${v}` : `${v}`;
    }
    if (repSlider) {
      const v = parseInt(repSlider.value, 10) || 0;
      document.getElementById('cc-rep-val').textContent = v > 0 ? `+${v}` : `${v}`;
    }
    if (amtSlider) {
      document.getElementById('cc-eff-amt-val').textContent = amtSlider.value;
    }
    const sitRep = document.getElementById('cc-sit-rep');
    const sitAll = document.getElementById('cc-sit-allkpi');
    const sitRng = document.getElementById('cc-sit-rng');
    if (sitRep) document.getElementById('cc-sit-rep-val').textContent = sitRep.value > 0 ? `+${sitRep.value}` : sitRep.value;
    if (sitAll) document.getElementById('cc-sit-allkpi-val').textContent = sitAll.value > 0 ? `+${sitAll.value}` : sitAll.value;
    if (sitRng) document.getElementById('cc-sit-rng-val').textContent = sitRng.value;

    const previewCard = buildCardFromCreatorForm();
    const slot = document.getElementById('cc-live-card-slot');
    const barSlot = document.getElementById('cc-live-effect-bar');
    if (slot) slot.innerHTML = renderCardHtml(previewCard, false);
    if (barSlot) barSlot.innerHTML = renderEffectBarHtml(previewCard, false);
  }

  function openCreatorWithCard(card, asClone) {
    const panel = document.getElementById('card-creator-panel');
    if (!panel) return;
    panel.style.display = 'block';
    ccManualEffectText = false;

    const cat = ['kinerja', 'kelalaian', 'sikap', 'situasi'].includes(card.category) ? card.category : 'kinerja';
    document.getElementById('cc-editing-id').value = card.isCustom && !asClone ? card.id : '';
    document.getElementById('cc-category').value = cat;
    document.getElementById('cc-tag').value = card.tag || 'Dokumen';
    syncCreatorLevelOptions(cat, cat === 'sikap' ? card.timing || 'TT' : card.level);
    document.getElementById('cc-name').value = asClone ? `${card.name} (Mod)` : card.name;
    document.getElementById('cc-copies').value = card.copies || 1;

    if (cat === 'situasi') {
      const a = card.apply || {};
      document.getElementById('cc-sit-rep').value = a.rep || 0;
      document.getElementById('cc-sit-allkpi').value = a.allKpi || 0;
      document.getElementById('cc-sit-rng').value = a.bossRngKpi || 0;
    } else {
      document.getElementById('cc-kpi').value = card.kpi || 0;
      document.getElementById('cc-rep').value = card.rep || 0;

      // Map condition back to dropdown
      let condVal = 'none';
      if (card.condition) {
        const ct = card.condition.type;
        const z = card.condition.zones || [];
        if (ct === 'self_kpi_zone') condVal = z.includes('Aman') ? 'self_aman' : z.includes('Pengawasan') ? 'self_pengawasan' : 'self_kritis';
        else if (ct === 'company_zone') condVal = z.includes('Stabil') ? 'company_high' : 'company_low';
        else if (ct === 'tag_count_played') condVal = 'tag_combo';
        else if (ct === 'after_kpi_zone') condVal = 'next_safe';
        else if (ct === 'interrupt_tag') condVal = 'interrupt_tag';
      }
      document.getElementById('cc-cond-type').value = condVal;

      // Map effect back to dropdown
      let effVal = 'none';
      let amt = 1;
      if (card.effect) {
        const ef = card.effect;
        if (ef.type === 'lose_kpi') {
          effVal = ef.target === 'after_you' ? 'lose_kpi_next' : 'lose_kpi_rng';
          amt = ef.amount || 1;
        } else if (
          ['gain_kpi', 'gain_rep', 'lose_rep', 'gain_bonus', 'gain_shield', 'mitigate_kelalaian', 'shift_blame_highest', 'apply_sticky', 'force_draw_kel', 'steal_bonus', 'heal_kritis_all', 'nt_shield_self', 'nt_punish_rival'].includes(ef.type)
        ) {
          effVal = ef.type;
          amt = ef.amount || ef.targetLoss || ef.kpiGain || ef.shieldAmount || ef.kpiLoss || 1;
        }
        if (ef.sticky) document.getElementById('cc-sticky-id').value = ef.sticky;
      }
      document.getElementById('cc-effect-type').value = effVal;
      document.getElementById('cc-eff-amt').value = Math.max(1, Math.min(3, amt));
    }

    if (card.effectText) {
      document.getElementById('cc-effect-text').value = card.effectText;
      ccManualEffectText = true;
    }
    document.getElementById('cc-status-msg').textContent = asClone
      ? 'Mode Duplikat — ubah nilai lalu klik Simpan ke Deck!'
      : 'Mode Edit Kartu Kustom';
    updateCreatorLivePreview();
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function resetCreatorForm() {
    ccManualEffectText = false;
    document.getElementById('cc-editing-id').value = '';
    document.getElementById('cc-category').value = 'kinerja';
    document.getElementById('cc-tag').value = 'Dokumen';
    syncCreatorLevelOptions('kinerja', 'Baik');
    document.getElementById('cc-name').value = Data.generateCardName('kinerja', 'Dokumen');
    document.getElementById('cc-copies').value = 1;
    document.getElementById('cc-kpi').value = 1;
    document.getElementById('cc-rep').value = 1;
    document.getElementById('cc-cond-type').value = 'none';
    document.getElementById('cc-effect-type').value = 'none';
    document.getElementById('cc-eff-amt').value = 1;
    document.getElementById('cc-sticky-id').value = 'revisi';
    document.getElementById('cc-status-msg').textContent = '';
    updateCreatorLivePreview();
  }

  function setupCardCreator() {
    const panel = document.getElementById('card-creator-panel');
    if (!panel) return;
    syncCreatorLevelOptions('kinerja', 'Baik');
    document.getElementById('cc-name').value = Data.generateCardName('kinerja', 'Dokumen');
    updateCreatorLivePreview();

    document.getElementById('btn-toggle-creator').addEventListener('click', () => {
      const opening = panel.style.display === 'none';
      panel.style.display = opening ? 'block' : 'none';
      if (opening) updateCreatorLivePreview();
    });

    document.getElementById('btn-creator-close').addEventListener('click', () => {
      panel.style.display = 'none';
    });

    document.getElementById('btn-gen-name').addEventListener('click', () => {
      const cat = document.getElementById('cc-category').value;
      const tag = document.getElementById('cc-tag').value;
      document.getElementById('cc-name').value = Data.generateCardName(cat, tag);
      updateCreatorLivePreview();
    });

    document.getElementById('btn-creator-random-all').addEventListener('click', () => {
      ccManualEffectText = false;
      const cats = ['kinerja', 'kelalaian', 'sikap', 'situasi'];
      const tags = ['Dokumen', 'Politisi', 'Operasional', 'Keuangan'];
      const cat = cats[Math.floor(Math.random() * cats.length)];
      const tag = tags[Math.floor(Math.random() * tags.length)];
      document.getElementById('cc-editing-id').value = '';
      document.getElementById('cc-category').value = cat;
      document.getElementById('cc-tag').value = tag;
      const lvlOpts = LEVEL_OPTIONS_BY_CAT[cat];
      syncCreatorLevelOptions(cat, lvlOpts[Math.floor(Math.random() * lvlOpts.length)].value);
      document.getElementById('cc-name').value = Data.generateCardName(cat, tag);

      if (cat === 'kinerja') {
        document.getElementById('cc-kpi').value = 1 + Math.floor(Math.random() * 2);
        document.getElementById('cc-rep').value = Math.floor(Math.random() * 3);
        const conds = ['none', 'company_low', 'self_kritis', 'tag_combo'];
        const effs = ['none', 'gain_rep', 'gain_bonus', 'gain_shield'];
        document.getElementById('cc-cond-type').value = conds[Math.floor(Math.random() * conds.length)];
        document.getElementById('cc-effect-type').value = effs[Math.floor(Math.random() * effs.length)];
      } else if (cat === 'kelalaian') {
        document.getElementById('cc-kpi').value = -(1 + Math.floor(Math.random() * 3));
        document.getElementById('cc-rep').value = -Math.floor(Math.random() * 3);
        const conds = ['none', 'next_safe', 'self_aman'];
        const effs = ['none', 'lose_kpi_next', 'lose_rep'];
        document.getElementById('cc-cond-type').value = conds[Math.floor(Math.random() * conds.length)];
        document.getElementById('cc-effect-type').value = effs[Math.floor(Math.random() * effs.length)];
      } else if (cat === 'sikap') {
        document.getElementById('cc-kpi').value = Math.floor(Math.random() * 2);
        document.getElementById('cc-rep').value = Math.floor(Math.random() * 2) - 1;
        const effs = ['mitigate_kelalaian', 'shift_blame_highest', 'apply_sticky', 'steal_bonus', 'nt_shield_self'];
        document.getElementById('cc-cond-type').value = Math.random() < 0.25 ? 'interrupt_tag' : 'none';
        document.getElementById('cc-effect-type').value = effs[Math.floor(Math.random() * effs.length)];
      } else {
        document.getElementById('cc-sit-rep').value = Math.floor(Math.random() * 5) - 2;
        document.getElementById('cc-sit-allkpi').value = Math.floor(Math.random() * 3) - 1;
        document.getElementById('cc-sit-rng').value = -Math.floor(Math.random() * 3);
      }
      document.getElementById('cc-eff-amt').value = 1 + Math.floor(Math.random() * 2);
      document.getElementById('cc-status-msg').textContent = '🎲 Kartu acak siap diedit atau disimpan!';
      updateCreatorLivePreview();
    });

    document.getElementById('cc-category').addEventListener('change', (e) => {
      ccManualEffectText = false;
      const cat = e.target.value;
      syncCreatorLevelOptions(cat);
      if (cat === 'kelalaian') {
        document.getElementById('cc-kpi').value = -2;
        document.getElementById('cc-rep').value = -1;
      } else if (cat === 'kinerja') {
        document.getElementById('cc-kpi').value = 1;
        document.getElementById('cc-rep').value = 1;
      } else if (cat === 'sikap') {
        document.getElementById('cc-kpi').value = 0;
        document.getElementById('cc-rep').value = 0;
      }
      document.getElementById('cc-name').value = Data.generateCardName(cat, document.getElementById('cc-tag').value);
      updateCreatorLivePreview();
    });

    ['cc-name', 'cc-tag', 'cc-level', 'cc-copies', 'cc-kpi', 'cc-rep', 'cc-cond-type', 'cc-effect-type', 'cc-eff-amt', 'cc-sticky-id', 'cc-sit-rep', 'cc-sit-allkpi', 'cc-sit-rng'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        if (id !== 'cc-name' && id !== 'cc-copies') ccManualEffectText = false;
        updateCreatorLivePreview();
      });
      el.addEventListener('change', () => {
        if (id !== 'cc-name' && id !== 'cc-copies') ccManualEffectText = false;
        updateCreatorLivePreview();
      });
    });

    document.getElementById('cc-effect-text').addEventListener('input', () => {
      ccManualEffectText = true;
      updateCreatorLivePreview();
    });

    document.getElementById('btn-cc-save').addEventListener('click', () => {
      const card = buildCardFromCreatorForm();
      Data.saveCustomCard(card);
      document.getElementById('cc-editing-id').value = '';
      document.getElementById('cc-status-msg').textContent = `✓ "${card.name}" tersimpan ke deck ${card.category.toUpperCase()}! (Aktif di Game Baru & Simulasi)`;
      renderCardDatabase(activeDbFilter);
    });

    document.getElementById('btn-cc-copy-js').addEventListener('click', () => {
      const card = buildCardFromCreatorForm();
      const snippet = JSON.stringify(card, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(snippet).then(() => {
          document.getElementById('cc-status-msg').textContent = '📋 JSON/JS kartu berhasil di-copy ke clipboard!';
        });
      } else {
        document.getElementById('cc-status-msg').textContent = 'Kartu siap disalin dari console.';
      }
    });

    document.getElementById('btn-cc-reset').addEventListener('click', resetCreatorForm);
  }

  // --- CARD DATABASE BROWSER (GRID + LIST VIEW + EFFECT BAR) ---
  function renderCardDatabase(filter) {
    activeDbFilter = filter;
    dbCardLookup.clear();
    const allCards = [
      ...Data.KINERJA_TEMPLATES,
      ...Data.KELALAIAN_TEMPLATES,
      ...Data.SIKAP_TEMPLATES,
      ...Data.SITUASI_TEMPLATES,
      ...Data.CEO_CARDS,
      ...Data.INDUSTRI_CARDS,
      ...Data.DEPARTEMEN_CARDS
    ];
    allCards.forEach((c) => dbCardLookup.set(c.id, c));

    const customCount = allCards.filter((c) => c.isCustom).length;
    const heading = document.getElementById('db-heading');
    if (heading) {
      heading.textContent = `Database Kartu Playtest (${allCards.length} Total${customCount > 0 ? ` · ${customCount} Custom` : ''})`;
    }

    const categories = [
      { id: 'all', label: `Semua (${allCards.length})` },
      ...(customCount > 0 ? [{ id: 'custom', label: `★ Custom (${customCount})` }] : []),
      { id: 'kinerja', label: `Kinerja (${Data.KINERJA_TEMPLATES.length})` },
      { id: 'kelalaian', label: `Kelalaian (${Data.KELALAIAN_TEMPLATES.length})` },
      { id: 'sikap', label: `Aksi/Sikap (${Data.SIKAP_TEMPLATES.length})` },
      { id: 'situasi', label: `Situasi (${Data.SITUASI_TEMPLATES.length})` },
      { id: 'ceo', label: `CEO (${Data.CEO_CARDS.length})` },
      { id: 'industri', label: `Industri (${Data.INDUSTRI_CARDS.length})` },
      { id: 'departemen', label: `Departemen (${Data.DEPARTEMEN_CARDS.length})` }
    ];

    document.getElementById('db-filters').innerHTML = categories
      .map(
        (c) =>
          `<button class="btn btn-sm ${filter === c.id ? 'btn-accent' : 'btn-ghost'}" data-cat="${c.id}">${c.label}</button>`
      )
      .join('');

    document.querySelectorAll('#db-filters button').forEach((btn) => {
      btn.addEventListener('click', () => renderCardDatabase(btn.dataset.cat));
    });

    let visible =
      filter === 'all'
        ? allCards
        : filter === 'custom'
        ? allCards.filter((c) => c.isCustom)
        : allCards.filter((c) => c.category === filter);

    if (activeDbTag !== 'all') {
      visible = visible.filter((c) => c.tag === activeDbTag);
    }

    if (activeDbSearch) {
      visible = visible.filter((c) => {
        const hay = `${c.name} ${c.tag || ''} ${c.level || ''} ${c.timing || ''} ${c.effectText || ''} ${c.conditionText || ''}`.toLowerCase();
        return hay.includes(activeDbSearch);
      });
    }

    const container = document.getElementById('db-container');
    if (!container) return;

    if (visible.length === 0) {
      container.innerHTML = '<div style="color:var(--muted);font-size:13px;padding:12px;">Tidak ada kartu yang cocok dengan filter / pencarian.</div>';
      return;
    }

    if (activeDbView === 'list') {
      container.innerHTML = `
        <div class="db-table-wrap">
          <table class="db-table">
            <thead>
              <tr>
                <th>Nama Kartu &amp; Tag</th>
                <th>Kategori / Level</th>
                <th style="min-width:205px;">Effect Impact Bar</th>
                <th>Syarat &amp; Efek (Jika → Maka)</th>
                <th>Qty</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${visible
                .map((c) => {
                  const canEdit = ['kinerja', 'kelalaian', 'sikap', 'situasi'].includes(c.category);
                  const condHtml =
                    c.conditionText && c.conditionText !== 'Langsung'
                      ? `<div class="db-logic-cond">${c.conditionText}</div>`
                      : '';
                  return `
                    <tr>
                      <td>
                        <div style="font-weight:800; color:var(--ink);">${c.name}</div>
                        <div style="display:flex; gap:5px; margin-top:3px; flex-wrap:wrap;">
                          ${c.tag ? `<span class="tag-badge">#${c.tag}</span>` : ''}
                          ${c.formula ? `<span class="tag-badge">${c.formula}</span>` : ''}
                          ${c.isCustom ? '<span class="eb-chip custom">★ CUSTOM</span>' : ''}
                        </div>
                      </td>
                      <td>
                        <span class="db-cat-pill c-${c.category}">${c.category}</span>
                        <div style="font-size:11px; color:var(--muted); margin-top:3px;">${c.level || c.timing || '—'}</div>
                      </td>
                      <td>${renderEffectBarHtml(c, true)}</td>
                      <td class="db-logic-cell">
                        ${condHtml}
                        <div>${c.effectText || '—'}</div>
                      </td>
                      <td style="font-weight:800; color:var(--ink-soft);">×${c.copies || 1}</td>
                      <td>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">
                          ${
                            canEdit
                              ? `<button class="btn btn-ghost btn-sm db-act-clone" data-id="${c.id}">${c.isCustom ? 'Edit' : 'Mod'}</button>`
                              : '<span style="color:var(--muted);font-size:11px;">Modul</span>'
                          }
                          ${
                            c.isCustom
                              ? `<button class="btn btn-danger btn-sm db-act-del" data-id="${c.id}">Hapus</button>`
                              : ''
                          }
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
      container.innerHTML = `
        <div class="db-grid">
          ${visible
            .map((c) => {
              const canEdit = ['kinerja', 'kelalaian', 'sikap', 'situasi'].includes(c.category);
              return `
                <div class="db-card-wrap">
                  ${renderCardHtml(c, false)}
                  ${renderEffectBarHtml(c, true)}
                  <div class="db-card-actions">
                    <span style="font-size:10.5px; color:var(--muted); font-weight:700;">×${c.copies || 1} di deck</span>
                    <div style="display:flex; gap:5px;">
                      ${
                        canEdit
                          ? `<button class="btn btn-ghost btn-sm db-act-clone" data-id="${c.id}" style="padding:3px 8px; font-size:11px;">${c.isCustom ? 'Edit' : 'Duplikat / Mod'}</button>`
                          : ''
                      }
                      ${
                        c.isCustom
                          ? `<button class="btn btn-danger btn-sm db-act-del" data-id="${c.id}" style="padding:3px 8px; font-size:11px;">Hapus</button>`
                          : ''
                      }
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    container.querySelectorAll('.db-act-clone').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = dbCardLookup.get(btn.dataset.id);
        if (card) openCreatorWithCard(card, !card.isCustom);
      });
    });

    container.querySelectorAll('.db-act-del').forEach((btn) => {
      btn.addEventListener('click', () => {
        Data.deleteCustomCard(btn.dataset.id);
        renderCardDatabase(activeDbFilter);
      });
    });
  }

  // --- INTERACTIVE RULEBOOK READER (v3.0 & v2.2 SWITCHER) ---
  let activeRulebookEdition = 'v3';

  function setupRulebook() {
    if (!window.BoedakRulebook && !window.BoedakRulebookV3) return;
    const searchInput = document.getElementById('rb-search');
    const printBtn = document.getElementById('btn-rb-print');

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        renderRulebook(searchInput.value.trim().toLowerCase());
      });
    }
    if (printBtn) {
      printBtn.addEventListener('click', () => window.print());
    }
    document.querySelectorAll('#rb-edition-toggle .vt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRulebookEdition = btn.dataset.ed || 'v3';
        document.querySelectorAll('#rb-edition-toggle .vt-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        const badge = document.getElementById('rb-ver-badge');
        if (badge) badge.textContent = activeRulebookEdition === 'v3' ? 'v3.0' : 'v2.2';
        renderRulebook((searchInput?.value || '').trim().toLowerCase());
      });
    });
    renderRulebook('');
  }

  function renderRulebook(query) {
    const rb = activeRulebookEdition === 'v3' && window.BoedakRulebookV3
      ? window.BoedakRulebookV3
      : window.BoedakRulebook;
    const tocEl = document.getElementById('rb-toc');
    const contentEl = document.getElementById('rb-content');
    if (!rb || !tocEl || !contentEl) return;

    const visible = query
      ? rb.sections.filter((s) => `${s.title} ${s.short} ${s.html.replace(/<[^>]+>/g, ' ')}`.toLowerCase().includes(query))
      : rb.sections;

    tocEl.innerHTML = visible
      .map(
        (s, idx) => `
          <button class="rb-toc-btn ${idx === 0 ? 'active' : ''}" data-target="${s.id}">
            <span class="rb-toc-num">${s.num}</span>
            <span>${s.short}</span>
          </button>
        `
      )
      .join('');

    tocEl.querySelectorAll('.rb-toc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocEl.querySelectorAll('.rb-toc-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const sec = document.getElementById(btn.dataset.target);
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    const heroHtml = `
      <div class="rb-hero">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <h2>Boedak Berdasi — Master Rulebook</h2>
          <span class="version-pill">${rb.version}</span>
        </div>
        <p class="rb-hero-sub">${rb.subtitle}</p>
        <div class="rb-meta-grid">
          ${rb.meta.map((m) => `<div class="rb-meta-item"><span>${m.label}</span><strong>${m.val}</strong></div>`).join('')}
        </div>
      </div>
    `;

    const sectionsHtml =
      visible.length > 0
        ? visible
            .map(
              (s) => `
                <article class="card-panel rb-section" id="${s.id}">
                  <div class="rb-sec-head">
                    <span class="rb-sec-num">${s.num}</span>
                    <h3>${s.title}</h3>
                  </div>
                  <div class="rb-body">${s.html}</div>
                </article>
              `
            )
            .join('')
        : '<div class="card-panel" style="color:var(--muted); font-size:13px;">Tidak ada bagian rulebook yang cocok dengan pencarian tersebut.</div>';

    contentEl.innerHTML = heroHtml + sectionsHtml;
  }

  document.addEventListener('DOMContentLoaded', init);
})();
