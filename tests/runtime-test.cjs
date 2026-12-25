const assert=require('node:assert/strict')
const {Client}=require('pg'),fs=require('fs')
if(!/^resolva_stage_[a-f0-9]{16}$/.test(process.env.RESOLVA_STAGE||''))throw Error('Stage required')
const origin='http://127.0.0.1:'+process.env.PORT
const db=new Client({host:'127.0.0.1',port:55437,user:'resolva',database:process.env.RESOLVA_STAGE,password:fs.readFileSync('.db-password','utf8').trim()})
let cookie=''
async function api(action,b={},expected=200){
 const r=await fetch(origin+'/api/'+action,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(b)})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 assert.equal(r.status,expected)
 if(r.ok)return r.json()
}
;(async()=>{
 await db.connect()
 try{
  assert.equal((await fetch(origin+'/healthz')).status,200)
  await api('register',{email:'monitor@example.com',org:'Monitor',password:crypto.randomUUID()})
  const initial=await api('runtime')
  assert(initial.requests>0)
  assert(initial.memorySamples.length>0)
  for(const field of ['rss','heapUsed','heapTotal','external','buffers'])assert(initial.memorySamples[0][field]>=0)
  const validate=require('../src/server/attachment.cjs'),fail=()=>{throw Error('rejected')}
  for(const name of ['a.txt','a.png'])assert.throws(()=>validate({name,data:'a!==garbage'},fail))
  assert.throws(()=>validate({name:'a.txt',data:Buffer.from([255,254]).toString('base64')},fail))
  assert.equal(validate({name:'a.txt',data:'SGVsbG8='},fail)[1].toString(),'Hello')
  const failing=require('../src/server/runtime.cjs')({query:async()=>{throw Error('offline')}})
  assert.equal(await failing.health(),false)
  await assert.rejects(failing.task('sample',async()=>{throw Error('failed')}))
  assert(failing.snapshot().tasks.sample.failed)
  assert.equal(failing.snapshot().tasks.sample.running,false)
  await new Promise(r=>setTimeout(r,1200))
  const status=await api('runtime')
  assert(status.tasks.mail.success)
  assert(status.memoryMiB>0)
  console.log('PASS health probe, protected runtime metrics, task completion, malformed uploads')
 }finally{await db.end()}
})()
