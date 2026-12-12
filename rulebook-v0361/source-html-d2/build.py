# Build draf 2: python3 build.py  -> rulebook.html (+ toc page numbers, renumbered footers)
# Reuses rules text from ../source-html/p*.html unchanged; only moves blocks, adds art, icons, TOC, chapters.
import re, os
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'source-html')
def rd(n): return open(os.path.join(SRC, f'p{n}.html'), encoding='utf-8').read()
def inner(html):
    """content of the <section> minus the foot"""
    m = re.search(r'<section[^>]*>(.*)</section>', html, re.S); body = m.group(1)
    return re.sub(r'\s*<div class="foot">.*?</div>\s*$', '', body.strip(), flags=re.S)
def between(s, a, b=None):
    i = s.index(a); j = s.index(b, i) if b else len(s); return s[i:j]

S = '../art/scenes/'; I = '../art/icons/'
def ico(n, cls='ico'): return f'<img class="{cls}" src="{I}{n}.png">'


# ---------- raster card + playmat helpers (draf 2b) ----------
T = '../art/templates/'; CA = '../art/cards/'
def bb(kind, hdr, pil, ttl, art, s1=None, s2=None, fx=None, ln='', ftr='', size='', nums=()):
    z = [f'<img class="fr" src="{T}frame_{kind}.jpg">']
    icn = dict(kinerja='kinerja', aksi='aksi', situasi='situasi', kelalaian='kelalaian', proyek='proyek', belanja='belanja', memo='memo', departemen='rep')[kind]
    z.append(f'<div class="z hdr">{hdr}</div><div class="z pil">{pil}</div>')
    if ttl: z.append(f'<div class="z ttl2"><img src="{I}{icn}.png"><span>{ttl}</span></div>')
    if s1: z.append(f'<div class="z s1 {s1[1]}">{s1[0]}</div>')
    if s2: z.append(f'<div class="z s2 {s2[1]}">{s2[0]}</div>')
    if fx: z.append(f'<div class="z fx{"" if ln else " tall"}">{fx}</div>')
    if ln: z.append(f'<div class="z ln">{ln}</div>')
    if ftr: z.append(f'<div class="z ftr">{ftr}</div>')
    for n, x, y in nums: z.append(f'<div class="num" style="left:{x}%;top:{y}%">{n}</div>')
    return f'<div class="bb {size}">' + ''.join(z) + '</div>'
def bback(kind, icon, name, size='tiny'):
    return f'<div class="bb back {size}"><img class="fr" src="{T}back_{kind}.jpg"><img class="ic" src="{I}{icon}.png"><div class="nm">{name}</div></div>'
KINDS = [('kinerja','kinerja','KINERJA'),('aksi','aksi','AKSI'),('situasi','situasi','SITUASI'),('kelalaian','kelalaian','KELALAIAN'),('proyek','proyek','PROYEK'),('belanja','belanja','BELANJA KAS'),('memo','memo','MEMO'),('departemen',None,'DEPARTEMEN')]
def pm_center(labels=True):
    W, H = 2752, 1536
    def L(x0, y0, x1, y1, t, cls='l'): return f'<div class="{cls}" style="left:{x0/W*100:.2f}%;top:{y0/H*100:.2f}%;width:{(x1-x0)/W*100:.2f}%;height:{(y1-y0)/H*100:.2f}%">{t}</div>'
    out = [f'<div class="pm"><img src="{T}playmat-tengah-kosong.png">']
    if labels:
        cw = (2607 - 145) / 16
        for i in range(16): out.append(L(145 + i * cw, 120, 145 + (i + 1) * cw, 268, str(i), 'n'))
        out.append(L(145, 268, 2607, 340, 'Track Reputasi 0–15 (mulai 9) · tanda "Rep 0–3 akhir Q4 = kalah"'))
        kw = (1072 - 134) / 6
        for i in range(6): out.append(L(134 + i * kw, 351, 134 + (i + 1) * kw, 410, str(i), 'n'))
        out.append(L(134, 500, 1072, 555, 'Track Kas 0–5 (mulai 1)'))
        qw = (2615 - 1590) / 4
        for i in range(4): out.append(L(1590 + i * qw, 420, 1590 + (i + 1) * qw, 516, f'Q{i+1}', 'n w'))
        out.append(L(1590, 500, 2615, 555, 'Tracker Q1–Q4'))
        out.append(L(130, 560, 450, 1035, '⚠️ Situasi<br>6 kartu Triwulan ini'))
        out.append(L(470, 560, 790, 1035, '🔒 Dek Kelalaian<br>selalu tertutup'))
        out.append(L(810, 560, 1130, 1035, '⚡ Target Proyek<br>1 terbuka'))
        for i, k in enumerate(['2 Kas', '3 Kas', '4 Kas', '5 Kas']): out.append(L(1170 + i * 250, 630, 1405 + i * 250, 965, '💰 Belanja<br>' + k))
        out.append(L(2200, 575, 2500, 1025, '🎲<br>dadu D6'))
        for i in range(5): out.append(L(703 + i * 277, 1075, 940 + i * 277, 1440, f'📋 Meja<br>Laporan {i+1}'))
    return ''.join(out) + '</div>'
