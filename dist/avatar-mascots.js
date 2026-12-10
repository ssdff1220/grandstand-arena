import * as T from './vendor/three.js';
import {ellipsoid, fabric, piping, pivot} from './avatar-body.js';

const gold=fabric('#eda632'), cream=fabric('#f9ca87'), fur=fabric('#8c817a');
const charcoal=fabric('#17151a'), pink=fabric('#eaa3a9'), ivory=fabric('#fff5e4');
const red=fabric('#c42939'), darkRed=fabric('#741e34'), horn=fabric('#242024');
const ink=fabric('#302438'), green=fabric('#25804a'), shine=new T.MeshBasicMaterial({color:'#ffffff'});
const rim=new T.TorusGeometry(1,.098,10,36);

function eyes(head, {x,y,z, iris=ink, shape=[.052,.062,.025]}){
 return [-1,1].map(side=>{
  const eye=pivot(head,side*x,y,z);
  ellipsoid(eye,ivory,0,0,0,...shape);
  ellipsoid(eye,iris,-side*.007,-.002,.023,.028,.038,.013);
  ellipsoid(eye,ink,-side*.007,-.002,.033,.016,.026,.009);
  ellipsoid(eye,shine,-side*.007-.009,.013,.041,.009,.009,.005);
  return {eye,side};
 });
}

function grin(parent,x,y,z,width,height){
 const mouth=pivot(parent,x,y,z);
 ellipsoid(mouth,ink,0,0,0,width,height,.027).rotation.z=.08;
 ellipsoid(mouth,ivory,0,height*.34,.021,width*.81,height*.29,.009);
 ellipsoid(mouth,pink,.012,-height*.49,.021,width*.44,height*.25,.008);
 return mouth;
}

function flyingSquirrel(head,body){
 const mask=fabric('#ded0c5');
 ellipsoid(head,fur,0,0,-.015,.252,.227,.193);
 ellipsoid(head,mask,0,-.15,.108,.131,.171,.106);

 for(const side of [-1,1]){
  const ear=pivot(head,side*.177,.165,-.039);
  ear.rotation.z=-side*.31;
  ellipsoid(ear,fur,0,.034,0,.078,.111,.058);
  ellipsoid(ear,pink,0,.049,.045,.052,.079,.017);
  ellipsoid(head,mask,side*.099,.004,.151,.108,.096,.056);
  const lens=ellipsoid(head,charcoal,side*.1,.013,.213,.087,.083,.098,rim);
  lens.rotation.z=side*.13;

 }
 const pupils=eyes(head,{x:.1,y:.043,z:.187,shape:[.044,.054,.025]});
 piping(head,charcoal,[[-.018,.022,.221],[0,.034,.236],[.018,.022,.221]],.007);
 const hair=ellipsoid(head,charcoal,-.006,.156,.095,.229,.099,.162);
 hair.rotation.z=.12;
 ellipsoid(head,mask,0,-.058,.211,.052,.083,.041);
 ellipsoid(head,fabric('#51443e'),0,-.096,.239,.052,.022,.014);
 const mouth=grin(head,.008,-.188,.219,.071,.037);
 const tail=pivot(body,.065,.015,-.124);
 ellipsoid(tail,fur,0,.135,-.118,.094,.245,.089).rotation.x=-.5;
 ellipsoid(tail,mask,0,.239,-.198,.065,.109,.068).rotation.x=-.5;
 return {pupils,mouth,tail};
}

