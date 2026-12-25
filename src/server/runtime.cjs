const {monitorEventLoopDelay}=require('node:perf_hooks')
const fs=require('node:fs')
module.exports=function runtime(pool){
 const histogram=monitorEventLoopDelay({resolution:20})
 histogram.enable()
 const started=Date.now(),tasks={}
 let requests=0,errors=0,lastError=null
 const duration=[]
 const samples=[]
 function disk(){
  try{
   const stat=fs.statfsSync(process.cwd())
   return {freeGiB:Math.round(stat.bavail*stat.bsize/1073741824*10)/10,
    totalGiB:Math.round(stat.blocks*stat.bsize/1073741824*10)/10,
    low:stat.bavail*stat.bsize<1073741824}
  }catch{return {unavailable:true}}
 }
 const historyFile='metrics/memory.json'
 const persistent=!process.env.RESOLVA_STAGE
 let history=[],historyError=false
 const cutoff=()=>Date.now()-7*86400000
 if(persistent){
  try{
   const parsed=JSON.parse(fs.readFileSync(historyFile,'utf8'))
   if(Array.isArray(parsed))history=parsed.filter(p=>Number.isFinite(p.at)&&p.at>=cutoff()).slice(-10080)
  }catch(e){if(e.code!=='ENOENT')historyError=true}
 }
 function memory(){
  const usage=process.memoryUsage()
  const mib=n=>Math.round(n/1048576)
  const point={at:Date.now(),rss:mib(usage.rss),heapUsed:mib(usage.heapUsed),heapTotal:mib(usage.heapTotal),external:mib(usage.external),buffers:mib(usage.arrayBuffers)}
  return point
 }
 function sample(){
  const point=memory()
  samples.push(point)
  if(samples.length>720)samples.shift()
  if(persistent){
   history.push(point)
   history=history.filter(p=>p.at>=cutoff()).slice(-10080)
   try{
    fs.mkdirSync('metrics',{recursive:true})
    fs.writeFileSync(historyFile+'.tmp',JSON.stringify(history))
    fs.renameSync(historyFile+'.tmp',historyFile)
    historyError=false
   }catch{historyError=true}
  }
  return point
 }
 sample()
 setInterval(sample,60000).unref()
 async function task(name,fn){
  const entry=tasks[name]||={}
  if(entry.running)return
  entry.running=true
  try{await fn();entry.success=Date.now();entry.failed=null}
  catch(e){entry.failed=Date.now();throw e}
  finally{entry.running=false}
 }
 function watch(res){
  const start=performance.now()
  res.once('finish',()=>{
   requests++
   if(res.statusCode>=500){errors++;lastError=Date.now()}
   duration.push(performance.now()-start)
   if(duration.length>200)duration.shift()
  })
 }
 async function health(){
  try{
   await pool.query({text:'SELECT 1',query_timeout:2000})
   return true
  }catch{return false}
 }
 function snapshot(){
  const sorted=[...duration].sort((a,b)=>a-b)
  return {started,uptimeSeconds:Math.round((Date.now()-started)/1000),requests,errors,lastError,
   p95ms:Math.round(sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]||0),
   memoryMiB:Math.round(process.memoryUsage().rss/1048576),memoryCurrent:memory(),memorySamples:[...samples],
   memoryHistory: persistent?[...history]:[...samples],memoryHistoryError:historyError,
   eventLoopP99ms:Math.round(histogram.percentile(99)/1000000),
   database:{active:pool.totalCount-pool.idleCount,waiting:pool.waitingCount},disk:disk(),tasks}
 }
 return {task,watch,health,snapshot}
}