def pm_player(labels=True):
    W, H = 2752, 1536
    def L(x0, y0, x1, y1, t, cls='l'): return f'<div class="{cls}" style="left:{x0/W*100:.2f}%;top:{y0/H*100:.2f}%;width:{(x1-x0)/W*100:.2f}%;height:{(y1-y0)/H*100:.2f}%">{t}</div>'
    out = [f'<div class="pm"><img src="{T}playmat-pribadi-kosong.png">']
    if labels:
        cw = (2593 - 159) / 11
        for i in range(11): out.append(L(159 + i * cw, 122, 159 + (i + 1) * cw, 290, str(i), 'n w' if i == 0 else 'n'))
        out.append(L(159, 290, 2593, 345, 'KPI 0–10 (mulai 5) · 0 = SP / dipecat'))
        for i, (a, b) in enumerate([(159, 743), (789, 1361), (1410, 1982)]): out.append(L(a, 346, b, 835, f'Depan #{i+1}<br>Kinerja tertutup'))
        out.append(L(2031, 346, 2600, 835, '🔒 Slot Kelalaian<br>⏳ tetap terbuka'))
        for i, (a, b) in enumerate([(159, 749), (795, 1388)]): out.append(L(a, 887, b, 1398, f'Belakang #{i+1}<br>Aksi tertutup'))
        out.append(L(1431, 887, 2021, 1398, '📌 Memo<br>maks. 1 aktif'))
        out.append(L(2067, 887, 2600, 1398, '🪙 Bonus (maks. 5)<br>⚠️ SP1/SP2'))
    return ''.join(out) + '</div>'

# ---------- pull blocks from draft 1 ----------
p1, p2, p3, p4 = (inner(rd(n)) for n in (1, 2, 3, 4))
welcome = between(p1, '<div class="box" style="background:rgba(255,255,255,.07)', '<p class="small" style="color:#aab')
welcome = welcome.replace('background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.2);color:#fff;margin-top:5mm', 'margin-top:0').replace('<h3 style="color:#ffd23f">', '<h3>')
note = between(p1, '<p class="small" style="color:#aab').replace('color:#aab;', '').replace('<b style="color:#fff">', '<b>')
isi = between(p2, '<h2><span class="tag">ISI KOTAK', '<h2 style="margin-top:4mm"><span class="tag">3 ANGKA')
angka = between(p2, '<h2 style="margin-top:4mm"><span class="tag">3 ANGKA')
tujuan = between(p3, '<h2><span class="tag">TUJUAN', '<h2 style="margin-top:3mm"><span class="tag">ANATOMI')
anatomi = between(p3, '<h2 style="margin-top:3mm"><span class="tag">ANATOMI').replace('<h2 style="margin-top:3mm">', '<h2>')
_cards = [bb('kinerja', 'KINERJA · EGOIS', '📄 #Dok', 'Poles Data Laporan', 'kin', ('+3 KPI', 'pos'), ('-2 Rep', 'negc'), ln='⚠️ Beda tema: +1 Kelalaian', ftr='KIN-001', size='lg', nums=[(1, 86, 2), (2, 44, 64), (3, 86, 80), (4, 4, 80)]),
          bb('aksi', 'AKSI', '⚙️ #Ops', 'Sidak Lapangan!', 'aks', ('SELA', 'bonc'), ('"Maaf, Pak!"', 'smt'), ln='Sela lawan maju: KPI lawan -1.', ftr='AKS-010', size='lg', nums=[(1, 4, 64), (2, 86, 2)]),
          bb('situasi', 'SITUASI', '2 TEMA', 'Menang Tender!', 'sit', ('+1 Rep', 'pos'), ('+1 Kas', 'kasc'), ln='PELUANG · 💰 #Keu 🗣️ #Pol', ftr='SIT-012', size='lg', nums=[(1, 86, 2), (2, 44, 64), (3, 4, 80)]),
          bb('kelalaian', 'KELALAIAN', '🗣️ #Pol', 'Salah CC Email', 'kel', ('-1 KPI', 'negc'), ('Pimpinan -1', 'negc smt'), ln='NULAR · ⚡ Langsung', ftr='KEL-018', size='lg', nums=[(1, 4, 80), (2, 86, 80), (3, 4, 2)])]
_i = iter(_cards)
anatomi = re.sub(r'<div class="card[^"]*">.*?<div class="ft">.*?</div></div>', lambda m: next(_i), anatomi, flags=re.S)
playmat = between(p4, '<div class="box" style="padding:3mm">', '<h3>Jatah kartu tiap Triwulan</h3>')
persiapan = between(p4, '<h3>Jatah kartu tiap Triwulan</h3>')

# icons into existing decorative emoji spots (text unchanged)
for e, n in [('🟩 <b>Kinerja', 'kinerja'), ('🩷 <b>Aksi', 'aksi'), ('🟨 <b>Situasi', 'situasi'), ('🟥 <b>Kelalaian', 'kelalaian'),
             ('🩵 <b>Target Proyek', 'proyek'), ('🟨 <b>Belanja Kas', 'belanja'), ('🟪 <b>Memo', 'memo')]:
    isi = isi.replace(e, ico(n) + ' ' + e.split(' ', 1)[1])
