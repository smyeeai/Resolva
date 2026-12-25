const attachment=require('./attachment.cjs')
const scanner=require('./attachment-scan.cjs')
const {SMTPServer}=require('smtp-server')
const {simpleParser}=require('mailparser')
const mailer=require('nodemailer')
const {randomUUID,createHash}=require('node:crypto')
const valid=s=>typeof s==='string'&&s.length<=254&&/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s)
const clean=s=>String(s||'').replace(/[\r\n\0]/g,' ').slice(0,200).trim()
const from=key=>'support+'+key+'@resolva.test'
const id=()=>'<'+randomUUID()+'@resolva.test>'
const transport=mailer.createTransport({streamTransport:true,buffer:true,newline:'windows',disableFileAccess:true,disableUrlAccess:true})
async function render(user,chat,body,previous,filename,payload){
 const messageId=id()
 const out=await transport.sendMail({from:user.sender||from(user.mailbox),to:chat.address,subject:(previous?'Re: ':'')+clean(chat.subject),text:body,attachments:filename?[{filename,content:payload}]:[],messageId,inReplyTo:previous||undefined,references:previous||undefined})
 return [messageId,out.message.toString('base64')]
}
async function ingest(raw,org,transaction){
     const mail=await simpleParser(raw,{skipHtmlToText:true,skipTextToHtml:true})
     const sender=mail.from?.value[0],address=sender?.address?.toLowerCase()
     if(!valid(address)||mail.text?.length>20000||mail.attachments.length>1)return false
     const part=mail.attachments[0]
     let filename,payload
     if(part){
      try{[filename,payload]=attachment({name:part.filename,data:part.content.toString('base64')},()=>{throw Error()})}
      catch{return false}
     }
     const body=mail.text?.trim()||filename
     if(payload)await scanner.enforce(payload,()=>{throw Error('Attachment scan rejected')})
     if(!body)return false
     const mid=clean(mail.messageId)||'<'+createHash('sha256').update(raw).digest('hex')+'@resolva.test>'
     return transaction(async({one,run})=>{
      await one('SELECT id FROM accounts WHERE id=? FOR UPDATE',org)
      if(await one('SELECT 1 FROM suppressed WHERE org=? AND fingerprint=?',org,createHash('sha256').update(mid).digest('hex')))return null
      if(await one('SELECT m.id FROM messages m JOIN chats c ON c.id=m.chat WHERE c.org=? AND m.mid=?',org,mid))return null
      const refs=[mail.inReplyTo,...[mail.references||[]].flat()].filter(Boolean).map(clean)
      let chat=await one('SELECT c.id FROM chats c JOIN messages m ON m.chat=c.id WHERE c.org=? AND c.address=? AND m.mid=ANY(?::text[]) ORDER BY m.id DESC LIMIT 1 FOR UPDATE OF c',org,address,refs)
      if(!chat)chat=await one('INSERT INTO chats(org,name,address,subject) VALUES(?,?,?,?) RETURNING id',org,clean(sender.name)||address,address,clean(mail.subject)||'(无主题)')
      await run('INSERT INTO messages(chat,kind,body,at,nonce,mid,filename,payload) VALUES(?,0,?,?,?,?,?,?)',chat.id,body,Date.now(),randomUUID(),mid,filename,payload)
      await run('UPDATE chats SET state=0,due=NULL WHERE id=?',chat.id)
      return true
     })
}
function incoming({one,transaction,notify,port}){
 const smtp=new SMTPServer({
  disabledCommands:['AUTH','STARTTLS'],authOptional:true,size:5242880,
  onRcptTo(address,session,done){
   const key=address.address.toLowerCase().match(/^support\+([0-9a-f]{24})@resolva\.test$/)?.[1]
   if(!key||session.envelope.rcptTo.length)return done(new Error('Invalid recipient'))
   one('SELECT id FROM accounts WHERE mailbox=? AND parent IS NULL',key).then(row=>{
    if(!row)return done(new Error('Mailbox not found'))
    session.target=row.id;done()
   },()=>done(new Error('Mailbox unavailable')))
  },
  onData(stream,session,done){
   const chunks=[];let size=0
   stream.on('data',chunk=>{if((size+=chunk.length)<=5242880)chunks.push(chunk)})
   stream.on('end',async()=>{
    try{
     if(size>5242880)throw Error()
     const org=session.target
     const imported=await ingest(Buffer.concat(chunks),org,transaction)
     if(imported===false)throw Error()
     notify(org);done()
    }catch{done(new Error('Plain text, up to one PNG/JPEG/PDF/TXT (3 MiB), total 5 MiB'))}
   })
  }
 })
 smtp.on('error',e=>console.error('SMTP',e.code))
 smtp.listen(port,'127.0.0.1')
}
async function handle({user,action,b,fail,field,one,transaction}){
 const org=user.id
 if(action==='export'){
  const m=await one('SELECT rawmail FROM messages m JOIN chats c ON c.id=m.chat WHERE c.org=? AND m.id=? AND m.kind=1 AND m.rawmail IS NOT NULL',org,b.id)
  if(!m)fail(404)
  return m
 }
 if(!valid(b.to))fail()
 const subject=field(b.subject,160)
 if(/[\r\n]/.test(subject))fail()
 const body=field(b.body,4000),nonce=field(b.nonce,80)
 const [filename,payload]=attachment(b.file,fail)
 await scanner.enforce(payload,fail)
 const [mid,raw]=await render(user,{address:b.to,subject},body,null,filename,payload)
 const id=await transaction(async({one,run})=>{
  await one('SELECT id FROM accounts WHERE id=? FOR UPDATE',org)
  const prev=await one('SELECT chat FROM messages m JOIN chats c ON c.id=m.chat WHERE c.org=? AND m.author=? AND m.nonce=?',org,user.email,nonce)
  if(prev)return prev.chat
  const {id}=await one('INSERT INTO chats(org,address,name,subject,owned,assignee,state) VALUES(?,?,?,?,1,?,0) RETURNING id',org,b.to.toLowerCase(),b.to,subject,user.agent)
  await run("INSERT INTO messages(chat,kind,body,at,nonce,mid,rawmail,delivery,author,filename,payload) VALUES(?,1,?,?,?,?,?,'local',?,?,?)",id,body,Date.now(),nonce,mid,raw,user.email,filename,payload)
  return id
 })
 return {id}
}
module.exports={from,valid,render,incoming,handle,ingest}
