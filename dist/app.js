import {teams, teamGroups, teamKit} from './team-kits.mjs';
import {avatarOptions, faceFields, faceValue, gasCue, hasFixedAppearance} from './avatar-options.mjs';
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
function receive(kind,data){if(kind==='reaction'){if(data.id!==id && Number(data.seat)!==currentSeat){const remote=data.appearance??{};const team=remote.team||data.team;arena?.setAppearance?.(Number(data.seat),{...remote,team:Object.hasOwn(teams,team)?team:null,jerseyColor:remote.jerseyColor||data.jersey})}arena?.react(data.type,data.seat,data.id===id,data.type==='smoke'?crowd.exhale:undefined);crowd.react(data.type)}else if(kind==='chat'){if(danmuEnabled){const line=document.createElement('span');line.className='danmu';line.style.top=(12+Math.random()*48)+'%';line.textContent=data.message;el('effects').append(line);line.addEventListener('animationend',()=>line.remove());}const li=document.createElement('li');li.textContent=(data.id===id?'你':'观众')+' · '+data.message;el('messages').append(li);if(el('messages').children.length>60)el('messages').firstChild.remove();if(!el('chatPanel').hidden)li.scrollIntoView({block:'nearest'})}}
if(channel)channel.onmessage=e=>{if(!shared)receive(e.data.kind,e.data.data)};
function send(kind,data){data.id=id;receive(kind,data);if(shared){fetch('/arena-'+(kind==='chat'?'chat':'react')+'?'+new URLSearchParams({...data,...(data.appearance?{appearance:JSON.stringify(data.appearance)}:{})}),{method:'POST'}).catch(console.warn)}else channel?.postMessage({kind,data})}
fetch('/arena-mode').then(r=>r.text()).then(mode=>{if(mode!=='shared')return;const stream=new EventSource('/arena-events');stream.onopen=()=>shared=true;stream.onerror=()=>{shared=false;el('presence').textContent='正在重连'};stream.addEventListener('audience',e=>el('presence').textContent=e.data+' 人在场');for(const kind of ['chat','reaction'])stream.addEventListener(kind,e=>{const data=JSON.parse(e.data);if(data.id!==id)receive(kind,data)})}).catch(()=>{});
function react(type){if(Date.now()-last<350)return;last=Date.now();if(type==='smoke')crowd.prepare();send('reaction',{type,seat:seat.value,jersey:appearance.jerseyColor,team:appearance.team,appearance:{...appearance}})}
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
el('team').add(new Option('自由配色','自由配色'));
for(const [region,entries] of Object.entries(teamGroups)){
 const group=document.createElement('optgroup');group.label=region;
 for(const name of Object.keys(entries))group.append(new Option(name,name));
 el('team').append(group)
}
// ===== 角色外观（6号 · 角色编辑；数据格式供 2号 人物模型读取） =====
// window.ARENA_APPEARANCE = {
//   gender:'male'|'female', style:角色模板, team:'自由配色'|队伍名, jerseyColor:'#rrggbb',
//   hair:'none'|'buzz'|'short'|'long'|'spiky', hairColor:'#rrggbb',
//   hat:'none'|'cap'|'beanie'|'bucket', backName:'≤8字符'
// }
const APPEARANCE_KEY='arena.appearance';
let preview,currentSeat=Number(seat.value),statsStarted=false;
let appearance={gender:'male',style:'fan',team:readPreference('arena.team','自由配色'),jerseyColor:readPreference('arena.jersey',teams['自由配色']),hair:'short',hairColor:'#1a1a1a',hat:'none',backName:''};
if(!Object.hasOwn(teams,appearance.team))appearance.team='自由配色';
if(!/^#[0-9a-f]{6}$/i.test(appearance.jerseyColor))appearance.jerseyColor=teams[appearance.team];
try{const saved=JSON.parse(localStorage.getItem(APPEARANCE_KEY)||'null');if(saved&&typeof saved==='object')appearance={...appearance,...saved}}catch{}
Object.assign(appearance,avatarOptions(appearance));
appearance.gender=appearance.gender==='female'?'female':'male';
if(!Object.hasOwn(teams,appearance.team))appearance.team='自由配色';
if(!/^#[0-9a-f]{6}$/i.test(appearance.jerseyColor))appearance.jerseyColor=teams[appearance.team];
appearance.hair=['none','buzz','short','long','spiky'].includes(appearance.hair)?appearance.hair:'short';
appearance.hairColor=/^#[0-9a-f]{6}$/i.test(appearance.hairColor)?appearance.hairColor:'#1a1a1a';
appearance.hat=['none','cap','beanie','bucket'].includes(appearance.hat)?appearance.hat:'none';
appearance.backName=String(appearance.backName||'').slice(0,8);
function saveAppearance(){try{localStorage.setItem(APPEARANCE_KEY,JSON.stringify(appearance))}catch{};window.ARENA_APPEARANCE={...appearance}}
function applyAppearance(){
 const kit=teamKit(appearance.team);
 el('outfit').options[0].textContent=kit.sport==='basketball'?'无袖比赛球衣':kit.team==='T1'?'战队比赛夹克':'短袖比赛球衣';
 el('teamPanel').dataset.style=appearance.style;
 document.querySelectorAll('.fan-style-card').forEach(card=>card.classList.toggle('active',card.dataset.style===appearance.style));
 const fixed=hasFixedAppearance(appearance.style);
 document.querySelector('.avatar-tabs').hidden=fixed;
 if(fixed&&el('avatar-style').hidden)selectEditorView('style');
 arena?.setAppearance?.(currentSeat,appearance);
 preview?.setAppearance?.(appearance);
 saveAppearance();
}
el('gender').value=appearance.gender;el('team').value=appearance.team;el('jerseyColor').value=appearance.jerseyColor;
el('hair').value=appearance.hair;el('hairColor').value=appearance.hairColor;el('hat').value=appearance.hat;el('backName').value=appearance.backName;
el('gender').onchange=()=>{appearance.gender=el('gender').value;applyAppearance()};
el('team').onchange=()=>{appearance.team=el('team').value;appearance.jerseyColor=teams[el('team').value];el('jerseyColor').value=appearance.jerseyColor;applyAppearance()};
el('jerseyColor').oninput=()=>{appearance.jerseyColor=el('jerseyColor').value;applyAppearance()};
el('hair').onchange=()=>{appearance.hair=el('hair').value;applyAppearance()};
el('hairColor').oninput=()=>{appearance.hairColor=el('hairColor').value;applyAppearance()};
el('hat').onchange=()=>{appearance.hat=el('hat').value;applyAppearance()};
el('backName').oninput=()=>{appearance.backName=el('backName').value.slice(0,8);applyAppearance()};
for(const card of document.querySelectorAll('.fan-style-card'))card.onclick=()=>{appearance.style=card.dataset.style;applyAppearance()};
el('previewTurn').onclick=()=>preview?.turn();
el('outfit').value=appearance.outfit;
el('outfit').onchange=()=>{
 appearance.outfit=el('outfit').value;
 applyAppearance();
};
const faceInputs=new Map();
for(const [key,title] of Object.entries(faceFields)){
 const label=document.createElement('label');
 const name=document.createElement('span');
 const input=document.createElement('input');
 const output=document.createElement('output');
 name.textContent=title;
 input.type='range';
 input.min=-100;
 input.max=100;
 input.value=appearance[key];
 output.value=input.value;
 input.oninput=()=>{
  appearance[key]=faceValue(input.value);
  output.value=input.value;
  applyAppearance();
 };
 label.append(name,input,output);
 el('faceControls').append(label);
 faceInputs.set(key,{input,output});
}
el('resetFace').onclick=()=>{
 for(const [key,{input,output}] of faceInputs){
  appearance[key]=0;
  input.value=output.value='0';
 }
 applyAppearance();
};
const editorTabs=[...document.querySelectorAll('[data-editor-view]')];
function selectEditorView(view){
 for(const item of editorTabs){
  const selected=item.dataset.editorView===view;
  item.setAttribute('aria-pressed',String(selected));
  el('avatar-'+item.dataset.editorView).hidden=!selected;
 }
 preview?.view(view==='face');
}
for(const tab of editorTabs)tab.onclick=()=>selectEditorView(tab.dataset.editorView);
for(const button of document.querySelectorAll('[data-preview-action]')){
 button.onclick=()=>{
  if(!preview)return;
  const action=button.dataset.previewAction;
  if(action==='smoke')crowd.prepare();
  preview.play(action,action==='smoke'?crowd.exhale:undefined);
  if(action==='gas')crowd.puff(gasCue);
 };
}
seat.onchange=()=>{setWalking(false);arena?.setAppearance?.(currentSeat,null);currentSeat=Number(seat.value);arena?.seat(currentSeat);applyAppearance()};
applyAppearance();
const panels={settings:'panel',chatToggle:'chatPanel',teamToggle:'teamPanel',statsToggle:'statsPanel'};
for(const [button,panel] of Object.entries(panels))el(button).onclick=()=>{
 const open=el(panel).hidden;
 for(const name of Object.values(panels))el(name).hidden=true;
 el(panel).hidden=!open;
 if(open&&panel==='chatPanel')el('msg').focus();
 if(open&&panel==='teamPanel'&&!preview){preview=venue.initJerseyPreview?.(el('jerseyPreview'));preview?.setAppearance?.(appearance)}
 if(open&&panel==='statsPanel'&&!statsStarted){statsStarted=true;import('./stats.js').then(m=>m.initStats(el('stats'))).catch(()=>{statsStarted=false;el('stats').textContent='数据面板暂时无法加载，请关闭后重试。'})}
};
for(const close of document.querySelectorAll('.dismiss,#close,#chatClose'))close.onclick=()=>close.closest('aside').hidden=true;

let walking=false;
function setWalking(value){
 const wasWalking=walking;walking=Boolean(value&&arena);arena?.walk(walking);if(walking!==wasWalking)react(walking?'walk':'sit');el('walkToggle').textContent=walking?'回座观赛':'起身走动';el('walkToggle').setAttribute('aria-pressed',String(walking));el('walkTools').hidden=!walking;
}
el('walkToggle').onclick=()=>setWalking(!walking);
for(const button of el('walkTools').querySelectorAll('button')){
 let timer;
 const stop=()=>{clearInterval(timer);timer=null};
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);arena?.step(button.dataset.step);timer=setInterval(()=>arena?.step(button.dataset.step),140)};
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=stop;
 button.onclick=e=>{if(!e.detail)arena?.step(button.dataset.step)};
}

