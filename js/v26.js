/* Planetfall v26 | World detail
 * Static scenery is drawn in indexed batches independent of the original simulation.
 * Paint and geometry share an art-only seed. No network requests or game RNG.
 */
window.PF26=(()=>{
 const T=THREE,pi=Math.PI,tau=pi*2,{cos,sin,abs,min,max}=Math;
 const enabled=new URLSearchParams(location.search).get('visual')!=='v25'&&PF24.active;
 const active=id=>enabled&&id!=='neon';
 const styles={
 // haze, near / far, sky zenith / middle / horizon, surface light, accent
 city:[0x997863,30,166,0x192530,0x675955,0xf29657,.74,0xffb45a],
 docks:[0x88776c,27,143,0x112233,0x495566,0xe79966,.73,0xffc160],
 ironworks:[0x654942,22,129,0x100f1b,0x3c2b36,0xb94e26,.53,0xff712e],
 frost:[0x597aa2,24,158,0x010616,0x0d2242,0x367795,.51,0x76faff],
 outpost:[0x8897a8,23,144,0x24344d,0x647388,0xf4bf97,.55,0xffbc6b],
 acres:[0xbe9d77,34,177,0x144679,0x5390bc,0xf6c48d,.66,0xffb866],
 gorge:[0x91adbc,33,208,0x112951,0x357597,0xffc399,.67,0x64eaff],
 mesa:[0xb36d54,39,222,0x201031,0x673758,0xff763c,.66,0xffad53],
 jungle:[0x779281,23,148,0x134354,0x64928f,0xffdf98,.49,0x79ffe4],
 tidal:[0x78aabe,39,223,0x0a365c,0x3688a7,0xffdba0,.66,0xffb95a],
 relic:[0xb5896c,36,201,0x112952,0x337c99,0xf7a753,.71,0x64f5ff],
 dropzone:[0x86a4ad,113,505,0x102f54,0x407794,0xf5c683,.68,0xffb85a],
 court:[0x413564,34,135,0x070b1c,0x221444,0xbb5676,.7,0xa5edff]
 };
 let seed=92,atlas,baked,layer;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=list=>list[Math.floor(rnd()*list.length)];
 function canvas(n){let c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d')}
 function tex(c){let t=new T.CanvasTexture(c.canvas);t.anisotropy=4;return t}
 const rect=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 function line(c,x,y,u,v,w,k){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function fade(c,x,y,w,h,a,b){let g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,a);g.addColorStop(1,b);rect(c,x,y,w,h,g)}
 function print(c,msg,x,y,w,h,k){c.fillStyle=k;c.textAlign='center';c.font='900 '+h+'px Arial';c.fillText(msg,x,y,w)}
 // A single texture holds weathered cladding, glass, stone, signage and small fittings.
 function makeAtlas(){
  const c=canvas(2048);
  for(let i=0;i<16;i++){
   c.save();c.translate(i%4*512,(i>>2)*512);c.beginPath();c.rect(0,0,512,512);c.clip();
   fade(c,0,0,512,512,'#e6e2da','#8a8986');
   if(i===0)rect(c,0,0,512,512,'white');
   if(i===1||i===2){ // ribbed sheet and interlocking machine panels
    let w=i===1?32:256;
    for(let x=0;x<512;x+=w){
     rect(c,x,0,6,512,'#0006');rect(c,x+6,0,4,512,'#fff7');
     if(i===2)for(let y=0;y<512;y+=128){
      rect(c,x,y,256,6,'#292c31');rect(c,x+8,y+6,248,4,'#fff7');
      for(let k of [20,234])rect(c,x+k,y+17,7,7,'#383e46');
      for(let j=0;j<6;j++)rect(c,x+44+j*13,y+84,7,21,'#272b30')
     }
    }
   }
   if(i===3||i===4){ // fractured masonry and sediment
    let h=i===3?64:16;
    for(let y=0;y<512;y+=h)for(let x=i===4?0:-64*((y/h)%2);x<512;x+=i===4?512:128){
     let l=120+rnd()*90,w=i===4?512:128;
     rect(c,x,y,w,h,'rgb('+l+','+l+','+l+')');rect(c,x,y,w,4,'#18171977');rect(c,x,y+4,w,3,'#fff5');
     if(i===3)rect(c,x,y,5,h,'#29201f99')
    }
    for(let j=0;j<1650;j++)rect(c,rnd()*512,rnd()*512,2+rnd()*50,1+rnd()*7,rnd()<.6?'#20181524':'#fff2')
   }
   if(i===5||i===6){ // lit and shuttered glazing
    rect(c,0,0,512,512,'#101820');
    for(let x=8;x<512;x+=124)for(let y=10;y<512;y+=244){
     const lit=i===5&&rnd()<.67;
     fade(c,x,y,115,232,lit?'#ffe0a1':'#73899a',lit?'#96562b':'#152030');
     rect(c,x,y+40,115,8,'#202634');rect(c,x,y+191,115,40,'#080d19b0');
     for(let a=0;a<8;a++)rect(c,x+rnd()*91,y+150+rnd()*40,21,40,'#10182350');
     for(let a=0;a<12;a++)rect(c,x,y+55+a*10,115,3,'#18202d44')
    }
   }
   if(i===7){
    rect(c,0,0,512,512,'#232529');
    for(let x=-512;x<600;x+=120)line(c,x,512,x+300,0,54,'#ffc24b')
   }
   if(i===8||i===9){ // container doors and cargo livery
    for(let x=0;x<512;x+=i===8?256:32){
     rect(c,x,0,9,512,'#181c25a0');rect(c,x+8,0,5,512,'#fff7');
     if(i===8)for(let a of [44,204]){
      rect(c,x+a-7,0,21,512,'#242732');rect(c,x+a,0,10,512,'#eeeeee');
      for(let y of [39,229,350,468])rect(c,x+a-10,y,32,9,'#343948')
     }
    }
   }
   if(i===10){
    for(let y=0;y<512;y+=32){rect(c,0,y,512,5,'#24273499');rect(c,0,y+5,512,6,'#fff5')}
   }
   if(i===11){
    rect(c,0,0,512,512,'#1f252d');
    for(let y=0;y<512;y+=40)for(let x=0;x<512;x+=40)rect(c,x,y,33,30,pick(['#86301f','#ff984d','#ffdf9b','#38414b']))
   }
   if(i>=12){
    const names=['WEST END','CENTRAL','METRO  04','ARCADE','FREIGHT','NORTH PIER','PORT  07','ATLAS','FOUNDRY','KILN   03','POLAR LAB','ICE   09','RANGER','ZERO  /  2','ACRES','SCHOOL BUS','RUSTWOOD','DEPOT','SUMMIT','SOLAR','BASTION','SECTOR  7','CARGO','FERRY','SMASHBALL','MARINES','ALIENS','PLANETFALL','01','02','03','04'];
    for(let j=0;j<8;j++){
     let n=(i-12)*8+j,y=j*64;
     rect(c,0,y,512,64,'#151f28');rect(c,9,y+7,7,49,'#fff');
     print(c,names[n],262,y+51,454,55,'white');rect(c,493,y+7,7,49,'#fff')
    }
   }
   if(i>0&&i<12){
    for(let j=0;j<480;j++)rect(c,rnd()*512,rnd()*530-90,1+rnd()*4,3+rnd()*110,'#20170f0b');
    fade(c,0,0,512,42,'#10131988','#10131900');fade(c,0,412,512,100,'#0e101400','#14192180')
   }
   c.restore()
  }
  const a=c.getImageData(0,0,2048,2048),p=a.data;
  for(let y=0;y<1536;y++)for(let x=y<512?512:0;x<2048;x++){
   let j=(y*2048+x)*4,d=(rnd()-.5)*37;p[j]+=d;p[j+1]+=d;p[j+2]+=d
  }
  c.putImageData(a,0,0);let t=tex(c);t.encoding=T.sRGBEncoding;return t
 }
 function add(id,M,world,H,terrain,items,boxes,circles,scene,setSky,sky,fu,{trunkG,rockG,coneG,blobG,BOX}){
  if(!active(id))return;
  if(!atlas)atlas=makeAtlas();
  seed=M.seed*739;
  const [haze,near,far,zen,mid,horizon,light,accent]=styles[id];
  scene.fog.color.set(haze);scene.fog.near=near;scene.fog.far=far;
  setSky(zen,mid,horizon);sky.uCloudC.value.multiplyScalar(.6);fu.uSunCol.value.multiplyScalar(.58);
  const snow=id==='outpost'||id==='frost',desert=id==='mesa'||id==='relic',urban=['docks','city','ironworks'].includes(id);
  const size=M.size||220,sun=M.sun[2],k=1536/size;
  const c=canvas(1536);c.translate(768,768);c.scale(k,k);
  // A terrain-aligned paint layer. RGB stores local light and painted markings.
  const path=(x,z,u,v,w,col)=>line(c,x,z,u,v,w,col);
  const stamp=(x,z,w,h,col)=>{
    c.save();c.translate(x,z);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(1,'rgba(15,19,21,0)');rect(c,-1,-1,2,2,g);c.restore()
  };
  rect(c,-size/2,-size/2,size,size,'#fafafa');
  for(let n=0;n<750;n++)stamp((rnd()-.5)*size,(rnd()-.5)*size,2+rnd()*13,2+rnd()*7,'#25232624');
  const road=(x,z,u,v,w,marks=true)=>{
    c.save();c.translate(x,z);c.rotate(Math.atan2(v-z,u-x));let length=Math.hypot(u-x,v-z);
    let bar=(y,h,col)=>rect(c,0,y-h/2,length,h,col);
    bar(0,w+.45,'#444449');bar(0,w,'#7d8084');
    for(let j of [-1,1]){
     bar(j*(w/2-.35),.14,'#dedace');
     for(let i of [-1,1])bar(j*w*.25+i*.67,.44,'#68696c');
    }
    if(marks)for(let a=1;a<length-2;a+=4.5)rect(c,a,-.105,2.4,.21,'#ffce6f');
    c.restore()
  };
  if(id==='city'){
   for(let x of [-30,0,30])road(x,-45,x,45,7);
   for(let z of [-30,0,30])road(-64,z,64,z,z?7:10);
   for(let x of [-30,0,30])for(let j of [-1,1])for(let i=-4;i<=4;i++)rect(c,x+j*5,i*.95,.96,.44,'#d1ccc1')
  }else if(id==='acres')road(0,-45,0,45,10);
  else if(id==='dropzone')road(-126,-55,-64,-55,10);
  else if(id==='docks'||id==='ironworks'){
   for(let x=-48;x<=48;x+=6)for(let j of [-1,1]){
    rect(c,x,j*16,.16,j*8,'#f1bc60');rect(c,x,j*16,6,.16,'#f1bc60');
    for(let a=0;a<7;a++)path(x+a*.8,j*9,x+a*.8+.55,j*9.7,.22,'#ffb654')
   }
   for(let z of [-7,7])path(-44,z,44,z,.17,'#ffe1a1');
   for(let x=-48;x<48;x+=6)for(let z=-42;z<42;z+=6){
    rect(c,x,z,6,.1,'#131a214d');rect(c,x,z,.1,6,'#131a214d')
   }
  }else if(['jungle','tidal','relic'].includes(id)){
   // Broken stone paths taper into vegetation near the ruins.
   for(let j of [-1,1])for(let i=12;i<=55;i++){
    let x=j*i,z=1.95*sin(i*.24)-.5;
    stamp(x,z,3.2,2.5,'#6c51392f');
    for(let a=-2;a<=2;a++)if(rnd()<.65)rect(c,x,z+a*.7,.91,.6,'#69554140')
   }
  }else if(id!=='court'){
   for(let j of [-1,1]){
    c.save();c.translate(0,j*3.2);c.rotate(j*.081);
    for(let r of [-1,1]){
     path(-69,r*.82,69,r*.82,.52,'#2e211d36');
     for(let x=-69;x<69;x+=.55)path(x,r*.82-.23,x+.15,r*.82+.23,.14,'#19233450')
    }
    c.restore()
   }
  }
  if(id==='acres'||id==='city'||id==='dropzone'){
   // Reduce vertex-color discontinuities under the painted streets.
   const a=terrain.geometry.attributes,p=a.position;
   for(let i=0;i<p.count;i++){
    let x=p.getX(i),z=p.getZ(i),hit=id==='acres'?abs(x)<5.1:id==='city'?(abs(z)<5.4||abs(abs(z)-30)<4||abs(x)<4||abs(abs(x)-30)<4):abs(z+55)<5.3&&abs(x+95)<32;
    if(hit)a.color.setXYZ(i,.18,.2,.23)
   }
  }
  for(let i=0;i<24000;i++)rect(c,(rnd()-.5)*size,(rnd()-.5)*size,.08+rnd()*.43,.14,rnd()<.7?'#201a1930':'#fff3');
  // Project static contact shadows even when real-time shadows are disabled.
  for(let b of boxes){
   const w=b.x1-b.x0,d=b.z1-b.z0,x=b.x0+w/2,z=b.z0+d/2,h=min(10,b.top-H(x,z));
   if(h<.18||id==='court')continue;
   stamp(x,z,w*.72+.9,d*.72+.95,'#0c1321b0');
   for(let i=1;i<=6;i++){
    const v=i*h*.105/sun[1];rect(c,b.x0-sun[0]*v,b.z0-sun[2]*v,w,d,'#121c2720')
   }
  }
  for(let q of circles)if(q.r>.15)stamp(q.x,q.z,1.1+q.r*1.7,1+q.r*1.5,'#11182395');
  for(let o of items)if(o.geometry===trunkG){
   let {x,z}=o.position;stamp(x-sun[0]*.054,z-sun[2]*.054,5,3,'#0e1926a0')
  }
  baked=tex(c);baked.flipY=false;
  const old=terrain.material.onBeforeCompile,paint=baked;
  terrain.material.onBeforeCompile=sh=>{
   old(sh);sh.uniforms.pfLight={value:paint};sh.uniforms.pfSize={value:size};sh.uniforms.pfGain={value:light};
   sh.fragmentShader='uniform sampler2D pfLight;uniform float pfSize,pfGain;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 pfAO=texture2D(pfLight,vTW.xz/pfSize+.5).rgb;
    diffuseColor.rgb*=pfGain*pfAO*mix(pfAO,vec3(1.),.47);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.26,.61,.13))),.18);
    diffuseColor.rgb+=vec3(.48,.29,.04)*max(0.,pfAO.r-pfAO.b-.075);
   `)
  };
  terrain.material.customProgramCacheKey=()=>'terrain26';
  // All opaque detailing shares one draw call. Faces are authored in local coordinates.
  const pos=[],rgb=[],uv=[],idx=[],color=new T.Color();
  const white=0xffffff,steel=0x8493a0,dark=0x24303b,black=0x131920,cream=0xf2e4c6;
  const at=(x,z,yaw=0)=>{let u=cos(yaw),v=sin(yaw);return (a,y,b)=>[x+a*u+b*v,y,z+b*u-a*v]};
  const origin=at(0,0);
  function quad(a,b,d,e,col,t=0,s=1){
   let n=pos.length/3;
   pos.push(...a,...b,...d,...e);idx.push(n,n+1,n+2,n,n+2,n+3);
   color.set(col).convertSRGBToLinear().multiplyScalar(s);
   for(let i=0;i<4;i++)rgb.push(color.r,color.g,color.b);
   let j=t<12?t:12+((t-12)>>3),x=(j%4)*512,y=(j>>2)*512+(t<12?0:(t-12)%8*64);
   let l=(x+3)/2048,r=(x+509)/2048,bm=1-(y+(t<12?509:62))/2048,top=1-(y+2)/2048;
   uv.push(l,bm,r,bm,r,top,l,top)
  }
  function face(F,x,y,z,w,h,col,t=0,s=1){
   quad(F(x-w/2,y-h/2,z),F(x+w/2,y-h/2,z),F(x+w/2,y+h/2,z),F(x-w/2,y+h/2,z),col,t,s)
  }
  function box(F,x,y,z,w,h,d,col,t=0,s=1){
   const a=x-w/2,b=x+w/2,l=y-h/2,m=y+h/2,u=z-d/2,v=z+d/2;
   face(F,x,y,v,w,h,col,t,s);face(F,x,y,u,-w,h,col,t,s*.72);
   for(let X of [a,b])quad(F(X,l,u),F(X,l,v),F(X,m,v),F(X,m,u),col,t,s*(X===a?.56:.81));
   quad(F(a,m,u),F(b,m,u),F(b,m,v),F(a,m,v),col,t,s*1.28);
   quad(F(a,l,u),F(b,l,u),F(b,l,v),F(a,l,v),col,t,s*.41)
  }
  function beam(a,b,r,col){
   let v=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
   let d=v.clone().cross(abs(v.y)>.9?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize().multiplyScalar(r/2);
   for(let i=0;i<2;i++){
    const p=(a,k)=>[a[0]+k*d.x,a[1]+k*d.y,a[2]+k*d.z];
    quad(p(a,-1),p(b,-1),p(b,1),p(a,1),col,0,i?.72:1);d.cross(v)
   }
  }
  function sides(x,z,w,d,fn){
   for(let a=0;a<4;a++){
    let r=a*pi/2,off=(a%2?w:d)/2;
    fn(at(x+sin(r)*off,z+cos(r)*off,r),a%2?d:w,a)
   }
  }
  function band(F,x,y,z,w,h,n,col){
   box(F,x,y,z,w,h,.098,black);face(F,x,y,z+.052,w*.98,h*.91,col,12+n,1.55)
  }
  // Sunken window bays and roof flashing. Door segments are left open.
  function facade(x,z,w,d,y,h,col,tall){
   const polar=snow||id==='dropzone'&&x>60&&z>45,city=id==='city',shop=city||id==='dropzone';
   const base=polar?0xbecbd0:city?pick([0xba9882,0x998577,0x737f85,0xa6958a]):col;
   sides(x,z,w,d,(F,W,a)=>{
    if(W<1.8)return;
    const t=polar?2:city?3:id==='acres'?10:1;
    let nf=max(1,Math.floor(h/3)),step=h/nf,n=max(1,Math.round(W/3)),span=W/n;
    for(let j=0;j<n;j++){
     let X=-W/2+(j+.5)*span;
     for(let i=0;i<nf;i++){
      let Y=y+(i+.5)*step;
      face(F,X,Y,.016,span,step,base,t,a===2?.75:1.04);
      if(i===0&&j===0&&W>5.5&&tall){
       box(F,X,y+1.39,.054,span*.89,2.69,.13,dark,10);
       face(F,X,y+2.54,.13,span*.77,.095,accent,0,1.8)
      }else{
       let WW=span*.73,hh=min(step*.38,1.55);
       box(F,X,Y+.18,.059,WW+.23,hh+.17,.119,black);
       face(F,X,Y+.18,.124,WW,hh,white,(i+j+a)%3?6:5);
       box(F,X,Y-hh/2+.09,.1,WW+.31,.105,.25,polar?white:steel);
       if(city&&rnd()<.26)beam(F(X-WW*.46,Y-hh*.31,.15),F(X+WW*.46,Y+hh*.6,.15),.17,0x835735)
      }
     }
     box(F,X-span/2+.055,y+h/2,.064,.12,h,.13,polar?dark:0x554f4d)
    }
    box(F,0,y+.31,.044,W,.61,.13,dark,2);
    box(F,0,y+h-.19,.07,W,.28,.16,polar?0xe48c3c:dark);
    if(W>4.1&&(tall?a===(z>0?2:0):a===0||a===1)){
     const label=polar?(id==='outpost'?12:10)+(x>0?1:0):shop?(city?Math.floor(rnd()*4):z>50?18:z < -100?19:z<0?16:17):14;
     band(F,0,y+min(h-.58,3.1),.155,min(W*.72,5.3),.63,label,accent)
    }
   });
   if(tall){
    box(origin,x,y+h-.05,z,w+.22,.22,d+.22,dark,2);
    box(origin,x+w*.19,y+h+.41,z,w*.24,.86,d*.33,steel,1);
    box(origin,x+w*.19,y+h+.85,z,w*.25,.12,d*.34,black);
   }
  }
  function freight(x,z,w,d,y,h){
   let col=pick([0xcc5438,0x467794,0xba853e,0x448179,0x835250]);
   sides(x,z,w,d,(F,W,a)=>{
    face(F,0,y+h*.5,.041,W,h,col,W>3?9:8);
    for(let j of [-1,1]){
     box(F,j*(W/2-.08),y+h*.5,.061,.16,h,.148,col);
     box(F,0,y+h*.5+j*(h/2-.084),.062,W,.154,.137,col)
    }
    if(W>3){
     if((Math.floor(x+z+y)+a)%3!==0)band(F,-.43,y+h*.62,.06,3.32,.64,pick([4,7,22,5]),cream);
     face(F,2.1,y+h*.77,.055,.77,.32,white,40+(a%4));
     face(F,2.12,y+.44,.063,.58,.33,white,7)
    }else face(F,.42,y+h*.69,.05,.4,.48,white,7)
   });
   box(origin,x,y+h+.013,z,w,.04,d,col,1)
  }
  function vehicle(x,z,y,bus){
   let F=at(x,z,bus?pi/2:0),w=bus?10:4,d=bus?2.8:1.9,h=bus?2.6:1.2;
   const paint=bus?0xe7a232:id==='city'?pick([0x80443a,0x616567,0x463b36]):pick([0x438d95,0xc86350,0x609f76]);
   if(!bus&&window.PF27?.enabled)return;
   box(F,0,y+h*.5,0,w+.025,h+.02,d+.02,paint,bus?10:0);
   if(!bus){
    box(F,-.2,y+1.5,0,2.23,.62,1.716,paint);
    box(F,-.2,y+1.8,0,2.28,.086,1.76,paint);
    for(let a of [-1,1]){
     let p=(t,j)=>F(-.2+a*(1.11+.53*t),y+1.765-.55*t,j*(.811+.049*t));
     quad(p(0,a),p(0,-a),p(1,-a),p(1,a),0x7890a6,6);
     for(let j of [-1,1]){
      beam(p(0,j),p(1,j),.082,paint);quad(p(0,j),p(1,j),F(-.2+a*1.11,y+1.212,j*.86),p(0,j),dark)
     }
    }
   }
   for(let j of [-1,1]){
    const f=(a,b,c)=>F(a*j,b,c*j);
    let n=bus?9:2;
    for(let a=0;a<n;a++)face(f,(a-(n-1)/2)*(bus?1:1.05)-(bus?0:.2*j),y+(bus?1.93:1.47),bus?1.45:.87,bus?.91:.96,bus?.83:.53,white,6);
    for(let i of [0,1])box(f,0,y+.72+i*.34,d/2+.036,w,.079,.09,black);
    for(let a of [-1,1]){
     let X=a*w*.34;
     for(let l=0;l<12;l++){
      const p=(i,r)=>f(X+cos(i*pi/6)*r,y+.36+sin(i*pi/6)*r,d/2+.086);
      quad(p(l,.18),p(l,.455),p(l+1,.455),p(l+1,.18),black);
      quad(p(l,0),p(l,.18),p(l+1,.18),p(l+1,0),steel,2)
     }
     box(f,w*.5,y+.95,a*d*.37,.08,.18,.32,j>0?cream:0xff4b2d)
    }
    box(f,w*.5,y+.4,0,.17,.18,d,steel);
    box(f,w*.5,y+.87,0,.08,.32,d*.51,black,10);
    if(bus){
     box(f,w*.5,y+1.8,0,.09,.94,d*.9,dark,6);
     band(f,0,y+1.27,d*.5+.058,3.32,.37,15,cream)
    }
   }
  }
  // Existing stair, platform and ramp meshes retain their exact transforms.
  function ramp(o){
   o.updateMatrix();let w=o.scale.x,d=o.scale.z,y=.51;
   const p=(x,z)=>new T.Vector3(x,y,z).applyMatrix4(o.matrix).toArray();
   const stone=id==='tidal'||id==='jungle'||id==='relic'||id==='dropzone';
   const along=w>d,pt=(u,v)=>along?p(u,v):p(v,u);
   let n=Math.ceil(max(w,d)/.64);
   for(let i=0;i<n;i++){
    let l=i/n-.5,r=(i+1)/n-.5;
    quad(pt(l,-.5),pt(l,.5),pt(r,.5),pt(r,-.5),stone?0xab997d:0x8293a0,stone?3:2);
    for(let j of [-1,1])beam(pt(l,.47*j),pt(r,.47*j),.079,stone?cream:accent)
   }
  }
  for(let o of items){
   if(o.geometry===BOX&&o.scale.y===.3&&(o.rotation.z||o.rotation.x))ramp(o)
  }
  const detailBlock=(x,z,w,d,y,h,stone)=>{
   const ancient=id==='jungle'||id==='dropzone',fort=id==='tidal';
   sides(x,z,w,d,(F,W,a)=>{
    let n=Math.ceil(W/3.6),nw=W/n;
    for(let i=0;i<n;i++){
     const X=nw*(i+.5)-W/2;
     for(let j=0;j<h;j+=3.4){
      const hh=min(h-j,3.4);
      face(F,X,y+j+hh/2,.025,nw,hh,stone?(ancient?0x998c65:0xb4a18c):id==='ironworks'?0xa56844:0x7992a4,stone?3:id==='ironworks'?1:2,1-a*.086)
     }
     box(F,X-nw/2+.075,y+h*.5,.078,.144,h,.21,stone?0x615a49:dark,stone?3:0);
     if(fort&&h>2.4){
      box(F,X,y+1.96,.058,.38,1.11,.11,black);
      box(F,X,y+2.54,.093,.69,.17,.2,cream)
     }else if(ancient){
      for(let j=0;j<9;j++){
       let X1=X+(rnd()-.5)*nw,len=.1+rnd()*.63;
       face(F,X1,y+h-len*.5,.146,.17,len,pick([0x4a6335,0x364f2a,0x668036]),4)
      }
     }else if(!stone&&W>1.45){
      face(F,X,y+h*.8,.053,nw*.65,h*.16,white,id==='ironworks'?11:7);
      if(h>2.4&&i===Math.floor(n/2)&&(id!=='ironworks'||x<0))band(F,X,y+h*.54,.077,nw*.76,.53,id==='ironworks'?8+(a%2):20,accent)
     }
    }
    box(F,0,y+h-.12,.083,W,.24,.213,stone?0xbaa782:dark,stone?3:0);
    if(!stone||ancient)face(F,0,y+h-.172,.201,W*.83,.065,accent,0,1.8)
   })
  };
  for(let b of boxes){
   let {x,y:Y,z}=b.m.position,{x:w,y:h,z:d}=b.m.scale,y=b.y0;
   let col=b.m.material.color.getHex();
   if((w===2.5&&d===6.1)||(w===6.1&&d===2.5))freight(x,z,w,d,y,h);
   else if(w===4&&d===1.9||id==='acres'&&w===2.8&&d===10)vehicle(x,z,b.top-(w===4?1.2:2.6),w!==4);
   else if(min(w,d)===.4&&h>=2.7)facade(x,z,w,d,y,h,col,false);
   else if(['city','dropzone'].includes(id)&&min(w,d)>5&&h>3.9&&!(id==='dropzone'&&x>65&&z<0))facade(x,z,w,d,y,h,col,true);
   else if(w===1.3&&d===1.3||w===1.1&&d===1.1){
    box(origin,x,Y,z,w+.02,h+.02,d+.02,0x998868,2);
    for(let j of [-1,1])box(origin,x+w*.33*j,Y,z,.083,h+.054,d+.05,black)
   }else if(h>=.75&&min(w,d)>=.5&&max(w,d)>1.6&&id!=='court'){
    detailBlock(x,z,w,d,y,h,['jungle','tidal','relic','dropzone','mesa'].includes(id))
   }
  }
  // Layered skylines and eroded rock profiles beyond the playable boundary.
  function peak(x,z,y,r,h,palette,tiers,cap=0){
   const N=11,a=rnd()*pi,shape=Array.from({length:N},()=>.72+.32*rnd());
   let prev;
   for(let i=0;i<tiers.length;i++){
    let [v,s]=tiers[i],row=[];
    for(let j=0;j<N;j++){
     let ang=a+tau*j/N,R=r*shape[j]*s;
     row.push([x+cos(ang)*R,y+h*(v+rnd()*.043),z+sin(ang)*R])
    }
    if(prev)for(let j=0;j<N;j++){
     let k=(j+1)%N;
     quad(prev[j],prev[k],row[k],row[j],i===tiers.length-1&&cap?cap:pick(palette),4,.82+.32*cos(a+tau*j/N))
    }
    prev=row
   }
  }
  const strata=[[0,1.26],[.17,1],[.32,.83],[.36,.97],[.5,.78],[.82,.68],[.86,.91],[.96,.85],[1,0]];
  const rock=[0xc87848,0x9e5739,0xbb673e],ice=[0x5a6b81,0x677a90,0x889baf];
  if(!urban&&id!=='court'){
   let r=(M.bound||82)+29;
   for(let i=0;i<42;i++){
    let a=i*tau/42,d=r+3+rnd()*38,arid=desert||id==='acres',tropical=['jungle','tidal'].includes(id);
    if(id==='tidal'&&i%9>3)continue;
    peak(cos(a)*d,sin(a)*d,-10,18+rnd()*22,(id==='tidal'?11:23)+rnd()*(id==='acres'?12:31),
      arid?rock:tropical?[0x31554b,0x42635d,0x567361]:ice,
      arid?strata:[[0,1.42],[.47,1],[.58,.87],[.73,.64],[.92,.3],[1,0]],snow||id==='gorge'?0xe3edf0:0)
   }
  }
  for(let o of items){
   const {x,y,z}=o.position,s=o.scale;
   if(o.geometry===rockG&&s.y<=2.3&&o.rotation.x!==0){
    const palette=snow?ice:desert?rock:urban?[0x817463,0x645a56,0x776969]:[0x756d5e,0x5f5a4f,0x898474];
    peak(x,z,y-s.y*.92,s.x*1.04,s.y*1.86,palette,[[0,.63],[.49,1],[.85,.83],[1,0]]);
    o.visible=false
   }
   if(o.geometry===rockG&&(desert||id==='acres')&&s.y>3&&o.rotation.x===0){
    let r=s.x/2.4;
    peak(x,z,H(x,z)-r,r*3,r*8.36,rock,strata,0xdf9160);o.visible=false
   }else if(o.geometry===rockG&&(desert||id==='acres')&&o.rotation.x===0&&s.y<3)o.visible=false;
   if(o.geometry===coneG&&(!window.PF27?.enabled||id==='dropzone')){
    const cap=snow&&o.material.color.getHex()===0xf4f8ff;
    for(let i=0;i<9;i++){
     let F=at(x,z,tau*i/9+y),R=s.x*(.94+rnd()*.29);
     quad(F(-R*.37,y-s.y*.37,R*.83),F(0,y-s.y*.53,R),F(R*.36,y-s.y*.31,R*.86),F(0,y+s.y*.39,.03),
      cap?0xd3e3f4:pick([0x203f3c,0x35504c,0x233534]),4)
    }
   }
   if(o.geometry===blobG&&id==='jungle'&&s.x>2&&!window.PF27?.enabled){
    for(let j=0;j<18;j++){
     let F=at(x,z,tau*j/18),r=s.x*(.79+rnd()*.46);
     quad(F(-1,y-.36,r*.68),F(0,y-.8,r),F(1.3,y,r*.73),F(0,y+1,0),pick([0x335637,0x577637,0x637f49]),4);
     if(j%3===0)beam(F(0,y-.06,r*.7),F(.16,y-rnd()*3.7,r*.6),.046,0x223b24)
    }
   }
   if(o.userData.crown){
    let [cx,cy,cz,k]=o.userData.crown;
    for(let j=0;j<13;j++){
     let F=at(cx,cz,tau*j/13),l=k*(2.2+rnd()*1.35),up=k*(1.1+rnd());
     const p=(t,w)=>F(w,cy+up*t-l*.88*t*t-abs(w)*.49,t*l);
     for(let i=0;i<7;i++){
      let t=i/7,r=t+.15,w=k*(.07+.38*sin(t*pi));
      for(let a of [-1,1])quad(p(t,0),p(t+.095,w*a),p(r+.07,w*a*.87),p(r,0),pick([0x33633b,0x517837,0x679146]))
     }
    }
   }
  }
  if(['tidal','jungle','gorge','relic','mesa'].includes(id)){
   // Ground cover stays below ankle or knee height. No added obstacles.
   for(let i=0;i<390;i++){
    let a=rnd()*tau,r=12+rnd()*(M.area||66),x=r*cos(a),z=r*sin(a),y=H(x,z);
    if(y<-.9||abs(z)<1.65||id==='gorge'&&abs(z)>36)continue;
    let arid=id==='relic'||id==='mesa';
    for(let j=0;j<6;j++){
     let F=at(x,z,j*2.4),w=.06+rnd()*.16,h=.14+rnd()*.37;
     quad(F(-w*.33,y-.07,0),F(w*.33,y-.07,0),F(w*.66,y+h*.65,h*.54),F(0,y+h,h),pick(arid?[0x876434,0xa69251,0x717138]:[0x425830,0x769442,0x5d783c]),4)
    }
   }
  }
  if(id==='outpost'){
   for(let sx of [-1,1])for(let j of [-1,1])for(let z=-43;z<44;z+=2.4){
    let x=sx*26+2.5*sin(z*.18)+j*2.32;
    let y=H(x,z);
    for(let k=0;k<3;k++)box(origin,x,y-.17+k*.18,z,.13,.15,2.34,0x725139,4);
    box(origin,x,y+.04,z,.18,.69,.14,dark);
    if(abs(z%12)<1.2)box(origin,x,y+.36,z,.2,.12,.18,accent)
   }
  }
  if(urban){
   for(let i=0;i<46;i++){
    let a=i*tau/46,r=(M.bound||82)+12+rnd()*16,x=r*cos(a),z=r*sin(a),w=8+rnd()*14,h=12+rnd()*32,F=at(x,z,-a-pi/2);
    if(id==='docks'&&z>39)continue;
    box(F,0,h*.5-5,0,w,h+10,9,pick([0x3b4851,0x5a5e65,0x6b6866]),1);
    for(let l=3;l<h-2;l+=3.5)face(F,0,l,4.53,w*.85,1.7,steel,rnd()<.18?5:6,.71);
    box(F,1,h+.5,0,w*.5,2,6,0x44464e,2);
    if(i%3===1){box(F,2,h+3,0,.17,8,.17,dark);box(F,2,h+7,0,.3,.32,.3,0xff632d)}
   }
  }
  function truss(x,z,y,w,h,n,col){
   sides(x,z,w,w,(F,W)=>{
    for(let i=0;i<n;i++){
     let Y=y+i*h/n,a=(i%2?1:-1)*W/2;
     beam(F(-a,Y,0),F(a,Y+h/n,0),.137,col);box(F,0,Y,0,W,.137,.137,col)
    }
   })
  }
  function mast(x,z,y,h,w,col){
   truss(x,z,y,w,h,5,col);
   for(let a of [-1,1])for(let j of [-1,1])box(origin,x+a*w/2,y+h*.5,z+j*w/2,.2,h,.2,col);
   box(origin,x,y+h,z,w+.58,.34,w+.58,dark,2);
   box(origin,x,y+h+.21,z,w+.43,.11,w+.43,accent)
  }
  if(id==='docks'){
   for(let x of [-22,22]){
    truss(x,28,H(x,28),6,14,4,0xda8d29);
    for(let j of [-1,1])beam([x+j*2,14,31],[x,15,43],.155,0xe4842e);
    box(origin,x+1.8,15.6,30,2,2,2.7,0xffb840,6);
    band(at(x,31.63),0,13.45,0,4.3,.88,5,cream)
   }
   band(at(0,-21.1),0,4.53,0,6.2,.71,6,accent);
   for(let i=-2;i<3;i++)for(let j=0;j<2;j++)freight(i*6.22,59,6.1,2.5,9+2.6*j,2.6)
  }
  if(id==='ironworks'){
   for(let [x,z,h] of [[-34,-28,22],[34,28,26],[-20,30,18]]){
    for(let j=0;j<5;j++)box(origin,x,H(x,z)+h-1-j*3,z,3.86,.38,3.86,j?dark:accent,2);
    mast(x+2.5,z,H(x,z),h*.87,1.2,0xa87b5b)
   }
   for(let j of [-1,1]){
    for(let x=-14;x<=14;x+=4){
     let F=at(x,0);
     beam(F(-2,5.48,10*j),F(2,7,10*j),.21,0xba693d);
     beam(F(2,7,10*j),F(2,5.48,10*j),.17,steel);
     box(F,0,5.61,j*10,4,.14,.23,accent);
     box(F,0,6.97,j*10,4,.27,.28,dark)
    }
    box(origin,0,3.42,j*1.23,26,.08,.07,accent);
    for(let x of [-21,21])box(origin,x,2,j*14,.24,5,.28,dark)
   }
  }
  if(id==='frost'||id==='outpost'){
   let x=id==='frost'?-10:0,z=x?9:0,w=x?2.4:4.4;
   truss(x,z,H(x,z),w,x?12:8,4,steel);
   for(let y of (x?[4,8,11.7]:[4.9,7.8]))box(origin,x,H(x,z)+y,z,w+.18,.12,w+.18,accent);
   for(let j of [-1,1]){
    const F=at(x+j*(w/2+.05),z,j*pi/2);
    band(F,0,H(x,z)+(x?7.5:4.35),.06,w,.56,x?11:13,accent);
    mast(j*16,-(M.bound||82)-2,0,28,3.7,0x636c7c)
   }
  }
  if(id==='acres'){
   mast(23,-49,1,11,4.5,0x795a4b);
   box(origin,23,14,-49,7,5,7,0xc57d5a,1);box(origin,23,16.6,-49,7.6,.4,7.6,dark);
   band(at(23,-45.4),0,14,0,6.1,1.4,14,cream)
  }
  if(id==='gorge'||id==='mesa'){
   for(let j of [-1,1])for(let i of [-1,1]){
    let x=j*(id==='gorge'?47:73),z=i*(id==='gorge'?49:86),y=H(x,z);
    mast(x,z,y,21,4,steel);
    box(origin,x,y+24,z,5,6,5,0x80939f,2);box(origin,x,y+26,z,5.25,.39,5.25,j>0?0xb56cff:0x64eaff)
   }
  }
  if(id==='relic'){
   for(let [x,z,r,a] of [[0,0,18,0],[-30,30,9,.8],[30,-30,9,.8]]){
    let F=at(x,z,a),y=H(x,z)-1;
    const p=(ang,dist,v)=>F(cos(ang)*r*dist,y+sin(ang)*r*dist,v*r);
    for(let i=0;i<28;i++){
     let t=i*pi/28,u=t+pi/29;
     for(let j of [-1,1]){
      quad(p(t,.925,.11*j),p(t,1.08,.11*j),p(u,1.08,.11*j),p(u,.925,.11*j),0xbc9964,2);
      beam(p(t,1,.115*j),p(u,1,.115*j),.135,accent)
     }
    }
   }
  }
  if(id==='tidal'||id==='jungle'){
   for(let j of [-1,1])for(let i of [-1,1]){
    const fort=id==='tidal',x=j*(fort?12:2.6),z=i*(fort?12:2.6),y=fort?H(0,0)+4.2:5.8;
    box(origin,x,y+1.26,z,.74,2.52,.74,0x918268,3);
    box(origin,x,y+2.42,z,1.1,.34,1.1,0xd4b384,3);
    box(origin,x,y+2.14,z,.87,.14,.87,accent);
    if(fort){
     box(origin,x,y+3.81,z,.065,3.1,.065,dark);
     quad([x,y+5.3,z],[x+1.84,y+4.87,z+.19],[x+1.84,y+4,z+.19],[x,y+4.35,z],j>0?0xe65f32:0x2676a6,1)
    }
   }
  }
  if(id==='court'){
   for(let j of [-1,1]){
    let F=at(0,j*14.25,j>0?pi:0);
    for(let i=-4;i<=4;i++){
     band(F,i*6.5,1.3,0,6.38,1.25,24+(i+4)%4,i%2?accent:0xffbb66);
     box(F,i*6.5,9.9,-12,6.55,1.2,.32,dark);
     face(F,i*6.5,9.86,-11.8,6.39,.61,i%2?accent:0xdd89ff,11);
    }
    for(let x of [-27,-18,18,27]){
     mast(x,j*26,H(x,j*26),10,1.7,steel);
     box(F,x,14.5,-11,6,2,.55,dark);face(F,x,14.5,-10.69,5.7,1.8,white,5,2.6)
    }
    band(F,0,13,-11.5,17,2.9,24,white)
   }
  }
  const g=new T.BufferGeometry();
  for(const [key,a,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
  g.setIndex(idx);
  layer=new T.Mesh(g,new T.MeshBasicMaterial({map:atlas,vertexColors:true,side:T.DoubleSide}));
  layer.name='World detail / '+id;world.add(layer)
 }
 function clear(){
  if(layer){layer.geometry.dispose();layer.material.dispose();layer=null}
  if(baked){baked.dispose();baked=null}
 }
 return {active,add,clear}
})();
