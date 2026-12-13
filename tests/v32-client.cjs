// Independent Node game client: real game/transport, DOM/WebGL mocks, native HTTP SSE.
const http=require('node:http'),timers=require('node:timers'),assert=require('node:assert/strict'),rules=require('../js/net-rules.js');
const base=process.env.PF_SERVER,realFetch=global.fetch;
let engine,ui,qa,frame,stopping=false,geometryChecked=false;
class LocalEvents{
 constructor(url){
  this.req=http.get(new URL(url,base),{headers:{Origin:base}},res=>{
   if(res.statusCode!==200){this.onerror?.();return}
   let buffer='';res.setEncoding('utf8');res.on('data',chunk=>{buffer+=chunk;let at;while((at=buffer.indexOf('\n\n'))>=0){const part=buffer.slice(0,at);buffer=buffer.slice(at+2);if(part.startsWith('data: ')){
    try{this.onmessage?.({data:part.slice(6)});if(engine){
     if(!geometryChecked&&engine.multiplayer.snapshot?.phase==='play'){
      assert.deepEqual(qa.blobs.boxes.map(b=>Object.fromEntries(['x0','x1','z0','z1','y0','top'].map(k=>[k,b[k]]))),rules.boxes);geometryChecked=true;
     }
     process.send({type:'snapshot',snapshot:engine.multiplayer.snapshot,state:engine.state,map:engine.MAPID,players:engine.units.map(u=>({name:u.name,x:u.x,y:u.y,z:u.z,hp:u.hp,team:u.team,kills:u.kills,deaths:u.deaths})),errors:[...global.__errs]});
    }}catch(e){process.send({type:'error',error:e.stack})}
   }}});res.on('end',()=>{if(!this.closed)this.onerror?.()});res.on('error',()=>{if(!this.closed)this.onerror?.()});
  });this.req.on('error',()=>{if(!this.closed)this.onerror?.()});
 }
 close(){this.closed=true;this.req.destroy()}
}
process.env.PF_UI_DOM='1';
try{
 const h=require('./harness.cjs');engine=h.api;ui=h.ui;qa=h.qa;
 ui.document.getElementById('pfNetOpen').click();assert.equal(engine.multiplayer.active,false);assert(ui.document.getElementById('pfNetStatus').textContent.includes('node server.cjs'));
 global.setTimeout=timers.setTimeout;global.clearTimeout=timers.clearTimeout;
 Object.assign(global.location,{protocol:'http:',hostname:'127.0.0.1'});
 global.fetch=(url,opts={})=>realFetch(new URL(url,base),{...opts,headers:{...opts.headers,Origin:base}});
 global.EventSource=LocalEvents;engine.multiplayer.init(engine);
 let frames=0;
 frame=timers.setInterval(()=>{try{engine.update(.05);qa.draw(.05);if(++frames%20===0)process.send({type:'status',active:engine.multiplayer.active,status:ui.document.getElementById('pfNetStatus').textContent})}catch(e){process.send({type:'error',error:e.stack})}},50);
 process.send({type:'boot'});
 process.on('message',m=>{
  try{
   const $=id=>ui.document.getElementById(id);
   if(m.action==='create'||m.action==='join'){$('pfNetName').value=m.name;$('pfNetInput').value=m.code||'';$(m.action==='create'?'pfNetOpen':'pfNetJoin').click()}
   else if(m.action==='ready')$('pfNetReady').click();
   else if(m.action==='start')$('pfNetStart').click();
   else if(m.action==='rematch')$('bAgain').click();
   else if(m.action==='input'){Object.assign(engine.keys,m.keys||{});Object.assign(engine.pad,m.pad||{});if(m.yaw!==undefined)engine.P.yaw=m.yaw;if(m.pitch!==undefined)engine.P.pitch=m.pitch}
   else if(m.action==='pause')engine.pause();
   else if(m.action==='resume')engine.resume();
   else if(m.action==='inspect'){process.send({type:'inspect',tag:m.tag,state:engine.state,active:engine.multiplayer.active,profile:engine.profile.profile,opt:{...engine.opt},status:$('pfNetStatus').textContent,errors:[...global.__errs]})}
   else if(m.action==='leave')$('pfNetLeave').click();
   else if(m.action==='rushSmoke'){
    const mode=engine.opt.mode;engine.opt.mode='rush';engine.openLoad('start');engine.deploy();assert.equal(engine.MAPID,'prism');assert.equal(engine.state,'play');engine.toMenu();engine.opt.mode=mode;assert.equal(engine.state,'menu');assert.deepEqual(global.__errs,[]);process.send({type:'smoke',ok:true});
   }
   else if(m.action==='probe'){
    const u=engine.units.find(u=>u!==engine.P),hp=u.hp,position=[engine.P.x,engine.P.y,engine.P.z],built=engine.built.length;
    engine.damage(u,999,engine.P);engine.useAbility();engine.dash();engine.melee();engine.buildPiece('wall');engine.openLoad('start');engine.startMatch();engine.endMatch();
    assert.equal(u.hp,hp);assert.deepEqual([engine.P.x,engine.P.y,engine.P.z],position);assert.equal(engine.built.length,built);assert.equal(engine.loadOpen,false);assert.equal(engine.state,'play');process.send({type:'probe',ok:true});
   }
   else if(m.action==='stop'){stopping=true;timers.clearInterval(frame);engine.multiplayer.disconnect();process.disconnect()}
  }catch(e){process.send({type:'error',error:e.stack})}
 });
 process.on('disconnect',()=>{timers.clearInterval(frame);if(!stopping)engine.multiplayer.disconnect()});
}catch(e){process.send({type:'error',error:e.stack});process.exitCode=1}
