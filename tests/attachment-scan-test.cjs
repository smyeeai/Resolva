const net=require('node:net'),assert=require('node:assert/strict')
const scanner=require('../src/server/attachment-scan.cjs')
let response='stream: OK\0'
const server=net.createServer(socket=>{
 let input=Buffer.alloc(0)
 socket.on('data',chunk=>{
  input=Buffer.concat([input,chunk])
  if(input.toString()==='zPING\0'){socket.end('PONG\0');return}
  if(input.length>=14&&input.subarray(-4).equals(Buffer.alloc(4)))socket.end(response)
 })
})
;(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 process.env.RESOLVA_CLAMD_HOST='127.0.0.1'
 process.env.RESOLVA_CLAMD_PORT=String(server.address().port)
 try{
  assert.equal(await scanner.health(),'online')
  const fail=status=>{throw Object.assign(Error(),{status})}
  assert.equal(await scanner.enforce(Buffer.from('hello'),fail),'clean')
  response='stream: Test.Signature FOUND\0'
  await assert.rejects(scanner.enforce(Buffer.from('hello'),fail),e=>e.status===422)
  response='stream: ERROR\0'
  await assert.rejects(scanner.enforce(Buffer.from('hello'),fail),e=>e.status===503)
  await new Promise(resolve=>server.close(resolve))
  assert.equal(await scanner.health(),'unavailable')
  await assert.rejects(scanner.enforce(Buffer.from('hello'),fail),e=>e.status===503)
  console.log('PASS clean, infected, scanner error and unavailable')
 }finally{server.close()}
})()