// ===== 首页入口（登录前） =====
// 进房参数约定（5号 · 联机同学按此接口实现）：
// window.ARENA_ENTRY = {
//   mode:'host'|'guest'|'public',     // 创建好友房 / 凭邀请码加入 / 公共观赛厅
//   room:'ABC123',                     // 好友房邀请码（host/guest 时有效；host 由 5号 生成）
//   platform:'huya'|'bili'|'douyin'|'douyu', // 直播平台
//   roomId:'660000',                   // 直播间号
// }
const PLATFORM_NAMES={huya:'虎牙',bili:'哔哩哔哩',douyin:'抖音',douyu:'斗鱼'};
function enterArena(entry){
 window.ARENA_ENTRY=entry;
 try{history.replaceState(null,'','#'+new URLSearchParams(entry))}catch{}
 el('home').hidden=true;
 el('teamPanel').hidden=true;el('teamPanel').classList.remove('over-home');
 const tag=entry.mode==='host'?'好友房 · 房主':entry.mode==='guest'?('好友房 · '+entry.room):'公共厅';
 el('presence').textContent=tag+(entry.platform?(' · '+(PLATFORM_NAMES[entry.platform]||entry.platform)+' '+entry.roomId):'');
 if(entry.mode==='public'&&entry.platform&&entry.roomId){media.setSource(entry.platform,entry.roomId);media.play()}
}
// 首页直接打开「我的角色」面板（显示在首页之上）
el('editRoleHome').onclick=()=>{
 const panel=el('teamPanel');
 panel.classList.add('over-home');panel.hidden=false;
 if(!preview){preview=venue.initJerseyPreview?.(el('jerseyPreview'));preview?.setAppearance?.(appearance)}
 applyAppearance();
};
el('hostCreate').onclick=()=>{
 const platform=el('hostPlatform').value,roomId=el('hostRoomId').value.trim();
 if(!roomId){alert('请填写直播间号');return}
 const room=(crypto.randomUUID?.()||Math.random().toString(36)).slice(0,6).toUpperCase();
 enterArena({mode:'host',room,platform,roomId});
};
el('guestJoin').onclick=()=>{
 const room=el('inviteCode').value.trim().toUpperCase();
 if(!room){alert('请输入邀请码');return}
 enterArena({mode:'guest',room});
};
el('publicEnter').onclick=()=>{
 const platform=el('publicPlatform').value,roomId=el('publicRoomId').value.trim();
 if(!roomId){alert('请填写直播间号');return}
 enterArena({mode:'public',platform,roomId});
};