function redGoat(head,body){
 ellipsoid(head,charcoal,0,.018,-.03,.251,.24,.172);
 ellipsoid(head,red,0,-.033,.106,.166,.196,.116);
 for(const side of [-1,1]){
  const x=value=>side*value;
  ellipsoid(head,darkRed,x(.124),-.04,.163,.073,.075,.044);
  ellipsoid(head,charcoal,x(.185),.025,.016,.074,.18,.095).rotation.z=side*.28;
  ellipsoid(head,darkRed,x(.231),.126,-.036,.078,.04,.066).rotation.z=side*.38;
  piping(head,horn,[[x(.117),.115,-.048],[x(.196),.218,-.061],[x(.278),.205,-.062],
   [x(.328),.132,-.065],[x(.305),.054,-.038]],.05);
  ellipsoid(head,charcoal,x(.306),.053,-.036,.05,.048,.049);
  piping(head,charcoal,[[x(.037),.08,.206],[x(.074),.098,.207],[x(.119),.079,.195]],.013);
 }
 const pupils=[-1,1].map(side=>{
  const eye=pivot(head,side*.076,.023,.214);
  ellipsoid(eye,darkRed,0,0,0,.052,.019,.013);
  return {side,eye};
 });
 pupils.forEach(({side,eye})=>eye.rotation.z=-side*.21);
 ellipsoid(head,red,0,-.023,.223,.033,.063,.043);
 const mouth=grin(head,0,-.122,.218,.083,.031);
 ellipsoid(head,charcoal,0,-.193,.12,.062,.062,.055);
 const tail=pivot(body,0,.067,-.151);
 ellipsoid(tail,charcoal,0,.05,-.044,.055,.085,.05).rotation.x=-.5;
 return {pupils,mouth,tail};
}

function yellowDragon(head,body){
 ellipsoid(head,gold,0,.024,-.025,.249,.282,.222);
 ellipsoid(head,gold,0,-.071,.071,.218,.181,.178);

 const pupils=eyes(head,{x:.108,y:.032,z:.196,iris:green,shape:[.042,.058,.034]});
 const nose=pivot(head,0,-.052,.263);
 for(const side of [-1,1]){
  ellipsoid(nose,fabric('#9f5a2e'),side*.049,0,0,.014,.01,.007);
  ellipsoid(head,fabric('#f08d59'),side*.172,-.073,.181,.038,.024,.015);
 }
 const mouth=grin(head,0,-.118,.244,.063,.035);
 for(const [y,z,size] of [[.209,-.123,.047],[.142,-.198,.058],[.047,-.223,.047]]){
  ellipsoid(head,fabric('#9c542f'),0,y,z,size,size*1.25,size);
 }
 const tail=pivot(body,0,.012,-.145);
 ellipsoid(tail,gold,0,-.052,-.157,.119,.092,.214).rotation.x=-.27;
 ellipsoid(tail,gold,0,-.035,-.297,.074,.055,.142).rotation.x=.32;
 ellipsoid(tail,cream,0,-.1,-.17,.069,.036,.143);
 return {pupils,mouth,tail};
}

const paw=fabric('#60504a');
const blackSuit=fabric('#221c22');
const scaleBrown=fabric('#98541f');

const specs={
 'faker-squirrel':{head:flyingSquirrel, skin:fur, shell:fur, belly:'#ddd0c4',
  shoulder:.235, arm:.19, leg:.19, waist:.43, headHeight:.57, radius:.28, depth:.74, duckHeight:.31},
 'theshy-goat':{head:redGoat, skin:red, shell:blackSuit,
  shoulder:.258, arm:.22, leg:.33, waist:.58, headHeight:.56, radius:.265, depth:.72, duckHeight:.31},
 'milk-dragon':{head:yellowDragon, skin:gold, shell:gold, belly:'#f9ca87',
  shoulder:.256, arm:.17, leg:.138, waist:.34, headHeight:.59, radius:.312, depth:.83, duckHeight:.31}
};

