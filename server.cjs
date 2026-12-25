const http=require('node:http'), fs=require('node:fs'), crypto=require('node:crypto')
const {Pool}=require('pg')
const derive=require('node:util').promisify(crypto.scrypt)
const port=Number(process.env.PORT||4317),host='127.0.0.1:'+port
const external=process.env.RESOLVA_ORIGIN
const origin=external||'http://'+host
if(external&&(!external.startsWith('https://')||new URL(external).origin!==external))throw Error('Expected HTTPS origin without path or trailing slash')
const stage=process.env.RESOLVA_STAGE
if(stage&&(!/^resolva_stage_[a-f0-9]{16}$/.test(stage)||port===4317||!process.env.RESOLVA_CONFIG))throw Error('Invalid stage environment')
const passwordFile=stage&&process.env.RESOLVA_STAGE_PASSWORD_FILE?process.env.RESOLVA_STAGE_PASSWORD_FILE:'.db-password'
const pool=new Pool({host:'127.0.0.1',port:55437,user:'resolva',database:stage||'resolva',password:fs.readFileSync(passwordFile,'utf8').trim(),connectionTimeoutMillis:3000,idleTimeoutMillis:30000,statement_timeout:20000})
const runtime=require('./src/server/runtime.cjs')(pool)
pool.on('error',()=>console.error('Database idle connection error'))
const providers=require('./src/server/providers.cjs')
const mail=require('./src/server/mail.cjs')
const smtpPort=Number(process.env.SMTP_PORT||port+6000)
const ready=pool.query(`
CREATE TABLE IF NOT EXISTS accounts(id SERIAL PRIMARY KEY,email TEXT UNIQUE,salt TEXT,hash TEXT,org TEXT,code TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,org INTEGER REFERENCES accounts(id),expires DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS chats(id SERIAL PRIMARY KEY,org INTEGER REFERENCES accounts(id),visitor TEXT UNIQUE,name TEXT,state INTEGER DEFAULT 0,due DOUBLE PRECISION,owned INTEGER DEFAULT 0,tags TEXT DEFAULT '[]',seen INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS byOrg ON chats(org);
CREATE TABLE IF NOT EXISTS messages(id SERIAL PRIMARY KEY,chat INTEGER REFERENCES chats(id),kind INTEGER,body TEXT,at DOUBLE PRECISION,nonce TEXT,UNIQUE(chat,nonce));
`+fs.readFileSync("src/server/channels.sql","utf8")+fs.readFileSync("src/server/support.sql","utf8")+fs.readFileSync("src/server/operations.sql","utf8"))
const token=()=>crypto.randomBytes(32).toString("hex")
function statements(conn){
 const all=async(sql,...args)=>{let n=0;return (await conn.query(sql.replace(/\?/g,()=>"$"+(++n)),args)).rows}
 return {all,one:async(...args)=>(await all(...args))[0],run:all}
}
const {one,all,run}=statements(pool)
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
function fail(status=400){throw Object.assign(new Error(),{status})}
function field(s,n){if(typeof s!=='string'||!s.trim()||s.length>n)fail();return s.trim()}
async function transaction(fn){
 const client=await pool.connect()
 try{await client.query('BEGIN');const result=await fn(statements(client));await client.query('COMMIT');return result}
 catch(e){await client.query('ROLLBACK');throw e}
 finally{client.release()}
}
const scheduled=require('./src/server/scheduled-backup.cjs')
const backupsOn=!stage&&port===4317&&!process.env.RESOLVA_CONFIG&&process.env.RESOLVA_BACKUP!=='off'
if(backupsOn)ready.then(()=>{scheduled.tick();setInterval(scheduled.tick,900000).unref()})
const streams=new Set()
const receiptChecks=new Map()
const acceptance=require('./src/server/mail-acceptance.cjs')({one,run})
const presence=require('./src/server/presence.cjs')({one,all,fail,notify})
const ops=require('./src/server/operations.cjs')({all,one,run,transaction,derive,fail,limit,digest,notify,streams})
ready.then(()=>setInterval(()=>runtime.task('mail',()=>ops.tick()).catch(e=>console.error('poll',e.code)),stage?1000:5000).unref())
const identity=require('./src/server/identity.cjs')({one,run,transaction,fail,field,limit,derive,token,streams,notify})
const support=require('./src/server/support.cjs')({one,all,run,fail,field,notify})
const team=require('./src/server/team.cjs')({one,all,run,transaction,fail,token,digest,notify,streams})
ready.then(()=>mail.incoming({one,transaction,notify,port:smtpPort}))
function notify(org,chat){
 for(const s of streams)if(!s.res.writableEnded&&s.org===org&&(!s.chat||s.chat===chat||chat==='visitors'))s.res.write('data: refresh\n\n')
}
async function wake(){
 presence.expire()
 await support.alerts()
 const now=Date.now()
 await run('DELETE FROM sessions WHERE expires<=?',now)
 for(const s of streams){
  if(s.res.writableEnded)continue
  if(s.expires<=now)s.res.end()
  else s.res.write(': ping\n\n')
 }
 for(const c of await all('UPDATE chats SET state=0,due=NULL WHERE state=2 AND due<=? RETURNING id,org',now)){
  notify(c.org)
 }
}
ready.then(()=>setInterval(()=>runtime.task('reminders',wake).catch(e=>console.error(e.code)),5000).unref())
const limits=new Map()
function limit(key,n){
 const now=Date.now()
 for(const [k,v] of limits)if(v.until<now)limits.delete(k)
 if(!limits.has(key))limits.set(key,{until:now+60000,count:0})
 if(++limits.get(key).count>n)fail(429)
}
async function handle(req,res){
 if(req.headers.host!==new URL(origin).host)fail(403)
 const path=req.url
 if(req.method==='GET'&&path==='/healthz'){
  const healthy=await runtime.health();res.statusCode=healthy?200:503;res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({status:healthy?'ok':'unavailable'}))
 }
 if(req.method==='GET'&&path==='/demo'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fs.readFileSync('Resolva-experience.html'))}
 if(req.method==='GET'&&path==='/home'){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end(fs.readFileSync('home.html'))
 }
 const asset=new Map([['/brand.svg','image/svg+xml'],['/showcase.png','image/png'],['/mobile.png','image/png'],['/app.webmanifest','application/manifest+json'],['/sw.js','application/javascript'],['/icon192.png','image/png'],['/icon512.png','image/png']])
 if(req.method==='GET'&&asset.has(path)){res.setHeader('Content-Type',asset.get(path));return res.end(fs.readFileSync(path.slice(1)))}
 if(req.method==='GET'&&path==='/widget.js'){
  res.setHeader('Content-Type','application/javascript; charset=utf-8')
  return res.end(fs.readFileSync('widget.js'))
 }
 if(req.method==='GET'&&/^\/preview\/[a-f0-9]{32}$/.test(path)){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Resolva</title><main style="font:16px system-ui;padding:8vw"><h1>Resolva</h1>网站接入预览 · 点击右下角开始咨询</main><script src="/widget.js" data-resolva="'+path.split('/').pop()+'"></script>')
 }
 if(req.method==='GET'&&(path==='/'||/^\/chat\/[a-f0-9]{32}$/.test(path))){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end(fs.readFileSync(path==='/'?'Resolva.html':'visitor.html'))
 }
 if(req.method==='GET'&&path==='/favicon.ico'){res.writeHead(204);return res.end()}
 const match=path.match(/^\/api\/(?:([a-f0-9]{32})\/)?([a-z]+)$/)
 if(!match)fail(404)
 const [,code,action]=match
 const cookies=Object.fromEntries((req.headers.cookie||'').split('; ').map(c=>c.split('=')))
 const cookie=(name,value,ttl)=>res.setHeader('Set-Cookie',name+'='+value+'; HttpOnly; SameSite=Strict; Path=/api/'+(code?code+'/':'')+'; Max-Age='+ttl+(external?'; Secure':''))
 const ok=(data={ok:true})=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 let b={}
 if(req.method==='POST'){
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')fail(403)
  const chunks=[];let size=0
  for await(const chunk of req){if((size+=chunk.length)>(action==='read'?1048576:['send','compose'].includes(action)?4250000:32768))fail(413);chunks.push(chunk)}
  try{b=JSON.parse(Buffer.concat(chunks))}catch{fail()}
  if(!b||typeof b!=='object')fail()
 }else if(req.method!=='GET'||action!=='events')fail(405)
 if(!code&&action==='policy')return ok({enabled:identity.enabled(),inviteOnly:!!external})
 if(!code&&action==='issue'){
  if(external&&b.purpose==='register'&&!await one('SELECT org FROM invites WHERE hash=? AND email=? AND expires>?',digest(String(b.invite||'')),String(b.email||'').toLowerCase(),Date.now()))fail(403)
  return ok(await identity.issue(b))
 }
 if(!code&&action==='recover')return ok(await identity.password(b))
 if(!code&&['register','login'].includes(action)){
  const email=field(b.email,254).toLowerCase()
  if(!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||typeof b.password!=='string'||b.password.length<10||b.password.length>128)fail()
  limit('auth',40);limit(email,10)
  let user=await one('SELECT * FROM accounts WHERE email=?',email)
  const salt=user?.salt||token(),hash=await derive(b.password,salt,64)
  if(action==='register'){
   if(external&&!b.invite)fail(403)
   if(user||await one('SELECT id FROM accounts WHERE email=?',email))fail(409)
   const verified=identity.enabled()
   if(external&&!verified)fail(503)
   if(verified)identity.consume(email,'register',b.code)
   user=await team.register(email,salt,hash.toString('hex'),b.invite?null:field(b.org,40),b.invite,verified)
   if(user.parent)notify(user.parent)
  }else if(!user?.active||!crypto.timingSafeEqual(hash,Buffer.from(user.hash,'hex')))fail(401)
  const key=token()
  await transaction(async({one,run})=>{
   if(!await one('UPDATE accounts SET last_login=? WHERE id=? AND hash=? AND active RETURNING id',Date.now(),user.id,hash.toString('hex')))fail(401)
   await run('INSERT INTO sessions VALUES(?,?,?)',digest(key),user.id,Date.now()+86400000)
  })
  cookie('session',key,86400);return ok()
 }
 const session=digest(cookies.session||'')
 const user=code?await one('SELECT id,org,branding FROM accounts WHERE code=?',code):
 await one('SELECT o.id,a.id AS agent,a.email,a.verified,o.org,o.branding,o.code,o.mailbox,a.parent IS NULL AS admin,s.expires FROM accounts a JOIN accounts o ON o.id=coalesce(a.parent,a.id) JOIN sessions s ON s.org=a.id WHERE a.active AND s.hash=? AND expires>?',session,Date.now())
 if(!user)fail(code?404:401)
 const org=user.id
 let chat=code?await one('SELECT id,state,rating FROM chats WHERE visitor=? AND org=?',digest(cookies.visitor||''),org):null
 if(code&&action==='start'){
  if(!chat){
   limit('visitor',100)
   const key=token()
   await run('INSERT INTO chats(org,visitor,name) VALUES(?,?,?)',org,digest(key),b.name?field(b.name,50):'访客')
   cookie('visitor',key,2592000)
  }
  return ok()
 }
 if(code&&!chat)fail(401)
 if(action==='events'){
  res.writeHead(200,{'Content-Type':'text/event-stream'})
  res.write('data: refresh\n\n')
  const s={org,agent:user.agent,chat:chat?.id,res,expires:user.expires||Infinity,session}
  streams.add(s);res.on('close',()=>streams.delete(s));return
 }
 if(!code&&['scope','archive','erase','audit','autosync','retention','retentionsave','retentionlist','retentionreview','retentionexport','retainreviewed'].includes(action))return ok(await ops.action(user,action,b))
 if(!code&&['rename','brand','rules','invite','member','cancel','library','remove','profile','deliver','export','pull'].includes(action)){
  res.once('finish',()=>{
   if(res.statusCode===200)ops.audit(user,action==='member'?(b.active?'enable':'disable'):action,b.id).catch(e=>console.error('activity',e.code))
  })
 }
 if(['rate','push','file','library','rules','remove'].includes(action))return ok(await support.action({user,code,chat,session,action,b}))
 if(code&&action==='history'){
  const before=Number.isInteger(b.before)&&b.before>0?b.before:2147483647
  const messages=await all('SELECT id,kind,body,at,filename FROM messages WHERE chat=? AND kind IN(0,1) AND id<? ORDER BY id DESC LIMIT 51',chat.id,before)
  const more=messages.length>50
  if(more)messages.pop()
  return ok({messages:messages.reverse(),more})
 }
 if(!code&&action==='locate'){
  const target=await one('SELECT id FROM chats WHERE org=? AND id=?',org,b.id)
  if(!target)fail(404)
  const q=typeof b.q==='string'?b.q.trim().toLowerCase():''
  if(!q||q.length>200)fail(400)
  const terms=q.split(/\s+/).filter(Boolean).slice(0,20)
  if(b.focus!==undefined&&(!Number.isInteger(b.focus)||b.focus<1))fail(400)
  const focus=await one(`WITH candidates AS (
   SELECT id,CASE WHEN NOT EXISTS(SELECT 1 FROM unnest(?::text[]) t WHERE strpos(lower(concat_ws(' ',body,filename)),t)=0) THEN 0 ELSE 1 END AS tier
   FROM messages WHERE chat=? AND EXISTS(SELECT 1 FROM unnest(?::text[]) t WHERE strpos(lower(concat_ws(' ',body,filename)),t)>0)
  ), matches AS (
   SELECT id FROM candidates WHERE tier=(SELECT min(tier) FROM candidates)
  ), ranked AS (
   SELECT id,lag(id) OVER(ORDER BY id) AS older,lead(id) OVER(ORDER BY id) AS newer,
   row_number() OVER(ORDER BY id) AS position,count(*) OVER() AS total FROM matches
  )
  SELECT * FROM ranked WHERE (?::integer IS NULL OR id=?) ORDER BY id DESC LIMIT 1`,terms,target.id,terms,b.focus||null,b.focus||null)
  if(!focus)return ok({focus:null,messages:[]})
  const messages=await all(`SELECT * FROM (
   (SELECT id,kind,body,at,author,delivery,filename FROM messages WHERE chat=? AND id<=? ORDER BY id DESC LIMIT 26)
   UNION ALL
   (SELECT id,kind,body,at,author,delivery,filename FROM messages WHERE chat=? AND id>? ORDER BY id LIMIT 25)
  ) context ORDER BY id`,target.id,focus.id,target.id,focus.id)
  return ok({focus:focus.id,older:focus.older,newer:focus.newer,position:Number(focus.position),total:Number(focus.total),messages})
 }
 if(!code&&action==='history'){
  const target=await one('SELECT id FROM chats WHERE org=? AND id=?',org,b.id)
  if(!target)fail(404)
  const before=Number.isInteger(b.before)&&b.before>0?b.before:2147483647
  const messages=await all('SELECT id,kind,body,at,author,delivery,filename FROM messages WHERE chat=? AND id<? ORDER BY id DESC LIMIT 51',target.id,before)
  const more=messages.length>50
  if(more)messages.pop()
  return ok({messages:messages.reverse(),more})
 }
 if(!code&&action==='search'){
  const text=typeof b.q==='string'?b.q.trim().toLowerCase():''
  if(text.length>200)fail(400)
  const terms=text.split(/\s+/).filter(Boolean).slice(0,20)
  const matches=await all(`SELECT c.id FROM chats c
   LEFT JOIN profiles p ON p.org=c.org AND p.identity=coalesce(c.address,'#'||c.id)
   LEFT JOIN accounts a ON a.id=c.assignee
   WHERE c.org=? AND NOT EXISTS(SELECT 1 FROM unnest(?::text[]) t WHERE
    strpos(lower(concat_ws(' ',c.name,p.alias,c.address,c.subject,a.email,'#'||c.id,c.tags,
     (SELECT string_agg(concat_ws(' ',body,filename),' ') FROM messages WHERE chat=c.id))),t)=0)`,org,terms)
  return ok({ids:matches.map(c=>c.id)})
 }
 if(action==='read'){
  const extra=await support.read(org,!!code)
  if(code){
   const paged=b.compact===true
   const hasAfter=Number.isInteger(b.after)&&b.after>=0
   const after=hasAfter?b.after:0
   const messages=await all(`SELECT id,kind,body,at,filename FROM messages WHERE chat=? AND kind IN(0,1) AND id>?
    ORDER BY CASE WHEN ?::boolean THEN -id ELSE id END LIMIT ?`,chat.id,after,!hasAfter,paged?51:2147483647)
   const more=paged&&messages.length>50
   if(more)messages.pop()
   if(!hasAfter)messages.reverse()
   return ok({...extra,state:chat.state,rating:chat.rating,org:user.org,branding:user.branding,messages,more})
  }
  const known=Array.isArray(b.known)?b.known.filter(n=>n&&Number.isInteger(n.id)&&/^\d{1,18}$/.test(n.v)).slice(0,15000):[]
  const windowed=b.window===true
  const before=Number.isSafeInteger(b.before)&&b.before>0?b.before:2147483647
  const boundary=windowed?before:2147483647
  const pageLimit=windowed?51:2147483647
  const chats=await all(`WITH cached AS (SELECT * FROM jsonb_to_recordset(?::jsonb) AS x(id integer,v bigint))
    SELECT c.id,c.name,c.revision,
    (SELECT count(*)::int FROM messages WHERE chat=c.id) AS message_count,
    (SELECT count(filename)>0 FROM messages WHERE chat=c.id) AS has_files,
    (SELECT row_to_json(f) FROM (SELECT id,kind,body,at FROM messages WHERE chat=c.id ORDER BY id LIMIT 1)f) AS first_message,
    (SELECT row_to_json(f) FROM (SELECT id,at FROM messages WHERE chat=c.id AND kind=1 AND delivery IS NULL ORDER BY id LIMIT 1)f) AS first_reply,
    c.rating,c.alerted,c.state,c.due,c.owned,c.assignee,c.address,c.subject,c.tags,coalesce(r.seen,0) AS seen,
    CASE WHEN cached.v=c.revision THEN NULL ELSE
    (SELECT json_agg(json_build_object('id',m.id,'kind',m.kind,'body',m.body,'at',m.at,'author',m.author,'delivery',m.delivery,'filename',m.filename) ORDER BY m.id) FROM (SELECT * FROM messages WHERE chat=c.id ORDER BY id DESC LIMIT ?) m) END AS messages
    FROM chats c JOIN LATERAL (SELECT id FROM messages WHERE chat=c.id ORDER BY id DESC LIMIT 1) latest ON true
    LEFT JOIN cached ON cached.id=c.id LEFT JOIN reads r ON r.chat=c.id AND r.agent=?
    WHERE c.org=? AND c.id<? ORDER BY CASE WHEN ?::boolean THEN c.id ELSE latest.id END DESC LIMIT ?`,JSON.stringify(known),b.compact===true?50:2147483647,user.agent,org,boundary,windowed,pageLimit)
  const hasMore=windowed&&chats.length>50
  if(hasMore)chats.pop()
  const next=hasMore?chats.at(-1).id:null
  const mailJob=user.admin?await one('SELECT enabled,checked,failed,added,skipped FROM mail_jobs WHERE org=?',org):null
  const services=providers.info(user.mailbox)
  const backupStatus=scheduled.status()
  return ok({...extra,...user,acceptance:await acceptance.read(user,services.address),typing:await presence.list(user),hasMore,next,mailJob,backup:user.admin&&backupsOn?{verified:backupStatus.verified,failed:backupStatus.failed,copyEnabled:backupStatus.copyEnabled,copy:backupStatus.copy}:null,profiles:await all('SELECT identity,alias,city,lang,memo FROM profiles WHERE org=?',org),subscribed:!!await one('SELECT 1 FROM subscriptions WHERE session=?',session),services,...await team.info(user),inbox:mail.from(user.mailbox),smtpPort,chats})
 }
 if(!code){
  if(action==='typing'){limit('typing'+user.agent,120);return ok(await presence.set(user,session,b))}
  if(action==='identitysettings'||action==='identitysetup'){
   if(!user.admin)fail(403)
   limit('identitysetup'+user.id,8)
   const previous=providers.identity()
   if(action==='identitysettings')return ok(previous?{address:previous.address,user:previous.user||previous.address,smtpHost:previous.smtpHost||'',smtpPort:previous.smtpPort||465,hasPassword:!!previous.password}:null)
   const local=!!stage&&b.smtpHost==='127.0.0.1'
   const setup=require('./src/server/mail-setup.cjs')
   const sender=setup.validateSender(b,previous,fail,local)
   const result=await setup.diagnoseSender(sender,local)
   if(result.smtp.ok){
    providers.saveIdentity(sender)
    await ops.audit(user,'identitysetup')
    notify(org)
    return ok({...result,saved:true})
   }
   return ok({...result,saved:false})
  }
  if(action==='mailsettings'||action==='mailsetup'){
   if(!user.admin)fail(403)
   limit('mailsetup'+user.id,8)
   const previous=providers.emailConfig(user.mailbox)
   if(action==='mailsettings')return ok(previous?{address:previous.address,user:previous.user||previous.address,imapHost:previous.imapHost||'',imapPort:previous.imapPort||993,smtpHost:previous.smtpHost||'',smtpPort:previous.smtpPort||465,hasPassword:!!previous.password}:null)
   const local=!!stage&&b.imapHost==='127.0.0.1'&&b.smtpHost==='127.0.0.1'
   const setup=require('./src/server/mail-setup.cjs')
   const email=setup.validate(b,previous,fail,local)
   const result=await setup.diagnose(email,local)
   if(result.imap.ok&&result.smtp.ok){
    providers.saveEmail(user.mailbox,email)
    await acceptance.reset(user,email.address)
    receiptChecks.delete(user.agent)
    await ops.audit(user,'mailsetup')
    notify(org);return ok({...result,saved:true})
   }
   return ok({...result,saved:false})
  }
  if(action==='runtime'){if(!user.admin)fail(403);return ok({...runtime.snapshot(),backupsOn,backup:backupsOn?scheduled.status():null})}
  if(action==='backupinventory'){
   if(!user.admin)fail(403)
   if(!backupsOn)return ok({disabled:true})
   const days=b.days??30
   if(!Number.isInteger(days)||days<1||days>3650)fail(400)
   return ok({...scheduled.inventory(days),verification:scheduled.verification()})
  }
  if(action==='backupverify'){
   if(!user.admin||!backupsOn)fail(403)
   limit('backupverify'+user.id,6)
   try{return ok(scheduled.verify(b.name))}
   catch{fail(409)}
  }
  if(action==='readiness'){
   if(!user.admin)fail(403)
   const backup=scheduled.status()
   return ok({
    database:await runtime.health(),
    https:!!external,
    backup:backupsOn&&!!backup.verified&&!backup.failed&&Date.now()-backup.verified<172800000,
    backupTime:backupsOn?backup.verified||null:null,
    identity:identity.enabled(),
    mailbox:!!providers.info(user.mailbox).address,
    attachmentScan:require('./src/server/attachment-scan.cjs').settings().host?'configured':'disabled',
    scannerHealth:await require('./src/server/attachment-scan.cjs').health(),
    acceptance:await acceptance.read(user,providers.info(user.mailbox).address)
   })
  }
  if(action==='verify')return ok(await identity.verify(user,b))
  if(action==='identitysendtest'){
   if(!user.admin)fail(403)
   const result=await identity.sendTrial(user)
   await ops.audit(user,'identitysendtest')
   return ok(result)
  }
  if(action==='emailsendtest'||action==='inboxtest'){
   if(!user.admin)fail(403)
   const result=await identity.sendTrial(user,true,action==='inboxtest')
   if(action==='inboxtest')await acceptance.sent(user,result.address,result.messageId)
   for(const [agent,record] of receiptChecks)if(record.until<=Date.now())receiptChecks.delete(agent)
   receiptChecks.set(user.agent,{org:user.id,messageId:result.messageId,until:Date.now()+600000})
   await ops.audit(user,'emailsendtest')
   return ok({accepted:result.accepted,address:result.address})
  }
  if(action==='emailreceipt'||action==='emailimporttest'){
   if(!user.admin)fail(403)
   limit('receipt'+user.agent,12)
   const check=receiptChecks.get(user.agent)
   if(!check||check.org!==user.id||check.until<Date.now()){
    receiptChecks.delete(user.agent)
    fail(409)
   }
   try{
    const result=await providers.checkReceipt(user.mailbox,check.messageId,stage,user.id,transaction,action==='emailimporttest')
    if(result.found){
     const address=providers.info(user.mailbox).address
     await acceptance.mark(user,address,'received',check.messageId)
     if(result.imported||result.duplicate)await acceptance.mark(user,address,'imported',check.messageId)
    }
    if(action==='emailimporttest'&&result.imported)notify(user.id)
    return ok(result)
   }
   catch{fail(502)}
  }
  if(action==='password')return ok(await identity.password(b,user))
  if(action==='logout'){
   presence.remove(session)
   await run('DELETE FROM sessions WHERE hash=?',session);cookie('session','',0)
   for(const s of streams)if(!s.chat&&s.session===session)s.res.end()
   return ok()
  }
  if(['member','invite','cancel'].includes(action))return ok(await team.manage(user,action,b))
  if(['pull','deliver','assist'].includes(action))return ok(await providers.handle({action,b,user,one,run,fail,field,notify,transaction,limit}))
  if(action==='brand'){
   if(!user.admin)fail(403)
   const name=String(b.name||'').trim(),welcome=String(b.welcome||'').trim()
   if(name.length>50||welcome.length>220||!/^#[0-9a-f]{6}$/i.test(b.color))fail()
   await run('UPDATE accounts SET branding=? WHERE id=?',JSON.stringify({name,welcome,color:b.color}),org)
   notify(org);for(const s of streams)if(s.org===org&&s.chat&&!s.res.writableEnded)s.res.write('data: refresh\n\n')
   return ok()
  }
  if(action==='sample'){
   if(!user.admin)fail(403)
   limit('sample'+org,6)
   const local=require('nodemailer').createTransport({host:'127.0.0.1',port:smtpPort,ignoreTLS:true,connectionTimeout:3000})
   await local.sendMail({from:'Alex <alex@example.com>',to:mail.from(user.mailbox),subject:'测试来信 · 配送咨询',text:'你好，我想确认订单的预计送达日期。谢谢！'})
   return ok()
  }
  if(action==='compose'||action==='export'){
   const result=await mail.handle({user,action,b,fail,field,one,transaction})
   if(action==='compose')notify(org)
   return ok(result)
  }
  if(action==='rename'){if(!user.admin)fail(403);await run('UPDATE accounts SET org=? WHERE id=?',field(b.org,40),org);notify(org);return ok()}
  chat=await one('SELECT * FROM chats WHERE org=? AND id=?',org,b.id??-1)
  if(!chat)fail(404)
  if(action==='profile'){
   const values=['alias','city','lang','memo'].map((k,i)=>{
    if(typeof b[k]!=='string'||b[k].length>(i===3?1000:80))fail()
    return b[k].trim()
   })
   await run('INSERT INTO profiles(org,identity,alias,city,lang,memo) VALUES(?,?,?,?,?,?) ON CONFLICT(org,identity) DO UPDATE SET alias=excluded.alias,city=excluded.city,lang=excluded.lang,memo=excluded.memo',org,chat.address||'#'+chat.id,...values)
   notify(org);return ok()
  }
  if(action==='edit'){
   if(b.state!==undefined){
    if(![0,1,2,3].includes(b.state))fail()
    const due=b.state===2?Date.parse(b.due):null
    if(b.state===2&&!(due>Date.now()))fail()
    await transaction(async({one,run})=>{
    await one('SELECT id FROM chats WHERE id=? FOR UPDATE',chat.id)
    if(b.last!==(await one('SELECT MAX(id) n FROM messages WHERE chat=?',chat.id)).n)fail(409)
    await run('UPDATE chats SET state=?,due=? WHERE id=?',b.state,due,chat.id)
    })
   }else if(Array.isArray(b.tags)&&b.tags.length<=30)await run('UPDATE chats SET tags=? WHERE id=?',JSON.stringify(b.tags.map(v=>field(v,40))),chat.id)
   else if('assignee' in b||typeof b.owned==='boolean'){
    const target='assignee' in b?b.assignee:b.owned?user.agent:null
    await transaction(async({one,run})=>{
     if(target!==null&&!await one('SELECT id FROM accounts WHERE active AND id=? AND (parent=? OR id=?) FOR SHARE',target,org,org))fail(403)
     await run('UPDATE chats SET owned=?,assignee=? WHERE id=?',+(target!==null),target,chat.id)
    })
   }
   else if(Number.isInteger(b.seen))await run('INSERT INTO reads(chat,agent,seen) VALUES(?,?,?) ON CONFLICT(chat,agent) DO UPDATE SET seen=greatest(reads.seen,excluded.seen)',chat.id,user.agent,b.seen)
   else fail()
   notify(org,b.state!==undefined?chat.id:null);return ok()
  }
 }
 if(action!=='send')fail(404)
 
 const [filename,payload]=support.attachment(b.file,fail)
 await require('./src/server/attachment-scan.cjs').enforce(payload,fail)
 const kind=code?0:b.note?2:1,body=field(b.body||filename,4000),nonce=field(b.nonce,80)
 limit('send'+chat.id,120)
 const inserted=await transaction(async({one,run})=>{
  if(!code&&!await one('SELECT id FROM accounts WHERE id=? AND active FOR SHARE',user.agent))fail(401)
  await one('SELECT id FROM chats WHERE id=? FOR UPDATE',chat.id)
  if(await one('SELECT id FROM messages WHERE chat=? AND nonce=?',chat.id,nonce))return false
  if(kind===1&&(await one('SELECT max(id) n FROM messages WHERE chat=?',chat.id)).n!==b.last)fail(409)
  const outgoing=kind===1&&chat.address
  const [mid,raw]=outgoing?await mail.render(user,chat,body,(await one('SELECT mid FROM messages WHERE chat=? AND mid IS NOT NULL ORDER BY id DESC LIMIT 1',chat.id))?.mid,filename,payload):[null,null]
  await run('INSERT INTO messages(chat,kind,body,at,nonce,author,mid,rawmail,delivery,filename,payload) VALUES(?,?,?,?,?,?,?,?,?,?,?)',chat.id,kind,body,Date.now(),nonce,user.email||null,mid,raw,outgoing?'local':null,filename,payload)
  if(!kind)await run('UPDATE chats SET state=0,due=NULL WHERE id=?',chat.id)
  if(kind===1)await run('UPDATE chats SET state=?,owned=1,assignee=coalesce(assignee,?),due=NULL WHERE id=?',outgoing?0:b.done?3:1,user.agent,chat.id)
  return true
 })
 if(!code)presence.remove(session,chat.id)
 if(inserted&&!kind)support.push(org,chat.id).catch(()=>{})
 if(inserted)notify(org,kind===2?null:chat.id)
 ok()
}
ready.then(()=>http.createServer((req,res)=>{
 runtime.watch(res)
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 if(external||!/^\/chat\/[a-f0-9]{32}$/.test(req.url))res.setHeader('X-Frame-Options',req.url.startsWith('/chat/')?'SAMEORIGIN':'DENY')
 handle(req,res).catch(e=>{if(e.code==='23505')e.status=409;if(!e.status)console.error(e.code||e.name);if(!res.headersSent)res.writeHead(e.status||500);res.end()})
}).listen(port,'127.0.0.1',()=>console.log('Resolva http://'+host))).catch(e=>{console.error(e.code);process.exit(1)})
