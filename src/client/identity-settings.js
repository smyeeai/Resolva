function refineIdentitySettings(options){
 const original=options.data
 options.data=()=>({...original(),senderEditing:false,senderTesting:false,senderResult:null,senderTrial:null,senderHasPassword:false,
  senderForm:{address:'',user:'',smtpHost:'',smtpPort:465,password:''}})
 const previousPage=options.watch.page,previousSection=options.watch.sectionId
 options.watch.page=function(...args){previousPage?.apply(this,args);if(args[0]!==10)this.closeSender()}
 options.watch.sectionId=function(...args){previousSection?.apply(this,args);if(args[0]!==4)this.closeSender()}
 Object.assign(options.methods,{
  closeSender(){this.senderEditing=false;this.senderForm.password='';this.senderResult=null;this.senderTrial=null},
  async editSender(){
   if(this.busy)return
   this.busy=true
   try{
    const current=await api('identitysettings')
    this.senderForm={address:'',user:'',smtpHost:'',smtpPort:465,...current,password:''}
    this.senderHasPassword=!!current?.hasPassword
    this.senderResult=null
    this.senderEditing=true
   }catch{this.toast('操作失败')}
   finally{this.busy=false}
  },
  async saveSender(){
   if(this.senderTesting)return
   this.senderTesting=true
   this.senderResult=null
   try{
    this.senderResult=await api('identitysetup',this.senderForm)
    if(this.senderResult.saved){
     this.senderHasPassword=true
     this.identityEnabled=true
     await this.sync()
    }
   }catch(e){this.senderResult={error:this.x(e===400?'请检查邮箱配置':'操作失败')}}
   finally{this.senderTesting=false;this.senderForm.password=''}
  },
  async testSender(){
   if(this.senderTesting)return
   this.senderTesting=true;this.senderTrial=null
   try{this.senderTrial=await api('identitysendtest')}
   catch{this.senderTrial={error:this.x('测试邮件发送失败，请核对邮箱服务商记录')}}
   finally{this.senderTesting=false}
  }
 })
}
