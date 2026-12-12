<p align="center">
  <img src="rulebook-v0361/art/scenes/cover.jpg" alt="Sampul Boedak Berdasi" width="520">
</p>

<h1 align="center">Boedak Berdasi · v0.3.6.1</h1>

<p align="center"><i>Permainan kartu bertahan hidup di dunia kerja: bekerja sama menjaga perusahaan tetap berdiri, sambil bersaing agar tidak ikut terdepak.</i></p>

<p align="center">
  <img src="rulebook-v0361/art/icons/kinerja.png" width="56" title="Kinerja">
  <img src="rulebook-v0361/art/icons/aksi.png" width="56" title="Aksi">
  <img src="rulebook-v0361/art/icons/situasi.png" width="56" title="Situasi">
  <img src="rulebook-v0361/art/icons/kelalaian.png" width="56" title="Kelalaian">
  <img src="rulebook-v0361/art/icons/memo.png" width="56" title="Memo">
  <img src="rulebook-v0361/art/icons/proyek.png" width="56" title="Proyek">
  <img src="rulebook-v0361/art/icons/rep.png" width="56" title="Reputasi">
  <img src="rulebook-v0361/art/icons/kpi.png" width="56" title="KPI">
  <img src="rulebook-v0361/art/icons/kas.png" width="56" title="Kas">
</p>

<p align="center">4–6 pemain · fokus desain 5 pemain · 4 Triwulan (Q1–Q4)</p>

---

## Apa ini?

Kalian adalah para manajer di satu kantor. Setiap putaran kalian menyetor kartu **Kinerja** ke **Meja Laporan**, memakai kartu **Aksi**, dan menghadapi **Situasi** kantor. Kalau laporan meja kompak, **Reputasi** perusahaan naik. Tapi setiap orang juga harus menjaga **KPI** pribadinya, menyembunyikan **Kelalaian**, dan menghindari **SP** supaya tidak dipecat.

Di akhir Q4, perusahaan harus selamat (tidak bangkrut, Reputasi di atas zona Krisis). Lalu dilihat siapa yang **Menang Penuh**, siapa yang dapat **Kontrak Diperpanjang**, dan siapa **Karyawan Terbaik**.

<p align="center">
  <img src="rulebook-v0361/art/scenes/persiapan-meja.jpg" alt="Persiapan meja 5 pemain" width="640">
</p>

### Alur satu putaran

| Langkah | Yang terjadi |
|---|---|
| 0 · Siapkan meja | Isi slot Kinerja di meja pribadi dari tangan |
| 1 · Lempar dadu | Pimpinan melempar D6, bisa membuka Situasi dari pool |
| 2 · Setor laporan | Tiap manajer menaruh 1 Kinerja di Meja Laporan, boleh 1 Aksi |
| 3 · Buka Kelalaian | Kelalaian tersembunyi dibuka dan efeknya berlaku |
| 4 · Nilai meja | Pola laporan (Super Kompak, Kompak, dan lainnya) menentukan Reputasi |

Di akhir tiap Triwulan ada **Tutup Buku**: cek SP, Krisis, dan kas kantor.

<p align="center">
  <img src="rulebook-v0361/art/scenes/contoh-putaran.jpg" alt="Contoh satu putaran" width="480">
</p>

Aturan lengkap ada di buku panduan. README ini hanya gambaran singkat.

---

## Unduh

