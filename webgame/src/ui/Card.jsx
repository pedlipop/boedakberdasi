import React from 'react';
import { icon, frame, back } from './assets.js';
import { TH_ICON, TH_NAME, MEMO_NAME } from '../engine/engine.js';

export const kindOf = (c) => {
  if (!c) return 'kinerja';
  if (c.type) return c.type;
  const p = (c.id || '').slice(0, 3);
  return { KIN: 'kinerja', AKS: 'aksi', SIT: 'situasi', KEL: 'kelalaian', PRY: 'proyek', BUF: 'belanja', DEP: 'departemen' }[p] || (c.rule ? 'memo' : 'kinerja');
};
const KIND_ICON = { kinerja: 'kinerja', aksi: 'aksi', situasi: 'situasi', kelalaian: 'kelalaian', proyek: 'proyek', belanja: 'belanja', memo: 'memo', departemen: 'rep' };
const KIND_NAME = { kinerja: 'KINERJA', aksi: 'AKSI', situasi: 'SITUASI', kelalaian: 'KELALAIAN', proyek: 'PROYEK', belanja: 'BELANJA KAS', memo: 'MEMO', departemen: 'DEPARTEMEN' };
const sgn = (n) => (n > 0 ? '+' + n : '' + n);
const cls = (n) => (n > 0 ? 'pos' : n < 0 ? 'negc' : '');

export function CardBack({ kind = 'kinerja', size = 'sm', label }) {
  return (
    <div className={`bb back ${size}`}>
      <img className="fr" src={back(kind)} alt="" />
      <img className="ic" src={icon(KIND_ICON[kind])} alt="" />
      <div className="nm">{label || KIND_NAME[kind]}</div>
    </div>
  );
}

