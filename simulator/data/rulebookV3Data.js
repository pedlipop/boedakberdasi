// Boedak Berdasi — Rulebook v3.1 (Meja Kerja + Deck per Departemen + Tumpukan Rapat) Data Module
window.BoedakRulebookV3 = {
  version: 'v3.1 · Meja Kerja & Tumpukan Rapat',
  pdfUrl: 'Boedak_Berdasi_Rulebook_v3.pdf',
  subtitle: 'Versi final playtest fisik: Playmat Meja Kerja A4 (ala Yu-Gi-Oh), Deck Pribadi per Departemen (50/50), Kartu Kotak 1:1 (65×65 mm), KPI Cap 10, & Tumpukan Tengah!',
  meta: [
    { label: 'Creator', val: 'Fadli (pedlipop)' },
    { label: 'Format Kartu', val: 'Kotak 1:1 (65×65 mm · 12 kartu/A4)' },
    { label: 'Total Turn', val: '4Q × Jumlah Pemain (Layout U-Shape · ~35–45 mnt)' },
    { label: 'Skala', val: 'KPI 0–10 (Start 6) · Rep 0–15 (Start 10) · Meja+Tangan = 6 Kartu' }
  ],
  sections: [
    {
      id: 'rb3-intro',
      num: '01',
      title: 'Ringkasan 1 Menit & Menang/Kalah',
      short: 'Ringkasan & Menang/Kalah',
      html: `
        <p>Kalian adalah <strong>Manajer Departemen</strong> yang duduk melingkar <strong>U-Shape</strong> menghadap Papan Meja Direksi. Tiap pemain memiliki <strong>Deck Pribadi Departemen (12 kartu kotak 1:1)</strong> dan <strong>Playmat Meja Kerja A4</strong> untuk menyiapkan kartu secara <strong>TERTUTUP</strong> (<em>Baris Depan Siap Maju + Baris Belakang SET Jebakan</em> — hanya pemilik meja yang boleh intip!). Saat rapat, kalian <strong>membuka &amp; memajukan kartu DARI MEJA KERJA ke Tumpukan Tengah</strong> secara berurutan, menerbitkan <strong>Memo</strong> lewat kombo <code>Kinerja + Aksi</code>, dan membalik <strong>Interupsi <em>"MA'AF, PAK!"</em></strong>—dengan konsekuensi menarik <strong>1 Kelalaian tertutup</strong> yang dibuka barengan sebelum turn berikutnya!</p>
        <div class="rb-grid-2">
          <div class="rb-callout ok">
            <strong>🏆 Menang Penuh (Grup &amp; Individu)</strong>
            <p>Bertahan hingga akhir <strong>Q4</strong> (<code>KPI &gt; 0</code>) <strong>DAN</strong> Reputasi Perusahaan minimal <strong>Stabil (<code>8–15</code>)</strong>. <em>(Evaluasi <code>4–7</code> = Menang Parsial bila lolos Final Cut Q4.)</em></p>
          </div>
          <div class="rb-callout danger">
            <strong>💀 Kalah Individu / Grup</strong>
            <p><strong>Individu:</strong> <code>KPI = 0</code> tanpa SP3, Layoff Crisis, atau gugur <em>Final Cut RUPS Q4</em> (<code>KPI ≤ 3</code>).<br/><strong>Grup:</strong> Perusahaan berakhir di <strong>Krisis (<code>1–3</code>)</strong> atau semua dipecat.</p>
          </div>
        </div>
      `
    },
    {
      id: 'rb3-dept',
      num: '02',
      title: 'Deck Pribadi per Departemen (50/50) & Metrik',
      short: 'Deck Dept (50/50) & KPI',
      html: `
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Departemen</th><th>Deck Pribadi (12 Kartu 1:1 · Rasio 50/50)</th><th>Peran &amp; Jurus Khas</th></tr></thead>
            <tbody>
              <tr><td><strong>📄 Legal / IT</strong></td><td><strong><code>6 #Dokumen</code></strong> + 2 #Pol + 2 #Ops + 2 #Keu</td><td>Arsip, pertahanan &amp; lempar <code>[REVISI]</code></td></tr>
              <tr><td><strong>🗣️ Marketing / PR</strong></td><td><strong><code>6 #Politisi</code></strong> + 2 #Dok + 2 #Ops + 2 #Keu</td><td>Lobi, curi kredit &amp; <code>[DIINCER BOS]</code></td></tr>
              <tr><td><strong>⚙️ Operasional</strong></td><td><strong><code>6 #Operasional</code></strong> + 2 #Dok + 2 #Pol + 2 #Keu</td><td>Penyelamat Reputasi &amp; <code>[LEMBUR]</code></td></tr>
              <tr><td><strong>💰 Finance</strong></td><td><strong><code>6 #Keuangan</code></strong> + 2 #Dok + 2 #Pol + 2 #Ops</td><td>Bonus, efisiensi &amp; <code>[BEKU BUDGET]</code></td></tr>
              <tr><td><strong>👔 HRD</strong> <em>(P5)</em></td><td><strong><code>4 #Dok + 4 #Pol</code></strong> + 2 #Ops + 2 #Keu</td><td>Etika, sidak &amp; Interupsi</td></tr>
              <tr><td><strong>📈 Sales</strong> <em>(P6)</em></td><td><strong><code>4 #Keu + 4 #Ops</code></strong> + 2 #Dok + 2 #Pol</td><td>Closing agresif &amp; kejar KPI</td></tr>
            </tbody>
          </table>
        </div>
        <div class="rb-grid-2">
          <div class="rb-callout info">
            <strong>👤 KPI Manajer (Cap 10 · Start 6)</strong>
            <ul>
              <li><code>8–10</code> <strong>Aman:</strong> Payday <code>+2B + 1 Kartu</code></li>
              <li><code>4–7</code> <strong>Pengawasan (Start 6):</strong> Payday <code>+1B + 1 Kartu</code></li>
              <li><code>1–3</code> <strong>Kritis:</strong> Payday <code>+1B</code> · Rawan Final Cut Q4</li>
              <li><code>0</code> <strong>SP3</strong> Q1–Q3 (→ <code>3</code>) · <strong>FIRED</strong> di Q4!</li>
            </ul>
          </div>
          <div class="rb-callout info">
            <strong>🏢 Reputasi Perusahaan (Cap 15 · Start 10)</strong>
            <ul>
              <li><code>13–15</code> <strong>Sangat Baik</strong> (Bebas Final Cut Q4)</li>
              <li><code>8–12</code> <strong>Stabil</strong> (Start <code>10</code> · Target Menang)</li>
              <li><code>4–7</code> <strong>Evaluasi</strong> (Menang Parsial)</li>
              <li><code>1–3</code> <strong>Krisis</strong> · <code>&lt; 2</code> = <strong>Corporate Crisis!</strong></li>
            </ul>
          </div>
        </div>
        <p><strong>Setup Awal:</strong> Tarik <strong>6 kartu</strong> dari Deck Pribadimu → pasang <strong>3 kartu TERTUTUP ke Playmat Meja Kerja</strong> (Baris Depan Siap Maju / Baris Belakang <code>SET</code> Jebakan — hanya Anda yang boleh intip!), sisakan <strong>3 kartu di Tangan</strong>! Deck Kelalaian (16 kartu) taruh tertutup di Papan Tengah.</p>
      `
    },
    {
      id: 'rb3-turnflow',
      num: '03',
      title: 'Alur 1 Turn (4 Fase Cepat — Anti-Debat!)',
      short: 'Alur 1 Turn (4 Fase)',
      html: `
        <div class="rb-steps-flow">
          <div class="rb-step-box">
            <span class="rb-step-tag">FASE 1</span>
            <strong>Kabar Pimpinan — Roll D6 Situasi</strong>
            <p>Lempar D6 → buka 1–2 Situasi. <strong>Aturan 2 Situasi:</strong> jika 2 Situasi terbuka, efek keduanya jalan dan <strong>kedua <code>#Tag</code>-nya sah sebagai Tag Fokus</strong>!</p>
          </div>
          <div class="rb-step-box">
            <span class="rb-step-tag">FASE 2</span>
            <strong>Tumpukan Rapat (Majukan DARI MEJA KERJA!)</strong>
            <p>Majukan 1 kartu dari Baris Depan Meja Kerja ke Tumpukan Tengah (atau Combo 2 kartu se-Tag → <strong>Terbit Memo!</strong>). Kinerja beda Tag → <strong>+1 Kelalaian Tertutup</strong>. Aksi bebas beda Tag (tak masuk Audit). Interupsi <em>"MA'AF, PAK!"</em> dibuka dari Slot <code>SET</code> di luar giliran (maks 1/Kinerja, taruh menyamping) → <strong>+1 Kelalaian Tertutup</strong>. <strong>Ronde Lembur</strong> dijalankan di akhir Fase 2!</p>
          </div>
        </div>
        <div class="rb-steps-flow">
          <div class="rb-step-box">
            <span class="rb-step-tag red">FASE 3</span>
            <strong>Buka Kelalaian &amp; Poker Tumpukan (Flush · Straight · Double)</strong>
            <p>Buka Kelalaian tertunda bersamaan (Tag cocok Interupsi = <code>-1 KPI</code> ekstra; penyambung Straight bebas Kelalaian beda Tag!). <strong>Poker Tumpukan:</strong> <strong>FLUSH</strong> (4+ Tag sama = <code>+2/+3 Rep</code> &amp; <code>+1 KPI</code>) · <strong>STRAIGHT</strong> (4 berurutan <code>[1]#Dok→[2]#Ops→[3]#Keu→[4]#Pol</code> mulai dari Tag Situasi = <code>+2 Rep</code> &amp; <code>+1B</code>) · <strong>DOUBLE</strong> (2+2 = <code>+1 Rep</code>) · <strong>BUNTU</strong> (<code>-1 Rep</code>)!</p>
          </div>
          <div class="rb-step-box">
            <span class="rb-step-tag">FASE 4</span>
            <strong>Arsip, Tarik &amp; Susun Ulang Meja Kerja</strong>
            <p>Kartu di tumpukan kembali ke <strong>Arsip Pribadi</strong> pemiliknya. Tarik dari Deck Pribadi (kocok ulang Arsip bila habis!) sampai total <strong>Meja Kerja + Tangan = 6 Kartu</strong> (Q4: 5 Kartu), lalu susun ulang Meja Kerjamu!</p>
          </div>
        </div>
      `
    },
    {
      id: 'rb3-memo',
      num: '04',
      title: '4 Kombo Memo (Maks 1 Memo Aktif / Pemain)',
      short: 'Kombo Memo & Lembur',
      html: `
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Kombo Tag</th><th>Memo</th><th>Efek Saat Menempel</th><th>Cara Copot</th></tr></thead>
            <tbody>
              <tr><td><code>#Dok + #Dok</code></td><td><span class="rb-sticky-pill">REVISI</span></td><td>Putar <code>90°</code> 1 kartu Meja Kerja target (<code>-1 KPI</code> saat maju) / Kinerja non-<code>#Dok</code> <code>-1 KPI</code>.</td><td>Main Kinerja <code>#Dokumen</code></td></tr>
              <tr><td><code>#Pol + #Pol</code></td><td><span class="rb-sticky-pill">DIINCER BOS</span></td><td>Turn depan: Target otomatis jadi sasaran <strong>Tunjuk Bos (Acak)</strong>.</td><td>Setelah kena / Kinerja <code>#Pol</code></td></tr>
              <tr><td><code>#Ops + #Ops</code></td><td><span class="rb-sticky-pill">LEMBUR</span></td><td><strong>Ronde Lembur (Akhir Fase 2):</strong> Wajib majukan <strong>1 kartu ekstra</strong> dari Meja Kerja!</td><td>Selesai main kartu ekstra</td></tr>
              <tr><td><code>#Keu + #Keu</code></td><td><span class="rb-sticky-pill">BEKU BUDGET</span></td><td>Turn depan: Target tidak bisa memakai Token Bonus.</td><td>Main Kinerja <code>#Keuangan</code></td></tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: 'rb3-escalation',
      num: '05',
      title: 'Eskalasi Q1–Q4, Bonus, Etika & Crisis',
      short: 'Eskalasi Q1–Q4 & Bonus',
      html: `
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead><tr><th>Triwulan</th><th>Turn</th><th>Meja+Tangan</th><th>Aturan Khusus</th><th>SP3</th><th>Akhir Q</th></tr></thead>
            <tbody>
              <tr><td><strong>Q1 · Masa Percobaan</strong></td><td><code>P</code> Turn</td><td>6 Kartu</td><td>Situasi lunak (penalti maks <code>-1</code>)</td><td>Aktif</td><td><code>+1 Bonus</code></td></tr>
              <tr><td><strong>Q2 · Tekanan Naik</strong></td><td><code>P</code> Turn</td><td>6 Kartu</td><td>Situasi normal</td><td>Aktif</td><td><code>+1 Bonus</code></td></tr>
              <tr><td><strong>Q3 · Musim Efisiensi</strong></td><td><code>P</code> Turn</td><td>6 Kartu</td><td>Situasi eskalasi (<code>-1 KPI</code> ekstra)</td><td>Aktif</td><td><code>+2 Bonus</code></td></tr>
              <tr><td><strong>Q4 · Mode RUPS</strong></td><td><code>P</code> Turn</td><td><strong>5 Kartu</strong></td><td><strong>Sorotan RUPS</strong> (KPI terendah <code>-1 KPI</code>/turn) + <strong>Final Cut (<code>KPI ≤ 3</code>)</strong></td><td><strong>MATI!</strong></td><td><strong>End Game</strong></td></tr>
            </tbody>
          </table>
        </div>
        <ul>
          <li><strong>Token Bonus:</strong> <code>1B</code> = Tarik +1 Kartu (boleh langsung pasang ke Meja!) · <code>3B</code> = Scry 3 ambil 1 · <strong>Sogok Pemain</strong> bebas · <code>5B</code> = <strong>Sogok Boss</strong> (1/3 → KPI <code>8</code> Aman; gagal → Bonus <code>0</code> + 2 Kelalaian tertutup!).</li>
          <li><strong>Etika Bicara:</strong> Panggil <strong>"Bapak"</strong>, salam pembuka, tutup <strong>"Terima kasih"</strong>, teriak <strong>"Maaf, Pak!"</strong> saat Interupsi (lupa = <code>-1B</code> / <code>+1 Kel</code>).</li>
          <li><strong>Corporate Crisis (<code>Rep &lt; 2</code>):</strong> Layoff (<code>Q1: ≤2 SP3, Q2: ≤3, Q3: ≤4, Q4: KPI terendah</code>) → Rep reset ke <code>6</code>.</li>
        </ul>
      `
    }
  ]
};
