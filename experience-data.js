function configureExperience(options){
 const now=Date.now(),code='00000000000000000000000000000000'
 const names=[
 ['Sofía García','sofia.garcia','ES','Madrid','订单配送进度','¿Podrían confirmar si mi pedido llega el viernes?','请帮我确认订单是否能在周五送达？'],
 ['James Wilson','james.wilson','EN','London','修改账单地址','Could you update the billing address for order NS-28461?','请修改订单 NS-28461 的账单地址。'],
 ['田中 美咲','misaki.tanaka','JA','Tokyo','更换商品尺寸','MサイズからLサイズに交換できますか？','可以从 M 码换成 L 码吗？'],
 ['Lucas Martin','lucas.martin','FR','Paris','查询物流进度','Bonjour, où puis-je consulter le suivi du colis ?','您好，在哪里能查看包裹物流？'],
 ['陈思远','siyuan.chen','简体中文','上海','企业版升级咨询','升级团队版后，可以保留现有客户记录吗？',''],
 ['Emma Davis','emma.davis','EN','Boston','商品退货申请','The item arrived with a damaged package. Can I return it?','收到的商品包装破损，可以申请退货吗？'],
 ['Felix Weber','felix.weber','DE','Berlin','获取订单发票','Können Sie mir die Rechnung per E-Mail schicken?','能通过邮件发送订单发票吗？'],
 ['Ana Costa','ana.costa','PT','Lisboa','更改订单内容','Gostaria de alterar a cor do produto antes do envio.','我想在发货前修改商品颜色。'],
 ['박지우','jiwoo.park','KO','Seoul','确认配送时间','서울까지 배송하는 데 얼마나 걸리나요?','配送至首尔需要多长时间？'],
 ['林雅婷','yating.lin','繁體中文','台北','付款结果待确认','付款完成後還沒有收到確認信，能幫我查一下嗎？',''],
 ['Oliver Brown','oliver.brown','EN','Sydney','团队成员邀请','My colleague has not received the invitation email.','同事还没有收到邀请邮件。'],
 ['Isabelle Laurent','isabelle.laurent','FR','Lyon','更新收件人信息','Puis-je modifier le nom du destinataire ?','可以修改收件人姓名吗？'],
 ['松本 健太','kenta.matsumoto','JA','Osaka','设置通知语言','通知メールを日本語に変更したいです。','我想将通知邮件改为日语。'],
 ['María López','maria.lopez','ES','Barcelona','优惠码使用咨询','El código de descuento no se aplica al pedido.','优惠码没有应用到订单。'],
 ['李佳宁','jianing.li','简体中文','深圳','连接企业邮箱','请问支持通过企业邮箱处理售后邮件吗？',''],
 ['Daniel Kim','daniel.kim','EN','Toronto','查看历史会话','Can I export my previous support conversations?','可以导出之前的客服会话吗？'],
 ['Julia Schneider','julia.schneider','DE','Hamburg','账户登录问题','Ich kann mich nach dem Passwortwechsel nicht anmelden.','修改密码后无法登录。'],
 ['Rafael Silva','rafael.silva','PT','São Paulo','批量采购咨询','Qual é o prazo para um pedido de 50 unidades?','采购 50 件商品需要多久？'],
 ['최민서','minseo.choi','KO','Busan','订阅套餐咨询','팀 요금제의 기능을 알고 싶어요.','想了解团队套餐有哪些功能。'],
 ['黃志明','chihming.huang','繁體中文','高雄','重寄确认邮件','可以幫我重新寄送訂單確認郵件嗎？','']
 ]
 const members=[{id:1,email:'林晓',active:true,verified:true,last_login:now-1800000},{id:2,email:'Alex Chen',active:true,verified:true,last_login:now-3600000},{id:3,email:'Mia Lee',active:true,verified:true,last_login:now-5400000},{id:4,email:'王晨',active:false,verified:false,last_login:now-86400000*3}]
 let serial=1,chats=[]
 const stamp=(n,kind,body,at,extra={})=>({id:serial++,chat:n,kind,body,at,author:kind?'林晓':null,delivery:null,filename:null,...extra})
 function seed(){
  serial=1;chats=[]
  for(let i=0;i<40;i++){
   const person=names[i%20],id=i+1
   const state=i<16?0:i<24?1:i<30?2:3
   const agent=state===0?(i<8?1:i<13?null:2):(i%3)+1
   const start=now-((i<8?0:(i%14))*86400000)-((i%8)+1)*420000
   const message=person[5]
   const messages=[
    stamp(id,0,i<20?message:'关于上次的咨询，我想再确认一下：'+person[4],start),
    stamp(id,1,'您好，我是林晓。已看到您的问题，请提供订单号或相关信息，我来为您核实。',start+180000),
    stamp(id,0,'订单编号是 NS-'+(28456+i)+'，麻烦帮我确认，谢谢。',start+300000),
    stamp(id,2,i%2?'已查看历史记录，交接时请保留客户原有语言偏好。':'已联系仓库核对进度，客户希望本周内收到更新。',start+360000)
   ]
   if(state===0)messages.push(stamp(id,0,message,start+480000))
   if(state===1)messages.push(stamp(id,1,'已为您核对，请确认上述信息是否正确，回复此消息即可继续处理。',start+480000))
   if(state===2)messages.push(stamp(id,1,'需要进一步核查，我们会在约定时间主动更新进展，感谢您的耐心。',start+480000))
   if(state===3){messages.push(stamp(id,1,'您的问题已处理完成，后续如有疑问可以继续回复。',start+480000));messages.push(stamp(id,0,'感谢帮助，已经解决。',start+600000))}
   messages[0].translation=person[6]||null
   if(state===0)messages.at(-1).translation=person[6]||null
   const mail=i%2===1
   if(mail)messages.filter(m=>m.kind===1).forEach(m=>m.delivery='accepted')
   chats.push({id,name:person[0],address:mail?person[1]+'@example.com':null,subject:person[4]+(i>=20?' · 后续跟进':''),state,assignee:agent,owned:+!!agent,tags:JSON.stringify([['物流咨询','账单','退换货','账号支持','团队方案'][i%5],...(i%7===0?['VIP']:[])]),revision:'1',rating:state===3?(i%4===0?4:5):null,alerted:state===0&&[1,6,10].includes(i),due:state===2?now+(i%3+1)*3600000:null,seen:i<6?0:messages.at(-1).id,messages,first_message:messages[0],first_reply:messages.find(m=>m.kind===1&&!m.delivery)||null,message_count:messages.length,has_files:false,person})
  }
  const ordered=chats.flatMap(c=>c.messages).sort((a,b)=>a.at-b.at)
  ordered.forEach((m,i)=>m.id=i+1)
  serial=ordered.length+1
  for(const c of chats)c.seen=c.id<=6?0:c.messages.at(-1).id
 }
 seed()
 let library=[{id:1,locale:0,title:'订单物流查询',body:'您好，请提供订单编号，我们将为您查询最新物流进度。',public:false},{id:2,locale:1,title:'Order status',body:'Thanks for reaching out. Please share your order number so I can check the latest shipping status.',public:false},{id:3,locale:2,title:'Seguimiento de envío',body:'Gracias por tu mensaje. Envíanos tu número de pedido para comprobar el estado del envío.',public:false},{id:4,locale:0,title:'如何查看订单进度',body:'登录账户后打开订单页面，选择对应订单，即可查看处理状态与物流信息。',public:true},{id:5,locale:1,title:'How to track an order',body:'Open your order details and select Track shipment to see the latest status.',public:true}]
 let brand={name:'Northstar 客服',welcome:'您好，欢迎联系 Northstar。请直接发送您的问题。',color:'#504be0'},routing=true,sla=30
 const profiles=names.map(p=>({identity:p[1]+'@example.com',alias:p[0],city:p[3],lang:p[2],memo:p[0]==='Sofía García'?'常用西班牙语沟通，优先关注订单送达时间。':''}))
 for(const c of chats)if(!c.address)profiles.push({identity:'#'+c.id,alias:c.person[0],city:c.person[3],lang:c.person[2],memo:c.id===1?'常用西班牙语沟通，优先关注订单送达时间。':''})
 const clone=x=>JSON.parse(JSON.stringify(x))
 function error(n){throw n}
 const subscribers=new Set()
 const notify=()=>{for(const fn of subscribers)setTimeout(fn,0)}
 window.EventSource=class{
  constructor(){this.callback=()=>this.onmessage?.({data:'refresh'});subscribers.add(this.callback);setTimeout(this.callback,0)}
  close(){subscribers.delete(this.callback)}
 }
 const respond=async(action,b={})=>{
  const c=chats.find(c=>c.id===b.id)
  if(action==='policy')return {enabled:false,inviteOnly:false}
  if(action==='typing')return {}
  if(action==='read'){
   let rows=[...chats].sort((a,b)=>b.messages.at(-1).at-a.messages.at(-1).at)
   if(b.window)rows=rows.filter(c=>!b.before||c.id<b.before).sort((a,b)=>b.id-a.id)
   const hasMore=!!b.window&&rows.length>50
   if(b.window)rows=rows.slice(0,50)
   return clone({id:1,agent:1,email:'林晓',verified:true,org:'Northstar',code,mailbox:'000000000000000000000000',admin:true,expires:now+86400000,hasMore,next:hasMore?rows.at(-1).id:null,typing:[],chats:rows,profiles,members,invites:[{email:'new.agent@example.com'}],library,routing,sla,ratings:chats.filter(c=>c.rating).map(c=>({chat:c.id,score:c.rating})),services:{address:'support@northstar.example.com',ai:false},inbox:'support@northstar.example.com',smtpPort:10317,subscribed:false,backup:{verified:now-3600000},mailJob:{enabled:true,checked:now-120000,failed:false,added:3,skipped:0}})
  }
  if(action==='file'){
   const m=chats.flatMap(c=>c.messages).find(m=>m.id===b.id)
   if(!m?.data)error(404)
   return {filename:m.filename,data:m.data}
  }
  if(action==='export'){
   const m=chats.flatMap(c=>c.messages).find(m=>m.id===b.id)
   if(!m)error(404)
   const bytes=new TextEncoder().encode('From: support@northstar.example.com\r\nTo: customer@example.com\r\nSubject: Demo message\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n'+m.body)
   return {rawmail:btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''))}
  }
  if(action==='mailsettings')return {address:'support@northstar.example.com',user:'support@northstar.example.com',imapHost:'imap.example.com',imapPort:993,smtpHost:'smtp.example.com',smtpPort:465,hasPassword:true}
  if(action==='mailsetup')return {saved:true,imap:{ok:true},smtp:{ok:true}}
  if(action==='readiness')return {database:true,https:false,backup:true,identity:false,mailbox:true,acceptance:{connected:now-3600000,sent:null,received:null,imported:null}}
  if(action==='runtime')return {uptimeSeconds:10628,requests:827,errors:0,p95ms:38,memoryMiB:94,tasks:{mail:{success:now-120000},reminders:{success:now-5000}}}
  if(action==='audit')return {events:[{id:'3',created:new Date(now-120000).toISOString(),action:'pull',email:'林晓'},{id:'2',created:new Date(now-3600000).toISOString(),action:'invite',email:'林晓'},{id:'1',created:new Date(now-5400000).toISOString(),action:'brand',email:'林晓'}]}
  if(action==='search'){const terms=(b.q||'').toLowerCase().split(/\s+/);return {ids:chats.filter(c=>terms.every(t=>JSON.stringify(c).toLowerCase().includes(t))).map(c=>c.id)}}
  if(action==='locate'){
   if(!c)error(404)
   const terms=b.q.toLowerCase().split(/\s+/)
   let matches=c.messages.filter(m=>terms.every(t=>m.body.toLowerCase().includes(t)))
   if(!matches.length)matches=c.messages.filter(m=>terms.some(t=>m.body.toLowerCase().includes(t)))
   const focus=matches.find(m=>m.id===b.focus)||(!b.focus?matches.at(-1):null)
   if(!focus)return {focus:null,messages:[]}
   const i=matches.indexOf(focus)
   return {focus:focus.id,position:i+1,total:matches.length,older:matches[i-1]?.id||null,newer:matches[i+1]?.id||null,messages:clone(c.messages)}
  }
  if(action==='history')return {messages:clone(c?.messages.filter(m=>m.id<b.before)||[]),more:false}
  if(action==='edit'){
   if(!c)error(404)
   if('seen' in b)c.seen=b.seen
   if('state' in b){c.state=b.state;c.due=b.state===2?Date.parse(b.due):null}
   if('assignee' in b)c.assignee=b.assignee
   if(b.tags)c.tags=JSON.stringify(b.tags)
   notify();return {}
  }
  if(action==='send'){
   if(!c)error(404)
   if(c.messages.some(m=>m.nonce===b.nonce))return {}
   const msg=stamp(c.id,b.note?2:1,b.body||b.file?.name,Date.now(),{nonce:b.nonce,filename:b.file?.name||null,data:b.file?.data||null})
   c.messages.push(msg);c.message_count++;c.revision=String(+c.revision+1);c.has_files||=!!b.file
   if(!b.note){c.state=b.done?3:1;c.assignee||=1;c.due=null}
   notify();return {}
  }
  if(action==='profile'){const key=c.address||'#'+c.id;let p=profiles.find(p=>p.identity===key);if(!p){p={identity:key};profiles.push(p)}Object.assign(p,b);notify();return {}}
  if(action==='brand'){brand={...b};notify();return {}}
  if(action==='rules'){routing=b.routing;sla=b.sla;notify();return {}}
  if(action==='library'){if(b.id)Object.assign(library.find(x=>x.id===b.id),b);else library.unshift({...b,id:Date.now()});notify();return {}}
  if(action==='remove'){library=library.filter(x=>x.id!==b.id);notify();return {}}
  if(action==='member'){members.find(m=>m.id===b.id).active=b.active;notify();return {}}
  if(action==='invite')return {key:'simulated-invite'}
  if(action==='cancel'||action==='autosync'||action==='pull')return {added:3,skipped:0}
  if(action==='rename'){notify();return {}}
  if(action==='logout'){location.href='/';return {}}
  if(action==='compose'){
   const id=Math.max(...chats.map(c=>c.id))+1
   const messages=[stamp(id,1,b.body,Date.now())]
   chats.unshift({...chats[0],id,name:b.to,address:b.to,subject:b.subject,state:0,assignee:1,messages,message_count:1,revision:'1',first_message:messages[0],first_reply:null,rating:null})
   notify();return {id}
  }
  error(503)
 }
 api=respond
 const originalFetch=window.fetch.bind(window)
 window.fetch=(url,opts)=>String(url).includes('/api/')?Promise.resolve(new Response('{}',{status:200,headers:{'content-type':'application/json'}})):originalFetch(url,opts)
 configureLive(options)
 const base=options.methods
 const connected=base.connect
 options.methods.connect=async function(){await connected.call(this);if(!this.demoReady){this.demoReady=true;this.pick(0);const c=this.people.find(c=>c.id===1);if(c)this.cur=c}}
 options.methods.draftSession=()=>{}
 options.methods.saveDrafts=()=>{}
 options.methods.restoreCompose=()=>{}
 options.methods.restoredDraft=()=>['','']
 options.methods.restoredPending=()=>({})
 options.methods.typingInput=()=>{}
 options.methods.stopTyping=()=>{}
 options.methods.storePrefs=()=>{}
 options.methods.subscribe=function(){this.toast('模拟模式：不会订阅推送')}
 options.methods.install=function(){this.toast('模拟模式：请体验页面布局')}
 options.methods.clearDraftStorage=()=>{}
 options.methods.sample=function(){this.pick(6);this.toast('已切换到模拟邮件')}
 options.methods.resetExperience=function(){location.reload()}
 const mounted=options.mounted
 options.mounted=function(){
  mounted.call(this)
  document.addEventListener('click',e=>{
   const a=e.target.closest('a')
   if(a&&['/chat/','/preview/'].some(p=>a.getAttribute('href')?.includes(p))){e.preventDefault();this.pick(5);this.toast('已切换到在线聊天模拟会话')}
  },true)
 }
}
