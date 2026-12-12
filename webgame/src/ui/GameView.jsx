import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Game, TH_ICON, MEMO_NAME, DEP_BY_KEY, DIE_NAME, ZONE_NAME } from '../engine/engine.js';
import { runBots, BOT_STYLES } from '../engine/bot.js';
import CARDS from '../data/cards.js';
import { MiniCard, Inspector, setInspector } from './Card.jsx';
import { icon } from './assets.js';
import { saveHistory } from './history.js';

const DIE_FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const HANDOFF = { mulligan: 'mulligan Kinerja', aksiSwap: 'tukar Aksi', aksiSwapPick: 'tukar Aksi', setupFront: 'menyusun meja kerja', setupBack: 'menyusun meja kerja', turn: 'giliranmu maju lapor', refillFront: 'isi ulang meja', refillBack: 'isi ulang meja', selaPick: 'buka SELA', cutPick: 'potong antrean' };
const REP_ZONES = [[0, 1, 'krisis', 'Krisis'], [2, 3, 'bahaya', 'Bahaya'], [4, 9, 'eval', 'Evaluasi'], [10, 12, 'stabil', 'Stabil'], [13, 15, 'baik', 'Sangat Baik']];
const KPI_ZONES = [[0, 0, 'krisis', 'SP'], [1, 3, 'bahaya', 'Kritis'], [4, 7, 'eval', 'Awasi'], [8, 10, 'baik', 'Aman']];
const PATTERN = { super: 'Super Kompak', kompak: 'Kompak', pair: '2 Pasang (aman)', buntu: 'Rapat Buntu' };
const Q_INFO = 'Q1–Q2: Tutup Buku Reputasi -2. Q3–Q4: Tutup Buku -4, Situasi Krisis +1 Rep tambahan. Q4: hanya 3 Aksi, KPI terendah -1, KPI 0 dipecat.';
const OUTCOME = { full: '🏆 Menang Penuh', kontrak: '📝 Kontrak Diperpanjang', lose: '💀 Kalah' };
// requests whose options live on the board (cards, die, Belanja slots, Bonus buttons)
const BOARD_TAGS = new Set(['turn', 'roll', 'belanjaPropose']);

