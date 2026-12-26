/* TechPulse Africa — editorial newsroom homepage */
(function(){
const $=s=>document.querySelector(s), E=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])), A=v=>E(v).replace(/'/g,'&#39;');
const data=()=>window.TP_API_DATA?.['/api/v1/articles?limit=500']?.items||window.TP_API_DATA?.['/api/v1/articles']?.items||[];
const jobs=()=>window.TP_API_DATA?.['/api/v1/jobs']?.items||[];const events=()=>window.TP_API_DATA?.['/api/v1/events']?.items||[];
const title=n=>String(n?.title||'').trim(), sec=n=>String(n?.section||n?.category||'Tech').trim();
const text=n=>String(n?.body||n?.excerpt||'').replace(/https?:\/\/[^\s]+/g,'').replace(/\[[^\]]*\]/g,' ').replace(/\s+/g,' ').trim();
const deck=n=>String(n?.excerpt||text(n)).replace(/\s+/g,' ').trim().slice(0,230);
const date=n=>n?.publish_at?new Date(n.publish_at).toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'}):'Published';
const mins=n=>Math.max(3,Math.round(text(n).split(/\s+/).filter(Boolean).length/220));
const id=n=>String(n?.id||n?.slug||title(n)), low=n=>(title(n)+' '+sec(n)+' '+String(n?.tags||'')).toLowerCase();
const classify=n=>{const s=low(n);if(/\bai\b|artificial intelligence|machine learning|generative ai/.test(s))return'AI';if(/fintech|payment|banking|digital finance/.test(s))return'Fintech';if(/cyber|security|privacy|ransomware|fraud/.test(s))return'Cybersecurity';if(/gadget|smartphone|laptop|device|hardware|samsung|apple|phone/.test(s))return'Gadgets & Digital Life';if(/startup|founder|venture|funding|investment|business/.test(s))return'Business & Startups';if(/cloud|devops|infrastructure|telecom|network|data center/.test(s))return'Infrastructure';if(/crypto|blockchain|web3/.test(s))return'Web3 & Crypto';return'Africa in Tech'};
const africa=n=>/nigeria|lagos|africa|kenya|ghana|rwanda|south africa|egypt|tanzania|uganda|ethiopia|senegal|morocco/.test(low(n));
const people=n=>/founder|developer|engineer|ceo|cto|builder|entrepreneur|creator|profile|interview/.test(low(n));
const explain=n=>/\bwhat is\b|\bhow does\b|\bhow to\b|\bwhy does\b|explainer|guide|understanding/.test(title(n).toLowerCase());
const analysis=n=>/analysis|opinion|deep dive|special report|investigation|review/.test(low(n))||text(n).length>2600;
const sorted=arr=>[...(arr||[])].filter(n=>title(n)).sort((a,b)=>new Date(b.publish_at||b.created_at||0)-new Date(a.publish_at||a.created_at||0));
const take=(arr,pred,count,used)=>{const out=[];for(const n of arr){if(out.length>=count)break;const k=id(n);if(used?.has(k)||!pred(n))continue;if(used)used.add(k);out.push(n)}return out};
function reg(n){const k='api:'+id(n);window.apiArticles=window.apiArticles||{};const im=window.articleImages?.(n)||{hero:n.hero||n.image||'',middle:n.middle_image||''};window.apiArticles[k]={kicker:sec(n),title:title(n),meta:[n.author,date(n),mins(n)+' min read'].filter(Boolean).join(' · '),image:im.hero||n.hero||n.image||'',middleImage:im.middle||n.middle_image||'',body:String(n.body||n.excerpt||'').split(/\n\n+/).map(x=>x.trim()).filter(Boolean),sources:n.source_url?[n.source_url]:[]};return k}
function card(n,cls=''){const k=reg(n),a=window.apiArticles[k];return'<a class="tp-news-card '+cls+'" href="?article='+encodeURIComponent(k)+'" data-article="'+A(k)+'"><div class="tp-news-card-media"><img'+(a.image?' src="'+A(a.image)+'"':'')+' data-tp-await-media="1" alt="'+A(title(n))+'" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="tp-card-arrow">↗</span></div><div class="tp-news-card-copy"><span class="tp-meta">'+E(sec(n))+'</span><h3>'+E(title(n))+'</h3><p>'+E(deck(n))+'</p><span class="tp-read">Read the full story →</span></div></a>'}
function desk(idn,kicker,heading,items,cls=''){if(!items.length)return'';return'<section class="tp-newsroom-desk" id="'+idn+'"><div class="tp-desk-heading"><div><div class="tp-curation-label">'+E(kicker)+'</div><h2>'+E(heading)+'</h2></div><span>'+items.length+' selected stories</span></div><div class="tp-story-grid '+cls+'">'+items.map(n=>card(n)).join('')+'</div></section>'}
function trend(items){return'<section class="tp-newsroom-desk" id="trending-now"><div class="tp-desk-heading"><div><div class="tp-curation-label">02 · Fast signal</div><h2>Trending Now</h2></div><span>8 stories</span></div><div class="tp-trending-list">'+items.map((n,i)=>{const k=reg(n);return'<a class="tp-trend-row" href="?article='+encodeURIComponent(k)+'" data-article="'+A(k)+'"><span class="tp-trend-bullet" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="2.2"/></svg></span><span class="tp-trend-title">'+E(title(n))+'</span><span class="tp-trend-meta">'+E(sec(n))+' · '+mins(n)+' min</span><span>↗</span></a>'}).join('')+'</div></section>'}
const TP_EVENT_DESK=[
 {title:"Central Africa Peering Forum (CAPF) 2026",date:"30 Sep – 1 Oct 2026",place:"Yaoundé, Cameroon",category:"Connectivity",url:"https://tech.africa/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/events/?tp=capf2026"},
 {title:"Africa HealthTech Summit 2026",date:"30 Sep – 2 Oct 2026",place:"Kigali, Rwanda",category:"HealthTech",url:"https://techafricanews.com/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://techafricanews.com/events/?tp=healthtech2026"},
 {title:"CyFrica 2026",date:"8 Oct 2026",place:"Eko Convention Center, Lagos",category:"Cybersecurity",url:"https://www.techarena.co.ke/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://www.techarena.co.ke/events/?tp=cyfrica2026"},
 {title:"Africa Fintech and Banking Summit Nairobi 2026",date:"8–9 Oct 2026",place:"Nairobi, Kenya",category:"Fintech",url:"https://www.techarena.co.ke/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://www.techarena.co.ke/events/?tp=fintechnairobi2026"},
 {title:"ETHLagos 2026",date:"8–10 Oct 2026",place:"Lagos, Nigeria",category:"Blockchain & Web3",url:"https://ethlagos.ng/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://ethlagos.ng/?tp=ethlagos2026"},
 {title:"2026 AfICTA Summit",date:"12–16 Oct 2026",place:"Abuja, Nigeria · Hybrid",category:"Digital Policy",url:"https://aficta.africa/summit2026",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://aficta.africa/summit2026?tp=aficta2026"},
 {title:"Global Tech Career Summit 2026",date:"15–17 Oct 2026",place:"Lagos, Nigeria",category:"Careers & Skills",url:"https://globaltechcareersummit.com/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://globaltechcareersummit.com/?tp=gtcs2026"},
 {title:"SMFest Abuja 2026",date:"17–18 Oct 2026",place:"FWC Wuye, Abuja",category:"Social Media & Tech",url:"https://smfest.org/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://smfest.org/?tp=smfest2026"},
 {title:"Arewa Tech Fest – The Lagos Exchange",date:"21–22 Oct 2026",place:"Federal Palace Hotel, Lagos",category:"Technology & Business",url:"https://arewatechfest.com/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://arewatechfest.com/?tp=arewatechfest2026"},
 {title:"Built for More 2026",date:"24 Oct 2026",place:"Radisson Blu, Ikeja, Lagos",category:"Technology & Leadership",url:"https://bfmconf.org/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://bfmconf.org/?tp=bfm2026"},
 {title:"Kubernetes Community Days Nigeria 2026",date:"24 Oct 2026",place:"Lagos, Nigeria",category:"Cloud & DevOps",url:"https://tech.africa/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/events/?tp=kcdng2026"},
 {title:"DevFest Owerri 2026",date:"24 Oct 2026",place:"Owerri, Nigeria",category:"Developer Community",url:"https://tech.africa/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/events/?tp=devfestowerri2026"},
 {title:"Nigerian Peering & Interconnection Forum (ngPIF) 2026",date:"27–29 Oct 2026",place:"Lagos, Nigeria",category:"Internet Infrastructure",url:"https://tech.africa/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/events/?tp=ngpif2026"},
 {title:"Moonshot by TechCabal 2026",date:"28–29 Oct 2026",place:"National Theatre, Lagos",category:"African Tech",url:"https://moonshot.dev.events.bigcabal.com/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://moonshot.dev.events.bigcabal.com/?tp=moonshot2026"},
 {title:"droidcon Uganda 2026",date:"28–29 Oct 2026",place:"Kampala, Uganda",category:"Mobile Development",url:"https://tech.africa/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/events/?tp=droidconuganda2026"},
 {title:"Data Centre Summit 2026",date:"29 Oct 2026",place:"Sandton, South Africa",category:"Data Centres",url:"https://tech.africa/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/events/?tp=datacentresummit2026"},
 {title:"DevFest Arusha 2026",date:"30–31 Oct 2026",place:"Arusha, Tanzania",category:"Developer Community",url:"https://tech.africa/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/events/?tp=devfestarusha2026"},
 {title:"Angolan Peering Forum (AOPF) 2026",date:"5–6 Nov 2026",place:"Angola",category:"Connectivity",url:"https://aopf.ao/en/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://aopf.ao/en/?tp=aopf2026"},
 {title:"Africa Tech Festival 2026",date:"16–19 Nov 2026",place:"Cape Town, South Africa",category:"Technology Festival",url:"https://africatechfestival.com/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://africatechfestival.com/?tp=atf2026"},
  {title:"Africa Fintech Summit Kigali 2026",date:"18–20 Nov 2026",place:"Kigali, Rwanda",category:"Fintech",url:"https://www.africafintechsummit.com/events/africa-fintech-summit-kigali-2026",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://www.africafintechsummit.com/events/africa-fintech-summit-kigali-2026?tp=aftskigali2026"},
 {title:"Africa Fintech & Banking Summit Johannesburg 2026",date:"10–11 Nov 2026",place:"Johannesburg, South Africa",category:"Fintech",url:"https://www.techarena.co.ke/events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://www.techarena.co.ke/events/?tp=aftsjohannesburg2026"},
 {title:"Africa Women Innovation & Entrepreneurship Forum (AWIEF) 2026",date:"10–11 Nov 2026",place:"Cape Town, South Africa",category:"Innovation & Entrepreneurship",url:"https://startupmaphub.com/events/top-african-tech-events-2026",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://startupmaphub.com/events/top-african-tech-events-2026?tp=awief2026"},
 {title:"Choiseul Africa Business Forum 2026",date:"19–20 Nov 2026",place:"Lagos, Nigeria",category:"Business & Technology",url:"https://startupmaphub.com/events/african-startup-events-2025-2026",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://startupmaphub.com/events/african-startup-events-2025-2026?tp=choiseul2026"},
 {title:"rAge Gaming & Esports Festival 2026",date:"27–29 Nov 2026",place:"Johannesburg, South Africa",category:"Gaming & Esports",url:"https://tech.africa/rage-mettlestate-gaming-festival-2026/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://tech.africa/rage-mettlestate-gaming-festival-2026/?tp=rage2026"},
 {title:"Ground Up Tech Summit (GUTS) 2026",date:"27–28 Nov 2026",place:"D Podium, Ikeja, Lagos",category:"Technology & Builders",url:"https://theguts.events/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://theguts.events/?tp=guts2026"},
 {title:"AfricArena Grand Summit 2026",date:"2–3 Dec 2026",place:"Cape Town, South Africa",category:"Startups & Investment",url:"https://startupmaphub.com/events/african-startup-events-2025-2026",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://startupmaphub.com/events/african-startup-events-2025-2026?tp=africarena2026"},
 {title:"Art of Technology Lagos 8.0",date:"3 Dec 2026",place:"Landmark Event Centre, Lagos",category:"Smart Cities & Governance",url:"https://aotlagos.com/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://aotlagos.com/?tp=aotlagos2026"},
 {title:"AfroFutureTech iFest 2026",date:"3–6 Dec 2026",place:"Elegushi Beach, Lagos",category:"Tech, Culture & Creativity",url:"https://aftifest.com/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://aftifest.com/?tp=aftifest2026"},
 {title:"Lagos AI Summit 2026",date:"23 Nov 2026",place:"Oriental Hotel, Victoria Island, Lagos",category:"Artificial Intelligence",url:"https://lagosaisummit.com/",image:"https://image.thum.io/get/noanimate/width/1200/crop/760/https://lagosaisummit.com/?tp=lagosai2026"}
];
const eventSearchState={query:""};
function eventMatches(e,q){return !q||[e.title,e.place,e.category,e.date].join(" ").toLowerCase().includes(q.toLowerCase())}
function eventsSection(){
 const q=eventSearchState.query.trim(),allMatches=TP_EVENT_DESK.filter(e=>eventMatches(e,q)),list=allMatches.slice(0,20);
 return '<section class="tp-newsroom-desk tp-opportunity-desk" id="events"><div class="tp-desk-heading"><div><div class="tp-curation-label">13.5 · Community</div><h2>Events & Fellowships</h2></div><span>Showing '+list.length+' of '+allMatches.length+' matching events</span></div><div class="tp-opportunity-tools"><label class="tp-opportunity-search"><span>Search events</span><input id="tpEventSearch" type="search" value="'+A(q)+'" placeholder="Search event, city or topic" autocomplete="off"></label><button type="button" class="tp-search-clear" id="tpEventClear"'+(q?'':' hidden')+'>Clear</button></div>'+(list.length?'<div class="tp-opportunity-grid">'+list.map((e,i)=>'<article class="tp-opportunity-card"><div class="tp-opportunity-media"><img src="'+A(e.image)+'" alt="'+A(e.title+' — '+e.category+' event')+'" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></div><div class="tp-opportunity-copy"><span class="tp-meta">'+E(e.category)+'</span><h3>'+E(e.title)+'</h3><p>'+E(e.place)+' · '+E(e.date)+'</p><a class="tp-inline-cta" href="event.html?curated='+encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(e)))))+'">Read full event →</a></div></article>').join('')+'</div>':'<div class="tp-empty-note">No events match your search. Try another city, topic or event name.</div>')+'<a class="tp-section-source-link" href="https://tech.africa/events/" target="_blank" rel="noopener noreferrer">Browse the wider African tech events calendar →</a></section>'
}
function jobMatches(j,q){return !q||[j.title,j.employer,j.location,j.work_mode,j.employment_type].join(" ").toLowerCase().includes(q.toLowerCase())}
const jobDeskState={query:""};
function jobImageFor(item){
 // A job card may use a record-specific editorial photograph only.
 // Employer logos, generated artwork, screenshots and category placeholders are not hero photos.
 const raw=[item?.editorial_image,item?.editorialImage,item?.role_image,item?.roleImage,item?.cover_image,item?.coverImage,item?.image_url,item?.imageUrl,item?.image].find(v=>typeof v==="string"&&v.trim());
 if(!raw)return "";
 try{
  const u=new URL(raw,location.href),p=u.pathname.toLowerCase();
  if(!["http:","https:"].includes(u.protocol))return "";
  if(/(logo|icon|avatar|favicon|placeholder|screenshot|mockup|generated|concept|illustration|ai-art)/i.test(p))return "";
  if(p.endsWith(".svg")||u.hostname==="image.thum.io"||u.hostname==="placehold.co"||u.hostname==="picsum.photos")return "";
  if(/^data:/i.test(raw))return "";
  return u.href;
 }catch(_){return ""}
}
function careers(){
 const all=jobs(),q=jobDeskState.query.trim(),list=all.filter(j=>jobMatches(j,q)).slice(0,20),usedImages=new Set();
 return '<section class="tp-newsroom-desk tp-opportunity-desk" id="careers"><div class="tp-desk-heading"><div><div class="tp-curation-label">13 · Opportunities</div><h2>Jobs</h2></div><span>Showing '+list.length+' of '+all.length+'</span></div><div class="tp-opportunity-tools"><label class="tp-opportunity-search"><span>Search jobs</span><input id="tpJobDeskSearch" type="search" value="'+A(q)+'" placeholder="Search job, company, location or work mode" autocomplete="off"></label><button type="button" class="tp-search-clear" id="tpJobDeskClear"'+(q?'':' hidden')+'>Clear</button></div>'+(list.length?'<div class="tp-opportunity-grid">'+list.map((j,i)=>{const image=jobImageFor(j,i,usedImages);const detail={id:j.id,title:j.title,employer:j.employer,location:j.location,work_mode:j.work_mode,employment_type:j.employment_type,description:j.description,requirements:j.requirements,salary:j.salary,deadline:j.deadline,application_url:j.application_url||j.applicationUrl||j.source_url};return '<article class="tp-opportunity-card">'+(image?'<div class="tp-opportunity-media"><img src="'+A(image)+'" alt="'+A((j.title||'Job opportunity')+' — verified role photograph')+'" loading="lazy" decoding="async"></div>':'')+'<div class="tp-opportunity-copy"><span class="tp-meta">Job · '+E(j.work_mode||'Technology')+'</span><h3>'+E(j.title||'Technology opportunity')+'</h3><p>'+E([j.employer,j.location,j.employment_type].filter(Boolean).join(' · '))+'</p><a class="tp-inline-cta" href="job.html?curated='+encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(detail)))))+'">Read full job →</a></div></article>'}).join('')+'</div>':'<div class="tp-empty-note">No jobs match your search.</div>')+'<a class="tp-section-source-link" href="https://techpulseafrica.vercel.app/#careers" rel="noopener">Open the TechPulse jobs board →</a></section>'
}
const scholarshipDeskState={query:""};
function scholarshipValue(record,keys,index,fallback){
 for(const key of keys){const value=record?.[key];if(value!==undefined&&value!==null&&String(value).trim()!==""&&!/^(undefined|null|nan)$/i.test(String(value).trim()))return String(value).trim();}
 if(Array.isArray(record)&&index!==undefined){const value=record[index];if(value!==undefined&&value!==null&&String(value).trim()!==""&&!/^(undefined|null|nan)$/i.test(String(value).trim()))return String(value).trim();}
 return fallback;
}
function scholarshipImage(record,name){
 const raw=scholarshipValue(record,["image","image_url","imageUrl","photo","cover_image"],6,"");
 if(!raw)return "";
 if(/^photo-[a-z0-9-]+$/i.test(raw))return "https://images.unsplash.com/"+raw+"?auto=format&fit=crop&w=900&q=82";
 if(/^https?:\/\//i.test(raw))return raw;
 if(/^assets\//i.test(raw))return raw;
 return "";
}
function scholarshipsSection(){
 const all=Array.isArray(window.TP_SCHOLARSHIP_DESK_DATA)?window.TP_SCHOLARSHIP_DESK_DATA:[];
 const normalized=all.map((record,i)=>({
  name:scholarshipValue(record,["name","title","scholarship_name"],0,"Scholarship opportunity "+(i+1)),
  level:scholarshipValue(record,["level","studyLevel","study_level"],1,"Study level not confirmed"),
  funding:scholarshipValue(record,["funding","award","funding_type"],2,"Funding details not confirmed"),
  eligibility:scholarshipValue(record,["eligibility","requirements","who_can_apply"],3,"Check eligibility on the official listing."),
  deadline:scholarshipValue(record,["deadline","closingDate","closing_date"],4,"Deadline not confirmed · Check official listing"),
  url:scholarshipValue(record,["url","link","official_url"],5,"https://scholar.africa/scholarships/artificial-intelligence"),
  image:scholarshipImage(record,scholarshipValue(record,["name","title"],0,"Scholarship opportunity"))
 }));
 const q=scholarshipDeskState.query.trim().toLowerCase();
 const list=normalized.filter(s=>!q||[s.name,s.level,s.funding,s.eligibility,s.deadline].join(" ").toLowerCase().includes(q)).slice(0,20);
 return '<section class="tp-newsroom-desk tp-opportunity-desk" id="scholarships-desk"><div class="tp-desk-heading"><div><div class="tp-curation-label">13.5 · Learning</div><h2>Scholarships & Learning</h2></div><span>Showing '+list.length+' of '+normalized.length+'</span></div><div class="tp-opportunity-tools"><label class="tp-opportunity-search"><span>Search scholarships</span><input id="tpScholarshipSearch" type="search" value="'+A(scholarshipDeskState.query)+'" placeholder="Search scholarship, level or funding" autocomplete="off"></label><button type="button" class="tp-search-clear" id="tpScholarshipClear"'+(q?'':' hidden')+'>Clear</button></div>'+(list.length?'<div class="tp-opportunity-grid">'+list.map((s,i)=>'<article class="tp-opportunity-card" data-scholarship-id="'+i+'">'+(s.image?'<div class="tp-opportunity-media"><img src="'+A(s.image)+'" alt="'+A(s.name)+'" loading="lazy" decoding="async"></div>':'')+'<div class="tp-opportunity-copy"><span class="tp-meta">'+E(s.level+' · '+s.funding)+'</span><h3>'+E(s.name)+'</h3><p><strong>Deadline:</strong> '+E(s.deadline)+'</p><p>'+E(s.eligibility)+'</p><a class="tp-inline-cta" href="'+A(s.url)+'" target="_blank" rel="noopener noreferrer">Check official listing →</a></div></article>').join('')+'</div>':'<div class="tp-empty-note">No scholarships match your search.</div>')+'<a class="tp-section-source-link" href="https://scholar.africa/scholarships/artificial-intelligence" target="_blank" rel="noopener noreferrer">Browse the scholarship directory →</a></section>';
}
function bind(){
 const m=$('#homepageEditorialMount');if(!m)return;
 m.querySelectorAll('[data-article]').forEach(el=>{if(el.dataset.bound)return;el.dataset.bound='1';el.addEventListener('click',e=>{const k=el.dataset.article;if(!k)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();if(typeof window.openArticle==='function'){window.openArticle(k)}else{const u=new URL(location.href);u.searchParams.set('article',k);location.href=u.toString()}})});
 const rerender=()=>{const items=window.TP_API_DATA?.['/api/v1/articles?limit=500']?.items||data();render(items)};
 const wire=(id,stateKey)=>{const input=document.getElementById(id),clear=document.getElementById(id.replace('Search','Clear'));if(!input||input.dataset.bound)return;input.dataset.bound='1';input.addEventListener('input',()=>{stateKey.value=input.value;rerender()});input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();stateKey.value=input.value;rerender()}});clear?.addEventListener('click',()=>{stateKey.value='';rerender()})};
 wire('tpJobDeskSearch',jobDeskState);wire('tpEventSearch',eventSearchState);wire('tpScholarshipSearch',scholarshipDeskState);
}
function render(items){const m=$('#homepageEditorialMount');if(!m)return;const all=sorted(items);if(!all.length){m.innerHTML='<div class="tp-empty-note">The newsroom feed is temporarily unavailable. Please refresh shortly.</div>';return}const used=new Set(), latest=take(all,()=>true,6,used), tr=all.slice(0,8), af=take(all,africa,6,used), ex=take(all,explain,5,used), deep=take(all,analysis,4,used), biz=take(all,n=>classify(n)==='Business & Startups',5,used), ai=take(all,n=>classify(n)==='AI',5,used), fin=take(all,n=>classify(n)==='Fintech',5,used), cy=take(all,n=>classify(n)==='Cybersecurity',5,used), web3=take(all,n=>classify(n)==='Web3 & Crypto',5,used), gad=take(all,n=>classify(n)==='Gadgets & Digital Life',5,used), infra=take(all,n=>classify(n)==='Infrastructure',5,used), an=take(all,analysis,4,used), ppl=take(all,people,4,used), picks=take(all,n=>/editor|featured|special|analysis|review/.test(low(n)),5,used), read=take(all,n=>text(n).length>1200,5,used);
let h='<div class="tp-newsroom-shell"><div class="tp-newsroom-intro"><div><div class="tp-curation-label">The TechPulse newsroom</div><h1>What matters in technology, Africa and the digital economy.</h1></div><p>A curated homepage built around reporting, explainers, people and practical context. Every story opens into the full TechPulse article.</p></div>';
if(latest.length){const lead=latest[0];h+='<section class="tp-newsroom-desk" id="latest-newsroom"><div class="tp-desk-heading"><div><div class="tp-curation-label">Latest</div><h2>Latest Newsroom</h2></div><a class="tp-inline-cta" href="#trending-now">Next: Trending now →</a></div><div class="tp-latest-layout"><a class="tp-latest-lead" href="?article='+encodeURIComponent(reg(lead))+'" data-article="'+A(reg(lead))+'"><div class="tp-latest-image"><img'+((window.apiArticles['api:'+id(lead)]?.image||lead.hero)?' src="'+A(window.apiArticles['api:'+id(lead)]?.image||lead.hero)+'"':'')+' data-tp-await-media="1" alt="'+A(title(lead))+'" loading="eager" fetchpriority="high" decoding="async" referrerpolicy="no-referrer"></div><div class="tp-latest-copy"><span class="tp-meta">'+E(sec(lead))+' · '+E(date(lead))+'</span><h3>'+E(title(lead))+'</h3><p>'+E(deck(lead))+'</p><span class="tp-read">Read the full story →</span></div></a><div class="tp-latest-side">'+latest.slice(1,5).map(n=>card(n,'compact')).join('')+'</div></div></section>'}
h+=desk('africa-in-tech','03 · Africa','Africa in Tech',af)+desk('tech-explained','04 · Practical knowledge','Tech Explained',ex)+desk('deep-dive','05 · Long form','Deep Dive',deep,'deep-grid')+desk('business-startups','06 · Companies & founders','Business & Startups',biz)+desk('ai-spotlight','07 · Artificial intelligence','AI Spotlight',ai)+desk('fintech-spotlight','08 · Money & payments','Fintech Spotlight',fin) +desk('cybersecurity-spotlight','09 · Security & trust','Cybersecurity Spotlight',cy)+desk('web3-crypto','09.5 · Digital assets','Web3 & Crypto',web3)+desk('gadgets-digital-life','10 · Devices','Gadgets & Digital Life',gad)+desk('infrastructure','10.5 · Infrastructure','Cloud & DevOps',infra)+desk('analysis-opinion','11 · Perspective','Analysis / Opinion',an)+desk('people-in-tech','12 · Builders & leaders','People in Tech',ppl,'people-grid') +careers()+eventsSection()+scholarshipsSection();
const metrics=[['Published stories',all.length],['African stories',all.filter(africa).length],['Long-form stories',all.filter(analysis).length],['Technology desks',new Set(all.map(sec)).size]];h+='<section class="tp-newsroom-desk" id="data-desk"><div class="tp-desk-heading"><div><div class="tp-curation-label">14 · Evidence</div><h2>The TechPulse Data Desk</h2></div><span>Live archive signals</span></div><div class="tp-data-grid">'+metrics.map(x=>'<div class="tp-data-card"><strong>'+x[1]+'</strong><span>'+E(x[0])+'</span></div>').join('')+'</div><p class="tp-data-note">These figures describe the published TechPulse archive and are not external market estimates.</p></section>';
h+=desk('editors-picks','15 · Curated reads','Editor’s Picks',picks)+desk('worth-reading','16 · Evergreen','Worth Reading',read)+'<div class="tp-newsroom-end"><span>TechPulse Africa</span><strong>Technology. Innovation. What’s next.</strong><p>Explore the latest reporting, then follow the desk that matters to you.</p><a class="tp-inline-cta" href="#top">Back to the top ↑</a></div></div>';m.innerHTML=h;bind();
setTimeout(()=>{m.querySelectorAll('[data-article]').forEach(x=>{const k=x.dataset.article;if(window.TP_REAL_MEDIA?.apply)window.TP_REAL_MEDIA.apply(k).catch(()=>{})})},80)}
function localFallbackItems(){
 try{
  const rows=Array.isArray(window.TP_LOCAL_NEWSROOM_DATA)?window.TP_LOCAL_NEWSROOM_DATA:
    (typeof NEWS_DESK_DATA_RAW!=='undefined'&&Array.isArray(NEWS_DESK_DATA_RAW)?NEWS_DESK_DATA_RAW:[]);
  return rows.map((r,i)=>{
   const val=(keys,index)=>{for(const key of keys){if(r?.[key]!==undefined&&r?.[key]!==null&&r?.[key]!=='')return r[key]}return r?.[index]};
   const rawDate=val(['publish_at','publishAt','date'],3);
   const parsedDate=Date.parse(rawDate||'');
   const rawBody=val(['body','content'],6);
   const paragraphs=Array.isArray(rawBody)?rawBody:[rawBody,val(['body2'],7),val(['body3'],8),val(['body4'],9)].filter(x=>typeof x==='string'&&x.trim());
   return {
    id:String(val(['id','slug'],0)||'local-'+i),
    title:String(val(['title','headline'],1)||'').trim(),
    section:String(val(['section','category','kicker'],2)||'Technology').split(/[·|]/)[0].trim(),
    publish_at:Number.isFinite(parsedDate)?new Date(parsedDate).toISOString():null,
    source_url:String(val(['source_url','sourceUrl','url'],4)||''),
    excerpt:String(val(['excerpt','deck','summary'],5)||''),
    body:paragraphs.join('\\n\\n'),
    status:'Published'
   };
  }).filter(n=>n.title);
 }catch(err){console.warn('TechPulse local newsroom fallback unavailable',err);return []}
}
async function start(e){let items=e?.detail?.['/api/v1/articles?limit=500']?.items||data();let source=items.length?'api':'none';if(!items.length){try{const response=await window.TP_API?.get?.('/api/v1/articles?limit=100');if(Array.isArray(response?.items)&&response.items.length){items=response.items;source='api-retry'}}catch(err){console.warn('TechPulse API retry failed',err)}}if(!items.length){
 items=localFallbackItems();
 if(!items.length&&Array.isArray(window.TP_LOCAL_NEWSROOM_DATA)){
  items=window.TP_LOCAL_NEWSROOM_DATA.map((n,i)=>({
   id:String(n?.id||n?.slug||'local-'+i),
   title:String(n?.title||n?.headline||'').trim(),
   section:String(n?.section||n?.kicker||n?.category||'Technology'),
   category:String(n?.category||n?.kicker||n?.section||'Technology'),
   publish_at:(()=>{const d=Date.parse(n?.publish_at||n?.date||'');return Number.isFinite(d)?new Date(d).toISOString():null})(),
   source_url:String(n?.source_url||n?.sourceUrl||''),
   excerpt:String(n?.excerpt||n?.deck||''),
   body:Array.isArray(n?.body)?n.body:String(n?.body||n?.excerpt||''),
   status:'Published'
  })).filter(n=>n.title);
 }
 source=items.length?'curated-fallback':'empty'
}window.TP_NEWSROOM_SOURCE=source;document.documentElement.dataset.newsroomSource=source;render(items)}
window.TP_EDITORIAL_RENDER={render,start};window.addEventListener('techpulse:api-ready',start);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>start(),350),{once:true});else setTimeout(()=>start(),350);
})();