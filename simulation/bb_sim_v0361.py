"""Boedak Berdasi v3.5(.3) Monte-Carlo simulator.
Implements the rules from the illustrated rulebook + card sheets as literally as possible.
Every place where the rules were silent/ambiguous is tagged  # ASSUMPTION Ax
"""
import random, collections, json, sys, os
FLAGS=set(os.environ.get('BBFLAGS','').split(','))
KASCAP=int(os.environ.get('KASCAP','10'))

TH = ['Dok', 'Ops', 'Keu', 'Pol']
MEMO_OF = {'Dok': 'REVISI', 'Ops': 'LEMBUR', 'Keu': 'BEKU', 'Pol': 'DIINCER'}

# ---------------- Kinerja (15 per theme, identical stats; verified against card sheet p1) ----------------
KIN_ROWS = [
    ('Egois +3/-2', 3, -2, 0, 0, None),          # 01
    ('Egois +2/-1', 2, -1, 0, 0, None),          # 02
    ('Egois +2/-1/-1Kas', 2, -1, -1, 0, None),   # 03
    ('Langka +1/+1', 1, 1, 0, 0, None),          # 04
    ('Standar +1/0', 1, 0, 0, 0, None),          # 05
    ('Memo +1/0 +memo', 1, 0, 0, 0, 'memo'),     # 06
    ('Omzet +1/-1/+1Kas', 1, -1, 1, 0, None),    # 07
    ('Trik 0/0 buang Kel', 0, 0, 0, 0, 'discard'),  # 08
    ('Trik 0/0 Kebal +1B', 0, 0, 0, 1, 'kebal'),    # 09
    ('Omzet 0/0 +2Kas', 0, 0, 2, 0, None),          # 10
    ('Trik 0/0 +2B +memo', 0, 0, 0, 2, 'memo'),     # 11
    ('Trik 0/0 +1B buang Kel', 0, 0, 0, 1, 'discard'),  # 12
    ('Kantor 0/+1', 0, 1, 0, 0, None),              # 13
    ('Korban -1/+2', -1, 2, 0, 0, None),            # 14
    ('Korban -1/+1/+1Kas', -1, 1, 1, 0, None),      # 15
]
assert len(KIN_ROWS) == 15


class K:  # Kinerja card
    __slots__ = ('id', 'th', 'n', 'kind', 'kpi', 'rep', 'kas', 'bon', 'eff')

    def __init__(s, i, th, n, row):
        s.id = i; s.th = th; s.n = n
        s.kind, s.kpi, s.rep, s.kas, s.bon, s.eff = row


def all_kin():
    out = []
    i = 0
    for th in TH:
        for n, row in enumerate(KIN_ROWS, 1):
            i += 1
            out.append(K(i, th, n, row))
    return out


# ---------------- Aksi ----------------
# type: SELA (interrupt when opponent steps up), URUT (after a card of theme X), OWN (own turn), CUT (potong antrean)
AKS = {
    1: ('Dok', 'SELA', 'sela_kpi'), 2: ('Dok', 'OWN', 'serang_top'), 3: ('Dok', 'OWN', 'jaga_discard'),
    4: ('Dok', 'OWN', 'jaga_kebal'), 5: ('Dok', 'OWN', 'trik_swap2_b'), 6: ('Dok', 'URUTM', 'rep_memo'),
    7: ('Dok', 'OWN', 'memo'), 8: ('Dok', 'URUT', 'kpi_b'), 9: ('Dok', 'OWN', 'kas_peek'),
    10: ('Ops', 'SELA', 'sela_kpi'), 11: ('Ops', 'OWN', 'serang_replace'), 12: ('Ops', 'OWN', 'jaga_discard_any'),
    13: ('Ops', 'OWN', 'jaga_memo_or_kel_b'), 14: ('Ops', 'OWN', 'kpi1'), 15: ('Ops', 'URUTM', 'rep_memo'),
    16: ('Ops', 'OWN', 'memo'), 17: ('Ops', 'URUT', 'kpi_rep'), 18: ('Ops', 'OWN', 'trik_swap1_b'),
    19: ('Keu', 'SELA', 'sela_kpi_b'), 20: ('Keu', 'OWN', 'steal_b'), 21: ('Keu', 'OWN', 'pay_discard2'),
    22: ('Keu', 'OWN', 'rep2'), 23: ('Keu', 'OWN', 'b2'), 24: ('Keu', 'URUTM', 'rep_memo'),
    25: ('Keu', 'OWN', 'memo'), 26: ('Keu', 'URUT', 'kas_b'), 27: ('Keu', 'OWN', 'kas_b'),
    28: ('Pol', 'SELA', 'sela_steal'), 29: ('Pol', 'OWN', 'give_kel'), 30: ('Pol', 'OWN', 'pass_kel'),
    31: ('Pol', 'OWN', 'drop_memo_b'), 32: ('Pol', 'OWN', 'kpi1'), 33: ('Pol', 'URUTM', 'rep_memo'),
    34: ('Pol', 'OWN', 'memo'), 35: ('Pol', 'URUT', 'steal_prev'), 36: ('Pol', 'CUT', 'cut'),
}

# ---------------- Situasi ----------------
# (themes, krisis?, effect dict) ; effect keys: all_kpi, rep, kas, rand_kpi, low17_kpi, top_kpi, low_kpi, all_b, rand_kel
SIT = {
    1: (['Dok'], 1, dict(all_kpi=-1, rep=-1)), 2: (['Ops'], 1, dict(rand_kpi=-2, rep=-2)),
    3: (['Keu'], 1, dict(rep=-2, kas=-1)), 4: (['Pol'], 1, dict(all_kpi=-1, rep=-2)),
    5: (['Dok', 'Pol'], 1, dict(rand_kpi=-1, rep=-2)), 6: (['Dok', 'Ops'], 1, dict(rand_kpi=-2, rep=-1)),
    7: (['Dok', 'Keu'], 0, dict(all_kpi=1, rep=1)), 8: (['Ops', 'Keu'], 1, dict(all_kpi=-1, rep=-1)),
    9: (['Ops', 'Pol'], 1, dict(all_kpi=-1, rep=-1)), 10: (['Keu', 'Pol'], 1, dict(low17_kpi=-1, rep=-2)),
    11: (['Dok', 'Ops'], 1, dict(all_kpi=-1, rep=-1)), 12: (['Keu', 'Pol'], 0, dict(rep=1, kas=1, all_b=1)),
    13: (['Ops', 'Keu'], 1, dict(all_kpi=-1, kas=-1)), 14: (['Dok', 'Keu'], 1, dict(rand_kpi=-1, rand_kel=1, rep=-1)),
    15: (['Dok', 'Pol'], 0, dict(all_kpi=1, kas=1)), 16: (['Dok', 'Ops', 'Pol'], 1, dict(low17_kpi=-1, rep=-1)),
    17: (['Dok', 'Keu', 'Pol'], 1, dict(top_kpi=-2, rep=-1)), 18: (['Ops', 'Keu', 'Pol'], 0, dict(all_kpi=1, rep=1)),
    19: (['Dok', 'Ops', 'Keu'], 0, dict(rep=2)), 20: (['Dok', 'Ops', 'Pol'], 1, dict(rep=-1)),
    21: (['Ops', 'Keu', 'Pol'], 1, dict(low_kpi=-1, rep=-1)), 22: (['Dok', 'Keu', 'Pol'], 1, dict(all_kpi=-1, rep=-1)),
    23: (['Dok', 'Ops', 'Keu'], 1, dict(rep=-1, kas=-1)), 24: (['Ops', 'Keu', 'Pol'], 0, dict(rep=1, kas=1)),
    25: (['Dok', 'Ops', 'Keu'], 0, dict(all_kpi=1, rep=1)), 26: (TH, 0, dict(rep=1, kas=2, all_b=1)),  # A: "+1 Bonus" read as everyone
    27: (TH, 1, dict(all_kpi=-1, rep=-2)), 28: (TH, 0, dict(all_kpi=1, rep=1, kas=1)),
}

