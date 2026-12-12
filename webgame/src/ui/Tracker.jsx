import React, { useState } from 'react';
import CARDS from '../data/cards.js';
import { loadHistory, saveHistory, setHistory, download } from './history.js';
import { icon } from './assets.js';

const DEPS = CARDS.departemen;
const OUT = { full: '🏆 Menang Penuh', kontrak: '📝 Kontrak Diperpanjang', lose: '💀 Kalah' };
const RES = { ok: 'Kantor selamat', bangkrut: 'Bangkrut', krisis_end: 'Rep 0–3 akhir Q4', all_fired: 'Semua dipecat' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default function Tracker() {
  const [tab, setTab] = useState('live');
  return (
    <div className="page col">
      <div className="row">
        <button className={tab === 'live' ? 'pri' : ''} onClick={() => setTab('live')}>📋 Tracker meja (game fisik)</button>
        <button className={tab === 'stats' ? 'pri' : ''} onClick={() => setTab('stats')}>📊 Riwayat & statistik</button>
      </div>
      {tab === 'live' ? <Live /> : <Stats />}
    </div>
  );
}

const fresh = (names) => ({
  q: 1, rd: 1, rep: 9, kas: 1, log: [], started: new Date().toISOString(),
  ps: names.map((nm, i) => ({ name: nm, dep: DEPS[i % 6].key, kpi: 5, b: 1, sp: 0, out: null })),
});

function Live() {
  const [st, setSt] = useState(() => { try { return JSON.parse(localStorage.getItem('bb_tracker_live')) || null; } catch { return null; } });
  const [names, setNames] = useState('Ani, Budi, Candra, Dina, Eko');
  const [undo, setUndo] = useState([]);
  const [msg, setMsg] = useState('');
  const [ask, setAsk] = useState(false);
  const put = (s, msg) => { setUndo([...undo.slice(-40), st]); const n = { ...s, log: [...s.log, `Q${s.q} P${s.rd}: ${msg}`] }; setSt(n); localStorage.setItem('bb_tracker_live', JSON.stringify(n)); };
  if (!st) return (
    <div className="panel col" style={{ maxWidth: 640 }}>
      {msg && <div className="recent"><b>{msg}</b></div>}
      <h3>Tracker untuk game fisik</h3>
      <p className="small">Catat angka saat main di meja sungguhan: Reputasi, Kas, KPI, Bonus, SP. Di akhir game hasilnya dihitung sesuai aturan v0.3.6.1 dan disimpan ke riwayat.</p>
      <label>Nama pemain (pisahkan koma, 4–6 orang)</label>
      <input value={names} onChange={(e) => setNames(e.target.value)} />
      <button className="pri" onClick={() => { const n = names.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 6); if (n.length >= 4) put(fresh(n), 'mulai game'); }}>Mulai tracking</button>
    </div>
  );
  const P = (i, k, d, lo, hi) => { const ps = st.ps.map((p, j) => (j === i ? { ...p, [k]: clamp(p[k] + d, lo, hi) } : p)); put({ ...st, ps }, `${st.ps[i].name} ${k.toUpperCase()} ${d > 0 ? '+' : ''}${d}`); };
  const T = (k, d, lo, hi, why) => put({ ...st, [k]: clamp(st[k] + d, lo, hi) }, `${k === 'rep' ? 'Reputasi' : 'Kas'} ${d > 0 ? '+' : ''}${d}${why ? ' (' + why + ')' : ''}`);
  const next = () => { const n = st.ps.length; if (st.rd < n) put({ ...st, rd: st.rd + 1 }, 'putaran berikutnya'); };
  const tutup = () => {
    const ps = st.ps.map((p) => ({ ...p, sp: !p.out && st.q <= 3 && p.kpi >= 8 && p.sp > 0 ? p.sp - 1 : p.sp }))
      .map((p) => (!p.out && st.q === 3 && p.sp >= 2 ? { ...p, out: 'SP2 akhir Q3' } : p));
    put({ ...st, rep: clamp(st.rep + (st.q <= 2 ? -2 : -4), 0, 15), ps, q: Math.min(4, st.q + (st.q < 4 ? 1 : 0)), rd: 1 }, `Tutup Buku Q${st.q} (Rep ${st.q <= 2 ? -2 : -4})`);
  };
  const finish = () => {
    let rep = clamp(st.rep + Math.floor(st.kas / 4), 0, 15);
    const result = st.ps.every((p) => p.out) ? 'all_fired' : rep < 2 ? 'bangkrut' : rep <= 3 ? 'krisis_end' : 'ok';
    const players = st.ps.map((p) => {
      let out = p.out;
      if (!out && result === 'ok' && rep < 13 && p.kpi <= 3) out = 'Evaluasi akhir';
      const outcome = result !== 'ok' || out ? 'lose' : p.kpi >= 8 && rep >= 10 ? 'full' : 'kontrak';
      return { name: p.name, bot: null, dep: p.dep, kpi: p.kpi, sp: p.sp, b: p.b, outcome, out };
    });
    const full = players.filter((p) => p.outcome === 'full');
    if (full.length) { const mx = Math.max(...full.map((p) => p.kpi)); const c = full.filter((p) => p.kpi === mx); const mb = Math.max(...c.map((p) => p.b)); c.filter((p) => p.b === mb).forEach((p) => { p.best = true; }); }
    saveHistory({ src: 'meja', date: new Date().toISOString(), v: '0.3.6.1', n: st.ps.length, result, rep, kas: st.kas, players, log: st.log });
    setMsg(`Game tersimpan: ${RES[result]}. Hasilnya ada di Riwayat & statistik.`);
    localStorage.removeItem('bb_tracker_live'); setSt(null);
  };
  return (
    <div className="col">
      <div className="panel row">
        <div className="stat"><div className="k">Triwulan</div><div className="v">Q{st.q}</div><div className="small">putaran {st.rd}/{st.ps.length}</div></div>
        <div className="stat"><div className="k">Reputasi</div><div className="v"><img src={icon('rep')} alt="" />{st.rep}</div>
          <div className="row"><button className="sm" onClick={() => T('rep', -1, 0, 15)}>−</button><button className="sm" onClick={() => T('rep', 1, 0, 15)}>+</button></div></div>
        <div className="stat"><div className="k">Kas</div><div className="v"><img src={icon('kas')} alt="" />{st.kas}</div>
          <div className="row"><button className="sm" onClick={() => T('kas', -1, 0, 5)}>−</button><button className="sm" onClick={() => T('kas', 1, 0, 5)}>+</button></div></div>
        <div className="col">
          <div className="row">
            <button className="sm" onClick={() => put({ ...st, rep: clamp(st.rep + 2, 0, 15), kas: clamp(st.kas + 1, 0, 5) }, '🔥 Super Kompak (+2 Rep, +1 Kas)')}>🔥 Super Kompak</button>
            <button className="sm" onClick={() => T('rep', 1, 0, 15, '⭐ Kompak')}>⭐ Kompak</button>
            <button className="sm" onClick={() => put({ ...st, rep: clamp(st.rep - 2, 0, 15), kas: clamp(st.kas - 1, 0, 5) }, '❌ Rapat Buntu (-2 Rep, -1 Kas)')}>❌ Rapat Buntu</button>
            <button className="sm" onClick={() => put({ ...st, rep: 6 }, '🚨 Krisis: Rep kembali ke 6 (beri SP manual)')}>🚨 Krisis (Rep → 6)</button>
          </div>
          <div className="row">
            <button className="sm" onClick={next}>Putaran berikutnya ▶</button>
            <button className="sm" onClick={tutup}>📕 Tutup Buku Q{st.q}</button>
            <button className="sm" disabled={!undo.length} onClick={() => { setSt(undo[undo.length - 1]); setUndo(undo.slice(0, -1)); }}>↶ Batal</button>
            <button className="sm pri" onClick={finish}>🏁 Selesai & hitung hasil</button>
            {ask ? <><span className="small">Hapus catatan game ini?</span><button className="sm" onClick={() => { localStorage.removeItem('bb_tracker_live'); setSt(null); setAsk(false); }}>Ya, hapus</button><button className="sm ghost" onClick={() => setAsk(false)}>Batal</button></>
              : <button className="sm ghost" onClick={() => setAsk(true)}>Hapus</button>}
          </div>
          {st.rep < 2 && <b style={{ color: '#b3261e' }}>Reputasi di bawah 2: {st.q === 4 ? 'BANGKRUT!' : 'Krisis Kantor sekarang!'}</b>}
        </div>
      </div>
      <div className="players">
        {st.ps.map((p, i) => (
          <div className={`mat ${p.out ? 'out' : ''}`} key={i}>
            <div className="nm">{p.name}
              <select value={p.dep} onChange={(e) => put({ ...st, ps: st.ps.map((x, j) => (j === i ? { ...x, dep: e.target.value } : x)) }, `${p.name} Departemen ${e.target.value}`)}>{DEPS.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}</select></div>
            {[['kpi', 'KPI', 0, 10], ['b', 'Bonus', 0, 5], ['sp', 'SP', 0, 2]].map(([k, lab, lo, hi]) => (
              <div className="row" key={k} style={{ marginTop: 4 }}>
                <span style={{ width: 54, fontWeight: 800 }}>{lab}</span>
                <button className="sm" onClick={() => P(i, k, -1, lo, hi)}>−</button>
                <b style={{ width: 24, textAlign: 'center', fontSize: 18 }}>{p[k]}</b>
                <button className="sm" onClick={() => P(i, k, 1, lo, hi)}>+</button>
                {k === 'kpi' && <span className="small">{p.kpi <= 3 ? '🔴 Kritis' : p.kpi <= 7 ? '🟡 Awasi' : '🟢 Aman'}</span>}
              </div>
            ))}
            <div className="row" style={{ marginTop: 6 }}>
              <button className="sm ghost" onClick={() => put({ ...st, ps: st.ps.map((x, j) => (j === i ? { ...x, out: x.out ? null : 'dipecat' } : x)) }, `${p.name} ${p.out ? 'kembali' : 'dipecat'}`)}>{p.out ? 'Batalkan dipecat' : '💀 Dipecat'}</button>
            </div>
          </div>
        ))}
      </div>
      <div className="panel"><b>Catatan</b><div className="log">{st.log.slice().reverse().map((l, i) => <div key={i}>{l}</div>)}</div></div>
    </div>
  );
}

