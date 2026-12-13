/* Planetfall v23 - decorative only. Original procedural artwork; no third-party assets. */
window.PF23Visual = (() => {
  let look;
  function rng(seed) {
    return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  }
  function add(THREE,world,ground) {
    if (look) { world.add(look); return; }
    const R=rng(0x70463a21), meshes=world.children.slice();
    const group=look=new THREE.Group(); group.name="Neon Heights • after rain (visual only)";
    const canvas=document.createElement("canvas"); canvas.width=1024; canvas.height=512;
    const cx=canvas.getContext("2d"), X=x=>(x+43)*1024/86, Z=z=>(z+18)*512/36;
    // Asphalt wear and irregular patches, all in one transparent pass.
    for(let i=0;i<9600;i++){
      const x=R()*1024,y=R()*512,r=R(),a=.055+R()*.11;
      cx.fillStyle=r>.58?"rgba(118,137,157,"+a+")":"rgba(4,8,16,"+a+")";
      cx.fillRect(x,y,1+R()*4,1+R()*2);
    }
    for(let i=0;i<120;i++){
      const x=X((R()-.5)*81), y=Z((R()-.5)*29), w=8+R()*65, h=2+R()*18;
      cx.save();cx.translate(x,y);cx.rotate((R()-.5)*.35);cx.scale(1,h/w);
      const g=cx.createRadialGradient(0,0,2,0,0,w);g.addColorStop(0,"rgba(18,32,54,.61)");g.addColorStop(.62,"rgba(26,43,64,.30)");g.addColorStop(1,"rgba(14,22,32,0)");
      cx.fillStyle=g;cx.fillRect(-w,-w,w*2,w*2);cx.restore();
    }
    // Seams, utility cuts and drains run along existing curb lines.
    for (const z of [-15.4,15.4]) {
      cx.fillStyle="rgba(13,17,26,.88)";cx.fillRect(34,Z(z),956,4);
      cx.fillStyle="rgba(150,157,174,.26)";cx.fillRect(34,Z(z)+5,956,2);
      for(let x=-36;x<=36;x+=8){
        const px=X(x),py=Z(z)+(z>0?-11:7);cx.fillStyle="rgba(11,15,19,.9)";cx.fillRect(px-11,py,22,7);
        cx.fillStyle="rgba(134,163,174,.55)";for(let j=0;j<6;j++)cx.fillRect(px-9+j*3,py+1,1,5);
      }
    }
    for(let i=0;i<25;i++){
      const x=X((R()-.5)*76),z=Z((R()-.5)*25);
      cx.strokeStyle="rgba(5,11,15,.65)";cx.lineWidth=.7+R()*1.25;cx.beginPath();cx.moveTo(x,z);
      for(let j=1;j<6;j++)cx.lineTo(x+j*7,z+(R()-.5)*9+j*2);
      cx.stroke();
    }
    // Existing emissive storefront panels and streetlights determine the patch colors and positions.
    for(const m of meshes){
      const col=m.material?.userData?.base;
      if(!col||!m.isMesh||m.position.y<2||m.position.y>7||Math.abs(m.position.x)>38)continue;
      const sign=m.scale.x>=4&&Math.abs(m.position.z)>17;
      const lamp=m.scale.x<=.58&&m.position.y>=4.9&&Math.abs(m.position.z)<=15;
      if(!sign&&!lamp)continue;
      const x=X(m.position.x), z=Z(sign?Math.sign(m.position.z)*14.7:m.position.z), hue=col.getHexString();
      cx.save();cx.globalCompositeOperation="screen";cx.translate(x,z);cx.rotate(sign?0.02:(R()-.5)*.2);cx.scale(1,sign?2.15:.9);
      const size=sign?45:30,g=cx.createRadialGradient(0,0,1,0,0,size);
      g.addColorStop(0,"#"+hue+(sign?"b9":"74"));g.addColorStop(.42,"#"+hue+"4d");g.addColorStop(1,"#"+hue+"00");
      cx.fillStyle=g;cx.fillRect(-size,-size,size*2,size*2);
      for(let k=0;k<34;k++){const dx=(R()-.5)*size*1.8,dz=(R()-.5)*size*1.8;cx.globalAlpha=.09+R()*.25;cx.fillStyle="#"+hue;cx.fillRect(dx,dz,2+R()*10,.4+R()*1.1);}
      cx.restore();
    }
    const tex=new THREE.CanvasTexture(canvas); tex.encoding=THREE.sRGBEncoding; tex.anisotropy=4;
    const road=new THREE.PlaneGeometry(86,36,26,14);road.rotateX(-Math.PI/2);
    const points=road.attributes.position;for(let i=0;i<points.count;i++)points.setY(i,ground(points.getX(i),points.getZ(i))+.051);
    road.computeVertexNormals();
    const wet=new THREE.Mesh(road,new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false}));wet.renderOrder=2;group.add(wet);

    const box=new THREE.BoxGeometry(1,1,1), dummy=new THREE.Object3D(), batches={};
    const push=(key,x,y,z,w,h,d,color)=>{(batches[key]||(batches[key]=[])).push([x,y,z,w,h,d,color]);};
    // Shallow non-solid façade ornaments; no panels placed into the center doorway.
    for(const side of [-1,1])for(let i=-3;i<=3;i++){
      const x=i*10.5+(side>0?3:-3);if(Math.abs(x)>36)continue;
      const front=side*17.73, isShop=(i+3+(side>0?1:0))%2===0;
      for(const dx of [-2.64,2.64]){
        const gx=x+dx;
        push("frame",gx,2.12,front,1.96,1.65,.06,0x252d3c);
        push("glass",gx,2.17,front-side*.047,1.73,1.37,.03,isShop?(R()<.5?0x4a6577:0x7e604c):0x3a4659);
        push("frame",gx,1.36,front-side*.075,2.05,.12,.15,0x495567);
        push("frame",gx,2.17,front-side*.068,.05,1.4,.02,0x79828e);
        for(let k=0;k<3;k++)push("glass",gx-.55+k*.52,2.45,front-side*.081,.18,.065,.02,isShop?0xd2a377:0x7792ab);
      }
      push("frame",x,3.28,front,7.45,.13,.09,0x3d485b);
    }
    // Distant, decorative skyline placed well outside the playable bounds.
    for(let k=0;k<44;k++){
      const a=k/44*Math.PI*2+(R()-.5)*.06,r=69+R()*32,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const w=4+R()*9,h=9+R()*25,d=4+R()*7;
      push("far",x,h/2-2,z,w,h,d,[0x253754,0x1b2b48,0x2e3d5c,0x384767][(R()*4)|0]);
      const face=z>0?-1:1, flank=x>0?-1:1;
      for(let row=0;row<5;row++)for(let col=0;col<3;col++){
        if(R()<.66)continue;
        const y=3+row*h/6,off=(col-1)*w*.23,kc=R()<.79?0x96734f:0x486b90;
        push("farGlow",x+off,y,z+face*(d/2+.02),.44,.65,.035,kc);
        if(R()>.3)push("farGlow",x+flank*(w/2+.02),y,z+off*.54,.035,.65,.44,kc);
      }
    }
    for(const [key,items] of Object.entries(batches)){
      const material=key==="frame"?new THREE.MeshStandardMaterial({color:0xffffff,metalness:.17,roughness:.58}):new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
      const inst=new THREE.InstancedMesh(box,material,items.length);
      items.forEach(([x,y,z,w,h,d,col],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,new THREE.Color(col));});
      inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
      inst.frustumCulled=false;group.add(inst);
    }
    world.add(group);
  }
  return {add};
})();
