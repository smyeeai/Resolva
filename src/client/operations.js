function opsMethods(){
 return {
  memoryPlot(samples){
   const rows=this.memoryRange(samples)
   if(rows.length<2)return null
   // Keep the chart readable and bounded for seven days of minute samples.
   const step=Math.max(1,Math.ceil(rows.length/120))
   const points=rows.filter((_,i)=>i%step===0)
   if(points.at(-1)!==rows.at(-1))points.push(rows.at(-1))
   const values=points.flatMap(p=>[p.rss,p.heapUsed])
   const min=Math.min(...values),max=Math.max(...values),span=Math.max(1,max-min)
   const line=key=>points.map(p=>{
    const x=8+(p.at-points[0].at)/Math.max(1,points.at(-1).at-points[0].at)*584
    const y=112-(p[key]-min)/span*104
    return x.toFixed(1)+','+y.toFixed(1)
   }).join(' ')
   return {rss:line('rss'),heap:line('heapUsed'),min,max,count:rows.length}
  },
  memoryRange(samples){
   const cutoff=Date.now()-this.memoryDays*86400000
   return (samples||[]).filter(s=>s.at>=cutoff)
  },
  memoryDelta(samples,key){
   const rows=this.memoryRange(samples)
   if(rows.length<2)return '—'
   const delta=rows.at(-1)[key]-rows[0][key]
   return (delta>0?'+':'')+delta+' MiB'
  },
  async exportMemory(){
   try{
    const snapshot=await api('runtime')
    const rows=this.memoryRange(snapshot.memoryHistory||snapshot.memorySamples||[])
    const csv=[['Time UTC','RSS MiB','Heap used MiB','Heap total MiB','External MiB','Buffers MiB'],
     ...rows.map(s=>[new Date(s.at).toISOString(),s.rss,s.heapUsed,s.heapTotal,s.external,s.buffers])]
     .map(row=>row.join(',')).join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    a.download='Resolva-memory-'+this.memoryDays+'d-'+new Date().toISOString().slice(0,10)+'.csv'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }catch{this.toast('操作失败')}
  },
  async backupInventory(){
   try{this.backupFiles=await api('backupinventory',{days:this.backupDays})}
   catch{this.toast('操作失败')}
  },
  async verifyBackup(name){
   if(this.backupVerifying)return
   this.backupVerifying=true
   try{
    await api('backupverify',{name})
    for(let i=0;i<120;i++){
     await new Promise(resolve=>setTimeout(resolve,2000))
     await this.backupInventory()
     if(this.backupFiles?.verification?.state!=='running')break
    }
   }catch{this.toast('操作失败')}
   finally{this.backupVerifying=false}
  },
  beginRetentionNote(row){
   this.reviewTarget=row
   this.reviewNote=row.review_note||''
  },
  async saveRetentionNote(){
   if(!this.reviewTarget||!this.reviewNote.trim())return
   try{
    const {id,revision}=this.reviewTarget
    await api('retainreviewed',{id,revision,note:this.reviewNote})
    this.reviewTarget=null;this.reviewNote=''
    await this.retentionList()
    this.toast('已保存')
   }catch(e){
    this.reviewTarget=null
    this.toast(e===409?'会话已变化，请刷新到期列表':'操作失败')
    await this.retentionList()
   }
  },
  async exportRetention(){
   try{
    const {days,rows}=await api('retentionexport',{days:this.retentionDays})
    const cell=value=>{
     let text=String(value??'')
     if(/^[\s]*[=+\-@\t\r]/.test(text))text="'"+text
     return '"'+text.replaceAll('"','""')+'"'
    }
    const csv=[['Conversation ID','Customer','Subject','Last activity UTC','Attachments'],
     ...rows.map(r=>[r.id,r.name,r.subject,new Date(r.latest).toISOString(),r.files])]
     .map(row=>row.map(cell).join(',')).join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
    a.download='Resolva-retention-'+days+'d.csv'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }catch(e){this.toast(e===413?'导出数量超过上限':'操作失败')}
  },
  async previewRetention(){
   if(!Number.isInteger(this.retentionDays)||this.retentionDays<1||this.retentionDays>3650)return
   try{this.retentionPreview=await api('retention',{days:this.retentionDays})}
   catch{this.toast('操作失败')}
  },
  async retentionList(more=false){
   if(!Number.isInteger(this.retentionDays)||this.retentionDays<1||this.retentionDays>3650)return
   try{
    const result=await api('retentionlist',{days:this.retentionDays,before:more?this.retentionNext:null})
    if(!more){this.reviewTarget=null;this.reviewNote=''}
    this.retentionRows=more?[...this.retentionRows,...result.rows]:result.rows
    this.retentionNext=result.next
    this.retentionListed=true
   }catch{this.toast('操作失败')}
  },
  async reviewRetention(id){
   let info
   try{info=await api('retentionreview',{id,days:this.retentionDays})}
   catch(e){
    this.toast(e===409||e===404?'会话已变化，请刷新到期列表':'操作失败')
    await this.retentionList()
    return
   }
   this.retentionReview=true
   this.pick(0)
   const c=this.people.find(v=>v.id===id)
   if(!c){this.retentionReview=false;this.toast('操作失败');return}
   this.choose(c)
   this.opened=true
   this.clearPrivacy()
   this.scopeInfo={...info,id}
   this.show(19)
  },
  async returnRetention(){
   this.close();this.retentionReview=false
   this.go(10);this.sectionId=5
   await this.retentionList()
  },
  async loadRetention(){
   try{
    this.retentionPreview=await api('retention')
    this.retentionDays=this.retentionPreview.days
   }catch{this.toast('操作失败')}
  },
  async saveRetention(){
   if(!Number.isInteger(this.retentionDays)||this.retentionDays<1||this.retentionDays>3650)return
   try{await api('retentionsave',{days:this.retentionDays});await this.previewRetention();this.toast('已保存')}
   catch{this.toast('操作失败')}
  },
  async logs(more=false){
   try{
    if(!more){
     this.runtimeInfo=await api('runtime')
     await this.backupInventory()
     this.readiness=await api('readiness')
     await this.loadRetention()
    }
    const {events}=await api('audit',{before:more?this.opsLog.at(-1)?.id:null})
    this.opsLog=more?[...this.opsLog,...events]:events
   }catch{this.toast('操作失败')}
  },
  async inspectCustomer(){
   const id=this.cur.id
   this.clearPrivacy()
   try{
    const info=await api('scope',{id})
    if(this.cur?.id!==id)return
    this.scopeInfo={...info,id};this.show(19)
   }catch{this.toast('操作失败')}
  },
  clearPrivacy(){this.scopeInfo=null;this.erasePassword=this.eraseWord=this.opsError=''},
  async privacyAction(action){
   if(this.busy||!this.scopeInfo)return
   const {id,version,identity}=this.scopeInfo
   if(action==='erase'&&(this.eraseWord!==identity||!this.erasePassword))return
   this.busy=true;this.opsError=''
   try{
    const result=await api(action,{id,version,identity,password:action==='erase'?this.erasePassword:undefined})
    if(action==='archive'){
     const a=document.createElement('a')
     a.download='Resolva-customer-'+id+'.json'
     a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }else{
     this.close();this.clearPrivacy();this.q='';this.note=false
     await this.sync();this.pick(0);this.toast(this.x('已删除'))
    }
   }catch(e){this.opsError=this.x(e===409?'数据已更新，请重新核对':e===413?'附件超过 32 MiB':e===403?'请核对账号信息':'操作失败')}
   finally{this.erasePassword='';this.busy=false}
  },
  logLabel(a){return this.x(({erase:'删除客户',archive:'导出客户',rename:'企业名称',invite:'生成邀请链接',cancel:'撤销',enable:'启用',disable:'停用',brand:'网站聊天组件',library:'帮助中心',rules:'自动分配',remove:'删除',profile:'客户资料',pull:'同步最近 20 封',deliver:'确认外发',export:'下载邮件',syncOn:'开启同步',syncOff:'关闭同步',mailsetup:'邮箱配置',identitysetup:'验证发信配置',identitysendtest:'发送测试邮件给自己'})[a]||a)}
 }
}