// Generic card. `c` may be a real game card or a custom card from the creator
// ({type, title, theme, pill, header, s1, s2, text, line, code, tags}).
export function Card({ c, size = 'sm', onClick, selected, dim, title }) {
  const kind = kindOf(c);
  let hdr = KIND_NAME[kind], pil = '', ttl = c.name || c.title || '', s1 = null, s2 = null, fx = c.text || '', ln = '', ftr = c.id || c.code || '', tags = c.tags || [];
  if (c.type) { // custom card from the creator
    hdr = c.header || hdr; pil = c.pill || (c.theme ? TH_ICON[c.theme] + ' #' + c.theme : '');
    const vals = (c.values || []).filter((v) => v.n !== 0 && v.n !== '' && v.n != null);
    if (vals[0]) s1 = [sgn(+vals[0].n) + ' ' + vals[0].k, cls(+vals[0].n)];
    if (vals[1]) s2 = [sgn(+vals[1].n) + ' ' + vals[1].k, cls(+vals[1].n)];
    if (vals.length > 2) fx = vals.slice(2).map((v) => sgn(+v.n) + ' ' + v.k).join(' · ') + (fx ? ' — ' + fx : '');
    ln = c.line || '';
  } else if (kind === 'kinerja') {
    hdr = 'KINERJA · ' + c.kind; pil = `${TH_ICON[c.th]} #${c.th}`;
    s1 = [sgn(c.kpi) + ' KPI', cls(c.kpi)]; s2 = [sgn(c.rep) + ' Rep', cls(c.rep)];
    ln = '⚠️ Beda tema: +1 Kelalaian';
  } else if (kind === 'aksi') {
    pil = `${TH_ICON[c.th]} #${c.th}`; ln = c.label + (c.timing === 'SELA' ? ' · "Maaf, Pak!"' : '');
  } else if (kind === 'situasi') {
    pil = `${c.th.length} TEMA`; fx = c.text;
    ln = `${c.krisis ? 'KRISIS' : 'PELUANG'} · ${c.th.map((t) => TH_ICON[t]).join(' ')}`;
  } else if (kind === 'kelalaian') {
    pil = `${TH_ICON[c.th]} #${c.th}`; ln = `${c.cat} · ${c.ling ? '⏳ s.d. putaran depan' : '⚡ Langsung'}`;
  } else if (kind === 'proyek') {
    hdr = 'TARGET PROYEK'; pil = c.seq.map((t) => TH_ICON[t]).join('→'); ln = 'Maks. 1 / Triwulan';
  } else if (kind === 'belanja') {
    pil = `${c.cost} KAS`; ln = 'Maks. 1 pembelian / Triwulan';
  } else if (kind === 'memo') {
    pil = `${TH_ICON[c.th]} #${c.th}`; ttl = MEMO_NAME[c.key]; fx = c.rule; ln = `✔ ${c.ok}`;
  }
  if (kind === 'departemen' && !c.type) {
    return (
      <div className={`bb dep ${size} ${selected ? 'sel' : ''} ${dim ? 'dim' : ''}`} onClick={onClick} title={title}>
        <img className="fr" src={frame('departemen')} alt="" />
        <div className="z hdr">DEPARTEMEN</div><div className="z pil">1×/Q</div>
        <div className="z ttl">{c.name}</div>
        <div className="z depfx">
          <div><b>🔴 1–3</b> {c.K}</div><div><b>🟡 4–7</b> {c.A}</div><div><b>🟢 8–10</b> {c.M}</div>
        </div>
        <div className="z ftr">{c.id}</div>
      </div>
    );
  }
  return (
    <div className={`bb ${size} ${selected ? 'sel' : ''} ${dim ? 'dim' : ''} ${onClick ? 'click' : ''}`} onClick={onClick} title={title || `${ttl}${fx ? ' — ' + fx : ''}`}>
      <img className="fr" src={frame(kind)} alt="" />
      <div className="z hdr">{hdr}</div>
      <div className="z pil">{pil}</div>
      <div className="z win">
        <img src={icon(c.type && c.theme ? { Dok: 'dok', Ops: 'ops', Keu: 'keu', Pol: 'pol' }[c.theme] : (kind === 'kinerja' || kind === 'aksi' || kind === 'kelalaian') && c.th ? { Dok: 'dok', Ops: 'ops', Keu: 'keu', Pol: 'pol' }[c.th] : KIND_ICON[kind])} alt="" />
        <span className="t">{ttl}</span>
        {s1 && fx && <span className="wfx">{fx}</span>}
        {tags.length > 0 && <span className="tags">{tags.map((t) => <i key={t}>{t}</i>)}</span>}
      </div>
      {s1 && <div className={`z s1 ${s1[1]}`}>{s1[0]}</div>}
      {s2 && <div className={`z s2 ${s2[1]}`}>{s2[0]}</div>}
      {fx && !s1 && <div className="z fx tall">{fx}</div>}
      {ln && <div className="z ln">{ln}</div>}
      <div className="z ftr">{ftr}</div>
    </div>
  );
}

export function ThemeChip({ th }) {
  return <span className={`chip th-${th}`}>{TH_ICON[th]} {TH_NAME[th]}</span>;
}

// ---------- digital compact card (board view) + Card Inspector ----------
const KIND_COLOR = { kinerja: 'var(--navy)', aksi: 'var(--mag)', situasi: 'var(--coral)', kelalaian: '#6b3fa0', proyek: 'var(--teal-d)', belanja: 'var(--mus)', memo: 'var(--mus)', departemen: 'var(--navy)' };
const listeners = new Set();
let inspState = null;
export function setInspector(s) { inspState = s; listeners.forEach((f) => f(s)); }
export function useInspector() {
  const [s, set] = React.useState(inspState);
  React.useEffect(() => { listeners.add(set); return () => listeners.delete(set); }, []);
  return s;
}
let hoverTimer = null;
const insProps = (c) => ({
  onMouseEnter: (e) => { const x = e.clientX, y = e.clientY; clearTimeout(hoverTimer); hoverTimer = setTimeout(() => { if (!inspState || !inspState.pinned) setInspector({ c, x, y }); }, 260); },
  onMouseLeave: () => { clearTimeout(hoverTimer); if (inspState && !inspState.pinned) setInspector(null); },
  onContextMenu: (e) => { e.preventDefault(); clearTimeout(hoverTimer); setInspector({ c, x: e.clientX, y: e.clientY, pinned: true }); },
});

