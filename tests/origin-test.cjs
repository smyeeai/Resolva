const http=require('node:http'),assert=require('node:assert/strict')
const port=Number(process.env.PORT)
if(!port||port===4317||process.env.RESOLVA_ORIGIN!=='https://resolva.example.com')throw Error('Use a separate test server')
function request(path,host,origin,body){
 return new Promise((resolve,reject)=>{
  const req=http.request({host:'127.0.0.1',port,path,method:body?'POST':'GET',headers:{Host:host,Origin:origin,'Content-Type':'application/json'}},res=>{
   res.resume();resolve(res.statusCode)
  })
  req.on('error',reject);req.end(body?JSON.stringify(body):undefined)
 })
}
;(async()=>{
 const domain='resolva.example.com',origin='https://'+domain
 assert.equal(await request('/',domain,origin),200)
 assert.equal(await request('/app.webmanifest',domain,origin),200)
 assert.equal(await request('/','unexpected.example.com',origin),403)
 assert.equal(await request('/api/read',domain,'http://'+domain,{}),403)
 assert.equal(await request('/api/read',domain,origin,{}),401)
 assert.equal(await request('/api/register',domain,origin,{email:'disabled@example.com',password:crypto.randomUUID(),org:'test'}),403)
 console.log('PASS HTTPS origin policy, manifest and registration gate (local HTTP simulation)')
})()
