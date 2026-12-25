const fs=require('node:fs'),webpush=require('web-push')
const keyfile='.push-keys'
if(!fs.existsSync(keyfile))fs.writeFileSync(keyfile,JSON.stringify(webpush.generateVAPIDKeys()),{flag:'wx',mode:0o600})
const keys=JSON.parse(fs.readFileSync(keyfile,'utf8'))
webpush.setVapidDetails('mailto:admin@resolva.test',keys.publicKey,keys.privateKey)
const attachment=require('./attachment.cjs')
function support({all,one,run,fail,field,notify}){
 async function push(org,id){
  const list=await all(`SELECT p.data FROM subscriptions p JOIN sessions s ON p.session=s.hash JOIN accounts a ON a.id=s.org JOIN chats c ON c.org=coalesce(a.parent,a.id)
   WHERE c.org=? AND c.id=? AND a.active AND (c.assignee IS NULL OR c.assignee=a.id) AND s.expires>?`,org,id,Date.now())
  await Promise.allSettled(list.map(async({data})=>{
   try{await webpush.sendNotification(data,JSON.stringify({id}),{TTL:90,timeout:8000})}
   catch(e){if([404,410].includes(e.statusCode))await run('DELETE FROM subscriptions WHERE endpoint=?',data.endpoint)}
  }))
 }
 async function alerts(){
  const due=await all('UPDATE chats c SET alerted=true FROM accounts a WHERE c.org=a.id AND a.sla>0 AND c.state=0 AND NOT c.alerted AND c.waiting+a.sla*60000<=? RETURNING c.org,c.id',Date.now())
  for(const c of due){notify(c.org);push(c.org,c.id).catch(()=>{})}
 }
 async function read(org,guest){
  const library=await all('SELECT id,locale,title,body,public FROM library WHERE org=? AND (public OR NOT ?::boolean) ORDER BY id DESC',org,guest)
  if(guest)return {library}
  const ratings=await all('SELECT f.chat,f.score FROM feedback f JOIN chats c ON c.id=f.chat WHERE c.org=?',org)
  return {library,ratings,pushKey:keys.publicKey,...await one('SELECT routing,sla FROM accounts WHERE id=?',org)}
 }
 async function action({user,code,chat,session,action,b}){
  const org=user.id
  if(action==='file'){
   const row=await one('SELECT m.filename,encode(m.payload,\'base64\') AS data FROM messages m JOIN chats c ON m.chat=c.id WHERE c.org=? AND m.id=? AND m.payload IS NOT NULL AND (?::boolean OR (m.chat=? AND m.kind<>2))',org,b.id,!code,chat?.id||0)
   if(!row)fail(404)
   await require('./attachment-scan.cjs').enforce(Buffer.from(row.data,'base64'),fail)
   return row
  }
  if(code){
   if(action!=='rate'||!Number.isInteger(b.value)||b.value<1||b.value>5)fail(403)
   if(!await one('WITH rated AS (UPDATE chats SET rating=? WHERE id=? AND state=3 AND rating IS NULL RETURNING id,rating) INSERT INTO feedback(chat,score) SELECT id,rating FROM rated RETURNING id',b.value,chat.id))fail(409)
   notify(org,chat.id);return {}
  }
  if(action==='push'){
   if(!b.subscription){await run('DELETE FROM subscriptions WHERE session=?',session);return {}}
   const {endpoint,keys}=b.subscription
   if(!/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//.test(endpoint)||!keys?.auth||!keys.p256dh)fail()
   await run('INSERT INTO subscriptions VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET session=excluded.session,data=excluded.data',endpoint,session,JSON.stringify({endpoint,keys}))
   return {}
  }
  if(!user.admin)fail(403)
  if(action==='rules'){
   if(!Number.isInteger(b.sla)||b.sla<0||b.sla>1440||typeof b.routing!=='boolean')fail()
   await run('UPDATE accounts SET routing=?,sla=? WHERE id=?',b.routing,b.sla,org)
   await run('UPDATE chats SET alerted=false WHERE org=? AND alerted AND (?::integer=0 OR waiting+?::integer*60000>?)',org,b.sla,b.sla,Date.now())
  }else if(action==='library'){
   if(!Number.isInteger(b.locale)||b.locale<0||b.locale>8||typeof b.public!=='boolean')fail()
   const values=[b.locale,field(b.title,90),field(b.body,4000),b.public,org]
   if(b.id){
    if(!await one('UPDATE library SET locale=?,title=?,body=?,public=? WHERE org=? AND id=? AND public=? RETURNING id',...values,b.id,b.public))fail(404)
   }else await run('INSERT INTO library(locale,title,body,public,org) VALUES(?,?,?,?,?)',...values)
  }else if(action==='remove'){
   if(!await one('DELETE FROM library WHERE org=? AND id=? RETURNING id',org,b.id))fail(404)
  }else fail(400)
  notify(org)
  if(action==='library'||action==='remove')notify(org,'visitors')
  return {}
 }
 return {push,alerts,read,action,attachment}
}
module.exports=support
