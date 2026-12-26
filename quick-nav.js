/* TechPulse Africa — scroll quick navigation */
(function(){
  const nav=document.getElementById('tpQuickNav');
  const search=document.getElementById('tpQuickSearch');
  if(!nav)return;
  let ticking=false;
  function sync(){
    nav.classList.toggle('is-visible',window.scrollY>140);
    ticking=false;
  }
  window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(sync);ticking=true}},{passive:true});
  sync();

  if(search){
    search.addEventListener('click',()=>{
      const headerSearch=document.getElementById('searchOpen');
      if(headerSearch) headerSearch.click();
      else window.scrollTo({top:0,behavior:'smooth'});
    });
  }

  nav.querySelectorAll('a[href^="#"]').forEach(a=>{
    a.addEventListener('click',()=>{});
  });
})();