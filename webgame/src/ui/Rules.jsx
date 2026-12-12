import React, { useState } from 'react';
import CARDS from '../data/cards.js';
import { INTERPRETATIONS } from '../engine/engine.js';
import { Card } from './Card.jsx';

const KINDS = [['kinerja', 'Kinerja (60)'], ['aksi', 'Aksi (36)'], ['situasi', 'Situasi (28)'], ['kelalaian', 'Kelalaian (28)'], ['proyek', 'Proyek (8)'], ['belanja', 'Belanja Kas (4)'], ['memo', 'Memo (4 jenis)'], ['departemen', 'Departemen (6)']];

export default function Rules() {
  const [k, setK] = useState('kinerja');
  const [zoom, setZoom] = useState(null);
  return (
    <div className="page col">
      {zoom && <div className="zoom" onClick={() => setZoom(null)}><Card c={zoom} size="xl" /></div>}
      <div className="panel col">
        <h3>Tafsiran aturan yang dipakai web ini (CEK)</h3>
        <p className="small">Aturan mengikuti buku v0.3.6.1 draf 2g. Di bagian yang bukunya belum jelas, web ini memakai tafsiran di bawah. Semuanya bisa diganti kalau desainer memutuskan lain. Tidak ada aturan baru yang ditambahkan.</p>
        <ol>{INTERPRETATIONS.map((t, i) => <li key={i} style={{ marginBottom: 4 }}>{t}</li>)}</ol>
      </div>
      <div className="panel col">
        <h3>Galeri kartu</h3>
        <div className="row">{KINDS.map(([kk, v]) => <button key={kk} className={k === kk ? 'pri sm' : 'sm'} onClick={() => setK(kk)}>{v}</button>)}</div>
        <div className="row">{CARDS[k].map((c, i) => <Card key={c.id || i} c={c} size={k === 'departemen' ? 'lg' : 'md'} onClick={() => setZoom(c)} />)}</div>
      </div>
    </div>
  );
}
