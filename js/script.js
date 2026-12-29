// ============ KONFIGURASI SERVER ============
const SERVER_CONFIG = {
  host: '160.19.167.234',
  port: 10717,
  protocol: 'http',
  get baseUrl(){ return `${this.protocol}://${this.host}:${this.port}`; },
  get wsUrl(){ return `ws://${this.host}:${this.port}`; }
};
const SERVER_IP   = SERVER_CONFIG.host;
const SERVER_PORT = SERVER_CONFIG.port;
const SERVER_URL  = SERVER_CONFIG.baseUrl;
const SERVER_WS   = SERVER_CONFIG.wsUrl;

const esc = v => String(v ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ============ DATA ============
const LS_KEY = 'xrixz_ai_data_v72';
let appData = loadData();
function loadData(){
  const raw = localStorage.getItem(LS_KEY);
  if(raw){ try{ return JSON.parse(raw); }catch(e){} }
  return {
    users: [{username:'admin', email:'admin@rixz.com', password:'admin123', role:'admin', blocked:false, photo:null}],
    chats: [], guruChats: [], globalMessages: [], dmMessages: [], stories: [],
    broadcast: '', maintenance: false,
    maintMessage: 'Xrixz AI sedang dalam perbaikan. Mohon tunggu beberapa saat ya.',
    updates: ['Selamat datang di Xrixz AI v7.2! 🎉']
  };
}
function saveData(){ localStorage.setItem(LS_KEY, JSON.stringify(appData)); }
let currentUser = null;
let currentDM = null;

// ============ LANDING BUBBLES ============
const canvas = document.getElementById('bubble-canvas');
const ctx = canvas.getContext('2d');
let bubbles = [];
function resizeCanvas(){ canvas.width = innerWidth; canvas.height = innerHeight; }
resizeCanvas(); addEventListener('resize', resizeCanvas);
for(let i=0;i<25;i++){
  bubbles.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*30+10,speed:Math.random()*0.5+0.2,color:`rgba(${124+Math.random()*80|0},${58+Math.random()*80|0},${237-Math.random()*80|0},0.25)`});
}
function animateBubbles(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  bubbles.forEach(b=>{
    b.y -= b.speed;
    if(b.y + b.r < 0){ b.y = canvas.height + b.r; b.x = Math.random()*canvas.width; }
    ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fillStyle=b.color; ctx.fill();
  });
  requestAnimationFrame(animateBubbles);
}
animateBubbles();
function handleStart(){
  document.getElementById('landing').classList.add('hidden');
  setTimeout(()=>{ document.getElementById('landing').style.display='none'; },500);
  if(currentUser){ showLobby(); } else { document.getElementById('auth').classList.add('show'); }
}