function Stats() {
  const [h, setH] = useState(loadHistory());
  const [src, setSrc] = useState('all');
  const [ask, setAsk] = useState(false);
  const list = h.filter((g) => src === 'all' || g.src === src);
  const N = list.length;
  const pl = list.flatMap((g) => g.players.map((p) => ({ ...p, n: g.n })));
  const pc = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '–');
  const byDep = DEPS.map((d) => { const x = pl.filter((p) => p.dep === d.key); return { d, n: x.length, full: x.filter((p) => p.outcome === 'full').length, fired: x.filter((p) => p.out).length }; });
  const byName = {};
  for (const p of pl.filter((p) => !p.bot)) { const o = (byName[p.name] ||= { n: 0, full: 0, best: 0 }); o.n++; if (p.outcome === 'full') o.full++; if (p.best) o.best++; }
  const imp = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { const add = JSON.parse(t); const m = [...h, ...(Array.isArray(add) ? add : [])]; setHistory(m); setH(m); }); };
  return (
    <div className="col">
      <div className="panel row">
        <b>Sumber:</b>
        {[['all', 'Semua'], ['web', 'Game web'], ['meja', 'Game fisik']].map(([k, v]) => <button key={k} className={src === k ? 'pri sm' : 'sm'} onClick={() => setSrc(k)}>{v}</button>)}
        <span className="grow" />
        <button className="sm" onClick={() => download('boedak-berdasi-riwayat.json', JSON.stringify(h, null, 1))}>⬇ Ekspor JSON</button>
        <label className="sm" style={{ cursor: 'pointer' }}>⬆ Impor <input type="file" accept=".json" onChange={imp} style={{ display: 'none' }} /></label>
        {ask ? <><span className="small">Hapus semua riwayat?</span><button className="sm" onClick={() => { setHistory([]); setH([]); setAsk(false); }}>Ya, hapus</button><button className="sm ghost" onClick={() => setAsk(false)}>Batal</button></>
          : <button className="sm ghost" onClick={() => setAsk(true)}>Hapus semua</button>}
      </div>
      <div className="status">
        <div className="stat"><div className="k">Game</div><div className="v">{N}</div></div>
        <div className="stat"><div className="k">Kalah Bersama</div><div className="v">{pc(list.filter((g) => g.result !== 'ok').length, N)}</div><div className="small">target desainer ±50%</div></div>
        <div className="stat"><div className="k">Menang Penuh</div><div className="v">{pc(pl.filter((p) => p.outcome === 'full').length, pl.length)}</div><div className="small">dari semua pemain</div></div>
        <div className="stat"><div className="k">Dipecat</div><div className="v">{pc(pl.filter((p) => p.out).length, pl.length)}</div></div>
        <div className="stat"><div className="k">Rata-rata Rep akhir</div><div className="v">{N ? (list.reduce((a, g) => a + g.rep, 0) / N).toFixed(1) : '–'}</div></div>
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="panel grow"><b>Per Departemen</b>
          <table className="t"><thead><tr><th>Departemen</th><th>Dipakai</th><th>Menang Penuh</th><th>Dipecat</th></tr></thead>
            <tbody>{byDep.map((r) => <tr key={r.d.key}><td>{r.d.name}</td><td>{r.n}</td><td>{pc(r.full, r.n)}</td><td>{pc(r.fired, r.n)}</td></tr>)}</tbody></table></div>
        <div className="panel grow"><b>Per pemain manusia</b>
          <table className="t"><thead><tr><th>Nama</th><th>Game</th><th>Menang Penuh</th><th>👑 Karyawan Terbaik</th></tr></thead>
            <tbody>{Object.entries(byName).map(([k, o]) => <tr key={k}><td>{k}</td><td>{o.n}</td><td>{o.full}</td><td>{o.best}</td></tr>)}</tbody></table></div>
      </div>
      <div className="panel"><b>Riwayat game</b>
        <table className="t"><thead><tr><th>Tanggal</th><th>Sumber</th><th>Pemain</th><th>Hasil kantor</th><th>Rep</th><th>Pemain & hasil</th></tr></thead>
          <tbody>{[...list].reverse().map((g, i) => (
            <tr key={i}><td>{new Date(g.date).toLocaleString('id-ID')}</td><td>{g.src === 'web' ? 'web' : 'meja'}</td><td>{g.n}</td><td>{RES[g.result] || g.result}</td><td>{g.rep}</td>
              <td className="small">{g.players.map((p) => `${p.name}${p.bot ? '🤖' : ''} ${OUT[p.outcome]?.split(' ')[0] || ''}${p.best ? '👑' : ''} (KPI ${p.kpi})`).join(' · ')}</td></tr>
          ))}</tbody></table></div>
    </div>
  );
}
