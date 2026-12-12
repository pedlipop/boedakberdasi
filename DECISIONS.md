# Boedak Berdasi v0.3.6.1 — Ringkasan Keputusan

Versi ini merapikan v3.5.3 (yang dulu disebut v0.3.5) lewat 8 tahap perbaikan. Fokus desain dan balance: **5 pemain**, target **tim kalah sekitar 50%** supaya tetap menantang. Prinsip: tidak ada aturan baru tanpa persetujuan desainer.

Dokumen lengkap:
- Daftar perubahan v0.3.6.1: https://claude.ai/artifact/Gxb2UV2Uwx38EqzC9fYAG7
- Review desain v3.5.3: https://claude.ai/artifact/NBb4aWk4U3DLSa2MUv7hdL
- Laporan simulasi balance: https://claude.ai/artifact/HNifCjEdxWAC77ezvTFN52

Catatan detail per tahap ada di [docs/memory/roadmap-decisions.md](docs/memory/roadmap-decisions.md).

## Keputusan per tahap

1. **Identitas & persiapan** — versi resmi v0.3.6.1; playmat mengikuti buku + kartu; istilah jadi "Abaikan Aksi & Kelalaian". Belanja Kas: hanya 1 pembelian per Triwulan, siapa saja boleh usul, mayoritas meja memutuskan (seri = Pimpinan, 1 usulan per putaran).
2. **Dadu & Situasi** — pool 6 Situasi per Triwulan; mulligan Kinerja (seluruh tangan, maks 1x/Triwulan); Aksi: ambil 4 di awal Triwulan, tukar semua atau tepat 2 hanya di awal Triwulan. SIT-020 Rapat Maraton: presenter terakhir -1 KPI.
3. **Setor Kinerja & Aksi** — tidak ada ambil Kinerja di tengah Triwulan (5P: 5 kartu = 3 meja + 2 tangan); label Aksi ikut buku ("Setelah [Tema]", "Potong Antrean"); jendela SELA = setelah lawan menaruh Kinerja. Combo Abaikan + beda tema tetap legal. AKS-021 Dana Taktis: bayar 1 Bonus, buang 1 Kelalaian milik siapa saja.
4. **Buka Kelalaian** — Fatal: meja boleh voting bayar 2 Kas untuk batalkan -2 Rep; Nular ke diri sendiri dialihkan ke manajer pilihan; tumpukan buangan Kelalaian dikocok ulang; Kelalaian ⏳ dibuang saat Tutup Buku.
5. **Nilai Meja Laporan** — Kompak +1 Rep dan kontributor +1 KPI; Bonus hanya dari Super Kompak ("Kinerja Kompak"); slot pemain yang dipecat diisi Kinerja teratas dari dek (filler).
6. **Ekonomi** — Memo dicetak P per jenis; Bonus maks 5; Kas maks 5; hadiah Memo ✔ hanya bila kartumu ikut di tema Kompak/Super Kompak yang dinilai.
7. **Tutup Buku & SP/Krisis** — Krisis memberi SP (bukan langsung dipecat), dicek langsung saat Rep < 2, reset Rep ke 6; SP2 + KPI 0 = dipecat; seri KPI terendah di Q4: laporan beda tema kena -1 dulu, lalu Pimpinan memilih.
8. **Menang/kalah** — Rep 0-3 di akhir Q4 = tim kalah; "Menang Sebagian" jadi **Kontrak Diperpanjang**; Menang Solo jadi **Karyawan Terbaik**; mode pemula **Rapat Perdana** disetujui. Elemen bertahan hidup v3.5.3 tetap dipakai semua.

9. **Departemen** (dipakai sejak game pertama, termasuk Rapat Perdana) — tiap pemain dapat 1 Departemen acak terbuka (5P: 1 sisa ke kotak); dipakai 1× per Triwulan di giliran sendiri sesuai zona KPI saat itu; bukan Aksi; dibalik setelah dipakai, dibuka lagi saat Tutup Buku. Teks dirapikan: HRD Awasi (intip 1 Kinerja depan lawan), Legal/IT Kritis (lepas Memo-mu atau buang 1 Kelalaian ⏳-mu), Legal/IT Aman (Abaikan Aksi), Marketing Awasi (maju sekarang). Kekuatan antar departemen dibiarkan. Simulasi 5P 3.000 game: tim kalah 49,5% dengan Departemen (51,6% tanpa). Kartu dibagikan saat persiapan sebelum main; ada di Bab 3 Persiapan (buku draf 2e hal. 13) lengkap dengan gambar 6 kartunya. Dua tafsiran (kekuatan tertunda diumumkan di giliran sendiri; slot Depan GA sampai Tutup Buku) disetujui.

10. **Hari Merah** (2026-12-12) — dadu 1 Hari Merah jadi Rep -1 (dulu -2). Alasan: simulasi web dengan Krisis dicek langsung (7C) memberi tim kalah 58,5%; dengan Rep -1 jadi 51,0% (5P, 4.000 game), Menang Penuh 10,8%, dipecat 9,8%. Simulator Python lama mengecek Krisis hanya di titik tertentu, jadi angka 50% sebelumnya belum memakai 7C.

Hasil simulasi akhir (5P, 2000 game, semua aturan baru): tim kalah ~50%, Menang Penuh ~10% pemain, dipecat ~12%.

## Isi branch ini

| Folder | Isi |
|---|---|
| `rulebook-v0361/` | Draf buku panduan v0.3.6.1 (draf 1, 2, 2b, 2c, 2d, 2e, 2f, 2g — terbaru 2g), sumber HTML (`source-html/`, `source-html-d2/` + `build.py`), aset gambar (`art/`: scenes, icons, templates kartu & playmat, ref gaya v3.5, `gen.py` untuk Nano Banana) |
| `simulation/` | Simulator balance Python (`bb_sim.py` untuk v3.5.3, `bb_sim_v0361.py` dengan semua aturan baru, flag `dept` untuk Departemen; pakai `PYTHONHASHSEED=0`) |
| `originals-v3.5/` | PDF asli v3.5 / v3.5.3: buku panduan, playmat, set 180 kartu |
| `docs/memory/` | Catatan memori proyek (ekspor markdown) |

`art/gen.py` membaca kunci API dari variabel lingkungan `GEMINI_API_KEY`; tidak ada kunci yang disimpan di repo.

Ukuran file besar: draf 2b ±21 MB, draf 2c ±13 MB, draf 2d ±13 MB, draf 2e ±13 MB, draf 2f ±13 MB, draf 2g ±13 MB, draf 2 ±11 MB (semua di bawah batas GitHub 100 MB, jadi tidak memakai Git LFS).
