const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const folder=path.resolve(process.argv[2]||'.')
const manifest=JSON.parse(fs.readFileSync(path.join(folder,'manifest.json'),'utf8'))
let failed=false
for(const entry of manifest){
 if(typeof entry.file!=='string'||!entry.file||/[\\\\:]/.test(entry.file)||path.posix.isAbsolute(entry.file)||entry.file.split('/').some(part=>!part||part==='.'||part==='..'))throw Error('Invalid manifest path')
 const file=path.join(folder,entry.file)
 const hash=fs.existsSync(file)?crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'):''
 if(hash!==entry.sha256){console.error('Mismatch:',entry.file);failed=true}
}
console.log(failed?'Package verification failed':'Package verified: '+manifest.length+' files')
if(failed)process.exitCode=1
