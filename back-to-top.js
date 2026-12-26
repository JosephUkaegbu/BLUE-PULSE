/* TechPulse Africa — accessible floating back-to-top control. */
(()=> {
  if(document.getElementById('tp-back-to-top'))return;
  const style=document.createElement('style');
  style.id='tp-back-to-top-style';
  style.textContent=`
  #tp-back-to-top{position:fixed;right:22px;bottom:24px;z-index:1200;width:42px;height:42px;border:0;border-radius:50%;display:grid;place-items:center;background:#2563eb;color:#fff;box-shadow:0 3px 10px rgba(0,0,0,.18);cursor:pointer;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s ease,transform .2s ease,background .2s ease,visibility .2s}
  #tp-back-to-top.tp-visible{opacity:.68;visibility:visible;transform:translateY(0)}
  #tp-back-to-top:hover{background:#174fc4;opacity:1;box-shadow:0 5px 14px rgba(0,0,0,.24)}
  #tp-back-to-top:focus-visible{outline:3px solid #2563eb;outline-offset:4px}
  #tp-back-to-top svg{width:22px;height:22px;display:block}
  @media(max-width:700px){#tp-back-to-top{right:16px;bottom:calc(82px + env(safe-area-inset-bottom));width:40px;height:40px}}
  @media(prefers-reduced-motion:reduce){#tp-back-to-top{transition:none}}`;
  document.head.appendChild(style);
  const b=document.createElement('button');
  b.id='tp-back-to-top';b.type='button';b.setAttribute('aria-label','Back to top');b.title='Back to top';b.setAttribute('aria-hidden','true');b.tabIndex=-1;
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(b);
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking=false;
  const update=()=>{const show=window.scrollY>560;b.classList.toggle('tp-visible',show);b.setAttribute('aria-hidden',String(!show));b.tabIndex=show?0:-1;ticking=false};
  window.addEventListener('scroll',()=>{if(!ticking){window.requestAnimationFrame(update);ticking=true}},{passive:true});
  window.addEventListener('resize',update,{passive:true});
  b.addEventListener('click',()=>{window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});const target=document.querySelector('header, h1, main');if(target){if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');setTimeout(()=>target.focus({preventScroll:true}),reduced()?0:350)}});
  update();
})();