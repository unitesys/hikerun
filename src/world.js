import {bank,sag,ravines} from './canyon.js'
import {pursuit} from './chase.js'
import {T,scene,vec,hiker,shadow,clamp,sin,cos,PI} from './model.js'
import {drawSwing} from './swing.js'
import {drawWildlife} from './wildlife.js'
import {models} from './art.js'
import {palette,special} from './biomes.js'
import {hash,speed,isGap,isRope} from './run.js'
const lib=models(),dummy=new T.Object3D(),c=new T.Color()
const terrain=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const lamp={value:0},center={value:0}
terrain.onBeforeCompile=s=>{
 s.uniforms.night=lamp;s.uniforms.origin=center
 s.vertexShader='varying vec2 coord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoord=uv;')
 s.fragmentShader='uniform float night,origin;varying vec2 coord;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 p=coord;
 vec3 tint=diffuse;
 float fleck=sin(p.x*3.7+p.y*2.)+sin(p.x*6.-p.y*3.1)+sin(p.x*8.3+p.y*4.);
 float light=sin(p.y*1.18-p.x*.89)+.66*cos(p.x*2.+p.y*.68)+.21*fleck;
 float path=abs(p.x)+.05*fleck;
 vec3 dirt=mix(vec3(.62,.286,.103),vec3(.89,.508,.198),(1.-smoothstep(1.52,2.93,path)));
 float grit=sin(p.x*44.+fleck)*sin(p.y*52.+p.x*8.);
 dirt*=.94+.061*step(.29,fleck)+.034*grit+.038*sin(p.x*16.+p.y*8.);
 dirt*=1.-.11*smoothstep(1.7,2.92,path);
 diffuseColor.rgb=mix(dirt*tint,diffuseColor.rgb,smoothstep(2.78,3.04,path));
 diffuseColor.rgb*=mix(vec3(.65,.71,.78),vec3(1.18,1.10,.91),smoothstep(-.88,.62,light));
 diffuseColor.rgb+=vec3(.11,.088,.031)*smoothstep(1.32,1.49,light);
 float beam=1.-smoothstep(0.,1.,length(vec2(p.x/4.,(p.y-origin-6.)/14.)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.73,.29),night*beam*.72);
 `)
}
const sizes={brook:24,falls:2,bamboo:30,arch:6,farTree:24,farTrunk:32,tree0:12,tree1:18,tree2:18,trunk:30,fern:30,grass:52,flower:8,stone:16,chip:27,leaf:28}
class Pool{
 constructor(group,capacity){
  this.entries={}
  for(const [id,count] of Object.entries(capacity)){
   const mesh=lib[id],o=new T.InstancedMesh(mesh.geometry,mesh.material,count)
   o.frustumCulled=false;o.count=0;group.add(o);this.entries[id]=o
  }
 }
 clear(){for(const m of Object.values(this.entries))m.count=0}
 add(id,x,y,z,yaw,k=1,h=k,d=k,pitch=0,roll=0){
  const m=this.entries[id]
  if(m.count>=m.instanceMatrix.count)return
  dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,roll,"YXZ");dummy.scale.set(k,h,d);dummy.updateMatrix()
  m.setMatrixAt(m.count++,dummy.matrix)
 }
 flush(){for(const m of Object.values(this.entries)){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}}
}
const columns=[-17,-10,-7,-5,-3.35,-2.96,-2,0,2,2.96,3.35,5,7,10,17]
class Section{
 constructor(){
  this.g=new T.Group();scene.add(this.g);this.pool=new Pool(this.g,sizes)
  const geom=this.geo=new T.BufferGeometry()
  for(const [name,size] of [['position',3],['color',3],['uv',2]])geom.setAttribute(name,new T.BufferAttribute(new Float32Array(13*columns.length*size),size))
  geom.setIndex(new T.BufferAttribute(new Uint16Array(12*6*(columns.length-1)),1))
  const m=new T.Mesh(geom,terrain);m.frustumCulled=false;this.g.add(m)
 }
 fill(run,start,low){
  const path=run.path,origin=this.origin=path.at(start)
  this.start=start;this.pool.clear()
  let j=start*234,rand=()=>hash(++j,run.seed)
  const {position,color,uv}=this.geo.attributes,idx=this.geo.index,n=columns.length
  let cursor=0
  for(let i=0;i<=12;i++){
   const s=start+i,gap=run.objects.some(o=>isGap(o.type)&&s>=o.s&&s<o.s+o.width)
   for(let m=0;m<n;m++){
    const u=columns[m],p=path.at(s,u),k=i*n+m
    position.setXYZ(k,p.x-origin.x,p.y-origin.y+bank(s,u),p.z-origin.z)
    uv.setXY(k,u,s%65536)
    const tone=sin(s*.49+u*.62)+.6*cos(u*1.77-s*.37)
    c.set(Math.abs(u)>9?0x124b41:tone>.82?0x91bb39:tone>-.2?0x62a43d:tone>-.86?0x348447:0x216448)
    color.setXYZ(k,c.r,c.g,c.b)
    if(i===12||m===n-1||gap)continue
    idx.array.set([k,k+1,k+n,k+1,k+n+1,k+n],cursor);cursor+=6
   }
  }
  for(const a of [position,color,uv,idx])a.needsUpdate=true
  this.geo.setDrawRange(0,cursor)
  const plant=(name,v,u,size,h=size,rot=rand()*6.28)=>{
   const margin=/tree|trunk|bamboo|arch|falls/i.test(name)?6:.6
   if(run.objects.some(o=>isGap(o.type)&&v>o.s-margin&&v<o.s+o.width+margin))return
   const p=path.at(v,u)
   this.pool.add(name,p.x-origin.x,p.y-origin.y+bank(v,u),p.z-origin.z,rot,size,h,size)
  }
  for(const d of [-1,1]){
   for(let i=0;i<(low?10:15);i++){
    const v=start+rand()*12,u=d*(3.72+rand()*8.6),k=.73+rand()*.66
    const zone=run.zone(v+rand()*72-36)
    if(zone===4)plant('bamboo',v,u,1.05)
    else if(zone===1&&Math.abs(u)>4.5)plant(Math.abs(u)>6.4?'farTrunk':'trunk',v,u,1.92,1.18)
    else plant(Math.abs(u)>6.6?'farTrunk':'trunk',v,u,k,k*(.85+rand()*.34))
   }
   for(let i=0;i<(low?6:10);i++){
    const v=start+rand()*12,u=d*(4.35+rand()*7.9),k=1.16+rand()*1.22
    plant(Math.abs(u)>7?'farTree':'tree'+(i%3),v,u,k,k*(.82+rand()*.48))
   }
   for(const [name,count,r] of [['stone',8,1.5],['grass',26,1.22],['fern',15,1.55],['flower',4,.99]])
    for(let i=0;i<(low?count*.62:count);i++)plant(name,start+rand()*12,d*(3.1+rand()**1.65*3.2),.35+rand()*r)
   for(let i=0;i<13;i++){
    const v=start+rand()*12,u=d*(1.63+rand()*1.48)
    if(!run.objects.some(o=>isGap(o.type)&&v>=o.s&&v<=o.s+o.width))plant(i%2?'leaf':'chip',v,u,.42+rand()*.84)
   }
  }
  for(const side of [-1,1]){
   for(let i=0;i<(low?1:2);i++){
    const v=start+i*6+1.5+rand()*3,u=side*(3.43+rand()*.46)
    plant('arch',v,u,.9+rand()*.22,.96+rand()*.19,(side>0?PI:0)-path.at(v).a+.47*(rand()-.5))
   }
  }
  if(run.zone(start+6)===3){
   for(let i=0;i<12;i++)plant('brook',start+i,3.63,1.1,1,-path.at(start+i).a)
   if(start%36===0)plant('falls',start+6,4.61,1,1,-path.at(start+6).a-PI/2)
  }
  this.pool.flush()
 }
}
const parts=Array.from({length:8},()=>new Section()),things=new Pool(scene,{pine:42,plank:48,beam:96,treefall:6,boulder:6,roots:8,vine:6,mud:45,hollow:6,...Object.fromEntries(Array.from({length:24},(_,i)=>['o'+Math.floor(i/3)+'_'+i%3,8]).filter(([id])=>!id.startsWith("o4_")))})
const camera=new T.PerspectiveCamera(51,16/9,.06,76)
scene.background=new T.Color(0xb6dfba);scene.fog=new T.FogExp2(0xa1cfaf,.035)
scene.add(new T.HemisphereLight(0xfff6d6,0x92b1cc,1.73))
const sun=new T.DirectionalLight(0xffe1a0,2.12);sun.position.set(-4,7,5);scene.add(sun)
// 林間浮塵使用單一批次，沿步道外側產生近景視差。
const dustGeo=new T.BufferGeometry(),motes=new T.BufferAttribute(new Float32Array(84*3),3)
dustGeo.setAttribute('position',motes)
const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffed97,size:.035,transparent:true,opacity:.64,depthWrite:false}))
dust.frustumCulled=false;scene.add(dust)
// 共用一組三角翼，近景蝴蝶、竹葉與警戒驚鳥在林道兩側活動。
const wingGeo=new T.BufferGeometry()
wingGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,.3,-.46,.77,.2,.52,0,0,0,.77,.2,.52,.25,.07,.57],3))
const wings=new T.InstancedMesh(wingGeo,new T.MeshBasicMaterial({side:T.DoubleSide}),24)
wings.frustumCulled=false;scene.add(wings)
function flutter(r,base,s,t,fx){
 const zone=r.zone(s)
 const alarmTime=r.chase?r.time-r.chase.at:10,birds=alarmTime<2.8
 wings.visible=fx&&(birds||zone===0||zone===4||zone===5)
 if(!wings.visible)return
 const leaf=!birds&&zone!==0
 wings.count=birds?12:24
 for(let j=0;j<wings.count;j++){
  const i=j>>1,d=i%2?1:-1,a=j%2?1:-1
  const v=birds?s+7+2*i:Math.floor((s-i*2.6)/31.2+1)*31.2+i*2.6
  const q=r.path.at(v,d*(2.33+.47*sin(t+i*2)+(birds?alarmTime*.74:0)))
  const height=birds?1.55+alarmTime*1.66:leaf?3.8-((t*.9+i*.9)%3.7):.96+.29*sin(i+t*2)
  dummy.position.set(q.x-base.x,q.y-base.y+height,q.z-base.z)
  dummy.rotation.set(leaf?t+i:0,-q.a+i*.4,a*.95*sin(i+t*(birds?15:leaf?3:24)))
  const size=birds?.35:leaf?.092:.086
  dummy.scale.set(size*a,size,size);dummy.updateMatrix()
  wings.setMatrixAt(j,dummy.matrix)
  wings.setColorAt(j,c.set(birds?0x17343a:leaf?zone===5?0xf69835:0xc2cf50:i%3?0xffdb47:0x6adfed))
 }
 wings.instanceMatrix.needsUpdate=wings.instanceColor.needsUpdate=true
}
const heroes=[hiker(false),hiker(true)],shade=shadow(scene,.44,.31)
export function pose(h,t,f,lean,slide,fall,active,land,slope,long=false,lead=1){
 const wave=sin(t),jump=sin(f*PI),air=Math.min(1,jump*3),ground=(1-air)*(1-slide),run=active?ground:0
 const uphill=Math.max(0,slope),downhill=Math.max(0,-slope)
 const lift=.038-(.047+.026*uphill)*cos(2*t-.4)
 const tuck=long?Math.sin(PI*f)**1.5:jump
 const stretch=long?Math.max(0,(f-.58)/.42):0
 h.body.position.y=.891+(active?lift*ground:.009*wave)-.603*slide-.58*fall-.085*land
 h.body.rotation.x=slide*1.16-fall*1.25-.21*slope*run-(long?.14:.04)*tuck
 h.top.rotation.set(active?-.22-(long?.18:.09)*tuck-.19*land-.42*slope*ground:-.04,wave*(active?.14*ground:.035),-lean*.27+.03*wave*run)
 h.body.rotation.z=active?-.06*lean+.033*wave*run:.038
 h.hair.rotation.x=active?.19+.13*sin(2*t-.8)*ground+.27*jump:.06*wave
 h.pack.rotation.x=.038*sin(2*t-.55)*ground-.11*land+.14*tuck
 h.pack.position.y=.013*sin(2*t-.55)*ground
 h.legs.forEach(([hip,knee],i)=>{
  const d=i?1:-1,w=d*wave,reach=d*cos(t)
  const [arm,elbow]=h.arms[i]
  const flex=Math.max(0,reach+.17)
  const front=d===lead
  // 小跳保持跨步，前膝上提、後腿折回。大跳展臂收雙膝，落地前伸出前腳。
  const thigh=long?.23+(front?1.27:.97)*tuck+(front?.71:.12)*stretch:front?.39+.95*jump:-.22-.31*jump
  const shin=long?-.27-(front?1.38:1.62)*tuck+.17*stretch:front?-.42-.65*jump:-.28-.99*jump
  const reachArm=long?-.24+.41*Math.cos(f*PI):front?-.45-.75*jump:.19+.84*jump
  hip.rotation.x=(active?.22+.78*w+.28*reach+.33*land+.68*uphill+.25*downhill:.085*d)*ground+thigh*air*(1-slide)+slide*(.46+.24*d)
  knee.rotation.x=(active?-.18-(1.09+.31*uphill)*flex*flex-.55*land-.35*downhill:-.06)*ground+shin*air*(1-slide)-slide*(.35-.25*d)
  // 抓繩會旋轉整個肩關節，每幀先清除側轉再套用當前姿勢。
  arm.rotation.y=0
  arm.rotation.x=(active?-.47-w*.83:-.13)*ground+reachArm*air*(1-slide)-slide*1.65
  arm.rotation.z=d*(active?.09+(long?1.25:.29)*jump+.71*fall+.21*slide+.28*downhill*ground:.012)
  elbow.rotation.x=active?1.14+.19*reach*ground-.66*slide-(long?.98:.29)*jump:.31
 })
}
let current,quality
export function draw(renderer,run,male,menu,fall,clock,low,alpha,fx=true,reduce=false){
 if(current!==run||quality!==low){
  for(const part of parts)part.start=null
  current=run;quality=low
 }
 sun.position.z=menu?6:5
 const s=run.s+alpha*run.velocity,path=run.path,k=Math.floor(s/12),p=path.at(s,run.x),base=path.at(s)
 for(let i=k-1;i<=k+6;i++){
  const part=parts[(i+8)%8]
  part.g.visible=i<=k+(low||!fx?3:4)
  if(!part.g.visible)continue
  if(part.start!==i*12)part.fill(run,i*12,low)
  const toStart=part.start-s
  for(const name of ['fern','flower','chip','grass','leaf']){
   const mesh=part.pool.entries[name]
   mesh.visible=mesh.count>0&&toStart<(low?14:23)&&toStart>-18
  }
  for(const name of ['trunk','tree0','tree1','tree2','bamboo','arch','stone']){
   const m=part.pool.entries[name]
   m.visible=m.count>0&&toStart<(low||!fx?25:34)&&toStart>-15
  }
  const a=part.origin
  part.g.position.set(a.x-base.x,a.y-base.y,a.z-base.z)
 }
 ravines(run,s,base,low)
 const bridge=run.objects.find(o=>o.type===20&&s>=o.s&&s<o.s+o.width),deck=bridge?sag(bridge,s):0
 things.clear()
 function place(id,v,u,h,w=1,rot=0){
  const q=path.at(v,u)
  things.add(id,q.x-base.x,q.y-base.y+h,q.z-base.z,-q.a+rot,w,1,1,id.startsWith("o6")||id.startsWith("o7")?path.bend(v)[1]:0)
 }
 for(const o of run.objects){
  if(o.s+o.width<s-(isGap(o.type)?10:1.6)||o.s>s+48)continue
  if(o.type===8||o.type===9||o.type===15||o.type===20||o.type===4||isRope(o.type))continue
  if(o.type>=11&&o.type!==19){special(things,base,path,s,o,clock);continue}
  const id='o'+o.type+'_'+o.variant
  place(id,o.s+o.width*.5,(o.left+o.right)/2,0,(o.right-o.left)/(o.type===2?3.87:o.type===3?3.95:o.type===6?3.69:5.58))
 }
 for(const item of run.coins)if(!item.taken&&item.s>s-5&&item.s<s+44)place('pine',item.s,item.x,item.y+.06*sin(clock*3+item.s),1,clock*2)
 things.flush()
 const h=heroes[+male];h.root.visible=true;heroes[+!male].root.visible=false
 const ease=x=>x*x*(3-2*x)
 const lean=clamp((run.lane*1.83-run.fromX)*.54,-1,1)*sin(PI*run.shift)
 const sl=ease(clamp(Math.min(.86-run.slide,run.slide)/.135,0,1))
 const drop=isGap(run.over?.type)
 h.root.position.set(p.x-base.x,run.y+deck-(drop?fall*5:0),p.z-base.z)
 h.root.rotation.y=-p.a-lean*.37+(menu?PI-.16:0)
 shade.position.set(p.x-base.x,.043+deck,p.z-base.z);shade.visible=!drop&&!([4,10,13,19].includes(run.target?.type)&&s>=run.target.s&&s<run.target.s+run.target.width)
 shade.rotation.order='YXZ';shade.rotation.y=-p.a;shade.rotation.x=-PI/2+path.bend(s)[1]
 shade.material.opacity=.33-run.y*.09
 pose(h,menu?clock*2:run.stride,run.air?1-run.air/run.flight:0,lean,sl,fall,!menu,sin(PI*run.land/.17),sin(path.bend(s)[1]),run.flight>1,run.leadLeg)
 if(run.stumble&&!reduce)h.top.rotation.x-=.56*sin(PI*run.stumble/.45)
 drawWildlife(run,s,base,fall)
 drawSwing(h,run,s,base,clock)
 flutter(run,base,s,clock,fx&&!reduce);dust.visible=fx
 const count=low?24:80
 dustGeo.setDrawRange(0,count)
 if(fx){
  for(let i=0;i<count;i++){
   const v=Math.floor((s-6-i*.34)/28.56+1)*28.56+i*.34
   if(i<count*.3&&run.s>0&&!run.swing&&run.y<.4){
    const phase=(clock*2.9+i*.371)%1
    const r=path.at(s-phase*3,run.x+(i%2?1:-1)*(.12+.58*phase))
    motes.setXYZ(i,r.x-base.x,r.y-base.y+.32*phase*(1-phase)*4,r.z-base.z)
    continue
   }
   const q=path.at(v,(i%2?1:-1)*(1.62+hash(i,76)*2.45)+.26*sin(i+clock*.89))
   motes.setXYZ(i,q.x-base.x,q.y-base.y+.42+hash(i,377)*3.31+.21*cos(i+clock),q.z-base.z)
  }
  motes.needsUpdate=true
 }
 camera.aspect=renderer.domElement.width/renderer.domElement.height
 const narrow=clamp((1.45-camera.aspect)/.95,0,1)
 camera.fov=menu?51+19*narrow:54+(reduce?0:5*(run.velocity-9.3)/6.5)+34*narrow
 camera.updateProjectionMatrix()
 if(menu){
  camera.position.set(1.18+.13*sin(clock*.34),1.36,3.69)
  camera.lookAt(-1.61+1.72*narrow,.95-1.14*narrow,.36)
 }else{
  const chase=run.chase
  const pull=chase?.kind===0&&(!reduce||!chase.finish)?(reduce?1:ease(clamp(chase.finish?1-(run.time-chase.finish):run.time-chase.at,0,1))):0
  const gap=run.objects.find(o=>isGap(o.type)&&s>o.s-9&&s<o.s+o.width+7)
  const lift=gap&&!reduce?ease(clamp(Math.min((s-gap.s+9)/11,(gap.s+gap.width+7-s)/9),0,1)):0
  const side=gap&&isRope(gap.type)?lift*2.1*(1-narrow):0
  const from=path.at(s-5.29-2.8*pull,run.x*(.34+.54*narrow)+side),to=path.at(s+6.53,run.x*(.25+.38*narrow))
  camera.position.set(from.x-base.x,3.18+lift*1.14+.74*pull+(from.y-base.y)*(.68+.32*pull)+run.y*.43+(reduce?0:-.06*sin(PI*run.land/.17)),from.z-base.z)
  camera.lookAt(to.x-base.x-side*Math.cos(from.a)+narrow*(2*p.x-from.x-to.x)*.6,
   .91-lift*.85+(to.y-base.y)*.44+run.y*.4+narrow*.74,to.z-base.z-side*Math.sin(from.a)+narrow*(2*p.z-from.z-to.z)*.6)
  if(!reduce)camera.rotateZ((to.a-from.a)*.059)
 }
 lamp.value=palette(s,terrain,low,run);sun.intensity=2.12-lamp.value*1.55;center.value=s%65536
 const wet=run.objects.some(o=>o.type===7&&s>=o.s&&s<o.s+o.width+3)
 dust.material.color.set(wet?0xa5f5ff:lamp.value>.5?0xfdff6f:0xffda85)
 dust.material.size=wet?.084:lamp.value>.5?.065:.043
 if(!camera.parent)scene.add(camera)
 pursuit(camera,run,menu,reduce,s,base)
 renderer.render(scene,camera)
}
