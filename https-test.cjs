const assert=require('node:assert/strict')
const fs=require('node:fs')
const http=require('node:http')
const https=require('node:https')
const path=require('node:path')
const crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {Client}=require('pg')
const {chromium}=require('playwright')

const origin='https://127.0.0.1:4343'
const database=process.env.RESOLVA_STAGE
assert.match(database||'',/^resolva_stage_[a-f0-9]{16}$/)
assert.equal(process.env.RESOLVA_ORIGIN,origin)
assert.equal(process.env.PORT,'4328')

const email='https-owner@example.com'
const password=crypto.randomUUID()
const db=new Client({host:'127.0.0.1',port:55437,database,user:'resolva',password:fs.readFileSync('.db-password','utf8').trim()})

async function seedOwner(){
 await db.connect()
 try{
  const salt=crypto.randomBytes(32).toString('hex')
  const hash=crypto.scryptSync(password,salt,64).toString('hex')
  const code=crypto.randomBytes(16).toString('hex')
  const mailbox=crypto.randomBytes(12).toString('hex')
  await db.query('INSERT INTO accounts(email,salt,hash,org,code,mailbox,verified) VALUES($1,$2,$3,$4,$5,$6,true)',[email,salt,hash,'HTTPS trial',code,mailbox])
 }finally{await db.end()}
}

function createProxy(key,cert){
 return https.createServer({key,cert},(req,res)=>{
  const headers={...req.headers,'x-forwarded-proto':'https'}
  const upstream=http.request({host:'127.0.0.1',port:4328,path:req.url,method:req.method,headers},response=>{
   res.writeHead(response.statusCode,response.headers)
   response.pipe(res)
  })
  upstream.on('error',()=>{
   if(!res.headersSent)res.writeHead(502)
   res.end()
  })
  res.on('close',()=>upstream.destroy())
  req.pipe(upstream)
 })
}

function probe(cert){
 return new Promise((resolve,reject)=>{
  https.get(origin+'/healthz',{ca:cert},res=>{
   res.resume()
   res.on('end',()=>resolve(res.statusCode))
  }).on('error',reject)
 })
}

;(async()=>{
 await seedOwner()
 let proxy,browser
 const folder=fs.mkdtempSync(path.join(process.cwd(),'.https-stage-'))
 const keyFile=path.join(folder,'key.pem'),certFile=path.join(folder,'cert.pem')
 try{
  const bundled='C:/Program Files/Git/mingw64/bin/openssl.exe'
  const openssl=process.env.RESOLVA_OPENSSL||(fs.existsSync(bundled)?bundled:'openssl')
  execFileSync(openssl,['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',keyFile,'-out',certFile],{stdio:'pipe',windowsHide:true})
  const key=fs.readFileSync(keyFile),cert=fs.readFileSync(certFile)
  proxy=createProxy(key,cert)
  proxy.listen(4343,'127.0.0.1')
  await once(proxy,'listening')
  assert.equal(await probe(cert),200)
  const publicKey=new crypto.X509Certificate(cert).publicKey.export({type:'spki',format:'der'})
  const pin=crypto.createHash('sha256').update(publicKey).digest('base64')
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--ignore-certificate-errors-spki-list='+pin]})
  const errors=[]
  const agent=await browser.newPage({viewport:{width:390,height:844}})
  agent.on('pageerror',error=>errors.push(error.message))
  await agent.goto(origin)
  await agent.fill('input[type=email]',email)
  await agent.fill('input[type=password]',password)
  await agent.click('.primary')
  await agent.waitForSelector('.welcomeStart')
  const session=(await agent.context().cookies(origin+'/api/read')).find(c=>c.name==='session')
  assert(session?.secure&&session.httpOnly)
  assert.equal(session.sameSite,'Strict')
  assert.equal(await agent.evaluate(()=>isSecureContext),true)
  await agent.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).active)
  const guestLink=await agent.getAttribute('.welcomeStart a','href')
  const visitor=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN'})
  visitor.on('pageerror',error=>errors.push(error.message))
  await visitor.goto(guestLink)
  await visitor.waitForSelector('form button:enabled')
  const visitorToken=(await visitor.context().cookies(guestLink.replace('/chat/','/api/')+'/read')).find(c=>c.name==='visitor')
  assert(visitorToken?.secure&&visitorToken.httpOnly)
  await visitor.fill('form input','HTTPS 测试咨询')
  await visitor.click('form button')
  await agent.locator('.row').filter({hasText:'HTTPS 测试咨询'}).click()
  await agent.fill('.composer textarea','HTTPS 客服回复')
  await agent.click('.send button:first-child')
  await visitor.getByText('HTTPS 客服回复',{exact:true}).waitFor()
  await agent.click('.resolve')
  await visitor.getByRole('button',{name:'5/5',exact:true}).click()
  await visitor.reload()
  await visitor.getByText('HTTPS 客服回复',{exact:true}).waitFor()
  await visitor.locator('#rate').filter({hasText:'5/5'}).waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS real TLS proxy, secure cookies, Service Worker, mobile viewport, bidirectional SSE and saved rating')
 }finally{
  if(browser)await browser.close()
  if(proxy){proxy.closeAllConnections();await new Promise(resolve=>proxy.close(resolve))}
  for(const file of [keyFile,certFile])if(fs.existsSync(file))fs.unlinkSync(file)
  fs.rmdirSync(folder)
 }
})().catch(error=>{console.error(error);process.exitCode=1})
