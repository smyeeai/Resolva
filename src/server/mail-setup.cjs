const {ImapFlow}=require('imapflow'),{createTransport}=require('nodemailer')
const {valid}=require('./mail.cjs')
function safeError(e){
 if(e.authenticationFailed||e.code==='EAUTH'||e.responseCode===535)return 'auth'
 if(e.code==='ENOTFOUND'||e.code==='EDNS')return 'host'
 if(/CERT|TLS|SSL/.test(e.code||''))return 'tls'
 if(/TIME|SOCKET/.test(e.code||''))return 'timeout'
 return 'connection'
}
function validate(b,previous,fail,local){
 const text=(key,max=254)=>{const v=b[key];if(typeof v!=='string'||v.length>max||/[\r\n\0]/.test(v))fail(400);return v.trim()}
 const address=text('address').toLowerCase(),user=text('user')||address
 const imapHost=text('imapHost'),smtpHost=text('smtpHost')
 if(!valid(address)||![imapHost,smtpHost].every(h=>/^[a-zA-Z0-9.-]+$/.test(h)&&!h.includes('..')))fail(400)
 const imapPort=Number(b.imapPort),smtpPort=Number(b.smtpPort)
 if(!local&&(imapPort!==993||![465,587].includes(smtpPort)))fail(400)
 if(local&&![imapPort,smtpPort].every(p=>Number.isInteger(p)&&p>0&&p<65536))fail(400)
 if(typeof b.password!=='string'||b.password.length>1024)fail(400)
 const canReuse=previous&&previous.address===address&&(previous.user||address)===user&&previous.imapHost===imapHost&&previous.smtpHost===smtpHost
 const password=b.password||(canReuse?previous.password:'')
 if(!password)fail(400)
 return {address,user,imapHost,imapPort,smtpHost,smtpPort,password}
}
async function diagnose(email,local){
 const result={}
 const imap=new ImapFlow({host:email.imapHost,port:email.imapPort,secure:!local,doSTARTTLS:false,logger:false,
  auth:{user:email.user,pass:email.password},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000,disableAutoIdle:true})
 imap.on('error',()=>{})
 try{await imap.connect();result.imap={ok:true}}
 catch(e){result.imap={ok:false,reason:safeError(e)}}
 finally{imap.close()}
 const smtp=createTransport({host:email.smtpHost,port:email.smtpPort,secure:!local&&email.smtpPort===465,requireTLS:!local,ignoreTLS:local,
  auth:local?undefined:{user:email.user,pass:email.password},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000})
 try{await smtp.verify();result.smtp={ok:true}}
 catch(e){result.smtp={ok:false,reason:safeError(e)}}
 finally{smtp.close()}
 return result
}
function validateSender(b,previous,fail,local){
 const address=b.address?.trim().toLowerCase(),user=b.user?.trim()||address,host=b.smtpHost?.trim()
 const port=Number(b.smtpPort)
 if(!valid(address)||typeof user!=='string'||user.length>254||/[\r\n\0]/.test(user)||!/^[a-zA-Z0-9.-]+$/.test(host||'')||host.includes('..'))fail(400)
 if(!local&&![465,587].includes(port))fail(400)
 if(local&&(!Number.isInteger(port)||port<1||port>65535))fail(400)
 if(typeof b.password!=='string'||b.password.length>1024)fail(400)
 const reusable=previous&&previous.address===address&&(previous.user||address)===user&&previous.smtpHost===host
 const password=b.password||(reusable?previous.password:'')
 if(!password&&!local)fail(400)
 return {address,user,smtpHost:host,smtpPort:port,password}
}
async function diagnoseSender(sender,local){
 const transport=createTransport({host:sender.smtpHost,port:sender.smtpPort,secure:!local&&sender.smtpPort===465,requireTLS:!local,ignoreTLS:local,
  auth:local?undefined:{user:sender.user,pass:sender.password},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000})
 try{await transport.verify();return {smtp:{ok:true}}}
 catch(e){return {smtp:{ok:false,reason:safeError(e)}}}
 finally{transport.close()}
}
module.exports={validate,diagnose,validateSender,diagnoseSender}
