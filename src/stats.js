const live=location.hostname==='unitesys.github.io'&&location.pathname.startsWith('/hikerun/')
const root='projects/hikeadv-6656c/databases/(default)/documents'
const api='https://firestore.googleapis.com/v1/'+root
const key=id=>'run.stats.'+id
const pending=new Set()
async function add(user){
 const id=user?'member':'guest'
 if(!live){
  localStorage.setItem(key(id),String(Number(localStorage.getItem(key(id))||0)+1))
  return
 }
 const headers={'Content-Type':'application/json'}
 if(user)headers.Authorization='Bearer '+await user.getIdToken()
 const writes=[{update:{name:root+'/hikerunStats/'+id,fields:{}},updateMask:{fieldPaths:[]},
 updateTransforms:[{fieldPath:'plays',increment:{integerValue:'1'}}]}]
 const r=await fetch(api+':commit',{method:'POST',body:JSON.stringify({writes}),headers,keepalive:true,signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('統計未寫入')
}
export function recordPlay(session){
 const work=add(session?.u).catch(()=>console.warn('本次遊玩未計入統計')).finally(()=>pending.delete(work))
 pending.add(work)
}
async function count(id){
 if(!live)return Number(localStorage.getItem(key(id))||0)
 const r=await fetch(api+'/hikerunStats/'+id,{cache:'no-store',signal:AbortSignal.timeout(8000)})
 const data=await r.json()
 if(r.status===404&&data.error?.status==='NOT_FOUND'&&data.error.message.includes('/hikerunStats/'))return 0
 if(!r.ok)throw Error()
 return Number(data.fields.plays.integerValue)
}
export async function playTotals(){
 await Promise.all([...pending])
 const [member,guest]=await Promise.all(['member','guest'].map(count))
 return [live?'全站累計':'此瀏覽器累計',member,guest,member+guest]
}
