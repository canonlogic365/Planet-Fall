// Planetfall 35.0.0-beta.3: complete original art, immutable versioned offline pack.
// Older caches and all device saves are retained. Private API is never cached.
const CACHE='pf-v35-private-beta-3';
const shell=[
 "./",
 "index.html",
 "manifest.json",
 "icon-192.png",
 "icon-512.png",
 "js/GLTFLoader.js",
 "js/SkeletonUtils.js",
 "js/core-rush.js",
 "js/net-rules.js",
 "js/post.js",
 "js/suit.js",
 "js/v23-selector.css",
 "js/v23-selector.js",
 "js/v23-visual.js",
 "js/v24.js",
 "js/v25.js",
 "js/v26.js",
 "js/v27.js",
 "js/v29.js",
 "js/v30.css",
 "js/v30.js",
 "js/v31.css",
 "js/v31.js",
 "js/v32.css",
 "js/v32.js",
 "js/v33.css",
 "js/v33.js",
 "js/v34.css",
 "js/v34.js",
 "js/v35.css",
 "js/v35.js",
 "vendor/three.min.js",
 "models/bld/Bank.json",
 "models/bld/Flat.json",
 "models/bld/Flat2.json",
 "models/bld/Hospital.json",
 "models/bld/Hotel.png",
 "models/bld/House.json",
 "models/bld/House2.json",
 "models/bld/House3.json",
 "models/bld/House4.json",
 "models/bld/House5.json",
 "models/bld/HouseTexture1.png",
 "models/bld/HouseTexture2.png",
 "models/bld/HouseTexture3.png",
 "models/bld/HouseTexture4.png",
 "models/bld/Shop.json",
 "models/bld/Shop.png",
 "models/guns/AssaultRifle2_1.json",
 "models/guns/AssaultRifle2_3.json",
 "models/guns/AssaultRifle_1.json",
 "models/guns/Bullpup_1.json",
 "models/guns/Pistol_1.json",
 "models/guns/Shotgun_1.json",
 "models/guns/SniperRifle_1.json",
 "models/guns/SubmachineGun_1.json",
 "models/hero/Superhero_Female_FullBody.json",
 "models/hero/Superhero_Male_FullBody.json",
 "models/hero/T_Eye_Brown.png",
 "models/hero/T_Hair_1_BaseColor.jpg",
 "models/hero/T_Hair_2_BaseColor.jpg",
 "models/hero/T_Superhero_Female_Light_BaseColor.jpg",
 "models/hero/T_Superhero_Male_Ligh.jpg",
 "models/hero/anims.json",
 "models/props/Gun_Pistol.json",
 "models/props/Gun_Revolver.json",
 "models/props/Gun_Rifle.json",
 "models/props/Gun_Sniper.json",
 "models/props/Prop_Barrel1.json",
 "models/props/Prop_Barrel2_Closed.json",
 "models/props/Prop_Crate.json",
 "models/props/Prop_Crate_Large.json",
 "models/props/Prop_Crate_Tarp_Large.json",
 "models/props/T_Guns_Batch1_BaseColor.jpg",
 "models/props/T_Guns_Batch2_BaseColor.jpg",
 "models/props/T_Props_Batch1_BaseColor.jpg",
 "models/props/T_Props_Crates_BaseColor.jpg",
 "models/squeaker.json",
 "models/squeaker_0.jpg",
 "models/squeaker_1.jpg",
 "models/squeaker_2.png",
 "models/trooper.json",
 "models/trooper_0.jpg",
 "models/trooper_1.jpg",
 "models/trooper_2.png",
 "models/warlord.json",
 "models/warlord_0.jpg",
 "models/warlord_1.jpg",
 "models/warlord_2.png",
 "tex/asphalt.jpg",
 "tex/brick.jpg",
 "tex/concrete.jpg",
 "tex/metal.jpg",
 "thumbs/acres.jpg",
 "thumbs/city.jpg",
 "thumbs/docks.jpg",
 "thumbs/dropzone.jpg",
 "thumbs/frost.jpg",
 "thumbs/gorge.jpg",
 "thumbs/ironworks.jpg",
 "thumbs/jungle.jpg",
 "thumbs/mesa.jpg",
 "thumbs/neon.jpg",
 "thumbs/outpost.jpg",
 "thumbs/relic.jpg",
 "thumbs/tidal.jpg"
];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
let repair=null;
self.addEventListener('message',e=>{
 if(e.data?.type==='PF_OFFLINE_STATUS')e.waitUntil(caches.open(CACHE).then(async c=>{
  // A browser may evict offline storage. Verify every entry before saying ready.
  const present=await Promise.all(shell.map(p=>c.match(p)));
  if(!present.every(Boolean)){
   e.source?.postMessage({type:'PF_OFFLINE_REPAIRING',cache:CACHE});
   try{if(!repair)repair=c.addAll(shell.map(p=>new Request(p,{cache:'reload'}))).finally(()=>{repair=null});await repair}
   catch{e.source?.postMessage({type:'PF_OFFLINE_MISSING',cache:CACHE});return}
  }
  e.source?.postMessage({type:'PF_OFFLINE_READY',cache:CACHE});
 }));
});
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(url.pathname.includes('/api/')||e.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(CACHE).then(async cache=>{
  // Cache first prevents a stopped local server delaying each model and texture.
  const hit=await cache.match(e.request,{ignoreSearch:true});
  if(hit)return hit;
  if(e.request.mode==='navigate'&&(url.pathname===new URL(self.registration.scope).pathname||url.pathname.endsWith('/index.html')))return (await cache.match('index.html'))||Response.error();
  return fetch(e.request).catch(()=>Response.error());
 }));
});
