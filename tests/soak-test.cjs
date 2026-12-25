const assert=require('node:assert/strict')
const fs=require('node:fs'),crypto=require('node:crypto'),{Client}=require('pg')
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
  const agent=client()
  assert.equal((await agent('register',{email:'soak@example.com',org:'Soak',password})).status,200)
  const owner=(await agent('read')).data
  await db.query('INSERT INTO chats(org,name) SELECT $1,\'Customer \'||n FROM generate_series(1,300)n',[owner.id])
  await db.query("INSERT INTO messages(chat,kind,body,at,nonce) SELECT id,0,'Question',$2,'initial' FROM chats WHERE org=$1",[owner.id,Date.now()])
  const start=Date.now(),duration=Number(process.env.SOAK_SECONDS||60)*1000
  const latency=[],memory=[],statuses={}
  const idleBefore=[],idleAfter=[]
  const sampleIdle=async samples=>{
   const end=Date.now()+Number(process.env.SOAK_IDLE_SECONDS||0)*1000
   while(Date.now()<end){
    const status=await agent('runtime')
    assert.equal(status.status,200)
    samples.push({...status.data.memoryCurrent,eventLoopP99ms:status.data.eventLoopP99ms})
    await new Promise(resolve=>setTimeout(resolve,5000))
   }
  }
  const cycles=Number(process.env.SOAK_CYCLES||1),cycleResults=[]
  assert(Number.isInteger(cycles)&&cycles>=1&&cycles<=20)
  let writes=0,failures=0
  for(let cycle=0;cycle<cycles;cycle++){
  const before=[],after=[],firstRead=latency.length,firstWrite=writes
  await sampleIdle(before)
  idleBefore.push(...before)
  const loadStart=Date.now()
  let nextSample=0
  while(Date.now()-loadStart<duration){
   await Promise.all(Array.from({length:8},async()=>{
    const t=performance.now(),r=await agent('read',{compact:true,window:true})
    latency.push(performance.now()-t)
    if(r.status!==200)failures++
   }))
   const chat=(await agent('read',{compact:true,window:true})).data.chats[0]
   const result=await agent('send',{id:chat.id,last:chat.messages.at(-1).id,note:true,body:'Internal check',nonce:crypto.randomUUID()})
   if(result.status===200)writes++;else {failures++;statuses[result.status]=(statuses[result.status]||0)+1}
   if(Date.now()>=nextSample){
    const status=(await agent('runtime')).data
    memory.push(status.memoryCurrent);nextSample=Date.now()+5000
   }
   await new Promise(r=>setTimeout(r,1000))
  }
  await sampleIdle(after)
  idleAfter.push(...after)
  cycleResults.push({cycle:cycle+1,reads:latency.length-firstRead,writes:writes-firstWrite,
   idleBefore:before,idleAfter:after,endingHeapMiB:after.at(-1)?.heapUsed??null})
  }
  latency.sort((a,b)=>a-b)
  assert.equal(failures,0,JSON.stringify(statuses))
  assert(writes>0)
  const result={seconds:Math.round((Date.now()-start)/1000),reads:latency.length,writes,failures,p50ms:Math.round(latency[Math.floor(latency.length*.5)]),p95ms:Math.round(latency[Math.floor(latency.length*.95)]),memorySamples:memory,idleBefore,idleAfter,cycleResults}
  console.log('SOAK',JSON.stringify(result))
  fs.mkdirSync('review',{recursive:true})
  fs.writeFileSync('review/soak-result-'+start+'.json',JSON.stringify(result,null,2))
 }finally{await db.end()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