// ============ AUTH ============
function switchAuth(mode){
  const login = mode==='login';
  document.getElementById('loginForm').style.display = login?'block':'none';
  document.getElementById('registerForm').style.display = login?'none':'block';
  document.getElementById('tabLogin').classList.toggle('active', login);
  document.getElementById('tabRegister').classList.toggle('active', !login);
}
let pendingReg = null;
function handleRegister(e){
  e.preventDefault();
  const u = document.getElementById('registerUser').value.trim();
  const em = document.getElementById('registerEmail').value.trim();
  const pw = document.getElementById('registerPass').value;
  const msg = document.getElementById('registerMsg');
  if(u && !/^[A-Za-z0-9_.-]{3,20}$/.test(u)){ msg.textContent='Username 3-20 karakter: huruf, angka, _ . -'; msg.className='auth-msg err'; return; }
  if(!u || !em || !pw){ msg.textContent='Isi semua kolom!'; msg.className='auth-msg err'; return; }
  if(pw.length < 6){ msg.textContent='Password minimal 6 karakter!'; msg.className='auth-msg err'; return; }
  if(appData.users.find(x=>x.username.toLowerCase()===u.toLowerCase())){ msg.textContent='Username sudah dipakai!'; msg.className='auth-msg err'; return; }
  if(appData.users.find(x=>x.email.toLowerCase()===em.toLowerCase())){ msg.textContent='Email sudah dipakai!'; msg.className='auth-msg err'; return; }
  const code = Math.floor(100000 + Math.random()*900000).toString();
  pendingReg = {username:u, email:em, password:pw, code};
  document.getElementById('codeDisplay').textContent = code;
  document.getElementById('codeBox').classList.add('show');
  document.getElementById('verifyForm').style.display='block';
  document.getElementById('registerBtn').style.display='none';
  msg.textContent='Kode terkirim! Cek kode di bawah.';
  msg.className='auth-msg ok';
}
function handleVerify(){
  const code = document.getElementById('verifyCode').value.trim();
  const msg = document.getElementById('verifyMsg');
  if(!pendingReg){ msg.textContent='Isi formulir dulu!'; msg.className='auth-msg err'; return; }
  if(code !== pendingReg.code){ msg.textContent='Kode salah! Coba lagi.'; msg.className='auth-msg err'; return; }
  appData.users.push({username:pendingReg.username, email:pendingReg.email, password:pendingReg.password, role:'user', blocked:false, photo:null});
  saveData();
  currentUser = pendingReg.username;
  localStorage.setItem('xrixz_current_user', currentUser);
  msg.textContent='Berhasil! Masuk...'; msg.className='auth-msg ok';
  setTimeout(()=>{ document.getElementById('auth').classList.remove('show'); showLobby(); }, 800);
}
function handleLogin(e){
  e.preventDefault();
  const u = document.getElementById('loginUser').value.trim();
  const pw = document.getElementById('loginPass').value;
  const msg = document.getElementById('loginMsg');
  const user = appData.users.find(x=>(x.username.toLowerCase()===u.toLowerCase()||x.email.toLowerCase()===u.toLowerCase()) && x.password===pw);
  if(!user){ msg.textContent='Username/email atau password salah!'; msg.className='auth-msg err'; return; }
  if(user.blocked){ msg.textContent='Akun kamu diblokir!'; msg.className='auth-msg err'; return; }
  if(appData.maintenance && user.role!=='admin'){ msg.textContent='Sedang maintenance!'; msg.className='auth-msg err'; return; }
  currentUser = user.username;
  localStorage.setItem('xrixz_current_user', currentUser);
  msg.textContent='Berhasil masuk!'; msg.className='auth-msg ok';
  setTimeout(()=>{ document.getElementById('auth').classList.remove('show'); showLobby(); }, 500);
}
function logout(){
  currentUser = null; localStorage.removeItem('xrixz_current_user');
  document.getElementById('lobby').classList.remove('show');
  document.getElementById('dashboard').classList.remove('show');
  document.getElementById('auth').classList.add('show');
  switchAuth('login');
  document.getElementById('kembaliBtn').style.display='none';
}

