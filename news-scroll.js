/* TechPulse Africa — Trending Now editorial rail only.
 * Tech News Flash is intentionally not touched by this module.
 */
(function(){
  const NS="tp-trending-rail";
  const SVG={
    left:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.8 5.2 8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.2 5.2 16 12l-6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function addStyles(){
    if(document.getElementById(NS+"-style"))return;
    const s=document.createElement("style");s.id=NS+"-style";
    s.textContent=`
      .tp-trending-rail-wrap{position:relative;margin-top:0}
      .tp-trending-rail-wrap #trendingGrid{display:flex!important;flex-wrap:nowrap!important;grid-template-columns:none!important;overflow-x:auto!important;overflow-y:hidden!important;gap:18px!important;padding:2px 4px 18px!important;margin:0!important;scrollbar-width:none!important;scroll-behavior:smooth!important;scroll-snap-type:x proximity!important;-webkit-overflow-scrolling:touch!important;overscroll-behavior-x:contain!important}
      .tp-trending-rail-wrap #trendingGrid::-webkit-scrollbar{display:none!important}
      .tp-category-rail-wrap .editorial-grid{display:flex!important;flex-wrap:nowrap!important;grid-template-columns:none!important;overflow-x:auto!important;overflow-y:hidden!important;gap:18px!important;padding:2px 4px 18px!important;margin:0!important;scrollbar-width:none!important;scroll-behavior:smooth!important;scroll-snap-type:x proximity!important;-webkit-overflow-scrolling:touch!important;overscroll-behavior-x:contain!important}
      .tp-category-rail-wrap .editorial-grid::-webkit-scrollbar{display:none!important}
      .tp-category-rail-wrap .editorial-grid>.editorial-flip-card{flex:0 0 clamp(285px,31vw,360px)!important;width:clamp(285px,31vw,360px)!important;min-width:clamp(285px,31vw,360px)!important;scroll-snap-align:start!important}
      @media(max-width:700px){.tp-category-rail-wrap .editorial-grid{gap:12px!important;padding-bottom:14px!important}.tp-category-rail-wrap .editorial-grid>.editorial-flip-card{flex-basis:82vw!important;width:82vw!important;min-width:82vw!important}}
      .tp-trending-rail-wrap #trendingGrid>.editorial-flip-card{flex:0 0 clamp(285px,31vw,360px)!important;width:clamp(285px,31vw,360px)!important;min-width:clamp(285px,31vw,360px)!important;scroll-snap-align:start!important}
      .tp-trending-controls{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 14px;min-height:48px}
      .tp-trending-position{font-size:12px;font-weight:850;letter-spacing:.055em;text-transform:uppercase;color:#707982;white-space:nowrap}
      .tp-trending-buttons{display:flex;align-items:center;gap:9px}
      .tp-trending-arrow{width:48px;height:48px;border:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#4169e1;color:#fff;cursor:pointer;box-shadow:0 7px 18px rgba(65,105,225,.25);transition:background .18s ease,transform .18s ease,opacity .18s ease,box-shadow .18s ease}
      .tp-trending-arrow:hover{background:#3158d3;transform:translateY(-1px);box-shadow:0 9px 20px rgba(65,105,225,.3)}
      .tp-trending-arrow:active{transform:translateY(0)}
      .tp-trending-arrow:focus-visible{outline:3px solid rgba(65,105,225,.32);outline-offset:3px}
      .tp-trending-arrow[disabled]{opacity:.42;cursor:not-allowed;transform:none;box-shadow:none}
      .tp-trending-arrow svg{width:22px;height:22px;display:block}
      @media(max-width:700px){.tp-trending-rail-wrap #trendingGrid{gap:12px!important;padding-bottom:14px!important}.tp-trending-rail-wrap #trendingGrid>.editorial-flip-card{flex-basis:82vw!important;width:82vw!important;min-width:82vw!important}.tp-trending-controls{margin-bottom:12px}.tp-trending-arrow{width:46px;height:46px}.tp-trending-position{font-size:10px}}
    `;
    document.head.appendChild(s);
  }
  function makeRail(grid){
    if(!grid||grid.dataset.tpTrendingRail==="true")return;
    const parent=grid.parentElement;if(!parent)return;
    grid.dataset.tpTrendingRail="true";grid.setAttribute("aria-live","off");
    const wrap=document.createElement("section");wrap.className="tp-trending-rail-wrap";wrap.setAttribute("role","region");wrap.setAttribute("aria-roledescription","carousel");wrap.setAttribute("aria-labelledby","trendingNowTitle");parent.insertBefore(wrap,grid);wrap.appendChild(grid);
    const controls=document.createElement("div");controls.className="tp-trending-controls";controls.setAttribute("role","toolbar");controls.setAttribute("aria-label","Trending stories navigation");
    const position=document.createElement("span");position.className="tp-trending-position";position.setAttribute("aria-live","polite");position.setAttribute("aria-atomic","true");
    const buttons=document.createElement("div");buttons.className="tp-trending-buttons";
    const prev=document.createElement("button");prev.type="button";prev.className="tp-trending-arrow";prev.setAttribute("aria-label","Previous trending stories");prev.innerHTML=SVG.left;
    const next=document.createElement("button");next.type="button";next.className="tp-trending-arrow";next.setAttribute("aria-label","Next trending stories");next.innerHTML=SVG.right;
    buttons.append(prev,next);controls.append(position,buttons);wrap.insertBefore(controls,grid);
    const cards=()=>Array.from(grid.children).filter(el=>el.nodeType===1);
    const maxScroll=()=>Math.max(0,grid.scrollWidth-grid.clientWidth);
    const step=()=>{const first=cards()[0];if(!first)return Math.max(280,Math.min(grid.clientWidth*.82,420));const gap=parseFloat(getComputedStyle(grid).columnGap||getComputedStyle(grid).gap||"0")||0;return first.getBoundingClientRect().width+gap};
    function updatePosition(){
      const list=cards(),total=list.length;
      if(!total){position.textContent="Loading stories…";controls.hidden=false;return}
      controls.hidden=false;
      const left=grid.scrollLeft;let first=0;
      for(let i=0;i<list.length;i++){if(list[i].offsetLeft+list[i].offsetWidth>left+2){first=i;break}first=i}
      let last=first;const viewportRight=left+grid.clientWidth-2;
      for(let i=first;i<list.length;i++){last=i;if(list[i].offsetLeft+list[i].offsetWidth>=viewportRight)break}
      position.textContent=String(first+1).padStart(2,"0")+"–"+String(Math.min(total,last+1)).padStart(2,"0")+" / "+total;
      prev.disabled=left<=2;next.disabled=left>=maxScroll()-2;
      prev.setAttribute("aria-disabled",String(prev.disabled));next.setAttribute("aria-disabled",String(next.disabled));
    }
    function moveBy(direction){const distance=step();const target=Math.max(0,Math.min(maxScroll(),grid.scrollLeft+direction*distance));grid.scrollTo({left:target,behavior:"smooth"});}
    prev.addEventListener("click",()=>moveBy(-1));next.addEventListener("click",()=>moveBy(1));
    grid.addEventListener("keydown",event=>{if(event.key==="ArrowLeft"){event.preventDefault();moveBy(-1)}if(event.key==="ArrowRight"){event.preventDefault();moveBy(1)}if(event.key==="Home"){event.preventDefault();grid.scrollTo({left:0,behavior:"smooth"})}if(event.key==="End"){event.preventDefault();grid.scrollTo({left:maxScroll(),behavior:"smooth"})}});
    grid.addEventListener("scroll",updatePosition,{passive:true});
    if("ResizeObserver" in window)new ResizeObserver(updatePosition).observe(grid);
    const observer=new MutationObserver(()=>requestAnimationFrame(updatePosition));observer.observe(grid,{childList:true,subtree:true});grid._tpTrendingObserver=observer;
    requestAnimationFrame(updatePosition);
  }
  function init(){addStyles();makeRail(document.getElementById("trendingGrid"))}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();

/* Featured newsroom rail: independently navigable, with the same reliable arrow behavior. */
(function(){
  const NS="tp-featured-rail";
  const SVG={
    left:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.8 5.2 8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.2 5.2 16 12l-6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function addStyles(){
    if(document.getElementById(NS+"-style"))return;
    const style=document.createElement("style");style.id=NS+"-style";
    style.textContent=`
      .tp-featured-rail-wrap{position:relative;margin-top:0}
      .tp-featured-rail-wrap #featuredGrid{display:flex!important;flex-wrap:nowrap!important;grid-template-columns:none!important;overflow-x:auto!important;overflow-y:hidden!important;gap:18px!important;padding:2px 4px 20px!important;margin:0!important;scrollbar-width:none!important;scroll-behavior:smooth!important;scroll-snap-type:x mandatory!important;-webkit-overflow-scrolling:touch!important;overscroll-behavior-x:contain!important}
      .tp-featured-rail-wrap #featuredGrid::-webkit-scrollbar{display:none!important}
      .tp-featured-rail-wrap #featuredGrid>.featured-card{flex:0 0 clamp(290px,32vw,390px)!important;width:clamp(290px,32vw,390px)!important;min-width:clamp(290px,32vw,390px)!important;scroll-snap-align:start!important;height:auto!important}
      .tp-featured-rail-wrap .tp-featured-controls{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 14px;min-height:48px}
      .tp-featured-rail-wrap .tp-featured-position{font-size:12px;font-weight:850;letter-spacing:.055em;text-transform:uppercase;color:#707982;white-space:nowrap}
      .tp-featured-rail-wrap .tp-featured-buttons{display:flex;align-items:center;gap:9px}
      .tp-featured-rail-wrap .tp-featured-arrow{width:48px;height:48px;border:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#4169e1;color:#fff;cursor:pointer;box-shadow:0 7px 18px rgba(65,105,225,.25);transition:background .18s ease,transform .18s ease,opacity .18s ease,box-shadow .18s ease}
      .tp-featured-rail-wrap .tp-featured-arrow:hover{background:#3158d3;transform:translateY(-1px);box-shadow:0 9px 20px rgba(65,105,225,.3)}
      .tp-featured-rail-wrap .tp-featured-arrow:focus-visible{outline:3px solid rgba(65,105,225,.32);outline-offset:3px}
      .tp-featured-rail-wrap .tp-featured-arrow[disabled]{opacity:.38;cursor:not-allowed;transform:none;box-shadow:none}
      .tp-featured-rail-wrap .tp-featured-arrow svg{width:22px;height:22px;display:block}
      @media(max-width:700px){.tp-featured-rail-wrap #featuredGrid{gap:12px!important;padding-bottom:14px!important}.tp-featured-rail-wrap #featuredGrid>.featured-card{flex-basis:84vw!important;width:84vw!important;min-width:84vw!important}.tp-featured-rail-wrap .tp-featured-controls{margin-bottom:12px}.tp-featured-rail-wrap .tp-featured-arrow{width:44px;height:44px}.tp-featured-rail-wrap .tp-featured-position{font-size:10px}}
      @media(prefers-reduced-motion:reduce){.tp-featured-rail-wrap #featuredGrid{scroll-behavior:auto!important}}
    `;
    document.head.appendChild(style);
  }
  function makeRail(grid){
    if(!grid||grid.dataset.tpFeaturedRail==="true")return;
    const parent=grid.parentElement;if(!parent)return;
    grid.dataset.tpFeaturedRail="true";grid.setAttribute("aria-label","Featured news stories");
    const wrap=document.createElement("section");wrap.className="tp-featured-rail-wrap";wrap.setAttribute("role","region");wrap.setAttribute("aria-roledescription","carousel");wrap.setAttribute("aria-label","Featured news carousel");
    parent.insertBefore(wrap,grid);wrap.appendChild(grid);
    const controls=document.createElement("div");controls.className="tp-featured-controls";controls.setAttribute("role","toolbar");controls.setAttribute("aria-label","Featured news navigation");
    const position=document.createElement("span");position.className="tp-featured-position";position.setAttribute("aria-live","polite");position.setAttribute("aria-atomic","true");
    const buttons=document.createElement("div");buttons.className="tp-featured-buttons";
    const prev=document.createElement("button");prev.type="button";prev.className="tp-featured-arrow";prev.setAttribute("aria-label","Previous featured news");prev.innerHTML=SVG.left;
    const next=document.createElement("button");next.type="button";next.className="tp-featured-arrow";next.setAttribute("aria-label","Next featured news");next.innerHTML=SVG.right;
    buttons.append(prev,next);controls.append(position,buttons);wrap.insertBefore(controls,grid);
    const cards=()=>Array.from(grid.children).filter(el=>el.nodeType===1);
    const maxScroll=()=>Math.max(0,grid.scrollWidth-grid.clientWidth);
    const step=()=>{const first=cards()[0];if(!first)return Math.max(280,grid.clientWidth*.8);const gap=parseFloat(getComputedStyle(grid).gap||"0")||0;return first.getBoundingClientRect().width+gap};
    function update(){
      const list=cards(),total=list.length,left=grid.scrollLeft;
      if(!total){position.textContent="Loading featured stories…";prev.disabled=true;next.disabled=true;return}
      let first=0;for(let i=0;i<list.length;i++){if(list[i].offsetLeft+list[i].offsetWidth>left+2){first=i;break}first=i}
      let last=first;const right=left+grid.clientWidth-2;
      for(let i=first;i<list.length;i++){last=i;if(list[i].offsetLeft+list[i].offsetWidth>=right)break}
      position.textContent=String(first+1).padStart(2,"0")+"–"+String(Math.min(total,last+1)).padStart(2,"0")+" / "+total+" STORIES";
      prev.disabled=left<=2;next.disabled=left>=maxScroll()-2;
      prev.setAttribute("aria-disabled",String(prev.disabled));next.setAttribute("aria-disabled",String(next.disabled));
    }
    function move(direction){grid.scrollTo({left:Math.max(0,Math.min(maxScroll(),grid.scrollLeft+direction*step())),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}
    prev.addEventListener("click",()=>move(-1));next.addEventListener("click",()=>move(1));
    grid.addEventListener("keydown",event=>{if(event.key==="ArrowLeft"){event.preventDefault();move(-1)}if(event.key==="ArrowRight"){event.preventDefault();move(1)}if(event.key==="Home"){event.preventDefault();grid.scrollTo({left:0,behavior:"smooth"})}if(event.key==="End"){event.preventDefault();grid.scrollTo({left:maxScroll(),behavior:"smooth"})}});
    grid.addEventListener("scroll",update,{passive:true});
    if("ResizeObserver" in window)new ResizeObserver(update).observe(grid);
    new MutationObserver(()=>requestAnimationFrame(update)).observe(grid,{childList:true});
    requestAnimationFrame(update);
  }
  function init(){
    addStyles();
    const attempt=()=>{const grid=document.getElementById("featuredGrid");if(grid)makeRail(grid)};
    attempt();
    new MutationObserver(attempt).observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();

/* Apply the same flip-through rail to every editorial news category grid as it appears. */
(function(){
  function enhanceCategoryRails(){
    document.querySelectorAll('.editorial-grid').forEach(grid=>{
      if(grid.id==='trendingGrid'||grid.id==='featuredGrid')return;
      if(!grid.querySelector('.editorial-flip-card'))return;
      if(grid.dataset.tpCategoryRail==='true')return;
      grid.dataset.tpCategoryRail='true';
      const parent=grid.parentElement;if(!parent)return;
      const wrap=document.createElement('section');wrap.className='tp-trending-rail-wrap tp-category-rail-wrap';wrap.setAttribute('role','region');wrap.setAttribute('aria-roledescription','carousel');
      wrap.setAttribute('aria-label',(grid.getAttribute('aria-label')||grid.id.replace(/Grid$/,'').replace(/[-_]/g,' ')||'Category')+' stories carousel');
      parent.insertBefore(wrap,grid);wrap.appendChild(grid);
      const controls=document.createElement('div');controls.className='tp-trending-controls';controls.setAttribute('role','toolbar');controls.setAttribute('aria-label','Category stories navigation');
      const position=document.createElement('span');position.className='tp-trending-position';position.setAttribute('aria-live','polite');
      const buttons=document.createElement('div');buttons.className='tp-trending-buttons';
      const prev=document.createElement('button');prev.type='button';prev.className='tp-trending-arrow';prev.setAttribute('aria-label','Previous category stories');prev.innerHTML=SVG.left;
      const next=document.createElement('button');next.type='button';next.className='tp-trending-arrow';next.setAttribute('aria-label','Next category stories');next.innerHTML=SVG.right;
      buttons.append(prev,next);controls.append(position,buttons);wrap.insertBefore(controls,grid);
      const cards=()=>Array.from(grid.children).filter(el=>el.nodeType===1);
      const max=()=>Math.max(0,grid.scrollWidth-grid.clientWidth);
      const step=()=>{const card=cards()[0];return card?card.getBoundingClientRect().width+(parseFloat(getComputedStyle(grid).gap)||0):Math.max(280,grid.clientWidth*.8)};
      function update(){const list=cards();if(!list.length){position.textContent='Loading stories…';return}let first=0;while(first<list.length&&list[first].offsetLeft+list[first].offsetWidth<=grid.scrollLeft+2)first++;first=Math.min(first,list.length-1);position.textContent=String(first+1).padStart(2,'0')+' / '+list.length;prev.disabled=grid.scrollLeft<=2;next.disabled=grid.scrollLeft>=max()-2}
      prev.addEventListener('click',()=>grid.scrollTo({left:Math.max(0,grid.scrollLeft-step()),behavior:'smooth'}));
      next.addEventListener('click',()=>grid.scrollTo({left:Math.min(max(),grid.scrollLeft+step()),behavior:'smooth'}));
      grid.addEventListener('scroll',update,{passive:true});
      if('ResizeObserver'in window)new ResizeObserver(update).observe(grid);
      new MutationObserver(()=>requestAnimationFrame(update)).observe(grid,{childList:true});
      requestAnimationFrame(update);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhanceCategoryRails,{once:true});else enhanceCategoryRails();
  new MutationObserver(()=>enhanceCategoryRails()).observe(document.documentElement,{childList:true,subtree:true});
})();
