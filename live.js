async function api(action,body={}){
 const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw r.status
 return r.json()
}
function configureLive(options){
 let events,seq=0,identity,bootstrap=true,beforePage,inFlight=null,queued=null,again=false
 const invitation=new URLSearchParams(location.hash.split('?')[1]).get('invite')||''
 const original=options.data,base=options.methods
 options.data=()=>({...original(),live:true,invitation,loadingHistory:true,reviewTarget:null,reviewNote:'',retentionReview:false,retentionDays:90,retentionRows:[],retentionNext:null,retentionListed:false,retentionPreview:null,readiness:null,memoryDays:1,backupDays:30,backupFiles:null,backupVerifying:false,runtimeInfo:null,opsLog:[],scopeInfo:null,eraseWord:'',erasePassword:'',opsError:'',mailJob:{},backup:null,webPush:false,pushKey:'',installHelp:false,routing:false,sla:0,ratings:[],library:[],entry:{title:'',body:'',locale:0,public:false},brand:{name:'',welcome:'',color:'#504be0'},brandDirty:false,sound:false,desktop:false,services:{},suggestions:{},target:0,pullResult:'',members:[],invites:[],admin:false,inviteEmail:'',inviteLink:'',inbox:'',smtpPort:0,embed:'',preview:'',letter:'',composeKey:'',people:[],cur:null,org:'',company:'',page:invitation||location.hash==='#register'?2:1,me:'',link:'',password:'',busy:false,connected:false})
 options.computed.readinessRows=function(){
  if(!this.readiness)return []
  const r=this.readiness,a=r.acceptance||{}
  const rows=[
   ['database','数据库',r.database],['https','HTTPS 来源',r.https],
   ['backup','备份校验',r.backup],['identity','账号验证码邮箱',r.identity],
   ['mailbox','客服邮箱配置',r.mailbox],['scan','附件扫描',false],['connected','邮箱连接',!!a.connected],
   ['sent','测试发信',!!a.sent],['received','测试收件',!!a.received],['imported','测试入库',!!a.imported]
  ]
  return rows.map(([key,label,ok])=>({key,label:this.x(key==='scan'?(r.scannerHealth==='online'?'扫描服务在线':r.scannerHealth==='unavailable'?'扫描服务不可用':'待配置'):ok?'已完成':'待验证')}))
 }
 options.computed.scores=function(){const ids=new Set(this.scope.map(c=>c.id));return this.ratings.filter(r=>ids.has(r.chat)).map(r=>r.score)}
 options.mounted=function(){
  api('policy').then(p=>{this.identityEnabled=p.enabled;this.invitesOnly=p.inviteOnly}).catch(()=>{})
  const manifest=document.createElement('link');manifest.rel='manifest';manifest.href='/app.webmanifest';document.head.append(manifest)
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
  matchMedia('(min-width:1310px)').onchange=e=>this.opened=e.matches
  window.onhashchange=()=>{const k=route();if(!this.me&&k!==this.page)this.clearAccount();this.page=this.me?([8,9,10].includes(k)?k:0):(k===2?2:1);this.scroll()}
  this.connect()
 }
 options.methods={...base,...features(),...supportMethods(),...opsMethods(),
 toast(s){base.toast.call(this,this.x(s))},
 async connect(){
  if(!await this.sync())return
  this.go([8,9,10].includes(route())?route():0)
  this.openEvents()
 },
 openEvents(){
  events?.close()
  const stream=new EventSource('/api/events');events=stream
  stream.onmessage=()=>{if(events!==stream)return;this.streamReady=true;this.sync()}
  stream.onerror=()=>{if(events!==stream)return;this.streamReady=false;this.connected=false;api('read').catch(e=>{if(e===401&&this.me)location.reload()})}
 },
 sync(){
  if(inFlight){
   if(!queued)queued=inFlight.then(()=>{queued=null;return this.sync()})
   return queued
  }
  inFlight=this.refresh().finally(()=>{inFlight=null})
  return inFlight
 },
 async refresh(){
  const id=++seq
  try{
   const previousChats=new Map(this.people.map(c=>[c.id,c]))
   const known=this.people.slice(0,15000).map(c=>({id:c.id,v:c.revision}))
   const r=await api('read',{known,compact:true,window:bootstrap,before:beforePage})
   if(id!==seq)return
   if(identity&&identity!==r.code+':'+r.agent)return location.reload()
   identity=r.code+':'+r.agent
   this.draftSession(r)
   for(const c of r.chats){
    const prev=previousChats.get(c.id)
    if(c.messages===null)c.messages=prev.messages
    else if(prev&&c.message_count-prev.message_count<=50){
     const merged=new Map(prev.messages.map(m=>[m.id,m]))
     for(const m of c.messages)merged.set(m.id,m)
     c.messages=[...merged.values()].sort((a,b)=>a.id-b.id)
     if(this.cur?.id!==c.id||this.page)c.messages=c.messages.slice(-50)
    }
   }
   if(bootstrap){
    const merged=new Map([...previousChats].map(([id,c])=>[id,{...c,tags:JSON.stringify(c.tags)}]))
    for(const c of r.chats)merged.set(c.id,c)
    r.chats=[...merged.values()]
    beforePage=r.next
    if(!r.hasMore){bootstrap=false;again=true}
   }
   r.chats.sort((a,b)=>b.messages.at(-1).id-a.messages.at(-1).id)
   this.loadingHistory=bootstrap
   if(this.q)this.remoteSearch(this.q)
   this.typingPeers=r.typing||[]
   this.backup=r.backup
   if(r.mailJob?.failed&&!this.mailJob.failed)this.toast(this.x('收信失败'))
   this.mailJob=r.mailJob||{}
   this.mailAcceptance=r.acceptance
   if(!r.invites.length)this.inviteLink='';this.verified=r.verified;this.members=r.members;this.invites=r.invites;this.admin=r.admin;this.inbox=r.inbox;this.smtpPort=r.smtpPort
   this.preview=location.origin+'/preview/'+r.code
   this.embed='<script async src="'+location.origin+'/widget.js" data-color="'+(r.branding?.color||'#504be0')+'" data-resolva="'+r.code+'"></'+'script>'
   this.hydrate(r);this.preferences(r)
   this.me=r.email;this.link=location.origin+'/chat/'+r.code
   if(this.org!==r.org)this.company=this.org=r.org
   const old=this.cur,previous=old?.last,readingHistory=this.$refs.history&&!this.atBottom()
   const profiles=new Map((r.profiles||[]).map(p=>[p.identity,p]))
   this.people=r.chats.map(c=>{
    const profile=profiles.get(c.address||'#'+c.id)||{alias:'',city:'',lang:'',memo:''}
    const prev=previousChats.get(c.id)
    const msg=prev&&prev.revision===c.revision?prev.msg:c.messages.map(m=>[m.kind,m.body,new Date(m.at).toLocaleString([], {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}),null,m.author,m.delivery,m.id,m.filename])
    const last=c.messages.at(-1)
    return {...c,profile,name:profile.alias||(c.name==='访客'?this.x('访客'):c.name),owner:r.members.find(v=>v.id===c.assignee)?.email||'',mail:+!!c.address,email:c.address||'#'+c.id,lang:profile.lang||'—',city:profile.city||'—',tags:JSON.parse(c.tags),time:new Date(last.at).toTimeString().slice(0,5),last:last.id,unread:!last.kind&&last.id>c.seen,due:c.due?new Date(c.due).toLocaleString():'',msg,title:c.subject==='(无主题)'?this.x('无主题'):c.subject||c.first_message?.body||msg[0][1],files:prev?.files||[null,null],draft:prev?.draft||this.restoredDraft(c.id),pending:prev?.pending||this.restoredPending(c.id),sendErrors:prev?.sendErrors||['','']}
   })
   this.restoreCompose()
   this.cur=this.people.find(c=>c.id===old?.id)||this.visible[0]
   if(readingHistory&&old?.id===this.cur?.id)this.messageLimit+=Math.max(0,this.cur.msg.length-old.msg.length)
   if(old&&!previousChats.has(this.cur?.id))this.note=false
   if(!this.cur){this.reading=false;this.note=false}
   if(old&&!this.people.some(c=>c.id===old.id)){this.note=false;this.close();this.scopeInfo=null;this.erasePassword='';this.suggestions={}}
   if(this.q&&!this.visible.includes(this.cur)&&!this.reading&&!this.cur?.draft.some(Boolean))this.alignResults()
   if(previous!==this.cur?.last&&!this.context){
    if(readingHistory&&old?.id===this.cur?.id&&this.cur?.messages.at(-1).kind===0)this.jumpId=this.cur.id
    else this.scroll()
   }
   this.connected=true;return true
  }catch(e){
   if(e===401){events?.close();if(this.me)location.reload()}
   else {this.connected=false;this.toast('连接失败，请刷新重试')}
  }finally{
   if(bootstrap&&this.connected||again){again=false;setTimeout(()=>this.sync(),25)}
  }
 },
 go(k){if(!this.me&&k!==2)k=1;this.password='';base.go.call(this,k)},
 async proceed(){
  if(this.recovery)return this.reset()
  if(this.page===2&&this.identityEnabled&&!this.sent)return this.issue()
  if(this.busy)return
  this.busy=true
  try{
   await api(this.page===2?'register':'login',{email:this.email,password:this.password,org:this.company,invite:this.invitation,code:this.code})
   if(this.invitation)history.replaceState(null,'','/#inbox')
   this.password='';await this.connect()
  }catch(e){this.toast(e===422?'验证码无效或已过期':e===503?'验证邮箱未配置':e===403?'邀请无效、已过期或邮箱不符':e===409?'邮箱已注册':e===401?'邮箱或密码错误':e===429?'请稍后再试':'请检查输入和本地服务')}
  finally{this.busy=false}
 },
 async logout(){events?.close();try{await api('logout');this.clearDraftStorage();history.replaceState(null,'','/#login');location.reload()}catch{this.toast('退出失败');this.connect()}},
 async sample(){
  if(this.busy)return
  this.busy=true
  try{await api('sample');await this.sync();this.pick(6);if(this.cur)this.choose(this.cur)}
  catch{this.toast('测试来信失败，请检查本地 SMTP 服务')}
  finally{this.busy=false}
 },
 async manage(action,b){
  if(this.busy)return
  this.busy=true
  try{
   const r=await api(action,b)
   if(action==='invite'){this.inviteLink=location.origin+'/#register?invite='+r.key;this.inviteEmail=''}
   if(action==='cancel')this.inviteLink=''
   await this.sync()
  }catch(e){this.toast(e===409?'该邮箱已有账号，请使用未注册邮箱':'操作失败，请检查权限或邮箱')}
  finally{this.busy=false}
 },
 async copyText(value){try{await navigator.clipboard.writeText(value);this.toast('已复制')}catch{this.toast('请选中文本复制')}},
 async create(){
  if(this.busy)return
  if(!this.letter.trim()||!this.recipient||!this.topic.trim())return
  this.busy=true
  this.composeKey||=crypto.randomUUID()
  try{
   const {id}=await api('compose',{to:this.recipient,subject:this.topic,body:this.letter,file:this.composeFile,nonce:this.composeKey})
   this.close();this.composeFile=null;this.letter=this.recipient=this.topic=this.composeKey=''
   this.pick(6);await this.sync()
   const chat=this.people.find(c=>c.id===id)
   if(chat)this.choose(chat)
  }catch{this.close();this.toast('保存未确认，请核对收件人和内容')}
  finally{this.busy=false}
 },
 async exportMail(id){
  try{
   const r=await api('export',{id})
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(r.rawmail),c=>c.charCodeAt(0))],{type:'message/rfc822'}))
   a.download='Resolva-'+id+'.eml';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }catch{this.toast('下载失败')}
 },
 async saveOrg(){try{await api('rename',{org:this.company});await this.sync()}catch{this.company=this.org;this.toast('保存失败')}},
 matches(c,k){return k===1?c.owner===this.me&&c.state===0:base.matches.call(this,c,k)},
 choose(c){base.choose.call(this,c);this.jumpId=null;this.edit({seen:c.last})},
 async edit(changes){
  const c=this.cur
  try{await api('edit',{id:c.id,last:c.last,...changes});await this.sync()}
  catch(e){this.toast(e===409?'有新消息，请重新确认':'保存失败');await this.sync()}
 },
 update(state){this.close();this.edit({state,due:this.due?new Date(this.due).toISOString():null})},
 schedule(){if(!(Date.parse(this.due)>Date.now())){this.invalidDue=true;return};this.update(2)},
 addTag(){if(this.tag&&!this.cur.tags.includes(this.tag))this.edit({tags:[...this.cur.tags,this.tag]});this.tag='';this.close()},
 async send(done){
  const c=this.cur,i=+this.note,body=c.draft[i].trim()
  const file=c.files[i]
  if((!file&&!body)||this.busy)return
  if(this.offline){c.sendErrors[i]='网络已断开，仍可编辑草稿';return}
  const pending=c.pending[i]
  const nonce=pending?.body===body&&pending.file===file?pending.nonce:crypto.randomUUID()
  if(pending?.body===body&&pending.file===file)done=pending.done??done
  c.pending[i]={body,nonce,file,done};c.sendErrors[i]='';this.busy=true;this.sending={id:c.id,note:i}
  try{
   await api('send',{id:c.id,body,file,note:!!i,last:c.last,done,nonce})
   if(c.draft[i].trim()===body)c.draft[i]=''
   if(c.files[i]===file)c.files[i]=null
   delete c.pending[i];c.sendErrors[i]='';await this.sync()
  }catch(e){
   const message=e===415?'PNG · JPG · PDF · TXT ≤ 3 MB':e===409?'已有新消息，草稿已保留，请核对':'发送未确认，已保留草稿'
   c.sendErrors[i]=message;this.toast(message);await this.sync()
  }
  finally{this.busy=false;this.sending=null}
 }
 }
 extendWorkspace(options)
 accountControls(options)
 refineWorkspace(options)
 refineRendering(options)
 refineDrafts(options)
 refinePresence(options)
 refineConnection(options)
 refineMailSettings(options)
 refineIdentitySettings(options)
}
