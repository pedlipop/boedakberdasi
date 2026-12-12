// All-bot simulation with the web engine: node scripts/simulate.mjs [players] [games] [mix|coop|bal|self]
import { Game } from '../src/engine/engine.js';
import { runBots } from '../src/engine/bot.js';
const n = +(process.argv[2] || 5), N = +(process.argv[3] || 1000), mode = process.argv[4] || 'mix';
const S = ['coop', 'bal', 'self'];
let loss = 0, full = 0, fired = 0, pl = 0, best = 0; const res = {}; const ev = {};
for (let k = 0; k < N; k++) {
  let seed = (k * 2654435761 + n * 97) >>> 0;
  const pick = (i) => (mode === 'mix' ? S[(seed >>> (i * 2)) % 3] : mode);
  const g = new Game({ players: Array.from({ length: n }, (_, i) => ({ name: 'B' + i, bot: pick(i) })), seed, flags: process.env.FLAGS ? Object.fromEntries(process.env.FLAGS.split(',').map((f) => [f, true])) : {} });
  const left = runBots(g);
  if (left) { console.error('stuck', left.tag); process.exit(1); }
  for (const [a, b] of Object.entries(g.ev)) if (a.startsWith('rep_')) { const kk = 'R_' + a.slice(4).split(' ')[0]; ev[kk] = (ev[kk] || 0) + b; }
  res[g.result] = (res[g.result] || 0) + 1;
  if (g.result !== 'ok') loss++;
  for (const p of g.ps) { pl++; if (p.outcome === 'full') full++; if (p.out) fired++; }
  for (const [a, b] of Object.entries(g.ev)) ev[a] = (ev[a] || 0) + b;
}
const pc = (x, d) => (100 * x / d).toFixed(1) + '%';
console.log(`${n}P ${N} games (${mode}): team loss ${pc(loss, N)}, Menang Penuh ${pc(full, pl)} of players, fired ${pc(fired, pl)}`);
console.log('results', res);
const per = Object.fromEntries(Object.entries(ev).filter(([k]) => /^(R_|pat_|krisis|proj|fatal|mulligan|buy_|kel_ignored|memo_fail|sogok|bonus_)/.test(k)).map(([k, v]) => [k, +(v / N).toFixed(2)]));
console.log('per game', per);
