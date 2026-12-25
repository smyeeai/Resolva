const fs=require('node:fs'),crypto=require('node:crypto')
const {Client}=require('pg')
const {scan,settings}=require('./src/server/attachment-scan.cjs')
const db=new Client({host:'127.0.0.1',port:55437,database:'resolva',user:'resolva',password:fs.readFileSync('.db-password','utf8').trim(),connectionTimeoutMillis:3000})
;(async()=>{
 if(!settings().host)throw Error('Configure the scanner first')
 const results=[],started=new Date().toISOString()
 let last=0
 try{
  await db.connect()
  while(true){
   const {rows}=await db.query('SELECT id,payload FROM messages WHERE payload IS NOT NULL AND id>$1 ORDER BY id LIMIT 20',[last])
   if(!rows.length)break
   for(const row of rows){
    const status=await scan(row.payload)
    results.push({id:row.id,status})
    last=row.id
   }
  }
 }finally{await db.end()}
 const counts={}
 for(const r of results)counts[r.status]=(counts[r.status]||0)+1
 fs.mkdirSync('scan-reports',{recursive:true})
 const file='scan-reports/'+crypto.randomUUID()+'.json'
 fs.writeFileSync(file,JSON.stringify({started,finished:new Date().toISOString(),counts,results},null,2),{flag:'wx',mode:0o600})
 console.log(JSON.stringify({counts,report:file}))
 if(results.some(r=>r.status!=='clean'))process.exitCode=1
})().catch(e=>{console.error(e.code||e.message);process.exitCode=1})
