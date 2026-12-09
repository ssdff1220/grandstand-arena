import {supporter} from './supporter.js';
export {initJerseyPreview} from './supporter.js';
import * as T from './vendor/three.js';
import {CSS3DRenderer,CSS3DObject} from './vendor/css3d.js';
import {GLTFLoader} from './vendor/loader.js';
export function initScene(stage,screenElement){
 const world=new T.Scene(), cssScene=new T.Scene(), cam=new T.PerspectiveCamera(53,1,.1,100);
 const gl=new T.WebGLRenderer({antialias:true,alpha:true}), css=new CSS3DRenderer();
 world.background=new T.Color(0x101321);world.fog=new T.FogExp2(0x17182c,.024);
 gl.setPixelRatio(Math.min(devicePixelRatio,1.6));
 for(const el of [gl.domElement,css.domElement]){Object.assign(el.style,{position:'absolute',inset:'0',overflow:'hidden'});stage.append(el)}
 css.domElement.style.pointerEvents='none';
 Object.assign(screenElement.style,{width:'960px',height:'540px',pointerEvents:'auto'});
 const panel=new CSS3DObject(screenElement);panel.scale.setScalar(.014);panel.position.set(0,5,-10.65);cssScene.add(panel);
 world.add(cam);
 world.add(new T.HemisphereLight(0xe3deff,0x47335c,2.3));
 const sun=new T.DirectionalLight(0xffe8d8,2);sun.position.set(-5,10,-5);world.add(sun);
 const cube=new T.BoxGeometry(),mats=new Map();
 function block(x,y,z,w,h,d,color,glow=false){
 const key=color+':'+glow;if(!mats.has(key)) mats.set(key,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.65}));
 const obj=new T.Mesh(cube,mats.get(key));obj.scale.set(w,h,d);obj.position.set(x,y,z);world.add(obj);return obj}
 block(0,-.2,0,22,.4,38,0x252634);block(0,5,-11.2,21,13,.6,0x22212e);
 block(0,5,-10.9,13.9,8,.24,0x687285);
 for(let side of [-1,1]){
 block(side*10.5,5,0,.4,12,38,0x29283b);
 for(let i=0;i<14;i++){
 let z=-10+i*1.85;block(side*10.15,4.5,z,.28,8,.68,i%2?0x43354d:0x29293c);
 if(i%3===0){let light=block(side*9.97,4.7,z,.09,5,.09,side>0?0xff7354:0x8b9eff,true);light.rotation.x=-.32}
 }
 for(let i=0;i<3;i++){block(side*(7.3+i*.58),5,-10.65,.11,7.5-i*1.3,.1,side>0?0xff785a:0x9eabff,true)}
 }
 const seats=[],fans=[];const rows=6;
 for(let r=0;r<rows;r++){
 let z=-2+r*2.15,h=.36*r;block(0,h-.23,z,20,.46,2.16,0x32303f);
 for(let side of [-1,1])block(side*7.65,h+.015,z-.96,1.62,.035,.09,0xff9268,true);
 for(let c=0;c<8;c++){
 const x=(c-3.5)*1.5+(c<4?-.62:.62);seats.push({x,z,h});
 block(x,h+.53,z,1.15,.27,1,0x55354b);block(x,h+.91,z+.42,1.17,.89,.24,0x623b52);
 for(let s of [-1,1])block(x+s*.61,h+.71,z,.14,.14,.9,0x242638);
 }}
 const loader=new GLTFLoader();
 function fit(model,height){const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());const group=new T.Group();model.position.sub(new T.Vector3(center.x,b.min.y,center.z));group.add(model);group.scale.setScalar(height/size.y);return group}
 seats.forEach(({x,h,z},i)=>{
 const person=supporter(i);person.position.set(x,h+.17,z-.13);person.rotation.y=Math.atan2(-x,-10.65-z);
 world.add(person);fans.push({person,y:person.position.y,i})
 });
 loader.load(new URL('./assets/chair.glb',import.meta.url).href,g=>{const chair=fit(g.scene,1.35);for(const x of [-7.6,7.6]){const p=chair.clone(true);p.position.set(x,0,-6);p.rotation.y=Math.PI;world.add(p)}});
 let yaw=0,pitch=0;const pressed=new Set();cam.rotation.order='YXZ';
 let walking=false,activeSeat=35;function seat(i){activeSeat=i;walking=false;const s=seats[Math.max(0,Math.min(47,Math.floor(i)||0))];cam.position.set(s.x,s.h+1.75,s.z+.1);cam.lookAt(0,4.5,-11);yaw=cam.rotation.y;pitch=cam.rotation.x}
 cam.position.set(0,4.85,11.8);cam.lookAt(0,3.8,-9);pitch=cam.rotation.x;
 let drag=null;function down(e){if(e.button===0){drag=[e.clientX,e.clientY];gl.domElement.setPointerCapture(e.pointerId)}}function move(e){if(drag){yaw-=(e.clientX-drag[0])*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag[1])*.004,-.9,.85);drag=[e.clientX,e.clientY]}}
 gl.domElement.onpointerdown=down;gl.domElement.onpointermove=move;gl.domElement.onpointerup=gl.domElement.onpointercancel=()=>drag=null;gl.domElement.style.touchAction='none';
 function key(e){if(e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
 const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();pressed.add(k)}}
 function up(e){pressed.delete(e.key.toLowerCase())}function blur(){pressed.clear()}
 window.addEventListener('keydown',key);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
 const resize=new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;gl.setSize(w,h);css.setSize(w,h);cam.aspect=w/h;cam.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(53/2))*Math.max(1,1.25/cam.aspect)));cam.updateProjectionMatrix()});resize.observe(stage);

 function passable(x,z){return Math.abs(x)<.62||Math.abs(x)>7.15||z<-3.35||z>10}
 function walk(enable){if(!enable){if(fans[activeSeat])fans[activeSeat].person.visible=true;seat(activeSeat);return}walking=true;if(fans[activeSeat])fans[activeSeat].person.visible=false;cam.position.x=0;cam.position.y=seats[activeSeat].h+1.8}
 function step(dir){if(!walking)return;if(dir==='left'||dir==='right'){yaw+=dir==='left'?.22:-.22;return}const n=dir==='back'?-.54:.54;const x=T.MathUtils.clamp(cam.position.x-n*Math.sin(yaw),-9,9),z=T.MathUtils.clamp(cam.position.z-n*Math.cos(yaw),-8,13);if(passable(x,cam.position.z))cam.position.x=x;if(passable(cam.position.x,z))cam.position.z=z;cam.position.y=1.8+.36*T.MathUtils.clamp(Math.floor((cam.position.z+3)/2.15),0,6)}
 const particles=[],ball=new T.SphereGeometry(1,10,8);
 function effect(type,index,self){const anchor=self?cam:fans[Number(index)]?.person;if(!anchor)return;
 const smoke=type==='smoke';
 if(smoke){
  const stick=new T.Group();
  const paper=new T.Mesh(new T.CylinderGeometry(.007,.007,.11,10),new T.MeshStandardMaterial({color:0xf3dfbd}));
  const ember=new T.Mesh(new T.SphereGeometry(.008,8,6),new T.MeshBasicMaterial({color:0xff7438}));
  paper.rotation.x=Math.PI/2;ember.position.z=.055;stick.add(paper,ember);anchor.add(stick);
  stick.position.set(self?.11:.035,self?-.12:1.36,self?-.33:.15);stick.rotation.set(.2,self?Math.PI-.6:.4,.1);
  setTimeout(()=>{stick.removeFromParent();for(const part of stick.children){part.geometry.dispose();part.material.dispose()}},1250);
 }
 for(let i=0;i<(smoke?9:1);i++){const mat=new T.MeshBasicMaterial({color:smoke?0xdde5ec:0x87401d,transparent:true,opacity:smoke?.24:1,depthWrite:false});
 const obj=new T.Mesh(ball,mat);obj.position.set(self?.06:0,self?-.13:1.32,self?-.54:.15);anchor.add(obj);if(!self)world.attach(obj);obj.visible=false;particles.push({obj,start:performance.now()+i*95,smoke,self,i});}}
 function animateEffects(now,dt){for(let j=particles.length-1;j>=0;j--){const p=particles[j],t=(now-p.start)/1000;if(t<0)continue;if(t>1.55){p.obj.removeFromParent();p.obj.material.dispose();particles.splice(j,1);continue}p.obj.visible=true;if(p.smoke){p.obj.position.y+=dt*.23;p.obj.position.x+=dt*Math.sin(t*4+p.i)*.07;p.obj.position.z-=dt*.16;p.obj.scale.setScalar(.024+t*.085);p.obj.material.opacity=.24*(1-t/1.55)}else{p.obj.scale.set(.028,.019,.035);p.obj.position.z-=dt*.8;p.obj.position.y+=dt*(.26-2.4*t)}}}
 let frame,prev=performance.now();
 function render(now){const dt=Math.min((now-prev)/1000,.05);prev=now;
 const f=Number(pressed.has('w')||pressed.has('arrowup'))-Number(pressed.has('s')||pressed.has('arrowdown')),s=Number(pressed.has('d')||pressed.has('arrowright'))-Number(pressed.has('a')||pressed.has('arrowleft'));
 if(walking&&(f||s)){const ox=cam.position.x,oz=cam.position.z;cam.position.x=T.MathUtils.clamp(cam.position.x+dt*4*(s*Math.cos(yaw)-f*Math.sin(yaw)),-9,9);cam.position.z=T.MathUtils.clamp(cam.position.z+dt*4*(-f*Math.cos(yaw)-s*Math.sin(yaw)),-8,13);if(!passable(cam.position.x,oz))cam.position.x=ox;if(!passable(cam.position.x,cam.position.z))cam.position.z=oz;cam.position.y=1.8+.36*T.MathUtils.clamp(Math.floor((cam.position.z+3)/2.15),0,6)}
 cam.rotation.set(pitch,yaw,0,'YXZ');for(const {person,y,i} of fans){const v=now<(person.userData.until||0)?Math.sin(now*(person.userData.action==='clap'?.017:.009)+i):0;person.position.y=y+Math.max(0,v)*.32;person.rotation.z=v*.11}
 animateEffects(now,dt);gl.render(world,cam);css.render(cssScene,cam);frame=requestAnimationFrame(render)}frame=requestAnimationFrame(render);
 return {seat,walk,step,setTeam(index,name){fans[Number(index)]?.person.userData.setTeam?.(name)},setFaction(index,value){fans[Number(index)]?.person.userData.setFaction(value)},setJersey(index,color){fans[Number(index)]?.person.userData.setColor(color)},look(dx,dy){yaw+=dx;pitch=T.MathUtils.clamp(pitch+dy,-1.2,1.2)},react(type,index,self=false){if(type==="smoke"||type==="betel"){effect(type,index,self);return}const fan=fans.find(f=>f.i===Number(index));if(fan){fan.person.userData.action=type;fan.person.userData.until=performance.now()+2200}},dispose(){cancelAnimationFrame(frame);window.removeEventListener('keydown',key);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);resize.disconnect();gl.dispose();css.domElement.remove();gl.domElement.remove()}}
}
