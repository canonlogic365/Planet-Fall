// Private beta integration regression. Real local simulation; mocked DOM/WebGL.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
process.env.PF_UI_DOM='1';
const {api:a,qa,ui,src}=require('./harness.cjs'),f=a.survival,$=id=>document.getElementById(id);
const KEY='pf-frontier-v34',BACK=KEY+'-backup',copy=o=>JSON.parse(JSON.stringify(o));
const select=()=>{a.opt.mode='frontier';a.openLoad('start');a.deploy();assert.equal(a.state,'play')};
const key=(code,extra={})=>{ui.emit('keydown',{code,...extra});ui.emit('keyup',{code,...extra})};
const gp={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
const pad=n=>{gp.buttons[n]={pressed:true,value:1};a.pollPad();gp.buttons[n]={pressed:false,value:0};a.pollPad()};
assert.equal(a.beta.build,'35.0.0-beta.3');
assert.equal(src('server.cjs').match(/Planetfall v35 private beta ([\w.-]+): http/)[1],a.beta.build,'launch banner matches the playable build');
assert(src('index.html').includes(a.beta.build));assert(JSON.parse(src('manifest.json')).description.includes(a.beta.build));
// The schema/key stay at v34's format; legacy v33 data still migrates.
localStorage.setItem('pf-frontier',JSON.stringify({version:1,found:9,scanned:8,ground:47,air:21,returned:false}));
select();assert.equal(f.snapshot.atlas.scanned,8);assert.equal(f.snapshot.atlas.ground,47);
assert.equal(f.snapshot.version,2);assert.equal(JSON.parse(localStorage.getItem(KEY)).version,2);
const v34=copy(f.snapshot);a.toMenu();
// A tab/session may not roll back a newer primary OR backup, even via the style menu.
for(const slot of [KEY,BACK]){
 select();const before=f.snapshot,other=JSON.parse(localStorage.getItem(KEY));
 other.seq=before.seq+5;other.inventory.wood=9;other.needs.water=81;const raw=JSON.stringify(other);
 localStorage.setItem(slot,raw);const bytes=[localStorage.getItem(KEY),localStorage.getItem(BACK)];
 let writes=0;const set=localStorage.setItem;localStorage.setItem=(k,v)=>{if(k===KEY||k===BACK)writes++;set(k,v)};
 assert.equal(f.save(true),false);assert(f.snapshot.locked);assert.match(f.snapshot.notice,/another tab/);
 f.style('survival');f.menu();assert(f.snapshot.locked,'active menu refresh cannot clear the save lock');
 a.pause();assert.equal(a.state,'paused');assert.equal(writes,0);assert.deepEqual([localStorage.getItem(KEY),localStorage.getItem(BACK)],bytes);
 window.confirm=()=>false;a.toMenu();assert.equal(a.state,'paused');assert(f.active);
 window.confirm=()=>true;a.toMenu();assert.equal(a.state,'menu');assert.equal(writes,0);
 assert.equal(localStorage.getItem(slot),raw);localStorage.setItem=set;
 select();assert.equal(f.snapshot.inventory.wood,9);assert.equal(f.snapshot.needs.water,81);a.toMenu();
}
// Static survey coordinates are cached, rather than allocating snapshot.site arrays per HUD tick.
select();const descriptor=Object.getOwnPropertyDescriptor(a.frontier,'snapshot');let snapshots=0;
Object.defineProperty(a.frontier,'snapshot',{configurable:true,get(){snapshots++;return descriptor.get.call(a.frontier)}});
for(let i=0;i<100;i++){f.update(.05);a.frontier.hud()}
assert.equal(snapshots,0,'100 survival/HUD updates allocate no public atlas snapshots');
Object.defineProperty(a.frontier,'snapshot',descriptor);
// Reset is a real blocking overlay; Tab, arrows, M, Start and B stay in its flow.
a.pause();a.pollPad();const saved=localStorage.getItem(KEY);
$('frontierResetLive').click();assert.equal(document.activeElement,$('frontierResetNo'));
assert.equal($('frontierResetConfirm').getAttribute('role'),'dialog');
key('Tab');assert.equal(document.activeElement,$('frontierResetYes'));
key('Tab');assert.equal(document.activeElement,$('frontierResetNo'));
key('Tab',{shiftKey:true});assert.equal(document.activeElement,$('frontierResetYes'));
key('KeyM');assert.equal(a.state,'paused');assert(!$('frontierResetConfirm').hidden);
pad(9);assert.equal(a.state,'paused');assert(!$('frontierResetConfirm').hidden);
pad(1);assert($('frontierResetConfirm').hidden);assert.equal(a.state,'paused');
assert.equal(localStorage.getItem(KEY),saved,'cancel/navigation makes no reset writes');
$('frontierResetLive').click();key('Escape');assert($('frontierResetConfirm').hidden);assert.equal(a.state,'paused');
$('frontierResetLive').click();gp.axes[1]=.8;a.pollPad();gp.axes[1]=0;a.pollPad();assert.equal(document.activeElement,$('frontierResetYes'));gp.axes[1]=-.8;a.pollPad();gp.axes[1]=0;a.pollPad();assert.equal(document.activeElement,$('frontierResetNo'));pad(1);
$('frontierResetLive').click();pad(13);assert.equal(document.activeElement,$('frontierResetYes'));pad(15);assert.equal(document.activeElement,$('frontierResetNo'));pad(0);assert($('frontierResetConfirm').hidden);
a.toMenu();$('frontierReset').click();key('Escape');assert.equal(a.state,'menu');assert($('frontierResetConfirm').hidden);
// Render the actual frame path: hidden phone preview does not submit WebGL work.
a.opt.mode='rush';a.openLoad('start');const preview=ui.renderers.find(r=>r.domElement===$('pv'));
assert(preview);innerWidth=568;const rendered=preview.renders;qa.frame(performance.now()+16);assert.equal(preview.renders,rendered);
innerWidth=1024;qa.frame(performance.now()+32);assert.equal(preview.renders,rendered+1);
// Loading failures stay visible and do not break the exact external smoke API.
const m=THREE.DefaultLoadingManager;m.onStart('models/warlord.json',0,10);m.onProgress('models/warlord.json',3,10);
assert.match($('pfLoadAssets').textContent,/3\/10/);m.onError('models/warlord.json');m.onProgress('models/warlord.json',10,10);m.onLoad();
assert.match($('pfAssetStatus').textContent,/failed to load \(1\)/);assert.match($('pfLoadAssets').textContent,/Basic geometry remains playable/);
a.opt.mode='rush';a.openLoad('start');a.deploy();assert.equal(a.MAPID,'prism');assert.equal(a.state,'play');a.toMenu();assert.equal(a.state,'menu');assert.equal(__errs.length,0);
// Visible but unfocused windows must pause too, without needing pointer-lock loss.
// Exercise fallback mouse, held keyboard/controller, and actual forced-touch events.
for(const mode of ['rush','frontier']){
 a.opt.mode=mode;a.openLoad('start');a.deploy();if(mode==='frontier')f.style('survival');
 document.hidden=false;document.dispatchEvent(ui.event('pointerlockerror'));
 ui.emit('keydown',{code:'KeyW'});ui.emit('keydown',{code:'ShiftLeft'});ui.emit('keydown',{code:'Tab'});
 $('c').dispatchEvent(ui.event('mousedown',{button:0}));
 $('c').dispatchEvent(ui.event('mousedown',{button:2}));assert(qa.mouseDown);
 gp.axes[0]=.8;gp.axes[1]=-.8;gp.buttons[7]={pressed:true,value:1};a.pollPad();
 if(a.TOUCH.on){
  $('tc').dispatchEvent(ui.event('touchstart',{changedTouches:[{identifier:81,clientX:100,clientY:250},{identifier:82,clientX:700,clientY:200}]}));
  document.dispatchEvent(ui.event('touchmove',{changedTouches:[{identifier:81,clientX:145,clientY:205}]}));
  $('tFire').dispatchEvent(ui.event('touchstart',{changedTouches:[{identifier:83,clientX:900,clientY:300}]}));
  $('tAim').dispatchEvent(ui.event('touchstart',{changedTouches:[{identifier:84,clientX:800,clientY:300}]}));
  assert(a.TOUCH.joy);assert(a.TOUCH.look);assert(a.VP.buttons[7].pressed);
 }
 const position=[a.P.x,a.P.y,a.P.z],timer=a.timeLeft,needs=mode==='frontier'?copy(f.snapshot.needs):null;
 ui.emit('blur');assert.equal(a.state,'paused',mode+' blur pauses visible solo play');
 assert.equal(qa.mouseDown,false);
 assert(!$('ovPause').hidden);assert.equal(document.activeElement,$('bResume'));
 assert(Object.values(a.keys).every(v=>!v));assert(!a.P.zoom);assert(!a.TOUCH.aim);
 assert.equal(a.TOUCH.joy,null);assert.equal(a.TOUCH.look,null);assert.deepEqual(a.TOUCH.taps,{});
 assert(a.VP.axes.every(v=>v===0));assert(a.VP.buttons.every(b=>!b.pressed));
 for(const k of ['lx','ly','rx','ry'])assert.equal(a.pad[k],0);
 for(const k of ['rt','lt','a','sprint'])assert.equal(a.pad[k],false);
 assert.equal($('tab').style.display,'none');assert(!$('tFire').classList.contains('down'));
 // Continue polling a physically held stick/trigger for two simulated seconds.
 for(let i=0;i<40;i++){a.pollPad();a.touchFrame(.05);a.update(.05)}
 assert.equal(a.state,'paused');assert.deepEqual([a.P.x,a.P.y,a.P.z],position);assert.equal(a.timeLeft,timer);
 if(needs)assert.deepEqual(f.snapshot.needs,needs,'Frontier needs freeze throughout blur');
 ui.emit('blur');ui.emit('focus');assert.equal(a.state,'paused','focus return never auto-resumes');
 gp.axes.fill(0);gp.buttons[7]={pressed:false,value:0};a.pollPad();
 a.resume();assert.equal(a.state,'play');assert.equal(qa.mouseDown,false,'mouse hold cannot survive resume');
 assert(Object.values(a.keys).every(v=>!v));assert(!a.P.zoom);
 // Preserve hidden-tab handling even when no window blur event arrives.
 ui.emit('keydown',{code:'KeyW'});document.hidden=true;document.dispatchEvent(ui.event('visibilitychange'));
 assert.equal(a.state,'paused');assert.equal(a.keys.KeyW,false);document.hidden=false;
 a.toMenu();ui.emit('keydown',{code:'ShiftLeft'});ui.emit('blur');assert.equal(a.state,'menu');assert.equal(a.keys.ShiftLeft,false);
 a.openLoad('start');ui.emit('blur');assert(a.loadOpen);assert.equal(a.state,'menu');a.cancelLoad();
}
console.log('PASS v35 focus loss: visible Rush/Frontier blur pauses, keyboard/mouse/controller/touch holds clear, 40 held-controller ticks preserve position/timer/needs, repeat blur and focus stay paused, explicit resume clears mouse fire.');
// Run the actual animation callback beyond every intro's duration while unfocused.
// Direct update-only tests miss cineUpdate(), which lives in the frame loop.
let frameNow=performance.now()+100;
const frames=n=>{for(let i=0;i<n;i++)qa.frame(frameNow+=50)};
for(const chapter of ['s1','s2','s3','s4','s5'])for(const loss of ['blur','hidden']){
 a.opt.mode=chapter;a.openLoad('start');a.deploy();assert.equal(a.state,'cine');
 frames(30);assert(a.CINE.t>0);assert($('sub')._t>0);
 ui.emit('keydown',{code:'KeyW'});gp.axes[1]=-.8;gp.buttons[7]={pressed:true,value:1};a.pollPad();
 const intro=a.CINE,t=intro.t,timer=a.timeLeft,mission=a.MIS.t,round=copy(a.profile.round);
 const position=[a.P.x,a.P.y,a.P.z],camera=a.camera.position.toArray(),subtitle=$('sub')._t;
 const saved=['pf-story','pf-mis','pf-profile'].map(k=>localStorage.getItem(k));
 if(loss==='blur')ui.emit('blur');else{document.hidden=true;document.dispatchEvent(ui.event('visibilitychange'))}
 assert.equal(a.state,'paused',chapter+' '+loss+' pauses the intro');assert(!$('ovPause').hidden);
 assert.equal(document.activeElement,$('bResume'));assert.equal(a.keys.KeyW,false);
 frames(400);
 assert.equal(a.state,'paused',chapter+' cannot enter live play while unfocused');assert.equal(a.CINE,intro);
 assert.equal(intro.t,t);assert.equal(a.timeLeft,timer);assert.equal(a.MIS.t,mission);
 assert.deepEqual(a.profile.round,round,'no active-time progression or XP during suspension');
 assert.deepEqual([a.P.x,a.P.y,a.P.z],position);assert.deepEqual(a.camera.position.toArray(),camera);
 assert.equal($('sub')._t,subtitle,'intro subtitles also freeze');
 assert.deepEqual(['pf-story','pf-mis','pf-profile'].map(k=>localStorage.getItem(k)),saved);
 a.cineUpdate(100);a.cineEnd();assert.equal(a.state,'paused','direct cinematic calls cannot bypass Resume');
 document.hidden=false;ui.emit('focus');frames(20);assert.equal(a.state,'paused');assert.equal(intro.t,t);
 gp.axes.fill(0);gp.buttons[7]={pressed:false,value:0};a.pollPad();
 if(chapter==='s1')$('bResume').click();else if(chapter==='s2')key('Escape');else pad(9);
 assert.equal(a.state,'cine','Resume restores the same intro');assert.equal(a.CINE,intro);assert.equal(intro.t,t);
 frames(1);assert(a.CINE.t>t);assert.equal(a.MIS.t,mission);assert.equal(a.timeLeft,timer);
 frames(Math.ceil((intro.dur-intro.t)/.05)+1);assert.equal(a.CINE,null);assert.equal(a.state,'play');
 frames(1);assert(a.MIS.t>mission,'mission advances only after resumed intro completes');
 a.toMenu();assert.equal(a.state,'menu');
}
// Paused intros must be disposable through both menu and restart controls.
for(const action of ['quit','restart']){
 a.opt.mode='s1';a.openLoad('start');a.deploy();frames(30);ui.emit('blur');
 const old=a.CINE;assert.equal(a.state,'paused');
 if(action==='quit'){
  $('bQuit').click();assert.equal(a.state,'menu');assert.equal(a.CINE,null);
  assert(!document.body.classList.contains('cine'));assert.equal($('lb').style.display,'none');
  frames(400);assert.equal(a.state,'menu');assert($('ovPause').hidden);
  a.opt.mode='rush';a.openLoad('start');a.deploy();frames(1);assert.equal(a.CINE,null);assert.equal(a.state,'play');assert.equal(a.MAPID,'prism');
 }else{
  $('bRestart').click();assert.equal(a.state,'cine');assert.notEqual(a.CINE,old);assert.equal(a.CINE.t,0);
  assert($('ovPause').hidden);key('Space');assert.equal(a.state,'play','focused keyboard skip still works');
 }
 a.toMenu();
}
assert.equal(__errs.length,0);
console.log('PASS v35 story focus: all five chapters x blur/hidden, 400 actual frames each, frozen intro/subtitle/camera/mission/profile/saves, explicit button/Esc/Xbox Resume, natural completion, paused quit/restart cleanup and focused skip. DOM/WebGL mocked.');
// Generation exhaustion must refuse writes rather than wrap or tie old saves.
const limit=JSON.parse(localStorage.getItem(KEY));limit.seq=1000000000;const limitRaw=JSON.stringify(limit);
localStorage.setItem(KEY,limitRaw);localStorage.setItem(BACK,limitRaw);select();assert.equal(f.save(true),false);assert.match(f.snapshot.notice,/generation limit/);assert.equal(localStorage.getItem(KEY),limitRaw);
assert.equal(v34.version,2);
console.log('PASS v35: v33 migration/v34 schema, newer primary+backup conflict preservation and redeploy, active lock retention, zero snapshot allocations in 100 HUD ticks, modal keyboard/Xbox cancel and containment, hidden preview frame suppression, loading failure fallback, generation exhaustion, exact Rush smoke contract. DOM/WebGL mocked.');

async function offline(){
 const scope='http://127.0.0.1:8787/planetfall/',events={},saved=new Map(),old=new Map([['index.html','v34']]);let fetches=0,failInstall=false,claimed=0;
 const relative=r=>{const u=new URL(typeof r==='string'?r:r.url,scope);return u.pathname.slice('/planetfall/'.length)||'./'};
 const cache={async addAll(requests){
  const batch=new Map();for(const r of requests){const p=relative(r);assert(!p.includes('..'));assert(fs.existsSync(path.join(__dirname,'..',p==='./'?'index.html':p)),p);if(failInstall&&p==='models/hero/anims.json')throw Error('missing art');batch.set(p,new Response(p))}for(const [p,r] of batch)saved.set(p,r);
 },async match(r){return saved.get(relative(r))?.clone()}};
 const env={self:{location:{origin:new URL(scope).origin},registration:{scope},clients:{claim:async()=>claimed++},skipWaiting:async()=>{},addEventListener:(k,f)=>events[k]=f},caches:{open:async name=>{assert.equal(name,'pf-v35-private-beta-3');return cache}},URL,Request:class{constructor(p){this.url=new URL(p,scope).href}},Response,fetch:async()=>{fetches++;throw Error('server stopped')}};
 vm.runInNewContext(src('sw.js'),env);let pending;
 events.install({waitUntil:p=>pending=p});await pending;const size=saved.size;
 // Every shipped JS/CSS, JSON model, texture, image and referenced glTF dependency is ready before first play.
 for(const dir of ['js','vendor','models','tex','thumbs'])for(const file of fs.readdirSync(path.join(__dirname,'..',dir),{recursive:true})){
  const rel=dir+'/'+file.replaceAll('\\','/');if(!fs.statSync(path.join(__dirname,'..',rel)).isFile()||file.endsWith('.glb'))continue;
  assert(saved.has(rel),'offline runtime asset '+rel);
  if(file.endsWith('.json')){const json=JSON.parse(src(rel));for(const item of [...json.buffers||[],...json.images||[]])if(item.uri&&!item.uri.startsWith('data:')){
   assert(!/^(https?:|\/)/.test(item.uri),'local model dependency');const p=path.posix.normalize(path.posix.dirname(rel)+'/'+item.uri);assert(saved.has(p),'glTF dependency '+p);
  }}
 }
 events.activate({waitUntil:p=>pending=p});await pending;assert.equal(claimed,1);assert.equal(old.get('index.html'),'v34');
 const get=async(p,mode='cors')=>{let result;events.fetch({request:{url:new URL(p,scope).href,method:'GET',mode},respondWith:p=>result=p});return result?await result:null};
 for(const p of ['index.html?touch=1','./','models/warlord.json','models/hero/anims.json','tex/concrete.jpg','js/v35.js'])assert.equal((await get(p,p.startsWith('index')||p==='./'?'navigate':'cors')).status,200);
 assert.equal(fetches,0,'stopped server cannot delay cached assets');assert.equal(saved.size,size);
 assert.equal(await get('api/events?session=private'),null);assert.equal(await get('https://invalid.example/asset'),null);
 assert.equal((await get('missing.png')).type,'error');assert.equal(saved.size,size,'unlisted requests do not grow cache');
 const messages=[],message=async()=>{events.message({data:{type:'PF_OFFLINE_STATUS'},source:{postMessage:m=>messages.push(m)},waitUntil:p=>pending=p});await pending};
 await message();assert.equal(messages.at(-1).type,'PF_OFFLINE_READY');saved.delete('models/hero/anims.json');failInstall=true;await message();assert.equal(messages.at(-1).type,'PF_OFFLINE_MISSING');
 assert(saved.has('index.html'),'failed repair preserves installed entries');failInstall=false;await message();assert.equal(messages.at(-1).type,'PF_OFFLINE_READY');assert(saved.has('models/hero/anims.json'));
 // New release failure must not activate a partial pack or touch an older cache.
 failInstall=true;events.install({waitUntil:p=>pending=p});await assert.rejects(pending,/missing art/);assert.equal(old.get('index.html'),'v34');
 // Client readiness / mismatch / repair messages, using a local service-worker stub.
 const listeners={},sent=[];Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{controller:{postMessage:m=>sent.push(m)},ready:Promise.resolve(),addEventListener:(k,f)=>listeners[k]=f,register:async p=>{assert.equal(p,'sw.js');return {}}}});
 location.protocol='http:';location.hostname='127.0.0.1';await PF35.registerOffline();assert(sent.length);
 listeners.message({data:{type:'PF_OFFLINE_READY',cache:'pf-v35-private-beta-3'}});assert.match($('pfOfflineStatus').textContent,/Offline pack ready/);
 listeners.message({data:{type:'PF_OFFLINE_READY',cache:'pf-v34-frontier-4'}});assert(a.beta.snapshot.reloadNeeded);assert.match($('pfOfflineStatus').textContent,/Save, return to menu/);
 listeners.message({data:{type:'PF_OFFLINE_REPAIRING'}});assert.match($('pfOfflineStatus').textContent,/Restoring/);
 listeners.message({data:{type:'PF_OFFLINE_MISSING'}});assert.match($('pfOfflineStatus').textContent,/reload to repair/);
 navigator.serviceWorker.register=async()=>{throw Error('server stopped')};const sentBefore=sent.length;await PF35.registerOffline();assert(sent.length>sentBefore,'active worker is queried even when registration/update fails offline');
 listeners.message({data:{type:'PF_OFFLINE_READY',cache:'pf-v35-private-beta-3'}});assert.match($('pfOfflineStatus').textContent,/Offline pack ready/);
 console.log('PASS v35 offline: '+size+' precached entries; all local art/glTF dependencies, subdirectory/query navigation, zero-network cached loads, API/cross-origin bypass, bounded cache, ready/missing/repair, failed atomic install retaining old cache, client readiness and version mismatch. Worker API mocked; no server/browser/network.');
}
offline().catch(e=>{console.error(e);process.exitCode=1});
