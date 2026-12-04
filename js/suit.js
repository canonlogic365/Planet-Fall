/* Superhero suit shader: colors body regions (tagged from skeleton weights) while keeping the sculpted muscle shading of the base texture. */
function lin(h){return new THREE.Color(h).convertSRGBToLinear()}
function suitMaterial(base,cfg,brow){const m=base.clone();m.metalness=0;m.roughness=.5;
  const U={uMain:{value:lin(cfg.main)},uSec:{value:lin(cfg.sec)},uGlove:{value:lin(cfg.glove)},uBoot:{value:lin(cfg.boot)},uAcc:{value:lin(cfg.acc)},uMask:{value:lin(cfg.mask||0x111111)},
    uCowl:{value:cfg.cowl||0},uEmb:{value:cfg.emblem||0},uBrow:{value:brow},uFlash:{value:0},uFlashC:{value:new THREE.Color(1,1,1)}};
  m.userData.u=U;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader='attribute float _region;varying float vReg;varying vec3 vBind;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvReg=_region;vBind=position;');
    sh.fragmentShader='uniform vec3 uMain,uSec,uGlove,uBoot,uAcc,uMask,uFlashC;uniform float uCowl,uEmb,uFlash,uBrow;varying float vReg;varying vec3 vBind;\n'+sh.fragmentShader
     .replace('#include <map_fragment>',`#include <map_fragment>
      {float r=floor(vReg+.5);vec3 t=diffuseColor.rgb;float L=clamp(dot(t,vec3(.2126,.7152,.0722))/.33,.45,1.25);vec3 c=t;
       if(r>.5){c=uMain;
        if(r>1.5&&r<2.5)c=uSec;
        if((r>2.5&&r<3.5)||(r>5.5&&r<6.5))c=uGlove;
        if((r>3.5&&r<4.5)||(r>6.5&&r<7.5))c=uBoot;
        if(r>1.5&&r<2.5&&vBind.y>.97&&vBind.y<1.04)c=uAcc;
        if(uEmb>.5&&r>.5&&r<1.5&&vBind.z>.04){vec2 d=vec2(vBind.x,(vBind.y-1.36)*1.1);float e=length(d);
          if(uEmb<1.5){if(e<.075)c=uAcc;if(e<.05)c=uMain*1.4;}
          else if(uEmb<2.5){float s=abs(d.x)+abs(d.y);if(s<.095)c=uAcc;if(s<.06)c=uMain;}
          else{float a=atan(d.y,d.x);float st=.055+.03*cos(a*5.);if(e<st)c=uAcc;}}
        c*=L;}
       else if(uCowl>.5){bool face=vBind.z>.02&&abs(vBind.x)<.075&&vBind.y<uBrow+.006;
         if(!face)c=uMain*L*1.05;
         else if(uCowl>1.5&&vBind.y>uBrow-.042&&vBind.z>.035)c=uMask*L;}
       diffuseColor.rgb=mix(c,uFlashC,uFlash);}`)};
  m.customProgramCacheKey=()=>'suit';return m}
