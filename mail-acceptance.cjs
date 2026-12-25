module.exports=function acceptance({one,run}){
 return {
  async read(user,address){
   if(!user.admin||!address)return null
   return await one('SELECT connected,sent,received,imported FROM mail_acceptance WHERE org=? AND address=?',user.id,address)||null
  },
  async reset(user,address){
   await run('DELETE FROM mail_acceptance WHERE org=?',user.id)
   await run('INSERT INTO mail_acceptance(org,address,connected,updated_by) VALUES(?,?,?,?)',user.id,address,Date.now(),user.agent)
  },
  async mark(user,address,step,trialId){
   const columns={sent:'sent',received:'received',imported:'imported'}
   const column=columns[step]
   if(!column)throw Error('Invalid step')
   await run('UPDATE mail_acceptance SET '+column+'=?,updated_by=? WHERE org=? AND address=? AND trial_id=?',Date.now(),user.agent,user.id,address,trialId)
  },
  async sent(user,address,trialId){
   await run('UPDATE mail_acceptance SET sent=?,received=NULL,imported=NULL,trial_id=?,updated_by=? WHERE org=? AND address=?',Date.now(),trialId,user.agent,user.id,address)
  }
 }
}
