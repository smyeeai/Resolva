const fs=require('node:fs'),{spawn}=require('node:child_process')
const crypto=require('node:crypto'),path=require('node:path')
const file='backups/verified.json'
let running=false,retry=0
let copying=false,nextCopy=0
function copyLatest(){
 const destination=process.env.RESOLVA_BACKUP_COPY_DIR
 const now=Date.now(),backup=status()
 if(!destination||copying||running||now<nextCopy||!backup.file||!backup.verified)return
 const name=path.basename(backup.file)
 if(!/^resolva-[0-9TZ-]+\.rvb$/.test(name))return
 const target=crypto.createHash('sha256').update(destination).digest('hex')
 if(backup.copy?.state==='passed'&&backup.copy.file===backup.file&&backup.copy.target===target)return
 copying=true
 const child=spawn(process.execPath,['copy-backup.cjs',name,destination],{windowsHide:true,stdio:'ignore',timeout:120000})
 child.on('error',()=>console.error('Backup copy worker did not start'))
 child.on('close',code=>{
  copying=false
  nextCopy=Date.now()+(code===0?60000:300000)
  try{
   fs.mkdirSync('backups',{recursive:true})
   fs.writeFileSync('backups/copy-status.json',JSON.stringify({file:backup.file,target,finished:Date.now(),state:code===0?'passed':'failed'}))
  }catch{console.error('Backup copy status could not be saved')}
 })
}
let verification={state:'idle'}
const resultsFile='backups/restore-checks.json'
function results(){
 try{return JSON.parse(fs.readFileSync(resultsFile,'utf8'))}catch{return {}}
}
function record(name,state,signature){
 const checks=results()
 checks[name]={state,signature,finished:Date.now()}
 fs.mkdirSync('backups',{recursive:true})
 fs.writeFileSync(resultsFile+'.tmp',JSON.stringify(checks))
 fs.renameSync(resultsFile+'.tmp',resultsFile)
}
function signature(name){
 const stat=fs.statSync('backups/'+name)
 return stat.size+':'+stat.mtimeMs
}
function verify(name){
 if(verification.state==='running'||running)throw Error('Backup worker busy')
 if(typeof name!=='string'||!/^resolva-[0-9TZ-]+\.rvb$/.test(name)||!inventory().files.some(f=>f.name===name))throw Error('Invalid backup')
 verification={name,state:'running',started:Date.now()}
 const original=signature(name)
 const child=spawn(process.execPath,['backup.cjs','backups/'+name],{windowsHide:true,stdio:'ignore'})
 child.on('error',()=>{verification={name,state:'failed',finished:Date.now()}})
 child.on('close',code=>{
  let state='failed'
  try{
   if(code===0&&signature(name)===original)state='passed'
   record(name,state,original)
  }catch{state='failed'}
  verification={name,state,finished:Date.now()}
 })
 return verification
}
function status(){
 let copy=null
 try{copy=JSON.parse(fs.readFileSync('backups/copy-status.json','utf8'))}catch{}
 const destination=process.env.RESOLVA_BACKUP_COPY_DIR
 const target=destination?crypto.createHash('sha256').update(destination).digest('hex'):null
 if(!target||copy?.target!==target)copy=null
 try{return {...JSON.parse(fs.readFileSync(file,'utf8')),copy,copyEnabled:!!process.env.RESOLVA_BACKUP_COPY_DIR}}catch{return {copy,copyEnabled:!!process.env.RESOLVA_BACKUP_COPY_DIR}}
}
function inventory(days=30){
 if(!Number.isInteger(days)||days<1||days>3650)throw Error('Invalid retention period')
 const folder='backups',now=Date.now(),checks=results()
 const files=fs.existsSync(folder)?fs.readdirSync(folder,{withFileTypes:true})
  .filter(entry=>entry.isFile()&&/^resolva-[0-9TZ-]+\.rvb$/.test(entry.name))
  .map(entry=>{
   const stat=fs.statSync(folder+'/'+entry.name)
   const check=checks[entry.name]
   const valid=check&&check.signature===stat.size+':'+stat.mtimeMs
   return {name:entry.name,bytes:stat.size,modified:stat.mtimeMs,expired:now-stat.mtimeMs>days*86400000,
    check:valid?{state:check.state,finished:check.finished}:null}
  }).sort((a,b)=>b.modified-a.modified):[]
 return {days,count:files.length,bytes:files.reduce((s,f)=>s+f.bytes,0),expired:files.filter(f=>f.expired).length,files:files.slice(0,100)}
}
function tick(){
 const now=Date.now()
 if(!running&&verification.state!=='running')copyLatest()
 if(copying||running||verification.state==='running'||now<retry||now-(status().verified||0)<86400000)return
 running=true
 const child=spawn(process.execPath,['backup.cjs'],{windowsHide:true,stdio:'ignore'})
 child.on('error',()=>console.error('Backup worker did not start'))
 child.on('close',code=>{
  running=false
  if(code===0)return
  retry=Date.now()+3600000
  console.error('Backup verification failed')
  try{
   fs.mkdirSync('backups',{recursive:true})
   fs.writeFileSync(file,JSON.stringify({...status(),failed:Date.now()}))
  }catch{}
 })
}
module.exports={status,tick,inventory,verify,copyLatest,verification:()=>verification}
