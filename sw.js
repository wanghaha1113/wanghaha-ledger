/* 应用外壳缓存：网络优先（保证每次打开拿到最新版），断网时回退缓存。
   记账数据在云端 + 浏览器本地缓存里，不经过 SW。 */
const CACHE = "wanghaha-ledger-v3";
const ASSETS = ["./", "./index.html", "./vendor/xlsx.min.js", "./icon-192.png", "./icon-512.png", "./manifest.webmanifest"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener("fetch", function(e){
  if(e.request.method!=="GET") return;
  const url = new URL(e.request.url);
  /* 云端数据接口不缓存；只缓存本站静态外壳 */
  if(url.pathname.indexOf("/.cloud/") !== -1) return;
  if(url.origin !== self.location.origin) return; /* CDN SDK 等第三方资源直连 */
  e.respondWith(
    fetch(e.request).then(function(res){
      const copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      return res;
    }).catch(function(){
      return caches.match(e.request);
    })
  );
});