// ============ LOBBY ============
function getUser(){ return appData.users.find(x=>x.username===currentUser); }
function showLobby(){
  const u = getUser();
  if(!u){ logout(); return; }
  if(appData.maintenance && u.role!=='admin'){ document.getElementById('maintenance-overlay').classList.add('show'); return; }
  document.getElementById('maintenance-overlay').classList.remove('show');
  document.getElementById('lobby').classList.add('show');
  document.getElementById('dashboard').classList.remove('show');
  document.getElementById('kembaliBtn').style.display='none';
  document.getElementById('kkNama').textContent = u.username;
  document.getElementById('kkRole').textContent = u.role==='admin'?'Admin':'User';
  document.getElementById('topbarUser').textContent = u.username;
  const srv = document.getElementById('topbarServer');
  if(srv) srv.textContent = `${SERVER_IP}:${SERVER_PORT}`;
  document.getElementById('adminLobbyCard').style.display = u.role==='admin'?'block':'none';
  document.querySelectorAll('.admin-only-nav').forEach(el=>el.style.display = u.role==='admin'?'flex':'none');
  document.getElementById('kkJam').textContent = new Date().toLocaleTimeString('id-ID');
  document.getElementById('kkTanggal').textContent = new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  detectBattery(); renderUpdates(); renderBroadcast(); renderStories(); renderHistory();
}
function detectBattery(){
  if(navigator.getBattery){
    navigator.getBattery().then(b=>{
      const pct = Math.round(b.level*100);
      document.getElementById('kkBattery').textContent = pct+'%';
      document.getElementById('kkBatteryFill').style.width = pct+'%';
      document.getElementById('kkBatteryFill').className = 'battery-fill'+(pct<20?' low':pct<50?' mid':'');
      document.getElementById('kkBatteryStatus').textContent = b.charging?'Mengisi...':'Tidak mengisi';
    });
  } else {
    document.getElementById('kkBattery').textContent = 'N/A';
    document.getElementById('kkBatteryStatus').textContent = 'Tidak didukung';
  }
}
function renderUpdates(){
  const list = document.getElementById('updateList'); list.innerHTML = '';
  if(!appData.updates.length){ list.innerHTML = '<div class="up-empty">Belum ada update</div>'; }
  else {
    appData.updates.forEach((t,i)=>{
      const d = document.createElement('div'); d.className='up-item';
      d.innerHTML = `<span class="up-dot">•</span><span class="up-text">${esc(t)}</span>${getUser()?.role==='admin'?`<button class="up-del" onclick="delUpdate(${i})">×</button>`:''}`;
      list.appendChild(d);
    });
  }
  const isAdmin = getUser()?.role==='admin';
  document.getElementById('updateInput').disabled = !isAdmin;
  document.getElementById('updateAddBtn').disabled = !isAdmin;
  document.getElementById('updateNote').textContent = isAdmin?'✅ Kamu admin — bisa menambah/menghapus update.':'🔒 Hanya admin yang bisa menambah/mengedit teks update.';
}
function addUpdate(){ const inp = document.getElementById('updateInput'); const v = inp.value.trim(); if(!v) return; appData.updates.push(v); saveData(); inp.value=''; renderUpdates(); }
function delUpdate(i){ appData.updates.splice(i,1); saveData(); renderUpdates(); }
function renderBroadcast(){ const b = document.getElementById('broadcastBanner'); if(appData.broadcast){ b.classList.add('show'); document.getElementById('broadcastText').textContent = appData.broadcast; } else b.classList.remove('show'); }
function dismissBroadcast(){ document.getElementById('broadcastBanner').classList.remove('show'); }
function renderStories(){ const el = document.getElementById('dashStoryScroll'); if(!el) return; el.innerHTML=''; appData.stories.forEach(s=>{ const d=document.createElement('div'); d.className='story-item'; d.innerHTML=`<div class="story-ring"><div class="story-avatar">${s.avatar||s.owner[0].toUpperCase()}</div></div><div class="story-name">${esc(s.owner)}</div>`; el.appendChild(d); }); }
function renderHistory(){
  const el = document.getElementById('historyList'); if(!el) return;
  const list = [...appData.chats, ...appData.guruChats].filter(c=>c.username===currentUser).reverse();
  if(!list.length){ el.innerHTML = '<div class="empty-state">Belum ada riwayat chat 📖</div>'; return; }
  el.innerHTML = '';
  list.forEach(c=>{
    const d = document.createElement('div'); d.className='card';
    d.innerHTML = `<h3>${c.type==='guru'?'🎓 AI Guru':'💻 AI Coding'}</h3><p><b>Kamu:</b> ${esc(c.user)}</p><p><b>AI:</b> ${esc(c.ai)}</p><p style="font-size:.72rem;color:var(--text-muted)">${new Date(c.date).toLocaleString('id-ID')}</p>`;
    el.appendChild(d);
  });
}
function clearHistory(){ appData.chats = appData.chats.filter(c=>c.username!==currentUser); appData.guruChats = appData.guruChats.filter(c=>c.username!==currentUser); saveData(); renderHistory(); alert('Riwayat chat dihapus.'); }

