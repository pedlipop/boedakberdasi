import json, collections, statistics as S, sys
from bb_sim import KIN_ROWS, AKS, SIT

def load(n, m): return json.load(open('/home/user/sim/out_%d_%s.json' % (n, m)))

def pct(a, b): return 100.0 * a / b if b else 0

R = {}
for mode in ['mix', 'coop', 'bal', 'self']:
    for n in (4, 5, 6):
        d = load(n, mode); G = len(d)
        res = collections.Counter(g['result'] for g in d)
        ps = [p for g in d for p in g['players']]
        oc = collections.Counter(p['outcome'] for p in ps)
        ev = collections.Counter()
        for g in d:
            for k, v in g['ev'].items():
                if k not in ('sit_exhaust_round', 'bangkrut_round'): ev[k] += v
        r = dict(G=G, res=dict(res), oc=dict(oc), np=len(ps))
        r['team_loss'] = pct(res['bangkrut_Q4'] + res['krisis_end'] + res.get('all_fired', 0), G)
        r['bangkrut'] = pct(res['bangkrut_Q4'], G)
        r['krisis_any'] = pct(sum(1 for g in d if g['ev'].get('krisis', 0) > 0), G)
        r['krisis_per_game'] = ev['krisis'] / G
        for q in (1, 2, 3): r['krisis_q%d' % q] = pct(sum(1 for g in d if g['ev'].get('krisis_q%d' % q, 0)), G)
        r['full_pct'] = pct(oc['full'], len(ps)); r['partial_pct'] = pct(oc['partial'], len(ps))
        r['survive_unc'] = pct(oc.get('survive_unclassified', 0), len(ps))
        r['any_full'] = pct(sum(1 for g in d if g['full_winners'] > 0), G)
        r['solo'] = pct(sum(1 for g in d if g['full_winners'] == 1), G)
        r['bersama'] = pct(sum(1 for g in d if g['full_winners'] >= 2), G)
        r['fired_pct'] = pct(sum(1 for p in ps if p['cause']), len(ps))
        causes = collections.Counter(p['cause'] for p in ps if p['cause'])
        r['causes'] = {k: round(pct(v, len(ps)), 1) for k, v in causes.items()}
        r['sp_ever'] = pct(ev['sp_given'] + ev['sp_given_krisis'], len(ps))  # SP events per player
        r['sp_events_pp'] = (ev['sp_given'] + ev['sp_given_krisis']) / len(ps)
        r['sit_exhaust_games'] = pct(sum(1 for g in d if g['ev'].get('sit_exhausted', 0)), G)
        rounds_sit = [g['ev']['sit_exhaust_round'] for g in d if 'sit_exhaust_round' in g['ev']]
        r['sit_exhaust_round_med'] = S.median(rounds_sit) if rounds_sit else None
        r['kel_exhaust_games'] = pct(sum(1 for g in d if g['ev'].get('kel_exhausted', 0)), G)
        r['kel_per_game'] = ev['kel_drawn'] / G
        r['memo_empty_per_game'] = ev['memo_supply_empty'] / G
        r['memo_att_per_game'] = sum(v for k, v in ev.items() if k.startswith('memo_attached')) / G
        r['memo_ok'] = {m: (ev['memo_ok_' + m], ev['memo_fail_' + m]) for m in ['REVISI', 'LEMBUR', 'BEKU', 'DIINCER']}
        tot_rounds = sum(g['ev'].get('pat_super', 0) + g['ev'].get('pat_kompak', 0) + g['ev'].get('pat_pair', 0) + g['ev'].get('pat_buntu', 0) for g in d)
        r['pat'] = {k: round(pct(ev['pat_' + k], tot_rounds), 1) for k in ['super', 'kompak', 'pair', 'buntu']}
        r['proj_per_game'] = ev['proj_done'] / G
        r['rep_src'] = {k[4:]: round(v / G, 2) for k, v in sorted(ev.items()) if k.startswith('rep_')}
        r['buy'] = {k: round(ev[k] / G, 2) for k in ['buy_2', 'buy_3', 'buy_4', 'buy_5']}
        r['final_rep_ok'] = S.mean([g['rep'] for g in d if g['result'] == 'ok']) if res['ok'] else None
        r['rep_end_q'] = [round(S.mean([g['rep_q'][i] for g in d if len(g['rep_q']) > i]), 1) for i in range(4)]
        r['offtheme_rate'] = pct(ev['offtheme'], sum(len(p['k']) for p in ps))
        r['sogok'] = (ev['sogok_try'] / G, ev['sogok_win'] / G)
        r['bonus_end'] = S.mean([p['b'] for p in ps])
        r['cerah_saved'] = ev['cerah_saved'] / G
        r['kpi_final_alive'] = S.mean([p['kpi'] for p in ps if p['alive']]) if any(p['alive'] for p in ps) else None
        # by strategy & seat (mix only)
        if mode == 'mix':
            bys = collections.defaultdict(lambda: collections.Counter())
            for p in ps: bys[p['strat']][p['outcome']] += 1; bys[p['strat']]['n'] += 1
            r['by_strat'] = {k: {'full': round(pct(v['full'], v['n']), 1), 'win_any': round(pct(v['full'] + v['partial'], v['n']), 1), 'fired': None} for k, v in bys.items()}
            for k in bys:
                r['by_strat'][k]['fired'] = round(pct(sum(1 for p in ps if p['strat'] == k and p['cause']), bys[k]['n']), 1)
            byseat = collections.defaultdict(collections.Counter)
            for p in ps: byseat[p['seat']][p['outcome']] += 1; byseat[p['seat']]['n'] += 1
            r['by_seat'] = {k: round(pct(v['full'], v['n']), 1) for k, v in sorted(byseat.items())}
            r['by_seat_any'] = {k: round(pct(v['full'] + v['partial'], v['n']), 1) for k, v in sorted(byseat.items())}
            byth = collections.defaultdict(collections.Counter)
            for p in ps:
                if p['th']:
                    t = max(p['th'], key=p['th'].get); byth[t][p['outcome']] += 1; byth[t]['n'] += 1
            r['by_theme'] = {k: (v['n'], round(pct(v['full'], v['n']), 1), round(pct(v['full'] + v['partial'], v['n']), 1)) for k, v in sorted(byth.items())}
            # card lift: among players in 'ok' games (team survived), full-win rate if played card vs baseline
            okp = [p for g in d if g['result'] == 'ok' for p in g['players']]
            base = pct(sum(1 for p in okp if p['outcome'] == 'full'), len(okp))
            r['base_full_okgames'] = base
            kl = {}
            for kn in range(1, 16):
                w = [p for p in okp if kn in p['k']]
                cnt = sum(p['k'].count(kn) for p in ps)
                kl[kn] = (cnt / G, round(pct(sum(1 for p in w if p['outcome'] == 'full'), len(w)) - base, 1))
            r['kin_lift'] = kl
            al = {}
            for a in range(1, 37):
                w = [p for p in okp if a in p['a']]
                cnt = sum(p['a'].count(a) for p in ps)
                al[a] = (round(cnt / G, 2), round(pct(sum(1 for p in w if p['outcome'] == 'full'), len(w)) - base, 1) if w else None)
            r['aks_lift'] = al
        R['%d_%s' % (n, mode)] = r
json.dump(R, open('/home/user/sim/summary.json', 'w'), indent=1, default=str)
for k, r in R.items():
    print('=====', k)
    for kk, vv in r.items():
        if kk in ('kin_lift', 'aks_lift'): continue
        print(' ', kk, vv)
