(function(){
  'use strict';
  var host=location.hostname.toLowerCase();
  if(!['techpulse.africa','www.techpulse.africa','techpulseafrica.vercel.app','techpulse-africa-frontend-main.techpulseafrica-preview.workers.dev'].includes(host))return;
  if(/^\/(admin|api)(\/|$)/i.test(location.pathname))return;
  var key='tp_analytics_visitor_v1',visitorId='';
  try{
    visitorId=localStorage.getItem(key)||'';
    if(!/^[a-f0-9-]{20,80}$/i.test(visitorId)){
      visitorId=crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
      localStorage.setItem(key,visitorId);
    }
  }catch(e){return;}
  var last='';
  function record(){
    var path=location.pathname+location.search;
    if(path===last)return;last=path;
    var ua=navigator.userAgent||'';
    var device=/ipad|tablet|kindle|silk/i.test(ua)?'tablet':/mobile|android|iphone|ipod/i.test(ua)?'mobile':'desktop';
    var payload={path:path,title:(document.title||'').slice(0,180),referrer:document.referrer||'',visitorId:visitorId,device:device};
    try{fetch('https://techpulse-africa-api.techpulseafrica-preview.workers.dev/api/v1/analytics/pageview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',keepalive:true}).catch(function(){});}catch(e){}
  }
  record();
  window.addEventListener('popstate',record);
  var push=history.pushState,replace=history.replaceState;
  history.pushState=function(){var r=push.apply(this,arguments);record();return r;};
  history.replaceState=function(){var r=replace.apply(this,arguments);record();return r;};
})();