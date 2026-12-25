const fs=require('fs'), icons=require('lucide')
const read=p=>fs.readFileSync(p,'utf8')
const body=read('workspace.template').replace('<!-- pages -->',read('pages.template')),js=read('identity-settings.js')+'\n'+read('mail-settings.js')+'\n'+read('connection.js')+'\n'+read('presence.js')+'\n'+read('drafts.js')+'\n'+read('rendering.js')+'\n'+read('operations.js')+'\n'+read('usability.js')+'\n'+read('account.js')+'\n'+read('workbench.js')+'\n'+read('support.js')+'\n'+read('words.js')+'\n'+read('features.js')+'\n'+read('live.js')+'\n'+read('app.js')
new (require('node:vm').Script)(read('languages.js')+'\n'+js)
const glyphs={}
for(const [,key] of (body+js).matchAll(/\b([A-Z][a-zA-Z0-9]*)\b/g))if(Array.isArray(icons[key]))glyphs[key]=icons[key]
const runtime=read('node_modules/vue/dist/vue.global.prod.js')
fs.writeFileSync('Resolva.html',`<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Resolva · Inbox</title><style>${read('style.css')+read('pages.css')+read('usability.css')}</style><div id="app" v-cloak>${body}</div><script>${runtime}</script><script>const glyphs=${JSON.stringify(glyphs)};\n${read('languages.js')}\n${js}</script></html>`)


