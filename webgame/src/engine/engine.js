// Boedak Berdasi v0.3.6.1 rules engine.
// The game runs as a generator: every time a player has to decide something the
// generator yields a request ({actor, tag, title, options, ...}) and waits for
// game.answer(value). Bots answer their own requests (see bot.js); the UI shows
// requests for human players. Places where the rulebook is silent are marked
// "CEK" in INTERPRETATIONS (shown in the app) and in comments.
import CARDS from '../data/cards.js';
import { makeRng } from './rng.js';

export const TH = ['Dok', 'Ops', 'Keu', 'Pol'];
export const TH_ICON = { Dok: '📄', Ops: '⚙️', Keu: '💰', Pol: '🗣️' };
export const TH_NAME = { Dok: '#Dokumen', Ops: '#Operasional', Keu: '#Keuangan', Pol: '#Politisi' };
export const MEMO_OF = { Dok: 'REVISI', Ops: 'LEMBUR', Keu: 'BEKU', Pol: 'DIINCER' };
export const MEMO_NAME = { REVISI: '[REVISI]', LEMBUR: '[LEMBUR]', BEKU: '[BEKU BUDGET]', DIINCER: '[DIINCER BOS]' };
export const DIE_NAME = { 1: 'Hari Merah', 2: 'Hari Gajian', 3: 'Hari Biasa', 4: 'Hari Biasa', 5: 'Hari Sibuk', 6: 'Hari Cerah' };
export const DEP_BY_KEY = Object.fromEntries(CARDS.departemen.map((d) => [d.key, d]));
export const ZONE_NAME = { K: 'Kritis 1–3', A: 'Awasi 4–7', M: 'Aman 8–10' };

export const INTERPRETATIONS = [
  'Urutan maju: Pimpinan Rapat memilih siapa maju berikutnya, atau undi dengan dadu. Pemegang [DIINCER BOS] wajib pertama, [LEMBUR] wajib terakhir.',
  'Bonus boleh dipakai di giliranmu sendiri (Langkah 2), sebelum atau sesudah menaruh Kinerja.',
  'Aksi "giliranmu sendiri" boleh dibuka sebelum atau sesudah menaruh Kinerja (Rem Darurat hanya sebelum).',
  '"Setelah [Tema]": syaratnya kartu tepat sebelum kartumu di Meja Laporan bertema itu.',
  'Jendela SELA dibuka setelah kartu Kinerja selesai dijalankan (angka, efek, Proyek). Pemain manusia ditanya dulu, lalu bot.',
  'Kelalaian tertutup tidak boleh diintip pemiliknya. Saat membuang Kelalaian tertutup, kamu memilih nomor kartunya saja.',
  'Dek Kinerja dan Aksi dikocok ulang lengkap di setiap awal Triwulan. Aksi yang terpakai masuk tumpukan Kartu Terpakai (dipakai GA Kritis).',
  'Mulligan: semua Kinerja dibuang, ambil kartu baru sejumlah yang sama.',
  'Sogok Bos "1 banding 3": berhasil kalau dadu 1–2.',
  'Finance Aman "Kunci Bonus 1 lawan selama 1 putaran": lawan tidak bisa memakai Bonus sampai akhir putaran berikutnya.',
  'Proyek Kampanye Nasional: penutup memilih lawan yang ditempel [DIINCER BOS].',
  'Kelalaian Nular "KPI Top": kalau KPI tertinggi seri, pemilik Kelalaian memilih.',
  'Kartu pengisi tidak ikut Proyek dan tidak punya pemilik, jadi tidak memberi hadiah penyumbang.',
  'Memo yang ditempel aktif mulai putaran berikutnya. Stok Memo 6 per jenis (24 kartu).',
];

class GameOver extends Error {}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const cardLabel = (c) => (c ? `${TH_ICON[c.th] || ''} ${c.name}` : '?');