// ============ AI CODING & GURU ============
const API_CODING = `${SERVER_URL}/ai/blackbox-ai?text=`;
const API_GURU   = `${SERVER_URL}/ai/guru?text=`;
async function fetchAI(url, text){
  const res = await fetch(url + encodeURIComponent(text));
  const raw = await res.text();
  try {
    const j = JSON.parse(raw);
    return j?.data?.response || j?.data?.result || j?.data?.text || j?.data?.answer || j?.result || j?.response || j?.text || j?.message || raw;
  } catch { return raw; }
}
function addChatMsg(containerId, role, text){
  const c = document.getElementById(containerId);
  const row = document.createElement('div'); row.className = 'msg-row ' + role;
  row.innerHTML = `<div class="avatar">${role==='user'?'👤':'🤖'}</div><div class="bubble">${esc(text)}</div>`;
  c.appendChild(row); c.scrollTop = c.scrollHeight; return row;
}
function addLoadingMsg(containerId, role){
  const c = document.getElementById(containerId);
  const row = document.createElement('div'); row.className = 'msg-row ' + role + ' loading';
  row.innerHTML = `<div class="avatar">${role==='ai'?'🤖':'🎓'}</div><div class="bubble">Berpikir</div>`;
  c.appendChild(row); c.scrollTop = c.scrollHeight; return row;
}
async function handleSubmit(e){
  e.preventDefault();
  const inp = document.getElementById('chatInput'); const text = inp.value.trim(); if(!text) return;
  inp.value=''; addChatMsg('chatContainer','user',text);
  const load = addLoadingMsg('chatContainer','ai');
  const btn = document.getElementById('sendBtn'); btn.disabled = true;
  try {
    const reply = await fetchAI(API_CODING, text);
    load.classList.remove('loading'); load.querySelector('.bubble').textContent = reply;
    appData.chats.push({username:currentUser, type:'coding', user:text, ai:reply, date:new Date().toISOString()}); saveData();
  } catch(err){ load.classList.remove('loading'); load.querySelector('.bubble').textContent = '⚠️ Gagal menghubungi AI. Coba lagi ya.'; }
  finally { btn.disabled = false; }
}
async function handleGuruSubmit(e){
  e.preventDefault();
  const inp = document.getElementById('guruInput'); const text = inp.value.trim(); if(!text) return;
  inp.value=''; addChatMsg('guruContainer','guru-user',text);
  const load = addLoadingMsg('guruContainer','guru-ai');
  const btn = document.getElementById('guruSendBtn'); btn.disabled = true;
  try {
    const reply = await fetchAI(API_GURU, text);
    load.classList.remove('loading'); load.querySelector('.bubble').textContent = reply;
    appData.guruChats.push({username:currentUser, type:'guru', user:text, ai:reply, date:new Date().toISOString()}); saveData();
  } catch(err){ load.classList.remove('loading'); load.querySelector('.bubble').textContent = '⚠️ Gagal menghubungi AI Guru. Coba lagi ya.'; }
  finally { btn.disabled = false; }
}

// ============ CHAT GLOBAL ============
function renderGlobal(){
  const el = document.getElementById('globalContainer'); if(!el) return;
  el.innerHTML = '';
  if(!appData.globalMessages.length){ el.innerHTML = '<div class="global-empty">Belum ada pesan. Mulai ngobrol!</div>'; return; }
  appData.globalMessages.forEach(m=>{
    const own = m.username === currentUser;
    const d = document.createElement('div'); d.className = 'global-msg ' + (own?'own':'other');
    d.innerHTML = `<div class="g-avatar">${m.avatar||m.username[0].toUpperCase()}</div><div class="g-content"><div class="g-sender">${esc(m.username)}</div><div class="g-bubble">${esc(m.text)}</div><div class="g-time">${new Date(m.date).toLocaleTimeString('id-ID')}</div></div>`;
    el.appendChild(d);
  });
  el.scrollTop = el.scrollHeight;
}
function handleGlobalSubmit(e){
  e.preventDefault();
  const inp = document.getElementById('globalInput'); const text = inp.value.trim(); if(!text) return;
  inp.value=''; appData.globalMessages.push({username:currentUser, text, date:new Date().toISOString()}); saveData(); renderGlobal();
}

