// ===== EDUTECHY APP — app.js =====
let USER = null, PROFILE = null, chatSub = null, activeModal = null;

// ── AUTH ──────────────────────────────────────────────
function switchTab(t) {
  document.getElementById('tab-in').classList.toggle('active', t==='in');
  document.getElementById('tab-up').classList.toggle('active', t==='up');
  document.getElementById('form-in').classList.toggle('hidden', t!=='in');
  document.getElementById('form-up').classList.toggle('hidden', t!=='up');
}
function amsg(m, t='err') {
  const el = document.getElementById('auth-msg');
  el.textContent = m; el.className = 'amsg ' + t;
}
async function doLogin() {
  const email = document.getElementById('in-email').value.trim();
  const pass  = document.getElementById('in-pass').value;
  if (!email || !pass) return amsg('Enter email and password');
  amsg('Signing in...', 'ok');
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) return amsg(error.message);
  startApp(data.user);
}
async function doSignup() {
  const name = document.getElementById('up-name').value.trim();
  const user = document.getElementById('up-user').value.trim().replace(/[@\s]/g,'');
  const email= document.getElementById('up-email').value.trim();
  const pass = document.getElementById('up-pass').value;
  const age  = parseInt(document.getElementById('up-age').value)||0;
  if (!name||!user||!email||!pass) return amsg('Please fill all fields');
  if (pass.length < 6) return amsg('Password must be at least 6 characters');
  amsg('Creating account...', 'ok');
  const { data, error } = await sb.auth.signUp({ email, password: pass });
  if (error) return amsg(error.message);
  await sb.from('profiles').insert({ id:data.user.id, name, username:user, age, xp:0, games_played:0, time_spent:0, pdfs_read:0 });
  amsg('Welcome to Edutechy!', 'ok');
  setTimeout(()=>startApp(data.user), 800);
}
async function doLogout() {
  if (chatSub) chatSub.unsubscribe();
  await sb.auth.signOut();
  USER=null; PROFILE=null;
  document.getElementById('app-screen').classList.remove('active');
  document.getElementById('auth-screen').classList.add('active');
}
window.addEventListener('DOMContentLoaded', async()=>{
  const { data:{ session } } = await sb.auth.getSession();
  if (session?.user) startApp(session.user);
});

// ── INIT ──────────────────────────────────────────────
async function startApp(user) {
  USER = user;
  const { data: p } = await sb.from('profiles').select('*').eq('id', user.id).single();
  PROFILE = p;
  document.getElementById('auth-screen').classList.remove('active');
  document.getElementById('app-screen').classList.add('active');
  setXP(p.xp||0);
  document.getElementById('hero-name').textContent = p.name.split(' ')[0];
  document.getElementById('sb-name').textContent   = p.name;
  document.getElementById('sb-handle').textContent = '@' + p.username;
  document.getElementById('h-xp').textContent     = p.xp||0;
  document.getElementById('h-games').textContent  = p.games_played||0;
  const { count:fc } = await sb.from('followers').select('*',{count:'exact',head:true}).eq('following_id', user.id);
  document.getElementById('h-followers').textContent = fc||0;
  loadHomePosts();
  setupRealtime();
}
function setXP(xp) { document.getElementById('xp-chip').textContent = xp + ' XP'; }

// ── NAV ──────────────────────────────────────────────
function go(page) {
  document.querySelectorAll('.pg').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.bn').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.sbi').forEach(a=>a.classList.remove('active'));
  const el = document.getElementById('pg-'+page);
  if (el) el.classList.add('active');
  const bn = document.getElementById('bn-'+page);
  if (bn) bn.classList.add('active');
  document.querySelector(`[data-p="${page}"]`)?.classList.add('active');
  closeSidebar();
  if (page==='home')       loadHomePosts();
  if (page==='community')  loadFeed('feed');
  if (page==='profile')    loadProfile();
  if (page==='games')      loadGames();
  if (page==='tracks')     loadTracks();
  if (page==='chat')       loadChat();
  if (page==='pdf')        loadPDFs();
}
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sb-overlay').classList.toggle('active');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sb-overlay').classList.remove('active');
}

// ── COMMUNITY TABS ──────────────────────────────────
function commTab(tab, btn) {
  document.querySelectorAll('.ctab').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  ['feed','following','trending'].forEach(t=>{
    document.getElementById('feed-'+t).classList.toggle('hidden', t!==tab);
  });
  if (tab==='feed')      loadFeed('feed');
  if (tab==='following') loadFollowing();
  if (tab==='trending')  loadTrending();
}

