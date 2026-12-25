const {timingSafeEqual}=require('node:crypto')
const providers=require('./providers.cjs')
module.exports=function operations({all,one,run,transaction,derive,fail,limit,digest,notify,streams}){
 const audit=(u,action,target=null,execute=run)=>execute('INSERT INTO activity(org,actor,action,target) VALUES(?,?,?,?)',u.id,u.agent,action,Number.isInteger(target)?target:null)
 async function privacy(user,b,action){
  const org=user.id
  if(action==='retainreviewed'){
   if(!Number.isInteger(b.id)||typeof b.note!=='string'||!b.note.trim()||b.note.length>500)fail()
   const c=await one('SELECT revision,state FROM chats WHERE org=? AND id=?',org,b.id)
   if(!c)fail(404)
   if(c.state!==3||String(c.revision)!==String(b.revision))fail(409)
   await run(`INSERT INTO retention_reviews(org,chat,revision,note,actor,reviewed) VALUES(?,?,?,?,?,?)
    ON CONFLICT(org,chat) DO UPDATE SET revision=excluded.revision,note=excluded.note,actor=excluded.actor,reviewed=excluded.reviewed`,org,b.id,c.revision,b.note.trim(),user.agent,Date.now())
   await audit(user,'retainreviewed',b.id)
   notify(org);return {ok:true}
  }
  if(action==='erase'){
   limit('erase'+user.agent,5)
   const account=await one('SELECT salt,hash FROM accounts WHERE id=? AND active',user.agent)
   if(!account||typeof b.password!=='string'||b.password.length>128||!timingSafeEqual(await derive(b.password,account.salt,64),Buffer.from(account.hash,'hex')))fail(403)
  }
  const result=await transaction(async({one,all,run})=>{
   await one('SELECT id FROM accounts WHERE id=? FOR UPDATE',org)
   const c=await one('SELECT id,address FROM chats WHERE id=? AND org=?',b.id,org)
   if(!c)fail(404)
   if(action==='retentionreview'){
    if(!Number.isInteger(b.days)||b.days<1||b.days>3650)fail(400)
    const eligible=await one(`SELECT c.id FROM chats c WHERE c.id=? AND c.org=? AND c.state=3
     AND (SELECT max(at) FROM messages WHERE chat=c.id)<?`,c.id,org,Date.now()-b.days*86400000)
    if(!eligible)fail(409)
   }
   const identity=c.address||'#'+c.id
   const rows=await all('SELECT id,name,address,subject,tags,state,revision,xmin::text AS stamp FROM chats WHERE org=? AND (id=? OR address=?) ORDER BY id FOR UPDATE',org,c.id,c.address)
   const ids=rows.map(r=>r.id)
   const profile=await one('SELECT alias,city,lang,memo FROM profiles WHERE org=? AND identity=? FOR UPDATE',org,identity)
   const totals=await one("SELECT count(*)::int AS messages,count(filename)::int AS files,coalesce(sum(octet_length(payload)),0)::bigint AS bytes,bool_or(delivery='pending') AS pending FROM messages WHERE chat=ANY(?::int[])",ids)
   const version=digest(JSON.stringify([rows,profile,totals]))
   if(action==='scope'||action==='retentionreview')return {...totals,identity,version,threads:ids.length}
   if(b.version!==version||b.identity!==identity||totals.pending)fail(409)
   if(action==='archive'){
    if(Number(totals.bytes)>33554432)fail(413)
    const messages=await all("SELECT chat,kind,body,at,filename,encode(payload,'base64') AS base64,delivery FROM messages WHERE chat=ANY(?::int[]) ORDER BY id",ids)
    const feedback=await all('SELECT chat,score,created FROM feedback WHERE chat=ANY(?::int[])',ids)
    await audit(user,'archive',c.id,run)
    return {identity,profile,conversations:rows.map(({stamp,revision,...r})=>r),messages,feedback}
   }
   const mids=await all('SELECT mid FROM messages WHERE chat=ANY(?::int[]) AND mid IS NOT NULL',ids)
   await run('INSERT INTO suppressed SELECT ?::integer,unnest(?::text[]) ON CONFLICT DO NOTHING',org,mids.map(r=>digest(r.mid)))
   for(const t of ['feedback','reads','messages'])await run('DELETE FROM '+t+' WHERE chat=ANY(?::int[])',ids)
   await run('DELETE FROM chats WHERE org=? AND id=ANY(?::int[])',org,ids)
   await run('DELETE FROM profiles WHERE org=? AND identity=?',org,identity)
   await audit(user,'erase',c.id,run)
   return {ids}
  })
  if(result.ids){
   for(const s of streams)if(s.org===org&&result.ids.includes(s.chat))s.res.end()
   notify(org)
  }
  return result
 }
 async function action(user,action,b){
  if(!user.admin)fail(403)
  const org=user.id
  if(action==='retention'){
   const current=await one('SELECT days,updated FROM retention_settings WHERE org=?',org)
   const days=b.days??current?.days??90
   if(!Number.isInteger(days)||days<1||days>3650)fail(400)
   const cutoff=Date.now()-days*86400000
   const scope=await one(`SELECT count(*)::int AS conversations,coalesce(sum(f.files),0)::text AS files
    FROM chats c JOIN LATERAL (SELECT max(at) AS latest,count(filename) AS files FROM messages WHERE chat=c.id) f ON true
    WHERE c.org=? AND c.state=3 AND f.latest<?`,org,cutoff)
   return {days,cutoff,...scope,updated:current?.updated||null}
  }
  if(action==='retentionlist'||action==='retentionexport'){
   const current=await one('SELECT days FROM retention_settings WHERE org=?',org)
   const days=b.days??current?.days??90
   if(!Number.isInteger(days)||days<1||days>3650)fail()
   const before=Number.isInteger(b.before)&&b.before>0?b.before:2147483647
   const rows=await all(`SELECT c.id,c.name,c.address,c.subject,f.latest,f.files::int AS files,c.revision,
    CASE WHEN r.revision=c.revision THEN r.reviewed END AS reviewed,
    CASE WHEN r.revision=c.revision THEN r.note END AS review_note
    FROM chats c JOIN LATERAL (SELECT max(at) latest,count(filename) files FROM messages WHERE chat=c.id) f ON true
    LEFT JOIN retention_reviews r ON r.org=c.org AND r.chat=c.id
    WHERE c.org=? AND c.state=3 AND f.latest<? AND c.id<? ORDER BY c.id DESC LIMIT ?`,org,Date.now()-days*86400000,before,action==='retentionexport'?5001:51)
   if(action==='retentionexport'){
    if(rows.length>5000)fail(413)
    await audit(user,'retentionexport')
    return {days,rows}
   }
   const more=rows.length>50
   if(more)rows.pop()
   return {rows,more,next:more?rows.at(-1).id:null}
  }
  if(action==='retentionsave'){
   if(!Number.isInteger(b.days)||b.days<1||b.days>3650)fail(400)
   await run('INSERT INTO retention_settings VALUES(?,?,?,?) ON CONFLICT(org) DO UPDATE SET days=excluded.days,updated=excluded.updated,actor=excluded.actor',org,b.days,Date.now(),user.agent)
   await audit(user,'retention')
   notify(org);return {ok:true}
  }
  if(action==='audit'){
   const before=/^\d{1,18}$/.test(b.before)?b.before:'9223372036854775807'
   return {events:await all('SELECT l.id,l.created,l.action,l.target,a.email FROM activity l JOIN accounts a ON a.id=l.actor WHERE l.org=? AND l.id<? ORDER BY l.id DESC LIMIT 40',org,before)}
  }
  if(action==='autosync'){
   if(typeof b.enabled!=='boolean'||(b.enabled&&!providers.info(user.mailbox).address))fail(400)
   await run('INSERT INTO mail_jobs(org,enabled) VALUES(?,?) ON CONFLICT(org) DO UPDATE SET enabled=excluded.enabled,next_run=0,failed=false',org,b.enabled)
   await audit(user,b.enabled?'syncOn':'syncOff')
   notify(org)
   return {}
  }
  return privacy(user,b,action)
 }
 let running=false
 async function tick(){
  if(running)return
  running=true
  try{
   const jobs=await all('UPDATE mail_jobs SET next_run=? WHERE enabled AND next_run<=? RETURNING *',Date.now()+300000,Date.now())
   for(const job of jobs){
    try{
     const account=await one('SELECT mailbox FROM accounts WHERE id=? AND active',job.org)
     const next=await providers.automatic(account.mailbox,job,transaction)
     await run('UPDATE mail_jobs SET checked=?,failed=false,added=?,skipped=?,boxkey=?,cursor_uid=?,validity=? WHERE org=?',Date.now(),next.added,next.skipped,next.key,next.uid,next.validity,job.org)
    }catch{
     await run('UPDATE mail_jobs SET checked=?,failed=true WHERE org=?',Date.now(),job.org)
    }
    notify(job.org)
   }
  }finally{running=false}
 }
 return {audit,action,tick}
}
