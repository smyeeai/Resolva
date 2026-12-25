function refineDrafts(options){
 const initial=options.data
 let key=null,saved={chats:{},compose:null},disabled=false,timer,restored=false
 options.data=()=>({...initial(),draftStored:false,draftStorageError:false})
 options.computed.draftSnapshot=function(){
  return JSON.stringify({
   chats:this.people.map(c=>({id:c.id,text:c.draft,pending:[0,1].map(i=>{
    const p=c.pending[i]
    return p&&!p.file?{body:p.body,nonce:p.nonce,done:!!p.done}:null
   })})),
   compose:{recipient:this.recipient,topic:this.topic,letter:this.letter,key:this.composeKey}
  })
 }
 options.watch.draftSnapshot=function(){
  if(!key||disabled)return
  clearTimeout(timer)
  timer=setTimeout(()=>this.saveDrafts(),200)
 }
 const mounted=options.mounted
 options.mounted=function(){
  mounted.call(this)
  window.addEventListener('pagehide',()=>this.saveDrafts())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.saveDrafts()})
 }
 Object.assign(options.methods,{
  draftSession(r){
   const current='resolva-drafts:'+r.code+':'+r.agent
   if(current===key)return
   key=current;restored=false
   saved={chats:{},compose:null};disabled=false
   try{
    const raw=JSON.parse(sessionStorage.getItem(key)||'null')
    if(raw?.expires>Date.now()&&raw.version===1){
     for(const [id,c] of Object.entries(raw.chats||{})){
      if(!/^[0-9]+$/.test(id)||!Array.isArray(c.text)||c.text.length!==2)continue
      if(c.text.every(t=>typeof t==='string'&&t.length<=4000)){
       saved.chats[id]={text:c.text,pending:[0,1].map(i=>{
        const p=c.pending?.[i]
        return p&&typeof p.body==='string'&&p.body===c.text[i].trim()&&typeof p.nonce==='string'&&p.nonce.length<=80?p:null
       })}
      }
     }
     const m=raw.compose
     if(m&&['recipient','topic','letter','key'].every(k=>typeof m[k]==='string'&&m[k].length<=4000))saved.compose=m
    }else sessionStorage.removeItem(key)
   }catch{this.draftStorageError=true}
  },
  restoredDraft(id){return saved.chats[id]?.text.slice()||['','']},
  restoredPending(id){
   const result={}
   saved.chats[id]?.pending.forEach((p,i)=>{if(p)result[i]={...p,file:null}})
   return result
  },
  restoreCompose(){
   if(restored)return
   restored=true
   const m=saved.compose
   if(m){this.recipient=m.recipient;this.topic=m.topic;this.letter=m.letter;this.composeKey=m.key}
  },
  saveDrafts(){
   if(!key||disabled)return
   try{
    const snapshot=JSON.parse(this.draftSnapshot)
    const valid=new Set(snapshot.chats.map(c=>String(c.id)))
    if(!this.loadingHistory)for(const id of Object.keys(saved.chats))if(!valid.has(id))delete saved.chats[id]
    for(const c of snapshot.chats){
     if(c.text.some(t=>t.trim())||c.pending.some(Boolean))saved.chats[c.id]={text:c.text,pending:c.pending}
     else delete saved.chats[c.id]
    }
    saved.compose=snapshot.compose.letter||snapshot.compose.recipient||snapshot.compose.topic?snapshot.compose:null
    const has=Object.keys(saved.chats).length||saved.compose
    if(has)sessionStorage.setItem(key,JSON.stringify({...saved,version:1,expires:Date.now()+86400000}))
    else sessionStorage.removeItem(key)
    this.draftStored=!!has;this.draftStorageError=false
   }catch{this.draftStorageError=true;this.draftStored=false}
  },
  clearDraftStorage(){
   clearTimeout(timer);disabled=true
   try{
    for(const k of Object.keys(sessionStorage))if(k.startsWith('resolva-drafts:'))sessionStorage.removeItem(k)
   }catch{}
   saved={chats:{},compose:null};this.draftStored=false
  }
 })
}
