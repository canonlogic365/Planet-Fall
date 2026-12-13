/* Planetfall v25 | Frontier suit. All dimensions in local scene units.
 * One indexed mesh per moving section. No imported assets or simulation state.
 */
window.PF25=(()=>{
 const T=THREE, pi=Math.PI,V=T.Vector3,cache=new Map(),kits=new Map();
 const steel=0x8798a4, carbon=0x212b35, rubber=0x10161d,cloth=0x36404a,edge=0xb2b9bd;
 const optics=[0xffac38,0x62ecff,0xff5753];
 const dye=(c,f)=>new T.Color(c).convertSRGBToLinear().multiplyScalar(f).convertLinearToSRGB().getHex();
 // Seeded cross-weave and worn edges. Only the local player needs a close-up material.
 const texels=new Uint8Array(128*128*4);let seed=178;
 for(let i=0;i<128*128;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const x=i%128,y=i>>7,v=Math.min(255,183+seed%55+((x+y)%4===0?20:0)+((x-y)%4===0?9:0));
  texels.set([v,v,v,255],i*4)
 }
 const weave=new T.DataTexture(texels,128,128,T.RGBAFormat);
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.generateMipmaps=true;
 weave.minFilter=T.LinearMipMapLinearFilter;weave.magFilter=T.LinearFilter;weave.needsUpdate=true;
 const metal=new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x242930});
 const soft=new T.MeshPhongMaterial({vertexColors:true,map:weave,shininess:12,specular:0x131920});
 const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const geo=new Map();
 function section(name,fn,material=metal){
  if(!cache.has(name)){
   const pos=[],norm=[],colors=[],uv=[],index=[];
   const a=new V(),b=new V(),c=new T.Color(),m=new T.Matrix4(),e=new T.Euler();
   function vert(x,y,z,nx,ny,nz,col,shade,u,v){
    pos.push(x,y,z);norm.push(nx,ny,nz);c.setHex(col).convertSRGBToLinear().multiplyScalar(shade);
    colors.push(c.r,c.g,c.b);uv.push(u,v)
   }
   function shape(g,x,y,z,w,h,d,col,rx=0,ry=0,rz=0){
    const p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv;
    m.makeRotationFromEuler(e.set(rx,ry,rz));
    const start=pos.length/3;
    for(let i=0;i<p.count;i++){
     a.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyMatrix4(m);
     b.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).transformDirection(m);
     const f=.8+.17*b.y+.1*b.z+.16*(p.getY(i)+.5);
     vert(a.x+x,a.y+y,a.z+z,b.x,b.y,b.z,col,f,t.getX(i),t.getY(i))
    }
    for(const i of g.index.array)index.push(start+i)
   }
   // Rounded rectangular panels with a narrow bevel on all twelve edges.
   function panel(x,y,z,w,h,d,col,rx,ry,rz){
    const key='panel';
    if(!geo.has(key)){
     const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal;
     for(let i=0;i<p.count;i++){
      const q=a.fromBufferAttribute(p,i);
      q.set(...q.toArray().map(f=>Math.sign(f)*(Math.abs(f)<.3?.38:.5)));
      b.copy(q).clampScalar(-.38,.38);q.sub(b).normalize();
      n.setXYZ(i,q.x,q.y,q.z);q.multiplyScalar(.12).add(b);p.setXYZ(i,q.x,q.y,q.z)
     }geo.set(key,g)
    }
    shape(geo.get(key),x,y,z,w,h,d,col,rx,ry,rz)
   }
   function form(x,y,z,w,h,d,col,rx,ry,rz){
    if(!geo.has('egg'))geo.set('egg',new T.SphereGeometry(.5,10,7));
    shape(geo.get('egg'),x,y,z,w,h,d,col,rx,ry,rz)
   }
   function strip(x,y,z,w,h,d,col,rx,ry,rz){
    if(!geo.has('block'))geo.set('block',new T.BoxGeometry(1,1,1));
    shape(geo.get('block'),x,y,z,w,h,d,col,rx,ry,rz)
   }
   // Tapered sections with octagonal or rounded contours, bottom to top.
   function shell(x,z,rings,col,count=12,round=.65){
    let start=pos.length/3;
    const sp=v=>Math.sign(v)*Math.pow(Math.abs(v),round);
    for(let j=0;j<rings.length;j++){
     const [y,w,d,shift=0,tint=1]=rings[j],lo=rings[Math.max(0,j-1)],hi=rings[Math.min(rings.length-1,j+1)];
     for(let k=0;k<=count;k++){
      let ang=2*pi*k/count,s=Math.sin(ang),t=Math.cos(ang);
      b.set(s,((lo[1]-hi[1])*s*s+(lo[2]-hi[2])*t*t)/Math.max(.001,hi[0]-lo[0]),t).normalize();
      vert(x+w*sp(s),y,z+shift+d*sp(t),b.x,b.y,b.z,col,tint*(.91+.09*t),k/count*3,j/(rings.length-1));
      if(k<count&&j>0){const p=start+j*(count+1)+k,u=p-count-1;index.push(u,u+1,p,p,u+1,p+1)}
     }
    }
    let end=start+(rings.length-1)*(count+1);
    for(let i=1;i<count-1;i++)index.push(start,start+i+1,start+i,end,end+i,end+i+1)
   }
   // Oriented capsule between joint centers.
   function link(start,end,radius,col){
    let A=new V(...start),B=new V(...end),delta=B.clone().sub(A),mid=A.clone().lerp(B,.5);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),delta.clone().normalize()));
    form(mid.x,mid.y,mid.z,radius*2,delta.length()+radius*1.25,radius*2,col,rot.x,rot.y,rot.z)
   }
   fn({panel,strip,shell,form,link});
   let g=new T.BufferGeometry();
   for(const [id,array,n] of [['position',pos,3],['normal',norm,3],['color',colors,3],['uv',uv,2]])g.setAttribute(id,new T.Float32BufferAttribute(array,n));
   g.setIndex(index);g.computeBoundingSphere();cache.set(name,g)
  }
  const mesh=new T.Mesh(cache.get(name),material);mesh.name=name;mesh.castShadow=material===metal;return mesh
 }
 function put(parent,o,x=0,y=0,z=0){o.position.set(x,y,z);parent.add(o);return o}
 function helmet(col,h){
  const dark=dye(col,.42),light=dye(col,1.55),shade=optics[h],w=h===2?.186:.165;
  const g=new T.Group();g.name=['Recon','Assault','Heavy'][h];
  put(g,section('shell/'+col+'/'+h,({panel,form,strip,shell})=>{
   shell(0,0,[[-.147,.104,.112,.02,.45],[-.119,w*.86,.144,.025,.67],[-.03,w,.17,.007,.81],[.084,w,.161],[.138,w*.85,.135,0,1.22],[.172,w*.58,.104],[.182,w*.37,.071]],col,16);
   panel(0,.018,.129,w*1.88,.15,.117,rubber,-.12);
   panel(0,.09,.141,w*1.92,.034,.135,dark,.04);
   strip(0,.099,.202,.218,.009,.022,light);
   panel(0,-.096,.15,h===2?.272:.189,.087,.09,dark,.2);
   for(let i=-2;i<=2;i++)strip(i*.025,-.091,.197,.013,.033,.008,rubber,.2);
   for(let j of [-1,1]){
    panel(j*w,-.009,.007,.055,.154,.155,carbon);
    panel(j*(w+.026),-.005,.008,.021,.121,.108,col);
    panel(j*.109,-.065,.146,.067,.136,.08,col,.08,j*.31,j*-.6);
    strip(j*.105,-.065,.19,.014,.072,.01,steel,.1,0,-.58*j);
    for(let k=0;k<3;k++)strip(j*(w+.038),.02-k*.02,.008,.009,.008,.064,rubber);
    if(h===1)panel(j*.044,.168,-.003,.043,.098,.279,dark,.08);
    if(h===2)panel(j*.144,-.078,.093,.09,.148,.188,col,.18,j*.15,j*.12)
   }
   if(h===0){
    panel(-.163,.09,.064,.062,.066,.119,carbon);
    strip(-.186,.157,-.068,.013,.201,.012,iron)
   }else if(h===1){
    panel(0,.164,.029,.053,.091,.28,col);
    strip(0,.21,.027,.016,.008,.2,light)
   }else panel(0,-.135,.143,.24,.068,.111,col,.22)
  }));
  put(g,section('lens/'+h,({strip,panel})=>{
   const v=h===0?.272:h===1?.232:.255;
   panel(0,.022,.187,v,h===2?.057:.085,.047,dye(shade,.55),-.13);
   strip(0,.036,.211,v*.92,.029,.003,shade,-.14);
   strip(-.018,.05,.212,v*.56,.007,.002,0xfff7db);
   for(let j of [-1,1])strip(j*.098,-.007,.209,.024,.006,.003,shade);
   if(h===0)panel(-.164,.091,.125,.035,.025,.01,0x91edff)
  },lit));return g
 }
 const iron=0x536575;
 function torso(col,h,field){
  const dark=dye(col,.44),hi=dye(col,1.4);
  return section((field?'field/':'torso/')+col+'/'+h,({panel,strip,form,shell,link})=>{
   shell(0,0,[[.79,.167,.108,0,.43],[.9,.202,.128],[1.12,.192,.125],[1.34,.244,.146],[1.47,.226,.118],[1.55,.124,.106]],cloth);
   shell(0,0,[[1.48,.126,.124],[1.54,.143,.125],[1.59,.108,.091]],carbon);
   shell(0,0,[[1.13,.19,.139,0,.5],[1.24,.237,.171],[1.405,.258,.169],[1.49,.174,.136,0,1.2]],col);
   panel(0,1.01,0,.42,.124,.296,rubber);
   for(let i=0;i<3;i++)panel(0,1.085+i*.058,.129,.338+i*.028,.06,.064,dark,-.07);
   panel(0,.959,.141,.121,.082,.05,steel);
   panel(0,.959,.169,.078,.043,.014,carbon);
   panel(0,1.273,-.197,.367,.435,.164,carbon);panel(0,1.28,-.28,.31,.364,.058,dark);
   for(let i=0;i<5;i++)strip(0,1.174+i*.051,-.313,.24,.016,.018,iron);
   for(let j of [-1,1]){
    panel(j*.116,1.345,.164,.206,.165,.056,col,.04,j*.2,j*.15);
    strip(j*.12,1.38,.195,.16,.012,.018,hi,0,j*.2,j*.15);
    panel(j*.172,1.438,.123,.061,.177,.05,carbon,-.34,j*.25,-j*.46);
    panel(j*.184,1.409,.158,.065,.051,.029,steel,0,0,-j*.4);
    panel(j*.164,.955,.115,.11,.163,.105,dark,0,j*.24);
    panel(j*.164,1.005,.17,.113,.061,.038,cloth,0,j*.24);
    strip(j*.163,.975,.19,.022,.052,.013,iron);
    panel(j*.207,1.302,-.169,.058,.32,.115,iron);
    // Layered shoulders, elbow, gauntlet and a closed glove.
    form(j*.302,1.373,0,.181,.293,.205,cloth,0,0,j*.18);
    link([j*.31,1.37,0],[j*.339,1.087,.067],.086,cloth);
    panel(j*.314,1.429,0,h===2?.225:.18,.19,.269,col,.1,0,j*.24);
    panel(j*.343,1.357,.01,.143,.079,.228,dark,.1,0,j*.24);
    strip(j*.317,1.459,.136,.117,.023,.013,0xe7e0c5,0,0,j*.24);
    form(j*.342,1.106,.056,.171,.168,.18,rubber);
    if(field)continue;
    link([j*.338,1.10,.062],[j*.342,.875,.135],.085,carbon);
    panel(j*.343,1.016,.125,.138,.201,.108,col,-.23,0,j*.044);
    panel(j*.339,.898,.132,.15,.055,.146,rubber,-.23);
    form(j*.34,.813,.144,.121,.185,.149,carbon);
    for(let i=0;i<4;i++)strip(j*.341,.761,.095+i*.031,.093,.061,.025,iron,-.16);
    link([j*.304,.846,.198],[j*.284,.783,.195],.024,cloth)
   }
   panel(0,1.308,.197,.065,.09,.039,carbon);
   for(let i=0;i<3;i++)strip(-.022+i*.022,1.31,.219,.009,.047,.012,0xcafcff,0,0,-.25);
  })
 }
 function leg(col,sign){
  const dark=dye(col,.48);
  const thigh=section('hip/'+col+'/'+sign,({panel,shell})=>{
   shell(0,0,[[-.43,.086,.09],[-.31,.107,.109],[-.13,.123,.124],[.014,.118,.107]],cloth);
   panel(0,-.213,.08,.167,.249,.087,dark,.11);
   panel(sign*.098,-.177,.012,.065,.185,.189,col,.09);
   for(let j of [-.293,-.119])panel(0,j,0,.244,.036,.23,carbon)
  });
  const shin=section('boot/'+col,({panel,shell,strip,form})=>{
   shell(0,0,[[-.388,.079,.097],[-.183,.104,.112],[0,.084,.098]],carbon);
   form(0,.005,.021,.206,.177,.197,carbon);
   panel(0,-.028,.109,.172,.164,.108,col,.13);
   panel(0,-.208,.082,.14,.23,.085,dark,.08);
   strip(0,-.187,.13,.033,.17,.014,col,.08);
   panel(0,-.36,0,.198,.16,.223,rubber);
   panel(0,-.411,.059,.209,.108,.347,carbon);
   panel(0,-.413,.18,.22,.098,.148,dark);
   panel(0,-.459,.059,.224,.042,.358,rubber);
   for(let i=0;i<3;i++)strip(0,-.303-i*.034,.119,.133,.013,.02,iron)
  });
  put(thigh,shin,0,-.423,0);
  return thigh
 }
 function suit(col,h,field=false){
  const g=new T.Group();g.name='Frontier / '+h;
  const chest=put(g,torso(col,h,field)),head=put(g,helmet(col,h),0,1.735,.013);
  const legs=[-1,1].map(s=>put(g,leg(col,s),s*.138,.91,0));
  for(const [i,limb] of legs.entries())limb.rotation.z=i?.055:-.055;
  return {g,chest,head,legs}
 }
 // The view rig is independent of the world skeleton. No changes to game timings.
 const handCache=new Map();
 function view(parent,col,h,compact){
  const id=[col,h].join('/');
  let rig=handCache.get(id);
  if(!rig){
   const g=new T.Group();g.name='Frontier / gloves';
   const hands=[];
   for(const side of [-1,1]){
    const left=side===-1,k=left?'L':'R';
    const pivot=put(g,new T.Group(),left?-.048:.034,left?-.034:-.046,left?-.124:.01);
    pivot.scale.setScalar(left?.74:.73);
    const sleeve=put(pivot,new T.Group());
    sleeve.quaternion.setFromUnitVectors(new V(0,1,0),new V(left?-.86:.67,left?-.27:-.54,1).normalize());
    put(sleeve,section('sleeve/'+id,({panel,strip,shell,form})=>{
     shell(0,0,[[-.013,.029,.027],[.018,.032,.032],[.048,.034,.033],[.091,.046,.041],[.127,.049,.043],[.154,.045,.042],[.164,.052,.046],[.21,.061,.049],[.235,.057,.046],[.269,.063,.054],[.345,.068,.058]],dye(col,.64),16,.79);
     for(let i=0;i<3;i++){
      const y=.157+i*.029,w=.048+i*.0035;
      shell(0,0,[[y,w,.045,0,.53],[y+.005,w+.006,.047,0,1.1],[y+.02,w+.003,.044]],dye(col,.8),12,.78)
     }
     shell(0,0,[[.011,.036,.033],[.016,.039,.036],[.041,.041,.037],[.049,.038,.034]],carbon);
     for(const y of [.016,.042])shell(0,0,[[y,.0398,.0366],[y+.002,.0398,.0366]],steel);
     panel(0,.099,.039,.073,.107,.022,col,.08);
     panel(0,.094,.052,.052,.079,.008,dye(col,.42),.08);
     for(let j of [-1,1]){
      panel(j*.04,.094,0,.016,.094,.075,col,0,0,-j*.104);
      for(let y of [.059,.128])form(j*.029,y,.051,.007,.007,.005,steel);
      for(let i=0;i<5;i++)strip(j*.048,.071+i*.009,.008,.006,.003,.037,carbon,0,.1,j*.03)
     }
     for(let i=0;i<4;i++)strip(0,.079+i*.009,.057,.041,.004,.004,iron,0,0,-.17)
    },soft));
    put(sleeve,section('cuff/'+h,({strip})=>{
     for(let j of [-1,1])for(let i=0;i<3;i++)strip(j*.041,.024+i*.005,0,.002,.002,.021-i*.003,optics[h]);
     strip(0,.053,.052,.032,.003,.004,optics[h])
    },lit));
    const palm=put(pivot,new T.Group());
    if(!left)palm.rotation.z=.87;
    const sx=-side;
    put(palm,section('palm/'+k+id,({panel,form,link,strip})=>{
      link([0,0,0],[sx*.049,.005,-.033],.031,carbon);
      form(sx*.035,.004,-.031,.069,.051,.088,cloth,0,-sx*.36);
      panel(sx*.024,.012,-.01,.052,.047,.032,dye(col,.76),-.19,-sx*.3,0);
      for(let j=0;j<3;j++)strip(sx*(.008+.009*j),.023,.006-j*.003,.004,.019,.004,iron,-.13,0,-sx*.46);
      link([sx*.009,.01,-.015],[sx*.029,.034,-.028],.014,rubber);
      link([sx*.029,.034,-.028],[sx*.047,.039,-.055],.012,cloth);
      form(sx*.033,.041,-.033,.018,.011,.024,dye(col,.8),-.38,-sx*.25,0)
    },soft));
    const fingers=put(palm,section('digits/'+k+id,({form,link,panel})=>{
      for(let i=0;i<4;i++){
       const z=-.008-i*.018,len=[.021,.027,.029,.026][i];
       const p=[sx*.04,-.009,z],q=[sx*(.044+len),-.005,z-.003],r=[sx*(.049+len),.017,z-.005];
       link(p,q,.0105,cloth);link(q,r,.0096,carbon);
       link(r,[sx*(.037+len),.026,z-.006],.0089,rubber);
       form(q[0],q[1],q[2],.021,.019,.018,dye(col,.86));
       panel(sx*.048,-.012,z,.014,.009,.014,iron)
      }
    },soft));
    hands.push({pivot,palm,fingers})
   }
   rig={g,hands};handCache.set(id,rig)
  }
  for(const o of [...parent.children])if(o.name==='Frontier / gloves')parent.remove(o);
  parent.add(rig.g);rig.hands[0].pivot.visible=!compact;
  return rig
 }
 let phase=0,pace=0,rush=0,landing=0,inAir=0;
 function animate(rig,vm,dt,time,P,moving,rel,kick){
   if(!rig)return;
   if(window.PF29?.enabled){PF29.hands(rig,vm,dt,time,P,rel,kick);return}
   const fade=1-Math.exp(-dt*10),run=moving&&P.onGround&&!P.zoom;
   rush+=((run&&P.sprintT>0?1:0)-rush)*fade;
   pace+=((run?1:0)-pace)*fade;
   phase+=dt*(9.1+3.2*rush);
   if(inAir&&P.onGround)landing=1;
   inAir=!P.onGround;landing=Math.max(0,landing-dt*4.3);
   const bob=Math.sin(phase),drop=Math.sin(landing*pi);
   if(!P.zoom){
    vm.position.x+=bob*pace*.006+Math.sin(time*1.9)*.0014;
    vm.position.y+=Math.cos(time*2.15)*.0019-.01*drop-.009*rush;
    vm.rotation.z+=pace*bob*.019+.073*rush;
   }
   for(const [i,o] of rig.hands.entries()){
    o.pivot.rotation.x=rel*(i?.14:.52)+drop*.045+pace*.029*bob;
    o.pivot.rotation.z=rel*(i?-.09:.25)+Math.sin(time*1.95+i)*.019;
    o.palm.rotation.x=.024*Math.sin(phase)*pace+.08*kick;
    o.fingers.rotation.z=(i?-1:1)*(.05+.12*rel+.044*kick);
    o.pivot.position.y=(i?-.046:-.034)-(i?.002:.029)*rel
   }
 }
 // Distant actors retain team color and head state with fewer articulated pieces.
 function distant(col){
  return section('far/'+col,({strip,shell})=>{
    shell(0,0,[[.8,.19,.12],[1.32,.269,.171],[1.49,.215,.133]],col,8);
    for(let j of [-1,1]){
     strip(j*.15,.435,0,.193,.85,.223,cloth);
     strip(j*.301,1.23,.07,.168,.494,.259,col);
     strip(j*.215,1.18,.272,.239,.131,.155,carbon)
    }
  })
 }
 function enlist(u){
  const style=u.suitStyle??Array.from(u.name||'A').reduce((s,c)=>s+c.charCodeAt(0),0)%3;
  const col=u.suitColor??[0x55724c,0x677a59,0x586955][style];
  const front=suit(col,style,true),root=new T.Group();
  root.name='Frontier / Marine';u.body.add(root);u.glb=root;
  root.add(front.g);
  // The field pose uses bent arms. The loadout preview stands at rest.
  const elbows=[];
  for(const j of [-1,1]){
    const elbow=put(front.g,new T.Group(),j*.329,1.11,.085);
    elbows.push(elbow);
    const arm=put(elbow,section('elbow/'+col+'/'+j,({link,panel,form})=>{
     link([j*.329,1.11,.085],[j*.156,1.375,.35],.083,carbon);
     panel(j*.246,1.257,.247,.144,.211,.144,col,.72,0,j*.53);
     form(j*.143,1.367,.339,.155,.161,.162,cloth)
    }),-j*.329,-1.11,-.085);arm.name='Field glove'
  }
  const far=put(root,distant(col));far.visible=false;
  const farHead=put(root,section('farhead/'+col,({panel,strip})=>{
    panel(0,0,0,.342,.328,.348,col);strip(0,.027,.18,.264,.077,.034,0xffb04d)
  }),0,1.735,.013);farHead.visible=false;
  u.frontier={...front,elbows,far,farHead,stride:0,air:0,impact:0,prevGround:true,farMode:false};
  for(const q of u.parts)q.visible=false
 }
 function pose(u,dt,P,visual){
   const a=u.frontier,sw=visual?visual.stride*(.35+.65*Math.abs(visual.forward)):u.legL.rotation.x;
   const d=P?Math.hypot(u.x-P.x,u.z-P.z):0;
   a.farMode=d>(a.farMode?29:34);
   const near=!a.farMode;
   a.g.visible=near;a.far.visible=!near;
   a.head.visible=near&&u.head.visible;a.farHead.visible=!near&&u.head.visible;
   const h=near?a.head:a.farHead;
   h.scale.copy(u.head.scale);
   const f=1-Math.exp(-dt*17);
   a.stride+=(sw-a.stride)*f;
   a.air+=((u.onGround?0:1)-a.air)*f;
   if(!a.prevGround&&u.onGround)a.impact=1;
   a.prevGround=u.onGround;a.impact=Math.max(0,a.impact-dt*4);
   if(!near)return;
   const s=a.stride,land=Math.sin(a.impact*pi),amp=Math.abs(s);
   a.g.position.y=amp*.042-.047*land;
   a.chest.rotation.y=s*.116;
   a.chest.position.y=Math.sin((u.t||0)*2.55)*.006;
   a.chest.rotation.x=.024*amp+.024*land;
   a.head.rotation.x=u.arms.rotation.x*.35+.043*land;
   a.head.rotation.y=-s*.076;
   for(let i=0;i<2;i++){
    const dir=i?1:-1,L=a.legs[i],step=dir*s;
    a.elbows[i].rotation.set(u.arms.rotation.x*.7,0,0);
    L.rotation.x=-step-.35*a.air*(i?1:-.3)-.22*land;
    L.children[0].rotation.x=Math.max(0,-step)*.82+.36*a.air+.43*land;
   }
 }
 function celebrate(u,b,bb,move){
  const a=u.frontier;
  u.arms.visible=false;
  a.head.rotation.x=.17*b;
  a.chest.rotation.y=.19*b;
  for(let i=0;i<2;i++){
   const d=i?1:-1;
   a.legs[i].rotation.x=-.23*bb+.15*d*b;
   a.legs[i].children[0].rotation.x=.5*bb;
   a.elbows[i].rotation.set(move===1?.7+b*.54:-.23,move===2?d*1.56:d*.52,move===0?-d*(.82+.34*b):b*.43)
  }
 }
 const alienLayers=new WeakMap();
 function alien(u){
  const small=u.kind==='squeak';
  u.glb.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const source=o.material;
   if(!alienLayers.has(source)){
    const m=source.clone();
    m.roughness=small?.69:.47;m.metalness=small?.06:.24;
    m.onBeforeCompile=shader=>{
     source.onBeforeCompile.call(m,shader);
     // Split painted and emissive areas using the existing UV textures.
     shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
       '#include <emissivemap_fragment>\n'+
       'vec3 pfCol=diffuseColor.rgb; float pfEdge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);\n'+
       (small?
        'float pfGlow=smoothstep(.26,.55,pfCol.r+pfCol.g)*smoothstep(.025,.21,pfCol.g-pfCol.b);diffuseColor.rgb*=vec3(.7,.68,.92);totalEmissiveRadiance+=pfGlow*vec3(.89,.43,.03)+vec3(.09,.02,.16)*pfEdge;':
        'float pfGlow=smoothstep(.055,.36,pfCol.r-pfCol.g);diffuseColor.rgb=mix(pfCol*vec3(.64,.74,.96),vec3(.25,.045,.37)*(.44+pfCol.r),pfGlow);totalEmissiveRadiance+=vec3(.025,.115,.22)*pfEdge+vec3(.19,.023,.14)*pfGlow;'))
    };
    m.customProgramCacheKey=()=>small?'PF25-prism':'PF25-regent';
    alienLayers.set(source,m)
   }
   o.material=alienLayers.get(source)
  });
  if(small)return;
  const chest=u.bones.Spine2;if(!chest)return;
  const crest=section('Warlord / paired ridges',({panel,strip,link})=>{
    for(let s of [-1,1]){
     panel(s*.285,1.551,-.169,.24,.165,.297,0x36214e,-.12,s*.2,s*.36);
     link([s*.232,1.535,-.155],[s*.42,1.86,-.262],.072,0x683d95);
     link([s*.287,1.658,-.178],[s*.409,1.864,-.24],.031,0x68dfea);
     for(let i=0;i<3;i++)strip(s*(.224+i*.049),1.58,-.315,.021,.101,.039,0x6fe6fa,0,0,-s*.39)
    }
  });
  u.body.add(crest);chest.attach(crest);u.crest=crest
 }
 function creaturePose(u,P){
  if(!u.crest)return;
  u.crest.visible=!P||Math.hypot(u.x-P.x,u.z-P.z)<29;
  const t=u.t||0,step=u.legL.rotation.x;
  u.glb.rotation.z=step*.052;
  u.glb.rotation.y=Math.sin(t*2.3)*.022;
  u.glb.position.y+=Math.sin(t*2.8)*.009;
 }
 function preview(col,h){
  const key=col+'/'+h;
  if(!kits.has(key))kits.set(key,suit(col,h).g);
  const model=kits.get(key);model.rotation.y=.27;return model
 }
 return {preview,view,animate,enlist,pose,celebrate,alien,creaturePose}
})();
