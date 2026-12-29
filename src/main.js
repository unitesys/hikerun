import {T} from './model.js'
import {volume,listen,soundtrack} from './audio.js'
import {status} from './chase.js'
import {Run,forests,difficulties,hazards,dt,laneWidth,hit} from './run.js'
import {draw} from './world.js'
import {bindSprint,bindSwipe,swipeAction,gestures,cue,touchGuide} from './touch.js'
const mobile=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(pointer: fine)').matches
document.documentElement.classList.toggle('mobile',mobile)
const $=id=>document.getElementById(id)
const read=k=>{try{return Number(localStorage.getItem('run.'+k))||0}catch{return 0}}
const store=(k,v)=>{try{localStorage.setItem('run.'+k,String(v))}catch{}}
const query=new URLSearchParams(location.search)
const practice=query.has('obstacle')?Number(query.get('obstacle'))-1:-1
const fixed=query.get('seed')
let vibrate=!read('quiet')
function pulse(pattern){
 if(mobile&&vibrate&&typeof navigator.vibrate==='function'){
  try{navigator.vibrate(pattern)}catch{}
 }
}
let fast=read('cap')===60
let male=!!read('male'),low=!!read('low'),monitor=!!read('monitor'),state='home',run=new Run(45),renderer
let time=0,elapsed=0,previous=0,stamp=0,frameCount=0,failed=0
function error(e){$('error').hidden=false;$('error').textContent='無法啟動 3D 場景，請確認瀏覽器支援 WebGL 2。 '+e.message;console.error(e)}
function resolution(){
 const h=quality||(autoStage===2?540:720);low=h===540
 const aspect=mobile?innerWidth/innerHeight:16/9
 const scale=Math.sqrt(16/9/aspect)
 renderer.setSize(Math.round(h*aspect*scale),Math.round(h*scale),false)
 $('meters').hidden=!monitor
}
function choose(flag){
 male=!!flag;store('male',+male)
 document.querySelectorAll('[data-sex]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.sex)===+male)))
}
for(const [i,m] of difficulties.entries())$('difficulty').add(new Option(m.name,i))
for(const [i,name] of forests.entries())$('forest').add(new Option(name,i))
$('difficulty').value=difficulties[read('mode')-1]?read('mode')-1:1
$('forest').value=forests[read('forest')-1]?read('forest')-1:-1
$('difficulty').onchange=()=>store('mode',+$('difficulty').value+1)
$('forest').onchange=()=>store('forest',+$('forest').value+1)
function home(){
 listen(false);state='home';run=new Run(45);$('home').hidden=false;$('overlay').hidden=$('hud').hidden=true
 $('best').textContent=read('distance')+' m';$('record').textContent=read('score2')
 choose(male)
}
function start(){
 resetInputs()
 const seed=fixed===null?Math.floor(Math.random()*2147483646)+1:Number(fixed)||1
 run=new Run(seed,Number.isInteger(practice)&&practice>=0&&practice<hazards.length?practice:-1,Math.min(20000,Math.max(0,Number(query.get('start'))||0)),+$('difficulty').value,+$('forest').value)
 listen(true);samples=seconds=0
 state='run';elapsed=failed=0;previous=performance.now()
 $('overlay').hidden=$('home').hidden=true;$('hud').hidden=false
 update()
}
function modal(name,title,content,buttons){
 listen(false);resetInputs();$('overlay').classList.toggle('guide',name==='guide');$('overlay').classList.toggle('settings',name==='settings');state=name;$('content').scrollTop=0;$('title').textContent=title;$('content').innerHTML=content;$('overlay').hidden=false
 $('actions').replaceChildren()
 for(const [label,cb] of buttons){
  const b=document.createElement('button');b.textContent=label;b.onclick=cb;$('actions').append(b)
 }
 $('actions').lastChild.className='gold'
}
const row=(a,b)=>'<div>'+a+'<b>'+b+'</b></div>'
function pause(){
 if(state==='pause'){listen(true);state='run';$('overlay').hidden=true;previous=performance.now();return}
 if(state!=='run')return
 modal('pause','暫停中',row('難度',run.mode.name)+row('森林環境',forests[run.zone()])+row('目前距離',Math.floor(run.s)+' m')+row('松果',run.fruit),[['回首頁',home],['畫面與聲音',()=>settings(true)],['繼續奔跑',pause]])
}
let quality=read('quality')|| (read('low')?540:0),reduce=!!read('reduce'),effects=!read('noFx'),autoStage=0
let samples=0,seconds=0,slow=0,stable=0,cool=0
const vol=k=>read(k)?read(k)-1:k==='music'?38:70
const applyVolume=()=>volume(vol('music')/100,vol('fx')/100,!!read('mute'))
applyVolume()
function adapt(delta){
 if(quality||delta<=0||run.time<2)return
 if(cool>0){cool-=delta;return}
 samples++;seconds+=delta
 if(seconds<3)return
 const ratio=samples/seconds/(fast?60:30)
 stable=ratio>.97?stable+seconds:0;slow=ratio<.85?slow+1:0
 samples=seconds=0
 const old=autoStage
 if(slow>=2)autoStage=Math.min(2,autoStage+1)
 if(stable>=20)autoStage=Math.max(0,autoStage-1)
 if(old!==autoStage){cool=10;slow=stable=0;resolution()}
}
function settings(fromRun=false){
 modal('settings','畫面與聲音',`<label>畫質<select id="quality"><option value="0">自動 · 720p 起</option><option value="540">省電 540p</option><option value="720">標準 720p</option><option value="1080">高畫質 1080p</option></select></label>
 <label>幀率上限<select id="cap"><option>60 FPS</option><option>30 FPS</option></select></label>
 <label>顯示效能資訊<input type="checkbox" id="monitor"></label>
 <label>環境特效<input type="checkbox" id="effects"></label>
 <label>減少動態效果<input type="checkbox" id="reduce"></label>
 <label>音樂<input type="range" id="music"></label><label>音效<input type="range" id="fx"></label>
 <label>靜音<input type="checkbox" id="mute"></label>
 <div>全螢幕<button id="screen">切換</button></div>`,[['完成',()=>{if(fromRun){state='run';pause()}else home()}]])
 for(const k of ['music','fx']){
  $(k).value=vol(k);$(k).oninput=e=>{store(k,1+Number(e.target.value));applyVolume()}
 }
 $('mute').checked=!!read('mute');$('mute').onchange=e=>{store('mute',+e.target.checked);applyVolume()}
 $('effects').checked=effects;$('effects').onchange=e=>{effects=e.target.checked;store('noFx',+!effects)}
 $('reduce').checked=reduce;$('reduce').onchange=e=>{reduce=e.target.checked;store('reduce',+reduce)}
 const fallback=()=>{$('screen').replaceWith('可加入主畫面後開啟')}
 if(!document.fullscreenEnabled)fallback()
 else $('screen').onclick=()=> (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(fallback)
 if(mobile){
  for(const [id,label] of [['leftSprint','衝刺鍵放左側'],['tapSprint','點按切換衝刺']]){
   $('content').insertAdjacentHTML('beforeend','<label>'+label+'<input type="checkbox" id="'+id+'"></label>')
   $(id).checked=!!read(id)
   $(id).onchange=e=>{store(id,+e.target.checked);placeSprint()}
  }
 }
 if(mobile&&typeof navigator.vibrate==='function'){
  $('content').insertAdjacentHTML('beforeend','<label>碰撞與抓繩震動<input type="checkbox" id="haptic"></label>')
  $('haptic').checked=vibrate
  $('haptic').onchange=e=>{vibrate=e.target.checked;store('quiet',+!vibrate);if(vibrate)pulse(22)}
 }
 $('cap').selectedIndex=fast?0:1
 $('cap').onchange=e=>{fast=!e.target.selectedIndex;store('cap',fast?60:30)}
 $('quality').value=quality;$('monitor').checked=monitor
 $('quality').onchange=e=>{quality=Number(e.target.value);store('quality',quality);store('low',0);autoStage=samples=seconds=slow=stable=cool=0;resolution()}
 $('monitor').onchange=e=>{monitor=e.target.checked;store('monitor',+monitor);resolution()}
}
function practiceMode(){return run.practice>=0||query.has('start')}
function end(){
 document.querySelector('main').classList.remove('crash')
 const [title,action,key]=hazards[run.over.type]||['黑熊追上了','衝刺或完美閃避','']
 const d=Math.floor(run.s),ranked=!practiceMode(),high=ranked&&run.score>read('score2')
 if(high)store('score2',run.score)
 if(ranked&&d>read('distance'))store('distance',d)
 modal('end',high?'刷新最高分！':'本次挑戰結束',row(title,mobile&&run.over.type>=0?gestures[run.over.type][1]:action+' '+key)+row('距離',d+' m')+row('收集松果',run.fruit+' 顆')+row('成功閃避',run.passed+' 次')+row('最佳連擊',run.bestCombo)+row('完美閃避',run.perfect)+row('成功逃脫',run.escapes)+row(practiceMode()?'練習分數':'總分',run.score),[['回首頁',home],['再跑一次',start]])
}
function update(){
 status(run,reduce,effects&&autoStage===0);soundtrack(run)
 $('distance').textContent=Math.floor(run.s)+' m';$('speed').textContent=(run.velocity*3.6).toFixed(1)+' km/h'
 $('count').textContent=run.fruit;$('score').textContent=run.score
 const o=run.target,delta=o.s-run.s,t=run.eta(o.s)
 $('hint').hidden=t>2.32||delta<-.08
 if(!$('hint').hidden){
  const [,move,key]=hazards[o.type]
  const now=t>0&&t<[.61,.56,.54,.54,.38,1.1,1.1,.51,.59,.55,.57,1.1,1.1,.43,.57,1.1,1.1,1.1,.48,.56][o.type]
  const tip=o.type>=11?hazards[o.type][0]+'　'+([15,18,19].includes(o.type)&&run.lane?(run.lane<0?'→':'←')+' 回中間':move+' '+key):o.type===3?'倒木　↑ 跳或 ← 繞行':o.type===2?'亂石　↑ 跳或 → 繞行':o.type===10?(run.lane?'先回中間　↑ 抓繩':'跳起抓繩 ↑'):o.type===8||o.type===9?(o.direction>0?'左側':'右側')+hazards[o.type][0]+'　'+move+' '+key:o.type===5?(run.lane===0?'從樹叢中央穿過':(run.lane<0?'→':'←')+' 回到中間'):o.type===6?'泥巴坑　← 靠左':o.type===7?'水坑　↑ 跳躍':o.type===4?'斷崖　空白鍵大跳':move+' '+key
  const ready=[2,3].includes(o.type)?!hit(o,run.lane*laneWidth,0,false):[5,6,11,12,15,16,17].includes(o.type)&&run.lane===o.lane
  if(mobile){
   const [icon,label]=cue(o,run.lane,ready)
   $('hint').dataset.swipe=icon
   $('hint').textContent=label+'　'+(now&&!ready?'現在！':Math.max(0,Math.ceil(delta))+' m')
  }else $('hint').textContent=(ready?(o.type===5?'穿過中央樹叢':run.lane===0?'保持中間':o.lane>0?'保持右側':'保持左側'):tip)+'　'+(now&&!ready?'現在！':Math.ceil(delta)+' m')
  $('hint').classList.toggle('urgent',now&&!ready)
 }
}
function loop(now){
 requestAnimationFrame(loop)
 if(['home','settings','pause','end','guide'].includes(state))return
 const frame=1000/(fast&&state!=='home'?60:30)
 if(now-stamp<frame-1.2)return
 stamp=now-stamp>=frame*2?now:stamp+frame
 const delta=Math.max(0,Math.min(.2,(now-previous)/1000));previous=now;time+=delta
 if(state==='run'){
  adapt(delta);elapsed+=delta
  const swinging=!!run.swing
  while(elapsed>=dt&&!run.over){run.tick();elapsed-=dt}
  if(!swinging&&run.swing)pulse(24)
  update()
  if(run.over){resetInputs();pulse([65,45,85]);state='crash';elapsed=0;if(!reduce)document.querySelector('main').classList.add('crash')}
 }
 if(state==='crash'){failed+=delta;if(failed>.64){end();return}}
 draw(renderer,run,male,state==='home',Math.min(1,failed*2.4),time,low,elapsed,effects&&autoStage===0,reduce)
 frameCount++
 if(time>=fpsTime+1){
  $('meters').textContent=Math.round(frameCount/(time-fpsTime))+' FPS · '+(mobile?renderer.domElement.width+'×'+renderer.domElement.height:renderer.domElement.height+'p')+' · '+Math.round(renderer.info.render.triangles/1000)+'k 面'
  frameCount=0;fpsTime=time
 }
}
let fpsTime=0
const shifts=new Set()
let pressing=false,tap=false
function placeSprint(){
 tap=mobile&&!!read('tapSprint')
 $('sprint').classList.toggle('left',mobile&&!!read('leftSprint'))
}
placeSprint()
const cancelSprint=bindSprint($('sprint'),()=>state==='run',value=>{
 pressing=value==='toggle'?!run.held:value
 run.sprint(pressing||shifts.size>0)
},()=>tap)
function resetInputs(){shifts.clear();cancelSprint();cancelSwipe()}
window.addEventListener('keyup',e=>{
 if(shifts.delete(e.code)&&!shifts.size&&!pressing)run.sprint(false)
})
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'jump',ArrowUp:'jump',KeyS:'slide',ArrowDown:'slide',Space:'long'}
window.addEventListener('keydown',e=>{
 if(state==='run'&&!e.repeat&&['ShiftLeft','ShiftRight'].includes(e.code)){shifts.add(e.code);run.sprint(true)}
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(['Escape','KeyP'].includes(e.code)&&!e.repeat){
  if(state==='guide'||state==='settings')$('actions').lastChild.click()
  else pause()
 }
 if(state==='run'&&keys[e.code]){e.preventDefault();if(!e.repeat)run.input(keys[e.code])}
})
window.addEventListener('blur',()=>{if(state==='run')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='run')pause()})
const cancelSwipe=bindSwipe($('view'),()=>state==='run',action=>run.input(swipeAction(run,action)))
if(mobile){
 document.querySelector('.keys').innerHTML='<i data-swipe="left"></i><i data-swipe="right"></i>換道　<i data-swipe="up"></i>跳躍　<i data-swipe="down"></i>滑鏟'
 window.addEventListener('resize',()=>{cancelSwipe();if(renderer)resolution()})
 matchMedia('(orientation: portrait)').addEventListener('change',()=>{if(state==='run')pause()})
}
$('guide').onclick=()=>modal('guide','玩法說明',(mobile?touchGuide(row):row('左右換道','← → 或 A D')+row('倒木、水坑、亂石、山豬群','↑ 或 W')+row('擺盪繩索','走中間，↑ 跳起抓繩')+row('跨越斷崖','空白鍵大跳')+row('橫木、低飛貓頭鷹','↓ 或 S 滑鏟')+row('側倒木、亂石、泥坑／樹叢','可換道／走中間')+row('暫停或繼續','Esc 或 P')+row('每公尺／松果／閃避','1／15／30 分'))+row('傾倒大樹、擺藤／滾石、滑坡','靠右／靠左')+row('崩塌木橋／獨木橋','跳過／置中')+row('樹洞／連根／雙繩','置中滑鏟／分兩次跳／置中跳兩次')+row('每組收松果並通過','連擊最高 ×5，漏收歸零')+row('完美／其他追逐閃避三次','加 15／150 分')+row('衝刺加速 30%',mobile?(tap?'點閃電鍵切換':'長按閃電鍵'):'長按 Shift')+row('消耗／回復／松果','−25／+8／+5，耗盡回 25 再按')+row('黑熊追逐・通過／完美','拉開 1／3 m，撞擊 −5 m')+row('拉開 20 m 加 150 分','0 m 失敗，撐過 20 秒安全')+row('隨機換景／首次追逐',difficulties[+$('difficulty').value].length+' m／'+difficulties[+$('difficulty').value].first+' m 起'),[['返回',home]])
$('settings').onclick=()=>settings();$('pause').onclick=pause
for(const b of document.querySelectorAll('[data-sex]'))b.onclick=()=>choose(+b.dataset.sex)
try{
 renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})
 resolution();home();loop(performance.now())
 $('start').disabled=false;$('start').textContent='開始奔跑　▶';$('start').onclick=start
}catch(e){error(e)}

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{
 function offer(){
  if(!reg.waiting||!navigator.serviceWorker.controller||$('upgrade'))return
  const b=document.createElement('button');b.id='upgrade';b.textContent='更新遊戲'
  b.onclick=()=>{
   if(!reg.waiting)return location.reload()
   navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
   reg.waiting.postMessage('update')
  }
  document.querySelector('nav').append(b)
 }
 offer()
 reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',offer))
}).catch(()=>{})