angka = angka.replace('<h3>📊 KPI pribadi', '<h3>' + ico('kpi') + ' KPI pribadi').replace('<h3>🏢 Reputasi kantor', '<h3>' + ico('rep') + ' Reputasi kantor') \
             .replace('<h3>💰 Kas kantor', '<h3>' + ico('kas') + ' Kas kantor').replace('<b>🪙 Bonus</b>', ico('bonus') + ' <b>Bonus</b>')
for e, n in [('📄', 'dok'), ('⚙️', 'ops'), ('💰', 'keu'), ('🗣️', 'pol')]:
    angka = angka.replace(f'<div style="font-size:18pt">{e}</div>', f'<div>{ico(n, "ico lg")}</div>')

# ---------- new Komponen content (facts copied from the book only) ----------
legend = f'''<h2 style="margin-top:4mm"><span class="tag">IKON</span> Arti ikon di buku dan kartu</h2>
<div class="legend">
<h4>4 TEMA</h4>
<div>{ico('dok','x')}#Dokumen</div><div>{ico('ops','x')}#Operasional</div><div>{ico('keu','x')}#Keuangan</div><div>{ico('pol','x')}#Politisi</div><div></div><div></div>
<h4>JENIS KARTU</h4>
<div>{ico('kinerja','x')}Kinerja</div><div>{ico('aksi','x')}Aksi</div><div>{ico('situasi','x')}Situasi</div><div>{ico('kelalaian','x')}Kelalaian</div><div>{ico('proyek','x')}Target Proyek</div><div>{ico('belanja','x')}Belanja Kas</div>
<div>{ico('memo','x')}Memo</div><div></div><div></div><div></div><div></div><div></div>
<h4>ANGKA, KEPING & PERAN</h4>
<div>{ico('kpi','x')}KPI pribadi</div><div>{ico('rep','x')}Reputasi kantor</div><div>{ico('kas','x')}Kas kantor</div><div>{ico('bonus','x')}Bonus</div><div>{ico('sp','x')}SP1 / SP2</div><div>{ico('pimpinan','x')}Pimpinan Rapat</div>
</div>'''

anat2 = f'''<h2><span class="tag">ANATOMI</span> Kartu lainnya</h2>
<div class="box"><div class="anat">
 {bb('proyek', 'TARGET PROYEK', 'PRY-001', 'Audit & Lobi', 'pry', ('📄→📄→🗣️', 'smt'), ('+2 Kas', 'kasc'), ln='penutup 🗣️ +1 KPI & +1 Bonus', size='md')}
 <div class="small"><b>{ico('proyek')} Target Proyek</b> (8)<ol style="padding-left:4mm"><li>Misi urutan 3 tema di Meja Laporan. Sumber utama Kas.</li><li>Setiap ada kartu baru, lihat 3 kartu terakhir di Meja Laporan. Kalau urutan temanya sama dengan Target Proyek, hadiahnya langsung cair.</li><li>Maks. 1 proyek selesai per Triwulan.</li></ol></div></div></div>
<div class="box y"><div class="small" style="margin-bottom:2mm"><b>{ico('belanja')} Belanja Kas</b> (4) · Program kantor seharga 2/3/4/5 Kas. <span class="new">BARU</span> Maks. 1 pembelian per Triwulan (total), diputuskan voting.</div>
 <div class="cardrow" style="justify-content:space-between">
  {bb('belanja', 'BELANJA KAS', '2 KAS', 'Bagi THR', 'thr', fx='Semua +1 Bonus, ATAU pilih 2 pemain +1 KPI.', size='md')}
  {bb('belanja', 'BELANJA KAS', '3 KAS', 'Tim Humas & Audit', 'humas', fx='+1 Rep & cabut semua Kelalaian ⏳ terbuka + Memo dari maks. 3 pemain.', size='md')}
  {bb('belanja', 'BELANJA KAS', '4 KAS', 'Upgrade Sistem', 'upgrade', fx='Semua pemain +1 KPI & Reputasi +1.', size='md')}
  {bb('belanja', 'BELANJA KAS', '5 KAS', 'Dana Darurat', 'darurat', fx='Langsung +3 Reputasi.', size='md')}
 </div></div>
<div class="box p"><div class="small" style="margin-bottom:2mm"><b>{ico('memo')} Memo</b> (24) · <span class="new">BARU</span> 6 per jenis. Tugas dari atasan yang ditempel ke meja lawan. Memo hanya keluar dari kartu bertanda 📌. Maks. 1 Memo aktif per pemain (Memo baru menimpa yang lama).</div>
 <div class="cardrow" style="justify-content:space-between">
  {bb('memo', 'MEMO 📌', '📄 #Dok', '[REVISI]', 'revisi', fx='Setor Kinerja yang cocok tema Situasi', ln='Putaran depan', size='md')}
  {bb('memo', 'MEMO 📌', '⚙️ #Ops', '[LEMBUR]', 'lembur', fx='Wajib maju paling terakhir', ln='Putaran depan', size='md')}
  {bb('memo', 'MEMO 📌', '💰 #Keu', '[BEKU BUDGET]', 'beku', fx='Dilarang memakai Bonus', ln='Putaran depan', size='md')}
  {bb('memo', 'MEMO 📌', '🗣️ #Pol', '[DIINCER BOS]', 'diincer', fx='Wajib maju pertama & buka Kelalaian duluan', ln='Putaran depan', size='md')}
 </div>
 <p class="small" style="margin:1.5mm 0 0">Hadiah ✔ dan hukuman ✘ tiap Memo ada di tabel Memo (hal. @@p8@@).</p></div>
<div class="grid2">
 <div class="box"><div class="anat">{bb('departemen', 'DEPARTEMEN', 'DEP', 'Departemen', 'dep', fx='Kekuatan khusus per zona KPI', size='xs')}<div><b>⬛ Departemen</b> (6)<p class="small" style="margin:1mm 0 0">Kekuatan khusus per zona KPI. <b>Simpan dulu di game pertama</b>, dibagikan sebelum main mulai game kedua (hal. @@p17@@).</p><p class="small" style="margin:0;color:#8a90a0">Gambar: contoh tata letak, bukan kartu asli.</p></div></div></div>
 <div class="box b"><b>🟦 Contekan Meja</b> (2)<p class="small" style="margin:1mm 0 0">Ringkasan aturan untuk ditaruh terbuka di meja (isinya sama dengan hal. @@p12@@).</p></div>
</div>'''