export default function GameView({ config, onExit }) {
  const g = useMemo(() => new Game({ players: config.players, firstLeader: config.firstLeader, seed: (Math.random() * 2 ** 32) >>> 0 }), [config]);
  const [, force] = useReducer((x) => x + 1, 0);
  const [seen, setSeen] = useState(-2);
  const [sel, setSel] = useState([]);
  const [modal, setModal] = useState(null); // null | 'all' | {filter}
  const [pop, setPop] = useState(null); // 'etika' | 'sit' | 'q'
  const [logOpen, setLogOpen] = useState(() => window.innerWidth > 900);
  const saved = useRef(false);
  const mark = useRef({});
  const lastViewer = useRef(null);
  useEffect(() => { runBots(g); force(); }, [g]);
  const req = g.pending;
  useEffect(() => { setSel([]); setModal(null); setInspector(null); }, [req]);
  useEffect(() => {
    if (g.finished && !saved.current) { saved.current = true; saveHistory({ src: 'web', date: new Date().toISOString(), ...g.summary() }); }
  });
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') { setPop(null); setModal(null); setInspector(null); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);

  const humans = g.ps.filter((p) => !p.bot);
  const priv = req && req.private && req.actor >= 0 && !g.ps[req.actor].bot;
  const blur = config.blur;
  let viewer = null;
  if (priv) viewer = !blur || seen === req.actor ? req.actor : null;
  else if (!blur && humans.length === 1) viewer = humans[0].i;
  useEffect(() => { if (req && !priv) setSeen(-2); }, [req, priv]);
  if (viewer != null) lastViewer.current = viewer;
  const needHandoff = blur && priv && seen !== req.actor;
  const deskIdx = viewer ?? lastViewer.current ?? (humans[0] ? humans[0].i : 0);
  const desk = g.ps[deskIdx];
  const faceDown = humans.length > 0 && viewer == null;

  const answer = (v) => { mark.current[req.actor] = g.log.length; if (viewer != null) mark.current['v' + viewer] = g.log.length; g.answer(v); runBots(g); force(); };
  const myReq = req && !needHandoff && (req.actor < 0 || !g.ps[req.actor].bot) ? req : null;
  const optMap = new Map(myReq ? myReq.options.filter((o) => !o.disabled).map((o) => [o.v, o]) : []);
  const can = (v) => optMap.has(v);
  const deskReq = myReq && myReq.actor === deskIdx && viewer === deskIdx;
  const onBoard = myReq && BOARD_TAGS.has(myReq.tag);
  const simple = myReq && !onBoard && !myReq.multi && myReq.options.length <= 4 && !myReq.options.some((o) => o.card) && !(myReq.cards || []).length;
  const showModal = myReq && !g.finished && (modal || (!onBoard && !simple));
  const actorName = req ? (req.actor >= 0 ? g.ps[req.actor].name : 'Semua pemain') : '';
  const L = g.curLeader;
  const others = g.ps.filter((p) => p.i !== deskIdx);
  const big = g.n >= 6;

  // options on the bar: everything that is not shown on a board element
  let barOpts = [];
  if (myReq && !showModal) {
    if (myReq.tag === 'turn') barOpts = myReq.options.filter((o) => !/^(place:|aksi:|b:|dep$)/.test(o.v || ''));
    else if (myReq.tag === 'roll') barOpts = myReq.options;
    else if (myReq.tag === 'belanjaPropose') barOpts = myReq.options.filter((o) => o.v == null);
    else barOpts = myReq.options;
  }
  const hint = !myReq ? (g.finished ? 'Permainan selesai.' : req ? `Menunggu ${actorName}…` : '')
    : myReq.tag === 'turn' && myReq.phase === 'pre' ? 'Klik 1 Kinerja di Baris Depan untuk maju lapor. Aksi, Bonus dan Departemen bisa dipakai dulu.'
      : myReq.tag === 'turn' ? 'Kinerja sudah ditaruh. Buka Aksi atau Departemen lagi, atau selesai.'
        : myReq.tag === 'roll' ? 'Klik dadu di atas atau tombol ini.'
          : myReq.tag === 'belanjaPropose' ? 'Klik kartu Belanja yang mau diusulkan, atau lewati.' : '';

  const markIdx = viewer != null ? mark.current['v' + viewer] ?? mark.current[viewer] : null;

  return (
    <div className={`gv ${logOpen ? '' : 'logshut'} ${big ? 'p6' : ''}`}>
      {needHandoff && (
        <div className="overlay"><div className="box col">
          <h2>Giliran {g.ps[req.actor].name}</h2>
          <p>Serahkan layar ke <b>{g.ps[req.actor].name}</b>. Pemain lain jangan mengintip ya.</p>
          <p className="small">Q{g.q || 1}, putaran {g.rd + 1}. Yang perlu diputuskan: {HANDOFF[req.tag] || 'pilihan untukmu'}.</p>
          <button className="pri" onClick={() => setSeen(req.actor)}>Saya {g.ps[req.actor].name}, tampilkan</button>
        </div></div>
      )}
      <Inspector />

      <div className="gv-main">
        {/* ---------- HUD ---------- */}
        <header className="hud">
          <div className="qt" aria-label={`Triwulan ${g.q || 1}`}>
            {[1, 2, 3, 4].map((q) => <span key={q} className={q < (g.q || 1) ? 'done' : q === (g.q || 1) ? 'on' : ''}>Q{q}</span>)}
            <small>putaran {g.rd + 1}/{g.n}</small>
            <button className="ib" aria-expanded={pop === 'q'} onClick={() => setPop(pop === 'q' ? null : 'q')} aria-label="Efek Triwulan">ⓘ</button>
            {pop === 'q' && <div className="pop">{Q_INFO}</div>}
          </div>
          <button className={`d6 ${myReq && myReq.tag === 'roll' ? 'act' : ''}`} disabled={!(myReq && myReq.tag === 'roll')} onClick={() => answer('roll')} aria-label={myReq && myReq.tag === 'roll' ? 'Lempar dadu' : `Dadu terakhir ${g.lastDie || 'belum ada'}`}>
            <span>{g.lastDie ? DIE_FACE[g.lastDie] : '🎲'}</span><small>{myReq && myReq.tag === 'roll' ? 'Lempar!' : g.lastDie ? DIE_NAME[g.lastDie] : 'Dadu'}</small>
          </button>
          <div className="focus">{g.focus.length ? <>Tema Fokus {g.focus.map((t) => <b key={t} className={`tch th-${t}`}>{TH_ICON[t]} #{t}</b>)}</> : <span className="small">Tema Fokus menunggu dadu</span>}</div>
          <div className="sp" />
          <div className="popw">
            <button className="sm" aria-expanded={pop === 'etika'} onClick={() => setPop(pop === 'etika' ? null : 'etika')}>Etika ▾</button>
            {pop === 'etika' && <div className="pop right"><p className="small">Ada yang lupa "Bapak/Ibu", salam, "Terima kasih", atau "Maaf, Pak!"? -1 Bonus (Bonus kosong: ambil 1 Kelalaian).</p>
              <div className="row">{g.alive().map((p) => <button key={p.i} className="sm" disabled={g.finished} onClick={() => { g.etika(p.i); force(); }}>{p.name} lupa</button>)}</div></div>}
          </div>
          <div className="popw">
            <button className="sm" aria-expanded={pop === 'sit'} onClick={() => setPop(pop === 'sit' ? null : 'sit')}>Lihat Situasi ▾</button>
            {pop === 'sit' && <div className="pop right wide"><p className="small">6 Situasi Triwulan ini. Stok Memo: {Object.entries(g.memoSupply).map(([k, v]) => `${MEMO_NAME[k]} ${v}`).join(' · ')}</p>
              <div className="cards">{g.poolAll.map((s) => <MiniCard key={s.id} c={s} dim={!g.pool.includes(s) && !g.sits.includes(s)} />)}</div></div>}
          </div>
          <button className="sm ghost" onClick={onExit}>Keluar</button>
        </header>

        {/* ---------- opponents ---------- */}
        <section className="opps" aria-label="Pemain lain">
          {others.map((p) => <Opp key={p.i} g={g} p={p} />)}
        </section>

        {/* ---------- central playmat ---------- */}
        <section className="cp" aria-label="Meja Direksi">
          <div className="tracks">
            <div className="trk rep" aria-label={`Reputasi ${g.rep} dari 15`}>
              <span className="tl"><img src={icon('rep')} alt="" />Rep</span>
              <div className="cells">{REP_ZONES.map(([a, b, z, nm]) => (
                <div key={z} className={`zn ${z}`} style={{ "--n": b - a + 1 }} title={`${a}–${b} ${nm}`}><em>{nm}</em>
                  {Array.from({ length: b - a + 1 }, (_, k) => a + k).map((v) => <span key={v} className={v === g.rep ? 'pawn' : ''}>{v}</span>)}</div>
              ))}</div>
            </div>
            <div className="trk kas" aria-label={`Kas ${g.kas} dari 5`}>
              <span className="tl"><img src={icon('kas')} alt="" />Kas</span>
              <div className="cells">{[0, 1, 2, 3, 4, 5].map((v) => <span key={v} className={v === g.kas ? 'pawn' : v < g.kas ? 'fill' : ''}>{v}</span>)}</div>
            </div>
          </div>

          <div className="zone">
            <div className="grp"><span className="lb">⚠️ Situasi</span><div className="cards">
              {[0, 1].map((i) => g.sits[i] ? <MiniCard key={i} c={g.sits[i]} /> : <div key={i} className="slot">{i === 1 ? 'Hari Sibuk' : '—'}</div>)}</div></div>
            <div className="grp"><span className="lb">🔒 Kelalaian</span><div className="cards">
              <div className="deck"><MiniCard c={CARDS.kelalaian[0]} faceDown /><b>{g.kelDeck.length}</b></div></div></div>
            <div className="grp"><span className="lb">⚡ Proyek{g.projDone ? ' ✓' : ''}</span><div className="cards">
              {g.proj ? <MiniCard c={g.proj} dim={g.projDone} badge={g.projDone ? 'Selesai' : null} /> : <div className="slot">—</div>}</div></div>
            <div className="grp meja"><span className="lb">Meja Laporan{L ? ` · Pimpinan ${L.name}` : ''}{g.lastPattern ? ` · tadi: ${PATTERN[g.lastPattern.res]} ${g.lastPattern.t ? TH_ICON[g.lastPattern.t] : ''}` : ''}</span>
              <div className="cards">{Array.from({ length: g.n }, (_, i) => {
                const r = g.row[i];
                return <div key={i} className="mslot">{r ? <MiniCard c={r.c} /> : <div className={`slot ${i === g.row.length && !g.finished ? 'next' : ''}`}>{i + 1}</div>}
                  <small>{r ? (r.filler ? 'pengisi' : r.p.name) : ''}</small></div>;
              })}</div></div>
          </div>

          <div className="belanja" aria-label="Belanja Kas">
            <span className="lb">Belanja Kas<br /><small>{g.belanjaUsed ? 'sudah 1× Q ini' : 'maks. 1× per Q'}</small></span>
            {CARDS.belanja.map((b) => {
              const prop = myReq && myReq.tag === 'belanjaPropose' && myReq.options.some((o) => o.v && o.v.endsWith(':' + b.id));
              const bought = g.belanjaBought === b.id;
              return (
                <button key={b.id} className={`buf ${bought ? 'bought' : ''} ${g.belanjaUsed && !bought ? 'off' : ''} ${prop ? 'act' : ''}`} disabled={!prop}
                  onClick={() => { const os = myReq.options.filter((o) => o.v && o.v.endsWith(':' + b.id)); if (os.length === 1) answer(os[0].v); else setModal({ filter: (o) => o.v && o.v.endsWith(':' + b.id), title: `Siapa yang mengusulkan ${b.name}?` }); }}
                  onMouseEnter={(e) => setInspector({ c: b, x: e.clientX, y: e.clientY })} onMouseLeave={() => setInspector(null)}>
                  <i>{b.cost}K</i><span><b>{b.name}</b><small>{b.text}</small></span>{bought && <em>Dibeli Q ini</em>}
                </button>
              );
            })}
          </div>

          <div className={`bar ${myReq ? 'mine' : ''}`} role="status">
            <div className="msg">{myReq && <span className="who">{actorName}</span>}<b>{g.finished ? 'Permainan selesai' : req ? req.title : ''}</b>{hint && <small>{hint}</small>}</div>
            <div className="btns">
              {barOpts.map((o, i) => <button key={i} disabled={o.disabled} className={o.v === 'done' || o.v === 'roll' ? 'pri' : ''} title={o.sub || ''} onClick={() => answer(o.v)}>{o.label}</button>)}
              {myReq && onBoard && <button className="sm ghost" onClick={() => setModal('all')}>Semua pilihan</button>}
            </div>
          </div>

          {showModal && <ChoiceModal g={g} req={myReq} actorName={actorName} sel={sel} setSel={setSel} answer={answer}
            filter={modal && modal.filter} title={modal && modal.title} onClose={modal ? () => setModal(null) : null} />}
          {g.finished && <div className="cmodal"><EndPanel g={g} onExit={onExit} /></div>}
        </section>

        {/* ---------- personal playmat ---------- */}
        <Desk g={g} p={desk} faceDown={faceDown} req={deskReq ? myReq : null} can={can} answer={answer} />
      </div>

      {/* ---------- Notulen ---------- */}
      <aside className="notulen" aria-label="Notulen rapat">
        <button className="fold" onClick={() => setLogOpen(!logOpen)} aria-expanded={logOpen} aria-label={logOpen ? 'Lipat Notulen' : 'Buka Notulen'}>{logOpen ? '»' : '«'}</button>
        {logOpen && <><h3>Notulen rapat</h3><Log g={g} markIdx={markIdx} /></>}
        {!logOpen && <span className="vt">Notulen</span>}
      </aside>
    </div>
  );
}

function Log({ g, markIdx }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; });
  const start = Math.max(0, g.log.length - 400);
  return <div className="log" ref={ref}>{g.log.slice(start).map((l, i) => <div key={start + i} className={`${l.kind} ${markIdx != null && start + i >= markIdx ? 'new' : ''}`}>{l.text}</div>)}</div>;
}

function Opp({ g, p }) {
  const z = g.zone(p);
  const turn = g.pending && g.pending.actor === p.i;
  return (
    <div className={`opp ${g.curLeader === p ? 'leader' : ''} ${turn ? 'turn' : ''} ${p.alive ? '' : 'out'}`}>
      <div className="nm"><b>{p.name}</b>{g.curLeader === p && <span className="pim">Pimpinan</span>}<small>{p.bot ? BOT_STYLES[p.bot] : 'Manusia'}</small></div>
      {p.alive ? <div className="bd">
        <span className={`kp z${z}`}>KPI {p.kpi}</span><span>🪙{p.b}</span>{p.sp > 0 && <span className="spb">SP{p.sp}</span>}
        <span title="Kelalaian tertutup">🔒{p.hidden.length}</span>{p.open.length > 0 && <span title={p.open.map((o) => o.c.name).join(', ')}>⏳{p.open.length}</span>}
        {p.memo && <span className="mm" title={MEMO_NAME[p.memo.type]}>📌{MEMO_NAME[p.memo.type].replace(/[[\]]/g, '')}</span>}
        {(p.abaikan || p.abaikanAksi) && <span title="Abaikan Aksi">🛡️</span>}
        <span className="dim" title="Depan / Belakang / Tangan">D{p.front.length} B{p.back.length} T{p.hk.length + p.ha.length}</span>
        <span className="dim" title={DEP_BY_KEY[p.dep].name}>🏢{p.dep}{p.depQ === g.q ? '✓' : ''}</span>
      </div> : <div className="bd"><span>💀 {p.out}</span></div>}
      {g.finished && <div className="res">{OUTCOME[p.outcome]}{p.best ? ' · 👑' : ''}</div>}
    </div>
  );
}

function Desk({ g, p, faceDown, req, can, answer }) {
  const turn = req && req.tag === 'turn';
  const z = g.zone(p);
  const dep = DEP_BY_KEY[p.dep];
  const slots = g.slots(p);
  const cap = g.frontCap(p);
  const hand = [...p.hk, ...p.ha];
  const B = (v, label, cost) => <button className="sm" disabled={!turn || !can(v)} onClick={() => answer(v)} title={label}>{cost}</button>;
  return (
    <section className={`desk ${req ? 'mine' : ''} ${p.alive ? '' : 'out'}`} aria-label={`Alas Meja Kerja ${p.name}`}>
      <div className="dh">
        <b>Alas Meja Kerja · {p.name}</b>
        {faceDown ? <span className="small">Kartu ditutup selama keputusan bersama.</span> : null}
        <div className="trk kpi" aria-label={`KPI ${p.kpi}`}>
          <span className="tl"><img src={icon('kpi')} alt="" />KPI</span>
          <div className="cells">{KPI_ZONES.map(([a, b, zz, nm]) => (
            <div key={zz} className={`zn ${zz}`} style={{ "--n": b - a + 1 }}><em>{nm}</em>{Array.from({ length: b - a + 1 }, (_, k) => a + k).map((v) => <span key={v} className={v === p.kpi ? 'pawn' : ''}>{v}</span>)}</div>
          ))}</div>
        </div>
      </div>
      {!p.alive ? <div className="dead">💀 {p.name} dipecat: {p.out}</div> : (
        <div className="dcols">
          <div className="dc">
            <span className="lb">🟩 Baris Depan · Kinerja</span>
            <div className="cards">{Array.from({ length: cap }, (_, i) => {
              const c = p.front[i];
              if (!c) return <div key={i} className="slot">{i === 3 ? 'GA' : ''}</div>;
              const v = 'place:' + c.id;
              const ok = turn && can(v);
              const match = g.focus.includes(c.th);
              return <div key={c.id} className="mslot"><MiniCard c={c} faceDown={faceDown} act={ok} onClick={ok ? () => answer(v) : null} />
                <small className={ok ? (match ? 'okc' : 'noc') : ''}>{ok ? (match ? 'Cocok tema' : 'Beda tema: +1 Kel.') : ''}</small></div>;
            })}</div>
          </div>
          <div className="dc">
            <span className="lb">🩷 Baris Belakang · Aksi{slots === 1 ? ' (1 terkunci: Panik)' : ''}{p.aksiUsed ? ' · terpakai' : ' · maks. 1/putaran'}</span>
            <div className="split">
              <div className="cards">{[0, 1].map((i) => {
                const c = p.back[i];
                if (!c) return <div key={i} className="slot" />;
                const v = 'aksi:' + c.id;
                const ok = turn && can(v);
                return <div key={c.id} className="mslot"><MiniCard c={c} faceDown={faceDown} act={ok} dim={i >= slots} onClick={ok ? () => answer(v) : null} /><small /></div>;
              })}</div>
              <div className="tray"><span className="lb">Tangan ({hand.length})</span>
                <div className="chips">{hand.map((c) => <MiniCard key={c.id} c={c} small faceDown={faceDown} />)}{!hand.length && <span className="small">kosong</span>}</div></div>
            </div>
          </div>
          <div className="dc st">
            <div className="box"><span className="lb">📌 Memo</span>{p.memo ? <b>{MEMO_NAME[p.memo.type]}{p.memo.from > g.gr ? ' (mulai putaran depan)' : ''}</b> : <span className="small">kosong</span>}</div>
            <div className="box"><span className="lb">🔒 Kelalaian</span>
              <span><b>{p.hidden.length}</b> tertutup{p.open.length ? ` · ⏳ ${p.open.map((o) => o.c.name).join(', ')}` : ''}</span>
              <small>Dibuka di Langkah 3</small></div>
            <div className="box"><span className="lb">🪙 Bonus {p.b}{p.sp ? ` · SP${p.sp}` : ''}</span>
              <div className="row tight">{B('b:swap', 'Tukar 1 kartu', '1B')}{B('b:peek', 'Intip 3 pilih 1', '3B')}{B('b:sogok', 'Sogok Bos (undian 1:3)', '5B')}{B('b:teman', 'Sogok Teman (beri Bonus)', 'Beri')}</div></div>
            <div className="box"><span className="lb">🏢 {dep.name}</span>
              <span className="small">{ZONE_NAME[z]}{p.depQ === g.q ? ' · sudah dipakai' : ''}</span>
              <div className="row tight"><button className="sm" disabled={!turn || !can('dep')} onClick={() => answer('dep')}>Pakai</button>
                <button className="sm ghost" onMouseEnter={(e) => setInspector({ c: dep, x: e.clientX, y: e.clientY })} onMouseLeave={() => setInspector(null)} onClick={(e) => setInspector({ c: dep, x: e.clientX, y: e.clientY, pinned: true })}>Detail</button></div></div>
          </div>
        </div>
      )}
    </section>
  );
}

function ChoiceModal({ g, req, actorName, sel, setSel, answer, filter, title, onClose }) {
  const multi = req.multi;
  const toggle = (v) => setSel(sel.includes(v) ? sel.filter((x) => x !== v) : multi && sel.length >= multi[1] ? sel : [...sel, v]);
  const groups = [];
  for (const o of req.options) {
    if (filter && !filter(o)) continue;
    const k = o.group || '';
    let gr = groups.find((x) => x.k === k);
    if (!gr) { gr = { k, opts: [] }; groups.push(gr); }
    gr.opts.push(o);
  }
  const cards = req.cards || [];
  const p = req.actor >= 0 ? g.ps[req.actor] : null;
  return (
    <div className="cmodal" onClick={onClose ? (e) => { if (e.target === e.currentTarget) onClose(); } : undefined}>
      <div className="chooser col" role="dialog" aria-label={req.title}>
        <div className="row"><span className="who">{actorName}</span><span className="grow" />{onClose && <button className="sm ghost" onClick={onClose}>Tutup</button>}</div>
        <h3>{title || req.title}</h3>
        {p && (req.tag === 'mulligan' || req.tag === 'aksiSwap') && (
          <div className="col" style={{ gap: 4 }}>
            <span className="grp">{req.tag === 'mulligan' ? 'Kinerja di tanganmu' : 'Aksi di tanganmu'}</span>
            <div className="cards">{(req.tag === 'mulligan' ? p.hk : p.ha).map((c) => <MiniCard key={c.id} c={c} />)}</div>
            {req.tag === 'mulligan' && <><span className="grp">6 Situasi Triwulan ini (tema yang mungkin muncul)</span>
              <div className="cards">{g.poolAll.map((c) => <MiniCard key={c.id} c={c} />)}</div></>}
          </div>
        )}
        {cards.length > 0 && <div className="cards">{cards.map((c) => <MiniCard key={c.id} c={c} />)}</div>}
        {groups.map((gr) => (
          <div key={gr.k} className="col" style={{ gap: 4 }}>
            {gr.k && <div className="grp">{gr.k}</div>}
            <div className="opts">
              {gr.opts.map((o, i) => o.card ? (
                <div key={i} className="mslot">
                  <MiniCard c={o.card} act={!o.disabled} sel={sel.includes(o.v)} dim={o.disabled} onClick={o.disabled ? null : () => (multi ? toggle(o.v) : answer(o.v))} />
                  <small className={o.match === undefined ? '' : o.match ? 'okc' : 'noc'}>{o.match === undefined ? '' : o.match ? 'Cocok tema' : 'Beda tema: +1 Kel.'}</small>
                </div>
              ) : (
                <button key={i} disabled={o.disabled} className={multi && sel.includes(o.v) ? 'pri' : ''} onClick={() => (multi ? toggle(o.v) : answer(o.v))} title={o.sub || ''}>{o.label}</button>
              ))}
            </div>
          </div>
        ))}
        {multi && <div className="row"><button className="pri" disabled={sel.length < multi[0] || sel.length > multi[1]} onClick={() => answer(sel)}>Konfirmasi ({sel.length}/{multi[0] === multi[1] ? multi[0] : `${multi[0]}–${multi[1]}`})</button></div>}
      </div>
    </div>
  );
}

function EndPanel({ g, onExit }) {
  const res = { ok: '🏢 Kantor selamat!', bangkrut: '💀 BANGKRUT — Kalah Bersama', krisis_end: '💀 Reputasi 0–3 di akhir Q4 — Kalah Bersama', all_fired: '💀 Semua manajer dipecat — Kalah Bersama' }[g.result];
  return (
    <div className="chooser col">
      <h2>{res}</h2>
      <div className="small">Reputasi akhir {g.rep} · Kas {g.kas}. Hasil sudah disimpan ke Stat Tracker.</div>
      <table className="t"><thead><tr><th>Pemain</th><th>KPI</th><th>SP</th><th>Bonus</th><th>Departemen</th><th>Hasil</th></tr></thead><tbody>
        {g.ps.map((p) => <tr key={p.i}><td>{p.name}</td><td>{p.kpi}</td><td>{p.sp}</td><td>{p.b}</td><td>{DEP_BY_KEY[p.dep].name}</td>
          <td>{OUTCOME[p.outcome]}{p.best ? ' · 👑 Karyawan Terbaik' : ''}{p.out ? ` (${p.out})` : ''}</td></tr>)}
      </tbody></table>
      <div className="row"><button className="pri" onClick={onExit}>Main lagi</button></div>
    </div>
  );
}
