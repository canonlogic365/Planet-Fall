/* Planetfall v32: deterministic Prism Divide collision and private Slayer rules.
   The existing arena remains the visual source; tests compare its collision boxes. */
(function(root,factory){if(typeof module==='object')module.exports=factory();else root.PFNetRules=factory()})(typeof window==='object'?window:globalThis,()=>{
 'use strict';
 const boxes=[];
 const box=(x,z,w,d,h)=>boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:-.4,top:h});
 for(const s of [-1,1])for(const j of [-1,1]){
  for(const [x,w,h] of [[19,13,4.4],[5,4,2.8],[38,2,1.2]])box(s*x,j*(x===38?23:11),w,4,h);
  for(const z of [4.8,17.2,26.8])box(11*s,j*z,3,1.6,1.35);
  for(const z of [11,24])box(s*53,z*j,4,5,8);
 }
 for(const s of [-1,1])box(0,s*32.45,120,.9,7);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function move(p,i,dt){
  let mx=i.mx,mz=i.mz,l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  const s=Math.sin(i.yaw),c=Math.cos(i.yaw),speed=i.sprint?8.6:6;
  const ox=p.x,oz=p.z;p.x+=(mx*c+mz*s)*speed*dt;p.z+=(-mx*s+mz*c)*speed*dt;
  if(i.jump&&p.ground){p.vy=7.6;p.ground=false}
  for(let n=0;n<2;n++)for(const b of boxes){
   if(p.y>=b.top-.55||p.y+1.8<b.y0)continue;
   const x=clamp(p.x,b.x0,b.x1),z=clamp(p.z,b.z0,b.z1),dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);
   if(d<.4){if(d>1e-5){p.x=x+dx/d*.4;p.z=z+dz/d*.4}else{const gaps=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z],k=gaps.indexOf(Math.min(...gaps));if(k===0)p.x=b.x0-.4;if(k===1)p.x=b.x1+.4;if(k===2)p.z=b.z0-.4;if(k===3)p.z=b.z1+.4}}
  }
  p.x=clamp(p.x,-58,58);p.z=clamp(p.z,-31.5,31.5);
  let g=0;for(const b of boxes)if(p.x>b.x0-.15&&p.x<b.x1+.15&&p.z>b.z0-.15&&p.z<b.z1+.15&&b.top<=p.y+.55)g=Math.max(g,b.top);
  p.vy-=16*dt;p.y+=p.vy*dt;if(p.y<=g){p.y=g;p.vy=0;p.ground=true}else p.ground=false;
  p.sx=(p.x-ox)/dt;p.sz=(p.z-oz)/dt;
 }
 function ray(o,d,b,max=120){
  let lo=0,hi=max;
  for(const [k,a,z] of [['x','x0','x1'],['y','y0','top'],['z','z0','z1']]){
   if(Math.abs(d[k])<1e-8){if(o[k]<b[a]||o[k]>b[z])return Infinity}
   else{let u=(b[a]-o[k])/d[k],v=(b[z]-o[k])/d[k];if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)return Infinity}
  }return lo;
 }
 const idle=()=>({mx:0,mz:0,yaw:0,pitch:0,sprint:false,jump:false,fire:false,reload:false});
 function spawn(p){Object.assign(p,{x:p.team==='m'?-48:48,z:0,y:0,vy:0,sx:0,sz:0,ground:true,hp:100,alive:true,resp:0,protect:1,yaw:p.team==='m'?-Math.PI/2:Math.PI/2,pitch:0,ammo:20,reload:0,cool:0});p.input=idle();p.input.yaw=p.yaw}
 return {boxes,move,ray,idle,spawn};
});
