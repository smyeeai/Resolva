module.exports=function presence({one,all,fail,notify,now=Date.now}){
 const entries=new Map()
 function remove(session,id){
  let org
  for(const [key,v] of entries)if(v.session===session&&(!id||v.chat===id)){entries.delete(key);org=v.org}
  if(org)notify(org)
 }
 async function set(user,session,b){
  if(typeof b.active!=='boolean'||!Number.isInteger(b.id))fail(400)
  if(!await one('SELECT id FROM chats WHERE id=? AND org=?',b.id,user.id))fail(404)
  if(!b.active){remove(session,b.id);return {}}
  const key=session+':'+b.id,prev=entries.get(key)
  entries.set(key,{session,org:user.id,agent:user.agent,chat:b.id,until:now()+12000})
  if(!prev||prev.until<now())notify(user.id)
  return {}
 }
 function expire(){
  const orgs=new Set()
  for(const [key,v] of entries)if(v.until<=now()){entries.delete(key);orgs.add(v.org)}
  for(const org of orgs)notify(org)
 }
 async function list(user){
  expire()
  const active=[...entries.values()].filter(v=>v.org===user.id&&v.agent!==user.agent)
  if(!active.length)return []
  const valid=await all('SELECT s.hash,a.id,a.email FROM sessions s JOIN accounts a ON a.id=s.org WHERE a.active AND s.expires>? AND s.hash=ANY(?::text[])',now(),active.map(v=>v.session))
  const found=new Map(valid.map(v=>[v.hash,v])),seen=new Set()
  return active.flatMap(v=>{
   const actor=found.get(v.session),key=v.chat+':'+v.agent
   if(!actor||actor.id!==v.agent||seen.has(key))return []
   seen.add(key)
   return [{chat:v.chat,agent:actor.id,email:actor.email,until:v.until}]
  })
 }
 return {set,list,remove,expire}
}
