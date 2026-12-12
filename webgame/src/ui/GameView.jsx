import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Game, TH_ICON, MEMO_NAME, DEP_BY_KEY, DIE_NAME, ZONE_NAME } from '../engine/engine.js';
import { runBots, BOT_STYLES } from '../engine/bot.js';
import { Card, CardBack, ThemeChip } from './Card.jsx';
import { icon } from './assets.js';
import { saveHistory } from './history.js';

const DIE_FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const HANDOFF = { mulligan: 'mulligan Kinerja', aksiSwap: 'tukar Aksi', aksiSwapPick: 'tukar Aksi', setupFront: 'menyusun meja kerja', setupBack: 'menyusun meja kerja', turn: 'giliranmu maju lapor', refillFront: 'isi ulang meja', refillBack: 'isi ulang meja', selaPick: 'buka SELA', cutPick: 'potong antrean' };

export default function GameView({ config, onExit }) {
  const g = useMemo(() => new Game({ players: config.players, firstLeader: config.firstLeader, seed: (Math.random() * 2 ** 32) >>> 0 }), [config]);
  const [, force] = useReducer((x) => x + 1, 0);
  const [seen, setSeen] = useState(-2); // which human currently holds the screen
  const [zoom, setZoom] = useState(null);
  const [sel, setSel] = useState([]);
  const [showPool, setShowPool] = useState(false);
  const saved = useRef(false);
  const mark = useRef({});
  const chooserRef = useRef(null);
  useEffect(() => { runBots(g); force(); }, [g]);
  const req = g.pending;
  useEffect(() => { setSel([]); }, [req]);
  useEffect(() => {
    if (!chooserRef.current) return;
    const r = chooserRef.current.getBoundingClientRect();
    if (r.top < 60 || r.top > window.innerHeight * 0.6) chooserRef.current.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [req, seen]);
  useEffect(() => {
    if (g.finished && !saved.current) { saved.current = true; saveHistory({ src: 'web', date: new Date().toISOString(), ...g.summary() }); }
  });
  const humans = g.ps.filter((p) => !p.bot);
  const priv = req && req.private && req.actor >= 0 && !g.ps[req.actor].bot;
  const blur = config.blur;
  let viewer = null;
  if (priv) viewer = !blur || seen === req.actor ? req.actor : null;
  else if (!blur && humans.length === 1) viewer = humans[0].i;
  else if (!blur && req && req.actor >= 0 && !g.ps[req.actor].bot) viewer = null;
  useEffect(() => { if (req && !priv) setSeen(-2); }, [req, priv]);
  const needHandoff = blur && priv && seen !== req.actor;

  const answer = (v) => { mark.current[req.actor] = g.log.length; g.answer(v); runBots(g); force(); };
  const L = g.curLeader;
  const actorName = req ? (req.actor >= 0 ? g.ps[req.actor].name : 'Meja (semua pemain)') : '';

  return (
    <div className="page">
      {needHandoff && (
        <div className="overlay"><div className="box col">
          <h2>Giliran {g.ps[req.actor].name}</h2>
          <p>Serahkan layar ke <b>{g.ps[req.actor].name}</b>. Pemain lain jangan mengintip ya.</p>
          <p className="small">Q{g.q || 1}, putaran {g.rd + 1}. Yang perlu diputuskan: {HANDOFF[req.tag] || 'pilihan untukmu'}.</p>
          <button className="pri" onClick={() => setSeen(req.actor)}>Saya {g.ps[req.actor].name}, tampilkan</button>
        </div></div>
      )}
      {zoom && <div className="zoom" onClick={() => setZoom(null)}><Card c={zoom} size="xl" /></div>}

      <div className="direksi">
        <div className="stat"><div className="k">Triwulan</div><div className="v">Q{g.q || 1}</div><div className="small">putaran {g.rd + 1} dari {g.n}</div></div>
        <div className="stat"><div className="k">Reputasi kantor</div><div className="v"><img src={icon('rep')} alt="" />{g.rep}<span className="small">dari 15</span></div>
          <div className="gauge" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <span key={i} className={`${i <= g.rep && i > 0 ? 'on' : ''} ${i < 4 ? 'bad' : ''} ${i >= 10 ? 'win' : ''}`} />)}</div>
          <div className="gauge-l"><span>0–3 kalah</span><span>10+ syarat Menang Penuh</span></div></div>
        <div className="stat"><div className="k">Kas kantor</div><div className="v"><img src={icon('kas')} alt="" />{g.kas}</div>
          <div className="kas" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <span key={i} className={i < g.kas ? 'on' : ''} />)}</div></div>
        <div className="stat"><div className="k">Dadu</div><div className="v">{g.lastDie ? <><span className="die">{DIE_FACE[g.lastDie]}</span><span className="small">{DIE_NAME[g.lastDie]}</span></> : '–'}</div></div>
        <div className="stat"><div className="k">Tema Fokus</div><div className="row" style={{ marginTop: 4 }}>{g.focus.length ? g.focus.map((t) => <ThemeChip key={t} th={t} />) : <span className="small">menunggu dadu</span>}</div>
          <div className="small">Belanja Kas: {g.belanjaUsed ? 'sudah dipakai Triwulan ini' : 'masih tersedia'}</div></div>
        <button className="sm ghost" onClick={onExit}>Keluar</button>
      </div>

      <div className="board">
        <div className="col" style={{ gap: 16 }}>
          <div className="table">
            <div className="head">
              <div className="col"><h3>Situasi</h3><div className="row">{g.sits.map((s, i) => <Card key={i} c={s} size="sm" onClick={() => setZoom(s)} />)}{!g.sits.length && <span className="small">Belum dibuka</span>}</div></div>
              <div className="col"><h3>Target Proyek{g.projDone ? ' (selesai)' : ''}</h3>{g.proj ? <Card c={g.proj} size="sm" dim={g.projDone} onClick={() => setZoom(g.proj)} /> : <span className="small">—</span>}</div>
              <div className="col grow"><h3>Meja Laporan{L ? ` · Pimpinan: ${L.name}` : ''}</h3>
                <div className="meja">{Array.from({ length: g.n }, (_, i) => {
                  const r = g.row[i];
                  return r ? <div key={i} className="slotwrap"><Card c={r.c} size="sm" onClick={() => setZoom(r.c)} /><div className="who">{i + 1}. {r.filler ? 'kartu pengisi' : r.p.name}</div></div>
                    : <div key={i} className="slotwrap"><div className={`slot ${i === g.row.length ? 'next' : ''}`}>{i + 1}</div></div>;
                })}</div>
              </div>
            </div>
            <div className="tools"><button className="sm" onClick={() => setShowPool(!showPool)}>{showPool ? 'Tutup' : 'Lihat'} 6 Situasi Triwulan ini</button>
              {g.lastPattern && <span className="chip" style={{ color: 'var(--navy)' }}>Rapat terakhir: {{ super: 'Super Kompak', kompak: 'Kompak', pair: '2 Pasang (aman)', buntu: 'Rapat Buntu' }[g.lastPattern.res]} {g.lastPattern.t ? TH_ICON[g.lastPattern.t] : ''}</span>}
              <span className="small">Stok Memo: {Object.entries(g.memoSupply).map(([k, v]) => `${MEMO_NAME[k]} ${v}`).join(' · ')}</span></div>
            {showPool && <div className="row" style={{ marginTop: 8, position: 'relative', zIndex: 1 }}>{g.poolAll.map((s) => <Card key={s.id} c={s} size="xs" onClick={() => setZoom(s)} />)}</div>}
          </div>

          {g.finished ? <EndPanel g={g} onExit={onExit} /> : req && !needHandoff && (
            <div ref={chooserRef} style={{ scrollMarginTop: 70 }}><Chooser g={g} req={req} actorName={actorName} sel={sel} setSel={setSel} answer={answer} setZoom={setZoom} recent={g.log.slice(req.actor >= 0 ? (mark.current[req.actor] ?? 0) : Math.max(0, ...Object.values(mark.current), 0))} /></div>
          )}

          {viewer != null && <MyDesk g={g} p={g.ps[viewer]} setZoom={setZoom} />}

          <div className="players">
            {g.ps.map((p) => <Mat key={p.i} g={g} p={p} me={viewer === p.i} />)}
          </div>
        </div>
        <div className="col">
          <div className="panel"><h3>Etika rapat</h3>
            <p className="small">Ada yang lupa "Bapak/Ibu", salam, "Terima kasih", atau "Maaf, Pak!"? Tekan namanya: -1 Bonus (kalau Bonus kosong, ambil 1 Kelalaian).</p>
            <div className="row">{g.alive().map((p) => <button key={p.i} className="sm" disabled={g.finished} onClick={() => { g.etika(p.i); force(); }}>{p.name} lupa</button>)}</div>
          </div>
          <div className="notepad"><h3>Notulen rapat</h3><Log g={g} /></div>
        </div>
      </div>
    </div>
  );
}

