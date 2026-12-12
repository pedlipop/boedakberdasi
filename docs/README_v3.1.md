# 👔 Boedak Berdasi

> *A semi-cooperative corporate survival card game inspired by the realities of office life.*

[![Version](https://img.shields.io/badge/Version-v3.1%20%28Alpha--26W3.1%29-f59e0b?style=flat-square)](#)
[![Players](https://img.shields.io/badge/Pemain-4--6%20%28Special%3A%203%29-3b82f6?style=flat-square)](#)
[![Playtime](https://img.shields.io/badge/Durasi-~35--45%20Menit-10b981?style=flat-square)](#)
[![Tech](https://img.shields.io/badge/Simulator-Vanilla%20HTML%2FCSS%2FJS%20%28Zero%20Install%29-6366f1?style=flat-square)](#)

Repositori pengembangan, **Print & Play (PnP) Kit**, serta **Browser Playtesting Simulator & Card Creator Studio** untuk board game **Boedak Berdasi** — game kartu bertahan hidup di politik kantor karya **Fadli (`pedlipop`)**.

---

## 🎯 Tentang Permainan (Edisi v3.1 — Meja Kerja & Tumpukan Rapat)

Kalian adalah para **Manajer Departemen** yang duduk melingkar (*U-Shape*) menghadap **Papan Meja Direksi**. Setiap manajer harus menjaga **KPI Pribadi (`0–10`)** agar tidak terkena **SP3 / PHK**, sambil bersama-sama mempertahankan **Reputasi Perusahaan (`0–15`)** agar tidak kolaps ke **Corporate Crisis** hingga akhir **Q4 (RUPS)**.

### Sorotan Mekanik Inti
- **Deck Pribadi per Departemen (50% Spesialis + 50% Umum):** 6 departemen berbeda (*Legal/IT, Marketing/PR, Operasional, Finance, HRD, Sales*), masing-masing terdiri dari **12 kartu kotak 1:1 (`65×65 mm`)**.
- **Meja Kerja Pribadi (A4 Playmat):** Kartu tidak langsung dimainkan dari tangan, melainkan disiapkan tertutup di **3 Slot Depan (Siap Maju)** dan **2 Slot Belakang (`SET` Jebakan/Interupsi)**.
- **4 Tag Kantor & Siklus Proyek (`1 → 2 → 3 → 4`):**
  - `[1]` 📄 **`#Dokumen`** → Memo **`[REVISI]`**
  - `[2]` ⚙️ **`#Operasional`** → Memo **`[LEMBUR]`**
  - `[3]` 💰 **`#Keuangan`** → Memo **`[BEKU BUDGET]`**
  - `[4]` 🗣️ **`#Politisi`** → Memo **`[DIINCER BOS]`**
- **Tumpukan Rapat & Kombo Memo:** Majukan kartu secara berurutan ke tengah meja. Padukan `Kinerja + Aksi` se-Tag untuk menerbitkan **Memo** ke rival, atau balik kartu `SET` sambil berseru ***"MA'AF, PAK!"*** untuk menginterupsi (dengan risiko menarik **Kartu Kelalaian tertutup**).
- **Audit Poker Tumpukan:** Di akhir turn, kombinasi kartu di tengah dievaluasi (*Flush*, *Straight 1→2→3→4*, *Double*, atau *Rapat Buntu*) untuk menentukan naik-turunnya **Reputasi Perusahaan**.
- **Eskalasi Q1–Q4 & Etika Kantor:** Semakin mendekati Q4 (*Mode RUPS — No Mercy!*), **SP3 dinonaktifkan** dan **Final Cut RUPS** diberlakukan. Jangan lupa etika bicara (*"Bapak"*, *"Terima kasih"*, *"Maaf, Pak!"*) atau tanggung penaltinya!

---

## 🖥️ Playtesting Simulator & Studio (`simulator/`)

Aplikasi berbasis browser murni (*zero dependencies* — tanpa Node.js atau build step) dengan **5 tab utama**:

1. **🎲 Meja Meeting (Playtest Interaktif)**
   - Mode bermain: **1 Human vs AI**, **Watch All AI**, dan **All-Human Hotseat** (`3–6` pemain).
   - Mendukung opsi durasi (`18 Turn` vs `12 Turn`), tingkat tekanan (*Santai*, *Tegang*, *Brutal PHK*), modul **Industri + CEO + Departemen**, serta **⚡ Mode Simpel (Tag + Dadu)**.
   - Dilengkapi Meja Direksi, D6 Situasi, Roda Tunjuk Bos (RNG), efek `TT` / `NT 90°`, *Hak Pilih Eksekutif* (Scry 3 pilih 1), *Sogok Boss*, *Agenda Pribadi Rahasia*, dan *Corporate Crisis*.
2. **📈 Simulasi Massal (Monte Carlo Balance Lab)**
   - Menjalankan ratusan hingga ribuan simulasi otomatis untuk menganalisis *Win Rate Grup*, *Survival Rate*, kurva KPI & Reputasi, estimasi durasi permainan, serta perbandingan skenario *balancing*.
3. **🃏 Database Kartu**
   - Eksplorasi visual **200+ kartu playtest** dalam tampilan Grid/List dengan filter kategori & `#Tag`, **Effect Bar**, serta form pembuatan & pengeditan kartu langsung ke deck aktif (plus *Copy Kode JS*).
4. **✨ Card Creator v3.1 (Studio Kartu Kotak 1:1)**
   - Desain kartu kotak `1:1` (`65×65 mm`) dengan generator **Full Playtest Kit 104 Kartu** (`6 Dept × 12 + 16 Situasi + 16 Kelalaian`).
   - Template logika tumpukan (*Jika → Maka*), randomizer nama & kartu, ekspor JSON, dan fitur **🖨️ Cetak Kartu 1:1 (12 kartu / 3×4 per lembar A4)**.
5. **📖 Rulebook Interaktif**
   - Pembaca rulebook langsung di aplikasi dengan pencarian cepat, toggle edisi (**v3.0 Tumpukan** & **v2.2 Standard**), serta tombol unduh PDF.

---

## 🚀 Cara Menjalankan

### Opsi 1: Langsung Buka di Browser (Paling Cepat)
Cukup klik dua kali file [`simulator/index.html`](./simulator/index.html) di Chrome, Edge, atau Firefox.

### Opsi 2: Jalankan Local Server (Windows PowerShell)
Direkomendasikan jika ingin mengakses tautan PDF dan preview lokal secara optimal:

```powershell
powershell -ExecutionPolicy Bypass -File .\simulator\serve.ps1
```

Lalu buka di browser:
- **Simulator & Studio:** `http://127.0.0.1:8765/`
- **Preview Layout Meja Rapat U-Shape:** `http://127.0.0.1:8765/playmat-preview.html`

> Anda dapat mengubah port default (`8765`) dengan parameter `-Port`, misalnya: `.\simulator\serve.ps1 -Port 8080`.

---

## 🖨️ Print & Play (PnP) Kit

Semua aset cetak siap pakai tersedia di folder [`docs/`](./docs/):

| Aset | File | Keterangan |
| :--- | :--- | :--- |
| **Rulebook v3.1 (PDF)** | [`docs/Boedak_Berdasi_Rulebook_v3_1.pdf`](./docs/Boedak_Berdasi_Rulebook_v3_1.pdf) | Rulebook playtest fisik siap cetak (Edisi Meja Kerja & Tumpukan Rapat) |
| **Playmat A4 (PDF)** | [`docs/Boedak_Berdasi_Playmat_A4.pdf`](./docs/Boedak_Berdasi_Playmat_A4.pdf) | Papan Meja Direksi & Playmat Meja Kerja Pribadi A4 Landscape |
| **Kartu Kotak 1:1 (104 Kartu)** | Buka tab **Creator v3** di [`simulator/index.html`](./simulator/index.html) | Klik **🖨️ Cetak Kartu 1:1 (12/A4)** untuk mencetak 1 departemen (1 A4) atau seluruh kit (9 A4) |
| **Preview Layout Meja** | [`simulator/playmat-preview.html`](./simulator/playmat-preview.html) | Referensi visual susunan meja rapat *U-Shape* & ukuran kartu `65×65 mm` |

---

## 📁 Struktur Repositori

```text
boedakberdasi/
├── docs/
│   ├── RULEBOOK_V3.md                     # Rulebook ringkas Edisi v3.1 (Meja Kerja & Tumpukan Rapat)
│   ├── RULEBOOK.md                        # Master Playtesting Rulebook (Alpha-26W3.1)
│   ├── DESIGN_REVIEW.md                   # Evaluasi desain (Theme, Core Loop, Pacing) & prioritas playtest
│   ├── V2_IMMERSION_SPEC.md               # Spesifikasi Interupsi, Sticky Notes, Memo Triwulan & Hidden Agenda
│   ├── RULEBOOK_V3_PRINT.html             # Sumber layout cetak Rulebook v3.1
│   ├── PLAYMAT_A4_PRINT.html              # Sumber layout cetak Playmat A4
│   ├── Boedak_Berdasi_Rulebook_v3_1.pdf   # PDF Rulebook v3.1 siap cetak
│   ├── Boedak_Berdasi_Rulebook_v3.pdf     # PDF Rulebook v3
│   └── Boedak_Berdasi_Playmat_A4.pdf      # PDF Playmat A4 siap cetak
│
├── simulator/
│   ├── index.html                         # Aplikasi utama (Meja Meeting, Monte Carlo, DB Kartu, Creator v3, Rulebook)
│   ├── styles.css                         # Desain antarmuka & print sheet styling
│   ├── playmat-preview.html               # Visualisasi layout Meja Rapat U-Shape & kartu 1:1
│   ├── serve.ps1                          # Local HTTP server ringan (PowerShell)
│   ├── data/
│   │   ├── cards.js                       # Database kartu starter & definisi efek
│   │   ├── rulebookData.js                # Konten Rulebook interaktif (v2.2 Standard)
│   │   └── rulebookV3Data.js              # Konten Rulebook interaktif (v3.0/v3.1)
│   ├── engine/
│   │   └── gameEngine.js                  # Engine aturan permainan, AI bot & simulasi Monte Carlo
│   └── ui/
│       ├── app.js                         # Controller UI simulator, Monte Carlo & Database Kartu
│       └── creatorV3.js                   # Studio Card Creator v3.1 (1:1), 104-card kit & generator print A4
│
└── README.md
```

---

## 🛠️ Kustomisasi & Playtesting

- **Edit cepat lewat UI:** Gunakan tab **Database Kartu** (untuk deck simulator) atau **Creator v3** (untuk kit cetak 1:1 `65×65 mm`), lalu simpan perubahan atau ekspor ke JSON / kode JS.
- **Edit permanen di kode:**
  - Ubah nilai KPI, Reputasi, jumlah salinan (`copies`), atau efek kartu simulator di [`simulator/data/cards.js`](./simulator/data/cards.js).
  - Sesuaikan komposisi 104 kartu cetak v3.1 di [`simulator/ui/creatorV3.js`](./simulator/ui/creatorV3.js).
  - Refresh browser untuk langsung menguji perubahan di **Meja Meeting** maupun **Simulasi Massal**.

---

## 👤 Credit

Dibuat dan dikembangkan oleh **Fadli (`pedlipop`)**.
