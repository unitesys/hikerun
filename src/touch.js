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
 ['down','貓頭鷹・下滑滑鏟'],['up','置中上滑抓繩'],['right','倒樹・右滑'],['left','滾石・左滑'],['up','木橋裂口・上滑'],['up','樹根・上滑'],['center','獨木橋・置中'],['right','擺藤・右滑'],['left','滑坡・左滑'],['down','樹洞・置中下滑'],['up','單繩・置中上滑'],['center','吊橋・保持中線']
]
export function cue(o,lane,ready){
 if(ready)return ['center',lane===0?'保持中間':lane>0?'保持右側':'保持左側']
 if([5,10,15,18,19,20].includes(o.type)&&lane){
  const side=lane<0?['right','右滑']:['left','左滑']
  return [side[0],side[1]+'回中間'+(o.type===18?'再下滑':[10,19].includes(o.type)?'再上滑':'')]
 }
 const [icon,text]=gestures[o.type]
 return [icon,([8,9].includes(o.type)?(o.direction>0?'左側':'右側'):'')+text]
}
export function controlGuide(){
 const moves=[
  ['左右換道（每次一道）','左滑／右滑','← → 或 A D'],
  ['倒木、水坑、亂石、山豬群','上滑跳躍','↑ 或 W'],
  ['岩谷單繩','置中再上滑抓繩','置中按 ↑ 或 W'],
  ['跨越斷崖','上滑自動大跳，不用長滑','空白鍵大跳'],
  ['橫木、低飛貓頭鷹','下滑滑鏟','↓ 或 S'],
  ['側倒木、亂石','左右滑繞行','← → 或 A D'],
  ['泥坑','左滑避開','← 或 A'],
  ['樹叢、獨木橋、岩壁吊橋','滑回中線，保持置中','換回中線，保持置中'],
  ['傾倒大樹、擺藤','右滑靠右','→ 或 D'],
  ['滾石、滑坡','左滑靠左','← 或 A'],
  ['崩塌木橋','上滑跳過','↑ 或 W'],
  ['樹洞','置中再下滑','置中按 ↓ 或 S'],
  ['連續樹根','分兩次上滑','分兩次按 ↑ 或 W'],
  ['衝刺加速 30%','長按閃電鍵或點按切換','按住左或右 Shift，放開減速'],
  ['暫停或繼續','點右上角 Ⅱ／繼續奔跑','Esc 或 P']
 ]
 return '<table class="controlGuide"><thead><tr><th scope="col">動作／障礙</th><th scope="col">手機操作</th><th scope="col">電腦操作</th></tr></thead><tbody>'+moves.map(([action,phone,pc])=>'<tr><th scope="row">'+action+'</th><td>'+phone+'</td><td>'+pc+'</td></tr>').join('')+'</tbody></table>'
}