# ---------------- Kelalaian ----------------
# (type, kpi, rep, kas, bonus, memo, special, lingering)
KEL = {}
_k = 0
def _add(n, *spec):
    global _k
    for _ in range(n):
        _k += 1; KEL[_k] = spec
_add(2, 'Teguran', 0, 0, 0, -1, None, 'teguran', True)
_add(4, 'Ringan', -1, 0, 0, 0, None, None, False)
for m in ['REVISI', 'LEMBUR', 'BEKU', 'DIINCER']:
    _add(1, 'MemoKel', -1, 0, 0, 0, m, None, True)
_add(4, 'Denda', -1, 0, -1, 0, None, None, False)
for t in ['tunjuk', 'terakhir', 'top', 'pimpinan']:
    _add(1, 'Nular', -1, 0, 0, 0, None, t, False)
_add(1, 'Berat', -2, -1, 0, 0, 'REVISI', None, False)
_add(1, 'Berat', -2, -1, 0, 0, 'DIINCER', None, False)
_add(2, 'Berat', -2, -1, 0, 0, None, None, False)
_add(2, 'Panik', -1, -1, 0, 0, None, 'panik', True)
_add(1, 'Fatal', -3, -2, -1, 0, 'REVISI', None, False)
_add(1, 'Fatal', -3, -2, 0, 0, 'LEMBUR', None, False)
_add(1, 'Fatal', -3, -2, -1, 0, 'BEKU', None, False)
_add(1, 'Fatal', -3, -2, 0, 0, 'DIINCER', None, False)
assert len(KEL) == 28
if 'fatal_lite' in FLAGS:
    for k,v in list(KEL.items()):
        if v[0]=='Fatal': KEL[k]=('Fatal',-3,-2,0,0,None,None,False)

# ---------------- Proyek ----------------
PRY = {
    1: (['Dok', 'Dok', 'Pol'], dict(kas=2, closer_kpi=1, closer_b=1)),
    2: (['Ops', 'Keu', 'Pol'], dict(kas=2, rep=1, contrib_b=1)),
    3: (['Dok', 'Ops', 'Keu'], dict(kas=2, clear_hidden=1)),
    4: (['Keu', 'Pol', 'Dok'], dict(kas=2, rep=1, contrib_drop_memo=1)),
    5: (['Ops', 'Ops', 'Keu'], dict(kas=2, closer_kpi=1)),
    6: (['Pol', 'Dok', 'Ops'], dict(kas=1, rep=1, contrib_kpi=1)),
    7: (['Keu', 'Keu', 'Dok'], dict(kas=2, closer_discard=1)),
    8: (['Pol', 'Pol', 'Ops'], dict(kas=2, rep=1, closer_memo='DIINCER')),
}

STRATS = ['coop', 'bal', 'self']


class P:
    def __init__(s, seat, strat):
        s.seat = seat; s.strat = strat
        s.kpi = 5; s.sp = 0; s.b = 1; s.alive = True; s.out_cause = None; s.out_q = None
        s.front = []; s.back = []; s.hk = []; s.ha = []
        s.hidden = []  # kel ids
        s.open = []    # (kel id, expire_round)
        s.memo = None  # [type, active_round]
        s.kebal = False; s.aksi_used = False; s.panik_round = -1; s.teguran_round = -1
        s.played_k = []; s.played_a = []; s.th_count = collections.Counter()
        s.sogok_win = False; s.sogok_used = False; s.kel_drawn = 0; s.kel_this_round = 0; s.min_kpi = 5; s.sela_hits = 0


