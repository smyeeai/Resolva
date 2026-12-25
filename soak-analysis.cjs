const fs=require('node:fs')
const path=require('node:path')
const directory=path.join(__dirname,'review')
const file=process.argv[2]||fs.readdirSync(directory).filter(f=>/^soak-result-[0-9]+\.json$/.test(f)).sort().at(-1)
if(!file||path.basename(file)!==file)throw Error('Provide a report filename from review')
const report=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8'))
if(!report.cycleResults?.length)throw Error('Report has no cycle results')
function trend(values){
 const n=values.length
 if(!n)return null
 const center=(n-1)/2,mean=values.reduce((a,b)=>a+b,0)/n
 const numerator=values.reduce((sum,v,i)=>sum+(i-center)*(v-mean),0)
 const denominator=values.reduce((sum,_,i)=>sum+(i-center)**2,0)
 return {samples:n,first:values[0],last:values.at(-1),change:values.at(-1)-values[0],
  perCycle:denominator?Math.round(numerator/denominator*100)/100:null}
}
const samples=report.cycleResults.map(c=>c.idleAfter?.at(-1)).filter(Boolean)
if(!samples.length)throw Error('Report has no idle samples')
const result={source:file,seconds:report.seconds,failures:report.failures,p95ms:report.p95ms,
 units:'MiB',idleEnd:Object.fromEntries(['heapUsed','heapTotal','rss','external','buffers'].map(k=>[k,trend(samples.map(s=>s[k]))]))}
const output=path.join(directory,file.replace('.json','-analysis.json'))
fs.writeFileSync(output,JSON.stringify(result,null,2))
console.log(JSON.stringify(result,null,2))
