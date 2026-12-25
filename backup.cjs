// Database-only backup and restore drill. Never restore over the active database.
const fs=require('node:fs'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process')
const {Client}=require('pg'),assert=require('node:assert/strict')
process.chdir(__dirname)
const password=fs.readFileSync('.db-password','utf8').trim()
const db=database=>new Client({database,user:'resolva',password,host:'127.0.0.1',port:55437})
const tables=['accounts','chats','messages','feedback','reads','library','profiles','activity','mail_jobs','suppressed']
function tool(args,input){
 const r=spawnSync('docker',['compose','exec','-T','db',...args],{input,windowsHide:true,maxBuffer:512*1024*1024})
 if(r.error||r.status!==0)throw Error(r.error?.message||r.stderr.toString().slice(0,250))
 return r.stdout
}
async function counts(client,expected){
 const result={}
 for(const t of tables)if(!expected||Object.hasOwn(expected,t))result[t]=(await client.query('SELECT count(*)::text AS n FROM '+t)).rows[0].n
 result.bytes=(await client.query('SELECT coalesce(sum(octet_length(payload)),0)::text AS n FROM messages')).rows[0].n
 return result
}
async function backup(client){
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
 const snapshot=(await client.query('SELECT pg_export_snapshot() AS id')).rows[0].id
 const expected=await counts(client)
 const dump=tool(['pg_dump','-U','resolva','-d','resolva','-Fc','--no-owner','--snapshot='+snapshot,...['sessions','subscriptions','invites'].map(t=>'--exclude-table-data=public.'+t)])
 await client.query('COMMIT')
 const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12)
 const cipher=crypto.createCipheriv('aes-256-gcm',crypto.scryptSync(password,salt,32),iv)
 const content=Buffer.concat([cipher.update(JSON.stringify(expected)+'\n'),cipher.update(dump),cipher.final()])
 fs.mkdirSync('backups',{recursive:true})
 const file='backups/resolva-'+new Date().toISOString().replace(/[:.]/g,'-')+'.rvb'
 fs.writeFileSync(file,Buffer.concat([salt,iv,cipher.getAuthTag(),content]),{flag:'wx',mode:0o600})
 console.log('Backup',file)
 return file
}
async function check(client,file,keep){
 const data=fs.readFileSync(file)
 const decipher=crypto.createDecipheriv('aes-256-gcm',crypto.scryptSync(password,data.subarray(0,16),32),data.subarray(16,28))
 decipher.setAuthTag(data.subarray(28,44))
 const payload=Buffer.concat([decipher.update(data.subarray(44)),decipher.final()])
 const offset=payload.indexOf(10),expected=JSON.parse(payload.subarray(0,offset))
 const name='resolva_restore_'+crypto.randomBytes(10).toString('hex')
 await client.query('CREATE DATABASE '+name+' TEMPLATE template0')
 const restored=db(name)
 let verified=false
 try{
  tool(['pg_restore','--exit-on-error','--no-owner','--no-privileges','-U','resolva','-d',name],payload.subarray(offset+1))
  await restored.connect()
  assert.deepEqual(await counts(restored,expected),expected)
  for(const table of ['sessions','subscriptions','invites'])assert.equal((await restored.query('SELECT 1 FROM '+table+' LIMIT 1')).rowCount,0)
  verified=true
  console.log('Verified',expected)
 }finally{
  await restored.end()
  if(keep&&verified)console.log('Restored to new database',name)
  else if(/^resolva_restore_[0-9a-f]{20}$/.test(name))await client.query('DROP DATABASE '+name)
 }
}
;(async()=>{
 const client=db('resolva')
 try{
  await client.connect()
  const file=process.argv[2]||await backup(client)
  await check(client,file,process.argv[3]==='--keep')
  if(!process.argv[2]){
   fs.writeFileSync('backups/verified.json',JSON.stringify({verified:Date.now(),file,failed:null}))
   const destination=process.env.RESOLVA_BACKUP_COPY_DIR
   if(destination){
    const copy=spawnSync(process.execPath,['copy-backup.cjs',require('node:path').basename(file),destination],{windowsHide:true,stdio:'ignore',timeout:120000})
    const target=crypto.createHash('sha256').update(destination).digest('hex')
    fs.writeFileSync('backups/copy-status.json',JSON.stringify({file,target,finished:Date.now(),state:copy.status===0?'passed':'failed'}))
   }
  }
 }finally{await client.end()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
