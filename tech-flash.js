/* TechPulse Africa — accessible Tech News Flash */
(function(){
  const items=[
    {source:"TechAfrica News",time:"Today",title:"NITDA and NDPC strengthen collaboration on Nigeria’s data governance",url:"https://techafricanews.com/2026/09/29/nitda-and-ndpc-strengthen-collaboration-on-nigerias-data-governance/"},
    {source:"Tech Review Africa",time:"Today",title:"NCC opens inaugural Nigeria Digital Connectivity Investment Forum in Abuja",url:"https://techreviewafrica.com/news/7503/ncc-opens-inaugural-nigeria-digital-connectivity-investment-forum-in-abuja"},
    {source:"Tech Review Africa",time:"Today",title:"MTN Group Foundation and Gates Foundation launch AI-enabled maternal health initiative in Nigeria",url:"https://techreviewafrica.com/news/7496/mtn-group-foundation-gates-foundation-launch-ai-enabled-maternal-health-initiative-in-nigeria"},
    {source:"TechCabal",time:"Today",title:"How Lagos yellow buses became the star of a Nigerian video game",url:"https://techcabal.com/2026/09/29/how-a-berlin-based-developer-turned-lagos-traffic-into-a-viral-game/"},
    {source:"TechAfrica News",time:"Yesterday",title:"Meta launches Enterprise Platform to expand AI services for businesses",url:"https://techafricanews.com/2026/09/29/meta-launches-enterprise-platform-to-expand-ai-services-for-businesses/"},
    {source:"Reuters",time:"Today",title:"OpenAI takes on Meta with always-on dots agents in autonomous AI push",url:"https://www.reuters.com/business/openai-takes-meta-with-always-on-dots-agent-enterprise-ai-push-2026-09-29/"},
    {source:"Reuters",time:"Today",title:"Google challenges EU orders to open up to AI and search-engine rivals",url:"https://www.reuters.com/business/google-challenges-eu-orders-open-up-ai-search-engine-rivals-2026-09-29/"}
  ];
  const ROTATION_MS=25000;
  const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches===true;
  function init(){
    const source=document.getElementById("techFlashSource"),time=document.getElementById("techFlashTime"),title=document.getElementById("techFlashTitle"),link=document.getElementById("techFlashLink"),prev=document.getElementById("techFlashPrev"),next=document.getElementById("techFlashNext"),pause=document.getElementById("techFlashPause"),bar=document.getElementById("techFlashBar"),status=document.getElementById("techFlashStatus");
    if(!source||!time||!title||!link||!prev||!next||!pause||!bar)return;
    let index=0,timer=null,userPaused=reducedMotion,hoverPaused=false,focusPaused=false;
    const canRotate=()=>!userPaused&&!hoverPaused&&!focusPaused&&!reducedMotion;
    const isPaused=()=>userPaused||hoverPaused||focusPaused||reducedMotion;
    const announce=message=>{if(status)status.textContent=message};
    function restartCrawl(){title.classList.add("tp-flash-reset");void title.offsetWidth;title.classList.remove("tp-flash-reset")}
    function render(announceChange=false){
      const item=items[index];
      source.textContent=item.source;time.textContent=item.time;title.textContent=item.title;link.href=item.url;link.setAttribute("aria-label",item.title);
      bar.classList.toggle("is-paused",isPaused());
      pause.textContent=isPaused()?"▶":"Ⅱ";
      pause.setAttribute("aria-label",isPaused()?"Start automatic flash headlines":"Pause automatic flash headlines");
      pause.title=isPaused()?"Start automatic flash headlines":"Pause automatic flash headlines";
      restartCrawl();
      if(announceChange)announce("Headline "+(index+1)+" of "+items.length+": "+item.title);
    }
    function schedule(){clearTimeout(timer);if(canRotate())timer=setTimeout(()=>move(1,true),ROTATION_MS)}
    function move(step,announceChange=false){index=(index+step+items.length)%items.length;render(announceChange);schedule()}
    pause.addEventListener("click",()=>{const wasPaused=isPaused();if(wasPaused){userPaused=false;focusPaused=false;hoverPaused=false}else{userPaused=true}render(true);schedule()});
    prev.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();move(-1,true)});
    next.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();move(1,true)});
    bar.addEventListener("mouseenter",()=>{hoverPaused=true;bar.classList.add("is-paused");clearTimeout(timer)});
    bar.addEventListener("mouseleave",()=>{hoverPaused=false;render(false);schedule()});
    bar.addEventListener("focusin",()=>{focusPaused=true;bar.classList.add("is-paused");clearTimeout(timer)});
    bar.addEventListener("focusout",event=>{if(!bar.contains(event.relatedTarget)){focusPaused=false;render(false);schedule()}});
    document.addEventListener("keydown",event=>{
      if(event.key!=="Escape")return;
      if(!bar.matches(":hover")&&!(document.activeElement&&bar.contains(document.activeElement)))return;
      userPaused=!userPaused;render(true);schedule();
    });
    render(false);schedule();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();