// ============ DM ============
function renderDMUsers(){
  const el = document.getElementById('dmUserList'); if(!el) return;
  el.innerHTML = '';
  const users = appData.users.filter(x=>x.username!==currentUser);
  if(!users.length){ el.innerHTML = '<div class="dm-empty-side">Belum ada user lain</div>'; return; }
  users.forEach(u=>{
    const d = document.createElement('div'); d.className='dm-user-item'+(currentDM===u.username?' active':'');
    d.innerHTML = `<div class="du-avatar">${u.photo?`<img src="${u.photo}">`:u.username[0].toUpperCase()}</div><div class="du-info"><div class="du-name">${esc(u.username)}</div><div class="du-preview">Klik untuk chat</div></div>`;
    d.onclick = ()=>openDM(u.username); el.appendChild(d);
  });
}
function openDM(username){
  currentDM = username;
  document.getElementById('dmEmptyChat').style.display='none';
  document.getElementById('dmChatWrap').style.display='flex';
  const u = appData.users.find(x=>x.username===username);
  document.getElementById('dmHeadAvatar').innerHTML = u.photo?`<img src="${u.photo}">`:u.username[0].toUpperCase();
  document.getElementById('dmHeadName').textContent = u.username;
  renderDMChat(); renderDMUsers();
}
function renderDMChat(){
  const el = document.getElementById('dmChatContainer'); if(!el) return;
  el.innerHTML = '';
  const msgs = appData.dmMessages.filter(m=>(m.from===currentUser&&m.to===currentDM)||(m.from===currentDM&&m.to===currentUser));
  msgs.forEach(m=>{
    const own = m.from===currentUser;
    const d = document.createElement('div'); d.className='dm-msg '+(own?'own':'other');
    d.innerHTML = `<div class="dm-avatar">${m.from[0].toUpperCase()}</div><div class="dm-bubble">${esc(m.text)}</div><div class="dm-time">${new Date(m.date).toLocaleTimeString('id-ID')}</div>`;
    el.appendChild(d);
  });
  el.scrollTop = el.scrollHeight;
}
function handleDmSubmit(e){
  e.preventDefault(); if(!currentDM) return;
  const inp = document.getElementById('dmInput'); const text = inp.value.trim(); if(!text) return;
  inp.value=''; appData.dmMessages.push({from:currentUser, to:currentDM, text, date:new Date().toISOString()}); saveData(); renderDMChat();
}

// ============ TOOLS ============
function openTool(name){ document.querySelectorAll('.tool-page').forEach(p=>p.classList.remove('active')); const el=document.getElementById('tool-'+name); if(el) el.classList.add('active'); }
function closeTool(){ document.querySelectorAll('.tool-page').forEach(p=>p.classList.remove('active')); document.getElementById('tool-home').classList.add('active'); }
function safeEndpoint(path, params){ return SERVER_URL + path + '?' + params; }
async function handleLyrics(e){
  e.preventDefault();
  const q = document.getElementById('lyricsInput').value.trim(); if(!q) return;
  const res = document.getElementById('lyricsResult');
  res.innerHTML = '<div class="placeholder">⏳ Mencari lirik...</div>';
  try {
    const r = await fetch(safeEndpoint('/search/lyrics', 'query=' + encodeURIComponent(q)));
    const j = await r.json();
    const text = j?.result || j?.data?.result || j?.data?.lyrics || j?.lyrics || '';
    if(text){ res.innerHTML = `<div class="lyric-text">${esc(text)}</div>`; }
    else res.innerHTML = `<div class="placeholder">😢 Lirik tidak ditemukan.<br><a class="img-link" href="https://www.google.com/search?q=lirik+${encodeURIComponent(q)}" target="_blank">🔍 Cari di Google</a></div>`;
  } catch(err){ res.innerHTML = `<div class="placeholder">⚠️ Tool lirik lagi gangguan.<br><a class="img-link" href="https://www.google.com/search?q=lirik+${encodeURIComponent(q)}" target="_blank">🔍 Cari di Google</a></div>`; }
}
async function handleCekNomor(e){
  e.preventDefault();
  const num = document.getElementById('ceknomorInput').value.trim(); if(!num) return;
  const res = document.getElementById('ceknomorResult');
  res.innerHTML = '<div class="placeholder">⏳ Cek nomor...</div>';
  try {
    const r = await fetch(safeEndpoint('/tools/ceknomor', 'nomor=' + encodeURIComponent(num)));
    const j = await r.json();
    const op = j?.operator || j?.result || j?.data?.operator || j?.data?.result || '-';
    res.innerHTML = `<div class="result-rows"><div class="result-item"><div class="r-label">Nomor</div><div class="r-value">${esc(num)}</div></div><div class="result-item"><div class="r-label">Operator</div><div class="r-value">${esc(op)}</div></div></div>`;
  } catch(err){ res.innerHTML = '<div class="placeholder">⚠️ Tool cek nomor lagi gangguan. Coba lagi nanti.</div>'; }
}
async function handleHdFoto(e){
  e.preventDefault();
  const url = document.getElementById('hdfotoInput').value.trim(); if(!url) return;
  const res = document.getElementById('hdfotoResult');
  res.innerHTML = '<div class="placeholder">⏳ Memproses HD...</div>';
  try {
    const r = await fetch(safeEndpoint('/tools/hdfoto', 'url=' + encodeURIComponent(url)));
    const j = await r.json();
    const imgUrl = j?.result || j?.url || j?.data?.result || j?.data?.url;
    if(imgUrl){ res.innerHTML = `<img class="img-preview" src="${esc(imgUrl)}"><a class="img-link" href="${esc(imgUrl)}" target="_blank">🔗 Buka gambar HD</a>`; }
    else res.innerHTML = '<div class="placeholder">Gagal HD-kan foto.</div>';
  } catch(err){ res.innerHTML = '<div class="placeholder">⚠️ Tool HD foto lagi gangguan.</div>'; }
}
async function handleFotoLive(e){
  e.preventDefault();
  const url = document.getElementById('fotoliveInput').value.trim(); if(!url) return;
  const res = document.getElementById('fotoliveResult');
  res.innerHTML = '<div class="placeholder">⏳ Membuat foto live...</div>';
  try {
    const r = await fetch(safeEndpoint('/tools/fotolive', 'url=' + encodeURIComponent(url)));
    const j = await r.json();
    const imgUrl = j?.result || j?.url || j?.data?.result || j?.data?.url;
    if(imgUrl){ res.innerHTML = `<img class="img-preview" src="${esc(imgUrl)}"><a class="img-link" href="${esc(imgUrl)}" target="_blank">🔗 Buka hasil live</a>`; }
    else res.innerHTML = '<div class="placeholder">Gagal bikin foto live.</div>';
  } catch(err){ res.innerHTML = '<div class="placeholder">⚠️ Tool foto live lagi gangguan.</div>'; }
}

