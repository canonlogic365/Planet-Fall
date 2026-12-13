// Small local DOM/event host for UI behavior tests. No browser layout or WebGL.
const noop=()=>{};
function createDOM(html){
 const ids=new Map(),listeners=new Map(),storage=new Map(),scrollCalls=[];let doc;
 function event(type,init={}){return {type,bubbles:true,defaultPrevented:false,...init,preventDefault(){this.defaultPrevented=true},stopPropagation(){this.stopped=true}}}
 class Element{
  constructor(tag='div',text=''){
   this.tagName=tag.toUpperCase();this.children=[];this.parentElement=null;this.attributes={};this.dataset={};this.style={setProperty(k,v){this[k]=v}};this._text=text;this._events={};this.hidden=false;this.open=false;this.tabIndex=0;this.width=1000;this.height=620;
   this.classList={contains:k=>(this.attributes.class||'').split(/\s+/).includes(k),add:(...ks)=>ks.forEach(k=>this.classList.toggle(k,true)),remove:(...ks)=>ks.forEach(k=>this.classList.toggle(k,false)),toggle:(k,on)=>{let s=new Set((this.attributes.class||'').split(/\s+/).filter(Boolean));if(on===undefined)on=!s.has(k);if(on)s.add(k);else s.delete(k);this.attributes.class=[...s].join(' ');return on}};
  }
  set className(v){this.attributes.class=v}get className(){return this.attributes.class||''}
  set id(v){this.attributes.id=v;ids.set(v,this)}get id(){return this.attributes.id||''}
  set textContent(v){this._text=String(v);this.children=[]}get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
  set innerHTML(v){if(this.querySelectorAll('*').includes(doc?.activeElement))doc.activeElement=doc.body;for(const child of this.children)child.parentElement=null;this._text='';this.children=[];parse(String(v),this)}get innerHTML(){return this.textContent}
  get firstChild(){return this.children[0]||null}get lastChild(){return this.children.at(-1)||null}get parentNode(){return this.parentElement}
  append(...els){els.forEach(e=>{if(typeof e==='string')e=new Element('#text',e);e.remove();e.parentElement=this;this.children.push(e)})}
  appendChild(e){this.append(e);return e}prepend(e){this.append(e);this.children.unshift(this.children.pop())}
  remove(){if(this.parentElement){const a=this.parentElement.children;a.splice(a.indexOf(this),1);this.parentElement=null}}
  removeChild(e){e.remove()}setAttribute(k,v){v=String(v);this.attributes[k]=v;if(k==='id')this.id=v;else if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;else if(k==='hidden')this.hidden=true;else if(k==='open')this.open=true;else if(k==='tabindex')this.tabIndex=+v;else if(k!=='class'&&k!=='style')this[k]=v}
  getAttribute(k){return this.attributes[k]??null}removeAttribute(k){delete this.attributes[k];if(k==='hidden')this.hidden=false}
  matches(q){
   if(q==='*')return true;
   const attr=[...q.matchAll(/\[([^=\]]+)(?:=["']?([^\]"']+)["']?)?\]/g)];q=q.replace(/\[[^\]]+\]/g,'');
   if(attr.some(([,k,v])=>k==='hidden'?!this.hidden:!(k in this.attributes)||(v!==undefined&&this.attributes[k]!==v)))return false;
   const id=q.match(/#([\w-]+)/),classes=[...q.matchAll(/\.([\w-]+)/g)],tag=q.match(/^[\w-]+/);
   return (!id||this.id===id[1])&&classes.every(m=>this.classList.contains(m[1]))&&(!tag||this.tagName===tag[0].toUpperCase());
  }
  closest(q){for(let p=this;p;p=p.parentElement)if(p.matches(q))return p;return null}
  querySelectorAll(q){const result=[];const branches=q.split(',').map(s=>s.trim().split(/\s+/));const visit=p=>{for(const c of p.children){if(branches.some(parts=>{if(!c.matches(parts.at(-1)))return false;let p=c.parentElement;for(let i=parts.length-2;i>=0;i--){while(p&&!p.matches(parts[i]))p=p.parentElement;if(!p)return false;p=p.parentElement}return true}))result.push(c);visit(c)}};visit(this);return result}
  querySelector(q){return this.querySelectorAll(q)[0]||null}
  addEventListener(k,f){(this._events[k]??=[]).push(f)}removeEventListener(k,f){this._events[k]=(this._events[k]||[]).filter(x=>x!==f)}
  dispatchEvent(e){if(!e.target)Object.defineProperty(e,'target',{value:this,configurable:true});for(let p=this;p;p=e.bubbles&&!e.stopped?p.parentElement:null){Object.defineProperty(e,'currentTarget',{value:p,configurable:true});for(const f of p._events[e.type]||[])f(e);if(!e.stopped&&typeof p['on'+e.type]==='function')p['on'+e.type](e)}return !e.defaultPrevented}
  click(){const e=event('click');this.dispatchEvent(e);if(!e.defaultPrevented&&this.tagName==='SUMMARY')this.parentElement.open=!this.parentElement.open}
  focus(){if(doc.activeElement===this)return;doc.activeElement=this;this.dispatchEvent(event('focus',{bubbles:false}));this.dispatchEvent(event('focusin'))}
  scrollIntoView(options){this.scrolled=true;scrollCalls.push({target:this,options})}showModal(){this.open=true}close(){this.open=false}
  getClientRects(){for(let p=this;p;p=p.parentElement){if(p.hidden)return [];if(p.tagName==='DETAILS'&&!p.open&&p!==this&&this!==p.children[0]&&!p.children[0]?.querySelectorAll('*').includes(this))return []}return [{}]}
  getBoundingClientRect(){return {width:800,height:600,left:0,top:0}}requestPointerLock(){}play(){}setPointerCapture(){}
  getContext(){const image=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),gradient=()=>({addColorStop:noop});return new Proxy({canvas:this,createImageData:image,getImageData:(x,y,w,h)=>image(w,h),createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:32})},{get:(o,k)=>o[k]||noop})}
 }
 function parse(src,parent){const stack=[parent],voids=new Set(['META','LINK','IMG','INPUT','BR','HR','SOURCE']);for(const m of src.matchAll(/<!--[\s\S]*?-->|<![^>]*>|<\/?[^>]+>|[^<]+/g)){const t=m[0];if(t.startsWith('<!'))continue;if(t.startsWith('</')){if(stack.length>1)stack.pop();continue}if(t.startsWith('<')){const tag=t.match(/^<([\w-]+)/)?.[1];if(!tag)continue;const el=new Element(tag);for(const a of t.slice(tag.length+1).matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))el.setAttribute(a[1],a[2]??a[3]??a[4]??'');stack.at(-1).append(el);if(!voids.has(el.tagName)&&!t.endsWith('/>'))stack.push(el)}else stack.at(-1).append(new Element('#text',t))}}
 doc=new Element('document');parse(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g,''),doc);
 doc.body=doc.querySelector('body');doc.documentElement=doc.querySelector('html');doc.activeElement=doc.body;
 doc.createElement=tag=>new Element(tag);doc.createElementNS=(_,tag)=>new Element(tag);doc.createTextNode=t=>new Element('#text',t);doc.getElementById=id=>ids.get(id)||null;doc.exitPointerLock=noop;
 const on=(k,f)=>(listeners.get(k)||listeners.set(k,[]).get(k)).push(f);
 let spaceTarget=null;
 function emit(k,init={}){const e=event(k,{target:doc.activeElement,...init});for(const f of listeners.get(k)||[])f(e);
  if(k==='keydown'&&init.code==='Tab'&&!e.defaultPrevented){
   const list=doc.querySelectorAll('button,input,summary').filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
   const at=list.indexOf(doc.activeElement),next=list[(at+(init.shiftKey?-1:1)+list.length)%list.length];next?.focus();
  }
  if(k==='keydown'&&!e.defaultPrevented&&['BUTTON','SUMMARY'].includes(doc.activeElement.tagName)){
   if(init.code==='Enter')doc.activeElement.click();else if(init.code==='Space')spaceTarget=doc.activeElement;
  }
  if(k==='keyup'&&init.code==='Space'){if(!e.defaultPrevented&&spaceTarget===doc.activeElement)spaceTarget.click();spaceTarget=null}
  return e}
 return {document:doc,elements:ids,on,emit,event,scrollCalls,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},storage};
}
module.exports={createDOM};
