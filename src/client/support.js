let installEvent
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
function supportMethods(){
 let first=true,focused=false
 const deepLink=Number(new URLSearchParams(location.hash.split('?')[1]).get('chat'))
 return {
  hydrate(r){
   this.library=r.library;this.ratings=r.ratings
   this.webPush=r.subscribed;this.pushKey=r.pushKey
   if(first){this.routing=r.routing;this.sla=r.sla;first=false}
   if(deepLink&&!focused){
    focused=true
    this.$nextTick(()=>{const c=this.people.find(v=>v.id===deepLink);if(c)this.choose(c)})
   }
   const late=r.chats.find(c=>c.alerted&&(!c.assignee||c.assignee===r.agent)&&this.people.some(old=>old.id===c.id&&!old.alerted))
   if(late&&this.connected){
    this.toast(this.x('已超时')+' #'+late.id)
    if(this.sound)this.chime()
   }
  },
  async upload(e,compose=false){
   const f=e.clipboardData?.files[0]||e.target.files?.[0],c=this.cur,i=+this.note
   if(!f)return
   e.preventDefault()
   if(e.target.type==='file')e.target.value=''
   if(f.size>3145728||!f.size||!/[.](png|jpe?g|pdf|txt)$/i.test(f.name))return this.toast('PNG · JPG · PDF · TXT ≤ 3 MB')
   const reader=new FileReader()
   reader.onload=()=>{const file={name:f.name,data:reader.result.split(',')[1]};if(compose)this.composeFile=file;else c.files[i]=file}
   reader.onerror=()=>this.toast(this.x('操作失败'))
   reader.readAsDataURL(f)
  },
  async download(id){
   try{
    const f=await api('file',{id})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))]))
    a.download=f.filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   }catch{this.toast('下载失败')}
  },
  async removeItem(item){if(confirm(this.x('删除')+' · '+item.title)){await this.service('remove',{id:item.id});if(this.entry.id===item.id)this.entryReset()}},
  async saveEntry(){
   const result=await this.service('library',this.entry)
   if(result)this.entryReset()
  },
  entryReset(){this.entry={title:'',body:'',locale:this.locale,public:this.entry.public}},
  async install(){
   if(installEvent){await installEvent.prompt();installEvent=null}
   else this.installHelp=true
  },
  async subscribe(){
   try{
    if(this.webPush){await api('push');this.webPush=false;return}
    if(!('PushManager' in window)||!('serviceWorker' in navigator))throw Error()
    if(await Notification.requestPermission()!=='granted')throw Error()
    const registration=await navigator.serviceWorker.ready
    const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:this.pushKey})
    await api('push',{subscription});this.webPush=true
   }catch{this.toast('未获通知权限')}
  }
 }
}
