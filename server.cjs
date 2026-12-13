/* Built-in Node only. This process can listen only on IPv4 loopback. */
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const rules=require('./js/net-rules.js'),ROOT=__dirname;
const token=()=>crypto.randomBytes(24).toString('hex');
function createServer({duration=180,target=5}={}){
 const rooms=new Map(),sessions=new Map();let timer,tick=0;
 const fail=(status,message)=>Object.assign(new Error(message),{status});
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 const snapshot=r=>({code:r.code,host:r.host,phase:r.phase,round:r.round,tick,remaining:r.remaining,target,score:{...r.score},winner:r.winner,reason:r.reason,map:'prism',mode:'slayer',players:r.players.map(p=>Object.fromEntries(['id','name','team','ready','x','y','z','yaw','pitch','sx','sz','hp','alive','resp','protect','ammo','reload','kills','deaths','shot'].map(k=>[k,p[k]])))});
 function broadcast(r){const data='data: '+JSON.stringify(snapshot(r))+'\n\n';for(const p of r.players)if(p.stream){if(p.stream.writableLength>65536)p.stream.destroy();else p.stream.write(data)}}
 function end(r,reason){if(r.phase!=='play')return;r.phase='end';r.reason=reason;r.winner=reason==='disconnect'?null:r.score.m===r.score.a?null:r.score.m>r.score.a?'m':'a';for(const p of r.players){p.ready=false;p.input=rules.idle()}}
 function remove(p){if(!sessions.has(p.token))return;const r=p.room;end(r,'disconnect');sessions.delete(p.token);r.players=r.players.filter(q=>q!==p);if(p.stream){const s=p.stream;p.stream=null;s.end()}if(!r.players.length)rooms.delete(r.code);else{if(r.host===p.id)r.host=r.players[0].id;broadcast(r)}}
 function begin(r){r.round++;r.phase='play';r.remaining=duration;r.score={m:0,a:0};r.winner=null;r.reason='';for(const p of r.players){rules.spawn(p);p.ready=false;p.kills=p.deaths=p.shot=0;p.seq=-1}}
 function player(r,name){const p={id:token().slice(0,12),token:token(),name,team:r.players.some(p=>p.team==='m')?'a':'m',room:r,ready:false,stream:null,seen:Date.now(),seq:-1,budget:100,budgetAt:Date.now(),kills:0,deaths:0,shot:0};rules.spawn(p);r.players.push(p);sessions.set(p.token,p);return p}
 function validName(v){if(typeof v!=='string'||! /^[A-Za-z0-9 _-]{1,20}$/.test(v)||!v.trim())throw fail(400,'Use 1–20 letters, numbers, spaces, _ or - for your callsign.');return v.trim()}
 function spend(p){const now=Date.now();p.budget=Math.min(100,p.budget+(now-p.budgetAt)*.06);p.budgetAt=now;if(p.budget<1)throw fail(429,'Too many commands.');p.budget--}
 function auth(req){const p=sessions.get(req.headers['x-pf-session']);if(!p)throw fail(401,'Session expired. Create or join again.');spend(p);p.seen=Date.now();return p}
 async function body(req){if(req.headers['content-type']!=='application/json')throw fail(415,'JSON required.');let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>2048)throw fail(413,'Command too large.')}try{const b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw 0;return b}catch{throw fail(400,'Invalid JSON command.')}}
 function exact(b,keys){if(Object.keys(b).some(k=>!keys.includes(k)))throw fail(400,'Unknown command field.')}
 const server=http.createServer(async(req,res)=>{
  try{
   const origin='http://127.0.0.1:'+server.address().port;
   if(req.headers.host!==origin.slice(7))throw fail(403,'Use the 127.0.0.1 server address.');
   const url=new URL(req.url,origin);
   res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
   if(url.pathname.startsWith('/api/')){
    if(req.headers.origin&&req.headers.origin!==origin)throw fail(403,'Same-origin only.');
    if(req.method==='GET'&&url.pathname==='/api/events'){
     const p=sessions.get(url.searchParams.get('session'));if(!p)throw fail(401,'Session expired.');if(p.stream)throw fail(409,'Session already connected.');
     res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});p.stream=res;p.seen=Date.now();res.write('retry: 60000\n\n');broadcast(p.room);res.on('close',()=>{if(p.stream===res)remove(p)});return;
    }
    if(req.method!=='POST')throw fail(405,'POST required.');
    if(req.headers.origin!==origin)throw fail(403,'Same-origin required.');
    const b=await body(req),action=url.pathname.slice(5);
    if(action==='create'||action==='join'){
     exact(b,action==='create'?['name']:['name','code']);const name=validName(b.name);let r;
     if(action==='create'){
      if(rooms.size>=16||sessions.size>=32)throw fail(503,'Local room limit reached.');
      let code;do{code=crypto.randomBytes(4).toString('hex').toUpperCase()}while(rooms.has(code));
      r={code,players:[],host:'',phase:'lobby',round:0,score:{m:0,a:0},remaining:duration,winner:null,reason:''};rooms.set(code,r);
     }else{
      if(typeof b.code!=='string'||!/^[A-F0-9]{8}$/.test(b.code))throw fail(400,'Enter the eight-character room code.');
      r=rooms.get(b.code);if(!r)throw fail(404,'Room not found.');if(r.players.length>=2||r.phase==='play')throw fail(409,'Room is full or playing.');
      r.phase='lobby';r.reason='';r.winner=null;r.players.forEach(p=>p.ready=false);
     }
     const p=player(r,name);if(!r.host)r.host=p.id;broadcast(r);json(res,200,{session:p.token,id:p.id,snapshot:snapshot(r)});return;
    }
    const p=auth(req),r=p.room;
    if(action==='input'){
     exact(b,['round','seq','mx','mz','yaw','pitch','sprint','jump','fire','reload']);
     if(!Number.isSafeInteger(b.round)||!Number.isSafeInteger(b.seq)||b.seq<0||b.seq>2147483647||!['mx','mz','yaw','pitch'].every(k=>typeof b[k]==='number'&&Number.isFinite(b[k]))||Math.abs(b.mx)>1||Math.abs(b.mz)>1||Math.abs(b.yaw)>Math.PI||Math.abs(b.pitch)>1.5||!['sprint','jump','fire','reload'].every(k=>typeof b[k]==='boolean'))throw fail(400,'Invalid bounded input.');
     if(r.phase!=='play'||b.round!==r.round||b.seq<=p.seq)throw fail(409,'Stale match input.');
     p.seq=b.seq;p.input={...b};p.inputAt=Date.now();
    }else if(action==='ready'){
     exact(b,['ready']);if(typeof b.ready!=='boolean'||r.phase!=='lobby')throw fail(409,'Ready is available in the lobby.');p.ready=b.ready;
    }else if(action==='start'){
     exact(b,[]);if(r.host!==p.id||r.phase!=='lobby'||r.players.length!==2||!r.players.every(q=>q.ready&&q.stream))throw fail(409,'Host starts after both connected players are ready.');begin(r);
    }else if(action==='rematch'){
     exact(b,[]);if(r.phase!=='end'||r.players.length!==2||!r.players.every(q=>q.stream))throw fail(409,'Rematch needs two connected players.');p.ready=true;if(r.players.every(q=>q.ready))begin(r);
    }else if(action==='ping'){exact(b,[])
    }else if(action==='leave'){exact(b,[]);remove(p)}else throw fail(404,'Unknown command.');
    json(res,200,{ok:true});if(action!=='input')broadcast(r);return;
   }
   if(!['GET','HEAD'].includes(req.method))throw fail(405,'GET required.');
   let file;try{file=decodeURIComponent(url.pathname)}catch{throw fail(400,'Bad path.')}
   if(file==='/')file='/index.html';
   // Serve game assets only; never expose source server, tests or hidden files.
   if(!(/^\/(index\.html|manifest\.json|sw\.js|icon-(192|512)\.png)$/.test(file)||/^\/(js|vendor|models|tex|thumbs)\/[A-Za-z0-9_./-]+\.(js|css|jpg|png|json|glb)$/.test(file))||file.split('/').some(p=>p.startsWith('.')))throw fail(404,'Not found.');
   const full=path.resolve(ROOT,'.'+file);if(!full.startsWith(ROOT+path.sep))throw fail(404,'Not found.');
   const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.glb':'model/gltf-binary'};
   const stat=await fs.promises.stat(full).catch(()=>{throw fail(404,'Not found.')});if(!stat.isFile())throw fail(404,'Not found.');
   res.writeHead(200,{'Content-Type':types[path.extname(full)],'Content-Length':stat.size,'Cache-Control':'no-cache'});if(req.method==='HEAD')res.end();else{const stream=fs.createReadStream(full);stream.on('error',()=>res.destroy());stream.pipe(res)}
  }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Local server error.'});else res.end()}
 });
 server.requestTimeout=5000;server.headersTimeout=5000;server.maxHeadersCount=32;server.maxConnections=80;
 function step(){
  tick++;const now=Date.now(),dt=.05;
  for(const p of [...sessions.values()])if(now-p.seen>12000)remove(p);
  for(const r of rooms.values()){
   if(r.phase==='play'){
    r.remaining=Math.max(0,r.remaining-dt);
    for(const p of r.players){
     p.cool=Math.max(0,p.cool-dt);p.protect=Math.max(0,p.protect-dt);
     if(!p.alive){p.resp-=dt;if(p.resp<=0)rules.spawn(p);continue}
     const i=now-(p.inputAt||0)>250?{...rules.idle(),yaw:p.yaw,pitch:p.pitch}:p.input;
     p.yaw=i.yaw;p.pitch=i.pitch;rules.move(p,i,dt);
     if(i.reload&&p.ammo<20&&!p.reload)p.reload=1.2;
     if(p.reload){p.reload=Math.max(0,p.reload-dt);if(p.reload<1e-8){p.reload=0;p.ammo=20}}
     if(i.fire&&!p.cool&&!p.reload&&p.ammo>0){
      p.cool=.2;p.ammo--;p.shot++;
      const o={x:p.x,y:p.y+1.62,z:p.z},d={x:-Math.sin(p.yaw)*Math.cos(p.pitch),y:Math.sin(p.pitch),z:-Math.cos(p.yaw)*Math.cos(p.pitch)};
      let wall=120;for(const b of rules.boxes)wall=Math.min(wall,rules.ray(o,d,b));
      const q=r.players.find(q=>q!==p&&q.alive&&q.team!==p.team);
      if(q&&!q.protect&&rules.ray(o,d,{x0:q.x-.45,x1:q.x+.45,z0:q.z-.45,z1:q.z+.45,y0:q.y,top:q.y+1.8})<wall){
       q.hp=Math.max(0,q.hp-25);if(!q.hp){q.alive=false;q.resp=2;q.deaths++;p.kills++;r.score[p.team]++;if(r.score[p.team]>=target){end(r,'target');break}}
      }
     }
    }
    if(!r.remaining)end(r,'time');
   }
   broadcast(r);
  }
 }
 return {server,listen(port=8787){return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{timer=setInterval(step,50);resolve(server.address())})})},async close(){clearInterval(timer);for(const p of [...sessions.values()])remove(p);server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}};
}
module.exports={createServer};
if(require.main===module){
 const port=process.argv[2]===undefined?8787:Number(process.argv[2]);
 if(!Number.isInteger(port)||port<1024||port>65535){console.error('Use: node server.cjs [port 1024–65535]');process.exitCode=1}
 else{const app=createServer();app.listen(port).then(()=>console.log('Planetfall v35 private beta 35.0.0-beta.3: http://127.0.0.1:'+port+' (Ctrl+C to stop)')).catch(e=>{console.error(e.message);process.exitCode=1});for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>app.close().then(()=>process.exit(0)))}
}
