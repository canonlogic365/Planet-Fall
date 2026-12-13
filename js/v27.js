/* Planetfall v27 / Fieldwork
 * A render-only layer. Asset generation, movement and weather never consume game RNG.
 * Batches use model-local positions. Simulation bodies and selection stay in the game.
 */
window.PF27=(()=>{
 const T=THREE,V=T.Vector3,{sin,cos,PI,abs,min,max}=Math,TAU=2*PI;
 const prior=['v22','v23','v25','v26'].includes(new URLSearchParams(location.search).get('visual'));
 const enabled=!prior;
 const profiles={
 // airborne material, wind speed, foliage, secondary foliage, skylight, directional key, local lights, key gain
  prism:    ['seed', 1.4,0x286364,0x57b29c,0xb2ceff,0xffdaac,0x68ffde,.91],
  city:     ['ash',  1.2,0x515e36,0x987746,0x91aecc,0xffb67c,0xffbd70,.93],
  neon:     ['rain', 1.4,0x1d6357,0x65a274,0x8ea7e6,0xffcfad,0x72eaff,.86],
  docks:    ['rain', 3.6,0x365950,0x999465,0x98b4d0,0xffc697,0xffba67,.88],
  ironworks:['ember',1.1,0x595641,0xaa8157,0x9199c9,0xff9259,0xff7138,.84],
  frost:    ['snow', 1.3,0x274353,0x86a2b2,0x92b4ea,0xbad9ff,0x7dfaff,.84],
  outpost:  ['snow', 4.5,0x364440,0x968371,0xa3b9d0,0xffdbc1,0xffab56,.79],
  gorge:    ['seed', 2.4,0x34594b,0x819b52,0xb3d2ee,0xffdda6,0x62deff,.94],
  mesa:     ['dust', 3.1,0x736342,0xbe8742,0xb39aca,0xffa16b,0xffb452,.93],
  relic:    ['dust', 1.8,0x486a46,0xbd9a51,0xb1cbe5,0xffcc88,0x6df9fa,.91],
  jungle:   ['rain', .7,0x194939,0x79a443,0xadcebf,0xffeba1,0x5defca,.89],
  acres:    ['leaf', 1.5,0x3b6735,0xa09d3f,0xc0dcf1,0xffdb95,0xffc26f,.95],
  tidal:    ['mist', 3.8,0x1b6451,0x8eba56,0xaedadf,0xffefc4,0xffb467,.92],
  dropzone: ['seed', 1.7,0x2e5845,0x8da359,0xb4d9fb,0xffdfa8,0xffb556,.92],
  court:    ['spark',.42,0x285452,0x51ab7c,0xafb9f6,0xffceb6,0xc2ecff,.9]
 };
 let current=null;
 const metal=0x71808b,edge=0xb2bdc0,slate=0x344451,night=0x141c26,carbon=0x232b30,glass=0x24435b,bone=0xf0d7aa,signal=0xff922f;
 const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const point=(x,y,z)=>new V(x,y,z);
 const shade=(col,m)=>new T.Color(col).convertSRGBToLinear().multiplyScalar(m);
 const frame=(x,y,z,a=0)=>(u,v,w)=>[x+u*cos(a)+w*sin(a),y+v,z+w*cos(a)-u*sin(a)];
 const identity=frame(0,0,0);
 const coat=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x262830,side:T.DoubleSide});
 const luminous=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
 class Batch{
  constructor(){this.p=[];this.c=[];this.i=[];this.f=identity}
  face(a,b,c,d,col,k=1,l=k){
   const n=this.p.length/3,C=shade(col,k),D=shade(col,l);
   for(const p of [a,b,c,d])this.p.push(...this.f(...p));
   this.c.push(C.r,C.g,C.b,C.r,C.g,C.b,D.r,D.g,D.b,D.r,D.g,D.b);
   this.i.push(n,n+1,n+2,n,n+2,n+3)
  }
  panel(x,y,z,w,h,d,col){
   const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,u=z-d/2,v=z+d/2;
   this.face([a,c,v],[b,c,v],[b,e,v],[a,e,v],col,.68,1);
   this.face([b,c,u],[a,c,u],[a,e,u],[b,e,u],col,.68,1);
   this.face([a,c,u],[a,c,v],[a,e,v],[a,e,u],col,.66,.96);
   this.face([b,c,v],[b,c,u],[b,e,u],[b,e,v],col,.66,.96);
   this.face([a,e,v],[b,e,v],[b,e,u],[a,e,u],col,1.13);
   this.face([a,c,u],[b,c,u],[b,c,v],[a,c,v],col,.53)
  }
  rod(a,b,r,col,n=6,r2=r,cap=false){
   const A=point(...a),B=point(...b),d=B.clone().sub(A).normalize();
   const u=d.clone().cross(abs(d.y)>.91?point(0,0,1):point(0,1,0)).normalize(),v=d.clone().cross(u);
   const p=(j,t,R)=>t.clone().addScaledVector(u,cos(j*TAU/n)*R).addScaledVector(v,sin(j*TAU/n)*R).toArray();
   for(let j=0;j<n;j++){
    const P=p(j,A,r),Q=p(j+1,A,r),R=p(j+1,B,r2),S=p(j,B,r2);
    this.face(P,Q,R,S,col,.84,1);
    if(cap)this.face(S,R,b,b,col)
   }
  }
  // Horizontal sections along vehicle Z with chamfered shoulders.
  body(rows,col){
   let last;
   for(let [z,w,y,h] of rows){
    const ring=[[-w*.81,y,z],[-w,y+h*.26,z],[-w,y+h*.7,z],[-w*.76,y+h,z],[w*.76,y+h,z],[w,y+h*.7,z],[w,y+h*.26,z],[w*.81,y,z]];
    if(last)for(let j=0;j<8;j++){
     let k=(j+1)%8;this.face(last[j],ring[j],ring[k],last[k],j===7?carbon:col,[.51,.84,1.06,1.21,1.06,.84,.51,.45][j])
    }
    if(!last||z===rows[rows.length-1][0])for(let j=0;j<3;j++)this.face(ring[j],ring[7-j],ring[6-j],ring[j+1],col);
    last=ring
   }
  }
  mesh(material,name){
   if(!this.p.length)return null;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
   g.setIndex(this.i);if(!material.isMeshBasicMaterial)g.computeVertexNormals();
   const m=new T.Mesh(g,material);m.raycast=()=>{};m.name=name;
   return m
  }
 }
 // Paint grain remains locked to the local vehicle, including on moving parts.
 coat.onBeforeCompile=sh=>{
  T.Material.prototype.onBeforeCompile.call(coat,sh);
  sh.vertexShader='varying vec3 wearP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwearP=position;');
  sh.fragmentShader='varying vec3 wearP;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 grit=fract(floor(wearP*69.)*vec3(.1031,.103,.0973));
   grit+=dot(grit,grit.yzx+33.33);
   float chip=fract((grit.x+grit.y)*grit.z);
   diffuseColor.rgb*=.92+.14*chip;
   diffuseColor.rgb+=.041*smoothstep(.986,1.,chip);
  `)
 };
 coat.customProgramCacheKey=()=>'fleet27';
 const vehicleCache=new Map();
 function attach(parent,key,fn){
  if(!vehicleCache.has(key)){
   const a=new Batch(),b=new Batch();fn(a,b);
   vehicleCache.set(key,[a.mesh(coat,key),b.mesh(luminous,key+' / lights')].filter(Boolean))
  }
  for(let m of vehicleCache.get(key)){
   const part=m.clone();part.raycast=()=>{};part.castShadow=m.material===coat;part.receiveShadow=part.castShadow;parent.add(part)
  }
 }
 function rim(a,side,x,y,z,r){
  const p=(angle,radius,offset)=>[x+side*offset,y+cos(angle)*radius,z+sin(angle)*radius];
  for(let i=0;i<16;i++){
   let t=i*PI/8,u=t+PI/8;
   for(let [outer,inner,col,offset] of [[1,.67,night,0],[.67,.57,metal,.007],[.57,.23,i%2?carbon:edge,.014],[.23,0,slate,.022]]){
    a.face(p(t,r*outer,offset),p(u,r*outer,offset),p(u,r*inner,offset),p(t,r*inner,offset),col)
   }
  }
 }
 function dress(v){
  if(!enabled||v.body.userData.detail27)return;
  v.body.userData.detail27=true;
  if(v.kind==='jeep'){
   // Keep the animated wheels and all original gameplay groups.
   for(let m of v.body.children)if(m.isMesh&&!v.wheels.includes(m))m.visible=false;
   attach(v.body,'Rover',(a,b)=>{
    a.body([[-1.91,.86,.46,.65],[-1.44,1,.41,.79],[.6,.99,.43,.74],[1.67,.96,.5,.61],[1.95,.8,.55,.39]],0x566242);
    a.body([[-1.78,.89,1.02,.26],[-1.53,.94,1.02,.42],[-.45,.94,1.02,.42],[-.31,.92,1.02,.23]],0x626f51);
    a.panel(0,.58,1.97,1.98,.17,.16,slate);
    a.panel(0,.55,-1.94,1.99,.15,.14,metal);
    a.panel(0,.87,1.946,.96,.28,.057,night);
    for(let i=-4;i<=4;i++)a.panel(i*.095,.87,1.982,.036,.245,.037,metal);
    a.face([-.91,1.14,.69],[.91,1.14,.69],[.81,1.85,.31],[-.81,1.85,.31],glass,.53,2.1);
    for(let j of [-1,1]){
     for(let z of [-1.25,1.25]){
      a.panel(j*.99,.994,z,.56,.119,1.12,0x48533e);
      for(let s of [-1,1])a.rod([j*1.18,.977,z+s*.51],[j*1.16,.67,z+s*.68],.064,slate)
     }
     a.rod([j*.94,1.12,.71],[j*.82,1.9,.31],.054,carbon);
     a.rod([j*.82,1.9,.31],[j*.84,1.9,-.53],.055,carbon);
     a.rod([j*.84,1.9,-.53],[j*.94,1.09,-.67],.06,carbon);
     a.panel(j*1.025,1.412,.53,.245,.134,.135,carbon);
     a.panel(j*1.025,1.412,.61,.185,.091,.021,edge);
     a.rod([j*.94,1.13,.65],[j*1.025,1.397,.53],.027,slate,5);
     a.panel(j*.47,1.37,-.35,.58,.57,.16,night);
     a.panel(j*.47,1.67,-.34,.45,.17,.14,carbon);
     a.panel(j*1.03,.54,0,.29,.08,1.36,carbon);
     a.panel(j*1.01,.87,0,.073,.38,1.06,0x768062);
     a.panel(j*1.06,1.01,-.25,.04,.06,.25,night);
     a.panel(j*.67,.88,1.93,.35,.21,.12,night);
     b.panel(j*.67,.89,1.999,.27,.106,.029,0xffedba);
     b.panel(j*.69,.92,-1.933,.23,.12,.06,0xe44b2b);
     for(let i=0;i<5;i++)a.panel(j*.51,1.168-i*.008,.91+i*.113,.32,.035,.052,night)
    }
    for(let z of [-.53,.31])a.rod([-.84,1.9,z],[.84,1.9,z],.056,metal)
   });
   v.wheels.forEach(w=>{let s=Math.sign(w.position.x);attach(w,'Wheel '+s,a=>rim(a,s,s*.18,0,0,.445))})
  }else if(v.kind==='flyer'){
   for(let m of v.body.children)if(m.isMesh)m.visible=false;
   attach(v.body,'Skyray',(a,b)=>{
    a.body([[-2.34,.52,.72,.75],[-1.5,.84,.61,1.02],[.69,.89,.57,1.06],[1.64,.65,.7,.78],[2.4,.23,.98,.23]],0x56677f);
    a.body([[.04,.42,1.53,.13],[.62,.58,1.49,.57],[1.32,.48,1.4,.49],[2.05,.2,1.29,.05]],0x457587);
    for(let j of [-1,1]){
     const p=(x,y,z)=>[x*j,y,z];
     const contour=[[.55,1.33,1.13],[3.59,1.18,.38],[3.59,1.17,-1.04],[.51,1.31,-2.16]];
     let top=contour.map(q=>p(...q)),bottom=top.map(([x,y,z])=>[x,y-.21,z]);
     a.face(...top,0x8092a9);a.face(...bottom,slate);
     for(let i=0;i<4;i++){let k=(i+1)%4;a.face(top[i],bottom[i],bottom[k],top[k],metal)}
     a.face(p(1,1.32,.92),p(2.8,1.24,.44),p(2.73,1.24,.19),p(1,1.32,.52),0xdaad52);
     a.face(p(.5,.99,-1.2),p(1.36,1.36,-2.27),p(1.54,2.39,-2.63),p(1.09,2.32,-2.41),0x72889f);
     for(let i=0;i<5;i++)a.panel(j*(1.06+i*.18),1.344-i*.009,-.642,.084,.05,.55,slate);
     a.rod(p(.56,1.55,.37),p(.34,1.82,1.43),.035,edge,5);
     a.rod(p(.34,1.82,1.43),p(.12,1.32,2.04),.034,metal,5);
     a.rod(p(3.47,1,-1.69),p(3.47,1,1.16),.45,slate,10,.34,true);
     for(let t of [-1.41,-.9,.84])a.rod(p(3.47,1,t),p(3.47,1,t+.13),.46,metal,10,.46);
     b.rod(p(3.47,1,-1.68),p(3.47,1,-1.72),.36,0x67eaff,10,.35,true);
     b.rod(p(3.47,1,1.16),p(3.47,1,1.19),.2,j>0?0xff6543:0x75ffc8,8,.18,true);
     a.rod(p(.52,.67,0),p(.71,.18,.18),.078,metal);a.panel(j*.71,.15,0,.22,.14,.91,night)
    }
    b.panel(0,1.11,-2.356,.74,.26,.055,0xffab47)
   })
  }else if(v.kind==='tank'){
   for(let part of v.body.children)if(part.isMesh&&part.scale.x===3.2&&part.scale.z===5.2)part.visible=false;
   attach(v.body,'Crawler trim',(a,b)=>{
    a.body([[-2.61,1.52,.52,1.07],[-1.94,1.68,.41,1.22],[1.78,1.64,.44,1.29],[2.55,1.5,.69,.81],[2.75,1.26,.93,.44]],0x5a6748);
    a.panel(0,.94,2.715,2.57,.17,.1,slate);
    for(let i=-5;i<=5;i++)a.panel(i*.16,1.299,2.747,.094,.18,.028,night);
    for(let i=0;i<2;i++)a.panel(0,1.15+i*.18,-2.636,1.52,.09,.053,carbon);
    for(let s of [-1,1]){
     for(let end of [-1,1]){
      for(let i=0;i<7;i++)a.panel(s*1.75,.16+i*.163,end*2.812,.593,.077,.071,0x464e51);
      a.panel(s*1.75,1.27,end*2.818,.66,.121,.071,0x849264);
      b.panel(s*1.75,1.233,end*2.863,.27,.059,.025,end>0?bone:0xed3c21)
     }
     a.panel(s*.97,1.155,2.738,.41,.19,.081,slate);
     a.panel(s*1.34,1.674,1.49,.36,.17,.87,0x3c4d38);
     for(let i=0;i<5;i++){
      let z=-2.2+i*1.1;
      rim(a,s,s*2.057,.63,z,.478);
      a.panel(1.79*s,1.31,z,.78,.16,1.025,0x657053);
      a.panel(2.084*s,1.08,z,.15,.36,.95,0x747859)
     }
     for(let i=0;i<25;i++)a.panel(s*2.063,.135,i*.216-2.6,.059,.145,.147,carbon);
     a.panel(s*1.18,1.178,-2.63,.47,.36,.14,slate);
     b.panel(s*1.19,1.24,-2.71,.36,.095,.028,0xe94526);
     b.panel(s*1.25,1.48,2.71,.23,.13,.05,0xffdf99);
     for(let i=0;i<7;i++)a.panel(s*.69,1.639,-2.33+i*.12,.92,.08,.062,night)
    }
   })
  }else if(v.kind==='mech'){
   attach(v.hip,'Walker waist',(a,b)=>{
    a.body([[-.84,.86,-.35,.8],[-.52,1.24,-.42,1.07],[.52,1.24,-.42,1.07],[.88,.89,-.32,.72]],0x48576d);
    for(let j of [-1,1]){
     a.panel(.71*j,.08,.81,.36,.4,.17,slate);
     b.panel(.71*j,.15,.903,.265,.061,.035,0x69ccfa)
    }
   });
   for(let {th,kn,ft,sx} of v.legs){
    attach(th,'Walker thigh '+sx,(a,b)=>{
     a.body([[-.19,.32,-1.68,1.36],[.1,.51,-1.83,1.51],[.49,.5,-1.77,1.42],[.75,.29,-1.62,1.11]],0x677a8b);
     for(let i=0;i<4;i++)a.panel(0,-.8-i*.159,.764,.43,.069,.035,slate);
     a.panel(.51*sx,-.94,.31,.078,.76,.54,0x43536c);
     b.panel(.545*sx,-.69,.31,.024,.089,.48,signal)
    });
    attach(kn,'Walker knee '+sx,(a,b)=>{
     a.rod([0,0,0],[sx*.425,0,0],.377,slate,10,.4,true);
     b.rod([sx*.43,0,0],[sx*.44,0,0],.22,0xffb557,10,.2,true);
     for(let s of [-1,1])a.rod([s*.237,-.3,.13],[s*.24,-1.87,-.35],.096,metal);
     a.body([[-.21,.33,-1.73,1.55],[.16,.413,-1.37,1.32],[.37,.31,-1.24,.91]],0x758798);
     a.panel(0,-.38,.379,.59,.41,.19,slate);
     b.panel(0,-.36,.491,.47,.084,.035,signal);
     for(let j=0;j<3;j++)a.panel(0,-.74-.136*j,.385,.37,.06,.047,carbon)
    });
    attach(ft,'Walker foot',a=>{for(let i=-1;i<=1;i++)a.panel(i*.263,-.12,.94,.224,.24,.47,slate)})
   }
  }
 }
 // Static cars take the exact street spaces already occupied by the level.
 function parked(a,b,x,y,z,paint){
  a.f=b.f=frame(x,y,z,PI/2);
  a.body([[-1.99,.82,.28,.66],[-1.67,.944,.25,.81],[-.97,.957,.24,.93],[.85,.957,.24,.9],[1.62,.93,.25,.76],[2,.8,.34,.54]],paint);
  a.body([[-1.65,.73,.99,.12],[-1.04,.803,1.1,.65],[.27,.79,1.06,.67],[1.21,.756,1.02,.1]],glass);
  a.panel(0,1.747,-.36,1.3,.048,1.38,paint);
  a.panel(0,.41,2,1.77,.14,.09,metal);
  a.panel(0,.43,-2,1.73,.13,.1,carbon);
  a.panel(0,.691,2.02,.8,.22,.04,night);
  a.panel(0,.615,-2.028,.48,.15,.037,bone);
  for(let s of [-1,1]){
   for(let u of [-1.3,1.27]){
    let axle=[s*.988,.387,u];
    a.rod([s*.67,.387,u],axle,.385,night,12,.385,true);
    rim(a,s,s*.994,.387,u,.39)
   }
   for(let [u,w] of [[-1.6,-1.04],[-.46,-.46],[1.2,.29]])a.rod([s*.812,1.094,u],[s*.63,1.75,w],.048,paint,5);
   a.panel(s*.957,.53,0,.023,.081,1.82,carbon);
   a.panel(s*.916,1.18,.79,.21,.093,.16,paint);
   a.panel(s*.966,.95,-.2,.036,.037,.214,edge);
   a.panel(s*.966,.94,-.87,.036,.037,.192,edge);
   b.panel(s*.605,.741,2.005,.312,.119,.041,0xffdfad);
   b.panel(s*.614,.79,-2.004,.274,.12,.043,0xff4428)
  }
  a.f=b.f=identity
 }
 // Broad leaves and tapered needles are folded around a central rib.
 function plant(a,x,y,z,scale,kind,palette,R){
  let count=kind==='rush'?13:kind==='bush'?18:10;
  for(let i=0;i<count;i++){
   const ang=i*2.4+R()*.64,len=scale*(.47+.55*R()),col=palette[i%palette.length];
   const narrow=kind==='rush',hard=kind==='yucca',high=kind==='bush';
   const w=len*(narrow?.052:high?.195:hard?.09:.149),h=len*(narrow?1.23:hard?1.12:high?1.16:.89);
   const F=frame(x,y-.031,z,ang);
   let reach=len*(narrow?.35:hard?.73:high?.64:.95);
   let tip=F(0,h*(narrow||hard?1:.41+R()*.4),reach);
   for(let j of [-1,1]){
    let base=F(0,0,0),m=F(0,h*.72,reach*.44),shoulder=F(w*j,h*.63,reach*.42);
    a.face(base,F(j*w*.38,h*.15,reach*.07),shoulder,m,col,.31,j>0?1.1:.82);
    a.face(m,shoulder,F(j*w*.69,h*.67,reach*.75),tip,col,.82,j>0?1.33:1)
   }
  }
 }
 function tree(a,x,y,z,s,pine,snow,R){
  const F=frame(x,y,z,R()*TAU),bark=0x584339;
  a.rod(F(0,-.35,0),F(.07,s*.91,0),s*.042,bark,6,s*.013);
  if(pine){
   for(let i=0;i<28;i++){
    const f=i/28,t=frame(x,y+s*(.29+f*.69),z,i*2.39),r=s*(.24-f*.2)*(.86+R()*.28);
    let col=[0x21433d,0x355348,0x203a38][i%3];
    for(let j of [-1,1]){
     let end=t(0,-r*.44,r);
     a.face(t(0,.16,0),t(j*r*.38,-r*.19,r*.37),t(j*r*.24,-r*.43,r*.79),end,col,.55,1.12);
     if(snow&&i%4!==1)a.face(t(0,.186,0),t(j*r*.27,-r*.084,r*.36),t(j*r*.17,-r*.216,r*.62),t(0,-r*.251,r*.72),0xcad9e5,.74,1)
    }
   }
  }else{
   for(let i=0;i<9;i++){
    let f=i/9,t=frame(x,y+s*(.58+.39*f),z,i*2.4),r=s*(.31-f*.18);
    let head=t(0,s*.1,r*.8);
    a.rod(t(0,-s*.15,0),head,.081,bark,4,.026);
    for(let k=0;k<7;k++){
     let o=frame(...head,k*.9),w=s*(.12+R()*.09);
     let col=[0x476e42,0x316046,0x739552,0x668645][(k+i)%4];
     a.face(o(0,-w*.63,0),o(-w*.61,-w*.29,w*.79),o(0,w*.12,w*1.15),o(w*.51,-w*.13,w*.93),col,.37,.78);
     a.face(o(0,w*.48,0),o(-w*.61,-w*.29,w*.79),o(0,w*.12,w*1.15),o(w*.51,-w*.13,w*.93),col,1.21,.88)
    }
   }
  }
 }
 function foliage(o){
  const {id,M,H,boxes,items,geo,R,profile,leaves:a,solid,lit}=o;
  const dry=id==='relic'||id==='mesa',cold=profile[0]==='snow',urban=['city','neon','docks','ironworks'].includes(id);
  let palette=[profile[2],profile[3],profile[2]];
  const cluster=(x,z,h,kind)=>plant(a,x,H(x,z),z,h,kind,palette,R);
  const plantable=(x,z)=>!boxes.some(b=>x>b.x0-.32&&x<b.x1+.32&&z>b.z0-.32&&z<b.z1+.32);
  if(id==='prism'){
   for(let side of [-1,1])for(let x=-48;x<=48;x+=4){
    tree(a,x,0,side*(34+R()),4+R()*5,true,false,R);
    for(let i=-1;i<=1;i++)cluster(x+i,side*(30+R()),.75+R(),'fern')
   }
   return
  }
  if(id==='court'){
   // Architectural planting behind the boards, outside the entire playing area.
   for(let s of [-1,1])for(let j=-4;j<=4;j++){
    solid.panel(6*j,1.45,s*16.4,5.7,.61,1.35,slate);
    lit.panel(6*j,1.57,s*15.71,5.5,.085,.06,j<0?0x65edb4:0xcc8cff);
    for(let k=-2;k<=2;k++)plant(a,j*6+k,1.72,s*16.4,1.38,'bush',palette,R)
   }
   return
  }
  for(let o of items){
   const {x,y,z}=o.position;
   if(o.geometry===geo.coneG&&id!=='dropzone')o.visible=false;
   if(o.geometry===geo.blobG&&id==='jungle'&&o.scale.x>2)o.visible=false;
   if(o.geometry===geo.trunkG){
    let pine=id!=='jungle'&&o.scale.y<4.41;
    if(!pine&&id!=='jungle')continue;
    tree(a,x,H(x,z),z,o.scale.y*(pine?2.21:1.23),pine,cold,R);
    if(R()<.67)cluster(x+.59,z+.27,.61,cold?'rush':'fern')
   }
   if(o.userData.crown){
    for(let j=0;j<3;j++)cluster(x+R()-.5,z+R()-.5,.87,'fern')
   }
  }
  if(urban){
   for(let b of boxes){
    const w=b.x1-b.x0,d=b.z1-b.z0;
    if(b.top-H(b.x0,b.z0)<2||max(w,d)<2.1)continue;
    const x=b.x0-.18,z=b.z0-.2;
    if(plantable(x,z))cluster(x,z,.32+R()*.49,id==='neon'?'fern':'rush')
   }
   if(id==='neon')for(let s of [-1,1])for(let x of [-31,-20,-10,0,10,20,31]){
    // Roof spill and hanging leaves keep the streets and doorways clear.
    const X=x+s*3,roof=items.find(m=>m.isMesh&&abs(m.position.z-s*22)<.1&&abs(m.position.x-X)<1.2&&m.scale.x>=8&&m.scale.z>=8);
    if(!roof)continue;
    const h=roof.position.y+roof.scale.y*.5;
    for(let k=0;k<4;k++)plant(a,roof.position.x-3.42+k*.32,h,s*18.15,.76,'fern',palette,R)
   }
  }
  if(id==='acres')for(let j of [-1,1])for(let i=-2;i<=2;i++){
   let x=i*10+4,z=j*32;
   tree(a,x,H(x,z),z,4.5+R()*2,false,false,R)
  }
  if(id==='jungle'||id==='dropzone'){
   let x=id==='jungle'?0:88,z=id==='jungle'?0:-92;
   for(let i=0;i<4;i++)for(let j of [-1,1])for(let side of [-1,1]){
    let d=9-i*2;
    plant(a,x+j*(d-.45),H(x,z)+1.5*(i+1)-.22,z+side*(d-.4),.91,'fern',palette,R)
   }
  }
  if(id==='gorge')for(let j of [-1,1])for(let k=0;k<24;k++){
   let x=-69+k*6,z=j*(42+R()*6);tree(a,x,H(x,z),z,5+R()*3,true,false,R)
  }
  const N=id==='dropzone'?290:urban?55:dry?137:145;
  for(let i=0;i<N;i++){
   let d=9+R()*((M.area||71)-9),ang=TAU*R(),x=cos(ang)*d,z=sin(ang)*d;
   if(id==='tidal'){d=18+R()*29;x=cos(ang)*d;z=sin(ang)*d}
   if(id==='relic'&&i<45){x=cos(ang)*17;z=sin(ang)*17}
   if(id==='jungle'&&i<38){x=R()*122-61;z=-36+(i%2?1:-1)*(5.3+R()*2)}
   if(urban){x=(R()-.5)*77;z=(i%2?1:-1)*(id==='city'?6.4:id==='neon'?17.61:31+R()*6)}
   if(id==='acres'&&abs(x)<6||id==='gorge'&&abs(z)>30||abs(z)<2||H(x,z)<-2||!plantable(x,z))continue;
   let kind=cold||id==='docks'||id==='ironworks'?'rush':dry?'yucca':id==='acres'?'bush':'fern';
   cluster(x,z,(.43+R()*.45)*(urban||cold?.67:1),kind)
  }
 }
 function streets(o){
  const {id,items,boxes,H,solid:a,lit:b,R}=o;
  if(['acres','dropzone','city'].includes(id)){
   for(let col of boxes){
    let {x,z}=col.m.position;
    if(col.m.scale.x===4&&col.m.scale.z===1.9){
     col.m.visible=false;
     const cab=items.find(m=>abs(m.position.x-x+.2)<.002&&m.position.z===z&&m.scale.x===2.2&&m.scale.z===1.7);
     if(cab)cab.visible=false;
     const paints=id==='city'?[0x874434,0x456072,0x6e6c65,0x4e554d]:[0x437b86,0xb4523a,0xab813a,0x4d6556];
     parked(a,b,x,col.top-1.2,z,paints[Math.floor(R()*4)])
    }
   }
  }
  if(id==='neon'){
   for(let [x,z,rot] of [[-24,-4,0],[24,4,2],[-6,9,1],[6,-9,3],[-30,10,1],[30,-10,3]]){
    let F=frame(x,H(x,z),z,rot*PI/2);
    for(let j of [-1,1])for(let k of [-1,1]){
     const p=F(j*2.145,.794,k*.57);
     o.flare(p,j===1?0xffd38e:0xfa563c,.93)
    }
   }
  }
  if(id==='docks'){
   for(let j=0;j<7;j++)for(let k=0;k<2;k++)a.panel(23+j*1.64,12+k*1.92,56.95,1.31,1.16,.14,glass);
   for(let i=-16;i<37;i+=3.8)b.panel(i,5.6,54.93,.96,.49,.13,0xffcb84);
   a.rod([28,15,62],[28,21,62],.12,metal);a.panel(28,18,62,7,.12,.18,metal);
   b.panel(28,21,62,.32,.32,.32,0xff4a31)
  }
  if(id==='tidal'){
   a.f=b.f=frame(46,-4.3,-46,.6);
   a.body([[-4,1.58,-.74,1.62],[1.9,1.68,-.75,1.68],[3.7,1.4,-.57,1.64],[5,.14,.14,1.33]],0x367181);
   a.panel(0,1.43,-.5,2.4,1.29,2.85,bone);a.panel(0,1.85,-.5,2.46,.61,2.88,glass);
   a.panel(0,2.22,-.5,2.75,.19,3.13,slate);a.rod([0,2,-1],[0,4.62,-1],.053,metal);
   for(let j of [-1,1])b.panel(j*1.21,2.4,-.5,.23,.18,.25,j>0?0xff8061:0x7efbcb);
   a.f=b.f=identity
  }
 }
 // Particles move through a world-space cell. Fade at its edges, under roofs and near the lens.
 const atmosphere={
  // count, fall speed, length or diameter, tint, opacity
  rain:[1230,13.8,.43,0xb3dfff,.31],snow:[860,2.1,.078,0xeff7ff,.78],
  ember:[230,-1.46,.061,0xff903a,.82],leaf:[118,.89,.115,0xffbc5c,.72],
  ash:[315,.74,.065,0xfed7a6,.58],mist:[370,.56,.094,0xd8faff,.32],
  seed:[210,.24,.052,0xffefa3,.71],dust:[440,.2,.099,0xffca7a,.36],spark:[225,.39,.081,0xa0ffff,.65]
 };
 function weather(o){
  let [kind,wind]=o.profile,[N,fall,length,tint,alpha]=atmosphere[kind];
  const {R,H,root,id}=o,rain=kind==='rain';
  if(id==='neon')N=1450;
  const g=new T.BufferGeometry(),p=new Float32Array(N*(rain?6:3)),brightness=new Float32Array(N*(rain?2:1));
  const base=Float32Array.from({length:4*N},R),roofs=o.items.filter(m=>m.isMesh&&m.geometry===o.geo.BOX&&m.scale.x>3&&m.scale.z>3&&m.scale.y<=.55);
  const clips=roofs.map(m=>[m.position.x,m.position.z,m.scale.x/2+.08,m.scale.z/2+.08,m.position.y+.11]);
  const attr=new T.BufferAttribute(p,3),mask=new T.BufferAttribute(brightness,1);
  g.setAttribute('position',attr);g.setAttribute('intensity',mask);
  const m=new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Color(tint)},px:{value:1}},transparent:true,depthWrite:false,fog:false,
   blending:kind==='ember'||kind==='spark'?T.AdditiveBlending:T.NormalBlending,
   vertexShader:`attribute float intensity;
    uniform float px;
    varying float amount;
    void main(){
     vec4 view=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*view;
     gl_PointSize=clamp(px/max(-view.z,1.),1.,10.);
     amount=intensity*smoothstep(1.35,4.,-view.z);
    }`,
   fragmentShader:`uniform vec3 tint;
    varying float amount;
    void main(){
     float a=amount;
     ${rain?'':'vec2 p=gl_PointCoord*2.-1.;a*=1.-smoothstep(.09,1.,dot(p,p));'}
     gl_FragColor=vec4(tint,a);
    }`
  });
  const cloud=rain?new T.LineSegments(g,m):new T.Points(g,m);
  cloud.name='Weather / '+kind;cloud.frustumCulled=false;cloud.raycast=()=>{};root.add(cloud);
  const mod=(a,n)=>a-Math.floor(a/n)*n;
  // One coarse height sample per metre, refreshed only on a map change.
  const half=Math.ceil((o.M.size||220)/2),side=2*half+1,heights=new Float32Array(side*side);
  for(let z=-half;z<=half;z++)for(let x=-half;x<=half;x++)heights[(z+half)*side+x+half]=H(x,z);
  for(let [x,z,w,d,h] of clips)for(let i=Math.ceil(z-d);i<=z+d;i++)for(let j=Math.ceil(x-w);j<=x+w;j++){
   let n=(i+half)*side+j+half;heights[n]=max(h,heights[n])
  }
  return (t,camera,q,height)=>{
   const count=Math.ceil(N*(q==='low'?.34:q==='high'?1:.71));
   const {x:cx,y:cy,z:cz}=camera.position;
   const gust=wind*(t+.21*sin(t*1.23)),span=rain?36:46;
   m.uniforms.px.value=length*height*.78;
   for(let i=0,j=0,k=0;i<count;i++){
    const f=base[4*i+3],phase=t*(.91+f)+i;
    const dx=mod(base[i*4]*span+gust*(.67+f*.53)-cx,span)-span/2;
    const dz=mod(base[i*4+2]*span+gust*.46+.45*sin(phase)-cz,span)-span/2;
    const x=cx+dx,z=cz+dz;
    const floor=heights[(Math.round(z)+half)*side+Math.round(x)+half]||0;
    const dy=mod(base[i*4+1]*22-t*fall*(.78+f*.42)-cy,22)-11;
    let y=cy+dy;
    if(kind==='dust'||kind==='mist')y=floor+.2+base[i*4+1]*3.6+.21*sin(phase);
    if(kind==='spark')y=4+mod(dy,9);
    let a=alpha*(.5+.5*f)*min(1,max(0,(span*.49-Math.hypot(dx,dz))*.26))*min(1,(11-abs(dy))*.62)*min(1,max(0,(y-floor)*2));
    if(kind==='ember')a*=.4+.6*abs(sin(phase*2));
    p[j++]=x;p[j++]=y;p[j++]=z;brightness[k++]=a;
    if(rain){p[j++]=x-wind*.025;p[j++]=y+length*(.82+f*.51);p[j++]=z-wind*.012;brightness[k++]=a*.12}
   }
   g.setDrawRange(0,count*(rain?2:1));attr.needsUpdate=mask.needsUpdate=true
  }
 }
 function lighting(o){
  const {id,R,solid:a,lit:b,profile,H,M,hemi,sun,sky}=o;
  const accent=profile[6],glow=(x,y,z,s)=>o.flare([x,y,z],accent,s);
  hemi.color.set(profile[4]);sun.color.set(profile[5]);
  sun.intensity=M.sun[1]*profile[7];hemi.intensity=M.hemi[2]*(id==='neon'?1.02:1.12);
  sky.uCloud.value.x+=profile[0]==='rain'?-.095:.023;
  sky.uCloud.value.y=min(.98,sky.uCloud.value.y*(profile[0]==='rain'?1.28:1));
  for(let m of o.items){
   if(m.isMesh&&m.geometry===o.geo.BOX&&m.scale.x===.5&&m.scale.y===.15&&m.scale.z===.3){
    let {x,y,z}=m.position;
    a.panel(x,y+.109,z,.64,.13,.46,slate);
    b.panel(x,y-.066,z,.52,.064,.345,accent);glow(x,y-.1,z,2.45)
   }
  }
  if(id==='ironworks'){
   for(let j of [-1,1])for(let x of [-13,-9,9,13]){
    b.panel(x,4.74,j*10.94,2.91,.075,.133,accent);glow(x,4.74,j*11,2.8)
   }
   for(let i=0;i<12;i++){let t=i*PI/6;glow(cos(t)*4.8,.3,-20+sin(t)*4.8,4)}
  }
  if(id==='frost'||id==='outpost'){
   let x=id==='frost'?-10:0,z=x?9:0;
   glow(x,H(x,z)+(x?13:15),z,3.4);
   for(let j of [-1,1])for(let i of [-1,1]){
    let X=j*(x?9:44),Z=i*(x?8:14);
    if(x&&i===j||!x)glow(X-j*4.36,H(X,Z)+2.36,Z,3.84)
   }
  }
  if(id==='gorge'||id==='relic'||id==='jungle'||id==='tidal'){
   const r={gorge:4,jungle:2.6,tidal:12,relic:17.93}[id];
   for(let j of [-1,1])for(let i of [-1,1]){
    let x=r*j,z=id==='relic'?i*2:r*i,y=H(0,0)+(id==='gorge'?5.71:id==='tidal'?6.35:id==='jungle'?7.93:4.1);
    glow(x,y,z,2.37)
   }
  }
  if(id==='court')for(let j of [-1,1])for(let x of [-27,-18,18,27]){
   for(let k=-2;k<=2;k++){b.panel(x+k,14.5,j*24.83,.71,.48,.08,0xf0ffff);o.flare([x+k,14.5,j*24.64],0xdefbff,5.21)}
  }
  if(id==='acres')glow(23,16.9,-49,2.5);
  if(id==='mesa')for(let j of [-1,1])for(let i of [-1,1])glow(j*73,H(j*73,i*86)+26,i*86,4.8);
  if(id==='neon')for(let j of [-1,1])for(let x=-30;x<=30;x+=10)o.flare([x,3.25,j*17.1],x%20?0xec667a:0x68e4fb,1.48);
  const p=[],c=[],s=[];
  for(let [xyz,col,r] of o.lights){
   p.push(...xyz);c.push(...new T.Color(col).toArray());s.push(r)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('tint',new T.Float32BufferAttribute(c,3));g.setAttribute('size',new T.Float32BufferAttribute(s,1));
  const material=new T.ShaderMaterial({uniforms:{px:{value:400},clock:{value:0}},
   vertexShader:`attribute vec3 tint;attribute float size;uniform float px;uniform float clock;
    varying vec3 hue;
    void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(px*size/max(-v.z,1.),2.,124.);
     hue=tint*(1.-smoothstep(40.,108.,-v.z))*(.96+.04*sin(clock*2.+position.x));}`,
   fragmentShader:`varying vec3 hue;void main(){
     vec2 d=gl_PointCoord*2.-1.;float q=dot(d,d);
     float a=.22*exp(-5.*q)+.57*exp(-63.*q)+.14*exp(-2.7*d.x*d.x-380.*d.y*d.y);
     gl_FragColor=vec4(hue,a);}`,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
  const lights=new T.Points(g,material);lights.raycast=()=>{};lights.name='Lamp bloom';o.root.add(lights);
  const gain=sun.intensity;
  return (t,camera,q,height)=>{
   material.uniforms.px.value=height*.72;material.uniforms.clock.value=t;
   sun.intensity=gain*(.97+.03*cos(t*.21));
   lights.visible=q!=='low'
  }
 }
 // Directional shadow color and rain sheen use the same world coordinates as the terrain.
 function ground(o){
  if(o.id==='neon'||o.id==='court')return;
  const m=o.terrain.material,prev=m.onBeforeCompile,wet=o.profile[0]==='rain';
  const stamp={value:0};
  m.onBeforeCompile=sh=>{
   prev(sh);sh.uniforms.pfClock=stamp;
   sh.fragmentShader='uniform float pfClock;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
    vec2 windUV=vTW.xz*.006+vec2(.0021,.00073)*pfClock;
    float cover=texture2D(uRT,windUV).r;
    diffuseColor.rgb*=mix(.74,1.12,smoothstep(.29,.84,cover));
    ${wet?`float rainPatch=smoothstep(.39,.7,texture2D(uRT,vTW.xz*.043).r);
    float fres=pow(1.-clamp(normalize(cameraPosition-vTW).y,0.,1.),3.);
    diffuseColor.rgb=diffuseColor.rgb*(1.-.23*rainPatch)+rainPatch*fres*vec3(.05,.076,.109);
    `:''}
    #include <roughnessmap_fragment>
    ${wet?'roughnessFactor=mix(roughnessFactor,.26,rainPatch);':''}`)
  };
  m.customProgramCacheKey=()=>wet?'pf27wet':'pf27dry';
  o.tick.push(t=>{stamp.value=t})
 }
 // A small spectator camera or survey craft on a closed route outside the arena.
 function traffic(o){
  if(!['court','neon','dropzone','docks','city','acres','mesa'].includes(o.id))return;
  const g=new T.Group(),arena=o.id==='court',r=arena?24:(o.M.bound||82)*1.16;
  attach(g,'Sky courier',(a,b)=>{
   a.body([[-2.87,.66,.12,.77],[-1.45,1.01,-.16,1.36],[1.52,.92,-.02,1.15],[2.53,.48,.06,.72]],metal);
   a.body([[.9,.63,.77,.41],[1.74,.67,.55,.49],[2.53,.48,.39,.39]],glass);
   for(let j of [-1,1]){
    a.panel(j*1.47,.42,-.4,1.74,.21,1.31,slate);
    a.rod([j*2.19,.38,-1.52],[j*2.19,.38,.81],.46,slate,8,.4,true);
    b.rod([j*2.19,.38,-1.53],[j*2.19,.38,-1.57],.34,0x7eedff,8,.34,true);
    b.panel(j*2.55,.54,.24,.19,.15,.31,j>0?0xff5849:0x6aff96)
   }
  });
  g.name='Background transit';g.scale.setScalar(arena?.51:1.28);o.root.add(g);
  o.tick.push((t,cam,q)=>{
   const u=t*(arena?.154:.029)+o.M.seed%5;
   g.position.set(r*sin(u),arena?15:34+sin(u*3)*2,(arena?17:r)*cos(u));g.rotation.set(0,u+PI/2,.072);g.visible=q!=='low'
  })
 }
 function add(id,M,world,H,terrain,items,boxes,geo,hemi,sun,sky,snowP){
  if(!enabled||!profiles[id])return;
  const root=new T.Group();world.add(root);root.name='Fieldwork / '+id;
  const o=current={id,M,H,root,terrain,items,boxes,geo,profile:profiles[id],hemi,sun,sky,
   R:rng(M.seed^0x756b122),solid:new Batch(),lit:new Batch(),leaves:new Batch(),lights:[],tick:[]};
  o.flare=(p,c,r)=>o.lights.push([p,c,r]);
  snowP.visible=false;
  streets(o);foliage(o);traffic(o);ground(o);
  o.tick.push(weather(o),lighting(o));
  const wave={value:0};
  const green=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  green.onBeforeCompile=sh=>{
   T.Material.prototype.onBeforeCompile.call(green,sh);
   sh.uniforms.gust=wave;sh.vertexShader='uniform float gust;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float w=sin(position.x*.45+position.z*.58+gust)+.28*cos(position.x*.84-gust*1.43);
    transformed.x+=.044*w;transformed.z+=.021*w;`)
  };
  green.customProgramCacheKey=()=>'foliage27';
  o.tick.push(t=>{wave.value=t*(1.2+.29*o.profile[1])});
  for(let [batch,mat,label] of [[o.leaves,green,'Canopy'],[o.solid,coat,'Street detail'],[o.lit,luminous,'Running lights']]){
   let mesh=batch.mesh(mat,label);
   if(mesh){mesh.receiveShadow=true;root.add(mesh)}
  }
  // Drop CPU scratch arrays and level references once GPU buffers have been created.
  o.leaves=o.solid=o.lit=o.lights=o.items=o.boxes=null
 }
 function tick(t,camera,q,height){
  if(current)for(let f of current.tick)f(t,camera,q,height)
 }
 function clear(){
  if(!current)return;
  current.root.traverse(m=>{
   if(!m.geometry||m.parent!==current.root)return;
   m.geometry.dispose();if(m.material!==coat&&m.material!==luminous)m.material.dispose()
  });
  if(current.root.parent)current.root.parent.remove(current.root);current=null
 }
 return {add,tick,clear,dress,enabled}
})();