| File | Keterangan |
|---|---|
| [Buku Panduan v0.3.6.1 (draf 2f)](rulebook-v0361/Boedak%20Berdasi%20v0.3.6.1%20%E2%80%94%20Buku%20Panduan%20%28draf%202f%29.pdf) | Draf terbaru: bab, daftar isi, anatomi komponen, kartu Departemen di Persiapan, guidebook desainer, lampiran playmat dan kartu v3.5 |
| [Buku Panduan v0.3.6.1 (draf 1)](rulebook-v0361/Boedak%20Berdasi%20v0.3.6.1%20%E2%80%94%20Buku%20Panduan%20%28draf%201%29.pdf) | Draf teks pertama, tanpa ilustrasi baru |
| [Buku Panduan v3.5.3](originals-v3.5/Boedak%20Berdasi%20v0.3.5%20%E2%80%94%20Buku%20Panduan.pdf) | Versi sebelumnya (dasar perubahan) |
| [Buku Panduan Bergambar v3.5](originals-v3.5/Boedak%20Berdasi%20v3.5%20%E2%80%94%20Buku%20Panduan%20Bergambar%20%288%20hal%29.pdf) · [Playmat v3.5](originals-v3.5/Boedak%20Berdasi%20v3.5%20%E2%80%94%20Playmat%20A4%20%282%20hal%29.pdf) · [180 Kartu v3.5](originals-v3.5/Boedak%20Berdasi%20v3.5%20%E2%80%94%20Full%20Set%20180%20Kartu%20%2815%20hal%29.pdf) | File asli v3.5 |

Dokumen pendukung:
- [DECISIONS.md](DECISIONS.md): ringkasan keputusan v0.3.6.1 per tahap
- [Daftar perubahan v0.3.6.1](https://claude.ai/artifact/Gxb2UV2Uwx38EqzC9fYAG7) · [Review desain](https://claude.ai/artifact/NBb4aWk4U3DLSa2MUv7hdL) · [Laporan simulasi](https://claude.ai/artifact/HNifCjEdxWAC77ezvTFN52)

---

## Isi repositori

| Folder | Isi |
|---|---|
| [`rulebook-v0361/`](rulebook-v0361/) | Draf buku panduan v0.3.6.1, sumber HTML (`source-html/`, `source-html-d2/` dengan `build.py`) |
| [`rulebook-v0361/art/`](rulebook-v0361/art/) | Ilustrasi (`scenes/`), ikon transparan (`icons/`), template kartu dan playmat (`templates/`), referensi gaya v3.5 (`ref/`), skrip `gen.py` |
| [`simulation/`](simulation/) | Simulator balance Python: `bb_sim.py` (v3.5.3) dan `bb_sim_v0361.py` (aturan baru) |
| [`originals-v3.5/`](originals-v3.5/) | PDF asli v3.5 / v3.5.3 |
| [`docs/memory/`](docs/memory/) | Catatan desain dan keputusan selama pengembangan |
| [`simulator/`](simulator/), [`docs/`](docs/) | Simulator web dan dokumen era v3.1 (README lama: [docs/README_v3.1.md](docs/README_v3.1.md)) |

### Menjalankan simulasi

```bash
cd simulation
PYTHONHASHSEED=0 KASCAP=5 \
  BBFLAGS=pool6,mull,belanja1,fatalC,filler,memoN,bcap5,memo_kompak,krisis_sp,tie_off \
  python3 bb_sim_v0361.py 5 2000 mix
```

`BBFLAGS` dan `KASCAP=5` menyalakan semua aturan v0.3.6.1; tanpa itu simulator memakai aturan v3.5.3. Argumen: jumlah pemain, jumlah game, gaya bot (`mix`, `coop`, `bal`, `self`). Hasil disimpan ke `out_<P>_<gaya>.json`. Hasil terakhir untuk 5 pemain: tim kalah sekitar 50%, sesuai target supaya game tetap menantang.

### Membuat ilustrasi baru

`rulebook-v0361/art/gen.py` memanggil model gambar Gemini (Nano Banana). Kunci API dibaca dari variabel lingkungan `GEMINI_API_KEY`, jangan pernah ditulis ke file.

```bash
export GEMINI_API_KEY=...   # kunci milikmu sendiri
python3 rulebook-v0361/art/gen.py <model> <output> "<prompt>" <aspek> [gambar-referensi...]
```

---

<p align="center">
  <img src="rulebook-v0361/art/icons/pimpinan.png" width="64"><br>
  Desain game oleh <b>pedlipop</b>
</p>
