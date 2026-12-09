globalThis.Lab={defaults:{"observe":true,"dom":true,"network":false,"skip":false,"nativeSkip":false,"mute":false,"speed":false,"seek":false,"tracking":false,"media":false},classify:function classify(raw){
 const u=new URL(raw),p=u.searchParams,path=u.pathname.split("/").pop();
 const id=k=>{const x=p.get(k);return x&&/^[A-Za-z0-9_-]{8,40}$/.test(x)?x:null};
 const ad=p.get("el")==="adunit"||p.get("pltype")==="adhost";
 const media=path==="videoplayback"&&/(^|\.)googlevideo\.com$/.test(u.hostname);
 if(!media&&!["adview","ads","adinteraction","activeview","activeview_ext","ptracking","atr","playback","watchtime","qoe"].includes(path))return null;
 return {path,media,ad,cpn:id("cpn"),host:id("host_cpn")};
},pair:function pair(e){return !!(e&&e.ad&&e.cpn&&e.host&&e.cpn!==e.host);},mediaRule:function mediaRule(id,tab,cpn){
 if(!/^[A-Za-z0-9_-]{8,40}$/.test(cpn))throw Error("Invalid CPN");
 return {id,priority:1,action:{type:"block"},condition:{tabIds:[tab],requestDomains:["googlevideo.com"],regexFilter:"[?&]cpn="+cpn+"(&|$)",isUrlFilterCaseSensitive:true,resourceTypes:["media","xmlhttprequest","other"]}};
},trackingRules:[{"id":1,"priority":1,"action":{"type":"block"},"condition":{"initiatorDomains":["youtube.com"],"requestDomains":["youtube.com","google.com","doubleclick.net","googleadservices.com","googlesyndication.com"],"regexFilter":"/adview[?]","resourceTypes":["xmlhttprequest","ping","image","other","sub_frame"]}},{"id":2,"priority":1,"action":{"type":"block"},"condition":{"initiatorDomains":["youtube.com"],"requestDomains":["youtube.com","google.com","doubleclick.net","googleadservices.com","googlesyndication.com"],"regexFilter":"/adinteraction[?]","resourceTypes":["xmlhttprequest","ping","image","other","sub_frame"]}},{"id":3,"priority":1,"action":{"type":"block"},"condition":{"initiatorDomains":["youtube.com"],"requestDomains":["youtube.com","google.com","doubleclick.net","googleadservices.com","googlesyndication.com"],"regexFilter":"/activeview[?]","resourceTypes":["xmlhttprequest","ping","image","other","sub_frame"]}},{"id":4,"priority":1,"action":{"type":"block"},"condition":{"initiatorDomains":["youtube.com"],"requestDomains":["youtube.com","google.com","doubleclick.net","googleadservices.com","googlesyndication.com"],"regexFilter":"/activeview_ext[?]","resourceTypes":["xmlhttprequest","ping","image","other","sub_frame"]}}],hosts:["*://*.youtube.com/*","*://*.googlevideo.com/*","*://*.doubleclick.net/*","*://*.google.com/*","*://*.googleadservices.com/*","*://*.googlesyndication.com/*"]};

Lab.nextSkip = function nextSkip(previous,button,now){
 if(!button)return {button:null,attempts:0,last:0,action:null};
 const s=previous.button===button?previous:{button,attempts:0,last:0};
 if(s.attempts>=8||(s.attempts&&now-s.last<1000))return {...s,action:null};
 return {...s,attempts:s.attempts+1,last:now,action:s.attempts%2===0?"click":"sequence"};
};

Lab.nativeSkipPlayer = function nativeSkipPlayer(p){
 if(p===undefined)p=document.querySelector('#movie_player');
 if(!p)return "no-player";
 if(!p.classList.contains("ad-showing")&&!p.classList.contains("ad-interrupting"))return "not-ad";
 if(typeof p.skipAd!=="function")return "unavailable";
 try{p.skipAd();return "called";}catch{return "exception";}
};

Lab.confirmedRestart = function confirmedRestart(prev,next){
 return !!(prev&&next&&prev.ad&&next.ad&&!prev.seeking&&!next.seeking&&Number.isFinite(prev.duration)&&prev.duration>2&&prev.time>=prev.duration-0.5&&next.time>=0&&next.time<0.7&&next.ready>=2);
};
Lab.skipLabel = function skipLabel(label){
 return /^(?:ignorer(?: (?:la publicité|l['’]annonce|les annonces|les publicités))?|passer (?:la publicité|l['’]annonce)|skip(?: ads?| advertisement| video)?)(?:\s+\d+)?$/i.test(label.trim().replace(/\s+/g," "));
};
