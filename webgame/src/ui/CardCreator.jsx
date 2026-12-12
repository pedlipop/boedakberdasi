import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import CARDS from '../data/cards.js';
import { Card } from './Card.jsx';
import { download } from './history.js';
import { TH, TH_ICON } from '../engine/engine.js';

const KEY = 'bb_custom_cards_v0361';
const TYPES = [['kinerja', 'Kinerja'], ['aksi', 'Aksi'], ['situasi', 'Situasi'], ['kelalaian', 'Kelalaian'], ['proyek', 'Target Proyek'], ['belanja', 'Belanja Kas'], ['memo', 'Memo'], ['departemen', 'Departemen']];
const VAL_KEYS = ['KPI', 'Rep', 'Kas', 'Bonus', 'Kelalaian', 'SP'];
const TAG_IDEAS = ['EGOIS', 'KORBAN', 'TRIK', 'OMZET', 'SELA', 'JAGA', 'SERANG', 'MEMO', 'KRISIS', 'PELUANG', '⚡ Langsung', '⏳ Putaran depan', 'BARU', 'CEK'];
const blank = () => ({ type: 'kinerja', title: 'Kartu Baru', theme: 'Dok', header: '', pill: '', values: [{ k: 'KPI', n: 1 }, { k: 'Rep', n: 0 }], tags: [], text: '', line: '', code: 'NEW-001' });
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

// Turn an existing game card into editable creator fields.
function fromCard(c) {
  const id = c.id || ''; const p = id.slice(0, 3);
  const base = { ...blank(), code: id, title: c.name, text: c.text || '', tags: [] };
  if (p === 'KIN') return { ...base, type: 'kinerja', theme: c.th, header: 'KINERJA · ' + c.kind, values: [{ k: 'KPI', n: c.kpi }, { k: 'Rep', n: c.rep }, ...(c.kas ? [{ k: 'Kas', n: c.kas }] : []), ...(c.bon ? [{ k: 'Bonus', n: c.bon }] : [])], line: '⚠️ Beda tema: +1 Kelalaian', tags: [c.kind] };
  if (p === 'AKS') return { ...base, type: 'aksi', theme: c.th, values: [], line: c.label, tags: [c.label] };
  if (p === 'SIT') return { ...base, type: 'situasi', theme: '', pill: c.th.length + ' TEMA', values: [], line: (c.krisis ? 'KRISIS · ' : 'PELUANG · ') + c.th.map((t) => TH_ICON[t]).join(' '), tags: [c.krisis ? 'KRISIS' : 'PELUANG'] };
  if (p === 'KEL') return { ...base, type: 'kelalaian', theme: c.th, values: [{ k: 'KPI', n: c.kpi }, ...(c.rep ? [{ k: 'Rep', n: c.rep }] : []), ...(c.kas ? [{ k: 'Kas', n: c.kas }] : [])], line: c.cat + (c.ling ? ' · ⏳' : ' · ⚡'), tags: [c.cat] };
  if (p === 'PRY') return { ...base, type: 'proyek', theme: '', header: 'TARGET PROYEK', pill: c.seq.map((t) => TH_ICON[t]).join('→'), values: [], line: 'Maks. 1 / Triwulan' };
  if (p === 'BUF') return { ...base, type: 'belanja', theme: '', pill: c.cost + ' KAS', values: [], line: 'Maks. 1 pembelian / Triwulan' };
  if (p === 'DEP') return { ...base, type: 'departemen', theme: '', pill: '1×/Q', values: [], text: `🔴 ${c.K} · 🟡 ${c.A} · 🟢 ${c.M}` };
  return base;
}

