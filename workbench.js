function localDate(ms){
 const d=new Date(ms)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function blankFilters(){return {state:-1,owner:'*',tag:'',since:'',until:'',files:false,late:false}}
function extendWorkspace(options){
 const original=options.data,base=options.methods
 options.data=()=>({...original(),sectionId:0,composeFile:null,photo:'',photoName:'',profileEdit:{},filters:blankFilters(),period:7})
 Object.assign(options.computed,{
  narrowed(){return JSON.stringify(this.filters)!==JSON.stringify(blankFilters())},
  related(){return this.cur?this.people.filter(c=>c.email===this.cur.email):[]},
  directory(){
   const seen=new Set(),q=this.query.trim().toLowerCase()
   return this.scope.filter(c=>{
    if(seen.has(c.email)||![c.name,c.email,c.city,c.lang,c.profile.memo,...c.tags].join(' ').toLowerCase().includes(q))return false
    seen.add(c.email);return true
   })
  },
  filtered(){return (f,k,same)=>{
   const terms=this.q.trim().toLowerCase().split(/\s+/)
   return this.people.filter(c=>{
    if(!this.matches(c,k)||(same&&!this.within(c))||f.state>=0&&c.state!==f.state||f.owner!=='*'&&f.owner!==c.owner||f.tag&&!c.tags.includes(f.tag)||f.files&&!c.has_files||f.late&&!c.alerted)return false
    const day=localDate(c.messages.at(-1).at)
    if(f.since&&day<f.since||f.until&&day>f.until)return false
    const text=[c.name,c.email,c.title,c.owner,'#'+c.id,...c.tags,...c.msg.flatMap(m=>[m[1],m[7]])].join(' ').toLowerCase()
    return !this.q.trim()||(this.searchQuery===this.q?this.remoteMatches.includes(c.id):terms.every(t=>text.includes(t)))
   })
  }},
  trend(){
   const days=new Map()
   for(let i=this.period-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const key=localDate(d);days.set(key,{key,count:0})}
   const times=[]
   for(const c of this.scope){
    const first=c.first_message?.kind===0?c.first_message:null
    if(!first)continue
    const day=days.get(localDate(first.at))
    if(!day)continue
    day.count++
    const reply=c.first_reply
    if(reply)times.push(Math.max(0,reply.at-first.at))
   }
   times.sort((a,b)=>a-b)
   const n=times.length,rows=[...days.values()]
   return {rows,max:Math.max(1,...rows.map(v=>v.count)),total:rows.reduce((s,v)=>s+v.count,0),median:n?Math.round((times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2000)+' s':'—',n}
  }
 })
 options.methods={...base,
  pick(k){this.filters=blankFilters();base.pick.call(this,k)},
  historyOpen(c){this.pick(0);this.choose(c)},
  editCustomer(){this.profileEdit={...this.cur.profile,id:this.cur.id};this.show(19)},
  async saveCustomer(){if(await this.service('profile',this.profileEdit)){this.close();this.toast(this.x('已保存'))}},
  async previewFile(id){
   try{
    const f=await api('file',{id})
    if(!/\.(png|jpe?g)$/i.test(f.filename))return
    this.photoName=f.filename
    this.photo=URL.createObjectURL(new Blob([Uint8Array.from(atob(f.data),ch=>ch.charCodeAt(0))],{type:/\.png$/i.test(f.filename)?'image/png':'image/jpeg'}))
    this.show(34)
   }catch{this.toast('下载失败')}
  },
  clearPhoto(){if(this.photo)URL.revokeObjectURL(this.photo);this.photo=''}
 }
}
