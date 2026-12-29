import * as T from './lib/three.module.min.js'
export {T}
export const scene=new T.Scene(),vec=(...p)=>new T.Vector3(...p),{sin,cos,PI,max,min,abs}=Math,clamp=(x,a,b)=>max(a,min(b,x))
let seed=12457
export function rand(){seed=seed*16807%2147483647;return seed/2147483647}
export const pick=a=>a[Math.floor(rand()*a.length)]
export function group(parent,x=0,y=0,z=0){let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
const cube=new T.BoxGeometry(),round=new T.DodecahedronGeometry(1),smooth=new T.SphereGeometry(1,12,8),needles=new T.ConeGeometry(1,1,6),mats=new Map()
const ink=new T.MeshBasicMaterial({color:0x362737,side:T.BackSide})
export function mesh(p,geo,c,x,y,z,sx=1,sy=1,sz=1){
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}))
 let o=new T.Mesh(geo,mats.get(c));p.add(o);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o
}
export const box=(p,c,...a)=>mesh(p,cube,c,...a),orb=(p,c,...a)=>mesh(p,smooth,c,...a),rock=(p,c,...a)=>mesh(p,round,c,...a),cone=(p,c,...a)=>mesh(p,needles,c,...a)
const rods=new Map()
export function rod(p,c,a,b,r,t=1,n=8){
 const d=vec(...b).sub(vec(...a)),mid=vec(...a).addScaledVector(d,.5),id=t+':'+n
 if(!rods.has(id))rods.set(id,new T.CylinderGeometry(t,1,1,n))
 const o=mesh(p,rods.get(id),c,...mid.toArray(),r,d.length(),r)
 o.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize());return o
}
// 合併同一剛體的色塊，靜態景物預先計算受光面。
const vertex=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),lit=new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),sun=vec(-.5,.88,.45).normalize()
export function batch(p,line=0){
 const pos=[],rgb=[],border=[],v=vec(),u=vec(),n=vec(),normal=new T.Matrix3()
 for(const o of [...p.children]){
 if(!o.isMesh||o.userData.keep)continue
 o.updateMatrix();normal.getNormalMatrix(o.matrix)
 const g=o.geometry,idx=g.index,{position:A,normal:B}=g.attributes,col=o.material.color
 for(let i=0;i<(idx?idx.count:A.count);i++){
 const k=idx?idx.getX(i):i
 v.fromBufferAttribute(A,k).applyMatrix4(o.matrix);pos.push(v.x,v.y,v.z)
 n.fromBufferAttribute(B,k).applyMatrix3(normal).normalize()
 const f=line?.91+.16*n.y:.64+.59*max(0,n.dot(sun))+.12*n.y
 rgb.push(col.r*f,col.g*f,col.b*f)
 if(line&&Math.max(o.scale.x,o.scale.y,o.scale.z)>.055){u.copy(v).sub(o.position).normalize().multiplyScalar(line).add(v);border.push(u.x,u.y,u.z)}
 }
 p.remove(o)
 }
 if(!pos.length)return
 function add(a,m,colors){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
 if(colors){geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));if(line)geo.computeVertexNormals()}
 const o=new T.Mesh(geo,m);o.userData.keep=true;p.add(o)
 }
 add(pos,line?lit:vertex,true);if(border.length)add(border,ink,false)
}
export function shadow(p,w,d){
 let o=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({transparent:true,opacity:.32,color:0x392d2a,depthWrite:false}))
 p.add(o);o.rotation.x=-PI/2;o.scale.set(w,d,1);o.position.y=.025;o.userData.keep=true;return o
}
// 以不同截面塑造衣褶、背包及帽冠，維持關節位置與碰撞尺寸。
const detailBall=new T.SphereGeometry(1,8,5)
function form(p,color,rings,n=12,power=1){
 const verts=[],idx=[]
 const round=v=>Math.sign(v)*Math.pow(Math.abs(v),power)
 rings.forEach(([y,w,d,z=0,x=0],i)=>{
  for(let j=0;j<n;j++){
   const a=2*PI*j/n,k=i*n+j,l=i*n+(j+1)%n
   verts.push(x+w*round(sin(a)),y,z+d*round(cos(a)))
   if(i)idx.push(k-n,l-n,k,k,l-n,l)
  }
 })
 const end=(rings.length-1)*n
 for(let j=1;j<n-1;j++)idx.push(0,j+1,j,end,end+j,end+j+1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals()
 return mesh(p,geo,color,0,0,0)
}
export function hiker(male=false){
 const root=group(scene),body=group(root,0,.88),top=group(body),pack=group(top),hat=group(top,0,.843),hair=group(hat),legs=[],arms=[]
 const orb=(p,c,...args)=>mesh(p,detailBall,c,...args)
 const navy=0x2b3f59,boot=0x794320,dark=0x392829,skin=0xf5b47e,gold=male?0x2196db:0xffa018,teal=male?0xbb4721:0x145963

 const seam=male?0x175693:0xce5912
 form(top,gold,[[.015,.178,.135],[.06,.2,.153],[.106,.18,.138],[.16,.193,.156],[.205,.183,.144],[.33,.202,.178],[.46,.224,.172],[.52,.218,.151],[.565,.129,.123]],16,.84)
 form(top,seam,[[.475,.206,.134,.02],[.529,.224,.162,.033],[.565,.183,.153,.042],[.61,.15,.124,.055]],14)
 rod(top,skin,[0,.5,0],[0,.68,0],.077)
 form(top,skin,[[.598,.049,.051,-.074],[.616,.1,.099,-.049],[.665,.142,.14,-.031],[.736,.163,.161,-.026],[.816,.16,.157,-.019],[.883,.118,.117]],20)
 orb(top,dark,0,.806,.045,.18,.175,.167)
 for(let side of [-1,1]){
 orb(top,skin,side*.135,.727,0,.032,.048,.028)
 orb(top,0x332124,side*.063,.739,-.174,.016,.022,.011)
 orb(top,0xfffcdf,side*.063-.004,.749,-.184,.005,.006,.004)
 orb(top,0xee9360,side*.093,.699,-.144,.022,.009,.007)
 rod(top,dark,[side*.036,.775,-.181],[side*.088,.779,-.155],.006)
 orb(top,dark,side*.149,.782,-.048,.036,.091,.066)
 for(let i=0;i<3;i++)orb(top,0x482b23,side*(.036+i*.039),.816+i*.005,-.156+.017*i,.044,.031,.026).rotation.z=side*.47
 
 rod(top,teal,[side*.123,.52,.1],[side*.152,.55,-.067],.033)
 rod(top,teal,[side*.152,.55,-.067],[side*.139,.42,-.181],.034)
 rod(top,teal,[side*.139,.42,-.181],[side*.136,.13,-.143],.029)
 box(top,0xf3bb60,side*.14,.337,-.206,.052,.037,.017)
 box(top,0x343641,side*.119,.39,-.21,.074,.046,.03)
 rod(top,0x362a2b,[side*.163,.183,-.122],[side*.093,.094,-.17],.009)
 orb(hair,dark,side*.106,-.05,.074,.051,.075,.074)
 orb(hair,dark,side*.086,-.027,-.111,.061,.031,.045)
 cone(hat,0xffebab,side*.034,.094,-.18,.046,.054,.017)
 
 }
 orb(top,skin,0,.703,-.184,.012,.012,.013)
 for(const d of [-1,1])rod(top,0x9c4437,[0,.659,-.17],[d*.031,.67,-.168],.004)
 rod(top,0xffc86d,[0,.044,-.154],[0,.52,-.181],.012)
 rod(top,0x303944,[-.14,.39,-.21],[.14,.39,-.21],.016)
 box(top,0xf9c359,0,.39,-.234,.054,.043,.014)
 box(top,0x25464a,0,.39,-.245,.034,.024,.009)
 rod(top,male?0x2282ae:0xffae19,[0,.51,0],[0,.569,0],.157,1.04)
 rod(top,0x2c3842,[0,.055,0],[0,.093,0],.186)
 box(top,0xffbe65,0,.073,-.193,.067,.041,.021)
 const trim=male?0x12394c:0xa2380e
 form(hat,male?0x08798c:0xf37116,[[.001,.187,.191],[.06,.183,.185],[.139,male?.138:.164,male?.139:.162],[.165,.122,.122],[.17,.061,.067]],20)
 form(hat,trim,[[.012,.19,.19],[.039,.187,.189]],20)
 if(!male){
  form(hat,0xfd8417,[[-.056,.267,.266],[-.036,.261,.259],[.012,.19,.194],[.024,.182,.181]],28)
  form(hat,0xffb13a,[[-.06,.268,.267],[-.048,.268,.267]],28)
 }else orb(hat,0x179aa5,0,.172,0,.024,.014,.024)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  rod(hat,male?0x13657c:0xe56913,[.183*cos(a),.047,.183*sin(a)],[.147*cos(a),.151,.147*sin(a)],.003)
  orb(hat,trim,.161*cos(a),.1,.161*sin(a),.006,.006,.006)
 }
 for(const s of [-1,1]){
  orb(top,gold,s*.123,.531,.092,.118,.081,.111)
  orb(top,teal,s*.164,.515,-.057,.041,.056,.088)
  rod(top,0x475064,[s*.137,.318,-.19],[s*.137,.23,-.167],.018)
  box(top,0x202c38,s*.135,.258,-.187,.044,.021,.014)
  rod(top,gold,[s*.179,.041,-.022],[s*.194,.28,-.034],.033,1.06)
 }
 rod(top,gold,[0,.008,0],[0,.046,0],.189,1.04,16)
 orb(body,navy,0,-.008,0,.202,.104,.143)
 batch(body,.004)
 for(let side of [-1,1])cone(hat,0xffefb5,side*.026,.106,.18,.04,.048,.01)
 for(const d of [-1,1]){
  if(!male)orb(top,0x41271f,d*.123,.735,.099,.067,.095,.083).rotation.z=d*.22
  if(!male)orb(top,0x552e22,d*.15,.711,-.073,.025,.096,.035).rotation.z=d*.09
 }
 form(hair,0x43271e,[[-.31,.024,.021,.326,.04],[-.269,.061,.043,.278,.027],[-.212,.077,.065,.246],[-.148,.045,.036,.211],[-.11,.068,.059,.156]],10)
 rod(hair,0xf6aa37,[0,-.168,.219],[0,-.142,.204],.056)
 orb(hair,0x633924,.041,-.218,.266,.031,.079,.041).rotation.x=-.51
 form(pack,teal,[[.079,.144,.087,.221],[.154,.196,.113,.223],[.322,.204,.128,.221],[.478,.193,.116,.218],[.548,.146,.087,.205]],12,.59)
 const panel=male?0xe56221:0x197986
 form(pack,panel,[[.394,.176,.104,.256],[.429,.205,.127,.249],[.514,.197,.117,.244],[.552,.146,.089,.23]],12,.65)
 form(pack,panel,[[.207,.089,.041,.331],[.235,.122,.05,.327],[.347,.113,.05,.329],[.371,.084,.034,.335]],12,.57)
 for(const d of [-1,1]){
  rod(pack,0xffe399,[0,.489,.374],[d*.05,.445,.375],.008)
  rod(pack,0x243439,[d*.179,.191,.301],[d*.183,.348,.302],.015)
 }
 box(pack,0x192f37,0,.348,.38,.178,.012,.008)
 box(pack,0xffbc54,-.069,.333,.38,.011,.032,.009)
 box(pack,boot,0,.286,.384,.054,.054,.011).rotation.z=PI/4
 for(const d of [-1,1])box(pack,0xffcb79,d*.009,.286,.391,.006,.023,.005)
 for(const d of [-1,1]){
  rod(pack,0x263234,[d*.18,.157,.299],[d*.18,.374,.3],.012)
  rod(pack,0xc67d39,[d*.223,.134,.293],[d*.226,.134,.293],.059)
  rod(pack,0xffd08c,[d*.226,.134,.293],[d*.228,.134,.293],.043)
  rod(pack,0x134150,[d*.19,.333,.22],[d*.19,.367,.22],.034)
  rod(pack,0xb1edee,[d*.19,.29,.22],[d*.19,.304,.22],.046)
 }
 box(pack,male?0xff9332:0x268080,0,.389,.304,.315,.029,.051)
 rod(pack,0xeeba79,[-.222,.134,.293],[.222,.134,.293],.072,1,12)
 for(const s of [-1,1]){
 box(pack,boot,s*.131,.35,.358,.026,.32,.016)
 box(pack,0xffc76a,s*.131,.415,.372,.045,.055,.014)
 box(pack,dark,s*.131,.415,.381,.028,.033,.009)
 rod(pack,dark,[s*.091,.134,.293],[s*.126,.134,.293],.074,1,16)
 rod(pack,0xffc568,[s*.1,.134,.293],[s*.116,.134,.293],.076,1,16)
 let leg=group(body,s*.115,0),shin=group(leg,0,-.406),arm=group(top,s*.235,.48),hand=group(arm,0,-.312)
 legs.push([leg,shin]);arms.push([arm,hand])
 form(leg,navy,[[-.406,.081,.084],[-.359,.094,.103],[-.322,.089,.095],[-.283,.099,.102],[-.126,.11,.121],[-.049,.112,.115],[.01,.086,.093]],10,.83)
 box(leg,0x435970,s*.074,-.23,.012,.056,.138,.14)
 orb(shin,navy,0,0,0,.086,.09,.087)
 form(shin,navy,[[-.32,.066,.066],[-.23,.074,.079],[-.174,.083,.092,.011],[-.125,.093,.094,.013],[-.079,.082,.08],[0,.087,.087]],10)
 rod(shin,boot,[0,-.38,0],[0,-.263,0],.082)
 orb(shin,boot,0,-.383,-.051,.092,.081,.152)
 orb(shin,0x51332b,0,-.405,-.129,.087,.051,.087)
 rod(shin,0x512f23,[0,-.308,0],[0,-.264,0],.089,1.04,12)
 rod(shin,0xe89836,[0,-.293,0],[0,-.283,0],.093)
 rod(shin,dark,[0,-.46,-.053],[0,-.424,-.053],.094,1,14).scale.z=.164
 for(let j=0;j<3;j++){
  rod(shin,0xffc761,[-.055,-.32-.012*j,-.077-.024*j],[.055,-.32-.012*j,-.077-.024*j],.009)
  box(shin,0x201e22,0,-.46,.047-.094*j,.135,.014,.039)
 }
 rod(shin,0x425873,[0,-.24,0],[0,-.193,0],.074,1.09)
 box(leg,0x263949,s*.101,-.19,.012,.018,.049,.15)
 box(leg,0xbca575,s*.111,-.193,.012,.009,.016,.018)
 orb(leg,0x273849,0,-.378,-.048,.078,.087,.058)
 orb(arm,gold,0,0,0,.084,.093,.089)
 form(arm,gold,[[-.315,.066,.067,0,s*.045],[-.253,.082,.08,0,s*.041],[-.198,.077,.08,0,s*.032],[-.18,.083,.085,0,s*.028],[-.064,.093,.093,0,s*.007],[0,.082,.087]],10)
 form(hand,gold,[[-.211,.057,.055,0,s*.055],[-.179,.075,.074,0,s*.052],[-.151,.068,.066,0,s*.051],[-.123,.076,.074,0,s*.049],[0,.071,.071,0,s*.045]],10)
 orb(hand,0x54322a,s*.056,-.267,0,.054,.071,.054)
 orb(hand,skin,s*.056,-.302,0,.049,.045,.051)
 orb(hand,boot,s*.026,-.263,-.036,.024,.045,.025)
 orb(arm,gold,s*.045,-.306,0,.072,.073,.072)
 rod(hand,teal,[s*.055,-.229,0],[s*.055,-.187,0],.064)
 rod(arm,male?0x164996:0xe56419,[s*.02,-.167,0],[s*.015,-.134,0],.082)
 orb(arm,teal,s*.091,-.097,0,.014,.046,.044)
 cone(arm,0xffd679,s*.105,-.093,0,.01,.043,.025)
 box(shin,0xc9823d,0,-.36,.077,.061,.09,.016)
 box(shin,0xffc363,0,-.367,.087,.048,.012,.008)
 for(let j=0;j<4;j++)for(const d of [-1,1])box(shin,0x794a31,d*.045,-.469,.057-j*.064,.058,.012,.025).rotation.y=.39*d
 if(s===-1)box(hand,0x212636,s*.055,-.205,.061,.068,.054,.02)
 for(const part of [leg,shin,arm,hand])batch(part,.004)
 }

 for(const d of [-1,1]){
  box(pack,0xffc968,d*.13,.399,.338,.038,.044,.024)
  rod(pack,0x12415b,[d*.19,.14,.22],[d*.19,.27,.22],.055)
  rod(pack,0x76c8ca,[d*.19,.27,.22],[d*.19,.34,.22],.044)
 }
 if(male)orb(hat,0x158595,0,.014,-.173,.175,.019,.131)
 for(const part of [hat,hair,top,pack])batch(part,.0035)
 hair.visible=!male;top.scale.x=male?1.11:1
 return {root,top,body,hair,legs,arms,pack}
}
