/* TechPulse Africa global image uniqueness guard.
 * First occurrence of a source is retained; later repeats are suppressed.
 * No synthetic artwork or fake photos are generated.
 */
(function(){
  const seen = new Set();
  let scheduled = false;
  const excluded = '.brand,.brand-mark,.footer-full-logo,.footer-brand-lockup,.cat-visual,.iconbtn,.social-links,.social-icons,.social-row,.header-icon,[aria-hidden="true"]';
  const protectedCover = '.cover-story,.hero-story,.hero-news,.cover-stories,.tp-cover-stories,.featured-cover';
  function canonical(src){
    try { const u = new URL(src, location.href); return u.hostname.toLowerCase()+u.pathname; }
    catch (_) { return String(src||'').split('?')[0].split('#')[0]; }
  }
  function scan(){
    seen.clear();
    document.querySelectorAll('img').forEach(img=>{
      // Decode asynchronously; load first-screen images eagerly and defer distant media.
      if(!img.hasAttribute('decoding')) img.decoding='async';
      if(!img.hasAttribute('loading')){
        const rect=img.getBoundingClientRect();
        const nearViewport=rect.top < (window.innerHeight||800)*1.25 && rect.bottom > -100;
        img.loading=nearViewport?'eager':'lazy';
      }
      const src=img.currentSrc||img.getAttribute('src')||'';
      if(!src || src.startsWith('data:') || img.closest(excluded)) return;
      const key=canonical(src);
      if(!seen.has(key)){seen.add(key);return;}
      // Duplicate URLs are diagnostics only. Never hide an image/card: that caused
      // visible blank media slots and made repeated API records look broken.
      img.dataset.tpDuplicateImage='1';
      img.dataset.tpDuplicateImageSource=key;
    });
  }
  function queue(){
    if(scheduled) return;
    scheduled=true;
    setTimeout(()=>{scheduled=false;scan();},180);
  }
  window.TP_SITE_IMAGE_UNIQUENESS={scan};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',queue,{once:true});
  else queue();
  new MutationObserver(queue).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','srcset']});
  window.addEventListener('techpulse:api-ready',queue);
  window.addEventListener('techpulse:articles-indexed',queue);
})();