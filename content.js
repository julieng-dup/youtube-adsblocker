(()=>{
 let cfg={...Lab.defaults},until=0,lastDom=false,active=false,lastURL=location.href,video=null,baseline={},lastSkip=null,lastSeek=0,lastError=0;
 const send=(type,extra={})=>chrome.runtime.sendMessage({type,...extra}).catch(()=>null);
 const event=(event,detail)=>{if(cfg.observe)send("event",{event,detail});};
 const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden";
 function restore(k){if(!video||!(k in baseline))return;const {before,applied}=baseline[k];if(video[k]===applied)video[k]=before;delete baseline[k];}
 function enforce(k,value){if(!video)return;if(!(k in baseline)){baseline[k]={before:video[k],applied:value};event("action",k+" on");}if(video[k]!==value)video[k]=value;}
 function tick(){
  if(location.href!==lastURL){lastURL=location.href;until=0;send("reset");event("navigation","SPA");lastSeek=0;lastSkip=null;}
  const p=document.querySelector("#movie_player"),v=p?.querySelector("video.html5-main-video")||p?.querySelector("video")||null;
  if(video!==v){restore("muted");restore("playbackRate");video=v;lastSeek=0;lastSkip=null;}
  const dom=!!p&&(p.classList.contains("ad-showing")||p.classList.contains("ad-interrupting"));
  if(dom!==lastDom){lastDom=dom;event("dom",dom?"ad start":"ad end");}
  const signal=(cfg.dom&&dom)||(cfg.network&&Date.now()<until);
  if(signal!==active){active=signal;event("action",signal?"detected":"released");if(!signal){lastSeek=0;lastSkip=null;}}
  if(!signal||!cfg.mute)restore("muted");else enforce("muted",true);
  if(!signal||!cfg.speed)restore("playbackRate");else if(video){try{enforce("playbackRate",16);}catch{restore("playbackRate");}}
  if(signal&&cfg.skip&&p){
    const button=[...p.querySelectorAll(".ytp-skip-ad-button,.ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-ad-skip-button-slot button")].find(e=>visible(e)&&!e.disabled&&e.getAttribute("aria-disabled")!=="true");
    if(button&&button!==lastSkip){lastSkip=button;button.click();event("action","skip click");}else if(!button)lastSkip=null;
  }
  if(signal&&cfg.seek&&video&&Number.isFinite(video.duration)&&video.duration>0.5&&Date.now()-lastSeek>1500){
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