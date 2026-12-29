import {scene,group,rod,orb,cone,rock,batch} from './model.js'
import {speed,laneWidth} from './run.js'

// 動物沿自身的正 X 軸前進，四肢與翅膀各自繞關節擺動。
function animal(flying,variant){
 const root=group(scene),body=group(root),joints=[]
 const fur=(flying?[0x98532a,0x644539,0xbe7b3b]:[0x723d27,0x553635,0xa26032])[variant]
 const dark=0x30212a,cream=0xffe0a1
 if(flying){
  orb(body,fur,0,0,0,.42,.2,.186)
  orb(body,cream,.04,-.056,0,.34,.17,.17)
  orb(body,fur,.23,.095,0,.24,.245,.231)
  cone(body,0xffa52a,.484,.053,0,.061,.137,.055).rotation.z=-1.86
  for(let j=-2;j<=2;j++)orb(body,dark,-.396,.025,j*.052,.21,.038,.052).rotation.z=-.18
  for(const d of [-1,1]){
   cone(body,fur,.224,.31,d*.143,.072,.176,.066).rotation.x=d*.48
   orb(body,cream,.375,.111,d*.122,.115,.142,.116)
   orb(body,0xffb322,.447,.126,d*.171,.06,.075,.057)
   orb(body,dark,.475,.13,d*.19,.042,.058,.044)
   orb(body,0xffffff,.499,.157,d*.213,.014,.014,.014)
   const wing=group(body,.02,.05,d*.12)
   orb(wing,fur,0,0,d*.305,.28,.067,.4)
   for(let j=0;j<8;j++){
    const z=d*(.47+.042*j)
    orb(wing,j%2?0x553636:dark,-.31+j*.071,0,z,.084,.042,.32).rotation.y=d*(.54-.068*j)
    orb(wing,j%2?cream:0xd9974c,-.24+j*.062,.007,z*.77,.066,.05,.133)
   }
   batch(wing);joints.push(wing)
  }
 }else{
  orb(body,fur,-.05,.429,0,.55,.32,.29)
  orb(body,fur,.35,.412,0,.337,.277,.269)
  for(let j=0;j<7;j++)cone(body,dark,.31-j*.096,.691+.036*Math.sin(j*.79),0,.094,.203,.087).rotation.z=.69
  orb(body,0x422c2b,.586,.334,0,.197,.137,.164)
  orb(body,0xe09172,.739,.331,0,.066,.093,.122)
  rod(body,dark,[-.54,.47,0],[-.71,.634,.045],.026,.68)
  for(const d of [-1,1]){
   orb(body,dark,.795,.341,d*.052,.016,.024,.019)
   cone(body,cream,.571,.318,d*.149,.045,.175,.044).rotation.z=-.42
   cone(body,fur,.282,.655,d*.156,.092,.23,.09).rotation.x=d*.47
   orb(body,dark,.497,.49,d*.205,.039,.044,.031)
   orb(body,cream,.516,.506,d*.227,.012,.013,.01)
   for(let j=0;j<3;j++)orb(body,0xc18a52,-.34+j*.123,.54,d*.252,.038,.091,.025).rotation.z=.49
   for(const x of [-.34,.29]){
    const leg=group(body,x,.29,d*.154)
    rod(leg,fur,[0,0,0],[0,-.215,0],.091,.62)
    rock(leg,dark,.013,-.236,0,.084,.071,.067)
    batch(leg);joints.push(leg)
   }
  }
 }
 batch(body)
 return {root,body,joints}
}
const packs=new Map()
export function drawWildlife(run,s,base,fall){
 for(const pack of packs.values())for(const a of pack)a.root.visible=false
 for(const o of run.objects){
  if(o.type!==8&&o.type!==9)continue
  const flying=o.type===9,t=(s-o.s-o.width*.5)/run.velocity+fall*.46
  if(t< -1.85||t>.64)continue
  if(!packs.has(o.type))packs.set(o.type,[0,1,2].map(j=>animal(flying,j)))
  const dir=o.direction
  packs.get(o.type).forEach(({root,body,joints},j)=>{
   const x=dir*(t*(flying?4.35:3.85)+(j-1)*laneWidth)
   if(Math.abs(x)>5.7)return
   const p=run.path.at(o.s+o.width*.5+.12*Math.sin(j*4+o.variant),x)
   const phase=t*(flying?13:20)+j*2.23
   root.visible=true
   root.position.set(p.x-base.x,p.y-base.y+Math.max(0,Math.abs(x)-3)*.43,p.z-base.z)
   root.rotation.y=-p.a+(dir<0?Math.PI:0)
   body.position.y=flying?1.56+.075*Math.cos(phase):.026+.054*Math.abs(Math.sin(phase))
   body.rotation.z=.056*Math.sin(phase)
   joints.forEach((limb,i)=>{
    if(flying)limb.rotation.x=(i?1:-1)*(.22+.83*Math.sin(phase))
    else limb.rotation.z=(i===0||i===3?1:-1)*.66*Math.sin(phase)
   })
  })
 }
}
