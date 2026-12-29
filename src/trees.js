import {T,batch,rod,rock} from './model.js'

// 同一套樹形以樹冠寬度、樹幹傾斜與分枝角度區別；棲枝以鳥爪為座標基準。
const palettes=[
 [0x113747,0x106058,0x24835c,0x88b942],
 [0x133949,0x145456,0x247d61,0x65ab4d],
 [0x193951,0x116359,0x368d52,0xa2c550],
 [0x143e50,0x20645d,0x3b9761,0xafd054],
 [0x163650,0x105451,0x197d67,0x70af5e]
]
export function tree(kind,detail,perch=0){
 const g=new T.Group(),c=palettes[kind],lean=[.16,-.21,.08,-.12,.24][kind]
 const bark=0x222f4a,wood=0x263550
 const branch=(a,b,r,t=.6)=>rod(g,r>.13?bark:wood,a,b,r,t,6)
 const crown=(x,y,z,w,h,d,t)=>{
  const o=rock(g,c[t],x,y,z,w*1.19,h*.68,d*1.21)
  o.rotation.set(.12*Math.sin(x*7),x*4+y,.16*Math.sin(z*5))
 }
 const fork=[lean,1.5,.05],top=[lean*.6,2.71,0]
 branch([0,-.48,0],[.03,.66,0],.34,.68)
 branch([.03,.64,0],fork,.235,.82)
 branch(fork,top,.193,.52)
 if(detail===2){
  for(let i=0;i<4;i++){
   const a=i*1.57+kind
   branch([0,.45,0],[.58*Math.cos(a),-.09,.58*Math.sin(a)],.16,.28)
  }
 }
 if(perch){
  branch([lean,1.26,0],[perch*1.23,1.69,0],.155)
  branch([perch*1.17,1.68,0],[perch*2.62,1.81,0],.098,.47)
 }
 const n=detail===2?5:detail===1?4:3
 for(let i=0;i<n;i++){
  const a=kind*.74+i*6.283/n,dx=Math.cos(a),dz=Math.sin(a)
  const w=[1.04,.89,1.16,.96,1.08][kind]*(1+.13*Math.sin(i*13+kind))
  const x=dx*w+lean,z=dz*w,h=2.85+i*.13+.19*Math.cos(a*3)+(perch?.28:0)
  if(detail){
   const b=[lean+dx*.73,1.94+i*.09,dz*.59]
   branch(fork,b,.144,.71)
   branch(b,[x,h,z],.108,.44)
  }
  crown(x,h,z,1.06,.78,.96,i%2)
  if(detail)crown(x+.06,h+.25,z,.96,.68,.83,2)
  if(detail===2){
   crown(x+dx*.34,h+.42,z+dz*.37,.56,.39,.57,3)
   crown(x-dz*.69,h-.05,z+dx*.63,.63,.44,.58,1)
  }
 }
 crown(0,3.39,0,1.55,1.03,1.35,1)
 crown(lean,3.78,0,1.28,.81,1.14,2)
 if(detail)for(let i=0;i<4;i++){
  const a=kind+i*1.57
  crown(.64*Math.cos(a),3.99+.19*Math.cos(i),.64*Math.sin(a),.74,.55,.68,3)
 }
 batch(g)
 // 保留向步道伸出的棲枝，把上方樹冠收向坡側以免遮住鳥。
 if(perch){
  const p=g.children[0].geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const f=Math.min(1,Math.max(0,(p.getY(i)-1.9)*2))
   const x=p.getX(i)
   p.setX(i,x-f*(perch*.32+x*.14))
  }
 }
 return g.children[0]
}
