import {forests,threats,multiplier} from './run.js'
import {group,rock,cone,sin,cos,PI} from './model.js'
let root
export function pursuit(camera,r,menu,reduce){
 const c=r.chase
 if(root)root.visible=false
 if(menu||!c||c.finish)return
 if(!root){
  root=group(camera)
  for(let k=0;k<5;k++){
   const g=group(root)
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
      if(!k)rock(b,coat,.114*a,.1,-.12,.062,.066,.037)
      else cone(b,k===4?0xa48c66:coat,.11*a,.13,-.12,.06,k===4?.31:.14,.06).rotation.z=-a*.34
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
   b.visible=c.kind!==0||i===1
   b.scale.setScalar(Math.min(1,a*.8)*(1-.12*c.count))
   b.position.set(d*a*.76,-1.26+.285*Math.min(1,t/2)+.026*sin(t*11+i),0)
  }
 })
}
const $=id=>document.getElementById(id)
export function status(r,reduce,fx){
 const c=r.chase,t=c?r.time-c.at:0,active=c&&!c.finish
 $('hud').classList.toggle('rush',!!active||r.boost>0)
 $('hud').classList.toggle('streak',!reduce&&fx&&!!(active||r.boost))
 $('danger').hidden=!c
 if(c)$('danger').textContent=c.finish?(c.count>=3?'成功逃脫　+150':'追逐結束'):threats[c.kind]+(t<2?'逼近！':'　'+Math.min(c.count,3)+'/3　'+Math.max(0,Math.ceil(22-t))+'秒')
 $('combo').hidden=!r.combo
 $('combo').textContent=r.combo+' 連擊　×'+multiplier(r.combo)
 const hill=r.grade>.01?'　↗ 上坡':r.grade<-.01?'　↘ 下坡':'　平路'
 $('notice').textContent=r.notification?.until>r.time?r.notification.label:r.boost?'滑坡加速':forests[r.zone()]+hill
}
