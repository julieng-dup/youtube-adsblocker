importScripts("core.js");
const {defaults,classify,pair,mediaRule,trackingRules,hosts}=Lab;
const S=chrome.storage.session,L=chrome.storage.local,D=chrome.declarativeNetRequest;
let chain=Promise.resolve();
function queue(fn){const next=chain.then(fn);chain=next.catch(e=>console.warn("Lab",e));return next;}
async function settings(){return {...defaults,...(await L.get("settings")).settings};}
async function state(){return (await S.get("lab")).lab||{logs:[],tabs:{},next:100};}
async function save(s){await S.set({lab:s});}
function tabState(s,id){return s.tabs[id]??={aliases:{},ad:[],hosts:[],rules:[],lease:0};}
function alias(t,id){if(!id)return null;return t.aliases[id]??=("CPN"+(Object.keys(t.aliases).length+1));}
function log(s,tab,type,data={}){s.logs.push({time:Date.now(),tab,type,...data});if(s.logs.length>1000)s.logs.splice(0,s.logs.length-1000);}
async function clearTab(s,id){const t=s.tabs[id];if(t?.rules.length)await D.updateSessionRules({removeRuleIds:t.rules.map(r=>r.id)});delete s.tabs[id];}
async function apply(cfg){
 const old=await D.getDynamicRules();
 await D.updateDynamicRules({removeRuleIds:old.map(r=>r.id),addRules:cfg.tracking?trackingRules:[]});
 if(!cfg.media){const rules=await D.getSessionRules();if(rules.length)await D.updateSessionRules({removeRuleIds:rules.map(r=>r.id)});const s=await state();for(const t of Object.values(s.tabs))t.rules=[];await save(s);}
}
chrome.runtime.onInstalled.addListener(()=>queue(async()=>apply(await settings())));
chrome.runtime.onStartup.addListener(()=>queue(async()=>apply(await settings())));
chrome.tabs.onRemoved.addListener(id=>queue(async()=>{const s=await state();await clearTab(s,id);await save(s);}));
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.status==="loading")queue(async()=>{const s=await state();await clearTab(s,id);await save(s);});});
chrome.webRequest.onBeforeRequest.addListener(d=>{
 if(d.tabId<0||!d.initiator)return;
 let e;try{if(!/(^|\.)youtube\.com$/.test(new URL(d.initiator).hostname))return;e=classify(d.url);}catch{return;}
 if(!e)return;
 queue(async()=>{
  const cfg=await settings();if(!cfg.observe&&!cfg.network&&!cfg.media)return;
  const s=await state(),t=tabState(s,d.tabId);
  if(pair(e)){
    if(!t.hosts.includes(e.host))t.hosts.push(e.host);
    t.ad=t.ad.filter(x=>x!==e.host);
    const bad=t.rules.filter(r=>r.cpn===e.host);
    if(bad.length){await D.updateSessionRules({removeRuleIds:bad.map(r=>r.id)});t.rules=t.rules.filter(r=>r.cpn!==e.host);}
    if(!t.hosts.includes(e.cpn)&&!t.ad.includes(e.cpn))t.ad.push(e.cpn);
    if(cfg.media&&t.ad.includes(e.cpn)&&!t.rules.some(r=>r.cpn===e.cpn)){
      const expired=t.rules.length>=16?t.rules.slice(0,1):[],id=s.next++;
      try{await D.updateSessionRules({removeRuleIds:expired.map(r=>r.id),addRules:[mediaRule(id,d.tabId,e.cpn)]});t.rules=t.rules.filter(r=>!expired.includes(r));t.rules.push({id,cpn:e.cpn});if(cfg.observe)log(s,d.tabId,"media-rule",{cpn:alias(t,e.cpn),rule:id});}catch(err){if(cfg.observe)log(s,d.tabId,"error",{message:String(err).slice(0,200)});}
    }
  }
  if(cfg.observe)log(s,d.tabId,"network",{requestTime:d.timeStamp,path:e.path,ad:e.ad,cpn:alias(t,e.cpn),host:alias(t,e.host),role:e.cpn&&t.ad.includes(e.cpn)?"ad":e.cpn&&t.hosts.includes(e.cpn)?"host":"unknown"});
  const signal=e.ad&&["playback","watchtime","ptracking","atr"].includes(e.path)||e.media&&t.ad.includes(e.cpn);
  if(cfg.network&&signal){t.lease=Date.now()+12000;chrome.tabs.sendMessage(d.tabId,{type:"network",until:t.lease}).catch(()=>{});}
  await save(s);
 });
},{urls:hosts});
if(D.onRuleMatchedDebug)D.onRuleMatchedDebug.addListener(info=>queue(async()=>{const cfg=await settings();if(!cfg.observe)return;const s=await state();log(s,info.request.tabId,"blocked",{rule:info.rule.ruleId});await save(s);}));
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 const popup=sender.url?.startsWith(chrome.runtime.getURL("popup.html")),fromTab=sender.tab?.id;
 if(!popup&&fromTab==null)return;
 queue(async()=>{
  if(m.type==="settings"&&popup){const cfg={...defaults};for(const k of Object.keys(defaults))if(typeof m.settings?.[k]==="boolean")cfg[k]=m.settings[k];await apply(cfg);await L.set({settings:cfg});return {settings:cfg};}
  if(m.type==="native-skip"&&fromTab!=null&&sender.frameId===0){
   const cfg=await settings();if(!cfg.nativeSkip)return {status:"disabled"};
   let status;
   try{
    const result=await chrome.scripting.executeScript({target:{tabId:fromTab,frameIds:[0]},world:"MAIN",func:Lab.nativeSkipPlayer,args:[]});
    status=result[0]?.result||"no-result";
   }catch{status="injection-failed";}
   if(cfg.observe){const s=await state();log(s,fromTab,"action",{detail:"native skip "+status});await save(s);}
   return {status};
  }
  if(m.type==="get"&&popup)return {settings:await settings(),logs:(await state()).logs};
  if(m.type==="clear"&&popup){const s=await state();s.logs=[];await save(s);return {};}
  if(m.type==="hello"&&fromTab!=null){const s=await state();return {settings:await settings(),until:s.tabs[fromTab]?.lease||0};}
  if(m.type==="event"&&fromTab!=null){const cfg=await settings();if(cfg.observe){const s=await state();log(s,fromTab,["dom","action","navigation"].includes(m.event)?m.event:"event",{detail:String(m.detail).slice(0,120)});await save(s);}return {};}
  if(m.type==="reset"&&fromTab!=null){const s=await state();await clearTab(s,fromTab);await save(s);return {};}
  return {};
 }).then(reply,e=>reply({error:String(e)}));return true;
});