const assert=require('node:assert/strict'),net=require('node:net'),http=require('node:http'),fs=require('node:fs')
const {SMTPServer}=require('smtp-server'),{chromium}=require('playwright')
const port=Number(process.env.PORT),url='http://127.0.0.1:'+port+'/'
const file=process.env.RESOLVA_CONFIG
if(!file?.startsWith('.providers.test-')||fs.existsSync(file)||!port||port===4317)throw Error('Use isolated test config and test port')
const incoming=Buffer.from('From: Amy <amy@example.com>\r\nTo: admin@example.com\r\nSubject: Test\r\nMessage-ID: <test@example.com>\r\n\r\nHello there!\r\n')
let more=false,incremental=false,receiptAvailable=true
const imap=net.createServer(socket=>{
 socket.on('error',()=>{})
 const caps='IMAP4rev1 AUTH=PLAIN'
 socket.write('* OK [CAPABILITY '+caps+'] ready\r\n')
 let buffer='',auth=''
 socket.on('data',chunk=>{
  buffer+=chunk.toString()
  while(buffer.includes('\r\n')){
   const line=buffer.slice(0,buffer.indexOf('\r\n'));buffer=buffer.slice(line.length+2)
   if(auth){socket.write(auth+' OK authenticated\r\n');auth='';continue}
   const [tag,command]=line.split(' ')
   if(command==='AUTHENTICATE'){auth=tag;socket.write('+ \r\n');continue}
   if(command==='CAPABILITY')socket.write('* CAPABILITY '+caps+'\r\n')
   if(command==='LIST')socket.write('* LIST (\\HasNoChildren) "/" "INBOX"\r\n')
   if(command==='EXAMINE'||command==='SELECT')socket.write('* FLAGS (\\Seen)\r\n* '+(more?2:1)+' EXISTS\r\n* OK [UIDVALIDITY 1] valid\r\n* OK [UIDNEXT '+(more?3:2)+'] next\r\n')
   if(command==='UID'&&line.includes('SEARCH')){
    const last=sent.at(-1)||''
    const id=last.match(/Message-ID:\s*(<[^>]+>)/i)?.[1]
    socket.write('* SEARCH '+(receiptAvailable&&id&&line.includes(id)?'1':'')+'\r\n')
   }
   if(command==='UID'&&line.includes('FETCH 2:*')){
    incremental=true
    const next=incoming.toString().replace('test@example','next@example')
    socket.write('* 2 FETCH (UID 2 RFC822.SIZE '+next.length+' BODY[]<0> {'+next.length+'}\r\n'+next+')\r\n')
   }
   if(command==='UID'&&line.includes('FETCH 1 ')){
    const source=Buffer.from(sent.at(-1)||'')
    socket.write('* 1 FETCH (UID 1 RFC822.SIZE '+source.length+' BODY[]<0> {'+source.length+'}\r\n'+source.toString()+')\r\n')
   }
   if(command==='FETCH')socket.write('* 1 FETCH (UID 1 RFC822.SIZE '+incoming.length+' BODY[]<0> {'+incoming.length+'}\r\n'+incoming.toString()+')\r\n')
   socket.write(tag+' OK done\r\n')
  }
 })
})
const sent=[],requests=[]
const smtp=new SMTPServer({authOptional:true,disabledCommands:['AUTH','STARTTLS'],onData(stream,session,cb){
 let s='';stream.on('data',d=>s+=d);stream.on('end',()=>{sent.push(s);cb()})
}})
const ai=http.createServer(async(req,res)=>{
 let body='';for await(const c of req)body+=c
 requests.push(JSON.parse(body));res.end(JSON.stringify({choices:[{message:{content:'Suggested reply'}}]}))
})
const listen=(srv,port)=>new Promise(resolve=>srv.listen(port,'127.0.0.1',resolve))
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 try{
 await Promise.all([listen(imap,24143),listen(smtp,24025),listen(ai,24080)])
 const page=await browser.newPage({viewport:{width:390,height:844}})
 page.setDefaultTimeout(4500)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto(url)
 const post=(action,b={})=>page.evaluate(async({action,b})=>{
  const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
  return r.ok?r.json():r.status
 },{action,b})
 assert((await post('register',{email:crypto.randomUUID()+'@example.com',org:'Studio',password:crypto.randomUUID()})).ok)
 const user=await post('read')
 fs.writeFileSync(file,JSON.stringify({[user.mailbox]:{email:{address:'admin@example.com',password:'test',imapHost:'127.0.0.1',imapPort:24143,smtpHost:'127.0.0.1',smtpPort:24025},ai:{url:'http://127.0.0.1:24080',model:'test'}}}),{flag:'wx'})
 const settings=await post('mailsettings')
 assert(!('password' in settings))
 const config={address:'admin@example.com',user:'admin@example.com',password:'test',imapHost:'127.0.0.1',imapPort:24143,smtpHost:'127.0.0.1',smtpPort:24025}
 const checked=await post('mailsetup',config)
 assert.equal(checked.saved,true)
 assert.equal(sent.length,0)
 const failed=await post('mailsetup',{...config,smtpPort:24026})
 assert.equal(failed.saved,false);assert.equal(failed.smtp.ok,false)
 assert.equal((await post('mailsettings')).smtpPort,24025)
 assert.equal((await post('mailsettings')).hasPassword,true)
 console.log('PASS mail setup checks without sending, no password readback, failed checks preserve configuration')
 assert.deepEqual(await post('pull'),{added:1,skipped:0})
 assert.equal((await post('pull')).added,0)
 const chat=(await post('read')).chats[0]
 const id=chat.messages[0].id
 await post('send',{id:chat.id,body:'private',note:true,nonce:'note'})
 assert.equal((await post('assist',{id,language:'English',reply:true})).text,'Suggested reply')
 assert.equal(requests[0].messages[1].content,'Hello there!')
 assert.equal(await post('assist',{id:(await post('read')).chats[0].messages.at(-1).id,language:'English'}),404)
 assert.equal(requests.length,1)
 await post('send',{id:chat.id,body:'public response',last:(await post('read')).chats[0].messages.at(-1).id,nonce:'reply'})
 const mid=(await post('read')).chats[0].messages.at(-1).id
 const outcomes=await Promise.all([post('deliver',{id:mid}),post('deliver',{id:mid})])
 assert(outcomes.some(x=>x.status==='accepted')&&outcomes.includes(409))
 assert.equal(sent.length,1);assert(sent[0].includes('From: admin@example.com'));assert(!sent[0].includes('private'))
 console.log('PASS IMAP, dedup, AI scope, SMTP single delivery')
 const count=sent.length
 const trial=await post('emailsendtest',{to:'ignored@example.com'})
 assert.equal(trial.accepted,true)
 assert.equal(trial.address,user.email)
 assert.equal(sent.length,count+1)
 assert(sent.at(-1).includes(user.email))
 assert(!sent.at(-1).includes('ignored@example.com'))
 assert.equal((await post('emailreceipt')).found,true)
 receiptAvailable=false
 assert.equal((await post('emailreceipt')).found,false)
 receiptAvailable=true
 const inboxTrial=await post('inboxtest',{to:'ignored@example.com'})
 assert.equal(inboxTrial.address,'admin@example.com')
 assert(sent.at(-1).includes('admin@example.com'))
 assert.equal((await post('emailreceipt')).found,true)
 const beforeImport=(await post('read')).chats.length
 const imported=await post('emailimporttest')
 assert.equal(imported.imported,true)
 assert.equal((await post('read')).chats.length,beforeImport+1)
 assert.equal((await post('emailimporttest')).duplicate,true)
 assert.equal((await post('read')).chats.length,beforeImport+1)
 const progress=(await post('read')).acceptance
 assert(progress.sent&&progress.received)
 assert(progress.imported)
 const latest=await post('inboxtest')
 const fresh= (await post('read')).acceptance
 assert(fresh.sent)
 assert.equal(fresh.received,null)
 assert.equal(fresh.imported,null)
 assert.equal((await post('emailimporttest')).imported,true)
 assert.equal((await post('emailimporttest')).duplicate,true)
 await page.reload()
 await page.click('footer button:last-child')
 await page.click('[data-area="4"]')
 await page.locator('.acceptanceList').waitFor()
 assert.equal(await page.locator('.acceptanceList small').count(),4)
 await page.goto(url+'#settings');await page.reload()
 await page.waitForSelector('.categories')
 for(let i=0;i<9;i++){
  await page.selectOption('.group select',String(i))
  assert(await page.evaluate(()=>document.querySelector('.view').scrollWidth<=document.querySelector('.view').clientWidth))
 }
 await page.selectOption('.group select','0')
 await page.click('[data-area="4"]')
 await page.getByRole('button',{name:'配置客服邮箱',exact:true}).click()
 assert.equal(await page.inputValue('.mailSetup input[type=password]'),'')
 await page.getByRole('button',{name:'检测并保存',exact:true}).click()
 await page.locator('.mailResult').filter({hasText:'配置已保存'}).waitFor()
 assert.equal(await page.inputValue('.mailSetup input[type=password]'),'')
 await page.screenshot({path:'review/mail-setup.png'})

 await page.click('[data-area="3"]');await page.fill('input[placeholder="Studio"]','Acme')
 await page.fill('textarea[aria-label="欢迎语"]','Welcome!')
 await page.locator('.group:has(input[type=color])').getByText('保存设置',{exact:true}).click()
 await page.getByText('已保存',{exact:true}).waitFor()
 const visitor=await browser.newPage({locale:'es-ES'})
 await visitor.goto(url+'chat/'+user.code)
 await visitor.getByText('Welcome!').waitFor({timeout:4000})
 assert.equal(await visitor.innerText('strong'),'Acme')
 assert.equal(await visitor.innerText('form button'),'Enviar')
 await visitor.fill('form input','hola');await visitor.click('form button')
 await page.locator('.toast').filter({hasText:'新咨询'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS 9 locales, mobile settings, branding, Spanish chat and alerts')
 if(process.env.RESOLVA_STAGE){
  async function cycle(fail){
   const before=(await post('read')).mailJob?.checked
   assert.deepEqual(await post('autosync',{enabled:true}),{})
   for(let attempt=0;attempt<40;attempt++){
    await page.waitForTimeout(250)
    const status=(await post('read')).mailJob
    if(status.checked&&status.checked!==before){assert.equal(status.failed,fail);return}
   }
   throw Error('Mail sync timeout')
  }
  await cycle(false)
  const local=fs.readFileSync(file)
  fs.writeFileSync(file,local.toString().replace('24143','24144'))
  await page.waitForTimeout(100)
  await cycle(true)
  fs.writeFileSync(file,local);more=true
  await cycle(false)
  assert(incremental)
  assert.equal((await post('read')).mailJob.added,1)
  await post('autosync',{enabled:false})
  await page.click('[data-area="5"]')
  await page.locator('.view .member').filter({hasText:'开启同步'}).first().waitFor()
  console.log('PASS auto IMAP polling, failure alert, UID resume, operation history')
 }
 }finally{await browser.close();imap.close();smtp.close();ai.close();if(fs.existsSync(file))fs.unlinkSync(file)}
})()
