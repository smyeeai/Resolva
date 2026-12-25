const crypto=require('node:crypto')
const mailer=require('nodemailer')
const mail=require('./mail.cjs')
const providers=require('./providers.cjs')
const secret=crypto.randomBytes(32)
const codes=new Map()
const mac=(key,code)=>crypto.createHmac('sha256',secret).update(key+'|'+code).digest()
function configured(){
 const cfg=providers.identity()
 return cfg?.smtpHost&&mail.valid(cfg.address)?cfg:null
}
module.exports=function identity({one,run,transaction,fail,field,limit,derive,token,streams,notify}){
 function consume(email,purpose,code){
  const key=purpose+':'+email,entry=codes.get(key)
  if(!entry||entry.until<Date.now()||entry.tries<=0)fail(422)
  entry.tries--
  if(typeof code!=='string'||!crypto.timingSafeEqual(mac(key,code),entry.hash))fail(422)
  codes.delete(key)
 }
 async function request(email,purpose){
  if(!mail.valid(email))fail()
  const cfg=configured()
  if(!cfg)fail(503)
  limit('identity',30);limit('identity:'+email,3)
  for(const [key,v] of codes)if(v.until<=Date.now())codes.delete(key)
  const key=purpose+':'+email
  const code=String(crypto.randomInt(10000000,100000000))
  const record={hash:mac(key,code),until:Date.now()+600000,tries:5}
  codes.set(key,record)
  const local=cfg.smtpHost==='127.0.0.1'&&!!process.env.RESOLVA_CONFIG
  const transport=mailer.createTransport({host:cfg.smtpHost,port:cfg.smtpPort||465,secure:!local&&(cfg.smtpPort||465)===465,
   requireTLS:!local,ignoreTLS:local,auth:local?undefined:{user:cfg.user||cfg.address,pass:cfg.password},
   connectionTimeout:12000,greetingTimeout:10000,socketTimeout:20000})
  const heading=purpose==='reset'?'重置密码 / Reset password':'验证邮箱 / Verify email'
  try{
   await transport.sendMail({from:cfg.address,to:email,subject:'Resolva · '+heading,text:heading+'\n\n'+code+'\n\n验证码 10 分钟内有效。请勿转发。\nValid for 10 minutes. Do not share this code.'})
  }catch{
   if(codes.get(key)===record)codes.delete(key)
   fail(502)
  }
 }
 async function issue(b){
  const email=field(b.email,254).toLowerCase()
  if(b.purpose==='reset'){
   if(!configured())fail(503)
   limit('forgot',30)
   const account=await one('SELECT id FROM accounts WHERE email=? AND active AND verified',email)
   if(account)request(email,'reset').catch(()=>{})
   return {ok:true}
  }
  if(b.purpose!=='register')fail()
  await request(email,'register')
  return {ok:true}
 }
 async function sendTrial(user,customerMailbox,toSupport=false){
  const cfg=customerMailbox?providers.emailConfig(user.mailbox):configured()
  if(!cfg)fail(503)
  limit('identity-test:'+user.agent,3)
  const local=cfg.smtpHost==='127.0.0.1'&&!!process.env.RESOLVA_STAGE
  const transport=mailer.createTransport({
   host:cfg.smtpHost,port:cfg.smtpPort||465,
   secure:!local&&(cfg.smtpPort||465)===465,
   requireTLS:!local,ignoreTLS:local,
   auth:local?undefined:{user:cfg.user||cfg.address,pass:cfg.password},
   connectionTimeout:12000,greetingTimeout:10000,socketTimeout:20000
  })
  try{
   const recipient=toSupport?cfg.address:user.email
   const messageId='<'+crypto.randomUUID()+'@resolva.test>'
   const result=await transport.sendMail({
    messageId,
    from:cfg.address,to:recipient,
    subject:customerMailbox?'Resolva · 客服邮箱测试 / Support email test':'Resolva · 发件测试 / Delivery test',
    text:'这是一封由管理员主动发送的 Resolva 发件测试邮件。\n\nThis is a test email sent by a Resolva administrator.'
   })
   if(!result.accepted?.some(address=>address.toLowerCase()===recipient.toLowerCase()))fail(502)
   return {accepted:true,address:recipient,...(customerMailbox?{messageId}:{})}
  }catch(e){
   if(e.status)throw e
   fail(502)
  }finally{transport.close()}
 }
 async function password(b,user){
  const email=user?user.email:field(b.email,254).toLowerCase()
  if(typeof b.password!=='string'||b.password.length<10||b.password.length>128)fail()
  limit('password:'+email,10)
  const row=await one('SELECT id,hash,salt,verified FROM accounts WHERE active AND email=?',email)
  if(user){
   if(!row||typeof b.current!=='string'||b.current.length>128||!crypto.timingSafeEqual(await derive(b.current,row.salt,64),Buffer.from(row.hash,'hex')))fail(403)
  }else{
   consume(email,'reset',b.code)
   if(!row?.verified)fail(422)
  }
  const salt=token(),hash=(await derive(b.password,salt,64)).toString('hex')
  await transaction(async({one,run})=>{
   if(!await one('UPDATE accounts SET salt=?,hash=? WHERE id=? AND hash=? AND active RETURNING id',salt,hash,row.id,row.hash))fail(409)
   await run('DELETE FROM sessions WHERE org=?',row.id)
  })
  codes.delete('reset:'+email)
  for(const s of streams)if(s.agent===row.id)s.res.end()
  return {ok:true}
 }
 async function verify(user,b){
  if(!b.code){await request(user.email,'verify');return {ok:true}}
  consume(user.email,'verify',b.code)
  await run('UPDATE accounts SET verified=true WHERE id=?',user.agent)
  notify(user.id);return {ok:true}
 }
 return {enabled:()=>!!configured(),issue,consume,password,verify,sendTrial}
}
