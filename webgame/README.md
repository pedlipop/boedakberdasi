# Boedak Berdasi v0.3.6.1 — Simulasi Web

Game web untuk Boedak Berdasi v0.3.6.1 (aturan buku draf 2g), plus Card Creator dan Stat Tracker.

## Cara main (tanpa install)
Buka file **`dist/index.html`** langsung di browser (Chrome/Edge/Firefox/Safari), di laptop atau HP. Semua gambar sudah ada di dalam satu file itu, jadi tidak perlu internet atau server.

## Isi
- **Main**: 4–6 pemain. Tiap kursi bisa manusia atau bot (Kooperatif / Seimbang / Egois). Main gantian di satu layar (hotseat) dengan layar blur sebelum giliran tiap manusia. Pimpinan Rapat pertama dan urutan maju bisa dipilih atau diundi dengan dadu. Departemen dipakai sejak game pertama.
- **Card Creator**: buat kartu dengan frame resmi, efek ditulis manual, tambah tag/elemen dan perubahan nilai (KPI, Rep, Kas, Bonus, ...). Simpan, ekspor/impor JSON, unduh PNG.
- **Stat Tracker**: catat game fisik (Rep, Kas, KPI, Bonus, SP), hitung hasil akhir sesuai aturan, dan lihat statistik semua game (web + fisik): Kalah Bersama, Menang Penuh, dipecat, per Departemen, per pemain.
- **Kartu & Aturan**: galeri 180 kartu dan daftar tafsiran aturan (CEK) yang dipakai web ini.

Data disimpan di browser (localStorage). Pakai tombol Ekspor untuk backup.

## Untuk pengembang
```
npm install
npm run dev        # mode pengembangan
npm run build      # membuat dist/index.html (satu file)
npm run sim -- 5 2000   # simulasi semua bot: 5 pemain, 2000 game
```
- `src/engine/engine.js`: mesin aturan (generator: tiap keputusan pemain = permintaan yang dijawab UI atau bot).
- `src/engine/bot.js`: bot, heuristiknya diambil dari `simulation/bb_sim_v0361.py`.
- `src/data/cards.js`: data 180 kartu, dibuat oleh `tools/build_cards.py` dari teks kartu v3.5 + perubahan v0.3.6.1.
- Flag eksperimen untuk simulasi: `FLAGS=lateKrisis npm run sim` (Krisis dicek di titik tertentu seperti simulator Python lama), `FLAGS=urutAny`.