function Log({ g }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; });
  return <div className="log" ref={ref}>{g.log.slice(-400).map((l, i) => <div key={i} className={l.kind}>{l.text}</div>)}</div>;
}

function Chooser({ g, req, actorName, sel, setSel, answer, setZoom, recent }) {
  const multi = req.multi;
  const toggle = (v) => setSel(sel.includes(v) ? sel.filter((x) => x !== v) : multi && sel.length >= multi[1] ? sel : [...sel, v]);
  const groups = [];
  for (const o of req.options) {
    const k = o.group || '';
    let gr = groups.find((x) => x.k === k);
    if (!gr) { gr = { k, opts: [] }; groups.push(gr); }
    gr.opts.push(o);
  }
  const cards = req.cards || [];
  return (
    <div className="panel chooser col">
      <span className="who">{actorName}</span>
      {recent.length > 0 && (
        <details className="recent" open={recent.length <= 8}>
          <summary>Yang baru terjadi ({recent.length})</summary>
          <div>{recent.slice(-14).map((l, i) => <div key={i} className={l.kind}>{l.text}</div>)}</div>
        </details>
      )}
      <h3>{req.title}</h3>
      {(req.tag === 'mulligan' || req.tag === 'aksiSwap') && req.actor >= 0 && (
        <div className="col" style={{ gap: 4 }}>
          <span className="grp">{req.tag === 'mulligan' ? 'Kinerja di tanganmu' : 'Aksi di tanganmu'}</span>
          <div className="hand">{(req.tag === 'mulligan' ? g.ps[req.actor].hk : g.ps[req.actor].ha).map((c) => <Card key={c.id} c={c} size="xs" onClick={() => setZoom(c)} />)}</div>
          {req.tag === 'mulligan' && <><span className="grp">6 Situasi Triwulan ini (tema yang mungkin muncul)</span>
            <div className="hand">{g.poolAll.map((c) => <Card key={c.id} c={c} size="xs" onClick={() => setZoom(c)} />)}</div></>}
        </div>
      )}
      {cards.length > 0 && <div className="row">{cards.map((c) => <Card key={c.id} c={c} size="md" onClick={() => setZoom(c)} />)}</div>}
      {groups.map((gr) => (
        <div key={gr.k} className="col" style={{ gap: 4 }}>
          {gr.k && <div className="grp">{gr.k}</div>}
          <div className="opts">
            {gr.opts.map((o, i) => o.card ? (
              <div key={i} className="opt-card">
                <div className="cardwrap">
                  <Card c={o.card} size="sm" selected={sel.includes(o.v)} dim={o.disabled} onClick={() => (o.disabled ? null : multi ? toggle(o.v) : answer(o.v))} />
                  {o.match !== undefined && <span className={`fit ${o.match ? 'ok' : 'no'}`}>{o.match ? 'Cocok tema' : 'Beda tema: +1 Kelalaian'}</span>}
                  <button className="zoombtn" aria-label={`Perbesar ${o.card.name}`} onClick={() => setZoom(o.card)}>⤢</button>
                </div>
              </div>
            ) : (
              <button key={i} disabled={o.disabled} className={multi && sel.includes(o.v) ? 'pri' : ''} onClick={() => (multi ? toggle(o.v) : answer(o.v))} title={o.sub || ''}>{o.label}</button>
            ))}
          </div>
        </div>
      ))}
      {multi && (
        <div className="row">
          <button className="pri" disabled={sel.length < multi[0] || sel.length > multi[1]} onClick={() => answer(sel)}>Konfirmasi ({sel.length}/{multi[0] === multi[1] ? multi[0] : `${multi[0]}–${multi[1]}`})</button>
        </div>
      )}
    </div>
  );
}

