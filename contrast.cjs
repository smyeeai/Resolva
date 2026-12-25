const fs=require('fs')
const L=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],.05)
const checks=[]
function check(a,b){const r=Math.max(L(a)/L(b),L(b)/L(a));checks.push([a,b,r.toFixed(2)]);if(r<4.5)throw Error([a,b,r])}
for(const [fg,bg] of [[['#191c2b','#575e72','#4642c6'],['#ffffff','#f6f7fb','#f3f4f8','#eeefff','#fff5d9']],[['#fafaff','#bec1d2','#c0bcff'],['#191a21','#121319','#252732','#303052','#423219']]])for(const f of fg)for(const b of bg)check(f,b)
for(const pair of ['ffffff 504be0','ffffff 3733af','855100 fff5d9','ffd381 423219','214e9e dfe9ff','883d24 ffdecd','7b305a ffdced','176053 cff1e8','4937a3 e4deff','714600 ffe8ba'])check(...pair.split(' ').map(v=>'#'+v))
console.log(checks.length,Math.min(...checks.map(c=>c[2])))
fs.writeFileSync('contrast.csv','Text,Background,Ratio\n'+checks.join('\n'))
