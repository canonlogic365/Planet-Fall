// Real game rules with rendering stubbed. Run: node tests/core-rush.cjs
const assert=require('node:assert/strict');
const {api,qa}=require('./harness.cjs');
let seed=87;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function start(size){
 api.opt.size=size;api.opt.mode='rush';api.openLoad('start');api.deploy();
 assert.equal(api.state,'play');assert.equal(api.MAPID,'prism');
 assert.equal(api.units.length,size*2);
 const r=api.RUSH;
 assert.equal(r.drones.filter(d=>d.alive).length,12);
 for(const team of ['m','a']){
  assert.equal(new Set(api.units.filter(u=>!u.isPlayer&&u.team===team).map(u=>u.lane)).size,3)
 }
 return r
}
for(let size of [4,6,8]){
 const r=start(size);
 api.update(.05);qa.draw(.05);
 api.buildPiece('wall');assert.equal(api.built.length,0);
 assert(api.ships.every(s=>!s.alive));
 assert(api.vehicles.every(v=>!v.alive));
 const d=r.drones.find(v=>v.team==='a'&&v.alive);
 assert(api.dmgU(d,100));assert(!d.alive);
 const first=r.wave;
 for(let n=0;n<325;n++)api.update(.05);
 assert.equal(r.wave,first+1);
 api.toMenu();assert.equal(api.RUSH,null);assert.equal(r.root.parent,null)
}
for(const i of [0,1,2]){
 const r=start(6),p=api.P;
 api.units.forEach(b=>{if(b!==p)b.alive=false});
 const relay=r.relays.a[i],core=r.cores.a;
 function occupy(o){p.x=o.x;p.z=o.z;p.y=0}
 function tick(seconds){
  for(let n=0;n<seconds*20;n++){
   r.drones.forEach(d=>{d.alive=false});
   if(r.update(.05))return
  }
 }
 occupy(core);api.dmgU(core,500);tick(5);assert.equal(core.hp,100);
 occupy(relay);api.dmgU(relay,90);assert(relay.charge>0);tick(20);
 assert.equal(relay.hp,0);assert(r.exposed('a'));assert.equal(core.shield.visible,false);
 assert.equal(r.relays.a.filter(o=>o.hp===100).length,2);
 occupy(core);tick(32);assert.equal(r.outcome().winner,'m');
 api.update(.05);assert.equal(api.state,'end');assert.equal(document.getElementById('endT').textContent,'VICTORY');
 api.toMenu()
}
{
 const r=start(4);assert.equal(r.outcome().winner,null);r.relays.m[0].hp=89;
 assert.equal(r.outcome().winner,'a');api.timeLeft=.01;api.update(.05);
 assert.equal(document.getElementById('endT').textContent,'DEFEAT');api.toMenu()
}
for(const mode of ['slayer','infection','gungame','kc','fiesta','ball','br','m1','m2','m3','s1','s2','s3','s4','s5']){
 api.opt.mode=mode;api.opt.map='neon';api.openLoad('start');api.deploy();api.cineEnd();
 assert.equal(api.RUSH,null);assert.notEqual(api.MAPID,'prism');assert.equal(api.state,'play');
 for(let i=0;i<12;i++)api.update(1/30);
 api.toMenu()
}
assert.equal(__errs.length,0);
console.log('Pass: 3 team sizes, drone waves, 3 protected lanes, victory, timeout and 15 legacy modes.');
