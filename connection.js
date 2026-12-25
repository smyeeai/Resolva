function refineConnection(options){
 const initial=options.data,mounted=options.mounted
 options.data=()=>({...initial(),offline:!navigator.onLine,streamReady:false,retryingConnection:false,sending:null})
 options.computed.connectionLabel=function(){
  return this.offline?this.x('网络已断开，仍可编辑草稿'):this.x('实时连接恢复中')
 }
 options.computed.sendProblem=function(){
  if(!this.cur)return ''
  const i=+this.note,p=this.cur.pending[i],error=this.cur.sendErrors?.[i]
  if(error)return this.x(error)
  return p&&p.body===this.cur.draft[i].trim()?this.x('发送未确认，已保留草稿'):''
 }
 options.computed.canRetrySend=function(){
  return this.cur&&this.cur.pending[+this.note]&&(!this.cur.sendErrors?.[+this.note]||this.cur.sendErrors[+this.note]==='发送未确认，已保留草稿')
 }
 options.mounted=function(){
  mounted.call(this)
  window.addEventListener('offline',()=>{this.offline=true;this.streamReady=false;this.connected=false})
  window.addEventListener('online',()=>{this.offline=false;for(const c of this.people)for(let i=0;i<2;i++)if(c.sendErrors?.[i]==='网络已断开，仍可编辑草稿')c.sendErrors[i]='';if(this.me)this.retryConnection()})
 }
 Object.assign(options.methods,{
  async retryConnection(){
   if(this.retryingConnection||this.offline)return
   this.retryingConnection=true
   try{if(await this.sync())this.openEvents()}
   finally{this.retryingConnection=false}
  },
  retrySend(){return this.send(!!this.cur.pending[+this.note]?.done)}
 })
}
