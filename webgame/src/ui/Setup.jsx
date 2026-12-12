import React, { useState } from 'react';
import { BOT_STYLES } from '../engine/bot.js';
import cover from '../assets/cover.webp';

const NAMES = ['Ani', 'Budi', 'Candra', 'Dina', 'Eko', 'Fitri'];

export default function Setup({ onStart }) {
  const [n, setN] = useState(5);
  const [seats, setSeats] = useState(NAMES.map((nm, i) => ({ name: nm, type: i === 0 ? 'human' : ['coop', 'bal', 'self'][i % 3] })));
  const [leader, setLeader] = useState('dice');
  const [blur, setBlur] = useState('auto');
  const humans = seats.slice(0, n).filter((s) => s.type === 'human').length;
  const set = (i, k, v) => setSeats(seats.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const start = () => {
    const players = seats.slice(0, n).map((s) => ({ name: s.name.trim() || 'Manajer', bot: s.type === 'human' ? null : s.type }));
    const fl = leader === 'dice' ? null : +leader;
    onStart({ players, firstLeader: fl, blur: blur === 'auto' ? humans >= 2 : blur === 'on' });
  };
  return (
    <div className="page">
      <div className="hero">
        <div>
          <h1>Rapat dimulai.<br />Siapa yang dipecat duluan?</h1>
          <p>Jaga Reputasi kantor bersama-sama, sambil memastikan KPI-mu sendiri tidak jatuh. Empat Triwulan, satu tahun kerja, satu layar untuk semua.</p>
          <p className="small">Aturan lengkap v0.3.6.1 (buku draf 2g). Departemen dipakai sejak game pertama.</p>
        </div>
        <img src={cover} alt="Para manajer panik di meja rapat" />
      </div>
      <div className="memo col" style={{ maxWidth: 760, margin: '0 auto' }}>
        <h2>Siapkan ruang rapat</h2>
        <div className="row">
          <b>Jumlah pemain</b>
          <div className="seg">{[4, 5, 6].map((k) => <button key={k} className={k === n ? 'on' : ''} onClick={() => setN(k)}>{k}</button>)}</div>
          <span className="small">Balance desainer difokuskan untuk 5 pemain.</span>
        </div>
        <div className="col">
          {seats.slice(0, n).map((s, i) => (
            <div className="seat" key={i}>
              <b>{i + 1}</b>
              <input value={s.name} onChange={(e) => set(i, 'name', e.target.value)} maxLength={14} aria-label={`Nama pemain ${i + 1}`} />
              <select value={s.type} onChange={(e) => set(i, 'type', e.target.value)} aria-label={`Jenis pemain ${i + 1}`}>
                <option value="human">Manusia</option>
                {Object.entries(BOT_STYLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          ))}
        </div>
        <div className="row">
          <b>Pimpinan Rapat pertama</b>
          <select value={leader} onChange={(e) => setLeader(e.target.value)}>
            <option value="dice">Undi dengan dadu</option>
            {seats.slice(0, n).map((s, i) => <option key={i} value={i}>{s.name}</option>)}
          </select>
        </div>
        <div className="row">
          <b>Layar blur saat gantian</b>
          <select value={blur} onChange={(e) => setBlur(e.target.value)}>
            <option value="auto">Otomatis (nyala kalau 2+ manusia)</option>
            <option value="on">Selalu nyala</option>
            <option value="off">Mati</option>
          </select>
        </div>
        <p className="small">Sebelum giliran tiap pemain manusia, layar ditutup sampai pemain itu menekan namanya. Kartu di tangan dan di meja hanya terlihat oleh pemiliknya.</p>
        <div className="row"><button className="pri" onClick={start} disabled={!n}>Mulai rapat</button></div>
      </div>
    </div>
  );
}
