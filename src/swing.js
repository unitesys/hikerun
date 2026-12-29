import {T,scene,vec,group,rod,orb,box,batch,clamp} from './model.js'
import {speed} from './run.js'
const up=vec(0,1,0),down=vec(0,-1,0)
const anchor=group(scene),grip=group(scene)
const rope=rod(scene,0xffad29,[0,0,0],[0,1,0],.043,1,10)
const branch=rod(anchor,0x4b3026,[-5,0,0],[5,.2,0],.29,.66,9)
for(let j=-2;j<=2;j++)rod(anchor,0xd39938,[j*.1-.04,0,0],[j*.1+.04,0,0],.32)
for(const d of [-1,1]){
 rod(anchor,0x392323,[4.4*d,-12,0],[4*d,.25,0],.56,.5)
 rod(anchor,0x60402f,[4*d,-2.85,0],[1.8*d,0,0],.26,.45)
 rod(grip,0x462416,[.06*d,0,0],[d*.34,0,0],.047)
 orb(grip,0xffb62c,d*.35,0,0,.069,.069,.069)
}
rod(grip,0xf4a22e,[-.12,0,0],[.12,0,0],.05)
orb(grip,0xffde70,0,.062,0,.086,.072,.086)
for(let j=0;j<3;j++)box(grip,j===1?0xffe6a2:0xe6451b,0,.14+j*.066,0,.085,.067,.086)
batch(anchor);batch(grip)
const preview=[anchor,grip,rope].map(m=>{const n=m.clone();scene.add(n);return n})
const axis=vec(),point=vec(),local=vec()
export function drawSwing(h,run,s,base,clock){
 const [o,next]=run.objects.filter(item=>(item.type===10||item.type===19)&&item.s-s<48&&item.s+item.width>s-5)
 for(const m of preview)m.visible=!!next&&!run.over
 if(next&&!run.over)position(next,run,s,base,...preview,false)
 position(o,run,s,base,anchor,grip,rope,true,h)
}
function position(o,run,s,base,anchor,grip,rope,active,h){
 const caught=run.swing===o
 const visible=!!o&&!run.over
 anchor.visible=grip.visible=rope.visible=visible
 if(!visible)return
 const mid=run.path.at(o.s+o.width*.5)
 anchor.position.set(mid.x-base.x,mid.y-base.y+o.width*.44+2,mid.z-base.z)
 anchor.rotation.y=-mid.a
 const t=(s-o.s)/run.velocity
 const u=clamp((s-o.s)/o.width,0,1)
 const v=o.done?o.s+o.width+.28-(s-o.s-o.width)**2*.18:caught?s+.28:o.s+.28+Math.min(1,-Math.min(0,t))*Math.sin(t*3.7)*.85
 const p=run.path.at(v)
 grip.position.set(p.x-base.x,p.y-base.y+(caught?run.y+1.87:3.36+.07*Math.sin(t*5)),p.z-base.z)
 grip.rotation.y=-p.a
 axis.subVectors(anchor.position,grip.position)
 rope.position.lerpVectors(grip.position,anchor.position,.5)
 rope.scale.y=axis.length()
 rope.quaternion.setFromUnitVectors(up,axis.normalize())
 if(!active)return
 const reach=o.done?0:caught?1:run.air?clamp((t+.29)*5,0,1):0
 if(!reach)return
 if(caught){
  h.body.position.y=.89
  h.top.rotation.set(.04,0,0)
  for(let j=0;j<2;j++){
   h.legs[j][0].rotation.x=.43+.62*Math.sin((u-.42)*Math.PI)+.2*(j?1:-1)
   h.legs[j][1].rotation.x=-.69+.21*Math.cos(u*Math.PI)
  }
 }
 // 將握把兩端轉入肩關節座標，前臂沿同一方向伸展。
 grip.updateMatrixWorld()
 for(let j=0;j<2;j++){
  const [arm,elbow]=h.arms[j],d=j?1:-1
  point.set(d*.226,0,0).applyMatrix4(grip.matrixWorld)
  local.copy(point);arm.parent.worldToLocal(local);local.sub(arm.position)
  const target=new T.Quaternion().setFromUnitVectors(down,local.normalize())
  arm.quaternion.slerp(target,reach)
  elbow.rotation.x*=1-reach
 }
}