// ── POSTS ──────────────────────────────────────────
function mkPost(p) {
  const img = p.image_url ? `<img src="${p.image_url}" class="post-img"/>` : '';
  return `
  <div class="post-card">
    <div class="post-top">
      <div class="post-av"><svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="7" r="4" stroke="white" stroke-width="1.5"/><path d="M2 18c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="white" stroke-width="1.5"/></svg></div>
      <div><div class="post-author">${x(p.profiles?.name||'User')}</div><div class="post-meta">@${x(p.profiles?.username||'')} · ${ago(p.created_at)}</div></div>
    </div>
    <div class="post-body">${x(p.content)}</div>
    ${img}
    <div class="post-acts">
      <button class="pact" onclick="toggleLike('${p.id}',this)">
        <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor"><path d="M10 17l-1.5-1.3C4 11.5 1 9 1 6a4 4 0 017-2.6A4 4 0 0119 6c0 3-3 5.5-7.5 9.7z"/></svg>
        <span class="lc">${p.likes||0}</span>
      </button>
      <button class="pact" onclick="openPost('${p.id}')">
        <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor"><path d="M2 4h16v10H3l-1 3V4z"/></svg>
        Comment
      </button>
    </div>
  </div>`;
}

async function loadHomePosts() {
  const el = document.getElementById('home-posts');
  const { data } = await sb.from('posts').select('*,profiles(name,username)').order('created_at',{ascending:false}).limit(5);
  el.innerHTML = data?.length ? data.map(mkPost).join('') : '<div class="empty">No posts yet</div>';
}
async function loadFeed(type) {
  const el = document.getElementById('feed-'+type);
  el.innerHTML = '<div class="loading">Loading...</div>';
  const { data } = await sb.from('posts').select('*,profiles(name,username)').order('created_at',{ascending:false});
  el.innerHTML = data?.length ? data.map(mkPost).join('') : '<div class="empty">No posts yet — be the first!</div>';
}
async function loadFollowing() {
  const el = document.getElementById('feed-following');
  const { data:fws } = await sb.from('followers').select('following_id').eq('follower_id', USER.id);
  const ids = fws?.map(f=>f.following_id)||[];
  if (!ids.length) { el.innerHTML='<div class="empty">Follow people to see their posts here</div>'; return; }
  const { data } = await sb.from('posts').select('*,profiles(name,username)').in('user_id',ids).order('created_at',{ascending:false});
  el.innerHTML = data?.length ? data.map(mkPost).join('') : '<div class="empty">No posts from people you follow</div>';
}
async function loadTrending() {
  const el = document.getElementById('feed-trending');
  const { data } = await sb.from('posts').select('*,profiles(name,username)').order('likes',{ascending:false}).limit(20);
  el.innerHTML = data?.length ? data.map(mkPost).join('') : '<div class="empty">No posts yet</div>';
}

