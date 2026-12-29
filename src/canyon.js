import {T,scene,group,box,rod,rock,batch,clamp} from './model.js'
import {hash,isGap} from './run.js'

// 兩岸按步道橫截面生成，岩層深處逐漸轉冷、轉暗。
export const bank=(v,u)=>Math.max(0,Math.abs(u)-3)*(.46+.18*Math.sin(v*.33+u*.3)+.11*Math.cos(u*.83-v*.48))
export function sag(o,v){
 const t=clamp((v-o.s)/o.width,0,1)
 return -1.68*t*(1-t)
}
const cached=new Map()
function build(o,path,low){
 const g=group(scene),base=path.at(o.s)
 let i=o.s*21+o.variant*757
 const rand=()=>hash(++i,321)
 const shades=[[0x847766,0xa18b6c,0x786e61],[0x69615b,0x685c54,0x786c5e],[0x504e53,0x464650,0x554e4e],[0x353843,0x383741,0x303542],[0x1e2936,0x222933,0x202432]]
 for(const d of [1,-1]){
  const v=d===1?o.s:o.s+o.width,p=path.at(v),face=group(g,p.x-base.x,p.y-base.y,p.z-base.z)
  face.rotation.y=-p.a
  const wall=new T.Group()
  box(wall,0x302f38,0,-8.42,.37*d,44,15.94,.76)
  for(let x=-20;x<=20;x+=1.25){
   const top=bank(v,x),outer=Math.abs(x)>3.2
   if(outer)box(wall,0x655844,x,top/2-.3,.55*d,1.31,top+1,1.22)
   for(let j=0;j<5;j++){
    const depth=[.59,2,4.2,7.4,12][j],h=[.78,1.36,1.93,2.82,4][j]
    const z=(.12+rand()*.63)*(outer?1.65:1)
    const r=rock(wall,shades[j][Math.floor(rand()*3)],x+rand()*.4,top-depth+rand()*.19,-d*z,1+rand()*.64,h,.5+rand()*.64)
    r.rotation.set(rand()*.32,rand()*.54,(rand()-.5)*.65)
    if(!outer&&j===0){r.position.y=-.51;r.scale.y=.51;r.rotation.z=0}
   }
   if(outer){
    rock(wall,0x70695d,x,top+.08,0,1.13,.36+rand()*1.05,.91)
    if(rand()>.24)rock(wall,0x61743b,x,top+.47,.25*d,1.04,.21,.7)
   }
   if(!low)for(let k=0;k<3;k++)rock(wall,0xb99b75,x+rand(),top-.035,d*rand()*.85,.25,.07+rand()*.07,.24)
  }
  batch(wall)
  face.add(wall)
 }
 const mid=path.at(o.s+o.width/2)
 box(g,0x172735,mid.x-base.x,Math.min(0,path.at(o.s+o.width).y-base.y)-12,mid.z-base.z,82,1,74)
 if(o.type===15){
  const at=(j,x,y)=>{
   const p=path.at(o.s+j,x)
   return [p.x-base.x,p.y-base.y+y,p.z-base.z]
  }
  for(let j=0;j<o.width;j++){
   const line=(x,y,c,r)=>rod(g,c,at(j-.045,x,y),at(j+1.045,x,y),r,1,12)
   line(0,-.91,0x603925,.9)
   for(const d of [-1,1])for(let k=0;k<4;k++)line(d*(.69+.061*k),-.23-.18*k,k%2?0x56301f:0x834a27,.13)
   const a=path.at(o.s+j),b=path.at(o.s+j+1),angle=path.at(o.s+j+.5).a
   const top=box(g,0xbf854a,...at(j+.5,0,-.097),1.54,.194,1.07)
   top.rotation.set(Math.asin(b.y-a.y),-angle,0,'YXZ')
   for(let k=0;k<10;k++){
    const x=(rand()-.5)*1.42,m=j+rand()*.5
    rod(g,k%2?0xd89b57:0x975331,at(m,x,.009),at(m+rand()*.46,x+.035,.011),.006+rand()*.009)
   }
   if(j%3===1)rock(g,0x724026,...at(j+.5,rand()-.5,.014),.069,.012,.12)
  }
 }
 if(o.type===20){
  const w=o.width
  const point=(j,x,h)=>{
   const p=path.at(o.s+j,x)
   return [p.x-base.x,p.y-base.y+sag(o,o.s+j)+h,p.z-base.z]
  }
  for(let plank=0;plank<w*3;plank++){
   const j=plank/3
   const m=j+1/6,p=path.at(o.s+m),a=path.at(o.s+j),b=path.at(o.s+j+1/3)
   const pitch=Math.asin(clamp(3*(b.y-a.y)+(m/w-.5)*3.36/w,-.95,.95))
   const board=box(g,[0xab6c39,0xd39a54,0xb57e47,0x996437][Math.floor(rand()*4)],...point(m,0,-.075),1.87+rand()*.11,.15,.32)
   board.rotation.set(pitch,-p.a,0,'YXZ')
   if(!low)for(const d of [-1,1])box(g,0x49352c,...point(m,.73*d,.006),.05,.017,.063)
  }
  for(const d of [-1,1]){
   const x=d*.93,cable=j=>point(j,x,1.09+1.96*(2*j/w-1)**2)
   for(const j of [0,w]){
    const post=box(g,0x69452e,...point(j,x,1.35),.25,3.8,.27)
    post.rotation.y=-path.at(o.s+j).a
    for(const h of [.4,.54,2.9,3.08])box(g,h<1?0xe9ad47:0x423533,...point(j,x,h),.29,.105,.31)
    rod(g,0x62452e,cable(j),point(j===0?-2:w+2,x*2,0),.051)
   }
   for(let j=0;j<w;j++){
    rod(g,0x53392b,cable(j),cable(j+1),.069)
    rod(g,0xd9a961,point(j,x,.89),point(j+1,x,.89),.04)
    rod(g,0x47332c,point(j,x,-.12),point(j+1,x,-.12),.08)
    if(j)rod(g,0x986b40,point(j,x,-.17),cable(j),.032)
   }
  }
 }
 batch(g)
 return {g,base}
}
export function ravines(run,s,base,low){
 for(const [o,item] of cached){
  if(!run.objects.includes(o)||s>o.s+o.width+12||item.low!==low){
   scene.remove(item.g)
   item.g.traverse(n=>{if(n.isMesh)n.geometry.dispose()})
   cached.delete(o)
  }
 }
 for(const o of run.objects){
  if(!isGap(o.type)||o.s>s+60||s>o.s+o.width+12)continue
  if(!cached.has(o))cached.set(o,{...build(o,run.path,low),low})
  const {g,base:p}=cached.get(o)
  g.position.set(p.x-base.x,p.y-base.y,p.z-base.z)
 }
}
