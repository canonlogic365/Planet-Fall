// Static CSS geometry regression, not a browser renderer. Read the shipped rules
// as data and check fixed touch hit boxes plus the entire reserved comms area.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('index.html'),styles=[...html.matchAll(/<style>([\s\S]*?)<\/style>|<link rel="stylesheet" href="([^"]+)"[^>]*>/g)];
const css=styles.map(m=>m[1]??read(m[2])).join('\n');
assert(styles.some(m=>m[2]==='js/v32.css'),'Include shipped v32 layout rules');
assert(styles.some(m=>m[2]==='js/v33.css'),'Include shipped v33 layout rules');
assert(styles.some(m=>m[2]==='js/v34.css'),'Include shipped v34 workshop rules');
function rules(src,view,out=[]){
 src=src.replace(/\/\*[\s\S]*?\*\//g,'');
 for(let i=0;i<src.length;){
  const open=src.indexOf('{',i);if(open<0)break;
  const head=src.slice(i,open).trim();let depth=1,end=open+1;
  for(;end<src.length&&depth;end++){if(src[end]==='{')depth++;else if(src[end]==='}')depth--}
  const body=src.slice(open+1,end-1);i=end;
  if(head.startsWith('@media')){
   const matches=head.slice(6).split(',').some(branch=>{
    const terms=[...branch.matchAll(/\((min|max)-(width|height):\s*(\d+)px\)/g)];
    return terms.length>0&&terms.every(([,limit,axis,n])=>limit==='max'?view[axis]<=+n:view[axis]>=+n);
   });if(matches)rules(body,view,out);
  }else if(!head.startsWith('@'))out.push({selectors:head.split(',').map(s=>s.trim()),body});
 }return out;
}
function style(id,view){
 const result={},priority={},selectors=new Set(['#'+id,'body #'+id]);
 if(view.touch!==false)for(const prefix of ['body.touch','body.touch[data-screen=play]'])selectors.add(prefix+' #'+id);
 if(view.private)for(const prefix of ['body.pf-net-active',...(view.touch!==false?['body.touch.pf-net-active']:[])])selectors.add(prefix+' #'+id);
 if(view.frontier)for(const prefix of ['body.frontierLive',...(view.touch!==false?['body.touch.frontierLive']:[])])selectors.add(prefix+' #'+id);
 function declarations(body,weight){
  for(const declaration of body.split(';')){
   const at=declaration.indexOf(':');if(at<0)continue;
   const name=declaration.slice(0,at).trim(),value=declaration.slice(at+1).trim();
   const rank=weight+(/!important/.test(value)?10000:0);
   if(rank>=(priority[name]??-1)){priority[name]=rank;result[name]=value.replace(/!important/g,'').trim()}
  }
 }
 for(const rule of rules(css,view))for(const selector of rule.selectors){
  if(!selectors.has(selector))continue;
  const weight=(selector.match(/#/g)||[]).length*100+(selector.match(/[.\[]/g)||[]).length*10+(selector.startsWith('body')?1:0);
  declarations(rule.body,weight);
 }
 const tag=html.match(new RegExp('<[^>]+\\bid="'+id+'"[^>]*>'))?.[0];
 declarations(tag?.match(/\bstyle="([^"]*)"/)?.[1]||'',1000);
 return result;
}
function length(value,axis,view){
 if(!value||value==='auto')return null;
 value=value.replace(/env\(safe-area-inset-(left|right|top|bottom)\)/g,(_,side)=>(view[side]||0)+'px').replace(/^calc\((.*)\)$/,'$1');
 let total=0,sign=1;
 for(const token of value.match(/[+-]|\d+(?:\.\d+)?(?:px|vw|vh|%)/g)||[]){
  if(token==='+'||token==='-'){sign=token==='-'?-1:1;continue}
  const [,n,unit]=token.match(/([\d.]+)(px|vw|vh|%)/);total+=sign*+n*(unit==='px'?1:unit==='vw'?view.width/100:unit==='vh'?view.height/100:view[axis]/100);
 }return total;
}
function rect(id,view){
 const s=style(id,view),len=(k,axis)=>length(s[k],axis,view);
 const width=Math.min(len('width','width')??Infinity,len('max-width','width')??Infinity),height=Math.min(len('height','height')??Infinity,len('max-height','height')??Infinity);
 const x=(len('left','width')??view.width-len('right','width')-width)+(len('margin-left','width')||0)-(s.transform==='translateX(-50%)'?width/2:0);
 const y=len('top','height')??view.height-len('bottom','height')-height;
 assert(Number.isFinite(x+width+y+height)&&width>0&&height>0,id+' dimensions');return {id,x,y,width,height};
}
const overlaps=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
const ids=['tFire','tJump','tAim','tRel','tMel','tNade','tDash','tSwap','tStreak','tPause','tUse'];
for(const [width,height] of [[568,320],[640,360],[800,450],[1024,576],[1280,720]])for(const inset of [0,8]){
 const view={width,height,left:inset,right:inset,top:inset,bottom:inset},actions=ids.map(id=>rect(id,view)),sub=rect('sub',view),drop=rect('brDrop',view);
 const aim={x:width/2-12,y:height/2-12,width:24,height:24};
 for(const a of actions){
  assert(a.x>=0&&a.y>=0&&a.x+a.width<=width&&a.y+a.height<=height,`${width}x${height}: ${a.id} offscreen`);
  for(const b of actions)if(a!==b)assert(!overlaps(a,b),`${width}x${height}: ${a.id} / ${b.id}`);
  assert(!overlaps(a,sub),`${width}x${height}: dialogue / ${a.id}`);
  assert(!overlaps(a,drop),`${width}x${height}: Sky Drop prompt / ${a.id}`);
 }
 assert(drop.x>=0&&drop.y>=0&&drop.x+drop.width<=width&&drop.y+drop.height<=height,`${width}x${height}: Sky Drop prompt offscreen`);
 assert(!overlaps(drop,aim),`${width}x${height}: Sky Drop prompt / aim`);
 assert.equal(style('brDrop',view).transform,'none');
 assert.equal(style('brDrop',view)['box-sizing'],'border-box');
 assert(!overlaps(sub,aim),`${width}x${height}: dialogue / aim`);
 assert.equal(style('sub',view).transform,'none');assert.equal(style('tSwap',view).top,height<=500?'auto':'calc(120px + env(safe-area-inset-top))');
}
assert(/body\.touch\.pf-dialogue #obj[^{}]*\{visibility:hidden\}/.test(css),'Live dialogue reserves objective slot');
assert(/body\[data-screen=paused\] #sub\{visibility:hidden\}/.test(css),'Pause hides dialogue');
assert(/body\.touch\.pf-dropping #brHud\{visibility:hidden\}/.test(css),'Descent prompt reserves Sky Drop objective slot');
// Private score has a fixed envelope; room text must stay inside its own row,
// even with two maximum-length names. No font shaping is simulated here.
for(const [width,height] of [[320,568],[390,844],[568,320],[640,360],[800,450],[1024,576],[1280,720],[1920,1080]])for(const inset of [0,8])for(const touch of [false,true]){
 const view={width,height,left:inset,right:inset,top:inset,bottom:inset,touch,private:true};
 const bar=rect('pfNetBar',view),score=rect('score',view),aim={x:width/2-12,y:height/2-12,width:24,height:24};
 assert(bar.x>=inset&&bar.y>=inset&&bar.x+bar.width<=width-inset&&bar.y+bar.height<=height-inset,`${width}x${height}: private room bar offscreen`);
 assert(!overlaps(bar,score),`${width}x${height}: private room bar obscures score/countdown`);
 assert(!overlaps(bar,aim),`${width}x${height}: private room bar obscures aim`);
 if(touch){
  assert(!overlaps(bar,rect('radar',view)),`${width}x${height}: private room bar / radar`);
  for(const id of ids)if(style(id,view).display!=='none')assert(!overlaps(bar,rect(id,view)),`${width}x${height}: private room bar / ${id}`);
 }
 assert.equal(style('pfNetBar',view)['box-sizing'],'border-box');
 assert.equal(style('pfNetLive',view).overflow,'hidden');assert.equal(style('pfNetLive',view)['text-overflow'],'ellipsis');
 assert.equal(style('pfNetLive',view)['white-space'],'nowrap');assert.equal(style('pfNetLive',view)['min-width'],'0');
 assert.equal(style('pfNetLeave',view).flex,'none');assert.equal(style('pfNetLeave',view)['min-height'],'40px');
 assert.equal(style('score>div',view)['min-width'],'0');
}
console.log('Pass: static CSS touch geometry at 568x320, 640x360, 800x450, 1024x576, 1280x720 (0/8px edge insets): all 11 action boxes separate and onscreen; reserved dialogue and full Sky Drop prompt bounds clear actions and aim. Text shaping/layout not browser-verified.');
console.log('Pass: shipped v32 CSS; private room bar clears score/countdown and aim at eight portrait/landscape sizes, mouse/touch and 0/8px insets; touch radar/actions clear; bounded status text and fixed Leave target. Static geometry only, no browser.');
// Frontier owns two bounded rows below its free-roam status. Its atlas button
// must remain clickable without covering aim, radar or any touch action.
for(const [width,height] of [[320,568],[390,844],[568,320],[640,360],[800,450],[1024,576],[1280,720],[1920,1080]])for(const inset of [0,8])for(const touch of [false,true]){
 const view={width,height,left:inset,right:inset,top:inset,bottom:inset,touch,frontier:true};
 const button=rect('frontierAtlas',view),nav=rect('frontierNav',view),score=rect('score',view),aim={x:width/2-12,y:height/2-12,width:24,height:24};
 assert(!overlaps(button,nav),`${width}x${height}: atlas button / navigation`);
 for(const box of [button,nav]){
  assert(box.x>=inset&&box.y>=inset&&box.x+box.width<=width-inset&&box.y+box.height<=height-inset,`${width}x${height}: Frontier ${box.id} offscreen`);
  assert(!overlaps(box,score),`${width}x${height}: Frontier ${box.id} / status`);
  assert(!overlaps(box,aim),`${width}x${height}: Frontier ${box.id} / aim`);
  assert(!overlaps(box,rect('radar',view)),`${width}x${height}: Frontier ${box.id} / radar`);
  if(touch)for(const id of ids)if(style(id,view).display!=='none')assert(!overlaps(box,rect(id,view)),`${width}x${height}: Frontier ${box.id} / ${id}`);
 }
 assert.equal(style('frontierNav',view).overflow,'hidden');assert(button.height>=36);
}
console.log('Pass: v33 atlas/navigation/status separate from each other, aim, radar and touch actions at eight screen sizes, mouse/touch and 0/8px insets. Static bounds only; no browser.');
assert(/#frontierWorkshop button,#frontierMenu button\{[^{}]*min-height:44px/.test(css),'New pack/menu controls retain 44px targets');
assert(/@media\(max-width:620px\)\{\.frontier-recipes\{grid-template-columns:1fr\}/.test(css),'Workshop recipes stack on narrow screens');
assert(/#frontierResetConfirm\[hidden\]\{display:none\}/.test(css),'Reset confirmation remains hidden until requested');
console.log('Pass: v34 workshop/menu CSS shipped; 44px targets, narrow single-column recipes and explicitly hidden reset confirmation. Static rules only.');
assert(styles.some(m=>m[2]==='js/v35.css'),'Include v35 beta layout fixes');
for(const width of [320,360,568,620])for(const height of [320,568,900]){
 const active=rules(css,{width,height});
 const fixed=active.filter(r=>r.selectors.includes('body .load .lgrid')).at(-1);
 assert(fixed&&/grid-template-columns:minmax\(0,1fr\)/.test(fixed.body),`${width}x${height}: single equipment column overrides short-screen preview column`);
}
assert.equal(style('frontierResetConfirm',{width:568,height:320}).position,'fixed');
assert.equal(style('frontierResetConfirm',{width:568,height:320})['z-index'],'100');
assert(/\.pf-reset-card\{[^}]*max-height:100%;overflow:auto/.test(css),'Reset card remains scrollable within viewport');
assert(/@media\(max-width:380px\)\{body \.lrow\{grid-template-columns:60px 44px minmax\(0,1fr\) 44px/.test(css),'Small phone retains 44px equipment controls');
console.log('Pass: v35 equipment column at 12 narrow/short/tall sizes, 44px narrow equipment targets, fixed modal overlay and bounded scroll card. Static CSS only.');