export function MiniCard({ c, onClick, act, sel, dim, faceDown, small, badge }) {
  const kind = kindOf(c);
  if (faceDown) return <div className={`mc back ${small ? 'chipc' : ''}`} style={{ '--kc': KIND_COLOR[kind] }}><img src={icon(KIND_ICON[kind])} alt="" /><span>{KIND_NAME[kind]}</span></div>;
  const th = typeof c.th === 'string' ? c.th : null;
  const col = th ? `var(--${th})` : kind === 'situasi' ? (c.krisis ? 'var(--coral)' : 'var(--green)') : KIND_COLOR[kind];
  let title = c.name || c.title || '', top = KIND_NAME[kind], pills = null, foot = '', body = '';
  if (kind === 'kinerja') { top = `${TH_ICON[th]} ${c.kind}`; pills = [[sgn(c.kpi), 'KPI', cls(c.kpi)], [sgn(c.rep), 'Rep', cls(c.rep)]]; body = c.text; }
  else if (kind === 'aksi') { top = `${TH_ICON[th]} AKSI`; foot = c.label; body = c.text; }
  else if (kind === 'situasi') { top = `${c.krisis ? 'KRISIS' : 'PELUANG'} ${c.th.map((t) => TH_ICON[t]).join('')}`; body = c.nums || c.text; }
  else if (kind === 'kelalaian') { top = `${TH_ICON[th]} ${c.cat}`; foot = c.ling ? '⏳ s.d. putaran depan' : '⚡ Langsung'; }
  else if (kind === 'proyek') { top = 'PROYEK'; body = c.seq.map((t) => TH_ICON[t]).join(' → '); }
  else if (kind === 'memo') { title = MEMO_NAME[c.key]; top = `${TH_ICON[th]} MEMO`; body = c.rule; }
  else if (kind === 'departemen') { top = 'DEPARTEMEN'; body = '1× per Triwulan'; }
  else if (kind === 'belanja') { top = `${c.cost} KAS`; body = c.text; }
  if (small) {
    return (
      <button type="button" className={`mc chipc ${act ? 'act' : ''} ${sel ? 'sel' : ''} ${dim ? 'dim' : ''}`} style={{ '--kc': col }} onClick={onClick} {...insProps(c)} aria-label={title}>
        <i className="rb" />{th ? TH_ICON[th] : ''} <b>{title}</b>
      </button>
    );
  }
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={`mc ${act ? 'act' : ''} ${sel ? 'sel' : ''} ${dim ? 'dim' : ''}`} style={{ '--kc': col }} onClick={onClick} {...insProps(c)} aria-label={onClick ? title : undefined}>
      <span className="rb">{top}</span>
      <b className="tt">{title}</b>
      {pills ? <span className="pl">{pills.map(([n, k, cl]) => <span key={k} className={cl}>{n}<small>{k}</small></span>)}</span> : body ? <span className="bd">{body}</span> : null}
      {foot && <span className="ft">{foot}</span>}
      {badge && <span className="bdg">{badge}</span>}
    </Tag>
  );
}

export function Inspector() {
  const s = useInspector();
  if (!s) return null;
  const W = 240, H = 330;
  const left = Math.min(Math.max(8, s.x + 18), window.innerWidth - W - 12);
  const top = Math.min(Math.max(8, s.y - 60), window.innerHeight - H - 12);
  const c = s.c, kind = kindOf(c);
  const extra = kind === 'memo' ? `${c.rule}. Berhasil: ${c.ok}. Gagal: ${c.fail}.` : kind === 'departemen' ? '' : c.text;
  return (
    <div className={`insp ${s.pinned ? 'pin' : ''}`} style={{ left, top }} role="dialog" aria-label={`Detail ${c.name || ''}`}>
      {s.pinned && <button className="x" onClick={() => setInspector(null)} aria-label="Tutup">×</button>}
      <Card c={c} size="ins" />
      {extra && <p>{extra}</p>}
      {!s.pinned && <p className="small">Klik kanan untuk menahan jendela ini.</p>}
    </div>
  );
}
