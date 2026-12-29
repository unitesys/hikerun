import {forests,threats,multiplier} from './run.js'
import {scene,shadow,group,rock,rod,batch,cone,sin,cos,PI} from './model.js'
function buildBear(g){
 const b=group(g)
 rock(b,0x23232b,0,0,-.16,.47,.47,.77)
 rock(b,0x332f35,0,.12,.23,.52,.51,.43)
 rock(b,0x26242b,0,.53,.41,.39,.33,.31)
 for(const d of [-1,1]){
  rock(b,0x211e26,.29*d,.77,.39,.124,.134,.081)
  rock(b,0x715242,.29*d,.77,.46,.071,.08,.035)
  rock(b,0xefa437,.16*d,.56,.69,.046,.044,.034)
  rock(b,0x181319,.16*d,.56,.717,.024,.03,.019)
  rod(b,0xffedcc,[0,-.095,.675],[.32*d,.16,.58],.066,.6)
  for(const z of [-.54,.3]){
   const leg=group(g,.31*d,-.09,z)
   leg.userData.phase=(z>0?1:-1)*d
   rock(leg,0x24252c,0,-.21,0,.162,.32,.18)
   rock(leg,0x161921,0,-.47,.07,.14,.13,.22)
   batch(leg)
  }
 }
 rock(b,0xb58b67,0,.4,.707,.19,.135,.125)
 rock(b,0x151318,0,.445,.82,.093,.061,.045)
 batch(b)
}
// 依步道路徑跟跑，將追逐距離壓縮到鏡頭可見的範圍。
let bear,shade
function follow(r,s,base,reduce){
 const c=r.bear,t=r.time-c.at,beat=reduce?0:sin(r.stride*.85)
 if(!bear){
  bear=group(scene)
  buildBear(bear)
  shade=shadow(scene,.56,.76)
 }
 const lag=1.48+.143*c.distance+(reduce?0:Math.max(0,1-t)*3)
 const x=c.trackX,at=s-lag,p=r.path.at(at,x),slope=r.path.bend(at)[1]
 const yaw=-p.a+Math.atan2(r.x-x,lag)
 bear.visible=shade.visible=true
 bear.position.set(p.x-base.x,p.y-base.y+.62+.045*beat*beat,p.z-base.z)
 bear.rotation.set(-slope,PI+yaw,0,'YXZ')
 bear.children[0].rotation.x=-beat*.09
 for(const leg of bear.children)if(leg.userData.phase)leg.rotation.x=leg.userData.phase*beat*.85
 shade.position.set(p.x-base.x,p.y-base.y+.045,p.z-base.z)
 shade.rotation.set(-PI/2+slope,-p.a,0,'YXZ')
}
let root
export function pursuit(camera,r,menu,reduce,s,base){
 if(bear)bear.visible=shade.visible=false
 const c=r.chase
 if(root)root.visible=false
 if(menu||!c||c.finish)return
 if(r.bear)return follow(r,s,base,reduce)
 if(!root){
  root=group(camera)
  for(let k=0;k<5;k++){
   const g=group(root)
   if(!k)continue
   for(const d of [-1,1]){
    if(k===2||k===3){
     for(let i=0;i<4;i++){
      const b=group(g),size=k===2?.027:.061
      rock(b,k===2?0xf4a51b:0x725145,0,0,0,size,size,size*1.6)
      if(k===2){
       rock(b,0x29232a,0,0,.028,.023,.024,.02)
       for(const a of [-1,1])rock(b,0xffedc9,a*.032,.024,0,.03,.008,.014).rotation.z=a*.48
      }
     }
    }else{
     const b=group(g),coat=[0x28242a,0x694531,0,0,0x25162e][k]
     rock(b,coat,0,-.14,0,.31,.19,.22)
     rock(b,coat,0,0,-.12,.16,.14,.15)
     for(const a of [-1,1]){
      cone(b,k===4?0xa48c66:coat,.11*a,.13,-.12,.06,k===4?.31:.14,.06).rotation.z=-a*.34
      if(k===4)rock(b,0xff541c,.065*a,.025,.02,.032,.012,.012)
     }
    }
   }
  }
 }
 root.visible=true
 const t=reduce?1:r.time-c.at,h=Math.tan(camera.fov*PI/360),a=camera.aspect
 root.scale.setScalar(h);root.position.z=-1
 root.children.forEach((g,i)=>g.visible=i===c.kind)
 
 const swarm=c.kind===2,stones=c.kind===3
 root.children[c.kind].children.forEach((b,i,list)=>{
  const d=i<list.length/2?-1:1
  if(swarm||stones)b.position.set(d*(a-(.1+.08*cos(i*9+t*3))*Math.min(1,a)),stones?.85-1.85*((t*.78+i*.36)%1):-.34+.43*sin(i*4+t*3),0)
  else{
   b.scale.setScalar(Math.min(1,a*.8)*(1-.12*c.count))
   b.position.set(d*a*.76,-1.26+.285*Math.min(1,t/2)+.026*sin(t*11+i),0)
  }
 })
}
const $=id=>document.getElementById(id)
export function status(r,reduce,fx){
 const c=r.chase,t=c?r.time-c.at:0,active=c&&!c.finish
 const button=$('sprint'),danger=$('danger')
 button.style.setProperty('--energy',r.energy+'%')
 button.classList.toggle('locked',r.locked)
 button.setAttribute('aria-pressed',String(r.sprinting))
 $('charge').textContent=Math.floor(r.energy)+'%'
 const perfect=r.notification?.until>r.time&&r.notification.label.startsWith('完美')
 $('notice').classList.toggle('perfect',!!perfect)
 $('hud').classList.toggle('rush',!!active||r.boost>0||r.sprinting)
 $('hud').classList.toggle('streak',!reduce&&fx&&!!(active||r.boost||perfect||r.sprinting))
 danger.hidden=!c
 danger.classList.toggle('bear',!!r.bear)
 danger.classList.toggle('urgent',!!r.bear&&c.distance<=5)
 if(r.bear){
  danger.style.setProperty('--gap',c.distance*5+'%')
  danger.textContent=(t<2?'黑熊逼近！':c.distance<=5?'危險！':'黑熊追逐 ')+c.distance.toFixed(1)+'/20 m　'+(t<2?'快衝刺':Math.ceil(22-t)+' 秒')
 }else if(c)danger.textContent=c.finish?((c.won??(c.count>=3))?'成功逃脫　+150':'安全脫離'):threats[c.kind]+(t<2?'逼近！':'　'+Math.min(c.count,3)+'/3　'+Math.max(0,Math.ceil(22-t))+'秒')
 $('combo').hidden=!r.combo
 $('combo').textContent='連續閃避 '+r.combo+'　×'+multiplier(r.combo)
 const hill=r.grade>.01?'　↗ 上坡':r.grade<-.01?'　↘ 下坡':'　平路'
 $('notice').textContent=r.notification?.until>r.time?r.notification.label:r.boost?'滑坡加速':forests[r.zone()]+hill
}
