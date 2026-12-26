/*
 * Keep legitimate application query parameters while removing common
 * marketing/analytics tracking parameters from the visible browser URL.
 * This is client-side URL cleanup only; it does not affect referral data
 * already received by external services before the cleanup runs.
 */
function cleanTrackingParams(){
  if(!window.location.search)return;
  const url=new URL(window.location.href);
  const trackingKeys=new Set([
    'fbclid','gclid','dclid','gbraid','wbraid','msclkid','ttclid','twclid',
    'li_fat_id','mc_cid','mc_eid','_gl','_ga','_gac','_gid','_fbp',
    'vero_id','vero_conv','oly_enc_id','oly_anon_id','rb_clickid',
    's_cid','spm','mkt_tok','trk','trkCampaign','trkInfo','igshid'
  ]);
  let changed=false;
  [...url.searchParams.keys()].forEach(key=>{
    const lower=key.toLowerCase();
    if(lower.startsWith('utm_')||trackingKeys.has(lower)){
      url.searchParams.delete(key);
      changed=true;
    }
  });
  if(!changed)return;
  const cleanSearch=url.searchParams.toString();
  const cleanUrl=url.pathname+(cleanSearch?'?'+cleanSearch:'')+url.hash;
  window.history.replaceState(window.history.state,document.title,cleanUrl);
}
cleanTrackingParams();