backs = '<h2><span class="tag">BELAKANG KARTU</span> Tiap dek punya warna sendiri</h2><div class="cardrow" style="justify-content:space-between;margin-bottom:2mm">' + ''.join(bback(k, ic or 'rep', nm) for k, ic, nm in KINDS) + '</div><p class="small">Warna belakang kartu sama dengan warna bingkai depannya, jadi dek Kelalaian yang tertutup tetap mudah dikenali.</p>'

O = '#1f2430'
def pawn(x, y, c, s=1.0):
    return (f'<g transform="translate({x},{y}) scale({s})"><ellipse cx="0" cy="40" rx="17" ry="5" fill="#000" opacity=".12"/>'
            f'<path d="M-15 38 Q-15 24 -7 18 Q-12 12 -12 4 A12 12 0 0 1 12 4 Q12 12 7 18 Q15 24 15 38 Z" fill="{c}" stroke="{O}" stroke-width="2.6" stroke-linejoin="round"/>'
            f'<ellipse cx="-4" cy="0" rx="3.5" ry="5" fill="#fff" opacity=".55"/></g>')
SVG_PION = ('<svg class="compsvg" viewBox="0 0 220 90">' + pawn(30, 30, '#2aa198', 1.1) + pawn(72, 30, '#f2b631', 1.1)
            + ''.join(pawn(112 + i * 22, 38, c, .8) for i, c in enumerate(['#e0478f', '#4f7cff', '#ff8a3d', '#8e5bd6', '#3fb950']))
            + f'<text x="30" y="88" text-anchor="middle" font-size="10" font-weight="800" fill="{O}">Rep</text><text x="72" y="88" text-anchor="middle" font-size="10" font-weight="800" fill="{O}">Kas</text><text x="156" y="88" text-anchor="middle" font-size="10" font-weight="800" fill="{O}">KPI (1 per pemain)</text></svg>')
def coin(x, y, c='#e0478f'):
    return (f'<g transform="translate({x},{y})"><ellipse cx="0" cy="6" rx="22" ry="8" fill="#000" opacity=".12"/><rect x="-22" y="-6" width="44" height="10" fill="{c}" stroke="{O}" stroke-width="2.4"/>'
            f'<ellipse cx="0" cy="4" rx="22" ry="7" fill="{c}" stroke="{O}" stroke-width="2.4"/><ellipse cx="0" cy="-6" rx="22" ry="7" fill="#ff9cc9" stroke="{O}" stroke-width="2.4"/>'
            f'<text x="0" y="-2.5" text-anchor="middle" font-size="9" font-weight="900" fill="{O}">B</text></g>')
SVG_BONUS = ('<svg class="compsvg" viewBox="0 0 220 90">' + coin(55, 70) + coin(55, 58) + coin(55, 46) + coin(55, 34) + coin(55, 22)
             + coin(120, 70) + coin(120, 58) + coin(178, 70)
             + f'<text x="150" y="22" text-anchor="middle" font-size="10" font-weight="800" fill="{O}">maks. 5 per pemain</text></svg>')
def letter(x, y, c, t, r):
    return (f'<g transform="translate({x},{y}) rotate({r})"><rect x="-32" y="-22" width="64" height="44" rx="4" fill="#fff" stroke="{O}" stroke-width="2.6"/>'
            f'<path d="M-32 -22 L0 4 L32 -22" fill="none" stroke="{O}" stroke-width="2.2"/><rect x="-20" y="4" width="40" height="15" rx="3" fill="{c}" stroke="{O}" stroke-width="2"/>'
            f'<text x="0" y="15.5" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">{t}</text></g>')
