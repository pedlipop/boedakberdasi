"""Build src/data/cards.json for the web game from the v3.5 card sheet text
(cards_raw_v353.json, extracted from 'Full Set 180 Kartu (15 hal).pdf') plus the
mechanics tables of simulation/bb_sim_v0361.py, then apply v0.3.6.1 text changes."""
import json, re, os, sys
H = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(os.path.join(H, 'cards_raw_v353.json')))
TH = ['Dok', 'Ops', 'Keu', 'Pol']
code = lambda c: re.search(r'([A-Z]{3}-\d{3})', ' '.join(c['lines'])).group(1)
def clean(s):
    s = s.replace('Kebal Aksi & Sidak', 'Abaikan Aksi & Kelalaian').replace('kebal Aksi lawan & kebal Sidak', 'Abaikan Aksi & Kelalaian')
    s = re.sub(r'\s*[A-Z]{3}-\d{3}$', '', s)
    return s.strip()

KIN_ROWS = [('EGOIS',3,-2,0,0,None),('EGOIS',2,-1,0,0,None),('EGOIS',2,-1,-1,0,None),('LANGKA',1,1,0,0,None),('STANDAR',1,0,0,0,None),('MEMO',1,0,0,0,'memo'),('OMZET',1,-1,1,0,None),('TRIK',0,0,0,0,'discard'),('TRIK',0,0,0,1,'abaikan'),('OMZET',0,0,2,0,None),('TRIK',0,0,0,2,'memo'),('TRIK',0,0,0,1,'discard'),('KANTOR',0,1,0,0,None),('KORBAN',-1,2,0,0,None),('KORBAN',-1,1,1,0,None)]
AKS = {1:('SELA','SELA','sela_kpi'),2:('SERANG','OWN','serang_top'),3:('JAGA','OWN','jaga_discard'),4:('JAGA','OWN','jaga_abaikan'),5:('TRIK','OWN','trik_swap2_b'),6:('SETELAH','URUTM','rep_memo'),7:('MEMO','OWN','memo'),8:('SETELAH','URUT','kpi_b'),9:('OMZET','OWN','kas_peek'),
 10:('SELA','SELA','sela_kpi'),11:('SERANG','OWN','serang_replace'),12:('JAGA','OWN','jaga_discard_any'),13:('JAGA','OWN','jaga_memo_or_kel_b'),14:('TRIK','OWN','kpi1'),15:('SETELAH','URUTM','rep_memo'),16:('MEMO','OWN','memo'),17:('SETELAH','URUT','kpi_rep'),18:('TRIK','PRE','trik_swap1_b'),
 19:('SELA','SELA','sela_kpi_b'),20:('SERANG','OWN','steal_b'),21:('JAGA','OWN','pay_discard_any'),22:('JAGA','OWN','rep2'),23:('TRIK','OWN','b2'),24:('SETELAH','URUTM','rep_memo'),25:('MEMO','OWN','memo'),26:('SETELAH','URUT','kas_b'),27:('OMZET','OWN','kas_b'),
 28:('SELA','SELA','sela_steal'),29:('SERANG','OWN','give_kel'),30:('JAGA','OWN','pass_kel'),31:('JAGA','OWN','drop_memo_b'),32:('TRIK','OWN','kpi1_next'),33:('SETELAH','URUTM','rep_memo'),34:('MEMO','OWN','memo'),35:('SETELAH','URUT','steal_prev'),36:('POTONG ANTREAN','CUT','cut')}
