require("dotenv").config();
const express = require("express");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT || 10717);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

const publicSupabase = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
const adminSupabase = SUPABASE_URL && SUPABASE_SECRET_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

const products = [
  {id:1,name:"Premium Design Kit",category:"Digital",price:49000,icon:"✧",description:"Aset desain modern untuk kebutuhan kreatif."},
  {id:2,name:"Jasa Desain Logo",category:"Jasa",price:75000,icon:"◈",description:"Desain logo simpel dan profesional."},
  {id:3,name:"Template Website",category:"Digital",price:99000,icon:"⌘",description:"Template website responsif dan modern."},
  {id:4,name:"Paket Editing Video",category:"Jasa",price:65000,icon:"▶",description:"Layanan editing video konten sosial media."},
  {id:5,name:"Mouse Wireless",category:"Aksesori",price:85000,icon:"◉",description:"Aksesori praktis untuk setup kerja."},
  {id:6,name:"Icon Pack UI",category:"Digital",price:25000,icon:"✦",description:"Paket ikon untuk aplikasi dan website."},
  {id:7,name:"Jasa Pembuatan Web",category:"Jasa",price:250000,icon:"⌘",description:"Pembuatan website sesuai kebutuhan."},
  {id:8,name:"Desk Setup Light",category:"Aksesori",price:120000,icon:"☼",description:"Lampu meja untuk ruang kerja."}
];

app.get("/api/config", (_req,res) => res.json({
  supabaseReady: Boolean(publicSupabase),
  supabaseUrl: SUPABASE_URL || null,
  publishableKey: SUPABASE_PUBLISHABLE_KEY || null
}));
app.get("/api/health", (_req,res) => res.json({ok:true,host:HOST,port:PORT,supabaseReady:Boolean(publicSupabase)}));
app.get("/api/products", (_req,res) => res.json({success:true,products}));

app.post("/api/register", async (req,res) => {
  if (!publicSupabase) return res.status(503).json({success:false,message:"Supabase belum dikonfigurasi. Isi file .env."});
  const {name,email,password} = req.body || {};
  if (!name || !email || !password || String(password).length < 6) return res.status(400).json({success:false,message:"Nama, email, dan password minimal 6 karakter wajib diisi."});
  const {data,error} = await publicSupabase.auth.signUp({
    email:String(email).trim().toLowerCase(),
    password:String(password),
    options:{data:{display_name:String(name).trim()}}
  });
  if (error) return res.status(400).json({success:false,message:error.message});
  res.status(201).json({success:true,user:data.user,session:data.session,needsEmailConfirmation:!data.session});
});
app.post("/api/login", async (req,res) => {
  if (!publicSupabase) return res.status(503).json({success:false,message:"Supabase belum dikonfigurasi. Isi file .env."});
  const {email,password} = req.body || {};
  const {data,error} = await publicSupabase.auth.signInWithPassword({email:String(email||"").trim().toLowerCase(),password:String(password||"")});
  if (error) return res.status(401).json({success:false,message:error.message});
  res.json({success:true,user:data.user,session:data.session});
});
app.get("/api/profile", async (req,res) => {
  if (!publicSupabase) return res.status(503).json({success:false,message:"Supabase belum dikonfigurasi."});
  const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
  if (!token) return res.status(401).json({success:false,message:"Token tidak ditemukan."});
  const {data,error}=await publicSupabase.auth.getUser(token);
  if(error||!data.user) return res.status(401).json({success:false,message:"Sesi tidak valid."});
  res.json({success:true,user:data.user});
});
app.put("/api/profile", async (req,res) => {
  if (!publicSupabase) return res.status(503).json({success:false,message:"Supabase belum dikonfigurasi."});
  const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
  if (!token) return res.status(401).json({success:false,message:"Token tidak ditemukan."});
  const {data:authData,error:authError}=await publicSupabase.auth.getUser(token);
  if(authError||!authData.user) return res.status(401).json({success:false,message:"Sesi tidak valid."});
  const name=String((req.body||{}).name||"").trim();
  if(!name) return res.status(400).json({success:false,message:"Nama wajib diisi."});
  if(adminSupabase){
    const {data,error}=await adminSupabase.auth.admin.updateUserById(authData.user.id,{user_metadata:{...authData.user.user_metadata,display_name:name}});
    if(error) return res.status(400).json({success:false,message:error.message});
    return res.json({success:true,user:data.user});
  }
  const {data,error}=await publicSupabase.auth.updateUser({data:{...authData.user.user_metadata,display_name:name}},{});
  if(error) return res.status(400).json({success:false,message:error.message});
  res.json({success:true,user:data.user});
});

app.get("*", (_req,res) => res.send(`<!doctype html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#070b16"><title>RIXZ MARKET</title><link rel="stylesheet" href="/style.css"></head><body><div class="ambient"></div><header><a class="brand" href="/"> <b>R</b> RIXZ <i>MARKET</i></a><nav><a href="#products">Produk</a><a href="#categories">Kategori</a></nav><div class="actions"><button id="cartBtn">🛒 <span id="cartCount">0</span></button><button id="loginBtn">Masuk</button><button class="primary" id="registerBtn">Daftar</button><button id="profileBtn" class="hide">Profil</button></div></header><main><section class="hero"><div><small>✦ MARKETPLACE DIGITAL</small><h1>Temukan yang<br><em>kamu butuhkan.</em></h1><p>Jelajahi produk digital dan layanan pilihan dalam satu marketplace modern.</p><a class="primary cta" href="#products">Jelajahi produk ↗</a><div class="stats"><b>24/7<small>Akses mudah</small></b><b>Simple<small>Belanja praktis</small></b><b>RIXZ<small>Marketplace</small></b></div></div><div class="art"><div class="orb"></div><div class="cube">R<span>✦</span></div><div class="float">✦ Produk pilihan</div></div></section><section id="categories"><small>JELAJAHI</small><h2>Kategori <em>pilihan.</em></h2><div class="cats"><button class="selected" data-cat="Semua">✦<b>Semua produk</b></button><button data-cat="Digital">◈<b>Digital</b></button><button data-cat="Jasa">⌘<b>Jasa</b></button><button data-cat="Aksesori">◇<b>Aksesori</b></button></div></section><section id="products"><div class="heading"><div><small>KOLEKSI MARKETPLACE</small><h2>Produk <em>terbaru.</em></h2></div><input id="search" placeholder="Cari produk..."></div><div class="products" id="productsGrid"></div></section><section class="banner"><div><small>MULAI SEKARANG</small><h2>Belanja lebih mudah.</h2><p>Buat akun untuk menyimpan profil dan mulai menjelajahi marketplace.</p></div><button class="primary" id="bannerRegister">Buat akun gratis ↗</button></section></main><footer>© 2026 RIXZ MARKET <span>Node.js + Supabase Auth</span></footer><div id="modal" class="backdrop hide"><div class="dialog"><button class="x" id="close">×</button><div id="modalBody"></div></div></div><div id="toast"></div><script src="/app.js"></script></body></html>`));

app.listen(PORT, HOST, () => console.log(`RIXZ MARKET running on http://${HOST}:${PORT}`));
