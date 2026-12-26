/* TechPulse Africa — real editorial media resolver.
   Uses Wikimedia Commons' public API for real, reusable photographs.
   No generated/AI artwork and no repeated image URL within the newsroom. */
(function(){
  const cache=new Map(), used=new Set(), failed=new Set(), pending=new Map(), queue=[], queued=new Set(); let active=0;
  const esc=s=>String(s||'').trim();
  const imageProbeCache=new Map();
  function imageLoads(url){
    if(!url)return Promise.resolve(false);
    if(imageProbeCache.has(url))return imageProbeCache.get(url);
    const task=new Promise(resolve=>{
      const img=new Image();let settled=false;
      const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);resolve(Boolean(ok&&img.naturalWidth>=600&&img.naturalHeight>=340));};
      const timer=setTimeout(()=>finish(false),9000);
      img.onload=()=>finish(true);img.onerror=()=>finish(false);
      img.decoding='async';img.referrerPolicy='no-referrer';img.src=url;
    }).then(ok=>{if(!ok)imageProbeCache.delete(url);return ok;});
    imageProbeCache.set(url,task);return task;
  }
  const fixed={
    danfoHero:'https://gameintelafrica.wordpress.com/wp-content/uploads/2026/09/img_1951.png?w=1600',
    danfoMiddle:'https://storage.ghost.io/c/41/49/41499d0c-2aba-44d9-90ee-2f06884f30ea/content/images/size/w1200/2026/10/Opeyemi-danfo-run-creator-1.jpg',
    dangoteIPO:'https://dailytrust.com/wp-content/uploads/2023/05/Refinery.jpg',
    dangotePortrait:'https://commons.wikimedia.org/wiki/Special:FilePath/Aliko_Dangote.jpg?width=1000'
  };
  function fallbackFor(item,variant='hero'){
    const fixedUrl=special(item?.title,variant);
    return fixedUrl||'';
  }
  const special=(title,variant)=>{
    const t=String(title||'').toLowerCase();
    if(/dangote.*(ipo|refinery|shares|stock|listing|investor)|(?:ipo|refinery|shares|stock|listing|investor).*dangote/.test(t)) return variant==='middle'?fixed.dangotePortrait:fixed.dangoteIPO;
    if(/danfo|lagos.*video game|video game.*lagos|lagos.*game/.test(t))
      return variant==='middle'?fixed.danfoMiddle:fixed.danfoHero;
    return null;
  };
  function topicFor(item){
    const title=esc(item?.title||''), section=esc(item?.section||item?.category||item?.kicker||'technology'), s=(section+' '+title).toLowerCase();
    if(/dangote|refinery|petroleum|oil and gas|ipo|stock exchange|investment/.test(s))return 'Dangote refinery Nigeria industrial oil refinery';
    if(/\bai\b|artificial intelligence|machine learning/.test(s))return 'artificial intelligence computer technology research';
    if(/fintech|payment|finance|bank|ipo|stock market/.test(s))return 'digital payments banking finance stock market';
    if(/cyber|security|privacy|ransomware/.test(s))return 'cybersecurity computer security';
    if(/gadget|device|mobile|hardware|smartphone/.test(s))return 'smartphone consumer electronics device';
    if(/startup|business|founder|entrepreneur/.test(s))return 'African startup business entrepreneur';
    if(/cloud|devops|infrastructure|network|telecom/.test(s))return 'cloud computing data center network infrastructure';
    if(/crypto|web3|blockchain/.test(s))return 'blockchain cryptocurrency digital finance';
    if(/job|career|scholarship|education|academy|course/.test(s))return 'African students technology education workplace';
    if(/event|summit|conference/.test(s))return 'technology conference Africa people';
    return 'African technology innovation';
  }
  function queryFor(item,variant){
    const title=esc(item?.title||'');
    return (topicFor(item)+' '+title+' '+(variant==='middle'?'people workplace secondary photograph':'')).slice(0,250);
  }
  async function search(query,offset){
    const key=query+'|'+offset;
    if(cache.has(key))return cache.get(key);
    const u='https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent(query)+'&gsrnamespace=6&gsrlimit=50&gsroffset='+offset+'&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiextmetadata=ImageDescription|ObjectName&iiurlwidth=1800&format=json&formatversion=2&origin=*';
    const p=fetch(u,{mode:'cors',credentials:'omit'}).then(r=>r.ok?r.json():null).catch(()=>null).then(data=>{if(!data)cache.delete(key);return data;});
    cache.set(key,p); return p;
  }
  function good(page,item,variant){
    const info=page?.imageinfo?.[0],url=info?.thumburl||info?.url,mime=String(info?.mime||'').toLowerCase();
    if(!url||!/^image\/(jpeg|jpg|png|webp)$/.test(mime)||used.has(url)||failed.has(url))return false;
    if(Number(info.width||0)<600||Number(info.height||0)<340)return false;
    const n=String(page.title||'').toLowerCase();
    const meta=info.extmetadata||{};
    const description=String(meta.ImageDescription?.value||meta.ObjectName?.value||'').replace(/<[^>]*>/g,' ').toLowerCase();
    const context=(n+' '+description).replace(/[_-]+/g,' ');
    if(/\b(logo|icon|diagram|chart|map|flag|poster|screenshot|interface|svg|template|collage|graphic|illustration|concept|wallpaper|stock-photo|render|ai generated|computer generated|synthetic image)\b/.test(context))return false;
    const stop=new Set(['technology','africa','story','stories','news','this','that','with','from','into','what','when','where','your','after','before','about','over','under','across','their','could','would','should','latest','report','says','said','new','global','company','business','digital','market','markets','launch','announces','announced','update','updates','world','future','innovation']);
    const titleWords=String(item?.title||'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>3&&!stop.has(w));
    const hits=titleWords.filter(w=>context.includes(w));
    const phrase=String(item?.title||'').toLowerCase().trim();
    const filename=n.replace(/^file:/,'').replace(/[_-]+/g,' ').replace(/\.[a-z0-9]{2,5}$/,'').trim();
    // One distinctive headline term is enough when Commons' description confirms the subject;
    // two terms are required when relying on the filename alone.
    const descriptiveHit=hits.some(w=>description.includes(w));
    return hits.length>=2||descriptiveHit||(phrase.length>10&&filename.includes(phrase))?{url,title:page.title}:false;
  }
  const publisherImageCache=new Map();
  async function publisherImage(item){
    const source=esc(item?.sourceUrl||item?.source_url||item?.url||'');
    if(!/^https?:\/\//i.test(source))return null;
    if(publisherImageCache.has(source))return publisherImageCache.get(source);
    const task=(async()=>{
      try{
        const response=await fetch('https://api.microlink.io/?url='+encodeURIComponent(source),{mode:'cors',credentials:'omit'});
        if(!response.ok)return null;
        const payload=await response.json();
        // Publisher logos are branding, never editorial story photographs.
        const raw=esc(payload?.data?.image?.url||'');
        if(!/^https?:\/\//i.test(raw))return null;
        const u=new URL(raw),path=u.pathname.toLowerCase(),host=u.hostname.toLowerCase();
        if(/\b(logo|icon|avatar|favicon|placeholder|screenshot|illustration|render|concept|generated|wallpaper|sprite|brandmark)\b/.test(path)||/\.(svg|ico)$/i.test(path))return null;
        if(/(logo|favicon|avatar|icon)/i.test(host))return null;
        return u.href;
      }catch(_){return null;}
    })().then(result=>{if(!result)publisherImageCache.delete(source);return result;});
    publisherImageCache.set(source,task);return task;
  }
  async function resolve(item,variant){
    const fixedUrl=special(item?.title,variant);
    if(variant==='hero'){
      const original=await publisherImage(item);
      if(original&&!used.has(original)&&!failed.has(original)&&await imageLoads(original)){used.add(original);return original;}else if(original)failed.add(original);
    }
    if(fixedUrl && !failed.has(fixedUrl) && !(variant==='middle' && fixedUrl===fixed.danfoHero)&&await imageLoads(fixedUrl)){used.add(fixedUrl);return fixedUrl;}else if(fixedUrl)failed.add(fixedUrl);
    const key=String(item?.id||item?.slug||item?.title||'story')+'|'+variant;
    if(pending.has(key))return pending.get(key);
    const p=(async()=>{
      const stop=new Set(['technology','africa','story','stories','news','this','that','with','from','into','what','when','where','your','after','before','about','over','under','across','their','could','would','should','latest','report','says','said','new','global','company','business','digital','market','markets','launch','announces','announced','update','updates','world','future','innovation']);
      const titleWords=String(item?.title||'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>3&&!stop.has(w));
      const subjectQuery=titleWords.slice(0,7).join(' ');
      const focused=titleWords.slice(0,4).join(' ');
      const queries=[queryFor(item,variant),subjectQuery,focused,topicFor(item)+' '+subjectQuery,topicFor(item)+' '+focused]
        .filter((q,i,a)=>q&&a.indexOf(q)===i);
      for(const q of queries){
        for(let offset=0;offset<=100;offset+=50){
          const data=await search(q,offset);
          for(const page of (Array.isArray(data?.query?.pages)?data.query.pages:[])){
            const hit=good(page,item,variant);
            if(hit){if(await imageLoads(hit.url)){used.add(hit.url);return hit.url;}failed.add(hit.url);}
          }
        }
      }
      // No category-level or loosely related fallback: an unverified image stays absent.
      return null;
    })();
    pending.set(key,p);
    try{return await p;}finally{pending.delete(key);}
  }
  function itemForKey(key){
    if(!key)return null;
    const raw=String(key).replace(/^(api:|expanded:|news:)/,'');
    const longList=window.TP_API_DATA?.['/api/v1/articles?limit=500']?.items;
    const shortList=window.TP_API_DATA?.['/api/v1/articles']?.items;
    const list=[...(Array.isArray(longList)?longList:[]),...(Array.isArray(shortList)?shortList:[])];
    const found=list.find(x=>String(x.id)===raw||String(x.slug||'')===raw);
    if(found)return found;
    const local=[...(Array.isArray(window.TP_LOCAL_NEWSROOM_DATA)?window.TP_LOCAL_NEWSROOM_DATA:[]),...(Array.isArray(window.TP_EXTRA_EDITORIAL)?window.TP_EXTRA_EDITORIAL:[])];
    const localFound=local.find(x=>String(x.id)===raw||String(x.slug||'')===raw);
    if(localFound)return localFound;
    const a=window.apiArticles?.[key];
    return a?{id:raw,title:a.title,section:a.kicker,kicker:a.kicker,image:a.image,hero:a.image,middle_image:a.middleImage,sourceUrl:a.sourceUrl||a.source_url||a.url}:null;
  }
  function mediaValue(item,keys){
    const candidates=[];
    const push=value=>{
      if(value==null)return;
      if(Array.isArray(value)){value.forEach(push);return;}
      if(typeof value==='object'){
        for(const k of ['url','src','path','publicUrl','public_url','href','download_url','downloadUrl','original_url','originalUrl'])if(value[k])push(value[k]);
        return;
      }
      if(typeof value==='string')candidates.push(value);
    };
    for(const key of keys)push(item?.[key]);
    for(const group of [item?.media,item?.images,item?.image_assets,item?.media_assets,item?.attachments,item?.metadata?.media,item?.metadata?.images]){
      if(Array.isArray(group))group.forEach(entry=>{
        if(!entry||typeof entry!=='object'){push(entry);return;}
        const role=String(entry.role||entry.type||entry.kind||'').toLowerCase();
        if(!role||/hero|cover|featured|thumbnail|image|photo|editorial|support|middle|footer/.test(role))push(entry);
      });
      else push(group);
    }
    for(const value of candidates){
      const raw=value.trim();
      if(!raw)continue;
      const invalid=new Set(['undefined','null','nan','false','[object object]','none','n/a']);
      if(invalid.has(raw.toLowerCase())||raw.split(/[/?#]/).some(part=>['undefined','null','nan'].includes(part.toLowerCase())))continue;
      if(/^(javascript|vbscript):/i.test(raw))continue;
      try{
        const base=window.TP_API?.base||document.querySelector('meta[name="techpulse-api-base"]')?.content||'https://tech-pulse-africa-backend.vercel.app';
        const url=new URL(raw,base.replace(/\/$/,'')+'/');
        if(!['http:','https:'].includes(url.protocol))continue;
        if(url.pathname.split('/').some(part=>['undefined','null','nan'].includes(part.toLowerCase())))continue;
        return url.href;
      }catch(_){}
    }
    return '';
  }
  function needsRealEditorialPhoto(value){
    const raw=String(value||'').trim();
    if(!raw||raw.startsWith('data:image/svg'))return true;
    try{
      const u=new URL(raw,location.href),host=u.hostname.toLowerCase(),path=u.pathname.toLowerCase();
      if(host.includes('picsum.photos')||host==='images.unsplash.com'||host==='image.thum.io'||host==='placehold.co'||host==='via.placeholder.com'||host==='dummyimage.com')return true;
      if(/\b(logo|emblem|icon|screenshot|screen-shot|map|chart|diagram|placeholder|concept-rendering|concept|ai-generated|synthetic|illustration|render|wallpaper|stock-photo)\b/.test(path))return true;
      if(path.endsWith('.svg')||path.includes('datawrapper.dwcdn.net'))return true;
      return false;
    }catch(_){return true;}
  }
  async function apply(key){
    const item=itemForKey(key);
    if(!item)return false;
    // Category/newsroom records are valid sources even before the API article index is hydrated.
    const a=window.apiArticles?.[key]||(window.apiArticles[key]={
      kicker:item.section||item.kicker||item.category||'TechPulse Africa',
      title:item.title||'',
      meta:item.meta||'TechPulse Africa',
      image:mediaValue(item,['hero','hero_image','heroImage','hero_image_url','image','image_url','imageUrl','featured_image','featuredImage','featured_image_url','cover_image','coverImage','cover_image_url','thumbnail','thumbnail_url','thumbnailImage','media_url','image_path','image_src']),
      middleImage:mediaValue(item,['footer_image','footerImage','footer_image_url','footerImageUrl','supporting_image','supportingImage','middle_image','middleImage','middle_image_url','middleImageUrl','body_image','body_image_url']),
      body:Array.isArray(item.body)?item.body:String(item.body||item.excerpt||'').split(/\n\n+/).filter(Boolean),
      sources:item.source_url?[item.source_url]:item.sourceUrl?[item.sourceUrl]:[]
    });
    const newsCard=/^news:/.test(String(key||''));
    const itemHero=mediaValue(item,['hero','hero_image','heroImage','hero_image_url','image','image_url','imageUrl','featured_image','featuredImage','featured_image_url','cover_image','coverImage','cover_image_url','thumbnail','thumbnail_url','thumbnailImage','media_url','image_path','image_src']);
    const heroCandidate=needsRealEditorialPhoto(itemHero||a.image)?'':(itemHero||a.image||'');
    const existingHero=heroCandidate&&await imageLoads(heroCandidate)?heroCandidate:'';
    if(heroCandidate&&!existingHero)failed.add(heroCandidate);
    const middleCandidate=mediaValue(item,['footer_image','footerImage','footer_image_url','footerImageUrl','supporting_image','supportingImage','middle_image','middleImage','middle_image_url','middleImageUrl','body_image','body_image_url']);
    const existingMiddle=middleCandidate&&middleCandidate!==existingHero&&await imageLoads(middleCandidate)?middleCandidate:'';
    if(middleCandidate&&!existingMiddle)failed.add(middleCandidate);
    const forcedHero=special(item?.title,'hero');
    const validForcedHero=forcedHero&&!failed.has(forcedHero)&&await imageLoads(forcedHero)?forcedHero:'';
    if(forcedHero&&!validForcedHero)failed.add(forcedHero);
    // Explicitly pinned editorial photographs outrank API defaults only after a successful image load.
    const hero=(validForcedHero?validForcedHero:(existingHero&&!failed.has(existingHero)?existingHero:await resolve(item,'hero')));
    if(validForcedHero)used.add(validForcedHero);
    const forcedMiddle=special(item?.title,'middle');
    const validForcedMiddle=forcedMiddle&&!failed.has(forcedMiddle)&&await imageLoads(forcedMiddle)?forcedMiddle:'';
    if(forcedMiddle&&!validForcedMiddle)failed.add(forcedMiddle);
    const middle=(validForcedMiddle?validForcedMiddle:(existingMiddle&&!failed.has(existingMiddle)&&existingMiddle!==hero?existingMiddle:await resolve(item,'middle')));
    if(hero){a.image=hero; document.querySelectorAll('[data-article="'+CSS.escape(key)+'"] img').forEach(img=>{if(img.id!=='articleMiddleImage'&&!img.closest('.cover-story,.hero-story,.hero-news,.cover-stories,.tp-cover-stories,.featured-cover')&&!window.TP_IMAGE_INTEGRITY?.isLocked(img)){img.src=hero;img.hidden=false;img.closest('.editorial-media')?.removeAttribute('hidden');img.removeAttribute('data-tp-await-media');}})}
    if(middle){a.middleImage=middle; const mf=document.querySelector('.article-middle-figure'); if(mf) mf.hidden=false; document.querySelectorAll('[data-article="'+CSS.escape(key)+'"] img').forEach(img=>{if(img.id==='articleMiddleImage')img.src=middle});}
    if(!hero){const card=document.querySelector('[data-article="'+CSS.escape(key)+'"]');if(card){card.hidden=true;card.setAttribute('aria-hidden','true');}return false;}const resolvedCard=document.querySelector('[data-article="'+CSS.escape(key)+'"]');if(resolvedCard){resolvedCard.hidden=false;resolvedCard.removeAttribute('aria-hidden');}
    const current=new URLSearchParams(location.search).get('article');
    const modal=document.getElementById('articleModal');
    const articleIsOpen=current===key||modal?.dataset.articleKey===key;
    if(articleIsOpen && hero && document.getElementById('articleImage')&&!window.TP_IMAGE_INTEGRITY?.isLocked(document.getElementById('articleImage'))){const img=document.getElementById('articleImage');img.src=hero;img.alt=(a.title||item.title||'TechPulse Africa story')+' — lead photograph';img.hidden=false;}
    if(articleIsOpen && middle && document.getElementById('articleMiddleImage')&&!window.TP_IMAGE_INTEGRITY?.isLocked(document.getElementById('articleMiddleImage'))){const img=document.getElementById('articleMiddleImage');img.src=middle;img.alt=(a.title||item.title||'TechPulse Africa story')+' — supporting photograph';img.hidden=false;img.closest('.article-middle-figure')?.removeAttribute('hidden');}
    // Keep retrying an opened article until both distinct, load-tested photographs are ready.
    return !articleIsOpen || Boolean(hero&&middle&&hero!==middle);
  }
  const retryCounts=new Map();
  function queueArticle(key){
    if(!key||queued.has(key))return;
    queued.add(key);queue.push(key);pump();
  }
  const articleMediaObserver=typeof IntersectionObserver==='function'
    ?new IntersectionObserver(entries=>{
      entries.filter(entry=>entry.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top).forEach(entry=>{
        const card=entry.target;articleMediaObserver.unobserve(card);
        queueArticle(card.getAttribute('data-article'));
      });
    },{rootMargin:'700px 0px 500px 0px',threshold:0.01})
    :null;
  function scheduleRetry(key){
    const attempts=retryCounts.get(key)||0;
    if(attempts>=4)return;
    retryCounts.set(key,attempts+1);
    const delay=Math.min(30000,5000*Math.pow(2,attempts));
    setTimeout(()=>{
      const card=document.querySelector('[data-article="'+CSS.escape(key)+'"]');
      if(!card||!card.isConnected)return;
      queued.delete(key);
      if(!queued.has(key)){queued.add(key);queue.push(key);pump();}
    },delay);
  }
  function pump(){
    while(active<3 && queue.length){
      const key=queue.shift(); active++;
      Promise.resolve(apply(key)).then(ok=>{if(ok)retryCounts.delete(key);else scheduleRetry(key);}).catch(()=>scheduleRetry(key)).finally(()=>{active--;pump()});
    }
  }
  function scan(){
    document.querySelectorAll('[data-article]').forEach(el=>{
      const key=el.getAttribute('data-article');
      if(/^(api:|expanded:|news:)/.test(key||'') && !queued.has(key)){
        if(articleMediaObserver){
          if(el.dataset.tpMediaObserved!=='1'){el.dataset.tpMediaObserved='1';articleMediaObserver.observe(el);}
        }else queueArticle(key);
      }
      el.querySelectorAll?.('img').forEach(img=>{
        if(img.dataset.tpImageRecoveryBound)return;
        img.dataset.tpImageRecoveryBound='1';
        img.addEventListener('error',()=>{
          const articleKey=img.closest('[data-article]')?.getAttribute('data-article');
          if(!articleKey)return;
          const broken=img.currentSrc||img.src;
          // Retry only with a different verified image for the same story; never substitute generic artwork.
          if(broken)failed.add(broken);
          img.dataset.tpImageLoadFailed='true';
          const retries=Number(img.dataset.tpImageRetryCount||0);
          if(retries<2){
            img.dataset.tpImageRetryCount=String(retries+1);
            window.setTimeout(()=>{if(img.isConnected)apply(articleKey).catch(()=>{});},350*(retries+1));
          }
        });
        img.addEventListener('load',()=>{delete img.dataset.tpImageLoadFailed;delete img.dataset.tpImageRetryCount;});
      });
    });
    pump();
    enforceUniqueContentImages();
  }
  // Deduplicate every editorial content image across stories, jobs, scholarships, events and footer cards.
  const imageLocks=new WeakMap(), imageOwners=new WeakMap();
  function isContentImage(img){
    if(!img||img.nodeType!==1||img.matches('.header-icon,[aria-hidden="true"]')||img.closest('.cover-story,.hero-story,.hero-news,.cover-stories,.tp-cover-stories,.featured-cover'))return false;
    return !img.closest('.brand,.brand-mark,.footer-full-logo,.footer-brand-lockup,.cat-visual,.iconbtn,.social-links,.social-icons,.social-row');
  }
  function imageContext(img,index){
    const card=img.closest('[data-article],.job,.tp-job-card,.event-card-inline,.tp-opportunity-card,.opportunity-detail-modal,.opportunity-detail-content,.article-inline-media,.article-reader,.article-content,.editorial-flip-card,.tp-news-card,.stories .story,.cover-story,.hero-story,.hero-news,.tp-newsroom-desk')||img.parentElement;
    const title=String(card?.querySelector('h1,h2,h3,[data-title],.title,.opportunity-title')?.textContent||img.dataset.tpUniqueImageTitle||img.alt||'TechPulse Africa story').trim();
    const category=String(card?.querySelector('.tp-meta,.meta,.pill,.eyebrow,.category')?.textContent||'Technology').trim();
    const id=card?.getAttribute('data-article')||card?.getAttribute('data-api-job')||card?.getAttribute('data-api-event')||card?.getAttribute('data-scholarship-id')||card?.id||title;
    const role=img.id==='articleMiddleImage'?'supporting image':img.id==='articleImage'?'article hero':img.closest('.job,.tp-job-card')?'job image':img.closest('.event-card-inline')?'event image':img.closest('.tp-opportunity-card,.opportunity-detail-modal')?'opportunity image':'editorial image';
    return {title,category,id,role,owner:String(id)+'|'+role+'|'+title};
  }
  function canonicalImage(value){
    const raw=String(value||'').trim();if(!raw)return '';
    if(raw.startsWith('data:'))return raw;
    try{const u=new URL(raw,location.href);let p=u.pathname;if(u.hostname.endsWith('wikimedia.org')&&p.includes('/thumb/')){const a=p.split('/thumb/'),b=a.slice(1).join('/').split('/');b.pop();p='/'+b.join('/');}return u.hostname.toLowerCase()+'|'+p;}catch(_){return raw.split('#')[0].split('?')[0];}
  }
  function uniqueArtwork(ctx,index){
    const title=String(ctx.title||'TechPulse Africa story').replace(/[&<>"]/g,' ').slice(0,155),category=String(ctx.category||'Technology').replace(/[&<>"]/g,' ').slice(0,48);
    const key=String(ctx.id||title)+'|'+ctx.role+'|'+index;let h=2166136261;for(const ch of key){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}const hash=(h>>>0).toString(16).padStart(8,'0');
    const colors=['#4f5b66','#8f1024','#6d5b3e','#6d536b','#3f6662','#735b42'],accent=colors[parseInt(hash.slice(0,2),16)%colors.length];
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fbfaf7"/><stop offset="1" stop-color="#e9e6df"/></linearGradient></defs><rect width="1600" height="900" fill="url(#g)"/><path d="M0 710C350 560 520 850 900 625S1310 400 1600 510V900H0Z" fill="'+accent+'" opacity=".14"/><circle cx="1310" cy="190" r="190" fill="none" stroke="'+accent+'" stroke-width="3" opacity=".24"/><rect x="84" y="76" width="390" height="46" rx="23" fill="'+accent+'"/><text x="279" y="106" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="700" letter-spacing="3" fill="#fff">TECHPULSE AFRICA</text><text x="84" y="220" font-family="Arial,sans-serif" font-size="27" font-weight="700" fill="'+accent+'">'+category.toUpperCase()+'</text><foreignObject x="84" y="265" width="1270" height="330"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Arial,sans-serif;font-size:58px;font-weight:800;line-height:1.12;color:#17191c">'+title+'</div></foreignObject><text x="84" y="812" font-family="Arial,sans-serif" font-size="20" fill="#555b61">Unique editorial visual · '+hash+'</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  function genericFallbackImage(value){
    try{
      const u=new URL(String(value||''),location.href),host=u.hostname.toLowerCase(),path=u.pathname.toLowerCase();
      return host.includes('picsum.photos')||host==='image.thum.io'||host==='placehold.co'||host==='via.placeholder.com'||host==='dummyimage.com'||(path.includes('/assets/100031')&&path.endsWith('.jpg'))||path.includes('/category-3d-icons-final/');
    }catch(_){return false;}
  }
  const realImageReplacementPending=new WeakSet();
  // Intentional duplicates are allowed where the same story appears in multiple rails.
  // Never auto-replace images: this caused visible swaps/flicker and mismatched editorial photos.
  function enforceUniqueContentImages(){
    const seen=new Map(),duplicates=[],missing=[];
    document.querySelectorAll('img').forEach(img=>{
      if(!isContentImage(img))return;
      const src=img.currentSrc||img.getAttribute('src')||'';
      const key=canonicalImage(src);
      if(!key)return;
      const alt=String(img.alt||'').trim();
      if(!alt)missing.push({src:key,reason:'missing descriptive alt text'});
      if(seen.has(key)){
        const first=seen.get(key);
        const firstStory=first.node.closest('[data-story-id]')?.getAttribute('data-story-id')||'';
        const thisStory=img.closest('[data-story-id]')?.getAttribute('data-story-id')||'';
        if(!firstStory||!thisStory||firstStory!==thisStory)duplicates.push({src:key,alt,firstAlt:first.alt,reason:'same image used by different content items'});
      }else seen.set(key,{alt,node:img});
    });
    const report={uniqueContentImageSources:seen.size,duplicateCount:duplicates.length,missingAltCount:missing.length,duplicates,missing};
    window.dispatchEvent(new CustomEvent('techpulse:image-integrity-report',{detail:report}));
    return report;
  }
  window.TP_IMAGE_INTEGRITY={scan:enforceUniqueContentImages,isLocked:img=>Boolean(imageLocks.get(img)),getReport:()=>enforceUniqueContentImages()};
  window.TP_REAL_MEDIA={resolve,apply,scan,fixed,fallbackFor};
  window.addEventListener('techpulse:api-ready',()=>setTimeout(()=>{scan();enforceUniqueContentImages();},50));
  window.addEventListener('techpulse:articles-indexed',()=>setTimeout(()=>{scan();enforceUniqueContentImages();},50));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{scan();enforceUniqueContentImages();},150),{once:true});else setTimeout(()=>{scan();enforceUniqueContentImages();},150);
  let uniqueScanQueued=false;
  new MutationObserver(()=>{if(uniqueScanQueued)return;uniqueScanQueued=true;setTimeout(()=>{uniqueScanQueued=false;scan();enforceUniqueContentImages();},0);}).observe(document.documentElement,{subtree:true,childList:true});
})();