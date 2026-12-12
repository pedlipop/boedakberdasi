// Bot players. Heuristics are ported from simulation/bb_sim_v0361.py so that
// all-bot games behave like the balance simulator. Three styles:
// coop (cares about Reputasi), bal (balanced), self (chases own KPI).
import { TH, MEMO_OF } from './engine.js';

export const BOT_STYLES = { coop: 'Bot Kooperatif', bal: 'Bot Seimbang', self: 'Bot Egois' };

const repw = (g, p) => {
  const base = { coop: 1.3, bal: 0.85, self: 0.35 }[p.bot] ?? 0.85;
  let m = 1 + Math.max(0, 9 - g.rep) * 0.3;
  if (g.q === 4) m *= 1.3;
  return base * m;
};
const kpiw = (p, k = p.kpi) => (k <= 3 ? 1.6 : k <= 7 ? 1.0 : 0.5);
const raw = (g, p, c) => c.kpi * kpiw(p) + c.rep * repw(g, p) + c.kas * 0.35 + c.bon * 0.4;
const expKel = (g, p) => 1.36 * kpiw(p) + 0.5 * repw(g, p) + 0.2;
const optVals = (req) => req.options.filter((o) => !o.disabled).map((o) => o.v);
const pickTop = (g, req) => {
  const vs = optVals(req); if (!vs.length) return null;
  const mx = Math.max(...vs.map((v) => g.ps[v]?.kpi ?? -1));
  const best = vs.filter((v) => (g.ps[v]?.kpi ?? -1) === mx);
  return g.rng.pick(best);
};

