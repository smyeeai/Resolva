const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const target=process.argv[2]||'original'
const folder=path.resolve('design/unslop')
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const source=target==='original'?'Resolva.html':'design/unslop/Resolva-unslop.html'
  const page=await browser.newPage({viewport:{width:1440,height:960},colorScheme:'light'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(path.resolve(source)).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.locator('.row').first().click()
  await page.evaluate(()=>document.querySelector('#app').__vue_app__._container._vnode.component.proxy.scroll())
  await page.screenshot({path:folder+'/'+target+'-desktop.png'})
  await page.setViewportSize({width:390,height:844})
  await page.evaluate(()=>document.querySelector('#app').__vue_app__._container._vnode.component.proxy.scroll())
  await page.screenshot({path:folder+'/'+target+'-mobile.png'})
  await page.click('.back')
  await page.screenshot({path:folder+'/'+target+'-list.png'})
  await page.setViewportSize({width:1440,height:960})
  await page.click('aside nav:last-of-type button:last-child')
  await page.screenshot({path:folder+'/'+target+'-settings.png'})
  await page.setViewportSize({width:820,height:1080})
  await page.emulateMedia({colorScheme:'dark'})
  await page.click('footer button:first-child')
  await page.locator('.row').first().click()
  await page.screenshot({path:folder+'/'+target+'-tablet.png'})
  console.log(target,errors)
  if(target!=='original'){
   const diagnostics=[]
   for(const width of [320,390,820,1440]){
    await page.setViewportSize({width,height:960})
    for(let locale=0;locale<9;locale++){
     await page.evaluate(n=>document.querySelector('#app').__vue_app__._container._vnode.component.proxy.locale=n,locale)
     const overflow=await page.evaluate(()=>[...document.querySelectorAll('.composer,.list,article>header,.tabs,.tools,.fields,footer')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className||e.tagName))
     if(overflow.length)diagnostics.push({width,locale,overflow})
    }
   }
   console.log('Layout',JSON.stringify(diagnostics),'CJK font',await page.evaluate(()=>document.fonts.check('14px ResolvaSC')))
   fs.writeFileSync(folder+'/checks.json',JSON.stringify({errors,diagnostics},null,2))
  }
 }finally{await browser.close()}
})()
