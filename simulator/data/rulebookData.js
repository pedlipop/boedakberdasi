// Boedak Berdasi — Master Playtesting Rulebook (v2.2) Data Module
// Structured sections for the interactive in-app Rulebook reader (works via HTTP & file://).

window.BoedakRulebook = {
  version: 'v2.2 Playtest Edition',
  subtitle: 'A semi-cooperative corporate survival card game inspired by the realities of office life.',
  meta: [
    { label: 'Creator', val: 'Fadli (pedlipop)' },
    { label: 'Pemain', val: '4–6 Pemain (Sweet Spot: 5 | Standard: 6 | Special: 3)' },
    { label: 'Durasi', val: '18 Turn (Q1–Q4, ~55–73 mnt) · Fast Mode 12 Turn (~45 mnt)' },
    { label: 'Balance', val: 'Verified 1.000-Game Monte Carlo (3/3 Green)' }
  ],
  sections: [
    {
      id: 'rb-intro',
      num: '01',
      title: 'Pengantar & Tujuan Permainan',
      short: 'Pengantar & Menang/Kalah',
      html: `
        <p><strong>Boedak Berdasi</strong> terinspirasi dari dinamisnya lingkungan kerja—kalian mungkin pernah merasakan disalahkan, tidak diapresiasi, ditekan target yang tidak masuk akal, atau tiba-tiba menjadi tumbal saat rapat direksi berlangsung.</p>
        <p>Ambil peran sebagai <strong>Manajer Departemen</strong> yang bersaing mempertahankan kursinya di lingkungan kantor yang tak menentu. Jaga <strong>KPI pribadi</strong> tetap aman, selamatkan <strong>Reputasi Perusahaan</strong> dengan menuntaskan <strong>Proyek Triwulan bersama</strong>, kejar <strong>OKR Rahasia</strong> tiap triwulan, hindari <strong>Kontradiksi</strong> saat membuka <strong>Kelalaian di akhir presentasi</strong>, dan hadapi politik kantor lewat <strong>Interupsi <em>"Maaf, Pak!"</em></strong> serta <strong>Sticky Notes</strong>. Hanya manajer yang paling tangguh—atau paling licik—yang lolos dari <strong>RUPS &amp; PHK Massal di Triwulan IV (Q4)</strong>.</p>
        <h4>Kondisi Menang &amp; Kalah</h4>
        <div class="rb-grid-2">
          <div class="rb-callout ok">
            <strong>🏆 Menang Penuh (Grup &amp; Individu)</strong>
            <p>Bertahan hingga akhir <strong>Q4 (Turn 18)</strong> tanpa dipecat, <strong>DAN</strong> Reputasi Perusahaan berakhir di zona <strong>Stabil (11–15)</strong> atau <strong>Sangat Baik (16–20)</strong>.</p>
          </div>
          <div class="rb-callout warn">
            <strong>⚖️ Restrukturisasi / Menang Parsial (Evaluasi 6–10)</strong>
            <p>Perusahaan selamat dari kebangkrutan, namun melakukan perampingan akhir—manajer yang lolos <em>Final Cut RUPS</em> (<code>KPI ≥ 5</code>) mempertahankan posisinya.</p>
          </div>
          <div class="rb-callout danger">
            <strong>💀 Kalah Individu / Kalah Grup</strong>
            <p><strong>Individu:</strong> Dipecat (<strong>FIRED</strong>) karena <code>KPI = 0</code> tanpa SP3, kena Layoff <em>Corporate Crisis</em>, atau gugur di <em>Final Cut Q4</em>.<br/><strong>Grup:</strong> Perusahaan berakhir di zona <strong>Krisis (1–5)</strong> atau seluruh manajer habis dipecat.</p>
          </div>
          <div class="rb-callout purple">
            <strong>🕵️ Menang Solo (Khusus Q4 · 5–6 Pemain)</strong>
            <p>1 manajer berpeluang menarik OKR Q4 <strong>Si Mata-Mata Kompetitor</strong>—ia <strong>MENANG SOLO</strong> bila bertahan hidup sementara Perusahaan jatuh ke zona <strong>Krisis (1–5)</strong>!</p>
          </div>
        </div>
      `
    },
    {
      id: 'rb-components',
      num: '02',
      title: 'Komponen, Dadu D6 & 4 Tag Kantor',
      short: 'Komponen & Dadu D6',
      html: `
        <h4>A. Papan &amp; Area Bermain</h4>
        <ul>
          <li><strong>Meja Direksi (Tengah):</strong> Slot <strong>D6 Situasi</strong>, Penanda <strong>Reputasi Perusahaan (1–20)</strong>, Tracker <strong>Proyek &amp; Memo Triwulan</strong>, Slot Situasi Aktif, Bank <strong>Token Bonus</strong>, dan 4 deck utama (<code>Kinerja</code>, <code>Kelalaian</code>, <code>Aksi/Sikap</code>, <code>Situasi</code>).</li>
          <li><strong>Map Laporan (Tiap Pemain):</strong> Penanda <strong>KPI Manajer (1–15)</strong>, Area <strong>Kelalaian Tertutup (Face Down)</strong>, Meja Laporan, dan ruang tempel <strong>Sticky Notes</strong>.</li>
        </ul>

        <h4>B. Dadu Situasi (D6)</h4>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Sisi Dadu</th><th>Warna</th><th>Efek</th></tr></thead>
            <tbody>
              <tr><td><strong>Krisis Berat</strong></td><td><span class="rb-dot red"></span>Merah</td><td>Buka <strong>2 Situasi</strong>, <code>-2 KPI</code> semua manajer, <code>-2 Reputasi</code> Perusahaan.</td></tr>
              <tr><td><strong>Payday</strong></td><td><span class="rb-dot green"></span>Hijau</td><td>Cairkan <strong>Bonus &amp; Sikap</strong> sesuai KPI + <strong><code>+1 Reputasi</code></strong> <em>(TIDAK dihitung 1 Turn — lempar ulang D6!)</em></td></tr>
              <tr><td><strong>Hari Biasa (×2 sisi)</strong></td><td><span class="rb-dot orange"></span>Oranye</td><td>Buka <strong>1 Kartu Situasi</strong>.</td></tr>
              <tr><td><strong>Hari Sibuk</strong></td><td><span class="rb-dot white"></span>Putih</td><td>Buka <strong>2 Kartu Situasi</strong> sekaligus.</td></tr>
              <tr><td><strong>SunnyDay</strong></td><td><span class="rb-dot yellow"></span>Kuning</td><td>Buka <strong>1 Kartu Situasi</strong>; <strong>tidak ada pengurangan KPI</strong> sepanjang turn ini.</td></tr>
            </tbody>
          </table>
        </div>

        <h4>C. 4 Tag Kantor Utama</h4>
        <div class="rb-tags-grid">
          <div class="rb-tag-card"><strong>📄 #Dokumen</strong><span>Alibi, Arsip &amp; Pertahanan (KPI Shield)</span></div>
          <div class="rb-tag-card"><strong>🗣️ #Politisi</strong><span>Lobi, Manuver &amp; Sabotase Rival</span></div>
          <div class="rb-tag-card"><strong>⚙️ #Operasional</strong><span>Kerja Nyata &amp; Penyelamat Reputasi</span></div>
          <div class="rb-tag-card"><strong>💰 #Keuangan</strong><span>Anggaran, Ekonomi Bonus &amp; Penyuapan</span></div>
        </div>

        <h4>D. Kategori Kartu (200 Kartu Inti + Modul)</h4>
        <ul>
          <li><strong>Kartu Kinerja (Hijau · 50 kartu):</strong> Jalan utama menaikkan KPI, Reputasi, menyumbang Proyek Triwulan, dan mencopot Sticky Note.</li>
          <li><strong>Kartu Kelalaian (Merah-Oranye · 50 kartu · TERTUTUP / FACE DOWN):</strong> Level <code>Ringan</code>, <code>Berat</code>, dan <code>Fatal</code> (<code>-3 KPI, -2 Rep</code>). Selalu disimpan <strong>tertutup</strong> dan <strong>dipilih serta dibuka di TAHAP 2 (TERAKHIR)</strong>.</li>
          <li><strong>Kartu Aksi / Sikap (Pink · 50 kartu):</strong> 38 kartu aksi langsung (<code>TT</code> &amp; <code>NT 90°</code>, termasuk Asuransi Kontradiksi) + <strong>12 Kartu Interupsi <code>"MA'AF, PAK!"</code> (<code>INT</code>)</strong>.</li>
          <li><strong>Kartu Situasi (Kuning · 50 kartu):</strong> 40 tekanan kantor + 10 peluang langka yang skalanya naik otomatis dari Q1 ke Q4.</li>
          <li><strong>Memo &amp; Proyek Triwulan (8 kartu) + OKR Rahasia (8 kartu) + 4 Sticky Notes + Ekspansi Opsional (Industri, CEO, Departemen).</strong></li>
        </ul>
      `
    },
    {
      id: 'rb-metrics',
      num: '03',
      title: 'Metrik Permainan & Pencairan Payday',
      short: 'Metrik & Payday',
      html: `
        <div class="rb-grid-2">
          <div class="rb-callout info">
            <strong>🏢 Reputasi / KPI Perusahaan (Mulai 15 | Maks 20)</strong>
            <ul>
              <li><code>16–20</code> <strong>Sangat Baik:</strong> Bebas dari <em>Final Cut RUPS</em> akhir Q4.</li>
              <li><code>11–15</code> <strong>Stabil:</strong> Target minimal <strong>Menang Penuh Grup</strong>.</li>
              <li><code>6–10</code> <strong>Evaluasi:</strong> Dalam sorotan manajemen pusat.</li>
              <li><code>1–5</code> <strong>Krisis:</strong> Ambang bangkrut (kalah grup di akhir Q4).</li>
              <li><strong><code>&lt; 3</code> (0–2):</strong> Langsung memicu <strong>Corporate Crisis</strong>!</li>
            </ul>
          </div>
          <div class="rb-callout info">
            <strong>👤 KPI Manajer (Mulai 10 | Maks 15)</strong>
            <ul>
              <li><code>11–15</code> <strong>Aman</strong> (hijau)</li>
              <li><code>6–10</code> <strong>Dalam Pengawasan</strong> (kuning)</li>
              <li><code>1–5</code> <strong>Kritis</strong> (merah — rawan Layoff &amp; Final Cut Q4!)</li>
              <li><code>0</code> <strong>SP3 (Q1–Q3)</strong> atau langsung <strong>FIRED (Q4)</strong>.</li>
            </ul>
          </div>
        </div>
        <h4>Pencairan Payday (Saat D6 Hijau)</h4>
        <p>Perusahaan langsung mendapat <strong><code>+1 Reputasi</code></strong>, turn tidak berkurang (lempar ulang D6), dan tiap manajer menerima:</p>
        <ul>
          <li><strong>KPI 13–15:</strong> <code>+2 Bonus</code> + Draw <code>+1 Kartu Sikap</code></li>
          <li><strong>KPI 10–12:</strong> <code>+1 Bonus</code> + Draw <code>+1 Kartu Sikap</code></li>
          <li><strong>KPI &lt; 10:</strong> <code>+1 Bonus</code> saja</li>
        </ul>
      `
    },
    {
      id: 'rb-escalation',
      num: '04',
      title: 'Setup & Eskalasi 4 Triwulan (Q1 → Q4)',
      short: 'Eskalasi Q1–Q4',
      html: `
        <p>Tekanan kantor dirancang <strong>menanjak dari Q1 hingga klimaks RUPS Q4</strong>: Q1 memberi ruang adaptasi, Q2 mulai mengetat, Q3 mewajibkan 2 Kelalaian &amp; Eskalasi Situasi, dan Q4 masuk <strong>Mode RUPS (No Mercy!)</strong>.</p>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Q1 — Masa Percobaan</th>
                <th>Q2 — Tekanan Naik</th>
                <th>Q3 — Musim Efisiensi</th>
                <th>Q4 — RUPS (Climax PHK)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>Jumlah Turn</strong></td><td>6 Turn</td><td>5 Turn</td><td>4 Turn</td><td>3 Turn</td></tr>
              <tr><td><strong>Batas Kartu Meja</strong></td><td>3</td><td>3</td><td>5</td><td>5</td></tr>
              <tr><td><strong>Total Hand</strong></td><td>7 <em>(0–4 Kin, 1–3 Kel, 1–4 Skp)</em></td><td>7 <em>(0–4 Kin, 2–3 Kel, 1–3 Skp)</em></td><td>10 <em>(0–5 Kin, 3–5 Kel, 1–3 Skp)</em></td><td>10 <em>(0–5 Kin, 3–5 Kel, 1–3 Skp)</em></td></tr>
              <tr><td><strong>Batas Play / Turn</strong></td><td><code>0–2</code> Kin · <strong><code>1–3</code> Kel</strong> · <code>0–2</code> Skp</td><td><code>1–2</code> Kin · <strong><code>1–3</code> Kel</strong> · <code>0–2</code> Skp</td><td><code>1–3</code> Kin · <strong><code>2–5</code> Kel</strong> · <code>0–1</code> Skp</td><td><code>1–3</code> Kin · <strong><code>2–5</code> Kel</strong> · <code>0–1</code> Skp</td></tr>
              <tr><td><strong>Level Situasi</strong></td><td><strong>Ringan</strong> <em>(maks -1)</em></td><td><strong>Normal</strong></td><td><strong>Eskalasi</strong> <em>(-1 KPI ekstra)</em></td><td><strong>Eskalasi Maksimal</strong> <em>(-1 KPI ekstra)</em></td></tr>
              <tr><td><strong>Target Proyek Q</strong></td><td><code>1×</code> Penyintas (<code>#Tag</code>)</td><td><code>1×</code> Penyintas (<code>#Tag</code>)</td><td><strong><code>1,25×</code></strong> Penyintas (<code>#Tag</code>)</td><td><strong><code>1,25×</code></strong> Penyintas (<code>#Tag</code>)</td></tr>
              <tr><td><strong>Perlindungan SP3</strong></td><td>Aktif <em>(termasuk Krisis Q1!)</em></td><td>Aktif <em>(KPI = 0 saja)</em></td><td>Aktif <em>(KPI = 0 saja)</em></td><td><strong>DINONAKTIFKAN (No Mercy!)</strong></td></tr>
              <tr><td><strong>Aturan Khusus Q</strong></td><td>Tumpukan Kel belum denda</td><td>Denda tumpukan Kel <code>≥ 4</code></td><td>Wajib <strong>min. 2 Kelalaian</strong></td><td><strong>Sorotan RUPS</strong> (<code>-2 KPI</code> terendah/turn) + <strong>Final Cut (<code>KPI ≤ 4</code>)</strong></td></tr>
              <tr><td><strong>Akhir Triwulan</strong></td><td>Evaluasi Proyek + <code>+1 Bonus</code></td><td>Evaluasi Proyek + <code>+1 Bonus</code></td><td>Evaluasi Proyek + <code>+2 Bonus</code></td><td><strong>Evaluasi Proyek + Final Cut RUPS!</strong></td></tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: 'rb-turnflow',
      num: '05',
      title: 'Alur Setiap Turn (Presentasi 2-Tahap!)',
      short: 'Alur Turn (2-Tahap)',
      html: `
        <h4>Fase 1: Kabar Pimpinan</h4>
        <ol>
          <li>Lempar <strong>Dadu Situasi (D6)</strong>. Jika <strong>Payday</strong>, cairkan hadiah (<code>+1 Rep</code>) lalu lempar ulang tanpa mengurangi turn.</li>
          <li>Terapkan efek warna dadu (Merah: <code>-2 KPI</code> semua &amp; <code>-2 Rep</code>; SunnyDay: bebas pengurangan KPI turn ini) lalu buka 1–2 Kartu Situasi sesuai eskalasi Triwulan.</li>
        </ol>

        <h4>Fase 2: Rapat Pimpinan (Presentasi 2-Tahap)</h4>
        <div class="rb-steps-flow">
          <div class="rb-step-box">
            <span class="rb-step-tag">TAHAP 1</span>
            <strong>Pamer Kinerja &amp; Aksi/Sikap (Dikunci Dulu!)</strong>
            <p>Presenter (Volunteer atau WheelSpin) memilih kartu <strong>Kinerja</strong> &amp; <strong>Aksi/Sikap</strong> secara terbuka ke Meja Laporan. Kartu Kelalaian <em>belum boleh dipilih</em>. Setelah mantap, kunci pilihan Tahap 1.</p>
          </div>
          <div class="rb-step-box">
            <span class="rb-step-tag red">TAHAP 2</span>
            <strong>Pilih &amp; Buka Kelalaian Terakhir (Push-Your-Luck!)</strong>
            <p>Ucapkan <em>"Berikut Laporan Kelalaian yang Saya Dapatkan..."</em> lalu pilih &amp; balik kartu <strong>Kelalaian tertutup (Face Down)</strong> sesuai batas wajib (<code>1</code> di Q1–Q2, <code>2</code> di Q3–Q4) di samping Kinerja/Aksi yang sudah dikunci!</p>
          </div>
        </div>
        <ol>
          <li><strong>Langkah 1 — Cek Kontradiksi vs Laporan Konsisten:</strong> Bandingkan Tag Kelalaian yang terbuka dengan Tag Kinerja/Aksi Anda di meja (lihat Tabel Bagian 06).</li>
          <li><strong>Langkah 2 — Sumbang Proyek &amp; Copot Sticky Note:</strong> Kinerja bertag sama dengan <strong>Proyek Triwulan</strong> (tidak kena <em>Kontradiksi Fatal</em>) langsung menambah <strong><code>+1 Progres Proyek</code></strong>. Kinerja bertag sama dengan Sticky Note di Map Anda langsung mencopotnya!</li>
          <li><strong>Langkah 3 — Sinergi 4-Tag:</strong> Cek <strong>Combo 2+ Tag Sama</strong> (jika tidak dibatalkan Kontradiksi) &amp; <strong>Skandal 2+ Kelalaian Tag Sama</strong>.</li>
          <li><strong>Langkah 4 — Interupsi <code>"MA'AF, PAK!"</code> &amp; Klaim OKR:</strong> Pemain lain boleh membanting kartu <code>INT</code> yang cocok dengan Tag Anda. Jika target <strong>OKR Rahasia</strong> tercapai, buka dan klaim reward-nya seketika!</li>
        </ol>

        <h4>Fase 3: Akhir Turn &amp; Evaluasi Proyek Triwulan</h4>
        <ul>
          <li>Cek denda penumpukan Kelalaian (mulai Q2: memegang <code>≥ 4</code> Kelalaian di tangan → <code>-1 KPI</code>).</li>
          <li><strong>Khusus Q4 — Sorotan RUPS:</strong> Penyintas dengan <strong>KPI terendah</strong> di akhir setiap turn Q4 langsung kena <strong><code>-2 KPI</code></strong>!</li>
          <li><strong>Evaluasi Proyek Triwulan (Setiap Akhir Q1–Q4):</strong>
            <ul>
              <li><strong>🏆 SUKSES (<code>Progres ≥ Target</code>):</strong> Perusahaan <strong><code>+3 Reputasi</code></strong> (atau <strong><code>+4 Reputasi</code> Overdelivery</strong> jika <code>≥ Target + 2</code>!). Semua <strong>Kontributor</strong> (<code>≥ 1</code> Kinerja Tag Proyek) dapat <strong><code>+2 KPI</code> &amp; <code>+1 Bonus</code></strong>. Yang <strong>Numpang Nama</strong> (<code>0</code> kontribusi) tetap kena <strong><code>-1 KPI</code></strong> (Q1–Q2) / <strong><code>-2 KPI</code></strong> (Q3–Q4)!</li>
              <li><strong>💥 GAGAL (<code>Progres &lt; Target</code>):</strong> Perusahaan <strong><code>-2 Reputasi</code></strong>, dan semua manajer yang <strong>Absen</strong> kena <strong><code>-1 KPI</code></strong> (Q1–Q2) / <strong><code>-2 KPI</code></strong> (Q3–Q4)!</li>
            </ul>
          </li>
        </ul>
      `
    },
    {
      id: 'rb-synergy',
      num: '06',
      title: 'Kontradiksi, Sinergi 4-Tag, Interupsi & Sticky Notes',
      short: 'Kontradiksi & 4-Tag',
      html: `
        <h4>A. Kontradiksi Kelalaian Terakhir vs Laporan Konsisten</h4>
        <p>Bandingkan Tag Kelalaian yang baru dibuka di <strong>Tahap 2</strong> dengan Tag Kinerja/Aksi yang sudah dikunci di <strong>Tahap 1</strong> <em>(jika 2 Kelalaian bertabrakan di Q3–Q4, cukup selesaikan 1 yang terberat)</em>:</p>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Hasil Buka Kelalaian</th><th>Kondisi</th><th>Efek di Meja Laporan</th></tr></thead>
            <tbody>
              <tr><td><strong>✅ Laporan Konsisten</strong></td><td><strong>0 Tag cocok</strong> dengan Kinerja/Aksi Anda</td><td>Presentasi rapi! <strong>Redam <code>+1 KPI</code> &amp; <code>+1 Rep</code></strong> (maks hingga <code>0</code>) dari 1 Kelalaian pertama.</td></tr>
              <tr><td><strong>🛡️ Asuransi Sikap</strong></td><td>Tag cocok, tapi main Sikap defensif (<em>Bukan Ranah Saya, Pak</em>)</td><td><strong>Kontradiksi diredam 1×!</strong> Kinerja, Aksi, Combo &amp; Proyek tetap aman.</td></tr>
              <tr><td><strong>💥 Kontradiksi Ringan</strong></td><td>Kelalaian <strong>Ringan</strong> cocok Tag Kinerja/Aksi</td><td><strong>Combo 2-Tag &amp; efek Formula-1</strong> pada Tag itu <strong>BATAL</strong> (KPI/Rep dasar tetap masuk).</td></tr>
              <tr><td><strong>💥 Kontradiksi Berat</strong></td><td>Kelalaian <strong>Berat</strong> cocok Tag Kinerja/Aksi</td><td><strong>Efek Aksi/Sikap</strong> bertag itu <strong>BATAL</strong> + Combo batal + <strong>Progres Proyek <code>-1</code></strong> (jika Tag Proyek).</td></tr>
              <tr><td><strong>💀 Kontradiksi Fatal</strong></td><td>Kelalaian <strong>Fatal</strong> cocok Tag Kinerja/Aksi</td><td>Kinerja bertag itu <strong>terpangkas <code>-1 KPI</code> &amp; <code>0 Rep</code></strong>, tidak sumbang Proyek, Aksi &amp; Combo <strong>BATAL</strong>!</td></tr>
            </tbody>
          </table>
        </div>

        <h4>B. Sinergi 4-Tag (Combo &amp; Skandal)</h4>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Tag</th><th>Combo 2+ Tag Sama (Kinerja / Sikap)</th><th>Skandal Terstruktur (2+ Kelalaian Tag Sama)</th></tr></thead>
            <tbody>
              <tr><td><strong>📄 #Dokumen</strong></td><td><strong>Jejak Kertas:</strong> <code>+1 KPI Shield</code></td><td><strong>Temuan Audit:</strong> Tarik <code>+1 Kelalaian</code> turn depan</td></tr>
              <tr><td><strong>🗣️ #Politisi</strong></td><td><strong>Serangan Halus:</strong> Rival KPI tertinggi <code>-1 KPI</code></td><td><strong>Kantor Gaduh:</strong> Tambahan <code>-1 Reputasi</code></td></tr>
              <tr><td><strong>⚙️ #Operasional</strong></td><td><strong>Eksekusi Solid:</strong> <code>+1 Rep</code> (<code>+2 Rep</code> jika Evaluasi/Krisis)</td><td><strong>Operasional Lumpuh:</strong> Tambahan <code>-1 Reputasi</code></td></tr>
              <tr><td><strong>💰 #Keuangan</strong></td><td><strong>Dana Taktis:</strong> <code>+1 Bonus</code> (<code>+2 Bonus</code> jika 3+ kartu)</td><td><strong>Defisit Anggaran:</strong> Hangus <code>1 Bonus</code> (kosong → <code>-1 KPI</code>)</td></tr>
            </tbody>
          </table>
        </div>

        <h4>C. Interupsi <code>"MA'AF, PAK!"</code> &amp; 4 Sticky Notes</h4>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Target Tag</th><th>Interupsi "MA'AF, PAK!"</th><th>Sticky Note</th><th>Efek Menempel (Copot pakai Kinerja Tag Sama!)</th></tr></thead>
            <tbody>
              <tr><td><strong>📄 #Dokumen</strong></td><td>Rival <code>-1 KPI</code></td><td><span class="rb-sticky-pill">REVISI</span></td><td>Kinerja non-<code>#Dokumen</code> berkurang <code>-1 KPI</code>.</td></tr>
              <tr><td><strong>🗣️ #Politisi</strong></td><td>Pengirim <code>-2 KPI</code></td><td><span class="rb-sticky-pill">DIINCER BOS</span></td><td>Otomatis jadi sasaran <strong>Tunjuk Bos (Acak)</strong> berikutnya (lalu copot).</td></tr>
              <tr><td><strong>⚙️ #Operasional</strong></td><td>Anda <code>+1 KPI</code></td><td><span class="rb-sticky-pill">LEMBUR</span></td><td>Wajib mainkan <strong><code>+1</code> Kelalaian tertutup ekstra</strong>.</td></tr>
              <tr><td><strong>💰 #Keuangan</strong></td><td>Curi <code>1 Bonus</code> rival</td><td><span class="rb-sticky-pill">BEKU BUDGET</span></td><td><strong>Tidak bisa memakai Token Bonus</strong> sama sekali.</td></tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: 'rb-memo-okr',
      num: '07',
      title: 'Memo & Proyek Triwulan + OKR Rahasia',
      short: 'Memo, Proyek & OKR',
      html: `
        <h4>A. 8 Kartu Memo &amp; Proyek Triwulan (1 Acak per Triwulan)</h4>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Memo &amp; Proyek</th><th>Proyek Wajib</th><th>Buff Triwulan</th><th>Debuff Triwulan</th></tr></thead>
            <tbody>
              <tr><td><strong>Musim Audit ISO</strong></td><td><code>#Dokumen</code></td><td>Kinerja <code>#Dokumen</code> <code>+1 Rep</code></td><td>Kelalaian <code>#Dokumen</code> <code>-1 KPI</code> ekstra</td></tr>
              <tr><td><strong>Efisiensi Anggaran</strong></td><td><code>#Keuangan</code></td><td>Kinerja <code>#Keuangan</code> <code>+1 Bonus</code></td><td>Biaya Draw/Scry <code>+1 Bonus</code></td></tr>
              <tr><td><strong>Tahun Politik &amp; Mutasi</strong></td><td><code>#Politisi</code></td><td>Kinerja <code>#Politisi</code> <code>+1 KPI</code> ekstra</td><td>Kinerja <code>#Politisi</code> <code>-1 Rep</code></td></tr>
              <tr><td><strong>Kejar Target Produksi</strong></td><td><code>#Operasional</code></td><td>Kinerja <code>#Operasional</code> <code>+1 KPI</code> ekstra</td><td>Kelalaian <code>#Operasional</code> <code>-1 Rep</code> ekstra</td></tr>
              <tr><td><strong>Penghematan Kertas</strong></td><td><code>#Dokumen</code></td><td>Kinerja <code>#Dokumen</code> <code>+1 KPI Shield</code></td><td>Kelalaian <code>#Keuangan</code> hangus <code>1 Bonus</code></td></tr>
              <tr><td><strong>Rapat Maraton Direksi</strong></td><td><code>#Politisi</code></td><td>Interupsi "Maaf, Pak!" beri <code>+1 Bonus</code></td><td>Kelalaian Ringan <code>-1 KPI</code> jika <code>KPI &gt; 10</code></td></tr>
              <tr><td><strong>Kampanye Reputasi Nasional</strong></td><td><code>#Operasional</code></td><td>Kinerja <code>#Operasional</code> <code>+1 Rep</code> ekstra</td><td>Sogok Boss <code>+1 Bonus</code> lebih mahal</td></tr>
              <tr><td><strong>Musim Lobi &amp; Dividen</strong></td><td><code>#Keuangan</code></td><td>Kinerja <code>#Keuangan</code> <code>+1 Rep</code> ekstra</td><td>Kelalaian <code>#Politisi</code> <code>-1 Rep</code> ekstra</td></tr>
            </tbody>
          </table>
        </div>

        <h4>B. 8 OKR Rahasia per Triwulan (Reward Langsung!)</h4>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>OKR Rahasia</th><th>Target di Triwulan Ini</th><th>Reward Langsung</th></tr></thead>
            <tbody>
              <tr><td><strong>Arsiparis Teladan</strong> (<code>#Dokumen</code>)</td><td>Mainkan <code>≥ 2</code> kartu <code>#Dokumen</code></td><td><strong><code>+2 KPI</code> &amp; <code>+1 KPI Shield</code></strong></td></tr>
              <tr><td><strong>Pahlawan Lapangan</strong> (<code>#Operasional</code>)</td><td>Mainkan <code>≥ 2</code> kartu <code>#Operasional</code></td><td><strong><code>+2 Reputasi</code> &amp; <code>+1 KPI</code></strong></td></tr>
              <tr><td><strong>Tukang Sidak</strong> (<code>#Politisi</code>)</td><td>Picu <code>≥ 1</code> Interupsi "Maaf, Pak!"</td><td><strong><code>+2 Bonus</code> &amp; <code>+1 KPI</code></strong></td></tr>
              <tr><td><strong>Kolektor Dana Taktis</strong> (<code>#Keuangan</code>)</td><td>Mainkan <code>≥ 2</code> <code>#Keuangan</code> (atau <code>≥ 4</code> Bonus)</td><td><strong><code>+2 KPI</code> &amp; Draw <code>+1 Sikap</code></strong></td></tr>
              <tr><td><strong>Pemulihan Karier</strong> (<code>#Dokumen</code>)</td><td>Copot <code>≥ 1</code> Sticky Note (atau KPI ≥ 6 saat SP3)</td><td><strong><code>+2 KPI</code> &amp; Hapus Status SP3!</strong></td></tr>
              <tr><td><strong>Berani Maju Pertama</strong> (<code>#Politisi</code>)</td><td>Presentasi <strong>Pertama</strong> minimal <code>1×</code></td><td><strong><code>+1 KPI</code> &amp; <code>+2 Bonus</code></strong></td></tr>
              <tr><td><strong>Kinerja Bersih</strong> (<code>#Operasional</code>)</td><td>Akhiri Q di zona <strong>Aman (<code>KPI ≥ 11</code>)</strong> tanpa Sticky</td><td><strong><code>+2 Bonus</code> &amp; <code>+1 KPI Shield</code></strong></td></tr>
              <tr><td><strong>Si Mata-Mata</strong> <em>(Khusus Q4, 5–6P)</em></td><td>Bertahan saat Perusahaan di zona <strong>Krisis (1–5)</strong></td><td><strong>🏆 MENANG SOLO!</strong></td></tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: 'rb-economy',
      num: '08',
      title: 'Ekonomi Bonus, Sogok, Etika, SP3 & Corporate Crisis',
      short: 'Bonus, Etika & SP3',
      html: `
        <h4>A. Token Bonus (Terkunci jika terkena [BEKU BUDGET])</h4>
        <ul>
          <li><strong>1 Bonus:</strong> Tarik 1 kartu acak dari deck pilihan (<code>Kinerja</code>, <code>Kelalaian</code>, atau <code>Sikap</code>).</li>
          <li><strong>3 Bonus — "Hak Pilih Eksekutif":</strong> Lihat 3 kartu teratas dari 1 deck, ambil 1 ke tangan, kembalikan 2.</li>
          <li><strong>Sogok Pemain:</strong> Transfer Token Bonus bebas untuk negosiasi atau bersekutu.</li>
          <li><strong>5 Bonus — "Sogok Boss" (1/3 chance):</strong> <strong>Berhasil</strong> → KPI langsung melompat ke <strong><code>11</code> (Aman)</strong>. <strong>Gagal (Backfire)</strong> → semua sisa Bonus hangus <code>0</code> + turn depan wajib tarik &amp; mainkan <strong><code>+2 Kelalaian</code></strong>!</li>
        </ul>

        <h4>B. Etika Kantor ("Cara Bicara")</h4>
        <div class="rb-callout warn">
          <strong>🗣️ 4 Aturan Bicara Wajib:</strong> (1) Panggil pemain lain <strong>"Bapak"</strong> · (2) Buka presentasi dengan <em>"Selamat Pagi/Siang/Sore/Malam Rekan-Rekan Semua"</em> · (3) Tutup dengan <strong>"Terima kasih"</strong> · (4) Serukan <strong>"Maaf, Pak!"</strong> saat Interupsi.<br/>
          <em>Sanksi lupa:</em> bayar <code>1 Bonus</code> ke bank (jika kosong, tarik <code>+1 Kelalaian</code> turn depan).
        </div>

        <h4>C. Surat Peringatan (SP3), Corporate Crisis &amp; Fired Scaling</h4>
        <ul>
          <li><strong>SP3 (Q1–Q3):</strong> Pertama kali menyentuh <code>KPI = 0</code> di Q1–Q3 (atau Krisis Q1) → dapat <strong>SP3</strong> (<code>KPI → 4</code>, Bonus → <code>0</code>, Reputasi <code>-1</code>). Kesalahan berikutnya—atau di <strong>Q4</strong>—langsung <strong>FIRED</strong>!</li>
          <li><strong>Corporate Crisis (<code>Reputasi &lt; 3</code>):</strong> Hentikan turn → <strong>Rolling Pimpinan</strong> (ganti CEO) → <strong>Layoff Massal</strong> (<code>Q1: KPI ≤ 3 jadi SP3/Fired</code>, <code>Q2: KPI ≤ 4</code>, <code>Q3: KPI ≤ 5</code>, <code>Q4: KPI terendah</code>) → Reputasi di-reset ke <strong><code>7</code> (Evaluasi)</strong>.</li>
        </ul>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Jumlah Dipecat</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th></tr></thead>
            <tbody>
              <tr><td><strong>1 Orang</strong></td><td><code>+1 Bonus</code></td><td><code>+1 Kin, +1 Kel</code></td><td><code>+1 Kin, +1 Kel</code></td><td><code>+1 Kin, +1 Kel</code></td></tr>
              <tr><td><strong>2 Orang</strong></td><td><code>+2 Bonus</code></td><td><code>+1B, +1 Kin, +1 Kel</code></td><td><code>+1B, +2 Kin, +2 Kel</code></td><td><code>+1B, +2 Kin, +2 Kel</code></td></tr>
              <tr><td><strong>3+ Orang</strong></td><td><code>+3B, +1 Kin, +1 Kel</code></td><td><code>+2B, +1 Kin, +1 Kel</code></td><td><code>+2B, +2 Kin, +2 Kel</code></td><td><code>+2B, +3 Kel On-Hand, +3 Kel</code></td></tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: 'rb-benchmark',
      num: '09',
      title: 'Benchmark Playtest Simulator (1.000 Game · v2.2)',
      short: 'Benchmark 1.000 Game',
      html: `
        <p>Hasil verifikasi <strong>1.000 Game Monte Carlo</strong> (<code>6 Pemain · Mode Tegang Standard · 18 Turn</code>) dengan seluruh mekanik v2.2 aktif:</p>
        <div class="rb-bench-grid">
          <div class="rb-bench-tile"><span class="b-lbl">Group Win (Stabil+)</span><strong style="color:#4ade80;">38.8%</strong><small>Eval 21.9% · Krisis 39.3%</small></div>
          <div class="rb-bench-tile"><span class="b-lbl">Survival Rate</span><strong style="color:#60a5fa;">35.8%</strong><small>2.15 / 6 bertahan</small></div>
          <div class="rb-bench-tile"><span class="b-lbl">Proyek Sukses</span><strong style="color:#f472b6;">79.9%</strong><small>Kontradiksi 42.1× · Ma'af! 14.6×</small></div>
          <div class="rb-bench-tile"><span class="b-lbl">Kurva PHK Q1→Q4</span><strong style="color:#fbbf24;">0.10 → 1.98</strong><small>Q1:0.10 · Q2:0.32 · Q3:1.46 · Q4:1.98</small></div>
        </div>
        <p style="margin-top:10px; font-size:12.5px; color:var(--muted);">Estimasi durasi meja: <strong>~73 menit</strong> (41–87 mnt) · Corporate Crisis: <strong>1.07× / game</strong> · OKR terselesaikan: <strong>13.1 / game</strong> · Semua 3 indikator diagnostik HIJAU.</p>
      `
    },
    {
      id: 'rb-glossary',
      num: '10',
      title: 'Glossary Singkat',
      short: 'Glossary',
      html: `
        <dl class="rb-glossary">
          <dt>Tunjuk Bos (Roda Acak)</dt><dd>Penunjukan acak oleh Bos via <em>Roda Acak</em> (otomatis mengincar pemegang Sticky Note <code>[DIINCER BOS]</code>).</dd>
          <dt>Final Cut RUPS</dt><dd>Penyaringan akhir di Turn 18 Q4 (<code>KPI ≤ 4</code> tereliminasi bila perusahaan bukan <code>Sangat Baik</code>).</dd>
          <dt>INT ("MA'AF, PAK!")</dt><dd>Kartu Interupsi instan saat rival memainkan Tag yang cocok.</dd>
          <dt>Kontradiksi</dt><dd>Debuff ketika Kelalaian tertutup di Tahap 2 memiliki Tag sama dengan Kinerja/Aksi Tahap 1 (Ringan = batal Combo/F1, Berat = batal Aksi &amp; Proyek -1, Fatal = Kinerja -1 KPI &amp; 0 Rep).</dd>
          <dt>Laporan Konsisten</dt><dd>Presentasi tanpa Kontradiksi (0 Tag cocok) yang meredam <code>+1 KPI</code> &amp; <code>+1 Rep</code> (maks 0) dari 1 Kelalaian pertama.</dd>
          <dt>Memo &amp; Proyek Triwulan</dt><dd>Buff/Debuff acak sekaligus Proyek Bersama Wajib (<code>#Tag</code>) tiap triwulan (<code>+3/+4 Rep</code> sukses, kontributor <code>+2 KPI +1 Bonus</code>, numpang nama <code>-1/-2 KPI</code>).</dd>
          <dt>OKR Rahasia</dt><dd>Misi pribadi rahasia tiap triwulan dengan reward langsung saat tercapai.</dd>
          <dt>SP3</dt><dd>Surat Peringatan pertama (<code>KPI → 4</code>, Bonus → <code>0</code>) di Q1–Q3; tidak berlaku di Q4.</dd>
          <dt>Sticky Note</dt><dd>Status fisik (<code>[REVISI]</code>, <code>[DIINCER BOS]</code>, <code>[LEMBUR]</code>, <code>[BEKU BUDGET]</code>) yang dicopot dengan Kinerja bertag sama.</dd>
        </dl>
      `
    }
  ]
};