SVG_SP = '<svg class="compsvg" viewBox="0 0 220 90">' + letter(75, 46, '#ff8a3d', 'SP1', -8) + letter(150, 44, '#d93a3a', 'SP2', 7) + '</svg>'
def pips(n, pts):
    m = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)]}
    return ''.join(pts(a, b) for a, b in m[n])
def die_svg():
    top = '<polygon points="60,8 104,26 60,44 16,26" fill="#fff" stroke="#1f2430" stroke-width="2.6" stroke-linejoin="round"/>'
    left = '<polygon points="16,26 60,44 60,92 16,74" fill="#f1f1f4" stroke="#1f2430" stroke-width="2.6" stroke-linejoin="round"/>'
    right = '<polygon points="60,44 104,26 104,74 60,92" fill="#dcdde3" stroke="#1f2430" stroke-width="2.6" stroke-linejoin="round"/>'
    t = pips(5, lambda a, b: f'<ellipse cx="{60 + (a - b) * 13}" cy="{26 + (a + b) * 5.5}" rx="4.2" ry="2.6" fill="#1f2430"/>')
    l = pips(2, lambda a, b: f'<ellipse cx="{38 + a * 11}" cy="{59 + b * 13 + a * 4.5}" rx="3" ry="4" fill="#d93a3a"/>')
    r = pips(3, lambda a, b: f'<ellipse cx="{82 + a * 11}" cy="{59 + b * 13 - a * 4.5}" rx="3" ry="4" fill="#1f2430"/>')
    return f'<svg class="diesvg" viewBox="0 0 120 100">{top}{left}{right}{t}{l}{r}</svg>'

tokens = f'''<h2 style="margin-top:4mm"><span class="tag">KEPING & DADU</span> Perlengkapan lain</h2>
<div class="grid3">
 <div class="box">{SVG_PION}<b>Pion</b><p class="small" style="margin:1mm 0 0">Pion untuk Reputasi, Kas dan KPI.<br>{ico('rep')} Reputasi 0–15 (mulai 9)<br>{ico('kas')} Kas 0–5 (mulai 1)<br>{ico('kpi')} KPI tiap pemain 0–10 (mulai 5)</p></div>
 <div class="box p">{SVG_BONUS}<b>{ico('bonus')} Keping Bonus</b><p class="small" style="margin:1mm 0 0">Keping pribadi untuk menukar kartu, menyogok teman, atau menyogok bos. Mulai dengan 1. Maksimal 5 Bonus per pemain; kelebihannya hangus.</p></div>
 <div class="box r">{SVG_SP}<b>{ico('sp')} Penanda SP1/SP2</b><p class="small" style="margin:1mm 0 0">Nyawa cadangan di Q1–Q3 saat KPI 0 (KPI kembali ke 3, Gajian -1 Bonus). KPI 8–10 di akhir Triwulan hapus 1 SP.</p></div>
</div>
<div class="box" style="display:flex;gap:4mm;align-items:center">{die_svg()}<div style="flex:1"><b>🎲 1 dadu D6</b> · dilempar Pimpinan Rapat di Langkah 1:
 <div class="dicefaces" style="margin-top:2mm">
  <div><span class="die">1</span><br>Hari Merah</div><div><span class="die">2</span><br>Hari Gajian</div><div><span class="die">3</span><br>Hari Biasa</div><div><span class="die">4</span><br>Hari Biasa</div><div><span class="die">5</span><br>Hari Sibuk</div><div><span class="die">6</span><br>Hari Cerah</div>
  <div class="small" style="text-align:left;font-weight:400;margin-left:3mm;flex:1">Efek tiap hari ada di tabel Langkah 1 (hal. @@p5@@). Dadu juga dipakai untuk undian nomor kursi 1–5.</div></div></div></div>'''

gallery = f'''<h2><span class="tag">DALAM GAMBAR</span> Satu putaran rapat</h2>
<div class="gal">
 <figure><img src="{S}langkah0.jpg"><figcaption><b>LANGKAH 0</b> Susun meja kerja</figcaption></figure>
 <figure><img src="{S}langkah1.jpg"><figcaption><b>LANGKAH 1</b> Dadu & Situasi</figcaption></figure>
 <figure><img src="{S}langkah2.jpg"><figcaption><b>LANGKAH 2</b> Maju lapor</figcaption></figure>
 <figure><img src="{S}langkah3.jpg"><figcaption><b>LANGKAH 3</b> Buka Kelalaian</figcaption></figure>
 <figure><img src="{S}langkah4.jpg"><figcaption><b>LANGKAH 4</b> Nilai Meja</figcaption></figure>
 <div class="box y" style="display:flex;flex-direction:column;justify-content:center;margin:0"><h3 style="margin-top:0">Penutup</h3><p style="margin:0">lalu Pimpinan Rapat pindah ke kiri, ulangi.</p><p class="small" style="margin:2mm 0 0">Detail tiap langkah ada di halaman berikutnya.</p></div>
</div>'''

# ---------- page list ----------
# each page: (key, chapter_no, chapter_title, foot_label, html, cls)
pages = []
def page(key, ch, html, label, cls='page'): pages.append(dict(key=key, ch=ch, html=html, label=label, cls=cls))

