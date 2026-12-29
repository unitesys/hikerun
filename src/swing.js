import {T,scene,vec,rod,clamp} from './model.js'
import {isRope} from './run.js'
const up=vec(0,1,0),down=vec(0,-1,0),anchor=vec(),grip=vec()
const rope=rod(scene,0xffad29,[0,0,0],[0,1,0],.061,1,10)
const axis=vec(),point=vec(),local=vec()
export function drawSwing(h,run,s,base,clock){
 const o=run.objects.find(item=>isRope(item.type)&&item.s-s<48&&item.s+item.width>s-3)
 rope.visible=!!o&&!run.over
 if(!rope.visible)return
 const caught=run.swing===o
 const mid=run.path.at(o.s+o.width*.5)
 anchor.set(mid.x-base.x,mid.y-base.y+26,mid.z-base.z)
 const t=(s-o.s)/run.velocity
 const u=clamp((s-o.s)/o.width,0,1)
 const v=o.done?o.s+o.width+.28-(s-o.s-o.width)**2*.18:caught?s+.28:o.s+.28+Math.min(1,-Math.min(0,t))*Math.sin(t*3.7)*.85
 const p=run.path.at(v)
 grip.set(p.x-base.x,p.y-base.y+(caught?run.y+1.87:3.36+.07*Math.sin(t*5)),p.z-base.z)
 axis.subVectors(anchor,grip).normalize()
 point.copy(grip).addScaledVector(axis,-.48)
 rope.position.lerpVectors(point,anchor,.5)
 rope.scale.y=point.distanceTo(anchor)
 rope.quaternion.setFromUnitVectors(up,axis)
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
 // 雙手上下交錯握住同一條繩。
 for(let j=0;j<2;j++){
  const [arm,elbow]=h.arms[j],d=j?1:-1
  point.copy(grip).addScaledVector(axis,d*.075)
  local.copy(point);arm.parent.worldToLocal(local);local.sub(arm.position)
  const target=new T.Quaternion().setFromUnitVectors(down,local.normalize())
  arm.quaternion.slerp(target,reach)
  elbow.rotation.x*=1-reach
 }
}
