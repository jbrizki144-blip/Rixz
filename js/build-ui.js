// =============================================
//  Xrixx AI — UI Builder (HTML via JS)
//  Dijalankan SEBELUM script.js
// =============================================
(function buildUI(){
  const root = document.body;
  function html(str){
    const tpl = document.createElement('template');
    tpl.innerHTML = str.trim();
    return tpl.content;
  }

  // ---------- LANDING ----------
  root.appendChild(html(`
    <div id="landing">
      <canvas id="bubble-canvas"></canvas>
      <div class="hero">
        <div class="welcome-sub">Welcome to</div>
        <div class="title-main">Xrixz <span class="dot-word">AI</span></div>
        <div class="subtitle">✨ Asisten pintar dengan tampilan ceria — belajar & ngoding jadi seru! ✨</div>
        <button class="cta" onclick="handleStart()">🚀 Mulai</button>
        <div class="powered">Powered by <span>Rixz Dev</span></div>
      </div>
    </div>
  `));

  // ---------- AUTH ----------
  root.appendChild(html(`
    <div id="auth">
      <div class="auth-card">
        <div class="auth-title">🎨 Masuk / Daftar</div>
        <div class="auth-tabs">
          <button class="auth-tab active" id="tabLogin" onclick="switchAuth('login')">Masuk</button>
          <button class="auth-tab" id="tabRegister" onclick="switchAuth('register')">Daftar</button>
        </div>
        <form id="loginForm" onsubmit="handleLogin(event)">
          <div class="auth-field"><label>Username atau Email</label><input type="text" id="loginUser" autocomplete="username" placeholder="ketik username / email..."></div>
          <div class="auth-field"><label>Password</label><input type="password" id="loginPass" autocomplete="current-password" placeholder="ketik password..."></div>
          <button type="submit" class="auth-submit">🚀 Masuk</button>
          <div class="auth-msg" id="loginMsg"></div>
        </form>
        <form id="registerForm" onsubmit="handleRegister(event)" style="display:none">
          <div class="auth-field"><label>Username</label><input type="text" id="registerUser" autocomplete="username" placeholder="ketik username..."></div>
          <div class="auth-field"><label>Email</label><input type="email" id="registerEmail" autocomplete="email" placeholder="ketik email..."></div>
          <div class="auth-field"><label>Password</label><input type="password" id="registerPass" autocomplete="new-password" placeholder="ketik password..."></div>
          <button type="submit" class="auth-submit" id="registerBtn">📨 Kirim Kode Verifikasi</button>
          <div class="auth-msg" id="registerMsg"></div>
          <div class="code-box" id="codeBox">
            <div class="cb-label">🔐 Kode Verifikasi Kamu</div>
            <div class="cb-code" id="codeDisplay">------</div>
            <div class="cb-note">Ketik kode ini di kolom bawah</div>
          </div>
          <div id="verifyForm" style="display:none">
            <div class="auth-field"><label>Kode Verifikasi</label><input type="text" id="verifyCode" inputmode="numeric" maxlength="6" placeholder="ketik 6 digit kode..." autocomplete="one-time-code"></div>
            <button type="button" class="auth-submit" onclick="handleVerify()">✅ Verifikasi & Masuk</button>
            <div class="auth-msg" id="verifyMsg"></div>
          </div>
        </form>
        <div class="auth-note">🔒 Password admin diatur oleh pengelola sistem.</div>
      </div>
    </div>
  `));

  // ---------- MAINTENANCE ----------
  root.appendChild(html(`
    <div id="maintenance-overlay">
      <div class="maint-card">
        <span class="m-icon">🔧</span>
        <h3>Sedang Maintenance</h3>
        <p id="maintMessage">Xrixz AI sedang dalam perbaikan. Mohon tunggu beberapa saat ya.</p>
      </div>
    </div>
  `));

  // ---------- TOMBOL KEMBALI ----------
  root.appendChild(html(`
    <button class="kembali-btn" id="kembaliBtn" onclick="backToLobby()" style="display:none">
      <span class="kb-icon">⬅️</span> Kembali ke Dashboard
    </button>
  `));

  // ---------- LOBBY ----------
  root.appendChild(html(`
    <div id="lobby">
      <div class="lobby-top"><div class="lobby-brand"><span class="icon">🎨</span> Xrixz AI</div></div>
      <div class="lobby-body"><div class="lobby-inner">
        <div class="broadcast-banner" id="broadcastBanner">
          <button class="bc-close" onclick="dismissBroadcast()">×</button>
          <div class="bc-head">📢 Pengumuman</div>
          <div class="bc-text" id="broadcastText"></div>
        </div>

        <div class="lobby-title">Dashboard 🏠</div>
        <div class="lobby-sub">Pilih ruang untuk mulai ngobrol</div>

        <div class="kotak-khusus">
          <div class="kk-item"><span class="kk-icon">👤</span><span class="kk-label">Nama</span><span class="kk-value" id="kkNama">guest</span><span class="kk-sub" id="kkRole">User</span></div>
          <div class="kk-item"><span class="kk-icon">🔋</span><span class="kk-label">Baterai</span><span class="kk-value" id="kkBattery">—%</span><div class="battery-bar"><div class="battery-fill" id="kkBatteryFill" style="width:0%"></div></div><span class="kk-sub" id="kkBatteryStatus">Mendeteksi baterai...</span></div>
          <div class="kk-item"><span class="kk-icon">🕒</span><span class="kk-label">Jam</span><span class="kk-value rgb-text" id="kkJam">--:--:--</span><span class="kk-sub" id="kkTanggal">Memuat tanggal...</span></div>
        </div>

        <div class="dash-story-bar">
          <div class="dash-story-head"><div class="dash-story-title"><span class="ds-icon">📖</span> Story Semua User</div></div>
          <div class="dash-story-scroll" id="dashStoryScroll"></div>
        </div>

        <div class="update-block" id="updateBlock">
          <div class="up-head"><span class="up-icon">📦</span><span>Update Tambahan</span></div>
          <div class="up-list" id="updateList"></div>
          <div class="up-add-row" id="updateAddRow">
            <input type="text" id="updateInput" placeholder="Tulis update tambahan... (khusus admin)" disabled>
            <button class="up-add-btn" id="updateAddBtn" onclick="addUpdate()" disabled>➕ Tambah</button>
          </div>
          <div class="up-note" id="updateNote">🔒 Hanya admin yang bisa menambah/mengedit teks update.</div>
        </div>

        <div class="lobby-grid">
          <div class="lobby-card" onclick="openRoom('chat')"><div class="lobby-icon">💻</div><h3>AI Coding</h3><p>Tanya apa aja soal coding — error, algoritma, project, semua bisa!</p><span class="tag">✨ ONLINE</span></div>
          <div class="lobby-card guru-card" onclick="openRoom('guru')"><div class="guru-3d-wrap"><div class="guru-cube"><div class="guru-face front">🎓</div><div class="guru-face back">📚</div><div class="guru-face right">🧠</div><div class="guru-face left">✏️</div><div class="guru-face top">💡</div><div class="guru-face bottom">🌟</div></div></div><h3>AI Guru</h3><p>Guru virtual 3D yang seru! Tanya pelajaran, PR, atau konsep sulit.</p><span class="tag">🎓 3D</span></div>
          <div class="lobby-card global-card" onclick="openRoom('global')"><div class="global-icon">🌍</div><h3>Chat Global</h3><p>Ngobrol bareng semua user Xrixz AI! Bisa lihat story & chat pribadi.</p><span class="tag">🌍 GLOBAL</span></div>
          <div class="lobby-card dm-card" onclick="openRoom('dm')"><div class="dm-icon">💬</div><h3>Chat Pribadi</h3><p>Chat pribadi dengan user lain. Klik user untuk mulai ngobrol.</p><span class="tag">💬 DM</span></div>
          <div class="lobby-card tools-card" onclick="openRoom('tools')"><div class="tools-icon">🛠️</div><h3>Tools</h3><p>Cari lirik lagu, cek nomor, HD foto, foto live di sini!</p><span class="tag">🧰 TOOLS</span></div>
          <div class="lobby-card" onclick="openRoom('history')"><div class="lobby-icon">🕘</div><h3>Riwayat</h3><p>Lihat semua percakapan kamu sama AI yang tersimpan di sini.</p><span class="tag">📖 LOG</span></div>
          <div class="lobby-card" onclick="openRoom('owner')"><div class="lobby-icon">👑</div><h3>Owner</h3><p>Kenalan sama pembuat Xrixz AI — Rixz Dev.</p><span class="tag">👤 INFO</span></div>
          <div class="lobby-card" onclick="openRoom('about')"><div class="lobby-icon">📖</div><h3>Tentang</h3><p>Tentang aplikasi Xrixz AI dan fitur-fiturnya.</p><span class="tag">ℹ️ README</span></div>
          <div class="lobby-card akun-card" onclick="openRoom('akun')"><div class="akun-icon">👤</div><h3>Akun Saya</h3><p>Ganti password, edit profil, foto profil, dan hapus akun.</p><span class="tag">🔐 AKUN</span></div>
          <div class="lobby-card admin-card" id="adminLobbyCard" style="display:none" onclick="openRoom('admin')"><div class="admin-icon">👑</div><h3>Admin Panel</h3><p>Kelola user, blokir, add admin, maintenance, broadcasting!</p><span class="tag">🔐 ADMIN ONLY</span></div>
        </div>

        <div class="lobby-footer">Powered by <span>Rixz Dev</span></div>
      </div></div>
      <div class="contact-bar" onclick="toggleContact()"><span class="dot"></span>📡 Kontak</div>
    </div>
  `));

  // ---------- DASHBOARD ----------
  root.appendChild(html(`
    <div id="dashboard">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header"><div class="logo">🎨 Xrixz AI</div><div class="path">workspace · v7.2</div></div>
        <div class="section-label">── Ruang</div>
        <div class="nav-item active" data-page="chat">💻 AI Coding</div>
        <div class="nav-item guru-nav" data-page="guru">🎓 AI Guru</div>
        <div class="nav-item global-nav" data-page="global">🌍 Chat Global</div>
        <div class="nav-item dm-nav" data-page="dm">💬 Chat Pribadi</div>
        <div class="nav-item tools-nav" data-page="tools">🛠️ Tools</div>
        <div class="nav-item" data-page="history">🕘 Riwayat</div>
        <div class="section-label">── Akun</div>
        <div class="nav-item akun-nav" data-page="akun">👤 Akun Saya</div>
        <div class="nav-item" data-page="settings">⚙️ Pengaturan</div>
        <div class="section-label">── Info</div>
        <div class="nav-item" data-page="owner">👑 Owner</div>
        <div class="nav-item" data-page="about">📖 Tentang</div>
        <div class="section-label admin-only-nav" style="display:none">── Admin</div>
        <div class="nav-item admin-nav admin-only-nav" data-page="admin" style="display:none">👑 Admin Panel</div>
        <div class="section-label" style="margin-top:auto">── Sistem</div>
        <div class="nav-item" onclick="backToLobby()">🏠 Dashboard</div>
        <div class="nav-item" onclick="logout()">🚪 Logout</div>
        <div class="sidebar-footer">Powered by <span>Rixz Dev</span></div>
      </aside>

      <div class="main">
        <div class="topbar">
          <button class="hamburger" onclick="toggleSidebar()">☰</button>
          <div class="tab" id="activeTab">💻 AI Coding</div>
          <div class="topbar-info"><span id="topbarServer">160.19.167.234:10717</span><span class="topbar-user" id="topbarUser">guest</span><span class="online">online</span></div>
        </div>

        <div class="page active" id="page-chat">
          <div class="chat-container" id="chatContainer"></div>
          <div class="chat-input-wrap">
            <form class="chat-input-box" onsubmit="handleSubmit(event)">
              <span class="prompt">💻</span>
              <textarea id="chatInput" placeholder="Tanya coding atau apa aja... (Enter kirim, Shift+Enter baris baru)" rows="1"></textarea>
              <button type="submit" class="send-btn" id="sendBtn">Kirim</button>
            </form>
          </div>
        </div>

        <div class="page" id="page-guru">
          <div class="guru-banner"><div class="guru-mascot">🎓</div><div class="guru-banner-text"><b>AI Guru</b> — guru virtual 3D. Tanya pelajaran, PR, atau konsep sulit apa aja!</div></div>
          <div class="chat-container" id="guruContainer"></div>
          <div class="chat-input-wrap">
            <form class="chat-input-box guru-focus" onsubmit="handleGuruSubmit(event)">
              <span class="prompt">🎒</span>
              <textarea id="guruInput" placeholder="Tanya pelajaran... (Enter kirim)" rows="1"></textarea>
              <button type="submit" class="send-btn guru-send" id="guruSendBtn">Tanya</button>
            </form>
          </div>
        </div>

        <div class="page" id="page-global">
          <div class="global-banner"><div class="global-mascot">🌍</div><div class="global-banner-text"><b>Chat Global</b> — ngobrol bareng semua user Xrixz AI. Klik nama user untuk chat pribadi.</div></div>
          <div class="global-story-bar" id="globalStoryBar"></div>
          <div class="global-chat-container" id="globalContainer"></div>
          <div class="global-input-wrap">
            <form class="chat-input-box global-focus" onsubmit="handleGlobalSubmit(event)">
              <span class="prompt">🌍</span>
              <textarea id="globalInput" placeholder="Tulis pesan ke Chat Global... (Enter kirim)" rows="1"></textarea>
              <button type="submit" class="send-btn global-send" id="globalSendBtn">Kirim</button>
            </form>
          </div>
        </div>

        <div class="page" id="page-dm">
          <div class="dm-banner"><div class="dm-mascot">💬</div><div class="dm-banner-text"><b>Chat Pribadi</b> — ngobrol berdua sama user lain. Pilih user di kiri untuk mulai.</div></div>
          <div class="dm-layout">
            <div class="dm-sidebar" id="dmSidebar">
              <div class="dm-sidebar-head">👥 Daftar User</div>
              <div id="dmUserList"></div>
            </div>
            <div class="dm-main" id="dmMain">
              <div class="dm-empty-chat" id="dmEmptyChat"><div class="dm-e-icon">💬</div><div class="dm-e-text">Pilih user di kiri untuk mulai chat pribadi.</div></div>
              <div id="dmChatWrap" style="display:none;flex:1;flex-direction:column;overflow:hidden">
                <div class="dm-head"><div class="dmh-avatar" id="dmHeadAvatar">?</div><div><div class="dmh-name" id="dmHeadName">-</div><div class="dmh-sub">Chat pribadi</div></div></div>
                <div class="dm-chat-container" id="dmChatContainer"></div>
                <div class="chat-input-wrap">
                  <form class="chat-input-box dm-focus" onsubmit="handleDmSubmit(event)">
                    <span class="prompt">💬</span>
                    <textarea id="dmInput" placeholder="Tulis pesan pribadi... (Enter kirim)" rows="1"></textarea>
                    <button type="submit" class="send-btn dm-send" id="dmSendBtn">Kirim</button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="page" id="page-tools">
          <div class="tools-wrap">
            <div class="tool-page active" id="tool-home">
              <h2>🛠️ Tools</h2>
              <p class="subtitle">Pilih kartu di bawah ini untuk membuka tool-nya</p>
              <div class="tools-grid">
                <div class="tool-card" onclick="openTool('lyrics')"><div class="t-icon">🎵</div><div class="t-label">Lyrik Lagu</div><div class="t-value">Cari Lirik</div><div class="t-sub">Cari lirik lagu favorit kamu</div></div>
                <div class="tool-card" onclick="openTool('ceknomor')"><div class="t-icon">📱</div><div class="t-label">Cek Nomor</div><div class="t-value">Operator</div><div class="t-sub">Cek operator nomor HP</div></div>
                <div class="tool-card" onclick="openTool('hdfoto')"><div class="t-icon">🖼️</div><div class="t-label">HD Foto</div><div class="t-value">Upscale HD</div><div class="t-sub">Perjelas foto jadi HD</div></div>
                <div class="tool-card" onclick="openTool('fotolive')"><div class="t-icon">🎞️</div><div class="t-label">Foto Live</div><div class="t-value">Live Photo</div><div class="t-sub">Bikin foto jadi live</div></div>
              </div>
            </div>

            <div class="tool-page" id="tool-lyrics">
              <button class="tool-back" onclick="closeTool()">← Kembali ke Tools</button>
              <div class="lyrics-section">
                <div class="lyrics-head"><span class="icon">🎵</span><h3>Lyrik Lagu</h3></div>
                <form class="lyrics-form" onsubmit="handleLyrics(event)">
                  <input type="text" id="lyricsInput" placeholder="Cari judul lagu... (contoh: Hujan Bulan Juni / Amanda)" autocomplete="off">
                  <button type="submit" class="lyrics-btn" id="lyricsBtn">🔍 Cari Lirik</button>
                </form>
                <div class="lyrics-result" id="lyricsResult"><div class="placeholder">🎶 Ketik judul lagu di atas, nanti liriknya muncul di sini.</div></div>
              </div>
            </div>

            <div class="tool-page" id="tool-ceknomor">
              <button class="tool-back" onclick="closeTool()">← Kembali ke Tools</button>
              <div class="ceknomor-section">
                <div class="ceknomor-head"><span class="icon">📱</span><h3>Cek Nomor Operator</h3></div>
                <form class="ceknomor-form" onsubmit="handleCekNomor(event)">
                  <input type="tel" id="ceknomorInput" placeholder="Contoh: 085791115059" autocomplete="off">
                  <button type="submit" class="ceknomor-btn" id="ceknomorBtn">🔍 Cek Nomor</button>
                </form>
                <div class="ceknomor-result" id="ceknomorResult"><div class="placeholder">📱 Ketik nomor HP di atas, nanti operatornya muncul di sini.</div></div>
              </div>
            </div>

            <div class="tool-page" id="tool-hdfoto">
              <button class="tool-back" onclick="closeTool()">← Kembali ke Tools</button>
              <div class="imagetool-section">
                <div class="imagetool-head"><span class="icon">🖼️</span><h3>HD Foto</h3></div>
                <form class="imagetool-form" onsubmit="handleHdFoto(event)">
                  <input type="url" id="hdfotoInput" placeholder="Tempel URL gambar... (https://...)" autocomplete="off">
                  <button type="submit" class="imagetool-btn" id="hdfotoBtn">✨ HD Kan</button>
                </form>
                <div class="imagetool-result" id="hdfotoResult"><div class="placeholder">🖼️ Tempel URL gambar di atas, nanti hasil HD-nya muncul di sini.</div></div>
              </div>
            </div>

            <div class="tool-page" id="tool-fotolive">
              <button class="tool-back" onclick="closeTool()">← Kembali ke Tools</button>
              <div class="imagetool-section">
                <div class="imagetool-head"><span class="icon">🎞️</span><h3>Foto Live</h3></div>
                <form class="imagetool-form" onsubmit="handleFotoLive(event)">
                  <input type="url" id="fotoliveInput" placeholder="Tempel URL gambar... (https://...)" autocomplete="off">
                  <button type="submit" class="imagetool-btn" id="fotoliveBtn">🎞️ Bikin Live</button>
                </form>
                <div class="imagetool-result" id="fotoliveResult"><div class="placeholder">🎞️ Tempel URL gambar di atas, nanti hasil live-nya muncul di sini.</div></div>
              </div>
            </div>
          </div>
        </div>

        <div class="page" id="page-akun">
          <div class="akun-wrap">
            <h2>👤 Akun Saya</h2>
            <p class="subtitle">Kelola akun kamu di sini — ganti password, edit profil, foto profil, dan lainnya</p>
            <div class="akun-hero">
              <div class="akun-avatar-lg" id="akunAvatar">?</div>
              <div class="akun-hero-info">
                <h3><span id="akunUsername">-</span> <span class="akun-role-badge" id="akunRoleBadge">USER</span></h3>
                <div class="akun-email" id="akunEmail">-</div>
              </div>
            </div>
            <div class="akun-section">
              <h3>📋 Info Akun</h3>
              <div class="akun-info-grid">
                <div class="akun-info-item"><div class="ai-label">Username</div><div class="ai-value" id="akunInfoUsername">-</div></div>
                <div class="akun-info-item"><div class="ai-label">Email</div><div class="ai-value" id="akunInfoEmail">-</div></div>
                <div class="akun-info-item"><div class="ai-label">Role</div><div class="ai-value" id="akunInfoRole">-</div></div>
                <div class="akun-info-item"><div class="ai-label">Status</div><div class="ai-value" id="akunInfoStatus">-</div></div>
              </div>
            </div>
            <div class="akun-section">
              <h3>📷 Foto Profil</h3>
              <div class="akun-form-row">
                <label>Upload Foto Profil (dari file)</label>
                <div class="file-upload-row">
                  <label class="file-upload-label">📁 Pilih Foto Profil<input type="file" id="profilePhotoFile" accept="image/*" onchange="previewProfilePhoto(event)"></label>
                  <img class="file-upload-preview" id="profilePhotoPreview">
                </div>
              </div>
              <button class="akun-btn" onclick="saveProfilePhoto()">💾 Simpan Foto Profil</button>
              <div class="akun-msg" id="profilePhotoMsg"></div>
            </div>
            <div class="akun-section">
              <h3>🔐 Ganti Password</h3>
              <div class="akun-form-row"><label>Password Lama</label><input type="password" id="oldPassword" placeholder="ketik password lama..."></div>
              <div class="akun-form-row"><label>Password Baru</label><input type="password" id="newPassword" placeholder="ketik password baru (min 6 karakter)..."></div>
              <div class="akun-form-row"><label>Konfirmasi Password Baru</label><input type="password" id="confirmPassword" placeholder="ketik ulang password baru..."></div>
              <button class="akun-btn" onclick="changePassword()">🔑 Simpan Password Baru</button>
              <div class="akun-msg" id="passwordMsg"></div>
            </div>
            <div class="akun-section">
              <h3>✏️ Edit Profil</h3>
              <div class="akun-form-row"><label>Email</label><input type="email" id="editEmail" placeholder="ketik email baru..."></div>
              <button class="akun-btn" onclick="editProfile()">💾 Simpan Perubahan</button>
              <div class="akun-msg" id="profileMsg"></div>
            </div>
            <div class="akun-section" style="border-color:rgba(220,38,38,.2);background:#fef2f2">
              <h3 style="color:#dc2626">⚠️ Zona Berbahaya</h3>
              <p style="color:var(--text-muted);font-size:.85rem;margin-bottom:14px;font-weight:500">Hapus akun kamu secara permanen. Semua data termasuk riwayat chat akan hilang.</p>
              <div class="akun-form-row"><label>Ketik password kamu untuk konfirmasi</label><input type="password" id="deletePassword" placeholder="ketik password..."></div>
              <button class="akun-btn danger" onclick="deleteAccount()">🗑️ Hapus Akun</button>
              <div class="akun-msg" id="deleteMsg"></div>
            </div>
          </div>
        </div>

        <div class="page" id="page-admin">
          <div class="admin-wrap">
            <h2>👑 Admin Panel</h2>
            <p class="subtitle">Kelola semua user dan pengaturan sistem</p>
            <div class="admin-tabs">
              <button class="admin-tab active" data-panel="stats" onclick="switchAdminPanel('stats')">📊 Statistik</button>
              <button class="admin-tab" data-panel="users" onclick="switchAdminPanel('users')">👥 Lihat User</button>
              <button class="admin-tab" data-panel="block" onclick="switchAdminPanel('block')">🚫 Blok User</button>
              <button class="admin-tab" data-panel="addadmin" onclick="switchAdminPanel('addadmin')">➕ Add Admin</button>
              <button class="admin-tab" data-panel="maintenance" onclick="switchAdminPanel('maintenance')">🔧 Maintenance</button>
              <button class="admin-tab" data-panel="broadcast" onclick="switchAdminPanel('broadcast')">📢 Broadcasting</button>
            </div>
            <div class="admin-panel active" id="admin-panel-stats"><div class="admin-stat-grid" id="adminStats"></div></div>
            <div class="admin-panel" id="admin-panel-users"><div class="admin-user-list" id="adminUserList"></div></div>
            <div class="admin-panel" id="admin-panel-block">
              <div class="admin-form-card">
                <h3 style="color:var(--purple);margin-bottom:14px">🚫 Blokir User</h3>
                <div class="admin-form-row"><input type="text" id="blockUsername" placeholder="Username yang mau diblok..."><button class="admin-submit" onclick="blockUser()">🚫 Blokir</button></div>
                <div class="admin-user-list" id="blockedUserList"></div>
              </div>
            </div>
            <div class="admin-panel" id="admin-panel-addadmin">
              <div class="admin-form-card">
                <h3 style="color:var(--purple);margin-bottom:14px">➕ Tambah Admin</h3>
                <div class="admin-form-row"><input type="text" id="promoteUsername" placeholder="Username yang mau dijadikan admin..."><button class="admin-submit" onclick="promoteUser()">👑 Jadikan Admin</button></div>
                <div class="admin-user-list" id="adminList"></div>
              </div>
            </div>
            <div class="admin-panel" id="admin-panel-maintenance">
              <div class="admin-form-card">
                <h3 style="color:var(--purple);margin-bottom:14px">🔧 Maintenance Mode</h3>
                <div class="admin-toggle">
                  <div><div class="at-label">Aktifkan Maintenance</div><div class="at-sub">User biasa tidak bisa masuk saat maintenance aktif. Admin tetap bisa masuk.</div></div>
                  <div class="admin-switch" id="maintSwitch" onclick="toggleMaintenance()"></div>
                </div>
                <div class="admin-form-row"><textarea id="maintMessageInput" placeholder="Pesan maintenance..."></textarea></div>
                <button class="admin-submit" onclick="saveMaintMessage()">💾 Simpan Pesan</button>
              </div>
            </div>
            <div class="admin-panel" id="admin-panel-broadcast">
              <div class="admin-form-card">
                <h3 style="color:var(--purple);margin-bottom:14px">📢 Broadcasting</h3>
                <div class="admin-form-row"><textarea id="broadcastInput" placeholder="Tulis pesan yang mau dikirim ke semua user..."></textarea></div>
                <button class="admin-submit" onclick="sendBroadcast()">📢 Kirim Pengumuman</button>
                <div id="broadcastPreview" style="margin-top:16px"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="page" id="page-history">
          <div class="page-content">
            <h2>🕘 Riwayat Chat</h2>
            <p class="subtitle">Semua percakapan kamu sama AI yang tersimpan di browser ini</p>
            <div id="historyList"></div>
          </div>
        </div>

        <div class="page" id="page-settings">
          <div class="page-content">
            <h2>⚙️ Pengaturan</h2>
            <p class="subtitle">Konfigurasi aplikasi & data</p>
            <div class="card"><h3>🔐 Auth</h3><p>"localStorage + verifikasi kode"</p></div>
            <div class="card"><h3>🎨 Tema</h3><p>"Cartoon 3D"</p></div>
            <div class="card danger" onclick="clearHistory()"><h3>🗑️ Hapus Semua Riwayat</h3><p>Klik untuk hapus semua riwayat chat (AI Coding + AI Guru)</p></div>
          </div>
        </div>

        <div class="page" id="page-owner">
          <div class="page-content">
            <h2>👑 Owner</h2>
            <p class="subtitle">Pembuat Xrixz AI</p>
            <div class="owner-hero">
              <div class="owner-avatar">👑</div>
              <div class="owner-info">
                <h3>Rixz Dev <span class="verified-badge">✓</span></h3>
                <div class="role">Founder & Developer Xrixz AI</div>
                <div class="bio">Halo! Aku Rixz Dev, pembuat Xrixz AI. Terima kasih sudah pakai aplikasi ini! ✨</div>
              </div>
            </div>
            <div class="card"><h3>📬 Kontak Owner</h3><p>Kalau ada kendala atau mau tanya-tanya soal Xrixz AI, hubungi lewat tombol 📡 Kontak di dashboard ya!</p></div>
          </div>
        </div>

        <div class="page" id="page-about">
          <div class="page-content">
            <h2>📖 Tentang Xrixz AI</h2>
            <p class="subtitle">Asisten pintar dengan tampilan ceria</p>
            <div class="kisah-ai">
              <div class="kisah-head"><span class="kisah-icon">📜</span> Kisah Xrixz AI</div>
              <div class="kisah-timeline">
                <div class="kisah-event">
                  <span class="ke-date">📅 16 JULI 2026</span>
                  <span class="ke-text"><b>Hari Lahir Xrixz AI</b> — Xrixz AI diciptakan oleh Dev Xrixz. Ini adalah titik awal perjalanan AI ini.</span>
                </div>
                <div class="kisah-event">
                  <span class="ke-date rilis">🎉 25 DESEMBER 2026</span>
                  <span class="ke-text"><b>Hari Rilis Xrixz AI</b> — Setelah melalui pengembangan panjang, Xrixz AI resmi dirilis untuk umum.</span>
                </div>
              </div>
              <div class="kisah-naskah">
                <p><b>Naskah Kisah Xrixz AI</b></p>
                <p>Xrixz AI ini dibuat pada <b>tanggal 16 Juli 2026</b>, karena pada tanggal itulah lahirnya <b>Dev Xrixz AI</b>. Setelah melalui proses pengembangan yang panjang, Xrixz AI akhirnya rilis pada <b>tanggal 25 Desember 2026</b>.</p>
                <p>AI ini dirancang untuk <b>ngoding dan belajar</b> — membantu siapa pun yang ingin belajar pemrograman, menyelesaikan error, memahami algoritma, atau mendalami ilmu pengetahuan.</p>
                <span class="naskah-quote">"Sengaja AI ini dibuat karena developer-nya putus cinta dari wanita yang ia percayai — namun dia meninggalkan dirinya."</span>
                <p>Dari patah hati itulah lahir semangat untuk menciptakan sesuatu yang bermanfaat. Xrixz AI bukan sekadar aplikasi AI biasa — ia adalah wujud bangkitnya seorang developer dari keterpurukan, menjadi karya yang bisa membantu banyak orang belajar dan ngoding.</p>
                <p><b>— Rixz Dev, Pembuat Xrixz AI</b></p>
              </div>
            </div>
            <div class="card"><h3>💻 Apa ini?</h3><p>Xrixz AI adalah asisten AI seru yang bisa bantu kamu ngoding, belajar, ngobrol bareng user lain, dan banyak lagi!</p></div>
            <div class="card"><h3>✨ Fitur</h3><p>• AI Coding (Blackbox AI)<br>• AI Guru (guru virtual 3D)<br>• Chat Global antar user<br>• Chat Pribadi (DM)<br>• Tools: lirik lagu, cek nomor, HD foto, foto live<br>• Story & update<br>• Admin panel lengkap</p></div>
            <div class="card"><h3>🔖 Versi</h3><p>v7.2 — Powered by Rixz Dev</p></div>
          </div>
        </div>

      </div>
    </div>
  `));

  // ---------- CONTACT ----------
  root.appendChild(html(`
    <div class="contact-modal" id="contactModal">
      <div class="contact-card">
        <h3>📡 Hubungi Kami</h3>
        <a class="contact-item" href="https://wa.me/6285791115059" target="_blank"><div class="icon">💬</div><div><div class="label">WhatsApp</div><div class="value">+62 857-9111-5059</div></div></a>
        <a class="contact-item" href="mailto:rixzdev@gmail.com"><div class="icon">📧</div><div><div class="label">Email</div><div class="value">rixzdev@gmail.com</div></div></a>
        <button class="contact-close" onclick="toggleContact()">Tutup</button>
        <div class="modal-powered">Powered by <span>Rixz Dev</span></div>
      </div>
    </div>
  `));
})();
