// 1 plato a la vez — funcionamiento sin internet
// Cuando cambies index.html, subí el número de versión para que los celulares se actualicen.
const VERSION = "v82";
const CACHE = "1plato-" + VERSION;
const APP = ["./", "./index.html", "./manifest.webmanifest?v=4", "./1dz-192.png", "./1dz-512.png", "./1dz-apple.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== "1dz-rest").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.hostname.includes("openfoodfacts") || url.hostname.endsWith("supabase.co")) return; // búsquedas de productos: siempre online
  if (e.request.mode === "navigate") {
    // La app: primero internet (para tener la última versión), si no hay, la guardada
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", cp)); return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  // Resto (íconos, tipografías, lector de códigos): lo guardado, y se actualiza en segundo plano
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r && (r.ok || r.type === "opaque")) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});

// Aviso de fin de descanso (notificación push)
self.addEventListener("push", e => {
  let d = {}; try{ d = e.data ? e.data.json() : {}; }catch(_){}
  e.waitUntil((async () => {
    let stale = false;
    try{ const c = await caches.open("1dz-rest"), r = await c.match("cur"); const cur = r ? +(await r.text()) : 0; if(d.at && cur !== +d.at && !(d.test)) stale = true; }catch(_){}
    await self.registration.showNotification(d.title || "⏱ ¡Terminó el descanso!", {body: d.body || "Volvé a entrenar 💪", tag: "1dz-rest", renotify: true, silent: stale, vibrate: [250,100,250,100,400], icon: "./1dz-192.png", badge: "./1dz-192.png", requireInteraction: false});
    if(stale){ (await self.registration.getNotifications({tag: "1dz-rest"})).forEach(n => n.close()); } // el descanso ya se cortó o cambió: no molesta
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(cl => { const c = cl[0]; return c ? c.focus() : self.clients.openWindow("./"); }));
});