// ============ NAVIGATION ============
function openRoom(page){
  document.getElementById('lobby').classList.remove('show');
  document.getElementById('dashboard').classList.add('show');
  document.getElementById('kembaliBtn').style.display='inline-flex';
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  const pageEl = document.getElementById('page-'+page); if(pageEl) pageEl.classList.add('active');
  const navEl = document.querySelector(`.nav-item[data-page="${page}"]`); if(navEl) navEl.classList.add('active');
  const titles = {chat:'💻 AI Coding', guru:'🎓 AI Guru', global:'🌍 Chat Global', dm:'💬 Chat Pribadi', tools:'🛠️ Tools', history:'🕘 Riwayat', akun:'👤 Akun Saya', admin:'👑 Admin Panel', settings:'⚙️ Pengaturan', owner:'👑 Owner', about:'📖 Tentang'};
  document.getElementById('activeTab').textContent = titles[page] || 'Xrixz AI';
  if(page==='akun') renderAkun();
  if(page==='admin') renderAdmin();
  if(page==='global') renderGlobal();
  if(page==='dm') renderDMUsers();
  if(page==='history') renderHistory();
  document.getElementById('sidebar').classList.remove('open');
}
function backToLobby(){ document.getElementById('dashboard').classList.remove('show'); document.getElementById('lobby').classList.add('show'); document.getElementById('kembaliBtn').style.display='none'; }
document.querySelectorAll('.nav-item[data-page]').forEach(n=>{ n.addEventListener('click', ()=>openRoom(n.dataset.page)); });
function toggleSidebar(){ document.getElementById('sidebar').classList.toggle('open'); }

