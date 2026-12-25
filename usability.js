function refineWorkspace(options){
 const source=options.data,base={...options.methods}
 options.data=()=>({...source(),pendingFilters:blankFilters(),pendingQueue:0,invalidDue:false,incomingId:null,jumpId:null,viewport:innerWidth})
 const codes=['zh-Hans','en','es','fr','de','pt','zh-Hant','ja','ko']
 options.computed.firstVisit=function(){return this.live&&this.me&&!this.people.length&&!this.filter&&!this.q&&!this.narrowed&&!this.sliceBy}
 options.computed.previewCount=function(){
  return this.filtered(this.pendingFilters,this.pendingQueue,this.pendingQueue===this.filter).length
 }
 options.computed.visible=function(){return this.filtered(this.filters,this.filter,true)}
 options.watch.q=function(){
  if(this.page)return
  this.alignResults()
 }
 options.watch.note=function(){
  if(this.atBottom())this.scroll()
 }
 const mounted=options.mounted
 options.mounted=function(){
  mounted.call(this)
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)this.readIfVisible()})
  this.$refs.modal.addEventListener('close',()=>this.readIfVisible())
  const size=()=>{
   const pinned=this.atBottom()
   this.viewport=window.innerWidth
   document.documentElement.style.setProperty('--usable-height',(window.visualViewport?.height||innerHeight)+'px')
   if(pinned)this.scroll()
  }
  size()
  window.addEventListener('resize',size)
  window.visualViewport?.addEventListener('resize',size)
  window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!this.$refs.modal.open&&this.viewport<1310&&this.opened)this.opened=false
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!this.page&&!this.$refs.modal.open){
    e.preventDefault();this.reading=false;this.opened=this.viewport>=1310
    this.$nextTick(()=>this.$refs.lookup?.focus())
   }
  })
 }
 Object.assign(options.methods,{
  atBottom(){
   const el=this.$refs.history
   return !!el&&el.scrollHeight-el.scrollTop-el.clientHeight<36
  },
  readIfVisible(){
   const c=this.cur
   if(this.context||this.page||!c||document.hidden||this.$refs.modal.open||(this.viewport<1310&&this.opened)||(this.viewport<=730&&!this.reading)||!this.atBottom())return
   this.jumpId=null
   if(this.incomingId===c.id){this.notice='';this.incomingId=null}
   if(c.unread){
    c.unread=false
    api('edit',{id:c.id,seen:c.last}).catch(()=>{if(this.cur?.id===c.id&&this.cur.last===c.last)this.cur.unread=true})
   }
  },
  scroll(){
   this.jumpId=null
   this.$nextTick(()=>{
    const el=this.$refs.history
    if(el){el.scrollTop=el.scrollHeight;this.readIfVisible()}
   })
  },
  jump(){
   const c=this.people.find(v=>v.id===this.incomingId)
   if(c){this.pick(0);this.choose(c)}
   this.notice='';this.incomingId=null
  },
  toast(msg){this.incomingId=null;base.toast.call(this,msg)},
  alignResults(){
   if(!this.visible.includes(this.cur)){
    this.cur=this.visible[0];this.note=false;this.scroll()
   }
   if(!this.cur)this.reading=false
  },
  returnInbox(){
   this.reading=false
   if(this.viewport<1310)this.opened=false
   if(this.page)this.go(0)
   else this.pick(0)
   this.alignResults()
  },
  show(k){
   if(k===30){this.pendingFilters={...this.filters};this.pendingQueue=this.filter}
   if(k===16){this.due='';this.invalidDue=false}
   base.show.call(this,k)
  },
  filterApply(reset){
   if(!reset&&this.pendingFilters.since&&this.pendingFilters.until&&this.pendingFilters.since>this.pendingFilters.until)return
   if(reset)this.filters=blankFilters()
   else{
    if(this.filter!==this.pendingQueue)this.sliceBy=null
    this.filter=this.pendingQueue
    this.filters={...this.pendingFilters}
   }
   this.reading=false;this.alignResults();this.close()
  },
  resetSearch(){this.q='';this.sliceBy=null;this.filters=blankFilters();this.alignResults()},
  stamp(ms,list=false){
   const date=new Date(ms)
   const same=localDate(ms)===localDate(Date.now())
   const clock={hour:'2-digit',minute:'2-digit',hourCycle:'h23'}
   const day={month:'short',day:'numeric'}
   if(date.getFullYear()!==new Date().getFullYear())day.year='numeric'
   return date.toLocaleString(codes[this.locale],same?clock:list?day:{...day,...clock})
  },
  attribution(m,c){
   if(!m[0])return c.name
   const sender=m[4]&&m[4]!==this.me?m[4]:this.x('我')
   return m[0]===2?this.t(22)+' · '+sender:sender
  },
  queueName(k){return this.t(k>4?k+1:k)},
  navigateSettings(k){this.go(10);this.sectionId=k},
  isDraft(c){return c.draft.some(s=>s.trim())||c.files.some(Boolean)},
  submitKey(e){if(!e.isComposing&&e.keyCode!==229&&!e.repeat){e.preventDefault();this.send(false)}}
 })
}
