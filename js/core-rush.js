/* Planetfall / Core Rush. The arena, scenery and pooled wave actors are local to this mode. */
window.PFRush=(()=>{
 const T=THREE,PI=Math.PI,lanes=[-22,0,22],titles=['LEFT','MID','RIGHT'],teams=['m','a'];
 const sign=t=>t==='m'?1:-1,other=t=>t==='m'?'a':'m',ink={m:0x58ffd3,a:0xde84ff};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const near=(a,b,r)=>a.alive&&dist(a,b)<r&&a.y<5;
 const map={n:'Prism Divide',d:'Prism Divide  /  Three lanes · Six relays · Two cores',seed:2888,
  size:190,seg:95,bound:58,area:48,bx:52,center:6,exposure:1.02,
  h:(x,z)=>Math.max(0,Math.min(18,(Math.max(Math.abs(x)-61,Math.abs(z)-36))*.94))*(.81+.15*Math.sin(x*.21+z*.31)),
  color:(c,x,z,y,n)=>c.setHSL(.61+n*.035,.24,.23+.08*n+Math.min(y,8)*.016),
  sky:[0x16264e,0x675494,0xffad7e],fog:[0x8b829f,68,196],hemi:[0xe2eaff,0x65506a,1.04],
  sun:[0xffdfac,1.7,[-32,55,-42]],water:0x174a58,planet:true,stars:true,pads:[],vsp:[]};
 const mode={n:'Core Rush',d:'Escort drones down any lane. Hold an enemy relay ring to break its shield, then hold the core ring.'};
 function floor(){
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const ctx=c.getContext('2d');ctx.translate(1024,512);ctx.scale(16,16);
  ctx.fillStyle='#202f42';ctx.fillRect(-64,-32,128,64);
  for(let i=-16;i<16;i++)for(let j=-8;j<8;j++){
   ctx.fillStyle=(i+j)%2?'#364753':'#384a56';ctx.fillRect(i*4+.023,j*4+.023,3.954,3.954)
  }
  for(let z of lanes){
   ctx.lineJoin='round';
   const route=()=>{ctx.beginPath();ctx.moveTo(-51,0);ctx.lineTo(-31,z);ctx.lineTo(31,z);ctx.lineTo(51,0)};
   for(let [w,col] of [[9.4,'#213342'],[8.7,'#9fb5be'],[8.54,'#2f4053'],[7.85,'#516476']]){
    route();ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()
   }
   for(let x=-30;x<=30;x+=3){
    ctx.fillStyle='#0b192b4f';ctx.fillRect(x-.017,z-3.94,.034,7.88);
    for(let dir of [-1,1]){
     ctx.fillStyle='#15283c';ctx.fillRect(x-.95,z+dir*2.89,1.9,.13);
     ctx.fillStyle='#9aacbb';ctx.fillRect(x-.85,z+dir*2.89,1.7,.035)
    }
    ctx.fillStyle=x<0?'#5dfada':'#e799ff';
    for(let s of [-1,1])ctx.fillRect(x-1.1,z+s*3.46,2.2,.11)
   }
   for(let x of [-40,-17,-8,0,8,17,40]){
    ctx.save();ctx.translate(x,Math.abs(x)>32?z*.55:z);
    ctx.rotate(Math.abs(x)>32?Math.atan(-Math.sign(x)*z/20):0);
    ctx.beginPath();ctx.moveTo(-.6,-1.35);ctx.lineTo(.5,0);ctx.lineTo(-.6,1.35);
    ctx.lineWidth=.28;ctx.strokeStyle='#e0f3ff99';ctx.stroke();ctx.restore()
   }
   ctx.save();ctx.translate(-34,z*.85);ctx.rotate(Math.atan(z/20)+PI/2);
   ctx.fillStyle='#eef8ff';ctx.font='bold 1.25px sans-serif';ctx.textAlign='center';ctx.fillText(titles[lanes.indexOf(z)],0,0);ctx.restore()
  }
  const rand=(()=>{let n=58;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)})();
  for(let i=0;i<42000;i++){
   ctx.fillStyle=rand()<.5?'#0a203a26':'#eff7fd20';
   ctx.fillRect(rand()*128-64,rand()*64-32,.06+rand()*.16,.07)
  }
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=8;
  return new T.MeshStandardMaterial({map:tx,roughness:.61,metalness:.23})
 }
 function arena({add,addBox,flagPole,glow,mat,BOX,sr}){
  const ground=new T.Mesh(new T.PlaneGeometry(128,64),floor());
  ground.rotation.x=-PI/2;ground.position.y=.022;ground.receiveShadow=true;add(ground);
  const beam=(x,y,z,w,h,d,c)=>{let m=new T.Mesh(BOX,glow(c));m.position.set(x,y,z);m.scale.set(w,h,d);add(m)};
  const arch=new T.TorusGeometry(6.5,.38,7,44,PI),trim=new T.TorusGeometry(5.97,.06,5,44,PI);
  const plate=new T.PlaneGeometry(5.2,1.12);
  const plates=titles.map((name,i)=>{
   const c=document.createElement('canvas');c.width=512;c.height=112;
   const g=c.getContext('2d');
   g.fillStyle='#12203b';g.fillRect(0,0,512,112);
   g.fillStyle='#eeae55';g.fillRect(0,0,106,112);
   g.font='bold 62px sans-serif';g.fillStyle='#0d1827';g.fillText('0'+(i+1),16,79);
   g.fillStyle='#f0faff';g.fillText(name,152,79);
   g.fillStyle='#85c7ee';g.fillRect(452,27,42,7);g.fillRect(452,46,42,7);
   const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
   return new T.MeshBasicMaterial({map:tx,toneMapped:false})
  });
  for(let t of teams){
   const s=-sign(t);flagPole(t,s*57);
   for(let z of lanes)for(let g of [arch,trim]){
    const m=new T.Mesh(g,g===trim?glow(ink[t]):mat(0x29394d));
    m.rotation.y=PI/2;m.position.set(31*s,0,z);add(m)
   }
   for(let i=0;i<3;i++)for(let face of [-1,1]){
    const signboard=new T.Mesh(plate,plates[i]);
    signboard.rotation.y=face*PI/2;signboard.position.set(s*31+face*.41,6.1,lanes[i]);add(signboard)
   }
   for(let j of [-1,1]){
    for(let [x,w,h] of [[19,13,4.4],[5,4,2.8],[38,2,1.2]]){
     const z=j*(x===38?23:11);
     addBox(s*x,z,w,4,h,0x26364b,{});
     beam(s*x,h-.36,z,w+.02,.095,4.06,ink[t])
    }
    for(let z of [4.8,17.2,26.8]){
     addBox(11*s,j*z,3,1.6,1.35,0x465772,{});
     beam(11*s,1.18,j*z,3.03,.055,1.63,ink[t])
    }
    for(let z of [11,24]){
     addBox(s*53,z*j,4,5,8,0x222d42,{});
     beam(s*50.97,4,z*j,.15,7.4,.32,ink[t])
    }
   }
  }
  const skyline=new T.InstancedMesh(new T.CylinderGeometry(.25,1,1,5),mat(0x526385,true),104);
  const p=new T.Object3D();
  for(let j=0;j<104;j++){
   const a=j*PI*2/104,r=1+sr()*.32,h=12+sr()*36;
   p.position.set(72*r*Math.cos(a),h*.4,48*r*Math.sin(a));p.rotation.set(.14*sr(),a,.22*sr()-.11);
   p.scale.set(3+sr()*5,h,5);p.updateMatrix();skyline.setMatrixAt(j,p.matrix)
  }
  add(skyline);
  // Repeated buttresses, inset strips and expansion joints in a single draw.
  const ribs=new T.InstancedMesh(BOX,mat(0x0d1928),112);
  let count=0;
  function rib(x,y,z,w,h,d){
   p.position.set(x,y,z);p.rotation.set(0,0,0);p.scale.set(w,h,d);p.updateMatrix();ribs.setMatrixAt(count++,p.matrix)
  }
  for(let side of [-1,1]){
   for(let x=-56;x<=56;x+=7)rib(x,3.47,side*31.96,.55,6.6,.35);
   for(let dir of [-1,1]){
    for(let x of [13,16,19,22,25])rib(x*dir,2,11*side,.22,4,4.25);
    for(let x of [5,19])for(let h of [.5,1.88])rib(x*dir,h,11*side,x===5?4.08:13.08,.12,4.08)
   }
  }
  ribs.count=count;add(ribs);
  for(let s of [-1,1]){
   addBox(0,s*32.45,120,.9,7,0x21304a,{notrim:true});
   beam(0,6.9,s*31.97,120,.17,.16,0xffcb7a);
   beam(0,.35,s*31.97,120,.09,.16,0x82baff)
  }
 }
 function start({add,mat,glow,hitMeshes,units,P,score,msg,puff,ringFx,$,quality=()=> 'balanced'}){
  const root=add(new T.Group());root.name='Core Rush';
  const R={relays:{m:[],a:[]},cores:{},drones:[],wave:0,next:0,elapsed:0,root};
  const objects=[],shapes=new Set(),owned=new Set();
  const shape=g=>(shapes.add(g),g);
  const gem=shape(new T.OctahedronGeometry(1)),hoop=shape(new T.TorusGeometry(1,.023,6,48));
  const disk=shape(new T.CylinderGeometry(1,.92,.25,12)),orb=shape(new T.IcosahedronGeometry(.62,0));
  const shell=shape(new T.SphereGeometry(3.6,20,14)),ring=shape(new T.RingGeometry(.94,1,64));
  const art29=window.PF29?.enabled;
  // The original octahedron remains the target. Flat normals, per-face mineral tint
  // and a restrained travelling vein give it readable facets without changing aim.
  const crystal=PF29.art(()=>shape(gem.clone())),colors=[];
  for(let i=0;i<crystal.attributes.position.count;i++){
   const k=[.7,1,.82,.94,.66,.91,.76,1.05][Math.floor(i/3)%8];colors.push(k,k,k)
  }
  crystal.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const edgeShape=PF29.art(()=>shape(new T.EdgesGeometry(gem)));
  const labels=['SHIELDED','HOLD RING','CONTESTED','OVERLOADING','OFFLINE','CORE OPEN'];
  let labelTexture=null;
  if(art29){
   const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const ctx=cv.getContext('2d');
   for(let i=0;i<labels.length;i++){
    const y=i*80;ctx.fillStyle='#102337';ctx.fillRect(0,y,1024,76);
    ctx.fillStyle=i===2?'#ffcb83':'#e9faff';ctx.font='bold 44px sans-serif';ctx.textAlign='center';
    ctx.fillText(labels[i],512,y+53);ctx.fillStyle='#8eacbc';ctx.fillRect(0,y+72,1024,3)
   }
   labelTexture=PF29.art(()=>new T.CanvasTexture(cv));labelTexture.encoding=T.sRGBEncoding
  }
  function part(parent,g,m,x,y,z,k=1){
   const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.setScalar(k);parent.add(o);return o
  }
  function objective(team,i){
   const core=i===-1,s=-sign(team),x=s*(core?46:26),z=core?0:lanes[i],r=core?7:5.8;
   const group=new T.Group();group.position.set(x,0,z);root.add(group);
   const c=glow(ink[team]),dark=mat(0x18263a,true);
   const pedestal=part(group,disk,dark,0,.12,0);pedestal.scale.set(2.1,.89,2.1);
   const live=new T.Group();group.add(live);
   const column=part(live,gem,c,0,core?4.8:3.5,0);column.scale.set(core?1.8:.91,core?2.7:1.65,core?1.8:.91);
   const rotor=part(live,hoop,c,0,column.position.y,0,core?3:1.95);
   const band=part(live,ring,c,0,.06,0,r);band.rotation.x=-PI/2;
   const hp=part(live,hoop,c,0,core?8:5.8,0,1.5);hp.rotation.x=PI/2;
   let shield=null;
   if(core){
    const m=new T.MeshBasicMaterial({color:ink[team],wireframe:true,transparent:true,opacity:.23,depthWrite:false});
    owned.add(m);shield=part(live,shell,m,0,4.8,0)
   }
   const obj={team,core,i,x,z,r,hp:100,alive:true,crystal:true,charge:0,y:column.position.y-1.2,sc:1,
    live,column,rotor,band,hpRing:hp,shield,pressure:false};
   if(art29)PF29.art(()=>{
    const uniforms={pfRushClock:{value:0},pfRushState:{value:0},pfRushHp:{value:1}};
    const mineral=new T.MeshPhongMaterial({color:ink[team],emissive:ink[team],emissiveIntensity:.13,
     vertexColors:true,flatShading:true,shininess:105,specular:0xe2f5ff});owned.add(mineral);
    mineral.onBeforeCompile=sh=>{
     T.Material.prototype.onBeforeCompile.call(mineral,sh);
     Object.assign(sh.uniforms,uniforms);
     sh.vertexShader='varying vec3 rushLocal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrushLocal=position;');
     sh.fragmentShader='varying vec3 rushLocal;uniform float pfRushClock,pfRushState,pfRushHp;\n'+sh.fragmentShader;
     sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float vein=pow(max(0.,sin(rushLocal.y*19.+rushLocal.x*7.-pfRushClock*(1.8+pfRushState))),22.);
      float sweep=pow(max(0.,sin(rushLocal.y*3.-pfRushClock*1.7)),16.);
      totalEmissiveRadiance+=diffuseColor.rgb*(vein*.28+sweep*.16)*(1.+pfRushState*.6);
      diffuseColor.rgb*=.83+.17*pfRushHp;
     `)
    };
    mineral.customProgramCacheKey=()=> 'rush29-mineral';column.geometry=crystal;column.material=mineral;
    const lineMat=new T.LineBasicMaterial({color:0xc7faff,transparent:true,opacity:.28});owned.add(lineMat);
    const edges=new T.LineSegments(edgeShape,lineMat);edges.raycast=()=>{};column.add(edges);
    const labelGeo=shape(new T.PlaneGeometry(core?6:4.5,core?.55:.43));
    const labelMat=new T.MeshBasicMaterial({map:labelTexture,toneMapped:false,side:T.DoubleSide});owned.add(labelMat);
    const label=part(group,labelGeo,labelMat,0,core?8.7:6.25,0);label.raycast=()=>{};
    obj.visual29={uniforms,edges,label,state:'',labelGeo};
   });
   if(team!==P.team){column.userData.u=obj;hitMeshes.push(column)}
   objects.push(obj);return obj
  }
  for(let team of teams){
   R.relays[team]=lanes.map((z,i)=>objective(team,i));R.cores[team]=objective(team,-1);
   const roster=units.filter(u=>u.team===team&&!u.isPlayer);
   roster.forEach((u,i)=>{u.lane=[0,2,1][i%3];u.role=i});
   // Two waves can overlap. Recycle their actors and hit volumes across the match.
   for(let i=0;i<12;i++){
    const g=new T.Group();root.add(g);g.visible=false;
    const hull=part(g,orb,mat(team==='m'?0x157f81:0x7c3b99,true),0,0,0);
    const light=part(g,hoop,glow(ink[team]),0,0,0,.74);light.rotation.x=PI/2;
    part(g,gem,glow(ink[team]),0,.73,0,.19);
    const d={g,light,team,alive:false,drone:true,sc:.69,x:0,z:0,y:0,hp:0,maxHp:64,maxSh:0,sh:0};
    hull.userData.u=d;if(team!==P.team)hitMeshes.push(hull);R.drones.push(d)
   }
  }
  const exposed=t=>R.relays[t].some(o=>!o.hp);
  function present(o){
   const v=o.visual29;if(!v)return;
   const locked=o.core&&!exposed(o.team),down=!o.hp;
   const state=down?'down':locked?'shielded':o.contested?'contested':o.charge>0?'overloading':o.core?'open':'hold';
   const row={shielded:0,hold:1,contested:2,overloading:3,down:4,open:5}[state];
   if(v.state!==state){
    v.state=state;v.label.userData.state=state;
    const uv=v.labelGeo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,1-(row*80+(i<2?0:76))/512);
    uv.needsUpdate=true;
   }
   v.label.rotation.set(P.pitch||0,P.yaw||0,0,'YXZ');
   v.label.material.color.set(down?0x83909b:state==='contested'?0xffcf8b:ink[o.team]);
   v.edges.visible=quality()!=='low';
   // Low exchanges the old overhead hoop for a state label: no extra draw per objective.
   o.hpRing.visible=quality()!=='low';
   v.uniforms.pfRushClock.value=R.elapsed;v.uniforms.pfRushState.value=o.pressure?1:0;v.uniforms.pfRushHp.value=o.hp/100;
   // Pressure breathes through the hovering rotor; the capture boundary stays exact.
   o.rotor.scale.setScalar((o.core?3:1.95)*(o.pressure?1+.025*Math.sin(R.elapsed*3):1));
  }
  function release(){
   R.wave++;R.next=16;
   for(let t of teams)for(let i=0;i<3;i++)for(let j of [-1,1]){
    const d=R.drones.find(v=>!v.alive&&v.team===t);if(!d)continue;
    Object.assign(d,{alive:true,hp:64,i,offset:j*.94,x:-sign(t)*42,z:lanes[i]*.3125+j*.94,age:0,frozen:0});
    d.g.visible=true;position(d)
   }
  }
  function position(d){
   d.y=.97+.15*Math.sin(R.elapsed*3+d.offset);d.g.position.set(d.x,d.y,d.z);
   d.light.rotation.y=R.elapsed*1.8;d.light.rotation.x=1.35+.21*Math.sin(R.elapsed*4)
  }
  function hurt(d,n){
   if(!d.alive||n<=0)return false;
   d.hp=Math.max(0,d.hp-n);
   if(!d.hp){d.alive=d.g.visible=false;puff(d.g.position.clone(),5,ink[d.team],2);return true}
   return false
  }
  function drones(dt){
   for(const d of R.drones)if(d.alive){
    d.age+=dt;if(d.age>31){hurt(d,100);continue}
    const t=d.team,s=sign(t),enemy=other(t),o=R.relays[enemy][d.i],u=s*d.x;
    let damage=0,boost=0;
    for(const b of units)if(near(b,d,8)){
     if(b.team===t)boost+=b===P?2:1;else damage+=b===P?14:7
    }
    const contact=R.drones.find(v=>v.alive&&v.team!==t&&dist(d,v)<4.5);
    if(contact)damage+=11;
    if(hurt(d,dt*damage/(1+.5*boost)))continue;
    const end=o.hp?23:43;
    d.frozen=Math.max(0,d.frozen-dt);
    const step=(contact?0:dt*(4.85+.5*Math.min(2,boost))*(d.frozen?.4:1));
    const next=Math.min(end,u+step);
    d.x=s*next;d.z=lanes[d.i]*Math.min(1,(47-Math.abs(next))/16)+d.offset;
    if(next>=end)hurt(d,dt*10);
    position(d)
   }
  }
  function charge(o,n,a){
   if(a===P&&o.alive&&near(P,o,o.r)&&(!o.core||exposed(o.team)))o.charge=Math.min(.85,o.charge+n*.004);
   return false
  }
  function updateObjective(o,dt){
   if(!o.hp)return;
   o.rotor.rotation.set(.4,R.elapsed*.83,.18);o.column.rotation.y=R.elapsed;
   if(o.shield){o.shield.visible=!exposed(o.team);if(o.shield.visible)return}
   let attack=0,guard=0,escorts=0;
   for(const u of units)if(near(u,o,o.r)){
    if(u.team===o.team)guard++;else attack+=u===P?1.65:1
   }
   for(const d of R.drones)if(d.team!==o.team&&near(d,o,o.r))escorts++;
   const charged=near(P,o,o.r)&&o.charge>0;
   o.charge=Math.max(0,o.charge-dt);
   const rate=Math.max(0,Math.min(3.4,attack)+escorts*.76-guard*1.2)+(charged?.95:0);
   o.column.scale.x=o.column.scale.z=(o.core?1.8:.91)*(charged?1.2:1);
   o.pressure=rate>0;o.contested=guard>0&&attack+escorts>0;
   o.hp=Math.max(0,o.hp-rate*dt*(o.core?2.1:3.25));
   o.hpRing.scale.setScalar(.25+o.hp*.014);
   if(!o.hp){
    o.alive=o.live.visible=false;ringFx(new T.Vector3(o.x,.6,o.z),o.r,ink[o.team]);
    if(!o.core)msg(titles[o.i]+' RELAY DOWN',o.team===P.team?'Defend our core!':'Move into the enemy core ring',o.team===P.team?'#ffb26d':'#77ffdd')
   }
  }
  function update(dt){
   R.elapsed+=dt;R.next-=dt;if(R.next<=0)release();
   drones(dt);for(let o of objects)updateObjective(o,dt);
   for(let o of objects)present(o);
   for(let t of teams)score[t]=Math.ceil(R.cores[t].hp);
   return !score.m||!score.a
  }
  function outcome(){
   const hp=t=>Math.ceil(R.cores[t].hp),rel=t=>Math.round(R.relays[t].reduce((n,o)=>n+o.hp,0));
   const diff=hp('m')-hp('a')||rel('m')-rel('a');
   return {winner:diff>0?'m':diff<0?'a':null,text:'Cores '+hp('m')+'% / '+hp('a')+'%'+(hp('m')===hp('a')?' · Relay health '+rel('m')+' / '+rel('a'):'')}
  }
  // Rejoin the assigned lane from spawn. A reserve returns through its lane if the core is threatened.
  function steer(b){
   const s=sign(b.team),x=b.x*s,i=b.lane,goal=R.relays[other(b.team)][i];
   const home=R.cores[b.team],back=b.role<1&&exposed(b.team)&&
    (home.pressure||units.some(u=>u.team!==b.team&&near(u,home,18)));
   const end=back?-46:goal.hp?26:46;
   const nx=x+Math.sign(end-x)*Math.min(4,Math.abs(end-x));
   const z=lanes[i]*Math.max(0,Math.min(1,(47-Math.abs(nx))/16));
   const j=(b.role%2?1:-1)*.88;
   return {x:nx*s,z:z+j,stop:Math.abs(end-x)<1.4&&Math.abs(b.z-z-j)<2.3}
  }
  let last='';
  function hud(){
   const friendly=R.relays.m,enemy=R.relays.a,here=P.z<-11?0:P.z>11?2:1;
   const local=objects.find(o=>o.hp&&near(P,o,o.r));
   let hint='Escort drones to a purple ring';
   if(exposed('a'))hint='Push through an open lane to the core';
   if(local&&local.team==='a')hint=local.shield?.visible?'Break a relay first':local.contested?'Contested · clear the ring':(local.charge?'Overloading · ':'Hit crystal · ')+Math.ceil(local.hp)+'%';
   if(R.cores.m.pressure)hint='Our core is falling · return to defend';
   if(local?.team==='m'&&local.contested)hint='Defend this ring';
   const pct=o=>o.hp?Math.ceil(o.hp):'×';
   const s=titles.map((k,i)=>(here===i?'▸':'')+k+' '+pct(friendly[i])+'/'+pct(enemy[i]));
   const key=s.join()+'|'+hint;
   if(last!==key){last=key;s.forEach((v,i)=>{$('rush'+i).textContent=v;$('rush'+i).classList.toggle('focus',i===here)});$('rushHint').textContent=hint}
   $('sT').lastChild.textContent='WAVE '+(R.wave+1)+' · '+Math.ceil(R.next)+'s';
  }
  function radar(dot){
   for(let o of objects)if(o.hp)dot(o.x,o.z,o.team==='m'?'#58ffd3':'#dc88ff',o.core?5:3.5,o.core);
   for(let d of R.drones)if(d.alive)dot(d.x,d.z,d.team==='m'?'#58ffd3':'#dc88ff',1.8)
  }
  function clear(){
   $('rushHud').hidden=true;
   for(let i=hitMeshes.length-1;i>=0;i--)if(hitMeshes[i].userData.u?.drone||hitMeshes[i].userData.u?.crystal)hitMeshes.splice(i,1);
   if(root.parent)root.parent.remove(root);
   for(let g of shapes)g.dispose();for(let m of owned)m.dispose()
   if(labelTexture)labelTexture.dispose();
  }
  $('sM').lastChild.textContent='OUR CORE %';$('sA').lastChild.textContent='FOE CORE %';
  $('rushHud').hidden=false;release();score.m=score.a=100;for(let o of objects)present(o);
  return Object.assign(R,{update,steer,outcome,hud,radar,clear,hurt,charge,exposed})
 }
 return {map,mode,arena,start}
})();
