import * as T from './vendor/three.js';
import {avatarOptions, gasCue, smokeCue, smokeDuration} from './avatar-options.mjs';
import {makeSmoking} from './avatar-smoking.js';
import {ellipsoid, fabric, makeBody, pivot} from './avatar-body.js';
import {makeHead} from './avatar-head.js';
import {makeMascots} from './avatar-mascots.js';
import {teamKit} from './team-kits.mjs';
import {fabricMap, kitBack, kitFront, paintFront} from './kit-art.js';
import {kitLogoFiles} from './kit-logo-files.mjs';

const clubs=['TYLOO','Vitality','NAVI','FaZe','G2','Spirit','Liquid','FURIA'];
const palette=['#d2383f','#f7ce25','#ead844','#e34e55','#ededec','#abb9c8','#294a75','#394351'];
const crests=new Map();
const fronts=new Map();

function crest(team){
 if(crests.has(team))return crests.get(team);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 145px system-ui';
 const letters=team==='自由配色'?'07':team.length>6?team.split(' ').map(n=>n[0]).join('').slice(0,4):team;
 let hash=0;for(const ch of team)hash=(hash*31+ch.charCodeAt(0))>>>0;const shield=['#e34b4b','#2685c8','#e5ad38','#6e5ac7','#2fa876'][hash%5];
 ctx.beginPath();ctx.moveTo(35,28);ctx.lineTo(221,28);ctx.lineTo(206,176);ctx.quadraticCurveTo(128,235,50,176);ctx.closePath();ctx.fillStyle=shield;ctx.fill();ctx.lineWidth=12;ctx.strokeStyle='#171a22';ctx.stroke();ctx.lineWidth=5;ctx.strokeStyle='#ffffffaa';ctx.stroke();ctx.fillStyle='white';ctx.fillText(letters,128,128,190);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;crests.set(team,texture);
 const file=kitLogoFiles[team];
 if(file){
  const img=new Image();img.onload=()=>{
   const pad=document.createElement('canvas');pad.width=img.width;pad.height=img.height;
   const p=pad.getContext('2d');p.drawImage(img,0,0);const rgba=p.getImageData(0,0,img.width,img.height).data;
   let loX=img.width,loY=img.height,hiX=0,hiY=0;
   for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++)if(rgba[(y*img.width+x)*4+3]>55){loX=Math.min(x,loX);hiX=Math.max(x,hiX);loY=Math.min(y,loY);hiY=Math.max(y,hiY)}
   const w=hiX-loX+1,h=hiY-loY+1;if(w<=0||h<=0)return;const scale=242/Math.max(w,h);
   ctx.clearRect(0,0,256,256);ctx.shadowColor='white';ctx.shadowBlur=6;ctx.drawImage(img,loX,loY,w,h,(256-w*scale)/2,(256-h*scale)/2,w*scale,h*scale);
   texture.needsUpdate=true;
   const front=fronts.get(team);
   if(front){
    paintFront(front.image.getContext('2d'),teamKit(team),texture);
    front.needsUpdate=true;
   }
   window.dispatchEvent(new Event('supporter-art-ready'));
  };img.src=new URL('./assets/crests/'+file,import.meta.url).href;
 }return texture
}

export function setSupporterAction(person,action,onExhale){
 const now=performance.now();
 const duration=action==='smoke'?smokeDuration:action==='sit'||action==='stand'?2400:2200;
 Object.assign(person.userData,{action,actionStart:now,until:now+duration,onExhale});
 return duration;
}

