const {chromium}=require('playwright'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 try{
 for(const size of [192,512]){
  const p=await browser.newPage({viewport:{width:size,height:size}})
  await p.setContent('<style>body{margin:0}svg{width:100vw;height:100vh}</style>'+fs.readFileSync('brand.svg','utf8'))
  await p.screenshot({path:'icon'+size+'.png',omitBackground:true})
 }
 for(const [width,height,name] of [[1440,924,'showcase'],[390,880,'mobile']]){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1.5})
  await p.goto(require('url').pathToFileURL(require('path').resolve('Resolva.html')).href)
  await p.locator('.row').first().click({timeout:3000})
  await p.locator('main').screenshot({path:name+'.png'})
 }
 }finally{await browser.close()}
})()
