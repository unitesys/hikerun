import {auth,signOut,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,updateProfile,sendEmailVerification,sendPasswordResetEmail} from './lib/firebase.js'
import {createHistory} from './history.js'
const $=id=>document.getElementById(id),dialog=$('member'),form=$('loginForm'),out=$('memberStatus')
let storage
try{storage=localStorage}catch{}
const history=createHistory(auth,storage)
const valid=name=>name&&name.length<=24&&/\p{L}/u.test(name)
const user=()=>auth.currentUser?.emailVerified?auth.currentUser:null
let joining=false,busy=false,epoch=0,next='',safe=''
function remember(u,name){
 safe=valid(name)?name:''
 try{sessionStorage.setItem('run.safeName',JSON.stringify([u.uid,safe]))}catch{}
}
function mode(join){
 joining=join
 $('newName').hidden=form.elements.nickname.disabled=!join
 form.elements.nickname.required=join
 form.elements.password.value=''
 form.elements.password.autocomplete=join?'new-password':'current-password'
 $('loginSubmit').textContent=join?'建立會員':'登入'
 $('join').textContent=join?'已有帳號，登入':'加入會員'
 $('forgot').hidden=join
 out.textContent=''
}
function render(){
 const u=user(),signed=auth.currentUser
 $('account').textContent=u?'歡迎 '+(safe||'玩家')+' 回來！｜遊玩紀錄':signed?'驗證信箱':'登入／加入會員'
 $('memberTitle').textContent=u?'我的遊玩紀錄':signed?'驗證信箱':'會員中心'
 form.hidden=!!signed
 $('verification').hidden=!signed||!!u
 $('profile').hidden=!u
 $('logout').hidden=!signed
 if(!u){$('runs').replaceChildren();$('moreRuns').hidden=true}
 window.dispatchEvent(new Event('identitychange'))
}
function card(r,local=false){
 const box=document.createElement('details'),top=document.createElement('summary'),detail=document.createElement('p')
 top.textContent=(local?'待同步 · ':'')+new Date(r.ended).toLocaleString('zh-TW',{hour12:false})+' · '+r.mode+' · '+r.distance+' m · '+r.score+' 分'
 detail.textContent=[r.result,r.forest,r.runner+'跑者',r.seconds+' 秒','松果 '+r.fruit,'閃避 '+r.passed,'最佳連續 '+r.combo,'完美 '+r.perfect,'逃脫 '+r.escapes].join(' · ')
 box.append(top,detail);$('runs').append(box)
}
async function records(page=''){
 const u=user(),id=++epoch
 if(!u||!dialog.open)return
 const current=()=>id===epoch&&dialog.open&&user()===u
 if(!page)$('runs').replaceChildren()
 $('moreRuns').hidden=true
 out.textContent='正在讀取紀錄…'
 try{
  if(!page)await history.flush(u)
  if(!current())return
  const data=await history.list(u,page)
  if(!current())return
  if(!page)for(const [,r] of history.pending(u))card(r,true)
  data.records.forEach(r=>card(r))
  next=data.next
  $('moreRuns').hidden=!next
  out.textContent=$('runs').childElementCount?'點選各局查看詳細資料。':'還沒有紀錄，開始第一場挑戰吧！'
 }catch{
  if(!current())return
  if(!page)for(const [,r] of history.pending(u))card(r,true)
  $('moreRuns').hidden=!page
  out.textContent='雲端紀錄暫時無法讀取，請稍後重新同步。'
 }
}
const errors={'auth/invalid-email':'請檢查信箱格式。','auth/email-already-in-use':'此信箱已加入會員，請改用登入。','auth/weak-password':'請使用更強的密碼。','auth/too-many-requests':'嘗試次數過多，請稍後再試。','auth/network-request-failed':'請確認網路連線。'}
async function task(fn){
 if(busy)return
 busy=true;epoch++
 dialog.querySelectorAll('button').forEach(b=>{if(b.id!=='dismiss')b.disabled=true})
 out.textContent='處理中…'
 try{await fn()}catch(e){out.textContent=errors[e.code]||(/invalid-credential|user-not-found|wrong-password/.test(e.code)?'信箱或密碼有誤。':'操作未完成，請稍後重試。')}
 finally{busy=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);render()}
}
async function enter(u){
 await u.getIdToken(true)
 if(auth.currentUser!==u)return
 render()
 if(safe)history.profile(u,safe).catch(()=>{})
 history.flush(u)
 if(dialog.open)dialog.close()
}
$('account').onclick=()=>{
 if(busy)return
 mode(false);render();dialog.showModal()
 if(user())records()
}
$('dismiss').onclick=()=>dialog.close()
dialog.onclose=()=>{epoch++;form.reset();$('editName').hidden=true;$('editName').reset();$('runs').replaceChildren();out.textContent=''}
$('join').onclick=()=>mode(!joining)
form.onsubmit=e=>{
 e.preventDefault()
 const email=form.elements.email.value.trim(),pass=form.elements.password.value,name=form.elements.nickname.value.trim()
 if(joining&&(!valid(name)||name===pass.trim())){out.textContent='名稱需含文字、最多 24 字，且不可與密碼相同。';return}
 task(async()=>{
  const {user:u}=await (joining?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,email,pass)
  form.reset()
  if(joining)await updateProfile(u,{displayName:name})
  const saved=u.displayName?.trim()
  remember(u,saved!==pass.trim()?saved:'')
  if(u.emailVerified)return enter(u)
  if(joining)await sendEmailVerification(u)
  out.textContent=joining?'驗證信已寄出，請查看收件匣及垃圾郵件。':'尚未驗證信箱。'
 })
}
$('forgot').onclick=()=>{
 if(!form.elements.email.reportValidity())return
 task(async()=>{await sendPasswordResetEmail(auth,form.elements.email.value.trim());out.textContent='若信箱已註冊，請查看密碼重設信。'})
}
$('resend').onclick=()=>task(async()=>{await sendEmailVerification(auth.currentUser);out.textContent='已重寄驗證信。'})
$('checked').onclick=()=>task(async()=>{
 const u=auth.currentUser
 await u.reload()
 if(u.emailVerified)return enter(u)
 out.textContent='信箱尚未驗證。'
})
$('logout').onclick=()=>task(async()=>{await signOut(auth);safe='';dialog.close()})
$('moreRuns').onclick=()=>records(next)
$('refreshRuns').onclick=()=>records()
$('rename').onclick=()=>{$('editName').hidden=false;$('editName').elements.nickname.value=safe;$('editName').elements.nickname.focus()}
$('editName').onsubmit=e=>{
 e.preventDefault()
 const name=e.target.elements.nickname.value.trim()
 if(!valid(name)){out.textContent='請輸入含文字的名稱，最多 24 字。';return}
 task(async()=>{
  const u=user()
  await updateProfile(u,{displayName:name});remember(u,name);e.target.hidden=true
  try{await history.profile(u,name);out.textContent='已更新共用名稱。'}catch{out.textContent='帳號名稱已更新，資料庫待下次登入同步。'}
 })
}
onAuthStateChanged(auth,u=>{
 if(!busy){
  safe=''
  try{if(u&&sessionStorage.getItem('run.safeName')===JSON.stringify([u.uid,u.displayName]))safe=u.displayName}catch{}
  if(user())history.flush(u)
  render()
 }
})
window.addEventListener('online',()=>{if(user())history.flush(user())})
export function memberId(){return user()?.uid||''}
export function beginSession(){
 const u=user()
 return u?{u,id:crypto.randomUUID()}:null
}
export function finishSession(session,record){
 return history.save(session.u,session.id,record)
}