function makeFigure(parent,spec,style) {
 const root=pivot(parent,0,0,0);
 const torso=pivot(root,0,spec.waist,0);
 const shape=new T.SplineCurve([
  new T.Vector2(0,-.19),new T.Vector2(spec.radius*.64,-.17),new T.Vector2(spec.radius,-.045),
  new T.Vector2(spec.radius*.95,.16),new T.Vector2(spec.radius*.77,.36),
  new T.Vector2(.112,.51),new T.Vector2(0,.54)
 ]);
 const geometry=new T.LatheGeometry(shape.getPoints(44),64);
 const material=spec.belly?spec.shell.clone():spec.shell;
 const shell=new T.Mesh(geometry,material);
 shell.scale.z=spec.depth;
 torso.add(shell);
 if(spec.belly){
  const positions=geometry.attributes.position;
  const base=spec.shell.color, belly=new T.Color(spec.belly), color=new T.Color();
  const colors=new Float32Array(positions.count*3);
  for(let i=0;i<positions.count;i++){
   const x=positions.getX(i), y=positions.getY(i), z=positions.getZ(i);
   const oval=(x/(spec.radius*.68))**2+((y-.059)/.235)**2;
   const blend=z>0?1-T.MathUtils.smoothstep(oval,.88,1.06):0;
   color.copy(base).lerp(belly,blend).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  material.color.set('#ffffff');
  material.vertexColors=true;
 }
 const head=pivot(torso,0,spec.headHeight,0);
 const expression=spec.head(head,torso);
 // Keep tails at the pelvis as the torso leans.
 root.add(expression.tail);
 expression.tail.position.y+=spec.waist;
 const arms=[], legs=[];
 const goat=style==='theshy-goat', dragon=style==='milk-dragon';
 for(const side of [-1,1]){
  const shoulder=pivot(torso,side*spec.shoulder,.245,0);
  const elbow=pivot(shoulder,0,-spec.arm,0);
  ellipsoid(shoulder,spec.shell,0,-spec.arm*.36,0,.086,spec.arm*.84,.083);
  ellipsoid(elbow,spec.skin,0,-spec.arm*.42,.006,.071,spec.arm*.67,.068);
  const grip=-spec.arm*.81;
  ellipsoid(elbow,spec.skin,0,grip,.021,.077,.071,.068);
  if(dragon){
   for(const toe of [-1,0,1])ellipsoid(elbow,scaleBrown,toe*.037,grip-.042,.062,.014,.018,.015);
  }
  if(style==='faker-squirrel'){
   ellipsoid(shoulder,spec.shell,-side*.034,-spec.arm*.4,-.055,.103,spec.arm*.87,.039);
  }
  arms.push({shoulder,elbow,grip});
  const hip=pivot(root,side*spec.radius*.49,spec.waist-.115,0);
  const knee=pivot(hip,0,-spec.leg*.57,0);
  ellipsoid(hip,spec.shell,0,-spec.leg*.24,0,.099,spec.leg*.55,.098);
  ellipsoid(knee,spec.shell,0,-spec.leg*.33,.01,.087,spec.leg*.52,.089);
  const toeY=-spec.leg*.68;
  ellipsoid(knee,goat?charcoal:spec.skin,0,toeY,.057,.098,.052,.135);
  if(!goat){
   for(const toe of [-1,0,1])ellipsoid(knee,dragon?scaleBrown:paw,toe*.045,toeY-.011,.171,.017,.021,.023);
  }
  legs.push({hip,knee});
 }
 return {root,torso,head,arms,legs,spec,...expression};
}

export function makeMascots(parent,reference){
 const models=new Map();
 let active;
 function select(style){
  if(active)active.root.visible=false;
  active=null;
  if(!Object.hasOwn(specs,style))return false;
  if(!models.has(style))models.set(style,makeFigure(parent,specs[style],style));
  active=models.get(style);
  active.root.visible=true;
  return true;
 }
 function anchors(){
  if(active)return {head:active.head,hand:active.arms[1].elbow,grip:active.arms[1].grip,duckHeight:active.spec.duckHeight};
 }
 function pose(action,strength,time,standing){
  if(!active)return;
  const {root,torso,head,arms,legs,tail,mouth,pupils}=active;
  root.position.y=-(1-standing)*active.spec.leg*.4;
  torso.rotation.copy(reference.torso.rotation);
  for(const [index,arm] of arms.entries()){
   arm.shoulder.rotation.copy(reference.arms[index].shoulder.rotation);
   arm.elbow.rotation.copy(reference.arms[index].elbow.rotation);
  }
  for(const [index,leg] of legs.entries()){
   leg.hip.rotation.copy(reference.legs[index].hip.rotation);
   leg.knee.rotation.copy(reference.legs[index].knee.rotation);
  }
  const dance=action==='dance', gas=action==='gas';
  const swing=Math.sin(time*(dance?14:9))*strength;
  tail.rotation.y=swing*.37;
  head.rotation.set((action==='nooo'?.24:0)*strength, dance?swing*.19:0,swing*.048);
  mouth.scale.y=1+(gas?.34:Math.abs(swing)*.32)*strength;
  for(const {eye,side} of pupils){
   const wink=dance&&side<0?.82:gas?.38:0;
   eye.scale.y=1-wink*strength;
  }
 }
 return {select,pose,anchors};
}
