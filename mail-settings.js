function refineMailSettings(options){
 const initial=options.data
 options.data=()=>({...initial(),mailAcceptance:null,mailEditing:false,mailTesting:false,mailResult:null,mailTrial:null,receiptResult:null,mailForm:{address:'',user:'',imapHost:'',imapPort:993,smtpHost:'',smtpPort:465,password:''},mailHasPassword:false})
 const pageWatcher=options.watch.page,areaWatcher=options.watch.sectionId
 options.watch.page=function(...args){pageWatcher?.apply(this,args);if(args[0]!==10)this.closeMailForm()}
 options.watch.sectionId=function(...args){areaWatcher?.apply(this,args);if(args[0]!==4)this.closeMailForm()}
 Object.assign(options.methods,{
  async testMail(){
   if(this.mailTesting)return
   this.mailTesting=true
   this.mailTrial=null
   this.receiptResult=null
   try{this.mailTrial=await api('emailsendtest')}
   catch{this.mailTrial={error:this.x('测试邮件发送失败，请核对邮箱服务商记录')}}
   finally{this.mailTesting=false}
  },
  async testInbox(){
   if(this.mailTesting)return
   this.mailTesting=true;this.receiptResult=null;this.mailTrial=null
   try{this.mailTrial=await api('inboxtest')}
   catch{this.mailTrial={error:this.x('测试邮件发送失败，请核对邮箱服务商记录')}}
   finally{this.mailTesting=false}
  },
  async checkReceipt(){
   if(this.mailTesting)return
   this.mailTesting=true
   try{
    const result=await api('emailreceipt')
    this.receiptResult=this.x(result.found?'已在客服收件箱找到测试邮件':'暂未找到，请稍后再次检查')
   }catch(e){this.receiptResult=this.x(e===409?'测试记录已过期，请重新发送':'无法检查收件箱，请核对邮箱配置');if(e===409)this.mailTrial=null}
   finally{this.mailTesting=false}
  },
  async importTrial(){
   if(this.mailTesting)return
   this.mailTesting=true
   try{
    const result=await api('emailimporttest')
    this.receiptResult=this.x(result.imported?'测试邮件已进入会话':result.duplicate?'测试邮件已在会话中':result.skipped?'测试邮件格式无法导入':'暂未找到，请稍后再次检查')
    if(result.imported)await this.sync()
   }catch(e){this.receiptResult=this.x(e===409?'测试记录已过期，请重新发送':'无法检查收件箱，请核对邮箱配置');if(e===409)this.mailTrial=null}
   finally{this.mailTesting=false}
  },
  closeMailForm(){this.mailEditing=false;this.mailForm.password='';this.mailResult=null},
  async editMail(){
   if(this.busy)return
   this.busy=true
   try{
    const saved=await api('mailsettings')
    this.mailForm={address:'',user:'',imapHost:'',imapPort:993,smtpHost:'',smtpPort:465,...saved,password:''}
    this.mailHasPassword=!!saved?.hasPassword;this.mailResult=null;this.mailEditing=true
   }catch{this.toast('操作失败')}
   finally{this.busy=false}
  },
  async saveMail(){
   if(this.mailTesting)return
   this.mailTesting=true;this.mailResult=null
   try{
    this.mailResult=await api('mailsetup',this.mailForm)
    if(this.mailResult.saved){this.mailHasPassword=true;await this.sync()}
   }catch(e){this.mailResult={error:this.x(e===400?'请检查邮箱配置':'操作失败')}}
   finally{this.mailTesting=false;this.mailForm.password=''}
  },
  mailReason(reason){return this.x(({auth:'登录失败，请核对应用密码',host:'找不到邮件服务器',tls:'加密连接未通过验证',timeout:'连接超时，请检查服务器',connection:'无法连接邮件服务器'})[reason]||'操作失败')}
 })
}
