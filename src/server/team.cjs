const {valid}=require('./mail.cjs')
module.exports=function team({one,all,run,transaction,fail,token,digest,notify,streams}){
 async function register(email,salt,hash,org,key,verified){
  return transaction(async({one,run})=>{
   if(!key)return one('INSERT INTO accounts(email,salt,hash,org,code,mailbox,verified) VALUES(?,?,?,?,?,?,?) RETURNING id',email,salt,hash,org,token().slice(0,32),token().slice(0,24),verified)
   const invitation=await one('DELETE FROM invites WHERE hash=? AND email=? AND expires>? RETURNING org',digest(key),email,Date.now())
   if(!invitation)fail(403)
   return one('INSERT INTO accounts(email,salt,hash,parent,verified) VALUES(?,?,?,?,?) RETURNING id,parent',email,salt,hash,invitation.org,verified)
  })
 }
 async function info(user){
  const members=await all('SELECT id,email,active,CASE WHEN ?::boolean THEN verified END AS verified,CASE WHEN ?::boolean THEN last_login END AS last_login FROM accounts WHERE (id=? OR parent=?) AND (active OR ?::boolean) ORDER BY id',user.admin,user.admin,user.id,user.id,user.admin)
  const invites=user.admin?await all('SELECT email FROM invites WHERE org=? AND expires>?',user.id,Date.now()):[]
  return {members,invites}
 }
 async function manage(user,action,b){
  if(!user.admin)fail(403)
  const org=user.id
  if(action==='member'){
   if(!Number.isInteger(b.id)||typeof b.active!=='boolean')fail()
   await transaction(async({one,run})=>{
    if(!await one('UPDATE accounts SET active=? WHERE parent=? AND id=? RETURNING id',b.active,org,b.id))fail(404)
    if(!b.active){
     await run('DELETE FROM sessions WHERE org=?',b.id)
     await run('UPDATE chats SET assignee=NULL,owned=0 WHERE org=? AND assignee=?',org,b.id)
    }
   })
   if(!b.active)for(const s of streams)if(s.agent===b.id)s.res.end()
  }else{
   const email=b.email?.trim().toLowerCase()
   if(!valid(email))fail()
   if(action==='cancel')await run('DELETE FROM invites WHERE email=? AND org=?',email,org)
   else{
    if(await one('SELECT id FROM accounts WHERE email=?',email))fail(409)
    const key=token()
    await run('INSERT INTO invites(org,email,hash,expires) VALUES(?,?,?,?) ON CONFLICT(org,email) DO UPDATE SET hash=excluded.hash,expires=excluded.expires',org,email,digest(key),Date.now()+86400000)
    notify(org);return {key}
   }
  }
  notify(org);return {ok:true}
 }
 return {register,info,manage}
}
