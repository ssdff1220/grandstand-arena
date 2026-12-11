export {initJerseyPreview} from './supporter.js';
import * as T from './vendor/three.js';
import {CSS3DRenderer,CSS3DObject} from './vendor/css3d.js';
import {GLTFLoader} from './vendor/loader.js';
import {ROOM_CAPACITIES, movePlayer, roomForCapacity, routeToSeat, rowFloorStart, walkwayHeight} from './venue-layout.mjs';
import {createVenuePlayers} from './venue-players.js';
import {DEFAULT_THEME, VENUE_THEMES} from './venue-themes.mjs';
import {buildThemeDecor, VENUE_FINISHES} from './venue-theme-decor.js';
export function initScene(stage,screenElement){
 const world=new T.Scene(), cssScene=new T.Scene(), cam=new T.PerspectiveCamera(53,1,.1,100);
 const gl=new T.WebGLRenderer({antialias:true,alpha:true}), css=new CSS3DRenderer();
 world.background=new T.Color();world.fog=new T.FogExp2();
 gl.setPixelRatio(Math.min(devicePixelRatio,1.6));
 for(const el of [gl.domElement,css.domElement]){Object.assign(el.style,{position:'absolute',inset:'0',overflow:'hidden'});stage.append(el)}
 css.domElement.style.pointerEvents='none';
 Object.assign(screenElement.style,{width:'960px',height:'540px',pointerEvents:'auto'});
 const panel=new CSS3DObject(screenElement);cssScene.add(panel);
 world.add(cam);
 const ambient=new T.HemisphereLight(0xffffff,0xffffff,2.3);
 const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(-5,10,-5);
 world.add(ambient,sun);
 const cube=new T.BoxGeometry(),mats=new Map();
 function material(color,glow){
   const key=color+':'+glow;
   if(!mats.has(key)) mats.set(key,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.65}));
   return mats.get(key);
 }
 function block(x,y,z,w,h,d,color,glow=false,parent){
 const obj=new T.Mesh(cube,material(color,glow));obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);return obj}
 const roomGroups=new Map(),chairGroups=new Map(),roomStyles=new Map();
 function buildRoom(capacity){
   const room=roomForCapacity(capacity),group=new T.Group(),halfWidth=room.width/2;
   world.add(group);roomGroups.set(capacity,group);
   const surfaces=[], decorations=new Map();
   roomStyles.set(capacity,{surfaces,decorations});
   function surface(finish,x,y,z,w,h,d,glow=false){
     const mesh=block(x,y,z,w,h,d,VENUE_FINISHES[DEFAULT_THEME][finish],glow,group);
     surfaces.push({mesh,finish,glow});
     return mesh;
   }
   surface('floor',0,-.21,(room.minZ+room.maxZ)/2,room.width,.4,room.depth);
   block(0,room.screenHeight/2+1,room.screenZ-.3,room.screenWidth+.6,room.screenHeight+1,.6,0x22212e,false,group);
   block(0,room.screenHeight/2+1,room.screenZ-.1,room.screenWidth,room.screenHeight,.24,0x687285,false,group);
   for(const side of [-1,1]){
     const edge=side>0?'right':'left';
     surface('wall',side*(halfWidth-.2),5,(room.minZ+room.maxZ)/2,.4,12,room.depth);
     const lightCount=Math.max(5,Math.floor(room.depth/2));
     for(let i=0;i<lightCount;i++){
       const z=room.minZ+1.4+i*(room.depth-2.8)/(lightCount-1);
       surface(i%2?'accentPier':'pier',side*(halfWidth-.55),4.5,z,.28,8,.68);
       if(i%3===0){const light=surface(edge+'WallLight',side*(halfWidth-.82),4.7,z,.09,5,.09,true);light.rotation.x=-.32}
     }
     for(let i=0;i<3;i++)surface(edge+'ScreenLight',side*(halfWidth-2.2+i*.58),room.screenHeight/2+1,room.screenZ,.11,room.screenHeight*.75-i*.6,.1,true);
   }
   const rows=[];
   for(const seat of room.seats)if(!rows.some(row=>row.row===seat.row))rows.push(seat);
   rows.sort((a,b)=>a.z-b.z);
   for(let index=0;index<rows.length;index++){
     const row=rows[index],next=rows[index+1],startZ=rowFloorStart(row.row,room.seats);
     const endZ=next?rowFloorStart(next.row,room.seats):room.maxZ;
     const depth=endZ-startZ;
     surface('tiers',0,(row.height-.4)/2,(startZ+endZ)/2,room.width,row.height+.4,depth);
     for(const [side,finish] of [[-1,'leftAisle'],[1,'rightAisle']]){
       surface(finish,side*room.centerAisleHalfWidth,row.height+.018,(startZ+endZ)/2,.045,.035,depth-.07,true);
       surface(finish,side*room.sideAisleEdge,row.height+.018,(startZ+endZ)/2,.035,.028,depth-.07,true);
       surface(finish,side*room.sideAisleCenter,row.height+.018,startZ+.035,1.25,.035,.06,true);
     }
     const accessHeight=walkwayHeight(row.approachZ,room.seats);
     for(const x of [-room.centerAisleHalfWidth-.2,room.centerAisleHalfWidth+.2])surface('rowMarker',x,accessHeight+.02,row.approachZ,.26,.028,.065,true);
   }
   for(const seat of room.seats){
     const chair=new T.Group();chair.position.set(seat.x,seat.height,seat.z);
     block(0,.53,0,1.05,.24,1,0x263440,false,chair);
     block(0,.87,.38,1.08,.82,.22,0x344454,false,chair);
     for(const side of [-1,1])block(side*.57,.7,0,.12,.15,.82,0x19242f,false,chair);
     group.add(chair);chairGroups.set(seat,chair);
   }
   for(const side of [-1,1])block(side*(halfWidth/2),5,room.entrance.z+2,halfWidth/2,10,.6,0x202633,false,group);
   for(const theme of Object.keys(VENUE_THEMES)){
     if(theme===DEFAULT_THEME)continue;
     const decor=new T.Group();
     buildThemeDecor(theme,room,decor);
     decorations.set(theme,decor);
     group.add(decor);
   }
 }
 for(const capacity of ROOM_CAPACITIES)buildRoom(capacity);
 let activeTheme, activeRoom, activeSeats;
 function setVenue(theme, capacity) {
   if (activeTheme === theme && activeRoom?.capacity === capacity) return;
   const hadRoom = Boolean(activeRoom);
   activeTheme = theme;
   activeRoom = roomForCapacity(capacity);
   activeSeats = activeRoom.seats;
   stage.dataset.venueTheme = theme;
   stage.dataset.roomWidth=String(activeRoom.width);
   stage.dataset.roomDepth=String(activeRoom.depth);
   stage.dataset.screenWidth=String(activeRoom.screenWidth);
   for(const [roomCapacity,group] of roomGroups)group.visible=roomCapacity===capacity;
   const finish=VENUE_FINISHES[theme];
   const {surfaces,decorations}=roomStyles.get(capacity);
   for(const {mesh,finish: surfaceKey,glow} of surfaces)mesh.material=material(finish[surfaceKey],glow);
   for(const [decorTheme,group] of decorations)group.visible=decorTheme===theme;
   world.background.setHex(finish.backdrop);
   world.fog.color.setHex(finish.fog);
   world.fog.density=finish.fogDensity;
   ambient.color.setHex(finish.sky);
   ambient.groundColor.setHex(finish.ground);
   sun.color.setHex(finish.keyLight);
   panel.scale.setScalar(activeRoom.screenWidth/960);
   panel.position.set(0,activeRoom.screenHeight/2+1,activeRoom.screenZ);
   if (hadRoom) reset();
 }
 setVenue(DEFAULT_THEME, ROOM_CAPACITIES[0]);

 const loader=new GLTFLoader();
 function fit(model,height){const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());const group=new T.Group();model.position.sub(new T.Vector3(center.x,b.min.y,center.z));group.add(model);group.scale.setScalar(height/size.y);return group}
 function loadIfPresent(path,onLoad){
 const url=new URL(path,import.meta.url).href;
 fetch(url,{method:'HEAD'}).then(response=>{if(response.ok)loader.load(url,onLoad,undefined,()=>{})}).catch(()=>{});
 }
 loadIfPresent('./assets/cinema-seat.glb',g=>{
   const chair = fit(g.scene, 1.35);
   for (const [seat, group] of chairGroups) {
     const model = chair.clone(true);
     model.rotation.y = seat.facing;
     group.clear().add(model);
   }
 });
 loadIfPresent('./assets/quaternius/glTF/Platforms/Door_Frame_Square.gltf',g=>{
 for(const capacity of ROOM_CAPACITIES){
   const room=roomForCapacity(capacity),entry=g.scene.clone(true);
   entry.scale.setScalar(.8);entry.position.set(0,walkwayHeight(room.entrance.z,room.seats),room.entrance.z);
   roomGroups.get(capacity).add(entry);
 }
 });
 loadIfPresent('./assets/quaternius/glTF/Platforms/Platform_DarkPlates.gltf',g=>{
 for(const capacity of ROOM_CAPACITIES){
   const room=roomForCapacity(capacity),platform=g.scene.clone(true),z=room.entrance.z-1.5;
   platform.scale.setScalar(.55);platform.position.set(0,walkwayHeight(z,room.seats)+.015,z);
   roomGroups.get(capacity).add(platform);
 }
 });
 loadIfPresent('./assets/quaternius/glTF/Props/Prop_Light_Floor.gltf',g=>{
   const light = fit(g.scene, .07);
   for (const capacity of ROOM_CAPACITIES) {
     const room = roomForCapacity(capacity);
     const group = roomGroups.get(capacity);
     const rowApproaches = new Set(room.seats.map(seat => seat.approachZ));
     for (const z of rowApproaches) {
       const height = walkwayHeight(z, room.seats);
       for (const side of [-1, 1]) {
         const marker = light.clone(true);
         marker.position.set(side * room.sideAisleEdge, height + .035, z);
         group.add(marker);
       }
     }
   }
 });
 const roomPlayers = createVenuePlayers(world, stage, roomGroups);
 const canvas = gl.domElement;
 const pressed = new Set();
 const particles = [], smokeProps = new Map();
 const ball = new T.SphereGeometry(1, 10, 8);
 const standingHeight = z => 1.8 + walkwayHeight(z,activeSeats);
 const angleBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 let yaw = 0, pitch = 0, entered = false, seatedSeat = null, transition = null, route = null, drag = null;
 let mouseLookEnabled = true;
 let mousePosition = null;
 cam.rotation.order = 'YXZ';

 function look(horizontal, vertical) {
   yaw += horizontal;
   pitch = T.MathUtils.clamp(pitch + vertical, -1.15, 1.15);
 }

 function animateTo(destination, onComplete) {
   const dx = -destination.x, dz = activeRoom.screenZ - destination.z;
   transition = {
     start: performance.now(), duration: reducedMotion.matches ? 80 : 380,
     from: cam.position.clone(), to: destination, fromYaw: yaw, fromPitch: pitch,
     yawDelta: angleBetween(yaw, Math.atan2(-dx, -dz)),
     toPitch: Math.atan2(activeRoom.screenHeight/2+1 - destination.y, Math.hypot(dx, dz)), onComplete,
   };
 }

 function enter() {
   if (entered) return;
   entered = true;
   canvas.focus({preventScroll: true});
 }

 function leaveSeat() {
   const seat = seatedSeat;
   if (!seat || transition) return false;
   seatedSeat = null;
   animateTo(new T.Vector3(seat.approachX, standingHeight(seat.approachZ), seat.approachZ));
   canvas.focus({preventScroll: true});
   return true;
 }

 function goToSeat(index) {
   const seat = activeSeats.find(candidate => candidate.index === index);
   if (!seat || transition || route) return Promise.resolve(false);
   if (seat === seatedSeat) return Promise.resolve(true);

   const points = routeToSeat(seatedSeat?.approachX ?? cam.position.x,
     seatedSeat?.approachZ ?? cam.position.z, index, activeSeats);
   if (!points) return Promise.resolve(false);
   enter();
   if (seatedSeat) leaveSeat();
   canvas.focus({preventScroll: true});
   return new Promise(resolve => { route = {seat, points, resolve}; });
 }

 function stopWalking() {
   if (!route || transition) return;
   const stopped = route;
   route = null;
   stopped.resolve(false);
 }

 function reset() {
   const previousRoute = route;
   route = null;
   transition = null;
   seatedSeat = null;
   entered = false;
   drag = null;
   mousePosition = null;
   pressed.clear();
   for (const {obj} of particles) removeParticle(obj);
   particles.length = 0;
   for (const prop of smokeProps.keys()) removeSmokeProp(prop);
   cam.position.set(activeRoom.entrance.x, standingHeight(activeRoom.entrance.z), activeRoom.entrance.z);
   yaw = 0;
   pitch = Math.atan2(activeRoom.screenHeight/2+1 - cam.position.y, cam.position.z-activeRoom.screenZ);
   previousRoute?.resolve(false);
 }

 reset();
 canvas.tabIndex = -1;
 canvas.style.touchAction = 'none';
 stage.onpointerdown = event => {
   if (event.button !== 0 || drag ||
       event.target.closest('button, a, input, select, textarea, video, iframe, [contenteditable]')) return;
   if (event.pointerType === 'mouse' && mouseLookEnabled) return;
   canvas.focus({preventScroll: true});
   drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
   stage.setPointerCapture(event.pointerId);
   if (event.pointerType === 'mouse') stage.style.cursor = 'grabbing';
 };
 function moveView(event) {
   if (event.pointerType === 'mouse' && mouseLookEnabled) {
     const previous = mousePosition;
     mousePosition = null;
     if (transition || event.target.closest('button, a, video, iframe')) return;
     mousePosition = {x: event.clientX, y: event.clientY};
     if (previous) look((previous.x - event.clientX) * .0025, (previous.y - event.clientY) * .0025);
     return;
   }
   if (drag?.id !== event.pointerId) return;
   look((drag.x - event.clientX) * .004, (drag.y - event.clientY) * .004);
   drag.x = event.clientX;
   drag.y = event.clientY;
 }
 function clearMousePosition() { mousePosition = null; }
 function setMouseLook(enabled) {
   mouseLookEnabled = enabled;
   clearMousePosition();
   stage.style.cursor = enabled ? '' : 'grab';
 }
 stage.addEventListener('pointermove', moveView);
 stage.addEventListener('pointerout', clearMousePosition);
 stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = event => {
   if (drag?.id === event.pointerId) drag = null;
   if (event.pointerType === 'mouse') stage.style.cursor = mouseLookEnabled ? '' : 'grab';
 };
 function key(e){if(e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
 const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();pressed.add(k)}}
 function up(e){pressed.delete(e.key.toLowerCase())}function blur(){pressed.clear();clearMousePosition()}
 window.addEventListener('keydown',key);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
 const resize=new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;gl.setSize(w,h);css.setSize(w,h);cam.aspect=w/h;cam.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(53/2))*Math.max(1,1.25/cam.aspect)));cam.updateProjectionMatrix()});resize.observe(stage);

 function walk(forward, side, distance) {
   const dx = distance * (side * Math.cos(yaw) - forward * Math.sin(yaw));
   const dz = distance * (-forward * Math.cos(yaw) - side * Math.sin(yaw));
   const {x, z} = movePlayer(cam.position.x, cam.position.z, dx, dz, activeSeats);
   cam.position.x = x;
   cam.position.z = z;
 }

 function step(direction) {
   if (!entered || seatedSeat || transition || route) return;
   const forward = Number(direction === 'forward') - Number(direction === 'back');
   const side = Number(direction === 'right') - Number(direction === 'left');
   walk(forward, side, .54);
 }

 function state() {
   const {x, z} = cam.position;
   return {entered, seatedSeat: seatedSeat?.label, destination: route?.seat.label, transitioning: Boolean(transition), x, z, yaw};
 }
 function removeParticle(obj) {
   obj.removeFromParent();
   obj.material.dispose();
 }

 function removeSmokeProp(prop) {
   clearTimeout(smokeProps.get(prop));
   smokeProps.delete(prop);
   prop.removeFromParent();
   for (const part of prop.children) {
     part.geometry.dispose();
     part.material.dispose();
   }
 }

 function effect(type, id, self) {
   const anchor = self ? cam : roomPlayers.model(id);
   if (!anchor?.visible) return;
   const smoke = type === 'smoke';
   if (smoke) {
     const stick = new T.Group();
     const paper = new T.Mesh(new T.CylinderGeometry(.007, .007, .11, 10), new T.MeshStandardMaterial({color: 0xf3dfbd}));
     const ember = new T.Mesh(new T.SphereGeometry(.008, 8, 6), new T.MeshBasicMaterial({color: 0xff7438}));
     paper.rotation.x = Math.PI / 2;
     ember.position.z = .055;
     stick.add(paper, ember);
     anchor.add(stick);
     stick.position.set(self ? .11 : .035, self ? -.12 : 1.36, self ? -.33 : .15);
     stick.rotation.set(.2, self ? Math.PI - .6 : .4, .1);
     smokeProps.set(stick, setTimeout(() => removeSmokeProp(stick), 1250));
   }
   for (let i = 0; i < (smoke ? 9 : 1); i++) {
     const mat = new T.MeshBasicMaterial({
       color: smoke ? 0xdde5ec : 0x87401d, transparent: true, opacity: smoke ? .24 : 1, depthWrite: false,
     });
     const obj = new T.Mesh(ball, mat);
     obj.position.set(self ? .06 : 0, self ? -.13 : 1.32, self ? -.54 : .15);
     anchor.add(obj);
     if (!self) world.attach(obj);
     obj.visible = false;
     particles.push({obj, start: performance.now() + i * 95, smoke, i});
   }
 }

 function animateEffects(now, dt) {
   for (let index = particles.length - 1; index >= 0; index--) {
     const {obj, start, smoke, i} = particles[index];
     const elapsed = (now - start) / 1000;
     if (elapsed < 0) continue;
     if (elapsed > 1.55) {
       removeParticle(obj);
       particles.splice(index, 1);
       continue;
     }
     obj.visible = true;
     if (smoke) {
       obj.position.y += dt * .23;
       obj.position.x += dt * Math.sin(elapsed * 4 + i) * .07;
       obj.position.z -= dt * .16;
       obj.scale.setScalar(.024 + elapsed * .085);
       obj.material.opacity = .24 * (1 - elapsed / 1.55);
     } else {
       obj.scale.set(.028, .019, .035);
       obj.position.z -= dt * .8;
       obj.position.y += dt * (.26 - 2.4 * elapsed);
     }
   }
 }

 function followRoute(dt) {
   const point = route.points[0];
   if (!point) {
     const arrival = route;
     const {x, z, height} = arrival.seat;
     animateTo(new T.Vector3(x, height + 1.28, z - .08), () => {
       seatedSeat = arrival.seat;
       route = null;
       arrival.resolve(true);
     });
     return;
   }

   const dx = point.x - cam.position.x, dz = point.z - cam.position.z;
   const distance = Math.hypot(dx, dz);
   const fraction = distance ? Math.min(5.2 * dt / distance, 1) : 1;
   if (distance && !drag && !mousePosition && !reducedMotion.matches) {
     yaw += angleBetween(yaw, Math.atan2(-dx, -dz)) * (1 - Math.exp(-6 * dt));
   }
   cam.position.x += dx * fraction;
   cam.position.z += dz * fraction;
   if (fraction === 1) route.points.shift();
 }

 let frame, previousFrame = performance.now();
 function render(now) {
   const dt = Math.max(0, Math.min((now - previousFrame) / 1000, .05));
   previousFrame = now;
   if (transition) {
     const active = transition;
     const progress = T.MathUtils.clamp((now - active.start) / active.duration, 0, 1);
     const smooth = progress * progress * (3 - 2 * progress);
     cam.position.copy(active.from).lerp(active.to, smooth);
     yaw = active.fromYaw + active.yawDelta * smooth;
     pitch = T.MathUtils.lerp(active.fromPitch, active.toPitch, smooth);
     if (progress === 1) {
       transition = null;
       active.onComplete?.();
     }
   } else if (entered && !seatedSeat) {
     if (route) {
       followRoute(dt);
     } else {
       const forward = Number(pressed.has('w') || pressed.has('arrowup')) - Number(pressed.has('s') || pressed.has('arrowdown'));
       const side = Number(pressed.has('d') || pressed.has('arrowright')) - Number(pressed.has('a') || pressed.has('arrowleft'));
       const length = Math.hypot(forward, side);
       if (length) walk(forward, side, dt * 4 / length);
     }
     cam.position.y = T.MathUtils.lerp(cam.position.y, standingHeight(cam.position.z), 1 - Math.exp(-18 * dt));
   }
   cam.rotation.set(pitch, yaw, 0, 'YXZ');
   roomPlayers.animate(now, dt);
   animateEffects(now, dt);
   gl.render(world, cam);
   css.render(cssScene, cam);
   frame = requestAnimationFrame(render);
 }
 frame = requestAnimationFrame(render);

 return {
   enter, goToSeat, leaveSeat, stopWalking, state, step, look, reset, setVenue, setMouseLook,
   syncPlayers: roomPlayers.sync, movePlayer: roomPlayers.move,
   react(type, id, self = false) {
     if (type === 'smoke' || type === 'betel') effect(type, id, self);
     else roomPlayers.react(id, type);
   },
   dispose() {
     cancelAnimationFrame(frame);
     reset();
     roomPlayers.sync([]);
     window.removeEventListener('keydown', key);
     window.removeEventListener('keyup', up);
     window.removeEventListener('blur', blur);
     stage.onpointerdown = null;
     stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = null;
     stage.removeEventListener('pointermove', moveView);
     stage.removeEventListener('pointerout', clearMousePosition);
     resize.disconnect();
     gl.dispose();
     css.domElement.remove();
     canvas.remove();
   },
 };
}
