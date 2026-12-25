const assert=require('node:assert/strict')
const {Client}=require('pg'),fs=require('node:fs'),crypto=require('node:crypto')
const stage=process.env.RESOLVA_STAGE
if(!/^resolva_stage_[a-f0-9]{16}$/.test(stage||'')||process.env.PORT!=='4328')throw Error('Isolated stage required')
const db=new Client({host:'127.0.0.1',port:55437,database:stage,user:'resolva',password:fs.readFileSync('.db-password','utf8').trim()})
const origin='http://127.0.0.1:4328',password=crypto.randomUUID()
function client(){
 let cookie=''
 return async(action,body={})=>{
  const r=await fetch(origin+'/api/'+action,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)})
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  return {status:r.status,data:r.ok?await r.json():null}
 }
}
;(async()=>{
 await db.connect()
 try{
  const agents=[client(),client()],outside=client()
  const owner=await agents[0]('register',{email:'load-owner@example.com',org:'Load test',password})
  assert.equal(owner.status,200)
  const invite=await agents[0]('invite',{email:'load-agent@example.com'})
  assert.equal((await agents[1]('register',{email:'load-agent@example.com',password,invite:invite.data.key})).status,200)
  await outside('register',{email:'outside@example.com',org:'Other',password})
  const user=(await agents[0]('read')).data
  await db.query('INSERT INTO chats(org,name) SELECT $1,\'Customer \'||n FROM generate_series(1,500)n',[user.id])
  await db.query("INSERT INTO messages(chat,kind,body,at,nonce) SELECT id,0,'Question '||id,$2,'initial' FROM chats WHERE org=$1",[user.id,Date.now()])
  const times=[]
  for(let round=0;round<5;round++){
   const results=await Promise.all(Array.from({length:20},async(_,i)=>{
    const start=performance.now()
    const result=await agents[i%2]('read',{compact:true,window:true})
    times.push(performance.now()-start)
    return result.status
   }))
   assert(results.every(status=>status===200))
  }
  const chat=(await agents[0]('read',{compact:true,window:true})).data.chats[0]
  const last=chat.messages.at(-1).id
  const replies=await Promise.all(Array.from({length:20},(_,i)=>agents[i%2]('send',{id:chat.id,last,body:'Reply '+i,nonce:'reply-'+i})))
  assert.equal(replies.filter(r=>r.status===200).length,1)
  assert.equal(replies.filter(r=>r.status===409).length,19)
  assert.equal((await outside('send',{id:chat.id,last,body:'Other',nonce:'other'})).status,404)
  const count=await db.query('SELECT count(*)::int n FROM messages WHERE chat=$1 AND kind=1',[chat.id])
  assert.equal(count.rows[0].n,1)
  times.sort((a,b)=>a-b)
  console.log('PASS 100 reads, 20 concurrent replies, tenant isolation')
  console.log('Local read latency ms',JSON.stringify({p50:Math.round(times[49]),p95:Math.round(times[94]),max:Math.round(times.at(-1))}))
 }finally{await db.end()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
