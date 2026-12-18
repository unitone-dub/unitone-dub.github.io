/* يونيتون — service worker */
var V = 'unitone-v7';
var SHELL = [
  '/',
  '/studio/',
  '/styles.css?v=83',
  '/app.js?v=68',
  '/studio/studio.css?v=13',
  '/studio/studio.js?v=13',
  '/manifest.webmanifest',
  '/assets/logo.webp',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/display.woff2',
  '/pwa.js?v=1',
  '/assets/fonts/baloo-bhaijaan-2-1.woff2',
  '/assets/fonts/baloo-bhaijaan-2-4.woff2',
  '/assets/fonts/tajawal-5.woff2',
  '/assets/fonts/tajawal-6.woff2',
  '/assets/fonts/tajawal-9.woff2',
  '/assets/fonts/tajawal-10.woff2',
  '/assets/fonts/tajawal-11.woff2',
  '/assets/fonts/tajawal-12.woff2',
  '/assets/avatar-2x.webp?v=13',
  '/assets/banner.webp',
  '/assets/poster-1.webp',
  '/assets/poster-2.webp',
  '/assets/avatar.webp',
  '/assets/favicon-192.png',
  '/assets/scene-boy.webp',
  '/assets/scene-spider.webp',
  '/assets/scene-girl.webp',
  '/assets/scene-room.webp',
  '/assets/scene-sky.webp',
  '/assets/scene-night.webp'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(V).then(function(c){
      return Promise.all(SHELL.map(function(u){
        return c.add(new Request(u, {cache:'reload'})).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k !== V){ return caches.delete(k); } }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function isVideo(url){
  return /\.(mp4|webm|m4a|mp3)(\?|$)/i.test(url.pathname);
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  if(isVideo(url) || req.headers.get('range')) return;

  if(req.mode === 'navigate'){
    e.respondWith(
      fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(V).then(function(c){ c.put(req, copy); });
        return res;
      }).catch(function(){
        return caches.match(req).then(function(hit){
          if(hit) return hit;
          return caches.match(url.pathname === '/studio/' ? '/studio/' : '/');
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function(hit){
      var net = fetch(req).then(function(res){
        if(res && res.status === 200 && res.type === 'basic'){
          var copy = res.clone();
          caches.open(V).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){ return hit; });
      return hit || net;
    })
  );
});

self.addEventListener('message', function(e){
  if(e.data === 'skip-waiting'){ self.skipWaiting(); }
});