class Game:
    def __init__(s, n, strats=None, seed=None, stats=None):
        s.r = random.Random(seed)
        s.n = n
        if strats is None:
            strats = [s.r.choice(STRATS) for _ in range(n)]
        s.ps = [P(i, strats[i]) for i in range(n)]
        s.rep = 8 if 'rep8' in FLAGS else 9; s.kas = 1
        s.kin_all = all_kin()
        s.sit_deck = list(SIT.keys()); s.r.shuffle(s.sit_deck); s.sit_disc = []
        s.kel_deck = list(KEL.keys()); s.r.shuffle(s.kel_deck); s.kel_disc = []
        s.pry_deck = list(PRY.keys()); s.r.shuffle(s.pry_deck)
        deps = ['HRD', 'FIN', 'OPS', 'LEGAL', 'MKT', 'GA']; s.r.shuffle(deps)
        for i, p in enumerate(s.ps): p.dep = deps[i % 6]; p.dep_q = 0
        s.memo_supply = {m: (n if 'memoN' in FLAGS else 2) for m in MEMO_OF.values()}
        s.leader = s.r.randrange(n)
        s.gr = 0  # global round counter
        s.over = False; s.result = None
        s.st = stats if stats is not None else collections.Counter()
        s.log = collections.defaultdict(list)
        s.ev = collections.Counter()  # per-game events
        s.rep_q = []

    # ------------- helpers -------------
    def alive(s):
        return [p for p in s.ps if p.alive]

    def clamp_rep(s):
        s.rep = max(0, min(15, s.rep))

    def add_rep(s, d, src):
        if s.over: return
        old = s.rep
        s.rep = max(0, min(15, s.rep + d))
        s.ev['rep_' + src] += s.rep - old

    def memo_reward(s, p, kind, card):
        if 'memo_norew' in FLAGS: return
        if 'memo_kompak' in FLAGS:
            s.memo_pending.append((p, kind, card)); return
        s.give_memo_reward(p, kind)

    def give_memo_reward(s, p, kind):
        if kind == 'kpi': s.add_kpi(p, 1, 'memo')
        else:
            s.add_b(p, 1)
            if 'memo_norep' not in FLAGS: s.add_rep(1, 'memo')

    def add_kas(s, d, src=''):
        old = s.kas
        s.kas = max(0, min(KASCAP, s.kas + d))
        s.ev['kas_' + src] += s.kas - old

    def add_kpi(s, p, d, src=''):
        if not p.alive or s.over: return
        p.kpi = min(10, p.kpi + d)
        s.ev['kpi_' + src] += d
        if p.kpi <= 0:
            p.kpi = 0
            if s.q < 4:
                p.sp += 1
                s.ev['sp_given'] += 1
                if p.sp >= 3:  # ASSUMPTION A1: KPI 0 while holding SP2 = dipecat
                    s.fire(p, 'kpi0_with_SP2')
                else:
                    p.kpi = 3
            else:
                s.fire(p, 'kpi0_Q4')
        p.min_kpi = min(p.min_kpi, p.kpi)

    def add_b(s, p, d):
        p.b = max(0, p.b + d)
        if 'bcap5' in FLAGS: p.b = min(p.b, 5)

    def give_sp(s, p):
        p.sp += 1; s.ev['sp_given_krisis'] += 1
        if p.sp >= 3: s.fire(p, 'krisis_SP3')

    def fire(s, p, cause):
        if not p.alive: return
        p.alive = False; p.out_cause = cause; p.out_q = s.q
        s.ev['fired_' + cause] += 1
        # return memo
        if p.memo: s.memo_supply[p.memo[0]] += 1; p.memo = None
        for kid, _ in p.open: s.kel_disc.append(kid)
        p.open = []
        s.kel_disc += p.hidden; p.hidden = []

    def make_pool(s):
        s.pool_all = []
        for _ in range(6):
            if not s.sit_deck:
                s.ev['sit_exhausted'] += 1
                s.sit_deck = s.sit_disc; s.sit_disc = []; s.r.shuffle(s.sit_deck)
            s.pool_all.append(s.sit_deck.pop())
        s.sit_disc += s.pool_all
        s.pool = list(s.pool_all); s.r.shuffle(s.pool)
        s.pool_w = {}
        for sid in s.pool_all:
            for t in SIT[sid][0]: s.pool_w[t] = s.pool_w.get(t, 0) + 1

    def draw_sit(s):
        if 'pool6' in FLAGS:
            if not s.pool:
                s.ev['pool_reshuffle'] += 1
                s.pool = list(s.pool_all); s.r.shuffle(s.pool)
            return s.pool.pop()
        if not s.sit_deck:
            s.ev['sit_exhausted'] += 1
            if 'sit_exhaust_round' not in s.ev:
                s.ev['sit_exhaust_round'] = s.gr
            s.sit_deck = s.sit_disc; s.sit_disc = []; s.r.shuffle(s.sit_deck)  # ASSUMPTION A2: reshuffle discard
        c = s.sit_deck.pop(); s.sit_disc.append(c); return c

    def draw_kel(s, p):
        if not s.kel_deck:
            s.ev['kel_exhausted'] += 1
            s.kel_deck = s.kel_disc; s.kel_disc = []; s.r.shuffle(s.kel_deck)  # ASSUMPTION A2
            if not s.kel_deck:
                s.ev['kel_empty_no_card'] += 1; return
        k = s.kel_deck.pop(); p.hidden.append(k); p.kel_drawn += 1; s.ev['kel_drawn'] += 1

    def attach_memo(s, target, m, src):
        if target is None or not target.alive: return False
        if s.memo_supply[m] <= 0:
            s.ev['memo_supply_empty'] += 1
            return False  # ASSUMPTION A3: no Memo card left = no memo
        if target.memo: s.memo_supply[target.memo[0]] += 1; s.ev['memo_overwritten'] += 1
        s.memo_supply[m] -= 1
        target.memo = [m, s.gr + 1]
        s.ev['memo_attached_' + src] += 1
        return True

    def drop_memo(s, p):
        if p.memo: s.memo_supply[p.memo[0]] += 1; p.memo = None

    def memo_active(s, p, m=None):
        return p.memo is not None and p.memo[1] <= s.gr and (m is None or p.memo[0] == m)

    def others(s, p):
        return [o for o in s.alive() if o is not p]

    def dep_zone(s, p):
        return 'K' if p.kpi <= 3 else ('A' if p.kpi <= 7 else 'M')

    def dep_ok(s, p):
        return 'dept' in FLAGS and p.alive and getattr(p, 'dep', None) and getattr(p, 'dep_q', 0) != s.q

    def dep_use(s, p, tag):
        p.dep_q = s.q; s.ev['dep_' + p.dep + '_' + tag] += 1

    def dep_pre(s):
        for p in s.alive():
            if not s.dep_ok(p) or not p.hidden or s.dep_zone(p) != 'K': continue
            if p.dep in ('HRD', 'LEGAL'):
                s.kel_disc.append(p.hidden.pop()); s.dep_use(p, 'K')
            elif p.dep == 'MKT':
                o = s.top_opp(p)
                if o: o.hidden.append(p.hidden.pop()); s.dep_use(p, 'K')

    def dep_post(s, res):
        for p in s.alive():
            if not s.dep_ok(p): continue
            z = s.dep_zone(p); d = p.dep
            mine = [c for c, pp in s.row if pp is p]
            if d == 'HRD' and z == 'M' and p.strat != 'coop':
                o = s.top_opp(p)
                if o: s.draw_kel(o); s.dep_use(p, z)
            elif d == 'FIN' and z == 'K' and p.ha:
                p.ha.pop(); s.add_b(p, 2); s.dep_use(p, z)
            elif d == 'FIN' and z == 'A':
                s.add_b(p, 1); s.dep_use(p, z)
            elif d == 'FIN' and z == 'M' and 'finkas' in FLAGS:
                s.add_kas(1, 'dep'); s.dep_use(p, z)
            elif d == 'OPS' and z == 'K':
                s.add_kpi(p, 2, 'dep'); s.add_rep(-1, 'dep'); s.dep_use(p, z)
            elif d == 'OPS' and z == 'A' and p.ha and s.rep <= 10:
                p.ha.pop(); s.add_rep(1, 'dep'); s.dep_use(p, z)
            elif d == 'OPS' and z == 'M' and mine and mine[0].th == 'Ops':
                s.add_kpi(p, 1, 'dep'); s.dep_use(p, z)
            elif d == 'LEGAL' and z == 'A' and p.memo:
                s.drop_memo(p); s.dep_use(p, z)
            elif d == 'MKT' and z == 'M' and res in ('kompak', 'super'):
                s.add_kpi(p, 1, 'dep'); s.dep_use(p, z)
            elif d == 'GA' and z == 'M':
                s.add_b(p, 1); s.add_rep(1, 'dep'); s.dep_use(p, z)

    def top_opp(s, p):
        o = s.others(p)
        if not o: return None
        mx = max(x.kpi for x in o)
        return s.r.choice([x for x in o if x.kpi == mx])

    # ------------- valuation -------------
    def repw(s, p):
        base = {'coop': 1.3, 'bal': 0.85, 'self': 0.35}[p.strat]
        m = 1 + max(0, 9 - s.rep) * 0.3
        if s.q == 4: m *= 1.3
        return base * m

    def kpiw(s, p, k=None):
        k = p.kpi if k is None else k
        if k <= 3: return 1.6
        if k <= 7: return 1.0
        return 0.5

    def kel_cost(s, p, kid):
        t, kpi, rep, kas, b, memo, sp, ling = KEL[kid]
        c = -kpi * s.kpiw(p) - rep * s.repw(p) - kas * 0.3 - b * 0.4 + (0.3 if memo else 0)
        if sp == 'Nular' or t == 'Nular': c += 0
        return c

    EXP_KEL = None

    def exp_kel_cost(s, p):
        return 1.36 * s.kpiw(p) + 0.5 * s.repw(p) + 0.2

    def card_value(s, p, c, focus, row, kebal_avail):
        v = c.kpi * s.kpiw(p) + c.rep * s.repw(p) + c.kas * 0.35 + c.bon * 0.4
        if c.kpi > 0 and p.kpi + c.kpi > 10: v -= (p.kpi + c.kpi - 10) * s.kpiw(p)
        match = c.th in focus
        if c.eff == 'memo': v += {'coop': 0.1, 'bal': 0.3, 'self': 0.5}[p.strat]
        if not match:
            if c.eff in ('discard', 'kebal') or p.kebal: pass
            elif kebal_avail: v -= 0.4
            else: v -= s.exp_kel_cost(p)
        else:
            if s.dbl_theme(c.th): v += 0.4
        if c.eff == 'discard' and (p.hidden or p.open): v += 0.6
        # memo requirements
        if s.memo_active(p, 'REVISI') and not match: v -= 1.5
        if s.memo_active(p, 'LEMBUR'): v += 0.8 if match else -0.8
        if s.memo_active(p, 'DIINCER'): v += 0.8 if match else -0.8
        # project
        v += s.proj_value(p, c.th, row)
        v += s.pattern_value(p, c.th, row, focus)
        return v

    def dbl_theme(s, th):
        # +1 Bonus: single 1-theme Situasi matched, or theme on both of 2 Situasi
        if len(s.sits) == 1:
            return len(SIT[s.sits[0]][0]) == 1 and th in SIT[s.sits[0]][0]
        return all(th in SIT[x][0] for x in s.sits)

    def proj_value(s, p, th, row):
        if s.proj is None or s.proj_done: return 0
        seq = PRY[s.proj][0]
        rt = [c.th for c, _ in row]
        cand = rt + [th]
        if len(cand) >= 3 and cand[-3:] == seq:
            return 1.2 + 0.6 * s.repw(p)
        # partial progress
        for k in (2, 1):
            if len(cand) >= k and cand[-k:] == seq[:k]:
                return 0.25 * k * (0.5 + 0.5 * s.repw(p))
        return 0

    def pattern_value(s, p, th, row, focus):
        rem = len(s.order_left)  # players still to play after this one
        rt = [c.th for c, _ in row] + [th]
        n_act = len(s.alive())
        samples = 1 if rem == 0 else 6
        tot = 0
        for _ in range(samples):
            r2 = list(rt)
            for _ in range(rem):
                if s.r.random() < 0.65: r2.append(s.r.choice(focus))
                else: r2.append(s.r.choice(TH))
            res, t = pattern(r2, n_act)
            val = {'super': 2 * s.repw(p) + 0.35, 'kompak': 1 * s.repw(p), 'pair': 0,
                   'buntu': -2 * s.repw(p) - 0.35}[res]
            if res == 'buntu' and s.proj_done_this_round: val = 0
            if res == 'super' and t == th: val += s.kpiw(p) + 0.4
            if res == 'kompak' and t == th and th in focus: val += s.kpiw(p)
            tot += val
        return tot / samples * 0.8

    # ------------- quarter / round -------------
    def deal(s):
        kin = list(s.kin_all); s.r.shuffle(kin)
        s.kin_deck = kin
        aks = list(AKS.keys()); s.r.shuffle(aks); s.aks_deck = aks  # ASSUMPTION A4: Kinerja & Aksi reshuffled every Q
        na = 3 if s.q == 4 else 4
        for p in s.alive():
            hk = [s.kin_deck.pop() for _ in range(s.n)]
            if 'mull' in FLAGS and 'pool6' in FLAGS:
                top = sorted(s.pool_w, key=lambda t: -s.pool_w[t])[:2]
                if sum(1 for c in hk if c.th in top) < 2 and len(s.kin_deck) >= s.n:
                    s.ev['mulligan'] += 1
                    s.kin_deck[:0] = hk
                    hk = [s.kin_deck.pop() for _ in range(s.n)]
            ha = [s.aks_deck.pop() for _ in range(na)]
            p.front, p.hk = s.choose_front(p, hk, 3)
            p.back, p.ha = ha[:2], ha[2:]

    def choose_front(s, p, cards, k):
        # diversity first, then raw value
        cards = sorted(cards, key=lambda c: -(c.kpi * s.kpiw(p) + c.rep * s.repw(p) + c.kas * .35 + c.bon * .4))
        front = []
        for c in cards:
            if len(front) < k and c.th not in [f.th for f in front]: front.append(c)
        for c in cards:
            if len(front) < k and c not in front: front.append(c)
        rest = [c for c in cards if c not in front]
        return front, rest

    def refill(s, p):
        while len(p.front) < 3 and p.hk:
            ths = [f.th for f in p.front]
            pick = None
            for c in sorted(p.hk, key=lambda c: -(c.kpi * s.kpiw(p) + c.rep * s.repw(p) + c.kas * .35 + c.bon * .4)):
                if c.th not in ths: pick = c; break
            if pick is None: pick = p.hk[0]
            p.hk.remove(pick); p.front.append(pick)
        while len(p.back) < 2 and p.ha:
            p.back.append(p.ha.pop())

    def play(s):
        for q in (1, 2, 3, 4):
            s.q = q
            s.belanja_used = set()
            s.proj = s.pry_deck.pop() if s.pry_deck else None
            s.proj_done = False
            if 'pool6' in FLAGS: s.make_pool()
            s.deal()
            for rd in range(s.n):  # rounds per quarter follow starting player count
                s.gr += 1
                s.round(rd)
                if s.over: return s.finish()
                if not s.alive():
                    s.over = True; s.result = 'all_fired'; return s.finish()
            s.tutup_buku()
            s.rep_q.append(s.rep)
            if s.over: return s.finish()
        return s.finish()

    def check_krisis(s, where):
        if s.over or s.rep >= 2: return
        if s.q < 4:
            s.ev['krisis'] += 1
            s.ev['krisis_q%d' % s.q] += 1
            s.st['krisis_where_' + where] += 1
            for p in s.alive():
                if s.q == 1 and p.kpi <= 2:
                    p.sp += 1; s.ev['sp_given_krisis'] += 1
                    if p.sp >= 3: s.fire(p, 'krisis_SP3')
                elif s.q == 2 and p.kpi <= 3: (s.give_sp(p) if 'krisis_sp' in FLAGS else s.fire(p, 'krisis_cut'))
                elif s.q == 3 and p.kpi <= 4: (s.give_sp(p) if 'krisis_sp' in FLAGS else s.fire(p, 'krisis_cut'))
            s.rep = int(os.environ.get('KRESET','6'))
        else:
            s.over = True; s.result = 'bangkrut_Q4'; s.ev['bangkrut_round'] = s.gr

    def round(s, rd):
        # ---- L0 already set (front/back). reset flags
        for p in s.alive():
            p.kebal = False; p.aksi_used = False; p.kel_this_round = 0
        s.proj_done_this_round = False
        s.clear_hidden_flag = False
        leader = s.ps[s.leader]
        if not leader.alive:
            s.next_leader(); leader = s.ps[s.leader]
        s.cur_leader = leader
        # ---- L1 dice
        while True:
            d = s.r.randint(1, 6)
            s.st['die_%d' % d] += 1
            if d != 2: break
            for p in s.alive():
                g = 2 if p.kpi >= 8 else 1
                if p.sp and 'nogajisp' not in FLAGS: g -= 1
                s.add_b(p, g)
        s.cerah = (d == 6)
        if d == 1:
            for p in s.alive(): s.add_kpi(p, -1, 'merah')
            s.add_rep(-2, 'merah')
            ns = 2
        elif d == 5: ns = 2
        else: ns = 1
        s.sits = [s.draw_sit() for _ in range(ns)]
        for sid in s.sits:
            s.apply_sit(sid)
            s.st['sit_seen_%d' % sid] += 1
        focus = sorted(set(t for sid in s.sits for t in SIT[sid][0]))
        s.focus = focus
        # ---- L2 order
        alive = s.alive()
        first = [p for p in alive if s.memo_active(p, 'DIINCER')]
        last = [p for p in alive if s.memo_active(p, 'LEMBUR') and p not in first]
        mid = [p for p in alive if p not in first and p not in last]
        s.r.shuffle(mid)  # ASSUMPTION A5: voluntary order resolved randomly (leader tiebreak)
        teg = [p for p in mid if p.teguran_round == s.gr]
        if teg and len(mid) > len(teg) and mid[0] in teg:
            nt = [p for p in mid if p not in teg]
            mid.remove(nt[0]); mid.insert(0, nt[0])
        s.r.shuffle(first); s.r.shuffle(last)
        order = first + mid + last
        s.row = []; s.memo_pending = []
        s.order_left = list(order)
        while s.order_left and not s.over:
            # potong antrean (036): someone who would complete project now
            nxt = s.order_left[0]
            for p in list(s.order_left[1:]):
                if 36 in p.back[:s.slots(p)] and not p.aksi_used and s.proj and not s.proj_done \
                        and not s.memo_active(p, 'LEMBUR') and not s.memo_active(nxt, 'DIINCER'):
                    if any(s.proj_value(p, c.th, s.row) > 1 for c in p.front):
                        s.use_aksi(p, 36); nxt = p; s.ev['cut_used'] += 1; break
            s.order_left.remove(nxt)
            if not nxt.alive: continue
            s.turn(nxt)
        if s.over: return
        # ---- L3 reveal
        s.dep_pre()
        s.reveal()
        s.check_krisis('L3')
        if s.over: return
        # ---- L4 pattern
        n_act = len(s.alive())
        if 'filler' in FLAGS and n_act < s.n:
            dead = [p for p in s.ps if not p.alive]
            for i in range(s.n - n_act):
                c = s.r.choice(s.kin_all); s.row.append((c, dead[i % len(dead)])); s.ev['filler'] += 1
                if 'filler_rep' in FLAGS: s.add_rep(c.rep, 'filler')
            n_act = s.n
        res, t = pattern([c.th for c, _ in s.row], n_act)
        for (mp, kind, card) in s.memo_pending:
            if res in ('kompak', 'super') and card is not None and card.th == t and mp.alive: s.give_memo_reward(mp, kind); s.ev['memo_rew_given'] += 1
        s.memo_pending = []
        s.st['pat_' + res] += 1
        s.ev['pat_' + res] += 1
        if res == 'super':
            s.add_rep(1 if 'super1' in FLAGS else 2, 'pattern'); s.add_kas(1, 'pattern')
            for c, p in s.row:
                if c.th == t: s.add_kpi(p, 1, 'pattern'); s.add_b(p, 1)
        elif res == 'kompak':
            if not ('kompak0' in FLAGS or ('kompak34' in FLAGS and s.q >= 3)): s.add_rep(1, 'pattern')
            for c, p in s.row:
                if c.th == t and t in s.focus: s.add_kpi(p, 1, 'pattern')
        elif res == 'buntu':
            if s.proj_done_this_round: s.ev['buntu_cancelled'] += 1
            else: s.add_rep(-2, 'buntu'); s.add_kas(-1, 'buntu')
        s.dep_post(res)
        s.check_krisis('L4')
        if s.over: return
        # ---- Penutup: belanja
        s.belanja(s.cur_leader)
        s.check_krisis('belanja')
        if s.over: return
        # Q4 lowest -1
        if s.q == 4 and 'noq4low' not in FLAGS:
            al = s.alive()
            k = 1 if s.n == 4 else 2
            if 'tie_off' in FLAGS or 'strict_off' in FLAGS:
                al2 = sorted(al, key=lambda p: (p.kpi, getattr(p, 'last_match', True), s.r.random()))
            else:
                al2 = sorted(al, key=lambda p: (p.kpi, s.r.random()))  # ASSUMPTION A6: ties random
            for p in al2[:k]:
                if 'strict_off' in FLAGS and getattr(p, 'last_match', True): continue
                s.add_kpi(p, -1, 'q4_lowest')
        # expire lingering kel / memo
        for p in s.alive():
            keep = []
            for kid, exp in p.open:
                if exp <= s.gr: s.kel_disc.append(kid)
                else: keep.append((kid, exp))
            p.open = keep
            s.refill(p)
        s.next_leader()

    def next_leader(s):
        for i in range(1, s.n + 1):
            j = (s.leader + i) % s.n
            if s.ps[j].alive: s.leader = j; return

    def slots(s, p):
        return 1 if p.panik_round == s.gr else 2

    def apply_sit(s, sid):
        th, kr, e = SIT[sid]
        if 'peluang' in FLAGS and not kr and e.get('rep', 0) > 0:
            e = dict(e); e['rep'] -= 1
        al = s.alive()
        if not al: return
        cer = s.cerah
        def kp(p, d):
            if d < 0 and cer: s.ev['cerah_saved'] += -d; return
            s.add_kpi(p, d, 'sit')
        if 'all_kpi' in e:
            for p in s.alive(): kp(p, e['all_kpi'])
        if 'rand_kpi' in e: kp(s.r.choice(s.alive()), e['rand_kpi'])
        if 'low17_kpi' in e:
            for p in [p for p in s.alive() if 1 <= p.kpi <= 7]: kp(p, e['low17_kpi'])
        if 'top_kpi' in e and s.alive():
            mx = max(p.kpi for p in s.alive()); kp(s.r.choice([p for p in s.alive() if p.kpi == mx]), e['top_kpi'])
        if 'low_kpi' in e and s.alive():
            mn = min(p.kpi for p in s.alive()); kp(s.r.choice([p for p in s.alive() if p.kpi == mn]), e['low_kpi'])
        if 'rand_kel' in e and s.alive(): s.draw_kel(s.r.choice(s.alive()))
        if 'all_b' in e:
            for p in s.alive(): s.add_b(p, e['all_b'])
        if 'rep' in e: s.add_rep(e['rep'], 'sit')
        if 'kas' in e: s.add_kas(e['kas'], 'sit')
        if kr and s.q >= 3 and s.alive() and 'no_q34' not in FLAGS:
            s.add_rep(-1, 'sit_q34'); kp(s.r.choice(s.alive()), -1)
            s.ev['q34_krisis_extra'] += 1

    # ------------- a player's turn -------------
    def turn(s, p):
        focus = s.focus
        # SELA by others when p steps up
        if not p.kebal:
            for o in s.others(p):
                if o.aksi_used: continue
                sl = [a for a in o.back[:s.slots(o)] if AKS[a][1] == 'SELA']
                if sl and s.wants_attack(o, p):
                    a = sl[0]; s.use_aksi(o, a)
                    eff = AKS[a][2]
                    s.add_kpi(p, -1, 'sela'); p.sela_hits += 1
                    if eff == 'sela_kpi_b': s.add_b(p, -1)
                    if eff == 'sela_steal': s.add_kpi(o, 1, 'sela')
                    break  # ASSUMPTION A7: max one SELA per player stepping up
        if not p.alive: return
        # Bonus: Sogok Bos
        can_b = not s.memo_active(p, 'BEKU')
        if can_b and p.b >= 5 and not ('sogok1' in FLAGS and p.sogok_used) and ((s.q == 4 and p.kpi <= 6) or p.kpi <= 3):
            s.ev['sogok_try'] += 1; p.sogok_used = True
            if s.r.random() < (0.25 if 'sogok25' in FLAGS else 1 / 3):  # ASSUMPTION A8: "Undian 1:3" = 1 in 3 chance
                p.b -= 5; p.kpi = max(p.kpi, 8); s.ev['sogok_win'] += 1; p.sogok_win = True
            else:
                p.b = 0; s.draw_kel(p); s.draw_kel(p)
        # Pre-placement swaps if nothing matches
        kebal_avail = any(AKS[a][2] in ('jaga_kebal', 'jaga_discard', 'jaga_discard_any', 'pay_discard2', 'pass_kel', 'jaga_memo_or_kel_b')
                          for a in p.back[:s.slots(p)]) and not p.aksi_used
        if p.front and not any(c.th in focus for c in p.front) and can_b and not p.kebal:
            worst = min(p.front, key=lambda c: s.card_value(p, c, focus, s.row, kebal_avail))
            if p.b >= 3 and len(s.kin_deck) >= 3:
                p.b -= 3; s.ev['bonus_intip3'] += 1
                look = [s.kin_deck.pop() for _ in range(3)]
                best = max(look, key=lambda c: s.card_value(p, c, focus, s.row, kebal_avail))
                look.remove(best); s.kin_deck = look + s.kin_deck
                p.front.remove(worst); p.front.append(best)
            elif p.b >= 1 and s.kin_deck:
                p.b -= 1; s.ev['bonus_swap1'] += 1
                p.front.remove(worst); p.front.append(s.kin_deck.pop())
        if not p.front:
            s.ev['no_kinerja'] += 1; return
        # trik swap aksi pre-placement (018) if no match and hand has match
        # choose card
        best = max(p.front, key=lambda c: s.card_value(p, c, focus, s.row, kebal_avail))
        p.front.remove(best)
        s.place(p, best)
        if not p.alive: return
        # own-turn aksi (ASSUMPTION A9: own turn = before OR after placing the Kinerja)
        if not p.aksi_used:
            s.own_aksi(p)

    def wants_attack(s, o, target):
        if o.strat == 'coop': return target.kpi >= 9 and o.kpi <= 5
        if o.strat == 'bal': return target.kpi >= o.kpi + 2
        return target.kpi >= o.kpi - 1

    def place(s, p, c):
        s.row.append((c, p))
        p.played_k.append(c.n); p.th_count[c.th] += 1
        s.st['kin_played'] += 1
        s.add_kpi(p, c.kpi, 'kinerja')
        s.add_rep(c.rep, 'kinerja')
        s.add_kas(c.kas, 'kinerja')
        s.add_b(p, c.bon)
        match = c.th in s.focus
        p.last_match = match
        if not match:
            s.draw_kel(p); s.ev['offtheme'] += 1
        elif s.dbl_theme(c.th):
            s.add_b(p, 1)
        if c.eff == 'kebal': p.kebal = True
        if c.eff == 'discard': s.discard_one(p)
        if c.eff == 'memo': s.attach_memo(s.top_opp(p), MEMO_OF[c.th], 'kinerja')
        # memo checks at placement
        if s.memo_active(p, 'REVISI'):
            if match: s.drop_memo(p); s.memo_reward(p, 'kpi', c); s.ev['memo_ok_REVISI'] += 1
            else: s.draw_kel(p); s.ev['memo_fail_REVISI'] += 1
        if s.memo_active(p, 'LEMBUR'):
            s.drop_memo(p)
            if match: s.memo_reward(p, 'brep', c); s.ev['memo_ok_LEMBUR'] += 1
            else: s.add_kpi(p, -1, 'memo'); s.ev['memo_fail_LEMBUR'] += 1
        # project
        if s.proj and not s.proj_done:
            seq, rw = PRY[s.proj]
            if len(s.row) >= 3 and [x.th for x, _ in s.row[-3:]] == seq:
                s.proj_done = True; s.proj_done_this_round = True
                s.ev['proj_done'] += 1; s.st['proj_done_%d' % s.proj] += 1
                contrib = [pp for _, pp in s.row[-3:]]
                s.add_kas(rw.get('kas', 0), 'proj'); s.add_rep(rw.get('rep', 0), 'proj')
                if 'closer_kpi' in rw: s.add_kpi(p, rw['closer_kpi'], 'proj')
                if 'closer_b' in rw: s.add_b(p, rw['closer_b'])
                if 'contrib_b' in rw:
                    for pp in contrib: s.add_b(pp, 1)
                if 'contrib_kpi' in rw:
                    for pp in contrib: s.add_kpi(pp, 1, 'proj')
                if 'contrib_drop_memo' in rw:
                    for pp in contrib: s.drop_memo(pp)
                if 'clear_hidden' in rw: s.clear_hidden_flag = True
                if 'closer_discard' in rw: s.discard_one(p)
                if 'closer_memo' in rw: s.attach_memo(s.top_opp(p), rw['closer_memo'], 'proj')
        # URUTAN interrupts (anyone incl. placer, who has not used aksi)
        for o in [p] + s.others(p):
            if o.aksi_used or not o.alive: continue
            for a in o.back[:s.slots(o)]:
                th, typ, eff = AKS[a]
                if typ in ('URUT', 'URUTM') and th == c.th:
                    if eff == 'steal_prev' and (o is p or p.kebal): continue
                    if o is not p and o.strat == 'coop' and eff == 'steal_prev': continue
                    s.use_aksi(o, a)
                    if eff == 'kpi_b': s.add_kpi(o, 1, 'aksi'); s.add_b(o, 1)
                    elif eff == 'kpi_rep': s.add_kpi(o, 1, 'aksi'); s.add_rep(1, 'aksi')
                    elif eff == 'kas_b': s.add_kas(1, 'aksi'); s.add_b(o, 1)
                    elif eff == 'steal_prev': s.add_kpi(p, -1, 'aksi'); s.add_kpi(o, 1, 'aksi')
                    elif eff == 'rep_memo':
                        s.add_rep(1, 'aksi')
                        tgt = s.top_opp(o)
                        if tgt and not tgt.kebal: s.attach_memo(tgt, MEMO_OF[th], 'aksi')
                    break

    def discard_one(s, p):
        if p.hidden:
            worst = max(p.hidden, key=lambda k: s.kel_cost(p, k))
            p.hidden.remove(worst); s.kel_disc.append(worst); s.ev['kel_discarded'] += 1; return True
        if p.open:
            kid, _ = p.open.pop(); s.kel_disc.append(kid); return True
        return False

    def use_aksi(s, p, a):
        p.back.remove(a); p.aksi_used = True; p.played_a.append(a); s.st['aks_played_%d' % a] += 1

    def own_aksi(s, p):
        cands = []
        for a in p.back[:s.slots(p)]:
            th, typ, eff = AKS[a]
            if typ not in ('OWN', 'URUTM'): continue
            v = s.aksi_value(p, a)
            cands.append((v, a))
        if not cands: return
        v, a = max(cands)
        left = s.n - (len(p.played_k) - (s.q - 1) * s.n)  # rough rounds left in Q
        held = len(p.back) + len(p.ha)
        thr = 0.6 if left > held else 0.0
        if v > thr:
            s.use_aksi(p, a); s.do_aksi(p, a)

    def aksi_value(s, p, a):
        th, typ, eff = AKS[a]
        aw = {'coop': 0.2, 'bal': 0.6, 'self': 1.0}[p.strat]
        hid = bool(p.hidden)
        hcost = max([s.kel_cost(p, k) for k in p.hidden], default=0)
        if eff == 'serang_top':
            t = s.top_opp(p)
            return (0.4 + aw * 0.8) if t and t.kpi >= p.kpi and not t.kebal else 0.1
        if eff in ('jaga_discard', 'jaga_discard_any'): return hcost if hid else 0.1
        if eff == 'jaga_kebal': return sum(s.kel_cost(p, k) for k in p.hidden) + 0.1
        if eff == 'trik_swap2_b': return 0.5
        if eff == 'trik_swap1_b': return 0.5
        if eff == 'rep_memo': return s.repw(p)
        if eff == 'memo': return 0.2 + aw * 0.5
        if eff == 'kas_peek': return 0.35
        if eff == 'serang_replace': return 0.1 + aw * 0.3
        if eff == 'jaga_memo_or_kel_b':
            return 0.4 + (hcost if hid else (0.5 if p.memo else 0))
        if eff == 'kpi1': return s.kpiw(p) if p.kpi < 10 else 0
        if eff == 'steal_b': return 0.4 + aw * 0.4
        if eff == 'pay_discard2':
            if p.b < 1 or s.memo_active(p, 'BEKU'): return -1
            return sum(sorted([s.kel_cost(p, k) for k in p.hidden], reverse=True)[:2]) - 0.4
        if eff == 'rep2': return (3 if s.rep <= 5 else 2) * s.repw(p) if s.rep < 15 else 0
        if eff == 'b2': return -1 if s.memo_active(p, 'BEKU') else 0.8
        if eff == 'kas_b': return 0.75
        if eff == 'give_kel': return 0.3 + aw * 1.0
        if eff == 'pass_kel': return hcost + aw * 0.5 if hid else 0
        if eff == 'drop_memo_b': return 0.4 + (0.5 if p.memo else 0)
        return 0

    def do_aksi(s, p, a):
        th, typ, eff = AKS[a]
        if eff == 'serang_top':
            t = s.top_opp(p)
            if t and not t.kebal: s.add_kpi(t, -1, 'aksi')
            s.add_b(p, 1)
        elif eff in ('jaga_discard', 'jaga_discard_any'): s.discard_one(p)
        elif eff == 'jaga_kebal':
            p.kebal = True
        elif eff in ('trik_swap2_b', 'trik_swap1_b'): s.add_b(p, 1)
        elif eff == 'rep_memo': s.add_rep(1, 'aksi')
        elif eff == 'memo':
            t = s.top_opp(p)
            if t and not t.kebal: s.attach_memo(t, MEMO_OF[th], 'aksi')
        elif eff == 'kas_peek': s.add_kas(1, 'aksi')
        elif eff == 'serang_replace':
            t = s.top_opp(p)
            if t and t.front and s.kin_deck and not t.kebal:
                i = s.r.randrange(len(t.front)); t.front[i] = s.kin_deck.pop()
        elif eff == 'jaga_memo_or_kel_b':
            if p.hidden: s.discard_one(p)
            elif p.memo and p.memo[0] in ('LEMBUR', 'REVISI'): s.drop_memo(p)
            s.add_b(p, 1)
        elif eff == 'kpi1': s.add_kpi(p, 1, 'aksi')
        elif eff == 'steal_b':
            o = [x for x in s.others(p) if x.b > 0 and not x.kebal]
            if o:
                t = max(o, key=lambda x: x.b); t.b -= 1; p.b += 1
        elif eff == 'pay_discard2':
            p.b -= 1; s.discard_one(p); s.discard_one(p)
        elif eff == 'rep2': s.add_rep(3 if s.rep <= 5 else 2, 'aksi')
        elif eff == 'b2':
            if not s.memo_active(p, 'BEKU'): s.add_b(p, 2)
        elif eff == 'kas_b': s.add_kas(1, 'aksi'); s.add_b(p, 1)
        elif eff == 'give_kel':
            t = s.top_opp(p)
            if t and not t.kebal: s.draw_kel(t)
        elif eff == 'pass_kel':
            t = s.top_opp(p)
            if p.hidden and t and not t.kebal:
                k = max(p.hidden, key=lambda k: s.kel_cost(p, k)); p.hidden.remove(k); t.hidden.append(k)
        elif eff == 'drop_memo_b': s.drop_memo(p); s.add_b(p, 1)

    # ------------- L3 -------------
    def reveal(s):
        al = s.alive()
        # DIINCER first
        al.sort(key=lambda p: 0 if s.memo_active(p, 'DIINCER') else 1)
        revealed = collections.Counter()
        for p in al:
            if s.clear_hidden_flag or p.kebal:
                if p.hidden: s.ev['kebal_cleared'] += len(p.hidden)
                s.kel_disc += p.hidden; p.hidden = []
            hs = p.hidden; p.hidden = []
            revealed[p.seat] = len(hs)
            for kid in hs:
                if not p.alive: s.kel_disc.append(kid); continue
                t, kpi, rep, kas, b, memo, sp, ling = KEL[kid]
                s.st['kel_type_' + t] += 1
                s.add_kpi(p, kpi, 'kel'); s.add_kas(kas, 'kel'); s.add_b(p, b)
                if t == 'Fatal' and 'fatalC' in FLAGS and s.kas >= (3 if 'fatal3' in FLAGS else 2) and s.rep <= 13:
                    s.kas -= (3 if 'fatal3' in FLAGS else 2); s.ev['fatal_saved'] += 1
                else:
                    s.add_rep(rep, 'kel')
                if t == 'Fatal': s.ev['fatal_seen'] += 1
                if t == 'Nular':
                    if sp == 'tunjuk': tgt = s.top_opp(p)
                    elif sp == 'terakhir': tgt = s.row[-1][1] if s.row else None
                    elif sp == 'top':
                        cand = s.alive(); mx = max(x.kpi for x in cand) if cand else 0
                        tgt = s.r.choice([x for x in cand if x.kpi == mx]) if cand else None
                    else: tgt = s.cur_leader
                    if tgt is p or (tgt is not None and not tgt.alive): tgt = s.top_opp(p)
                    if tgt: s.add_kpi(tgt, -1, 'kel_nular')
                if memo: s.attach_memo(p, memo, 'kel')
                if sp == 'teguran': p.teguran_round = s.gr + 1
                if sp == 'panik': p.panik_round = s.gr + 1
                if ling: p.open.append((kid, s.gr + 1))
                else: s.kel_disc.append(kid)
        # memo checks evaluated at L3: BEKU, DIINCER
        for p in s.alive():
            if s.memo_active(p, 'BEKU'):
                s.drop_memo(p)
                if revealed[p.seat] == 0: s.memo_reward(p, 'brep', next((c for c, pp in s.row if pp is p), None))
                else: s.add_b(p, -1); s.ev['memo_fail_BEKU'] += 1
            elif s.memo_active(p, 'DIINCER'):
                mine = [c for c, pp in s.row if pp is p]
                ok = mine and mine[0].th in s.focus and revealed[p.seat] == 0
                s.drop_memo(p)
                if ok: s.memo_reward(p, 'kpi', mine[0])
                else: s.add_kpi(p, -1, 'memo'); s.ev['memo_fail_DIINCER'] += 1

    # ------------- Belanja -------------
    def belanja(s, L):
        # ASSUMPTION A10: each of the 4 cards once per Q; leader buys at most one per round.
        avail = [c for c in (2, 3, 4, 5) if c not in s.belanja_used and s.kas >= c]
        if 'belanja1' in FLAGS and s.belanja_used: avail = []
        if not avail or not L.alive: return
        choice = None
        if 5 in avail and s.rep <= 7: choice = 5
        elif 4 in avail and (L.strat != 'self' or L.kpi < 10): choice = 4
        elif 3 in avail and (s.rep <= 9 or any(p.memo or p.open for p in s.alive())): choice = 3
        elif 5 in avail and s.q == 4: choice = 5
        elif 2 in avail and s.kas >= 6: choice = 2
        if choice is None: return
        s.kas -= choice; s.belanja_used.add(choice); s.ev['buy_%d' % choice] += 1
        if choice == 5: s.add_rep(3, 'belanja')
        elif choice == 4:
            s.add_rep(1, 'belanja')
            for p in s.alive(): s.add_kpi(p, 1, 'belanja')
        elif choice == 3:
            s.add_rep(1, 'belanja')
            tg = [p for p in s.alive() if p.memo or p.open][:3]
            for p in tg:
                s.drop_memo(p)
                for kid, _ in p.open: s.kel_disc.append(kid)
                p.open = []
        elif choice == 2:
            if L.strat == 'self' or s.q == 4:
                others = sorted(s.others(L), key=lambda p: p.kpi)
                s.add_kpi(L, 1, 'belanja')
                if others: s.add_kpi(others[0], 1, 'belanja')
            else:
                for p in s.alive(): s.add_b(p, 1)

    # ------------- Tutup buku -------------
    def tutup_buku(s):
        for p in s.alive():
            # all hidden already revealed in L3 each round; discard aksi
            p.back = []; p.ha = []; p.front = []; p.hk = []
        s.add_rep((-3 if 'tutup3' in FLAGS else -2) if (s.q <= 2 or 'tutup2' in FLAGS) else -4, 'tutup')
        s.check_krisis('tutup')
        if s.over: return
        if s.q <= 3:
            for p in s.alive():
                if p.kpi >= 8 and p.sp > 0: p.sp -= 1; s.ev['sp_cleared'] += 1
            if s.q == 3:
                for p in s.alive():
                    if p.sp >= 2 and 'nosp2q3' not in FLAGS: s.fire(p, 'SP2_end_Q3')

    def finish(s):
        res = {'n': s.n}
        if s.result is None:
            div = s.kas // 4
            s.add_rep(div, 'dividen')
            s.ev['dividen'] += div
            if s.rep < 2:
                s.result = 'bangkrut_Q4'
            elif s.rep <= 3:
                s.result = 'krisis_end'  # ASSUMPTION A11: final Rep 2-3 counts as "berakhir Krisis" (team loss)
            else:
                if s.rep < 13:
                    for p in s.alive():
                        if p.kpi <= 3 and 'noeval' not in FLAGS: s.fire(p, 'final_eval')
                s.result = 'ok'
        res['result'] = s.result
        res['rep'] = s.rep
        res['kas'] = s.kas
        res['ev'] = dict(s.ev)
        res['rep_q'] = s.rep_q
        out = []
        winners = []
        for p in s.ps:
            o = {'seat': p.seat, 'strat': p.strat, 'kpi': p.kpi, 'sp': p.sp, 'alive': p.alive,
                 'cause': p.out_cause, 'out_q': p.out_q, 'k': p.played_k, 'a': p.played_a,
                 'th': dict(p.th_count), 'kel': p.kel_drawn, 'b': p.b, 'sela_hits': p.sela_hits, 'sogok_win': p.sogok_win, 'dep': getattr(p, 'dep', None)}
            if s.result != 'ok' or not p.alive: o['outcome'] = 'lose'
            elif p.kpi >= 8 and s.rep >= 10: o['outcome'] = 'full'
            elif 4 <= p.kpi <= 7 or (4 <= s.rep <= 9 and p.kpi >= 4): o['outcome'] = 'partial'
            else: o['outcome'] = 'survive_unclassified'  # KPI<=3 at Rep 13-15 (ASSUMPTION A12)
            if o['outcome'] == 'full': winners.append(p.seat)
            out.append(o)
        res['players'] = out
        res['full_winners'] = len(winners)
        return res


def pattern(themes, n_act):
    c = collections.Counter(themes)
    if not c: return 'buntu', None
    t, mx = c.most_common(1)[0]
    if n_act >= 6: sup, kom = 5, 4
    elif n_act == 5: sup, kom = 4, 3
    else: sup, kom = 4, 3  # ASSUMPTION A13: <4 active players use 4P thresholds
    if mx >= sup: return 'super', t
    if mx >= kom: return 'kompak', t
    if sum(1 for v in c.values() if v >= 2) >= 2: return 'pair', None
    if 'pair4' in FLAGS and n_act <= 4 and mx >= 2: return 'pair', None
    return 'buntu', None


if __name__ == '__main__':
    n = int(sys.argv[1]); N = int(sys.argv[2]); mode = sys.argv[3] if len(sys.argv) > 3 else 'mix'
    out = []
    for i in range(N):
        strats = None if mode == 'mix' else [mode] * n
        g = Game(n, strats, seed=hash((n, i, mode)) & 0xffffffff)
        out.append(g.play())
    tag=os.environ.get('BBTAG','')
    json.dump(out, open('./out_%d_%s%s.json' % (n, mode, tag), 'w'))
    print('done', n, mode)
