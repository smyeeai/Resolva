const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base='http://127.0.0.1:'+(process.env.PORT||4317)+'/',before=!!process.env.BEFORE
const dir='review/'
require('fs').mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 const errors=[],issues=new Set()
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.setDefaultTimeout(5000)
 await p.goto(base)
 const api=(action,b={},prefix='')=>p.evaluate(async({action,b,prefix})=>{
  const r=await fetch('/api/'+prefix+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
  if(!r.ok)throw Error(action+': '+r.status)
  return r.json()
 },{action,b,prefix})
 await api('register',{email:crypto.randomUUID()+'@example.com',password:crypto.randomUUID(),org:'Northstar'})
 const {code}=await api('read')
 const snap=name=>p.screenshot({path:dir+(before?'before-':'')+name+'.png'})
 await p.reload()
 await p.waitForSelector('.empty a')
 await snap('welcome');await p.setViewportSize({width:390,height:760});await snap('welcome-390');await p.setViewportSize({width:1440,height:900})
 await api('start',{name:'Sofía García'},code+'/')
 await api('send',{body:'Hola, ¿pueden confirmar si mi pedido llegará el viernes?',nonce:crypto.randomUUID()},code+'/')
 await p.waitForSelector('.bubble')
 await api('compose',{to:'customer-with-a-long-name@example.com',subject:'Return request',body:'Please confirm your order number.',nonce:crypto.randomUUID()})
 await p.locator('.row').nth(1).click()
 await p.fill('.composer textarea','Gracias por tu mensaje.')
 await p.click('.send button')
 await p.waitForSelector('.kind1')
 await api('send',{body:'Mi número de pedido es NS-28456.',nonce:crypto.randomUUID()},code+'/')
 await p.getByText('Mi número de pedido es NS-28456.',{exact:true}).last().waitFor()
 await snap('inbox')
 const state=fn=>p.evaluate(fn)
 const check=async name=>{
 const problems=await p.evaluate(()=>[...document.querySelectorAll('main,aside,header,.tabs,.tools,.composer,.list,.view,button,.fields,.options,.bubble,.member,.group,.content,footer,.head,.wrap,.by,.metrics,.title,.welcomeStart,.demoBar')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX!=='auto').map(e=>[e.className||e.tagName,e.scrollWidth-e.clientWidth]))
 for(const [cls,px] of problems)issues.add(name+' '+cls+' '+px)
 }
 if(!before){
  await p.fill('.composer textarea','draft A')
  await p.fill('.search input','Return request')
  await p.waitForFunction(()=>document.querySelector('.head strong')?.textContent.includes('customer-with'))
  await p.fill('.search input','zzzz-no-results')
  assert.equal(await p.locator('article').count(),0)
  await p.fill('.search input','')
  await p.locator('.row').first().click()
  assert.equal(await p.inputValue('.composer textarea'),'draft A')
  await p.click('.list header button:first-of-type')
  await p.locator('dialog input[type=checkbox]').first().check()
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.row').count(),2)
  await p.locator('.row').first().click()
  await p.locator('.composer textarea').evaluate(el=>el.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Enter',ctrlKey:true,isComposing:true})))
  assert.equal(await p.inputValue('.composer textarea'),'draft A')
  await p.fill('.composer textarea','')
 }
 const vm=async (key,value)=>p.evaluate(([k,v])=>{document.querySelector('#app').__vue_app__._container._vnode.component.proxy[k]=v},[key,value])
 for(const width of [1440,1024,820,390,320]){
  await p.setViewportSize({width,height:width<400?760:900})
  await p.emulateMedia({colorScheme:width===820?'dark':'light'})
  await vm('page',0);await vm('reading',true)
  await vm('locale',0)
  if(width===390||width===820)await snap('chat-'+width)
  for(let i=0;i<9;i++){
    await vm('locale',i)
    await check(width+'-'+i+'-chat')
  }
  await vm('reading',false)
  for(let i=0;i<9;i++){
   await vm('locale',i)
   await check(width+'-'+i+'-list')
  }
  for(const k of [8,9,10]){
   await vm('page',k)
   for(let i=0;i<9;i++){
    await vm('locale',i)
    for(const idx of (k===10?[0,1,2,3,4]:[0])){
     await vm('sectionId',idx)
     await check(width+'-'+i+'-'+k+'-'+idx)
    }
   }
  }
 }
 if(!before){
  await vm('locale',0);await vm('page',0);await vm('reading',true)
  await p.setViewportSize({width:390,height:365})
  await p.focus('.composer textarea')
  await p.fill('.composer textarea','test')
  await p.waitForFunction(()=>document.querySelector('.send button')?.getBoundingClientRect().bottom<=innerHeight)
  for(let i=0;i<7;i++)await api('send',{body:'Earlier message '+i,nonce:crypto.randomUUID()},code+'/')
  await p.getByText('Earlier message 6',{exact:true}).last().waitFor()
  await p.locator('.history').evaluate(el=>el.scrollTop=0)
  await api('send',{body:'Final message',nonce:crypto.randomUUID()},code+'/')
  await p.waitForSelector('.jumpNew')
  assert.equal(await state(()=>document.querySelector('.history').scrollTop),0)
  await p.click('.jumpNew')
  await p.waitForFunction(()=>{const e=document.querySelector('.history');return e.scrollHeight-e.clientHeight-e.scrollTop<5})
  assert.equal(await p.inputValue('.composer textarea'),'test')
  await p.keyboard.press('Control+k')
  await p.waitForFunction(()=>document.activeElement===document.querySelector('.list .search input'))
  await p.setViewportSize({width:390,height:760})
  await p.locator('.row').first().click()
  await p.click('.tabs button:nth-child(2)')
  await p.fill('.composer textarea','内部备注')
  await p.waitForFunction(()=>{const e=document.querySelector('.history');return e.scrollHeight-e.scrollTop-e.clientHeight<4});await snap('note-390')
  await p.click('.tabs button:first-child')
  assert.equal(await p.inputValue('.composer textarea'),'test')
 }
 console.log('Issues:',issues.size,[...issues].slice(0,18),'errors',errors.slice(0,4))
 require('fs').writeFileSync(dir+(before?'baseline':'checks')+'.json',JSON.stringify({widths:[1440,1024,820,390,320],languages:9,issues:[...issues],errors},null,2))
 if(!before){assert.equal(errors.length,0);assert.equal(issues.size,0)}
 }finally{await browser.close()}
})()
