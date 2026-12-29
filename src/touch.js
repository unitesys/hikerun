// 手勢在跨過門檻時就送出，同一根手指只觸發一次。
export function bindSprint(button,enabled,press,toggle){
 let id=null
 button.addEventListener('pointerdown',e=>{
  if(id!==null||!enabled()||e.button!==0)return
  id=e.pointerId
  button.setPointerCapture(id)
  press(toggle()?'toggle':true)
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture']){
  button.addEventListener(event,e=>{
   if(id!==e.pointerId)return
   id=null
   if(event!=='pointerup'||!toggle())press(false)
  })
 }
 return ()=>{id=null;press(false)}
}

export function bindSwipe(view,enabled,send){
 let finger=null
 function cancel(){finger=null}
 function move(e){
  if(!finger||finger.id!==e.pointerId)return
  if(!enabled())return cancel()
  const x=e.clientX-finger.x,y=e.clientY-finger.y
  const dx=Math.abs(x),dy=Math.abs(y),long=Math.max(dx,dy)
  if(long<finger.threshold)return
  if(e.type!=='pointerup'&&long<1.25*Math.min(dx,dy)&&long<finger.threshold*2)return
  cancel()
  send(dx>dy?(x<0?'left':'right'):(y<0?'jump':'slide'))
 }
 view.addEventListener('pointerdown',e=>{
  if(!enabled()||finger||e.button!==0)return
  finger={id:e.pointerId,x:e.clientX,y:e.clientY,threshold:Math.max(14,Math.min(24,Math.min(view.clientWidth,view.clientHeight)*.043))}
  if(view.hasPointerCapture(e.pointerId)===false)view.setPointerCapture(e.pointerId)
 })
 view.addEventListener('pointermove',move)
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  view.addEventListener(name,e=>{
   if(finger?.id!==e.pointerId)return
   if(name==='pointerup')move(e)
   cancel()
  })
 }
 return cancel
}
export function swipeAction(run,action){
 // 只依即將遇到的障礙決定跳法，寬谷抓繩使用普通跳。
 return action==='jump'&&run.target?.type===4?'long':action
}
export const gestures=[
 ['up','上滑跳過倒木'],['down','下滑躲過橫木'],['up','上滑跳過或右滑繞行'],
 ['up','上滑跳過或左滑繞行'],['up','斷崖上滑大跳'],['center','穿過中央樹叢'],
 ['left','左滑避開泥坑'],['up','上滑跳過水坑'],['up','山豬群・上滑跳躍'],
 ['down','貓頭鷹・下滑滑鏟'],['up','置中上滑抓繩'],['right','倒樹・右滑'],['left','滾石・左滑'],['up','木橋裂口・上滑'],['up','樹根・上滑'],['center','獨木橋・置中'],['right','擺藤・右滑'],['left','滑坡・左滑'],['down','樹洞・置中下滑'],['up','雙繩・置中上滑']
]
export function cue(o,lane,ready){
 if(ready)return ['center',lane===0?'保持中間':lane>0?'保持右側':'保持左側']
 if([5,10,15,18,19].includes(o.type)&&lane){
  const side=lane<0?['right','右滑']:['left','左滑']
  return [side[0],side[1]+'回中間'+(o.type===18?'再下滑':[10,19].includes(o.type)?'再上滑':'')]
 }
 const [icon,text]=gestures[o.type]
 return [icon,([8,9].includes(o.type)?(o.direction>0?'左側':'右側'):'')+text]
}
export function touchGuide(row){
 return row('左右滑','每次換一條跑道')+row('上滑跳躍','倒木、水坑、亂石、山豬群')+
 row('斷崖前上滑','自動大跳，不用長滑')+row('擺盪繩索','先回中間，再上滑抓繩')+
 row('下滑滑鏟','橫木、低飛貓頭鷹')+row('泥坑／樹叢','左滑避開／走中間')+
 row('暫停','點右上角 Ⅱ')+row('每公尺／松果／閃避','1／15／30 分')
}