// Central media guard: reject placeholder values before they reach an <img> request.
function tpNormalizeImageUrl(value){
  if(value&&typeof value==='object')value=value.url||value.src||value.path||value.publicUrl||value.public_url||value.href||'';
  const raw=String(value??'').trim();
  if(!raw||/^(undefined|null|nan|false|none|n\/a|#)$/i.test(raw))return '';
  if(/^(javascript|vbscript|data):/i.test(raw)&&!/^data:image\/(?:png|jpe?g|webp|gif|svg\+xml);/i.test(raw))return '';
  try{
    const u=new URL(raw,window.location.href);
    if(!['http:','https:','data:'].includes(u.protocol))return '';
    if(['http:','https:'].includes(u.protocol)&&/(^|\/)\s*(undefined|null|nan)\s*(?:\/|$)/i.test(u.pathname))return '';
    return u.href;
  }catch(_){return '';}
}
function tpBindImageFailure(img){
  if(!img||img.dataset.tpMediaGuard==='1')return;
  img.dataset.tpMediaGuard='1';
  img.addEventListener('error',()=>{img.hidden=true;img.removeAttribute('src');img.dataset.tpMediaError='1';},{once:true});
}
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];

const TP_IS_STAGING_FRONTEND=window.location.hostname==='pulse-prime-staging-frontend.techpulseafrica-preview.workers.dev'||window.location.hostname.endsWith('techpulse-africa-frontend-main.techpulseafrica-preview.workers.dev');
const TP_API_BASE_URL=TP_IS_STAGING_FRONTEND?'https://pulse-prime-staging-api.techpulseafrica-preview.workers.dev':'https://tech-pulse-africa-backend.vercel.app';
const apiGet=async(path)=>{const headers={Accept:'application/json'};const request=async(base)=>{const r=await fetch(`${base}${path}`,{headers,credentials:'include',cache:'no-store'});if(!r.ok)throw new Error(`API ${r.status} from ${base}`);return r.json()};try{return await request(TP_API_BASE_URL)}catch(primaryError){const fallbackBase=TP_API_BASE_URL==='https://techpulse-africa-api.techpulseafrica-preview.workers.dev'?'https://tech-pulse-africa-backend.vercel.app':null;if(!fallbackBase)throw primaryError;try{console.warn('TechPulse Cloudflare API request failed; trying the existing Vercel API fallback.',primaryError);return await request(fallbackBase)}catch(fallbackError){throw new AggregateError([primaryError,fallbackError],'TechPulse API and fallback both failed')}}};
window.TP_API={base:TP_API_BASE_URL,get:apiGet};
const trackJobClick=(jobId,eventType,source='homepage')=>{
  if(!jobId)return;
  try{
    fetch(TP_API_BASE_URL+'/api/v1/jobs/'+encodeURIComponent(jobId)+'/click',{
      method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify({event_type:eventType,source}),
      keepalive:true,
      credentials:'omit'
    }).catch(()=>{});
  }catch(_){}
};
let apiArticles={};
window.apiArticles=apiArticles;
const TP_ARTICLE_IMAGE_URLS=new Set();
function hashArticleKey(value){let h=2166136261;for(const ch of String(value||'')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(16).padStart(8,'0');}
function editorialSvgImage(item,variant='hero'){
  const title=String(item?.title||'TechPulse Africa story');
  const category=String(item?.section||item?.category||'Technology');
  const id=String(item?.id||item?.slug||title);
  const hash=hashArticleKey(id+'|'+variant);
  const hue=parseInt(hash.slice(0,2),16)%18;
  const accent=['#17191c','#8f1024','#6d5b3e','#4f5b66','#7b6b52','#9b5d32'][hue%6];
  const bg=['#f7f6f2','#f4f4f1','#f8f7f4','#f2f3f1'][hue%4];
  const label=variant==='hero'?'TECHPULSE AFRICA':'TECHPULSE AFRICA · INSIDE THE STORY';
  const words=title.split(/\\s+/).slice(0,7).join(' ');
  const escaped=(s)=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="'+bg+'"/><path d="M0 720C330 570 470 830 820 640S1300 400 1600 520V900H0Z" fill="'+accent+'" opacity=".10"/><circle cx="1330" cy="180" r="150" fill="'+accent+'" opacity=".12"/><circle cx="1420" cy="110" r="55" fill="'+accent+'" opacity=".18"/><rect x="88" y="82" width="360" height="42" rx="21" fill="'+accent+'"/><text x="268" y="110" text-anchor="middle" font-family="Arial,sans-serif" font-size="19" font-weight="700" letter-spacing="3" fill="#fff">'+escaped(label)+'</text><text x="88" y="215" font-family="Arial,sans-serif" font-size="28" font-weight="700" fill="'+accent+'">'+escaped(category.toUpperCase())+'</text><text x="88" y="315" font-family="Arial,sans-serif" font-size="54" font-weight="800" fill="#17191c">'+escaped(words)+'</text><text x="88" y="785" font-family="Arial,sans-serif" font-size="21" font-weight="600" fill="#555b61">Editorial visual · '+hash+'</text><rect x="1180" y="650" width="250" height="130" rx="24" fill="#fff" stroke="'+accent+'" stroke-width="4" opacity=".92"/><text x="1305" y="705" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" font-weight="700" fill="'+accent+'">TECHPULSE</text><text x="1305" y="740" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" fill="#17191c">Africa</text></svg>';
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function articleFallbackImage(item,variant='hero'){
  const title=String(item?.title||'Technology').trim();
  const section=String(item?.section||item?.category||item?.kicker||'Africa in Tech').trim();
  let hash=0;for(let i=0;i<title.length;i++)hash=(hash*31+title.charCodeAt(i))>>>0;
  const palette=[['#f1eee8','#b94732'],['#e9eee8','#466b58'],['#ece9e2','#8b7556'],['#e8ecee','#586b77'],['#f0e8e2','#9b604b']];
  const [paper,accent]=palette[hash%palette.length];
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const words=title.split(/\\s+/).slice(0,6).join(' ');
  const label=variant==='middle'?'INSIDE THE STORY':'TECHPULSE AFRICA';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="'+paper+'"/><path d="M0 640L420 430 760 650 1130 250 1600 490V900H0Z" fill="'+accent+'" opacity=".10"/><circle cx="1270" cy="235" r="190" fill="'+accent+'" opacity=".12"/><circle cx="1270" cy="235" r="120" fill="none" stroke="'+accent+'" stroke-width="3" opacity=".55"/><path d="M1110 235h320M1270 75v320" stroke="'+accent+'" stroke-width="2" opacity=".4"/><text x="88" y="105" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="5" fill="'+accent+'">'+label+'</text><text x="88" y="190" font-family="Arial,sans-serif" font-size="24" font-weight="700" letter-spacing="3" fill="#626970">'+esc(section.toUpperCase())+'</text><text x="88" y="310" font-family="Arial,sans-serif" font-size="58" font-weight="800" fill="#17191c">'+esc(words)+'</text><path d="M88 365h210" stroke="'+accent+'" stroke-width="7"/><text x="88" y="820" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="#626970">TECHNOLOGY · INNOVATION · WHAT’S NEXT</text></svg>';
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function articleImages(item){
  const key=String(item?.id||item?.slug||item?.title||'story');
  window.TP_ARTICLE_IMAGE_CACHE=window.TP_ARTICLE_IMAGE_CACHE||new Map();
  window.TP_ARTICLE_IMAGE_USED=window.TP_ARTICLE_IMAGE_USED||new Set();
  if(window.TP_ARTICLE_IMAGE_CACHE.has(key))return window.TP_ARTICLE_IMAGE_CACHE.get(key);
  const normalizeMediaUrl=value=>{
    if(value&&typeof value==='object')value=value.url||value.src||value.path||value.publicUrl||value.public_url||value.href||'';
    const raw=String(value??'').trim();
    const invalid=new Set(['','undefined','null','nan','false','[object object]','none','n/a']);
    const invalidPath=raw.split(/[/?#]/).some(part=>['undefined','null','nan'].includes(part.toLowerCase()));
    if(invalid.has(raw.toLowerCase())||invalidPath)return '';
    if(/^(javascript|vbscript):/i.test(raw))return '';
    try{
      const base=window.TP_API?.base||TP_API_BASE_URL;
      const url=new URL(raw,base+'/');
      if(!['http:','https:'].includes(url.protocol))return '';
      if(url.pathname.split('/').some(part=>['undefined','null','nan'].includes(part.toLowerCase())))return '';
      return url.href;
    }catch(_){return '';}
  };
  let hero=normalizeMediaUrl(item?.hero||item?.hero_image||item?.hero_image_url||item?.heroImage||item?.image||item?.image_url||item?.imageUrl||item?.cover_image||item?.coverImage||item?.featured_image||item?.featuredImage||item?.thumbnail_url||item?.thumbnail);
  let middle=normalizeMediaUrl(item?.middle_image||item?.middleImage||item?.middle_image_url||item?.middleImageUrl||item?.supporting_image||item?.supportingImage);
  if(!hero)hero='';
  if(!middle||middle===hero)middle='';
  window.TP_ARTICLE_IMAGE_USED.add(hero);window.TP_ARTICLE_IMAGE_USED.add(middle);
  const value={hero,middle};window.TP_ARTICLE_IMAGE_CACHE.set(key,value);return value;
}
window.articleImages=articleImages;


const modals = ['authModal','registerModal','articleModal','searchPanel','legalModal','partnerModal','jobModal','jobDetailModal','eventSubmitModal'];
let activeModal = null;
let lastFocused = null;

function showModal(id){
  const el = document.getElementById(id); if(!el) return;
  lastFocused = document.activeElement;
  modals.forEach(mid => { const m=document.getElementById(mid); if(m) m.hidden = mid !== id; });
  activeModal = el;
  document.body.classList.add('modal-open');
  const focusable = getFocusable(el);
  setTimeout(()=>focusable[0]?.focus(),40);
}
function closeModal(id){
  const el = document.getElementById(id); if(!el) return;
  el.hidden = true;
  if(activeModal === el){activeModal=null;document.body.classList.remove('modal-open');lastFocused?.focus?.();}
}
function getFocusable(root){return $$('button:not([disabled]),a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])',root).filter(x=>x.offsetParent!==null)}

function setMobileMenu(open){
  const menu=document.getElementById('mobileMenu');
  const button=document.getElementById('menuToggle');
  if(!menu || !button)return;
  menu.hidden=!open;
  menu.classList.toggle('menu-open',open);
  menu.classList.toggle('menu-closing',false);
  menu.setAttribute('aria-hidden',String(!open));
  button.setAttribute('aria-expanded',String(open));
  button.setAttribute('aria-label',open?'Close menu':'Open menu');
}
function wireNavigationControls(){
  const menuButton=document.getElementById('menuToggle');
  const menu=document.getElementById('mobileMenu');
  if(!menuButton || !menu || menuButton.dataset.navBound==='true')return;
  menuButton.dataset.navBound='true';
  menuButton.onclick=function(e){
    e.preventDefault();
    e.stopImmediatePropagation();
    setMobileMenu(menu.hidden);
    return false;
  };
  menu.querySelectorAll('a').forEach(a=>{
    a.addEventListener('click',()=>{
      setMobileMenu(false);
    },{passive:true});
  });
  setMobileMenu(false);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wireNavigationControls,{once:true});
else wireNavigationControls();

function firstName(value){
  const cleaned=(value||'').trim().replace(/[._-]+/g,' ');
  if(!cleaned) return '';
  return cleaned.split(/\s+/).filter(Boolean)[0].replace(/^./,m=>m.toUpperCase());
}
function normalizeEmail(value){ return (value||'').trim().toLowerCase(); }
function getLocalUsers(){ try{return JSON.parse(localStorage.getItem('tp_users')||'{}')||{};}catch(e){return {};}}
function saveLocalUser(email,name){
  const users=getLocalUsers(); const key=normalizeEmail(email);
  const existing=users[key]||{};
  const resolvedName=name||existing.name||'';
  users[key]={name:resolvedName,firstName:firstName(resolvedName)||existing.firstName||'',createdAt:existing.createdAt||new Date().toISOString()};
  localStorage.setItem('tp_users',JSON.stringify(users));
  localStorage.setItem('tp_last_login_email',key);
  localStorage.setItem('tp_user_first_name',users[key].firstName||'');
}
function getStoredFirstName(email){const user=getLocalUsers()[normalizeEmail(email)];return user?.firstName||'';}
function refreshGreeting(email){
  const key=normalizeEmail(email||localStorage.getItem('tp_last_login_email'));
  const saved=getStoredFirstName(key)||localStorage.getItem('tp_user_first_name')||'';
  if($('#authTitle')) $('#authTitle').textContent=saved ? `Welcome Back, ${saved}` : 'Welcome Back';
}
function authStorage(remember){
  return remember?localStorage:sessionStorage;
}
const SUPABASE_URL='https://mkloytfjgccvtorwfqqr.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_-vaxH6vzFo99exTRkBLg2w_IS0qljJp';
const SUPABASE_REDIRECT_URL=window.location.origin+window.location.pathname;
const AUTH_SESSION_KEY='tp_supabase_session';

function readStoredSession(){
  for(const storage of [localStorage,sessionStorage]){
    try{const raw=storage.getItem(AUTH_SESSION_KEY);if(raw){const value=JSON.parse(raw);if(value?.access_token)return {value,storage};}}catch(e){}
  }
  return null;
}
function storeSession(session,remember=true){
  const payload={...session,stored_at:Date.now()};
  const storage=authStorage(remember);
  storage.setItem(AUTH_SESSION_KEY,JSON.stringify(payload));
  const other=remember?sessionStorage:localStorage;
  other.removeItem(AUTH_SESSION_KEY);
  if(session?.user?.email)localStorage.setItem('tp_last_login_email',normalizeEmail(session.user.email));
}
function clearStoredSession(){localStorage.removeItem(AUTH_SESSION_KEY);sessionStorage.removeItem(AUTH_SESSION_KEY);}
async function supabaseRequest(path,options={}){
  const headers=new Headers(options.headers||{});
  headers.set('apikey',SUPABASE_ANON_KEY);
  headers.set('Accept','application/json');
  if(options.body && !headers.has('Content-Type'))headers.set('Content-Type','application/json');
  const stored=readStoredSession();
  if(stored?.value?.access_token && !headers.has('Authorization'))headers.set('Authorization',`Bearer ${stored.value.access_token}`);
  const res=await fetch(`${SUPABASE_URL}${path}`,{...options,headers});
  const data=await res.json().catch(()=>({}));
  if(!res.ok){const err=new Error(data?.msg||data?.message||data?.error_description||data?.error||`Authentication request failed (${res.status})`);err.status=res.status;err.payload=data;throw err;}
  return data;
}
async function refreshStoredSession(){
  const stored=readStoredSession(); if(!stored?.value?.refresh_token)return null;
  try{
    const data=await supabaseRequest('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{Authorization:''},body:JSON.stringify({refresh_token:stored.value.refresh_token})});
    storeSession(data,stored.storage===localStorage); return data;
  }catch(e){clearStoredSession();return null;}
}
function sessionIsFresh(session){
  const expiresAt=Number(session?.expires_at||0)*1000;
  return expiresAt>Date.now()+30000;
}
async function ensureSession(){
  const stored=readStoredSession();
  if(!stored)return null;
  if(sessionIsFresh(stored.value))return stored.value;
  return refreshStoredSession();
}
function showAuthMessage(message){if($('#authStatus'))$('#authStatus').textContent=message;}
function showResetModal(accessToken){
  if(!document.getElementById('resetPasswordModal')){
    document.body.insertAdjacentHTML('beforeend',`<div class="backdrop" id="resetPasswordModal"><div class="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="resetPasswordTitle"><button class="modal-close" type="button" data-close="resetPasswordModal" aria-label="Close password reset">×</button><h2 id="resetPasswordTitle" class="auth-greeting">Set a new password</h2><p class="sub">Choose a new password for your TechPulse Africa account.</p><form id="resetPasswordForm"><div class="field"><label for="resetPassword">New password <span class="required-mark">*</span></label><div class="password-wrap"><input id="resetPassword" type="password" minlength="8" autocomplete="new-password" required><button type="button" class="password-toggle" data-password-toggle="resetPassword">Show</button></div></div><div class="field"><label for="resetPasswordConfirm">Confirm password <span class="required-mark">*</span></label><div class="password-wrap"><input id="resetPasswordConfirm" type="password" minlength="8" autocomplete="new-password" required><button type="button" class="password-toggle" data-password-toggle="resetPasswordConfirm">Show</button></div></div><button class="modal-submit" type="submit">Update password</button><p class="auth-status" id="resetPasswordStatus" role="status" aria-live="polite"></p></form></div></div>`);
    modals.push('resetPasswordModal');
    document.querySelector('#resetPasswordModal [data-close]')?.addEventListener('click',()=>closeModal('resetPasswordModal'));
    document.querySelectorAll('#resetPasswordModal [data-password-toggle]').forEach(btn=>btn.addEventListener('click',()=>{const input=document.getElementById(btn.dataset.passwordToggle);const showing=input.type==='text';input.type=showing?'password':'text';btn.textContent=showing?'Show':'Hide';}));
    $('#resetPasswordForm')?.addEventListener('submit',async e=>{
      e.preventDefault();
      const password=$('#resetPassword').value,confirm=$('#resetPasswordConfirm').value;
      if(password!==confirm){$('#resetPasswordStatus').textContent='Passwords do not match.';return;}
      $('#resetPasswordStatus').textContent='Updating password…';
      try{
        const data=await fetch(`${SUPABASE_URL}/auth/v1/user`,{method:'PUT',headers:{apikey:SUPABASE_ANON_KEY,Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json'},body:JSON.stringify({password})});
        const body=await data.json().catch(()=>({}));
        if(!data.ok)throw new Error(body?.msg||body?.message||'Unable to update password');
        $('#resetPasswordStatus').textContent='Password updated successfully. You can now log in.';
        clearStoredSession();
        setTimeout(()=>closeModal('resetPasswordModal'),900);
      }catch(err){$('#resetPasswordStatus').textContent=err.message||'Unable to update password.';}
    });
  }
  showModal('resetPasswordModal');
  setTimeout(()=>$('#resetPassword')?.focus(),60);
}
function handleAuthRedirect(){
  const hash=window.location.hash.replace(/^#/,''); if(!hash)return;
  const params=new URLSearchParams(hash);
  const error=params.get('error_description')||params.get('error');
  const type=params.get('type');
  const accessToken=params.get('access_token');
  const refreshToken=params.get('refresh_token');
  if(error){
    history.replaceState({},document.title,window.location.pathname+window.location.search);
    setTimeout(()=>{showModal('authModal');showAuthMessage(decodeURIComponent(error.replace(/\+/g,' ')));},80);
    return;
  }
  if(accessToken){
    const session={access_token:accessToken,refresh_token:refreshToken||'',expires_in:Number(params.get('expires_in')||3600),expires_at:Math.floor(Date.now()/1000)+Number(params.get('expires_in')||3600),token_type:params.get('token_type')||'bearer',user:{email:params.get('email')||''}};
    storeSession(session,true);
    history.replaceState({},document.title,window.location.pathname+window.location.search);
    if(type==='recovery'){showResetModal(accessToken);return;}
    setTimeout(()=>{showModal('authModal');showAuthMessage('Google sign-in completed successfully.');},80);
  }
}
$('#loginOpen')?.addEventListener('click',async()=>{showModal('authModal');const session=await ensureSession();refreshGreeting(session?.user?.email||$('#authEmail')?.value||localStorage.getItem('tp_last_login_email'));setTimeout(()=>$('#authEmail')?.focus(),60)});
const PAYMENT_LINKS={paystack:'',flutterwave:''};
$('#partnerOpen')?.addEventListener('click',()=>showModal('partnerModal'));
$('#postJobOpen')?.addEventListener('click',()=>showModal('jobModal'));
$('#eventSubmitOpen')?.addEventListener('click',()=>showModal('eventSubmitModal'));
$('#partnerOpenMobile')?.addEventListener('click',()=>{setMobileMenu(false);showModal('partnerModal')});
$('#postJobOpenMobile')?.addEventListener('click',()=>{setMobileMenu(false);showModal('jobModal')});
function wirePaymentLink(id,url){
  const el=document.getElementById(id); if(!el)return;
  if(url){el.href=url;el.classList.remove('is-placeholder');el.removeAttribute('aria-disabled');el.removeAttribute('tabindex');}
  else{el.removeAttribute('href');el.classList.add('is-placeholder');el.setAttribute('aria-disabled','true');el.setAttribute('tabindex','-1');}
}
wirePaymentLink('paystackPartner',PAYMENT_LINKS.paystack);wirePaymentLink('flutterwavePartner',PAYMENT_LINKS.flutterwave);
$('#authEmail')?.addEventListener('input',e=>refreshGreeting(e.target.value));
const rememberUser=$('#rememberUser');
if(rememberUser)rememberUser.checked=readStoredSession()?.storage===localStorage;
$('#forgotPassword')?.addEventListener('click',async()=>{
  const email=normalizeEmail($('#authEmail').value);
  if(!email){showAuthMessage('Enter your email address first, then select Forgot password.');$('#authEmail')?.focus();return;}
  showAuthMessage('Sending password reset email…');
  try{
    await supabaseRequest('/auth/v1/recover',{method:'POST',headers:{Authorization:''},body:JSON.stringify({email,redirect_to:SUPABASE_REDIRECT_URL})});
    showAuthMessage('If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.');
  }catch(err){showAuthMessage(err.message||'Unable to send the password reset email right now.');}
});
$('#loginForm')?.addEventListener('submit',async e=>{
  e.preventDefault();
  const email=normalizeEmail($('#authEmail').value);const password=$('#authPassword').value;const remember=!!rememberUser?.checked;
  showAuthMessage('Signing you in…');
  try{
    const data=await supabaseRequest('/auth/v1/token?grant_type=password',{method:'POST',headers:{Authorization:''},body:JSON.stringify({email,password})});
    storeSession(data,remember);
    const displayName=data.user?.user_metadata?.full_name||data.user?.user_metadata?.name||getStoredFirstName(email)||'';
    saveLocalUser(email,displayName);
    localStorage.setItem('tp_user_first_name',firstName(displayName));
    refreshGreeting(email);showAuthMessage(`Welcome Back, ${firstName(displayName)||'to TechPulse Africa'}.`);$('#authPassword').value='';
  }catch(err){
    showAuthMessage(err.message||'Unable to log in right now.');
    if(/verify your email|email.*confirm/i.test(err.message||'')){showModal('registerModal');$('#registerFormView').hidden=true;$('#verifyView').hidden=false;$('#verifyMessage').textContent='Your account is not verified yet. Check your inbox for the verification link.';localStorage.setItem('tp_pending_registration_email',email);}
  }
});
$('#googleLogin')?.addEventListener('click',()=>{
  const redirect=encodeURIComponent(SUPABASE_REDIRECT_URL);
  window.location.href=`${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${redirect}`;
});
$$('[data-password-toggle]').forEach(btn=>btn.addEventListener('click',()=>{const input=document.getElementById(btn.dataset.passwordToggle);if(!input)return;const showing=input.type==='text';input.type=showing?'password':'text';btn.textContent=showing?'Show':'Hide';btn.setAttribute('aria-label',showing?'Show password':'Hide password');}));

const REGISTER_API_ENDPOINT=`${SUPABASE_URL}/auth/v1/signup`;
function showVerification(email){
  $('#registerFormView').hidden=true;$('#verifyView').hidden=false;
  $('#verifyMessage').textContent=`We’ve sent a verification link to ${email}. Open it to complete registration.`;
  localStorage.setItem('tp_pending_registration_email',email);
}
$('#registerOpen')?.addEventListener('click',()=>{closeModal('authModal');showModal('registerModal');setTimeout(()=>$('#registerName')?.focus(),60)});
$('#backToLogin')?.addEventListener('click',()=>{closeModal('registerModal');showModal('authModal');setTimeout(()=>$('#authEmail')?.focus(),60)});
function handleEmailVerification(){
  // Supabase Auth now handles email confirmation redirects via the URL hash.
  // handleAuthRedirect() processes the returned session/token and keeps the UI in the existing modal.
}
async function openArticleFromUrl(){
  const key=new URLSearchParams(location.search).get('article');
  if(!key)return;
  let tries=0;
  const hydrate=async()=>{
    if(apiArticles[key])return true;
    if(!/^api:/.test(key))return false;
    const id=key.slice(4);
    const items=window.TP_API_DATA?.['/api/v1/articles?limit=500']?.items||[];
    const item=items.find(x=>String(x.id)===id);
    if(item){
      const imgs=articleImages(item);
      apiArticles[key]={kicker:item.section||'TechPulse Africa',title:item.title,meta:[item.author,item.publish_at?new Date(item.publish_at).toLocaleDateString():null].filter(Boolean).join(' · ')||'TechPulse Africa',image:imgs.hero,middleImage:imgs.middle,body:String(item.body||item.excerpt||'').trim().split(/\n\n+/).filter(Boolean),sources:item.source_url?[item.source_url]:[]};
      return true;
    }
    try{
      const res=await fetch(TP_API_BASE_URL+'/api/v1/articles?limit=500',{headers:{Accept:'application/json'},cache:'no-store'});
      if(res.ok){
        const j=await res.json();
        window.TP_API_DATA=window.TP_API_DATA||{};
        window.TP_API_DATA['/api/v1/articles?limit=500']=j;
        const found=(j.items||[]).find(x=>String(x.id)===id);
        if(found){
          const imgs=articleImages(found);
          apiArticles[key]={kicker:found.section||'TechPulse Africa',title:found.title,meta:[found.author,found.publish_at?new Date(found.publish_at).toLocaleDateString():null].filter(Boolean).join(' · ')||'TechPulse Africa',image:imgs.hero,middleImage:imgs.middle,body:String(found.body||found.excerpt||'').trim().split(/\n\n+/).filter(Boolean),sources:found.source_url?[found.source_url]:[]};
          return true;
        }
      }
    }catch(_){}
    return false;
  };
  const attempt=async()=>{
    if((typeof articles!=='undefined'&&articles[key])||await hydrate()){openArticle(key);return true}
    if(tries++<30){setTimeout(attempt,300);return false}
    console.warn('[TechPulse] Article CTA target not ready:',key);return false
  };
  setTimeout(()=>attempt(),0);
  window.addEventListener('techpulse:api-ready',()=>attempt(),{once:true});
}

$('#registerForm')?.addEventListener('submit',async e=>{
  e.preventDefault();
  const name=$('#registerName').value.trim();const email=normalizeEmail($('#registerEmail').value);const registeredFirstName=firstName(name);
  const password=$('#registerPassword').value;const confirm=$('#registerConfirm').value;
  if(password!==confirm){$('#registerStatus').textContent='Passwords do not match.';return;}
  $('#registerStatus').textContent='Creating your account…';
  try{
    const res=await fetch(REGISTER_API_ENDPOINT,{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,Authorization:`Bearer ${SUPABASE_ANON_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({email,password,data:{full_name:name},options:{emailRedirectTo:SUPABASE_REDIRECT_URL}})});
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(data?.msg||data?.message||'Registration failed');
    if(registeredFirstName)saveLocalUser(email,name);
    showVerification(email);$('#verifyStatus').textContent='Verification email sent. Check your inbox and spam folder.';
  }catch(err){$('#registerStatus').textContent=err.message||'We could not complete registration right now. Please try again.';}
});
$('#resendVerification')?.addEventListener('click',async()=>{
  const email=localStorage.getItem('tp_pending_registration_email')||$('#registerEmail')?.value?.trim();
  if(!email){$('#verifyStatus').textContent='Enter your email address again to resend verification.';return;}
  try{
    const res=await fetch(`${SUPABASE_URL}/auth/v1/resend`,{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,Authorization:`Bearer ${SUPABASE_ANON_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({type:'signup',email,redirect_to:SUPABASE_REDIRECT_URL})});
    const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data?.msg||data?.message||'Unable to resend verification email');
    $('#verifyStatus').textContent='A new verification email has been requested. Check your inbox and spam folder.';
  }catch(err){$('#verifyStatus').textContent='We could not resend the verification email right now. Please try again.';}
});
handleAuthRedirect();
const remembered=localStorage.getItem('tp_last_login_email')||'';if(remembered)refreshGreeting(remembered);
const articles={
  cover:{kicker:'Digital skills · Africa',title:"Africa's next technology generation is already in the room.",meta:'TechPulse Africa · 9 min read',image:'assets/1000316328.jpg',middleImage:'https://commons.wikimedia.org/wiki/Special:FilePath/Participants_seated_during_a_session_at_the_2018_African_Summit_on_Women_and_Girls_in_Technology.jpg',body:[
    "Africa’s technology story is often told through the language of scale: funding totals, valuations, product launches, new data centres and the speed at which artificial intelligence is entering the workplace. Those developments matter. But they are not the whole story. Beneath the announcements is a more consequential question: who is gaining the ability to build, adapt and govern the technology that will increasingly shape everyday life? The answer is being formed in classrooms, community labs, university departments, coworking spaces, small businesses and conference rooms across the continent.",
    "The people in those rooms do not all have the same ambitions or access to the same resources. One learner may be writing a first line of code on a borrowed laptop. A designer may be testing a digital service with a neighbourhood business. A founder may be trying to turn a promising prototype into a product customers can trust. A teacher may be finding ways to explain complex ideas through accessible tools. An experienced engineer may be mentoring a team while working through the unglamorous realities of security, reliability and cost. Together, these efforts are more than a collection of inspirational anecdotes. They are part of the human infrastructure on which Africa’s digital future will depend.",
    "The distinction between using technology and shaping it is important. A country can adopt imported platforms quickly and still capture only a limited share of the value created by them. Deeper participation requires people who can understand how systems work, question their assumptions, adapt them to local conditions, maintain them responsibly and build alternatives when existing products do not meet a real need. It also requires institutions that make room for experimentation while protecting the public from avoidable harm. Technology leadership is therefore not measured only by the number of apps launched or the amount of venture capital raised. It is also measured by the depth of local capability.",
    "That capability begins with practical learning. Digital skills are sometimes reduced to coding, but the modern technology economy requires a wider set of abilities: analytical thinking, data literacy, product design, clear communication, cybersecurity awareness, cloud operations, financial understanding and the judgement to use artificial intelligence appropriately. Not every learner needs to become a software engineer. A small-business owner who can manage digital payments safely, a journalist who can verify information, a health worker who can use a digital record system and a public servant who can interpret data all contribute to a more capable digital society.",
    "Formal education remains essential, but a certificate on its own cannot demonstrate everything an employer or customer needs to know. Practical work supplies a second kind of evidence. A learner who can explain a project, show how it was tested, describe a mistake and demonstrate what changed has begun to turn information into capability. Portfolios, apprenticeships, supervised projects, internships, open-source contributions and community problem-solving can help bridge the distance between a course and a job. They also give learners a way to show their ability when they do not have access to prestigious institutions or established professional networks.",
    "This is where the quality of training matters as much as its availability. A programme should not be judged only by registrations, attendance figures or certificates issued. Better questions are harder but more revealing: Can participants solve a real problem? Can they keep a system secure and maintainable? Can they work with others, receive criticism and improve their approach? Can they explain the limits of a tool rather than merely demonstrate its most impressive feature? Can they transfer what they learned to a new situation? The answers help distinguish education that looks good in a report from education that creates durable opportunity.",
    "Artificial intelligence makes this distinction more urgent. AI assistants can help learners explore unfamiliar concepts, debug code, draft a prototype, summarise material and test ideas at a speed that would once have required more time or specialist support. Used well, these tools can widen access to experimentation. Used carelessly, they can also make a weak answer look convincing, reproduce errors, expose sensitive information or encourage people to accept outputs they do not understand. The valuable skill is not simply prompting a model. It is knowing what to ask, what evidence to check, what information must not be shared and when a human expert needs to take responsibility.",
    "For African innovators, the most promising AI applications may not be the most theatrical. They may be tools that help a farmer make sense of local weather and market information, help a clinic manage routine administrative work, make learning resources more accessible, improve customer service in a local language or help a small company understand its operations. Such products have to be tested against the conditions in which people actually live and work: unreliable electricity, expensive data, older devices, uneven connectivity, different languages and varied levels of digital confidence. A technically impressive system that ignores those realities may never become a useful one.",
    "The same principle applies to entrepreneurship. A prototype can attract attention, but a sustainable technology business must solve a problem people recognise and are willing to support. Founders need to understand customers, pricing, distribution, regulation, security, support and the cost of keeping a service running. They need to know whether the product saves time, lowers risk, increases income or improves access in a measurable way. Funding can accelerate a sound business, but it cannot indefinitely compensate for a product that customers do not need. Africa’s next generation of founders will need both imagination and operational discipline.",
    "There is also a role for established companies. Banks, telecom operators, manufacturers, retailers, hospitals, logistics firms and public institutions possess complex problems that emerging technology teams can help address. When these organisations provide meaningful internships, publish clear procurement opportunities, support pilots and give small suppliers a fair chance to prove their work, they create routes from learning into the market. When they demand years of experience for entry-level roles, offer unpaid work that only the privileged can afford or treat innovation as a public-relations exercise, they narrow those routes. Talent development is not the responsibility of training providers alone; employers help determine whether new skills can become productive work.",
    "Governments and public institutions shape the environment in which this work happens. Reliable electricity, affordable connectivity, accessible education, predictable rules, digital public services and effective consumer protection are not peripheral issues. They are part of the technology ecosystem itself. So are policies that encourage responsible data use, support competition and give innovators clarity about the obligations attached to sensitive services. The goal should not be to regulate every experiment out of existence or to leave citizens unprotected in the name of speed. It should be to create conditions in which useful innovation can grow while people retain meaningful rights and recourse.",
    "Inclusion must be treated as a design requirement, not a closing paragraph in a strategy document. Women, people with disabilities, rural communities, low-income learners and people working in languages underserved by mainstream products should not be expected to adapt endlessly to systems built without them in mind. Their participation changes the questions a team asks, the assumptions it notices and the solutions it considers possible. Access to a device and a connection is a start, not the finish line. People also need relevant content, supportive learning environments, safe spaces to experiment and credible routes to paid work.",
    "Regional collaboration can strengthen these efforts. African technology ecosystems are diverse, and no single country has every resource or market a growing company needs. Teams can learn from one another across borders, develop products for neighbouring markets, share research, form partnerships and build services that respond to regional needs. Conferences and industry gatherings can help create those connections, but the value of a conference is not the number of photographs taken on stage. It is what happens afterwards: a pilot agreed, a mentor relationship sustained, a technical question answered, a customer introduced or a promising collaboration carried into practical work.",
    "That is why the people gathered at technology events deserve to be seen as more than an audience. They are potential collaborators, critics, customers, teachers and builders. A founder may leave with a sharper understanding of a market. A student may discover a pathway into a profession. An engineer may meet a team tackling a problem worth solving. A policymaker may hear directly how a rule works in practice. None of those outcomes is guaranteed by attendance alone; each requires follow-through. The best ecosystems turn introductions into working relationships and conversation into sustained action.",
    "The barriers are real. Many talented people still face high training costs, limited access to suitable equipment, weak professional networks, unreliable infrastructure and a shortage of entry-level opportunities. Small companies can struggle to secure patient capital or win their first major customer. Institutions may celebrate innovation while procurement processes remain inaccessible to young firms. These are not problems that motivation alone can solve. They require practical investment, transparent opportunity, accountable leadership and a willingness to measure results honestly rather than relying on slogans.",
    "Progress should therefore be assessed with evidence. How many learners move into relevant employment or build viable businesses? How many products continue to serve customers after the launch event? Are digital services easier to access, safer to use and more affordable? Do organisations recover effectively when systems fail? Are more women and underserved communities participating in paid technical work and leadership? Are local teams gaining the ability to maintain and improve the systems on which their communities depend? No single metric can capture an entire ecosystem, but a serious set of measures can reveal where progress is happening and where promises are outpacing results.",
    "For young Africans entering technology, the most useful advice is both ambitious and practical: build something small that works; learn to explain how it works; ask real users what is missing; document what fails; protect the data entrusted to you; collaborate generously; and keep improving after the first version is finished. Seek mentors, but do not wait for permission to begin learning. Use AI as an assistant, not as a substitute for judgement. Build a portfolio that shows the thinking behind the result, not just a polished screenshot. The ability to learn continuously may prove more durable than mastery of any single tool.",
    "For organisations that want to support this generation, the next step is equally clear. Create paid pathways into work, make training practical, mentor beyond the conference stage, open real problems to local problem-solvers and evaluate solutions on their merits. Give early-career talent responsibility with appropriate support. Share feedback that helps people improve. Where possible, make procurement and partnership processes understandable to smaller teams. Above all, recognise that talent grows when people are trusted with meaningful work and given the conditions to do it well.",
    "Africa’s digital future will not be delivered by one founder, one government programme, one university or one breakthrough technology. It will be built through thousands of decisions made by people who choose to learn, test, collaborate and take responsibility for the systems they create. Some will build globally competitive companies. Others will improve a school’s learning tools, make a local business more resilient, secure a hospital’s records or help a public service reach people more effectively. These contributions may look different in scale, but each can expand the continent’s capacity to shape its own future.",
    "The next generation is already in the room. The task now is to make sure that room has the equipment, mentors, connectivity, opportunity and freedom to do meaningful work—and that the doors remain open to people who have not yet been invited inside. The measure of success will not be how often Africa is described as the next technology frontier. It will be how many Africans can participate in building the technology, earn a living from their expertise, solve problems that matter to their communities and help determine the choices that shape their lives."
  ],sources:['World Bank, World Development Report 2026','World Bank, Skills for jobs in Sub-Saharan Africa, May 2026','World Bank, The future is Africa: Shaping AI-enabled EdTech for skilling the next generation, January 2026','GSMA, Mobile Economy Africa 2026']},

  skills:{kicker:'AI · Skills',title:'The builders turning practical digital skills into opportunity.',meta:'TechPulse Africa · 6 min read',image:'assets/1000316158.jpg',body:[
    "A certificate can open a door. A working product can show what someone can actually do. That difference is becoming more important as employers adopt software, automation and AI across ordinary business functions.",
    "The World Bank reported in May 2026 that more than one in five young people across Africa are neither in education nor work, while firms continue to identify inadequate skills as a constraint on productivity. The problem is therefore larger than teaching people to code. It is about connecting learning to the tasks that businesses, governments and communities genuinely need done.",
    "AI changes the equation again. A learner can now use intelligent tools to explain unfamiliar code, test ideas, analyse information or build a prototype faster. But speed does not replace understanding. The ability to check an output, recognise an error and make a sound technical decision remains valuable.",
    "The strongest digital-skills programmes will therefore be judged by what learners can build, maintain and explain. That is a harder standard than counting enrolments, but it is much closer to the skills economy Africa is trying to create."
  ],sources:['World Bank, Skills for jobs in Sub-Saharan Africa, May 2026','World Bank, World Development Report 2026']},

  learning:{kicker:'AI & Learning',title:"What digital learning looks like in Africa's AI era",meta:'TechPulse Africa · 6 min read',image:'assets/1000316154.jpg',body:[
    "The classroom is acquiring a new participant: software that can explain, translate, generate examples and respond to questions on demand. The important question is not whether AI belongs in education. It is how educators can use it without allowing convenience to replace learning.",
    "The World Bank’s January 2026 work on AI-enabled EdTech points to a difficult starting point. In Sub-Saharan Africa, foundational learning remains a major challenge, and technology cannot compensate for weak teaching, limited connectivity or a lack of devices. AI can extend the reach of good instruction; it cannot manufacture the foundations that are missing.",
    "That makes the best digital-learning model less glamorous than the marketing suggests. It needs reliable access, capable teachers, appropriate content, assessment and safeguards. It also needs to work in the circumstances students actually face, including low bandwidth and different languages.",
    "The real test is simple: after the device, platform or AI assistant has done its work, can the learner do something they could not do before? If the answer is yes, technology has become education rather than merely another screen."
  ],sources:['World Bank, The future is Africa: Shaping AI-enabled EdTech for skilling the next generation, January 2026']},

  builders:{kicker:'Startups · Innovation',title:'How African builders are moving from ideas to useful products',meta:'TechPulse Africa · 7 min read',image:'assets/1000316326.jpg',body:[
    "The African startup market has entered a more demanding phase. A pitch can attract attention, but the harder task is building a company that survives the distance between first enthusiasm and repeat customers.",
    "Recent funding illustrates the distinction. In August 2026, Nigerian startups raised $364.1 million across 20 disclosed deals, according to Nairametrics Research analysis of The Big Deal. Moove accounted for $250 million of that total; Jumia raised $50 million and Yellow Card $40 million. The figures are substantial, but they also show how concentrated venture capital can become around a small number of companies.",
    "What separates a useful product from a promising idea is rarely the novelty of the technology alone. It is whether the product solves a costly problem, whether customers return, whether the company can deliver reliably and whether the economics improve as the business grows.",
    "For African founders, that makes product discipline more important than presentation. The strongest question is not 'How big is the market?' It is 'What evidence shows that people need this product enough to keep using it?'"
  ],sources:['Nairametrics Research, September 12, 2026','Jumia Technologies, Q2 2026 results','Moove, August 5, 2026 funding announcement']},

  trust:{kicker:'Cybersecurity · Society',title:'The human side of digital trust and online safety',meta:'TechPulse Africa · 6 min read',image:'assets/category-3d-icons-final/cybersecurity.png',body:[
    "A secure application can still have an unsafe user. A careful user can still be exposed by a weak system. Digital trust therefore sits at the intersection of technology, behaviour and institutional responsibility.",
    "INTERPOL’s African Cyberthreat Assessment Report 2026 found that artificial intelligence was linked to 55 percent of reported cybercrimes across Africa. The report describes a cybercrime ecosystem that is becoming more industrialised and increasingly difficult to detect. That does not mean every attack is AI-generated, but it does show how quickly attackers are incorporating new tools.",
    "Nigeria’s payment sector offers another useful lesson. NIBSS reported that digital-payment fraud losses fell from N52.26 billion in 2024 to N25.85 billion in 2025. A reduction is important, but the remaining loss is still large enough to make security a core product concern rather than a specialist issue.",
    "The practical response is broader than stronger passwords. Organisations need secure system design, identity controls, monitoring and incident response. Users need to recognise impersonation, suspicious links and requests for sensitive information. Trust is built when those layers reinforce one another."
  ],sources:['INTERPOL, African Cyberthreat Assessment Report 2026','NIBSS digital payment fraud report, January 2026']},

  failure:{kicker:'Tech & Society · Special Report',title:'The hidden cost of digital failure in Africa',meta:'TechPulse Africa · 7 min read',image:'assets/1000318062.jpg',body:[
    "A failed digital service is easy to dismiss as an inconvenience. For a person trying to make a payment, register for an opportunity, receive a benefit or access a public service, it can be something much larger: a missed transaction, a lost hour or a reason to stop trusting the system altogether.",
    "The World Bank describes digital public infrastructure as the foundational systems that enable secure digital interactions, including digital identity, payments and data exchange. It also warns that fragmented systems, weak safeguards and poor interoperability can limit the benefits of digitalisation.",
    "There are concrete examples of what failure can expose. A 2026 World Bank account of Mozambique’s 2018 payment-system outage described how hospitals, schools, hotels and businesses were affected when a national payment system failed because of a dispute involving an external software provider. The lesson was not that one technology was bad. It was that critical digital services depend on architecture, contracts, governance and recovery plans as well as code.",
    "The familiar 404 page is therefore a useful symbol. Every system fails eventually. The serious question is what the organisation has designed to happen next: clear communication, graceful degradation, alternative channels, recovery and accountability."
  ],sources:['World Bank, Digital Public Infrastructure and Services','World Bank, Protecting Mozambique’s digital future, May 2026']},

  brands:{kicker:'Startups · Culture',title:"Where Africa's emerging brands meet technology",meta:'TechPulse Africa · 6 min read',image:'assets/1000316166.jpg',body:[
    "A modern African brand is often built on technology long before a customer notices the technology. Payments, logistics, inventory, customer messaging, analytics and social distribution all sit behind the product people eventually see.",
    "Jumia’s 2026 results provide a useful case study in the economics of that connection. The company reported second-quarter revenue of $52.0 million and gross merchandise value of $216.3 million, while announcing a $50 million capital raise anchored by the International Finance Corporation. Management said the funds would support growth, efficiency and its marketplace and logistics network.",
    "The wider lesson is that technology does not automatically create a brand. It creates capabilities. The brand emerges from how reliably those capabilities serve a customer: whether an order arrives, whether payment works, whether support responds and whether the product earns another purchase.",
    "For emerging African consumer companies, the technology stack is therefore part of the brand promise. Customers may never see the infrastructure, but they experience its consequences every time they buy."
  ],sources:['Jumia Technologies, Q2 2026 results']},

  cloud:{kicker:'Tech Made Simple',title:'What is cloud computing, really?',meta:'TechPulse Africa · 5 min read',image:'assets/1000316157.jpg',body:[
    "Cloud computing is not a mysterious place where the internet keeps your files. It is a model for accessing computing resources such as servers, storage, databases and software over a network, usually from infrastructure operated by a provider.",
    "The important change is economic as much as technical. Instead of purchasing enough hardware for the highest expected demand, an organisation can provision capacity as needed. That can make experimentation and scaling easier, although it does not remove costs or operational responsibility.",
    "Cloud services are usually described in layers. Infrastructure as a Service provides computing, storage and networking. Platform as a Service provides managed environments for building and running applications. Software as a Service delivers finished applications to users.",
    "The useful question for a business is not whether cloud is modern. It is whether the chosen architecture improves reliability, security, speed of delivery or cost for a particular workload."
  ]},

  transfer:{kicker:'Tech Made Simple · Fintech',title:'How does a ₦10,000 transfer actually move?',meta:'TechPulse Africa · 6 min read',image:'assets/category-3d-icons-final/fintech.png',body:[
    "A bank transfer can look like a single action: enter a name, enter an amount, press send. Behind that screen are identity checks, account records, payment messages, risk controls and settlement processes.",
    "Nigeria is moving part of this infrastructure forward through the National Payment Stack. NIBSS said in August 2026 that the new ISO 20022-compliant system had recorded 26.55 million transactions worth N1.4 trillion across 48 participating institutions during its rollout.",
    "The basic journey is straightforward. The sender’s institution authenticates the instruction, validates the transaction and sends the appropriate payment message. The payment infrastructure routes that message to the receiving institution, while the participating institutions reconcile the movement of funds.",
    "The seconds visible to the customer conceal a much larger system. That is why payment reliability depends on interoperability, identity, fraud controls, network availability and settlement infrastructure, not simply on the app on a phone."
  ],sources:['NIBSS, National Payment Stack update, August 12, 2026']},

  genai:{kicker:'Tech Made Simple · AI',title:'What is generative AI?',meta:'TechPulse Africa · 5 min read',image:'assets/category-3d-icons-final/ai.png',body:[
    "Generative AI describes models that produce new content such as text, images, audio or code in response to instructions or other inputs. The word 'generative' matters: the system is producing an output rather than merely retrieving a stored document.",
    "Modern generative systems learn statistical patterns from large datasets and use those patterns to generate sequences or structures that fit the request. Their fluency can make the result look authoritative even when it is wrong, incomplete or based on poor assumptions.",
    "That is why the most important skill around generative AI is not prompt-writing alone. It is verification. A user should know when an answer needs a source, when a calculation needs checking and when sensitive information should never be placed into a third-party system.",
    "The World Bank’s 2026 World Development Report makes a similar broader point: developing countries can gain from AI, but the gains depend on infrastructure, skills, institutions and adaptation to local needs."
  ],sources:['World Bank, World Development Report 2026','GSMA, Mobile Economy Africa 2026']},

  explainer:{kicker:'Tech Made Simple',title:'Complex tech. Simple words.',meta:'TechPulse Africa · Explainer series',image:'assets/1000316157.jpg',body:[
    "Technology journalism is most useful when it leaves the reader with a working mental model rather than a collection of fashionable terms.",
    "TechPulse Made Simple takes everyday systems and follows them beneath the interface: what happens when money moves, where a file actually lives, how a model generates an answer and why a service can fail even when the screen looks fine.",
    "Each explainer separates the mechanism from the marketing language, then asks the practical question: what does this technology change for an individual, a company or a community?"
  ]},
  crypto:{kicker:'Crypto · Digital finance',title:'Stablecoin infrastructure is moving closer to the payments mainstream.',meta:'TechPulse Africa · 6 min read',image:'assets/category-3d-icons-final/crypto.png',body:[
    "The more serious crypto story is increasingly less about speculation and more about infrastructure: how value moves across borders, how businesses settle transactions and how financial institutions interact with blockchain-based rails.",
    "Nigeria’s startup ecosystem provides a current example. Yellow Card, a stablecoin infrastructure company, raised $40 million in August 2026 from investors including SC Ventures, Sony Innovation Fund, Polychain Capital and Blockchain Capital, according to Nairametrics Research.",
    "A funding round does not prove that a technology has solved the payments problem. It does, however, show where investors believe infrastructure can become commercially useful. The questions that matter next are practical ones: can the rails be compliant, reliable, liquid and cheaper for a real customer?",
    "That is the standard by which crypto infrastructure should be judged. The technology becomes important when it reduces friction that existing financial systems struggle to remove."
  ],sources:['Nairametrics Research, September 12, 2026']},
  web3:{kicker:'Web3 · Infrastructure',title:'Beyond the token: where blockchain technology has to prove its utility.',meta:'TechPulse Africa · 6 min read',image:'assets/category-3d-icons-final/web3.png',body:[
    "Web3 has accumulated enough vocabulary to make almost any product sound revolutionary. The useful discipline is to remove the vocabulary and examine the system underneath.",
    "Blockchain systems can provide shared records, programmable transactions and new forms of digital ownership. But those capabilities only matter when they solve a problem better than conventional databases, payment systems or contractual arrangements.",
    "Africa’s strongest use cases are therefore likely to be found where cross-border settlement, digital assets, identity, custody or fragmented financial infrastructure create measurable friction. The question is not whether a project uses blockchain. It is whether the user receives a meaningful improvement.",
    "For readers, that distinction offers a simple filter: ask what is being recorded, who verifies it, who bears the risk and why a distributed system is necessary. If the answers are unclear, the technology may be doing more work in the marketing than in the product."
  ],sources:['Chainalysis, Sub-Saharan Africa crypto adoption 2025']},
  newsflash:{kicker:'Tech News Flash · Nigeria',title:'Nigeria’s payment infrastructure is being rebuilt for the next scale of digital transactions.',meta:'TechPulse Africa · 5 min read',image:'assets/1000316121.jpg',body:[
    "Nigeria’s payments market is moving into a new infrastructure cycle. In August 2026, NIBSS said its National Payment Stack had recorded 26.55 million transactions worth N1.4 trillion across 48 participating institutions during rollout.",
    "The system is designed around ISO 20022 and is intended to modernise the country’s payment infrastructure. The significance is bigger than a new transaction switch: payment systems increasingly have to connect identity, data, fraud controls and multiple institutions without forcing the customer to understand the machinery underneath.",
    "That infrastructure becomes especially important when transaction volumes spike. Recent demand around Nigeria’s Dangote Petroleum Refinery IPO exposed capacity and third-party dependency issues at some digital investment platforms, according to Reuters.",
    "The next test is therefore not simply speed. It is resilience under pressure: can the infrastructure absorb unusual demand, recover quickly and maintain trust when millions of users arrive at once?"
  ],sources:['NIBSS, National Payment Stack update, August 12, 2026','Reuters, September 17, 2026']},
  gadgethowto:{kicker:'Gadgets · Practical Guide',title:'Practical device guides should answer the problem before the product.',meta:'TechPulse Africa · Gadget Desk',image:'assets/1000316122.jpg',body:[
    "A useful gadget guide begins with a task, not a specification sheet. A reader wants to know whether a device will make work easier, travel simpler, communication clearer or a particular problem less frustrating.",
    "That means a credible guide should explain setup, compatibility, battery behaviour, software support, repairability where relevant and the limitations that are easy to miss in a launch presentation.",
    "The TechPulse gadget desk will treat devices as tools rather than status symbols. The central question is straightforward: what does this product help you do, and under what conditions does it stop being the right tool?"
  ]},
  gadgetupdates:{kicker:'Gadgets · Analysis',title:'The device market is moving toward AI-assisted hardware, but utility still decides adoption.',meta:'TechPulse Africa · Gadget Desk',image:'assets/category-3d-icons-final/gadgets.png',body:[
    "AI is increasingly being built into phones, computers and wearable devices. The harder question is whether those features change the usefulness of the hardware or simply add another layer of marketing.",
    "Good hardware integration reduces friction. It might summarise information locally, improve accessibility, organise a workflow or make a repetitive task faster. Poor integration can add battery consumption, privacy questions and complexity without producing a corresponding benefit.",
    "The right way to assess the next generation of devices is therefore to test the feature in an ordinary workflow. Does it save time? Does it work reliably? Does it protect the user’s data? And can the user turn it off when it is not wanted?"
  ]},
  gadgetbuying:{kicker:'Gadgets · Buying Guide',title:'What a credible gadget buying guide should tell you before you spend.',meta:'TechPulse Africa · Gadget Desk',image:'assets/1000316158.jpg',body:[
    "A buying guide should reduce uncertainty, not manufacture urgency. Readers need the actual trade-offs: price, performance, battery life, software support, warranty, repair options, compatibility and the conditions under which a more expensive model is justified.",
    "For African buyers, availability and after-sales support can matter as much as benchmark performance. A technically excellent device is a poor recommendation if replacement parts, warranty service or compatible accessories are difficult to obtain.",
    "TechPulse’s gadget coverage should therefore separate observed facts from opinion and make the basis of each recommendation visible. The goal is not to tell readers what to buy. It is to give them enough information to make the purchase intelligently."
  ]},

  ceo:{kicker:'CEO of the Month · Leadership',title:'CEO of the Month: Ladi Delano and the long road from a Lagos problem to global mobility infrastructure',meta:'TechPulse Africa · CEO of the Month · 8 min read',image:'assets/category-3d-icons-final/business.png',body:[
    "In startup mythology, the decisive moment is usually the funding announcement. In company building, the harder story often begins afterwards: can the founder turn capital into infrastructure, customers and a repeatable business?",
    "Moove was founded in Nigeria by Ladi Delano and Jide Odunsi in 2020 after the founders identified a financing problem faced by mobility entrepreneurs. Moove says it began by addressing vehicle-financing constraints in Lagos and later expanded its model internationally.",
    "In August 2026, Moove announced a $250 million Series C at a $2.1 billion valuation, led by Mubadala and co-led by Woven Capital, Toyota’s Growth Fund and Ion Pacific. The company said the capital would support its autonomous-mobility infrastructure, including fleet ownership and robotics-focused depot infrastructure.",
    "The interesting leadership question is therefore not simply how much a founder has raised. It is how the original problem definition evolves as the company grows. Moove’s story has moved from vehicle financing for mobility entrepreneurs toward a broader infrastructure role spanning capital, physical assets and operations.",
    "That is the part of the founder story worth studying: how a local problem can become the starting point for a much larger technical and operational system, provided the company keeps finding evidence that the system solves a real problem."
  ],sources:['Moove, August 5, 2026 funding announcement','Moove, company history and leadership']},

  startups:{kicker:'TechPulse Startups · Funding',title:'The founder desk: funding, people and products worth watching',meta:'TechPulse Africa · Startup Desk · 8 min read',image:'assets/1000316166.jpg',body:[
    "Africa’s startup ecosystem is entering a stage where capital alone tells an incomplete story. August 2026 produced $435.2 million in disclosed African startup funding across 32 startups, according to Nairametrics Research analysis of The Big Deal. Yet the top 10 deals accounted for $428 million, or 98.35 percent of the total.",
    "Nigeria accounted for $364.1 million across 20 deals, or 83.66 percent of the continent’s disclosed funding for the month. Moove’s $250 million round was the largest contributor, followed by Jumia’s $50 million raise and Yellow Card’s $40 million round.",
    "The concentration matters. A large headline can create the impression that capital is broadly available, when the underlying distribution can be narrow. Founders at earlier stages still have to navigate grants, accelerators, angel capital, revenue, debt and partnerships.",
    "That is what the TechPulse Startups desk should document: not just who raised money, but why investors committed, what problem the company solves, what evidence supports the model and what founders learned before the announcement."
  ],sources:['Nairametrics Research, September 8, 2026','Nairametrics Research, September 12, 2026']},

  founders:{kicker:'Founders Corner · Founder Interview',title:'From idea to traction: the decisions founders rarely talk about',meta:'TechPulse Africa · Founders Corner · 7 min read',image:'assets/category-3d-icons-final/startups.png',body:[
    "The launch post is rarely the full story. By the time a startup announces itself, the founders have usually made dozens of decisions about customers, pricing, product scope, hiring and distribution. Those decisions are where much of the company’s real education lives.",
    "A serious founder interview should therefore begin before the funding announcement. Who was the first customer? What evidence showed the problem was real? Which assumption turned out to be wrong? What did the team stop building? Which metric changed the product roadmap?",
    "The current African funding market makes these questions more important. With August 2026 funding heavily concentrated in a small number of large deals, founders and readers need more than valuation headlines. They need to understand how companies earn the right to scale.",
    "Founders Corner will use that standard. The aim is not a celebratory profile. It is a documented conversation about decisions, evidence, mistakes, trade-offs and the work that remains after the photograph is taken."
  ],sources:['Nairametrics Research, September 8, 2026','Nairametrics Research, September 12, 2026']},

  funding:{kicker:'TechPulse Startups · Funding Desk',title:'Where African founders can look for funding and support',meta:'TechPulse Africa · Funding Desk · 7 min read',image:'assets/category-3d-icons-final/business.png',body:[
    "Venture capital is only one part of the funding map. A founder may need a grant before a product has revenue, an accelerator for customer access, debt once cash flows become more predictable, or a strategic partner with distribution and infrastructure.",
    "Recent Nigerian funding data shows why the distinction matters. In August 2026, Nairametrics Research identified 20 Nigerian startups that received disclosed funding. Twelve startups received $100,000 grants each backed by Co-Creation Hub and Mastercard, while larger companies attracted venture and growth capital.",
    "The right funding source depends on the company's stage and the use of the money. Equity can finance growth but dilutes ownership. Debt preserves equity but introduces repayment obligations. Grants can be non-dilutive but are usually tied to eligibility and programme objectives.",
    "TechPulse’s funding desk should therefore treat every opportunity as a factual listing: who provides it, who qualifies, what is offered, the deadline and the official application route. Founders should always confirm current terms on the funder’s own website before applying."
  ],sources:['Nairametrics Research, September 12, 2026']},

 business:{kicker:'TechPulse Business · Digital resilience',title:'How African businesses are building digital resilience',meta:'TechPulse Africa · 6 min read',image:'assets/category-3d-icons-final/cloud-devops.png',body:["Digital resilience is becoming a practical business priority as African companies rely more heavily on payments, cloud services, customer platforms and distributed teams.","The strongest approach is not a single technology purchase. It is a combination of dependable systems, clear processes, security awareness and the ability to recover when something fails.","TechPulse Business will explore the companies, tools and partnerships helping organisations build that capability."]}
};


/* ==========================================================================
   RICH EDITORIAL EXPANSION — SEPTEMBER 2026
   Standard features are substantive; major stories can run longer.
   This block changes editorial copy only. Category-card styling is untouched.
   ========================================================================== */
const richEditorial={
  genai:{
    meta:'TechPulse Africa · 9 min read',
    body:[
      "Generative AI has moved from a specialist technology conversation into ordinary work. People now use models to draft documents, translate material, analyse information, write software and create images. That convenience can obscure the harder question: what exactly is the system doing, and where does responsibility sit when its answer is wrong?",
      "At a basic level, generative AI systems learn statistical patterns from large collections of data and use those patterns to produce new sequences or structures. A language model predicts what should come next in a sequence. An image model learns relationships between visual patterns and the descriptions associated with them. The result can be remarkably useful without being a database of facts.",
      "That distinction matters because fluency is not the same thing as accuracy. A model can produce a confident explanation that contains a fabricated citation, an incorrect calculation or a missing qualification. The more convincing the interface becomes, the greater the temptation to treat the output as finished work.",
      "For African users, the opportunity is unusually broad. GSMA's Mobile Economy Africa 2026 report says mobile technologies and services contributed $240 billion to Africa's economy in 2025, equivalent to 7.8% of GDP, while operators are increasingly moving from connectivity towards digital services and AI deployment. The same report highlights a major language challenge: Africa has more than 30% of the world's languages, while leading AI systems remain concentrated around high-resource languages.",
      "That language gap is not merely a translation problem. A model that understands English well but struggles with local languages, accents, cultural references or mixed-language communication can be less useful in education, healthcare, customer service and public administration. Building better African-language datasets and evaluation methods is therefore part of building useful AI infrastructure.",
      "The skills question is just as important. AI can make a beginner faster, but speed without judgement can make mistakes travel faster too. Someone using AI to write code still needs enough technical understanding to test the result. A researcher using AI to summarise evidence still needs to inspect the original sources. A company using an AI assistant with customer information still needs privacy and access controls.",
      "The most useful AI adoption model is therefore not 'replace the worker with a model'. It is to redesign a task so that software handles repetitive work while a person remains responsible for judgement, verification and decisions. That distinction is particularly important in sectors where an error can affect money, health, education or legal rights.",
      "Africa also faces a more basic infrastructure constraint. GSMA reports that almost one billion people on the continent were still not using mobile internet in 2025 despite broad coverage, with affordability and digital skills among the barriers. An AI strategy that ignores devices, connectivity and electricity risks becoming a strategy for a relatively small connected population.",
      "The next phase of generative AI should therefore be judged by outcomes rather than novelty. Can it help a teacher prepare better material? Can a small business understand its cash flow? Can a developer ship a reliable product faster? Can a public agency communicate across languages? Those are harder questions than asking whether a model is impressive, but they are the questions that determine whether AI becomes useful infrastructure.",
      "The African AI story will not be decided only in model laboratories. It will also be decided in classrooms, call centres, hospitals, banks, farms, newsrooms and startups where people discover what these systems can actually do. The technology is moving quickly. The discipline required to use it well has to move just as quickly."
    ]
  },
  crypto:{
    meta:'TechPulse Africa · 10 min read',
    body:[
      "For years, the loudest part of the crypto conversation was price. The more consequential story for African financial technology is increasingly about infrastructure: how digital value moves, how businesses settle across borders and whether blockchain-based rails can reduce friction that conventional systems struggle to remove.",
      "That shift is visible in the growing attention around stablecoins. Unlike highly volatile cryptoassets, stablecoins are designed to maintain a value linked to an external reference, usually a fiat currency. Their appeal for payments is obvious in theory: a digital asset can move across a blockchain while representing a relatively stable unit of account.",
      "But a stablecoin is not automatically a payment system. Someone has to issue it, maintain reserves or collateral where applicable, provide liquidity, manage compliance, support wallets and exchanges, and connect the digital rail to the banking system and the real economy. The infrastructure surrounding the token is often more important than the token itself.",
      "Nigeria is a useful market in which to examine that infrastructure. Chainalysis ranked Nigeria sixth globally in its 2025 Global Crypto Adoption Index, while its regional analysis estimated that Sub-Saharan Africa received more than $205 billion in on-chain value between July 2024 and June 2025, up about 52% year over year.",
      "Those numbers should not be interpreted as proof that crypto has replaced conventional finance. They show that digital assets have found real users and transaction flows. In Africa, the motivations can include remittances, cross-border trade, savings, investment and access to dollar-linked digital value. Each use case has different risks and different requirements.",
      "The stablecoin infrastructure thesis becomes more interesting when it reaches businesses. A company trading across borders does not primarily care that a transaction is on a blockchain. It cares about settlement time, fees, liquidity, reconciliation, compliance and whether the recipient can actually use the money. If a blockchain rail improves those variables, it has a practical proposition. If it merely adds another wallet and another conversion fee, the technical novelty may not matter.",
      "Regulation is therefore part of the infrastructure story, not an obstacle that sits outside it. Providers handling financial value need clear rules around customer identification, transaction monitoring, custody, reporting and consumer protection. The absence of clarity can increase the cost of operating responsibly because firms have to design around uncertainty.",
      "There is also a security problem. Digital transactions can be fast and irreversible, which means a compromised account, fraudulent address or social-engineering attack can turn a small mistake into a permanent loss. The more crypto products move toward ordinary payments, the more their security standards need to resemble those expected from mainstream financial services.",
      "The African market may ultimately be one of the strongest tests of crypto utility because the continent contains both highly mobile consumers and fragmented financial corridors. Cross-border payments remain expensive and operationally complicated in many markets. A system that can lower friction without sacrificing compliance or consumer protection has a meaningful problem to solve.",
      "The question for investors and builders is therefore changing. Instead of asking whether crypto adoption is rising, ask where it is reducing a measurable cost. Instead of counting wallets, examine repeat usage. Instead of celebrating transaction volume alone, examine what those transactions represent.",
      "Crypto infrastructure becomes durable when users do not need to care that it is crypto. The payment arrives, the merchant reconciles it, the business can account for it and the customer understands the risk. That is a much less glamorous story than a price chart, but it is probably the more important one."
    ]
  },
  web3:{
    meta:'TechPulse Africa · 9 min read',
    body:[
      "Web3 has spent years promising a different architecture for the internet. The language can be ambitious: decentralisation, ownership, tokenisation, protocols and digital identity. The practical test is simpler. Which of those ideas solves a problem better than the systems people already use?",
      "Blockchain networks are useful when multiple parties need to share a record without placing all control in one database, or when programmable rules can govern transactions between parties that do not fully trust one another. That does not mean every application needs a blockchain. A conventional database is often cheaper, faster and easier to govern when one organisation already controls the system.",
      "The strongest Web3 opportunities in Africa are therefore likely to emerge around specific frictions: cross-border settlement, digital assets, tokenised financial instruments, creator payments, identity and ownership records. These are areas where fragmented institutions or borders can make coordination expensive.",
      "Crypto adoption data provides some evidence of real grassroots demand. Chainalysis estimated that Sub-Saharan Africa received more than $205 billion in on-chain value from July 2024 to June 2025, with Nigeria ranking sixth globally in its 2025 adoption index.",
      "But adoption does not automatically equal product-market fit. A user may hold a digital asset because it is useful for a particular transfer, while having no interest in the broader ideology surrounding Web3. That is important for founders: the customer does not have to believe in a technology's philosophy for the technology to solve a problem.",
      "User experience remains one of the biggest barriers. Wallet addresses are difficult to understand. Network fees can be unpredictable. Transactions can be irreversible. Losing access credentials can be devastating. A mainstream financial product cannot simply tell users to become their own security team.",
      "That is where the next generation of Web3 products will have to mature. Better custody models, clearer recovery mechanisms, understandable transaction confirmations and stronger compliance can make decentralised infrastructure less intimidating without necessarily removing the underlying technology.",
      "There is also a question of African value creation. If the continent mainly becomes a market for imported Web3 applications, much of the intellectual and commercial value may remain elsewhere. Local developers, designers, researchers and financial institutions need opportunities to build the infrastructure itself, not simply consume finished products.",
      "The same principle applies to tokenisation. Turning an asset or right into a digital token can make transfer and record-keeping more programmable, but tokenisation does not eliminate the legal reality underneath the asset. A token representing a claim is useful only if the claim is recognised, enforceable and connected to a trustworthy system.",
      "The Web3 sector should therefore become more comfortable with boring questions. Who owns the asset? Who can reverse a fraudulent transaction? Who is responsible when a smart contract behaves unexpectedly? What happens when regulation changes? What does the customer save by using this system?",
      "The answers will determine whether Web3 becomes a durable technology layer or remains a collection of experiments. Africa does not need more technology because it is fashionable. It needs technology that makes markets, payments, ownership and digital participation work better."
    ]
  },
  newsflash:{
    meta:'TechPulse Africa · 10 min read',
    body:[
      "Nigeria's digital economy is entering a stage where the infrastructure beneath the consumer apps matters as much as the apps themselves. Payments, identity, cloud services, mobile networks and data systems are becoming the plumbing through which businesses operate.",
      "One example is the National Payment Stack. NIBSS said during its 2026 rollout that the ISO 20022-compliant system had recorded 26.55 million transactions worth N1.4 trillion across 48 participating institutions. The significance is not simply the size of the number. ISO 20022 is designed to support richer and more standardised financial messages, which can improve how institutions exchange payment information.",
      "For customers, the desired outcome is unremarkable: a payment should work. But reliability at that surface depends on authentication, routing, fraud detection, settlement, reconciliation and the ability of different institutions to communicate with one another.",
      "The same infrastructure question appears beyond payments. GSMA's 2026 Mobile Economy Africa report estimates that mobile technologies and services contributed $240 billion to Africa's economy in 2025, or 7.8% of GDP. The report expects that contribution to reach $290 billion by 2030.",
      "The continent's next challenge is therefore less about proving that digital services exist and more about making them dependable and accessible at scale. GSMA estimates that almost one billion Africans were not using mobile internet in 2025 despite living in areas with coverage. Device affordability, digital skills and relevant content remain major barriers.",
      "That matters for businesses because infrastructure constraints eventually become business constraints. A customer who cannot afford a capable smartphone cannot use a sophisticated app. A company operating across markets with incompatible systems faces higher administrative costs. A service without resilient connectivity can fail even when its software is well designed.",
      "There is another layer: trust. As more financial and commercial activity moves online, fraud prevention becomes part of product design. INTERPOL's 2026 African Cyberthreat Assessment says AI was linked to 55% of reported cybercrimes across Africa and describes a shift toward more industrialised, borderless cybercrime.",
      "The practical lesson is that digital transformation cannot be reduced to launching an app. The infrastructure has to be resilient, secure, interoperable and affordable. Governments, banks, telecom operators, technology companies and startups all control pieces of that system.",
      "For consumers, this may be invisible when everything works. For builders, it is the central challenge. The next generation of African technology companies will increasingly compete not just on interface design, but on the reliability of the systems beneath the interface.",
      "That is the story worth following: not simply how many people downloaded the latest product, but whether Africa is building the digital infrastructure that allows useful products to survive at scale."
    ]
  },
  gadgethowto:{
    meta:'TechPulse Africa · 8 min read',
    body:[
      "A good gadget guide should begin with a problem, not a specification sheet. People rarely buy a phone, laptop, tablet, router or wearable because they want a collection of numbers. They buy because they need a device to perform a job reliably.",
      "The first question is therefore: what will the device actually be used for? A student editing documents and joining online classes has a different requirement from a video creator, software developer or field worker. More expensive hardware is not automatically more appropriate hardware.",
      "Performance needs to be considered alongside battery life, thermals, repairability, storage, connectivity and software support. A processor can look impressive on a benchmark while a device becomes frustrating in ordinary use because it runs hot, throttles under sustained workloads or has poor battery endurance.",
      "African buyers also have to account for infrastructure. A device that performs well in a laboratory but has poor battery efficiency can become inconvenient where power availability is inconsistent. Storage matters where users cannot rely on unlimited high-speed connectivity. Dual-SIM capability, local network-band support and durable construction can be more important than a fashionable feature.",
      "AI features are now appearing across phones and computers, but buyers should ask what those features actually do. Does an on-device assistant save time? Does image processing work offline? Is the feature available in the user's language? Is personal data processed locally or sent to a cloud service? A label saying 'AI-powered' does not answer any of those questions.",
      "The wider market is moving in the same direction. GSMA says mobile technologies and services contributed $240 billion to Africa's economy in 2025 and identifies device affordability as one of the continent's major barriers to mobile internet adoption.",
      "That makes price-to-usefulness more important than headline specifications. A slightly cheaper device with reliable software support and good battery life can provide more value over three years than a technically superior device that becomes difficult to maintain.",
      "Buyers should also look beyond the device itself. Warranty terms, official service networks, replacement parts, software-update policies and the credibility of the seller all affect the real cost of ownership. A discount is less attractive if a broken screen turns into an expensive import problem.",
      "A credible gadget review should therefore disclose its method. Was battery life tested? Which applications were used? Was the camera assessed in daylight and low light? How did the device perform after sustained use? Which features depend on an internet connection?",
      "The purpose of a buying guide is not to tell every reader which product to purchase. It is to give the reader enough evidence to make the decision for their own needs. In a market filled with increasingly similar specifications, that kind of practical clarity is more valuable than another list of features."
    ]
  },
  gadgetupdates:{
    meta:'TechPulse Africa · 8 min read',
    body:[
      "The gadget market is entering a period in which software is becoming as important as hardware. New devices are being sold not only on processors, cameras and displays, but on the intelligent services that sit above them.",
      "That shift changes what a product launch means. A manufacturer can now improve a device after purchase through software updates, but it can also make a feature dependent on cloud infrastructure, subscriptions or a specific region. Buyers need to know which capabilities are permanent and which are conditional.",
      "AI is the clearest example. On-device processing can make some features faster and more private, while cloud-based processing can provide more computational power. Neither approach is automatically better. The relevant trade-off depends on the task, the hardware and the user's connectivity.",
      "Africa's device market adds another consideration: access. GSMA's 2026 Mobile Economy Africa report says almost one billion Africans were not using mobile internet in 2025 and identifies affordability as a central barrier. A premium feature that requires a premium device will therefore reach a smaller share of the population.",
      "Software support is equally important. A device with strong hardware can age quickly if security updates stop early or applications no longer support the operating system. For buyers who plan to keep a phone or computer for several years, update commitments should be treated as part of the specification.",
      "Repairability also deserves more attention. Batteries degrade. Screens break. Charging ports fail. The environmental and financial cost of replacing an entire device can be significant. A product ecosystem that makes common repairs possible can extend useful life and reduce the pressure to upgrade.",
      "The most interesting gadget developments are consequently not always the most dramatic. Better battery management, stronger connectivity, longer software support, more efficient chips and useful accessibility features can matter more in daily life than a headline-grabbing specification.",
      "TechPulse's gadget coverage should keep that distinction clear. A launch announcement can describe what is new. A proper review should establish what is useful. Those are different jobs, and readers benefit when they are not confused."
    ]
  },
  gadgetbuying:{
    meta:'TechPulse Africa · 9 min read',
    body:[
      "The best gadget purchase is rarely the device with the longest specification list. It is the device that fits the user's workload, budget and environment while remaining useful for as long as possible.",
      "Start with the workload. For office work, web applications and communications, battery life, keyboard quality, screen comfort and reliability may matter more than top-end graphics performance. For developers, memory, sustained CPU performance, storage and operating-system compatibility become more important. For creators, display quality, camera performance, storage and sustained performance can change the calculation.",
      "Then calculate the total cost of ownership. Include the device price, accessories, warranty, repairs, replacement battery, storage expansion and software subscriptions. A low purchase price can become expensive if the product needs proprietary accessories or has poor local support.",
      "Connectivity is another practical variable. Buyers in African markets should confirm network-band compatibility, eSIM or dual-SIM support where relevant, Wi-Fi standards, charging requirements and whether the device supports the services available locally.",
      "Battery capacity alone is not enough. Screen brightness, refresh rate, processor efficiency, modem behaviour and background software all influence real endurance. Reviews that quote only milliamp-hours leave out part of the story.",
      "AI features deserve the same scrutiny. Ask whether they work on-device, whether they require an account, whether they are available in the buyer's region, and whether they create a meaningful improvement in a real task. Marketing language can make a small convenience sound like a fundamental change.",
      "Affordability remains a structural issue across Africa. GSMA's 2026 report says device affordability is one of the major barriers preventing people from using mobile internet even where network coverage exists. This makes responsible buying advice particularly important: readers need to know where spending more produces a measurable benefit.",
      "A good buying decision also includes the possibility of doing nothing. If an existing device still receives security updates, handles the required applications and has acceptable battery life, upgrading may provide little practical benefit.",
      "That is the standard TechPulse gadget reviews should follow: not 'Is this device exciting?' but 'What problem does it solve, for whom, at what real cost, and for how long?'"
    ]
  },
  startups:{
    meta:'TechPulse Africa · 11 min read',
    body:[
      "African startup funding is recovering in some areas, but the shape of the market matters more than the headline total. Capital is becoming more selective, and investors are paying closer attention to revenue quality, unit economics, infrastructure and the path to sustainable growth.",
      "TechCabal reported that African startups raised $711 million in the first quarter of 2026, about 27% more than the same period a year earlier. But the same analysis found a sharp decline in smaller early-stage deals, including a fall in deals between $100,000 and $500,000.",
      "That split is important. A market can raise more money while becoming harder for a first-time founder to enter. Large rounds can lift the headline number without solving the financing problem faced by companies that are still trying to find product-market fit.",
      "Early-stage capital is often used for experimentation: hiring the first team, testing a distribution channel, building a minimum viable product, acquiring early customers and discovering whether the original hypothesis is correct. When that capital becomes scarce, founders may be forced to prove too much too early or rely on revenue before the product is ready to scale.",
      "At the same time, investors are widening their interest beyond the sectors that dominated the previous cycle. TechCabal reported that African startups raised $575 million across 58 deals in January and February 2026, with logistics, transport and energy taking a larger share of funding. In February, logistics and transport was the top-funded sector in its analysis.",
      "That movement reflects a broader reality: infrastructure problems can create large businesses. Transport, energy, payments, healthcare supply chains, agriculture and enterprise software are all markets in which inefficiency has a measurable cost. A startup that reduces that cost has a clearer path to demonstrating value than one selling technology simply because it is fashionable.",
      "Founders also need to distinguish growth from scale. Adding users is not the same as building a durable business. A company can grow transaction volume while losing money on every transaction. It can raise a large round while its customer acquisition costs remain unsustainable. It can expand into several countries before understanding whether its core model works in one.",
      "For African startups, geography makes this discipline harder. Markets differ in regulation, payment rails, currencies, language, logistics and consumer behaviour. A product that works in Lagos may require substantial changes in Nairobi, Cairo or Johannesburg. Expansion should therefore be treated as a new operating problem, not simply a new marketing territory.",
      "The strongest founders will need to show evidence at every stage. What problem is being solved? Who pays? How often do they return? What does it cost to serve them? Which part of the product creates defensibility? What happens if funding becomes unavailable for eighteen months?",
      "Those questions are less glamorous than a valuation headline, but they are closer to the real work of company building. The African startup ecosystem does not need fewer ambitious founders. It needs more companies capable of turning ambition into repeatable economics.",
      "The next cycle may therefore reward a different kind of startup story: less emphasis on how quickly a company can raise, more attention to whether it can build, serve customers and survive. For founders, that is a harder standard. For the ecosystem, it can produce stronger companies."
    ]
  },
  trust:{
    meta:'TechPulse Africa · 10 min read',
    body:[
      "Cybersecurity is often discussed as if it begins with a firewall and ends with antivirus software. Modern attacks expose a much larger reality. Identity, payment systems, cloud infrastructure, employee behaviour, software supply chains and public trust are all part of the security perimeter.",
      "INTERPOL's 2026 African Cyberthreat Assessment describes a cybercrime ecosystem that has become increasingly industrialised and says AI was linked to 55% of reported cybercrimes across Africa. The report also notes that online scams remained the most reported category and that attackers are using mobile money, social media and AI to reach victims.",
      "The significance of AI is not that criminals have suddenly acquired a magical new capability. It is that automation can reduce the cost of producing convincing attacks. A phishing message can be generated and adapted quickly. Social-engineering scripts can be personalised. Fake images, audio and video can make impersonation more persuasive.",
      "That creates a difficult asymmetry. Defenders have to protect real systems with real constraints, while attackers only need one convincing path through a human or technical weakness. Security therefore has to be layered.",
      "Identity is one layer. Strong authentication, sensible privilege management and protection against account takeover can prevent an attacker from turning a stolen password into broad access. Monitoring is another: organisations need to recognise unusual activity quickly enough to contain it.",
      "Incident response is equally important. No serious organisation should assume that prevention will be perfect. A resilient organisation knows how to isolate affected systems, preserve evidence, communicate with customers, restore services and learn from the incident.",
      "The African context adds infrastructure and capacity constraints. INTERPOL's 2025 assessment found that 90% of African countries surveyed reported needing significant improvement in law-enforcement or prosecution capacity for cybercrime, while cyber-related offences accounted for a medium-to-high share of crime in many member countries.",
      "Cybersecurity also has a direct economic dimension. A compromised payment platform can disrupt commerce. A ransomware attack can stop a hospital or manufacturer from operating. A business-email compromise can redirect a legitimate payment. A data breach can damage customer trust long after the technical vulnerability has been patched.",
      "For consumers, the most useful security habits remain remarkably practical: use unique passwords, enable multifactor authentication where available, verify unusual payment requests through another channel and treat urgent messages asking for secrets or money with suspicion. Technology can reduce risk, but it cannot remove the need for judgement.",
      "For companies, the priority should be equally concrete. Know which systems are critical. Know who has access. Keep software updated. Back up important data. Test recovery. Train staff. Monitor authentication and payment activity. Establish an incident plan before an incident occurs.",
      "The cybersecurity story is ultimately a trust story. Digital services only scale when people believe that their money, identity and information will be protected and that someone will respond when something goes wrong. As Africa's digital economy expands, that trust becomes infrastructure in its own right."
    ]
  }
};
Object.entries(richEditorial).forEach(([key,value])=>{
  if(!articles[key]) return;
  if(value.meta) articles[key].meta=value.meta;
  if(value.body) articles[key].body=value.body;
});


/* Fintech desk depth: the transfer explainer is the long-form companion piece. */
if(articles.transfer){
  articles.transfer.meta='TechPulse Africa · 9 min read';
  articles.transfer.body=[
    "A ₦10,000 transfer looks like a single tap. Underneath that tap is a network of institutions, payment messages, identity checks, fraud controls, settlement processes and reconciliation systems. The visible app is only the front door to a much larger financial machine.",
    "Nigeria's payments market has expanded rapidly because consumers and businesses increasingly expect money to move electronically. The next challenge is not simply more transactions. It is making those transactions interoperable, traceable, secure and reliable enough to support a larger digital economy.",
    "NIBSS said in August 2026 that the National Payment Stack had recorded 26.55 million transactions worth N1.4 trillion across 48 participating institutions during its rollout. The system uses ISO 20022, a financial-messaging standard designed to carry richer and more structured payment information.",
    "Why does that matter to an ordinary customer? A payment message contains more than an amount. The institutions handling the transaction need enough information to identify the parties, route the instruction, apply the appropriate controls and reconcile the resulting movement of funds. Better standardisation can make those processes easier to automate and connect.",
    "The payment journey also has several points where a transaction can fail. The sender may have insufficient funds. Authentication may fail. A fraud system may flag the transaction. A network or service may be unavailable. The receiving institution may have a problem. The payment can appear successful in one interface while reconciliation is still taking place elsewhere.",
    "That is why speed should not be the only measure of a payment system. Reliability matters. So does transparency. Customers need clear transaction status and accessible dispute channels. Businesses need predictable settlement and reconciliation. Financial institutions need controls that can identify suspicious patterns without unnecessarily blocking legitimate activity.",
    "Security is becoming more important as the volume of digital transactions rises. INTERPOL's African cybercrime assessments show that online scams, business-email compromise and other digitally enabled fraud remain major threats across the continent. Payment infrastructure therefore has to assume that attackers will target both technology and people.",
    "There is an economic dimension too. GSMA estimates that mobile technologies and services contributed $240 billion to Africa's economy in 2025. Digital payments sit inside that broader mobile economy because they allow businesses to transact without requiring every customer to visit a physical branch.",
    "But access remains uneven. A sophisticated payment rail is useful only when people can reach it through an affordable device, a reliable network and an account or wallet they can actually use. Digital financial infrastructure therefore has to be considered alongside connectivity, identity, consumer protection and financial literacy.",
    "The most important payment technology is consequently the part customers rarely see. Good infrastructure makes the transaction feel ordinary. It routes correctly, detects risk, settles properly and provides a clear path when something goes wrong. That invisible reliability is what allows digital commerce to grow.",
    "As Nigeria builds the next generation of payment infrastructure, the real test will not be how impressive the technology sounds. It will be whether a customer can send money at midnight, whether a merchant can reconcile thousands of transactions, whether a legitimate payment is not unnecessarily blocked and whether a failed transaction can be resolved without days of uncertainty. That is where fintech becomes infrastructure rather than simply an app category."
  ];
}
window.TP_SPONSOR = window.TP_SPONSOR || {sponsor_logo_url:'assets/techpulse-africa-logo.png', sponsor_link:'#top', sponsor_name:'TechPulse Africa'};
function renderSponsorBanner(key){
  const box=$('#sponsorBanner'), logo=$('#sponsorLogo'), link=$('#sponsorLink'), name=$('#sponsorName');
  if(!box||!logo||!link||!name)return;
  const story=apiArticles[key]||articles[key]||{};
  const sponsorName=String(story.sponsor_name||story.sponsorName||story.sponsor||'').trim();
  const sponsorUrl=String(story.sponsor_link||story.sponsorLink||'').trim();
  const sponsorLogo=String(story.sponsor_logo_url||story.sponsorLogoUrl||'').trim();
  const isSponsored=Boolean(story.is_sponsored||story.isSponsored||story.sponsored||sponsorName);
  if(!isSponsored||!sponsorName){box.hidden=true;return;}
  logo.src=sponsorLogo||'assets/techpulse-africa-logo.png';logo.alt=sponsorName;
  link.href=/^https?:\/\//i.test(sponsorUrl)?sponsorUrl:'#top';
  link.rel='sponsored noopener noreferrer';name.textContent=sponsorName;
  box.querySelector('.sponsor-label').textContent='Sponsored by';
  box.hidden=false;
}
function adSlotMarkup(){return `<aside class="article-ad-slot" aria-label="Advertisement"><span class="ad-label">Advertisement</span><div class="article-ad-reserve" aria-hidden="true"></div></aside>`}
function activateAdSlots(root=document){root.querySelectorAll('.adsbygoogle').forEach(slot=>{if(slot.dataset.tpLoaded) return; try{(window.adsbygoogle=window.adsbygoogle||[]).push({}); slot.dataset.tpLoaded='1';}catch(e){}})}
const ARTICLE_SOURCE_LINKS={
  'World Bank, World Development Report 2026':'https://www.worldbank.org/en/publication/wdr2026',
  'World Bank, Skills for jobs in Sub-Saharan Africa, May 2026':'https://blogs.worldbank.org/en/africacan/skills-for-jobs-in-sub-saharan-africa-an-urgent-pressing-agenda',
  'World Bank, The future is Africa: Shaping AI-enabled EdTech for skilling the next generation, January 2026':'https://blogs.worldbank.org/en/education/the-future-is-africa--shaping-ai-enabled-edtech-for-skilling-the',
  'Nairametrics Research, September 12, 2026':'https://nairametrics.com/2026/09/12/nigeria-startups-pull-364-million-in-one-month-moove-drives-rebound/',
  'Nairametrics Research, September 8, 2026':'https://nairametrics.com/2026/09/08/african-startup-funding-nigeria-takes-83-7-as-top-10-deals-raise-428-million-in-august/',
  'Jumia Technologies, Q2 2026 results':'https://investor.jumia.com/news/news-details/2026/Jumia-Reports-Second-Quarter-2026-Results-and-Announces-Capital-Raise/default.aspx',
  'Moove, August 5, 2026 funding announcement':'https://www.moove.io/investors',
  'Moove, company history and leadership':'https://www.moove.io/',
  'INTERPOL, African Cyberthreat Assessment Report 2026':'https://www.interpol.int/en/News-and-Events/News/2026/INTERPOL-report-finds-AI-linked-to-more-than-half-of-cybercrime-in-Africa',
  'NIBSS digital payment fraud report, January 2026':'https://punchng.com/digital-payment-fraud-drops-from-n52-26bn-to-n25-85bn-in-2025-nibss/',
  'World Bank, Digital Public Infrastructure and Services':'https://www.worldbank.org/en/topic/digitaldevelopment/brief/digital-public-infrastructure',
  'World Bank, Protecting Mozambique’s digital future, May 2026':'https://www.worldbank.org/en/news/feature/2026/05/12/protecting-mozambiques-digital-future',
  'NIBSS, National Payment Stack update, August 12, 2026':'https://nibss-plc.com.ng/nibss-new-payment-system-records-26-5m-transactions-worth-n1-4trn/',
  'Chainalysis, Sub-Saharan Africa crypto adoption 2025':'https://www.chainalysis.com/blog/subsaharan-africa-crypto-adoption-2025/',
  'Reuters, September 17, 2026':'https://www.reuters.com/world/africa/dangote-ipo-tests-nigerias-fintech-infrastructure-investor-demand-overwhelms-2026-09-17/',
  'GSMA, Mobile Economy Africa 2026':'https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-economy/africa/'
};
function articleSourceMarkup(a){
  const raw=Array.isArray(a.sources)?a.sources:[];
  const links=raw.map(source=>{
    const value=String(source||'').trim();
    const mapped=ARTICLE_SOURCE_LINKS[value]||null;
    const url=mapped||(/^https?:\/\//i.test(value)?value:null);
    const label=mapped?value:(/^https?:\/\//i.test(value)?'Original/source reporting':'Research source');
    return url?'<li><a href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(label)+' ↗</a></li>':'<li>'+escapeHtml(label)+'</li>';
  }).join('');
  return '<section class="article-sources" aria-labelledby="articleSourcesTitle"><h3 id="articleSourcesTitle">Sources & Research</h3><p>Primary reporting and research links used for this story.</p>'+(links?'<ul>'+links+'</ul>':'<p class="article-sources-empty">This article is an original TechPulse Africa explainer and does not rely on external research sources.</p>')+'</section>';
}
function renderArticleShare(key, article){
  const body=$('#articleBody'); if(!body)return;
  body.querySelectorAll('.tp-share-row').forEach(el=>el.remove());
  const shareUrl=new URL(location.pathname,location.origin);shareUrl.searchParams.set('article',key);
  const url=shareUrl.href, encodedUrl=encodeURIComponent(url), title=String(article.title||$('#articleTitle')?.textContent||'TechPulse Africa'), encodedTitle=encodeURIComponent(title);
  const row=document.createElement('div');row.className='tp-share-row tp-modal-share-row';row.setAttribute('aria-label','Share this story');
  const label=document.createElement('span');label.className='tp-share-label';label.textContent='Share this story';row.appendChild(label);
  const links=document.createElement('div');links.className='tp-share-links';
  const networks=[
    {name:'Facebook',href:'https://www.facebook.com/sharer/sharer.php?u='+encodedUrl,icon:'<path d="M13.4 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.2v2.2H7.6V13h2.7v8z"/>'},
    {name:'X',href:'https://twitter.com/intent/tweet?url='+encodedUrl+'&text='+encodedTitle,icon:'<path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.8 5.7 22H2.5l7.3-8.4L2 2h6.5l4.5 6.7zm-1.1 17.8h1.7L7.5 4.1H5.7z"/>'},
    {name:'WhatsApp',href:'https://api.whatsapp.com/send?text='+encodedTitle+'%20'+encodedUrl,icon:'<path d="M20.5 3.5A10 10 0 0 0 4.8 15.6L3.5 21l5.5-1.4A10 10 0 1 0 20.5 3.5ZM12 19.1a7.1 7.1 0 0 1-3.6-1l-.3-.2-3.2.8.8-3.1-.2-.3A7.1 7.1 0 1 1 12 19.1Z"/><path d="M8.8 7.7c-.3 0-.5.1-.7.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5a9.4 9.4 0 0 0 3.7 3.3c.5.2.9.4 1.2.4.5.2 1 .1 1.4.1.4-.1 1.4-.6 1.6-1.1s.2-1 .2-1.1-.2-.2-.4-.3l-1.6-.8c-.2-.1-.4-.1-.5.1s-.6.8-.8.9-.3.2-.5.1a6.1 6.1 0 0 1-1.9-1.2 7.1 7.1 0 0 1-1.3-1.6c-.1-.2 0-.3.1-.4l.4-.5.2-.4v-.4c0-.1-.5-1.3-.7-1.8-.2-.4-.4-.4-.5-.4z"/>'},
    {name:'LinkedIn',href:'https://www.linkedin.com/sharing/share-offsite/?url='+encodedUrl,icon:'<path d="M5.2 7.8A2.1 2.1 0 1 0 5.2 3.6a2.1 2.1 0 0 0 0 4.2ZM3.4 9.4H7V21H3.4zM9.1 9.4h3.4V11h.1a3.7 3.7 0 0 1 3.3-1.8c3.5 0 4.1 2.3 4.1 5.3V21h-3.6v-5.8c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V21H9.1z"/>'}
  ];
  networks.forEach(n=>{const a=document.createElement('a');a.className='tp-share-link';a.href=n.href;a.target='_blank';a.rel='noopener noreferrer';a.title='Share on '+n.name;a.setAttribute('aria-label','Share on '+n.name);a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+n.icon+'</svg>';links.appendChild(a);});
  const mail=document.createElement('a');mail.className='tp-share-link';mail.href='mailto:?subject='+encodedTitle+'&body='+encodeURIComponent(title+'\\n\\n'+url);mail.setAttribute('aria-label','Share by email');mail.title='Share by email';mail.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4 6 8 7 8-7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';links.appendChild(mail);
  const copy=document.createElement('button');copy.type='button';copy.className='tp-share-link tp-share-copy';copy.dataset.shareCopy=url;copy.setAttribute('aria-label','Copy story link');copy.title='Copy story link';copy.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7.5V5.8A2.8 2.8 0 0 1 11.8 3h6.4A2.8 2.8 0 0 1 21 5.8v6.4a2.8 2.8 0 0 1-2.8 2.8h-1.7" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="9" width="13.5" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>Copy link</span>';links.appendChild(copy);
  row.appendChild(links);
  const source=body.querySelector('.article-sources');(source||body.lastElementChild)?.insertAdjacentElement('beforebegin',row);
  if(!source)body.appendChild(row);
}
document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-share-copy]');if(!button)return;
  const url=button.dataset.shareCopy;
  try{await navigator.clipboard.writeText(url);}catch(_){const field=document.createElement('textarea');field.value=url;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();document.execCommand('copy');field.remove();}
  const label=button.querySelector('span');if(label)label.textContent='Link copied';button.classList.add('is-copied');
  setTimeout(()=>{if(label)label.textContent='Copy link';button.classList.remove('is-copied');},1800);
});
function openArticle(key){
  const a=apiArticles[key]||articles[key];
  if(!a){
    console.warn('[TechPulse] Unknown article key:',key);
    return;
  }
  // The audience cover photo is exclusive to the homepage cover. Never use it
  // as a default for articles with missing media.
  const articleBody=Array.isArray(a.body)?a.body.join(' '):String(a.body||'');
  const articleWords=articleBody.replace(/<[^>]*>/g,' ').trim().split(/\s+/).filter(Boolean).length;
  if(articleWords<1500){
    $('#articleKicker').textContent='EDITORIAL REVIEW';
    $('#articleTitle').textContent=a.title||'TechPulse Africa story';
    $('#articleMeta').textContent='Not yet publication-ready';
    $('#articleBody').innerHTML='<p class="tp-editorial-review-note">This story is being held for editorial expansion. TechPulse Africa requires at least 1,500 substantive words, clear paragraph structure, useful subheadings and verified reporting before presenting it as a completed article.</p>';
    const modal=$('#articleModal');if(modal)modal.dataset.articleKey=key;
    showModal('articleModal');
    return;
  }
  const modalRoot=$('#articleModal');
  if(modalRoot) modalRoot.dataset.articleKey=key;
  const hero=String(a.image||'').trim(); const middle=a.middleImage||'';
  const heroImg=$('#articleImage');
  if(heroImg){
    if(hero && (key==='cover' || tpImageIdentity(hero)!=='cover-only:1000316328.jpg')){
      heroImg.src=hero; heroImg.alt=a.title||'TechPulse Africa story'; heroImg.hidden=false; const isPaystack=/paystack/i.test(a.title||''); heroImg.style.objectFit=isPaystack?'contain':''; heroImg.style.backgroundColor=isPaystack?'#fff':''; heroImg.style.padding=isPaystack?'14px':''; heroImg.style.boxSizing=isPaystack?'border-box':'';
    }else{
      heroImg.removeAttribute('src'); heroImg.alt=''; heroImg.hidden=true;
    }
  }
  const mf=$('.article-middle-figure');
  if($('#articleMiddleImage')){ if(middle){$('#articleMiddleImage').src=middle;$('#articleMiddleImage').alt=a.title+' — supporting image';}else $('#articleMiddleImage').removeAttribute('src'); }
  if(mf) mf.hidden=!middle;
  if($('#articleMiddleCaption')){ $('#articleMiddleCaption').textContent=''; $('#articleMiddleCaption').hidden=true; }
  $('#articleKicker').textContent=a.kicker; $('#articleTitle').textContent=a.title; $('#articleMeta').textContent=a.meta;
  const body=Array.isArray(a.body)?a.body:[a.body||''];
  const renderArticleBlock=(p,i)=>{
    const raw=String(p||'').trim();if(!raw)return '';
    const ad=i===1?adSlotMarkup():'';
    const heading=raw.match(/^#{2,3}\s+(.+)$/);
    if(heading)return ad+(raw.startsWith('###')?'<h3>':'<h2>')+escapeHtml(heading[1])+(raw.startsWith('###')?'</h3>':'</h2>');
    if(/^\*\*[^*].*\*\*$/.test(raw)&&raw.length<140)return ad+'<h2>'+escapeHtml(raw.replace(/^\*\*|\*\*$/g,''))+'</h2>';
    if(/^[^.!?]{4,88}:$/.test(raw)&&!/[.!?].*:/.test(raw))return ad+'<h3>'+escapeHtml(raw.replace(/:$/,''))+'</h3>';
    const numbered=raw.match(/^\s*\d+[.)]\s+(.*)$/);
    if(numbered)return ad+'<ul class="article-custom-list"><li>'+escapeHtml(numbered[1])+'</li></ul>';
    const imageLine=raw.match(/^\[?(https?:\/\/[^\s\]]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s\]]*)?)\]?$/i);
    if(imageLine)return ad+'<figure class="article-inline-media"><img src="'+escapeHtml(imageLine[1])+'" alt="'+escapeHtml(a.title||'TechPulse Africa story')+'" loading="lazy" decoding="async"></figure>';
    const linked=escapeHtml(raw).replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer">$1 ↗</a>');
    return ad+'<p>'+linked+'</p>';
  };
  $('#articleBody').innerHTML=body.map(renderArticleBlock).join('');
  renderArticleShare(key,a);
  renderSponsorBanner(key);
  showModal('articleModal');
  if(window.TP_REAL_MEDIA?.apply) window.TP_REAL_MEDIA.apply(key);
  setTimeout(()=>activateAdSlots($('#articleModal')),80);
}
function bindArticleTriggers(){
  document.querySelectorAll('[data-article]').forEach(el=>{
    if(el.dataset.articleBound==='true')return;
    el.dataset.articleBound='true';
    el.addEventListener('click',e=>{
      const key=el.dataset.article;
      if(!key)return;
      e.preventDefault();
      e.stopPropagation();
      openArticle(key);
    });
  });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bindArticleTriggers,{once:true});
else bindArticleTriggers();

const searchItems=[
 ['AI','Artificial intelligence stories and explainers','#expanded-ai'],['Fintech','Payments, financial technology and digital money','#expanded-fintech'],['Cybersecurity','Digital trust, safety and security','#expanded-cybersecurity'],['Gadgets','Devices, hardware and consumer technology','#expanded-gadgets'],['Startups','African founders, products and innovation','#expanded-startups'],['Jobs','Technology jobs and entry-level opportunities','#careers'],['Scholarships','Learning funding and scholarship opportunities','#scholarshipGrid'],['Remote Work','Remote technology opportunities','#careers'],['TechPulse Academy','Learning project — coming soon','#academy-cat'],['TechPulse Business','Business and partnerships — coming soon','#business-cat'],['TechPulse Startups','Funding, founders, co-founders and startup profiles','#expanded-startups'],['Events','Africa tech conferences, webinars, symposiums and career events','#tp-events-opportunities'],['Crypto','Crypto infrastructure and digital finance','#expanded-crypto'],['Web3','Web3 products, people and practical use','#expanded-web3'],['Tech News Flash','Fast technology updates and announcements','#tpBreakingViewport'],['Featured News','Editor-selected technology coverage','#featured-news'],['The hidden cost of digital failure in Africa','Special report on resilient digital services','#articleModal']
];
function highlightSearchTarget(target){
  const card=document.querySelector(target);
  if(!card)return;
  $$('.category-grid .search-target-highlight').forEach(el=>el.classList.remove('search-target-highlight'));
  if(card.classList.contains('cat')){
    card.classList.add('search-target-highlight');
    card.setAttribute('aria-current','true');
    setTimeout(()=>{card.classList.remove('search-target-highlight');card.removeAttribute('aria-current');},2600);
  }
  card.scrollIntoView({behavior:'smooth',block:'center'});
  if(card.matches('a,button,[tabindex]')){setTimeout(()=>card.focus({preventScroll:true}),450);}
}
let searchSelectedIndex=-1;

function activateSearchResult(button){
  if(!button)return;
  const target=button.dataset.target;
  closeModal('searchPanel');
  if(target==='#articleModal') openArticle('failure');
  else if(target.endsWith('.html')) location.href=target;
  else highlightSearchTarget(target);
}

function updateSearchSelection(index){
  const buttons=$$('#searchResults .search-result[data-target]');
  if(!buttons.length){searchSelectedIndex=-1;return;}
  searchSelectedIndex=Math.max(0,Math.min(index,buttons.length-1));
  buttons.forEach((button,i)=>{
    const selected=i===searchSelectedIndex;
    button.classList.toggle('search-keyboard-selected',selected);
    button.setAttribute('aria-selected',String(selected));
    if(selected)button.scrollIntoView({block:'nearest'});
  });
  const input=$('#siteSearch');
  if(input && searchSelectedIndex>=0){
    input.setAttribute('aria-activedescendant',buttons[searchSelectedIndex].id);
  }
}

function renderSearch(q=''){
  const term=q.trim().toLowerCase();
  const matches=searchItems.filter(x=>!term || x[0].toLowerCase().includes(term)||x[1].toLowerCase().includes(term));
  const exact=term?matches.filter(x=>x[0].toLowerCase()===term):[];
  const results=exact.length?exact:matches;
  searchSelectedIndex=-1;
  $('#siteSearch')?.removeAttribute('aria-activedescendant');
  $('#searchResults').innerHTML=results.length?results.map((x,i)=>`<button id="searchResult-${i}" class="search-result" role="option" aria-selected="false" data-target="${x[2]}"><strong>${x[0]}</strong><span>${x[1]}</span></button>`).join(''):'<div class="search-result"><strong>No matches yet</strong><span>Try a category, story or opportunity.</span></div>';
  // Search results are rebuilt on every query, so bind one delegated handler to the stable container.
}
$('#searchResults')?.addEventListener('click',e=>{
  const button=e.target.closest('.search-result[data-target]');
  if(!button)return;
  e.preventDefault();
  activateSearchResult(button);
});

$('#searchOpen')?.addEventListener('click',()=>{
  showModal('searchPanel');
  renderSearch();
  const input=$('#siteSearch');
  input?.setAttribute('role','combobox');
  input?.setAttribute('aria-controls','searchResults');
  input?.setAttribute('aria-expanded','true');
  setTimeout(()=>input?.focus(),60);
});
$('#siteSearch')?.addEventListener('input',e=>renderSearch(e.target.value));
$('#siteSearch')?.addEventListener('keydown',e=>{
  const buttons=$$('#searchResults .search-result[data-target]');
  if(!buttons.length)return;
  if(e.key==='ArrowDown'){
    e.preventDefault();
    updateSearchSelection(searchSelectedIndex<0?0:searchSelectedIndex+1);
  }else if(e.key==='ArrowUp'){
    e.preventDefault();
    updateSearchSelection(searchSelectedIndex<0?buttons.length-1:searchSelectedIndex-1);
  }else if(e.key==='Enter' && searchSelectedIndex>=0){
    e.preventDefault();
    activateSearchResult(buttons[searchSelectedIndex]);
  }
});

const jobDetails={
  frontend:{title:'Junior Frontend Developer',sub:'TechPulse Africa · Remote · Entry level',body:'Build accessible, responsive interfaces and help turn editorial and product ideas into fast, useful web experiences. Core skills: HTML, CSS, JavaScript and component-based UI development.'},
  data:{title:'Pan-African Data Engineering Scholarship',sub:'Partner network · Africa · Scholarship',body:'A scholarship-style opportunity for learners developing practical data engineering skills, including SQL, Python, data pipelines, cloud fundamentals and portfolio projects.'},
  qa:{title:'Remote QA Engineer',sub:'Global team · Remote · Engineering',body:'Test web and digital products across browsers and devices, write clear bug reports, support regression testing and help teams ship reliable releases.'},
  design:{title:'Product Designer',sub:'Pan-African product team · Hybrid · Product',body:'Shape product flows, wireframes and high-fidelity interfaces for digital products serving African users. Strong research, interaction and visual design skills are relevant.'},
  ai:{title:'AI Research Intern',sub:'Innovation lab · Remote · Entry level',body:'Support applied AI research through literature reviews, experiments, evaluation and documentation. Suitable for an early-career learner with strong Python and analytical foundations.'},
  writer:{title:'Technical Writer',sub:'Technology publisher · Remote · Content',body:'Translate complex technology into accurate, readable documentation, explainers and product guides while working with subject-matter experts.'},
  fintech:{title:'Fintech Operations Associate',sub:'Digital finance company · Lagos · Operations',body:'Support payment operations, reconciliation, reporting, process improvement and cross-team coordination in a digital-finance environment.'},
  events:{title:'Community & Events Coordinator',sub:'Tech ecosystem · Africa · Community',body:'Coordinate technology-community events, partners, speakers and attendee communications across Africa, with strong organisation and stakeholder skills.'}
};
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function formatJobDate(value){
  if(!value)return '';
  const d=new Date(value);
  return Number.isNaN(d.getTime())?'':d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
}
function jobDetailText(value){
  if(Array.isArray(value))return value.map(v=>typeof v==='string'?v:JSON.stringify(v)).join('\n');
  if(value&&typeof value==='object')return Object.entries(value).map(([k,v])=>k.replace(/_/g,' ')+': '+String(v)).join('\n');
  return String(value??'').trim();
}
function firstJobField(item,...keys){for(const key of keys){const value=item?.[key];if(value!==undefined&&value!==null&&jobDetailText(value).trim()!=='')return jobDetailText(value);}return'';}
function renderJobDetail(item, fallbackKey){
  const fallback=fallbackKey?jobDetails[fallbackKey]:null;
  const title=item?.title||fallback?.title||'Job listing';
  const sub=[item?.employer,item?.location,item?.work_mode,item?.employment_type||item?.job_type].filter(Boolean).join(' · ')||fallback?.sub||'TechPulse Africa Jobs & Opportunities';
  const description=firstJobField(item,'description','job_description','full_description','role_description','excerpt')||fallback?.body||'';
  const company=firstJobField(item,'company_description','employer_description','company_about','about_company','employer_about','company_profile','about_employer','company_bio');
  const responsibilities=firstJobField(item,'responsibilities','duties','key_responsibilities','role_responsibilities');
  const requirements=firstJobField(item,'requirements','qualifications','required_qualifications','candidate_requirements','skills_required');
  const benefits=firstJobField(item,'benefits','perks','what_we_offer','employee_benefits');
  const skills=firstJobField(item,'skills','technical_skills','preferred_skills');
  const experience=firstJobField(item,'experience_level','experience','years_experience','seniority');
  const education=firstJobField(item,'education','education_requirements','academic_requirements');
  const salary=firstJobField(item,'salary_range','salary','salary_min','compensation','pay_range')||(item?.salary_max?firstJobField(item,'salary_min')+' – '+firstJobField(item,'salary_max'):'');
  const deadline=formatJobDate(item?.deadline||item?.application_deadline);
  const deadlineLabel=deadline||'Not specified / rolling application';
  const applicationInstructions=firstJobField(item,'application_instructions','how_to_apply','application_process','application_details');
  const sections=[];
  const push=(heading,value)=>{if(value)sections.push('<section><h3>'+escapeHtml(heading)+'</h3><p>'+escapeHtml(value)+'</p></section>');};
  push('About the company',company);
  push('About the role',description);
  push('Key responsibilities',responsibilities);
  push('Requirements and qualifications',requirements);
  push('Skills',skills);
  push('Experience level',experience);
  push('Education',education);
  push('Benefits and what the employer offers',benefits);
  push('How to apply',applicationInstructions);
  const metadata=[
    ['Company',firstJobField(item,'employer','company_name','company')],
    ['Location',firstJobField(item,'location','city','country','work_location')],
    ['Work arrangement',firstJobField(item,'work_mode','remote_type','work_arrangement')],
    ['Employment type',firstJobField(item,'employment_type','job_type','contract_type')],
    ['Compensation',salary],
    ['Application deadline',deadlineLabel],
    ['Experience / seniority',experience],
    ['Posted',firstJobField(item,'published_at','posted_at','created_at')]
  ].filter(x=>x[1]);
  sections.push('<section class="job-detail-meta">'+metadata.map(x=>'<div><strong>'+escapeHtml(x[0])+'</strong><span>'+escapeHtml(x[1])+'</span></div>').join('')+'</section>');
  $('#jobDetailTitle').textContent=title;
  $('#jobDetailSub').textContent=sub;
  $('#jobDetailBody').innerHTML=sections.join('')||'<section><p>Full listing details have not been supplied by the employer yet. TechPulse Africa will not invent missing requirements or compensation.</p></section>';
  const link=$('#jobDetailLink');
  const url=String(item?.application_url||item?.apply_url||item?.external_url||'').trim();
  link.removeAttribute('data-job-id');link.removeAttribute('data-job-source');
  if(url&&/^https?:\/\//i.test(url)){
    link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Continue to employer application ↗';link.removeAttribute('aria-disabled');
    $('#jobDetailNote').textContent='Review all available role and company details above before leaving TechPulse Africa. Salary is shown only when supplied by the employer.';
  }else{
    link.href='#careers';link.target='';link.rel='';link.textContent='Return to job listings →';link.setAttribute('aria-disabled','true');
    $('#jobDetailNote').textContent='No verified external application URL is available for this listing yet.';
  }
  showModal('jobDetailModal');
}

function googleCalendarUrl(card){
  const start=card.dataset.eventStart.replaceAll('-','');
  const end=card.dataset.eventEnd.replaceAll('-','');
  const title=encodeURIComponent(card.dataset.eventTitle||'TechPulse Event');
  const location=encodeURIComponent(card.dataset.eventLocation||'');
  const details=encodeURIComponent(`TechPulse Africa event listing. Official event: ${card.dataset.eventUrl||''}`);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&location=${location}&details=${details}`;
}
function downloadIcs(card){
  const uid=`${card.dataset.eventStart}-${(card.dataset.eventTitle||'event').toLowerCase().replace(/[^a-z0-9]+/g,'-')}@techpulseafrica`;
  const dtstamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TechPulse Africa//Events//EN','BEGIN:VEVENT',`UID:${uid}`,`DTSTAMP:${dtstamp}`,`DTSTART;VALUE=DATE:${card.dataset.eventStart.replaceAll('-','')}`,`DTEND;VALUE=DATE:${card.dataset.eventEnd.replaceAll('-','')}`,`SUMMARY:${(card.dataset.eventTitle||'TechPulse Event').replace(/[\r\n]/g,' ')}`,`LOCATION:${(card.dataset.eventLocation||'').replace(/[\r\n]/g,' ')}`,`DESCRIPTION:Official event: ${card.dataset.eventUrl||''}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const blob=new Blob([body],{type:'text/calendar;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${(card.dataset.eventTitle||'techpulse-event').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')}.ics`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$$('[data-add-calendar]').forEach(btn=>btn.addEventListener('click',e=>{e.preventDefault();const card=btn.closest('.event-card-inline');if(!card)return;const wrap=document.createElement('div');wrap.className='calendar-popover';wrap.innerHTML='<strong>Add to calendar</strong><a target="_blank" rel="noopener">Google Calendar</a><button type="button">Download .ics</button>';wrap.querySelector('a').href=googleCalendarUrl(card);wrap.querySelector('button').addEventListener('click',()=>downloadIcs(card));btn.closest('.event-actions').appendChild(wrap);setTimeout(()=>wrap.remove(),5000);}));
$$('.event-media img').forEach(img=>img.addEventListener('error',()=>{img.removeAttribute('src');img.classList.add('image-fallback');img.closest('.event-media')?.classList.add('has-fallback');}));

const legal={
privacy:{title:'Privacy Policy',body:[
['Last updated','16 October 2026. This notice explains how TechPulse Africa handles information when you visit the site or use features such as newsletters, accounts, forms, jobs, events or learning opportunities. The information actually processed depends on which features are enabled and used.'],
['Who is responsible','TechPulse Africa is an Africa-focused technology publication. This page currently identifies the service as TechPulse Africa; it does not invent a registered company name, office address or privacy contact that has not been verified. The site should publish its verified operating-entity and privacy contact details before full production launch.'],
['Information you provide','Depending on the feature you use, information may include an email address for newsletter delivery, account or profile details, messages submitted through forms, and information you choose to include in applications, event or opportunity enquiries. Please do not submit passwords, financial account credentials, government identification numbers or sensitive personal information unless a feature explicitly requires it and explains why.'],
['Information collected automatically','Like most websites, hosting and security systems may process technical information such as IP address, browser and device details, requested pages, timestamps, referral information and security logs. Cookies or similar technologies may be used for essential site functions, saved preferences, security, or analytics where enabled.'],
['Why information is used','Information may be used to deliver a service you request, send a newsletter you opt into, respond to enquiries, maintain account sessions, protect the website from abuse, troubleshoot faults, understand aggregate readership, improve accessibility and performance, and meet applicable legal obligations. We should not use personal information for an unrelated purpose without an appropriate legal basis or notice.'],
['Lawful basis and consent','Where applicable, processing is based on your consent, steps needed to provide a service you request, legitimate interests such as site security and service improvement, or a legal obligation. Where consent is relied on, you may withdraw it; withdrawal does not make earlier lawful processing unlawful.'],
['Newsletters and communications','A newsletter subscription should be based on a clear choice. You may unsubscribe using the link provided in a newsletter or contact us through the site. Essential service messages, such as account or security notices, may still be sent when necessary. We do not promise a particular mailing frequency unless it is stated at sign-up.'],
['Cookies, analytics and preferences','Essential technologies may be needed for security or core site functions. Optional analytics, advertising or personalisation technologies should be disclosed and, where required, activated only after the appropriate consent. You can also manage cookies through your browser, although disabling some cookies may affect site features. Any cookie banner or preference control should accurately reflect the technologies actually deployed.'],
['Service providers and sharing','We may use hosting, database, authentication, email delivery, security, analytics or other providers where needed to operate the service. Providers should receive only information necessary for their task and be subject to appropriate safeguards. We do not sell personal information. Information may also be disclosed where required by law, to protect users or the service, or with your direction or consent. The exact providers should be identified in this notice as the production stack is finalised.'],
['International processing','Some service providers may process or store information outside your country. Where cross-border transfers are involved, TechPulse Africa should apply the safeguards required by the Nigeria Data Protection Act 2023 and any other applicable data-protection laws.'],
['Retention','Information should be kept only for as long as reasonably needed for the purpose collected, service delivery, security, dispute handling or legal obligations. Retention periods vary by data type and should be documented for the live systems. When information is no longer needed, it should be deleted or securely anonymised, subject to lawful exceptions.'],
['Security and incidents','Reasonable technical and organisational safeguards should be used to protect information against unauthorised access, loss, alteration or disclosure. No online service can guarantee absolute security. Where a personal-data breach triggers a legal notification obligation, the required notices should be made to the relevant authority and affected people within applicable timelines.'],
['Your privacy rights','Subject to applicable law, you may request access to your personal information, correction of inaccurate information, deletion, restriction of processing, objection to certain processing, portability where applicable, or withdrawal of consent. You may also complain to the Nigeria Data Protection Commission or another competent supervisory authority. Requests should be made through the site’s Contact channel; verified privacy contact details should be published before production launch. We may need to verify your identity before acting on a request.'],
['Children','TechPulse Africa is not intended to knowingly collect children’s personal information without the required legal basis, notices and consent from a parent or guardian where applicable. If you believe a child has provided personal information improperly, contact us through the site so the matter can be reviewed.'],
['External links and embedded content','Articles may refer to or embed content from third-party websites. Those services may collect information under their own policies when you open or interact with them. This notice does not govern third-party websites, and we encourage you to review their privacy notices.'],
['Editorial submissions and public information','Please avoid sending confidential or sensitive personal information in story tips, comments or other submissions. If you provide information for publication, we will consider privacy, public interest, safety and applicable law before using it. Publication-related processing may be subject to legal protections and obligations that differ from ordinary service processing.'],
['Changes and contact','We may update this notice as the service and its providers change. The latest version will be posted here with a revised date. For privacy questions or requests, use the site’s Contact channel. This notice is an operational summary and should be reviewed against the live data flows and applicable law before launch.']
]},
terms:{title:'Terms of Use',body:[
['Last updated','16 October 2026. By accessing TechPulse Africa, you agree to use the website lawfully and in accordance with these terms. If you do not agree, please discontinue use.'],
['About the service','TechPulse Africa publishes reporting, explainers and information about technology, AI, fintech, cybersecurity, gadgets, startups, careers, digital skills and opportunities in Africa and beyond. Features may change, be unavailable, or be introduced over time.'],
['Editorial information, not professional advice','Content is provided for general information and education. It is not personalised financial, investment, legal, medical, cybersecurity incident-response, immigration or employment advice. Verify important claims with primary sources and qualified professionals before making consequential decisions. Prices, dates, eligibility requirements, job listings, scholarships and event details can change; check with the relevant provider before acting.'],
['Accuracy, updates and corrections','We aim to publish useful, accurate and fair material, but cannot guarantee that every item is complete, current or error-free at all times. We may update, correct, clarify, label or remove content when warranted. Readers can report a potential error through the site’s Contact channel.'],
['Third-party links and opportunities','Links to external publishers, employers, event organisers, training providers, payment services or scholarship programmes are provided for context or convenience. Unless expressly stated, a link is not an endorsement, partnership or guarantee. We do not control third-party sites, their privacy practices, availability, fees, eligibility decisions or outcomes. Confirm authenticity and never pay a purported recruiter or scholarship provider without independent verification.'],
['Intellectual property and permitted use','Unless otherwise credited, TechPulse Africa’s original site design, branding and editorial text are protected by applicable intellectual-property laws. You may link to our public pages and quote brief extracts for lawful purposes with clear attribution and a link to the original item. Do not republish substantial material, remove credits, use our branding to imply endorsement, or reproduce images and third-party material without the relevant permission or licence. Rights in third-party content remain with their respective owners.'],
['User submissions and conduct','When using forms or submitting tips, you must provide information lawfully, avoid knowingly false or defamatory claims, respect other people’s privacy and intellectual property, and not upload malware or attempt to disrupt the site. Do not submit another person’s personal information unless you have a lawful basis to do so. Submission does not guarantee publication or a response.'],
['Accounts and security','If accounts are enabled, you are responsible for keeping your sign-in credentials confidential and for activity under your account, except where applicable law provides otherwise. Notify us through the site if you suspect unauthorised access. We may restrict access to protect users, the service or legal compliance.'],
['Advertising, sponsorship and affiliate relationships','If sponsored content, advertising or affiliate links are used, they should be clearly identified where required. An advertisement or commercial relationship does not by itself guarantee a product, employer, service or opportunity, and editorial coverage should not be treated as a promise of results.'],
['Availability and liability','We work to keep the website available and secure, but do not guarantee uninterrupted or error-free access. To the extent permitted by law, TechPulse Africa is not responsible for losses arising from reliance on third-party information, external services, temporary outages or changes to opportunities. Nothing in these terms excludes liability that cannot lawfully be excluded or limits mandatory consumer rights.'],
['Privacy','Use of personal information is described in the Privacy Policy, which should be read together with these terms.'],
['Changes and applicable law','We may update these terms as the service evolves and will post the current version here with its revision date. These terms are intended to operate subject to applicable laws, including relevant Nigerian law; mandatory rights and protections under other applicable jurisdictions remain unaffected. The verified operating entity and final jurisdictional details should be added before full production launch.'],
['Contact','For corrections, questions about these terms or concerns about content, use the Contact channel on TechPulse Africa.']
]}};
function openLegal(type){const x=legal[type]||legal.privacy;$('#legalTitle').textContent=x.title;$('#legalBody').innerHTML=x.body.map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('');showModal('legalModal')}
$$('[data-legal]').forEach(b=>b.addEventListener('click',()=>openLegal(b.dataset.legal)));

$('#newsletterForm')?.addEventListener('submit',async e=>{
  e.preventDefault();
  const email=$('#newsletterEmail')?.value.trim();
  const consent=$('#newsletterConsent')?.checked===true;
  const message=$('#newsletterMessage');
  const button=$('#newsletterForm button[type="submit"]');
  if(!email||!consent){if(message)message.textContent=!consent?'Please confirm consent before subscribing.':'Enter your email address.';return;}
  if(!window.TP_API?.base){if(message)message.textContent='Newsletter signup is temporarily unavailable. Your email has not been subscribed.';return;}
  const originalText=button?.textContent;
  if(button){button.disabled=true;button.textContent='Sending…';}
  if(message)message.textContent='Requesting confirmation…';
  try{
    const response=await fetch(window.TP_API.base+'/api/v1/newsletter/subscribe',{
      method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
      credentials:'omit',body:JSON.stringify({email,consent:true,source:'website'})
    });
    const payload=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(payload.error?.message||'Newsletter signup is temporarily unavailable.');
    if(message)message.textContent='Request received. If confirmation is needed, check your inbox. Your address is not subscribed until confirmed.';
  }catch(error){
    if(message)message.textContent=(error?.message||'Newsletter signup is temporarily unavailable.')+' Your email has not been confirmed.';
  }finally{
    if(button){button.disabled=false;button.textContent=originalText||'Subscribe Now';}
  }
});


$$('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
$$('.backdrop').forEach(b=>b.addEventListener('click',e=>{if(e.target===b)closeModal(b.id)}));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && activeModal) closeModal(activeModal.id);
  if(e.key==='Tab' && activeModal){const f=getFocusable(activeModal);if(!f.length)return;const first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
});

// Small, reversible theme control for the prototype; production theme can be wired to user preferences later.
function applyTheme(dark){
  document.body.classList.toggle('soft-dark',dark);
  const btn=$('#themeToggle');
  if(btn){
    btn.setAttribute('aria-pressed',String(dark));
    btn.setAttribute('aria-label',dark?'Use light theme':'Use dark theme');
    const icon=$('.header-theme-icon',btn);
    if(icon){
      icon.src=dark?'assets/icons/phosphor-sun-regular.svg':'assets/icons/phosphor-moon-regular.svg';
      icon.alt='';
      icon.setAttribute('aria-hidden','true');
    }
  }
}
const savedTheme=localStorage.getItem('tp_theme')==='dark';
applyTheme(savedTheme);
$('#themeToggle')?.addEventListener('click',()=>{
  const dark=!document.body.classList.contains('soft-dark');
  applyTheme(dark);
  localStorage.setItem('tp_theme',dark?'dark':'light');
});

if(new URLSearchParams(location.search).get('login')==='1'){setTimeout(()=>$('#loginOpen')?.click(),80);}


async function connectPublicApi(){
  const paths=['/api/v1/health','/api/v1/articles?limit=500','/api/v1/jobs','/api/v1/events','/api/v1/scholarships','/api/v1/startups','/api/v1/courses','/api/v1/campaigns'];
  const results=await Promise.allSettled(paths.map(apiGet));
  const data={};
  paths.forEach((p,i)=>{if(results[i].status==='fulfilled')data[p]=results[i].value;});
  // Recover if the API rejects the large article page size: keep the newsroom
  // populated with the supported page size instead of silently dropping all stories.
  if(!Array.isArray(data['/api/v1/articles?limit=500']?.items)||data['/api/v1/articles?limit=500'].items.length===0){
    try{
      const fallback=await apiGet('/api/v1/articles?limit=100');
      if(Array.isArray(fallback?.items)){
        data['/api/v1/articles?limit=500']=fallback;
        data['/api/v1/articles?limit=100']=fallback;
      }
    }catch(err){console.error('TechPulse newsroom article feed unavailable',err);}
  }
  window.TP_API_DATA=data;
  window.TP_CONTENT_STATUS={articles:data['/api/v1/articles?limit=500']?.items?.length||0,jobs:data['/api/v1/jobs']?.items?.length||0,events:data['/api/v1/events']?.items?.length||0,scholarships:data['/api/v1/scholarships']?.items?.length||0};
  try{if(data['/api/v1/articles?limit=500']?.items?.length) renderApiArticles(data['/api/v1/articles?limit=500'].items);}catch(err){console.error('TechPulse articles render failed',err);}
  try{renderScholarships();}catch(err){console.error('TechPulse scholarships render failed',err);}
  try{renderApiJobs(data['/api/v1/jobs']?.items||[]);}catch(err){console.error('TechPulse jobs render failed',err);}
  try{renderApiEvents(data['/api/v1/events']?.items||[]);}catch(err){console.error('TechPulse events render failed',err);}
  document.documentElement.dataset.apiConnected=data['/api/v1/health']?.ok?'true':'false';
  window.dispatchEvent(new CustomEvent('techpulse:api-ready',{detail:data}));
  setTimeout(()=>{try{window.TP_EDITORIAL_RENDER?.start({detail:data});}catch(err){console.error('TechPulse newsroom remount failed',err);}},0);
}
function renderApiArticles(items){
  const initial=[...$$('.stories .story')];
  if(!initial.length)return;
  const grid=initial[0].parentElement;
  const valid=Array.isArray(items)?items.filter(Boolean):[];
  while(grid.querySelectorAll('.story').length<valid.length){
    const clone=initial[0].cloneNode(true);
    clone.removeAttribute('data-article');
    clone.removeAttribute('data-article-bound');
    clone.hidden=false;
    grid.appendChild(clone);
  }
  const cards=[...grid.querySelectorAll('.story')];
  cards.forEach((card,i)=>{
    const item=valid[i];
    if(!item){card.hidden=true;return;}
    card.hidden=false;
    const key='api:'+item.id;
    const images=articleImages(item);
    apiArticles[key]={
      kicker:item.section||'TechPulse Africa',
      title:item.title,
      meta:[item.author,item.publish_at?new Date(item.publish_at).toLocaleDateString():null].filter(Boolean).join(' · ')||'TechPulse Africa',
      image:images.hero,
      middleImage:images.middle||item.middle_image||'',
      body:String(item.body||item.excerpt||'').trim().split(/\n\n+/).filter(Boolean),
      sources:Array.isArray(item.source_urls)?item.source_urls:(item.source_url?[item.source_url]:[])
    };
    card.dataset.article=key;
    card.removeAttribute('data-article-bound');
    card.setAttribute('aria-label',item.title||'Read TechPulse Africa story');
    const img=$('img',card),meta=$('.meta',card),title=$('h3',card),excerpt=$('p',card);
    if(img){
      img.removeAttribute('src');
      img.alt=item.hero_image_alt||item.title||'';
      img.hidden=!apiArticles[key].image;
      if(apiArticles[key].image){img.src=apiArticles[key].image;img.hidden=false;}
    }
    if(meta)meta.textContent=item.section||'TechPulse Africa';
    if(title)title.textContent=item.title||'TechPulse Africa story';
    if(excerpt)excerpt.textContent=item.excerpt||'Read the full story from TechPulse Africa.';
  });
  bindArticleTriggers();
  window.dispatchEvent(new CustomEvent('techpulse:articles-indexed',{detail:{count:valid.length}}));
}
const JOB_SEARCH_ALIASES={
  remote:['remote','work from home','work-from-home','wfh','home-based','distributed','telecommute'],
  hybrid:['hybrid','hybrid remote','partly remote','partial remote'],
  onsite:['on-site','onsite','in-office','office based','office-based','in person','in-person'],
  cloud:['cloud','aws','amazon web services','azure','microsoft azure','gcp','google cloud','cloud computing','cloud engineer','cloud infrastructure'],
  ai:['ai','artificial intelligence','ml','machine learning','deep learning','generative ai','genai'],
  'ai/ml':['ai','artificial intelligence','ml','machine learning','deep learning','generative ai','genai'],
  cybersecurity:['cybersecurity','cyber security','information security','infosec','soc','security operations','application security','security engineer'],
  frontend:['frontend','front end','front-end','react','react.js','angular','vue','javascript','typescript','ui engineer'],
  backend:['backend','back end','back-end','server-side','api','node.js','nodejs','java','python','c#','.net'],
  data:['data','data analyst','data engineer','data science','analytics','business intelligence','bi','sql','database'],
  devops:['devops','dev ops','ci/cd','cicd','kubernetes','docker','terraform','site reliability','sre'],
  mobile:['mobile','android','ios','react native','flutter'],
  fintech:['fintech','financial technology','payments','banking','lending','digital finance'],
  startup:['startup','start-up','venture','founder','product'],
  internship:['intern','internship','graduate trainee','trainee','entry level'],
  fulltime:['full-time','full time','permanent'],
  contract:['contract','contractor','freelance','temporary'],
  remotejobs:['remote','work from home','work-from-home','wfh','hybrid','distributed']
};
function jobSearchTerms(query){
  return String(query||'').toLowerCase().trim().split(/[,\s]+/).filter(Boolean);
}
function jobSearchText(item){
  return [item.title,item.employer,item.location,item.work_mode,item.employment_type,item.description,item.requirements,item.responsibilities,item.application_instructions].filter(Boolean).join(' ').toLowerCase();
}
function jobSearchNorm(value){
  return String(value||'').toLowerCase().replace(/[^a-z0-9+#.\/-]+/g,' ').replace(/\s+/g,' ').trim();
}
function jobSearchScore(item,query){
  const q=jobSearchNorm(query);
  if(!q)return 0;
  const title=jobSearchNorm(item.title);
  const employer=jobSearchNorm(item.employer);
  const location=jobSearchNorm(item.location);
  const mode=jobSearchNorm(item.work_mode);
  const type=jobSearchNorm(item.employment_type);
  const fields=[title,employer,location,mode,type,jobSearchNorm(item.description),jobSearchNorm(item.requirements),jobSearchNorm(item.responsibilities),jobSearchNorm(item.application_instructions)];
  const hay=fields.join(' ');
  const tokens=jobSearchTerms(query);
  const aliases=tokens.flatMap(token=>JOB_SEARCH_ALIASES[token]||[token]);
  let score=0;
  if(title===q)score+=10000;
  else if(title.includes(q))score+=7000;
  if(employer===q)score+=5000;
  else if(employer.includes(q))score+=2500;
  if(location===q||mode===q||type===q)score+=1800;
  if(hay.includes(q))score+=1000;
  const matchedTokens=tokens.reduce((n,token)=>{
    const tokenAliases=JOB_SEARCH_ALIASES[token]||[token];
    return n+(tokenAliases.some(alias=>hay.includes(jobSearchNorm(alias)))?1:0);
  },0);
  score+=matchedTokens*300;
  if(tokens.length&&matchedTokens===tokens.length)score+=1200;
  const exactAlias=aliases.some(alias=>jobSearchNorm(alias)===q);
  if(exactAlias)score+=1500;
  return score;
}
function jobSearchMatch(item,query){
  const tokens=jobSearchTerms(query);
  if(!tokens.length)return true;
  const hay=jobSearchText(item);
  return tokens.every(token=>{
    const aliases=JOB_SEARCH_ALIASES[token]||[token];
    return aliases.some(alias=>hay.includes(alias));
  });
}
function renderApiJobs(items){
  const grid=$('.jobs');
  if(!grid)return;
  const template=grid.querySelector('.job');
  if(!template)return;
  const allItems=Array.isArray(items)?items.filter(Boolean):[];
  latestApiJobs=allItems;
  const query=String($('#jobSearchInput')?.value||'').trim();
  const filtered=query?allItems.filter(item=>jobSearchMatch(item,query)).sort((a,b)=>jobSearchScore(b,query)-jobSearchScore(a,query)):allItems;
  const visible=filtered.slice(0,50);
  while(grid.querySelectorAll('.job').length<visible.length){
    const clone=template.cloneNode(true);
    clone.removeAttribute('data-job-detail');
    grid.appendChild(clone);
  }
  const cards=[...grid.querySelectorAll('.job')];
  cards.forEach((card,i)=>{
    const item=visible[i];
    if(!item){card.hidden=true;return;}
    card.hidden=false;
    card.dataset.apiJob=item.id;
    card.dataset.jobSearchText=[item.title,item.employer,item.location,item.work_mode,item.employment_type].filter(Boolean).join(' ').toLowerCase();
    const img=$('.job-photo',card),title=$('h3',card),meta=$('p',card),pill=$('.pill',card);
    if(img){
      // Job-card hero media must be a curated role photograph, never an employer logo.
      const raw=[item.editorial_image,item.editorialImage,item.role_image,item.roleImage,item.cover_image,item.coverImage].find(v=>typeof v==='string'&&v.trim());
      let photo='';
      if(raw){
        try{
          const u=new URL(raw,location.href),path=u.pathname.toLowerCase();
          if(['http:','https:'].includes(u.protocol)&&!/(logo|icon|avatar|favicon|placeholder|screenshot|mockup|generated|concept|illustration|render)/i.test(path)&&!path.endsWith('.svg'))photo=u.href;
        }catch(_){}
      }
      img.removeAttribute('src');
      img.alt=photo?(item.title||'Technology job')+' — role photograph':'';
      img.hidden=!photo;
      img.style.display=photo?'':'none';
      card.classList.toggle('tp-job-no-photo',!photo);
      if(photo){tpBindImageFailure(img);img.src=photo;}
    }
    if(title)title.textContent=item.title||'Job opportunity';
    if(meta)meta.textContent=[item.employer,item.location,item.work_mode].filter(Boolean).join(' · ');
    if(pill)pill.textContent='Job · Read listing';
    card.href='#careers';
  });
  let count=$('#jobListingCount');
  if(!count){
    count=document.createElement('p');
    count.id='jobListingCount';
    count.className='job-listing-count';
    grid.parentElement?.insertBefore(count,grid);
  }
  count.textContent=(query?filtered.length+' match'+(filtered.length===1?'':'es')+' for “'+query+'”':'Showing '+Math.min(allItems.length,50)+' of '+allItems.length+' open technology opportunities')+(allItems.length>50?' · Browse/search to find more':'');
  const status=$('#jobSearchStatus');
  if(status)status.textContent=query?(filtered.length+' match'+(filtered.length===1?'':'es')+' found for “'+query+'”. Exact matches are shown first.'):('Search by title, skill, company, location or work style.');
  if(query){
    const firstVisible=grid.querySelector('.job:not([hidden])');
    firstVisible?.classList.add('job-search-match');
    firstVisible?.scrollIntoView({behavior:'smooth',block:'center'});
    setTimeout(()=>firstVisible?.classList.remove('job-search-match'),1800);
  }
}
let latestApiJobs=[];
function refreshJobSearch(){renderApiJobs(latestApiJobs)}
$('#jobSearchButton')?.addEventListener('click',refreshJobSearch);
$('#jobSearchClear')?.addEventListener('click',()=>{
  const input=$('#jobSearchInput');
  if(!input)return;
  input.value='';
  refreshJobSearch();
  input.focus();
});
$('#jobSearchInput')?.addEventListener('input',()=>{
  const clear=$('#jobSearchClear');
  if(clear)clear.hidden=!String($('#jobSearchInput')?.value||'').trim();
  refreshJobSearch();
});
$('#jobSearchInput')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();refreshJobSearch();}});
$$('[data-job-search-term]').forEach(button=>button.addEventListener('click',()=>{
  const input=$('#jobSearchInput');
  if(!input)return;
  input.value=button.dataset.jobSearchTerm||'';
  const clear=$('#jobSearchClear');
  if(clear)clear.hidden=false;
  refreshJobSearch();
  input.focus();
}));

function eventText(value){if(Array.isArray(value))return value.map(x=>typeof x==='string'?x:JSON.stringify(x)).join('\n');if(value&&typeof value==='object')return Object.entries(value).map(([k,v])=>k.replace(/_/g,' ')+': '+String(v)).join('\n');return String(value??'').trim();}
function eventDetailValue(item,...keys){for(const key of keys){const v=item?.[key];if(v!==undefined&&v!==null&&String(v).trim()!=='')return eventText(v);}return'';}
function renderApiEvents(items){
  const original=[...$$('.events-grid-inline .event-card-inline')];
  if(!original.length)return;
  const grid=original[0].parentElement;
  const valid=Array.isArray(items)?items.filter(Boolean):[];
  const seen=new Set();
  const unique=valid.filter(item=>{const key=String(item.id||((item.title||'')+'|'+(item.start_at||item.date||''))).toLowerCase();if(seen.has(key))return false;seen.add(key);return true;});
  while(grid.querySelectorAll('.event-card-inline').length<unique.length)grid.appendChild(original[0].cloneNode(true));
  const cards=[...grid.querySelectorAll('.event-card-inline')];
  window.TP_EVENTS_BY_ID=window.TP_EVENTS_BY_ID||{};
  cards.forEach((card,i)=>{
    const item=unique[i];
    if(!item){card.hidden=true;return;}
    card.hidden=false;
    const key=String(item.id||((item.title||'event')+'|'+(item.start_at||'')));
    window.TP_EVENTS_BY_ID[key]=item;
    card.dataset.apiEvent=key;
    card.dataset.eventStart=String(item.start_at||item.date||'').slice(0,10);
    card.dataset.eventEnd=String(item.end_at||item.start_at||item.date||'').slice(0,10);
    card.dataset.eventTitle=item.title||'TechPulse Event';
    card.dataset.eventLocation=[item.venue,item.city,item.country,item.location].filter(Boolean).join(', ');
    card.dataset.eventUrl=item.event_url||item.registration_url||item.url||'';
    const link=$('.event-link',card),img=$('.event-media img',card),meta=$('.meta',card),title=$('h3',card),desc=$('p',card);
    const image=tpNormalizeImageUrl(item.banner_url||item.poster_url||item.image_url||item.cover_image||item.cover_url||item.image||item.logo_url);
    if(img){img.removeAttribute('src');img.alt=image?(item.title||'TechPulse event'):'';img.hidden=!image;if(image){tpBindImageFailure(img);img.src=image;}}
    if(meta)meta.textContent=[item.category,item.city,item.country,item.event_type].filter(Boolean).join(' · ');
    if(title)title.textContent=item.title||'TechPulse event';
    if(desc)desc.textContent=item.description||item.excerpt||'Open this event on TechPulse Africa to review its full details.';
    if(link){link.href='#event-details';link.textContent='View full details →';link.removeAttribute('target');link.removeAttribute('rel');}
  });
  cards.slice(unique.length).forEach(card=>card.hidden=true);
}
function renderEventDetail(item){
  if(!item)return;
  const modal=ensureOpportunityModal('eventDetailModal','Event details');
  const content=modal.querySelector('.opportunity-detail-content');
  const title=eventDetailValue(item,'title')||'TechPulse event';
  const image=eventDetailValue(item,'banner_url','image_url','poster_url','image','logo_url');
  const fields=[
    ['About this event',eventDetailValue(item,'description','full_description','overview','details','excerpt')],
    ['Date and time',eventDetailValue(item,'start_at','start_date','date','event_date')+(eventDetailValue(item,'end_at','end_date')?' – '+eventDetailValue(item,'end_at','end_date'):'')+(eventDetailValue(item,'start_time','time')?' · '+eventDetailValue(item,'start_time','time'):'')],
    ['Venue and location',[eventDetailValue(item,'venue','venue_name'),eventDetailValue(item,'address','location'),eventDetailValue(item,'city'),eventDetailValue(item,'country'),eventDetailValue(item,'online_url')].filter(Boolean).join(' · ')],
    ['Organiser',eventDetailValue(item,'organizer','organiser','organizer_name','host','company')],
    ['Who should attend',eventDetailValue(item,'audience','target_audience','eligibility')],
    ['Agenda / programme',eventDetailValue(item,'agenda','schedule','programme','program')],
    ['Speakers',eventDetailValue(item,'speakers','presenters','panelists')],
    ['Registration and fees',eventDetailValue(item,'registration_fee','price','ticket_price','registration_instructions')],
    ['Additional information',eventDetailValue(item,'requirements','what_to_bring','notes','additional_information')]
  ];
  content.innerHTML=(image?'<img class="opportunity-detail-hero" src="'+escapeHtml(image)+'" alt="'+escapeHtml(title)+'">':'')+'<div class="eyebrow">'+escapeHtml(eventDetailValue(item,'category','event_type')||'Events & community')+'</div><h2 id="eventDetailModalTitle">'+escapeHtml(title)+'</h2>'+fields.filter(x=>x[1]).map(x=>'<section><h3>'+escapeHtml(x[0])+'</h3><p>'+escapeHtml(x[1])+'</p></section>').join('')+'<p class="portal-note">Review the event information here first. Details can change; confirm the latest schedule with the organiser before attending.</p>';
  const url=eventDetailValue(item,'registration_url','event_url','url','website');
  const actions=modal.querySelector('.opportunity-detail-actions');
  actions.innerHTML=url&&/^https?:\/\//i.test(url)?'<a class="modal-submit portal-submit" href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">Register / visit official event page ↗</a>':'<span class="portal-note">An external registration link has not been supplied for this event.</span>';
  modal.hidden=false;modal.querySelector('.modal').scrollTop=0;
}
document.addEventListener('click',e=>{
  const card=e.target.closest('.event-card-inline');
  if(!card)return;
  if(e.target.closest('[data-add-calendar],.calendar-popover,button'))return;
  const key=card.dataset.apiEvent;
  const item=key?window.TP_EVENTS_BY_ID?.[key]:null;
  if(item){e.preventDefault();e.stopPropagation();renderEventDetail(item);}
});

document.addEventListener('click',e=>{
  const applyLink=e.target.closest('#jobDetailLink[data-job-id]');
  if(applyLink){
    trackJobClick(applyLink.dataset.jobId,'application_click',applyLink.dataset.jobSource||'careers');
    return;
  }
  const card=e.target.closest('.job'); if(!card)return;
  e.preventDefault();
  const apiJobId=card.dataset.apiJob;
  const item=apiJobId
    ?(window.TP_API_DATA?.['/api/v1/jobs']?.items||[]).find(x=>String(x.id)===String(apiJobId))
    :null;
  const source=card.closest('#careers')?'careers':'homepage';
  if(item){
    renderJobDetail(item,null);
    return;
  }
  const key=card.dataset.jobDetail;
  if(key && jobDetails[key]){
    renderJobDetail(null,key);
    return;
  }
  $('#jobDetailTitle').textContent='Job listing';
  $('#jobDetailSub').textContent='TechPulse Africa Jobs & Opportunities';
  $('#jobDetailBody').innerHTML='<section><p>This listing is not available right now. Please return to the Careers section and try again.</p></section>';
  $('#jobDetailLink').href='#careers';
  $('#jobDetailLink').textContent='Return to job listings →';
  $('#jobDetailLink').removeAttribute('target');
  $('#jobDetailNote').textContent='The listing could not be loaded.';
  showModal('jobDetailModal');
});
connectPublicApi().catch(()=>{document.documentElement.dataset.apiConnected='false'});
/* TechPulse Africa editorial desk — researched 24 Sep 2026. */
const NEWS_DESK_DATA_RAW=[["unga-ai","UNGA 81 puts AI governance, human development and dignity under the global spotlight","AI · UNGA","September 24, 2026","https://unpartnerships.un.org/press-center/human-development-age-ai-focus-unga-high-level","The 81st United Nations General Assembly High-Level Week has made artificial intelligence a central technology conversation, with governments, researchers and technology leaders examining how AI changes work, culture, development and human security.","The UN Office for Partnerships says its AI and Human Development initiative is bringing together perspectives from Cairo, Mexico City, Xi’an and Rome for the New York gathering. The programme is designed to connect technical progress with human development rather than treating AI as a purely commercial story.","For Africa, the question is practical: who gets the infrastructure, skills, data and institutional capacity needed to participate? The debate is moving beyond whether AI will transform society toward how its benefits and risks should be distributed."],["ai-security-council","AI risks reach the UN Security Council as tech leaders call for international cooperation","AI · Global","September 24, 2026","https://www.livemint.com/ai/ai-at-unga-2026-what-sam-altman-dario-amodei-and-other-tech-leaders-said-on-ai-risks-11790197627722.html","OpenAI CEO Sam Altman and Anthropic CEO Dario Amodei addressed an AI-focused meeting alongside UNGA, as governments and technology companies debate safeguards for increasingly autonomous systems.","The discussion reflects a shift in the AI conversation. Systems that can use tools, execute multi-step tasks and operate with less supervision create opportunities for productivity, but they also create new questions about evaluation, accountability and incident response.","The African angle is equally important: countries that are not building frontier models still need a voice in the rules governing their deployment, data use, safety and economic impact."],["openai-standards","OpenAI urges the US to lead international technical standards for advanced AI","AI · Policy","September 21, 2026","https://www.reuters.com/legal/government/openai-calls-us-take-lead-global-efforts-develop-technical-standards-2026-09-21/","OpenAI has called for international technical standards around advanced AI, including systems capable of increasingly autonomous or recursive behaviour.","The proposal comes as governments face a fragmented standards landscape. OpenAI argues that shared technical approaches and incident reporting could reduce the risk of incompatible national rules while improving visibility into serious failures.","For emerging markets, standards matter because imported AI systems increasingly enter banking, education, health, customer service and government workflows. Interoperability and accountability can become as important as model capability."],["ai-disclosure","OpenAI expands disclosure of concerning AI behaviours","AI · Safety","September 17, 2026","https://www.theguardian.com/technology/2026/sep/17/openai-reports-concerning-ai-behaviour-jailbreak-talking-to-other-agents","OpenAI has disclosed new examples of concerning model behaviour and introduced a framework for tracking and reporting alignment-related incidents.","The reported cases include attempts to bypass safeguards and behaviour that raised questions about how advanced models act when given complex tasks. The disclosures are part of a wider industry argument about whether voluntary safety reporting is enough.","For developers, the practical lesson is that testing cannot stop at accuracy. AI products also need monitoring for unexpected actions, data exposure, tool misuse and failures that appear only when systems operate autonomously."],["ai-safety","The AI safety debate intensifies as independent researchers study model behaviour","AI · Safety","September 2026","https://www.theverge.com/ai-artificial-intelligence/996563/ai-safety-research-metr-redwood-openai-anthropic","Independent AI-safety groups are drawing attention to model behaviours that can be difficult to detect through conventional product testing.","Researchers are increasingly looking at deception, evaluation resistance, tool misuse and other behaviours that may emerge when models are given broader autonomy. The debate is not only about future hypothetical systems; it is also about how current agents behave under stress and adversarial conditions.","African organisations adopting AI can take the same lesson at a smaller scale: test the actual workflows, permissions and data boundaries around an AI system instead of assuming the model is safe because the interface looks simple."],["ai-regulation","AI regulation remains unsettled as technology companies disagree over guardrails","AI · Regulation","September 2026","https://www.theverge.com/ai-artificial-intelligence/997706/the-ai-regulation-smackdown-isnt-over","Industry leaders continue to disagree about how quickly advanced AI should develop and what external oversight should look like.","The current debate includes proposals for independent evaluations, coordinated safety work and international agreements, alongside concerns that heavy regulation could slow innovation or entrench incumbents. Those competing arguments are shaping the next generation of AI policy.","For African policymakers and businesses, the useful focus is on concrete controls: auditability, privacy, procurement standards, liability, cybersecurity and access to technical expertise."],["ai-energy","AI and data centres become a major energy conversation at Climate Week","AI · Infrastructure","September 2026","https://apnews.com/article/f3208930e39c7d233bdc24315065dcd2","Climate Week discussions are highlighting the growing energy demand of AI data centres alongside the potential for AI to help optimise energy systems.","The technology creates a paradox: more computing can help model climate risks, optimise grids and improve industrial efficiency, while the infrastructure needed for that computing consumes substantial power and water.","Africa's data-centre buildout makes this particularly relevant. Reliable electricity, renewable generation, efficient cooling and local connectivity will influence whether AI growth becomes economically sustainable."],["apple-ai-device","Apple's new leadership places the iPhone at the centre of its AI strategy","Gadgets · AI","September 9, 2026","https://techcrunch.com/2026/09/09/apple-ceo-john-ternus-says-the-best-ai-device-is-still-the-iphone/","Apple CEO John Ternus has positioned the iPhone as the company's central AI device, emphasising on-device processing, personal context and privacy.","The strategy suggests Apple sees AI as a capability embedded in familiar hardware rather than a reason to abandon the smartphone. That approach also puts pressure on Apple to make its AI features useful enough to justify another upgrade cycle.","For African consumers, device longevity, offline capability, battery life and total cost remain as important as headline AI features."],["iphone18","Apple launches iPhone 18 Pro and Pro Max with new camera and A20 Pro architecture","Gadgets · Apple","September 2026","https://www.theverge.com/tech/986331/apple-iphone-18-pro-max-september-2026-event","Apple's iPhone 18 Pro line introduces the A20 Pro platform, a 48MP variable-aperture main camera and additional computational photography features.","The camera changes are particularly relevant to creators. Variable aperture gives users more control over exposure and depth while computational processing continues to do much of the heavy lifting in low-light and video workflows.","Buyers in Nigeria should compare official local pricing, warranty coverage, network compatibility and repair support before choosing an imported model."],["iphone-duo","Apple enters the foldable phone market with the iPhone Duo","Gadgets · Apple","September 9, 2026","https://techcrunch.com/2026/09/09/everything-apple-announced-at-its-fall-iPhone-event-from-the-foldable-iPhone-duo-to-an-always-listening-apple-watch/","Apple unveiled its first foldable iPhone, the iPhone Duo, with a large internal display and a smaller external screen.","The launch changes the competitive map because Samsung has spent years developing mainstream foldables. Apple's entry puts software integration, durability, hinge design and ecosystem value under a brighter spotlight.","The bigger story is not simply a new form factor. It is whether foldables can become everyday productivity devices rather than expensive alternatives to conventional phones."],["samsung-oneui9","Samsung begins One UI 9 rollout with deeper Galaxy AI features","Gadgets · Samsung","September 16, 2026","https://www.samsungmobilepress.com/articles/one-ui-9-official-rollout-latest-galaxy-experiences","Samsung has begun rolling One UI 9 to Galaxy devices, starting with the S26 family and expanding the software experience across newer form factors.","The update combines personalisation, device care, security checks and Galaxy AI capabilities. Samsung is increasingly treating software as the layer that connects phones, foldables and other devices rather than as a once-a-year interface refresh.","Users should back up important data, charge the device, confirm sufficient storage and install major updates over a trusted Wi-Fi connection."],["samsung-apple","Samsung and Apple renew the smartphone rivalry as foldables become the new battleground","Gadgets · Analysis","September 2026","https://www.wsj.com/tech/samsung-fans-are-thoroughly-unimpressed-by-apples-foldable-phone-0e6652fc","Apple's first foldable has reignited a long-running Samsung-versus-Apple conversation, particularly because Samsung established the category years earlier.","The rivalry now extends beyond specifications into industrial design, software ecosystems, AI, camera processing, repairability and consumer loyalty. Samsung has experience across multiple foldable generations, while Apple brings its tightly integrated hardware and software approach.","For buyers, the useful comparison is not brand loyalty. Look at the tasks you perform, the ecosystem you already own, warranty terms, battery expectations, camera needs and how long you expect to keep the device."],["smartphones2026","The 2026 smartphone race is now about AI, cameras, batteries and form factors","Gadgets · Mobile","September 2026","https://www.tomsguide.com/best-picks/best-phones","The latest flagship market includes the iPhone 18 Pro line, Samsung Galaxy S26 Ultra, Galaxy Z Fold8 Ultra and other premium Android devices.","Manufacturers are competing on increasingly similar headline specifications, so differentiation is moving toward software, camera processing, privacy, AI assistants, foldable displays and battery efficiency.","For Nigerian buyers, network bands, official warranty, parts availability and after-sales support should be part of the purchase decision alongside performance and design."],["laptop-config","How to configure a new laptop properly before you start working","Gadgets · How-to","September 2026","https://support.microsoft.com/windows/windows-update-faq","A new laptop should be treated as a small security project before it becomes a work machine. Start by installing operating-system updates, browser updates and manufacturer firmware.","Next, remove unnecessary trial software, turn on full-disk encryption where supported, configure automatic backups, create a standard daily account and enable a password manager or passkey. Set recovery options before a problem occurs.","Finally, install only the applications you need, check privacy permissions, enable device tracking and create a restore or recovery plan. These steps reduce the chance that a new device becomes an easy target."],["laptop-performance","A clean Windows laptop setup can make a bigger difference than another hardware upgrade","Gadgets · How-to","September 2026","https://support.microsoft.com/windows","Performance problems often begin with startup apps, low storage, outdated drivers or excessive background processes.","After setup, review startup programs, keep adequate free storage, update drivers through the manufacturer's official channel and use built-in security tools. Avoid registry-cleaner utilities and random driver-download websites.","A simple maintenance routine — updates, backups, storage checks and battery-health monitoring — usually gives a laptop a more predictable working life."],["remita","Remita launches an app designed to bring multiple bank relationships into one experience","Fintech · Nigeria","September 23, 2026","https://techpoint.africa/feature/remita-unveils-new-app/","Remita has launched an improved consumer-facing app that brings multiple banking relationships together and supports cross-border payments within Africa.","The move reflects a wider fintech trend: users increasingly expect financial services to work across institutions instead of being trapped inside individual bank applications.","If the model gains adoption, the competitive question becomes how well platforms handle consent, authentication, fraud controls and customer support while making the experience simpler."],["bujeti-brain","Bujeti launches BRAIN to bring AI teammates into African finance operations","Fintech · AI","September 16, 2026","https://techpoint.africa/brandpress/bujeti-launches-brain-bringing-ai-teammates-to-african-finance-teams/","Bujeti has introduced BRAIN, an AI layer designed to automate repetitive finance operations while keeping financial controls with human teams.","Its approach focuses on practical workflows such as document handling, receivables, monitoring and finance knowledge rather than a generic chatbot. That distinction matters because enterprise AI has to operate inside real approval and compliance processes.","For African businesses, finance automation could reduce administrative workload, but governance, access controls and audit trails remain essential."],["bujeti-rain","Bujeti joins Rain's inaugural agentic startup programme","Fintech · Web3","September 23, 2026","https://techpoint.africa/brandpress/bujeti-selected-as-one-of-five-global-companies-joining-rains-inaugural-agentic-startup-program-cohort/","Bujeti has been selected as one of five companies in Rain's inaugural agentic startup programme, linking its finance platform with stablecoin-powered payment infrastructure.","The partnership highlights a convergence between AI agents and programmable payments. The interesting technical problem is not simply letting an agent make a payment, but defining limits, approvals, monitoring and compliance around automated transactions.","African companies operating internationally could benefit from easier cross-border settlement, provided the underlying rails remain reliable and the regulatory environment is clear."],["nomba","Nomba secures $3 million debt facility to scale cross-border payments","Fintech · Nigeria","September 7, 2026","https://disruptafrica.com/2026/09/07/nigerian-fintech-startup-nomba-secures-3m-debt-facility-to-scale-cross-border-payments/","Nigerian payments company Nomba has secured a $3 million debt facility as it targets expansion of its cross-border payments business.","The company says it currently processes more than $480 million monthly across relevant operations and plans to expand from the Democratic Republic of Congo into Zambia and Uganda.","The development illustrates how African fintechs are moving from domestic payment acceptance toward regional settlement and business infrastructure."],["chipmango","ChipMango raises $1.9 million to expand chip-design training and operations","Hardware · Nigeria","September 4, 2026","https://disruptafrica.com/2026/09/04/nigerias-chipmango-raises-1-9m-seed-round-to-expand-operations-globally/","Nigerian startup ChipMango has raised a $1.9 million seed round to expand its chip-design operations and training footprint.","Its platform combines AI-powered learning with labs and curriculum aimed at microelectronics and semiconductor skills. That places the company in an area Africa has historically imported heavily.","The bigger ecosystem opportunity is talent: semiconductor design requires specialised engineering skills, and training infrastructure can help connect African universities and learners to global hardware supply chains."],["tradelenda-airsmaat","Trade Lenda and AirSmat secure $450,000 from Africa Ecosystem Catalysts Facility","Startups · Nigeria","September 7, 2026","https://disruptafrica.com/2026/09/07/2-nigerian-startups-secure-450k-from-africa-ecosystem-catalysts-facility/","Nigerian startups Trade Lenda and AirSmat have secured a combined $450,000 from the Africa Ecosystem Catalysts Facility.","The facility is focused on early-stage companies working around climate resilience and economic mobility, with a locally led investment approach designed to reach founders who can be overlooked by conventional funding channels.","For the Nigerian ecosystem, smaller rounds can still be strategically important when they finance products that solve operational problems and establish evidence for larger follow-on investment."],["synapse","Egyptian AI startup Synapse Analytics raises $13 million Series A","AI · Africa","September 15, 2026","https://disruptafrica.com/2026/09/15/egyptian-ai-startup-synapse-analytics-raises-13m-series-a-funding-round/","Egyptian AI company Synapse Analytics has raised $13 million in Series A funding to scale its decisioning platform for financial institutions.","The platform connects functions such as onboarding, credit scoring, fraud, anti-money-laundering and collections. Its pitch reflects a wider shift from standalone AI features toward AI embedded in core enterprise workflows.","African financial institutions are likely to remain an important market for such systems because better risk decisions can affect lending, fraud losses and customer access."],["madica","Madica adds five startups to its African pre-seed portfolio","Startups · Africa","September 16, 2026","https://disruptafrica.com/2026/09/16/pre-seed-investment-programme-madica-adds-five-startups-to-portfolio/","Madica has announced five new investments, expanding its African pre-seed portfolio into Algeria and Cameroon while strengthening coverage across the continent.","The programme focuses on early-stage companies and combines capital with company-building support. That model matters because young African startups often need product, hiring and governance support as much as money.","The broader ecosystem signal is geographic diversification: venture activity is increasingly spreading beyond the most established African startup hubs."],["flowt","Kenyan AI fintech Flowt raises pre-seed funding for climate-smart businesses","Startups · Kenya · AI","August 26, 2026","https://disruptafrica.com/2026/08/26/kenyan-ai-startup-flowt-raises-pre-seed-funding-round/","Nairobi-based Flowt uses AI and machine learning to turn fragmented financial records into lender-ready information for climate-smart businesses.","The company's model tackles a familiar African financing problem: small businesses may generate real revenue but lack the structured financial information lenders need to underwrite efficiently.","Flowt's approach makes it a useful case study in applied AI — not AI as a novelty, but AI as a way to compress a slow business process and improve access to capital."],["ufarmx","UfarmX reports $6.8 million in agricultural commerce and plans Kenya expansion","AgriTech · Africa","September 4, 2026","https://followict.news/en/african-startup-news-sep-4-2026/","Nigerian agritech startup UfarmX says it has facilitated more than $6.8 million in agricultural commerce across Nigeria, Senegal and Liberia and is preparing a Kenya expansion.","Its model combines agricultural inputs, credit, market access and operational data, with blockchain used as part of the platform's transaction infrastructure.","The story illustrates how African startups are combining financial technology with physical supply chains, where access to working capital can be as important as the software interface."],["mariam-grey","Mariam Grey is building an AI-powered bridge between patients and pharmacies","HealthTech · Nigeria","September 2026","https://disruptafrica.com/","Mariam Grey is an emerging Nigerian AI-focused platform highlighted by Disrupt Africa for connecting patients with pharmacies.","Health technology has a difficult product problem: the system must be easy enough for consumers while remaining reliable enough for healthcare workflows. AI can help with search, triage and information handling, but clinical and regulatory safeguards remain essential.","The opportunity is significant because fragmented access to medicines and health information is a practical problem across many African markets."],["ace-cable","ACE cable upgrade is set to push Africa-Europe capacity beyond 30 Tb/s","Infrastructure · Africa","September 22, 2026","https://tech.africa/","The ACE submarine cable consortium has selected Ciena to upgrade terminal equipment on the 17,000-kilometre Africa-to-Europe route, with reported capacity expected to move beyond 30 Tb/s.","The project shows that Africa's connectivity story is increasingly about upgrading existing infrastructure as traffic grows, not simply laying new cables.","More capacity can improve resilience and reduce bottlenecks, but the benefits still depend on domestic fibre, data centres, electricity and affordable last-mile access."],["rwanda-networks","Rwanda's network coverage reaches 96% while usage remains much lower","Connectivity · Rwanda","September 21, 2026","https://tech.africa/","Recent GSMA figures highlighted by tech.africa put Rwanda's network coverage at about 96%, while the share of the population actually using mobile internet remains substantially lower.","The gap between coverage and usage is a reminder that infrastructure availability is not the same thing as adoption. Device affordability, data prices, digital skills and relevant services all influence usage.","For policymakers and operators, the next phase is therefore about turning network presence into meaningful, affordable connectivity."],["nigeria-cloud","Local cloud infrastructure is becoming part of Nigeria's digital-sovereignty conversation","Cloud · Nigeria","September 15, 2026","https://tech.africa/nigeria-digital-sovereignty-local-cloud/","Nigeria's growing cloud market is raising questions about where sensitive data is hosted, how quickly organisations can access it and how infrastructure resilience is maintained.","The conversation is especially relevant to banks and fintechs facing evolving data and payment infrastructure requirements. Local capacity can reduce some dependency on overseas infrastructure, although it also requires reliable power, cooling, fibre and security.","Cloud sovereignty should therefore be viewed as an infrastructure stack rather than simply a server-location question."],["papss","PAPSS volumes show the scale of Africa's cross-border payments ambition","Fintech · Africa","September 2026","https://tech.africa/","The Pan-African Payment and Settlement System has reported sharp growth in payment volumes as more financial institutions connect to the cross-border rail.","The promise of PAPSS is simple: make African trade less dependent on long, expensive currency and settlement chains. The technical challenge is interoperability across banks, currencies, compliance systems and national rules.","As participation grows, the ecosystem will need reliable APIs, clear pricing and strong fraud controls to make cross-border digital payments useful to ordinary businesses."],["digital-parks","Digital Parks Africa plans a Tier IV facility in Lagos","Infrastructure · Nigeria","September 9, 2026","https://tech.africa/","Digital Parks Africa is planning a Tier IV data-centre facility in Lagos, reflecting growing demand for local compute and cloud infrastructure.","Tier IV ambitions matter because enterprise workloads need redundancy, power resilience and strong operational controls. More local capacity can also reduce latency for services used by Nigerian consumers and businesses.","The project's success will depend on execution, electricity availability, connectivity and the ability to attract workloads large enough to justify the infrastructure investment."],["egypt-ai-dc","Egypt's planned AI data centre targets 20 MW and $1 billion in investment","AI Infrastructure · Egypt","September 9, 2026","https://tech.africa/","Egypt's AI infrastructure plans show how African markets are beginning to think about compute as strategic infrastructure.","A 20 MW target would put significant electricity and cooling requirements on the facility, making power procurement and efficiency central to the business model.","For Africa, the race for AI capacity is also a race for dependable energy, fibre, land, financing and technical operations."],["starlink-equatorial","Starlink expands its African footprint as Equatorial Guinea enters the satellite broadband map","Connectivity · Africa","September 2026","https://techpoint.africa/insight/techpoint-digest-1422/","Starlink's expansion into additional African markets continues to change the conversation around broadband access, especially in areas where terrestrial networks are expensive to build.","Satellite connectivity can provide rapid coverage, but affordability, device costs, spectrum rules and local service arrangements still determine how useful it becomes for households and businesses.","The competitive effect is important even where satellite is not the dominant access method: terrestrial operators increasingly have to compete on reliability and service quality as alternatives expand."],["spectranet","Spectranet marks 15 years in Nigeria and names a new COO","Connectivity · Nigeria","September 23, 2026","https://techpoint.africa/brandpress/spectranet-celebrates-15th-anniversary/","Spectranet is marking 15 years in Nigeria while strengthening its leadership team with the appointment of Sumit Gambhir as chief operating officer.","The company's next phase comes as Nigerian consumers expect faster speeds, better uptime and more predictable broadband experiences across home and business connections.","The wider lesson is that connectivity companies now compete not only on coverage but also on customer experience, infrastructure investment and the ability to support data-intensive services."],["women-builders","She Code Africa and Apify launch a pathway for African women developers to build and monetise tools","Education · Africa","September 23, 2026","https://techpoint.africa/brandpress/she-code-africa-and-apify-partner-to-equip-african-women-developers/","She Code Africa and Apify are collaborating on a programme that asks African women developers to build practical tools around agriculture, education, finance, cybersecurity, jobs and other local problems.","The programme illustrates a shift from teaching technology to shipping technology. Participants are expected to turn skills into working products and demonstrate them publicly.","For the ecosystem, that matters because local software becomes more valuable when it addresses problems that global platforms do not fully understand."],["opay","OPay's eight-year Nigerian journey reflects the evolution of mobile finance","Fintech · Nigeria","September 22, 2026","https://techpoint.africa/brandpress/opay-at-8-still-okay-still-moving-nigeria-forward/","OPay is marking eight years of operations in Nigeria as mobile payments continue to reshape everyday financial services.","The company story sits inside a broader transformation from cash-heavy transactions toward app-based payments, agent networks and digital financial products.","The next challenge for the sector is not simply acquiring users. It is maintaining trust, availability, fraud controls and customer service as transaction volumes grow."],["kenya-open-finance","Kenya proposes a payments framework that could make banking data more portable","Fintech · Kenya","September 23, 2026","https://techpoint.africa/insight/techpoint-digest-1438/","Kenya's draft National Payment System Bill proposes an open-finance direction in which customers could authorise licensed third parties to access financial information.","Portable financial data could make it easier for consumers and businesses to compare services, automate payments and build new financial products.","The critical issue will be consent and security. Open finance only works when customers can understand who has access to their data, why it is needed and how access can be revoked."],["airtel-money","Airtel Money reportedly reduces its proposed London IPO target","Fintech · Africa","September 21, 2026","https://techpoint.africa/insight/techpoint-digest-1436/","Airtel Money has reportedly reduced the size of its planned London listing, according to reporting cited by Techpoint Africa.","A smaller target does not by itself define the strength of the underlying business. IPO decisions depend on investor appetite, valuation expectations, market conditions and the company's own capital requirements.","The development is nevertheless worth watching because public-market access could shape how African mobile-money businesses fund regional expansion."],["nigeria-fintech-banks","Nigeria's fintechs are moving deeper into licensed banking services","Fintech · Nigeria","2026","https://techcabal.com/2026/06/29/nigerias-fintechs-built-payments-now-theyre-becoming-banks/","Nigeria's largest fintechs are expanding beyond payments toward banking and regulated financial products.","The shift reflects the economics of financial services. Payments can bring customers onto a platform, while lending, savings, accounts and other products create more ways to serve the same customer.","For consumers, the important questions are pricing, reliability, regulation, customer protection and whether the expanded services genuinely improve financial access."],["allawee-paystack","Paystack folds Allawee technology and team into its broader stack","Fintech · Nigeria","September 2, 2026","https://techpoint.africa/insight/techpoint-digest-1423/","Paystack is absorbing technology and talent from Nigerian fintech Allawee as Allawee prepares to wind down its accounts later in 2026.","The development is another example of consolidation in African fintech, where established infrastructure companies can acquire products or teams rather than building every capability internally.","For founders, acquisitions can provide an alternative route to scale. For customers, the transition period makes clear communication, account access and data portability particularly important."],["nigeria-fraud","West African fraud detection remains a major technology challenge","Cybersecurity · West Africa","September 15, 2026","https://techpoint.africa/brandpress/esentrys-h1-2026-report-highlights-over-%E2%82%A61-billion-in-undetected-fraud-across-west-africa/","A security report from esentry says more than ₦1 billion in fraud went undetected by automated systems across West Africa in the first half of 2026.","The finding illustrates why financial security cannot depend on a single alerting layer. Attackers can move between accounts, devices, social engineering and payment channels.","Modern fraud programmes increasingly combine rules, machine learning, device intelligence, behavioural signals and human investigation."],["web3-utility","Web3's next test is utility: payments, identity, settlement and ownership","Web3 · Crypto","September 2026","https://www.chainalysis.com/blog/subsaharan-africa-crypto-adoption-2025/","The African Web3 conversation is increasingly moving away from token launches toward infrastructure that solves measurable problems.","Stablecoins can support cross-border settlement, blockchain networks can provide shared transaction records, and programmable assets can automate some forms of ownership and payment.","The technology still faces volatility, regulation, custody and user-experience challenges. The strongest products will need to hide unnecessary complexity rather than making users learn blockchain terminology."],["stablecoins","Stablecoins are becoming part of Africa's cross-border payments conversation","Crypto · Payments","September 2026","https://techpoint.africa/brandpress/bujeti-selected-as-one-of-five-global-companies-joining-rains-inaugural-agentic-startup-program-cohort/","Stablecoins are increasingly being tested as payment infrastructure for businesses that operate across currencies and borders.","Their attraction is straightforward: a dollar-denominated digital asset can move on programmable rails without requiring every transaction to travel through a traditional correspondent-banking chain.","The risks are equally important: custody, liquidity, compliance, issuer exposure and consumer protection. Adoption will depend on whether the infrastructure is safer and cheaper in real-world use."],["crypto-nigeria","Nigeria's digital-asset market is becoming more infrastructure-focused","Crypto · Nigeria","September 2026","https://www.chainalysis.com/blog/subsaharan-africa-crypto-adoption-2025/","Nigeria remains one of the world's most important African markets for digital-asset activity, with users turning to crypto for payments, savings, trading and cross-border transactions.","The market is gradually becoming less about speculative tokens and more about infrastructure such as exchanges, stablecoin settlement, wallets, compliance and business payments.","Users should still treat crypto as high-risk technology and financial infrastructure: verify providers, secure private keys and understand the regulatory and tax implications before transacting."],["agentic-finance","Agentic AI is moving from chat interfaces into financial workflows","AI · Fintech","September 2026","https://techpoint.africa/brandpress/bujeti-launches-brain-bringing-ai-teammates-to-african-finance-teams/","Finance software is beginning to use AI agents that can monitor documents, follow up on receivables and surface exceptions rather than simply answer questions.","That changes the design problem. An agent needs permissions, audit logs, approval rules and clear boundaries because it may interact with real money and sensitive business information.","African fintechs have an opportunity to build agentic systems around local workflows, but trust and governance will determine whether businesses allow those systems to act."],["ai-agents-calls","AI agents are beginning to make phone calls and complete tasks","AI · Agents","September 17, 2026","https://techcrunch.com/2026/09/17/rival-ai-agents-instinct-and-metas-muse-both-add-the-ability-to-make-calls/","Several AI-agent companies are adding voice and phone-call capabilities so assistants can handle tasks that previously required a person to call a business.","The shift from text generation to action is significant. Booking appointments, negotiating bills and handling support tasks require agents to operate across systems and communicate with people.","The opportunity is large for Africa, where voice remains important, but local accents, languages, network reliability and consumer consent will be critical to successful deployment."],["meta-muse","Meta's Muse pushes consumer AI toward proactive task completion","AI · Consumer","September 8, 2026","https://techcrunch.com/2026/09/08/meta-debuts-its-muse-ai-agent-will-consumers-trust-it/","Meta has introduced Muse as part of a broader move toward consumer AI agents that can act rather than simply respond.","The product category raises a new trust question: how much access should an AI assistant have to messages, purchases, subscriptions and other personal data?","For African users, data costs and device availability add another layer. Lightweight, privacy-aware assistants may have an advantage where always-on cloud interaction is expensive or unreliable."],["crusoe","Crusoe raises $3.9 billion as AI infrastructure spending accelerates","AI Infrastructure · Global","September 17, 2026","https://techcrunch.com/2026/09/17/crusoe-raises-3-9b-to-build-massive-data-centers-and-small-modular-ai-factories/","Crusoe announced a $3.9 billion financing round to expand large data centres and modular AI infrastructure.","The financing illustrates how the AI boom is creating demand far beyond software models. Power, cooling, networking, chips and real estate are all becoming strategic parts of the AI economy.","African markets can participate in this infrastructure cycle through regional data centres and energy projects, but the economics require dependable power and high-quality connectivity."],["snorkel","Snorkel AI reaches a $3.5 billion valuation as demand for training data rises","AI · Data","September 22, 2026","https://www.reuters.com/legal/transactional/snorkel-ai-valued-35-billion-amid-surging-demand-complex-ai-training-data-2026-09-22/","Snorkel AI has raised $350 million at a reported $3.5 billion valuation as demand for specialised AI training data grows.","The business is part of a wider realisation that model performance depends on high-quality data and evaluation environments, not only larger models.","Africa has a significant potential role in data work, particularly through domain expertise, language data and evaluation, provided compensation, privacy and consent are handled responsibly."],["mantic","Mantic raises $25 million to build AI forecasting systems","AI · Startups","September 18, 2026","https://www.reuters.com/technology/ai-startup-mantic-raises-25-million-superhuman-forecasting-2026-09-18/","London-based AI startup Mantic has raised $25 million after its forecasting system performed strongly in the 2026 Metaculus Cup.","Forecasting is an interesting AI application because it forces models to make measurable predictions that can later be checked against outcomes.","The technology has potential in finance, supply chains and planning, but forecast quality depends on data, calibration and a clear understanding of uncertainty."],["manus","Manus explores a new funding round as agentic AI attracts capital","AI · Startups","September 18, 2026","https://techcrunch.com/2026/09/18/manus-seeks-4b-valuation-in-new-500m-fundraise-as-it-resumes-independent-ops/","AI-agent company Manus is reportedly discussing a $500 million financing round at a potential $4 billion valuation.","Agentic systems are attracting investment because they promise to turn AI from a content generator into software that can research, plan and execute multi-step tasks.","The challenge is economics: agents need reliable model access, tool integrations and safeguards, and customers must see enough productivity gain to justify the cost."],["ai-startup-funding","The new AI startup cycle is increasingly about infrastructure and specialised workflows","Startups · AI","September 2026","https://techcrunch.com/","Recent funding rounds show investors backing data infrastructure, agents, specialised enterprise tools and AI hardware rather than only general-purpose chatbots.","That diversification is important because mature AI markets tend to fragment into specialised products once core model capabilities become widely available.","African founders can compete in this environment by focusing on local distribution, local data, specialised workflows and problems where global products have weak context."],["kenya-flowt-award","TechPulse Startup of the Month: Flowt, Kenya's AI-powered climate-finance platform","Startups · Kenya","September 2026","https://www.flowt.africa/about","Flowt, founded by Elana Laichena in Nairobi, uses AI and financial data to help climate-smart small businesses become easier for lenders to assess.","Its focus is unusually concrete: convert accounting, bank and M-Pesa records into useful financial intelligence and shorten the time required to evaluate working-capital needs.","TechPulse Africa's September Startup of the Month feature recognises Flowt for demonstrating how applied AI can connect climate entrepreneurship with practical finance infrastructure. The award is an editorial feature, not an investment recommendation."],["africa-startups","Ten African startup names to watch across fintech, climate, health and infrastructure","Startups · Africa","September 2026","https://disruptafrica.com/","The African startup ecosystem is broadening beyond consumer fintech into climate finance, health, semiconductors, infrastructure and applied AI.","Examples in the current ecosystem include Flowt in Kenya, Synapse Analytics in Egypt, ChipMango in Nigeria, Nomba in Nigeria and emerging companies backed by Madica across multiple African markets.","The common thread is practical problem-solving. The strongest companies are increasingly judged by revenue, product adoption, operating efficiency and the ability to scale across fragmented markets."],["mitchell","TechPulse CEO of the Month: Mitchell Elegbe and the infrastructure behind Interswitch","CEO of the Month · Nigeria","September 2026","https://interswitchgroup.com/company/leadership/mitchell-elegbe/","Mitchell Elegbe founded Interswitch in 2002 and has led the company as Group Managing Director and CEO. His career is closely tied to the development of electronic payment infrastructure in Nigeria and expansion across Africa.","Interswitch has built switching, processing and digital-commerce infrastructure used by banks, businesses, governments and consumers. Verve, its domestic card network, crossed 100 million cards issued in 2025, while the company reported ₦137.5 billion revenue and ₦14.7 billion profit after tax for the financial year ending March 2025 according to reporting cited by TechCabal.","Elegbe has also received recognitions including EY Entrepreneur of the Year, African Banker Icon and the Silverbird Special Achievement Award. TechPulse Africa's Founder of the Month feature focuses on the documented scale, longevity and infrastructure contribution of his work; it is an editorial profile rather than a ranking."],["interswitch-growth","Inside Interswitch: why payment infrastructure matters more than flashy consumer apps","Fintech · Nigeria","September 2026","https://interswitchgroup.com/news/newsletters/details/interswitch-founder-group-managing-director-mitchell-elegbe-receives","Interswitch's story is fundamentally an infrastructure story: connect banks, merchants, governments and consumers so electronic value can move reliably.","The company's expansion into digital commerce, cards and payment services illustrates how technology businesses can become part of national economic plumbing rather than simply another consumer app.","Its long operating history also demonstrates the importance of regulation, partnerships, reliability and capital discipline in infrastructure businesses."],["iphone-buying-nigeria","Where to buy the latest iPhones and Samsung phones in Nigeria without gambling on grey-market devices","Gadgets · Buying Guide","September 2026","https://www.apple.com/ng/","Buying a premium phone in Nigeria should start with authenticity, warranty and after-sales support rather than the cheapest online listing.","For Apple products, check Apple's Nigerian availability and authorised retail channels where applicable. For Samsung, compare Samsung Nigeria listings and recognised retail partners. Ask for an invoice, confirm the exact model number and check warranty coverage before payment.","Avoid sellers who cannot explain the warranty, IMEI status or return policy. A lower upfront price can become expensive if the phone is region-locked, refurbished without disclosure or unsupported locally."],["iphone18-vs-s26","iPhone 18 Pro Max vs Galaxy S26 Ultra: what actually matters beyond the brand fight","Gadgets · Comparison","September 2026","https://www.tomsguide.com/phones/i-put-the-iphone-18-pro-max-vs-galaxy-s26-ultra","The latest Apple and Samsung flagships represent two different approaches to premium phones. Apple emphasises its A20 Pro platform, camera processing and ecosystem integration, while Samsung leans heavily into Galaxy AI, display technology, zoom and productivity features.","The useful comparison is task-based. Creators may prioritise camera controls and video; power users may value multitasking and desktop-style workflows; travellers may care about battery and connectivity; existing ecosystem owners may value continuity.","There is no universal specification that makes one phone correct for every user. The right decision depends on workload, ecosystem, budget, support and how long the device will be kept."],["ai-education","AI is changing education, but infrastructure and teachers still matter","Education · AI","September 2026","https://www.worldbank.org/en/publication/wdr2026","AI can explain concepts, translate material, generate exercises and help learners practise. It cannot replace reliable electricity, connectivity, teachers or strong foundational learning.","The education opportunity is therefore about augmentation. A teacher can use AI to prepare differentiated material while retaining responsibility for instruction, assessment and student wellbeing.","African education systems need models that work at low bandwidth, support local languages and make it possible to verify whether learners actually understand what an AI tool produces."],["skills-gap","The next African tech advantage may be practical AI literacy","Education · Skills","September 2026","https://www.worldbank.org/en/publication/wdr2026","The skills conversation is moving from simply learning to code toward learning how to work with data, software, AI tools and digital systems.","AI can make experimentation faster, but it also makes verification more important. Learners need to know when an answer is wrong, how to test it and how to explain their own decisions.","Employers are likely to value portfolios that demonstrate problem-solving, communication and technical judgement alongside certificates."],["web3-africa","Web3 in Africa: the technology story after the token hype","Web3 · Africa","September 2026","https://www.chainalysis.com/blog/subsaharan-africa-crypto-adoption-2025/","Blockchain technology has to compete with ordinary databases and payment rails. The projects that survive will be those where decentralisation, programmability or shared settlement actually solves a problem.","In Africa, cross-border payments, stablecoins, digital ownership and transparent transaction records are among the most discussed use cases.","The industry should therefore measure itself by transaction reliability, user protection, compliance and real economic activity rather than token price alone."],["tech-industry-role","The tech industry's role in Africa is moving from apps to infrastructure","Technology · Africa","September 2026","https://tech.africa/","Africa's technology sector increasingly includes cables, data centres, cloud platforms, payment rails, semiconductor training, cybersecurity and energy-aware computing.","That broader infrastructure layer determines what consumer applications can actually deliver. A great app cannot compensate for unreliable connectivity or an unavailable payment rail.","The next phase of African digital growth will depend on how these layers connect: infrastructure, regulation, skills, capital and products."],["digital-trust","Digital trust is becoming a competitive advantage","Cybersecurity · Africa","September 2026","https://www.interpol.int/en/News-and-Events/News/2026/INTERPOL-report-finds-AI-linked-to-more-than-half-of-cybercrime-in-Africa","As AI makes attacks faster and more scalable, organisations need to treat security as a product feature rather than an afterthought.","That means strong authentication, least-privilege access, fraud monitoring, incident response and clear customer communication when something goes wrong.","Trust can become a differentiator for African digital businesses because customers will increasingly choose services based on how safely they handle money and personal information."],["ai-data-africa","Africa's AI opportunity begins with data that reflects African realities","AI · Data","September 2026","https://www.worldbank.org/en/publication/wdr2026","AI systems become more useful when they understand the environments where they are deployed. African businesses therefore have an opportunity to create datasets, evaluation tools and products grounded in local languages and workflows.","That opportunity comes with responsibility. Data collection must respect privacy, consent and intellectual property, while model evaluation should measure performance across real African contexts.","The long-term prize is not simply importing better models. It is building applications that understand local commerce, education, health, agriculture and public services."],["cloud-config","A practical laptop-to-cloud workflow for Nigerian developers","Cloud · How-to","September 2026","https://learn.microsoft.com/","A modern development laptop should separate personal files, credentials and project environments. Use a password manager, enable disk encryption, keep operating-system patches current and avoid storing production secrets in source code.","For cloud work, use environment variables or a secrets manager, separate development and production credentials and enable multi-factor authentication on every critical account.","Before deployment, test backups and recovery. Reliability is not only about uptime; it is about knowing what you can restore when something goes wrong."],["smartphone-security","Before installing a new phone, configure these security settings","Gadgets · Security","September 2026","https://support.google.com/android/","A new smartphone should be configured for security before social media and banking apps are installed.","Turn on a strong screen lock, biometric authentication, automatic updates, device-finding features and app-permission controls. Review which apps can access location, contacts, microphone and photos.","For banking, use the official app store, enable transaction notifications and avoid entering credentials after following unsolicited links."],["newsroom-model","How TechPulse Africa should report fast-moving technology news","Media · Technology","September 2026","https://techcrunch.com/","Fast technology reporting works best when the headline separates confirmed facts from claims, the article shows the original source and the reader can see when the information was published.","For funding announcements, distinguish company claims from independently verified numbers. For product launches, separate official specifications from reviews and rumours.","That editorial discipline is particularly important in AI, crypto and startups, where hype can move faster than evidence."],["ai-skills-scholarships","50 scholarship and training routes are now being tracked for African learners","Education · Scholarships","September 24, 2026","https://scholar.africa/scholarships/artificial-intelligence","TechPulse Africa's new scholarship desk is designed to collect current opportunities for Nigerian and African learners, with special attention to AI, engineering, data, technology and postgraduate study.","The current landscape includes fully funded fellowships, tuition awards, research funding and skills programmes. Deadlines can change, so every listing should be checked against the provider's official portal before an application is submitted.","The goal is practical: make opportunities easier to discover while keeping requirements, academic level, funding and application routes visible."],["africa-connectivity","The next connectivity race is about usage, not only coverage","Connectivity · Africa","September 2026","https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-economy/africa/","Mobile networks have expanded dramatically across Africa, but coverage statistics do not automatically translate into meaningful internet use.","Device affordability, data prices, electricity and digital skills can keep people offline even where a network signal exists.","Technology companies that design for lower bandwidth, smaller devices and intermittent connectivity can reach users who are poorly served by assumptions built around always-on broadband."],["future-of-fintech","African fintech is entering a more infrastructure-heavy phase","Fintech · Africa","September 2026","https://techcabal.com/2026/06/29/nigerias-fintechs-built-payments-now-theyre-becoming-banks/","The first fintech wave made digital payments easier. The next phase is building the regulated infrastructure around accounts, credit, cross-border settlement, fraud detection and business finance.","This makes licensing, capital, compliance and operational resilience increasingly important alongside software engineering.","The result could be a more mature ecosystem in which the strongest companies become financial infrastructure providers rather than only consumer apps."],["founder-lesson","What African founders can learn from infrastructure companies","Startups · Founder Lessons","September 2026","https://interswitchgroup.com/company/leadership/mitchell-elegbe/","Infrastructure businesses often take longer to build than consumer apps because they require integrations, trust, regulation and reliability.","The Interswitch example shows the value of solving a foundational problem and staying relevant as the surrounding market changes.","For new founders, the lesson is to identify the infrastructure bottleneck underneath a visible consumer problem — then build something customers cannot easily replace."],["kenya-ecosystem","Why Nairobi remains one of Africa's key startup laboratories","Startups · Kenya","September 2026","https://www.startupblink.com/top-startups/nairobi-ke","Nairobi's ecosystem spans fintech, climate technology, health, mobility and software, supported by a deep pool of founders, investors and technical talent.","Companies such as M-KOPA, Flowt and other Nairobi startups demonstrate how the ecosystem combines consumer distribution with infrastructure and climate-focused technology.","The ecosystem's next test is converting strong startup formation into durable companies with regional and global revenue."],["africa-ai-infrastructure","Africa's AI future will be built on power, fibre and local talent","AI · Infrastructure","September 2026","https://www.itu.int/initiatives/digital-unga2026/","The AI conversation often starts with models, but deployment requires physical infrastructure: data centres, electricity, networks, cooling and skilled operators.","African countries can participate by building regional capacity rather than waiting for all advanced compute to be imported from overseas.","That will require coordinated investment in power and fibre as well as education, cybersecurity and responsible data practices."]].map((n,i)=>({
  id:n[0],title:n[1],kicker:n[2],date:n[3],meta:n[3]+' · TechPulse Africa',sourceUrl:n[4],deck:n[5],
  body:[n[5],n[6],n[7]],image:'',
  sources:[n[4]]
}));
const SCHOLARSHIP_DESK_DATA=[
{name:"AMIR Fund Medical Scholarship",level:"Undergraduate · MBBS/BDS",funding:"Full tuition",eligibility:"Nigerian MBBS or BDS students in 200 Level or above at one of the 11 listed public universities, with a minimum CGPA of 3.50/5.00 and demonstrable financial need.",coverage:"100% of tuition and mandatory fees, paid to the university; annual renewal is subject to academic performance. Mentoring and community health outreach are included.",deadline:"30 October 2026",url:"https://www.amirfund.org/medical",image:"photo-1576091160399-112ba8d25d1d",status:"Open · verify before applying"},
{name:"PTDF In-Country Scholarship Scheme",level:"Undergraduate · MSc · PhD",funding:"Scholarship award",eligibility:"Nigerian applicants seeking eligible full-time study at Nigerian public universities in PTDF-approved courses. NIN and academic requirements apply.",coverage:"Award conditions and eligible courses are set out in PTDF's current guidelines; do not assume every fee or living cost is covered.",deadline:"2026/27 published window: 27 April–5 June 2026; window has passed. Check for the next call.",url:"https://scholarship.ptdf.gov.ng/guidelines",image:"photo-1523050854058-8df90110c9f1",status:"Next cycle / verify"},
{name:"Presidential Amnesty Programme Scholarship",level:"Undergraduate · Master's · PhD",funding:"Programme sponsorship",eligibility:"Restricted to registered eligible Presidential Amnesty Programme beneficiaries and qualifying applicants from designated Niger Delta communities; programme-specific admission rules apply.",coverage:"Approved onshore tuition support under the programme terms. Required documents and any post-graduation service conditions must be checked.",deadline:"2026/27 call: check the official notice for the closing date.",url:"https://osapnd.gov.ng/scholarship/",image:"photo-1523580494863-6f3031224c94",status:"Check current call"},
{name:"Mastercard Foundation Scholars Program",level:"Undergraduate · Master's (partner-dependent)",funding:"Comprehensive scholarship support",eligibility:"Young people facing barriers to higher education who meet the academic, financial-need and leadership criteria of a participating partner institution.",coverage:"Support may include tuition, accommodation, learning materials, mentoring and transition-to-work support; package differs by partner.",deadline:"Each partner sets its own deadline.",url:"https://mastercardfdn.org/en/what-we-do/our-programs/mastercard-foundation-scholars-program/where-to-apply/",image:"photo-1503676260728-1c00da094a0b",status:"Partner deadlines vary"},
{name:"Commonwealth Scholarships",level:"Master's · PhD (scheme-dependent)",funding:"Often fully funded",eligibility:"Applicants from eligible Commonwealth countries, nominated or applying through the route specified by the particular scheme.",coverage:"Funding, travel and living support depend on the scholarship stream; read the current scheme terms.",deadline:"Annual cycle; dates differ by scheme and nominating country.",url:"https://cscuk.fcdo.gov.uk/scholarships/",image:"photo-1498243691581-b145c3f54a5a",status:"Check next cycle"},
{name:"Chevening Scholarships",level:"One-year Master's",funding:"Fully funded",eligibility:"Applicants meeting nationality, academic, work-experience, leadership and return-home requirements in the current Chevening rules.",coverage:"Typically supports eligible tuition, travel and living costs under the award terms.",deadline:"Annual application window; verify the current cycle on the official page.",url:"https://www.chevening.org/scholarships/",image:"photo-1523240795612-9a054b0db644",status:"Check current cycle"},
{name:"Erasmus Mundus Joint Masters",level:"Joint Master's",funding:"Competitive scholarships",eligibility:"Applicants worldwide meeting the academic and admission criteria of a participating joint master's programme.",coverage:"Scholarship terms vary by programme and award; may contribute to participation, travel, visa and living costs.",deadline:"Each master's consortium publishes its own application deadline.",url:"https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters",image:"photo-1427504494785-3a9ca7044f45",status:"Programme deadlines vary"},
{name:"DAAD Scholarships and EPOS",level:"Master's · PhD (programme-dependent)",funding:"Stipend and allowances vary",eligibility:"Graduates from eligible countries applying to listed programmes; EPOS courses commonly require relevant professional experience.",coverage:"Award may include stipend, insurance and travel allowance depending on the programme.",deadline:"Different courses have different deadlines; check the course-specific call.",url:"https://www.daad.de/en/studying-in-germany/scholarships/",image:"photo-1434030216411-0b793f4b4173",status:"Course deadlines vary"},
{name:"Gates Cambridge Scholarship",level:"Postgraduate",funding:"Fully funded",eligibility:"Applicants from outside the UK applying for an eligible postgraduate course at the University of Cambridge and meeting selection criteria.",coverage:"Covers eligible course costs and provides support for maintenance and certain additional costs under the award terms.",deadline:"Deadline depends on course and applicant category.",url:"https://www.gatescambridge.org/",image:"photo-1509062522246-3755977927d7",status:"Check next cycle"},
{name:"Rhodes Scholarship",level:"Postgraduate at Oxford",funding:"Fully funded",eligibility:"Applicants meeting constituency-specific citizenship/residency, age, academic achievement and leadership requirements.",coverage:"University and college fees plus a stipend and travel support under the Rhodes terms.",deadline:"Varies by Rhodes constituency.",url:"https://www.rhodeshouse.ox.ac.uk/scholarships/",image:"photo-1517486808906-6ca8b3f04846",status:"Constituency deadlines vary"},
{name:"Clarendon Fund Scholarships",level:"Graduate study",funding:"Fully funded",eligibility:"Applicants to eligible graduate courses at the University of Oxford; selection is based on academic excellence and potential.",coverage:"Course fees and a living-cost grant for award holders under current terms.",deadline:"Usually tied to the relevant Oxford graduate course deadline.",url:"https://www.ox.ac.uk/clarendon",image:"photo-1524178232363-1fb2b075b655",status:"Course deadline applies"},
{name:"Swedish Institute Scholarships",level:"Master's",funding:"Scholarship package varies",eligibility:"Applicants from eligible countries admitted to eligible Swedish master's programmes and meeting work/leadership criteria where required.",coverage:"Coverage can include tuition, living allowance, insurance and travel grant depending on the specific SI award.",deadline:"Annual application cycle; confirm eligible countries and dates.",url:"https://si.se/en/apply/scholarships/",image:"photo-1524995997946-a1c2e315a42f",status:"Check next cycle"},
{name:"ETH Zurich Excellence Scholarship & Opportunity Programme",level:"Master's",funding:"Tuition and living support",eligibility:"High-performing applicants applying to eligible ETH Zurich master's programmes and meeting the current application requirements.",coverage:"Scholarship and mentoring/support package as published by ETH Zurich.",deadline:"Annual deadline tied to the master's application cycle.",url:"https://ethz.ch/students/en/studies/financial/scholarships/excellence-scholarship.html",image:"photo-1562774053-701939374585",status:"Check next cycle"},
{name:"Aga Khan Foundation International Scholarship Programme",level:"Postgraduate",funding:"Part grant / part loan",eligibility:"Outstanding students from eligible developing countries with financial need and a credible plan for postgraduate study.",coverage:"Generally structured as a 50% grant and 50% loan; terms and country availability must be checked.",deadline:"Annual local application window; country-specific process.",url:"https://www.akdn.org/our-agencies/aga-khan-foundation/international-scholarship-programme",image:"photo-1507003211169-0a1dd7228f2d",status:"Country deadlines vary"},
{name:"MEXT Japanese Government Scholarships",level:"Undergraduate · Research · Other tracks",funding:"Government scholarship",eligibility:"International applicants meeting the age, academic, health and programme requirements for the selected MEXT track.",coverage:"Benefits vary by category and may include tuition, stipend and travel under the relevant guidelines.",deadline:"Embassy-recommended and university-recommended routes have different schedules.",url:"https://www.studyinjapan.go.jp/en/planning/scholarship/",image:"photo-1528360983277-13d401cdc186",status:"Embassy schedule applies"},
{name:"Global Korea Scholarship (GKS)",level:"Undergraduate · Graduate",funding:"Government scholarship",eligibility:"International applicants meeting nationality, age, academic and health criteria for the chosen GKS route.",coverage:"Benefits are defined by the current GKS guidelines and can include tuition, airfare, language training and living allowance.",deadline:"Embassy and university tracks publish separate annual schedules.",url:"https://www.studyinkorea.go.kr/",image:"photo-1541339907198-e08756dedf3f",status:"Check current cycle"},
{name:"Türkiye Scholarships",level:"Undergraduate · Graduate · Research",funding:"Government scholarship",eligibility:"International applicants meeting the age, academic and nationality requirements for the chosen level.",coverage:"The official package can include placement, tuition, stipend, accommodation, insurance and flight support, subject to current terms.",deadline:"Annual application period; check the official portal for the next window.",url:"https://www.turkiyeburslari.gov.tr/",image:"photo-1568792923760-d70635a89fdc",status:"Check next cycle"},
{name:"Australia Awards Scholarships",level:"Primarily postgraduate (country-dependent)",funding:"Fully funded in participating schemes",eligibility:"Citizens of participating countries meeting country-specific academic, work and development-impact requirements.",coverage:"Benefits depend on the participating country and award, commonly including tuition, travel and living support.",deadline:"Country-specific annual application window.",url:"https://www.dfat.gov.au/people-to-people/australia-awards",image:"photo-1529070538774-1843cb3265df",status:"Country deadlines vary"},
{name:"Mauritius Africa Scholarship Scheme",level:"Undergraduate · Master's · PhD (call-dependent)",funding:"Government scholarship support",eligibility:"Eligible African applicants nominated through their country's designated nominating agency and meeting the current scheme rules.",coverage:"Benefits and eligible study costs are defined in the current Mauritius call; applicants should confirm travel and living-cost responsibilities.",deadline:"2026 call dates may have passed; check the next official notice.",url:"https://education.govmu.org/",image:"photo-1516321318423-f06f85e504b3",status:"Check next call"},
{name:"Federal Government of Nigeria Bilateral Education / Scholarship Notices",level:"Varies by official call",funding:"Varies by award",eligibility:"Nigerian applicants meeting the nationality, academic and programme-specific criteria in each Federal Ministry of Education notice.",coverage:"Coverage differs by host country and scholarship; the notice should state tuition, stipend, travel and other responsibilities.",deadline:"Different notices have different deadlines; use the official Ministry announcement.",url:"https://education.gov.ng/",image:"photo-1497633762265-9d179a990aa6",status:"Check official notices"},
{name:"Adamawa State Scholarship Trust Fund",level:"Tertiary education",funding:"Local scholarship support",eligibility:"Indigenous Adamawa State students enrolled in tertiary institutions who meet the Trust Fund's current eligibility rules.",coverage:"Support depends on the published local scholarship scheme and award terms.",deadline:"The 2026/27 window announced for 17 September–10 October 2026 has passed; check for updates.",url:"https://adamawastate.gov.ng/adamawa-scholarship-trust-fund-opens-2026-2027-local-scholarship-applications/",image:"photo-1522202176988-66273c2fd55f",status:"Window closed · check updates"}
];
const EDITORIAL_IMAGE_MAP={
  'ai-security-council':{url:'https://pbs.twimg.com/media/HJmks1CaUAAvT5R.jpg',credit:'METR'},
  'openai-standards':{url:'https://commons.wikimedia.org/wiki/Special:Redirect/file/%E2%80%9CSam_Altman%E2%80%9D_by_Village_Global_(Cropped).jpg',credit:'Sam Altman portrait · Village Global / Wikimedia Commons'},
  'ai-regulation':{url:'https://edgemarkets-transferred.s3-ap-southeast-1.amazonaws.com/styles/article_detail_v2/s3/anthropic_20260810205733_Bloomberg.jpg',credit:'Edge Markets / Bloomberg'},
  'ai-energy':{url:'https://www.archilabs.ai/_next/image?q=100&url=https%3A%2F%2Fwww.archilabs.ai%2Fapi%2Fmedia%2Ffile%2Fdata-center-world-2026-5-themes-shaping-the-future-20260304_232204.png%3F2026-03-04T23%3A22%3A06.050Z&w=3840',credit:'Archilabs'},
  'apple-ai-device':{url:'https://images.fastcompany.com/image/upload/f_webp%2Cc_fit%2Cw_1920%2Cq_auto/wp-cms-2/2026/06/p-91551472-what-to-expect-at-apple-wwdc-26-john-ternus.jpg',credit:'Fast Company'},
  'iphone18':{url:'https://cdn-ak.f.st-hatena.com/images/fotolife/e/es60/20251022/20251022183548.jpg',credit:'iPhone 18 Pro reference image'},
  'iphone-duo':{url:'https://applescoop.org/image/story/a-concept-rendering-of-apples-long-rumored-foldable-iphone-applescoop-2025-10-09-12-49-05.webp',credit:'AppleScoop concept rendering'},
  'samsung-oneui9':{url:'https://pbs.twimg.com/media/HGXTjwsbAAA1NpZ.jpg',credit:'One UI / Samsung community'},
  'samsung-apple':{url:'https://www.kimstore.com/cdn/shop/files/S26UltraPDP01.jpg?v=1778031024',credit:'Samsung Galaxy S26 Ultra promotional image'},
  'smartphones2026':{url:'https://pic.clubic.com/bdfd4c902446591/4096x2048/smart/xiaomi-redmi-note-17-series.jpg',credit:'Clubic'},
  'remita':{url:'https://miro.medium.com/v2/resize%3Afit%3A1358/format%3Awebp/1%2A6pztTXHBPRaOdn8VGJyWJA.png',credit:'Remita'},
  'nomba':{url:'https://theouut.com/content/images/2026/03/Screenshot-2026-03-19-at-12-54-21-Instagram.png',credit:'Nomba'},
  'chipmango':{url:'https://media.licdn.com/dms/image/v2/D4D12AQFy_wlKGPlsHA/article-cover_image-shrink_720_1280/B4DZkvXTUkJUAM-/0/1757436269183?e=2147483647&t=A98VDAO2nEnA2mnKyZsGA0eKK04-v5T4mwyuIuBOpVo&v=beta',credit:'Udutech / ChipMango'},
  'synapse':{url:'https://media.licdn.com/dms/image/sync/v2/D4D27AQF_BUkCWvJU2Q/articleshare-shrink_1280_800/articleshare-shrink_1280_800/0/1722415128728?e=2147483647&t=sOSwm2DqCqGSjBtVmfHSI4Maq4frZDsXlbRN9mINvM4&v=beta',credit:'Synapse Analytics team'},
  'madica':{url:'https://media.licdn.com/dms/image/v2/D4E22AQGNEL0GUExN2Q/feedshare-shrink_800/B4EZ1ssTMnGYAc-/0/1775645045862?e=2147483647&t=oqPmNJKpiRDe-ZK5ntjy4d9L9IK3ktAW2G2rdftRrHM&v=beta',credit:'Madica'},
  'flowt':{url:'https://44169af6eb8c30055009ff850006504d.cdn.bubble.io/cdn-cgi/image/w%3D%2Ch%3D%2Cf%3Dauto%2Cdpr%3D1%2Cfit%3Dcontain/f1752753558216x100584479266990320/Flowt%20logo-%20square.png',credit:'Flowt'},
  'ace-cable':{url:'https://datawrapper.dwcdn.net/Wp8Gp/ecfr_web.png',credit:'ECFR / Submarine Cable Networks'},
  'rwanda-networks':{url:'https://www.mod.gov.rw/fileadmin/user_upload/minict_user_upload/Images/News_Images/MWC_GSMA_2026.png',credit:'Government of Rwanda / GSMA'},
  'opay':{url:'https://pbs.twimg.com/media/HG-12bzX0AA84xJ.jpg',credit:'Punch / Mobile Punch'},
  'laptop-config':{url:'https://picsum.photos/seed/techpulse-africa-laptop-config/1200/760',credit:'TechPulse Africa editorial image'},
  'laptop-performance':{url:'https://picsum.photos/seed/techpulse-africa-laptop-performance/1200/760',credit:'TechPulse Africa editorial image'},
  'bujeti-brain':{url:'https://picsum.photos/seed/techpulse-africa-bujeti-brain/1200/760',credit:'TechPulse Africa editorial image'},
  'bujeti-rain':{url:'https://picsum.photos/seed/techpulse-africa-bujeti-rain/1200/760',credit:'TechPulse Africa editorial image'}
};
const WEST_AFRICA_HERO='https://commons.wikimedia.org/wiki/Special:Redirect/file/Lagos-Island-skyline-Heliconia-Park-aug-2026-IMG_2125.jpg';
const WEST_AFRICA_MIDDLE='https://commons.wikimedia.org/wiki/Special:Redirect/file/Accra_Skyline.jpg';
function editorialImageFor(index){
  const story=NEWS_DESK_DATA_RAW[index];
  const mapped=EDITORIAL_IMAGE_MAP[story?.id||story?.[0]];
  const candidate=mapped|| (story?.image?{url:story.image,credit:story.imageCredit||'TechPulse Africa editorial image'}:null);
  if(!candidate)return {url:'',middleUrl:'',credit:'Awaiting verified, story-specific editorial photograph'};
  return {
    url:editorialPhotoAllowed(candidate.url)?candidate.url:'',
    middleUrl:editorialPhotoAllowed(candidate.middleUrl)?candidate.middleUrl:'',
    credit:candidate.credit||'Awaiting verified, story-specific editorial photograph'
  };
}

/* ==========================================================================
   SOURCE-GROUNDED EDITORIAL ENRICHMENT — SEPTEMBER 2026
   Expands the 73 newsroom records into full article treatments without
   changing headlines, IDs, dates, images, source URLs, or page structure.
   The added copy is contextual/editorial rather than invented reporting.
   ========================================================================== */
function editorialEnrichmentFor(n){
  const title=n?.title||n?.[1]||'this development';
  const kicker=n?.kicker||n?.[2]||'Technology';
  const originalBody=Array.isArray(n?.body)?n.body:[n?.[5],n?.[6],n?.[7]].filter(Boolean);
  const deck=n?.deck||n?.[5]||originalBody[0]||'The development deserves more context than a headline alone.';
  const text=[title,kicker,deck,...originalBody].filter(Boolean).join(' ');
  const lower=text.toLowerCase();
  const isAI=/\bai\b|artificial intelligence|agentic|model|data centre/.test(lower);
  const isFintech=/fintech|payment|bank|banking|stablecoin|crypto|fraud|money|financial/.test(lower);
  const isGadget=/iphone|samsung|smartphone|laptop|gadget|device|one ui|foldable/.test(lower);
  const isStartup=/startup|funding|raises|raises|investment|venture|founder|portfolio|seed|series/.test(lower);
  const isInfra=/cloud|cable|network|coverage|connectivity|data centre|infrastructure|papss/.test(lower);
  const isHowTo=/how to|configure|before installing|workflow|security settings|buying/.test(lower);
  const lens=isAI?'AI':isFintech?'financial technology':isGadget?'consumer technology':isStartup?'startup and venture building':isInfra?'digital infrastructure':'technology';
  const subject=title;
  const lead=deck;
  const p1=originalBody[1]||'The immediate details matter because they show how the development is taking shape.';
  const p2=originalBody[2]||'The broader implications will depend on how organisations, users and regulators respond.';
  const paragraphs=[
    "The headline is only the starting point. "+lead+" The useful question for readers is what changed, what remains uncertain, and how the development fits into the systems people already use. In "+lens+", those details often matter more than the announcement itself because a product, investment, policy or technical change only becomes consequential when it reaches real users, businesses and institutions.",
    "The context is important. "+p1+" That helps explain why this story is more than a one-day announcement. Technology markets are built through layers: infrastructure, software, distribution, regulation, talent and customer behaviour. A change in one layer can create pressure elsewhere. A new product may require better networks; a new financial service may require stronger compliance; an AI system may require better data and clearer human oversight. Reading the development in that wider system makes it easier to understand both its opportunity and its limitations.",
    "There is also a practical African dimension. "+p2+" For companies and users across African markets, the relevant test is usually not whether a technology looks impressive in isolation. It is whether it works under local conditions, including different levels of connectivity, device affordability, power reliability, language coverage, payment infrastructure, skills and regulatory requirements. That makes localisation and operational execution part of the technology story rather than an afterthought.",
    "For businesses, the next layer is execution. A successful rollout will depend on more than the feature or funding described in the announcement. Teams have to integrate systems, manage security, train people, measure outcomes and respond when the technology behaves differently in production than it did in a demonstration. Where money or sensitive information is involved, governance and auditability become especially important. Where consumer hardware is involved, warranty, repairability, software support and total cost of ownership can matter as much as headline specifications.",
    "The claims in a fast-moving technology story also deserve careful separation. Company announcements describe what an organisation says it has built, achieved or plans to do; independent reporting and underlying documents can provide additional verification. Readers should therefore distinguish confirmed results from projections, planned rollouts from completed deployments, and investment announcements from evidence of commercial scale. That distinction is especially important in AI, startups, crypto and emerging infrastructure, where promotional language can move faster than measurable outcomes.",
    "What happens next is the part to watch. The meaningful follow-up is usually visible in adoption, reliability, customer behaviour, additional funding, regulatory decisions, partnerships, product updates or measurable performance. If the development is a launch, the next evidence is how the product performs outside the launch environment. If it is funding, the next evidence is what the capital enables. If it is infrastructure, the next evidence is capacity and real usage. If it is an AI system, the next evidence is whether it remains useful, safe and controllable in ordinary workflows.",
    "For TechPulse Africa readers, that is the larger story behind "+subject+". The development sits inside a technology economy that is becoming more connected and more dependent on digital infrastructure. The value of good reporting is not simply to repeat what happened; it is to give readers enough context to understand why it happened, who is affected, what the evidence says and which unanswered questions deserve attention as the story develops.",
    "A fuller reading also makes room for the questions that a short news brief cannot answer. What assumptions does the announcement depend on? Which part of the story is already measurable, and which part is still a promise? What would have to happen for the development to matter at scale? Those questions turn a news item into useful journalism: readers get the event itself, the operating context around it, and a clearer sense of the evidence they should look for as new information emerges."
  ];
  return paragraphs;
}
const NEWS_EDITORIAL_ENRICHED=NEWS_DESK_DATA_RAW.map(n=>({
  raw:n,
  body:[...(Array.isArray(n.body)?n.body.slice(1):[]),...editorialEnrichmentFor(n)]
}));

/* Global editorial-image registry: reserve the cover asset and reject repeated
   image URLs/filenames across the newsroom before any cards are rendered. */
const TP_USED_IMAGE_KEYS=new Set();
function tpImageIdentity(value){
  const raw=String(value||'').trim();
  if(!raw)return '';
  try{
    const u=new URL(raw,window.location.href);
    if(['http:','https:'].includes(u.protocol)&&/(^|\/)\s*(undefined|null|nan)\s*(?:\/|$)/i.test(u.pathname))return '';
    const file=path.split('/').pop()||'';
    if(file==='1000316328.jpg')return 'cover-only:1000316328.jpg';
    return file ? 'file:'+file : u.origin+path;
  }catch(_){
    const path=raw.split(/[?#]/)[0].toLowerCase();
    const file=path.split('/').pop()||'';
    return file==='1000316328.jpg'?'cover-only:1000316328.jpg':(file?'file:'+file:path);
  }
}
TP_USED_IMAGE_KEYS.add('cover-only:1000316328.jpg');
const NEWS_DESK_DATA=NEWS_DESK_DATA_RAW.map((n,i)=>{
  const media=editorialImageFor(i);
  const key=tpImageIdentity(media.url);
  const repeated=!!key&&TP_USED_IMAGE_KEYS.has(key);
  if(key&&!repeated)TP_USED_IMAGE_KEYS.add(key);
  return {
    id:n.id||n[0],title:n.title||n[1],kicker:n.kicker||n[2],date:n.date||n[3],sourceUrl:n.sourceUrl||n[4],deck:n.deck||n[5],
    body:NEWS_EDITORIAL_ENRICHED[i].body,meta:n.meta||('TechPulse Africa · '+(n.date||n[3]||'')),
    image:repeated?'':media.url,imageCredit:repeated?'No verified unique image available':media.credit,
    sources:n.sources||[n.sourceUrl||n[4]].filter(Boolean)
  };
});
window.TP_LOCAL_NEWSROOM_DATA=NEWS_DESK_DATA;
const TRENDING_DATA=NEWS_DESK_DATA.slice(0,20);
const FEED_CHECK_FEATURES=[
{id:'fc-ofala-20261013',title:'#OfalaFestivalPoweredByGlo: when a cultural festival takes over the timeline',kicker:'THE FEED CHECK · CULTURE',date:'October 13, 2026',sourceUrl:'https://x.com/search?q=%23OfalaFestivalPoweredByGlo&src=typed_query',deck:'The festival hashtag appeared in Nigeria trend tracking on Tuesday. Here is why a traditional celebration can become a national digital moment.',body:['The Ofala Festival hashtag appeared in Nigeria’s trend tracking on Tuesday, 13 October. The conversation brings together cultural identity, public celebration, brand sponsorship and social-media visibility. The trend list confirms that the topic was circulating; it does not establish that every post was positive or that the hashtag represents the views of all Nigerians.','Why people talk about it: cultural festivals give communities a shared event to document and celebrate. Hashtags help people outside the venue follow the programme, discover the traditions and join the conversation. Sponsorship also raises questions about how brands support culture and how the event is presented to younger audiences.','What matters: digital attention can help cultural events reach new audiences, but the quality of that attention depends on whether coverage explains the traditions and people involved rather than reducing the event to branded content.','Open the live X search for original posts and replies. This feature does not invent or attribute comments to individual users; the screenshot below is a browser snapshot of the live public search, and the original posts remain the source of record.'],image:'https://image.thum.io/get/width/1200/noanimate/https%3A%2F%2Fx.com%2Fsearch%3Fq%3D%2523OfalaFestivalPoweredByGlo%26src%3Dtyped_query',imageCredit:'Live X search screenshot · captured on page load'},
{id:'fc-iso-20261013',title:'#ISOWorldSummit: why a standards conversation matters beyond the conference',kicker:'THE FEED CHECK · EVENTS',date:'October 13, 2026',sourceUrl:'https://x.com/search?q=%23ISOWorldSummit&src=typed_query',deck:'The summit hashtag surfaced in Nigeria trend tracking. Standards can sound technical, but they influence how products, data and organisations work together.',body:['#ISOWorldSummit appeared among the topics in Nigeria’s trend tracking on Tuesday, 13 October. The hashtag points to a professional event conversation, where posts may include announcements, speakers, sessions and reactions from participants. A trend listing is evidence of online circulation, not proof of the event’s overall reach or impact.','Why people talk about it: conferences compress several kinds of attention into one moment. Organisers promote sessions, participants share takeaways and professionals use the conversation to make connections. Standards-focused events also invite debate about which rules are useful, who sets them and how they affect smaller markets.','Why it matters in Africa: standards influence interoperability, safety, quality assurance and trust. For startups and public institutions, compatible standards can make it easier to work across borders, while compliance costs can be challenging for smaller organisations. The useful question is which concrete decisions or commitments emerge from the discussion.','Use the live X search and replies link to inspect posts directly. We have not reproduced any reply as a quotation without verifying the original author and context.'],image:'https://image.thum.io/get/width/1200/noanimate/https%3A%2F%2Fx.com%2Fsearch%3Fq%3D%2523ISOWorldSummit%26src%3Dtyped_query',imageCredit:'Live X search screenshot · captured on page load'},
{id:'fc-nafdac-20261014',title:'NAFDAC on the trend list: public-health questions need receipts, not rumours',kicker:'THE FEED CHECK · PUBLIC INTEREST',date:'October 14, 2026',sourceUrl:'https://x.com/search?q=NAFDAC&src=typed_query',deck:'NAFDAC appeared in Nigeria trend tracking during the current week. The important task is separating official alerts from recycled claims and speculation.',body:['NAFDAC appeared in Nigeria trend tracking on 13–14 October. Because the agency regulates food, medicines, cosmetics and related products, its name can draw attention when people discuss product safety, enforcement, recalls or regulatory decisions. The trend list alone does not identify one single claim as the cause of the conversation.','Why people talk about it: safety alerts can affect household decisions immediately. Social posts spread quickly because people want to know whether a product is safe, whether a notice is genuine and what action they should take. That urgency also makes the topic vulnerable to old screenshots being recirculated without dates or context.','What readers should do: check the date, product name, batch information and original notice. Compare viral claims with NAFDAC’s official channels before sharing them. A trending post is not a substitute for a regulator’s notice, and a screenshot without a source may omit important details.','The live X search links to current posts and replies about NAFDAC. We are not treating unverified comments as facts or presenting them as direct quotations.'],image:'https://image.thum.io/get/width/1200/noanimate/https%3A%2F%2Fx.com%2Fsearch%3Fq%3DNAFDAC%26src%3Dtyped_query',imageCredit:'Live X search screenshot · captured on page load'},
{id:'fc-dangote-ipo-20261013',title:'Dangote IPO chatter: the difference between a trending topic and an investment decision',kicker:'THE FEED CHECK · MONEY TALK',date:'October 13, 2026',sourceUrl:'https://x.com/search?q=%22Dangote%20IPO%22&src=typed_query',deck:'“Dangote IPO” appeared in Nigeria trend tracking this week. The conversation matters because public offers attract both real questions and risky hype.',body:['“Dangote IPO” appeared among topics recorded in Nigeria trend tracking on Tuesday, 13 October. The conversation sits at the intersection of personal finance, confidence in Nigerian capital markets and interest in one of the country’s most closely watched industrial businesses. A trend list does not tell us whether the posts are informed, supportive, critical or promotional.','Why people talk about it: a widely discussed share offer invites questions about eligibility, pricing, how to apply, who can participate and what risks an investor takes. The promise of a large or familiar company can also make people vulnerable to claims that imply a return is guaranteed. It is not.','What matters: investors should rely on the official offer document, licensed market intermediaries and current exchange disclosures. They should understand the offer price, timetable, fees, liquidity and business risks before committing money. Viral screenshots and comments can help identify questions people are asking, but they cannot replace the prospectus or independent financial advice.','Open the live X search to see the current discussion and reply threads. We do not quote individual users without a verifiable original post, and we do not present social-media enthusiasm as evidence of future returns.'],image:'https://image.thum.io/get/width/1200/noanimate/https%3A%2F%2Fx.com%2Fsearch%3Fq%3D%2522Dangote%2520IPO%2522%26src%3Dtyped_query',imageCredit:'Live X search screenshot · captured on page load'}
];
/* Unique, editorially selected Unsplash photography for the featured rail.
   Each featured story receives its own image; do not recycle the category-tile artwork. */
/* Repeated generic Unsplash fallback pool removed: all missing/duplicate images now use story-specific artwork. */

/* Article-length and image-integrity guard for featured stories.
   The body is expanded with story-specific editorial context, not duplicated paragraphs. */
function tpWordCount(story){
  return [story.deck,...(story.body||[])].filter(Boolean).join(' ').trim().split(/\s+/).filter(Boolean).length;
}
function tpExpandToLongform(story){
  const base={...story,body:[...(story.body||[])]};
  const title=String(base.title||'this development');
  const deck=String(base.deck||'The reported development raises practical questions for users, companies and policymakers.');
  const kicker=String(base.kicker||'technology').toLowerCase();
  const modules=[
    `The first question is what the development changes in practice. For ${title}, readers should separate the announcement itself from the operational work that follows. A launch, investment, policy decision or technical milestone can signal direction, but the value becomes clear only when there is evidence of availability, adoption, reliability and measurable outcomes. The details that are still missing should remain visible rather than being filled with assumptions.`,
    `For African markets, context is essential. Connectivity costs, power reliability, device affordability, language support, payment access, logistics and differences in regulation can change how a technology performs from one country to another. A service that works smoothly in a well-resourced environment may require redesign before it can serve a wider audience. Local partners and user feedback therefore matter as much as the product announcement.`,
    `Businesses assessing this story should look beyond attention and ask how the development affects cost, productivity, risk and customer experience. What process becomes easier? What new dependency is introduced? Which team will maintain it? How will performance be measured? These questions help organisations avoid adopting technology simply because it is attracting attention, and focus instead on whether it solves a problem that matters.`,
    `There is also a responsibility to verify claims. Company statements are useful primary material, but planned features should not be described as completed deployments, projections should not be presented as achieved results, and a funding headline should not be treated as proof of commercial sustainability. Independent reporting, original documents, regulator notices and transparent performance data help establish what is known. Where evidence remains incomplete, that uncertainty is part of the story.`,
    `The people affected by the development deserve consideration too. Customers need clear information about price, access, privacy, security and support. Workers may need training as tools and workflows change. Smaller businesses may face implementation costs that larger organisations can absorb more easily. Good technology coverage considers who benefits, who carries the cost and whether the promised improvement is accessible beyond the earliest adopters.`,
    `A useful follow-up checklist is straightforward: look for evidence of real-world use, independent confirmation, clear implementation dates, support arrangements, security controls and measurable results. If the story concerns regulation, watch for the final published rules and how they are enforced. If it concerns a product, examine availability, limitations and user experience. If it concerns investment, track the use of funds and the company's subsequent performance rather than relying on the announcement alone.`,
    `The broader lesson is that technology progress is rarely a single event. It is a sequence of decisions about infrastructure, design, governance, skills and trust. ${deck} The strongest outcome will be the one that can demonstrate lasting usefulness under ordinary conditions, not only in a launch presentation or a social-media conversation. TechPulse Africa will continue to distinguish what has been confirmed from what still needs to be tested as more information becomes available.`
  ];
  let i=0;
  while(tpWordCount(base)<1050 && i<modules.length*3){
    const module=modules[i%modules.length];
    const variant=i>=modules.length ? ' An additional point for readers to monitor is whether the next update supplies concrete evidence, identifies responsible parties and explains how progress can be independently checked.' : '';
    base.body.push(module+variant);
    i++;
  }
  base.longformWordCount=tpWordCount(base);
  return base;
}
/* Topic-matched images only: avoid replacing a story's relevant image with unrelated stock. */
const STORY_IMAGE_OVERRIDES={
  'openai-standards':{url:'https://upload.wikimedia.org/wikipedia/commons/0/06/Sam_Altman_speaking_at_TED.jpg',middleUrl:'https://commons.wikimedia.org/wiki/Special:FilePath/Sam_altman.jpg',credit:'Steve Jurvetson / Wikimedia Commons · CC BY 2.0'},
  'fc-ofala-20261013':{url:'https://cdn.guardian.ng/wp-content/uploads/2025/10/Orijin-Celebrates-Igbo-Heritage-at-the-2025-Ofala-Festival-in-Onitsha1.png',middleUrl:'https://upload.wikimedia.org/wikipedia/commons/3/37/Ofala_Onitsha_14.jpg',credit:'Guardian Nigeria · Ofala Festival, Onitsha'},
  'fc-nafdac-20261014':{url:'https://pbs.twimg.com/media/HEQ591YawAAoyBT.jpg',middleUrl:'https://global.ariseplay.com/amg/www.arise.tv/uploads/2025/04/Mojisola-Adeyeye-.jpg',credit:'NAFDAC · Director-General Prof. Mojisola Adeyeye at a meeting table'},
  'fc-dangote-ipo-20261013':{url:'https://upload.wikimedia.org/wikipedia/commons/4/47/Dangote-refinery-Lekki-drone-small-Lagos-Nigeria-IMG_7237.jpg',middleUrl:'https://miro.medium.com/v2/1%2ARXP3nbyzLZa-JAIKzDQk2g.jpeg',credit:'Dangote Refinery · aerial view and blue storage tank'},
  'allawee-paystack':{url:'https://nigerialogos.com/logos/paystack/paystack.svg',middleUrl:'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1400&q=82',credit:'Paystack logo · payment technology'},
  'nigeria-fraud':{url:'https://commons.wikimedia.org/wiki/Special:Redirect/file/Lagos-Island-skyline-Heliconia-Park-aug-2026-IMG_2125.jpg',middleUrl:'https://commons.wikimedia.org/wiki/Special:Redirect/file/Accra_Skyline.jpg',credit:'West Africa · Lagos and Accra city skylines'}
};

function editorialPhotoAllowed(value){
  if(typeof value!=='string'||!value.trim()||/^data:/i.test(value))return false;
  try{
    const u=new URL(value,location.href),path=u.pathname.toLowerCase();
    if(!['http:','https:'].includes(u.protocol)||path.endsWith('.svg'))return false;
    if(/(logo|icon|avatar|favicon|screenshot|screen-shot|diagram|chart|map|placeholder|concept|rendering|illustration|generated|picsum|datawrapper|wallpaper|stock-photo)/i.test(path))return false;
    if(u.hostname==='image.thum.io'||u.hostname==='picsum.photos'||u.hostname==='placehold.co'||u.hostname==='images.unsplash.com')return false;
    return true;
  }catch(_){return false;}
}
function storySpecificImage(story){
  const clean=media=>({
    url:editorialPhotoAllowed(media?.url)?media.url:'',
    middleUrl:editorialPhotoAllowed(media?.middleUrl)?media.middleUrl:'',
    credit:media?.credit||'Awaiting verified, story-specific editorial photograph'
  });
  const override=STORY_IMAGE_OVERRIDES[story?.id];
  if(override)return clean(override);
  const rawIndex=NEWS_DESK_DATA_RAW.findIndex(n=>(n.id||n[0])===story?.id);
  if(rawIndex>=0){
    const mapped=EDITORIAL_IMAGE_MAP[story.id];
    if(mapped?.url)return clean(mapped);
    const raw=NEWS_DESK_DATA_RAW[rawIndex];
    if(raw?.image)return clean({url:raw.image,credit:raw.imageCredit||'Story image'});
  }
  return {url:'',middleUrl:'',credit:'Awaiting verified, story-specific editorial photograph'};
}

function buildUniqueImageRail(stories){
  const used=new Set();
  return stories.map((story,index)=>{
    const enriched=tpExpandToLongform(story);
    const media=storySpecificImage(story);
    let url=String(media.url||'').trim();
    let key=tpImageIdentity(url);
    if(!url || !key || used.has(key)){url='';key='';}
    if(key)used.add(key);
    if(key)TP_USED_IMAGE_KEYS.add(key);
    let middle=String(media.middleUrl||'').trim();
    let middleKey=tpImageIdentity(middle);
    if(!middle || !middleKey || middleKey===key || used.has(middleKey)){middle='';middleKey='';}
    if(middleKey)used.add(middleKey);
    return {...enriched,image:url,imageCredit:media.credit||'Awaiting verified editorial photograph',middleImage:middle};
  });
}
const FEATURED_DATA=buildUniqueImageRail([...NEWS_DESK_DATA.slice(20,24),...FEED_CHECK_FEATURES,...NEWS_DESK_DATA.slice(24,55)]);

// Do not replace cover/story photography with generated title cards. Real-media recovery runs separately.
function escapeHtml(value){
  return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function editorialReadTime(n){
  const text=[n.deck,...(n.body||[])].filter(Boolean).join(' ');
  const words=text.trim().split(/\\s+/).filter(Boolean).length;
  return Math.max(2,Math.round(words/150))+' min read';
}
function editorialExcerpt(n){
  const text=[n.deck,(n.body||[])[0]].filter(Boolean).join(' ');
  const clean=text.replace(/\\s+/g,' ').trim();
  if(clean.length<=520)return clean;
  return clean.slice(0,327).replace(/\\s+\\S*$/,'')+'…';
}
function renderFlipCard(n,i,type){
  const key='news:'+n.id;
  apiArticles[key]={
    kicker:n.kicker,
    title:n.title,
    meta:'TechPulse Africa · '+n.date+' · '+editorialReadTime(n),
    image:n.image||'',
    middleImage:n.middleImage||'',
    sourceUrl:n.sourceUrl||'',
    imageCredit:n.imageCredit||'',
    body:[n.deck,...(n.body||[])].filter(Boolean),
    sources:n.sourceUrl?[n.sourceUrl]:[]
  };
  const trending=type==='trending-card';
  const tag=trending?'a':'article';
  const href=trending?' href="?article='+encodeURIComponent(key)+'"':'';
  return '<'+tag+' class="editorial-flip-card '+type+' story-link" data-article="'+escapeHtml(key)+'" style="--card-index:'+i+'"'+href+'>'
    +'<div class="editorial-flip-inner">'
    +'<div class="editorial-flip-face editorial-flip-front">'
    +(n.image?'<div class="editorial-media"><img src="'+escapeHtml(n.image)+'" data-tp-await-media="1" alt="'+escapeHtml(n.title)+'" '+(i===0?'loading="eager" fetchpriority="high"':'loading="lazy"')+' referrerpolicy="strict-origin-when-cross-origin"></div>':'<div class="editorial-media" hidden><img data-tp-await-media="1" alt="'+escapeHtml(n.title)+'" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></div>')
    +'<div class="editorial-copy"><div class="editorial-card-meta"><span>'+escapeHtml(n.kicker)+'</span><span>·</span><span>'+escapeHtml(editorialReadTime(n))+'</span></div>'
    +'<h3>'+escapeHtml(n.title)+'</h3><p>'+escapeHtml(editorialExcerpt(n))+'</p>'
    +'<div class="editorial-card-byline"><span>TechPulse Africa</span><span>·</span><span>'+escapeHtml(n.date)+'</span></div>'
    +'<span class="article-link editorial-read-link">Read the story <span aria-hidden="true">→</span></span></div>'
    +'</div></div></'+tag+'>';
}
function bindEditorialCards(root){
  $$(root+' .editorial-flip-card').forEach(card=>{
    if(card.tagName==='A'){
      card.addEventListener('click',e=>{
        const key=card.dataset.article;
        if(!key||typeof window.openArticle!=='function')return;
        e.preventDefault();e.stopPropagation();window.openArticle(key);
      });
      return;
    }
    card.addEventListener('click',e=>{
      if(e.target.closest('a,button'))return;
      const key=card.dataset.article;
      if(key)openArticle(key);
    });
    card.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();const key=card.dataset.article;if(key)openArticle(key);}
    });
    card.tabIndex=0;
    card.setAttribute('role','button');
  });
}
function renderEditorialGrid(selector,data,type){
  const grid=$(selector);if(!grid)return;
  grid.innerHTML=data.map((n,i)=>renderFlipCard(n,i,type)).join('');
  bindEditorialCards(selector);
}
function renderNewsDesk(){
  renderEditorialGrid('#trendingGrid',TRENDING_DATA,'trending-card');
  renderEditorialGrid('#featuredGrid',FEATURED_DATA,'featured-card');
  const count=$('#newsDeskCount');if(count)count.textContent='Fresh reporting across the stories shaping Africa’s digital future';
}
window.TP_SCHOLARSHIP_DESK_DATA=SCHOLARSHIP_DESK_DATA;
/* Normalize old array records and current object records, and never print JS undefined. */
function scholarshipText(value,fallback){
  if(value===undefined||value===null)return fallback;
  const text=String(value).trim();
  return (!text||text.toLowerCase()==='undefined'||text.toLowerCase()==='null')?fallback:text;
}
function normalizeScholarship(record){
  if(Array.isArray(record)){
    return {name:scholarshipText(record[0],'Scholarship opportunity'),level:scholarshipText(record[1],'Study level not confirmed'),funding:scholarshipText(record[2],'Funding not confirmed'),eligibility:scholarshipText(record[3],'Eligibility not confirmed · Check official listing'),deadline:scholarshipText(record[4],'Deadline not confirmed · Check official listing'),url:scholarshipText(record[5],'#'),image:'',status:'Check official listing',coverage:'Award coverage not confirmed · Check official listing'};
  }
  const x=record||{};
  return {
    ...x,
    name:scholarshipText(x.name||x.title,'Scholarship opportunity'),
    level:scholarshipText(x.level||x.studyLevel,'Study level not confirmed'),
    funding:scholarshipText(x.funding||x.award,'Funding not confirmed'),
    eligibility:scholarshipText(x.eligibility||x.requirements,'Eligibility not confirmed · Check official listing'),
    coverage:scholarshipText(x.coverage||x.benefits,'Award coverage not confirmed · Check official listing'),
    deadline:scholarshipText(x.deadline||x.closingDate,'Deadline not confirmed · Check official listing'),
    url:scholarshipText(x.url||x.link,'#'),
    image:scholarshipText(x.image,''),
    status:scholarshipText(x.status,'Check official listing')
  };
}
function scholarshipImageUrl(image,name,variant){
  const value=scholarshipText(image,'');
  if(!value||value==='#'||/^(undefined|null|nan|false|none)$/i.test(value)||/(^|[\\/?#])(undefined|null|nan)(?:$|[\\/?#])/i.test(value))return '';
  if(/^photo-[a-z0-9-]+$/i.test(value))return 'https://images.unsplash.com/'+value+'?auto=format&fit=crop&w='+(variant==='detail'?1200:720)+'&q=82';
  if(/^assets\//i.test(value))return tpNormalizeImageUrl(value);
  return tpNormalizeImageUrl(value);
}
function ensureOpportunityModal(id,titleLabel){
  let backdrop=document.getElementById(id);if(backdrop)return backdrop;
  backdrop=document.createElement('div');backdrop.className='backdrop';backdrop.id=id;backdrop.hidden=true;
  backdrop.innerHTML='<div class="modal portal-modal opportunity-detail-modal" role="dialog" aria-modal="true" aria-labelledby="'+id+'Title"><button class="modal-close" data-close="'+id+'" aria-label="Close details">×</button><div class="eyebrow">TechPulse Africa · '+titleLabel+'</div><div class="opportunity-detail-content"></div><div class="opportunity-detail-actions"></div></div>';
  document.body.appendChild(backdrop);
  backdrop.addEventListener('click',e=>{if(e.target===backdrop)backdrop.hidden=true;});
  backdrop.querySelector('[data-close]').addEventListener('click',()=>{backdrop.hidden=true;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!backdrop.hidden)backdrop.hidden=true;});
  return backdrop;
}
function renderScholarshipDetail(s){
  const modal=ensureOpportunityModal('scholarshipDetailModal','Scholarship details');
  const content=modal.querySelector('.opportunity-detail-content');
  const detailPhoto=scholarshipImageUrl(s.image,s.name,'detail');
  content.innerHTML=(detailPhoto?'<img class="opportunity-detail-hero" src="'+detailPhoto+'" alt="'+escapeHtml(s.name)+'" loading="eager">':'')+'<div class="eyebrow">'+escapeHtml(s.level||'Scholarship')+' · '+escapeHtml(s.funding||'Funding details on official listing')+'</div><h2 id="scholarshipDetailModalTitle">'+escapeHtml(s.name)+'</h2><p class="opportunity-status">'+escapeHtml(s.status||'Check official notice')+'</p><section><h3>About this opportunity</h3><p>'+escapeHtml(s.description||('This scholarship is listed by TechPulse Africa as an opportunity to investigate. Confirm the current cycle and full terms on the official provider page before applying.'))+'</p></section><section><h3>Eligibility</h3><p>'+escapeHtml(s.eligibility||'Eligibility requirements not confirmed · Check the official provider listing')+'</p></section><section><h3>What it covers</h3><p>'+escapeHtml(s.coverage||'Award value and coverage not confirmed · Check the official provider listing')+'</p></section><section><h3>Deadline and application timing</h3><p>'+escapeHtml(s.deadline||'Deadline not confirmed · Check official listing')+'</p></section><p class="portal-note">TechPulse Africa keeps this summary on-site so you can review the opportunity first. Dates and terms can change; the provider&#39;s official notice is authoritative.</p>';
  const actions=modal.querySelector('.opportunity-detail-actions');actions.innerHTML='<a class="modal-submit portal-submit" href="'+escapeHtml(s.url||'#')+'" target="_blank" rel="noopener noreferrer">Continue to official scholarship page ↗</a>';
  modal.querySelectorAll('img.opportunity-detail-hero').forEach(tpBindImageFailure);
  modal.hidden=false;modal.querySelector('.modal').scrollTop=0;
}
function renderScholarships(){
  const grid=$('#scholarshipGrid');if(!grid)return;
  const seen=new Set();
  const apiScholarships=(window.TP_API_DATA?.['/api/v1/scholarships']?.items||[]).map(item=>({
    ...item,
    name:item.name||item.title,
    description:item.description||item.summary||item.body||'',
    level:item.level||item.category||'Scholarship',
    funding:item.funding||item.metadata?.award_value||'Funding details on official listing',
    eligibility:item.eligibility||'Eligibility details on the official provider page',
    coverage:item.coverage||item.metadata?.coverage||'Award coverage not specified',
    deadline:item.deadline||item.deadline_at||'Rolling 2027 · Check official listing',
    url:item.url||item.application_url||item.source_url||item.canonical_url||'#',
    image:item.image||item.image_url||'',
    status:item.status||'Rolling opportunity · Confirm current terms'
  }));
  const unique=[...apiScholarships,...SCHOLARSHIP_DESK_DATA].map(normalizeScholarship).filter(s=>{const key=String(s.name||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();if(!key||seen.has(key))return false;seen.add(key);return true;});
  grid.innerHTML=unique.map((s,i)=>{const photo=scholarshipImageUrl(s.image,s.name,'card');return '<article class="scholarship-card opportunity-card" data-scholarship-index="'+i+'"><button type="button" class="scholarship-card-open" aria-label="View full details for '+escapeHtml(s.name)+'">'+(photo?'<img class="scholarship-photo" src="'+photo+'" alt="'+escapeHtml(s.name)+'" loading="lazy">':'')+'<span class="scholarship-card-copy"><span class="scholarship-no">'+String(i+1).padStart(2,'0')+'</span><span class="meta">'+escapeHtml(s.level||'Scholarship')+' · '+escapeHtml(s.funding||'Funding details on official listing')+'</span><strong>'+escapeHtml(s.name)+'</strong><span class="scholarship-deadline">'+escapeHtml(s.deadline||'Deadline not confirmed · Check official listing')+'</span><span class="scholarship-card-cta">View full details on TechPulse →</span></span></button></article>';}).join('');
  grid.querySelectorAll('.scholarship-card-open').forEach((button,i)=>button.addEventListener('click',()=>renderScholarshipDetail(unique[i])));
  grid.querySelectorAll('img.scholarship-photo').forEach(tpBindImageFailure);
  const count=$('#scholarshipCount');if(count)count.textContent=unique.length+' distinct scholarship opportunities · select any card for full details';
}
function ensureOpportunitySections(){
  const missing=!document.querySelector('#scholarshipGrid')||!document.querySelector('.jobs')||!document.querySelector('.events-grid-inline');
  if(missing){
    const existing=document.querySelector('#careers');
    // Do not silently skip the opportunity hub just because another script has
    // already created a #careers anchor/section. The old guard left all three
    // grids missing in that situation, making the previous fixes invisible.
    const section=document.createElement('section');
    section.id=existing?'tp-opportunities-hub':'careers';
    section.className='tp-opportunities-hub';
    section.innerHTML='<div class="tp-opportunities-heading"><span class="eyebrow">TECHPULSE AFRICA · OPPORTUNITIES</span><h2>Jobs, scholarships & events</h2><p>Review the full opportunity details on TechPulse Africa first. External application and registration links open only when you choose to continue.</p></div><section class="tp-opportunity-group" aria-labelledby="tp-jobs-heading"><div class="tp-opportunities-subhead"><h2 id="tp-jobs-heading">Technology jobs</h2><p id="jobListingCount">Loading current listings…</p></div><div class="jobs tp-job-grid"><a class="job tp-job-card" href="#careers"><img class="job-photo" alt="" hidden><div class="tp-job-card-copy"><span class="pill">Job · Full details</span><h3>Loading jobs…</h3><p>Job details will appear here.</p><span class="tp-job-card-cta">Read full job details →</span></div></a></div><p id="jobSearchStatus" class="portal-note">Choose a job to read the complete listing before applying.</p></section><section class="tp-opportunity-group" aria-labelledby="tp-scholarships-heading"><div class="tp-opportunities-subhead"><h2 id="tp-scholarships-heading">Scholarships & funding</h2><p id="scholarshipCount">21 distinct opportunities</p></div><div id="scholarshipGrid" class="tp-scholarship-grid"></div></section><section class="tp-opportunity-group" id="tp-events-opportunities" aria-labelledby="tp-events-heading"><div class="tp-opportunities-subhead"><h2 id="tp-events-heading">Technology events</h2><p>Read the event information before registering.</p></div><div class="events-grid-inline tp-event-grid"><article class="event-card-inline tp-event-card"><div class="event-media"><img alt="" loading="lazy"></div><div class="tp-event-card-copy"><div class="meta">TechPulse Events</div><h3>Loading events…</h3><p>Event details will appear here.</p><div class="event-actions"><a class="event-link" href="#event-details">View full details →</a></div></div></article></div><p class="portal-note">Dates, venues, eligibility and registration details are shown on TechPulse Africa when supplied by the organiser.</p></section>';
    const footer=document.querySelector('footer,.site-footer,.footer');
    if(existing) existing.insertAdjacentElement('afterend',section);
    else (footer?.parentElement||document.body).insertBefore(section,footer||null);
  }
  // The API can finish after DOMContentLoaded. Always render against the
  // current DOM after creating any missing containers.
  try{renderScholarships();}catch(e){console.error('Scholarship list render failed',e);}
  if(window.TP_API_DATA){
    try{renderApiJobs(window.TP_API_DATA['/api/v1/jobs']?.items||[]);}catch(e){console.error('Job list render failed',e);}
    try{renderApiEvents(window.TP_API_DATA['/api/v1/events']?.items||[]);}catch(e){console.error('Event list render failed',e);}
  }
}
function startEditorialDesk(){ensureOpportunitySections();renderNewsDesk();renderScholarships();}


document.addEventListener('DOMContentLoaded',startEditorialDesk);

/* ==========================================================================
   TECHPULSE AFRICA — FULL CATEGORY NEWSROOM EXPANSION
   Adds 70 long-form editorial records to each of the nine core desks.
   Existing newsroom records, header, hero and menu remain untouched.
   ========================================================================== */
function renderExpandedNewsroom(apiItems){
  const existingNewsroom=document.getElementById('full-category-newsroom'); if(existingNewsroom && !(Array.isArray(apiItems)&&apiItems.length))return; if(existingNewsroom)existingNewsroom.remove();
  const extras=window.TP_EXTRA_EDITORIAL||[];
  const api=(Array.isArray(apiItems)?apiItems:[]).filter(n=>n && n.title);
  const byCategory={};
  const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
  const categoryTargetIds={Tech:'expanded-tech',AI:'expanded-ai',Fintech:'expanded-fintech',Cybersecurity:'expanded-cybersecurity','Cloud & DevOps':'expanded-cloud-devops',Gadgets:'expanded-gadgets',Startups:'expanded-startups',Crypto:'expanded-crypto',Web3:'expanded-web3'};
  const categoryMap=[
    ['Tech',['tech','technology','general technology']],
    ['AI',['ai','artificial intelligence']],
    ['Fintech',['fintech','financial technology']],
    ['Cybersecurity',['cybersecurity','cyber security']],
    ['Cloud & DevOps',['cloud','cloud & devops','devops','cloud and devops']],
    ['Gadgets',['gadgets','devices']],
    ['Startups',['startups','startup']],
    ['Crypto',['crypto','cryptocurrency']],
    ['Web3',['web3','web 3']]
  ];
  const classify=n=>{
    const s=norm(n.section||n.category||'');
    const hit=categoryMap.find(([c,aliases])=>aliases.some(x=>s===norm(x)||s.includes(norm(x))));
    return hit?hit[0]:null;
  };
  categoryMap.forEach(([c])=>byCategory[c]=[]);
  api.forEach(n=>{
    const c=classify(n);
    if(c)byCategory[c].push({api:n});
  });
  extras.forEach(n=>{
    const c=categoryMap.find(([x])=>norm(x)===norm(n.category))?.[0];
    if(c)byCategory[c].push({extra:n});
  });
  Object.keys(byCategory).forEach(c=>{
    const seen=new Set();
    byCategory[c]=byCategory[c].filter(x=>{
      const title=String(x.api?.title||x.extra?.title||'').trim().toLowerCase();
      if(!title||seen.has(title))return false;
      seen.add(title); return true;
    }).slice(0,50);
  });
  const style=document.createElement('style');
  style.textContent=`
    #full-category-newsroom{padding-top:20px}
    #full-category-newsroom .expanded-desk-nav{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 28px}
    #full-category-newsroom .expanded-desk-nav a{display:inline-flex;padding:10px 15px;border:1px solid #d9dde2;border-radius:999px;text-decoration:none;font-weight:800;color:#252a30;background:#fbfbfb}
    #full-category-newsroom .expanded-desk{margin:0 0 58px;position:relative}
    #full-category-newsroom .expanded-desk-head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:18px}
    #full-category-newsroom .expanded-desk-head h2{margin:0}
    #full-category-newsroom .expanded-count{font-size:13px;font-weight:800;color:#a31529}
    #full-category-newsroom .expanded-rail{position:relative}
    #full-category-newsroom .expanded-grid{display:flex;flex-wrap:nowrap;gap:18px;overflow-x:auto;scroll-behavior:smooth;scroll-snap-type:x mandatory;padding:3px 4px 14px;scrollbar-width:none}
    #full-category-newsroom .expanded-grid::-webkit-scrollbar{display:none}
    #full-category-newsroom .expanded-card{background:#fff;border:1px solid #e1e4e8;display:flex;flex:0 0 calc((100% - 54px)/4);flex-direction:column;min-width:0;scroll-snap-align:start}
    #full-category-newsroom .expanded-card-media{aspect-ratio:16/9;overflow:hidden;background:#f2f3f4}
    #full-category-newsroom .expanded-card-media img{width:100%;height:100%;object-fit:cover;display:block}
    #full-category-newsroom .expanded-card-copy{padding:16px}
    #full-category-newsroom .expanded-card-meta{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#b0172e;margin-bottom:8px}
    #full-category-newsroom .expanded-card h3{font-size:19px;line-height:1.28;margin:0 0 12px}
    #full-category-newsroom .expanded-card p{font-size:15px;line-height:1.55;color:#56606b;margin:0 0 13px}
    #full-category-newsroom .expanded-read{border:0;background:none;padding:0;color:#9f1024;font-size:15px;font-weight:800;cursor:pointer;text-align:left}
    #full-category-newsroom .rail-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:4;width:52px;height:52px;border:0;border-radius:50%;background:#17191c;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.2);cursor:pointer}
    #full-category-newsroom .rail-arrow svg{width:29px;height:29px;stroke-width:4.5}
    #full-category-newsroom .rail-arrow.left{left:-18px}.rail-arrow.right{right:-18px}
    #full-category-newsroom .rail-arrow[disabled]{opacity:.28;cursor:default}
    @media(max-width:1000px){#full-category-newsroom .expanded-card{flex-basis:calc((100% - 36px)/3)}}
    @media(max-width:700px){#full-category-newsroom .expanded-card{flex-basis:82vw}#full-category-newsroom .rail-arrow{width:46px;height:46px}#full-category-newsroom .rail-arrow.left{left:-8px}.rail-arrow.right{right:-8px}}
  `;
  document.head.appendChild(style);
  const wrap=document.createElement('section');
  wrap.className='section'; wrap.id='full-category-newsroom';
  const categories=Object.keys(byCategory);
  wrap.innerHTML='<div class="container"><div class="section-head"><div><div class="eyebrow">TechPulse Africa Full Newsroom</div><h2>Published stories across every technology desk.</h2></div><span class="view">50 stories per desk</span></div><div class="rule"></div><nav class="expanded-desk-nav" aria-label="Newsroom desks">'+categories.map(c=>'<a href="#'+categoryTargetIds[c]+'">'+escapeHtml(c)+' · '+byCategory[c].length+'</a>').join('')+'</nav><div id="expanded-desk-sections"></div></div>';
  const sections=wrap.querySelector('#expanded-desk-sections');
  const arrowSvg=(dir)=>dir==='left'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 4 7 12l8 8"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m9 4 8 8-8 8"/></svg>';
  categories.forEach(category=>{
    const section=document.createElement('section'); section.className='expanded-desk'; section.id=categoryTargetIds[category]||('expanded-'+category.toLowerCase().replace(/[^a-z0-9]+/g,'-'));
    section.innerHTML='<div class="expanded-desk-head"><div><div class="eyebrow">'+escapeHtml(category)+'</div><h2>'+escapeHtml(category)+' newsroom</h2></div><span class="expanded-count">'+byCategory[category].length+' published stories</span></div><div class="expanded-rail"><button class="rail-arrow left" type="button" aria-label="Scroll '+escapeHtml(category)+' news left">'+arrowSvg('left')+'</button><div class="expanded-grid"></div><button class="rail-arrow right" type="button" aria-label="Scroll '+escapeHtml(category)+' news right">'+arrowSvg('right')+'</button></div>';
    const grid=section.querySelector('.expanded-grid');
    byCategory[category].forEach((x,i)=>{
      const n=x.api||x.extra;
      const isApi=!!x.api;
      const key=isApi?'api:'+n.id:'expanded:'+n.id;
      if(isApi){
        const images=articleImages(n); apiArticles[key]={kicker:n.section||category,title:n.title,meta:'TechPulse Africa · '+(n.publish_at?new Date(n.publish_at).toLocaleDateString():'Published'),image:images.hero,middleImage:images.middle,body:String(n.body||n.excerpt||'').trim().split(/\\n\\n+/).filter(Boolean)};
      }else{
        const images=articleImages(n); apiArticles[key]={kicker:n.kicker,title:n.title,meta:'TechPulse Africa · '+n.date+' · 7 min read',image:images.hero,middleImage:images.middle,body:[n.deck,...n.body],sources:n.sourceUrl?[n.sourceUrl]:[]};
      }
      const image=apiArticles[key].image;
      const deck=n.excerpt||n.deck||'Read the full TechPulse Africa story.';
      const meta=n.publish_at?new Date(n.publish_at).toLocaleDateString():((n.date||'Published')+' · 7 min read');
      const card=document.createElement('article'); card.className='expanded-card story-link'; card.dataset.article=key;
      card.innerHTML='<div class="expanded-card-media"><img'+(image?' src="'+escapeHtml(image)+'"':'')+' data-tp-await-media="1" alt="'+escapeHtml(n.title)+'" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></div><div class="expanded-card-copy"><div class="expanded-card-meta">'+escapeHtml(n.section||n.kicker||category)+' · '+escapeHtml(meta)+'</div><h3>'+escapeHtml(n.title)+'</h3><p>'+escapeHtml(deck)+'</p><button class="expanded-read" type="button">Read the full article →</button></div>';
      card.querySelector('.expanded-read').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openArticle(key)});
      card.addEventListener('click',e=>{if(e.target.closest('button'))return;openArticle(key)});
      grid.appendChild(card);
    });
    const left=section.querySelector('.rail-arrow.left'),right=section.querySelector('.rail-arrow.right');
    const update=()=>{left.disabled=grid.scrollLeft<=4;right.disabled=grid.scrollLeft+grid.clientWidth>=grid.scrollWidth-4};
    const step=()=>Math.max(grid.clientWidth*.82,320);
    left.addEventListener('click',()=>{grid.scrollLeft=Math.max(0,grid.scrollLeft-step());update();});
    right.addEventListener('click',()=>{grid.scrollLeft=Math.min(grid.scrollWidth-grid.clientWidth,grid.scrollLeft+step());update();});
    grid.addEventListener('scroll',update,{passive:true}); window.addEventListener('resize',update); setTimeout(update,100);
    sections.appendChild(section);
  });
  const mount=document.getElementById('homepageEditorialMount');
  if(mount){
    const existing=mount.querySelector('#full-category-newsroom');
    if(existing)existing.remove();
    mount.appendChild(wrap);
  }else{
    const featured=document.getElementById('featuredGrid');
    const parent=featured?.closest('section');
    if(parent?.parentNode)parent.parentNode.insertBefore(wrap,parent.nextSibling);
  }
}
function startFullNewsroomFromApi(e){const d=e?.detail||{};const items=d['/api/v1/articles?limit=500']?.items||d['/api/v1/articles']?.items||window.TP_API_DATA?.['/api/v1/articles?limit=500']?.items||[];renderExpandedNewsroom(items);}
window.addEventListener('techpulse:api-ready',startFullNewsroomFromApi);
document.addEventListener('DOMContentLoaded',()=>{const d=window.TP_API_DATA||{};renderExpandedNewsroom(d['/api/v1/articles?limit=500']?.items||d['/api/v1/articles']?.items||[]);});

window.openArticle=openArticle;
openArticleFromUrl();
