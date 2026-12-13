// Run: node tests/v29.cjs. Real local geometry and simulation; WebGL/DOM are mocked.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const baseline=process.argv.includes('--baseline');
if(baseline)process.env.PF_VISUAL_QUERY='?visual=v28';
const {api,qa,src,noop}=require('./harness.cjs');
const ids=['mesa','city','frost','jungle','acres','gorge','docks','neon','ironworks','outpost','relic','tidal','dropzone','court','prism'];
const hash=v=>crypto.createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex').slice(0,20);
const num=n=>Math.round(n*1e7)/1e7;
let checkedShards=0,checkedSeams=0,exteriorRays=0;
function surfaceRegressions(id,root){
 const v=(g,i)=>new THREE.Vector3().fromBufferAttribute(g.attributes.position,i);
 for(const m of root.children){
  const g=m.geometry;
  for(const {start,count} of g.userData.shards){
   const vertices=new Set(),edges=new Map();let volume=0;
   for(let j=start;j<start+count;j+=3){
    const points=[0,1,2].map(k=>v(g,g.index.getX(j+k))),keys=points.map(p=>p.toArray().map(num).join(','));
    assert(new Set(keys).size===3,id+' nondegenerate shard triangle');
    assert(points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).length()>1e-6);
    volume+=points[0].dot(points[1].clone().cross(points[2]))/6;
    keys.forEach(k=>vertices.add(k));
    for(let k=0;k<3;k++){
     const a=keys[k],b=keys[(k+1)%3],key=[a,b].sort().join('|'),e=edges.get(key)||{count:0,winding:0};
     e.count++;e.winding+=a<b?1:-1;edges.set(key,e)
    }
   }
   assert.equal(count/3,10,id+' pentagonal bipyramid face budget');
   for(const e of edges.values()){
    assert.equal(e.count,2,id+' shard closed manifold edges');
    assert.equal(e.winding,0,id+' shard consistent outward winding')
   }
   assert.equal(vertices.size-edges.size+count/3,2,id+' shard sphere topology');
   assert(volume>0,id+' shard positive outward volume');checkedShards++
  }
  for(const start of g.userData.seams){
   const corners=[0,1,2,3].map(k=>v(g,start+k));
   const n=corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).normalize();
   const u=corners[1].clone().sub(corners[0]).normalize(),w=n.clone().cross(u);
   const directions=[n,...[u,w].flatMap(t=>[-1,1].map(s=>n.clone().multiplyScalar(.8).addScaledVector(t,s*.6)))];
   // Sample exterior views of every corner against actual rock/building meshes.
   // This catches detail hidden inside a rotated source rock or overlapping cover.
   for(const p of corners){
    assert(p.y>qa.H(p.x,p.z)+.07,id+' seam above terrain');let visible=0;
    const support=new THREE.Raycaster(p.clone().addScaledVector(n,.05),n.clone().negate(),0,.08).intersectObjects(qa.blobs.solids,false)[0];
    assert(support&&support.object.geometry.type==='DodecahedronGeometry',id+' outward seam attached to a rock facet');
    assert(Math.abs(support.distance-.068)<.0001,id+' seam offset follows the source surface');
    for(const d of directions){
     const ray=new THREE.Raycaster(p.clone().addScaledVector(d,8),d.clone().negate(),0,7.998);
     if(!ray.intersectObjects(qa.blobs.solids,false).length)visible++;
     exteriorRays++
    }
    assert(visible>0,id+' mineral corner must be visible from an exterior view at '+p.toArray())
   }
   checkedSeams++
  }
 }
}
function seed(n){Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function start(id,q='low'){
 api.toMenu();seed(2901);api.opt.q=q;api.opt.size=4;
 api.opt.mode=id==='prism'?'rush':id==='court'?'ball':'slayer';api.opt.map=id;
 api.buildMap(id);api.openLoad('start');api.deploy();api.cineEnd();
 assert.equal(api.state,'play');assert.equal(api.MAPID,id)
}
function art(){return qa.world.children.find(o=>o.name==='V29 / '+api.MAPID)}
function draws(root){let n=0;function visit(o){if(!o.visible)return;if(o.isMesh||o.isLineSegments||o.isPoints)n++;o.children.forEach(visit)}visit(root);return n}
function signature(){
 return hash({boxes:qa.blobs.boxes.map(b=>[b.x0,b.x1,b.z0,b.z1,b.y0,b.top]),circles:qa.blobs.circles,
  ramps:api.ramps2().map(r=>[r.x0,r.x1,r.z0,r.z1,r.y0,r.h,r.ax,r.sgn]),
  solids:qa.blobs.solids.map(m=>[m.position.toArray(),m.scale.toArray(),m.rotation.toArray(),Array.from(m.geometry.attributes.position.array)])})
}
function survey(){
 const result={};
 for(const id of ids){
  start(id);const colliders=signature();
  const u={x:0,y:12,z:0,vy:3,isPlayer:false,onGround:false};const trajectory=[];
  for(let n=0;n<100;n++){qa.physics(u,.4,-.3,5,1/60);trajectory.push([u.x,u.y,u.z,u.vy,u.onGround])}
  // Both keyboard and Xbox stick movement pass through the unmodified input path.
  api.keys.KeyW=true;api.pad.lx=.25;
  for(let n=0;n<25;n++)api.update(1/60);
  api.keys.KeyW=false;api.pad.lx=0;
  result[id]={colliders,physics:hash(trajectory),play:hash({units:api.units.map(u=>[u.x,u.y,u.z,u.hp,u.sh,u.face,u.alive,u.w]),
   score:api.score,aim:qa.camera.rotation.toArray().map(v=>typeof v==='number'?num(v):v),camera:qa.camera.position.toArray().map(num),
   rush:api.RUSH?['m','a'].map(t=>[api.RUSH.cores[t].hp,api.RUSH.relays[t].map(o=>o.hp)]):null}),rushDraws:api.RUSH?draws(api.RUSH.root):0};
 }
 api.toMenu();return result
}
const surveyResult=survey();
if(baseline){console.log(JSON.stringify(surveyResult));process.exit(0)}
assert(PF29.enabled);assert.deepEqual(Object.keys(PF29.styles).sort(),ids.slice().sort());
const child=require('child_process').spawnSync(process.execPath,[__filename,'--baseline'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:2e6});
assert.equal(child.status,0,child.stderr);assert.deepEqual(surveyResult,JSON.parse(child.stdout),'v28/v29 collision, physics, units, score and camera must agree on all 15 maps');
const geometry={};let maxTriangles=0;
for(const id of ids){
 start(id);const root=art();assert(root,id+' art missing');assert.equal(root.children.length,2);
 surfaceRegressions(id,root);
 assert(root.userData.theme.length>5);let triangles=0;
 const arrays=[];
 for(const m of root.children){
  assert(m.isMesh);assert(!qa.blobs.solids.includes(m));assert(!qa.hitMeshes.includes(m));
  const hits=[];m.raycast(new THREE.Raycaster(),hits);assert.equal(hits.length,0);
  const g=m.geometry;g.computeBoundingBox();g.computeBoundingSphere();
  for(const attr of Object.values(g.attributes))for(const n of attr.array)assert(Number.isFinite(n),id+' finite geometry');
  for(const n of g.index.array)assert(n<g.attributes.position.count);
  triangles+=g.index.count/3;
  arrays.push([...g.attributes.position.array],[...g.attributes.color.array],[...g.index.array]);
 }
 assert(triangles>=250&&triangles<=8000,id+' bounded detail budget: '+triangles);maxTriangles=Math.max(maxTriangles,triangles);
 geometry[id]={triangles,hash:hash(arrays)};
 // Rebuilding at High gives identical surfaces, and disposes the old GPU resources.
 let disposedG=0,disposedM=0;
 root.children.forEach(m=>{m.geometry.addEventListener('dispose',()=>disposedG++);m.material.addEventListener('dispose',()=>disposedM++)});
 start(id,'high');assert.equal(root.parent,null);assert.equal(disposedG,2);assert.equal(disposedM,2);
 assert.equal(hash(art().children.flatMap(m=>[[...m.geometry.attributes.position.array],[...m.geometry.attributes.color.array],[...m.geometry.index.array]])),geometry[id].hash);
}
const fixture=path.join(__dirname,'v29-geometry.json');
if(process.argv.includes('--record'))fs.writeFileSync(fixture,JSON.stringify(geometry,null,2)+'\n');
assert.deepEqual(geometry,JSON.parse(fs.readFileSync(fixture,'utf8')),'reviewed map geometry snapshots');
// Building the art layer itself consumes no game randomness and cannot mutate colliders.
{
 const world=new THREE.Group(),boxes=[{x0:1,x1:5,z0:7,z1:10,y0:0,top:3}],before=JSON.stringify(boxes),random=Math.random;
 PF29.clear();Math.random=()=>{throw Error('visual RNG leaked')};
 try{PF29.add('city',api.MAPS.city,world,()=>0,boxes,[],{rockG:null})}finally{Math.random=random}
 assert.equal(JSON.stringify(boxes),before);PF29.clear();assert.equal(world.children.length,0)
 const randomAfter=Math.random;assert.throws(()=>PF29.art(()=>{throw Error('art failure')}),/art failure/);assert.equal(Math.random,randomAfter)
}
// Core Rush labels, mineral shader wiring, target shape, pressure and destruction.
start('prism');const r=api.RUSH,p=api.P;api.units.forEach(u=>{if(u!==p)u.alive=false});
const relay=r.relays.a[0],core=r.cores.a;
for(const o of [...r.relays.m,...r.relays.a,r.cores.m,core]){
 assert(o.visual29);assert.equal(o.visual29.edges.visible,false);assert.equal(o.hpRing.visible,false);
 assert.equal(o.band.scale.x,o.r);assert.equal(o.band.scale.z,o.r);
 const legacy=new THREE.OctahedronGeometry(1);
 assert.deepEqual([...o.column.geometry.attributes.position.array],[...legacy.attributes.position.array]);legacy.dispose();
 const sh={uniforms:{},vertexShader:THREE.ShaderLib.phong.vertexShader,fragmentShader:THREE.ShaderLib.phong.fragmentShader};
 o.column.material.onBeforeCompile(sh);
 for(const k of ['uSunDir','uSunCol','uFogH','pfRushClock','pfRushState','pfRushHp'])assert(sh.uniforms[k],'shader uniform '+k);
 assert(sh.vertexShader.includes('rushLocal=position;'));assert(sh.fragmentShader.includes('totalEmissiveRadiance+=diffuseColor.rgb'));
 const col=o.column.geometry.attributes.color.array;assert(new Set(col).size>4,'mineral face contrast');
}
assert.equal(core.visual29.state,'shielded');assert(core.shield.visible);
p.x=relay.x;p.z=relay.z;p.y=0;r.update(.05);assert.equal(relay.visual29.state,'hold');
const guard=api.units.find(u=>u.team==='a');Object.assign(guard,{alive:true,x:relay.x,y:0,z:relay.z});
r.update(.05);assert.equal(relay.visual29.state,'contested');guard.alive=false;
r.charge(relay,100,p);r.update(.05);assert.equal(relay.visual29.state,'overloading');
assert(relay.visual29.uniforms.pfRushState.value>0);assert(relay.visual29.uniforms.pfRushHp.value<1);
const uv=relay.visual29.labelGeo.attributes.uv;assert([...uv.array].every(n=>n>=0&&n<=1));
for(let n=0;n<500&&relay.hp;n++){r.drones.forEach(d=>d.alive=false);r.update(.05)}
assert.equal(relay.hp,0);assert.equal(relay.live.visible,false);assert.equal(relay.visual29.state,'down');
assert.equal(core.visual29.state,'open');assert.equal(core.shield.visible,false);
api.opt.q='high';r.update(.05);assert(core.visual29.edges.visible);assert(core.hpRing.visible);
let disposals=0;const tex=core.visual29.label.material.map;tex.addEventListener('dispose',()=>disposals++);
api.toMenu();assert.equal(r.root.parent,null);assert.equal(disposals,1);assert(!qa.hitMeshes.some(m=>m.userData.u?.crystal||m.userData.u?.drone));
// Render-only locomotion: smooth starts/stops, reverse, strafe, jump/fall/land and respawn.
{
 const u={x:0,z:0,sx:0,sz:0,face:0,vy:0,onGround:true,alive:true},dt=1/60;
 const s=PF29.motion(u,dt);assert.equal(s.weight,0);u.sz=6;
 PF29.motion(u,dt);assert(s.weight>0&&s.weight<.3);
 for(let n=0;n<45;n++)PF29.motion(u,dt);assert(s.weight>.99);const phase=s.phase;
 u.sz=-6;for(let n=0;n<45;n++)PF29.motion(u,dt);assert(s.forward<-.98);assert(s.phase>phase);
 u.sz=0;u.sx=6;for(let n=0;n<45;n++)PF29.motion(u,dt);assert(s.side>.98);
 u.onGround=false;u.vy=-10;for(let n=0;n<20;n++)PF29.motion(u,dt);assert(s.air>.98);assert(s.weight<.02);
 u.onGround=true;PF29.motion(u,dt);assert(s.land>0);u.sx=0;
 for(let n=0;n<90;n++)PF29.motion(u,dt);assert(s.weight<1e-6);assert(s.land<1e-6);
 const before=JSON.stringify(u);PF29.motion(u,dt);assert.equal(JSON.stringify(u),before);
 PF29.reset(u);assert.equal(PF29.motion(u,dt).weight,0);
 start('neon');const bot=api.units.find(u=>u.frontier);assert(bot);
 bot.x=api.P.x+2;bot.z=api.P.z;bot.sx=5;bot.sz=2;
 const hitPose=[bot.legL.rotation.x,bot.legR.rotation.x,bot.face,bot.x,bot.y,bot.z];
 for(let n=0;n<40;n++)qa.glbPose(bot,dt);
 assert.deepEqual([bot.legL.rotation.x,bot.legR.rotation.x,bot.face,bot.x,bot.y,bot.z],hitPose,'art must not move target meshes or physics');
 assert(Math.abs(bot.frontier.chest.rotation.z)>0);
 bot.x=api.P.x+100;qa.glbPose(bot,dt);assert(bot.frontier.farMode);bot.x=api.P.x+2;qa.glbPose(bot,dt);assert(!bot.frontier.farMode);
 const rig=qa.handRig,vm=qa.vm;Object.assign(api.P,{zoom:true,sx:5,sz:0,onGround:true});
 vm.position.set(0,-.09,-.3);vm.rotation.set(0,0,0);const ads=vm.matrix.clone();vm.updateMatrix();ads.copy(vm.matrix);
 PF29.hands(rig,vm,dt,1,api.P,0,0);vm.updateMatrix();assert.deepEqual(vm.matrix.elements,ads.elements,'ADS weapon alignment stays fixed');
}
// Real hero clip names plus hysteresis and airborne/landing presentation.
{
 const names=JSON.parse(src('models/hero/anims.json')).animations.map(a=>a.name),acts={};
 for(const name of names)acts[name]={enabled:true,reset(){return this},setLoop:noop,setEffectiveWeight:noop,play:noop,crossFadeTo:noop};
 const H={root:new THREE.Group(),acts,curName:'',lock:0,land:0,mixer:{update:noop},bones:{}};
 const u={hero:H,onGround:true,vy:0,sx:6,sz:0};
 for(let n=0;n<30;n++)qa.heroAnim(u,1/60);assert.equal(H.curName,'Sprint_Loop');
 u.sx=4.1;for(let n=0;n<60;n++)qa.heroAnim(u,1/60);assert.equal(H.curName,'Sprint_Loop');
 u.onGround=false;u.vy=-9;qa.heroAnim(u,1/60);assert.equal(H.curName,'Jump_Loop');
 u.onGround=true;qa.heroAnim(u,1/60);assert.equal(H.curName,'NinjaJump_Land');
 u.sx=0;for(let n=0;n<90;n++)qa.heroAnim(u,1/60);assert.equal(H.curName,'Idle_Loop');
}
api.toMenu();assert.equal(__errs.length,0);
assert(src('index.html').includes('Planetfall v35 | Private Beta'));assert(src('sw.js').includes('pf-v35-private-beta-3'));
for(const match of src('index.html').matchAll(/<script src="([^"]+)"/g))assert(fs.existsSync(path.resolve(__dirname,'..',match[1])));
assert(/['"]js\/v29\.js['"]/.test(src('sw.js')));
// Install and offline navigation against a local in-memory SW host. No server/network.
async function offlineShell(){
 const handlers={},saved=new Map();let currentCache='';
 const origin='http://127.0.0.1',scope=origin+'/planetfall/';
 const cache={async addAll(requests){for(const request of requests){
  const rel=new URL(request.url).pathname.slice('/planetfall/'.length)||'index.html';
  assert(!rel.startsWith('/')&&!rel.includes('..'));assert(fs.existsSync(path.resolve(__dirname,'..',rel)),'cached asset '+rel);
  saved.set(rel,{offline:rel})
 }},async match(request){const rel=typeof request==='string'?request:new URL(request.url).pathname.slice('/planetfall/'.length);return saved.get(rel)},put:noop};
 const env={self:{location:{origin},registration:{scope},clients:{claim:()=>Promise.resolve()},skipWaiting:()=>Promise.resolve(),addEventListener:(k,f)=>handlers[k]=f},
  caches:{open:async name=>{currentCache=name;return cache}},URL,Request:class{constructor(url){this.url=new URL(url,scope).href}},Response,
  fetch:async()=>{throw Error('offline')}};
 require('vm').runInNewContext(src('sw.js'),env);
 let pending;handlers.install({waitUntil:p=>pending=p});await pending;
 assert.equal(currentCache,'pf-v35-private-beta-3');assert(saved.has('js/v29.js'));assert(saved.has('js/core-rush.js'));assert(saved.has('vendor/three.min.js'));
 handlers.fetch({request:{url:scope+'index.html?offline=1',method:'GET',mode:'navigate'},waitUntil:noop,respondWith:p=>pending=p});
 assert.deepEqual(await pending,{offline:'index.html'});
 assert(checkedShards>=132);assert(checkedSeams>=100);
 console.log(`Pass: v29 geometry snapshots for 15 environments; ${checkedShards} closed, outward manifold shards; ${checkedSeams} exposed mineral ribbons (${exteriorRays} exterior rays); 2 added draws/map, max ${maxTriangles} triangles; v28-equivalent collisions, physics, simulation and camera; Rush visual states/shader/cleanup; locomotion, ADS and hero transitions; offline cache install/navigation.`)
}
offlineShell().catch(error=>{console.error(error);process.exitCode=1});