SIT = {1:(['Dok'],1,dict(all_kpi=-1,rep=-1)),2:(['Ops'],1,dict(rand_kpi=-2,rep=-2)),3:(['Keu'],1,dict(rep=-2,kas=-1)),4:(['Pol'],1,dict(all_kpi=-1,rep=-2)),5:(['Dok','Pol'],1,dict(rand_kpi=-1,rep=-2)),6:(['Dok','Ops'],1,dict(rand_kpi=-2,rep=-1)),7:(['Dok','Keu'],0,dict(all_kpi=1,rep=1)),8:(['Ops','Keu'],1,dict(all_kpi=-1,rep=-1)),9:(['Ops','Pol'],1,dict(all_kpi=-1,rep=-1)),10:(['Keu','Pol'],1,dict(low17_kpi=-1,rep=-2)),11:(['Dok','Ops'],1,dict(all_kpi=-1,rep=-1)),12:(['Keu','Pol'],0,dict(rep=1,kas=1,all_b=1)),13:(['Ops','Keu'],1,dict(all_kpi=-1,kas=-1)),14:(['Dok','Keu'],1,dict(rand_kpi=-1,rand_kel=1,rep=-1)),15:(['Dok','Pol'],0,dict(all_kpi=1,kas=1)),16:(['Dok','Ops','Pol'],1,dict(low17_kpi=-1,rep=-1)),17:(['Dok','Keu','Pol'],1,dict(top_kpi=-2,rep=-1)),18:(['Ops','Keu','Pol'],0,dict(all_kpi=1,rep=1)),19:(['Dok','Ops','Keu'],0,dict(rep=2)),20:(['Dok','Ops','Pol'],1,dict(rep=-1,last_kpi=-1)),21:(['Ops','Keu','Pol'],1,dict(low_kpi=-1,rep=-1)),22:(['Dok','Keu','Pol'],1,dict(all_kpi=-1,rep=-1)),23:(['Dok','Ops','Keu'],1,dict(rep=-1,kas=-1)),24:(['Ops','Keu','Pol'],0,dict(rep=1,kas=1)),25:(['Dok','Ops','Keu'],0,dict(all_kpi=1,rep=1)),26:(TH,0,dict(rep=1,kas=2,all_b=1)),27:(TH,1,dict(all_kpi=-1,rep=-2)),28:(TH,0,dict(all_kpi=1,rep=1,kas=1))}
KEL = []
def add(n, *spec): KEL.extend([spec]*n)
add(2,'TEGURAN',0,0,0,-1,None,'teguran',True); add(4,'RINGAN',-1,0,0,0,None,None,False)
for m in ['REVISI','LEMBUR','BEKU','DIINCER']: add(1,'MEMO',-1,0,0,0,m,None,True)
add(4,'DENDA',-1,0,-1,0,None,None,False)
for t in ['tunjuk','terakhir','top','pimpinan']: add(1,'NULAR',-1,0,0,0,None,t,False)
add(1,'BERAT',-2,-1,0,0,'REVISI',None,False); add(1,'BERAT',-2,-1,0,0,'DIINCER',None,False); add(2,'BERAT',-2,-1,0,0,None,None,False)
add(2,'PANIK',-1,-1,0,0,None,'panik',True)
add(1,'FATAL',-3,-2,-1,0,'REVISI',None,False); add(1,'FATAL',-3,-2,0,0,'LEMBUR',None,False); add(1,'FATAL',-3,-2,-1,0,'BEKU',None,False); add(1,'FATAL',-3,-2,0,0,'DIINCER',None,False)
PRY = {1:(['Dok','Dok','Pol'],dict(kas=2,closer_kpi=1,closer_b=1)),2:(['Ops','Keu','Pol'],dict(kas=2,rep=1,contrib_b=1)),3:(['Dok','Ops','Keu'],dict(kas=2,clear_hidden=1)),4:(['Keu','Pol','Dok'],dict(kas=2,rep=1,contrib_drop_memo=1)),5:(['Ops','Ops','Keu'],dict(kas=2,closer_kpi=1)),6:(['Pol','Dok','Ops'],dict(kas=1,rep=1,contrib_kpi=1)),7:(['Keu','Keu','Dok'],dict(kas=2,closer_discard=1)),8:(['Pol','Pol','Ops'],dict(kas=2,rep=1,closer_memo='DIINCER'))}
thof = lambda s: next((t for t in TH if '#'+t in s or {'Dok':'#Dokumen','Ops':'#Operasional','Keu':'#Keuangan','Pol':'#Politisi'}[t] in s), None)
out = dict(kinerja=[], aksi=[], situasi=[], kelalaian=[], proyek=[], belanja=[], memo=[], departemen=[])
for c in raw:
    L = c['lines']; cd = code(c)
    pre, num = cd[:3], int(cd[4:])
    if pre == 'KIN':
        row = KIN_ROWS[(num-1) % 15]
        stats_i = next(i for i, l in enumerate(L) if 'KPI' in l and 'Rep' in l)
        extra = [l for l in L[stats_i+1:] if not l.startswith('Beda tema')]
        txt = clean(' '.join(x for x in extra if not re.fullmatch(r'[+\-]\d (Kas|Bonus).*', x) and not x.startswith('📌') and not re.fullmatch(r'\+\d Bonus\s*📌.*', x)))
        txt = re.sub(r'^\+\d Bonus\s+', '', txt) if txt.startswith('+') and 'Bonus' in txt.split('.')[0] and row[5] else txt
        th = thof(L[0]); MEMO = {'Dok':'[REVISI]','Ops':'[LEMBUR]','Keu':'[BEKU BUDGET]','Pol':'[DIINCER BOS]'}[th]
        parts = []
        if row[4]: parts.append(f'+{row[4]} Bonus.')
        if row[5] == 'memo': parts.append(f'Tempel {MEMO} ke 1 lawan.')
        if row[5] == 'discard': parts.append('Buang 1 Kelalaian (tertutup / ⏳) di mejamu.')
        if row[5] == 'abaikan': parts.append('Abaikan Aksi & Kelalaian putaran ini.')
        if row[3]: parts.append(f'Kas Kantor {row[3]:+d}.')
        if row[0] == 'KORBAN': parts.append('Berkorban KPI demi Reputasi.')
        out['kinerja'].append(dict(id=cd, th=th, name=L[1], kind=row[0], kpi=row[1], rep=row[2], kas=row[3], bon=row[4], eff=row[5], text=' '.join(parts)))
    elif pre == 'AKS':
        lab, tim, eff = AKS[num]
        txt = clean(' '.join(L[3:-1]))
        if num == 21: txt = 'Bayar 1 Bonus: buang 1 Kelalaian (tertutup / ⏳) milik siapa saja.'
        if num == 4: txt = 'Putaran ini: Abaikan Aksi & Kelalaian (Aksi lawan tidak berpengaruh, Kelalaian tertutupmu dibuang tanpa dibuka).'
        label = L[2].split(' 📌')[0].replace('URUTAN Setelah', 'Setelah').strip()
        if num == 36: label = 'POTONG ANTREAN'
        out['aksi'].append(dict(id=cd, th=thof(L[0]), name=L[1], label=label, timing=tim, eff=eff, text=txt))
    elif pre == 'SIT':
        th, kr, e = SIT[num]
        txt = clean(L[4] + (' ' + L[5] if not L[5].startswith('🎯') else ''))
        if num == 20: txt = 'Rep -1. Pemain yang maju paling terakhir -1 KPI.'
        nm = L[3].replace(' KRISIS', '').replace(' PELUANG', '')
        out['situasi'].append(dict(id=cd, th=th, name=L[1], krisis=bool(kr), e=e, nums=nm if num != 20 else '-1 Rep · terakhir -1 KPI', text=txt))
    elif pre == 'KEL':
        t, kpi, rep, kas, b, memo, sp, ling = KEL[num-1]
        body = [l for l in L[2:-1] if not l.startswith('📌')]
        txt = clean(' '.join(body[1:]))
        out['kelalaian'].append(dict(id=cd, th=thof(L[0]), name=L[1], cat=t, kpi=kpi, rep=rep, kas=kas, b=b, memo=memo, special=sp, ling=ling, text=txt))
    elif pre == 'PRY':
        seq, rw = PRY[num]
        out['proyek'].append(dict(id=cd, name=L[1], seq=seq, rw=rw, text=clean(L[4])))
    elif pre == 'BUF':
        cost = num + 1
        out['belanja'].append(dict(id=cd, cost=cost, name=L[1], text=clean(' '.join(L[3:-1]))))