CH = {1: ('Kenalan Dulu', 'Cerita singkat permainan, cara menang dan kalah, tiga angka yang harus dijaga, dan empat tema pekerjaan.', 'bab1-kenalan.jpg'),
      2: ('Komponen', 'Isi kotak, arti ikon, anatomi setiap jenis kartu, playmat, keping, dan dadu, semua di satu tempat.', 'bab2-komponen.jpg'),
      3: ('Persiapan', 'Cara menyusun meja untuk 5 pemain, membagikan kartu Departemen, dan apa yang dilakukan di awal setiap Triwulan.', 'persiapan-meja.jpg'),
      4: ('Cara Main', 'Urutan satu putaran rapat dari Langkah 0 sampai Penutup, lalu Tutup Buku dan akhir game.', 'langkah1.jpg'),
      5: ('Contoh, Mode Pemula & Contekan', 'Contoh satu putaran penuh, Rapat Perdana untuk game pertama, kamus istilah, dan contekan meja.', 'contoh-putaran.jpg'),
      6: ('Guidebook Desainer', 'Catatan untuk pengembangan game ke depan. Pemain tidak perlu membaca bab ini.', 'bab6-desainer.jpg')}
SECTIONS = {}  # chapter -> list of (title, key)
def sec(ch, title, key): SECTIONS.setdefault(ch, []).append((title, key))

page('cover', 0, '', '', 'page cover2')
page('toc', 0, '', 'Daftar isi')
def chapter(n): page(f'ch{n}', n, '', f'Bab {n}', 'page chap')

chapter(1)
page('p1w', 1, welcome + note + '<div style="height:4mm"></div>' + tujuan, 'Selamat datang & tujuan'); sec(1, 'Selamat datang', 'p1w'); sec(1, 'Cara menang & cara kalah', 'p1w')
page('p2a', 1, angka.replace('<h2 style="margin-top:4mm">', '<h2>') + f'<img class="sceneimg" style="margin-top:3mm" src="{S}dilema.jpg">', 'Tiga angka & empat tema'); sec(1, 'Tiga angka yang dijaga', 'p2a'); sec(1, 'Empat tema pekerjaan', 'p2a')
chapter(2)
page('k1', 2, isi + legend, 'Isi kotak & ikon'); sec(2, 'Isi kotak', 'k1'); sec(2, 'Arti ikon', 'k1')
page('k2', 2, anatomi, 'Anatomi kartu'); sec(2, 'Kinerja, Aksi, Situasi, Kelalaian', 'k2')
page('k3', 2, anat2, 'Anatomi kartu lainnya'); sec(2, 'Proyek, Belanja, Memo, Departemen', 'k3')
page('k4', 2, '<h2><span class="tag">PLAYMAT</span> Papan tengah & alas meja kerja</h2>' + playmat + tokens, 'Playmat, keping & dadu'); sec(2, 'Playmat', 'k4'); sec(2, 'Keping & dadu', 'k4')
chapter(3)
page('p4', 3, f'<h2><span class="tag">PERSIAPAN</span> Susunan meja untuk 5 pemain</h2><img class="sceneimg" style="margin-bottom:3mm" src="{S}persiapan-meja.jpg"><p class="small">Bagian-bagian papan dan alas meja dijelaskan di Bab 2 (hal. @@k4@@).</p>' + persiapan, 'Persiapan'); sec(3, 'Susunan meja & jatah kartu', 'p4'); sec(3, 'Persiapan awal & awal Triwulan', 'p4')
DEPS = [('DEP-001', 'HRD · SDM', 'Batalkan 1 Kelalaian tertutupmu, atau bebas 1 hukuman etika', 'Intip 1 Kinerja di baris depan lawan', '1 lawan ambil 1 Kelalaian tertutup'),
        ('DEP-002', 'FINANCE · Keuangan', 'Buang 1 Aksi dari tangan → +2 Bonus', 'Diskon 1 Bonus untuk penukaran putaran ini', 'Kunci Bonus 1 lawan selama 1 putaran'),
        ('DEP-003', 'OPERASIONAL · Lapangan', '+2 KPI pribadi, tapi Rep -1', 'Buang 1 Aksi dari tangan → +1 Rep', '+1 KPI saat setor kartu #Operasional'),
        ('DEP-004', 'LEGAL / IT · Sistem', 'Lepas Memo-mu, atau buang 1 Kelalaian ⏳-mu', 'Lepas 1 Memo di meja mana pun', 'Abaikan Aksi lawan putaran ini'),
        ('DEP-005', 'MARKETING / PR · Humas', 'Oper 1 Kelalaian (tertutup / ⏳) ke lawan', 'Maju sekarang (potong antrean)', '+1 KPI kalau rapat Kompak atau Super Kompak'),
        ('DEP-006', 'GENERAL AFFAIRS · Umum', 'Ambil 1 Aksi dari Kartu Terpakai', '+1 slot Depan di Meja Kerja', 'Langsung +1 Bonus & +1 Rep')]
