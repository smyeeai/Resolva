const {createApp,h}=Vue
const data=[
['Sofía García','ES','Madrid','订单配送进度','10:32',0,0,'林晓','¿Pueden confirmar si llega antes del viernes?'],
['James Wilson','EN','London','Update my billing address','10:26',1,0,'','I need to change the address on my invoice.'],
['田中 美咲','JA','Tokyo','サイズの交換について','10:18',0,0,'林晓','別のサイズに交換できますか？'],
['Lucas Martin','FR','Paris','Suivi de ma commande','10:05',1,0,'','Bonjour, je souhaite suivre ma commande.'],
['陈思远','简体中文','上海','企业版升级咨询','09:52',0,0,'林晓','请问升级后可以增加多少个成员？'],
['Emma Davis','EN','Boston','Return request','09:41',1,1,'Alex Chen','Thank you for reaching out. Could you send a photo?'],
['Felix Weber','DE','Berlin','Rechnung für meine Bestellung','09:20',1,2,'林晓','Könnten Sie mir die Rechnung zusenden?'],
['Ana Costa','PT','Lisboa','Alterar pedido','09:12',0,3,'Mia Lee','Muito obrigada pela ajuda!'],
['박지우','KO','Seoul','배송 문의','08:57',0,3,'林晓','감사합니다!']]
const people=data.map(([name,lang,city,title,time,mail,state,owner,text],id)=>({
name,lang,city,title,time,mail,state,owner,id,email:name.normalize('NFD').replace(/[^a-zA-Z ]/g,'').trim().toLowerCase().replace(' ','.').replace(/^$/,'customer'+id)+'@example.com',unread:[1,2,3].includes(id),tags:id?[]:['VIP','物流咨询'],draft:['',''],due:id===6?'Tomorrow · 09:00':'',msg:id?[[+(state===1),text,time]]:[
[0,'¡Hola! Hice un pedido hace tres días y todavía no he recibido el número de seguimiento.','10:24','你好！我三天前下了订单，还没有收到物流单号。'],
[1,'¡Hola, Sofía! ¿Podrías enviarme tu número de pedido? Así puedo revisarlo.','10:27','你好，Sofía！可以发一下订单号吗？我帮你查一下。'],
[0,'Claro, es el #NS-28456. '+text,'10:32','好的，订单号是 #NS-28456。能帮我确认周五前可以送到吗？']
]}))
const clock=()=>new Date().toTimeString().slice(0,5)
const routes=['inbox','login','register','setup','verify','','','','contacts','reports','settings']
function route(){if(!location.hash)return 0;const n=routes.indexOf(location.hash.slice(1));return n===4?1:Math.max(0,n)}
const options={
data:()=>({live:false,me:"林晓",page:route(),company:'Northstar',org:'Northstar',channel:6,source:0,query:'',email:'',pin:'',origin:1,sliceBy:null,visitor:'',people,locales,locale:0,filter:0,q:'',cur:people[0],note:false,translate:true,reading:false,opened:innerWidth>=1310,notice:'',panel:10,tag:'',recipient:'',topic:'',due:'',replies:['Gracias por tu paciencia. Voy a comprobar el estado del envío.','您好，请提供订单编号，我来为您查询。','Thanks for reaching out. Let me check that for you.']}),
computed:{
scope(){return this.people.filter(c=>!this.source||this.source===6+c.mail)},
agents(){return [...new Set(this.scope.map(c=>c.owner))]},
directory(){return this.scope.filter(c=>[c.name,c.email,...c.tags].join(' ').toLowerCase().includes(this.query.trim().toLowerCase()))},
visible(){return this.people.filter(c=>this.matches(c,this.filter)&&this.within(c)&&[c.name,c.title,c.email,this.live?c.id:1286-c.id,...c.msg.flat()].join(' ').toLowerCase().includes(this.q.trim().toLowerCase()))}},
watch:{locale(v){if(this.live)this.storePrefs();document.documentElement.lang=['zh-Hans','en','es','fr','de','pt','zh-Hant','ja','ko'][v]}},
mounted(){window.onhashchange=()=>{this.page=location.hash==="#verify"&&this.email?4:route();this.scroll()};matchMedia("(min-width:1310px)").onchange=e=>this.opened=e.matches;this.scroll();setInterval(()=>{for(const c of this.people)if(c.state===2&&Date.parse(c.due)<=Date.now()){c.state=0;c.due='';c.unread=true;this.toast(c.name+' · '+this.t(12))}},5000)},
methods:{
go(k){this.notice="";this.page=k;this.pin='';if(k===2)this.email='';if(k===3)this.company='';if(k===10)this.company=this.org;if(k===8||k===9){this.source=0;this.query=''}location.hash=routes[k];this.scroll()},
saveOrg(){this.org=this.company.trim()||this.org;this.company=this.org},
proceed(){
if(this.page===3){this.saveOrg();this.pick(this.channel-1);return}
if(this.page===4){if(this.pin==='123456')this.go(this.origin===2?3:0);return}
this.origin=this.page;this.go(4)
},
assigned(a){return this.scope.filter(c=>c.owner===a).length},
amount(k){return this.scope.filter(c=>c.state===k).length},
within(c){const f=this.sliceBy;return !f||(f.state===null?c.owner===f.owner:c.state===f.state)},
drill(state,owner){this.pick(this.source?this.source-1:0);this.sliceBy={state,owner,name:state===null?(owner||this.t(2)):this.t(12+state)};this.cur=this.visible[0];this.scroll()},
x(key){return words[key]?.[this.locale]||key},
t(k){return labels[k][this.locale]},
matches(c,k){return [true,c.owner==='林晓'&&c.state===0,!c.owner&&c.state===0,c.state===2,c.state===3,!c.mail,c.mail][k]},
count(k){return this.people.filter(c=>this.matches(c,k)).length},
pick(k){this.sliceBy=null;if(this.page)this.go(0);this.q='';this.filter=k;this.reading=false;this.cur=this.visible[0];this.note=false;this.scroll()},
choose(c){this.cur=c;c.unread=false;this.reading=true;this.note=false;if(innerWidth<1310)this.opened=false;this.scroll()},
scroll(){this.$nextTick(()=>{const el=this.$refs.history;if(el)el.scrollTop=el.scrollHeight})},
show(k){this.panel=k;this.$refs.modal.showModal();if(k===45)this.$nextTick(()=>this.$refs.customer.scrollTop=1e6)},
close(){this.$refs.modal.close()},
toast(s){clearTimeout(this.timer);this.notice=s;this.timer=setTimeout(()=>this.notice='',2300)},
visit(){if(!this.visitor)return;const c=this.people.find(c=>c.id===0);c.time=clock();c.msg.push([0,this.visitor,c.time]);c.state=0;c.due="";c.unread=c!==this.cur;this.visitor="";this.scroll();this.$nextTick(()=>this.$refs.customer.scrollTop=1e6)},
insert(s){this.cur.draft[+this.note]+=s;this.close();this.$refs.field.focus()},
attach(e){if(e.target.files.length)this.insert(' 📎 '+e.target.files[0].name);e.target.value=''},
addTag(){if(this.tag&&!this.cur.tags.includes(this.tag))this.cur.tags.push(this.tag);this.tag=''},
update(k){this.cur.state=k;if(k!==2)this.cur.due='';this.close();this.toast(this.t(12+k))},
schedule(){if(!(Date.parse(this.due)>Date.now()))return this.toast(this.t(43));this.cur.due=this.due;this.update(2)},
send(done){let c=this.cur,i=+this.note,s=c.draft[i].trim();if(!s){this.$refs.field.focus();return}
c.time=clock();c.msg.push([i+1,s,c.time]);c.draft[i]='';c.unread=false
if(!i){c.owner||='林晓';c.state=done?3:1;c.due='';this.toast(this.t(44))}
this.people.splice(this.people.indexOf(c),1);this.people.unshift(c);this.scroll()},
create(){if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(this.recipient)||!this.topic.trim())return this.toast(this.t(7)+' + '+this.t(42))
const c={...people[0],id:this.people.length+1,name:this.recipient.split('@')[0],email:this.recipient,owner:'林晓',mail:1,title:this.topic,lang:'—',city:'—',msg:[],state:0,due:'',draft:['',''],tags:[],time:clock()}
this.people.unshift(c);this.pick(0);this.choose(this.people[0]);this.close();this.recipient=this.topic='';this.$nextTick(()=>this.$refs.field.focus())}
}}
if(location.protocol==="https:"||(location.protocol==="http:"&&location.hostname==="127.0.0.1"))configureLive(options)
const app=createApp(options)
app.component('i-c',{props:['n'],render(){return h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true},(glyphs[this.n]||[]).map(([el,attrs])=>h(el,attrs)))}})
app.component('avatar',{props:['idx','name'],render(){if(this.$root.live){
 const label=(this.name||(this.idx===-1?this.$root.me:'')).split('@')[0]
 const initials=label.split(/[ ._-]+/).filter(Boolean).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase()
 return h('span',{class:'avatar a'+(this.idx===-1?9:this.idx%9),'aria-hidden':true},initials||'•')
 }return h('span',{class:'avatar a'+this.idx},['SG','JW','田','LM','陈','ED','FW','AC','박','林'][this.idx]||'@')}})
app.mount('#app')




