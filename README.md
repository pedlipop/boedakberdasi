# Boedak Berdasi — Board Game Development Workspace

Workspace pengembangan board game **Boedak Berdasi** (`v. Alpha-26W3.1`, creator: Fadli / `pedlipop`).

## Struktur Folder

- **[docs/RULEBOOK.md](./docs/RULEBOOK.md)** — Master Playtesting Rulebook (`Alpha-26W3.1`), mencakup seluruh aturan inti serta draft pengisian halaman WIP (`Kartu Industri`, `Departemen`, `CEO`, `Setup 3–6 Pemain`, `Resolusi Efek`, dan `Glossary`).
- **[docs/DESIGN_REVIEW.md](./docs/DESIGN_REVIEW.md)** — Catatan evaluasi desain (Theme, Core Loop, Playtime, Beginner Friendliness) dan prioritas playtesting.
- **[simulator/index.html](./simulator/index.html)** — **Playtesting Simulator** berbasis browser (tanpa perlu install Node/server—cukup double-click `index.html` di Chrome/Edge/Firefox!):
  - **Meja Meeting (Playtest):** Mainkan 1 Human vs AI, All-Human Hotseat, atau Watch All AI secara interaktif lengkap dengan Meja Direksi (KPI 1–20), D6 Situasi, WheelSpin Boss RNG, Map Laporan (KPI 1–15), Efek TT & NT 90°, Hak Pilih Eksekutif, Sogok Boss, Corporate Crisis, dan Fired Scaling.
  - **Simulasi Massal (Monte Carlo):** Jalankan 200–3.000 simulasi otomatis untuk menguji Win Rate Grup, Survival Rate, Kurva Reputasi & KPI, Estimasi Durasi Meja, serta perbandingan langsung **18 Turn vs 12 Turn**.
  - **Database Kartu:** Browser visual seluruh kartu starter (`simulator/data/cards.js`) dengan format Anatomi Formula 1 & 2.

## Cara Mengedit Kartu untuk Playtest
Buka [simulator/data/cards.js](./simulator/data/cards.js) untuk menambah atau mengubah nilai KPI/Reputasi, jumlah salinan kartu (`copies`), atau efek Formula 1/2, lalu refresh `simulator/index.html`.
