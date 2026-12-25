const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {Client}=require('pg'),{generateVAPIDKeys}=require('web-push')
const bundle=path.resolve(process.argv[2]||'.')
if(!fs.existsSync(path.join(bundle,'manifest.json')))throw Error('Specify a trial package directory')
const name='resolva_stage_'+crypto.randomBytes(8).toString('hex')
const passwordFile=path.resolve('.db-password')
const db=new Client({host:'127.0.0.1',port:55437,database:'postgres',user:'resolva',password:fs.readFileSync(passwordFile,'utf8').trim()})
const directory=fs.mkdtempSync(path.join(process.cwd(),'trial-rehearsal-'))
let created=false,server
async function run(){
 await db.connect()
 await db.query('CREATE DATABASE '+name+' TEMPLATE template0')
 created=true
 for(const entry of fs.readdirSync(bundle,{withFileTypes:true})){
  if(entry.isFile())fs.copyFileSync(path.join(bundle,entry.name),path.join(directory,entry.name))
 }
 fs.writeFileSync(path.join(directory,'.push-keys'),JSON.stringify(generateVAPIDKeys()),{flag:'wx'})
 const origin='http://127.0.0.1:4329'
 server=spawn(process.execPath,['server.cjs'],{cwd:directory,windowsHide:true,env:{...process.env,PORT:'4329',SMTP_PORT:'10329',RESOLVA_STAGE:name,RESOLVA_STAGE_PASSWORD_FILE:passwordFile,RESOLVA_ORIGIN:'',RESOLVA_CONFIG:'.providers.rehearsal.json'},stdio:['ignore','pipe','pipe']})
 let errors=''
 server.stderr.on('data',c=>errors+=c)
 await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('Startup timeout')),12000)
  server.stdout.on('data',c=>{if(c.toString().includes('Resolva http')){clearTimeout(timeout);resolve()}})
  server.once('exit',()=>{clearTimeout(timeout);reject(Error('Startup failed '+errors.slice(0,200)))})
 })
 assertStatus(await fetch(origin+'/healthz'),200)
 assertStatus(await fetch(origin+'/home'),200)
 assertStatus(await fetch(origin+'/'),200)
 const result=await fetch(origin+'/api/register',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email:'rehearsal@example.com',password:crypto.randomUUID(),org:'Rehearsal'})})
 assertStatus(result,200)
 const cookie=result.headers.get('set-cookie').split(';')[0]
 const read=await fetch(origin+'/api/read',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},body:'{}'})
 assertStatus(read,200)
 const data=await read.json()
 if(!data.admin||data.chats.length)throw Error('Expected fresh administrator workspace')
 console.log('PASS packaged startup, health, homepage, initial administrator and empty database')
}
function assertStatus(response,status){if(response.status!==status)throw Error('Unexpected HTTP '+response.status)}
;(async()=>{
 try{await run()}
 finally{
  if(server&&server.exitCode===null){const closed=once(server,'exit');server.kill();await closed}
  try{if(created)await db.query('DROP DATABASE '+name+' WITH (FORCE)')}
  finally{
   await db.end()
   if(path.dirname(directory)===process.cwd()&&path.basename(directory).startsWith('trial-rehearsal-'))fs.rmSync(directory,{recursive:true,force:true})
  }
 }
})().catch(e=>{console.error(e.message);process.exitCode=1})
