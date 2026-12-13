// Real loopback server + two separate Node processes running the actual game client.
'use strict';
const assert=require('node:assert/strict'),{fork}=require('node:child_process'),timers=require('node:timers/promises'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {createServer}=require('../server.cjs'),rules=require('../js/net-rules.js');
const clients=[];let base,app;
function client(){
 const child=fork(path.join(__dirname,'v32-client.cjs'),[],{env:{...process.env,PF_SERVER:base},silent:true});
 const c={child,messages:[],stderr:'',send:message=>child.send(message)};clients.push(c);
 child.stderr.on('data',b=>c.stderr+=b);child.on('message',m=>c.messages.push(m));return c;
}
async function wait(c,predicate,label,timeout=15000){
 const until=Date.now()+timeout;while(Date.now()<until){const error=c.messages.find(m=>m.type==='error');if(error)throw Error(error.error);const found=[...c.messages].reverse().find(predicate);if(found)return found;if(c.child.exitCode!==null)throw Error('Client exited '+c.child.exitCode+' '+c.stderr);await timers.setTimeout(25)}throw Error('Timed out: '+label+' '+c.stderr+' '+JSON.stringify(c.messages.slice(-2)));
}
const snap=(c,p,label,timeout)=>wait(c,m=>m.type==='snapshot'&&m.snapshot&&p(m.snapshot,m),label,timeout);
async function api(action,data,key,extra={}){const r=await fetch(base+'/api/'+action,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...(key?{'X-PF-Session':key}:{}),...extra},body:typeof data==='string'?data:JSON.stringify(data)});return {status:r.status,body:await r.json()}}
function observe(key){
 const list=[];let response;const req=http.get(base+'/api/events?session='+key,{headers:{Origin:base}},res=>{response=res;let buffer='';res.setEncoding('utf8');res.on('data',b=>{buffer+=b;let n;while((n=buffer.indexOf('\n\n'))>=0){const part=buffer.slice(0,n);buffer=buffer.slice(n+2);if(part.startsWith('data: '))list.push(JSON.parse(part.slice(6)))}})});req.on('error',()=>{});
 return {list,close(){req.destroy();response?.destroy()},async wait(p){const until=Date.now()+3000;while(Date.now()<until){const s=[...list].reverse().find(p);if(s)return s;await timers.setTimeout(10)}throw Error('Observer timeout')}};
}
async function sameTick(a,b,p,label){
 const until=Date.now()+15000;
 while(Date.now()<until){
  for(const c of [a,b]){const err=c.messages.find(m=>m.type==='error');if(err)throw Error(err.error)}
  const peers=new Map(b.messages.filter(m=>m.type==='snapshot'&&m.snapshot).map(m=>[JSON.stringify(m.snapshot),m]));
  for(const x of [...a.messages].reverse())if(x.type==='snapshot'&&x.snapshot&&p(x.snapshot)){
   const y=peers.get(JSON.stringify(x.snapshot));if(!y)continue;assert.deepEqual(y.snapshot,x.snapshot);
   if(x.snapshot.phase!=='lobby')for(const m of [x,y])for(const player of m.snapshot.players){const actor=m.players.find(u=>u.name===player.name);assert(actor);for(const k of ['x','y','z','hp','kills','deaths','team'])assert.equal(actor[k],player[k],label+' actor '+k)}
   return x.snapshot;
  }
  await timers.setTimeout(25);
 }
 throw Error('No shared same-tick state: '+label);
}
(async()=>{
 const root=path.join(__dirname,'..');let parsed=0;
 for(const dir of ['js','tests'])for(const name of fs.readdirSync(path.join(root,dir)))if(/\.(js|cjs)$/.test(name)){new vm.Script(fs.readFileSync(path.join(root,dir,name),'utf8'),{filename:dir+'/'+name});parsed++}
 for(const name of ['server.cjs','sw.js']){new vm.Script(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});parsed++}
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)){new vm.Script(match[1]);parsed++}assert.equal(JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).name,'Planetfall v35 Private Beta');
 console.log('PASS v32: '+parsed+' local JS/inline scripts parse; v35 private beta manifest.');
 try{
  app=createServer({duration:30,target:2});const address=await app.listen(0);assert.equal(address.address,'127.0.0.1');base='http://127.0.0.1:'+address.port;
  assert.equal((await fetch(base+'/')).status,200);assert.equal((await fetch(base+'/js/v32.js')).status,200);assert.equal((await fetch(base+'/server.cjs')).status,404);assert.equal((await fetch(base+'/%2e%2e/server.cjs')).status,404);
  assert.equal((await api('create',{name:'bad<script>'})).status,400);assert.equal((await api('create',{name:'Valid'},{},{Origin:'http://example.invalid'})).status,403);
  assert.equal((await api('create','{')).status,400);assert.equal((await api('create',{name:'A',extra:1})).status,400);assert.equal((await api('create','x'.repeat(2050))).status,413);assert.equal((await api('join',{name:'A',code:'00000000'})).status,404);
  const a=client(),b=client();await Promise.all([wait(a,m=>m.type==='boot','A boot',60000),wait(b,m=>m.type==='boot','B boot',60000)]);
  a.send({action:'create',name:'Alpha'});const lobby=await snap(a,s=>s.phase==='lobby'&&s.players.length===1,'create');const code=lobby.snapshot.code;
  assert.match(code,/^[A-F0-9]{8}$/);b.send({action:'join',name:'Bravo',code});await sameTick(a,b,s=>s.phase==='lobby'&&s.players.length===2,'joined');
  const full=await api('join',{name:'Third',code});assert.equal(full.status,409);
  b.send({action:'start'});await timers.setTimeout(150);assert(!b.messages.some(m=>m.snapshot?.phase==='play'));
  a.send({action:'ready'});b.send({action:'ready'});await sameTick(a,b,s=>s.players.every(p=>p.ready),'both ready');a.send({action:'start'});
  let s=await sameTick(a,b,s=>s.phase==='play','start');assert.deepEqual(s.score,{m:0,a:0});assert.equal(s.map,'prism');assert.equal(s.mode,'slayer');assert.equal(s.players[0].team,'m');assert.equal(s.players[1].team,'a');
  for(const c of [a,b]){const m=await snap(c,s=>s.phase==='play','rendered');assert.equal(m.state,'play');assert.equal(m.map,'prism');assert.equal(m.players.length,2);assert(m.players.every(p=>p.hp===100));assert.deepEqual(m.errors,[])}
  a.send({action:'probe'});await wait(a,m=>m.type==='probe','offline simulation guarded');
  // Movement from both clients is authoritative and observed identically by the peer.
  a.send({action:'input',keys:{KeyW:true},yaw:-Math.PI/2});b.send({action:'input',keys:{KeyW:true},yaw:Math.PI/2});
  s=await sameTick(a,b,s=>s.phase==='play'&&s.players[0].x>-46&&s.players[1].x<46,'two-way movement');
  a.send({action:'input',keys:{KeyW:false,Space:true}});await snap(b,s=>s.players[0].y>.3,'peer sees jump');a.send({action:'input',keys:{Space:false}});b.send({action:'input',keys:{KeyW:false}});
  a.send({action:'pause'});const before=await snap(a,s=>s.phase==='play'&&s.players[0].y===0,'landed');await timers.setTimeout(300);a.send({action:'resume'});
  // No direct damage/score commands: the actual client's RT sends rifle intentions.
  a.send({action:'input',pad:{rt:true},yaw:-Math.PI/2,pitch:0});
  s=await sameTick(a,b,s=>s.phase==='play'&&s.players[1].hp>0&&s.players[1].hp<100,'health synchronization');assert(s.players[0].ammo<20);
  s=await sameTick(a,b,s=>s.score.m===1&&!s.players[1].alive,'kill scoring');assert.equal(s.players[0].kills,1);assert.equal(s.players[1].deaths,1);
  a.send({action:'input',pad:{rt:false},keys:{KeyR:true}});await snap(b,s=>s.players[0].reload>0,'reload visible to peer');
  a.send({action:'input',keys:{KeyR:false}});await snap(b,s=>s.players[0].ammo===20&&s.score.m===1,'server reload');
  await snap(a,s=>s.score.m===1&&s.players[1].alive&&s.players[1].hp===100,'respawn');
  a.send({action:'input',pad:{rt:true}});s=await sameTick(a,b,s=>s.phase==='end'&&s.reason==='target','synchronized target end');assert.equal(s.winner,'m');assert.equal(s.score.m,2);
  for(const c of [a,b]){const m=await snap(c,s=>s.phase==='end','end UI');assert.equal(m.state,'end');assert.deepEqual(m.errors,[])}
  const firstRound=s.round;a.send({action:'input',pad:{rt:false}});a.send({action:'rematch'});await sameTick(a,b,s=>s.phase==='end'&&s.players.filter(p=>p.ready).length===1,'one rematch vote');
  b.send({action:'rematch'});s=await sameTick(a,b,s=>s.phase==='play'&&s.round===firstRound+1,'rematch starts');assert.deepEqual(s.score,{m:0,a:0});assert(s.players.every(p=>p.hp===100&&p.kills===0&&p.deaths===0));
  b.send({action:'leave'});s=await snap(a,s=>s.phase==='end'&&s.reason==='disconnect'&&s.players.length===1,'disconnect end');assert.equal(s.snapshot.winner,null);
  b.send({action:'inspect',tag:'left'});const left=await wait(b,m=>m.type==='inspect'&&m.tag==='left','left menu');assert.equal(left.state,'menu');assert.equal(left.active,false);assert.deepEqual(left.errors,[]);
  b.send({action:'rushSmoke'});await wait(b,m=>m.type==='smoke','Rush after multiplayer');
  b.send({action:'join',name:'Bravo',code});await sameTick(a,b,s=>s.phase==='lobby'&&s.round===firstRound+1&&s.players.length===2,'replacement join');
  a.send({action:'ready'});b.send({action:'ready'});await sameTick(a,b,s=>s.phase==='lobby'&&s.round===firstRound+1&&s.players.every(p=>p.ready),'ready replacement');a.send({action:'start'});await sameTick(a,b,s=>s.phase==='play'&&s.round===firstRound+2,'replacement starts');
  // Abrupt process death closes the independent SSE stream and terminates the peer.
  b.child.kill();await snap(a,s=>s.phase==='end'&&s.reason==='disconnect'&&s.players.length===1,'abrupt disconnect');
  a.send({action:'inspect',tag:'save'});const record=await wait(a,m=>m.type==='inspect'&&m.tag==='save','private save isolation');assert.equal(record.profile.xp,0);assert.equal(record.profile.rounds,0);assert.equal(record.opt.mode,'slayer');assert.equal(record.opt.map,'neon');assert.deepEqual(record.errors,[]);
  await app.close();app=null;await wait(a,m=>m.type==='status'&&!m.active,'server shutdown clears session');
  a.send({action:'inspect',tag:'shutdown'});const shutdown=await wait(a,m=>m.type==='inspect'&&m.tag==='shutdown','shutdown menu');assert.equal(shutdown.state,'menu');assert.equal(shutdown.active,false);
  console.log('PASS v32: real 127.0.0.1 HTTP/SSE, two independent full game clients; create/code join, two ready/host start, bidirectional movement/jump, identical same-tick health/ammo/score/death/respawn/end snapshots, reload, two-vote rematch reset, graceful/abrupt disconnect, replacement join, menu return, no XP/preferences changes; mocked DOM/WebGL, no browser.');
 }finally{
  for(const c of clients)if(c.child.exitCode===null&&!c.child.killed){c.send({action:'stop'});c.child.kill()}
  if(app)await app.close();
 }
 // Server authority, stale inputs, expiry and rules can be tested without client privileges.
 app=createServer({duration:1,target:1});const address=await app.listen(0);base='http://127.0.0.1:'+address.port;
 try{
  const created=await api('create',{name:'Validation'}),key=created.body.session;
  assert.equal((await api('input',{hp:999,score:99},key)).status,400);
  const input={round:0,seq:0,mx:0,mz:0,yaw:0,pitch:0,sprint:false,jump:false,fire:false,reload:false};
  for(const bad of [{...input,mx:2},{...input,seq:-1},{...input,yaw:4},{...input,fire:'yes'},{...input,pitch:null},{...input,damage:999}])assert.equal((await api('input',bad,key)).status,400);
  assert.equal((await api('input',input,key)).status,409);assert.equal((await api('start',{},key)).status,409);
  assert.equal((await api('ping',{},'bad')).status,401);
  const p={team:'m'};rules.spawn(p);for(let n=0;n<200;n++)rules.move(p,{...rules.idle(),mx:1,sprint:true},.05);assert(p.z>=-31.5&&p.z<=31.5);assert(p.x>=-58&&p.x<=58);
  const wall=rules.boxes[0],o={x:(wall.x0+wall.x1)/2,y:1,z:wall.z0-5};assert.equal(rules.ray(o,{x:0,y:0,z:1},wall),5);
  const blocked={team:'m'};rules.spawn(blocked);Object.assign(blocked,{x:-19,z:-15});for(let n=0;n<20;n++)rules.move(blocked,{...rules.idle(),mz:1},.05);assert(blocked.z<=-13.4+1e-6,'cannot walk through existing cover');
  const joined=await api('join',{name:'Peer',code:created.body.snapshot.code}),key2=joined.body.session,a=observe(key),b=observe(key2);
  try{
   await a.wait(s=>s.players.length===2);await b.wait(s=>s.players.length===2);
   await api('ready',{ready:true},key);await api('ready',{ready:true},key2);assert.equal((await api('start',{},key2)).status,409);assert.equal((await api('start',{},key)).status,200);
   const playing=await a.wait(s=>s.phase==='play');const command={...input,round:playing.round,seq:1,mz:-1,yaw:-Math.PI/2};
   assert.equal((await api('input',command,key)).status,200);assert.equal((await api('input',command,key)).status,409);assert.equal((await api('input',{...command,round:0,seq:2},key)).status,409);
   const ended=await a.wait(s=>s.phase==='end');const peer=await b.wait(s=>s.tick===ended.tick&&s.phase==='end');assert.deepEqual(ended,peer);assert.equal(ended.reason,'time');assert.equal(ended.winner,null);assert.equal(ended.remaining,0);assert(ended.players[0].x>-48&&ended.players[0].x<=-46.2,'silent input expires after 250ms');
   await api('rematch',{},key);await api('rematch',{},key2);const next=await a.wait(s=>s.phase==='play'&&s.round===2);assert(next.players.every(p=>p.hp===100&&p.ammo===20));assert.equal((await api('input',{...command,seq:3},key)).status,409);
   await api('leave',{},key);const migrated=await b.wait(s=>s.players.length===1);assert.equal(migrated.host,joined.body.id);assert.equal(migrated.reason,'disconnect');
   let limited=false;for(let n=0;n<180;n++)if((await api('ping',{},key2)).status===429){limited=true;break}assert(limited,'command rate is bounded');
  }finally{a.close();b.close()}
  console.log('PASS v32: bounded/name/JSON/body/unknown-field validation, wrong origin, unauthorized session, room full, missing code, premature start, stale match input and forged combat state rejected; static path restrictions and loopback bind.');
  console.log('PASS v32: server clock timeout/draw synchronized; 250ms stale controls stop, cover collision/ray obstruction, duplicate sequence/old-round rejection, host migration and rate limit.');
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