function projValue(g, p, th) {
  if (!g.proj || g.projDone) return 0;
  const seq = g.proj.seq;
  const cand = [...g.row.filter((r) => !r.filler).map((r) => r.c.th), th];
  if (cand.length >= 3 && cand.slice(-3).every((t, i) => t === seq[i])) return 1.2 + 0.6 * repw(g, p);
  for (const k of [2, 1]) if (cand.length >= k && cand.slice(-k).every((t, i) => t === seq[i])) return 0.25 * k * (0.5 + 0.5 * repw(g, p));
  return 0;
}
function patternValue(g, p, th) {
  const rem = (g.leftAfter || []).length;
  const rt = [...g.row.map((r) => r.c.th), th];
  const samples = rem === 0 ? 1 : 6;
  let tot = 0;
  const [sup, kom] = g.n >= 6 ? [5, 4] : [4, 3];
  for (let s = 0; s < samples; s++) {
    const r2 = [...rt];
    for (let i = 0; i < rem; i++) r2.push(g.rng.random() < 0.65 ? g.rng.pick(g.focus) : g.rng.pick(TH));
    for (let i = r2.length; i < g.n; i++) r2.push(g.rng.pick(TH));
    const cnt = {}; r2.forEach((t) => { cnt[t] = (cnt[t] || 0) + 1; });
    const ent = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    const [t, mx] = ent[0];
    let res = mx >= sup ? 'super' : mx >= kom ? 'kompak' : ent.filter(([, v]) => v >= 2).length >= 2 ? 'pair' : 'buntu';
    let val = { super: 2 * repw(g, p) + 0.35, kompak: repw(g, p), pair: 0, buntu: -2 * repw(g, p) - 0.35 }[res];
    if (res === 'buntu' && g.projThisRound) val = 0;
    if (res === 'super' && t === th) val += kpiw(p) + 0.4;
    if (res === 'kompak' && t === th && g.focus.includes(th)) val += kpiw(p);
    tot += val;
  }
  return (tot / samples) * 0.8;
}
export function cardValue(g, p, c, kebalAvail) {
  let v = raw(g, p, c);
  if (c.kpi > 0 && p.kpi + c.kpi > 10) v -= (p.kpi + c.kpi - 10) * kpiw(p);
  const match = g.focus.includes(c.th);
  if (c.eff === 'memo') v += { coop: 0.1, bal: 0.3, self: 0.5 }[p.bot] ?? 0.3;
  if (!match) {
    if (c.eff === 'discard' || c.eff === 'abaikan' || p.abaikan) { /* free */ }
    else if (kebalAvail) v -= 0.4;
    else v -= expKel(g, p);
  } else if (g.dblTheme(c.th)) v += 0.4;
  if (c.eff === 'discard' && (p.hidden.length || p.open.length)) v += 0.6;
  if (g.memoActive(p, 'REVISI') && !match) v -= 1.5;
  if (g.memoActive(p, 'LEMBUR')) v += match ? 0.8 : -0.8;
  if (g.memoActive(p, 'DIINCER')) v += match ? 0.8 : -0.8;
  v += projValue(g, p, c.th);
  v += patternValue(g, p, c.th);
  return v;
}
function wantsAttack(o, t) {
  if (o.bot === 'coop') return t.kpi >= 9 && o.kpi <= 5;
  if (o.bot === 'bal') return t.kpi >= o.kpi + 2;
  return t.kpi >= o.kpi - 1;
}
function aksiValue(g, p, a) {
  const aw = { coop: 0.2, bal: 0.6, self: 1.0 }[p.bot] ?? 0.6;
  const hid = p.hidden.length > 0;
  const hcost = hid ? 1.36 * kpiw(p) + 0.5 * repw(g, p) : 0;
  const top = g.others(p).sort((x, y) => y.kpi - x.kpi)[0];
  switch (a.eff) {
    case 'serang_top': return top && top.kpi >= p.kpi && !g.protectedFrom(top, p) ? 0.4 + aw * 0.8 : 0.1;
    case 'jaga_discard': case 'jaga_discard_any': return hid || p.open.length ? hcost + 0.3 : 0.1;
    case 'jaga_abaikan': return p.hidden.length * (hcost || 1) + 0.1;
    case 'trik_swap2_b': case 'trik_swap1_b': return 0.5;
    case 'rep_memo': return repw(g, p);
    case 'memo': return 0.2 + aw * 0.5;
    case 'kas_peek': return 0.35;
    case 'serang_replace': return 0.1 + aw * 0.3;
    case 'jaga_memo_or_kel_b': return 0.4 + (hid ? hcost : p.memo ? 0.5 : 0);
    case 'kpi1': case 'kpi1_next': return p.kpi < 10 ? kpiw(p) : 0;
    case 'steal_b': return 0.4 + aw * 0.4;
    case 'pay_discard_any': return p.b < 1 || !g.canBonus(p) ? -1 : (hid ? hcost : -1) - 0.4;
    case 'rep2': return g.rep < 15 ? (g.rep <= 5 ? 3 : 2) * repw(g, p) : 0;
    case 'b2': return g.canBonus(p) ? 0.8 : -1;
    case 'kas_b': return 0.75;
    case 'kpi_b': return kpiw(p) + 0.4;
    case 'kpi_rep': return kpiw(p) + repw(g, p);
    case 'steal_prev': return p.bot === 'coop' ? -1 : kpiw(p) + 0.3;
    case 'give_kel': return 0.3 + aw * 1.0;
    case 'pass_kel': return hid ? hcost + aw * 0.5 : 0;
    case 'drop_memo_b': return 0.4 + (p.memo ? 0.5 : 0);
    default: return 0;
  }
}
function depWanted(g, p, phase) {
  const z = g.zone(p); const d = p.dep; const k = d + z;
  if (phase === 'pre') return k === 'OPSM' && p.front.some((c) => c.th === 'Ops' && g.focus.includes('Ops'));
  switch (k) {
    case 'HRDK': case 'LEGALK': case 'MKTK': return p.hidden.length > 0 || p.open.length > 0 || (k === 'LEGALK' && !!p.memo);
    case 'HRDM': return p.bot !== 'coop';
    case 'FINK': return p.ha.length > 0;
    case 'FINA': return false;
    case 'FINM': return p.bot === 'self';
    case 'OPSK': return true;
    case 'OPSA': return p.ha.length > 0 && g.rep <= 10;
    case 'OPSM': return p.card && p.card.th === 'Ops';
    case 'LEGALA': return !!p.memo;
    case 'LEGALM': return false;
    case 'MKTM': return true;
    case 'GAK': return false;
    case 'GAA': return false;
    case 'GAM': return true;
    case 'HRDA': return false;
    default: return false;
  }
}

