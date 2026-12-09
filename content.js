(()=>{
 let cfg={...Lab.defaults},until=0,lastDom=false,active=false,lastURL=location.href,video=null,baseline={},skipState={},lastSeek=0,lastError=0,nativeState={button:null,first:0,last:0,attempts:0},nativePending=false,previousMedia=null;
 const send=(type,extra={})=>chrome.runtime.sendMessage({type,...extra}).catch(()=>null);
 const event=(event,detail)=>{if(cfg.observe)send("event",{event,detail});};
 const selectors=[".ytp-skip-ad-button",".ytp-skip-ad-button-modern",".ytp-ad-skip-button",".ytp-ad-skip-button-modern",".ytp-ad-skip-button-container button",".ytp-ad-skip-button-slot button",".ytp-ad-skip-button-icon-modern",".videoAdUiSkipButton"];
 const adContainers=".video-ads.ytp-ad-module,.ytp-ad-player-overlay,.ytp-ad-action-interstitial-slot,.ytp-ad-player-overlay-layout__player-card-container,.ytp-ad-skip-button-container,.ytp-ad-skip-button-slot";
 function visible(e,p){
  if(!e||!p.contains(e)||!e.isConnected||e.disabled||e.getAttribute("aria-disabled")==="true")return false;
  const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return false;
  for(let n=e;n&&n!==p.parentElement;n=n.parentElement){const s=getComputedStyle(n);if(n.hidden||n.getAttribute("aria-hidden")==="true"||s.display==="none"||s.visibility==="hidden"||Number(s.opacity)===0)return false;}
  return getComputedStyle(e).pointerEvents!=="none";
 }
 function findSkip(p){
  if(!p)return null;
  const candidates=[...p.querySelectorAll(selectors.join(","))];
  for(const node of candidates){const button=node.closest("button,[role=button]")||node.querySelector("button,[role=button]")||node;if(visible(button,p))return button;}
  for(const container of p.querySelectorAll(adContainers)){
   for(const button of container.querySelectorAll("button,[role=button]")){
    const label=(button.getAttribute("aria-label")||button.textContent||"").trim().replace(/\s+/g," ");
    if(Lab.skipLabel(label)&&visible(button,p))return button;
   }
  }
  return null;
 }
 function trySkip(button,kind){
  if(kind==="sequence"){
   const rect=button.getBoundingClientRect(),opts={bubbles:true,cancelable:true,composed:true,view:window,clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2,button:0};
   for(const type of ["pointerdown","mousedown","pointerup","mouseup"]){
    if(!button.isConnected)return;
    const C=type.startsWith("pointer")?PointerEvent:MouseEvent;
    button.dispatchEvent(new C(type,{...opts,buttons:type.endsWith("down")?1:0,pointerId:1,pointerType:"mouse",isPrimary:true}));
   }
  }
  if(button.isConnected)button.click();
 }
 function restore(k){if(!video||!(k in baseline))return;const {before,applied}=baseline[k];if(video[k]===applied)video[k]=before;delete baseline[k];}
 function enforce(k,value){if(!video)return;if(!(k in baseline)){baseline[k]={before:video[k],applied:value};event("action",k+" on");}if(video[k]!==value)video[k]=value;}
 function tick(){
  if(location.href!==lastURL){lastURL=location.href;until=0;send("reset");event("navigation","SPA");lastSeek=0;skipState={};previousMedia=null;nativeState={button:null,first:0,last:0,attempts:0};}
  const p=document.querySelector("#movie_player"),v=p?.querySelector("video.html5-main-video")||p?.querySelector("video")||null;
  if(video!==v){restore("muted");restore("playbackRate");video=v;lastSeek=0;skipState={};previousMedia=null;}
  const dom=!!p&&(p.classList.contains("ad-showing")||p.classList.contains("ad-interrupting"));
  if(dom!==lastDom){lastDom=dom;event("dom",dom?"ad start":"ad end");}
  // Keep the proven 0.1.2 polling and click cadence. Only unlock the
  // next seek after an actual playback restart, not metadata/emptied events.
  const snapshot=video?{ad:dom,time:video.currentTime,duration:video.duration,seeking:video.seeking,ready:video.readyState}:null;
  if(Lab.confirmedRestart(previousMedia,snapshot)){
   lastSeek=0;
   // Preserve the last click timestamp: no immediate duplicate click on a reused control.
   if(skipState.attempts>=8)skipState={...skipState,attempts:1};
   event("action","confirmed ad restart");
  }
  previousMedia=snapshot;
  const signal=(cfg.dom&&dom)||(cfg.network&&Date.now()<until);
  if(signal!==active){active=signal;event("action",signal?"detected":"released");if(!signal){lastSeek=0;}}
  // A visible skip control is itself a signal, including on an end card
  // where ad-showing may already have disappeared.
  const button=(cfg.skip||cfg.nativeSkip||cfg.observe)?findSkip(p):null;
  const exiting=(cfg.skip||cfg.nativeSkip)&&!!button;
  if(!signal||!cfg.mute)restore("muted");else enforce("muted",true);
  if(!signal||!cfg.speed||exiting)restore("playbackRate");else if(video){try{enforce("playbackRate",16);}catch{restore("playbackRate");}}
  if(cfg.skip){
   const next=Lab.nextSkip(skipState,button,Date.now());
   if(next.button!==skipState.button&&button)event("action","skip visible; dom="+dom+" network="+(Date.now()<until));
   skipState=next;
   if(next.action){event("action","skip "+next.action+" attempt "+next.attempts);trySkip(button,next.action);}
   if(next.action&&next.attempts===8)event("action","skip retry limit reached");
  }else skipState={};
  if(cfg.nativeSkip&&dom&&button){
   const now=Date.now();
   if(nativeState.button!==button)nativeState={button,first:now,last:0,attempts:0};
   if(!nativePending&&nativeState.attempts<3&&now-nativeState.first>=(cfg.skip?1200:0)&&now-nativeState.last>=1500){
    nativeState.last=now;nativeState.attempts++;nativePending=true;
    event("action","native request "+nativeState.attempts+" ended="+!!video?.ended+" paused="+!!video?.paused+" time="+Math.round(video?.currentTime||0)+"/"+Math.round(video?.duration||0));
    send("native-skip").finally(()=>{nativePending=false;});
   }
  }else nativeState={button:null,first:0,last:0,attempts:0};
  if(signal&&cfg.seek&&!exiting&&video&&Number.isFinite(video.duration)&&video.duration>0.5&&Date.now()-lastSeek>1500){
    lastSeek=Date.now();try{const target=video.duration-0.1;if(video.currentTime<target-0.2){video.currentTime=target;event("action","seek near end");}}catch{}
  }
 }
 function safeTick(){try{tick();}catch(e){if(Date.now()-lastError>5000){lastError=Date.now();event("action","error "+String(e));}}}
 chrome.runtime.onMessage.addListener(m=>{if(m.type==="network"&&cfg.network){until=m.until;safeTick();}});
 chrome.storage.onChanged.addListener((c,area)=>{if(area==="local"&&c.settings){cfg={...Lab.defaults,...c.settings.newValue};if(!cfg.network)until=0;safeTick();}});
 send("hello").then(r=>{if(r?.settings)cfg=r.settings;if(r?.until)until=r.until;safeTick();});
 setInterval(safeTick,400);
 window.addEventListener("pagehide",()=>{restore("muted");restore("playbackRate");});
})();