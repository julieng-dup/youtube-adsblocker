const groups=[
 ["Observation",[["observe","Journal compact","Marqueurs, CPN pseudonymisés et actions."]]],
 ["Détection (actions lecteur)",[["dom","DOM du lecteur","Classes ad-showing / ad-interrupting."],["network","Signaux réseau","Bail de 12 s ; faux positifs possibles."]]],
 ["Actions lecteur",[["skip","Ignorer automatiquement","Clique sur le bouton visible."],["mute","Couper le son","Restaure le son initial."],["speed","Accélérer ×16","Restaure la vitesse initiale."],["seek","Sauter vers la fin · expérimental","Risque de déplacer la vidéo principale."]]],
 ["Blocage réseau indépendant",[["tracking","Bloquer les traceurs","adview / adinteraction / activeview."],["media","Bloquer le CPN publicitaire · expérimental","Après association CPN / host_cpn ; risque de lecture bloquée."]]]
];
const $=id=>document.getElementById(id);
let settings={...Lab.defaults},logs=[],busy=false;
function build(){for(const [group,items] of groups){const h=document.createElement("h2");h.textContent=group;$("options").append(h);for(const [key,title,desc] of items){const label=document.createElement("label"),input=document.createElement("input"),span=document.createElement("span"),b=document.createElement("strong"),small=document.createElement("small");input.type="checkbox";input.id=key;b.textContent=title;small.textContent=desc;span.append(b,small);label.append(input,span);$("options").append(label);input.addEventListener("change",save);}}}
async function request(m){const r=await chrome.runtime.sendMessage(m);if(!r||r.error)throw Error(r?.error||"Service indisponible");return r;}
function render(){for(const k of Object.keys(settings))$(k).checked=settings[k];$("count").textContent=logs.length+" / 1000";$("log").textContent=logs.slice(-25).reverse().map(x=>new Date(x.time).toLocaleTimeString()+" "+x.type+" "+(x.path||x.detail||x.rule||"")+" "+(x.cpn||"")+" "+(x.role||"")).join("\n")||"Aucun événement.";}
async function refresh(){if(busy)return;try{const r=await request({type:"get"});if(busy)return;settings=r.settings;logs=r.logs;render();}catch(e){$("status").textContent=String(e);}}
async function save(){if(busy)return;busy=true;const wanted={};for(const k of Object.keys(settings)){$(k).disabled=true;wanted[k]=$(k).checked;}try{const r=await request({type:"settings",settings:wanted});settings=r.settings;$("status").textContent="Réglages appliqués.";}catch(e){$("status").textContent=String(e);}finally{busy=false;for(const k of Object.keys(settings))$(k).disabled=false;render();await refresh();}}
$("refresh").onclick=refresh;
$("clear").onclick=async()=>{try{await request({type:"clear"});await refresh();}catch(e){$("status").textContent=String(e);}};
$("export").onclick=async()=>{try{const r=await request({type:"get"});const blob=new Blob([JSON.stringify({version:"0.1.0",exportedAt:new Date().toISOString(),settings:r.settings,logs:r.logs},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="youtube-adsblocker-lab.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}catch(e){$("status").textContent=String(e);}};
build();refresh();setInterval(refresh,2000);