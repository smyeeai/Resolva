;(()=>{
 const script=document.currentScript,code=script.dataset.resolva
 if(!/^[a-f0-9]{32}$/.test(code))return
 const url=new URL('/chat/'+code,script.src)
 function install(){
  if(document.getElementById('resolva-chat'))return
  const host=document.createElement('div')
  host.id='resolva-chat'
  document.body.append(host)
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>:host{position:fixed;right:16px;bottom:max(16px,env(safe-area-inset-bottom));z-index:2147483000}button{display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:#504be0;color:white;width:56px;height:56px;cursor:pointer;box-shadow:0 6px 24px #25256d38}iframe{position:absolute;bottom:70px;right:0;width:min(380px,100vw - 32px);height:min(590px,100dvh - 110px);border:0;border-radius:22px;box-shadow:0 8px 50px #13135433}</style><button type="button" aria-expanded="false" aria-label="在线咨询"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 18a9 9 0 1 1 4 2l-6 1zM8 10h8m-8 4h5"/></svg></button>`
  const button=root.querySelector('button'),icon=button.innerHTML
  const i=navigator.language.slice(0,2)
  const [open,close]=({zh:'在线咨询|关闭',es:'Chat|Cerrar',fr:'Chat|Fermer',de:'Chat|Schließen',pt:'Chat|Fechar',ja:'チャット|閉じる',ko:'채팅|닫기'}[i]||'Chat|Close').split('|')
  button.setAttribute('aria-label',open)
  const color=script.dataset.color
  if(/^#[0-9a-f]{6}$/i.test(color)){
   button.style.background=color
   const lum=color.slice(1).match(/../g).reduce((s,h,i)=>s+Math.pow((parseInt(h,16)/255+.055)/1.055,2.4)*[.2126,.7152,.0722][i],0)
   button.style.color=lum>.179?'black':'white'
  }
  let frame
  function toggle(){
   if(url.hostname!==location.hostname||url.protocol!==location.protocol){
    window.open(url.href,'_blank','noopener,noreferrer');return
   }
   if(!frame){
    frame=document.createElement('iframe');frame.title='Resolva';frame.src=url.href;frame.hidden=true;root.append(frame)
   }
   frame.hidden=!frame.hidden
   button.setAttribute('aria-expanded',String(!frame.hidden))
   button.setAttribute('aria-label',frame.hidden?open:close)
   button.innerHTML=frame.hidden?icon:'<span style="font-size:28px">×</span>'
   if(frame.hidden)button.focus()
  }
  button.onclick=toggle
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&frame&&!frame.hidden)toggle()})
 }
 if(document.body)install();else document.addEventListener('DOMContentLoaded',install,{once:true})
})()
