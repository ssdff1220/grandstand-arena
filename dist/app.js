import * as venue from './scene.js';
import {initCrowd} from './crowd.js';
import {initMedia} from './media.js';
const el=id=>document.getElementById(id);
const screen=el('screen'),stage=el('stage');
const crowd=initCrowd(el('effects'));
const media=initMedia(screen,el('sources'));
el('castNow').onclick=()=>media.cast();
let arena;
try{arena=await venue.initScene(stage,screen)}catch(error){console.error(error);stage.append(screen);screen.style.cssText='position:absolute;inset:5%;width:90%;height:90%';el('presence').textContent='平面观赛'}
const seat=el('seat');
for(let i=0;i<48;i++){seat.add(new Option(String.fromCharCode(65+Math.floor(i/8))+'排 '+(1+i%8)+'座',i))}
seat.value='35';seat.onchange=()=>arena?.seat(+seat.value);
arena?.seat(35);
const id=crypto.randomUUID?.()||Math.random().toString(36);
let shared=false,muted=false,last=0;
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('grandstand-audience'):null;
function receive(kind,data){if(kind==='reaction'){if(data.id!==id && Number(data.seat)!==currentSeat && /^#[0-9a-f]{6}$/i.test(data.jersey)){arena?.setTeam?.(Number(data.seat),Object.hasOwn(teams,data.team)?data.team:null);arena?.setFaction?.(Number(data.seat),data.faction);arena?.setJersey?.(Number(data.seat),data.jersey)}arena?.react(data.type,data.seat,data.id===id);crowd.react(data.type)}else if(kind==='chat'){if(danmuEnabled){const line=document.createElement('span');line.className='danmu';line.style.top=(12+Math.random()*48)+'%';line.textContent=data.message;el('effects').append(line);line.addEventListener('animationend',()=>line.remove());}const li=document.createElement('li');li.textContent=(data.id===id?'你':'观众')+' · '+data.message;el('messages').append(li);if(el('messages').children.length>60)el('messages').firstChild.remove();if(!el('chatPanel').hidden)li.scrollIntoView({block:'nearest'})}}
if(channel)channel.onmessage=e=>{if(!shared)receive(e.data.kind,e.data.data)};
function send(kind,data){data.id=id;receive(kind,data);if(shared){fetch('/arena-'+(kind==='chat'?'chat':'react')+'?'+new URLSearchParams(data),{method:'POST'}).catch(console.warn)}else channel?.postMessage({kind,data})}
fetch('/arena-mode').then(r=>r.text()).then(mode=>{if(mode!=='shared')return;const stream=new EventSource('/arena-events');stream.onopen=()=>shared=true;stream.onerror=()=>{shared=false;el('presence').textContent='正在重连'};stream.addEventListener('audience',e=>el('presence').textContent=e.data+' 人在场');for(const kind of ['chat','reaction'])stream.addEventListener(kind,e=>{const data=JSON.parse(e.data);if(data.id!==id)receive(kind,data)})}).catch(()=>{});
function react(type){if(Date.now()-last<350)return;last=Date.now();send('reaction',{type,seat:seat.value,jersey,faction,team:el('team').value})}
const buttons=[...document.querySelectorAll('[data-type]')];for(const b of buttons)b.onclick=()=>react(b.dataset.type);
el('chatForm').onsubmit=e=>{e.preventDefault();const message=el('msg').value.trim();if(message)send('chat',{message});el('msg').value=''};
el('mute').onclick=()=>{muted=!muted;crowd.mute(muted);el('mute').textContent='观众音效 · '+(muted?'关':'开')};
el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
window.addEventListener('keydown',e=>{if(e.repeat||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName))return;const b=e.code==='Space'?buttons[0]:buttons[Number(e.key)-1];if(b){e.preventDefault();react(b.dataset.type)}});

const phrases=['别急，有钳！','这都能接？','半场开香槟','这把我奶的','把把起大狙，把把没经济','保枪也是战术','一滴血也是满状态','教练正在热身','这烟里有人！','牛逼','漂！漂！漂！','下一张图：飞机场','发送他们的房子','真他妈菜','傻逼'];
let phraseOffset=0;
function showPhrases(){el('memes').querySelectorAll('[data-phrase]').forEach(b=>b.remove());
for(let i=0;i<6;i++){const phrase=phrases[(phraseOffset+i)%phrases.length];
 const button=document.createElement('button');button.dataset.phrase=phrase;button.textContent=phrase;button.onclick=()=>send('chat',{message:phrase});el('memes').append(button)
}
}
el('morePhrases').onclick=()=>{phraseOffset=(phraseOffset+6)%phrases.length;showPhrases()};showPhrases();
for(const [i,b] of [...el('look').children].entries()){const delta=[[.22,0],[0,.15],[0,-.15],[-.22,0]][i];b.onclick=()=>arena?.look(...delta)}

const readPreference=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
function savePreference(key,value){try{localStorage.setItem(key,value)}catch{}}
let danmuEnabled=readPreference('arena.danmu','on')==='on';
function syncDanmu(){el('danmuToggle').textContent='弹幕 · '+(danmuEnabled?'开':'关');el('danmuToggle').setAttribute('aria-pressed',String(danmuEnabled));if(!danmuEnabled)el('effects').querySelectorAll('.danmu').forEach(n=>n.remove())}
syncDanmu();el('danmuToggle').onclick=()=>{danmuEnabled=!danmuEnabled;syncDanmu();savePreference('arena.danmu',danmuEnabled?'on':'off')};
const teamGroups={
 '中国与亚洲':{'TYLOO':'#d2383f','Lynn Vision':'#65bad2','Rare Atom':'#8869e3','The MongolZ':'#b67945','Chinggis Warriors':'#a06745','ATOX':'#e29e3a','NKT':'#cf283c','JiJieHao':'#fc9150'},
 '欧洲与独联体':{'Vitality':'#f7ce25','NAVI':'#ead844','Spirit':'#abb9c8','FaZe':'#e34e55','MOUZ':'#d63655','G2':'#ededec','Falcons':'#2bae73','Astralis':'#ea3943','Ninjas in Pyjamas':'#d7ef42','Fnatic':'#ff901e','Heroic':'#c64449','GamerLegion':'#46b0ec','BIG':'#dddddf','Virtus.pro':'#f38d31','3DMAX':'#e34047','B8':'#ecad35','Aurora':'#47dca2','ENCE':'#e9a653','Eternal Fire':'#3e9cb8','FUT':'#c83f48','1win':'#388aff','Monte':'#53bbef','BetBoom':'#f1c832','PARIVISION':'#59d4c2'},
 '美洲与大洋洲':{'FURIA':'#394351','Liquid':'#294a75','MIBR':'#53a9bf','paiN':'#df374f','Imperial':'#4bad66','Legacy':'#e6c75d','9z':'#905ace','M80':'#cfab61','NRG':'#c6c0e1','Complexity':'#405eb0','Wildcard':'#b53654','FlyQuest':'#589d57'}
};
const teams={'自由配色':'#ff8038',...Object.assign({},...Object.values(teamGroups))};
el('team').add(new Option('自由配色','自由配色'));
for(const [region,entries] of Object.entries(teamGroups)){
 const group=document.createElement('optgroup');group.label=region;
 for(const name of Object.keys(entries))group.append(new Option(name,name));
 el('team').append(group)
}
let favorite=readPreference('arena.team','自由配色');
if(!Object.hasOwn(teams,favorite))favorite='自由配色';
el('team').value=favorite;
let jersey=readPreference('arena.jersey',teams[favorite]);
if(!/^#[0-9a-f]{6}$/i.test(jersey))jersey=teams[favorite];
el('jerseyColor').value=jersey;
let faction=readPreference('arena.faction','ct')==='t'?'t':'ct';
el('faction').value=faction;
el('faction').onchange=()=>{faction=el('faction').value;savePreference('arena.faction',faction);applyJersey()};
let preview,currentSeat=Number(seat.value),statsStarted=false;
function applyJersey(){arena?.setTeam?.(currentSeat,el('team').value);preview?.setTeam?.(el('team').value);arena?.setFaction?.(currentSeat,faction);preview?.setFaction?.(faction);arena?.setJersey?.(currentSeat,jersey);preview?.setColor(jersey);savePreference('arena.jersey',jersey);savePreference('arena.team',el('team').value)}
el('jerseyColor').oninput=e=>{jersey=e.target.value;applyJersey()};
el('team').onchange=e=>{jersey=teams[e.target.value];el('jerseyColor').value=jersey;applyJersey()};
seat.onchange=()=>{setWalking(false);arena?.setTeam?.(currentSeat,null);arena?.setFaction?.(currentSeat,null);arena?.setJersey?.(currentSeat,null);currentSeat=Number(seat.value);arena?.seat(currentSeat);applyJersey()};applyJersey();
const panels={settings:'panel',chatToggle:'chatPanel',teamToggle:'teamPanel',statsToggle:'statsPanel'};
for(const [button,panel] of Object.entries(panels))el(button).onclick=()=>{
 const open=el(panel).hidden;
 for(const name of Object.values(panels))el(name).hidden=true;
 el(panel).hidden=!open;
 if(open&&panel==='chatPanel')el('msg').focus();
 if(open&&panel==='teamPanel'&&!preview){preview=venue.initJerseyPreview?.(el('jerseyPreview'));preview?.setTeam?.(el('team').value);preview?.setFaction?.(faction);preview?.setColor(jersey)}
 if(open&&panel==='statsPanel'&&!statsStarted){statsStarted=true;import('./stats.js').then(m=>m.initStats(el('stats'))).catch(()=>{statsStarted=false;el('stats').textContent='数据面板暂时无法加载，请关闭后重试。'})}
};
for(const close of document.querySelectorAll('.dismiss,#close,#chatClose'))close.onclick=()=>close.closest('aside').hidden=true;

let walking=false;
function setWalking(value){
 walking=Boolean(value&&arena);arena?.walk(walking);el('walkToggle').textContent=walking?'回座观赛':'起身走动';el('walkToggle').setAttribute('aria-pressed',String(walking));el('walkTools').hidden=!walking;
}
el('walkToggle').onclick=()=>setWalking(!walking);
for(const button of el('walkTools').querySelectorAll('button')){
 let timer;
 const stop=()=>{clearInterval(timer);timer=null};
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);arena?.step(button.dataset.step);timer=setInterval(()=>arena?.step(button.dataset.step),140)};
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=stop;
 button.onclick=e=>{if(!e.detail)arena?.step(button.dataset.step)};
}