// ============ AKUN ============
function renderAkun(){
  const u = getUser(); if(!u) return;
  document.getElementById('akunUsername').textContent = u.username;
  document.getElementById('akunEmail').textContent = u.email;
  document.getElementById('akunRoleBadge').textContent = u.role.toUpperCase();
  document.getElementById('akunInfoUsername').textContent = u.username;
  document.getElementById('akunInfoEmail').textContent = u.email;
  document.getElementById('akunInfoRole').textContent = u.role==='admin'?'Admin':'User';
  document.getElementById('akunInfoStatus').textContent = u.blocked?'Diblokir':'Aktif';
  const av = document.getElementById('akunAvatar');
  av.innerHTML = u.photo ? `<img src="${u.photo}">` : u.username[0].toUpperCase();
  document.getElementById('editEmail').value = u.email;
}
function previewProfilePhoto(e){
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ev=>{ const img = document.getElementById('profilePhotoPreview'); img.src = ev.target.result; img.classList.add('show'); };
  r.readAsDataURL(f);
}
function saveProfilePhoto(){
  const img = document.getElementById('profilePhotoPreview');
  if(!img.src){ document.getElementById('profilePhotoMsg').textContent='Pilih foto dulu!'; document.getElementById('profilePhotoMsg').className='akun-msg err'; return; }
  const u = getUser(); u.photo = img.src; saveData();
  document.getElementById('profilePhotoMsg').textContent='✅ Foto profil disimpan!'; document.getElementById('profilePhotoMsg').className='akun-msg ok';
  renderAkun();
}
function changePassword(){
  const u = getUser();
  const oldP = document.getElementById('oldPassword').value;
  const newP = document.getElementById('newPassword').value;
  const conf = document.getElementById('confirmPassword').value;
  const msg = document.getElementById('passwordMsg');
  if(oldP !== u.password){ msg.textContent='Password lama salah!'; msg.className='akun-msg err'; return; }
  if(newP.length<6){ msg.textContent='Password baru minimal 6 karakter!'; msg.className='akun-msg err'; return; }
  if(newP !== conf){ msg.textContent='Konfirmasi tidak cocok!'; msg.className='akun-msg err'; return; }
  u.password = newP; saveData();
  msg.textContent='✅ Password berhasil diubah!'; msg.className='akun-msg ok';
  document.getElementById('oldPassword').value=''; document.getElementById('newPassword').value=''; document.getElementById('confirmPassword').value='';
}
function editProfile(){
  const u = getUser();
  const em = document.getElementById('editEmail').value.trim();
  const msg = document.getElementById('profileMsg');
  if(!em.includes('@')){ msg.textContent='Email tidak valid!'; msg.className='akun-msg err'; return; }
  u.email = em; saveData();
  msg.textContent='✅ Profil disimpan!'; msg.className='akun-msg ok';
  renderAkun();
}
function deleteAccount(){
  const u = getUser();
  const pw = document.getElementById('deletePassword').value;
  const msg = document.getElementById('deleteMsg');
  if(pw !== u.password){ msg.textContent='Password salah!'; msg.className='akun-msg err'; return; }
  if(u.role==='admin'){ msg.textContent='Admin tidak bisa dihapus!'; msg.className='akun-msg err'; return; }
  appData.users = appData.users.filter(x=>x.username!==u.username);
  saveData(); logout();
}

