import * as T from './vendor/three.js';

const atlas=new T.TextureLoader().load(new URL('./assets/fan-jerseys.png',import.meta.url).href,()=>window.dispatchEvent(new Event('supporter-art-ready')));
atlas.colorSpace=T.SRGBColorSpace;
const card=new T.PlaneGeometry(1.47,1.61);
const clubs=['TYLOO','Vitality','NAVI','FaZe','G2','Spirit','Liquid','FURIA'];
const palette=['#d2383f','#f7ce25','#ead844','#e34e55','#ededec','#abb9c8','#294a75','#394351'];
const cameraPoint=new T.Vector3(),crests=new Map();

function crest(team){
 if(crests.has(team))return crests.get(team);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 80px system-ui';
 const letters=team==='自由配色'?'07':team.length>6?team.split(' ').map(n=>n[0]).join('').slice(0,4):team;
 ctx.lineWidth=9;ctx.strokeText(letters,128,128,232);ctx.fillStyle='white';ctx.fillText(letters,128,128,232);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;crests.set(team,texture);
 if(!['自由配色','Chinggis Warriors'].includes(team)){
  const img=new Image();img.onload=()=>{
   const pad=document.createElement('canvas');pad.width=img.width;pad.height=img.height;
   const p=pad.getContext('2d');p.drawImage(img,0,0);const rgba=p.getImageData(0,0,img.width,img.height).data;
   let loX=img.width,loY=img.height,hiX=0,hiY=0;
   for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++)if(rgba[(y*img.width+x)*4+3]>55){loX=Math.min(x,loX);hiX=Math.max(x,hiX);loY=Math.min(y,loY);hiY=Math.max(y,hiY)}
   const w=hiX-loX+1,h=hiY-loY+1;if(w<=0||h<=0)return;const scale=242/Math.max(w,h);
   ctx.clearRect(0,0,256,256);ctx.shadowColor='white';ctx.shadowBlur=6;ctx.drawImage(img,loX,loY,w,h,(256-w*scale)/2,(256-h*scale)/2,w*scale,h*scale);
   texture.needsUpdate=true;window.dispatchEvent(new Event('supporter-art-ready'))
  };img.src=new URL('./assets/crests/'+team.toLowerCase().replace(/[ .]/g,'-')+'.png',import.meta.url).href;
 }return texture
}
export function supporter(index){
 const group=new T.Group(),club=clubs[index%clubs.length];
 const uniforms={nearSeat:{value:0},art:{value:atlas},logo:{value:crest(club)},team:{value:new T.Color(palette[index%palette.length])},column:{value:0},row:{value:.5},flip:{value:0}};
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D art,logo;uniform vec3 team;uniform float column,row,nearSeat,flip;varying vec2 coord;
 void main(){if(nearSeat>.5)discard;vec2 uv=coord;if(flip>.5)uv.x=1.-uv.x;
 vec4 p=texture2D(art,vec2(column/3.,row)+clamp(uv,.001,.999)*vec2(1./3.,.5));if(p.a<.38)discard;
 float mask=smoothstep(.001,.009,p.g-max(p.r,p.b)*1.08);
 vec3 color=mix(p.rgb,team*(.17+1.5*sqrt(p.g)),mask);
 vec2 mark=(uv-vec2(.507,.634))/vec2(.244,.245)+.5;
 if(column<.5&&all(greaterThan(mark,vec2(0.)))&&all(lessThan(mark,vec2(1.)))){vec4 m=texture2D(logo,mark);color=mix(color,m.rgb,m.a*mask);}
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(card,material);mesh.position.y=.8;group.add(mesh);
 mesh.onBeforeRender=(_r,_s,camera)=>{
  camera.getWorldPosition(cameraPoint);group.worldToLocal(cameraPoint);
  uniforms.nearSeat.value=Math.hypot(cameraPoint.x,cameraPoint.z)<.72?1:0;
  const side=Math.abs(cameraPoint.x)>Math.abs(cameraPoint.z)*1.12;
  uniforms.column.value=side?2:cameraPoint.z<0?1:0;
  mesh.rotation.y=side?(cameraPoint.x>0?Math.PI/2:-Math.PI/2):cameraPoint.z<0?Math.PI:0;
  uniforms.flip.value=side&&cameraPoint.x>0?1:0;
  mesh.updateMatrixWorld(true);mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)
 };
 group.userData.setFaction=value=>uniforms.row.value=(value??(index%2?'ct':'t'))==='ct'?.5:0;
 group.userData.setColor=color=>uniforms.team.value.set(color||palette[index%palette.length]);
 group.userData.setTeam=team=>uniforms.logo.value=crest(team||club);
 group.userData.setFaction();return group
}
export function initJerseyPreview(element){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.domElement.style.cssText='width:100%;height:100%;display:block';element.append(renderer.domElement);
 const scene=new T.Scene(),model=supporter(35),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
 scene.add(model);camera.position.set(0,1.13,3);camera.lookAt(0,1.13,0);
 function draw(){const w=element.clientWidth,h=element.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);const height=1.1;camera.top=height/2;camera.bottom=-camera.top;camera.right=height*w/h/2;camera.left=-camera.right;camera.updateProjectionMatrix();renderer.render(scene,camera)}
 new ResizeObserver(draw).observe(element);window.addEventListener('supporter-art-ready',draw);draw();
 return {setTeam(value){model.userData.setTeam(value);draw()},setFaction(value){model.userData.setFaction(value);draw()},setColor(hex){model.userData.setColor(hex);draw()},setAppearance(a){/* 6号接口：2号在此按 a.hair / a.hairColor / a.hat / a.backName 更新人物模型 */}};
}
