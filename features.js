function features(){
 let last=0,ready=false,audio,preferences
 const methods={
  x(key){return words[key]?.[this.locale]||key},
  preferences(r){
   const key='resolva:'+r.code+':'+r.agent
   if(preferences!==key){
    preferences=key
    const saved=JSON.parse(localStorage.getItem(key)||'{}')
    this.sound=!!saved.sound;this.desktop=!!saved.desktop&&window.Notification?.permission==='granted'
    if(Number.isInteger(saved.locale))this.locale=saved.locale
   }
   this.services={...r.services,key:r.mailbox}
   if(!this.brandDirty)this.brand={name:'',color:'#504be0',welcome:'',...r.branding}
   const fresh=r.chats.flatMap(c=>c.messages.filter(m=>m.id>last&&m.kind===0&&m.id>c.seen&&(!c.assignee||c.assignee===r.agent)).map(m=>({chat:c.id,at:m.at,id:m.id}))).sort((a,b)=>b.id-a.id)
   for(const c of r.chats)last=Math.max(last,c.messages.at(-1).id)
   if(ready&&fresh.length&&this.connected){
    const v=fresh[0]
    if(this.cur?.id!==v.chat||this.page||document.hidden||(!this.reading&&innerWidth<=730)){
     this.toast(this.x('新咨询')+' · #'+v.chat);this.incomingId=v.chat
     if(this.sound)this.chime()
     if(this.desktop&&document.hidden&&window.Notification?.permission==='granted'){
      try{
       const n=new Notification('Resolva',{body:this.x('新咨询')+' · #'+v.chat,tag:'resolva-'+v.chat})
       n.onclick=()=>{window.focus();this.pick(0);const c=this.people.find(c=>c.id===v.chat);if(c)this.choose(c);n.close()}
      }catch{}
     }
    }
   }
   ready=true
  },
  storePrefs(){if(preferences)localStorage.setItem(preferences,JSON.stringify({locale:this.locale,sound:this.sound,desktop:this.desktop}))},
  chime(){
   try{
    audio||=new AudioContext()
    audio.resume().catch(()=>{})
    const o=audio.createOscillator(),g=audio.createGain()
    o.frequency.value=740;g.gain.value=.045;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.32)
    o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.33)
   }catch{}
  },
  async toggleDesktop(){
   if(this.desktop){
    try{this.desktop=await Notification.requestPermission()==='granted'}catch{this.desktop=false}
    if(!this.desktop)this.toast(this.x('未获通知权限'))
   }
   this.storePrefs()
  },
  async service(action,b={}){
   if(this.busy)return
   this.busy=true
   try{
    const r=await api(action,b)
    if(['library','rules','remove'].includes(action))this.toast(this.x('已保存'))
    if(action==='brand'){this.brandDirty=false;this.toast(this.x('已保存'))}
    if(action==='pull'){this.pullResult=this.x('新增')+' '+r.added+' · '+this.x('跳过')+' '+r.skipped}
    if(action==='deliver')this.toast(this.delivery(r.status))
    await this.sync();return r
   }catch{this.toast(this.x(action==='deliver'?'请核实发送结果':'操作失败'));await this.sync()}
   finally{this.busy=false}
  },
  delivery(status){return this.x(({local:'仅本地保存',accepted:'服务器已接受',pending:'处理中，请勿重发',unknown:'请核实发送结果',failed:'发送失败'})[status])},
  deliver(m){
   if(confirm(this.x('确认外发')+'\n'+this.services.address+' → '+this.cur.address+'\n'+this.cur.subject+(m[7]?'\n📎 '+m[7]:'')+'\n\n'+m[1]))this.service('deliver',{id:m[6]})
  },
  async ask(m,reply){
   if(!confirm(this.x('仅将此条客户消息交给已配置的 AI 服务。')))return
   const c=this.cur
   const r=await this.service('assist',{id:m[6],reply,language:locales[this.target]})
   if(!r||this.cur?.id!==c.id)return
   this.suggestions[m[6]]={text:r.text,reply}
  },
  useDraft(text){this.note=false;this.cur.draft[0]+=(this.cur.draft[0]?'\n':'')+text;this.$refs.field.focus()}
 }
 return methods
}