// ============ ADMIN ============
function switchAdminPanel(p){
  document.querySelectorAll('.admin-tab').forEach(t=>t.classList.toggle('active', t.dataset.panel===p));
  document.querySelectorAll('.admin-panel').forEach(pl=>pl.classList.toggle('active', pl.id==='admin-panel-'+p));
}
function renderAdmin(){
  const u = getUser(); if(!u || u.role!=='admin') return;
  const stats = document.getElementById('adminStats');
  stats.innerHTML = `
    <div class="admin-stat-card"><span class="ast-icon">👥</span><div class="ast-label">Total User</div><div class="ast-value">${appData.users.length}</div></div>
    <div class="admin-stat-card"><span class="ast-icon">💬</span><div class="ast-label">Total Chat</div><div class="ast-value">${appData.chats.length + appData.guruChats.length}</div></div>
    <div class="admin-stat-card"><span class="ast-icon">🌍</span><div class="ast-label">Global Msg</div><div class="ast-value">${appData.globalMessages.length}</div></div>
    <div class="admin-stat-card"><span class="ast-icon">💌</span><div class="ast-label">DM Msg</div><div class="ast-value">${appData.dmMessages.length}</div></div>
  `;
  const ul = document.getElementById('adminUserList'); ul.innerHTML = '';
  appData.users.forEach(x=>{
    const d = document.createElement('div'); d.className='admin-user-row'+(x.blocked?' blocked':'');
    d.innerHTML = `<div class="au-avatar">${x.photo?`<img src="${x.photo}">`:x.username[0].toUpperCase()}</div><div class="au-info"><div class="au-name">${esc(x.username)} <span class="role-badge ${x.role}">${x.role.toUpperCase()}</span>${x.blocked?' <span style="color:#dc2626">(diblok)</span>':''}</div><div class="au-meta">${esc(x.email)}</div></div><div class="au-actions">${x.role!=='admin'?`<button class="admin-btn-sm ${x.blocked?'unblock':'block'}" onclick="toggleBlock('${x.username}')">${x.blocked?'✅ Unblock':'🚫 Blokir'}</button>`:''}${x.role!=='admin'?`<button class="admin-btn-sm promote" onclick="promote('${x.username}')">👑 Jadikan Admin</button>`:`<button class="admin-btn-sm demote" onclick="demote('${x.username}')">⬇️ Demote</button>`}</div>`;
    ul.appendChild(d);
  });
  const bl = document.getElementById('blockedUserList'); bl.innerHTML = '';
  const blocked = appData.users.filter(x=>x.blocked);
  if(!blocked.length) bl.innerHTML = '<div class="empty-state">Tidak ada user diblok</div>';
  else blocked.forEach(x=>{
    const d = document.createElement('div'); d.className='admin-user-row blocked';
    d.innerHTML = `<div class="au-avatar">${x.username[0].toUpperCase()}</div><div class="au-info"><div class="au-name">${esc(x.username)}</div><div class="au-meta">${esc(x.email)}</div></div><div class="au-actions"><button class="admin-btn-sm unblock" onclick="toggleBlock('${x.username}')">✅ Unblock</button></div>`;
    bl.appendChild(d);
  });
  const al = document.getElementById('adminList'); al.innerHTML = '';
  appData.users.filter(x=>x.role==='admin').forEach(x=>{
    const d = document.createElement('div'); d.className='admin-user-row';
    d.innerHTML = `<div class="au-avatar">👑</div><div class="au-info"><div class="au-name">${esc(x.username)}</div><div class="au-meta">${esc(x.email)}</div></div>`;
    al.appendChild(d);
  });
  document.getElementById('maintSwitch').classList.toggle('on', appData.maintenance);
  document.getElementById('maintMessageInput').value = appData.maintMessage;
  document.getElementById('broadcastInput').value = appData.broadcast;
}
function toggleBlock(username){ const u = appData.users.find(x=>x.username===username); if(!u) return; u.blocked = !u.blocked; saveData(); renderAdmin(); }
function blockUser(){
  const un = document.getElementById('blockUsername').value.trim();
  const u = appData.users.find(x=>x.username.toLowerCase()===un.toLowerCase());
  if(!u){ alert('User tidak ditemukan!'); return; }
  if(u.role==='admin'){ alert('Tidak bisa blokir admin!'); return; }
  u.blocked = true; saveData(); renderAdmin(); document.getElementById('blockUsername').value='';
}
function promote(username){ const u = appData.users.find(x=>x.username===username); if(!u) return; u.role='admin'; saveData(); renderAdmin(); }
function promoteUser(){
  const un = document.getElementById('promoteUsername').value.trim();
  const u = appData.users.find(x=>x.username.toLowerCase()===un.toLowerCase());
  if(!u){ alert('User tidak ditemukan!'); return; }
  u.role='admin'; saveData(); renderAdmin(); document.getElementById('promoteUsername').value='';
  alert('👑 '+u.username+' sekarang admin!');
}
function demote(username){
  const admins = appData.users.filter(x=>x.role==='admin');
  if(admins.length<=1){ alert('Minimal harus ada 1 admin!'); return; }
  const u = appData.users.find(x=>x.username===username); if(!u) return;
  u.role='user'; saveData(); renderAdmin();
}
function toggleMaintenance(){ appData.maintenance = !appData.maintenance; saveData(); renderAdmin(); }
function saveMaintMessage(){ appData.maintMessage = document.getElementById('maintMessageInput').value; saveData(); alert('Pesan maintenance disimpan.'); }
function sendBroadcast(){ const msg = document.getElementById('broadcastInput').value.trim(); appData.broadcast = msg; saveData(); renderBroadcast(); renderAdmin(); alert('📢 Pengumuman dikirim!'); }

// ============ CONTACT ============
function toggleContact(){ document.getElementById('contactModal').classList.toggle('show'); }

// ============ INIT ============
(function init(){
  const saved = localStorage.getItem('xrixz_current_user');
  if(saved && appData.users.find(x=>x.username===saved)) currentUser = saved;

  // Tes koneksi ke server IP+Port
  fetch(SERVER_URL + '/')
    .then(r => console.log('✅ Server online:', SERVER_URL, 'status:', r.status))
    .catch(() => console.warn('⚠️ Server tidak bisa dihubungi:', SERVER_URL));

  setInterval(()=>{
    const j = document.getElementById('kkJam');
    if(j) j.textContent = new Date().toLocaleTimeString('id-ID');
  }, 1000);
})();
