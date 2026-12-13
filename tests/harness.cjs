// Shared local game harness: real Three.js geometry, mocked DOM/WebGL and asset loading.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const src=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const input=src('index.html').replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>'+src(file)+(file==='vendor/three.min.js'?'\n/* render mock */':'')+'</script>');
const elements=new Map(),noop=()=>{},gradient=()=>({addColorStop:noop}),image=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
function element(){
 let el={lastChild:{},firstChild:{style:{}},style:{setProperty:noop},dataset:{},classList:{add:noop,toggle:noop,remove:noop,contains:()=>false},width:1000,height:620,querySelector:()=>element(),querySelectorAll:()=>[],children:[],addEventListener:noop,removeEventListener:noop,append:noop,prepend:noop,appendChild:noop,removeChild:noop,remove:noop,setAttribute:noop,focus:noop,play:noop,requestPointerLock:noop,getBoundingClientRect:()=>({width:800,height:600,left:0,top:0})};
 let ctx=new Proxy({canvas:el,createImageData:image,getImageData:(x,y,w,h)=>image(w,h),createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:32})},{get:(o,k)=>o[k]||noop});
 el.getContext=()=>ctx;return el
}
let doc=element();doc.body=element();doc.documentElement=element();doc.createElement=doc.createElementNS=doc.createTextNode=element;doc.getElementById=k=>{if(!elements.has(k))elements.set(k,element());return elements.get(k)};
const ui=process.env.PF_UI_DOM?require('./ui-dom.cjs').createDOM(src('index.html')):null;
if(ui)ui.renderers=[];
const timers=[];
if(ui)doc=ui.document;
if(ui&&process.env.PF_STORAGE)for(const [key,value] of Object.entries(JSON.parse(process.env.PF_STORAGE)))ui.localStorage.setItem(key,value);
Object.assign(global,{document:doc,location:{search:process.env.PF_VISUAL_QUERY||process.argv[2]||'',protocol:'file:'},self:global,window:global,localStorage:{getItem:()=>null,setItem:noop},innerWidth:1024,innerHeight:576,devicePixelRatio:1,addEventListener:noop,removeEventListener:noop,requestAnimationFrame:noop,matchMedia:()=>({matches:false}),Image:element,setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length}});
if(ui){global.localStorage=ui.localStorage;global.addEventListener=ui.on}
let bootSeed=29;Math.random=()=>((bootSeed=Math.imul(bootSeed,1664525)+1013904223>>>0)/4294967296);
let scripts=Array.from(input.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
for(let code of scripts){
 if(code.includes('window.__pf={')){
  code=code.replace('window.__pf={','window.inspect27={frame:loop,touchInit,storyMarks,get mouseDown(){return mouseDown},get world(){return WG},get blobs(){return {boxes,circles,solids}},H,draw,scene,camera,sun,hemi,makeVeh,vehVisual,physics,glbPose,heroAnim,spawn,get vm(){return vm},get handRig(){return handRig},get hitMeshes(){return hitMeshes}};window.__pf={');
 }
 vm.runInThisContext(code,{filename:'script'+scripts.indexOf(code)});
 if(code.includes('render mock')){
  THREE.WebGLRenderer=class{constructor(o){this.domElement=o.canvas;this.shadowMap={};this.renders=0;ui?.renderers.push(this);this.capabilities={getMaxAnisotropy:()=>4}} setSize(){} setPixelRatio(){} setClearColor(){} render(){this.renders++} getPixelRatio(){return 1} getSize(v){return v.set(1024,576)} };
 }
 if(code.includes('class GLTFLoader'))THREE.GLTFLoader.prototype.load=noop;
}

if(/[?&]touch=1/.test(location.search))inspect27.touchInit();
module.exports={api:__pf,qa:inspect27,src,noop,ui,timers};
