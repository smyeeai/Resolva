const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const output=path.resolve('trial-package-'+crypto.randomBytes(4).toString('hex'))
fs.mkdirSync(output)
const files=[
 'server.cjs','src/server/runtime.cjs','src/server/providers.cjs','src/server/mail.cjs','src/server/mail-setup.cjs','src/server/identity.cjs',
 'src/server/team.cjs','src/server/support.cjs','src/server/attachment.cjs','src/server/attachment-scan.cjs','src/server/operations.cjs','src/server/mail-acceptance.cjs',
 'src/server/presence.cjs','src/server/scheduled-backup.cjs','backup.cjs','copy-backup.cjs','preflight.cjs',
 'src/server/channels.sql','src/server/support.sql','src/server/operations.sql','compose.yaml',
 'Resolva.html','visitor.html','home.html','Resolva-experience.html','widget.js',
 'sw.js','app.webmanifest','brand.svg','icon192.png','icon512.png','showcase.png','mobile.png',
 'package.json','package-lock.json','configure-local.ps1','Caddyfile.example'
]
const manifest=[]
for(const file of files){
 let data=fs.readFileSync(file)
 if(file==='package.json'){
  const pkg=JSON.parse(data)
  pkg.scripts={start:'node server.cjs',preflight:'node preflight.cjs',backup:'node backup.cjs'}
  data=Buffer.from(JSON.stringify(pkg,null,2))
 }
 fs.mkdirSync(path.dirname(path.join(output,file)),{recursive:true}); fs.writeFileSync(path.join(output,file),data)
 manifest.push({file,sha256:crypto.createHash('sha256').update(data).digest('hex')})
}
for(const file of ['trial-start.ps1','trial-init.ps1','verify-trial.cjs','docs/guides/试运行部署说明.md']){
 const data=fs.readFileSync(file)
 fs.mkdirSync(path.dirname(path.join(output,file)),{recursive:true}); fs.writeFileSync(path.join(output,file),data)
 manifest.push({file,sha256:crypto.createHash('sha256').update(data).digest('hex')})
}
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2))
console.log('Trial package:',output)
