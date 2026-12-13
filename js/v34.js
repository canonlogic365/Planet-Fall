/* Device-local Frontier world. No wall-clock simulation, services or new assets. */
window.PF34=(()=>{
 'use strict';
 const $=id=>document.getElementById(id),KEY='pf-frontier-v34',BACK=KEY+'-backup',MAX=32768;
 const types=['wood','scrap','fiber','water','berries','ration','patch'],styles=['peaceful','survival'];
 const recipes={ration:{cost:{berries:3,fiber:1},out:'ration',n:'Pack ration'},patch:{cost:{fiber:3,scrap:1},out:'patch',n:'Suit patch'},shelter:{cost:{wood:8,scrap:4,fiber:2},n:'Build shelter'},restore:{cost:{scrap:5,fiber:3},n:'Restore beacon'}};
 let api,env=null,root=null,data=null,nodes=[],parts=[],rings=[],stations=[],notice='',locked=false,clock=0,dirty=false,resetPending=false,preference=null;
 const clone=o=>JSON.parse(JSON.stringify(o)),num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,int=(v,a,b)=>Number.isInteger(v)&&num(v,a,b);
 const shape=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 const cap=v=>Math.max(0,Math.min(100,v)),bits=n=>n.toString(2).replace(/0/g,'').length;
 function atlasValid(a){return shape(a,['found','scanned','ground','air','returned','target'])&&int(a.found,0,127)&&int(a.scanned,0,127)&&(a.scanned&a.found)===a.scanned&&num(a.ground,0,1000000)&&num(a.air,0,1000000)&&typeof a.returned==='boolean'&&(!a.returned||(a.scanned===127&&a.ground>=80&&a.air>=120))&&int(a.target,0,6)}
 function valid(d){
  if(!shape(d,['version','world','seq','style','player','vehicles','riding','inventory','equipment','needs','atlas','structures','restored','cooldowns','elapsed','crafted','recoveries'])||d.version!==2||d.world!=='shatter'||!int(d.seq,0,1000000000)||!styles.includes(d.style))return false;
  const p=d.player;
  if(!shape(p,['x','y','z','yaw','pitch','hp','sh'])||!num(p.x,-186,186)||!num(p.z,-186,186)||!num(p.y,-20,300)||!num(p.yaw,-Math.PI*2,Math.PI*2)||!num(p.pitch,-1.6,1.6)||!num(p.hp,1,100)||!num(p.sh,0,300))return false;
  if(!Array.isArray(d.vehicles)||d.vehicles.length!==2||d.vehicles.some((v,i)=>!shape(v,['kind','x','y','z','yaw','hp','alive'])||v.kind!==['jeep','flyer'][i]||!num(v.x,-186,186)||!num(v.z,-186,186)||!num(v.y,-20,300)||!num(v.yaw,-Math.PI*2,Math.PI*2)||!num(v.hp,0,10000)||typeof v.alive!=='boolean'||v.alive&&v.hp<=0)||![null,'jeep','flyer'].includes(d.riding)||d.riding&&!d.vehicles.find(v=>v.kind===d.riding&&v.alive))return false;
  if(!shape(d.inventory,types)||types.some(k=>!int(d.inventory[k],0,99))||types.reduce((s,k)=>s+d.inventory[k],0)>160||!shape(d.needs,['food','water','warmth'])||Object.values(d.needs).some(n=>!num(n,0,100))||!atlasValid(d.atlas))return false;
  const e=d.equipment;
  if(!shape(e,['items','selected','grenades'])||!Array.isArray(e.items)||e.items.length<1||e.items.length>2||!int(e.selected,0,e.items.length-1)||!int(e.grenades,0,20)||e.items.some(g=>!shape(g,['k','mag','res','heat','over'])||!api.weaponKeys.includes(g.k)||!int(g.mag,0,999)||!(g.res===null||int(g.res,0,9999))||!num(g.heat,0,1)||typeof g.over!=='boolean'))return false;
  if(!Array.isArray(d.structures)||d.structures.length>24||d.structures.some((s,i)=>!shape(s,['id','kind','x','z'])||s.id!==i||s.kind!=='shelter'||!num(s.x,-166,166)||!num(s.z,-166,166)||d.structures.slice(0,i).some(t=>Math.hypot(t.x-s.x,t.z-s.z)<8)))return false;
  return int(d.restored,0,127)&&(d.restored&d.atlas.scanned)===d.restored&&Array.isArray(d.cooldowns)&&d.cooldowns.length===28&&d.cooldowns.every(n=>num(n,0,180))&&num(d.elapsed,0,10000000)&&int(d.crafted,0,100000)&&int(d.recoveries,0,100000);
 }
 function decode(raw){
  if(raw===null)return {kind:'empty'};
  if(typeof raw!=='string'||raw.length>MAX)return {kind:'invalid'};
  try{const d=JSON.parse(raw);if(Number.isSafeInteger(d?.version)&&d.version>2)return {kind:'future'};return valid(d)?{kind:'valid',data:d,raw}:{kind:'invalid'}}catch(e){return {kind:'invalid'}}
 }
 function read(){
  locked=false;notice='';
  try{
   const a=decode(localStorage.getItem(KEY)),b=decode(localStorage.getItem(BACK));
   if(a.kind==='future'||b.kind==='future'){locked=true;notice='Newer Frontier save preserved. Session only: Return to Menu asks before discarding unsaved progress. Reset is separate.'}
   const chosen=[a,b].filter(x=>x.kind==='valid').sort((x,y)=>y.data.seq-x.data.seq)[0];
   if(chosen){if(chosen===b&&!locked)notice='Recovered validated Frontier backup.';return clone(chosen.data)}
   if(!locked&&(a.kind==='invalid'||b.kind==='invalid'))notice='Frontier save invalid or too large. Starting a recoverable session; old data stays until a successful save.';
  }catch(e){locked=true;notice='Storage unavailable. Frontier is session only.'}
  return null;
 }
 function empty(){
  const a=api.frontier.snapshot;
  return {version:2,world:'shatter',seq:0,style:preference||'peaceful',player:{x:0,y:0,z:0,yaw:0,pitch:0,hp:100,sh:100},vehicles:[],riding:null,inventory:Object.fromEntries(types.map(k=>[k,0])),equipment:api.frontierGear(),needs:{food:100,water:100,warmth:100},atlas:{found:a.found,scanned:a.scanned,ground:a.ground,air:a.air,returned:a.returned,target:a.target},structures:[],restored:0,cooldowns:Array(28).fill(0),elapsed:0,crafted:0,recoveries:0};
 }
 const angle=v=>Math.atan2(Math.sin(v||0),Math.cos(v||0));
 function capture(){
  if(!env||!data)return null;const p=api.P,a=api.frontier.snapshot;
  data.player={x:p.x,y:p.y,z:p.z,yaw:angle(p.yaw),pitch:p.pitch,hp:Math.max(1,p.hp),sh:Math.min(300,p.sh)};
  data.riding=p.veh?.kind||null;
  data.equipment=api.frontierGear();
  data.vehicles=['jeep','flyer'].map(kind=>{const v=env.vehicles.find(v=>v.kind===kind);return {kind,x:v.x,y:v.y,z:v.z,yaw:angle(v.yaw),hp:Math.max(0,v.hp),alive:v.alive}});
  data.atlas={found:a.found,scanned:a.scanned,ground:a.ground,air:a.air,returned:a.returned,target:a.target};return data;
 }
 function save(manual=false){
  if(!env||!data)return false;capture();
  if(locked){if(manual)render();return false}
  if(data.seq>=1000000000){notice='Frontier generation limit reached. Session retained; save cannot advance.';if(manual)render();return false}
  const next=clone(data);next.seq++;
  if(!valid(next)){notice='Save deferred: expedition position is outside safe save bounds. Return to field camp.';if(manual)render();return false}
  const raw=JSON.stringify(next);
  try{
   // Keep the last validated generation before replacing primary. Never back up corrupt input.
   const previous=decode(localStorage.getItem(KEY)),backup=decode(localStorage.getItem(BACK));
   if(previous.kind==='future'||backup.kind==='future'){locked=true;notice='Newer Frontier save preserved. Session only: Return to Menu asks before discarding unsaved progress. Reset is separate.';if(manual)render();return false}
   const good=[previous,backup].filter(x=>x.kind==='valid').sort((x,y)=>y.data.seq-x.data.seq)[0];
   if(good&&good.data.seq>data.seq){locked=true;notice='A newer Frontier generation was saved in another tab. Existing saves preserved. Session only: Return to Menu asks before discarding unsaved progress.';if(manual)render();return false}
   if(good)localStorage.setItem(BACK,good.raw);
   localStorage.setItem(KEY,raw);data.seq=next.seq;dirty=false;clock=0;
   if(!good)localStorage.setItem(BACK,raw);
   notice='Frontier saved on this device / generation '+data.seq+'.';if(manual)render();return true;
  }catch(e){notice='Saving unavailable or storage full. Session continues; previous saves are retained.';if(manual)render();return false}
 }
 function box(x,y,z,w,h,d,color,collide=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.9}));m.position.set(x,y+h/2,z);m.receiveShadow=true;m.castShadow=api.opt.q!=='low';root.add(m);
  if(collide){const c={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:y,top:y+h,m};env.boxes.push(c);env.solids.push(m);parts.push(c)}return m;
 }
 function shelter(s){const y=env.H(s.x,s.z);box(s.x,y+2.8,s.z,6,.3,6,0x4d6e70);for(const dx of [-2.8,2.8])for(const dz of [-2.8,2.8])box(s.x+dx,y,s.z+dz,.25,2.8,.25,0x88744e);box(s.x,y+.01,s.z,4,.12,4,0x63746c)}
 function free(x,z,r=3.3,transport=true){
  const y=env.H(x,z);if(Math.abs(x)>166||Math.abs(z)>166||Math.hypot(x,z)>167||y<-.5)return false;
  if([[-r,-r],[r,-r],[-r,r],[r,r]].some(([dx,dz])=>Math.abs(env.H(x+dx,z+dz)-y)>1.1))return false;
  if(env.boxes.some(b=>b.top>y+.4&&b.y0<y+4&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)||env.circles.some(c=>c.top>y+.4&&Math.hypot(x-c.x,z-c.z)<c.r+r))return false;
  return !stations.some(s=>Math.hypot(x-s.x,z-s.z)<r+4)&&(!transport||!env.vehicles.some(v=>v.alive&&Math.hypot(x-v.x,z-v.z)<r+v.r));
 }
 function nodePoint(s,index){
  for(let ring=0;ring<18;ring++)for(let j=0;j<24;j++){
   const a=j/24*Math.PI*2+index*.6,r=9+ring*1.3,x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;
   if(free(x,z,.8)&&!env.vehicles.some(v=>v.alive&&Math.hypot(x-v.x,z-v.z)<v.r+5.5)&&!nodes.some(n=>Math.hypot(n.x-x,n.z-z)<3.5))return {x,z,y:env.H(x,z)};
  }return null;
 }
 function start(e){
  env=e;root=new THREE.Group();root.name='Frontier supplies and shelters';env.world.add(root);nodes=[];parts=[];rings=[];stations=api.frontier.snapshot.sites;clock=0;dirty=false;
  const saved=read();data=saved||empty();if(preference){data.style=preference;preference=null}
  api.frontier.restore(data.atlas);
  for(const s of stations)for(let t=0;t<4;t++){
   const p=nodePoint(s,t);if(!p)throw Error('No resource access at '+s.n);
   const n={...p,id:s.i*4+t,type:['timber','salvage','forage','spring'][t],region:s.n};
   n.m=box(p.x,p.y+.1,p.z,t===0?1.5:.8,t===0?.4:.65,t===0?.6:.8,[0xaa8854,0x76969e,0x85b65d,0x51b6cf][t],false);nodes.push(n);
  }
  for(const s of stations){const m=new THREE.Mesh(new THREE.RingGeometry(5.8,6,24),new THREE.MeshBasicMaterial({color:0x71ffce,side:THREE.DoubleSide,transparent:true,opacity:.6}));m.rotation.x=-Math.PI/2;m.position.set(s.x,s.y+.08,s.z);root.add(m);rings.push(m)}
  // Valid JSON still needs terrain/collision checks before becoming world geometry.
  const accepted=[];
  for(const s of data.structures){if(free(s.x,s.z,3.3,false)&&!nodes.some(n=>Math.hypot(n.x-s.x,n.z-s.z)<4)){s.id=accepted.length;shelter(s);accepted.push(s)}else notice='An obstructed shelter was omitted safely. Other progress restored.'}
  data.structures=accepted;
  if(saved){
   api.frontierGear(data.equipment);
   for(const s of data.vehicles){const v=env.vehicles.find(v=>v.kind===s.kind);Object.assign(v,s,{driver:null,spd:0});v.y=Math.max(env.H(v.x,v.z),v.y);v.g.visible=v.alive;v.g.position.set(v.x,v.y,v.z);v.vel?.set(0,0,0)}
   const p=data.player;Object.assign(api.P,p,{sh:Math.min(p.sh,api.P.maxSh),vy:0,onGround:false,zip:null,launch:null});api.P.y=Math.max(api.P.y,env.H(p.x,p.z));
   if(data.riding){const v=env.vehicles.find(v=>v.kind===data.riding);api.enterVeh(v)}
  }
  const loadNotice=notice;if(!saved&&!locked)save();if(loadNotice)notice=loadNotice;paint();render();hud();
 }
 function clear(){
  if(!env)return;save();for(const c of parts){const b=env.boxes.indexOf(c);if(b>=0)env.boxes.splice(b,1);const i=env.solids.indexOf(c.m);if(i>=0)env.solids.splice(i,1)}
  root.parent?.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});root=null;env=null;nodes=[];parts=[];stations=[];$('frontierResetConfirm').hidden=true;resetPending=false;menu();
 }
 function near(){if(!env||api.state!=='play'||!api.P.alive||api.P.veh)return null;return nodes.find(n=>data.cooldowns[n.id]===0&&Math.hypot(n.x-api.P.x,n.z-api.P.z)<2.8&&Math.abs(n.y-api.P.y)<2.5)||null}
 function use(){const n=near();if(!n)return false;const yields={timber:{wood:4},salvage:{scrap:3},forage:{fiber:3,berries:3},spring:{water:3}}[n.type];
  if(!room(yields)){say('Pack full (160 total / 99 each). Use supplies or craft first.');return true}
  for(const [k,v] of Object.entries(yields))data.inventory[k]+=v;data.cooldowns[n.id]=180;dirty=true;paint();say('Gathered '+Object.entries(yields).map(([k,v])=>v+' '+k).join(' + ')+' / renews after 3 active minutes.');save();return true;
 }
 const total=()=>types.reduce((n,k)=>n+data.inventory[k],0);
 function room(add,cost={}){return types.every(k=>(data.inventory[k]||0)-(cost[k]||0)+(add[k]||0)<=99)&&total()-Object.values(cost).reduce((a,b)=>a+b,0)+Object.values(add).reduce((a,b)=>a+b,0)<=160}
 function say(s){notice=s;if(env)env.msg('FRONTIER',s,'#71ffce')}
 function closestStation(){return stations.find(s=>Math.hypot(s.x-api.P.x,s.z-api.P.z)<12&&Math.abs(s.y-api.P.y)<4)}
 function sheltered(){return data.structures.some(s=>Math.hypot(s.x-api.P.x,s.z-api.P.z)<2.7&&Math.abs(api.P.y-env.H(s.x,s.z))<2.5)||stations.some(s=>(data.restored&(1<<s.i))&&Math.hypot(s.x-api.P.x,s.z-api.P.z)<7&&Math.abs(s.y-api.P.y)<3)}
 function canCraft(k){
  if(!Object.hasOwn(recipes,k))return false;const r=recipes[k];if(!env||api.P.veh||!api.P.alive||!['play','paused'].includes(api.state))return false;
  if(Object.entries(r.cost).some(([k,v])=>data.inventory[k]<v))return false;
  if(r.out)return room({[r.out]:1},r.cost);
  if(k==='shelter')return data.structures.length<24;
  const s=closestStation();return !!s&&!!(api.frontier.snapshot.scanned&(1<<s.i))&&!(data.restored&(1<<s.i));
 }
 function build(){
  if(!canCraft('shelter')){say('Shelter needs 8 wood + 4 scrap + 2 fiber; limit 24. Gather supplies with USE.');return false}
  const p=api.P,x=p.x-Math.sin(p.yaw)*7,z=p.z-Math.cos(p.yaw)*7;
  if(!p.onGround||!free(x,z)||nodes.some(n=>Math.hypot(n.x-x,n.z-z)<4)||data.structures.some(s=>Math.hypot(s.x-x,s.z-z)<8)){say('Shelter needs level, clear land 7m ahead, away from beacons, supplies and vehicles. Face an open clearing.');return false}
  const s={id:data.structures.length,kind:'shelter',x,z};data.structures.push(s);shelter(s);return true;
 }
 function craft(k){
  if(!canCraft(k)){say('Recipe unavailable. Check supplies, pack capacity and beacon proximity.');render();return false}
  const r=recipes[k];if(k==='shelter'&&!build()){render();return false}
  if(k==='restore')data.restored|=1<<closestStation().i;
  for(const [t,n] of Object.entries(r.cost))data.inventory[t]-=n;if(r.out)data.inventory[r.out]++;
  data.crafted=Math.min(100000,data.crafted+1);dirty=true;say(k==='restore'?'Beacon restored: sheltered rest and water refill within 7m.':k==='shelter'?'Shelter built 7m ahead. Stand under its roof to warm up and recover.':'Crafted '+r.out+'.');paint();save();render();return true;
 }
 function consume(k){
  if(!env||!['water','berries','ration','patch'].includes(k)||!data.inventory[k]||api.P.veh)return false;
  if(k==='water')data.needs.water=cap(data.needs.water+38);
  if(k==='berries')data.needs.food=cap(data.needs.food+12);
  if(k==='ration'){data.needs.food=cap(data.needs.food+52);data.needs.warmth=cap(data.needs.warmth+8)}
  if(k==='patch')api.P.hp=cap(api.P.hp+40);
  data.inventory[k]--;dirty=true;say('Used '+k+'.');save();render();return true;
 }
 function refill(){if(!env||api.P.veh)return false;const s=closestStation();if(!s||!(data.restored&(1<<s.i))||Math.hypot(s.x-api.P.x,s.z-api.P.z)>=7)return false;data.needs.water=100;dirty=true;say('Restored beacon water tank: hydration replenished.');save();render();return true}
 function style(k){if(!styles.includes(k))return;preference=env?null:k;if(env){data.style=k;dirty=true;say(k==='peaceful'?'Peaceful exploration: needs frozen. World and supplies retained.':'Survival active: carry water, pack food and seek shelter.');save()}render();menu()}
 function paint(){if(!env)return;for(const n of nodes)n.m.visible=data.cooldowns[n.id]===0;for(let i=0;i<rings.length;i++)rings[i].visible=!!(data.restored&(1<<i))}
 function map(g,tx){if(!env)return;for(const n of nodes)if(data.cooldowns[n.id]===0){g.fillStyle=['#aa8854','#76969e','#85b65d','#51b6cf'][n.id%4];g.fillRect(tx(n.x)-2,tx(n.z)-2,4,4)}g.strokeStyle='#fff';for(const s of data.structures)g.strokeRect(tx(s.x)-3,tx(s.z)-3,6,6);g.strokeStyle='#71ffce';for(const s of api.frontier.snapshot.sites)if(data.restored&(1<<s.i)){g.beginPath();g.arc(tx(s.x),tx(s.z),11,0,Math.PI*2);g.stroke()}}
 function update(dt){
  if(!env||api.state!=='play'||api.loadOpen)return;dt=Math.max(0,Math.min(.25,dt));clock+=dt;data.elapsed=Math.min(10000000,data.elapsed+dt);
  let renewed=false;for(let i=0;i<28;i++)if(data.cooldowns[i]>0){data.cooldowns[i]=Math.max(0,data.cooldowns[i]-dt);if(!data.cooldowns[i])renewed=true}if(renewed)paint();
  if(data.style==='survival'){
   const shelter=sheltered(),n=data.needs,protectedRate=shelter?.35:1;
   n.food=cap(n.food-dt*.065*protectedRate);n.water=cap(n.water-dt*.12*protectedRate);
   n.warmth=cap(n.warmth+dt*(shelter?.9:api.P.y>22?-.5:-.045));
   const critical=Object.values(n).filter(v=>v<10).length;
   if(critical)api.P.hp=Math.max(0,api.P.hp-dt*critical*1.4);else if(shelter)api.P.hp=cap(api.P.hp+dt*1.3);
   if(api.P.hp<=0||!api.P.alive){api.frontier.camp(false);Object.assign(n,{food:45,water:50,warmth:65});api.P.hp=70;data.recoveries=Math.min(100000,data.recoveries+1);say('Suit emergency recall to camp. Supplies and discoveries retained; resupply before heading out.');save()}
  }
  if(clock>=10){clock=0;save()}hud();
 }
 function hud(){
  if(!env)return;const n=data.needs,s=sheltered(),nearby=near();
  $('bld').textContent=(data.style==='peaceful'?'PEACEFUL / NEEDS FROZEN':'FOOD '+Math.ceil(n.food)+' / WATER '+Math.ceil(n.water)+' / WARMTH '+Math.ceil(n.warmth)+' / '+(s?'SHELTERED':api.P.y>22?'COLD RIDGE':'EXPOSED'))+' / PACK '+total()+'/160';
  if(nearby)$('frontierNav').textContent=nearby.type.toUpperCase()+' / E · hold X · touch USE: gather / ATLAS: pack & craft';
  else if(data.style==='survival'&&Math.min(n.food,n.water,n.warmth)<25)$('frontierNav').textContent='LOW '+(n.water<25?'WATER':n.food<25?'FOOD':'WARMTH')+' / '+(Math.min(n.food,n.water,n.warmth)<10?'CONDITION FALLING / ':'')+'ATLAS: use supplies, craft, or return to camp';
 }
 function render(){
  if(!api)return;const active=!!env;$('frontierWorkshop').hidden=!active;if(!active)return;
  for(const k of styles){$('frontierStyle'+k).setAttribute('aria-pressed',String(data.style===k))}
  $('frontierSaveStatus').textContent=notice||'Autosaves every 10 active seconds, on actions, pause and menu. No offline needs drain.';
  $('frontierInventory').textContent=types.map(k=>k.toUpperCase()+' '+data.inventory[k]).join(' / ')+' / '+total()+'/160 items';
  $('frontierNeeds').textContent=(data.style==='peaceful'?'Peaceful: needs frozen. ':'Survival: ')+Object.entries(data.needs).map(([k,v])=>k+' '+Math.ceil(v)+'/100').join(' / ')+' / condition '+Math.ceil(api.P.hp)+'/100 / '+(sheltered()?'sheltered':'exposed')+' / '+data.structures.length+'/24 shelters / '+bits(data.restored)+'/7 beacons restored / '+data.crafted+' crafts';
  for(const [k,r] of Object.entries(recipes)){const b=$('frontierCraft'+k);b.disabled=!canCraft(k);b.textContent=r.n+' / '+Object.entries(r.cost).map(([t,n])=>n+' '+t).join(' + ')}
  for(const k of ['water','berries','ration','patch'])$('frontierUse'+k).disabled=!data.inventory[k]||!!api.P.veh;
  const station=closestStation();$('frontierRefill').disabled=!!api.P.veh||!station||!(data.restored&(1<<station.i))||Math.hypot(station.x-api.P.x,station.z-api.P.z)>=7;
  $('frontierSave').disabled=locked;
  $('bQuit').textContent=locked?'RETURN TO MENU / SESSION ONLY':'SAVE + RETURN TO MENU';
 }
 function menu(){
  if(!api)return;if(env){render();return}const d=read();$('frontierResume').disabled=!d;
  $('frontierMenuStatus').textContent=notice||(d?'Saved '+d.style+' expedition / '+bits(d.atlas.found)+'/7 places / '+d.structures.length+' shelters. Deploy resumes here.':'New expedition / Peaceful by default. v33 atlas discoveries migrate on deployment.');
  const k=preference||d?.style||'peaceful';for(const s of styles)$('frontierMenu'+s).setAttribute('aria-pressed',String(s===k));
 }
 function requestReset(){resetPending=true;$(env?'frontierWorkshop':'frontierMenu').append($('frontierResetConfirm'));$('frontierResetConfirm').hidden=false;$('frontierResetNo').focus()}
 function cancelReset(){resetPending=false;$('frontierResetConfirm').hidden=true;$(env?'frontierResetLive':'frontierReset').focus()}
 function confirmReset(){
  if(!resetPending)return false;resetPending=false;$('frontierResetConfirm').hidden=true;
  // Write a fresh, valid generation to both Frontier slots. Unrelated keys are never removed.
  const wasActive=!!env;if(!wasActive){api.opt.mode='frontier';api.openLoad('start');api.deploy()}
  for(const c of parts){const b=env.boxes.indexOf(c);if(b>=0)env.boxes.splice(b,1);const i=env.solids.indexOf(c.m);if(i>=0)env.solids.splice(i,1);root.remove(c.m);c.m.geometry.dispose();c.m.material.dispose()}parts=[];
  const oldSeq=data.seq;
  api.frontier.restore({found:0,scanned:0,ground:0,air:0,returned:false,target:3});api.frontier.camp(false);api.frontierGear('reset');data=empty();data.style='peaceful';preference=null;capture();locked=false;
  let ok=false,primaryWritten=false;try{
   // A partial backup failure must never resurrect the older world on resume.
   const a=decode(localStorage.getItem(KEY)),b=decode(localStorage.getItem(BACK));data.seq=Math.min(1000000000,Math.max(oldSeq,a.data?.seq||0,b.data?.seq||0)+1);
   const raw=JSON.stringify(data);if(!valid(data))throw Error('reset');localStorage.setItem(KEY,raw);primaryWritten=true;localStorage.setItem(BACK,raw);ok=true;notice='Frontier reset confirmed. Both Frontier slots now contain the fresh expedition.';
  }catch(e){notice=primaryWritten?'Frontier reset saved; backup replacement unavailable. The fresh primary takes priority.':'Reset could not be saved. Session reset only; storage unavailable.'}
  paint();render();if(!wasActive)api.pause();return ok;
 }
 function init(game){
  api=game;for(const k of styles){$('frontierStyle'+k).onclick=()=>style(k);$('frontierMenu'+k).onclick=()=>style(k)}
  for(const k of Object.keys(recipes))$('frontierCraft'+k).onclick=()=>craft(k);
  for(const k of ['water','berries','ration','patch'])$('frontierUse'+k).onclick=()=>consume(k);
  $('frontierRefill').onclick=refill;$('frontierSave').onclick=()=>save(true);
  $('frontierResume').onclick=()=>{api.opt.mode='frontier';api.openLoad('start')};
  $('frontierReset').onclick=requestReset;$('frontierResetLive').onclick=requestReset;$('frontierResetYes').onclick=confirmReset;$('frontierResetNo').onclick=cancelReset;
  addEventListener('pagehide',()=>{if(env)save()});document.addEventListener('visibilitychange',()=>{if(env&&document.hidden){save();if(api.state==='play')api.pause()}});menu();
 }
 function allowMenuExit(){
  if(save(true))return true;
  // Only a session-only lock can offer a discard exit. Quota and validation errors remain retryable.
  if(!locked||typeof window.confirm!=='function')return false;
  return window.confirm('Leave Frontier without saving? Unsaved progress in this session will be lost. Both existing save slots will stay untouched. Cancel to keep playing.')===true;
 }
 return {init,start,clear,allowMenuExit,near,use,update,hud,render,map,save,style,craft,consume,refill,menu,requestReset,cancelReset,confirmReset,valid,decode,recipes,get active(){return !!env},get survival(){return !!env&&data.style==='survival'},get speed(){return env&&data.style==='survival'&&Math.min(data.needs.food,data.needs.water,data.needs.warmth)<25?.78:1},get snapshot(){return env?clone({...capture(),notice,locked,nodes:nodes.map(({id,type,x,y,z,region})=>({id,type,x,y,z,region})),sheltered:sheltered()}):null}};
})();