async function createPost() {
  const txt = document.getElementById('post-text').value.trim();
  if (!txt) return;
  let imgUrl = null;
  const file = document.getElementById('post-img').files[0];
  if (file) {
    const name = `${USER.id}-${Date.now()}.${file.name.split('.').pop()}`;
    const { data:up } = await sb.storage.from('posts').upload(name, file, {upsert:true});
    if (up) imgUrl = sb.storage.from('posts').getPublicUrl(name).data.publicUrl;
  }
  await sb.from('posts').insert({ user_id:USER.id, content:txt, image_url:imgUrl, likes:0 });
  document.getElementById('post-text').value='';
  document.getElementById('post-img').value='';
  document.getElementById('img-prev').classList.add('hidden');
  addXP(5); addAct('post','Shared a post',5);
  loadFeed('feed');
}
function previewImg(input) {
  const prev = document.getElementById('img-prev');
  if (input.files[0]) {
    const r = new FileReader();
    r.onload = e => { prev.src=e.target.result; prev.classList.remove('hidden'); };
    r.readAsDataURL(input.files[0]);
  }
}
async function toggleLike(postId, btn) {
  const { data:ex } = await sb.from('likes').select('id').eq('user_id',USER.id).eq('post_id',postId).maybeSingle();
  const lc = btn.querySelector('.lc');
  if (ex) {
    await sb.from('likes').delete().eq('user_id',USER.id).eq('post_id',postId);
    const n = Math.max(0, parseInt(lc.textContent)-1);
    await sb.from('posts').update({likes:n}).eq('id',postId);
    lc.textContent=n; btn.classList.remove('liked');
  } else {
    await sb.from('likes').insert({user_id:USER.id,post_id:postId});
    const n = parseInt(lc.textContent)+1;
    await sb.from('posts').update({likes:n}).eq('id',postId);
    lc.textContent=n; btn.classList.add('liked'); addXP(2);
  }
}
async function openPost(postId) {
  activeModal = postId;
  const { data:p } = await sb.from('posts').select('*,profiles(name,username)').eq('id',postId).single();
  const { data:cmts } = await sb.from('comments').select('*,profiles(name,username)').eq('post_id',postId).order('created_at');
  document.getElementById('modal-post').innerHTML = mkPost(p);
  document.getElementById('modal-comments').innerHTML = cmts?.length
    ? cmts.map(c=>`<div class="cmt-card"><div class="cmt-author">@${x(c.profiles?.username)}</div><div class="cmt-text">${x(c.content)}</div></div>`).join('')
    : '<div class="empty" style="padding:12px 0">No comments yet</div>';
  document.getElementById('post-modal').classList.remove('hidden');
}
function closePostModal(e) {
  if (e.target===document.getElementById('post-modal')) {
    document.getElementById('post-modal').classList.add('hidden');
    activeModal=null;
  }
}
async function postComment() {
  const txt = document.getElementById('cmt-in').value.trim();
  if (!txt||!activeModal) return;
  await sb.from('comments').insert({post_id:activeModal,user_id:USER.id,content:txt});
  document.getElementById('cmt-in').value='';
  openPost(activeModal); addXP(3);
}

// ── PROFILE ──────────────────────────────────────────
async function loadProfile() {
  const { data:p } = await sb.from('profiles').select('*').eq('id',USER.id).single();
  PROFILE = p;
  document.getElementById('prof-name').textContent   = p.name;
  document.getElementById('prof-handle').textContent = '@'+p.username;
  document.getElementById('prof-bio').textContent    = p.bio||'';
  document.getElementById('ps-xp').textContent       = p.xp||0;
  document.getElementById('xp-fill').style.width     = Math.min((p.xp%1000)/10,100)+'%';
  document.getElementById('xp-sub').textContent      = `${p.xp%1000} / 1000 XP`;
  document.getElementById('set-name').value = p.name;
  document.getElementById('set-bio').value  = p.bio||'';
  const [{ count:fw },{ count:fwg },{ count:pc }] = await Promise.all([
    sb.from('followers').select('*',{count:'exact',head:true}).eq('following_id',USER.id),
    sb.from('followers').select('*',{count:'exact',head:true}).eq('follower_id',USER.id),
    sb.from('posts').select('*',{count:'exact',head:true}).eq('user_id',USER.id),
  ]);
  document.getElementById('ps-followers').textContent = fw||0;
  document.getElementById('ps-following').textContent = fwg||0;
  document.getElementById('ps-posts').textContent     = pc||0;
  const { data:myp } = await sb.from('posts').select('*,profiles(name,username)').eq('user_id',USER.id).order('created_at',{ascending:false});
  document.getElementById('my-posts').innerHTML = myp?.length ? myp.map(mkPost).join('') : '<div class="empty">No posts yet</div>';
}
async function saveSettings() {
  const name=document.getElementById('set-name').value.trim();
  const bio =document.getElementById('set-bio').value.trim();
  await sb.from('profiles').update({name,bio}).eq('id',USER.id);
  PROFILE.name=name; PROFILE.bio=bio;
  document.getElementById('sb-name').textContent  = name;
  document.getElementById('hero-name').textContent= name.split(' ')[0];
}

// ── GAMES ──────────────────────────────────────────
async function loadGames() {
  const el = document.getElementById('games-grid');
  const { data:games } = await sb.from('games').select('*').eq('is_active',true);
  if (!games?.length) { el.innerHTML='<div class="empty">No games yet. Ask your teacher to add some!</div>'; return; }
  el.innerHTML = games.map(g=>`
    <div class="game-card" onclick="playGame('${g.id}','${x(g.game_url)}','${x(g.name)}',${g.xp_reward})">
      <div class="gc-icon">${g.icon||'G'}</div>
      <div class="gc-name">${x(g.name)}</div>
      <div class="gc-xp">+${g.xp_reward} XP</div>
      <div class="gc-desc">${x(g.description||'')}</div>
    </div>`).join('');
}
async function playGame(id, url, name, xp) {
  document.getElementById('game-frame').src = url;
  document.getElementById('gp-name').textContent = name;
  document.querySelectorAll('.pg').forEach(p=>p.classList.remove('active'));
  document.getElementById('pg-game-player').classList.add('active');
  await sb.from('profiles').update({games_played:(PROFILE.games_played||0)+1}).eq('id',USER.id);
  PROFILE.games_played=(PROFILE.games_played||0)+1;
  document.getElementById('h-games').textContent=PROFILE.games_played;
  addXP(xp); addAct('game','Played '+name,xp);
}

