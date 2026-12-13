/* Frontier: device-local survey journal. The existing engine owns traversal and art. */
window.PF33=(()=>{
 'use strict';
 const $=id=>document.getElementById(id),KEY='pf-frontier';
 const mode={n:'Frontier Exploration',d:'Shatter Island / solo free roam. Peaceful exploration or optional Survival: find supplies, craft shelters and restore beacons. Discover seven locations and recover their records. No timer, storm or combat required. M / Xbox View / touch ATLAS opens map, pack and saves. No round XP.'};
 const records=[
  ['Settlement archive','Rustwood kept its street lamps lit as a guide for stranded survey crews. The empty main street still leads east toward the ancient terraces.','Town / sheltered streets'],
  ['Resonance rubbing','The Old Ruins align with the island ridge, rather than the stars. Seven resonant marks describe a route between settlements; this place was a meeting point long before our landing.','Ruins / stone terraces'],
  ['Salvage manifest','Dusty Depot supplied the first expedition. Its surviving manifest lists Ranger tires and Skyray lift cells: the island was surveyed by road and air together.','Depot / industrial yards'],
  ['Flight recorder','The Crash Site recorder confirms a safe landing corridor through the central woodland. Field Command has repurposed this clearing as your expedition camp.','Wreckage / forest clearing'],
  ['Weather core','Frost Peak cabins measured cold air spilling off the ridge. The pale upper rock and snow roofs mark a different microclimate from the warm western woods.','Highlands / cold ridge'],
  ['Seed vault index','Atomic Farm grew its own supply of hardy crops. The vault index records a complete growing season after the evacuation signal: someone stayed to keep the fields alive.','Farmland / open fields'],
  ['Water survey','Lakeside measured the island basin. Fresh water gathers below the ridge before flowing toward the coast; the lodge was the last rest stop on the survey circuit.','Lake / shoreline lodge']
 ];
 let api,env=null,sites=[],root=null,chart=null,target=3,last=null,ground=0,air=0,returned=false,notice='',readOnly=false;
 let found=0,scanned=0;
 const count=mask=>mask.toString(2).replace(/0/g,'').length;
 const bit=i=>1<<i;
 function read(){
  found=scanned=0;ground=air=0;returned=false;notice='';readOnly=false;
  try{
   const raw=localStorage.getItem(KEY);if(raw===null)return;if(raw.length>4096)throw Error('atlas size');const p=JSON.parse(raw);
   if(p?.version>1){readOnly=true;notice='Newer atlas preserved. This expedition will not overwrite it.';return}
   if(p?.version!==1||![p.found,p.scanned].every(n=>Number.isInteger(n)&&n>=0&&n<=127)||(p.scanned&p.found)!==p.scanned||![p.ground,p.air].every(n=>Number.isFinite(n)&&n>=0&&n<=1000000)||typeof p.returned!=='boolean'||(p.returned&&(p.scanned!==127||p.ground<80||p.air<120)))throw Error('atlas');
   found=p.found;scanned=p.scanned;ground=p.ground;air=p.air;returned=p.returned;
  }catch(e){notice='Atlas could not be read. New discoveries remain available this session.'}
 }
 function save(){
  if(readOnly)return;
  try{localStorage.setItem(KEY,JSON.stringify({version:1,found,scanned,ground:Math.floor(ground),air:Math.floor(air),returned}));if(notice.startsWith('Atlas saving'))notice=''}
  catch(e){notice='Atlas saving unavailable. Discoveries remain available this session.'}
 }
 // Search the actual collision data, including structures, trees and terrain.
 function safe(cx,cz,r=2.7,avoidVehicles=true){
  for(let ring=0;ring<26;ring++)for(let k=0;k<(ring?24:1);k++){
   const a=k/24*Math.PI*2,x=cx+Math.cos(a)*ring*1.4,z=cz+Math.sin(a)*ring*1.4,y=env.H(x,z);
   if(Math.hypot(x,z)>167||y<-.7)continue;
   if(env.boxes.some(b=>b.top>y+.5&&b.y0<y+5&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r))continue;
   if(env.circles.some(c=>c.top>y+.5&&Math.hypot(c.x-x,c.z-z)<c.r+r))continue;
   if(avoidVehicles&&env.vehicles.some(v=>v.alive&&Math.hypot(v.x-x,v.z-z)<v.r+r))continue;
   if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<r+2))continue;
   return {x,z,y};
  }
  return null;
 }
 function paint(){for(const s of sites){const color=scanned&bit(s.i)?0x71ffce:found&bit(s.i)?0xffcb70:0x70caff;s.lamp.material.color.setHex(color)}}
 function makeChart(){
  chart=document.createElement('canvas');chart.width=chart.height=240;const ctx=chart.getContext('2d'),im=ctx.createImageData(240,240),c=new THREE.Color();
  for(let z=0;z<240;z++)for(let x=0;x<240;x++){
   const wx=(x/240-.5)*400,wz=(z/240-.5)*400,h=env.H(wx,wz);if(h<-1)c.setHex(0x174c66);else api.MAPS.dropzone.color(c,wx,wz,h,0);
   const n=(z*240+x)*4;im.data[n]=c.r*255;im.data[n+1]=c.g*255;im.data[n+2]=c.b*255;im.data[n+3]=255;
  }
  ctx.putImageData(im,0,0);
 }
 function start(e){
  clear();env=e;read();target=3;last=null;root=new THREE.Group();root.name='Frontier survey stations';env.world.add(root);
  // Markers sit beside each location, so roofs and wrecks cannot block USE.
  env.points.forEach((q,i)=>{
   const p=safe(q.x,q.z+q.r*.66,1.5,false);if(!p)throw Error('No survey access at '+q.n);
   const s={...p,i,n:q.n,region:q};sites.push(s);
   const base=new THREE.Mesh(new THREE.CylinderGeometry(.65,.9,.3,8),new THREE.MeshStandardMaterial({color:0x3c5159,roughness:.85}));base.position.set(p.x,p.y+.15,p.z);root.add(base);
   const pole=new THREE.Mesh(new THREE.BoxGeometry(.18,2.3,.18),new THREE.MeshStandardMaterial({color:0x7d949d,roughness:.7}));pole.position.set(p.x,p.y+1.4,p.z);root.add(pole);
   const lamp=new THREE.Mesh(new THREE.OctahedronGeometry(.55),new THREE.MeshBasicMaterial({color:0x70caff}));lamp.position.set(p.x,p.y+2.8,p.z);root.add(lamp);s.lamp=lamp;
  });
  document.body.classList.add('frontierLive');$('frontierAtlas').hidden=false;
  camp(false);paint();makeChart();PF34.start(e);hud();env.msg('FRONTIER EXPLORATION','Find supplies / M · View · ATLAS opens pack, crafting and saves','#71ffce');
 }
 function clear(){
  window.PF34?.clear();
  if(env){
   save();if(api.P?.veh)api.exitVeh(true);
   for(const v of env.vehicles)if(v.kind==='jeep'||v.kind==='flyer'){v.disabled=true;v.alive=false;v.driver=null;v.g.visible=false}
   $('sM').lastChild.textContent='MARINES';$('sA').lastChild.textContent='ALIENS';
  }
  if(root){root.parent?.remove(root);root.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose()})}
  root=null;chart=null;sites=[];env=null;last=null;
  document.body.classList.remove('frontierLive');$('frontierAtlas').hidden=true;$('frontierJournal').hidden=true;
  $('bRestart').textContent='RESTART OPERATION';$('bQuit').textContent='QUIT TO MENU';
 }
 function recover(index=3){
  if(!env||api.P.veh)return false;
  const site=sites[index];
  for(const kind of ['jeep','flyer']){
   const p=safe(site.x+(kind==='jeep'?-7:7),site.z+6,kind==='flyer'?5:3);if(!p){notice='Move away from the landing area and recall again.';continue}
   const v=env.vehicles.find(v=>v.kind===kind&&!v.temp);if(!v)continue;
   v.sp={k:kind,x:p.x,z:p.z};v.disabled=false;env.respawnVeh(v);v.yaw=Math.PI;v.g.position.set(v.x,v.y,v.z);
  }
  return true;
 }
 function camp(announce=true){
  if(!env)return;if(api.P.veh)api.exitVeh(true);recover(3);
  const s=sites[3],p=safe(s.x,s.z-5,1)||s;Object.assign(api.P,{x:p.x,z:p.z,y:p.y+.2,vy:0,hp:PF34.survival?Math.max(1,api.P.hp):100,sh:api.P.maxSh,onGround:true,alive:true,zip:null,launch:null,slam:null,lunge:null,charge:null,dashT:0});
  last=null;api.P.yaw=Math.PI;target=3;
  if(announce)env.msg('FIELD CAMP','Vehicles recalled / survey progress retained','#71ffce');
 }
 function near(){
  if(!env||api.state!=='play'||!api.P.alive||api.P.veh)return null;
  return sites.find(s=>Math.hypot(s.x-api.P.x,s.z-api.P.z)<3.6&&Math.abs(api.P.y-s.y)<2.5)||null;
 }
 function use(){
  const s=near();if(!s)return false;
  found|=bit(s.i);
  if(!(scanned&bit(s.i))){scanned|=bit(s.i);env.msg('RECORD RECOVERED',s.n+' / '+records[s.i][0],'#71ffce');notice=records[s.i][1];
   if(scanned===127)env.msg('SEVEN RECORDS RECOVERED','Chart the island by ground and air, then return to camp.','#71ffce');
  }else{notice=records[s.i][1];env.msg(s.n,records[s.i][0]+' / atlas saved','#71ffce')}
  if(!PF34.survival){api.P.hp=100;api.P.sh=api.P.maxSh;api.P.fuel=100}
  target=sites.find(s=>!(scanned&bit(s.i)))?.i??3;
  save();paint();hud();PF34.save();return true;
 }
 function update(dt){
  if(!env||api.state!=='play'||api.loadOpen)return;
  const p=api.P;
  if(last&&p.alive){
   const d=Math.hypot(p.x-last.x,p.z-last.z),kind=p.veh?.kind||'foot';
   // Do not count recovery, respawn or public-hook teleports as traversal.
   if(kind===last.kind&&d<=Math.max(2,dt*65)){
    if(kind==='flyer'&&p.veh.y>env.H(p.x,p.z)+6)air=Math.min(1000000,air+d);
    else if(kind==='jeep'||kind==='foot'&&p.onGround&&!p.zip&&!p.launch)ground=Math.min(1000000,ground+d);
   }
  }
  last={x:p.x,z:p.z,kind:p.veh?.kind||'foot'};
  let changed=false;
  if(p.alive)for(const s of sites)if(!(found&bit(s.i))&&Math.hypot(p.x-s.region.x,p.z-s.region.z)<s.region.r+7&&Math.abs(p.y-env.H(p.x,p.z))<38){
   found|=bit(s.i);changed=true;env.msg('LOCATION DISCOVERED',s.n+' / investigate the survey beacon','#ffcb70');
  }
  if(!returned&&scanned===127&&ground>=80&&air>=120&&Math.hypot(p.x-sites[3].x,p.z-sites[3].z)<12&&!p.veh){
   returned=true;changed=true;env.msg('ISLAND ATLAS COMPLETE','The expedition continues. Roam for as long as you like.','#71ffce');
  }
  if(changed){save();paint()}
 }
 function goals(){return [count(found)+'/7 locations discovered',count(scanned)+'/7 field records recovered',Math.min(80,Math.floor(ground))+'/80m by foot or Ranger',Math.min(120,Math.floor(air))+'/120m by Skyray above the trees',returned?'Island atlas complete / continue free roam':'Final goal: return to Crash Site camp on foot after the four surveys above']}
 function hud(){
  if(!env)return;
  $('sM').firstChild.textContent=count(found)+'/7';$('sM').lastChild.textContent='DISCOVERED';$('sA').firstChild.textContent=count(scanned)+'/7';$('sA').lastChild.textContent='RECORDS';
  $('sT').firstChild.textContent='FREE ROAM';$('sT').lastChild.textContent='SHATTER ISLAND';
  const s=sites[target],p=api.P,d=Math.hypot(s.x-p.x,s.z-p.z),heading=(Math.atan2(s.x-p.x,-(s.z-p.z))*180/Math.PI+360)%360;
  const label=found&bit(target)?s.n:'SIGNAL '+(target+1);
  $('frontierNav').textContent=label+' / '+Math.round(d)+'m / '+['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8]+(near()?' / E · hold X · touch USE: recover record':' / M · View · ATLAS: map & journal');
  $('bld').textContent=returned?'ISLAND ATLAS COMPLETE':count(scanned)+'/7 RECORDS / GROUND '+Math.min(80,Math.floor(ground))+'/80m / AIR '+Math.min(120,Math.floor(air))+'/120m';
  $('streaks').style.display='none';
  PF34.hud();
 }
 function radar(dot){if(env)for(const s of sites)dot(s.x,s.z,scanned&bit(s.i)?'#71ffce':found&bit(s.i)?'#ffcb70':'#70caff',s.i===target?5:3,s.i===target)}
 function drawMap(){
  if(!env||!chart)return;
  const cv=$('frontierMap'),g=cv.getContext('2d'),w=cv.width,k=w/400,tx=x=>(x+200)*k;
  g.drawImage(chart,0,0,w,w);g.strokeStyle='#b9eaff33';g.lineWidth=1;
  for(let n=0;n<=400;n+=50){g.beginPath();g.moveTo(n*k,0);g.lineTo(n*k,w);g.moveTo(0,n*k);g.lineTo(w,n*k);g.stroke()}
  if(count(scanned)>=3){
   g.strokeStyle='#71ffce88';for(const z of api.ZIPS){g.beginPath();g.moveTo(tx(z.a.x),tx(z.a.z));g.lineTo(tx(z.b.x),tx(z.b.z));g.stroke()}
   g.fillStyle='#ffd16c';for(const p of api.LPADS)g.fillRect(tx(p.x)-2,tx(p.z)-2,4,4);
  }
  g.font='bold 12px Arial';g.textAlign='center';
  for(const s of sites){const x=tx(s.x),z=tx(s.z);g.fillStyle=scanned&bit(s.i)?'#71ffce':found&bit(s.i)?'#ffcb70':'#70caff';g.beginPath();g.arc(x,z,s.i===target?8:5,0,Math.PI*2);g.fill();g.fillStyle='#061521';g.fillText(s.i+1,x,z+4)}
  for(const v of env.vehicles)if(v.alive){g.fillStyle='#fff';g.fillText(v.kind==='flyer'?'A':'G',tx(v.x),tx(v.z))}
  PF34.map(g,tx);
  const p=api.P;g.fillStyle='#ff718e';g.beginPath();g.arc(tx(p.x),tx(p.z),5,0,Math.PI*2);g.fill();
  g.strokeStyle='#ff718e';g.beginPath();g.moveTo(tx(p.x),tx(p.z));g.lineTo(tx(p.x)-Math.sin(p.yaw)*14,tx(p.z)-Math.cos(p.yaw)*14);g.stroke();
 }
 function journal(){
  $('frontierJournal').hidden=!env;if(!env)return;
  $('bRestart').textContent='SAVE + RELOAD FRONTIER';$('bQuit').textContent='SAVE + RETURN TO MENU';
  save();
  $('frontierGoals').textContent=goals().join(' · ');
  $('frontierStatus').textContent=notice||'Recover records with E / hold Xbox X / touch USE beside a beacon. Peaceful records restore the suit; Survival uses supplies and shelter. Three records reveal zipline routes and launch pads. No round XP; Frontier saves separately.';
  const list=$('frontierSites');list.innerHTML='';
  for(const s of sites){
   const row=document.createElement('li'),b=document.createElement('button'),text=document.createElement('p');
   b.textContent=(s.i===target?'TRACKING / ':'TRACK / ')+(s.i+1)+' · '+(found&bit(s.i)?s.n:'Unknown signal');b.setAttribute('aria-pressed',String(s.i===target));b.onclick=()=>{target=s.i;journal();list.querySelectorAll('button')[s.i]?.focus()};
   text.textContent=(scanned&bit(s.i)?records[s.i][0]+': '+records[s.i][1]:found&bit(s.i)?records[s.i][2]+' / record awaits at the beacon.':'Approach the signal to chart this region.');row.append(b,text);list.append(row);
  }
  $('frontierRecall').disabled=!!api.P.veh||!sites.some(s=>(scanned&bit(s.i))&&Math.hypot(api.P.x-s.x,api.P.z-s.z)<12);
  drawMap();
  PF34.save();PF34.render();
 }
 function init(game){
  api=game;
  $('frontierAtlas').onclick=()=>{if(env&&api.state==='play')api.pause()};
  $('frontierCamp').onclick=()=>{camp();journal()};
  $('frontierRecall').onclick=()=>{const s=sites.find(s=>(scanned&bit(s.i))&&Math.hypot(api.P.x-s.x,api.P.z-s.z)<12);if(s&&!api.P.veh){recover(s.i);notice='Ranger and Skyray recalled to this survey station.';journal()}};
 }
 function restore(a){found=a.found;scanned=a.scanned;ground=a.ground;air=a.air;returned=a.returned;target=a.target;last=null;paint()}
 return {mode,init,start,clear,update,use,near,hud,radar,journal,restore,camp,get active(){return !!env},get snapshot(){return {found,scanned,ground,air,returned,target,notice,sites:sites.map(({i,n,x,y,z})=>({i,n,x,y,z}))}}};
})();
