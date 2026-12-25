const fs=require('fs'), icons=require('lucide')
const read=p=>fs.readFileSync(p,'utf8')
const body=read('src/client/workspace.template').replace('<!-- pages -->',read('src/client/pages.template')),js=read('src/client/identity-settings.js')+'\n'+read('src/client/mail-settings.js')+'\n'+read('src/client/connection.js')+'\n'+read('src/client/presence.js')+'\n'+read('src/client/drafts.js')+'\n'+read('src/client/rendering.js')+'\n'+read('src/client/operations.js')+'\n'+read('src/client/usability.js')+'\n'+read('src/client/account.js')+'\n'+read('src/client/workbench.js')+'\n'+read('src/client/support.js')+'\n'+read('src/client/words.js')+'\n'+read('src/client/features.js')+'\n'+read('src/client/live.js')+'\n'+read('src/client/app.js')
new (require('node:vm').Script)(read('src/client/languages.js')+'\n'+js)
const glyphs={}
for(const [,key] of (body+js).matchAll(/\b([A-Z][a-zA-Z0-9]*)\b/g))if(Array.isArray(icons[key]))glyphs[key]=icons[key]
const runtime=read('node_modules/vue/dist/vue.global.prod.js')
fs.writeFileSync('Resolva.html',`<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Resolva · Inbox</title><style>${read('src/client/style.css')+read('src/client/pages.css')+read('src/client/usability.css')}</style><div id="app" v-cloak>${body}</div><script>${runtime}</script><script>const glyphs=${JSON.stringify(glyphs)};\n${read('src/client/languages.js')}\n${js}</script></html>`)