// ── TRACKS ──────────────────────────────────────────
async function loadTracks() {
  const { data:p } = await sb.from('profiles').select('*').eq('id',USER.id).single();
  document.getElementById('tr-games').textContent = p.games_played||0;
  document.getElementById('tr-xp').textContent    = p.xp||0;
  document.getElementById('tr-pdfs').textContent  = p.pdfs_read||0;
  document.getElementById('tr-time').textContent  = (p.time_spent||0)+' min';
  const { data:acts } = await sb.from('activity_log').select('*').eq('user_id',USER.id).order('created_at',{ascending:false}).limit(30);
  const el = document.getElementById('act-log');
  const colors = { game:'#7C3AED', post:'#2563EB', pdf:'#F59E0B', chat:'#10B981' };
  el.innerHTML = acts?.length ? acts.map(a=>`
    <div class="act-item">
      <div class="act-dot" style="background:${colors[a.activity_type]||'#6B7280'}"></div>
      <div class="act-info"><div class="act-name">${x(a.activity_name)}</div><div class="act-time">${ago(a.created_at)}</div></div>
      <div class="act-xp">+${a.xp_gained} XP</div>
    </div>`).join('')
  : '<div class="empty">No activity yet</div>';
}

// ── CHAT ──────────────────────────────────────────
async function loadChat() {
  const el = document.getElementById('chat-msgs');
  el.innerHTML = '';
  const { data:msgs } = await sb.from('chat_messages').select('*').order('created_at').limit(60);
  msgs?.forEach(m=>appendChat(m));
  el.scrollTop = el.scrollHeight;
}
function appendChat(m) {
  const el  = document.getElementById('chat-msgs');
  const mine= m.user_id===USER?.id;
  const div = document.createElement('div');
  div.className = 'chat-msg'+(mine?' mine':'');
  div.innerHTML = (!mine?`<div class="msg-who">@${x(m.username)}</div>`:'')+`<div class="msg-txt">${x(m.content)}</div>`;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}
async function sendMsg() {
  const inp = document.getElementById('chat-in');
  const txt = inp.value.trim();
  if (!txt) return;
  await sb.from('chat_messages').insert({user_id:USER.id,username:PROFILE.username,content:txt});
  inp.value=''; addXP(1);
}
function setupRealtime() {
  chatSub = sb.channel('chat').on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_messages'},p=>{
    if (document.getElementById('pg-chat').classList.contains('active')) appendChat(p.new);
  }).subscribe();
}

// ── BOT (GEMINI) ──────────────────────────────────
// Gemini API key is fetched from Supabase app_config table set by admin
let GEMINI_KEY = null;

async function loadGeminiKey() {
  if (GEMINI_KEY) return GEMINI_KEY;
  const { data } = await sb.from('app_config').select('value').eq('key','gemini_api_key').maybeSingle();
  GEMINI_KEY = data?.value || null;
  return GEMINI_KEY;
}