function botTurn(g, p, req) {
  const has = (v) => req.options.some((o) => o.v === v);
  const kebalAvail = !p.aksiUsed && g.activeBack(p).some((a) => ['jaga_abaikan', 'jaga_discard', 'jaga_discard_any', 'pay_discard_any', 'pass_kel', 'jaga_memo_or_kel_b'].includes(a.eff));
  if (req.phase === 'pre') {
    if (has('b:sogok') && ((g.q === 4 && p.kpi <= 6) || p.kpi <= 3)) return 'b:sogok';
    if (p.front.length && !p.front.some((c) => g.focus.includes(c.th)) && !p.abaikan && p._swapGr !== g.gr) {
      if (has('b:peek') && g.kinDeck.length >= 3) { p._swapGr = g.gr; p._swapKind = 'peek'; return 'b:peek'; }
      if (has('b:swap') && g.kinDeck.length) { p._swapGr = g.gr; p._swapKind = 'swap'; return 'b:swap'; }
    }
    if (has('dep') && depWanted(g, p, 'pre')) return 'dep';
    const places = req.options.filter((o) => o.v.startsWith('place:'));
    let best = null, bv = -1e9;
    for (const o of places) { const v = cardValue(g, p, o.card, kebalAvail); if (v > bv) { bv = v; best = o.v; } }
    return best || req.options[0].v;
  }
  const aks = req.options.filter((o) => o.v.startsWith('aksi:'));
  if (aks.length) {
    let best = null, bv = -1e9;
    for (const o of aks) { const v = aksiValue(g, p, o.card); if (v > bv) { bv = v; best = o.v; } }
    const held = p.back.length + p.ha.length;
    const left = g.n - g.rd;
    const thr = left > held ? 0.6 : 0.0;
    if (bv > thr) return best;
  }
  if (has('dep') && depWanted(g, p, 'post')) return 'dep';
  return 'done';
}

