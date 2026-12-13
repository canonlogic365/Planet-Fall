/* Planetfall v24 | Breakwater Row
 * All visual geometry and texture layouts are local to this module.
 * Simulation colliders remain in the original map. One independent art seed.
 */
window.PF24=(()=>{
 const params=new URLSearchParams(location.search);
 const active=!['v23','v22'].includes(params.get('visual'));
 let cached,roadMat,base=1,ratio=1,samples=[],lastChange=0;
 const size=()=>Math.sqrt(960*540/(innerWidth*innerHeight));
 function scale(q){
   base=Math.min(devicePixelRatio||1,q==='high'?1.5:q==='balanced'?Math.min(.95,size()*1.18):Math.min(.78,size()*.86));
   ratio=base;samples=[];lastChange=performance.now();return ratio
 }
 function adapt(r,q,dt,play){
   if(!play||q!=='balanced'||document.hidden||!active||params.has('fixed'))return;
   const now=performance.now();
   if(now-lastChange<2200)return;
   if(dt>0&&dt<600)samples.push(dt);
   if(samples.length<35)return;
   const ms=samples.reduce((a,b)=>a+b,0)/samples.length;samples=[];
   const next=Math.min(base, Math.max(Math.min(.55*size(),base),ratio*(ms>36?.83:ms<23?1.09:1)));
   if(Math.abs(ratio-next)>.008){ratio=next;r.setPixelRatio(ratio);lastChange=now}
 }
 const cars=[[-24,-4,0],[24,4,0],[-6,9,1],[6,-9,1],[-30,10,1],[30,-10,1]];
 const lamps=[[-28,-14],[-10,-14],[10,-14],[28,-14],[-28,14],[-10,14],[10,14],[28,14],[-20,0],[20,0]];
 const names=['TIDEWAY','KIOSK 09','NORTHLINE','EAST DOCK','MONO','RED STAR','BAY CITY','PACIFIC'];
 const sub=['FISH  MARKET','NEWS   /   COFFEE','TRANSIT OFFICE','FREIGHT  CO.','RECORDS','NIGHT  CANTEEN','MOTOR  WORKS','HOTEL'];
 const inks=['#72efee','#ffb555','#90dfff','#f59456','#ed85bc','#ff674e','#ffd273','#6fe2d2'];
 function build(T,H,shops,crates){
  let seed=30894;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const group=new T.Group();group.name='Breakwater Row | Neon Heights';
  const canvas=(n,h=n)=>{let c=document.createElement('canvas');c.width=n;c.height=h;return c.getContext('2d',{alpha:false})};
  const ctx=canvas(2048),r=canvas(2048);
  function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function grad(c,x,y,w,h,colors){
   let g=c.createLinearGradient(x,y,x,y+h);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));rect(c,x,y,w,h,g)
  }
  function pool(c,x,y,w,h,col){
   c.save();c.translate(x,y);c.scale(w,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent');
   rect(c,-1,-1,2,2,g);c.restore()
  }
  function line(c,x,y,u,v,w,col){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  function tile(i,fn){ctx.save();ctx.translate(i%4*512,Math.floor(i/4)*512);ctx.beginPath();ctx.rect(0,0,512,512);ctx.clip();fn(ctx);ctx.restore()}
  const fill=(c,col)=>rect(c,0,0,512,512,col);
  function grain(c,n){
   for(let k=0;k<n;k++)rect(c,rnd()*512,rnd()*512,rnd()*4+1,rnd()*2+1,rnd()<.5?'#ffedce18':'#070c1726')
  }
  tile(0,c=>fill(c,'#ffffff'));
  // Masonry, aggregate, fluted metal, and strip glazing.
  tile(1,c=>{
    fill(c,'#29272a');for(let j=0;j<22;j++)for(let i=-1;i<7;i++){
     let x=i*80+j%2*40,y=j*24;rect(c,x,y,78,22,['#865142','#794737','#573e3a','#734a42','#5f433b'][Math.floor(rnd()*5)]);
     rect(c,x,y,77,1.6,'#c4a28b77');rect(c,x+2,y+17,75,5,'#1a142632')
    }
  });
  tile(2,c=>{fill(c,'#939088');for(let i=0;i<512;i+=128){rect(c,i,0,2,512,'#5b5854');for(let j=0;j<512;j+=128){rect(c,0,j,512,1,'#4b504d');rect(c,i+9,j+9,3,3,'#3c4140')}}});
  tile(3,c=>{fill(c,'#737983');for(let i=0;i<512;i+=13){rect(c,i,0,4,512,'#32353c');rect(c,i+4,0,2,512,'#bab6a8')}});
  for(let i=1;i<=3;i++)tile(i,c=>{
   for(let j=0;j<130;j++){let x=rnd()*512;grad(c,x,0,rnd()*12,20+rnd()*360,['#191a1fb0','transparent'])}
   grain(c,7800);grad(c,0,0,512,512,['#0d111b9e','transparent','#17192412','#10121840','#080e19d9'])
  });
  for(let i=4;i<=5;i++)tile(i,c=>{
    fill(c,'#131e29');for(let j=0;j<12;j++)for(let k=0;k<11;k++){
      let x=k*47+3,y=j*43+3;
      let on=rnd()<(i===4?.25:.11);
      rect(c,x,y,43,37,'#364552');grad(c,x,y+2,43,34,on?(rnd()<.75?['#ffc883','#8a6142']:['#c1dee2','#58808d']):['#354454','#182331']);
      rect(c,x+19,y,3,38,'#17202c');rect(c,x,y,43,rnd()*19,'#161e2aa0');
      if(rnd()<.6)rect(c,x+rnd()*22,y+18,11,18,'#0e172870')
    }
   grad(c,0,0,512,512,['transparent','#142231e0'])
  });
  for(let i=6;i<=7;i++)tile(i,c=>{
    const warm=i===6;
    grad(c,0,0,512,512,warm?['#453125','#f1ac65','#895539','#251e1d']:['#122437','#6999a3','#35505a','#162027']);
    for(let k=0;k<3;k++){
     let x=35+k*162;rect(c,x,105,132,365,'#16161d94');
     for(let j=0;j<4;j++){
       for(let l=0;l<12;l++)rect(c,x+l*11,196+70*j,9,-10-rnd()*53,['#b67942','#9eae96','#744240','#e5d187','#1e2f36'][Math.floor(rnd()*5)]);
       rect(c,x,195+j*70,132,9,'#242227')
     }
    }
    for(let k=0;k<3;k++){pool(c,78+k*170,75,135,115,warm?'#ffbf6b':'#bff8fe');rect(c,18+k*170,57,136,8,'#fff9dc')}
    for(let k=0;k<7;k++)rect(c,0,k*8,512,4,'#0d1522cf');
    for(let k=0;k<6;k++)rect(c,0,400+k*21,512,13,'#161b21aa');
    c.save();c.transform(1,0,-.42,1,0,0);rect(c,200,0,140,512,'#bcefff19');rect(c,362,0,27,512,'#bcefff19');c.restore();
    grain(c,2800);grad(c,0,0,512,512,['#06111c88','transparent','#08101ea6'])
  });
  for(let i=0;i<8;i++)tile(8+i,c=>{
    fill(c,'#0e1923');c.translate(0,192);c.scale(1,.25);c.textAlign='center';c.fillStyle=inks[i];c.shadowColor=inks[i];c.shadowBlur=6;
    c.font='900 84px Arial,sans-serif';c.save();c.scale(1,3.1);c.fillText(names[i],256,109,460);c.restore();
    c.font='bold 43px Arial,sans-serif';c.fillText(sub[i],256,432,418);
    rect(c,18,32,476,9,inks[i]);rect(c,18,475,476,9,inks[i]);grain(c,1600)
  });
  const atlas=new T.CanvasTexture(ctx.canvas);atlas.encoding=T.sRGBEncoding;atlas.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  // Mesh assembly in local coordinates. Fixed shadows are baked into vertex colours.
  const batches=new Map();let batch,ox=0,oz=0,co=1,si=0;
  function at(x,z,angle=0,detail=false){
    ox=x;oz=z;co=Math.cos(angle);si=Math.sin(angle);
    const k=[Math.round(x/22),Math.round(z/22),detail].join('/');
    if(!batches.has(k))batches.set(k,{v:[],c:[],uv:[],i:[],detail});
    batch=batches.get(k)
  }
  function to(x,y,z){return [ox+x*co+z*si,y,oz+z*co-x*si]}
  const tint=new T.Color();
  function quad(a,b,c,d,col,t=0,k=1,shade=1){
    const {v,uv,i,c:colors}=batch,n=v.length/3;
    tint.set(col).convertSRGBToLinear().multiplyScalar(k);
    for(const [x,y,z] of [a,b,c,d])v.push(...to(x,y,z));
    for(let j=0;j<4;j++){const f=j<2?shade:1;colors.push(tint.r*f,tint.g*f,tint.b*f)}
    const u=t%4*.25+.003,w=1-Math.floor(t/4)*.25-.247;
    const lo=t>=8?w+.092:w,hi=t>=8?w+.152:w+.244;
    uv.push(u,lo,u+.244,lo,u+.244,hi,u,hi);i.push(n,n+1,n+2,n+2,n+3,n)
  }
  function face(x,y,z,w,h,col,t=0,k=1,shade=1){
    quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],col,t,k,shade)
  }
  function box(x,y,z,w,h,d,color,t=0,k=1){
    let l=x-w/2,u=x+w/2,b=y-h/2,a=y+h/2,f=z+d/2,g=z-d/2;
    const p=[l,b,f],q=[u,b,f],s=[u,a,f],v=[l,a,f],P=[l,b,g],Q=[u,b,g],S=[u,a,g],V=[l,a,g];
    quad(p,q,s,v,color,t,k,.72);quad(Q,P,V,S,color,t,k*.68,.62);
    quad(P,p,v,V,color,t,k*.56,.7);quad(q,Q,S,s,color,t,k*.74,.67);
    quad(v,s,S,V,color,t,k*1.2);quad(p,q,Q,P,color,t,k*.28)
  }
  const pi=Math.PI,white=0xffffff,trim=0x273038,iron=0x465567;
  function cylinder(x,y,z,w,h,col,n=10){
   for(let i=0;i<n;i++){const a=i*2*pi/n,b=(i+1)*2*pi/n;
    const p=(a,b)=>[x+w*Math.sin(a),y+b,z+w*Math.cos(a)];
    quad(p(a,0),p(b,0),p(b,h),p(a,h),col,0,.55+.36*Math.cos(a-.8),.62);
    quad(p(a,h),p(b,h),[x,y+h,z],[x,y+h,z],col)
   }
  }
  // Storefronts, service alleys, exposed conduit and roof plant.
  const streetSigns=[];
  for(const [n,s] of shops.entries()){
   const {x,z,h,open}=s,dir=z>0?pi:0,id=(n+2)%8,wall=n%3===0?2:1,paint=[0x92a4b0,0xb4aba1,0x9da8af,0xc8bbb3][n%4];
   const front=open?4.2:4,top=h;
   at(x,z,dir);
   if(open){
    box(0,1.61,-4,8.02,3.65,.4,paint,wall);
    for(const j of [-1,1]){
     box(j*4,1.61,0,.4,3.65,8,paint,wall);
     box(j*2.55,1.61,4,2.9,3.65,.4,paint,wall);
     box(j*1.16,1.27,4,.12,2.6,.52,trim);
     box(j*3.77,1,0,.07,2,7.66,iron,3);
     for(let k=-1;k<=1;k++)box(j*3.71,1.08,k*2.32,.07,1.82,2.06,0xa5bbc5,2)
    }
    box(0,3.03,4,2.2,.82,.4,trim);
    box(0,3.54,0,8.45,.36,8.45,0x62707c,2);
    box(0,.038,0,7.74,.018,7.75,0x9d9a99,2);
    face(0,1.68,-3.78,5.2,1.02,white,8+id);
    for(let j of [-1,1])box(j*1.92,3.31,0,.14,.055,3,0xffe3ad,0,1.3)
   }else box(0,(h-.35)/2,0,8,h+.35,8,paint,wall);
   for(let j of [-1,1]){
    box(j*3.88,top/2,front,.32,top,.34,0x635e58,2);
    box(j*3.51,top/2,front+.07,.1,top,.12,0x56616a);
    for(let y=.48;y<h;y+=1.35)box(j*3.51,y,front+.07,.15,.075,.15,0x1a252c);
    box(j*3.1,top+.16,0,.14,.2,7.8,iron);
    let xx=j*2.32;
    box(xx,1.52,front+.06,2.35,2.12,.18,0x121820);
    face(xx,1.54,front+.153,2.16,1.91,white,6+(n%2),.94);
    for(let k of [-1,0,1])box(xx+k*1.07,1.52,front+.17,.06,2.07,.066,trim);
    box(xx,2.05,front+.18,2.2,.07,.07,trim);
    box(xx,.48,front+.16,2.46,.14,.37,0x82796d);
    box(xx,2.65,front+.27,2.46,.17,.59,trim);
    box(xx,2.57,front+.5,2.26,.034,.05,inks[id],0,1.4)
   }
   if(!open){
    box(0,1.37,4.07,2.15,2.74,.15,0x151e26);
    for(let k=0;k<22;k++)box(0,.07+k*.115,4.16,1.9,.11,.05,k%3?0x495460:0x434d54);
    box(0,.58,4.2,1.93,.16,.08,0xc89340)
   }
   box(0,top-.05,0,8.52,.23,8.52,trim);
   const level=open?3.19:top-.85;
   if(level>4.4)for(let k=-2;k<=2;k++){
    box(k*1.38,3.64,4.08,1.15,1.22,.14,trim);
    face(k*1.38,3.66,4.155,.97,1.02,0x798291,7);box(k*1.38,3.67,4.18,.056,1.15,.048,trim)
   }
   box(0,level,front+.24,7.36,1.02,.42,0x131a22);
   face(0,level,front+.456,6.72,.96,white,8+id,1.14);
   const blade=n%2?1:-1;
   box(blade*3.5,level+.56,front+.5,.11,1.39,.12,trim);
   box(blade*3.5,level+.86,front+.95,.15,.14,1.1,trim);
   box(blade*3.5,level+.32,front+1.18,.17,.92,.64,0x182331);
   for(let j of [-1,1])for(let k=0;k<3;k++)box(blade*3.5+j*.09,level+.08+k*.23,front+1.18,.015,.11,.4,inks[id],0,1.24);
   // Flush vent panels leave the traversable roof clear.
   box(-1,top+.062,-1,2,.09,1.1,iron,3);
   at(x,z,dir,true);
   for(let j of [-1,1]){
    box(j*3.94,2.8,1,.7,.93,1.46,0x8f938f,3);
    for(let i=0;i<5;i++)box(j*4.3,2.55+i*.13,1,.04,.047,1.14,trim);
    box(j*3.65,1.49,-4.16,.11,3.1,.13,iron);
    box(j*2.1,.35,-4.1,1.8,.72,.09,iron,3)
   }
   streetSigns.push([x,z>0?17:-17,inks[id]])
  }
  // Six original street vehicles. Loft cross-sections rather than stacking blocks.
  for(const [n,[x,z,rot]] of cars.entries()){
   const paint=[0x9f4232,0x8697a9,0x415d71,0xcc9745,0x99968b,0x505e64][n];
   const a=rot*pi/2+(n%2?pi:0),ground=H(x,z),wagon=n%3===0;
   at(x,z,a);
   const body=[[-2.09,.77,.92],[-1.86,.94,1.07],[-1.29,.98,1.12],[1.04,.98,1.09],[1.84,.9,.96],[2.09,.76,.8]];
   const ring=([l,w,h])=>[[l,ground+.28,-w*.81],[l,ground+.43,-w],[l,ground+h-.14,-w],[l,ground+h,-w*.86],[l,ground+h,w*.86],[l,ground+h-.14,w],[l,ground+.43,w],[l,ground+.28,w*.81]];
   let prev;
   for(let pt of body){
     const next=ring(pt);
     if(prev)for(let i=0;i<8;i++)quad(prev[i],next[i],next[(i+1)%8],prev[(i+1)%8],i===0||i>=6?trim:paint,0,[.25,.59,.95,1.22,1,.68,.36,.12][i],.62);
     prev=next
   }
   const rear=wagon?-1.85:-1.38,back=wagon?-1.61:-.88,high=wagon?1.76:1.61;
   box((back+.47)/2,high,0,.5-back,.073,1.49,paint);
   for(const j of [-1,1]){
    const P=[rear,1.06,j*.871],Q=[1.19,1.062,j*.87],A=[back,high,j*.731],B=[.47,high,j*.731];
    quad(P,Q,B,A,0x90abbc,5,1.55,.29);
    const interp=(a,b,f)=>a.map((v,i)=>v*(1-f)+b[i]*f);
    const mid=(a,b)=>interp(a,b,.67).map((v,i)=>i===2?v+j*.004:v);
    quad(mid(P,A),mid(Q,B),B,A,0x536375,0,.62,.22);
    quad([-.28,1.056,j*.884],[-.18,1.06,j*.885],[-.18,high,j*.746],[-.28,high,j*.746],trim);
    box(-.09,1.065,j*.88,2.47,.043,.046,0xb3b6b0);
    quad([-1.21,.83,j*.988],[1.13,.795,j*.988],[1.01,.867,j*.988],[-1.28,.909,j*.988],paint,0,1.03,.58);
    box(-.12,.49,j*.98,2.48,.061,.022,trim);
    for(let k of [-.97,.22]){
     box(k,.91,j*.984,.2,.04,.03,0xd1cebd);
     box(k-.17,.73,j*.984,.016,.49,.01,trim)
    }
    box(.93,1.13,j*1.012,.22,.132,.21,paint);
    const end=j===1?2.085:-2.085;
    box(end,.606,0,.04,.65,1.52,paint);box(end,.37,0,.11,.18,1.64,trim);
    box(end*1.014,.55,0,.045,.159,.47,0xdacba3);
    for(let k of [-1,1])box(end*1.014,.793,.57*k,.07,.155,.396,j===1?0xffe1a9:0xee3829,0,1.35);
    if(j===1)for(let i=0;i<3;i++)box(2.125,.70+.065*i,0,.035,.043,.68,trim);
    for(let axle of [-1.33,1.32]){
     const pt=(ang,rad,d)=>[axle+rad*Math.cos(ang),ground+.407+rad*Math.sin(ang),d*j];
     for(let k=0;k<16;k++){
      let u=k*pi/8,v=u+pi/8;
      quad(pt(u,.41,.77),pt(v,.41,.77),pt(v,.41,1.015),pt(u,.41,1.015),0x12161b);
      for(const [out,inside,col]of [[.41,.27,0x171b22],[.27,.22,0x89929a],[.22,.08,k%2?0x363c43:0x959998],[.08,0,0x414b52]])
       quad(pt(u,out,1.018),pt(v,out,1.018),pt(v,inside,1.018),pt(u,inside,1.018),col,0,.82+.24*Math.sin(u))
     }
    }
   }
   for(const [l,m]of [[rear,back],[1.19,.47]]){
    const p=j=>[l,1.06,j*.87],q=j=>[m,high,j*.73];
    quad(p(-1),p(1),q(1),q(-1),0xb4c5cb,5,1.9,.36);
    let atHeight=(t,f)=>[l*(1-f)+m*f+Math.sign(l)*.004,1.06+(high-1.06)*f,t*(.87-.14*f)];
    quad(atHeight(-1,.66),atHeight(1,.66),q(1),q(-1),0x9eb3c1,0,.59,.03);
    for(let j of [-1,1])quad(atHeight(j*.8,.05),atHeight(j*.8,.079),atHeight(j*.12,.16),atHeight(j*.12,.14),0x101821);
    for(let j of [-1,1])quad(p(j),p(j*.927),q(j*.927),q(j),paint);
   }
   if(wagon)for(let j of [-1,1])box(-.61,high+.072,j*.63,1.93,.07,.052,iron)
  }
  for(let [x,z] of lamps){
    at(x,z,z<0?0:pi);cylinder(0,0,0,.154,.74,trim);cylinder(0,.74,0,.069,4.42,iron);
    box(0,5.06,.6,.092,.086,1.32,iron);box(0,5,1.21,.46,.14,.86,trim);
    box(0,4.92,1.21,.405,.044,.793,0xffdfac,0,2.1);
    box(0,1.83,0,.21,.49,.22,0x7c7769);
    for(let j=0;j<3;j++)cylinder(0,.21+j*.16,0,.161,.071,0xda9c41)
  }
  for(const [x,y,z,w,h] of crates){
   at(x,z);box(0,y,0,w,h,w,0x926e4b,3);
   for(let j of [-1,1]){box(j*w*.38,y,0,.08,h+.035,w+.04,trim);box(0,y+j*h*.4,0,w+.04,.06,w+.04,iron)}
  }
  // Ribbed plinth and recessed panels on the center landmark.
  at(0,0);
  for(let k=0;k<4;k++){
    at(0,0,k*pi/2);
    box(0,.46,2.511,5,.87,.05,iron,3);
    for(let j=-2;j<=2;j++)box(j*.97,.45,2.558,.068,.78,.063,trim);
    box(0,.8,2.56,4.79,.044,.07,0x7ad6db)
  }
  box(0,.942,0,5.07,.055,5.07,0x6b8194,2);
  cylinder(0,.98,0,.68,.18,trim,12);
  for(let k=0;k<5;k++)cylinder(0,1.2+k*.59,0,.335,.09,iron);
  // Skyline in three depth bands. Keep all towers outside the play boundary.
  for(let ring=0;ring<3;ring++)for(let i=0;i<30;i++){
    const a=(i+ring*.41)*pi/15,dist=60+ring*25+rnd()*9;
    const x=Math.sin(a)*dist,z=Math.cos(a)*dist,w=8+rnd()*10,h=7+ring*7+rnd()*(ring?29:11);
    const d=8+rnd()*7;
    at(x,z,a+pi);
    box(0,h/2-2,0,w,h+4,d,0xaab0bd,4+i%2,.68);
    box(0,h+.05,0,w+.39,.43,d+.42,trim);
    if(i%2)box(-w*.13,h+1,0,w*.41,2,d*.65,iron,3);
    if(i%3===1){
      cylinder(0,h,0,.112,5,iron,6);box(0,h+5,0,.24,.34,.24,0xff5335,0,2);
      for(let k=0;k<4;k++)box(0,h+2.5+k*.6,0,2-k*.35,.061,.072,iron)
    }
    if(!ring){
     for(let j of [-1,1])box(w*j*.48,h*.5,d/2,.4,h,.31,0x283747);
     box(0,h-.46,d/2+.06,w*.8,.1,.1,inks[i%8],0,.76);
     if(i%5===0){
       for(let j of [-1,1])box(j*1.36,h+2.3,0,.17,4.63,.18,trim);
       cylinder(0,h+3,0,2,4,0x674e44,14);
       for(let k=0;k<4;k++)cylinder(0,h+3+k*1.2,0,2.03,.1,trim,14)
     }
    }
  }
  // Overhead power and tram lines.
  for(let j of [-1,1]){
    for(let z of [-54,54]){
     at(0,z);for(let x of [-42,-21,0,21,42]){cylinder(x,0,0,.103,8,trim);box(x,7.56,0,.14,.14,2.55,iron)}
     for(let k=-2;k<2;k++)for(let u=0;u<12;u++){
       let p=(t,o)=>[k*21+t*1.75,7.6-Math.sin(t*pi/12)*1.3+o,j*.97];
       quad(p(u,0),p(u,.039),p(u+1,.039),p(u+1,0),0x151d25)
     }
    }
  }
  // Road colour and light map. All marks share the same world coordinates as the props.
  const m=2048/120;r.translate(1024,1024);r.scale(m,m);
  const mark=(x,z,w,h,col)=>rect(r,x,z,w,h,col);
  mark(-60,-60,120,120,'#323b47');
  for(let x=-60;x<60;x+=4)for(let z=-60;z<60;z+=4){
   mark(x,z,3.96,3.96,'rgba(112,129,145,'+(.05+rnd()*.075)+')')
  }
  for(let j of [-1,1]){
   r.save();r.scale(1,j);
   mark(-55,14.72,110,2.98,'#6f7477');
   for(let x=-55;x<55;x+=1.48){mark(x,14.72,.039,2.98,'#363e47');mark(x,14.69,1.43,.17,'#adb0ab')}
   mark(-55,14.49,110,.17,'#131c2a');mark(-55,16.2,110,.04,'#343c47');
   for(let x=-51;x<54;x+=3){
    mark(x,14.12,1.43,.113,'#be9752');
    if(Math.abs(x)>4&&Math.abs(Math.abs(x)-33)>3)mark(x,7.4,1.63,.122,'#a5a59b');
    mark(x,10.9,.062,3.1,'#a2a5a0')
   }
   for(let x of [-33,33])for(let k=0;k<9;k++)mark(x-.94,.55+k*1.52,1.88,.76,'#b8bab3');
   for(let z of [2.1,2.88,5.1,5.93,9.31,10.6])for(let i=0;i<35;i++)mark(rnd()*110-55,z+rnd()*.5,1+rnd()*16,.02+rnd()*.14,'#08131d21');
   for(let x of [-39,-18,18,39]){
    mark(x,13.6,1.1,.65,'#141c23');
    for(let k=0;k<11;k++)mark(x+.1*k,13.64,.04,.56,'#656765')
   }
   mark(-53,.12,106,.094,'#d6a044');
   r.restore()
  }
  for(let i=0;i<156;i++){
   let x=rnd()*100-50,z=rnd()*50-25;
   for(let j=0;j<11;j++){let xx=x+rnd()*.49,zz=z+rnd()*.66-.35;line(r,x,z,xx,zz,.023+rnd()*.05,'#101a24b0');x=xx;z=zz}
  }
  for(let i=0;i<18000;i++)mark(rnd()*108-54,rnd()*60-30,rnd()*.22,.02+rnd()*.08,rnd()<.77?'#17212f4a':'#cfcbc13d');
  for(let [x,z,col] of streetSigns){
   const j=Math.sign(z);pool(r,x,z,6,5,col+'a6');pool(r,x,z-j*3,3,9,col+'42');
   for(let i=0;i<150;i++)mark(x+rnd()*5-2.5,z-j*rnd()*9,rnd()*.75,.02+rnd()*.05,col+'2e');
   mark(x-4,z+j*.83,8,j*8.2,'#131b28c2');
   pool(r,x,z+j*1.9,1.9,2.5,'#ffa35165')
  }
  for(let [x,z] of lamps){
    pool(r,x,z,6.1,6.1,'#ffb36499');pool(r,x,z,2.6,2.6,'#ffe9ae80');
    for(let i=0;i<40;i++)mark(x+rnd()*2-1,z+rnd()*4-2,rnd()*.4,.04,'#fff5db5a')
  }
  for(let [x,z,t] of cars){
    r.save();r.translate(x,z);r.rotate(t*pi/2);
    pool(r,0,0,4.3,2.3,'#020810');pool(r,0,0,3.13,1.62,'#020508');mark(-1.85,-.78,3.7,1.56,'#090e18');r.restore()
  }
  for(let [x,y,z] of crates)pool(r,x,z,1.67,1.7,'#09101c');
  for(let i=0;i<4;i++)for(let [x,z] of [[0,0],[-20,-24],[20,24]])pool(r,x,z,5,5,'#02081198');
  // Subtle, single-pass light halos on the bulbs and signage.
  const haloPoints=[],haloColors=[];
  for(const [x,z] of lamps){
    haloPoints.push(x,4.84,z+(z<0?1.21:-1.21));haloColors.push(1,.66,.31)
  }
  for(const [x,z,col] of streetSigns){
    tint.set(col);
    haloPoints.push(x,3.18,z);haloColors.push(tint.r*.24,tint.g*.24,tint.b*.24)
  }
  const points=new T.BufferGeometry();
  points.setAttribute('position',new T.Float32BufferAttribute(haloPoints,3));
  points.setAttribute('color',new T.Float32BufferAttribute(haloColors,3));
  const halo=canvas(128);fill(halo,'#000');pool(halo,64,64,64,64,'#42321f');pool(halo,64,64,22,22,'#897961');pool(halo,64,64,60,3,'#9e8861');
  group.add(new T.Points(points,new T.PointsMaterial({map:new T.CanvasTexture(halo.canvas),vertexColors:true,size:3.85,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false})));
  const diffuse=new T.CanvasTexture(r.canvas);diffuse.encoding=T.sRGBEncoding;diffuse.anisotropy=4;
  const asphalt=new T.TextureLoader().load('tex/asphalt.jpg');
  asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=4;
  roadMat=new T.MeshBasicMaterial({map:diffuse,toneMapped:false});
  roadMat.onBeforeCompile=shader=>{
   shader.uniforms.grit={value:asphalt};
   shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 p=vUv*120.;
    float n=texture2D(grit,p*.174).r;
    float grain=texture2D(grit,p*.47).r;
    float patches=texture2D(grit,p*.035).g;
    float wet=smoothstep(.27,.57,patches+.23*(n-.5));
    vec3 V=normalize(vFogW);
    float f=pow(1.-abs(V.y),4.);
    diffuseColor.rgb*=clamp(.10+1.47*n+.35*grain,.31,1.52);
    // Approximate the nearest lamp highlight along the reflected view.
    vec2 W=p-60.;W.y=-W.y;
    vec2 L=vec2(sign(W.x)*(abs(W.x)>19.?28.:10.),sign(W.y)*12.8);
    if(abs(W.y)<6.) L=vec2(sign(W.x)*20.,-1.21);
    vec3 ray=normalize(vec3(L.x-W.x,4.9,L.y-W.y));
    vec3 R=reflect(V,normalize(vec3((n-.5)*.25,1.,(grain-.5)*.21)));
    float glint=pow(max(dot(ray,R),0.),60.);
    diffuseColor.rgb+=glint*vec3(.78,.45,.19)*(.09+wet*1.28)*smoothstep(.14,.54,n);
    diffuseColor.rgb+=f*wet*vec3(.042,.057,.085);
    diffuseColor.rgb+=max(diffuseColor.rgb-.13,0.)*wet*f*.81;
   `)
  };
  const gp=new T.PlaneGeometry(120,120,80,80);gp.rotateX(-pi/2);
  const pos=gp.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,H(pos.getX(i),pos.getZ(i)));
  group.add(new T.Mesh(gp,roadMat));
  for(const b of batches.values()){
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.v,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.i);
    const mesh=new T.Mesh(g,mat);
    if(b.detail){const lod=new T.LOD();g.computeBoundingSphere();const center=g.boundingSphere.center.clone();g.translate(-center.x,-center.y,-center.z);lod.position.copy(center);lod.addLevel(mesh,0);lod.addLevel(new T.Group(),32);group.add(lod)}
    else group.add(mesh)
  }
  return group
 }
 function add(T,world,H,terrain,items,scene,setSky,sky,fu){
  const shops=[],crates=[];
  for(let [i,obj] of items.entries()){
   if(i<4)continue; // two flags and poles
   let {x,y,z}=obj.position,{x:w,y:h,z:d}=obj.scale;
   if(obj.isPointLight){obj.visible=false;continue}
   if(!obj.isMesh)continue;
   if(Math.abs(z)===22&&(w===8&&d===8||w===8.4&&d===8.4)){
     shops.push({x,z,h:y+h/2,open:w>8})
   }
   if((w===1.3||w===1.1)&&w===d)crates.push([x,y,z,w,h]);
   // Keep center platform, ramps and raised platforms.
   if((x===0&&z===0)||(obj.rotation.z!==0&&obj.geometry.type.includes("Box"))||(Math.abs(x)===20&&Math.abs(z)===24))continue;
   obj.visible=false
  }
  if(!cached)cached=build(T,H,shops,crates);
  terrain.visible=false;world.add(cached);
  scene.fog.color.set(0x566776);scene.fog.near=21;scene.fog.far=126;
  setSky(0x02050b,0x081426,0x593f31);
  sky.uCloud.value.set(.34,.76);sky.uCloudC.value.set(0x121a25);sky.uSunC.value.set(0x06080b);
  fu.uSunCol.value.set(0x090704)
 }
 return {active,add,adapt,scale}
})();
