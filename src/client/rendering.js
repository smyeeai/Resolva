function refineRendering(options){
 let searchVersion=0,locateVersion=0,historyVersion=0
 const original=options.data
 options.data=()=>({...original(),messageLimit:50,rowLimit:50,renderingOlder:false,context:null,locating:false,remoteMatches:[],searchQuery:null,searching:false})
 options.computed.displayedMessages=function(){
  if(!this.cur)return []
  if(this.context?.chat===this.cur.id)return this.context.messages.map((m,i)=>({m:[m.kind,m.body,'',null,m.author,m.delivery,m.id,m.filename],pos:i,at:m.at}))
  const start=Math.max(0,this.cur.msg.length-this.messageLimit)
  return this.cur.msg.slice(start).map((m,i)=>({m,pos:start+i}))
 }
 options.computed.displayedRows=function(){return this.visible.slice(0,this.rowLimit)}
 options.watch['cur.id']=function(id,old){this.releaseHistory(old);this.messageLimit=50;this.context=null;locateVersion++;this.locating=false}
 options.watch.filter=function(){this.rowLimit=50}
 const search=options.watch.q
 options.watch.q=function(...args){this.context=null;locateVersion++;this.locating=false;this.rowLimit=50;search?.apply(this,args);this.remoteSearch(this.q)}
 options.watch.page=function(page){if(page){locateVersion++;this.locating=false;this.context=null;this.people.forEach(c=>this.releaseHistory(c.id))}}
 Object.assign(options.methods,{
  releaseHistory(id){
   historyVersion++
   const c=this.people.find(v=>v.id===id)
   if(!c||c.messages.length<=50)return
   c.messages=c.messages.slice(-50)
   c.msg=c.msg.slice(-50)
   const keep=new Set(c.messages.map(m=>m.id))
   for(const key of Object.keys(this.suggestions))if(!keep.has(+key))delete this.suggestions[key]
  },
  async locate(focus){
   if(this.locating)return
   if(!this.cur||!this.q.trim())return
   const id=this.cur.id,q=this.q,version=++locateVersion
   this.locating=true
   try{
    const result=await api('locate',{id,q,...(Number.isInteger(focus)?{focus}:{})})
    if(version!==locateVersion||id!==this.cur?.id||q!==this.q)return
    if(!result.focus){this.toast(this.x('未找到匹配消息'));return}
    this.context={chat:id,...result}
    await this.$nextTick()
    const el=this.$refs.history.querySelector('[data-message="'+result.focus+'"]')
    if(el){
     this.$refs.history.scrollTop=Math.max(0,el.offsetTop-this.$refs.history.clientHeight/3)
     el.focus({preventScroll:true})
    }
   }catch{this.toast('连接失败，请刷新重试')}
   finally{if(version===locateVersion)this.locating=false}
  },
  latestMessages(){locateVersion++;this.locating=false;this.context=null;this.releaseHistory(this.cur?.id);this.messageLimit=50;this.scroll()},
  async olderMessages(){
   if(this.renderingOlder)return
   this.renderingOlder=true
   const c=this.cur,id=c.id,el=this.$refs.history,version=historyVersion
   const height=el.scrollHeight,top=el.scrollTop
   try{
    if(this.messageLimit>=c.msg.length&&c.messages.length<c.message_count){
     const data=await api('history',{id,before:c.messages[0].id})
     if(version!==historyVersion)return
     const target=this.people.find(v=>v.id===id)
     if(!target)return
     const joined=new Map([...data.messages,...target.messages].map(m=>[m.id,m]))
     target.messages=[...joined.values()].sort((a,b)=>a.id-b.id)
     if(this.cur?.id!==id)target.messages=target.messages.slice(-50)
     target.msg=target.messages.map(m=>[m.kind,m.body,'',null,m.author,m.delivery,m.id,m.filename])
    }
    if(this.cur?.id!==id)return
    this.messageLimit+=50
    await this.$nextTick()
    if(this.cur?.id===id&&this.$refs.history===el)el.scrollTop=top+el.scrollHeight-height
   }catch{this.toast('连接失败，请刷新重试')}
   finally{this.renderingOlder=false}
  },
  async remoteSearch(q){
   const version=++searchVersion
   if(!q.trim()){this.searchQuery=q;this.remoteMatches=[];this.searching=false;return}
   this.searching=true
   try{
    const {ids}=await api('search',{q})
    if(version!==searchVersion)return
    this.searchQuery=q;this.remoteMatches=ids;this.alignResults()
   }catch{if(version===searchVersion)this.toast('连接失败，请刷新重试')}
   finally{if(version===searchVersion)this.searching=false}
  },
  moreRows(){this.rowLimit+=50}
 })
}
