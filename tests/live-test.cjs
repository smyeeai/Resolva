const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base='http://127.0.0.1:'+(process.env.PORT||4317)+'/',id=crypto.randomUUID(),password=crypto.randomUUID()
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 const errors=[]
 async function page(){
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  p.setDefaultTimeout(4200)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)console.log(r.url().split('/').pop(),r.status())})
  return p
 }
 async function signup(org){
  const p=await page()
  await p.goto(base+'#register')
  await p.fill('input[type=email]',org+id+'@example.com')
  await p.fill('input[type=password]',password)
  await p.fill('.entrance label:last-of-type input',org)
  await p.click('.primary')
  await p.waitForSelector('.empty a')
  return p
 }
 async function api(p,action,body={}){
  return p.evaluate(async ({action,body})=>{
   const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   return {status:r.status,data:r.ok?await r.json():null}
  },{action,body})
 }
 try{
 const a=await signup('Alpha'),b=await signup('Beta'),v=await page()
 const link=await a.getAttribute('.empty a','href')
 await v.goto(link)
 const send=async text=>{await v.fill('form input',text);await v.click('form button')}
 await send('hello-live')
 await a.waitForSelector('.bubble')
 const c=(await api(a,'read')).data.chats[0]
 await a.click('.row')
 await a.waitForTimeout(200)
 assert.equal((await api(a,'read')).data.chats[0].seen,c.messages[0].id)
 assert.equal((await api(a,'edit',{id:c.id,last:c.messages[0].id,state:2,due:new Date(Date.now()+1500).toISOString()})).status,200)
 await a.waitForSelector('.head .s2')
 await a.waitForSelector('.head .s0',{timeout:8500})
 assert.equal((await api(b,'read')).data.chats.length,0)
 assert.equal((await api(b,'edit',{id:c.id,owned:true})).status,404)
 assert.equal((await api(b,'send',{id:c.id,body:'test',nonce:id})).status,404)
 await a.click('.tabs button:nth-child(2)')
 await a.fill('textarea','internal-only')
 await a.click('.send button')
 await a.waitForSelector('.kind2')
 await a.click('.tabs button')
 await a.fill('textarea','agent-response')
 await a.click('.send button')
 await v.getByText('agent-response').waitFor()
 await v.reload();await v.getByText('agent-response').waitFor()
 assert(!((await v.innerText('section')).includes('internal-only')))
 const guest=await page();await guest.goto(link);await guest.waitForSelector('form button:enabled')
 assert(!(await guest.innerText('section')).includes('hello-live'))
 await a.click('.resolve')
 await a.waitForSelector('.head .s3')
 await send('reopen')
 await a.waitForSelector('.head .s0')
 const changes={id:c.id,body:'once',nonce:id,note:true}
 await Promise.all([api(a,'send',changes),api(a,'send',changes)])
 assert.equal((await api(a,'read')).data.chats[0].messages.filter(m=>m.body==='once').length,1)
 await a.reload();await a.getByText('agent-response',{exact:true}).first().waitFor()
 await a.click('.profile');await a.click('.view .link')
 await a.waitForSelector('input[type=email]')
 assert.equal((await api(a,'read')).status,401)
 await a.fill('input[type=email]','Alpha'+id+'@example.com')
 await a.fill('input[type=password]',password)
 await a.click('.primary')
 await a.waitForSelector('.bubble')
 assert.deepEqual(errors,[])
 console.log('PASS two workspaces, visitor isolation, notes, realtime, re-open, duplicate, logout, login')
 }finally{await browser.close()}
})()