export function supporter(index){
 const group=new T.Group(), club=clubs[index%clubs.length];
 const defaultColor=palette[index%palette.length];
 const skin=fabric('#e2ad89');
 const body=makeBody(group,skin);
 const face=makeHead(body.torso,skin);
 const mascots=makeMascots(group,body);
 const humanAnchors={shoulder:body.arms[1].shoulder,hand:body.rightHand,grip:-.233,handSkin:skin,mouth:face.mouthOrigin};
 let props,smoking;
 const crestMaterial=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
 const crestMesh=new T.Mesh(new T.PlaneGeometry(.385,.316),crestMaterial);
 crestMesh.position.set(0,.069,.182);
 body.torso.add(crestMesh);
 const backMaterial=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
 const backMesh=new T.Mesh(new T.PlaneGeometry(.365,.32),backMaterial);
 backMesh.position.set(0,.082,-.181);
 backMesh.rotation.y=Math.PI;
 body.torso.add(backMesh);

 let printKey, currentTeam, fabricKey, texture, privateTexture;
 function setAppearance(value) {
  const data={...value,...avatarOptions(value)};
  body.body.visible=!mascots.select(data.style);
  if(!body.body.visible)return;
  const kit=teamKit(data.team||club);
  const color=/^#[0-9a-f]{6}$/i.test(data.jerseyColor)?data.jerseyColor:kit.color||defaultColor;
  const animal=data.style&&data.style!=='fan';
  const female=!animal&&data.gender==='female';
  const outfit=kit.team==='T1'&&data.outfit==='jersey'?'warmup':data.outfit;
  const nextFabric=kit.team+'|'+color;
  if(fabricKey!==nextFabric){
   privateTexture?.dispose();
   texture=fabricMap(kit,color);
   privateTexture=color===kit.color?null:texture;
   fabricKey=nextFabric;
  }
  body.dress(outfit,color,animal?1.08:1,female,kit,texture);
  crestMesh.position.set(outfit==='jersey'?0:-.106,.024,.185);
  crestMesh.scale.setScalar(outfit==='jersey'?1:.56);
  backMesh.position.set(0,.016,-.184);
  face.style(data,'#e6ae8d');
  const name=String(data.backName??'').trim().slice(0,8);
  if(currentTeam!==kit.team){
   currentTeam=kit.team;
   if(!fronts.has(kit.team))fronts.set(kit.team,kitFront(kit,crest(kit.team)));
   crestMaterial.map=fronts.get(kit.team);
   crestMaterial.needsUpdate=true;
  }
  const nextPrint=kit.team+'|'+name;
  if(printKey!==nextPrint) {
   printKey=nextPrint;
   backMaterial.map?.dispose();
   backMaterial.map=kitBack(kit,name);
   backMaterial.needsUpdate=true;
   backMesh.visible=Boolean(name)||kit.sport!=='esports';
  }
 }
 function animate(now, preview=false) {
  const remaining=((group.userData.until??0)-now)/1000;
  const requested=group.userData.action??'idle';
  const action=requested==='smoke'&&remaining<=0?'idle':requested;
  const elapsed=Math.max(0,(now-(group.userData.actionStart??now))/1000);
  const edge=T.MathUtils.smoothstep(elapsed,0,.22);
  const strength=edge*T.MathUtils.smoothstep(remaining,0,.27);
  const standing=['stand','walk','clap','raise','cheer','flare','throw'].includes(action);
  let stand=standing?strength:0;
  if(action==='stand')stand=edge;
  if(action==='sit')stand=1-edge;
  if(preview&&action!=='sit')stand=1;
  body.pose(action,strength,elapsed,stand);
  mascots.pose(action,strength,elapsed,stand);
  face.head.rotation.x=action==='nooo'?.24*strength:0;
  face.head.rotation.z=action==='walk'?Math.sin(elapsed*10)*.055*strength:0;
  if(body.body.visible&&(preview||requested==='smoke'||smoking))face.express(action,strength,elapsed);
  const anchors=mascots.anchors()??humanAnchors;
  if(action==='smoke'&&!smoking)smoking=makeSmoking(group);
  smoking?.(action,elapsed,anchors);
  if(action==='smoke'&&elapsed>=smokeCue&&group.userData.onExhale){
   const onExhale=group.userData.onExhale;
   group.userData.onExhale=undefined;
   if(elapsed<smokeCue+.3)onExhale();
  }
  if(preview){
   face.head.rotation.y=action==='dance'?Math.sin(elapsed*7)*.29*strength:0;
   if(!props)props=makePreviewProps(group);
   props(action,strength,elapsed,anchors);
  }
 }
 group.userData.setAppearance=setAppearance;
 group.userData.animate=animate;
 setAppearance();
 return group;
}