def dep_card(code, name, k, a, m):
    return (f'<div class="bb dep"><img class="fr" src="{T}frame_departemen.jpg"><div class="z hdr">DEPARTEMEN</div><div class="z pil">1×/Q</div>'
            f'<div class="z ttl2" style="top:21%;height:27%;gap:1cqw"><img src="{I}rep.png" style="width:12cqw;height:12cqw"><span style="font-size:6cqw">{name}</span></div>'
            f'<div class="z fx depfx"><div><b>🔴 1–3</b> {k}</div><div><b>🟡 4–7</b> {a}</div><div><b>🟢 8–10</b> {m}</div></div>'
            f'<div class="z ftr">{code}</div></div>')
DEPCARDS = '<div class="depgrid">' + ''.join(dep_card(*d) for d in DEPS) + '</div><p class="small" style="margin:0 0 1mm;color:#8a90a0">Kartu Departemen v0.3.6.1. Teks DEP-001, DEP-004 dan DEP-005 sudah dirapikan dari v3.5.3.</p>'
p17 = rd(17).replace('@@DEPCARDS@@', DEPCARDS)
page('p17', 3, inner(p17), 'Persiapan: Kartu Departemen'); sec(3, 'Bagikan kartu Departemen', 'p17')
chapter(4)
page('gal', 4, gallery, 'Satu putaran dalam gambar'); sec(4, 'Satu putaran dalam gambar', 'gal')
titles4 = {5: 'Alur main · Langkah 0–1', 6: 'Langkah 2 · Maju lapor', 7: 'Langkah 3–4 · Kelalaian & nilai meja', 8: 'Penutup · Bonus · Memo', 9: 'SP, Krisis, Tutup Buku, akhir game'}
for n in range(5, 10):
    h = rd(n); page(f'p{n}', 4, inner(h), re.search(r'v0\.3\.6\.1 — ([^<]*)</span>', h).group(1), re.search(r'<section class="([^"]*)"', h).group(1)); sec(4, titles4[n], f'p{n}')
chapter(5)
for n, t in [(10, 'Contoh satu putaran'), (11, 'Rapat Perdana & kamus'), (12, 'Contekan meja')]:
    h = rd(n); page(f'p{n}', 5, inner(h), re.search(r'v0\.3\.6\.1 — ([^<]*)</span>', h).group(1), re.search(r'<section class="([^"]*)"', h).group(1)); sec(5, t, f'p{n}')
chapter(6)
for n, t in [(13, 'Pilar identitas & target'), (14, 'Tuas desain & alasan aturan'), (15, 'Kartu baru, simulator, belum diuji')]:
    h = rd(n); page(f'p{n}', 6, inner(h), re.search(r'v0\.3\.6\.1 — ([^<]*)</span>', h).group(1), re.search(r'<section class="([^"]*)"', h).group(1)); sec(6, t, f'p{n}')

tpl_cards = ('<h2><span class="tag">TEMPLATE</span> Kartu v0.3.6.1 (65×65 mm)</h2>'
  '<div class="anat" style="gap:6mm">' + bb('kinerja', '', '', '', None, size='lg', nums=[(1, 20, 2), (2, 86, 2), (3, 44, 36), (4, 26, 64), (5, 60, 64), (6, 44, 80), (7, 44, 91)]) +
  '<div class="small"><ol style="padding-left:4mm"><li><b>Pita atas</b>: jenis kartu (mis. KINERJA · EGOIS, AKSI, SITUASI).</li><li><b>Label kanan</b>: tema (📄 ⚙️ 💰 🗣️), jumlah tema, harga, atau kode.</li><li><b>Jendela tengah</b>: ikon jenis kartu dan judul kartu.</li><li><b>Kotak angka kiri</b>: angka utama (KPI, Rep, Kas) atau label (SELA).</li><li><b>Kotak angka kanan</b>: angka kedua. Untuk kartu tanpa angka, kotak kiri dan kanan dipakai satu untuk teks efek.</li><li><b>Baris pengingat</b>: efek pendek, KRISIS/PELUANG, ⚡/⏳.</li><li><b>Pinggir bawah</b>: kode kartu (KIN-001, AKS-010, ...).</li></ol>'
  '<p>Frame hanya gambar kosong. Semua tulisan diketik di atasnya (bukan bagian dari gambar), jadi kartu mudah diubah. File: <b>art/templates/frame_[jenis].jpg</b> dan <b>back_[jenis].jpg</b> di folder proyek.</p></div></div>'
  '<h3 style="margin-top:5mm">Depan kosong, 8 jenis</h3><div class="cardrow" style="justify-content:space-between">' + ''.join(f'<div style="text-align:center;font-size:7pt;font-weight:800"><div class="bb tiny"><img class="fr" src="{T}frame_{k}.jpg"></div>{nm}</div>' for k, ic, nm in KINDS) + '</div>'
  '<h3>Belakang, 8 jenis</h3><div class="cardrow" style="justify-content:space-between">' + ''.join(f'<div class="bb back tiny"><img class="fr" src="{T}back_{k}.jpg"></div>' for k, ic, nm in KINDS) + '</div>')
