import {T,box,rod,orb,cone,rock,group,scene,batch,clamp,PI} from './model.js'
import {hash,speed,isRope} from './run.js'
const {sin,cos}=Math
export function buildForest(make){
 make('bamboo',g=>{
  for(let j=0;j<4;j++){
   const x=j*.36,z=.34*sin(j*4),dx=.068*cos(j*3)
   rod(g,j%2?0x587a27:0x90a638,[x,-1,z],[x+dx*9,9,z],.111,.61,6)
   for(let i=0;i<7;i++){
    const y=i*1.22,u=x+dx*(y+1)
    rod(g,0xbace62,[u,y,z],[u,y+.067,z],.116,.94,6)
    if(i>1)for(let k=-1;k<=1;k++)cone(g,k?0x49843d:0x98b927,u+k*.24,y+.16,z,.103,.9,.043).rotation.z=k*.93+.37
   }
  }
 })
 make('brook',g=>{
  box(g,0x318894,0,0,0,1.72,.07,1.35)
  for(let i=0;i<6;i++)box(g,i%2?0x9edad3:0x50b7b0,.55*sin(i*4),.044,i*.21-.5,.15+.26*(i%2),.013,.037)
 })
 make('falls',g=>{
  for(let j=0;j<6;j++){
   rock(g,0x395056,j*.55,1,-.5,1.2,3,.9)
   box(g,j%2?0x9ce6e8:0x62bec9,j*.49,1.76,.37,.53,3.95,.2).rotation.x=-.087
   rock(g,0xd0f5ed,j*.5,0,.66,.61,.35,.63)
  }
 })
 make('plank',g=>{
  for(let i=0;i<3;i++){
   box(g,i%2?0xa97040:0xc78b53,0,.025,(i-1)/3,1,.15,.312)
   for(let d of [-1,1])box(g,0x483639,d*.41,.11,(i-1)/3,.024,.02,.047)
  }
 })
 make('beam',g=>{
  rod(g,0x54321e,[0,-.24,0],[0,.72,0],.063)
  rod(g,0xd1ab72,[0,.66,-.59],[0,.66,.59],.036)
 })
 make('treefall',g=>{
  rod(g,0x56362a,[0,0,0],[0,3.87,0],.34,.7)
  for(let j=0;j<4;j++)rock(g,j%2?0x688d35:0x2b663b,0,3.48+j*.11,.36*sin(j),.78,.85,.86)
  for(let y of [.75,1.15,1.55])rod(g,0xf5b440,[0,y,0],[0,y+.13,0],.35)
 })
 make('boulder',g=>{
  rock(g,0x535260,0,0,0,1.26,1.2,1.15)
  for(let i=0;i<7;i++)rock(g,i%2?0x736c63:0x898584,cos(i*2.4)*.83,.77*sin(i*2.4),.38*cos(i),.55,.57,.83)
 })
 make('roots',g=>{
  for(let d of [-1,1])for(let k=0;k<3;k++)
   rod(g,k===1?0x96512b:0x593829,[3.38*d,.12,k*.18],[0,.33,.14*k],.195,.8)
 })
 make('vine',g=>{
  for(let j=-2;j<=2;j++){
   const x=j*.45
   rod(g,0x46602c,[x,0,0],[x,4.46,0],.065)
   for(let i=0;i<8;i++)rock(g,i%2?0x86a025:0x398441,x+.17*cos(i*3),i*.51+.15,.05,.19,.33,.084).rotation.z=.78*cos(i*3)
  }
 })
 make('mud',g=>{
  box(g,0x603823,0,.013,0,3.5,.04,1.05)
  for(let j=0;j<7;j++)rock(g,j%2?0x935638:0x7c442d,1.42*sin(j*3.8),.041,.29*cos(j*3),.35,.062,.19)
 })
 make('hollow',g=>{
  for(const d of [-1,1]){
   rod(g,0x543522,[1.74*d,-.57,0],[1.9*d,4,0],.93,.95)
   for(let i=0;i<6;i++)rod(g,0x703c24,[2*d,.64,0],[d*(1.15+.41*i),-.09,.87],.23,.44)
   for(let i=0;i<5;i++)rock(g,0x658526,d*(1.25+.32*i),1.66+.24*sin(i),.68,.36,.24,.21)
  }
  rod(g,0x67371e,[-2.15,1.96,0],[2.15,1.96,0],.91)
  rock(g,0x347439,0,3.66,0,3.8,1.86,2.4)
 })
}
const sky=[0xa1cfaf,0x719c83,0xc4d9d1,0x8ad4d6,0xb3d493,0xf2ac71,0x34537b]
const tone=[0xffffff,0xeacfa0,0xc7d4dc,0xffefcf,0xe1edab,0xffae66,0x526599]
const tmp=new T.Color()
export function palette(s,shade,low,run){
 const j=run.zone(s+36),i=run.zone(s-36),t=clamp((s+36)%run.mode.length/72,0,1)
 scene.fog.color.set(sky[i]).lerp(tmp.set(sky[j]),t)
 scene.background.copy(scene.fog.color)
 scene.fog.density=(low?.051:.039)+.018*((i===2?1-t:0)+(j===2?t:0))
 shade.color.set(tone[i]).lerp(tmp.set(tone[j]),t)
 return (i===6?1-t:0)+(j===6?t:0)
}
export function special(pool,base,path,s,o,clock){
 const {type:t,width:w}=o,lead=(o.s-s)/speed(o.s)
 function put(id,v,x,y,scale=1,roll=0,pitch=0,h=1){
  const p=path.at(v,x)
  pool.add(id,p.x-base.x,p.y-base.y+y,p.z-base.z,-p.a,scale,h,1,pitch,roll)
 }
 if(t===11)put('treefall',o.s+.3,-2.66,0,1,-1.36*clamp(1-lead,0,1))
 if(t===12)put('boulder',o.s+.8,1.03+clamp(lead,0,1)*3.8,1.02,1,clock*3.3,0,1.1)
 if(t===13||t===15){
  for(let j=0;j<w;j++)put('ditch',o.s+j+.5,0,0)
  for(let j=t===13?-3:0;j<(t===13?w+3:w);j++){
   const v=o.s+j+.5,k=t===15?1.54:5.66
   const drop=t===13&&j>=0&&j<w?clamp((1.9-lead-j*.12)*1.62,0,1):0
   put('plank',v,0,-drop*5.6,k,drop*(j-1),path.bend(v)[1]+drop)
   for(const d of [-1,1])put('beam',v,d*k*.5,0,1,0,path.bend(v)[1])
  }
 }
 if(t===14)put('roots',o.s+.3,0,0)
 if(t===16)put('vine',o.s+.25,-1.26-.24*cos(lead*6),.09,1,.31*sin(lead*4))
 if(t===17)for(let i=0;i<w;i++)put('mud',o.s+i+.5,.93,.023,1,0,path.bend(o.s+i)[1])
 if(t===18)put('hollow',o.s+1,0,0)
}
