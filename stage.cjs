// A disposable PostgreSQL database and application, isolated from the normal service.
const {Client}=require('pg'),fs=require('fs'),crypto=require('crypto'),{spawn}=require('child_process'),{once}=require('events')
const name='resolva_stage_'+crypto.randomBytes(8).toString('hex')
const db=new Client({host:'127.0.0.1',port:55437,database:'postgres',user:'resolva',password:fs.readFileSync('.db-password','utf8').trim()})
const env={...process.env,PORT:'4328',SMTP_PORT:'10328',RESOLVA_STAGE:name,RESOLVA_ORIGIN:'',RESOLVA_CONFIG:'.providers.test-'+name+'.json',TEST_TIMEOUT:'1'}
const cases=process.argv.slice(2)
const defaultTests=['connection','presence','drafts','visitor','runtime','ops','live','channels','support','experience','providers','identity','origin']
const allowed=[...defaultTests,'https','load','soak']
if(cases.some(c=>!allowed.includes(c)))throw Error('Unknown test')
async function launch(test){
 const testEnv={...env}
 if(test==='identity')testEnv.RESOLVA_CONFIG='.providers.identity-'+name+'.json'
 if(test==='origin')testEnv.RESOLVA_ORIGIN='https://resolva.example.com'
 if(test==='https')testEnv.RESOLVA_ORIGIN='https://127.0.0.1:4343'
 const srv=spawn(process.execPath,['server.cjs'],{env:testEnv,windowsHide:true,stdio:['ignore','pipe','inherit']})
 const closed=once(srv,'exit')
 try{
  const started=new Promise((resolve,reject)=>{
   srv.stdout.on('data',chunk=>{if(chunk.toString().includes('Resolva http'))resolve()})
   srv.once('exit',()=>reject(Error('Stage stopped')))
   setTimeout(()=>reject(Error('Stage timeout')),10000).unref()
  })
  await started
  console.log('Stage:',test)
  const child=spawn(process.execPath,['tests/'+test+'-test.cjs'],{env:testEnv,windowsHide:true,stdio:'inherit'})
  const [code]=await once(child,'exit')
  if(code!==0)throw Error(test+' failed')
 }finally{
  if(srv.exitCode===null)srv.kill()
  await closed
 }
}
;(async()=>{
 await db.connect()
 let created=false
 try{
  await db.query('CREATE DATABASE '+name+' TEMPLATE template0')
  created=true
  for(const c of cases.length?cases:defaultTests)await launch(c)
 }finally{
  try{
   if(created&&/^resolva_stage_[a-f0-9]{16}$/.test(name))await db.query('DROP DATABASE '+name+' WITH (FORCE)')
  }finally{await db.end()}
 }
})().catch(e=>{console.error(e.message);process.exitCode=1})
