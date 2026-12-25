const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
const port=Number(process.env.PORT||4317),url='http://127.0.0.1:'+port+'/'
const id=crypto.randomUUID(),password=crypto.randomUUID()
async function post(p,action,b={},code=''){
 return p.evaluate(async({action,b,code})=>{
  const r=await fetch('/api/'+(code?code+'/':'')+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
  return r.ok?await r.json():r.status
 },{action,b,code})
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 const errors=[]
 async function page(width=1440){
  const p=await browser.newPage({viewport:{width,height:860}})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(5500);await p.goto(url)
  return p
 }
 try{
 const a=await page(),b=await page(),v=await page(390),w=await page()
 for(const [p,prefix] of [[a,'A'],[b,'B']])assert((await post(p,'register',{email:prefix+id+'@example.com',org:prefix,password})).ok)
 const {code,agent}=await post(a,'read')
 await a.reload();await a.waitForSelector('.empty a')
 assert(await a.evaluate(async()=>!!(await navigator.serviceWorker.ready).active))
 assert.equal((await a.request.get(url+'app.webmanifest')).status(),200)
 await a.click('.profile')
 await a.click('[data-area="2"]');await a.fill('.entryTitle','Private snippet')
 await a.fill('.group:has(.entryTitle) textarea','My canned answer')
 await a.click('.group:has(.entryTitle) button')
 await a.getByText('Private snippet',{exact:false}).first().waitFor()
 const snippet=(await post(a,'read')).library[0]
 assert.equal(snippet.body,'My canned answer')
 assert.equal(await post(b,'remove',{id:snippet.id}),404)
 await post(a,'library',{public:true,locale:1,title:'Shipping',body:'3 days'})
 await post(a,'rules',{routing:true,sla:1})
 const guest=url+'chat/'+code
 await v.goto(guest);await w.goto(guest)
 await v.waitForSelector('form button:enabled');await w.waitForSelector('form button:enabled')
 await v.click('#help summary');await v.getByText('Shipping').click()
 assert((await v.innerText('#help')).includes('3 days'))
 assert.equal((await post(v,'read',{},code)).library.length,1)
 await v.setInputFiles('#attach',{name:'test.txt',mimeType:'text/plain',buffer:Buffer.from('upload')})
 await v.waitForSelector('#pending button');await v.click('form button')
 await v.waitForSelector('section p button')
 let chat=(await post(a,'read')).chats[0]
 assert.equal(chat.assignee,agent)
 const mid=chat.messages[0].id
 assert.equal(Buffer.from((await post(a,'file',{id:mid})).data,'base64').toString(),'upload')
 assert.equal(await post(b,'file',{id:mid}),404)
 assert.equal(await post(w,'file',{id:mid},code),404)
 await a.click('aside nav button')
 await a.click('.row');await a.click('.tools>button:first-child')
 await a.locator('dialog button').filter({hasText:'Private snippet'}).click()
 assert.equal(await a.inputValue('.composer textarea'),'My canned answer')
 await a.click('.tabs button:nth-child(2)')
 await a.setInputFiles('.tools input','icon192.png')
 await a.waitForSelector('.composer>.eml')
 await a.click('.send button')
 await a.waitForSelector('.kind2 .eml')
 chat=(await post(a,'read')).chats[0]
 assert.equal(await post(v,'file',{id:chat.messages.at(-1).id},code),404)
 await a.click('.tabs button:first-child')
 await a.locator('.composer textarea').evaluate((el,data)=>{
  const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],'screen.png',{type:'image/png'}))
  el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))
 },fs.readFileSync('icon192.png','base64'))
 await a.waitForSelector('.composer>.eml');await a.click('.send button')
 await v.getByText('screen.png ↓').waitFor()
 const download=v.waitForEvent('download');await v.getByText('screen.png ↓').click()
 assert(fs.readFileSync(await (await download).path()).equals(fs.readFileSync('icon192.png')))
 await a.click('.resolve')
 await v.click('[aria-label="5/5"]')
 await a.getByText('★ 5 / 5').waitFor()
 assert.equal(await post(v,'rate',{value:1},code),409)
 await v.fill('form input','reopen');await v.click('form button')
 await a.waitForSelector('.head .s0')
 assert.equal((await post(a,'read')).chats[0].rating,null)
 assert.equal((await post(a,'read')).ratings.at(-1).score,5)
 assert.equal(await post(a,'push',{subscription:{endpoint:'https://invalid.example.com',keys:{auth:'a',p256dh:'b'}}}),400)
 if(process.env.TEST_TIMEOUT==='1'){
  const {Client}=require('pg')
  const client=new Client({host:'127.0.0.1',port:55437,user:'resolva',database:process.env.RESOLVA_STAGE||'resolva',password:fs.readFileSync('.db-password','utf8').trim()})
  await client.connect()
  try{await client.query('UPDATE chats SET waiting=$1 WHERE id=$2 AND org=$3',[Date.now()-65000,chat.id,agent])}finally{await client.end()}
  await a.locator('.late').waitFor({timeout:9000})
 }
 assert.deepEqual(errors,[])
 console.log('PASS PWA, articles, replies, routing, file scope, clipboard, download, CSAT')
 }finally{await browser.close()}
})()
