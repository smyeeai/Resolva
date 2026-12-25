module.exports=function attachment(file,fail){
 if(!file)return [null,null]
 if(typeof file.name!=='string'||typeof file.data!=='string'||!file.name.trim()||file.name.length>150||/[\x00-\x1f/\\]/.test(file.name))fail()
 if(file.data.length>4194304||file.data.length%4!==0||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(file.data))fail(415)
 const buf=Buffer.from(file.data,'base64'),ext=file.name.split('.').pop().toLowerCase()
 const sig={png:'89504e470d0a1a0a',jpg:'ffd8ff',jpeg:'ffd8ff',pdf:'25504446'}
 if(!buf.length||buf.length>3145728||!(ext==='txt'&&!buf.includes(0)||Object.hasOwn(sig,ext)&&buf.toString('hex',0,8).startsWith(sig[ext])))fail(415)
 if(ext==='txt'){
  try{new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{fail(415)}
 }
 return [file.name,buf]
}
