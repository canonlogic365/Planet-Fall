// Real local Three.js/game simulation + DOM events. No browser, network or server.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{spawnSync}=require('node:child_process');
process.env.PF_UI_DOM='1';
const {api:a,qa,ui,src}=require('./harness.cjs'),$=id=>ui.document.getElementById(id);
const key=code=>{ui.emit('keydown',{code});ui.emit('keyup',{code})};
const tick=seconds=>{for(let n=0;n<Math.ceil(seconds*20);n++)a.update(.05)};
const place=s=>{if(a.P.veh)a.exitVeh(true);Object.assign(a.P,{x:s.x,z:s.z,y:s.y+.1,vy:0,onGround:true,zip:null,launch:null});a.update(.05)};
const select=()=>{$('frontierPick').click();$('bPlay').click();$('bDeploy').click()};
const gp={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
const press=n=>{gp.buttons[n]={pressed:true,value:1};a.pollPad();gp.buttons[n]={pressed:false,value:0};a.pollPad()};
if(process.argv.includes('--reload')){
 assert.equal(a.opt.mode,'frontier');assert.equal(a.opt.map,'neon');select();
 assert.equal(a.frontier.snapshot.found,127);assert.equal(a.frontier.snapshot.scanned,127);assert(a.frontier.snapshot.returned);
 assert.equal(localStorage.getItem('pf-story'),'{"s1":1}');assert.equal(localStorage.getItem('pf-mis'),'{"m1":1}');assert.equal(a.profile.profile.xp,0);
 console.log('PASS v33: separate process reload retains complete atlas, Frontier selection, legacy map/story/mission saves and XP.');
 process.exit(0);
}
// Original save keys keep their values; Frontier chooses its own fixed map.
localStorage.setItem('pf-story','{"s1":1}');localStorage.setItem('pf-mis','{"m1":1}');a.opt.map='neon';a.opt.q='low';
const oldProfile=a.profile.profile;select();
assert.equal(a.MAPID,'dropzone');assert.equal(a.MODE,'frontier');assert.equal(a.state,'play');assert.equal(a.opt.map,'neon');assert.equal(a.opt.q,'low');
assert.equal($('pfField').textContent,'Shatter Island');assert.equal($('pfRoster').textContent,'Solo expedition');assert($('arenaSetting').hidden);
assert.equal(a.units.length,1);assert.equal(a.RUSH,null);assert.equal(a.MIS,null);assert.equal(a.STORM,null);assert.equal(a.P.drop,null);assert.equal(a.timeLeft,Infinity);assert.equal(a.profile.round,null);
const sites=a.frontier.snapshot.sites;assert.equal(sites.length,7);assert.equal(new Set(sites.map(s=>s.n)).size,7);assert.equal(qa.world.children.filter(o=>o.name==='Frontier survey stations').length,1);
assert(sites.every(s=>Number.isFinite(s.x+s.y+s.z)&&a.H(s.x,s.z)>-.7));
for(const s of sites){
 assert(!qa.blobs.boxes.some(b=>b.top>s.y+.5&&b.y0<s.y+5&&s.x>b.x0-1.5&&s.x<b.x1+1.5&&s.z>b.z0-1.5&&s.z<b.z1+1.5),s.n+' clear beacon approach');
 assert(!qa.blobs.circles.some(c=>c.top>s.y+.5&&Math.hypot(c.x-s.x,c.z-s.z)<c.r+1.5),s.n+' clear of trees');
}
assert(a.ZIPS.length>=4);assert(a.LPADS.length>=4);assert(a.vehicles.find(v=>v.kind==='jeep').alive);assert(a.vehicles.find(v=>v.kind==='flyer').alive);assert(!a.vehicles.find(v=>v.kind==='tank').alive);
// No timer, combat, target or lone-survivor end. Run the actual update for 501s.
tick(501);qa.draw(.05);
assert.equal(a.state,'play');assert.equal(a.timeLeft,Infinity);assert.equal(a.P.kills,0);assert.equal(a.P.deaths,0);assert.equal(a.P.hp,100);assert(a.ships.every(s=>!s.alive));assert.equal(a.units.length,1);
a.timeLeft=0;a.score.m=999;a.endMatch();a.update(.05);assert.equal(a.state,'play');assert.equal(a.STORM,null);a.score.m=0;
assert.equal($('sT').firstChild.textContent,'FREE ROAM');assert(!$('sT').textContent.includes('NaN'));assert.deepEqual(a.profile.profile,oldProfile);
// Discover and recover every distinct record via real USE events after the clock.
// Teleport only to stage the tests; simulation, proximity checks and scan actions are real.
for(const s of sites){
 place(s);assert(a.frontier.snapshot.found&(1<<s.i));assert(a.frontier.near());
 if(s.i===0){
  const before=a.frontier.snapshot.scanned;a.P.y=s.y+60;assert.equal(a.useAction(),false);assert.equal(a.frontier.snapshot.scanned,before);place(s);
 }
 if(s.i===1){
  // Advance only the held-X input timestamp, then poll the real controller path.
  a.pollPad();gp.buttons[2]={pressed:true,value:1};a.pollPad();a.pad.xT=performance.now()/1000-.36;a.pollPad();gp.buttons[2]={pressed:false,value:0};a.pollPad();
 }else if(s.i===2){
  if(!a.TOUCH.on){location.search='?touch=1';qa.touchInit()}
  a.touchFrame(.05);assert($('tUse').classList.contains('show'));
  $('tUse').dispatchEvent(ui.event('touchstart',{changedTouches:[{identifier:7,clientX:200,clientY:200}]}));
 }else key('KeyE');
 assert(a.frontier.snapshot.scanned&(1<<s.i),s.n+' record recovered');
}
assert.equal(a.frontier.snapshot.found,127);assert.equal(a.frontier.snapshot.scanned,127);assert.equal(a.state,'play');assert(!a.frontier.snapshot.returned);
const saved=JSON.parse(localStorage.getItem('pf-frontier'));key('KeyE');assert.equal(JSON.parse(localStorage.getItem('pf-frontier')).scanned,saved.scanned);
// M pauses into a navigable journal. Selecting a waypoint leaves focus on that row.
key('KeyM');assert.equal(a.state,'paused');assert(!$('frontierJournal').hidden);assert.equal($('frontierSites').children.length,7);
assert($('frontierSites').textContent.includes('Water survey'));assert($('frontierSites').textContent.includes('Weather core'));
const tracked=$('frontierSites').querySelectorAll('button')[4];tracked.click();assert.equal(a.frontier.snapshot.target,4);assert.equal(ui.document.activeElement,$('frontierSites').querySelectorAll('button')[4]);
const paused=a.frontier.snapshot;tick(2);assert.deepEqual(a.frontier.snapshot,paused);key('KeyM');assert.equal(a.state,'play');
// Recover transport without combat, then drive and fly with the existing controls.
a.pause();$('frontierCamp').click();$('bResume').click();
const jeep=a.vehicles.find(v=>v.kind==='jeep'),flyer=a.vehicles.find(v=>v.kind==='flyer');
place({x:jeep.x+2.4,z:jeep.z,y:jeep.y});key('KeyE');assert.equal(a.P.veh,jeep);
let driven=0;
for(let turn=0;turn<8&&a.frontier.snapshot.ground<80;turn++){
 const x=jeep.x,z=jeep.z;a.P.yaw=turn*Math.PI/4;a.keys.KeyW=true;tick(4);a.keys.KeyW=false;driven+=Math.hypot(jeep.x-x,jeep.z-z);
}
assert(driven>20,'Ranger really moves through the engine');assert(a.frontier.snapshot.ground>=80,'actual ground traversal goal');key('KeyE');assert.equal(a.P.veh,null);
// Recalling at camp is always possible if the Ranger has been left elsewhere.
a.pause();$('frontierCamp').click();$('bResume').click();
place({x:flyer.x+3,z:flyer.z,y:flyer.y});key('KeyE');assert.equal(a.P.veh,flyer);
a.keys.Space=true;tick(2);a.keys.Space=false;assert(flyer.y>a.H(flyer.x,flyer.z)+6,'Skyray takes off');
const origin={x:flyer.x,z:flyer.z};a.P.yaw=0;a.P.pitch=.06;a.keys.KeyW=true;tick(8);a.keys.KeyW=false;
assert(Math.hypot(flyer.x-origin.x,flyer.z-origin.z)>120,'air traversal really moves');assert(a.frontier.snapshot.air>=120);assert.equal(a.state,'play');assert.equal(a.P.kills,0);
key('KeyE');assert.equal(a.P.veh,null);assert.equal(a.state,'play');tick(4);assert(a.P.alive);
a.pause();$('frontierCamp').click();$('bResume').click();tick(.1);assert(a.frontier.snapshot.returned);assert.equal(a.state,'play');assert.equal(a.profile.profile.xp,0);assert.equal(a.profile.profile.rounds,0);
tick(3);assert.equal(a.state,'play');
// Xbox View opens the same journal; Start returns with controls cleared.
a.pollPad();press(8);assert.equal(a.state,'paused');assert(!$('frontierJournal').hidden);press(9);assert.equal(a.state,'play');
// Touch retains existing MOVE/LOOK/USE/ENTER/EXIT and adds the atlas button.
if(!a.TOUCH.on){location.search='?touch=1';qa.touchInit()}place(sites[2]);a.touchFrame(.05);assert($('tUse').classList.contains('show'));const before=a.frontier.snapshot.scanned;
$('tUse').dispatchEvent(ui.event('touchstart',{changedTouches:[{identifier:7,clientX:200,clientY:200}]}));assert.equal(a.frontier.snapshot.scanned,before);
$('frontierAtlas').click();assert.equal(a.state,'paused');assert(!$('frontierJournal').hidden);$('frontierRecall').click();assert.equal(a.state,'paused');$('bResume').click();
// A real zipline ride and launch pad still function in Frontier.
const z=a.ZIPS[0];place({x:z.a.x,z:z.a.z,y:z.ga});assert(a.zipTry());const zx=a.P.x,zz=a.P.z;tick(1);assert(Math.hypot(a.P.x-zx,a.P.z-zz)>10);a.P.zip=null;
const pad=a.LPADS[0];place({x:pad.x,z:pad.z,y:a.H(pad.x,pad.z)});tick(.1);assert(a.P.vy>0||a.P.launch,'launch pad remains usable');
// Saves survive a fresh full-game process, including unrelated legacy data.
a.toMenu();assert(!a.frontier.active);assert($('frontierAtlas').hidden);assert.equal(qa.world.children.filter(o=>o.name==='Frontier survey stations').length,0);
const storage=Object.fromEntries(ui.storage),reload=spawnSync(process.execPath,[__filename,'--reload'],{encoding:'utf8',env:{...process.env,PF_STORAGE:JSON.stringify(storage)}});assert.equal(reload.status,0,reload.stdout+reload.stderr);process.stdout.write(reload.stdout);
// Transition from a live Sky Drop storm and back, including same-map cleanup.
a.opt.mode='br';a.opt.map='dropzone';a.openLoad('start');a.deploy();assert(a.STORM);assert(a.P.drop);a.toMenu();select();assert.equal(a.STORM,null);assert.equal(a.P.drop,null);assert(a.ships.every(s=>!s.alive));a.pause();a.restartMatch();assert.equal(a.units.length,1);assert.equal(qa.world.children.filter(o=>o.name==='Frontier survey stations').length,1);assert.equal(a.frontier.snapshot.scanned,127);
a.toMenu();a.opt.mode='br';a.openLoad('start');a.deploy();assert.equal(a.MODE,'br');assert(a.STORM);assert(a.P.drop);assert(a.vehicles.every(v=>!v.alive),'Frontier transport must not leak into Sky Drop');a.toMenu();
// Isolate the legacy atlas migration checks from the new full-world slots.
const forgetWorld=()=>{ui.storage.delete('pf-frontier-v34');ui.storage.delete('pf-frontier-v34-backup')};forgetWorld();
// Malformed and future atlas records do not break deploy or affect other saves.
for(const raw of ['null','{','{"version":1,"found":0,"scanned":127,"ground":0,"air":0,"returned":false}']){
 forgetWorld();localStorage.setItem('pf-frontier',raw);select();assert.equal(a.frontier.snapshot.found,0);assert.equal(a.frontier.snapshot.scanned,0);assert(a.frontier.snapshot.notice.includes('could not be read'));a.toMenu();
}
forgetWorld();const future='{"version":2,"journal":"preserve this newer format"}';localStorage.setItem('pf-frontier',future);select();place(a.frontier.snapshot.sites[0]);key('KeyE');assert.equal(a.frontier.snapshot.scanned,1);a.toMenu();assert.equal(localStorage.getItem('pf-frontier'),future);
forgetWorld();localStorage.setItem('pf-frontier',JSON.stringify(saved));select();const write=localStorage.setItem;localStorage.setItem=(key,value)=>{if(key==='pf-frontier')throw Error('unavailable');return write(key,value)};
place(a.frontier.snapshot.sites[0]);key('KeyE');assert(a.frontier.snapshot.notice.startsWith('Atlas saving unavailable'));assert.equal(a.state,'play');localStorage.setItem=write;a.toMenu();
assert.equal(localStorage.getItem('pf-story'),'{"s1":1}');assert.equal(localStorage.getItem('pf-mis'),'{"m1":1}');
// External smoke contract remains exact; title/cache/assets identify v33.
a.opt.mode='rush';a.openLoad('start');a.deploy();assert.equal(a.MAPID,'prism');assert.equal(a.state,'play');assert(a.RUSH);a.toMenu();assert.equal(a.state,'menu');
assert(src('index.html').includes('Planetfall v35 | Private Beta'));assert.equal(JSON.parse(src('manifest.json')).name,'Planetfall v35 Private Beta');assert(src('sw.js').includes('pf-v35-private-beta-3'));
for(const file of ['js/v33.js','js/v33.css']){assert(src('sw.js').includes(file));assert(fs.existsSync(path.join(__dirname,'..',file)))}
assert(!/https?:\/\//.test(src('js/v33.js')));new vm.Script(src('js/v33.js'));assert.equal(__errs.length,0);
console.log('PASS v33: 501s actual simulation without combat; timer/score/end guards; seven accessible discoveries + records; journal/waypoints; actual Ranger driving, Skyray flight, zipline and launch pad; completion continues roaming; keyboard/Xbox/touch atlas; recall/restart/menu/storm cleanup; Low quality; separate saves/no XP; malformed/future/unwritable atlas recovery; Rush smoke contract. Mocked DOM/WebGL; no browser.');
