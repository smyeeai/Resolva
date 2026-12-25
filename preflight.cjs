const fs=require('node:fs'),{Client}=require('pg')
const checks=[]
function check(name,ok){checks.push({name,ok:!!ok});console.log((ok?'PASS ':'FAIL ')+name)}
;(async()=>{
 check('Node 24+',Number(process.versions.node.split('.')[0])>=24)
 for(const file of ['Resolva.html','visitor.html','home.html','app.webmanifest','sw.js','.db-password','.push-keys'])check(file,fs.existsSync(file))
 const origin=process.env.RESOLVA_ORIGIN
 check('HTTPS origin configured',!!origin&&/^https:\/\/[^/]+$/.test(origin))
 check('Instance verification sender configured',!!require('./src/server/providers.cjs').identity()?.smtpHost)
 const status=require('./src/server/scheduled-backup.cjs').status()
 check('Verified backup within 48 hours',status.verified&&Date.now()-status.verified<172800000&&!status.failed)
 const db=new Client({host:'127.0.0.1',port:55437,user:'resolva',database:'resolva',password:fs.readFileSync('.db-password','utf8').trim(),connectionTimeoutMillis:3000})
 try{await db.connect();await db.query('SELECT 1');check('Database connection',true)}
 catch{check('Database connection',false)}
 finally{await db.end()}
 console.log('Readiness checks only. External mail, TLS, file scanning and phone delivery need actual-environment verification.')
 if(checks.some(c=>!c.ok))process.exitCode=1
})().catch(e=>{console.error(e.code||e.name);process.exitCode=1})
