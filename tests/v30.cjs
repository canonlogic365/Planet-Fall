// Run: node tests/v30.cjs [ ?touch=1 ]. Local DOM events + real game simulation.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
process.env.PF_UI_DOM='1';
const {api,qa,ui,src,noop}=require('./harness.cjs');
const $=id=>ui.document.getElementById(id),query=s=>ui.document.querySelectorAll(s);
const key=(code,init={})=>{const e=ui.emit('keydown',{code,key:code.replace('Arrow',''),...init});ui.emit('keyup',{code,...init});return e};
const modeButtons=query('#oMode button,#oMis button,#oStory button');
assert.equal(modeButtons.length,17);assert.equal(new Set(modeButtons.map(b=>b.dataset.v)).size,17);
assert.equal(Object.keys(api.modes).length,17);assert.equal(query('#v23Cards button').length,13);
assert.equal(ui.document.activeElement,$('bPlay'));assert.equal(ui.document.body.dataset.screen,'menu');
// Selection invokes the actual original buttons, handlers, persisted options and UI sync.
for(const b of modeButtons.filter(b=>!/^s[2-5]$/.test(b.dataset.v))){
 b.click();assert.equal(api.opt.mode,b.dataset.v);assert.equal($('pfMode').textContent,api.modes[b.dataset.v].n);
 assert.equal(b.getAttribute('aria-pressed'),'true');assert.equal(modeButtons.filter(x=>x.getAttribute('aria-pressed')==='true').length,1);
 assert.equal(JSON.parse(localStorage.getItem('pf-opt')).mode,b.dataset.v);
}
$('rushPick').click();assert.equal($('pfArt').dataset.field,'prism');assert($('pfMapArt').hidden);assert($('arenaSetting').hidden);
// Story gates and saved progression remain in force.
const story=query('#oStory button');qa.storyMarks();story[1].click();assert.equal(api.opt.mode,'rush');assert($('pfNotice').textContent.includes('Chapter 1'));
localStorage.setItem('pf-story',JSON.stringify({s1:true,s2:true,s3:true,s4:true,s5:true}));qa.storyMarks();
for(const b of story){b.click();assert.equal(api.opt.mode,b.dataset.v);assert(b.textContent.includes('✓'))}
// All 13 original map cards: choose, commit, preserve mode, close, restore focus.
query('#oMode button').find(b=>b.dataset.v==='slayer').click();
const maps=query('#v23Cards button');
for(const card of maps){
 $('v23Browse').click();assert($('v23Maps').open);card.click();$('v23Select').click();
 assert(!$('v23Maps').open);assert.equal(api.opt.map,card.dataset.map);assert.equal(api.MAPID,card.dataset.map);
 assert.equal($('pfArt').dataset.field,card.dataset.map);assert.equal(ui.document.activeElement,$('v23Browse'));
}
// Modal keyboard cancel and navigation, swipe and deployment share native selector.
$('v23Browse').click();$('v23Maps').dispatchEvent(ui.event('keydown',{key:'Home'}));assert.equal($('v23MapNumber').textContent,'01 / 13');
$('v23Hero').dispatchEvent(ui.event('pointerdown',{pointerType:'touch',pointerId:3,clientX:150,clientY:60}));
$('v23Hero').dispatchEvent(ui.event('pointerup',{pointerType:'touch',pointerId:3,clientX:50,clientY:60}));assert.equal($('v23MapNumber').textContent,'02 / 13');
$('v23Maps').dispatchEvent(ui.event('cancel'));assert(!$('v23Maps').open);
$('bPlay').click();assert(api.loadOpen);assert.equal(ui.document.body.dataset.screen,'load');
assert.equal(ui.document.activeElement,$('bLoadBack'));key('Enter');assert.equal(api.state,'menu');assert(!api.loadOpen);
$('bPlay').click();key('Escape');assert.equal(api.state,'menu');assert(!api.loadOpen);
$('bPlay').click();
// Native Enter/Space must activate every focused equipment action, retain focus
// across the row rebuild, persist the change, and leave deployment to DEPLOY.
for(const code of ['Enter','Space'])for(const row of query('#lrows .lrow')){
 const field=['pri','sec','gren','abil','perk','col','helm'][+row.dataset.i],before=api.LO[field];
 for(const dir of ['-1','1']){
  const label=(dir==='-1'?'Previous ':'Next ')+row.querySelector('span').textContent;
  query('#lrows button').find(b=>b.getAttribute('aria-label')===label).focus();
  const value=api.LO[field];assert(!key(code).defaultPrevented);assert.notEqual(api.LO[field],value);
  assert.equal(ui.document.activeElement.getAttribute('aria-label'),label);
  assert.equal(JSON.parse(localStorage.getItem('pf-lo'))[field],api.LO[field]);assert(api.loadOpen);assert.equal(api.state,'menu');
 }
 assert.equal(api.LO[field],before);
}
$('bLoadBack').focus();key('Space');assert(!api.loadOpen);assert.equal(api.state,'menu');
$('bPlay').click();assert(!key('Tab').defaultPrevented);const lo=JSON.stringify(api.LO);key('ArrowRight');assert.notEqual(JSON.stringify(api.LO),lo);
const prevPrimary=api.LO.pri,prevHelmet=api.LO.helm;
query('#lrows button').find(b=>b.getAttribute('aria-label')==='Next HELMET').focus();
assert.equal(query('#lrows .foc')[0].dataset.i,'6','focusin synchronizes selection before a keypress');
key('ArrowRight');assert.equal(api.LO.pri,prevPrimary);assert.notEqual(api.LO.helm,prevHelmet);
assert.equal(ui.document.activeElement.getAttribute('aria-label'),'Next HELMET');
key('ArrowLeft');assert.equal(api.LO.helm,prevHelmet);
// Mix native Tab focus with arrows across every row and both equipment buttons.
// Each rebuild must restore the same button and request nearest-row scrolling.
$('bLoadBack').focus();
for(const [i,field] of ['pri','sec','gren','abil','perk','col','helm'].entries())for(const dir of ['-1','1']){
 assert(!key('Tab').defaultPrevented);const button=ui.document.activeElement,label=button.getAttribute('aria-label');
 assert.equal(button.closest('.lrow').dataset.i,String(i));assert.equal(button.dataset.d,dir);
 assert.equal(query('#lrows .foc')[0],button.closest('.lrow'));
 const before={...api.LO},calls=ui.scrollCalls.length;
 key('ArrowRight');assert.notEqual(api.LO[field],before[field]);
 for(const other of Object.keys(before))if(other!==field)assert.equal(api.LO[other],before[other]);
 assert.equal(ui.document.activeElement.getAttribute('aria-label'),label);
 assert.equal(ui.scrollCalls.length,calls+1);assert.equal(ui.scrollCalls.at(-1).target,ui.document.activeElement.closest('.lrow'));
 assert.deepEqual(ui.scrollCalls.at(-1).options,{block:'nearest',inline:'nearest'});
 key('ArrowLeft');assert.deepEqual({...api.LO},before);
}
key('Tab',{shiftKey:true});assert.equal(ui.document.activeElement.getAttribute('aria-label'),'Previous HELMET');
key('ArrowUp');assert.equal(ui.document.activeElement.getAttribute('aria-label'),'Previous ARMOR COLOR');
key('ArrowDown');assert.equal(ui.document.activeElement.getAttribute('aria-label'),'Previous HELMET');
$('bDeploy').focus();assert(key('Tab').defaultPrevented);assert.equal(ui.document.activeElement,$('bLoadBack'));
$('bDeploy').focus();key('Enter');assert.equal(api.state,'play');assert.equal(ui.document.body.dataset.screen,'play');
api.P.hp=35;api.P.sh=20;PF30.sync();assert.equal($('pfShield').textContent,'SH 20 / HP 35');assert.equal($('hpB').getAttribute('aria-valuenow'),'35');assert.equal($('shB').getAttribute('aria-valuenow'),'20');
api.keys.KeyW=true;api.VP.buttons[7].pressed=true;api.P.zoom=true;key('Escape');
assert.equal(api.state,'paused');assert(!$('ovPause').hidden);assert.equal(api.keys.KeyW,false);assert.equal(api.VP.buttons[7].pressed,false);assert(!api.P.zoom);
const pausedTime=api.timeLeft;api.update(.1);assert.equal(api.timeLeft,pausedTime);
key('Escape');assert.equal(api.state,'play');assert($('ovPause').hidden);
// Restart resets rule state and disposes Rush targets, not just the visible overlay.
$('rushPick').click();api.toMenu();api.openLoad('start');api.deploy();const rush=api.RUSH;
api.timeLeft=33;api.score.m=20;api.P.kills=8;api.pause();$('bRestart').click();
assert.equal(api.state,'play');assert.equal(api.MAPID,'prism');assert.notEqual(api.RUSH,rush);assert.equal(rush.root.parent,null);
assert.equal(api.timeLeft,480);assert.equal(api.P.kills,0);assert.equal(api.RUSH.cores.m.hp,100);assert.equal(api.RUSH.relays.a.filter(o=>o.hp===100).length,3);
api.P.alive=false;api.openLoad('respawn');$('bLoadBack').click();assert.equal(api.state,'play');assert(!api.loadOpen);assert(!api.P.alive);
api.pause();$('bQuit').click();assert.equal(api.state,'menu');assert.equal(api.RUSH,null);assert.equal(ui.document.activeElement,$('bPlay'));
// Hardware poll path: real button edges, D-pad/stick repeat, menu selection, settings,
// selector, loadout back, pause, resume, restart and end-screen return.
const gp={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});api.pollPad();
function press(n){gp.buttons[n]={pressed:true,value:1};api.pollPad();gp.buttons[n]={pressed:false,value:0};api.pollPad()}
press(13);assert.notEqual(ui.document.activeElement,$('bPlay'));
const beforeStick=ui.document.activeElement;gp.axes[1]=1;api.pollPad();assert.notEqual(ui.document.activeElement,beforeStick);gp.axes[1]=0;api.pollPad();
query('#oMode button').find(b=>b.dataset.v==='fiesta').focus();press(0);assert.equal(api.opt.mode,'fiesta');
$('pfSettings').querySelector('summary').focus();press(0);assert($('pfSettings').open);
$('sens').focus();const speed=+$('sens').value;press(15);assert.equal(+$('sens').value,Math.min(10,speed+1));
press(3);assert($('v23Maps').open);press(1);assert(!$('v23Maps').open);
press(2);assert.equal(api.opt.mode,'rush');press(9);assert(api.loadOpen);
for(const i of [1,2,3,4,5,6,0]){
 const calls=ui.scrollCalls.length;press(13);const row=query('#lrows .lrow')[i];
 assert(row.scrolled);assert.equal(ui.document.activeElement.closest('.lrow'),row);assert.equal(query('#lrows .foc')[0],row);
 assert.equal(ui.scrollCalls.length,calls+1);assert.equal(ui.scrollCalls.at(-1).target,row);
 assert.deepEqual(ui.scrollCalls.at(-1).options,{block:'nearest',inline:'nearest'});
}
press(12);assert.equal(ui.document.activeElement.getAttribute('aria-label'),'Next HELMET');
const padPrimary=api.LO.pri,padHelmet=api.LO.helm;press(15);assert.equal(api.LO.pri,padPrimary);assert.notEqual(api.LO.helm,padHelmet);
assert.equal(ui.document.activeElement.getAttribute('aria-label'),'Next HELMET');assert.equal(ui.scrollCalls.at(-1).target,query('#lrows .lrow')[6]);
press(1);assert(!api.loadOpen);assert.equal(api.state,'menu');
press(9);press(0);assert.equal(api.state,'play');press(9);assert.equal(api.state,'paused');press(9);assert.equal(api.state,'play');
press(9);$('bRestart').focus();press(0);assert.equal(api.state,'play');assert.equal(api.timeLeft,480);
press(9);press(1);assert.equal(api.state,'menu');
press(9);press(0);api.timeLeft=.01;api.update(.05);assert.equal(api.state,'end');press(1);assert.equal(api.state,'menu');
// Every operation survives deploy/pause/restart/return, with original fixed map rules.
for(const b of modeButtons){
 b.click();$('bPlay').click();$('bDeploy').click();api.cineEnd();assert.equal(api.state,'play');
 const map=api.MAPID;api.update(1/30);qa.draw(1/30);api.pause();api.restartMatch();api.cineEnd();
 assert.equal(api.state,'play');assert.equal(api.MAPID,map);PF30.sync();
 assert.equal($('pfObjective').hidden,!['slayer','infection','gungame','kc','fiesta'].includes(api.MODE));
 api.toMenu();assert(!api.loadOpen);
}
if(process.argv.includes('?touch=1')){
 if(!api.TOUCH.on)qa.touchInit();assert(api.TOUCH.on);assert(ui.document.body.classList.contains('touch'));api.opt.mode='rush';api.openLoad('start');api.deploy();api.touchFrame(1/60);
 assert($('tc').classList.contains('live'));
 api.TOUCH.joy={id:3,x:100,y:250};api.TOUCH.look={id:4,x:400,y:200};api.VP.axes[0]=1;
 $('tPause').dispatchEvent(ui.event('touchstart',{changedTouches:[{identifier:7,clientX:30,clientY:30}]}));assert.equal(api.state,'paused');assert.equal(api.TOUCH.joy,null);assert.equal(api.TOUCH.look,null);assert.equal(api.VP.axes[0],0);api.touchFrame(1/60);assert(!$('tc').classList.contains('live'));
 $('bResume').click();assert.equal(api.state,'play');api.toMenu();
 // Descent instructions and action bank coexist; reserve the objective slot
 // throughout ship, freefall and glide, restoring storm details after landing.
 api.opt.mode='br';api.openLoad('start');api.deploy();api.BR.t=2;
 for(const phase of ['ship','fall','glide']){
  api.P.drop=phase;api.update(1/30);api.touchFrame(1/60);PF30.sync();
  assert.equal(api.state,'play');assert.equal($('brDrop').style.display,'block');
  assert($('tc').classList.contains('live'));assert(ui.document.body.classList.contains('pf-dropping'));
  assert($('brDrop').textContent.includes(phase==='ship'?'to JUMP':phase==='fall'?'glider':'GLIDING'));
 }
 api.pause();assert(!ui.document.body.classList.contains('pf-dropping'));api.resume();PF30.sync();assert(ui.document.body.classList.contains('pf-dropping'));
 api.P.drop=null;PF30.sync();assert(!ui.document.body.classList.contains('pf-dropping'));api.toMenu();assert(!ui.document.body.classList.contains('pf-dropping'));
 // A real timed story line appears during active play, after the intro ends.
 api.opt.mode='s3';api.openLoad('start');api.deploy();api.cineEnd();api.MIS.t=20;api.update(1/30);PF30.sync();
 assert.equal(api.state,'play');assert.equal($('sub').style.opacity,1);assert.equal($('sub')._t,3.6);
 assert($('sub').textContent.includes('Power at ten percent.'));assert(ui.document.body.classList.contains('pf-dialogue'));
 $('sub')._t=0;PF30.sync();assert(!ui.document.body.classList.contains('pf-dialogue'));api.toMenu();
}
assert.equal(__errs.length,0);
// Offline shell and source contracts. No network/server: exercise SW install + fallback.
assert(src('index.html').includes('Planetfall v35 | Private Beta'));assert(!/https?:\/\//.test(src('index.html')));
assert.equal(JSON.parse(src('manifest.json')).name,'Planetfall v35 Private Beta');
const css=src('js/v30.css');assert(css.includes('@media(max-height:600px)'));assert(css.includes('@media(max-width:620px)'));assert(css.includes('[hidden]{display:none!important}'));assert(css.includes('prefers-reduced-motion'));
for(const m of src('index.html').matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g))assert(fs.existsSync(path.resolve(__dirname,'..',m[1])),m[1]);
async function offline(){
 const handlers={},saved=new Map();let name='';const origin='http://127.0.0.1',scope=origin+'/planetfall/';
 const cache={async addAll(requests){for(const r of requests){const rel=new URL(r.url).pathname.slice('/planetfall/'.length)||'index.html';assert(fs.existsSync(path.resolve(__dirname,'..',rel)));saved.set(rel,{asset:rel})}},async match(r){return saved.get(typeof r==='string'?r:new URL(r.url).pathname.slice('/planetfall/'.length))},put:noop};
 vm.runInNewContext(src('sw.js'),{self:{location:{origin},registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(k,f)=>handlers[k]=f},caches:{open:async n=>{name=n;return cache}},URL,Request:class{constructor(url){this.url=new URL(url,scope).href}},Response,fetch:async()=>{throw Error('offline')}});
 let pending;handlers.install({waitUntil:p=>pending=p});await pending;assert.equal(name,'pf-v35-private-beta-3');
 for(const a of ['js/v30.js','js/v30.css','js/v29.js','js/core-rush.js','vendor/three.min.js','js/v31.js','js/v31.css','js/v32.js','js/v32.css','js/v33.js','js/v33.css','js/v34.js','js/v34.css'])assert(saved.has(a));
 handlers.fetch({request:{url:scope+'index.html?offline=1',method:'GET',mode:'navigate'},waitUntil:noop,respondWith:p=>pending=p});assert.deepEqual(await pending,{asset:'index.html'});
 for(const method of ['GET','POST'])handlers.fetch({request:{url:scope+'api/events?session=local',method,mode:'cors'},waitUntil:noop,respondWith:()=>assert.fail('Private API must bypass offline cache')});
 console.log('Pass: v30 DOM selection for all 17 options and 13 maps; story saves/gates; keyboard, Xbox poll path and map swipe; loadout back; pause/resume; all-mode restart/return; held-input reset; '+(api.TOUCH.on?'touch pause/resume; ':'')+'relative assets and offline cache install/navigation. Layout/WebGL not browser-verified.');
}
offline().catch(e=>{console.error(e);process.exitCode=1});