function MyDesk({ g, p, setZoom }) {
  if (!p.alive) return null;
  return (
    <div className="panel col">
      <details className="desk" open>
      <summary><h3 style={{ display: 'inline' }}>Meja kerja {p.name}</h3> <span className="small">hanya kamu yang melihat bagian ini</span></summary>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="col"><span className="grp">Baris Depan (Kinerja)</span><div className="hand">{p.front.map((c) => <Card key={c.id} c={c} size="xs" onClick={() => setZoom(c)} />)}</div></div>
        <div className="col"><span className="grp">Baris Belakang (Aksi) {g.slots(p) === 1 ? '(1 slot terkunci: Panik)' : ''}</span><div className="hand">{p.back.map((c, i) => <Card key={c.id} c={c} size="xs" dim={i >= g.slots(p)} onClick={() => setZoom(c)} />)}</div></div>
      </div>
      <div className="col"><span className="grp">Tangan</span><div className="hand">{[...p.hk, ...p.ha].map((c) => <Card key={c.id} c={c} size="xs" onClick={() => setZoom(c)} />)}{!p.hk.length && !p.ha.length && <span className="small">kosong</span>}</div></div>
      <div className="row"><Card c={DEP_BY_KEY[p.dep]} size="md" dim={p.depQ === g.q} />
        <div className="small" style={{ maxWidth: 300 }}>Departemen {p.depQ === g.q ? 'sudah dipakai Triwulan ini (dibalik).' : `siap dipakai. Zona sekarang: ${ZONE_NAME[g.zone(p)]}.`}</div></div>
      </details>
    </div>
  );
}

