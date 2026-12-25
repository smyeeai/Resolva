function refinePresence(options){
 const initial=options.data
 let chatId=null,lastInput=0,lastSend=0,chain=Promise.resolve(),version=0
 options.data=()=>({...initial(),typingPeers:[]})
 options.computed.currentTypists=function(){return this.typingPeers.filter(p=>p.chat===this.cur?.id)}
 const mounted=options.mounted
 const watch=(key,fn)=>{
  const previous=options.watch[key]
  options.watch[key]=function(...args){previous?.apply(this,args);fn.apply(this,args)}
 }
 watch('cur.id',function(){this.stopTyping()})
 watch('note',function(){this.stopTyping()})
 watch('page',function(){this.stopTyping()})
 options.mounted=function(){
  mounted.call(this)
  setInterval(()=>{
   if(chatId&&(Date.now()-lastInput>8000||document.hidden||document.activeElement!==this.$refs.field||this.note||this.page||!this.cur?.draft[0]?.trim()))this.stopTyping()
   else if(chatId&&Date.now()-lastSend>4000)this.announceTyping(true)
  },1000)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stopTyping()})
  window.addEventListener('pagehide',()=>{
   if(chatId)fetch('/api/typing',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:chatId,active:false}),keepalive:true}).catch(()=>{})
  })
 }
 Object.assign(options.methods,{
  announceTyping(active){
   const id=chatId,n=++version
   if(!id)return
   lastSend=Date.now()
   chain=chain.catch(()=>{}).then(()=>{
    if(active&&n!==version)return
    return api('typing',{id,active})
   }).catch(()=>{})
  },
  stopTyping(){if(chatId)this.announceTyping(false);chatId=null},
  typingInput(){
   if(this.note||this.page||!this.cur?.draft[0]?.trim()){this.stopTyping();return}
   lastInput=Date.now()
   if(chatId!==this.cur.id){this.stopTyping();chatId=this.cur.id;lastSend=0}
   if(Date.now()-lastSend>1000)this.announceTyping(true)
  }
 })
}