export default function CardCreator() {
  const [c, setC] = useState(blank());
  const [saved, setSaved] = useState(load());
  const [tag, setTag] = useState('');
  const [src, setSrc] = useState('');
  const ref = useRef(null);
  const set = (k, v) => setC({ ...c, [k]: v });
  const persist = (list) => { setSaved(list); localStorage.setItem(KEY, JSON.stringify(list)); };
  const save = () => { const i = saved.findIndex((x) => x.code === c.code); persist(i >= 0 ? saved.map((x, j) => (j === i ? c : x)) : [...saved, c]); };
  const png = async () => { if (!ref.current) return; const url = await toPng(ref.current.firstChild, { pixelRatio: 3 }); const a = document.createElement('a'); a.href = url; a.download = (c.code || 'kartu') + '.png'; a.click(); };
  const all = [...CARDS.kinerja, ...CARDS.aksi, ...CARDS.situasi, ...CARDS.kelalaian, ...CARDS.proyek, ...CARDS.belanja, ...CARDS.departemen];
  const imp = (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => persist([...saved, ...JSON.parse(t)])); };
  return (
    <div className="page">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="panel col" style={{ flex: '1 1 380px', maxWidth: 560 }}>
          <h3>Card Creator</h3>
          <p className="small">Versi sederhana: efek ditulis manual. Tambahkan tag/elemen dan perubahan nilai (KPI, Rep, Kas, Bonus, ...). Kartu buatan tidak otomatis masuk ke game web, karena aturan baru harus diputuskan desainer dulu.</p>
          <div className="row"><b>Mulai dari kartu yang ada:</b>
            <select value={src} onChange={(e) => { setSrc(e.target.value); const x = all.find((k) => k.id === e.target.value); if (x) setC(fromCard(x)); }}>
              <option value="">— kosong —</option>
              {all.map((k) => <option key={k.id} value={k.id}>{k.id} · {k.name}</option>)}
            </select>
          </div>
          <div className="row"><b>Jenis</b><select value={c.type} onChange={(e) => set('type', e.target.value)}>{TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <b>Tema</b><select value={c.theme} onChange={(e) => set('theme', e.target.value)}><option value="">(tanpa)</option>{TH.map((t) => <option key={t} value={t}>{TH_ICON[t]} {t}</option>)}</select></div>
          <label>Judul kartu<input value={c.title} onChange={(e) => set('title', e.target.value)} style={{ width: '100%' }} /></label>
          <div className="row">
            <label className="grow">Pita atas (kosong = otomatis)<input value={c.header} onChange={(e) => set('header', e.target.value)} style={{ width: '100%' }} /></label>
            <label className="grow">Label kanan (kosong = tema)<input value={c.pill} onChange={(e) => set('pill', e.target.value)} style={{ width: '100%' }} /></label>
          </div>
          <b>Perubahan nilai</b>
          {c.values.map((v, i) => (
            <div className="row" key={i}>
              <select value={VAL_KEYS.includes(v.k) ? v.k : '_'} onChange={(e) => set('values', c.values.map((x, j) => (j === i ? { ...x, k: e.target.value === '_' ? 'Lainnya' : e.target.value } : x)))}>
                {VAL_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}<option value="_">lainnya…</option>
              </select>
              {!VAL_KEYS.includes(v.k) && <input value={v.k} onChange={(e) => set('values', c.values.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} style={{ width: 110 }} />}
              <button className="sm" onClick={() => set('values', c.values.map((x, j) => (j === i ? { ...x, n: +x.n - 1 } : x)))}>−</button>
              <b style={{ width: 30, textAlign: 'center' }}>{v.n > 0 ? '+' + v.n : v.n}</b>
              <button className="sm" onClick={() => set('values', c.values.map((x, j) => (j === i ? { ...x, n: +x.n + 1 } : x)))}>+</button>
              <button className="sm ghost" onClick={() => set('values', c.values.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <div><button className="sm" onClick={() => set('values', [...c.values, { k: 'Bonus', n: 1 }])}>+ Tambah nilai</button> <span className="small">2 nilai pertama tampil di kotak angka, sisanya di teks.</span></div>
          <b>Tag / elemen</b>
          <div className="row">{c.tags.map((t) => <span key={t} className="chip">{t} <a style={{ cursor: 'pointer' }} onClick={() => set('tags', c.tags.filter((x) => x !== t))}>✕</a></span>)}</div>
          <div className="row">
            <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="tulis tag…" onKeyDown={(e) => { if (e.key === 'Enter' && tag.trim()) { set('tags', [...new Set([...c.tags, tag.trim()])]); setTag(''); } }} />
            <button className="sm" onClick={() => { if (tag.trim()) { set('tags', [...new Set([...c.tags, tag.trim()])]); setTag(''); } }}>+ Tag</button>
          </div>
          <div className="row">{TAG_IDEAS.filter((t) => !c.tags.includes(t)).map((t) => <button key={t} className="sm ghost" onClick={() => set('tags', [...c.tags, t])}>{t}</button>)}</div>
          <label>Efek (tulis manual)<textarea rows={3} value={c.text} onChange={(e) => set('text', e.target.value)} style={{ width: '100%' }} /></label>
          <label>Baris pengingat<input value={c.line} onChange={(e) => set('line', e.target.value)} style={{ width: '100%' }} /></label>
          <label>Kode kartu<input value={c.code} onChange={(e) => set('code', e.target.value)} /></label>
          <div className="row">
            <button className="pri" onClick={save}>💾 Simpan</button>
            <button onClick={png}>🖼️ Unduh PNG</button>
            <button className="ghost" onClick={() => { setC(blank()); setSrc(''); }}>Kartu baru</button>
          </div>
        </div>
        <div className="col" style={{ flex: '1 1 340px' }}>
          <div className="panel col" style={{ alignItems: 'center' }}>
            <b>Pratinjau (65×65 mm)</b>
            <div ref={ref}><Card c={c} size="lg" /></div>
          </div>
          <div className="panel col">
            <div className="row"><b>Kartu buatanku ({saved.length})</b><span className="grow" />
              <button className="sm" onClick={() => download('kartu-buatan.json', JSON.stringify(saved, null, 1))}>⬇ Ekspor</button>
              <label className="sm" style={{ cursor: 'pointer' }}>⬆ Impor<input type="file" accept=".json" style={{ display: 'none' }} onChange={imp} /></label></div>
            <div className="row">{saved.map((x, i) => (
              <div key={i} className="opt-card"><Card c={x} size="xs" onClick={() => setC(x)} />
                <button className="sm ghost" onClick={() => persist(saved.filter((_, j) => j !== i))}>Hapus</button></div>
            ))}{!saved.length && <span className="small">Belum ada.</span>}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
