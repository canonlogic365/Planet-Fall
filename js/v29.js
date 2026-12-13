/* Planetfall v29 / Living worlds. Render data only; independent art seed.
 * Two indexed environment draws at every quality. No colliders, lights, assets or game RNG.
 */
window.PF29=(()=>{
 const T=THREE,{sin,cos,PI,abs,min,max}=Math,TAU=PI*2;
 const enabled=!['v22','v23','v25','v26','v28'].includes(new URLSearchParams(location.search).get('visual'));
 const styles={
  mesa:[0x9c674d,0xf0af79,'Sediment shelves'],city:[0x596977,0xffcc91,'Reclaimed masonry'],
  frost:[0x718fa6,0x9eeaff,'Ice seams'],jungle:[0x52775f,0x91dba3,'Carved temple'],
  acres:[0x8b784f,0xffd586,'Farm joinery'],gorge:[0x718b8d,0x90e7f1,'Bastion inlays'],
  docks:[0x617885,0xffc375,'Container hardware'],neon:[0x526c7b,0x66e8ee,'Market frontage'],
  ironworks:[0x79695a,0xff9a55,'Foundry plates'],outpost:[0x879996,0xffcc91,'Polar rivets'],
  relic:[0xa89167,0x82e6cf,'Valley inscriptions'],tidal:[0x788b80,0xffdda0,'Salt-worn stone'],
  dropzone:[0x688678,0xa5e5d1,'Island terraces'],court:[0x64788c,0xb8eaff,'Arena ribbons'],
  prism:[0x516b83,0xa6def3,'Prism conduits']
 };
 let current=null;
 class Batch{
  constructor(){this.p=[];this.c=[];this.i=[];this.shards=[];this.seams=[]}
  triangle(a,b,c,col,k=1){
   const n=this.p.length/3,C=new T.Color(col).convertSRGBToLinear().multiplyScalar(k);
   for(const p of [a,b,c]){this.p.push(...p);this.c.push(C.r,C.g,C.b)}
   this.i.push(n,n+1,n+2)
  }
  face(a,b,c,d,col,k=1){
   const n=this.p.length/3,C=new T.Color(col).convertSRGBToLinear().multiplyScalar(k);
   for(const p of [a,b,c,d]){this.p.push(...p);this.c.push(C.r,C.g,C.b)}
   this.i.push(n,n+1,n+2,n,n+2,n+3)
  }
  box(x,y,z,w,h,d,col){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,a=z-d/2;
   this.face([l,b,f],[r,b,f],[r,t,f],[l,t,f],col,.85);
   this.face([r,b,a],[l,b,a],[l,t,a],[r,t,a],col,.69);
   this.face([l,b,a],[l,b,f],[l,t,f],[l,t,a],col,.73);
   this.face([r,b,f],[r,b,a],[r,t,a],[r,t,f],col,.92);
   this.face([l,t,f],[r,t,f],[r,t,a],[l,t,a],col,1.13);
   this.face([l,b,a],[r,b,a],[r,b,f],[l,b,f],col,.5)
  }
  shard(x,y,z,r,h,col,angle=0){
   const tip=[x+r*.18,y+h,z],foot=[x,y-.2,z],ring=[];
   const start=this.i.length;
   for(let i=0;i<5;i++){
    const a=i*TAU/5+angle;ring.push([x+cos(a)*r,y+h*.25,z+sin(a)*r])
   }
   for(let i=0;i<5;i++){
    const a=ring[i],b=ring[(i+1)%5];
    this.triangle(foot,a,b,col,.66+i*.12);
    this.triangle(tip,b,a,col,.66+i*.12)
   }
   this.shards.push({start,count:this.i.length-start})
  }
  mineral(m,H,col,blockers){
   // Barycentric ribbons stay within real facets, including rotated/nonuniform rocks.
   // The small normal offset avoids z-fighting without adding a new cover silhouette.
   m.updateMatrix();const g=m.geometry,p=g.attributes.position,index=g.index,facets=[];
   const at=i=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m.matrix);
   const inward=new T.Vector3(-m.position.x,0,-m.position.z).normalize();
   for(let i=0;i<(index?index.count:p.count);i+=3){
    const a=at(i),b=at(i+1),c=at(i+2),n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if(n.y<-.45||n.y>.85)continue;
    const mix=(u,v,w)=>a.clone().multiplyScalar(u).addScaledVector(b,v).addScaledVector(c,w).addScaledVector(n,.018);
    const corners=[mix(.15,.75,.1),mix(.75,.15,.1),mix(.65,.15,.2),mix(.15,.65,.2)];
    if(corners.some(q=>q.y<H(q.x,q.z)+.08))continue;
    facets.push({n,corners,score:n.dot(inward)-abs(n.y)*.3})
   }
   facets.sort((a,b)=>b.score-a.score);const selected=[],ray=new T.Raycaster();
   for(const f of facets){
    if(selected.some(n=>n.dot(f.n)>.99))continue;
    // Mesa shelves and nearby cover can enclose a valid source facet. Only spend
    // geometry on patches with an unobstructed exterior view at every corner.
    if(f.corners.some(p=>{
     ray.set(p.clone().addScaledVector(f.n,8),f.n.clone().negate());ray.far=7.998;
     return ray.intersectObjects(blockers,false).length>0
    }))continue;
    // Reverse the barycentric ordering to keep the exposed face outward.
    this.seams.push(this.p.length/3);
    this.face(...f.corners.slice().reverse().map(q=>q.toArray()),col);
    selected.push(f.n);if(selected.length===3)break
   }
  }
  mesh(material,name){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();
   g.userData.shards=this.shards;g.userData.seams=this.seams;
   const m=new T.Mesh(g,material);m.name=name;m.raycast=()=>{};m.receiveShadow=true;return m
  }
 }
 // Three.js UUID creation also reads Math.random. Scope those synchronous render
 // allocations to an art generator so adding a mesh cannot advance gameplay RNG.
 let uuidSeed=0x29faca;
 function art(fn){
  const random=Math.random;
  Math.random=()=>((uuidSeed=Math.imul(uuidSeed,1664525)+1013904223>>>0)/4294967296);
  try{return fn()}finally{Math.random=random}
 }
 function add(...args){return art(()=>build(...args))}
 function build(id,M,world,H,boxes,items,geo){
  if(!enabled||!styles[id])return;
  const [stone,accent,theme]=styles[id],a=new Batch(),b=new Batch();
  let seed=M.seed^0x29ab51;const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const urban=['city','neon','docks','ironworks','outpost','acres'].includes(id);
  // Hardware sits on existing cover faces, below its silhouette. Door gaps stay open.
  let decorated=0;
  for(const c of boxes){
   const w=c.x1-c.x0,d=c.z1-c.z0,h=c.top-c.y0,x=(c.x0+c.x1)/2,z=(c.z0+c.z1)/2;
   if(w<2||d<1||h<1||h>18||w>30||d>25)continue;
   if(decorated>=24)continue;
   if(id==='prism'){
    for(let s of [-1,1]){
     a.box(x,c.top-.2,z+s*(d/2+.012),w*.93,.24,.035,0x263a50);
     for(let k=-1;k<=1;k++)b.box(x+k*w*.23,c.top-.2,z+s*(d/2+.035),w*.13,.035,.018,accent)
    }
   }else if(id==='neon'){
    // The original shop fronts live at z=+/-18. Work above their doors and signs.
    if(abs(z)<19||abs(z)>25||w<6||d<6)continue;
    const s=Math.sign(z),front=z-s*(d/2+.32),top=c.top;
    a.box(x,top-.08,front,w+.04,.16,.16,stone);
    for(let k=-2;k<=2;k++){
     a.box(x+k*w*.18,top-.56,front,.065,.8,.06,0x203544);
     b.box(x+k*w*.18,top-.29,front-s*.06,w*.105,.075,.025,k%2?0xffbd87:accent)
    }
    // Flush rooftop grilles sit just above the existing roof trim.
    a.box(x,top+.083,z,w*.38,.025,d*.38,0x2d4654);
    for(let k=-2;k<=2;k++)a.box(x+k*.22,top+.105,z,.08,.025,d*.31,stone);
    b.box(x,top-.17,front-s*.1,w*.8,.03,.025,0xf185a4)
   }else{
    for(let s of [-1,1]){
     const Z=z+s*(d/2+.018),row=c.y0+min(h*.26,.75);
     a.box(x,row,Z,w*.91,.09,.035,stone);
     if(urban){
      for(let k of [-1,1]){
       a.box(x+k*w*.42,c.y0+h*.51,Z,.09,h*.82,.035,stone);
       for(let j=1;j<=3;j++)b.box(x+k*w*.42,c.y0+h*j/4,Z+s*.023,.04,.045,.02,accent)
      }
     }else{
      // Broken inset courses and small corner runes, rather than freestanding props.
      for(let k=-1;k<=1;k++){
       a.box(x+k*w*.27,c.top-.26,Z,w*.19,.065,.035,stone);
       if(id==='gorge'||id==='relic'||id==='jungle')b.box(x+k*w*.27,c.top-.38,Z+s*.023,.07,.16,.02,accent)
      }
     }
    }
   }
   decorated++;
  }
  if(id==='prism'){
   // Conduits track the lane edges. Their height is below a boot, their interior is clear.
   for(let z of [-22,0,22])for(let s of [-1,1])for(let x=-28;x<=28;x+=4){
    a.box(x,.046,z+s*4.12,3.65,.045,.16,0x1c2d41);
    b.box(x,.073,z+s*4.12,1.8,.014,.055,x<0?0x58ffd3:0xde84ff)
   }
   for(let s of [-1,1])for(let x=-49;x<=49;x+=7){
    a.box(x,1.4,s*31.92,2.7,1.7,.065,0x354c64);
    for(let k=-1;k<=1;k++)a.box(x+k*.61,1.4,s*31.87,.21,1.25,.04,0x17283e);
    b.box(x,2.35,s*31.86,2.3,.05,.025,accent)
   }
  }else if(id==='neon'){
   // Inset curb mosaics, warm/cool segmented reflections and high market pennants.
   for(let s of [-1,1])for(let x=-33;x<=33;x+=3){
    const z=s*16.82,y=H(x,z);
    a.box(x,y+.025,z,2.7,.026,.22,0x344c58);
    for(let k=0;k<3;k++)b.box(x+k*.21,y+.043,z-s*(.2+k*.19),.12,.008,.05,k%2?0xf6bb91:0x559dba)
   }
   for(let s of [-1,1])for(let x of [-28,-7,14,28]){
    a.box(x,7.6,s*18.1,.09,2.1,.14,0x344856);
    for(let k=0;k<3;k++){
     b.box(x+.35,8.25-k*.44,s*18.09,.57,.24,.025,k%2?0xffc48d:0x68d4da);
     a.box(x+.5,8.25-k*.44,s*18.05,.055,.16,.04,0x293c49)
    }
   }
  }else if(id==='court'){
   // Arena fascia above the perimeter boards: no new field geometry.
   for(let s of [-1,1])for(let x=-30;x<=30;x+=3){
    a.box(x,7.7,s*24.7,2.75,.68,.12,0x293b53);
    b.box(x,7.7,s*24.61,1.9,.1,.035,x<0?0x75dcb8:0xc89ef0);
    a.box(x+.9,7.7,s*24.56,.09,.36,.035,stone)
   }
  }else{
   // Mineral ribbons follow exposed rock facets instead of crossing their interiors.
   world.updateMatrixWorld(true);const blockers=items.filter(m=>m.isMesh);let rocks=0;
   for(const m of items)if(m.geometry===geo.rockG&&m.scale.y>.6&&rocks++<36){
    a.mineral(m,H,stone,blockers)
   }
   // Scenic signatures stay beyond the playable boundary; terrain lines hug the ground.
   const radius=(M.bound||82)+8;
   for(let s of [-1,1])for(let i=-5;i<=5;i++){
    const x=i*radius*.17,z=s*(radius+R()*5),y=H(x,z),r=1.3+R()*1.2;
    if(['mesa','relic','gorge','frost','dropzone'].includes(id)){
     a.shard(x,y-.7,z,r,2.5+R()*4,stone,R()*TAU);
     if(id==='frost')b.shard(x,y,z,r*.27,1.6,0x86bdcd);
     if(id==='relic')b.box(x,y+1.8,z,r*.42,.09,r*.42,accent)
    }else if(id==='jungle'||id==='tidal'){
     a.box(x,y+.5,z,r*1.5,1,r,stone);
     a.box(x,y+1.08,z,r*1.25,.16,r*.82,0x9baf8a);
    }else if(id==='acres'){
     a.box(x,y+1,z,.17,2,.2,stone);a.box(x+2,y+1,z,4,.12,.12,0xab9770)
    }else if(id==='outpost'){
     a.box(x,y+.5,z,3,.9,1.1,0x81949b);a.box(x,y+1,z,3.2,.15,1.25,0xc5d5d9)
    }else if(id==='ironworks'){
     a.box(x,y+3,z,1.6,6,1.8,0x4a5058);b.box(x,y+5.6,z-s*.92,.95,.16,.04,accent)
    }else if(id==='docks'||id==='city'){
     a.box(x,y+2,z,3,4,2.5,stone);a.box(x,y+4.15,z,3.4,.3,2.8,0x344756)
    }
   }
  }
  const root=new T.Group();root.name='V29 / '+id;root.userData.theme=theme;world.add(root);
  const coat=new T.MeshPhongMaterial({vertexColors:true,shininess:19,specular:0x26303a});
  const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  root.add(a.mesh(coat,'V29 / surfaces'),b.mesh(lit,'V29 / inlays'));
  current={root};
 }
 function clear(){
  if(!current)return;
  for(const m of current.root.children){m.geometry.dispose();m.material.dispose()}
  current.root.removeFromParent?current.root.removeFromParent():current.root.parent?.remove(current.root);current=null
 }
 // Continuous phase and damped amplitude keep start/stop, strafe and airborne poses connected.
 // State lives outside simulation actors. Teleports and respawns discard old momentum.
 const motions=new WeakMap();
 function motion(u,dt){
  dt=min(.1,max(0,dt));let s=motions.get(u);
  if(!s){s={x:u.x,z:u.z,phase:0,speed:0,weight:0,air:0,land:0,ground:!!u.onGround,alive:u.alive!==false,forward:1,side:0};motions.set(u,s)}
  const teleport=Math.hypot(u.x-s.x,u.z-s.z)>5||s.alive!==(u.alive!==false);
  const speed=u.alive===false||u.drop||u.veh||u.zip?0:min(12,Math.hypot(u.sx||0,u.sz||0));
  const f=1-Math.exp(-dt*12);
  if(teleport){s.speed=s.weight=s.land=0;s.ground=!!u.onGround}
  s.speed+=(speed-s.speed)*f;s.weight+=((u.onGround?min(1,speed/3):0)-s.weight)*f;
  s.air+=((u.onGround?0:1)-s.air)*f;
  if(!s.ground&&u.onGround&&!teleport)s.land=min(1,.3+abs(s.vy||0)*.05);
  s.land*=Math.exp(-dt*12);
  const face=u.face??0,forward=((u.sx||0)*sin(face)+(u.sz||0)*cos(face))/(speed||1);
  const side=((u.sx||0)*cos(face)-(u.sz||0)*sin(face))/(speed||1);
  s.forward+=(max(-1,min(1,forward))-s.forward)*f;s.side+=(max(-1,min(1,side))-s.side)*f;
  s.phase+=dt*(4.6+min(7,s.speed)*1.25);
  s.stride=sin(s.phase)*min(.8,s.speed*.15)*s.weight;
  s.ground=!!u.onGround;s.vy=u.vy;s.x=u.x;s.z=u.z;s.alive=u.alive!==false;
  return s
 }
 function gait(u,dt){
  if(!enabled)return null;
  return motion(u,dt)
 }
 function frontier(u){
  if(!enabled||!u.frontier)return;
  const s=motions.get(u),a=u.frontier;if(!s||a.farMode)return;
  a.g.position.y-=s.land*.045;
  a.chest.rotation.z=-s.side*s.weight*.045;
  a.chest.rotation.x+=s.speed*.003-s.land*.05;
  for(let i=0;i<2;i++){
   a.legs[i].rotation.z=-s.side*s.weight*.09;
   a.legs[i].children[0].rotation.x+=s.land*.22;
  }
 }
 function reset(u){motions.delete(u)}
 function hands(rig,vm,dt,time,P,rel,kick){
  const s=rig.motion29||(rig.motion29={phase:0,pace:0,rush:0,land:0,ground:!!P.onGround,side:0});
  const f=1-Math.exp(-min(dt,.1)*11),speed=min(10,Math.hypot(P.sx||0,P.sz||0));
  const target=P.onGround&&!P.veh&&!P.drop&&!P.zip?min(1,speed/3):0;
  s.pace+=(target-s.pace)*f;s.rush+=((target&&P.sprintT>0&&!P.zoom?1:0)-s.rush)*f;
  s.side+=((((P.sx||0)*cos(P.yaw)-(P.sz||0)*sin(P.yaw))/10)-s.side)*f;
  s.phase+=dt*(6.5+speed*.64);
  if(!s.ground&&P.onGround)s.land=1;
  s.ground=!!P.onGround;s.land*=Math.exp(-dt*13);
  const bob=sin(s.phase),pace=s.pace;
  if(!P.zoom){
   vm.position.x+=bob*pace*.006-s.side*.006+sin(time*1.9)*.0014;
   vm.position.y+=abs(cos(s.phase))*pace*.008+cos(time*2.15)*.0019-s.land*.014-.009*s.rush;
   vm.rotation.z+=pace*bob*.019+.073*s.rush-s.side*.018
  }
  for(const [i,o] of rig.hands.entries()){
   o.pivot.rotation.x=rel*(i?.14:.52)+s.land*.045+pace*.029*bob;
   o.pivot.rotation.z=rel*(i?-.09:.25)+sin(time*1.95+i)*.019;
   o.palm.rotation.x=.024*bob*pace+.08*kick;
   o.fingers.rotation.z=(i?-1:1)*(.05+.12*rel+.044*kick);
   o.pivot.position.y=(i?-.046:-.034)-(i?.002:.029)*rel
  }
 }
 return {enabled,styles,add,clear,motion,gait,frontier,reset,hands,art}
})();