export class Game {
  constructor({ players, seed = Date.now() & 0xffffffff, firstLeader = null, flags = {} }) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.flags = flags;
    this.n = players.length;
    this.ps = players.map((pl, i) => ({
      i, name: pl.name || `Manajer ${i + 1}`, bot: pl.bot || null,
      kpi: 5, sp: 0, b: 1, alive: true, out: null, outQ: null,
      front: [], back: [], hk: [], ha: [], hidden: [], open: [], memo: null,
      abaikan: false, abaikanAksi: false, aksiUsed: false, panikRound: -1, teguranRound: -1,
      dep: null, depQ: 0, extraFront: false, bonusLockUntil: -1, finDiscount: false,
      opsAman: false, mktAman: false, etikaShield: false, lastMatch: true, card: null,
      st: { kel: 0, sela: 0, aksi: 0, kinerja: 0, offtheme: 0, minKpi: 5 },
    }));
    this.rep = 9; this.kas = 1; this.q = 0; this.gr = 0; this.rd = 0;
    this.log = [];
    this.kin_all = CARDS.kinerja; this.aks_all = CARDS.aksi;
    this.sitDeck = this.rng.shuffle([...CARDS.situasi]); this.sitDisc = [];
    this.kelDeck = this.rng.shuffle([...CARDS.kelalaian]); this.kelDisc = [];
    this.pryDeck = this.rng.shuffle([...CARDS.proyek]);
    this.memoSupply = { REVISI: 6, LEMBUR: 6, BEKU: 6, DIINCER: 6 };
    const deps = this.rng.shuffle([...CARDS.departemen]);
    this.ps.forEach((p, i) => { p.dep = deps[i % deps.length].key; });
    this.leader = firstLeader ?? this.rng.int(0, this.n - 1);
    this.over = false; this.result = null; this.pending = null; this.row = []; this.sits = []; this.focus = [];
    this.pool = []; this.poolAll = []; this.proj = null; this.projDone = false; this.belanjaUsed = false;
    this.ev = {}; this.repTrack = [];
    this.gen = this.main();
    this._advance(undefined);
  }

  // ---------------- driver ----------------
  answer(v) {
    if (!this.pending) return;
    this.pending = null;
    this._advance(v);
  }
  _advance(v) {
    let r = this.gen.next(v);
    while (!r.done) {
      const req = r.value;
      if (req && req.options && req.options.length) { this.pending = req; return; }
      r = this.gen.next(undefined);
    }
    this.pending = null;
  }
  *ask(actor, tag, title, options, extra = {}) {
    if (!options.length) return null;
    const v = yield { actor, tag, title, options, private: actor >= 0, ...extra };
    return v;
  }
  isHuman(i) { return i >= 0 && !this.ps[i].bot; }
  get humans() { return this.ps.filter((p) => !p.bot); }

  // ---------------- logging & helpers ----------------
  say(text, kind = '') { this.log.push({ q: this.q, gr: this.gr, text, kind }); }
  bump(k, d = 1) { this.ev[k] = (this.ev[k] || 0) + d; }
  alive() { return this.ps.filter((p) => p.alive); }
  others(p) { return this.alive().filter((o) => o !== p); }
  zone(p) { return p.kpi <= 3 ? 'K' : p.kpi <= 7 ? 'A' : 'M'; }
  slots(p) { return p.panikRound === this.gr ? 1 : 2; }
  activeBack(p) { return p.back.slice(0, this.slots(p)); }
  frontCap(p) { return p.extraFront ? 4 : 3; }
  memoActive(p, m) { return !!p.memo && p.memo.from <= this.gr && (!m || p.memo.type === m); }
  canBonus(p) { return !this.memoActive(p, 'BEKU') && p.bonusLockUntil < this.gr; }
  protectedFrom(target, src) { return target !== src && (target.abaikan || target.abaikanAksi); }
  topOpp(p) {
    const o = this.others(p); if (!o.length) return null;
    const mx = Math.max(...o.map((x) => x.kpi));
    return this.rng.pick(o.filter((x) => x.kpi === mx));
  }

  addRep(d, src = '') {
    if (!d) return;
    const old = this.rep;
    this.rep = clamp(this.rep + d, 0, 15);
    if (this.rep !== old) this.say(`Reputasi ${d > 0 ? '+' : ''}${d} (${src}) → ${this.rep}`, d > 0 ? 'good' : 'bad');
    this.bump('rep_' + src, this.rep - old);
    if (this.rep < 2 && !this.flags.lateKrisis) this.krisis();
  }
  addKas(d, src = '') {
    if (!d) return;
    const old = this.kas;
    this.kas = clamp(this.kas + d, 0, this.flags.kas6 ? 6 : 5);
    if (this.kas !== old) this.say(`Kas ${d > 0 ? '+' : ''}${d} (${src}) → ${this.kas}`, d > 0 ? 'good' : 'bad');
  }
  addB(p, d, src = '') {
    if (!d || !p.alive) return;
    const old = p.b;
    p.b = clamp(p.b + d, 0, 5);
    if (p.b !== old) this.say(`${p.name}: Bonus ${d > 0 ? '+' : ''}${d} (${src}) → ${p.b}`);
  }
  addKpi(p, d, src = '') {
    if (!d || !p.alive || this.over) return;
    p.kpi = Math.min(10, p.kpi + d);
    this.say(`${p.name}: KPI ${d > 0 ? '+' : ''}${d} (${src}) → ${Math.max(0, p.kpi)}`, d > 0 ? 'good' : 'bad');
    if (p.kpi <= 0) {
      p.kpi = 0;
      if (this.q < 4) {
        p.sp += 1;
        if (p.sp >= 3) this.fire(p, 'KPI 0 saat pegang SP2');
        else { p.kpi = 3; this.say(`${p.name} dapat SP${p.sp}! KPI kembali ke 3.`, 'bad'); }
      } else this.fire(p, 'KPI 0 di Q4');
    }
    p.st.minKpi = Math.min(p.st.minKpi, p.kpi);
  }
  fire(p, cause) {
    if (!p.alive) return;
    p.alive = false; p.out = cause; p.outQ = this.q;
    this.say(`💀 ${p.name} DIPECAT (${cause}).`, 'bad');
    this.bump('fired');
    if (p.memo) { this.memoSupply[p.memo.type]++; p.memo = null; }
    this.kelDisc.push(...p.hidden, ...p.open.map((o) => o.c)); p.hidden = []; p.open = [];
    if (!this.alive().length) { this.result = 'all_fired'; this.over = true; throw new GameOver(); }
  }
  giveSp(p, why) {
    p.sp += 1;
    if (p.sp >= 3) this.fire(p, why + ' saat pegang SP2');
    else this.say(`${p.name} dapat SP${p.sp} (${why}).`, 'bad');
  }
  krisis() {
    if (this.over || this.rep >= 2) return;
    if (this.q >= 4 && !(this.flags.q4save && this.kas >= 3 && !this.q4saved)) {
      this.say('🚨 Reputasi di bawah 2 di Q4: BANGKRUT! Semua kalah.', 'bad');
      this.result = 'bangkrut'; this.over = true; throw new GameOver();
    }
    if (this.q >= 4) { this.kas -= 3; this.q4saved = true; this.rep = 4; this.say('Kas 3 dipakai menyelamatkan kantor (eksperimen).'); return; }
    const lim = { 1: 2, 2: 3, 3: 4 }[this.q];
    this.say(`🚨 KRISIS KANTOR (Q${this.q}): pemain KPI ≤ ${lim} dapat SP, Reputasi kembali ke 6.`, 'bad');
    this.bump('krisis');
    for (const p of this.alive()) if (p.kpi <= lim) this.giveSp(p, 'Krisis');
    this.rep = this.flags.reset7 ? 7 : 6;
  }

  drawKel(p, why = '') {
    if (!this.kelDeck.length) { this.kelDeck = this.rng.shuffle(this.kelDisc); this.kelDisc = []; this.say('Dek Kelalaian dikocok ulang dari buangan.'); }
    if (!this.kelDeck.length) return;
    p.hidden.push(this.kelDeck.pop()); p.st.kel++;
    this.say(`${p.name} ambil 1 Kelalaian tertutup${why ? ' (' + why + ')' : ''}.`, 'warn');
  }
  attachMemo(target, type, src) {
    if (!target || !target.alive) return false;
    if (this.memoSupply[type] <= 0) { this.say(`Stok Memo ${MEMO_NAME[type]} habis.`); return false; }
    if (target.memo) this.memoSupply[target.memo.type]++;
    this.memoSupply[type]--;
    target.memo = { type, from: this.gr + 1 };
    this.say(`📌 ${target.name} kena Memo ${MEMO_NAME[type]} (${src}), aktif putaran depan.`, 'warn');
    return true;
  }
  dropMemo(p, why = '') {
    if (!p.memo) return;
    this.memoSupply[p.memo.type]++;
    this.say(`${p.name} lepas Memo ${MEMO_NAME[p.memo.type]}${why ? ' (' + why + ')' : ''}.`);
    p.memo = null;
  }
  drawKin() {
    if (!this.kinDeck.length) { this.kinDeck = this.rng.shuffle(this.kinDisc); this.kinDisc = []; }
    return this.kinDeck.pop();
  }
  drawAks() {
    if (!this.aksDeck.length) { this.aksDeck = this.rng.shuffle(this.aksDisc.filter((c) => !this.aksUsedPile.includes(c))); this.aksDisc = []; }
    return this.aksDeck.pop();
  }

  // ---------------- game flow ----------------
  *main() {
    try {
      this.say(`Game dimulai: ${this.n} pemain. Departemen: ${this.ps.map((p) => p.name + ' = ' + DEP_BY_KEY[p.dep].name).join(', ')}.`);
      const lastQ = this.flags.quarters || 4;
      for (let q = 1; q <= lastQ; q++) {
        this.q = q;
        yield* this.startQuarter();
        for (let rd = 0; rd < this.n; rd++) {
          this.rd = rd; this.gr++;
          yield* this.round();
        }
        yield* this.tutupBuku();
        this.repTrack.push(this.rep);
      }
      this.finish();
    } catch (e) {
      if (!(e instanceof GameOver)) throw e;
      this.finish();
    }
  }

  *startQuarter() {
    const q = this.q;
    this.say(`═══ Awal Triwulan Q${q} ═══`, 'head');
    this.belanjaUsed = false; this.belanjaBought = null; this.projDone = false;
    this.proj = this.pryDeck.pop() || null;
    if (this.proj) this.say(`Target Proyek: ${this.proj.name} (${this.proj.seq.map((t) => TH_ICON[t]).join(' → ')}).`);
    this.poolAll = [];
    for (let i = 0; i < 6; i++) {
      if (!this.sitDeck.length) { this.sitDeck = this.rng.shuffle(this.sitDisc); this.sitDisc = []; }
      this.poolAll.push(this.sitDeck.pop());
    }
    this.sitDisc.push(...this.poolAll);
    this.pool = this.rng.shuffle([...this.poolAll]);
    this.say(`6 Situasi Triwulan ini: ${this.poolAll.map((s) => s.name).join(', ')}.`);
    this.kinDeck = this.rng.shuffle([...this.kin_all]); this.kinDisc = [];
    this.aksDeck = this.rng.shuffle([...this.aks_all]); this.aksDisc = []; this.aksUsedPile = [];
    const na = q === 4 ? 3 : 4;
    for (const p of this.alive()) {
      p.front = []; p.back = []; p.extraFront = false;
      p.hk = Array.from({ length: this.n }, () => this.drawKin());
      p.ha = Array.from({ length: na }, () => this.drawAks());
    }
    for (const p of this.alive()) {
      // Mulligan Kinerja (whole hand, max 1x/Q) and Aksi swap (all or exactly 2)
      const m = yield* this.ask(p.i, 'mulligan', 'Mulligan Kinerja? (tukar semua Kinerja, maks. 1× per Triwulan)', [
        { v: false, label: 'Simpan kartu' }, { v: true, label: 'Mulligan: tukar semua Kinerja' }], { show: 'hand' });
      if (m) {
        const k = p.hk.length; this.kinDisc.push(...p.hk);
        p.hk = Array.from({ length: k }, () => this.drawKin());
        this.say(`${p.name} melakukan mulligan Kinerja.`); this.bump('mulligan');
      }
      const s = yield* this.ask(p.i, 'aksiSwap', 'Tukar Aksi? (semua, atau tepat 2)', [
        { v: 'none', label: 'Tidak tukar' }, { v: 'all', label: 'Tukar semua Aksi' }, { v: 'two', label: 'Tukar tepat 2 Aksi' }], { show: 'hand' });
      if (s === 'all') {
        const k = p.ha.length; this.aksDisc.push(...p.ha);
        p.ha = Array.from({ length: k }, () => this.drawAks());
        this.say(`${p.name} menukar semua Aksi.`);
      } else if (s === 'two' && p.ha.length >= 2) {
        const pick = yield* this.ask(p.i, 'aksiSwapPick', 'Pilih tepat 2 Aksi untuk ditukar', p.ha.map((c) => ({ v: c.id, label: cardLabel(c), card: c })), { multi: [2, 2] });
        const ids = Array.isArray(pick) ? pick : [];
        for (const id of ids) {
          const idx = p.ha.findIndex((c) => c.id === id);
          if (idx >= 0) { this.aksDisc.push(p.ha[idx]); p.ha[idx] = this.drawAks(); }
        }
        this.say(`${p.name} menukar 2 Aksi.`);
      }
      // Langkah 0: choose 3 front Kinerja + 2 back Aksi
      const fk = yield* this.ask(p.i, 'setupFront', 'Langkah 0: pilih 3 Kinerja untuk Baris Depan', p.hk.map((c) => ({ v: c.id, label: cardLabel(c), card: c })), { multi: [Math.min(3, p.hk.length), Math.min(3, p.hk.length)] });
      this.moveTo(p, 'hk', 'front', fk);
      const fa = yield* this.ask(p.i, 'setupBack', 'Langkah 0: pilih 2 Aksi untuk Baris Belakang', p.ha.map((c) => ({ v: c.id, label: cardLabel(c), card: c })), { multi: [Math.min(2, p.ha.length), Math.min(2, p.ha.length)] });
      this.moveTo(p, 'ha', 'back', fa);
    }
  }
  moveTo(p, from, to, ids) {
    for (const id of ids || []) {
      const idx = p[from].findIndex((c) => c.id === id);
      if (idx >= 0) p[to].push(p[from].splice(idx, 1)[0]);
    }
  }

  *round() {
    const L = this.ps[this.leader].alive ? this.ps[this.leader] : (this.nextLeader(), this.ps[this.leader]);
    this.curLeader = L;
    for (const p of this.alive()) {
      p.abaikan = false; p.abaikanAksi = false; p.aksiUsed = false; p.card = null;
      p.finDiscount = false; p.opsAman = false; p.mktAman = false; p.rewardPending = null; p.revealed = 0;
    }
    this.row = []; this.projThisRound = false; this.clearHidden = false; this.lastPresenter = null;
    this.say(`── Q${this.q} putaran ${this.rd + 1}/${this.n} · Pimpinan Rapat: ${L.name} ──`, 'head');
    // ---- Langkah 1: dice
    let d;
    for (;;) {
      yield* this.ask(L.i, 'roll', `${L.name}, lempar dadu (Langkah 1)`, [{ v: 'roll', label: '🎲 Lempar dadu' }], { private: false });
      d = this.rng.d6();
      this.lastDie = d;
      this.say(`🎲 Dadu: ${d} = ${DIE_NAME[d]}.`, 'head');
      if (d !== 2) break;
      for (const p of this.alive()) {
        let g = p.kpi >= 8 ? 2 : 1;
        if (p.sp) g -= 1;
        this.addB(p, g, 'Hari Gajian');
      }
    }
    this.cerah = d === 6;
    let ns = 1;
    if (d === 1) {
      for (const p of this.alive()) this.addKpi(p, -1, 'Hari Merah');
      this.addRep(-1, 'Hari Merah'); ns = 2;
    } else if (d === 5) ns = 2;
    this.sits = [];
    for (let i = 0; i < ns; i++) {
      if (!this.pool.length) { this.pool = this.rng.shuffle([...this.poolAll]); this.say('6 Situasi dikocok ulang.'); }
      this.sits.push(this.pool.pop());
    }
    this.focus = [...new Set(this.sits.flatMap((s) => s.th))];
    for (const s of this.sits) this.applySit(s);
    this.say(`🎯 Tema Fokus: ${this.focus.map((t) => TH_ICON[t] + ' ' + TH_NAME[t]).join(', ')}.`, 'head');
    // ---- Langkah 2
    yield* this.presentPhase();
    if (this.sits.some((s) => s.e.last_kpi) && this.lastPresenter) this.sitKpi(this.lastPresenter, -1, 'Rapat Maraton: maju terakhir');
    // filler for fired players
    const nAlive = this.alive().length;
    for (let i = nAlive; i < this.n; i++) {
      const c = this.drawKin();
      this.row.push({ c, p: null, filler: true });
      this.say(`Kartu pengisi: ${cardLabel(c)} (tema saja).`);
    }
    // ---- Langkah 3
    yield* this.reveal();
    if (this.flags.lateKrisis) this.krisis();
    // ---- Langkah 4
    this.scoreRow();
    if (this.flags.lateKrisis) this.krisis();
    // ---- Penutup
    yield* this.belanja();
    if (this.flags.lateKrisis) this.krisis();
    if (this.q === 4) yield* this.q4Lowest();
    for (const p of this.alive()) {
      const keep = [];
      for (const o of p.open) { if (o.exp <= this.gr) this.kelDisc.push(o.c); else keep.push(o); }
      p.open = keep;
    }
    for (const p of this.alive()) yield* this.refill(p);
    this.nextLeader();
  }
  nextLeader() {
    for (let i = 1; i <= this.n; i++) {
      const j = (this.leader + i) % this.n;
      if (this.ps[j].alive) { this.leader = j; return; }
    }
  }
  sitKpi(p, d, src) {
    if (d < 0 && this.cerah) { this.say(`${p.name} kebal -KPI Situasi (Hari Cerah).`); return; }
    this.addKpi(p, d, src);
  }
  applySit(s) {
    const e = s.e; const al = this.alive();
    this.say(`⚠️ Situasi: ${s.name} (${s.krisis ? 'KRISIS' : 'PELUANG'}) — ${s.text}`, s.krisis ? 'bad' : 'good');
    const dice = (arr) => { const p = this.rng.pick(arr); this.say(`Undi nomor kursi: kena ${p.name}.`); return p; };
    if (e.all_kpi) for (const p of al) this.sitKpi(p, e.all_kpi, s.name);
    if (e.rand_kpi) this.sitKpi(dice(this.alive()), e.rand_kpi, s.name);
    if (e.low17_kpi) for (const p of this.alive().filter((p) => p.kpi >= 1 && p.kpi <= 7)) this.sitKpi(p, e.low17_kpi, s.name);
    if (e.top_kpi) { const a = this.alive(); const mx = Math.max(...a.map((p) => p.kpi)); this.sitKpi(dice(a.filter((p) => p.kpi === mx)), e.top_kpi, s.name); }
    if (e.low_kpi) { const a = this.alive(); const mn = Math.min(...a.map((p) => p.kpi)); this.sitKpi(dice(a.filter((p) => p.kpi === mn)), e.low_kpi, s.name); }
    if (e.rand_kel) this.drawKel(dice(this.alive()), s.name);
    if (e.all_b) for (const p of this.alive()) this.addB(p, e.all_b, s.name);
    if (e.rep) this.addRep(e.rep, s.name);
    if (e.kas) this.addKas(e.kas, s.name);
    if (s.krisis && this.q >= 3) {
      if (!this.flags.q34noRep) this.addRep(-1, 'tekanan Q3–Q4');
      this.sitKpi(dice(this.alive()), -1, 'tekanan Q3–Q4');
    }
  }

  // ---- Langkah 2: who presents next
  orderCandidates(left) {
    const din = left.filter((p) => this.memoActive(p, 'DIINCER'));
    if (din.length) return din;
    let c = left.filter((p) => !this.memoActive(p, 'LEMBUR'));
    if (!c.length) c = left;
    if (!this.row.length) { const nt = c.filter((p) => p.teguranRound !== this.gr); if (nt.length) c = nt; }
    return c;
  }
  canCut(p, left) {
    if (this.memoActive(p, 'LEMBUR')) return false;
    if (left.some((o) => o !== p && this.memoActive(o, 'DIINCER'))) return false;
    if (!this.row.length && p.teguranRound === this.gr) return false;
    return true;
  }
  cutSources(p) {
    const out = [];
    if (!p.aksiUsed) for (const a of this.activeBack(p)) if (a.timing === 'CUT') out.push({ v: 'aksi:' + a.id, label: `Buka Aksi ${a.name}`, card: a });
    if (p.dep === 'MKT' && p.depQ !== this.q && this.zone(p) === 'A') out.push({ v: 'dep', label: 'Departemen Marketing (Awasi): maju sekarang' });
    return out;
  }
  *presentPhase() {
    let left = [...this.alive()];
    while (left.length) {
      left = left.filter((p) => p.alive);
      if (!left.length) break;
      let nxt = null;
      if (this.nextChosen && left.includes(this.nextChosen)) { nxt = this.nextChosen; this.nextChosen = null; }
      // bots may cut the queue (Potong Antrean / Marketing Awasi)
      if (!nxt) for (const p of left) {
        if (!p.bot || !this.canCut(p, left)) continue;
        const src = this.cutSources(p);
        if (!src.length) continue;
        const v = yield* this.ask(p.i, 'cut', 'Potong antrean?', [{ v: null, label: 'Tidak' }, ...src]);
        if (v) { this.useCut(p, v); nxt = p; break; }
      }
      if (!nxt) {
        const cand = this.orderCandidates(left);
        const L = this.curLeader;
        const actor = L.alive && !L.bot ? L.i : (this.humans.some((h) => left.includes(h)) ? -1 : L.i);
        const opts = [{ v: 'dice', label: '🎲 Undi dengan dadu' }, ...cand.map((p) => ({ v: 'p:' + p.i, label: `${p.name} maju` }))];
        for (const h of left) if (!h.bot && this.canCut(h, left) && !cand.every((c) => c === h)) opts.push({ v: 'cut:' + h.i, label: `✋ ${h.name}: Potong Antrean`, cut: true });
        if (cand.length === 1 && !opts.some((o) => o.cut)) nxt = cand[0];
        else {
          const v = yield* this.ask(actor, 'order', `Langkah 2: siapa maju ke kotak #${this.row.length + 1}? ${actor >= 0 ? '(' + this.ps[actor].name + ' memilih)' : ''}`, opts, { private: false, cand: cand.map((p) => p.i) });
          if (v === 'dice' || v == null) { nxt = this.rng.pick(cand); this.say(`Undi dadu: ${nxt.name} maju.`); }
          else if (v.startsWith('p:')) nxt = this.ps[+v.slice(2)];
          else if (v.startsWith('cut:')) {
            const h = this.ps[+v.slice(4)];
            const src = this.cutSources(h);
            const s = yield* this.ask(h.i, 'cutPick', 'Potong antrean pakai apa?', [{ v: null, label: 'Batal (tidak jadi)' }, ...src]);
            if (s) { this.useCut(h, s); nxt = h; } else continue;
          }
        }
      }
      left = left.filter((p) => p !== nxt);
      this.leftAfter = left;
      yield* this.turn(nxt);
      this.lastPresenter = nxt;
    }
  }
  useCut(p, src) {
    if (src === 'dep') { p.depQ = this.q; this.say(`✋ ${p.name} memakai Departemen Marketing: maju sekarang!`); this.bump('dep_MKT_A'); }
    else { const id = src.slice(5); const a = p.back.find((c) => c.id === id); this.spendAksi(p, a); this.say(`✋ ${p.name} membuka ${a.name}: potong antrean!`); }
  }
  spendAksi(p, a) {
    p.back = p.back.filter((c) => c !== a); p.aksiUsed = true; this.aksUsedPile.push(a); p.st.aksi++;
    this.bump('aks_' + a.id);
  }

  // ---- a player's turn
  turnOptions(p, phase) {
    const o = [];
    if (phase === 'pre') for (const c of p.front) o.push({ v: 'place:' + c.id, label: `Taruh ${cardLabel(c)}`, card: c, group: 'Kinerja', match: this.focus.includes(c.th) });
    if (!p.aksiUsed) {
      for (const a of this.activeBack(p)) {
        if (a.timing === 'SELA' || a.timing === 'CUT') continue;
        if (a.timing === 'PRE' && phase !== 'pre') continue;
        if (a.timing === 'URUT' && this.prevTheme(p, phase) !== a.th) continue;
        if (a.eff === 'pay_discard_any' && (p.b < 1 || !this.canBonus(p))) continue;
        o.push({ v: 'aksi:' + a.id, label: `Buka Aksi: ${a.name}`, sub: a.text, card: a, group: 'Aksi' });
      }
    }
    if (this.canBonus(p)) {
      const disc = p.finDiscount ? 1 : 0;
      if (p.b >= 1 - disc && (p.front.length + p.back.length + p.hk.length + p.ha.length)) o.push({ v: 'b:swap', label: `Bonus: tukar 1 kartu (${Math.max(0, 1 - disc)} Bonus)`, group: 'Bonus' });
      if (p.b >= 3 - disc) o.push({ v: 'b:peek', label: `Bonus: intip 3 pilih 1 (${3 - disc} Bonus)`, group: 'Bonus' });
      if (p.b >= 5 && !this.flags.noSogokBos) o.push({ v: 'b:sogok', label: 'Bonus: Sogok Bos (5 Bonus, undian 1:3)', group: 'Bonus' });
      if (p.b >= 1 && this.others(p).length) o.push({ v: 'b:teman', label: 'Bonus: Sogok Teman (beri Bonus)', group: 'Bonus' });
    }
    if (p.depQ !== this.q) {
      const z = this.zone(p); const ok = this.depUsable(p, z);
      if (ok) o.push({ v: 'dep', label: `Departemen ${DEP_BY_KEY[p.dep].name} (${ZONE_NAME[z]}): ${DEP_BY_KEY[p.dep][z]}`, group: 'Departemen' });
    }
    if (phase === 'post') o.push({ v: 'done', label: '✅ Selesai giliran', group: 'Selesai' });
    return o;
  }
  prevTheme(p, phase) {
    const real = this.row;
    if (phase === 'pre') return real.length ? real[real.length - 1].c.th : null;
    const idx = real.findIndex((r) => r.p === p && !r.filler);
    return idx > 0 ? real[idx - 1].c.th : null;
  }
  depUsable(p, z) {
    const d = p.dep;
    if (d === 'MKT' && z === 'A') return false; // used from the order picker
    if (d === 'HRD' && z === 'K') return true;
    if ((d === 'FIN' && z === 'K') || (d === 'OPS' && z === 'A')) return p.ha.length > 0;
    if (d === 'LEGAL' && z === 'K') return !!p.memo || p.open.length > 0;
    if (d === 'LEGAL' && z === 'A') return this.alive().some((x) => x.memo);
    if (d === 'MKT' && z === 'K') return (p.hidden.length + p.open.length) > 0 && this.others(p).length > 0;
    if (d === 'GA' && z === 'K') return this.aksUsedPile.length > 0;
    if (d === 'GA' && z === 'A') return !p.extraFront;
    return true;
  }
  *turn(p) {
    this.say(`▶ ${p.name} maju ke kotak #${this.row.length + 1}.`, 'head');
    let phase = 'pre';
    let guard = 0;
    while (p.alive && guard++ < 40) {
      const opts = this.turnOptions(p, phase);
      if (phase === 'pre' && !p.front.length) { this.say(`${p.name} tidak punya Kinerja di meja.`); phase = 'post'; continue; }
      const v = yield* this.ask(p.i, 'turn', phase === 'pre' ? `${p.name}: giliranmu. Taruh 1 Kinerja (boleh pakai Aksi/Bonus/Departemen dulu).` : `${p.name}: Kinerja sudah ditaruh. Mau buka Aksi/Departemen lagi?`, opts, { phase, show: 'hand' });
      if (v == null || v === 'done') break;
      if (v.startsWith('place:')) {
        const c = p.front.find((x) => x.id === v.slice(6));
        p.front = p.front.filter((x) => x !== c);
        yield* this.place(p, c);
        phase = 'post';
      } else if (v.startsWith('aksi:')) {
        const a = p.back.find((x) => x.id === v.slice(5));
        this.spendAksi(p, a);
        this.say(`${p.name} membuka Aksi ${a.name} (${a.label}).`);
        yield* this.doAksi(p, a, phase);
      } else if (v.startsWith('b:')) yield* this.useBonus(p, v.slice(2));
      else if (v === 'dep') yield* this.useDep(p);
    }
  }

  *place(p, c) {
    this.row.push({ c, p, filler: false }); p.card = c; p.st.kinerja++;
    const match = this.focus.includes(c.th); p.lastMatch = match;
    this.say(`${p.name} menaruh ${cardLabel(c)} (${c.kpi >= 0 ? '+' : ''}${c.kpi} KPI, ${c.rep >= 0 ? '+' : ''}${c.rep} Rep) — ${match ? '✔ cocok tema' : '✘ beda tema'}.`, match ? 'good' : 'warn');
    this.addKpi(p, c.kpi, 'Kinerja');
    this.addRep(c.rep, 'Kinerja ' + p.name);
    this.addKas(c.kas, 'Kinerja');
    this.addB(p, c.bon, 'Kinerja');
    if (!p.alive) return;
    if (!match) { this.drawKel(p, 'beda tema'); p.st.offtheme++; this.bump('offtheme'); }
    else if (this.dblTheme(c.th)) this.addB(p, 1, 'tema Situasi dobel/tunggal');
    if (p.opsAman && c.th === 'Ops') { this.addKpi(p, 1, 'Operasional Aman'); p.opsAman = false; }
    if (c.eff === 'abaikan') { p.abaikan = true; this.say(`${p.name}: Abaikan Aksi & Kelalaian putaran ini.`); }
    if (c.eff === 'discard') yield* this.discardOwn(p, 'efek Kinerja');
    if (c.eff === 'memo') {
      const t = yield* this.pickOpp(p, 'memoTarget', `Tempel ${MEMO_NAME[MEMO_OF[c.th]]} ke siapa?`, true);
      if (t) this.attachMemo(t, MEMO_OF[c.th], 'Kinerja ' + p.name);
    }
    // Memo checks at placement
    if (this.memoActive(p, 'REVISI')) {
      if (match) { this.dropMemo(p, 'REVISI berhasil'); p.rewardPending = { kind: 'kpi', card: c }; }
      else { this.drawKel(p, 'REVISI gagal, Memo tetap'); this.bump('memo_fail'); }
    }
    if (this.memoActive(p, 'LEMBUR')) {
      this.dropMemo(p, 'LEMBUR dicek');
      if (match) p.rewardPending = { kind: 'brep', card: c };
      else { this.addKpi(p, -1, 'LEMBUR gagal'); this.bump('memo_fail'); }
    }
    // Target Proyek
    if (this.proj && !this.projDone) {
      const real = this.row.filter((r) => !r.filler);
      const last3 = real.slice(-3);
      if (last3.length === 3 && last3.every((r, i) => r.c.th === this.proj.seq[i])) yield* this.completeProject(p, last3.map((r) => r.p));
    }
    if (this.flags.urutAny) this.urutAny(p, c); // experiment only: simulator-style "Setelah [Tema]"
    // SELA window (one interrupt max)
    yield* this.selaWindow(p);
  }
  urutAny(p, c) {
    for (const o of [p, ...this.others(p)]) {
      if (o.aksiUsed || !o.alive || !o.bot) continue;
      const a = this.activeBack(o).find((x) => (x.timing === 'URUT' || x.timing === 'URUTM') && x.th === c.th && !(x.eff === 'steal_prev' && (o === p || o.bot === 'coop' || p.abaikan)));
      if (!a) continue;
      this.spendAksi(o, a);
      if (a.eff === 'kpi_b') { this.addKpi(o, 1, a.name); this.addB(o, 1, a.name); }
      else if (a.eff === 'kpi_rep') { this.addKpi(o, 1, a.name); this.addRep(1, a.name); }
      else if (a.eff === 'kas_b') { this.addKas(1, a.name); this.addB(o, 1, a.name); }
      else if (a.eff === 'steal_prev') { this.addKpi(p, -1, a.name); this.addKpi(o, 1, a.name); }
      else if (a.eff === 'rep_memo') { this.addRep(1, a.name); const t = this.topOpp(o); if (t && !t.abaikan) this.attachMemo(t, MEMO_OF[a.th], a.name); }
      return;
    }
  }
  dblTheme(th) {
    if (this.sits.length === 1) return this.sits[0].th.length === 1 && this.sits[0].th[0] === th;
    return this.sits.every((s) => s.th.includes(th));
  }
  *completeProject(p, contrib) {
    const rw = this.proj.rw;
    this.projDone = true; this.projThisRound = true; this.bump('proj');
    this.say(`⚡ TARGET PROYEK CAIR: ${this.proj.name}! Penutup: ${p.name}.`, 'good');
    this.addKas(rw.kas || 0, 'Proyek'); this.addRep(rw.rep || 0, 'Proyek');
    if (rw.closer_kpi) this.addKpi(p, rw.closer_kpi, 'Proyek');
    if (rw.closer_b) this.addB(p, rw.closer_b, 'Proyek');
    for (const x of contrib) {
      if (!x || !x.alive) continue;
      if (rw.contrib_b) this.addB(x, 1, 'Proyek');
      if (rw.contrib_kpi) this.addKpi(x, 1, 'Proyek');
      if (rw.contrib_drop_memo) this.dropMemo(x, 'Proyek');
    }
    if (rw.clear_hidden) { this.clearHidden = true; this.say('Semua Kelalaian tertutup putaran ini akan dibuang.'); }
    if (rw.closer_discard) yield* this.discardOwn(p, 'Proyek');
    if (rw.closer_memo) {
      const t = yield* this.pickOpp(p, 'memoTarget', `Proyek: tempel ${MEMO_NAME[rw.closer_memo]} ke siapa?`, true);
      if (t) this.attachMemo(t, rw.closer_memo, 'Proyek');
    }
  }
  *selaWindow(p) {
    if (!p.alive || this.flags.noSela) return;
    if (p.abaikan || p.abaikanAksi) return;
    const humans = this.others(p).filter((o) => !o.bot && !o.aksiUsed);
    let done = false;
    if (humans.length) {
      for (;;) {
        const opts = [{ v: null, label: 'Lanjut (tidak ada yang menyela)' }, ...humans.map((h) => ({ v: h.i, label: `🙋 ${h.name}: "Maaf, Pak!"` }))];
        const v = yield* this.ask(-1, 'selaWindow', `Jendela SELA: ada yang mau menyela ${p.name}?`, opts, { private: false });
        if (v == null) break;
        const h = this.ps[v];
        const sl = this.activeBack(h).filter((a) => a.timing === 'SELA');
        const s = yield* this.ask(h.i, 'selaPick', `${h.name}: buka SELA ke ${p.name}?`, [{ v: null, label: 'Batal' }, ...sl.map((a) => ({ v: a.id, label: `${a.name}: ${a.text}`, card: a }))]);
        if (s) { yield* this.doSela(h, p, h.back.find((a) => a.id === s)); done = true; break; }
        humans.splice(humans.indexOf(h), 1);
        if (!humans.length) break;
      }
    }
    if (done) return;
    for (const o of this.others(p)) {
      if (!o.bot || o.aksiUsed) continue;
      const sl = this.activeBack(o).filter((a) => a.timing === 'SELA');
      if (!sl.length) continue;
      const s = yield* this.ask(o.i, 'selaBot', 'SELA?', [{ v: null, label: 'Tidak' }, ...sl.map((a) => ({ v: a.id, label: a.name, card: a }))], { target: p.i });
      if (s) { yield* this.doSela(o, p, o.back.find((a) => a.id === s)); return; }
    }
  }
  *doSela(o, p, a) {
    this.spendAksi(o, a); o.st.sela++;
    this.say(`🙋 "Maaf, Pak!" ${o.name} menyela ${p.name} dengan ${a.name}.`, 'warn');
    this.addKpi(p, -1, 'SELA ' + o.name);
    if (a.eff === 'sela_kpi_b') this.addB(p, -1, 'SELA');
    if (a.eff === 'sela_steal') this.addKpi(o, 1, 'SELA');
  }

  // ---- generic pickers
  *pickOpp(p, tag, title, respectAbaikan, filter = null) {
    let c = this.others(p);
    if (filter) c = c.filter(filter);
    if (!c.length) return null;
    const opts = c.map((o) => ({ v: o.i, label: o.name + (respectAbaikan && this.protectedFrom(o, p) ? ' (Abaikan Aksi — tidak berpengaruh)' : ''), disabled: respectAbaikan && this.protectedFrom(o, p) }));
    if (opts.every((o) => o.disabled)) { this.say('Semua lawan sedang Abaikan Aksi.'); return null; }
    const v = yield* this.ask(p.i, tag, title, opts);
    return v == null ? null : this.ps[v];
  }
  kelOptions(p, inclHidden = true, inclOpen = true) {
    const o = [];
    if (inclHidden) p.hidden.forEach((k, i) => o.push({ v: 'h:' + i, label: `Kelalaian tertutup #${i + 1}` }));
    if (inclOpen) p.open.forEach((k, i) => o.push({ v: 'o:' + i, label: `⏳ ${k.c.name} (terbuka)`, card: k.c }));
    return o;
  }
  takeKel(p, v) {
    if (v.startsWith('h:')) return p.hidden.splice(+v.slice(2), 1)[0];
    return p.open.splice(+v.slice(2), 1)[0].c;
  }
  *discardOwn(p, why) {
    const opts = this.kelOptions(p);
    if (!opts.length) return false;
    const v = opts.length === 1 ? opts[0].v : yield* this.ask(p.i, 'discardKel', `Buang 1 Kelalaian (${why})`, opts);
    if (v == null) return false;
    const k = this.takeKel(p, v); this.kelDisc.push(k); this.bump('kel_discarded');
    this.say(`${p.name} membuang 1 Kelalaian (${why}).`, 'good');
    return true;
  }
  *pickCard(p, title, zones, tag = 'pickCard') {
    const o = [];
    for (const z of zones) for (const c of p[z]) o.push({ v: z + ':' + c.id, label: `${{ front: 'Depan', back: 'Belakang', hk: 'Tangan', ha: 'Tangan' }[z]}: ${cardLabel(c)}`, card: c });
    if (!o.length) return null;
    const v = yield* this.ask(p.i, tag, title, o);
    if (!v) return null;
    const [z, id] = v.split(':');
    return { z, idx: p[z].findIndex((c) => c.id === id) };
  }

  // ---- Bonus
  *useBonus(p, kind) {
    const disc = p.finDiscount ? 1 : 0;
    if (kind === 'swap' || kind === 'peek') {
      const cost = Math.max(0, (kind === 'swap' ? 1 : 3) - disc);
      const pc = yield* this.pickCard(p, kind === 'swap' ? 'Buang 1 kartu, ambil 1 kartu baru sejenis' : 'Buang 1 kartu, lalu intip 3 kartu sejenis', ['front', 'back', 'hk', 'ha'], 'bonusCard');
      if (!pc) return;
      p.b -= cost; if (disc) p.finDiscount = false;
      const old = p[pc.z][pc.idx]; const kin = pc.z === 'front' || pc.z === 'hk';
      (kin ? this.kinDisc : this.aksDisc).push(old);
      if (kind === 'swap') {
        p[pc.z][pc.idx] = kin ? this.drawKin() : this.drawAks();
        this.say(`${p.name} pakai ${cost} Bonus: tukar 1 kartu.`); this.bump('bonus_swap');
      } else {
        const look = [0, 1, 2].map(() => (kin ? this.drawKin() : this.drawAks())).filter(Boolean);
        const v = yield* this.ask(p.i, 'peekPick', 'Pilih 1 kartu, sisanya ke bawah dek', look.map((c) => ({ v: c.id, label: cardLabel(c), card: c })));
        const best = look.find((c) => c.id === v) || look[0];
        const rest = look.filter((c) => c !== best);
        if (kin) this.kinDeck.unshift(...rest); else this.aksDeck.unshift(...rest);
        p[pc.z][pc.idx] = best;
        this.say(`${p.name} pakai ${cost} Bonus: intip 3 pilih 1.`); this.bump('bonus_peek');
      }
    } else if (kind === 'sogok') {
      p.b -= 5; this.bump('sogok_try');
      const d = this.rng.d6();
      if (d <= 2) { p.kpi = Math.max(p.kpi, 8); this.say(`💸 ${p.name} Sogok Bos (dadu ${d}): BERHASIL! KPI jadi ${p.kpi}.`, 'good'); this.bump('sogok_win'); }
      else { this.say(`💸 ${p.name} Sogok Bos (dadu ${d}): GAGAL! Semua Bonus hangus, ambil 2 Kelalaian.`, 'bad'); p.b = 0; this.drawKel(p, 'Sogok gagal'); this.drawKel(p, 'Sogok gagal'); }
    } else if (kind === 'teman') {
      const t = yield* this.pickOpp(p, 'giftTarget', 'Beri Bonus ke siapa?', false);
      if (!t) return;
      const n = yield* this.ask(p.i, 'giftAmount', `Berapa Bonus untuk ${t.name}?`, Array.from({ length: p.b }, (_, i) => ({ v: i + 1, label: `${i + 1} Bonus` })));
      if (!n) return;
      p.b -= n; this.say(`🤝 ${p.name} memberi ${n} Bonus ke ${t.name}.`); this.addB(t, n, 'Sogok Teman');
    }
  }

  // ---- Aksi effects
  *doAksi(p, a, phase) {
    const prev = this.prevTheme(p, phase) === a.th;
    switch (a.eff) {
      case 'serang_top': {
        const o = this.others(p); if (!o.length) break;
        const mx = Math.max(...o.map((x) => x.kpi));
        const t = yield* this.pickOpp(p, 'attackTop', 'Audit Mendadak: pilih lawan ber-KPI tertinggi', true, (x) => x.kpi === mx);
        if (t) this.addKpi(t, -1, a.name);
        this.addB(p, 1, a.name); break;
      }
      case 'jaga_discard': yield* this.discardOwn(p, a.name); break;
      case 'jaga_discard_any': {
        const who = [p, ...this.others(p)].filter((x) => x.hidden.length + x.open.length);
        if (!who.length) break;
        const v = yield* this.ask(p.i, 'friendKel', 'Pemadam Cepat: buang Kelalaian milik siapa?', who.map((x) => ({ v: x.i, label: x === p ? 'Milikku' : x.name })));
        if (v != null) yield* this.discardOther(p, this.ps[v], a.name);
        break;
      }
      case 'jaga_abaikan': p.abaikan = true; this.say(`${p.name}: Abaikan Aksi & Kelalaian putaran ini.`); break;
      case 'trik_swap2_b': yield* this.tableSwap(p, 2, ['Kinerja', 'Aksi']); this.addB(p, 1, a.name); break;
      case 'trik_swap1_b': yield* this.tableSwap(p, 1, ['Kinerja']); this.addB(p, 1, a.name); break;
      case 'rep_memo': {
        this.addRep(1, a.name);
        if (prev) { const t = yield* this.pickOpp(p, 'memoTarget', `Tempel ${MEMO_NAME[MEMO_OF[a.th]]} ke siapa?`, true); if (t) this.attachMemo(t, MEMO_OF[a.th], a.name); }
        break;
      }
      case 'memo': { const t = yield* this.pickOpp(p, 'memoTarget', `Tempel ${MEMO_NAME[MEMO_OF[a.th]]} ke siapa?`, true); if (t) this.attachMemo(t, MEMO_OF[a.th], a.name); break; }
      case 'kpi_b': this.addKpi(p, 1, a.name); this.addB(p, 1, a.name); break;
      case 'kpi_rep': this.addKpi(p, 1, a.name); this.addRep(1, a.name); break;
      case 'kas_b': this.addKas(1, a.name); this.addB(p, 1, a.name); break;
      case 'kas_peek': {
        this.addKas(1, a.name);
        yield* this.peekFront(p, a.name); break;
      }
      case 'serang_replace': {
        const t = yield* this.pickOpp(p, 'attack', 'Lempar Beban: pilih lawan', true, (x) => x.front.length > 0);
        if (t) { const i = this.rng.int(0, t.front.length - 1); this.kinDisc.push(t.front[i]); t.front[i] = this.drawKin(); this.say(`${t.name} mengganti acak 1 Kinerja Depan dari tumpukan.`); }
        break;
      }
      case 'jaga_memo_or_kel_b': {
        const opts = [];
        if (p.memo && (p.memo.type === 'LEMBUR' || p.memo.type === 'REVISI')) opts.push({ v: 'memo', label: `Lepas ${MEMO_NAME[p.memo.type]}` });
        if (p.hidden.length + p.open.length) opts.push({ v: 'kel', label: 'Buang 1 Kelalaian' });
        if (opts.length) { const v = opts.length === 1 ? opts[0].v : yield* this.ask(p.i, 'choice', a.name, opts); if (v === 'memo') this.dropMemo(p, a.name); else if (v === 'kel') yield* this.discardOwn(p, a.name); }
        this.addB(p, 1, a.name); break;
      }
      case 'kpi1': this.addKpi(p, 1, a.name); break;
      case 'kpi1_next': {
        this.addKpi(p, 1, a.name);
        const left = (this.leftAfter || []).filter((x) => x.alive);
        if (left.length) {
          const v = yield* this.ask(p.i, 'chooseNext', 'Lobi Panggung: tentukan siapa maju berikutnya', left.map((x) => ({ v: x.i, label: x.name })));
          if (v != null) { this.nextChosen = this.ps[v]; this.say(`${p.name} menentukan ${this.ps[v].name} maju berikutnya.`); }
        }
        break;
      }
      case 'steal_b': {
        const o = this.others(p).filter((x) => x.b > 0);
        if (!o.length) break;
        const mx = Math.max(...o.map((x) => x.b));
        const t = yield* this.pickOpp(p, 'attack', 'Audit Bon: curi 1 Bonus dari pemilik Bonus terbanyak', true, (x) => x.b === mx);
        if (t) { t.b -= 1; this.addB(p, 1, a.name); this.say(`${p.name} mencuri 1 Bonus dari ${t.name}.`); }
        break;
      }
      case 'pay_discard_any': {
        const who = [p, ...this.others(p)].filter((x) => x.hidden.length + x.open.length);
        if (!who.length || p.b < 1) break;
        const v = yield* this.ask(p.i, 'friendKel', 'Dana Taktis (bayar 1 Bonus): buang Kelalaian milik siapa?', [{ v: null, label: 'Batal' }, ...who.map((x) => ({ v: x.i, label: x === p ? 'Milikku' : x.name }))]);
        if (v != null) { p.b -= 1; this.say(`${p.name} membayar 1 Bonus.`); yield* this.discardOther(p, this.ps[v], a.name); }
        break;
      }
      case 'rep2': this.addRep(this.rep <= 5 ? 3 : 2, a.name); break;
      case 'b2': if (this.canBonus(p)) this.addB(p, 2, a.name); else this.say('Cair Insentif gagal ([BEKU BUDGET]).'); break;
      case 'give_kel': { const t = yield* this.pickOpp(p, 'attack', 'Bisik Direksi: siapa yang ambil 1 Kelalaian?', true); if (t) this.drawKel(t, a.name); break; }
      case 'pass_kel': {
        const opts = this.kelOptions(p); if (!opts.length) break;
        const v = opts.length === 1 ? opts[0].v : yield* this.ask(p.i, 'discardKel', 'Alihkan Isu: oper Kelalaian yang mana?', opts);
        const t = yield* this.pickOpp(p, 'attack', 'Oper ke lawan siapa?', true);
        if (t && v) yield* this.passKel(p, t, v, a.name);
        break;
      }
      case 'drop_memo_b': this.dropMemo(p, a.name); this.addB(p, 1, a.name); break;
      case 'steal_prev': {
        const idx = this.row.findIndex((r) => r.p === p);
        const prevP = phase === 'pre' ? this.row[this.row.length - 1]?.p : this.row[idx - 1]?.p;
        if (prevP && prevP.alive && !this.protectedFrom(prevP, p)) { this.addKpi(prevP, -1, a.name); this.addKpi(p, 1, a.name); }
        break;
      }
      default: break;
    }
  }
  *passKel(p, t, v, why) {
    const isHidden = v.startsWith('h:');
    if (isHidden) { t.hidden.push(p.hidden.splice(+v.slice(2), 1)[0]); }
    else { t.open.push(p.open.splice(+v.slice(2), 1)[0]); }
    this.say(`${p.name} mengoper 1 Kelalaian ke ${t.name} (${why}).`, 'warn');
  }
  *discardOther(p, t, why) {
    const opts = this.kelOptions(t);
    if (!opts.length) return;
    const v = opts.length === 1 ? opts[0].v : yield* this.ask(p.i, 'discardKel', `Buang Kelalaian ${t.name} yang mana?`, opts);
    if (!v) return;
    this.kelDisc.push(this.takeKel(t, v)); this.bump('kel_discarded');
    this.say(`${p.name} membuang 1 Kelalaian milik ${t === p ? 'sendiri' : t.name} (${why}).`, 'good');
  }
  *peekFront(p, why) {
    const t = yield* this.pickOpp(p, 'peekTarget', `${why}: intip kartu lawan siapa?`, false, (x) => x.front.length > 0);
    if (!t) return;
    const c = this.rng.pick(t.front);
    yield* this.ask(p.i, 'info', `Kamu mengintip 1 Kinerja Depan ${t.name}: ${cardLabel(c)}`, [{ v: 'ok', label: 'Oke' }], { cards: [c] });
    this.say(`${p.name} mengintip 1 kartu ${t.name}.`);
  }
  *tableSwap(p, max, kinds) {
    for (let k = 0; k < max; k++) {
      const zones = []; if (kinds.includes('Kinerja') && p.hk.length) zones.push('front'); if (kinds.includes('Aksi') && p.ha.length) zones.push('back');
      if (!zones.length) return;
      const o = [{ v: null, label: 'Selesai menukar' }];
      for (const z of zones) for (const c of p[z]) o.push({ v: z + ':' + c.id, label: `${z === 'front' ? 'Depan' : 'Belakang'}: ${cardLabel(c)}`, card: c });
      const v = yield* this.ask(p.i, 'swapTable', `Tukar kartu meja dengan tangan (${k + 1}/${max})`, o);
      if (!v) return;
      const [z, id] = v.split(':'); const hz = z === 'front' ? 'hk' : 'ha';
      const w = yield* this.ask(p.i, 'swapHand', 'Ganti dengan kartu tangan yang mana?', p[hz].map((c) => ({ v: c.id, label: cardLabel(c), card: c })));
      const i1 = p[z].findIndex((c) => c.id === id), i2 = p[hz].findIndex((c) => c.id === w);
      if (i1 < 0 || i2 < 0) return;
      [p[z][i1], p[hz][i2]] = [p[hz][i2], p[z][i1]];
      this.say(`${p.name} menukar 1 kartu meja dengan tangan.`);
    }
  }

  // ---- Departemen
  *useDep(p) {
    const z = this.zone(p); const d = p.dep;
    p.depQ = this.q; this.bump(`dep_${d}_${z}`);
    this.say(`🏢 ${p.name} memakai Departemen ${DEP_BY_KEY[d].name} (${ZONE_NAME[z]}): ${DEP_BY_KEY[d][z]}.`);
    const k = d + z;
    if (k === 'HRDK') {
      const opts = [];
      if (p.hidden.length) opts.push({ v: 'kel', label: 'Batalkan 1 Kelalaian tertutupku' });
      opts.push({ v: 'etika', label: 'Simpan: bebas 1 hukuman etika' });
      const v = opts.length === 1 ? opts[0].v : yield* this.ask(p.i, 'choice', 'HRD Kritis', opts);
      if (v === 'kel') { const w = yield* this.ask(p.i, 'discardKel', 'Batalkan yang mana?', this.kelOptions(p, true, false)); if (w) { this.kelDisc.push(this.takeKel(p, w)); this.say(`${p.name} membatalkan 1 Kelalaian tertutup.`, 'good'); } }
      else { p.etikaShield = true; this.say(`${p.name} bebas 1 hukuman etika.`); }
    } else if (k === 'HRDA') yield* this.peekFront(p, 'HRD');
    else if (k === 'HRDM') { const t = yield* this.pickOpp(p, 'attack', 'HRD Aman: lawan mana yang ambil 1 Kelalaian?', true); if (t) this.drawKel(t, 'HRD'); }
    else if (k === 'FINK' || k === 'OPSA') {
      const v = yield* this.ask(p.i, 'discardAksiHand', 'Buang 1 Aksi dari tangan', p.ha.map((c) => ({ v: c.id, label: cardLabel(c), card: c })));
      const i = p.ha.findIndex((c) => c.id === v); if (i < 0) return;
      this.aksDisc.push(p.ha.splice(i, 1)[0]);
      if (k === 'FINK') this.addB(p, 2, 'Finance'); else this.addRep(1, 'Operasional');
    } else if (k === 'FINA') { p.finDiscount = true; this.say(`${p.name}: diskon 1 Bonus untuk penukaran putaran ini.`); }
    else if (k === 'FINM') { const t = yield* this.pickOpp(p, 'attack', 'Finance Aman: kunci Bonus siapa?', true); if (t) { t.bonusLockUntil = this.gr + 1; this.say(`Bonus ${t.name} dikunci sampai akhir putaran depan.`, 'warn'); } }
    else if (k === 'OPSK') { this.addKpi(p, 2, 'Operasional'); this.addRep(-1, 'Operasional'); }
    else if (k === 'OPSM') { if (p.card && p.card.th === 'Ops') this.addKpi(p, 1, 'Operasional Aman'); else p.opsAman = true; }
    else if (k === 'LEGALK') {
      const opts = []; if (p.memo) opts.push({ v: 'memo', label: 'Lepas Memo-ku' }); p.open.forEach((o, i) => opts.push({ v: 'o:' + i, label: `Buang ⏳ ${o.c.name}`, card: o.c }));
      const v = opts.length === 1 ? opts[0].v : yield* this.ask(p.i, 'choice', 'Legal Kritis', opts);
      if (v === 'memo') this.dropMemo(p, 'Legal'); else if (v) { this.kelDisc.push(this.takeKel(p, v)); this.say(`${p.name} membuang 1 Kelalaian ⏳.`, 'good'); }
    } else if (k === 'LEGALA') {
      const w = this.alive().filter((x) => x.memo);
      const v = yield* this.ask(p.i, 'legalMemo', 'Lepas Memo siapa?', w.map((x) => ({ v: x.i, label: `${x.name}: ${MEMO_NAME[x.memo.type]}` })));
      if (v != null) this.dropMemo(this.ps[v], 'Legal');
    } else if (k === 'LEGALM') { p.abaikanAksi = true; this.say(`${p.name}: Abaikan Aksi lawan putaran ini.`); }
    else if (k === 'MKTK') {
      const v = yield* this.ask(p.i, 'discardKel', 'Oper Kelalaian yang mana?', this.kelOptions(p));
      const t = yield* this.pickOpp(p, 'attack', 'Oper ke siapa?', true);
      if (v && t) yield* this.passKel(p, t, v, 'Marketing');
    } else if (k === 'MKTM') { p.mktAman = true; this.say(`${p.name}: +1 KPI kalau rapat Kompak/Super Kompak.`); }
    else if (k === 'GAK') {
      const v = yield* this.ask(p.i, 'gaPick', 'Ambil 1 Aksi dari Kartu Terpakai', this.aksUsedPile.map((c) => ({ v: c.id, label: cardLabel(c), card: c })));
      const i = this.aksUsedPile.findIndex((c) => c.id === v); if (i >= 0) { p.ha.push(this.aksUsedPile.splice(i, 1)[0]); this.say(`${p.name} mengambil 1 Aksi dari Kartu Terpakai.`); }
    } else if (k === 'GAA') { p.extraFront = true; this.say(`${p.name}: +1 slot Depan sampai Tutup Buku.`); yield* this.refill(p); }
    else if (k === 'GAM') { this.addB(p, 1, 'General Affairs'); this.addRep(1, 'General Affairs'); }
  }

  // ---- Langkah 3
  *reveal() {
    const al = this.alive().sort((a, b) => (this.memoActive(b, 'DIINCER') ? 1 : 0) - (this.memoActive(a, 'DIINCER') ? 1 : 0));
    if (al.some((p) => p.hidden.length)) this.say('── Langkah 3: buka Kelalaian ──', 'head');
    for (const p of al) {
      if (!p.alive) continue;
      if ((this.clearHidden || p.abaikan) && p.hidden.length) {
        this.say(`${p.name} membuang ${p.hidden.length} Kelalaian tertutup tanpa dibuka.`, 'good');
        this.kelDisc.push(...p.hidden); p.hidden = []; this.bump('kel_ignored');
      }
      const hs = p.hidden; p.hidden = []; p.revealed = hs.length;
      for (const k of hs) {
        if (!p.alive) { this.kelDisc.push(k); continue; }
        this.say(`🔓 ${p.name} membuka ${k.cat}: ${k.name} — ${k.text}`, 'bad');
        this.bump('kel_' + k.cat);
        this.addKpi(p, k.kpi, k.name);
        this.addKas(k.kas, k.name);
        if (k.b) this.addB(p, k.b, k.name);
        if (k.cat === 'FATAL' && this.kas >= 2) {
          const yes = yield* this.vote('fatal', `Fatal ${k.name}: bayar 2 Kas untuk membatalkan -2 Rep?`);
          if (yes) { this.kas -= 2; this.say('Meja setuju: bayar 2 Kas, -2 Rep batal.', 'good'); this.bump('fatal_saved'); }
          else this.addRep(k.rep, k.name);
        } else this.addRep(k.rep, k.name);
        if (k.cat === 'NULAR') yield* this.nular(p, k);
        if (k.memo && p.alive) this.attachMemo(p, k.memo, k.name);
        if (k.special === 'teguran') p.teguranRound = this.gr + 1;
        if (k.special === 'panik') p.panikRound = this.gr + 1;
        if (k.ling && p.alive) p.open.push({ c: k, exp: this.gr + 1 });
        else this.kelDisc.push(k);
      }
    }
    for (const p of this.alive()) {
      if (this.memoActive(p, 'BEKU')) {
        this.dropMemo(p, 'BEKU dicek');
        if (p.revealed === 0) p.rewardPending = { kind: 'brep', card: p.card };
        else { this.addB(p, -1, 'BEKU gagal'); this.bump('memo_fail'); }
      } else if (this.memoActive(p, 'DIINCER')) {
        this.dropMemo(p, 'DIINCER dicek');
        if (p.card && this.focus.includes(p.card.th) && p.revealed === 0) p.rewardPending = { kind: 'kpi', card: p.card };
        else { this.addKpi(p, -1, 'DIINCER gagal'); this.bump('memo_fail'); }
      }
    }
  }
  *nular(p, k) {
    let tgt = null;
    if (k.special === 'tunjuk') tgt = yield* this.pickOpp(p, 'nularTarget', `${k.name}: pilih 1 manajer yang ikut -1 KPI`, false);
    else if (k.special === 'terakhir') tgt = this.lastPresenter;
    else if (k.special === 'top') {
      const a = this.alive(); const mx = Math.max(...a.map((x) => x.kpi)); const c = a.filter((x) => x.kpi === mx);
      if (c.length > 1 && !c.includes(p)) { const v = yield* this.ask(p.i, 'nularTarget', 'KPI tertinggi seri, pilih siapa', c.map((x) => ({ v: x.i, label: x.name }))); tgt = this.ps[v]; }
      else tgt = c.includes(p) ? p : c[0];
    } else tgt = this.curLeader;
    if (!tgt || tgt === p || !tgt.alive) {
      if (tgt === p) this.say(`Target Nular adalah ${p.name} sendiri, dialihkan.`);
      tgt = yield* this.pickOpp(p, 'nularTarget', `${k.name}: alihkan ke manajer pilihanmu`, false);
    }
    if (tgt) this.addKpi(tgt, -1, 'Nular dari ' + p.name);
  }
  *vote(tag, title, proposer = null) {
    let yes = 0, no = 0;
    const al = this.alive();
    for (const p of al) {
      const v = yield* this.ask(p.i, 'vote', `${p.name}: ${title}`, [{ v: true, label: '👍 Setuju' }, { v: false, label: '👎 Tolak' }], { private: false, voteTag: tag });
      if (v) yes++; else no++;
    }
    let pass = yes > no;
    if (yes === no) {
      const L = this.curLeader;
      pass = yield* this.ask(L.i, 'vote', `Voting seri ${yes}–${no}. ${L.name} (Pimpinan Rapat) memutuskan: ${title}`, [{ v: true, label: '👍 Setuju' }, { v: false, label: '👎 Tolak' }], { private: false, voteTag: tag, tiebreak: true });
    }
    this.say(`🗳️ Voting: ${yes} setuju, ${no} menolak → ${pass ? 'LOLOS' : 'DITOLAK'}.`);
    return !!pass;
  }

  // ---- Langkah 4
  pattern() {
    const cnt = {};
    for (const r of this.row) cnt[r.c.th] = (cnt[r.c.th] || 0) + 1;
    const ent = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    if (!ent.length) return { res: 'buntu', t: null };
    const [t, mx] = ent[0];
    const [sup, kom] = this.n >= 6 ? [5, 4] : [4, 3];
    if (mx >= sup) return { res: 'super', t };
    if (mx >= kom) return { res: 'kompak', t };
    if (ent.filter(([, v]) => v >= 2).length >= 2) return { res: 'pair', t: null };
    return { res: 'buntu', t: null };
  }
  scoreRow() {
    const { res, t } = this.pattern();
    this.lastPattern = { res, t };
    this.bump('pat_' + res);
    const names = { super: '🔥 SUPER KOMPAK', kompak: '⭐ KOMPAK', pair: '🤝 2 PASANG (aman)', buntu: '❌ RAPAT BUNTU' };
    this.say(`── Langkah 4: ${names[res]}${t ? ' ' + TH_ICON[t] : ''} ──`, res === 'buntu' ? 'bad' : 'head');
    for (const p of this.alive()) {
      if (!p.rewardPending) continue;
      const rp = p.rewardPending; p.rewardPending = null;
      if ((res === 'kompak' || res === 'super') && rp.card && rp.card.th === t) {
        this.say(`${p.name}: hadiah Memo ✔ (kartunya ikut pola).`, 'good');
        if (rp.kind === 'kpi') this.addKpi(p, 1, 'Memo ✔'); else { this.addB(p, 1, 'Memo ✔'); this.addRep(1, 'Memo ✔'); }
      } else this.say(`${p.name}: Memo berhasil tapi kartunya tidak ikut pola, tanpa hadiah.`);
    }
    if (res === 'super') {
      this.addRep(2, 'Super Kompak'); this.addKas(1, 'Super Kompak');
      for (const r of this.row) if (r.p && r.p.alive && r.c.th === t) { this.addKpi(r.p, 1, 'Super Kompak'); this.addB(r.p, 1, 'Super Kompak'); }
    } else if (res === 'kompak') {
      this.addRep(this.flags.kompak2q4 && this.q === 4 ? 2 : 1, 'Kompak');
      for (const r of this.row) if (r.p && r.p.alive && r.c.th === t && this.focus.includes(t)) this.addKpi(r.p, 1, 'Kompak');
    } else if (res === 'buntu') {
      if (this.projThisRound) this.say('Rapat Buntu batal karena Target Proyek selesai putaran ini.', 'good');
      else { this.addRep(-2, 'Rapat Buntu'); this.addKas(-1, 'Rapat Buntu'); }
    }
    for (const p of this.alive()) if (p.mktAman && (res === 'kompak' || res === 'super')) this.addKpi(p, 1, 'Marketing Aman');
  }

  // ---- Penutup
  belanjaOptions() { return CARDS.belanja.filter((b) => b.cost <= this.kas); }
  *belanja() {
    if (this.belanjaUsed || this.flags.noBelanja) return;
    const cards = this.belanjaOptions();
    if (!cards.length) return;
    let prop = null, card = null;
    const hum = this.alive().filter((p) => !p.bot);
    if (hum.length) {
      const opts = [{ v: null, label: 'Tidak ada usulan Belanja' }];
      for (const h of hum) for (const c of cards) opts.push({ v: h.i + ':' + c.id, label: `${h.name} usul ${c.name} (${c.cost} Kas)`, sub: c.text });
      const v = yield* this.ask(-1, 'belanjaPropose', `Penutup: ada usulan Belanja Kas? (Kas ${this.kas}, maks. 1 per Triwulan)`, opts, { private: false });
      if (v) { const [i, id] = v.split(':'); prop = this.ps[+i]; card = cards.find((c) => c.id === id); }
    }
    if (!prop) {
      const bots = [this.curLeader, ...this.alive()].filter((p, i, a) => p.alive && p.bot && a.indexOf(p) === i);
      for (const b of bots) {
        const v = yield* this.ask(b.i, 'belanjaBot', 'Usul Belanja?', [{ v: null, label: 'Tidak' }, ...cards.map((c) => ({ v: c.id, label: c.name, card: c }))]);
        if (v) { prop = b; card = cards.find((c) => c.id === v); break; }
      }
    }
    if (!prop) return;
    this.say(`💰 ${prop.name} mengusulkan Belanja ${card.name} (${card.cost} Kas).`);
    const ok = yield* this.vote('belanja:' + card.id, `Setuju Belanja ${card.name} (${card.cost} Kas)?`, prop);
    if (!ok) return;
    this.kas -= card.cost; this.belanjaUsed = true; this.belanjaBought = card.id; this.bump('buy_' + card.cost);
    this.say(`💰 Belanja ${card.name}: Kas -${card.cost} → ${this.kas}.`, 'good');
    if (card.cost === 5) this.addRep(this.flags.darurat4 ? 4 : 3, card.name);
    else if (card.cost === 4) { for (const p of this.alive()) this.addKpi(p, 1, card.name); this.addRep(1, card.name); }
    else if (card.cost === 3) {
      this.addRep(1, card.name);
      const cand = this.alive().filter((p) => p.memo || p.open.length);
      let tg = cand;
      if (cand.length > 3) { const v = yield* this.ask(prop.i, 'humasPick', 'Pilih maks. 3 pemain yang dibersihkan', cand.map((p) => ({ v: p.i, label: p.name })), { multi: [1, 3] }); tg = (v || []).map((i) => this.ps[i]); }
      for (const p of tg) { this.dropMemo(p, card.name); this.kelDisc.push(...p.open.map((o) => o.c)); if (p.open.length) this.say(`${p.name}: Kelalaian ⏳ dicabut.`, 'good'); p.open = []; }
    } else if (card.cost === 2) {
      const v = yield* this.ask(prop.i, 'thrMode', 'Bagi THR: pilih efek', [{ v: 'b', label: 'Semua +1 Bonus' }, { v: 'k', label: 'Pilih 2 pemain +1 KPI' }]);
      if (v === 'k') {
        const w = yield* this.ask(prop.i, 'thrPick', 'Pilih 2 pemain +1 KPI', this.alive().map((p) => ({ v: p.i, label: `${p.name} (KPI ${p.kpi})` })), { multi: [Math.min(2, this.alive().length), Math.min(2, this.alive().length)] });
        for (const i of w || []) this.addKpi(this.ps[i], 1, card.name);
      } else for (const p of this.alive()) this.addB(p, 1, card.name);
    }
  }
  *q4Lowest() {
    const al = this.alive(); if (!al.length) return;
    const k = Math.min(this.n === 4 ? 1 : 2, al.length);
    const sorted = [...al].sort((a, b) => a.kpi - b.kpi);
    const cut = sorted[k - 1].kpi;
    const chosen = sorted.filter((p) => p.kpi < cut);
    let need = k - chosen.length;
    let tied = sorted.filter((p) => p.kpi === cut);
    const L = this.curLeader;
    const leaderPick = function* (g, pool, n) {
      const v = yield* g.ask(L.i, 'q4tie', `KPI terendah seri: ${L.name} memilih ${n} pemain yang kena -1 KPI`, pool.map((p) => ({ v: p.i, label: `${p.name} (KPI ${p.kpi})` })), { multi: [n, n], private: false });
      return (v || []).map((i) => g.ps[i]);
    };
    if (tied.length <= need) chosen.push(...tied);
    else {
      const off = tied.filter((p) => !p.lastMatch);
      if (off.length >= need) chosen.push(...(off.length === need ? off : yield* leaderPick(this, off, need)));
      else {
        chosen.push(...off); need -= off.length; tied = tied.filter((p) => p.lastMatch);
        chosen.push(...(yield* leaderPick(this, tied, need)));
      }
    }
    this.say(`Q4: ${chosen.length} pemain KPI terendah -1 KPI.`);
    for (const p of chosen) this.addKpi(p, -1, 'Q4 KPI terendah');
  }
  *refill(p) {
    if (!p.alive) return;
    while (p.front.length < this.frontCap(p) && p.hk.length) {
      let id = p.hk[0].id;
      if (p.hk.length > 1) id = yield* this.ask(p.i, 'refillFront', `Isi slot Depan (${p.front.length + 1}/${this.frontCap(p)}) dari tangan`, p.hk.map((c) => ({ v: c.id, label: cardLabel(c), card: c })), { show: 'hand' });
      this.moveTo(p, 'hk', 'front', [id]);
    }
    while (p.back.length < 2 && p.ha.length) {
      let id = p.ha[0].id;
      if (p.ha.length > 1) id = yield* this.ask(p.i, 'refillBack', 'Isi slot Belakang dari tangan', p.ha.map((c) => ({ v: c.id, label: cardLabel(c), card: c })), { show: 'hand' });
      this.moveTo(p, 'ha', 'back', [id]);
    }
  }

  // ---- Tutup Buku
  *tutupBuku() {
    this.say(`═══ Tutup Buku Q${this.q} ═══`, 'head');
    for (const p of this.alive()) { p.back = []; p.ha = []; p.front = []; p.hk = []; p.extraFront = false; }
    this.addRep(this.q <= 2 ? -2 : (this.flags.tutup3 ? -3 : -4), 'Target kantor');
    if (this.flags.lateKrisis) this.krisis();
    if (this.q <= 3) {
      for (const p of this.alive()) if (p.kpi >= 8 && p.sp > 0) { p.sp--; this.say(`${p.name}: Pemutihan, SP berkurang 1.`, 'good'); }
      if (this.q === 3) for (const p of this.alive()) if (p.sp >= 2) this.fire(p, 'masih SP2 di akhir Q3');
    }
    for (const p of this.alive()) { this.kelDisc.push(...p.open.map((o) => o.c)); p.open = []; }
    yield* [];
  }

  // ---- end
  finish() {
    if (this.finished) return;
    this.finished = true; this.over = true;
    if (!this.result) {
      const div = Math.floor(this.kas / 4);
      if (div) { this.rep = clamp(this.rep + div, 0, 15); this.say(`Dividen: ${div} Rep (Kas ${this.kas}).`); }
      if (this.rep <= 3) this.result = this.rep < 2 ? 'bangkrut' : 'krisis_end';
      else {
        if (this.rep < 13) for (const p of this.alive()) if (p.kpi <= 3) { p.alive = false; p.out = 'Evaluasi akhir (KPI ≤ 3)'; p.outQ = 4; this.say(`💀 ${p.name} dipecat di Evaluasi akhir.`, 'bad'); }
        this.result = 'ok';
      }
    }
    const teamLoss = this.result !== 'ok';
    for (const p of this.ps) {
      if (teamLoss || !p.alive) p.outcome = 'lose';
      else if (p.kpi >= 8 && this.rep >= 10) p.outcome = 'full';
      else p.outcome = 'kontrak';
    }
    const full = this.ps.filter((p) => p.outcome === 'full');
    if (full.length) {
      const best = [...full].sort((a, b) => b.kpi - a.kpi || b.b - a.b)[0];
      full.filter((p) => p.kpi === best.kpi && p.b === best.b).forEach((p) => { p.best = true; });
    }
    const resName = { ok: 'Kantor selamat', bangkrut: 'BANGKRUT (Kalah Bersama)', krisis_end: 'Reputasi 0–3 di akhir Q4 (Kalah Bersama)', all_fired: 'Semua manajer dipecat (Kalah Bersama)' };
    this.say(`🏁 GAME SELESAI: ${resName[this.result]}. Reputasi akhir ${this.rep}.`, 'head');
    for (const p of this.ps) this.say(`${p.name}: ${{ full: '🏆 Menang Penuh', kontrak: '📝 Kontrak Diperpanjang', lose: '💀 Kalah' }[p.outcome]}${p.best ? ' · 👑 Karyawan Terbaik' : ''} (KPI ${p.kpi})`);
  }

  // ---- outside-the-flow actions
  etika(i) {
    const p = this.ps[i]; if (!p.alive || this.over) return;
    if (p.etikaShield) { p.etikaShield = false; this.say(`${p.name} lupa etika, tapi bebas hukuman (HRD).`); return; }
    if (p.b > 0) { p.b--; this.say(`🙇 ${p.name} lupa etika: -1 Bonus.`, 'warn'); }
    else this.drawKel(p, 'lupa etika');
  }
  summary() {
    return {
      v: '0.3.6.1', seed: this.seed, n: this.n, result: this.result, rep: this.rep, kas: this.kas, repTrack: this.repTrack, ev: this.ev,
      players: this.ps.map((p) => ({ name: p.name, bot: p.bot, dep: p.dep, kpi: p.kpi, sp: p.sp, b: p.b, outcome: p.outcome, best: !!p.best, out: p.out, outQ: p.outQ, st: p.st })),
    };
  }
}
