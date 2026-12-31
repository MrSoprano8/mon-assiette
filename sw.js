// Fait marcher l'appli sans réseau. Change le numéro à chaque mise à jour des fichiers.
const V='assiette-14',F=['./','index.html','style.css','app.js','aliments.js','communs.js','recettes.js','idees.js','sport.js','additifs.js','zxing.min.js','gabarito.woff2','figtree.woff2','manifest.webmanifest','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('assiette-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  // Menu « Partager » d'Android : le texte reçu est gardé dans le téléphone, il n'est pas envoyé au site.
  if(e.request.method==='POST'&&u.origin===location.origin&&u.pathname.endsWith('/partage'))return e.respondWith((async()=>{try{const f=await e.request.formData(),t=['title','text','url'].map(k=>f.get(k)).filter(x=>typeof x==='string'&&x).join('\n');await(await caches.open('partage')).put('texte',new Response(t))}catch{}return Response.redirect('./?recu=1#recettes',303)})());
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(k=>k.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