function Mat({ g, p, me }) {
  const z = g.zone(p);
  const turn = g.pending && g.pending.actor === p.i;
  return (
    <div className={`mat ${g.curLeader === p ? 'leader' : ''} ${turn ? 'turn' : ''} ${p.alive ? '' : 'out'}`}>
      <div className="nm">{p.name}<span className="small">{p.bot ? BOT_STYLES[p.bot] : 'Manusia'}</span></div>
      <div className="badges">
        <span className={`badge kpi${z}`}><img src={icon('kpi')} alt="" />KPI {p.kpi}</span>
        <span className="badge"><img src={icon('bonus')} alt="" />Bonus {p.b}</span>
        {p.sp > 0 && <span className="badge sp">SP{p.sp}</span>}
        {p.memo && <span className="badge memo">📌 {MEMO_NAME[p.memo.type]}{p.memo.from > g.gr ? ' (putaran depan)' : ''}</span>}
        {p.hidden.length > 0 && <span className="badge">🔒 {p.hidden.length} Kelalaian tertutup</span>}
        {p.open.map((o, i) => <span key={i} className="badge">⏳ {o.c.name}</span>)}
        {(p.abaikan || p.abaikanAksi) && <span className="badge">🛡️ Abaikan Aksi</span>}
        {p.aksiUsed && <span className="badge">Aksi terpakai</span>}
      </div>
      <div className="small">🏢 {DEP_BY_KEY[p.dep].name}{p.depQ === g.q ? ' (sudah dipakai)' : ''}</div>
      {p.alive ? (
        <div className="mini" style={{ marginTop: 4 }}>
          <span className="badge">Depan {p.front.length}</span>
          <span className="badge">Belakang {p.back.length}</span>
          <span className="badge">Tangan {p.hk.length + p.ha.length}</span>
          {me && <span className="small">Kartumu ada di Meja kerja.</span>}
        </div>
      ) : <div className="small">💀 Dipecat: {p.out}</div>}
      {g.finished && <div style={{ marginTop: 4, fontWeight: 800 }}>{{ full: '🏆 Menang Penuh', kontrak: '📝 Kontrak Diperpanjang', lose: '💀 Kalah' }[p.outcome]}{p.best ? ' · 👑 Karyawan Terbaik' : ''}</div>}
    </div>
  );
}

function EndPanel({ g, onExit }) {
  const res = { ok: '🏢 Kantor selamat!', bangkrut: '💀 BANGKRUT — Kalah Bersama', krisis_end: '💀 Reputasi 0–3 di akhir Q4 — Kalah Bersama', all_fired: '💀 Semua manajer dipecat — Kalah Bersama' }[g.result];
  return (
    <div className="panel col chooser">
      <h2>{res}</h2>
      <div className="small">Reputasi akhir {g.rep} · Kas {g.kas}. Hasil sudah disimpan ke Stat Tracker.</div>
      <table className="t"><thead><tr><th>Pemain</th><th>KPI</th><th>SP</th><th>Bonus</th><th>Departemen</th><th>Hasil</th></tr></thead><tbody>
        {g.ps.map((p) => <tr key={p.i}><td>{p.name}</td><td>{p.kpi}</td><td>{p.sp}</td><td>{p.b}</td><td>{DEP_BY_KEY[p.dep].name}</td>
          <td>{{ full: '🏆 Menang Penuh', kontrak: '📝 Kontrak Diperpanjang', lose: '💀 Kalah' }[p.outcome]}{p.best ? ' · 👑 Karyawan Terbaik' : ''}{p.out ? ` (${p.out})` : ''}</td></tr>)}
      </tbody></table>
      <div className="row"><button className="pri" onClick={onExit}>Main lagi</button></div>
    </div>
  );
}
