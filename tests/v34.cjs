// Offline full-game simulation + DOM events; real Three.js, mocked DOM/WebGL.
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),vm=require('node:vm');
process.env.PF_UI_DOM='1';
const {api:a,qa,ui,src}=require('./harness.cjs'),f=a.survival,$=id=>ui.document.getElementById(id),KEY='pf-frontier-v34',BACK=KEY+'-backup';
const tick=t=>{for(let i=0;i<Math.ceil(t*20);i++)a.update(.05)},key=code=>{ui.emit('keydown',{code});ui.emit('keyup',{code})};
function select(){a.opt.mode='frontier';a.openLoad('start');a.deploy();assert.equal(a.state,'play');assert.equal(a.MODE,'frontier')}
function place(p){if(a.P.veh)a.exitVeh(true);Object.assign(a.P,{x:p.x,y:p.y??a.H(p.x,p.z),z:p.z,vy:0,onGround:true,zip:null,launch:null,slam:null,dashT:0});}
const stored=()=>JSON.parse(localStorage.getItem(KEY)),copy=o=>JSON.parse(JSON.stringify(o));
function invariant(d){assert(f.valid(d));assert(JSON.stringify(d).length<=32768);assert(d.structures.length<=24);assert(Object.values(d.inventory).reduce((a,b)=>a+b,0)<=160)}
if(process.argv.includes('--reload')){
 const expected=stored();select();const got=f.snapshot;
 for(const k of ['style','inventory','equipment','needs','atlas','structures','restored','cooldowns','elapsed','crafted','recoveries','riding','player','vehicles'])assert.deepEqual(got[k],expected[k],k+' separate process roundtrip');
 assert.equal(qa.world.children.filter(o=>o.name==='Frontier supplies and shelters').length,1);
 assert.equal(localStorage.getItem('pf-story'),'{"s1":1}');assert.equal(localStorage.getItem('pf-mis'),'{"m1":1}');
 console.log('PASS v34: fresh-process exact world, vehicle/seat, location, needs, pack, atlas, structures and progression roundtrip.');process.exit(0);
}
localStorage.setItem('pf-story','{"s1":1}');localStorage.setItem('pf-mis','{"m1":1}');localStorage.setItem('pf-sens','7');
const legacy={version:1,found:9,scanned:8,ground:47,air:21,returned:false};localStorage.setItem('pf-frontier',JSON.stringify(legacy));
a.opt.q='low';a.opt.map='neon';select();assert.equal(f.snapshot.style,'peaceful');assert.equal(f.snapshot.atlas.scanned,8);assert.equal(f.snapshot.atlas.ground,47);assert.equal(a.opt.map,'neon');assert.equal(a.P.hp,100);
assert.equal(f.snapshot.nodes.length,28);assert.equal(new Set(f.snapshot.nodes.map(n=>n.id)).size,28);
tick(40);assert.deepEqual(f.snapshot.needs,{food:100,water:100,warmth:100});assert.equal(a.timeLeft,Infinity);assert.equal(a.units.length,1);assert.equal(a.profile.round,null);
// Actual gather events on all three input paths, with spatial and cooldown checks.
const gp={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
for(const n of f.snapshot.nodes){
 place(n);assert(f.near());const before=f.snapshot.inventory;
 if(n.id===0){a.P.y+=8;assert.equal(f.use(),false);place(n);key('KeyE')}
 else if(n.id===1){a.pollPad();gp.buttons[2]={pressed:true,value:1};a.pollPad();a.pad.xT=performance.now()/1000-.36;a.pollPad();gp.buttons[2]={pressed:false,value:0};a.pollPad()}
 else if(n.id===2){if(!a.TOUCH.on){location.search='?touch=1';qa.touchInit()}a.touchFrame(.05);assert($('tUse').classList.contains('show'));$('tUse').dispatchEvent(ui.event('touchstart',{changedTouches:[{identifier:7,clientX:200,clientY:200}]}))}
 else key('KeyE');
 assert(f.snapshot.cooldowns[n.id]>179);assert.notDeepEqual(f.snapshot.inventory,before);const gathered=f.snapshot.inventory;f.use();assert.deepEqual(f.snapshot.inventory,gathered,'no repeated gather during cooldown');
}
assert.deepEqual(f.snapshot.inventory,{wood:28,scrap:21,fiber:21,water:21,berries:21,ration:0,patch:0});
assert(f.craft('ration'));assert(f.craft('patch'));assert.equal(f.snapshot.inventory.ration,1);assert.equal(f.snapshot.inventory.patch,1);
const craftCount=f.snapshot.crafted;assert.equal(f.craft('__proto__'),false);assert.equal(f.snapshot.crafted,craftCount);
// Construction uses clear land, has real roof/floor/post collision, charges only on success.
let built=false;
for(let z=-140;z<=140&&!built;z+=10)for(let x=-140;x<=140&&!built;x+=10){place({x,z});a.P.yaw=0;built=f.craft('shelter')}
assert(built,'an accessible clearing supports a shelter');assert.equal(f.snapshot.structures.length,1);
const shelter=f.snapshot.structures[0];assert(qa.blobs.boxes.some(b=>Math.abs((b.x0+b.x1)/2-shelter.x)<.01&&Math.abs(b.top-(a.H(shelter.x,shelter.z)+3.1))<.01),'roof participates in engine collision');
const resources=copy(f.snapshot.inventory);place({x:shelter.x,z:shelter.z});assert.equal(f.craft('shelter'),false);assert.deepEqual(f.snapshot.inventory,resources,'blocked build costs nothing');
// Beacon restoration requires recovery and proximity; restores a visible useful field.
place(a.frontier.snapshot.sites[3]);key('KeyE');assert(f.craft('restore'));assert.equal(f.snapshot.restored,8);assert.equal(f.craft('restore'),false);
assert.equal(f.snapshot.sheltered,true);assert(f.refill());place({x:150,z:140});assert.equal(f.refill(),false);
// Meaningful survival: drain, cold, slow movement, health loss; Peaceful freezes needs.
f.style('survival');place({x:150,z:140,y:45});a.P.hp=70;
for(let i=0;i<900;i++)f.update(.25);
assert(f.snapshot.needs.warmth<10);assert(a.P.hp<70);assert.equal(f.speed,.78);assert($('frontierNav').textContent.includes('CONDITION FALLING'));
assert(f.consume('water'));assert(f.consume('ration'));assert(f.consume('patch'));assert.equal(f.snapshot.inventory.patch,0);
place({x:shelter.x,z:shelter.z});const warm=f.snapshot.needs.warmth,hp=a.P.hp;for(let i=0;i<80;i++)f.update(.25);assert(f.snapshot.needs.warmth>warm);assert(a.P.hp>hp);assert(f.snapshot.sheltered);
const keep=copy(f.snapshot);f.style('peaceful');tick(15);assert.deepEqual(f.snapshot.needs,keep.needs);assert.deepEqual(f.snapshot.inventory,keep.inventory);assert.deepEqual(f.snapshot.structures,keep.structures);assert.equal(f.speed,1);f.style('survival');
// Pause really freezes game, including resources. Atlas buttons have usable pad navigation.
key('KeyM');assert.equal(a.state,'paused');const paused=copy(f.snapshot);tick(5);assert.deepEqual(f.snapshot,paused);assert(!$('frontierWorkshop').hidden);assert($('frontierCraftshelter').getClientRects().length);
$('frontierSave').focus();gp.buttons[0]={pressed:true,value:1};a.pollPad();gp.buttons[0]={pressed:false,value:0};a.pollPad();assert($('frontierSaveStatus').textContent.includes('saved'));
$('bResume').click();assert.equal(a.state,'play');
// Resource renewal is measured in active game time. Inventory caps are enforced independently.
place(f.snapshot.nodes[0]);for(let i=0;i<721;i++)f.update(.25);assert.equal(f.snapshot.cooldowns[0],0);assert(f.use());
// Moving a vehicle beside a renewed supply cannot steal ENTER/EXIT from any input path.
const jeep=a.vehicles.find(v=>v.kind==='jeep'),supply=f.snapshot.nodes[1];Object.assign(jeep,{x:supply.x+1,y:supply.y,z:supply.z,alive:true});place(supply);assert(f.near());key('KeyE');assert(a.P.veh===jeep,'USE enters the nearby Ranger before gathering');key('KeyE');assert(a.P.veh===null,'USE exits transport before gathering');
// Keep a flying seat and a non-camp position in the roundtrip.
a.inv[0].mag=3;key('Digit2');assert.equal(a.ci,1);const originalNodes=f.snapshot.nodes;const flyer=a.vehicles.find(v=>v.kind==='flyer');Object.assign(flyer,{x:20,z:15,y:38,yaw:.4,hp:300,alive:true});a.enterVeh(flyer);Object.assign(a.P,{x:20,z:15,y:38,yaw:.4,pitch:.08});
assert(f.save(true));invariant(stored());assert(f.valid(JSON.parse(localStorage.getItem(BACK))));
const expected=stored(),storage=Object.fromEntries(ui.storage);
const reload=spawnSync(process.execPath,[__filename,'--reload'],{encoding:'utf8',env:{...process.env,PF_STORAGE:JSON.stringify(storage)}});assert.equal(reload.status,0,reload.stdout+reload.stderr);process.stdout.write(reload.stdout);
// Restart/menu/mode switches resume the same world and remove all frontier geometry/collision.
a.pause();a.restartMatch();assert.equal(f.snapshot.riding,'flyer');assert.deepEqual(f.snapshot.structures,expected.structures);assert.deepEqual(f.snapshot.inventory,expected.inventory);assert.deepEqual(f.snapshot.equipment,expected.equipment);assert.deepEqual(f.snapshot.nodes,originalNodes);assert.deepEqual(f.snapshot.atlas,expected.atlas);
a.toMenu();assert(!f.active);assert.equal(qa.world.children.filter(o=>o.name==='Frontier supplies and shelters').length,0);assert(!qa.blobs.boxes.some(b=>Math.abs((b.x0+b.x1)/2-shelter.x)<.01&&Math.abs(b.top-(a.H(shelter.x,shelter.z)+3.1))<.01));
const worldSave=localStorage.getItem(KEY);a.opt.mode='br';a.opt.map='dropzone';a.openLoad('start');a.deploy();assert(a.STORM);assert(a.P.drop);tick(.1);a.toMenu();assert.equal(localStorage.getItem(KEY),worldSave);select();assert.equal(a.STORM,null);assert.equal(a.P.drop,null);assert.deepEqual(f.snapshot.structures,expected.structures);a.toMenu();
select();const beforePrivate=copy(f.snapshot);a.netEnter();assert(!f.active);assert(!a.frontier.active);assert.deepEqual(stored().structures,beforePrivate.structures);assert.deepEqual(stored().inventory,beforePrivate.inventory);a.netExit();assert.equal(a.state,'menu');
// Validation rejects malformed, oversized, hostile and unbounded data without executing it.
const good=copy(expected),bad=[null,{},[],{...good,version:1},{...good,world:'other'}, {...good,inventory:{...good.inventory,wood:-1}}, {...good,inventory:{...good.inventory,wood:100}}, {...good,needs:{food:NaN,water:100,warmth:100}}, {...good,player:{...good.player,x:1e8}}, {...good,player:{...good.player,pitch:Infinity}}, {...good,atlas:{...good.atlas,found:0,scanned:127}}, {...good,restored:127}, {...good,cooldowns:Array(29).fill(0)}, {...good,structures:Array(25).fill(good.structures[0])}, {...good,structures:[{id:0,kind:'script',x:0,z:0}]}, {...good,vehicles:[]}, {...good,riding:'tank'}, {...good,extra:'no'}];
for(const b of bad)assert.equal(f.valid(b),false,JSON.stringify(b));
for(const raw of ['{','null','[]','x'.repeat(32769),'{"__proto__":{"polluted":true}}'])assert.equal(f.decode(raw).kind,'invalid');assert.equal({}.polluted,undefined);
assert.equal(f.valid({...good,equipment:{...good.equipment,selected:9}}),false);assert.equal(f.valid({...good,equipment:{...good.equipment,items:[{...good.equipment.items[0],k:'__proto__'}]}}),false);assert.equal(f.decode('{"version":9999999999}').kind,'future');
const beforeLegacy=localStorage.getItem('pf-story');
// Both invalid slots start safely; full and per-item pack bounds prevent gathering/duplication.
localStorage.setItem(KEY,'{');localStorage.setItem(BACK,'null');select();assert(f.snapshot.notice.includes('invalid'));assert.equal(f.snapshot.structures.length,0);a.toMenu();
for(const inventory of [{wood:99,scrap:61,fiber:0,water:0,berries:0,ration:0,patch:0},{wood:99,scrap:0,fiber:0,water:0,berries:0,ration:0,patch:0}]){
 const limited={...copy(good),riding:null,inventory,cooldowns:Array(28).fill(0)};localStorage.setItem(KEY,JSON.stringify(limited));localStorage.setItem(BACK,JSON.stringify(limited));select();place(f.snapshot.nodes[0]);assert(f.use());assert.deepEqual(f.snapshot.inventory,inventory);assert.equal(f.snapshot.cooldowns[0],0);a.toMenu();
}
// Low needs affect actual engine movement and health; ordinary auto-heal cannot cancel them.
const hungry={...copy(good),riding:null,style:'survival',needs:{food:0,water:100,warmth:100},player:{...good.player,x:shelter.x,y:a.H(shelter.x,shelter.z)+.13,z:shelter.z,yaw:0,hp:50}};
localStorage.setItem(KEY,JSON.stringify(hungry));localStorage.setItem(BACK,JSON.stringify(hungry));select();place({x:shelter.x,z:shelter.z});a.P.yaw=0;let startZ=a.P.z;a.keys.KeyW=true;tick(.25);a.keys.KeyW=false;const slow=Math.abs(a.P.z-startZ);assert(slow>.8);assert(a.P.hp<50);
f.style('peaceful');place({x:shelter.x,z:shelter.z});a.P.yaw=0;startZ=a.P.z;a.keys.KeyW=true;tick(.25);a.keys.KeyW=false;const normal=Math.abs(a.P.z-startZ);assert(Math.abs(slow/normal-.78)<.01,'actual movement uses survival speed');a.toMenu();
for(const raw of ['{','null','x'.repeat(32769)]){localStorage.setItem(KEY,raw);localStorage.setItem(BACK,JSON.stringify(good));select();assert.deepEqual(f.snapshot.inventory,good.inventory);assert(f.snapshot.notice.includes('backup'));assert(f.save());assert(f.valid(stored()));a.toMenu()}
// Backup newer than primary wins, invalid backup never replaces a good generation.
localStorage.setItem(KEY,JSON.stringify({...good,seq:10}));localStorage.setItem(BACK,JSON.stringify({...good,seq:11}));select();assert.equal(f.snapshot.seq,11);a.toMenu();
localStorage.setItem(KEY,JSON.stringify(good));localStorage.setItem(BACK,'{');select();assert.deepEqual(f.snapshot.inventory,good.inventory);assert(f.save());assert(f.valid(JSON.parse(localStorage.getItem(BACK))));a.toMenu();
const future='{"version":3,"world":"keep newer data"}';localStorage.setItem(KEY,future);localStorage.setItem(BACK,JSON.stringify(good));select();assert(f.snapshot.locked);assert.equal(f.save(),false);a.toMenu();assert.equal(localStorage.getItem(KEY),future);assert(f.active);f.requestReset();assert(f.confirmReset());a.toMenu();
localStorage.setItem(KEY,future);localStorage.setItem(BACK,'null');select();assert(f.snapshot.locked);assert.equal(f.save(),false);a.toMenu();assert.equal(localStorage.getItem(KEY),future);assert(f.active);f.requestReset();assert(f.confirmReset());a.toMenu();
localStorage.setItem(KEY,JSON.stringify(good));localStorage.setItem(BACK,future);select();assert(f.snapshot.locked);a.toMenu();assert.equal(localStorage.getItem(BACK),future);assert(f.active);f.requestReset();assert(f.confirmReset());a.toMenu();
// Cancel retains the entire session; explicit discard exits without reset or either slot write.
// Also detect a newer slot introduced during play, rather than only at deployment.
for(const [primary,backup,late=false] of [[future,JSON.stringify(good)],[JSON.stringify(good),future],[future,'null'],['null',future],[future,future],[future,JSON.stringify(good),true],[JSON.stringify(good),future,true]]){
 localStorage.setItem(KEY,late?JSON.stringify(good):primary);localStorage.setItem(BACK,late?JSON.stringify(good):backup);select();tick(.25);
 if(late){localStorage.setItem(KEY,primary);localStorage.setItem(BACK,backup)}
 const original=window.confirm,write=localStorage.setItem;let agreed=false,prompts=0,writes=0;
 localStorage.setItem=(k,v)=>{if(k===KEY||k===BACK)writes++;write(k,v)};
 window.confirm=message=>{assert.match(message,/unsaved progress.*will be lost/i);assert.match(message,/both existing save slots.*untouched/i);assert.match(message,/cancel.*keep playing/i);prompts++;return agreed};
 try{
  place({x:123,z:117});a.pause();assert(f.snapshot.locked);
  assert.equal($('bQuit').textContent,'RETURN TO MENU / SESSION ONLY');assert($('frontierSave').disabled);
  const before=copy(f.snapshot),world=qa.world,player=a.P,collision=qa.blobs.boxes.slice();
  $('bRestart').click();assert.equal(prompts,0,'reload cannot silently discard a locked session');assert.deepEqual(f.snapshot,before);
  $('bQuit').click();assert(f.active);assert.equal(a.state,'paused');assert.deepEqual(f.snapshot,before);
  assert.equal(qa.world,world);assert.equal(a.P,player);assert.deepEqual(qa.blobs.boxes,collision);
  assert.equal($('ovPause').hidden,false);assert.equal($('ovStart').hidden,true);tick(1);assert.deepEqual(f.snapshot,before);
  assert.equal(localStorage.getItem(KEY),primary);assert.equal(localStorage.getItem(BACK),backup);
  $('bResume').click();assert.equal(a.state,'play');assert.deepEqual(f.snapshot,before);a.pause();
  agreed=true;$('bQuit').click();assert.equal(prompts,2);assert.equal(a.state,'menu');assert(!f.active);
  assert(!a.frontier.active);assert.equal($('ovPause').hidden,true);assert.equal($('ovStart').hidden,false);
  assert.equal(qa.world.children.filter(o=>o.name==='Frontier supplies and shelters').length,0);
  assert.equal(localStorage.getItem(KEY),primary);assert.equal(localStorage.getItem(BACK),backup);
  assert.equal(writes,0,'session-only exit never writes either slot, including cleanup');
  select();assert(f.snapshot.locked);assert.notEqual(a.P.x,123,'discarded session location is not resumed');a.pause();$('bQuit').click();
  a.opt.mode='rush';a.openLoad('start');a.deploy();assert.equal(a.MAPID,'prism');assert.equal(a.state,'play');a.toMenu();
  assert.equal(localStorage.getItem(KEY),primary);assert.equal(localStorage.getItem(BACK),backup);assert.equal(writes,0);
 }finally{window.confirm=original;localStorage.setItem=write}
}
// Storage failures do not interrupt play or falsely claim a successful write.
// Neither destructive pause-menu action may clear an unsaved expedition after a failed write.
const reloadBase={...copy(good),riding:null,inventory:{...good.inventory,wood:0},cooldowns:Array(28).fill(0)};
for(const action of ['reload','menu'])for(const blocked of ['both','primary','backup']){
 localStorage.setItem(KEY,JSON.stringify(reloadBase));localStorage.setItem(BACK,JSON.stringify(reloadBase));select();
 const reloadWriter=localStorage.setItem,oldPrimary=localStorage.getItem(KEY),oldBackup=localStorage.getItem(BACK),world=qa.world,player=a.P;
 const originalConfirm=window.confirm;let discardPrompts=0;window.confirm=()=>{discardPrompts++;return true};
 localStorage.setItem=(k,v)=>{if(k===KEY&&blocked!=='backup'||k===BACK&&blocked!=='primary')throw Error('reload quota');reloadWriter(k,v)};
 place(f.snapshot.nodes[0]);key('KeyE');assert.equal(f.snapshot.inventory.wood,4);place({x:123,z:117});a.pause();
 const unsaved=copy(f.snapshot),collision=qa.blobs.boxes.slice(),button=$(action==='reload'?'bRestart':'bQuit');assert.equal($('bRestart').textContent,'SAVE + RELOAD FRONTIER');assert.equal($('bQuit').textContent,'SAVE + RETURN TO MENU');
 button.click();assert.equal(a.state,'paused','failed save must keep '+action+' paused: '+blocked);assert.equal($('ovPause').hidden,false);assert.equal($('ovStart').hidden,true);
 assert(f.active);assert(a.frontier.active);assert.equal(qa.world,world);assert.equal(a.P,player);assert.deepEqual(qa.blobs.boxes,collision);assert.deepEqual(f.snapshot,unsaved,'failed '+action+' retains the entire session');
 assert($('frontierSaveStatus').textContent.includes('unavailable'));assert.equal(localStorage.getItem(KEY),oldPrimary);assert.equal(localStorage.getItem(BACK),oldBackup);
 tick(1);assert.deepEqual(f.snapshot,unsaved,'failed '+action+' remains paused');$('bResume').click();assert.equal(a.state,'play');assert.deepEqual(f.snapshot,unsaved);
 localStorage.setItem=reloadWriter;a.pause();const retry=copy(f.snapshot);button.click();
 if(action==='menu'){
  assert.equal(a.state,'menu');assert(!f.active);assert(!a.frontier.active);assert.equal(qa.world.children.filter(o=>o.name==='Frontier supplies and shelters').length,0);
  const recovered=spawnSync(process.execPath,[__filename,'--reload'],{encoding:'utf8',env:{...process.env,PF_STORAGE:JSON.stringify(Object.fromEntries(ui.storage))}});assert.equal(recovered.status,0,recovered.stdout+recovered.stderr);
  select();
 }
 assert.equal(a.state,'play');
 for(const k of ['style','inventory','equipment','needs','atlas','structures','restored','cooldowns','elapsed','crafted','recoveries','riding','player','vehicles'])assert.deepEqual(f.snapshot[k],retry[k],k+' survives '+action+' retry');
 assert.equal(f.snapshot.inventory.wood,4);assert.equal(a.P.x,123);assert.equal(a.P.z,117);a.toMenu();
 assert.equal(discardPrompts,0,'retryable storage failures must never offer session discard');window.confirm=originalConfirm;
}
// Validation failures retain the session too, even if a discard prompt would be accepted.
localStorage.setItem(KEY,JSON.stringify(good));localStorage.setItem(BACK,JSON.stringify(good));select();place({x:1000,z:117});a.pause();
{
 const originalConfirm=window.confirm,primary=localStorage.getItem(KEY),backup=localStorage.getItem(BACK),before=copy(f.snapshot);let prompts=0;
 window.confirm=()=>{prompts++;return true};
 try{for(const id of ['bRestart','bQuit']){$(id).click();assert.equal(a.state,'paused');assert.deepEqual(f.snapshot,before)}assert.equal(prompts,0);assert.equal(localStorage.getItem(KEY),primary);assert.equal(localStorage.getItem(BACK),backup)}finally{window.confirm=originalConfirm}
}
place({x:123,z:117});a.toMenu();assert.equal(a.state,'menu');
localStorage.setItem(KEY,JSON.stringify(good));localStorage.setItem(BACK,JSON.stringify(good));select();const writer=localStorage.setItem,prior=localStorage.getItem(KEY);localStorage.setItem=(k,v)=>{if(k===KEY||k===BACK)throw Error('quota');writer(k,v)};
assert.equal(f.save(true),false);assert.equal(localStorage.getItem(KEY),prior);assert(f.snapshot.notice.includes('unavailable'));assert.equal(a.state,'play');localStorage.setItem=writer;
let writes=0;localStorage.setItem=(k,v)=>{if(k===KEY||k===BACK){writes++;throw Error('quota')}writer(k,v)};for(let i=0;i<200;i++)f.update(.05);assert(writes<=2,'failed autosaves are throttled');localStorage.setItem=writer;
// A failed primary write leaves a recoverable previous generation in the backup.
localStorage.setItem=(k,v)=>{if(k===KEY)throw Error('primary blocked');writer(k,v)};assert.equal(f.save(),false);assert(f.valid(JSON.parse(localStorage.getItem(BACK))));localStorage.setItem=writer;
// Emergency recovery keeps everything except survival condition; no kill/death or XP reward.
place({x:150,z:140,y:45});a.P.hp=.01;for(let i=0;i<1000&&!f.snapshot.recoveries;i++)f.update(.25);assert(f.snapshot.recoveries>0);assert.equal(a.P.deaths,0);assert.equal(a.P.kills,0);assert.equal(a.profile.profile.xp,0);
// Reset is explicitly armed, cancellable and isolated. Both generations are replaced.
a.pause();const packed=copy(f.snapshot.inventory),priorReset=localStorage.getItem(KEY);assert.equal(f.confirmReset(),false);$('frontierResetLive').click();assert(!$('frontierResetConfirm').hidden);assert.equal(ui.document.activeElement,$('frontierResetNo'));assert.equal(localStorage.getItem(KEY),priorReset);$('frontierResetNo').click();assert.deepEqual(f.snapshot.inventory,packed);assert.equal(f.confirmReset(),false);
$('frontierResetLive').click();$('frontierResetYes').click();assert.equal(f.snapshot.style,'peaceful');assert.equal(f.snapshot.structures.length,0);assert.equal(f.snapshot.restored,0);assert.equal(f.snapshot.atlas.found,0);assert.equal(f.snapshot.atlas.scanned,0);assert(Object.values(f.snapshot.inventory).every(n=>n===0));assert.deepEqual(stored(),JSON.parse(localStorage.getItem(BACK)));assert.equal(localStorage.getItem('pf-story'),beforeLegacy);assert.equal(localStorage.getItem('pf-mis'),'{"m1":1}');assert.equal(localStorage.getItem('pf-sens'),'7');
a.toMenu();select();assert.equal(f.snapshot.structures.length,0);assert.equal(f.snapshot.atlas.scanned,0);a.toMenu();
// If reset writes primary but cannot write backup, the old world cannot win by generation.
localStorage.setItem(KEY,JSON.stringify({...good,seq:500}));localStorage.setItem(BACK,JSON.stringify({...good,seq:501}));select();a.pause();f.requestReset();localStorage.setItem=(k,v)=>{if(k===BACK)throw Error('backup blocked');writer(k,v)};assert.equal(f.confirmReset(),false);assert(stored().seq>501);assert.equal(stored().structures.length,0);localStorage.setItem=writer;a.toMenu();select();assert.equal(f.snapshot.structures.length,0);assert.equal(f.snapshot.atlas.scanned,0);a.toMenu();
// Reset from menu also requires confirmation and yields a valid fresh world.
$('frontierReset').click();$('frontierResetNo').click();assert.equal(a.state,'menu');$('frontierReset').click();$('frontierResetYes').click();assert.equal(a.state,'paused');invariant(stored());a.toMenu();
// Exact public Chrome smoke contract, static offline assets and release labels.
a.opt.mode='rush';a.openLoad('start');a.deploy();assert.equal(a.MAPID,'prism');assert.equal(a.state,'play');assert(a.RUSH);a.toMenu();assert.equal(a.state,'menu');
assert(src('index.html').includes('Planetfall v35 | Private Beta'));assert.equal(JSON.parse(src('manifest.json')).name,'Planetfall v35 Private Beta');assert(src('sw.js').includes('pf-v35-private-beta-3'));
for(const file of ['js/v34.js','js/v34.css'])assert(src('sw.js').includes(file));assert(!/https?:\/\//.test(src('js/v34.js')));new vm.Script(src('js/v34.js'));assert.equal(__errs.length,0);
console.log('PASS v34: legacy migration; peaceful freeze; 28 spatial resources and keyboard/Xbox/touch gathering; cooldowns; inventory and recipes; collidable shelter + recovery; beacon restoration/refill; survival cold/drain/slowdown/health/recovery; pause/pad UI; exact save roundtrip; failed Save + Reload/Return keeps paused session with primary/backup/both blocked, Resume + retry + fresh-process menu recovery; restart + BR/Rush cleanup; bounds/schema/corruption/future/backup/quota handling; two-step cancel/confirm reset isolation; Low quality/static smoke contract. Mocked DOM/WebGL; no browser.');