async function sendBot() {
  const inp = document.getElementById('bot-in');
  const msg = inp.value.trim();
  if (!msg) return;
  inp.value = '';

  const el = document.getElementById('bot-msgs');
  el.innerHTML += `<div class="user-row"><div class="user-bubble">${x(msg)}</div></div>`;

  const tid = 't'+Date.now();
  el.innerHTML += `<div class="bot-row" id="${tid}">
    <div class="bot-av"><svg width="16" height="16" viewBox="0 0 20 20" fill="none"><rect x="4" y="6" width="12" height="9" rx="2" stroke="white" stroke-width="1.5"/><circle cx="8" cy="10" r="1" fill="white"/><circle cx="12" cy="10" r="1" fill="white"/><path d="M10 6V3" stroke="white" stroke-width="1.5" stroke-linecap="round"/></svg></div>
    <div class="bot-bubble">Thinking...</div>
  </div>`;
  el.scrollTop = el.scrollHeight;

  try {
    const apiKey = await loadGeminiKey();
    if (!apiKey) {
      document.getElementById(tid).querySelector('.bot-bubble').textContent =
        'AI Bot is not set up yet. Ask admin to add the Gemini API key in the admin panel.';
      return;
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are a helpful learning assistant for students aged 6-18. 
Answer this question clearly and simply. Maximum 4 sentences. 
Be encouraging. Do not use emojis.
Question: ${msg}`
            }]
          }],
          generationConfig: { maxOutputTokens: 400, temperature: 0.7 }
        })
      }
    );

    const data = await res.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Could not get a response. Please try again.';
    document.getElementById(tid).querySelector('.bot-bubble').textContent = reply;
    addXP(2); addAct('chat','Used AI Bot',2);
  } catch(err) {
    document.getElementById(tid).querySelector('.bot-bubble').textContent =
      'Connection error. Please check your internet and try again.';
  }
  el.scrollTop = el.scrollHeight;
}

// ── PDFs ──────────────────────────────────────────
async function loadPDFs() {
  const el = document.getElementById('pdf-list');
  const topicsEl = document.getElementById('pdf-topics');
  const { data:pdfs } = await sb.from('pdfs').select('*').eq('is_active',true);
  if (!pdfs?.length) { el.innerHTML='<div class="empty">No PDFs yet</div>'; topicsEl.innerHTML=''; return; }
  window._pdfs = pdfs;
  const topics = ['All',...new Set(pdfs.map(p=>p.topic).filter(Boolean))];
  topicsEl.innerHTML = topics.map((t,i)=>`<button class="tchip${i===0?' active':''}" onclick="filterPDF('${t}',this)">${t}</button>`).join('');
  renderPDFs(pdfs);
}
function filterPDF(topic, btn) {
  document.querySelectorAll('.tchip').forEach(c=>c.classList.remove('active'));
  btn.classList.add('active');
  renderPDFs(topic==='All' ? window._pdfs : window._pdfs.filter(p=>p.topic===topic));
}
function renderPDFs(list) {
  document.getElementById('pdf-list').innerHTML = list.map(p=>`
    <div class="pdf-card" onclick="openPDF('${p.id}','${x(p.pdf_url)}','${x(p.title)}',${p.xp_reward})">
      <div class="pdf-thumb">${p.thumbnail_url?`<img src="${p.thumbnail_url}" class="pdf-thumb-img"/>`:'<div class="pdf-thumb-ph"><svg width="22" height="22" viewBox="0 0 20 20" fill="none"><path d="M4 2h8l4 4v12H4z" stroke="#6B7280" stroke-width="1.5"/><path d="M12 2v4h4M7 11h6M7 14h4" stroke="#6B7280" stroke-width="1.5" stroke-linecap="round"/></svg></div>'}</div>
      <div class="pdf-info">
        <div class="pdf-title">${x(p.title)}</div>
        ${p.topic?`<div class="pdf-topic">${x(p.topic)}</div>`:''}
        <div class="pdf-desc">${x(p.description||'')}</div>
        <div class="pdf-xp">+${p.xp_reward} XP</div>
      </div>
    </div>`).join('');
}
async function openPDF(id, url, title, xp) {
  window.open(url,'_blank');
  await sb.from('profiles').update({pdfs_read:(PROFILE.pdfs_read||0)+1}).eq('id',USER.id);
  PROFILE.pdfs_read=(PROFILE.pdfs_read||0)+1;
  addXP(xp); addAct('pdf','Read: '+title,xp);
}

// ── XP & ACTIVITY ──────────────────────────────────
async function addXP(n) {
  if (!USER||!PROFILE) return;
  const newXP = (PROFILE.xp||0)+n;
  await sb.from('profiles').update({xp:newXP}).eq('id',USER.id);
  PROFILE.xp=newXP; setXP(newXP);
  document.getElementById('h-xp').textContent=newXP;
}
async function addAct(type, name, xp) {
  if (!USER) return;
  await sb.from('activity_log').insert({user_id:USER.id,activity_type:type,activity_name:name,xp_gained:xp});
}

// ── UTILS ──────────────────────────────────────────
function ago(d) {
  const s=Math.floor((Date.now()-new Date(d).getTime())/1000);
  if (s<60) return 'just now';
  if (s<3600) return Math.floor(s/60)+'m ago';
  if (s<86400) return Math.floor(s/3600)+'h ago';
  return Math.floor(s/86400)+'d ago';
}
function x(s) {
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
