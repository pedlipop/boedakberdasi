import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/styles.css';
import Setup from './ui/Setup.jsx';
import GameView from './ui/GameView.jsx';
import CardCreator from './ui/CardCreator.jsx';
import Tracker from './ui/Tracker.jsx';
import Rules from './ui/Rules.jsx';
import { icon } from './ui/assets.js';

function App() {
  const [tab, setTab] = useState('game');
  const [cfg, setCfg] = useState(null);
  const tabs = [['game', '🎲 Main'], ['creator', '🃏 Card Creator'], ['tracker', '📊 Stat Tracker'], ['rules', '📖 Kartu & Aturan']];
  return (
    <>
      <div className="nav">
        <div className="brand"><img src={icon('pimpinan')} alt="" />BOEDAK BERDASI <span style={{ fontWeight: 600, opacity: .8 }}>v0.3.6.1</span></div>
        {tabs.map(([k, v]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{v}</button>)}
      </div>
      <div style={{ display: tab === 'game' ? 'block' : 'none' }}>
        {cfg ? <GameView key={cfg.key} config={cfg} onExit={() => setCfg(null)} /> : <Setup onStart={(c) => setCfg({ ...c, key: Date.now() })} />}
      </div>
      {tab === 'creator' && <CardCreator />}
      {tab === 'tracker' && <Tracker />}
      {tab === 'rules' && <Rules />}
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
