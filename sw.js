self.addEventListener('push',e=>{
 const id=e.data.json().id
 e.waitUntil(self.registration.showNotification('Resolva',{body:'#'+id,tag:'resolva-'+id,icon:'/icon192.png',data:{id}}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const id=Number(e.notification.data.id)
 e.waitUntil(clients.openWindow('/#inbox?chat='+id))
})