DEPS = [('DEP-001','HRD','HRD · SDM','Batalkan 1 Kelalaian tertutupmu, atau bebas 1 hukuman etika','Intip 1 Kinerja di baris depan lawan','1 lawan ambil 1 Kelalaian tertutup'),
 ('DEP-002','FIN','FINANCE · Keuangan','Buang 1 Aksi dari tangan → +2 Bonus','Diskon 1 Bonus untuk penukaran putaran ini','Kunci Bonus 1 lawan selama 1 putaran'),
 ('DEP-003','OPS','OPERASIONAL · Lapangan','+2 KPI pribadi, tapi Rep -1','Buang 1 Aksi dari tangan → +1 Rep','+1 KPI saat setor kartu #Operasional'),
 ('DEP-004','LEGAL','LEGAL / IT · Sistem','Lepas Memo-mu, atau buang 1 Kelalaian ⏳-mu','Lepas 1 Memo di meja mana pun','Abaikan Aksi lawan putaran ini'),
 ('DEP-005','MKT','MARKETING / PR · Humas','Oper 1 Kelalaian (tertutup / ⏳) ke lawan','Maju sekarang (potong antrean)','+1 KPI kalau rapat Kompak atau Super Kompak'),
 ('DEP-006','GA','GENERAL AFFAIRS · Umum','Ambil 1 Aksi dari Kartu Terpakai','+1 slot Depan di Meja Kerja','Langsung +1 Bonus & +1 Rep')]
out['departemen'] = [dict(id=a, key=b, name=c, K=d, A=e, M=f) for a, b, c, d, e, f in DEPS]
out['memo'] = [
 dict(key='REVISI', th='Dok', name='[REVISI]', rule='Setor Kinerja yang cocok tema Situasi', ok='Lepas, +1 KPI', fail='+1 Kelalaian, Memo tetap menempel'),
 dict(key='LEMBUR', th='Ops', name='[LEMBUR]', rule='Wajib maju paling terakhir', ok='Lepas, +1 Bonus & +1 Rep (cocok tema)', fail='Lepas, -1 KPI (beda tema)'),
 dict(key='BEKU', th='Keu', name='[BEKU BUDGET]', rule='Dilarang memakai Bonus', ok='Lepas, +1 Bonus & +1 Rep (tanpa Kelalaian)', fail='Lepas, -1 Bonus (kena Kelalaian)'),
 dict(key='DIINCER', th='Pol', name='[DIINCER BOS]', rule='Wajib maju pertama & buka Kelalaian duluan', ok='Lepas, +1 KPI (cocok & bebas Kelalaian)', fail='Lepas, -1 KPI tambahan')]
for k, v in out.items(): print(k, len(v))
open(os.path.join(H, '..', 'src', 'data', 'cards.js'), 'w').write('// Generated by tools/build_cards.py. Do not edit by hand.\nexport default ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')
