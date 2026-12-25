const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const sourceDir=path.resolve(__dirname,'backups')
const [name,destination]=process.argv.slice(2)
function hash(file){
 const digest=crypto.createHash('sha256')
 const fd=fs.openSync(file,'r'),buffer=Buffer.alloc(65536)
 try{
  let bytes
  while((bytes=fs.readSync(fd,buffer,0,buffer.length,null))>0)digest.update(buffer.subarray(0,bytes))
  return digest.digest('hex')
 }finally{fs.closeSync(fd)}
}
try{
 if(!/^resolva-[0-9TZ-]+\.rvb$/.test(name||'')||!destination||!path.isAbsolute(destination))throw Error('Provide a backup filename and absolute destination directory')
 const source=path.join(sourceDir,name),targetDir=fs.realpathSync(destination)
 if(targetDir===fs.realpathSync(sourceDir)||!fs.statSync(targetDir).isDirectory())throw Error('Choose a separate existing directory')
 if(!fs.lstatSync(source).isFile())throw Error('Source must be a regular file')
 const target=path.join(targetDir,name)
 const expected=hash(source)
 if(fs.existsSync(target)){
  if(!fs.lstatSync(target).isFile()||hash(target)!==expected)throw Error('Destination file exists with different contents')
  console.log('Existing copy verified',name,expected)
 }else{
  fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL)
  if(hash(target)!==expected)throw Error('Copy verification failed. Inspect destination file before retrying.')
  console.log('Copy verified',name,expected)
 }
}catch(e){console.error(e.message);process.exitCode=1}
