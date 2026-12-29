import {T,box,rod,rock,cone,batch} from './model.js'
import {buildForest} from './biomes.js'
import {hazards} from './run.js'
import {tree} from './trees.js'
const {sin,cos,PI}=Math
export function models(){
 const lib={}
 function make(name,build){
  const g=new T.Group();build(g);batch(g);lib[name]=g.children[0]
  // 亂石與右側倒木保留各自的輪廓，最高點對齊可跳越的碰撞高度。
  if(name.startsWith('o2_')||name.startsWith('o3_')){
   const geo=lib[name].geometry
   geo.computeBoundingBox()
   geo.scale(1,hazards[Number(name[1])][3]/geo.boundingBox.max.y,1)
  }
 }
 for(let i=0;i<3;i++)lib['tree'+i]=tree(i,i===0?2:1)
 lib.farTree=tree(1,0)
 make('farTrunk',g=>{
  rod(g,0x48323a,[0,-.6,0],[.15,8,0],.55,.62,6)
  rock(g,0x145848,0,7.3,0,3.3,1.98,3.1)
  rock(g,0x45883d,-.26,8.7,.32,2.8,1.43,2.7)
 })
 make('ditch',g=>{
  box(g,0x10222c,0,-6.9,0,6,.19,1.14)
  for(const d of [-1,1]){
   box(g,0x4c3637,d*3.02,-3.58,0,.22,7.09,1.15)
   for(let q=0;q<5;q++)rock(g,[0x79513d,0x60443c,0x49383b,0x342d33,0x222733][q],d*2.97,-.54-q*1.34,0,.39+.15*sin(q*4+d),q?.99:.54,.79)
  }
 })
 make('trunk',g=>{
  rod(g,0x4c3340,[0,-1,0],[.22,8,0],.49,.59,9)
  for(let i=0;i<5;i++){
   let a=i*2.4
   rod(g,i%2?0x63413b:0x382936,[.47*cos(a),.14,.47*sin(a)],[.11+.37*cos(a+.08),2.5+i*.48,.37*sin(a+.08)],.048,.09,4)
   if(i<3)rock(g,0x587334,.43*cos(a),.17,.43*sin(a),.24,.21,.19)
   rod(g,0x603c37,[0,1,0],[cos(a)*1.2,-.19,sin(a)*.8],.24,.28)
   rod(g,0x54343b,[0,4+i*.55,0],[cos(a)*2.4,6.2+i*.4,sin(a)*2.2],.21,.21)
   rock(g,[0x154c42,0x1c6950,0x43894b][i%3],cos(a)*1.7,7+i*.4,sin(a)*1.7,2.6,1.6,2.6)
  }
 })
 // 橫向伸入林道上空的側枝，避開地面跑道。
 make('arch',g=>{
  rod(g,0x372933,[0,-.7,0],[.31,6.5,0],.355,.63,7)
  rod(g,0x462e2c,[.17,2.65,0],[1.82,4.28,.18],.19,.51,6)
  rod(g,0x3a2a2f,[1.82,4.28,.18],[3.53,4.73,-.37],.11,.18,5)
  for(let j=0;j<6;j++){
   const x=.7+j*.56,y=4.17+.26*sin(j*4)+j*.16
   rock(g,[0x104535,0x17654b,0x255e37][j%3],x,y,.54*cos(j*3),1.17,.69,1.42)
   rock(g,0x417934,x,y+.49,.53*cos(j*3),.89,.49,1.14)
  }
  for(let j=0;j<3;j++){
   const x=.46+j*.51,y=2.31+.29*j
   rod(g,0x36552e,[x,4,.46],[x+.12,y,.42],.021,.61,4)
   for(let a=0;a<5;a++)rock(g,a%2?0x538a29:0x306e37,x+.13*cos(a*3),y+a*.24,.42,.088,.2,.052).rotation.z=cos(a*3)*.84
  }
 })
 make('fern',g=>{
  for(let i=0;i<7;i++){
   const a=i*2.4,h=.31+i%4*.083,u=cos(a),v=sin(a)
   for(let k=0;k<3;k++){
    const b=k/3,d=(k+1)/3
    rod(g,[0x348339,0x72b732,0xc1d447][k],[u*b*.68,h*Math.sin(b*2.1),v*b*.68],[u*d*.68,h*Math.sin(d*2.1),v*d*.68],.055,k===2?.02:1,3)
   }
  }
 })
 make('grass',g=>{
  for(let i=0;i<7;i++)rod(g,[0x509737,0x99b933,0xbacf51][i%3],[0,-.1,0],[.34*cos(i*2.4),.18+i*.06,.34*sin(i*2.4)],.08,.01,3)
 })
 make('flower',g=>{
  for(let j=-1;j<=1;j++){
   const x=j*.22,y=.52-.12*j*j
   rod(g,0x50812a,[0,0,0],[x,y,0],.022)
   for(let k=0;k<5;k++)rock(g,j?0xff8252:0xffc24b,x+.09*cos(k*1.257),y+.06*sin(k*1.257),.076*sin(k*1.257),.084,.053,.068)
   rock(g,0xffdf6d,x,y+.042,.04,.052,.048,.054)
  }
 })
 make('stone',g=>{
  rock(g,0x50576a,0,0,0,.83,.59,.64)
  rock(g,0x77805b,.05,.29,.04,.74,.35,.57)
  rock(g,0x89b944,-.09,.5,0,.49,.17,.5)
  for(let k=0;k<4;k++)rock(g,k%2?0x628934:0xa1c745,.46*cos(k*1.7),.461,.33*sin(k*1.7),.14,.084,.152)
 })
 make('chip',g=>rock(g,0xc18a54,0,0,0,.12,.046,.065))
 make('leaf',g=>cone(g,0xffcb56,0,.01,0,.063,.32,.024).rotation.z=1.43)
 make('pine',g=>{
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
   let a=i*PI*2/7+j*.45,r=[.066,.122,.134,.105,.066][j]
   const y=-.204+.103*j
   rod(g,[0x923d18,0xc45e14,0xe88916,0xffb022,0xffd349][j],[r*.53*cos(a),y-.091,r*.53*sin(a)],[(r+.034)*cos(a),y+.056,(r+.034)*sin(a)],.059,1.34,5)
   rod(g,0xffdf73,[(r+.034)*cos(a),y+.056,(r+.034)*sin(a)],[(r+.05)*cos(a),y+.081,(r+.05)*sin(a)],.079,.08,5)
  }
  rod(g,0x7a3a1c,[0,.13,0],[.045,.34,0],.043)
  rock(g,0x94da34,.11,.25,0,.16,.064,.078).rotation.z=.44
 })
 for(let v=0;v<3;v++)for(let i=0;i<8;i++)make('o'+i+'_'+v,g=>{
  const wood=[0x763921,0x573429,0x905834][v],edge=0xf8b356,deep=0x4a2930
  function log(x,y,z,dx,dy,dz,r){
   const a=[x,y,z],b=[dx,dy,dz]
   rod(g,wood,a,b,r,.96,14)
   for(let k=0;k<12;k++){
    const t=k*PI/6,u=cos(t)*r*.96,v=sin(t)*r*.96
    rod(g,k%3?0x522924:0xa95628,[x+(dz-z)*v*.18,y+u,z+(dx-x)*v*.169],[dx+(dz-z)*v*.17,dy+u*.96,dz+(dx-x)*v*.162],.03,.5,4)
   }
   for(const [u,v] of [[a,b],[b,a]])for(const [k,c] of [[1,deep],[.83,edge],[.55,0xc97531],[.4,edge],[.2,wood]]){
    const w=u.map((n,j)=>n+(n-v[j])*.014*(1.2-k))
    rod(g,c,u,w,r*k,1,10)
   }
  }
  function leaves(x,y,z,k){
   for(let j=0;j<10;j++){
    const a=j*2.4
    rock(g,[0x185744,0x24713d,0x529535,0x87ba37,0xb8d549][j>>1],x+cos(a)*k*.46,y+(j-4)*.103*k,z+sin(a)*k*.44,k*(.54+.15*cos(j)),k*.41,k*.5).rotation.z=sin(a)*.44
   }
  }
  function roots(x,y,z){
   rock(g,0x48312a,x,y,z,.46,.68,.68)
   for(let j=0;j<10;j++){
    const a=j*2.4,u=cos(a),v=sin(a),b=[x+.23*sin(j),y+.62*u,z+.63*v]
    rod(g,wood,[x,y,z],b,.165,.45,6)
    rod(g,deep,b,[x+.31*cos(j),y+1.13*u,z+v],.079,.09,5)
   }
  }
  if(i<2){

   const h=i?1.38:.39
   if(v===0)log(-3.17,h+.07,-.13,3.18,h-.04,.1,.39)
   if(v===1){
    log(-3.16,h-.11,.14,3.12,h-.08,-.02,.275)
    log(-3.18,h+.23,-.17,3.09,h+.01,.23,.197)
    if(i)for(let q=-2;q<=2;q++)rod(g,deep,[q*1.12,h+.18,0],[q*1.12+.37,h+.96,.11],.081,.19)
   }
   if(v===2){
    log(-3.25,h-.06,.1,.26,h+.08,0,.343)
    log(.15,h+.08,0,3.14,h-.07,-.06,.362)
    for(let j=0;j<6;j++)rock(g,0xe89949,1.87+.1*sin(j*4),h+.31-.08*j,.32,.135,.044,.138)
   }
   if(!i)roots(v===1?2.95:-2.95,.49,0)
   for(const side of [-1,1]){
    rod(g,wood,[side*2.62,h,0],[side*3.21,h+.72,.14],.148,.52)
    leaves(side*3.24,h+.74,.15,.58)
   }
   for(let j=-3;j<=3;j++){
    const x=j*.78+.16*sin(j*4+v*3)
    if(v===1&&j%2===0)continue
    rock(g,j%2?0x779433:0x92b742,x,h+.325,.04,.48,.128,.27)
    if(Math.abs(j)===3)rod(g,deep,[x,h,0],[x+.22,h+.65,-.18],.126,.45)
    for(let k=0;k<3;k++){
     rock(g,k%2?0x4f8138:0x98ac38,x+.18*k-.14,h+.295+.03*sin(j),.235+.033*k,.134,.083,.087)
     if(j%2===0)rod(g,0x588039,[x,h+.36,.16],[x+.15*cos(k*2),h+.55+.06*k,.22],.039,.01,4)
    }
   }
   if(i)for(const d of [-1,1]){
    rod(g,deep,[d*3.35,-.4,0],[d*2.69,3.66,0],.39,.7)
    for(let j=0;j<4;j++)leaves(d*(2.7-j*.59),2.62+.25*sin(j*4+d)+.21*v*cos(j),.12,.88)
   }
  }
  if(i===2){
   for(let j=0;j<25+v*4;j++){
    const k=j<4?.59+.24*sin(4*j+v*2):.12+.21*(.5+.5*cos(j*8)),x=j<4?j*.87-1.34:1.68*sin(j*4.1),z=j<4?.13*sin(j*4):.65*cos(j*2.4+v)
    rock(g,[0x474351,0x686578,0x867967,0x635d60][(j+v)%4],x,k*.53,z,k,k*(1.03+.34*cos(j*5))*(v===1?1.45:v===2?.68:1),k*.88).rotation.z=.52*sin(j*3.8)
    if(v!==1&&j%3===1)rock(g,0x7f983c,x,k*1.24,z,k*.73,k*.26,k*.64)
   }
  }
  if(i===3){
   roots(1.41,.73,0)
   log(-1.66,.54,.12,1.55,.33,-.09,.46)
   if(v===0)log(-1.46,.89,-.22,1.58,1.31,.19,.28)
   if(v===1){
    log(-1.58,.23,.24,1.54,1.91,-.19,.26)
    log(-1.35,1.34,-.21,1.56,.5,.11,.18)
   }
   if(v===2)for(let j=0;j<4;j++){
    const x=-1.2+j*.81
    rod(g,wood,[x,.17,-.16],[x+.21,.79+j*.32,0],.26,.65)
    leaves(x+.21,.82+j*.32,0,.44)
   }
   for(let j=0;j<(v===2?2:7);j++){
    const x=j*.42-1.33
    rod(g,wood,[x,.95,0],[x-.21,1.24+.27*cos(j),-.1],.092,.31,6)
    leaves(x,1.28+.28*cos(j),-.09,.42)
   }
  }
  if(i===4){
   box(g,0x272433,0,-3.61,0,6,7.14,.09)
   for(let j=-5;j<=5;j++){
    if(v===1){
     const len=1.4+.78*cos(j*5)
     rod(g,0x477036,[j*.55,0,.12],[j*.55+.17,-len,.38],.046,.38,5)
     leaves(j*.55+.17,-len,.38,.26)
    }
    if(v===2)rock(g,0x686672,j*.55,-.69+.16*sin(j*7),.29,.42,.59,.49)
    for(let k=0;k<5;k++){
     rock(g,[0x91603e,0x71503e,0x564139,0x433537,0x302736][k],j*.55,-.46-1.35*k,.084*sin(v*j*4),.45+.09*sin(j),k?1.04:.46,.24+.16*cos(j*4+k))
    }
    rod(g,wood,[j*.55,-.1,.19],[j*.55+.12,-.8-.33*sin(j*4),.29],.058,.1,5)
   }
  }
  if(i===5){
   for(const d of [-1,1])for(let k=0;k<5;k++){
    const x=d*(1.56+k*.39),z=.33*sin(k*4),h=1.7+.34*k+.19*cos(k)+(v===1?.94:v===2?d*.48:0)
    rod(g,deep,[x,0,z],[x-.19*d,h,z],.1,.23)
    if(v===1)for(let a=0;a<4;a++)rod(g,0x808135,[x+.12*a,0,z],[x+.1*a,2.72+.26*cos(k+a),z-.11],.034,.59,5)
    if(v===2)for(let j=0;j<6;j++)rock(g,j%2?0xff863f:0xffc736,x+.21*sin(j),h*.55+.4*cos(j),z+.61,.078,.081,.073)
    for(let j=0;j<3;j++)leaves(x+.12*d*cos(j),h*(.19+j*.33),z,.72+.16*sin(j+k))
   }
  }
  if(i>=6){
   const wet=i===7,w=wet?2.83:1.82,d=wet?.98:1.25
   for(let j=0;j<3;j++){
    const pts=[]
    for(let k=0;k<36;k++){
     const a=k*PI/18,r=1+.08*sin(a*5+v)+.052*cos(a*9)+[0,.15*sin(a*3),-.17*cos(a*4)][v]-j*.072
     pts.push(new T.Vector2(w*r*cos(a),d*r*sin(a)))
    }
    const surface=new T.Mesh(new T.ShapeGeometry(new T.Shape(pts)),new T.MeshBasicMaterial({color:(wet?[0x79593f,0x6db6ba,0x3195ac]:[0x946037,0x633920,0x48291e])[j]}))
    surface.rotation.x=-PI/2;surface.position.y=.034+j*.006;g.add(surface)
   }
   if(v===1)for(let k=-1;k<=1;k++){
    const x=k*w*.52
    rock(g,wet?0x637373:0x60372a,x,.065,.18*cos(k*6),.22,.112,.18)
    rock(g,wet?0xabb299:0x925431,x,.135,.18*cos(k*6),.16,.052,.15)
   }
   if(v===2)for(let j=0;j<8;j++){
    const x=.84*w*cos(j*2.4),z=.66*d*sin(j*2.4)
    if(wet)rock(g,0x84bd42,x,.074,z,.16,.021,.129)
    else rod(g,wood,[x-.18,.08,z-.12],[x+.25,.082,z+.11],.041,.71)
   }
   for(let j=0;j<22;j++){
    const a=j*2.4+v,x=cos(a)*w,z=sin(a)*d
    rock(g,j%2?0x715038:0x9e7245,x,.041,z,.115,.072,.102)
    if(j%4===0)for(let k=0;k<2;k++){
     const ripple=new T.Mesh(new T.RingGeometry(.19+k*.1,.207+k*.1,22,1,j,4.4),new T.MeshBasicMaterial({color:wet?0xc1fff4:0xb77441}))
     ripple.rotation.x=-PI/2;ripple.position.set(x*.61,.057,z*.61);ripple.scale.y=.56;g.add(ripple)
    }
    if(!wet)rock(g,0x894925,x*.61,.048,z*.61,.076,.058,.073)
    if(wet&&j%2)rod(g,0xa8efed,[x*.75-.13,.054,z*.54],[x*.75+.13,.054,z*.54],.014,1,4)
   }
  }
 })
 buildForest(make)
 return lib
}