function makePreviewProps(model){
 const orange=fabric('#fa7026'), green=fabric('#55a630');
 const carrot=pivot(model,0,-.229,.063);
 carrot.rotation.x=Math.PI/2;
 const root=ellipsoid(carrot,orange,0,0,0,1,1,1,new T.ConeGeometry(.048,.22,20));
 root.rotation.z=Math.PI;
 for(const slant of [-.45,0,.45]){
  ellipsoid(carrot,green,0,.13,0,.017,.053,.018).rotation.z=slant;
 }
 const defaultSmokeOrigin=new T.Vector3(0,.67,-.16);
 const cloud=pivot(model,0,0,0);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d');
 const gradient=ctx.createRadialGradient(27,26,3,32,32,31);
 gradient.addColorStop(0,'rgba(255,246,154,1)');
 gradient.addColorStop(.45,'rgba(255,210,53,.94)');
 gradient.addColorStop(.75,'rgba(244,167,29,.5)');
 gradient.addColorStop(1,'rgba(244,167,29,0)');
 ctx.fillStyle=gradient;
 ctx.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 const puffs=Array.from({length:7},(_,index)=>{
  const puff=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
  puff.material.rotation=index*.77;
  cloud.add(puff);
  return puff;
 });
 return (action,strength,time,{hand,grip,smokeOrigin=defaultSmokeOrigin})=>{
  if(carrot.parent!==hand)hand.add(carrot);
  carrot.visible=action==='carrot'&&strength>.01;
  carrot.position.y=grip;
  carrot.scale.setScalar(1-.27*Math.min(1,time/1.75));
  cloud.visible=action==='gas';
  cloud.position.copy(smokeOrigin);
  if(cloud.visible) for(const [index,puff] of puffs.entries()){
   const age=time-gasCue-index*.045;
   const life=.93+index*.035;
   puff.visible=age>0&&age<life;
   if(!puff.visible)continue;
   const spread=age/life;
   const drift=Math.sin(index*2.4);
   puff.position.set(drift*spread*.24,spread*(.21+drift*.13),-spread*(.41+index*.037));
   puff.scale.setScalar(.13+spread*.33+index*.007);
   puff.material.opacity=Math.min(1,age*18)*(1-spread)**1.35;
  }
 };
}

export function initJerseyPreview(element){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-label','3D 角色预览。按方向键旋转。');
 canvas.tabIndex=0;
 element.prepend(canvas);

 const scene=new T.Scene(), model=supporter(35);
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
 const platform=new T.Mesh(new T.CylinderGeometry(.63,.67,.09,64),fabric('#364763'));
 platform.position.y=-.051;
 scene.add(model,platform,new T.HemisphereLight(0xfff6f0,0x8e9ac5,1.85));
 for(const [color,intensity,position] of [[0xffecd3,2.3,[-3,5,4]],[0x92cdff,2.6,[2,3,-4]]]){
  const light=new T.DirectionalLight(color,intensity);
  light.position.set(...position);
  scene.add(light);
 }
 let angle=-.22, elevation=.13, faceView=false, pointer, frame=0, width=0, height=0;
 function draw(now=performance.now()){
  const w=element.clientWidth,h=element.clientHeight;
  if(!w||!h)return;
  if(w!==width||h!==height){
   renderer.setSize(w,h,false);
   width=w;
   height=h;
  }
  const action=model.userData.action;
  const smoking=action==='smoke';
  const closeup=faceView&&!smoking&&action!=='gas';
  const center=closeup?1.36:smoking?1.02:.86;
  const viewHeight=closeup?.67:smoking?2.06:1.96;
  camera.position.set(0,center+elevation*4,4);
  camera.lookAt(0,center,0);
  camera.top=viewHeight/2;
  camera.bottom=-camera.top;
  camera.right=camera.top*w/h;
  camera.left=-camera.right;
  camera.updateProjectionMatrix();
  model.rotation.y=action==='gas'?-.95:smoking?-.86:angle;
  model.userData.animate(now,true);
  renderer.render(scene,camera);
 }
 function redraw(){draw();}
 canvas.onpointerdown=e=>{
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return;
  angle+=(e.clientX-pointer.x)*.012;
  elevation=T.MathUtils.clamp(elevation+(e.clientY-pointer.y)*.004,-.24,.52);
  pointer.x=e.clientX;
  pointer.y=e.clientY;
  draw();
 };
 canvas.onlostpointercapture=()=>{pointer=null;};
 canvas.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  e.stopPropagation();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')angle+=e.key==='ArrowLeft'?-.22:.22;
  else elevation=T.MathUtils.clamp(elevation+(e.key==='ArrowUp'?.09:-.09),-.24,.52);
  draw();
 };
 new ResizeObserver(redraw).observe(element);
 window.addEventListener('supporter-art-ready',redraw);
 draw();
 return {
  setAppearance(data){model.userData.setAppearance(data);draw();},
  view(closeup){faceView=closeup;angle=closeup?0:-.22;elevation=closeup?0:.13;draw();},
  turn(){angle+=Math.PI;draw();},
  play(action,onExhale){
   const now=performance.now();
   const duration=setSupporterAction(model,action,onExhale);
   cancelAnimationFrame(frame);
   function tick(time){
    if(time>now+duration+120||!element.clientWidth){
     model.userData.action='idle';
     draw(time);
     return;
    }
    draw(time);
    frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
  }
 };
}
