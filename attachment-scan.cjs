const net=require('node:net')
const fs=require('node:fs')
function settings(){
 let config={}
 if(!process.env.RESOLVA_STAGE){
  try{config=JSON.parse(fs.readFileSync('.scanner.json','utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 }
 return {host:process.env.RESOLVA_CLAMD_HOST||config.host,port:Number(process.env.RESOLVA_CLAMD_PORT||config.port||3310)}
}
async function health(){
 const {host,port}=settings()
 if(!host)return 'disabled'
 return new Promise(resolve=>{
  let response='',done=false
  const socket=net.connect({host,port})
  const finish=status=>{if(done)return;done=true;socket.destroy();resolve(status)}
  socket.setTimeout(3000,()=>finish('unavailable'))
  socket.on('connect',()=>socket.write('zPING\0'))
  socket.on('data',data=>{
   response+=data.toString()
   if(response.length>64)return finish('unavailable')
   if(response.includes('\0'))finish(response==='PONG\0'?'online':'unavailable')
  })
  socket.on('error',()=>finish('unavailable'))
  socket.on('close',()=>finish('unavailable'))
 })
}
async function scan(buffer){
 const {host,port}=settings()
 if(!host)return 'unscanned'
 return new Promise(resolve=>{
  let response='',finished=false
  const socket=net.connect({host,port})
  const finish=result=>{
   if(finished)return
   finished=true;socket.destroy();resolve(result)
  }
  socket.setTimeout(15000,()=>finish('unavailable'))
  socket.on('error',()=>finish('unavailable'))
  socket.on('close',()=>finish('unavailable'))
  socket.on('connect',()=>{
   socket.write('zINSTREAM\0')
   for(let offset=0;offset<buffer.length;offset+=16384){
    const chunk=buffer.subarray(offset,offset+16384),size=Buffer.alloc(4)
    size.writeUInt32BE(chunk.length)
    socket.write(size);socket.write(chunk)
   }
   socket.write(Buffer.alloc(4))
  })
  socket.on('data',chunk=>{
   response+=chunk.toString()
   if(response.length>2048)return finish('unavailable')
   if(response.includes('\0')){
    if(response.includes('stream: OK'))finish('clean')
    else if(response.includes(' FOUND'))finish('infected')
    else finish('unavailable')
   }
  })
 })
}
async function enforce(buffer,fail){
 if(!buffer)return
 const result=await scan(buffer)
 if(result==='infected')fail(422)
 if(result==='unavailable')fail(503)
 return result
}
module.exports={scan,enforce,settings,health}
