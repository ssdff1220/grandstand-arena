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
function receive(kind,data){if(kind==='reaction'){if(data.id!==id && Number(data.seat)!==currentSeat && /^#[0-9a-f]{6}$/i.test(data.jersey)){arena?.setTeam?.(Number(data.seat),Object.hasOwn(teams,data.team)?data.team:null);arena?.setFaction?.(Number(data.seat),data.faction);arena?.setJersey?.(Number(data.seat),data.jersey)}arena?.react(data.type,data.seat,data.id===id);crowd.react(data.type)}else if(kind==='chat'){if(data.voice==='1')playQuickVoice(data.message);if(danmuEnabled){const line=document.createElement('span');line.className='danmu';line.style.setProperty('--track',String(Math.random()));line.textContent=data.message;el('danmuLayer').append(line);line.addEventListener('animationend',()=>line.remove());}const li=document.createElement('li');li.textContent=(data.id===id?'你':'观众')+' · '+data.message;el('messages').append(li);if(el('messages').children.length>60)el('messages').firstChild.remove();if(!el('chatPanel').hidden)li.scrollIntoView({block:'nearest'})}}
if(channel)channel.onmessage=e=>{if(!shared)receive(e.data.kind,e.data.data)};
function send(kind,data){data.id=id;receive(kind,data);if(shared){fetch('/arena-'+(kind==='chat'?'chat':'react')+'?'+new URLSearchParams(data),{method:'POST'}).catch(console.warn)}else channel?.postMessage({kind,data})}
fetch('/arena-mode').then(r=>r.text()).then(mode=>{if(mode!=='shared')return;const stream=new EventSource('/arena-events');stream.onopen=()=>shared=true;stream.onerror=()=>{shared=false;el('presence').textContent='正在重连'};stream.addEventListener('audience',e=>el('presence').textContent=e.data+' 人在场');for(const kind of ['chat','reaction'])stream.addEventListener(kind,e=>{const data=JSON.parse(e.data);if(data.id!==id)receive(kind,data)})}).catch(()=>{});
function react(type){if(Date.now()-last<350)return;last=Date.now();send('reaction',{type,seat:seat.value,jersey:appearance.jerseyColor,faction:appearance.faction,team:appearance.team})}
const buttons=[...document.querySelectorAll('[data-type]')];for(const b of buttons)b.onclick=()=>react(b.dataset.type);
el('chatForm').onsubmit=e=>{e.preventDefault();const message=el('msg').value.trim();if(message)send('chat',{message});el('msg').value=''};
el('mute').onclick=()=>{muted=!muted;crowd.mute(muted);el('mute').textContent='观众音效 · '+(muted?'关':'开')};
el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
window.addEventListener('keydown',e=>{if(e.repeat||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName))return;const b=e.code==='Space'?buttons[0]:buttons[Number(e.key)-1];if(b){e.preventDefault();react(b.dataset.type)}});

const phrases=[
 'kskbl','zdjd','我能打上海major！','👆🤓👇👆🤓👇👆🤓👇','？？？？？？','哈哈哈哈哈','哦哦哦哦哦哦','感觉不如.....','j哥又在指挥洋人进点了',
 '这不是外挂！','你再弹个广告试试呢？','啊啊啊啊啊','都给我cf校长跪下','还真是还真是','扎啤吧你','我们瓦有世界冠军你们cs有什么？','体育生别偷我外卖',
 '嚼嚼嚼嚼嚼','你嘴唇有点发紫，心脏可能不好','坏坏坏坏坏','帅完了','我是冠军他是什么','有的老将在兜底 有的老将在圈米','来点广告想练定位了','lets go！ lets go！',
 '颗秒！','以下范上！','神中神','黑子说话！',
 '现在倡导世界和平，你这个逼在这看枪战是什么意思','弗雷尔卓德瓦学弟','我都想起来了，我是瓦学弟！',
 '虽败犹荣','荣荣荣荣荣荣','天胡开局','maybe not today maybe not tomorrow but one day i will be a champion','we are falcons','空悲切','在杭州找一个吃槟郎又矮又丑的男朋友',
 '你头能别一直晃吗，我网贷验证一直不通过',
 '都是铜陵人我原本没想酱味大鸡',
 '直播人呢？为什么摄像头前是条狗',
 '考六级把money写成monesy怎么办',
 '擎天柱的孩子出生是上身份证还是车牌',
 '一直烦 串不串',
 '白骨精头疼是挂骨科还是脑科',
 '喵喵喵喵喵喵',
 '如何分辨狼和狗，看毛发 捋不平是狼 捋正好是狗',
 '遇上我们，你们才是挑战者',
 '我从山中来','妈妈',
 '错哥 我们虾了','翻了翻了','开了你🐲吗',
 '请在烟雾中找出大表哥☁️☁️☁️🐷☁️☁️☁️',
 '╰🦐╯ ╭🦐╮ ╰🦐╯',
 '你什么冠军？',
 '谁把槟榔吐我鞋上了？',
 '谁tm在抽烟啊',
 '来点动画片看看',
 '🚬🗿嘬嘬嘬……🚬🗿嘬嘬嘬……🚬🗿',
 '怎么每次点进你直播间都在玩游戏，不会看会书吗',
 '别急，有钳！','这都能接？','半场开香槟','这把我奶的','把把起大狙，把把没经济','保枪也是战术','一滴血也是满状态','教练正在热身','这烟里有人！','牛逼','漂！漂！漂！','下一张图：飞机场','发送他们的房子','真他妈菜','傻逼'];
const voiceClips = new Map([
 ['👆🤓👇👆🤓👇👆🤓👇', {file:'chaotianmen.mp3'}],
 ['哈哈哈哈哈', {file:'robot-6.mp3'}],
 ['哦哦哦哦哦哦', {file:'robot-7.mp3'}],
 ['这不是外挂！', {file:'no-cheat.mp3'}],
 ['啊啊啊啊啊', {file:'robot-12.mp3'}],
 ['扎啤吧你', {file:'robot-15.mp3'}],
 ['我是冠军他是什么', {file:'winner.mp3'}],
 ['颗秒！', {file:'robot-26.mp3'}],
 ['黑子说话！', {file:'robot-29.mp3'}],
 ['荣荣荣荣荣荣', {file:'robot-34.mp3'}],
 ['maybe not today maybe not tomorrow but one day i will be a champion', {file:'niko-champion.mp3'}],
 ['we are falcons', {file:'we-are-falcons.mp3'}],
 ['空悲切', {file:'robot-38.mp3'}],
 ['都是铜陵人我原本没想酱味大鸡', {file:'peers.mp3'}],
 ['喵喵喵喵喵喵', {file:'robot-47.mp3'}],
 ['遇上我们，你们才是挑战者', {file:'challenger.mp3'}],
 ['我从山中来', {file:'mountains.mp3'}],
 ['妈妈', {file:'robot-51.mp3'}],
 ['lets go！ lets go！', {label:'lets go！ lets go！', file:'kangkang-lets-go.mp3'}],
 ['kskbl', {label:'康神开播啦', file:'kskbl.mp3'}],
 ['zdjd', {label:'真的假的', file:'zdjd.mp3'}],
 ['我能打上海major！', {label:'我能打上海 Major！', file:'shanghai-major.mp3'}]
]);
const voicePlayer = new Audio();
function playQuickVoice(message) {
 const clip = voiceClips.get(message);
 if (!clip || voicePlayer.muted || voicePlayer.volume === 0) return;
 voicePlayer.src = './assets/voices/' + clip.file;
 voicePlayer.play().catch(error => {
  if (error.name !== 'AbortError') console.warn('弹幕语音播放失败', error);
 });
}
for(const [i,b] of [...el('look').children].entries()){const delta=[[.22,0],[0,.15],[0,-.15],[-.22,0]][i];b.onclick=()=>arena?.look(...delta)}

const readPreference=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
function savePreference(key,value){try{localStorage.setItem(key,value)}catch{}}
const picker = el('phrasePicker');
const query = el('phraseQuery');
const aliases = new Map([
 ['请在烟雾中找出大表哥☁️☁️☁️🐷☁️☁️☁️', '找猪 karrigan 烟里'],
 ['╰🦐╯ ╭🦐╮ ╰🦐╯', '虾 跳绳 虾跳舞'],
 ['你什么冠军？', '什么冠军 uzi'],
 ['谁把槟榔吐我鞋上了？', '槟郎 鞋子'],
 ['谁tm在抽烟啊', '吸烟 禁烟'],
 ['来点动画片看看', '动漫 卡通'],
 ['🚬🗿嘬嘬嘬……🚬🗿嘬嘬嘬……🚬🗿', '石头人 抽烟 吸烟'],
 ['怎么每次点进你直播间都在玩游戏，不会看会书吗', '看书 读书 学习'],
 ['👆🤓👇👆🤓👇👆🤓👇', '康康 朝天门 说唱'],
 ['kskbl', '康康 康神开播了 cxy'],
 ['zdjd', 'cxy 表哥'],
 ['我能打上海major！', 'danking 蛋总 我要打上海'],
 ['we are falcons', '猎鹰 法尔孔 danking 蛋总'],
 ['maybe not today maybe not tomorrow but one day i will be a champion', 'niko 尼公子 冠军'],
 ['都是铜陵人我原本没想酱味大鸡', '康康 同龄人 降维打击'],
 ['我是冠军他是什么', '康康 老子是冠军'],
 ['遇上我们，你们才是挑战者', '康康 遇到我们'],
 ['lets go！ lets go！', '康康'],
 ['我从山中来', '康康 兰花草'],
 ['这不是外挂！', 'cxy 表哥']
]);
const normalizePhrase = text => text.normalize('NFKC').toLowerCase().replace(/[\s’']/g, '');
let recent = [];
try {
 const saved = JSON.parse(readPreference('arena.recentPhrases', '[]'));
 if (Array.isArray(saved)) recent = saved.filter(item => phrases.includes(item)).slice(0,12);
} catch { /* Ignore invalid saved history. */ }
let phraseOffset = 0;
let filter = 'all';

function phraseButton(phrase) {
 const clip = voiceClips.get(phrase);
 const button = document.createElement('button');
 button.dataset.phrase = phrase;
 button.textContent = clip ? '🔊 ' + (clip.label ?? phrase) : phrase;
 button.title = phrase;
 button.onclick = () => {
  send('chat', clip ? {message:phrase, voice:'1'} : {message:phrase});
  recent = [phrase, ...recent.filter(item => item !== phrase)].slice(0,12);
  savePreference('arena.recentPhrases', JSON.stringify(recent));
  if (picker.matches(':popover-open')) picker.hidePopover();
 };
 return button;
}

function showPhrases() {
 const group = Array.from({length:6}, (_,i) => phrases[(phraseOffset+i) % phrases.length]);
 el('quickStrip').replaceChildren(...group.map(phraseButton));
 el('quickStrip').scrollLeft = 0;
}
el('morePhrases').onclick = () => {
 phraseOffset = (phraseOffset + 6) % phrases.length;
 showPhrases();
};
showPhrases();

function renderPicker() {
 const term = normalizePhrase(query.value);
 const matches = (filter === 'recent' ? recent : phrases).filter(phrase => {
  const clip = voiceClips.get(phrase);
  const kind = !clip ? 'text' : clip.file.startsWith('robot-') ? 'robot' : 'voice';
  if (filter !== 'all' && filter !== 'recent' && filter !== kind) return false;
  return [phrase, clip?.label, aliases.get(phrase)].some(text => text && normalizePhrase(text).includes(term));
 });
 el('phraseCount').textContent = matches.length + ' 条';
 const results = el('phraseResults');
 results.replaceChildren(...matches.map(phraseButton));
 results.scrollTop = 0;
 if (!matches.length) {
  const empty = document.createElement('p');
  empty.textContent = filter === 'recent' && !recent.length ? '发过的快捷弹幕会在这里显示' : '没有找到，试试其他关键词或切换到全部';
  results.append(empty);
 }
}
function selectFilter(value) {
 filter = value;
 for (const button of el('phraseFilters').querySelectorAll('button')) {
  button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
 }
 renderPicker();
}
el('phraseFilters').onclick = event => {
 if (event.target.dataset.filter) selectFilter(event.target.dataset.filter);
};
picker.addEventListener('beforetoggle', event => {
 if (event.newState === 'open') {
  query.value = '';
  selectFilter('all');
 }
});
query.oninput = renderPicker;
query.onkeydown = event => {
 if (event.key === 'Enter' && !event.isComposing && !event.repeat && query.value.trim()) {
  event.preventDefault();
  el('phraseResults').querySelector('button')?.click();
 }
};

const volumeSlider = el('voiceVolume');
volumeSlider.value = readPreference('arena.voiceVolume','60');
voicePlayer.muted = readPreference('arena.voiceMuted','off') === 'on';
function syncVoiceControls() {
 voicePlayer.volume = volumeSlider.valueAsNumber / 100;
 el('voiceLevel').value = volumeSlider.value + '%';
 el('voiceMute').textContent = voicePlayer.muted ? '取消语音静音' : '语音静音';
 el('voiceMute').setAttribute('aria-pressed',String(voicePlayer.muted));
}
syncVoiceControls();
volumeSlider.oninput = () => {
 syncVoiceControls();
 savePreference('arena.voiceVolume',volumeSlider.value);
};
el('voiceMute').onclick = () => {
 voicePlayer.muted = !voicePlayer.muted;
 if (voicePlayer.muted) voicePlayer.pause();
 syncVoiceControls();
 savePreference('arena.voiceMuted',voicePlayer.muted ? 'on' : 'off');
};
for (const [id, property] of [['danmuRange', '--danmu-range'], ['danmuSize', '--danmu-size']]) {
 const select = el(id);
 const key = 'arena.' + id;
 const saved = readPreference(key, select.value);
 if (Array.from(select.options).some(option => option.value === saved)) select.value = saved;
 const apply = () => el('danmuLayer').style.setProperty(property, select.value);
 apply();
 select.addEventListener('change', () => { apply(); savePreference(key, select.value); });
}
const fadeSlider=el('danmuFade');
const storedFade=Number(readPreference('arena.danmuTransparency','30'));
if(Number.isFinite(storedFade)&&storedFade>=0&&storedFade<=100)fadeSlider.value=storedFade;
function applyDanmuFade(){
 const percent=fadeSlider.valueAsNumber;
 el('effects').style.setProperty('--danmu-opacity',String(1-percent/100));
 el('danmuFadeValue').value=percent+'%';
 fadeSlider.setAttribute('aria-valuetext',percent+'% 透明');
}
applyDanmuFade();
fadeSlider.addEventListener('input',applyDanmuFade);
fadeSlider.addEventListener('change',()=>savePreference('arena.danmuTransparency',fadeSlider.value));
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
// ===== 角色外观（6号 · 角色编辑；数据格式供 2号 人物模型读取） =====
// window.ARENA_APPEARANCE = {
//   faction:'ct'|'t', team:'自由配色'|队伍名, jerseyColor:'#rrggbb',
//   hair:'none'|'buzz'|'short'|'long'|'spiky', hairColor:'#rrggbb',
//   hat:'none'|'cap'|'beanie'|'bucket', backName:'≤8字符'
// }
const APPEARANCE_KEY='arena.appearance';
let preview,currentSeat=Number(seat.value),statsStarted=false;
let appearance={faction:readPreference('arena.faction','ct')==='t'?'t':'ct',team:readPreference('arena.team','自由配色'),jerseyColor:readPreference('arena.jersey',teams['自由配色']),hair:'none',hairColor:'#1a1a1a',hat:'none',backName:''};
if(!Object.hasOwn(teams,appearance.team))appearance.team='自由配色';
if(!/^#[0-9a-f]{6}$/i.test(appearance.jerseyColor))appearance.jerseyColor=teams[appearance.team];
try{const saved=JSON.parse(localStorage.getItem(APPEARANCE_KEY)||'null');if(saved&&typeof saved==='object')appearance={...appearance,...saved}}catch{}
function saveAppearance(){try{localStorage.setItem(APPEARANCE_KEY,JSON.stringify(appearance))}catch{};window.ARENA_APPEARANCE={...appearance}}
function applyAppearance(){
 arena?.setTeam?.(currentSeat,appearance.team);preview?.setTeam?.(appearance.team);
 arena?.setFaction?.(currentSeat,appearance.faction);preview?.setFaction?.(appearance.faction);
 arena?.setJersey?.(currentSeat,appearance.jerseyColor);preview?.setColor(appearance.jerseyColor);
 preview?.setAppearance?.(appearance);
 el('backNameTag').textContent=appearance.backName||'背名未设置';
 saveAppearance();
}
el('faction').value=appearance.faction;el('team').value=appearance.team;el('jerseyColor').value=appearance.jerseyColor;
el('hair').value=appearance.hair;el('hairColor').value=appearance.hairColor;el('hat').value=appearance.hat;el('backName').value=appearance.backName;
el('faction').onchange=()=>{appearance.faction=el('faction').value;applyAppearance()};
el('team').onchange=()=>{appearance.team=el('team').value;appearance.jerseyColor=teams[el('team').value];el('jerseyColor').value=appearance.jerseyColor;applyAppearance()};
el('jerseyColor').oninput=()=>{appearance.jerseyColor=el('jerseyColor').value;applyAppearance()};
el('hair').onchange=()=>{appearance.hair=el('hair').value;applyAppearance()};
el('hairColor').oninput=()=>{appearance.hairColor=el('hairColor').value;applyAppearance()};
el('hat').onchange=()=>{appearance.hat=el('hat').value;applyAppearance()};
el('backName').oninput=()=>{appearance.backName=el('backName').value.slice(0,8);applyAppearance()};
seat.onchange=()=>{setWalking(false);arena?.setTeam?.(currentSeat,null);arena?.setFaction?.(currentSeat,null);arena?.setJersey?.(currentSeat,null);currentSeat=Number(seat.value);arena?.seat(currentSeat);applyAppearance()};
applyAppearance();
const panels={settings:'panel',chatToggle:'chatPanel',teamToggle:'teamPanel',statsToggle:'statsPanel'};
for(const [button,panel] of Object.entries(panels))el(button).onclick=()=>{
 const open=el(panel).hidden;
 for(const name of Object.values(panels))el(name).hidden=true;
 el(panel).hidden=!open;
 if(open&&panel==='chatPanel')el('msg').focus();
 if(open&&panel==='teamPanel'&&!preview){preview=venue.initJerseyPreview?.(el('jerseyPreview'));preview?.setTeam?.(appearance.team);preview?.setFaction?.(appearance.faction);preview?.setColor(appearance.jerseyColor);preview?.setAppearance?.(appearance)}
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
 if(!preview){preview=venue.initJerseyPreview?.(el('jerseyPreview'));preview?.setTeam?.(appearance.team);preview?.setFaction?.(appearance.faction);preview?.setColor(appearance.jerseyColor);preview?.setAppearance?.(appearance)}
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
