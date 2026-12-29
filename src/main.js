import {recordPlay,playTotals} from './stats.js'
import {memberId,beginSession,finishSession} from './member.js'
import {T} from './model.js'
import {volume,listen,soundtrack} from './audio.js'
import {status} from './chase.js'
import {Run,forests,difficulties,hazards,dt,laneWidth,hit} from './run.js'
import {draw} from './world.js'
import {bindSprint,bindSwipe,swipeAction,gestures,cue,controlGuide} from './touch.js'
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
let session=null
const personal=(key,uid=memberId())=>uid?'member.'+uid+'.'+key:key
function showBest(){
 $('best').textContent=read(personal('distance'))+' m';$('record').textContent=read(personal('score2'))
}
window.addEventListener('identitychange',showBest)
function closeRun(quit=false){
 const current=session
 if(!current)return
 session=null
 const practice=practiceMode()
 const result=practice?(quit?'練習中止':'練習'):(quit?'中途離開':'結算')
 const stats={ended:Date.now(),mode:run.mode.name,forest:run.fixedForest<0?'隨機・'+forests[run.zone()]:forests[run.fixedForest],runner:male?'男':'女',result,
 seconds:Math.floor(run.time),distance:Math.floor(run.s),score:run.score,fruit:run.fruit,passed:run.passed,combo:run.bestCombo,perfect:run.perfect,escapes:run.escapes}
 const message=document.createElement('div')
 message.textContent='正在儲存本局…'
 if(!quit)$('content').append(message)
 finishSession(current,stats).then(text=>message.textContent=text).catch(()=>message.textContent='本局儲存失敗')
}
function home(){
 if(state==='pause')closeRun(true)
 listen(false);state='home';run=new Run(45);$('home').hidden=false;$('overlay').hidden=$('hud').hidden=true
 showBest()
 choose(male)
}
function start(){
 resetInputs()
 const seed=fixed===null?Math.floor(Math.random()*2147483646)+1:Number(fixed)||1
 run=new Run(seed,Number.isInteger(practice)&&practice>=0&&practice<hazards.length?practice:-1,Math.min(20000,Math.max(0,Number(query.get('start'))||0)),+$('difficulty').value,+$('forest').value)
 session=beginSession()
 if(!practiceMode())recordPlay(session)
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
 const uid=session?.u.uid||'',bestScore=personal('score2',uid),bestDistance=personal('distance',uid)
 const d=Math.floor(run.s),ranked=!practiceMode(),high=ranked&&run.score>read(bestScore)
 if(high)store(bestScore,run.score)
 if(ranked&&d>read(bestDistance))store(bestDistance,d)
 modal('end',high?'刷新最高分！':'本次挑戰結束',row(title,mobile&&run.over.type>=0?gestures[run.over.type][1]:action+' '+key)+row('距離',d+' m')+row('收集松果',run.fruit+' 顆')+row('成功閃避',run.passed+' 次')+row('最佳連續閃避',run.bestCombo)+row('完美閃避',run.perfect)+row('成功逃脫',run.escapes)+row(practiceMode()?'練習分數':'總分',run.score),[['回首頁',home],['再跑一次',start]])
 closeRun()
}
function update(){
 status(run,reduce,effects&&autoStage===0);soundtrack(run)
 $('distance').textContent=Math.floor(run.s)+' m';$('speed').textContent=(run.velocity*3.6).toFixed(1)+' km/h'
 $('count').textContent=run.fruit;$('score').textContent=run.score
 const o=run.target,delta=o.s-run.s,t=run.eta(o.s)
 $('hint').hidden=t>2.32||delta<-.08
 if(!$('hint').hidden){
  const [,move,key]=hazards[o.type]
  const now=t>0&&t<[.61,.56,.54,.54,.38,1.1,1.1,.51,.59,.55,.57,1.1,1.1,.43,.57,1.1,1.1,1.1,.48,.56,1.1][o.type]
  const tip=o.type>=11?hazards[o.type][0]+'　'+([15,18,19,20].includes(o.type)&&run.lane?(run.lane<0?'→':'←')+' 回中間':move+' '+key):o.type===3?'倒木　↑ 跳或 ← 繞行':o.type===2?'亂石　↑ 跳或 → 繞行':o.type===10?(run.lane?'先回中間　↑ 抓繩':'跳起抓繩 ↑'):o.type===8||o.type===9?(o.direction>0?'左側':'右側')+hazards[o.type][0]+'　'+move+' '+key:o.type===5?(run.lane===0?'從樹叢中央穿過':(run.lane<0?'→':'←')+' 回到中間'):o.type===6?'泥巴坑　← 靠左':o.type===7?'水坑　↑ 跳躍':o.type===4?'斷崖　空白鍵大跳':move+' '+key
  const ready=[2,3].includes(o.type)?!hit(o,run.lane*laneWidth,0,false):[5,6,11,12,15,16,17,20].includes(o.type)&&run.lane===o.lane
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
 if(['home','stats','settings','pause','end','guide'].includes(state))return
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
 if(demo.open||$('member').open)return
 if(state==='run'&&!e.repeat&&['ShiftLeft','ShiftRight'].includes(e.code)){shifts.add(e.code);run.sprint(true)}
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(['Escape','KeyP'].includes(e.code)&&!e.repeat){
  if(state==='guide'||state==='settings'||state==='stats')$('actions').lastChild.click()
  else pause()
 }
 if(state==='run'&&keys[e.code]){e.preventDefault();if(!e.repeat)run.input(keys[e.code])}
})
window.addEventListener('blur',()=>{if(state==='run')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='run')pause()})
const cancelSwipe=bindSwipe($('view'),()=>state==='run',action=>run.input(swipeAction(run,action)))
if(mobile){
 window.addEventListener('resize',()=>{cancelSwipe();if(renderer)resolution()})
 matchMedia('(orientation: portrait)').addEventListener('change',()=>{if(state==='run')pause()})
}
const demo=$('demoPlayer'),movie=$('demoVideo')
$('showDemo').onclick=()=>{
 $('demoError').hidden=true
 demo.showModal()
 movie.src='recordings/forest-run-advanced-383m.mp4?v=forest25'
 movie.play().catch(()=>{})
}
movie.onerror=()=>{if(demo.open)$('demoError').hidden=false}
$('closeDemo').onclick=()=>demo.close()
demo.addEventListener('click',e=>{if(e.target===demo)demo.close()})
demo.addEventListener('close',()=>{
 movie.pause()
 movie.removeAttribute('src')
 movie.load()
})
$('showStats').onclick=async()=>{
 modal('stats','遊玩統計','<p role="status">讀取中…</p>',[['重新整理',()=>$('showStats').click()],['關閉',home]])
 const target=$('content').firstChild
 try{
  const [scope,...counts]=await playTotals()
  target.outerHTML='<p>'+scope+' ・ 每次開始奔跑計一次</p>'+counts.map((n,i)=>row(['會員遊玩','訪客遊玩','合計遊玩'][i],n.toLocaleString('zh-TW')+' 次')).join('')
 }catch{target.textContent='暫時無法取得統計，請稍後重新整理。'}
}
$('guide').onclick=()=>{
 const mode=difficulties[+$('difficulty').value]
 const section=(title,body)=>'<section class="instructions"><h3>'+title+'</h3>'+body+'</section>'
 const controls=controlGuide()+row('每公尺／松果／閃避','1／15／30 分')
 const boost=section('衝刺與能量',
  row('加速 30%','手機用閃電鍵，電腦按住 Shift')+
  row('手機雙指','一指按住閃電鍵，另一指滑動')+
  row('畫面與聲音','手機可選左側按鍵或點按切換')+
  row('能量上限 100','衝刺每秒 −25，放開每秒 +8')+
  row('每顆松果','能量 +5，另加 15 分')+
  row('耗盡後','回到 25 以上再按一次')+
  row('空中與擺盪','起跳鎖定速度倍率，抓繩暫停衝刺')+
  row('滑坡加速','與衝刺取較快者，不疊加'))
 const scoring=section('連續閃避與完美時機',
  row('每通過一個障礙','連續閃避 +1，漏收松果不中斷')+
  row('連續 5／10／20 次','閃避分數 ×1.5／×2／×3')+
  row('連續 30／50 次','閃避分數 ×4／×5')+
  row('完美閃避','準時操作並通過，另加 15 分')+
  row('碰到障礙前','普通跳 0.38 秒，大跳 0.24 秒')+
  row('滑鏟／換入安全道','提前 0.35／0.46 秒')+
  row('容許前後 0.10 秒','已在安全道只算一般通過')+
  row('完美提示','金字與短音，可關閉環境特效'))
 const bear=section('黑熊追逐',
  row('黑熊從背後跟著換道','預警 2 秒，起始距離 8 m')+
  row('上方距離條','越長越安全，5 m 內變紅')+
  row('一般奔跑','每秒接近 0.5 m，腳步聲變大')+
  row('衝刺','每秒淨拉開 1.5 m')+
  row('一般通過／完美閃避','拉開 1／3 m，不累加')+
  row('撞擊一次','距離 −5 m，踉蹌 0.45 秒')+
  row('踉蹌時','中斷衝刺，連續閃避歸零')+
  row('距離降到 0 m','被追上，本局結束')+
  row('拉開至 20 m','立即逃脫，獎勵 150 分')+
  row('撐過 20 秒','安全脫離，無額外獎勵')+
  row('其他追逐','通過三個障礙加 150 分')+
  row('一般路段','撞到障礙即結束'))
 modal('guide','玩法說明',section('基本操作與森林',controls+row('會員自動儲存','驗證登入後每局獨立記錄，首頁可查詢')+row('隨機換景／首次追逐',mode.length+' m／'+mode.first+' m 起'))+boost+scoring+bear,[['返回',home]])
}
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
