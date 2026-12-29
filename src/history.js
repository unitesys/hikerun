// 每局使用固定識別碼，重送時不覆寫或重複新增。
export function createHistory(auth,storage,send=fetch){
 const active=u=>u?.emailVerified&&auth.currentUser===u
 const root='https://firestore.googleapis.com/v1/projects/'+auth.app.options.projectId+'/databases/(default)/documents/players/'
 const path=u=>root+encodeURIComponent(u.uid)+'/games/hikerun/runs'
 const prefix=u=>'run.pending.'+encodeURIComponent(u.uid)+':'
 const memory=new Map(),working=new Map()
 async function request(u,url,method='GET',body){
  if(!active(u))throw Error('account')
  const token=await u.getIdToken()
  if(!active(u))throw Error('account')
  const response=await send(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(12000)})
  if(!active(u))throw Error('account')
  if(response.status===409&&method==='POST')return {}
  if(!response.ok)throw Error('cloud')
  return response.json()
 }
 function pending(u){
  const pre=prefix(u)
  try{
   for(let i=0;i<storage.length;i++){
    const k=storage.key(i)
    if(k?.startsWith(pre))memory.set(k,JSON.parse(storage.getItem(k)))
   }
  }catch{}
  return [...memory].filter(([k])=>k.startsWith(pre))
 }
 function upload(u,k,data){
  if(working.has(k))return working.get(k)
  const job=(async()=>{
   try{
    const fields=Object.fromEntries(Object.entries(data).map(([key,v])=>[key,typeof v==='number'?{integerValue:String(v)}:{stringValue:v}]))
    await request(u,path(u)+'?documentId='+encodeURIComponent(k.slice(prefix(u).length)),'POST',{fields})
    memory.delete(k)
    try{storage.removeItem(k)}catch{}
    return true
   }catch{return false}
  })().finally(()=>working.delete(k))
  working.set(k,job)
  return job
 }
 async function flush(u){
  if(!active(u))return
  for(const [k,v] of pending(u))if(!await upload(u,k,v))break
 }
 async function save(u,id,record){
  const k=prefix(u)+id
  memory.set(k,record)
  let stored=false
  try{storage.setItem(k,JSON.stringify(record));stored=true}catch{}
  return await upload(u,k,record)?'本局已儲存至雲端':stored?'已暫存本機，待連線後同步':'尚未同步，請勿關閉此頁'
 }
 async function list(u,page=''){
  const q=new URLSearchParams({pageSize:'20',orderBy:'ended desc'})
  if(page)q.set('pageToken',page)
  const res=await request(u,path(u)+'?'+q)
  return {next:res.nextPageToken,records:(res.documents||[]).map(doc=>Object.fromEntries(Object.entries(doc.fields).map(([k,v])=>[k,v.stringValue??Number(v.integerValue)])))}
 }
 async function profile(u,name){
  await request(u,root.split('/players/')[0]+':commit','POST',{writes:[{
   update:{name:root.slice(root.indexOf('projects/'))+u.uid,fields:{displayName:{stringValue:name}}},
   updateMask:{fieldPaths:['displayName','updatedAt']},updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]
  }]})
 }
 return {save,flush,list,pending,profile}
}