// ===== 首页 · 近期赛事预告 =====
// 电竞（CS2/无畏契约/英雄联盟）暂无免费实时 API，手动维护；体育赛事从 TheSportsDB 实时拉取。
// 条目格式：{ cat, cls, time, date, event, left, right, platform }
const ESPORTS=[
 {cat:'CS2',cls:'cs2',time:'20:00',date:'今晚',event:'PGL 新加坡 Major',left:'G2',right:'Ninjas in Pyjamas',platform:'虎牙'},
 {cat:'无畏契约',cls:'val',time:'21:30',date:'今晚',event:'VCT 大师赛',left:'EDG',right:'Paper Rex',platform:'哔哩哔哩'},
 {cat:'英雄联盟',cls:'lol',time:'19:00',date:'今晚',event:'LPL 春季赛',left:'BLG',right:'TES',platform:'哔哩哔哩'}
];
const SPORTS_FALLBACK=[{cat:'体育',cls:'sports',time:'22:00',date:'今晚',event:'英超第 20 轮',left:'阿森纳',right:'切尔西',platform:'斗鱼'}];
const SPORT_CN={Baseball:'棒球',Soccer:'足球',Basketball:'篮球','American Football':'美式橄榄球','Ice Hockey':'冰球',Motorsport:'赛车',Tennis:'网球',Rugby:'橄榄球',Cricket:'板球','Australian Football':'澳式橄榄球'};
// TheSportsDB 免费测试 key='123'；正式接入请替换为自己的 key：https://www.thesportsdb.com/pricing
const THESPORTSDB_KEY='123';
function makeSchedCard(m){
 const card=document.createElement('div');card.className='sched-card';
 const top=document.createElement('div');top.className='sched-top';
 const cat=document.createElement('span');cat.className='sched-cat '+m.cls;cat.textContent=m.cat;
 const time=document.createElement('span');time.className='sched-time';time.textContent=m.time;
 top.append(cat,time);
 const ev=document.createElement('div');ev.className='sched-event';ev.textContent=m.event;
 const match=document.createElement('div');match.className='sched-match';
 const l=document.createElement('b');l.textContent=m.left;
 const vs=document.createElement('span');vs.textContent='vs';
 const r=document.createElement('b');r.textContent=m.right;
 match.append(l,vs,r);
 const date=document.createElement('div');date.className='sched-date';date.textContent=m.date+' · '+m.platform+'直播';
 card.append(top,ev,match,date);
 return card;
}
function renderScheduleItems(items){const grid=el('homeSchedule');if(grid)grid.replaceChildren(...items.map(makeSchedCard))}
async function fetchTodaySports(){
 const d=new Date().toISOString().slice(0,10);
 try{
  const r=await fetch(`https://www.thesportsdb.com/api/v1/json/${THESPORTSDB_KEY}/eventsday.php?d=${d}`,{mode:'cors'});
  if(!r.ok)return null;
  const data=await r.json();
  if(!data?.events?.length)return null;
  return data.events.slice(0,8).map(ev=>({
   cat:SPORT_CN[ev.strSport]||ev.strSport||'体育',cls:'sports',
   time:(ev.strTime||'').slice(0,5)||'—',date:'今天',
   event:ev.strLeague||'体育赛事',left:ev.strHomeTeam||'主队',right:ev.strAwayTeam||'客队',platform:'直播'
  }));
 }catch(e){return null}
}
// Liquipedia 各游戏的子域名与分类
const LP={cs2:{host:'counterstrike',cat:'CS2',cls:'cs2'},val:{host:'valorant',cat:'无畏契约',cls:'val'},lol:{host:'leagueoflegends',cat:'英雄联盟',cls:'lol'}};
async function fetchLiquipedia(game){
 const g=LP[game];if(!g)return [];
 try{
  const r=await fetch(`https://liquipedia.net/${g.host}/api.php?action=parse&page=Liquipedia:Matches&format=json&origin=*`);
  if(!r.ok)return [];
  const data=await r.json();
  const html=data?.parse?.text?.['*'];
  if(!html)return [];
  const doc=new DOMParser().parseFromString(html,'text/html');
  const out=[];
  for(const card of doc.querySelectorAll('.match-ticker-card')){
   const ts=Number(card.dataset.matchTimestamp)*1000;
   const time=ts?new Date(ts).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}):'—';
   const teams=[...new Set([...card.querySelectorAll(`a[href^="/${g.host}/"][title]`)].map(a=>a.title.trim()).filter(t=>t&&!/[\/:#]/.test(t)))];
   if(teams.length<2)continue;
   out.push({cat:g.cat,cls:g.cls,time,date:'今天',event:'实时赛程',left:teams[0],right:teams[1],platform:'直播'});
   if(out.length>=2)break;
  }
  return out;
 }catch(e){return []}
}
(async function renderSchedule(){
 const tag=el('scheduleLiveTag');
 renderScheduleItems([...ESPORTS,...SPORTS_FALLBACK]);
 if(tag)tag.textContent='直播预告 · 加载中';
 const [sports,cs2,val,lol]=await Promise.all([fetchTodaySports(),fetchLiquipedia('cs2'),fetchLiquipedia('val'),fetchLiquipedia('lol')]);
 const esports=[cs2,val,lol].filter(a=>a&&a.length).map(a=>a[0]);
 const sportsItems=((sports&&sports.length)?sports:SPORTS_FALLBACK).slice(0,3);
 const items=[...(esports.length?esports:ESPORTS),...sportsItems];
 renderScheduleItems(items);
 const live=(sports&&sports.length)||esports.length;
 if(tag)tag.textContent=live?'直播预告 · 实时数据':'直播预告 · 示例数据';
})();