tpl_pm = ('<h2><span class="tag">TEMPLATE</span> Playmat v0.3.6.1 (kosong)</h2><p class="small">Versi tanpa tulisan untuk dicetak ulang atau diberi label sendiri. Jumlah kotak sudah sesuai aturan v0.3.6.1: Reputasi 0–15, Kas 0–5, Q1–Q4, Situasi, Dek Kelalaian, Target Proyek, 4 Belanja Kas, dadu, 5 Meja Laporan; KPI 0–10, 3 Depan, Slot Kelalaian, 2 Belakang, Memo, Bonus/SP. File: <b>art/templates/playmat-tengah-kosong.png</b> dan <b>playmat-pribadi-kosong.png</b>.</p>'
  '<div style="font-weight:800;font-size:8pt;margin:3mm 0 2mm">🏢 PAPAN MEJA DIREKSI</div>' + pm_center(False) + '<div style="font-weight:800;font-size:8pt;margin:5mm 0 2mm">👔 ALAS MEJA KERJA PRIBADI</div>' + pm_player(False))
page('tc', 7, tpl_cards, 'Template kartu')
h = rd(16); page('p16', 7, inner(h), 'Lampiran', 'page divider')

num = {p['key']: i + 1 for i, p in enumerate(pages)}
OLD = {3: 'p1w', 4: 'p4', 5: 'p5', 7: 'p7', 8: 'p8', 9: 'p9', 12: 'p12'}

def fix_refs(html):
    html = re.sub(r'(\(|lihat )hal\. (\d+)\)', lambda m: f'{m.group(1)}hal. {num[OLD[int(m.group(2))]]})', html)
    return re.sub(r'@@(\w+)@@', lambda m: str(num[m.group(1)]), html)

def cover():
    return f'''<img class="art" src="{S}cover.jpg">
<div class="top"><span class="kick">BUKU PANDUAN · v0.3.6.1</span>
<h1>BOEDAK<br>BERDASI</h1>
<div style="font-weight:800;letter-spacing:2px;font-size:9pt">PERMAINAN KARTU SATIR KANTOR</div>
<p class="sub">Bekerja sama menjaga kantor tetap berdiri, sambil bersaing supaya bukan kamu yang dipecat duluan.</p>
<div class="chips"><span>👥 5 orang (bisa 4–6)</span><span>⏱ ± 35–45 menit (Rapat Perdana ± 30–40)</span><span>🃏 Kartu 65×65 mm + playmat & token</span><span>✏️ Pencipta: Fadli (pedlipop)</span></div></div>
<div class="band"><div style="background:#e0478f"></div><div style="background:#f2b631"></div><div style="background:#2aa198"></div></div>'''

def toc():
    out = ['<h1 style="margin-bottom:2mm">Daftar Isi</h1><p class="small">Buku ini dibagi per bab. Pemain baru cukup membaca Bab 1 sampai 4, lalu pakai Bab 5 sebagai contekan.</p><div class="toc">']
    for n in range(1, 7):
        out.append(f'<div class="ch"><span class="n">BAB {n}</span>{CH[n][0]}<span class="p">{num["ch%d" % n]}</span></div>')
        seen = set()
        for t, k in SECTIONS[n]:
            out.append(f'<div class="it"><span>{t}</span><span class="d"></span><span>{num[k]}</span></div>')
    out.append(f'<div class="ch"><span class="n">LAMPIRAN</span>Template Kartu & Playmat/Dek Kartu<span class="p">{num["tc"]}</span></div>')
    for t, k in [('Template frame kartu v0.3.6.1', 'tc'), ('Playmat & dek kartu v3.5.3', 'p16')]:
        out.append(f'<div class="it"><span>{t}</span><span class="d"></span><span>{num[k]}</span></div>')
    out.append('</div>')
    return ''.join(out)

def chap(n):
    t, d, img = CH[n]
    lst = ''.join(f'<div><span>{s}</span><span>{num[k]}</span></div>' for s, k in SECTIONS[n])
    return f'<div class="band"><div class="no">BAB {n}</div><h1>{t}</h1><p>{d}</p></div><img class="art" src="{S}{img}"><div class="list">{lst}</div>'

body = []
for p in pages:
    k = p['key']
    html = cover() if k == 'cover' else toc() if k == 'toc' else chap(p['ch']) if k.startswith('ch') else p['html']
    html = fix_refs(html)
    left = 'Boedak Berdasi v0.3.6.1' + (f' · Bab {p["ch"]}' if 1 <= p['ch'] <= 6 else ' · Lampiran' if p['ch'] == 7 else '') + (f' — {p["label"]}' if p['label'] else '')
    body.append(f'<!-- {k} -->\n<section class="{p["cls"]}">\n{html}\n<div class="foot"><span>{left}</span><span>Hal. {num[k]}</span></div>\n</section>')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rulebook.html'), 'w', encoding='utf-8').write(
    '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Boedak Berdasi v0.3.6.1 — Buku Panduan (draf 2)</title><link rel="stylesheet" href="style.css"></head><body>\n'
    + '\n'.join(body) + '\n</body></html>')
print(len(pages), 'pages')