export function botDecide(g, req) {
  const p = req.actor >= 0 ? g.ps[req.actor] : g.curLeader;
  const vs = optVals(req);
  const first = vs[0];
  switch (req.tag) {
    case 'roll': case 'info': return first;
    case 'mulligan': {
      const w = {}; g.poolAll.forEach((s) => s.th.forEach((t) => { w[t] = (w[t] || 0) + 1; }));
      const top = Object.keys(w).sort((a, b) => w[b] - w[a]).slice(0, 2);
      return p.hk.filter((c) => top.includes(c.th)).length < 2 && g.kinDeck.length >= p.hk.length;
    }
    case 'aksiSwap': return 'none';
    case 'setupFront': {
      const cards = [...p.hk].sort((a, b) => raw(g, p, b) - raw(g, p, a));
      const out = [];
      for (const c of cards) if (out.length < 3 && !out.some((f) => f.th === c.th)) out.push(c);
      for (const c of cards) if (out.length < 3 && !out.includes(c)) out.push(c);
      return out.slice(0, req.multi[0]).map((c) => c.id);
    }
    case 'setupBack': case 'aksiSwapPick': case 'humasPick': case 'thrPick':
      if (req.tag === 'thrPick') return [...g.alive()].sort((a, b) => a.kpi - b.kpi).slice(0, req.multi[0]).map((x) => x.i);
      return vs.slice(0, req.multi[0]);
    case 'q4tie': return g.rng.shuffle([...vs]).slice(0, req.multi[0]);
    case 'refillFront': {
      const ths = p.front.map((c) => c.th);
      const sorted = [...p.hk].sort((a, b) => raw(g, p, b) - raw(g, p, a));
      return (sorted.find((c) => !ths.includes(c.th)) || sorted[0]).id;
    }
    case 'refillBack': return first;
    case 'order': return 'dice';
    case 'cut': {
      const src = req.options.find((o) => o.v && o.v.startsWith('aksi:'));
      if (src && g.proj && !g.projDone && p.front.some((c) => projValue(g, p, c.th) > 1)) return src.v;
      return null;
    }
    case 'turn': return botTurn(g, p, req);
    case 'selaBot': { const t = g.ps[req.target]; return wantsAttack(p, t) ? vs.find((v) => v) : null; }
    case 'memoTarget': case 'attack': case 'attackTop': case 'peekTarget': return pickTop(g, req);
    case 'nularTarget': return pickTop(g, req);
    case 'giftTarget': return first;
    case 'giftAmount': return first;
    case 'friendKel': return vs.includes(p.i) ? p.i : vs.find((v) => v != null);
    case 'discardKel': return vs[vs.length - 1];
    case 'bonusCard': {
      const zone = req.options.filter((o) => o.v.startsWith('front:'));
      if (!zone.length) return first;
      let worst = zone[0], wv = 1e9;
      for (const o of zone) { const v = cardValue(g, p, o.card, false); if (v < wv) { wv = v; worst = o; } }
      return worst.v;
    }
    case 'peekPick': {
      let best = req.options[0], bv = -1e9;
      for (const o of req.options) { const v = o.card.kpi !== undefined ? cardValue(g, p, o.card, false) : 0; if (v > bv) { bv = v; best = o; } }
      return best.v;
    }
    case 'swapTable': {
      // swap a non-matching front card for a matching hand card
      const bad = p.front.find((c) => !g.focus.includes(c.th));
      const good = p.hk.find((c) => g.focus.includes(c.th));
      if (bad && good) { p._swapWant = good.id; return 'front:' + bad.id; }
      return null;
    }
    case 'swapHand': return p._swapWant && vs.includes(p._swapWant) ? p._swapWant : first;
    case 'choice': return vs[0];
    case 'chooseNext': return g.rng.pick(vs);
    case 'discardAksiHand': case 'gaPick': case 'legalMemo': return vs.includes(p.i) ? p.i : first;
    case 'thrMode': return p.bot === 'self' || g.q === 4 ? 'k' : 'b';
    case 'vote': {
      if (req.voteTag === 'fatal') return g.rep <= 13;
      if (req.voteTag && req.voteTag.startsWith('belanja')) {
        if (p.bot === 'coop') return true;
        if (p.bot === 'bal') return g.rep <= 10 || req.voteTag.endsWith('003');
        return req.voteTag.endsWith('003') || req.voteTag.endsWith('001') || g.rep <= 6;
      }
      return true;
    }
    case 'belanjaBot': {
      const c = (cost) => vs.find((v) => v === `BUF-00${cost - 1}`);
      if (c(5) && g.rep <= 7) return c(5);
      if (c(4) && (p.bot !== 'self' || p.kpi < 10)) return c(4);
      if (c(3) && (g.rep <= 9 || g.alive().some((x) => x.memo || x.open.length))) return c(3);
      if (c(5) && g.q === 4) return c(5);
      if (c(2) && g.kas >= 5 && g.rd >= g.n - 2) return c(2);
      return null;
    }
    default: return first;
  }
}

// Run bots until a human has to decide (or the game ends).
export function runBots(g, maxSteps = 100000) {
  let n = 0;
  while (g.pending && n++ < maxSteps) {
    const req = g.pending;
    const actor = req.actor >= 0 ? g.ps[req.actor] : null;
    if (actor ? !actor.bot : g.humans.length > 0) return req;
    g.answer(botDecide(g, req));
  }
  return g.pending;
}
export { MEMO_OF };
