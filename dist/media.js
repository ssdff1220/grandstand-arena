export function initMedia(screen, controls) {
  const style=document.createElement('style');
  style.textContent=`
  .media-slate{position:relative;overflow:hidden;box-sizing:border-box;width:100%;height:100%;display:grid;place-content:center;justify-items:center;gap:12px;background:repeating-linear-gradient(122deg,transparent 0 65px,#ffffff09 66px 67px),linear-gradient(120deg,#111b22,#173d52 55%,#d54820 180%);font:600 24px system-ui;color:white;text-align:center}
  .media-slate strong{font:900 clamp(46px,6vw,96px)/1 system-ui;letter-spacing:-.06em}.media-slate button,.arena-media button{cursor:pointer}.media-live{width:100%;height:100%;display:block;border:0;background:#070a10;pointer-events:auto}
  .arena-media{display:grid;gap:10px}.arena-media label{display:grid;gap:5px}.arena-media select,.arena-media input{box-sizing:border-box;width:100%;background:#101824;color:#f2f4f8;padding:9px;border:1px solid #4b5968;border-radius:5px;font:inherit}.arena-media button,.media-slate button{background:#fa7547;color:#161413;border:0;padding:9px 16px;border-radius:5px;font-weight:700}.arena-media small{line-height:1.5}
  `;document.head.append(style);
  controls.innerHTML='<form class="arena-media"><label>直播平台<select><option value="huya">虎牙直播</option><option value="bili">哔哩哔哩</option><option value="douyin">抖音直播</option><option value="douyu">斗鱼直播</option><option value="twitch">Twitch</option><option value="youtube">YouTube</option><option value="video">HLS / 视频直链</option></select></label><label><span>房间号</span><input required></label><button id="connectSource">连接大屏</button><a id="official" target="_blank" rel="noopener noreferrer">① 打开官方直播间并登录</a><button type="button" id="mirror">② 把直播间投到银幕</button><button type="button" id="copyArena" hidden>复制竞技场地址</button><button type="button" id="endMirror" hidden>结束投屏</button><small role="status"></small></form>';
  const form=controls.firstElementChild, select=form.querySelector('select'), input=form.querySelector('input'), label=form.querySelector('span'), status=form.querySelector('small');
  const presets={huya:['房间号','660000'],bili:['房间号','6'],douyu:['房间号','9999'],douyin:['房间号',''],twitch:['频道名','eslcs'],youtube:['视频 ID',''],video:['HTTPS 播放地址','']};
  const official=form.querySelector('#official'),mirror=form.querySelector('#mirror'),stop=form.querySelector('#endMirror'),connect=form.querySelector('#connectSource');
  const bases={huya:'https://www.huya.com/',bili:'https://live.bilibili.com/',douyin:'https://live.douyin.com/',douyu:'https://www.douyu.com/',twitch:'https://www.twitch.tv/',youtube:'https://www.youtube.com/watch?v='};
  const copy=form.querySelector('#copyArena');
  const supported=Boolean(navigator.mediaDevices?.getDisplayMedia)&&document.permissionsPolicy?.allowsFeature('display-capture')!==false;
  const unsupported='当前环境不支持投屏。可直接在官方直播间观看，或复制竞技场地址到桌面浏览器。';
  let awaitingRoom=false;
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);status.textContent='已复制竞技场地址，请在桌面浏览器打开。'}catch{status.textContent='请复制地址栏中的竞技场网址：'+location.href}};
  function roomId(){
    const value=input.value.trim();
    if(/^[a-zA-Z0-9_-]+$/.test(value))return value;
    try{const url=new URL(value),base=new URL(bases[select.value]);if(url.protocol!=='https:'||url.hostname!==base.hostname)return '';const id=select.value==='youtube'?url.searchParams.get('v'):url.pathname.split('/').filter(Boolean).pop();return /^[a-zA-Z0-9_-]+$/.test(id||'')?id:''}catch{return ''}
  }
  function links(){const base=bases[select.value];official.hidden=!base;if(base)official.href=base+encodeURIComponent(roomId())}
  function guide(){
    clear();const card=document.createElement('div');card.className='media-slate';
    const title=document.createElement('strong');title.textContent='返回观赛厅';
    const note=document.createElement('span');note.textContent=supported?'登录并播放后，选择直播间标签页或单独的直播间窗口。':unsupported;
    const action=document.createElement('button');action.type='button';action.textContent=supported?'② 把直播间投到银幕':'复制竞技场地址';action.onclick=()=>supported?mirror.click():copy.click();
    const direct=document.createElement('a');direct.textContent='直接在官方直播间观看';direct.href=official.href;direct.target='_blank';direct.rel='noopener noreferrer';direct.style.color='white';
    card.append(title,note,action,direct);screen.append(card);
  }
  official.onclick=e=>{if(!roomId()){e.preventDefault();status.textContent='请先填写房间号，或粘贴官方直播间的完整网址。';input.focus();return}awaitingRoom=true;guide();status.textContent='请在官方页面登录并开始播放。保留直播间，切回竞技场。'};
  function returned(){if(!awaitingRoom||document.visibilityState==='hidden')return;awaitingRoom=false;status.textContent=supported?'点击第②步。选择正在播放的直播标签页，或只包含直播间的窗口。':unsupported;}
  window.addEventListener('focus',returned);document.addEventListener('visibilitychange',returned);
  function fields(){[label.textContent,input.value]=presets[select.value];links();if(select.value!=='video')label.textContent=presets[select.value][0]+'或官方直播间网址';const tabOnly=['douyin','douyu'].includes(select.value);connect.hidden=tabOnly;awaitingRoom=false;mirror.hidden=!supported;copy.hidden=supported;status.textContent=!supported?unsupported:tabOnly?'先在官方直播间登录并选择画质，再投屏该标签页。':'可连接播放器，也可投屏已登录的官方标签页。';}
  input.oninput=links;
  select.onchange=fields;fields();
  let hls, capture, revision=0;
  function clear(){revision++;capture?.getTracks().forEach(track=>track.stop());capture=null;stop.hidden=true;hls?.destroy();hls=null;screen.replaceChildren();}
  function slate(message='已有直播在播放？选择它所在的标签页即可上屏。'){clear();const card=document.createElement('div');card.className='media-slate';card.innerHTML='<span>直 播 竞 技 场</span><strong>ARENA LIVE</strong><span></span><button type="button">进入直播</button>';card.children[2].textContent=message;card.lastChild.onclick=()=>form.requestSubmit();const btn=document.createElement('button');btn.type='button';btn.textContent='投屏正在播放的标签页';btn.onclick=()=>mirror.click();card.insertBefore(btn,card.lastChild);screen.append(card);}
  function failure(msg){status.textContent=msg;slate(msg);}
  stop.onclick=()=>slate();
  function feedback(message){
    status.textContent=message;let bar=document.getElementById('castFeedback');
    if(!bar){bar=document.createElement('div');bar.id='castFeedback';bar.setAttribute('role','status');bar.style.cssText='position:fixed;left:50%;top:68px;transform:translateX(-50%);width:min(480px,90vw);padding:12px 16px;background:#20283a;color:white;border:1px solid #61718e;border-radius:10px;z-index:15';document.body.append(bar)}
    bar.replaceChildren(document.createTextNode(message+' '));const dismiss=document.createElement('button');dismiss.textContent='知道了';dismiss.onclick=()=>bar.remove();bar.append(dismiss)
  }
  mirror.onclick=async()=>{
    document.getElementById('castFeedback')?.remove();
    if(!supported){feedback('请用桌面 Chrome 或 Edge 打开竞技场，再选择正在播放的标签页。也可以在「直播源」连接官方播放器。');return}
    const attempt=revision;awaitingRoom=false;
    try{
      const stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:true,selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude'});
      const track=stream.getVideoTracks()[0];
      if(attempt!==revision||!['browser','window'].includes(track?.getSettings().displaySurface)){stream.getTracks().forEach(t=>t.stop());feedback('请选择直播间所在的标签页或单独窗口。');return}
      clear();capture=stream;const video=document.createElement('video');video.className='media-live';video.controls=true;video.playsInline=true;video.srcObject=stream;screen.append(video);stop.hidden=false;
      track.onended=()=>{if(capture===stream){slate();status.textContent='投屏已结束'}};
      status.textContent=stream.getAudioTracks().length?'标签页已投到银幕，已共享音频。':'画面已投到银幕。请保持原直播间声音开启，或重新共享并勾选标签页音频。';await video.play().catch(()=>{status.textContent='点击银幕播放投屏画面'});
    }catch(error){copy.hidden=false;feedback(error.name==='NotAllowedError'?'未共享画面。点「投屏」重试，选择正在播放的标签页，然后点共享。若没有弹窗，请用桌面 Chrome 或 Edge 打开。':unsupported)}
  };
  async function play(event){
    event.preventDefault();const kind=select.value,v=kind==='video'?input.value.trim():roomId();
    if(['douyin','douyu'].includes(kind)){status.textContent='请打开官方直播间并选择标签页投屏';return}
    if(kind==='video'){try{if(new URL(v).protocol!=='https:')throw 0;}catch{status.textContent='请输入完整的 HTTPS 视频地址';return;}}
    else if(!(kind==='youtube'?/^[\w-]{11}$/:/^[a-zA-Z0-9_]+$/).test(v)){status.textContent='请检查频道、房间号或视频 ID';return;}
    clear();const current=revision;
    if(kind!=='video'){
      const frame=document.createElement('iframe');
      frame.className='media-live';frame.title='赛事直播播放器';frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';frame.allowFullscreen=true;
      frame.src=kind==='bili'?'https://www.bilibili.com/blackboard/live/live-activity-player.html?cid='+encodeURIComponent(v):kind==='huya'?'https://liveshare.huya.com/iframe/'+v:kind==='youtube'?'https://www.youtube.com/embed/'+v+'?autoplay=1':'https://player.twitch.tv/?channel='+v+'&parent='+encodeURIComponent(location.hostname)+'&muted=true';
      screen.append(frame);status.textContent='已打开官方播放器。若仍提示试看，可用上方两步投屏已登录的官方标签页。';return;
    }
    const video=document.createElement('video');video.className='media-live';video.controls=true;video.playsInline=true;screen.append(video);
    video.onerror=()=>{if(current===revision)failure('信号不可用，请检查地址或更换信号源');};
    video.onplaying=()=>status.textContent='正在播放';
    try{
      if(/\.m3u8(?:[?#]|$)/i.test(v)&&!video.canPlayType('application/vnd.apple.mpegurl')){
        if(!window.Hls)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL('./vendor/hls.min.js',import.meta.url);s.onload=resolve;s.onerror=reject;document.head.append(s);});
        if(current!==revision)return;
        if(!window.Hls.isSupported())throw Error();
        hls=new window.Hls();hls.on(window.Hls.Events.ERROR,(_,data)=>{if(data.fatal&&current===revision)failure('直播加载失败，请检查跨域设置或更换信号源');});hls.loadSource(v);hls.attachMedia(video);
      }else video.src=v;
      status.textContent='正在连接';await video.play().catch(()=>{if(current===revision)status.textContent='请点击播放器开始播放';});
    }catch{if(current===revision)failure('当前设备无法播放该直播源');}
  }
  form.onsubmit=play;slate();return {cast:()=>mirror.click(),play:()=>form.requestSubmit(),stop:()=>slate(),setSource:(p,r)=>{if(p)select.value=p;fields();if(r!=null){input.value=r;links()}}};
}
