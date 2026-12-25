function accountControls(options){
 const initial=options.data,methods=options.methods
 options.data=()=>({...initial(),identityEnabled:false,invitesOnly:false,verified:false,recovery:false,code:'',sent:false,current:'',nextPassword:'',accountError:'',changing:false})
 options.methods={...methods,
  clearAccount(){this.code=this.current=this.nextPassword=this.accountError='';this.recovery=this.changing=this.sent=false},
  go(k){this.clearAccount();methods.go.call(this,k)},
  async accountTask(action,data,success){
   if(this.busy)return
   this.busy=true;this.accountError=''
   try{await api(action,data);await success()}
   catch(e){this.accountError=this.x(e===422?'验证码无效或已过期':e===429?'请稍后再试':e===403?'请核对账号信息':e===503?'验证邮箱未配置':'操作失败')}
   finally{this.busy=false}
  },
  async issue(){
   const purpose=this.recovery?'reset':'register'
   await this.accountTask(this.me?'verify':'issue',{email:this.email,purpose,invite:this.invitation},()=>{this.sent=true;this.code=''})
  },
  verifyAccount(){return this.accountTask('verify',{code:this.code},async()=>{this.clearAccount();await this.sync()})},
  reset(){
   if(this.recovery&&!this.sent)return this.issue()
   return this.accountTask(this.me?'password':'recover',{current:this.current,password:this.nextPassword,email:this.email,code:this.code},()=>{
    if(this.me){this.clearDraftStorage();history.replaceState(null,'','/#login');location.reload()}
    else{this.go(1);this.toast(this.x('请用新密码登录'))}
   })
  }
 }
}
