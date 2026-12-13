// Node VM storage tests and local DOM / real game integration. No browser or server.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{spawnSync}=require('node:child_process');
const source=fs.readFileSync(path.join(__dirname,'../js/v31.js'),'utf8');
const {createDOM}=require('./ui-dom.cjs');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
function boot(storage=new Map(),fail={}){
 const ui=createDOM(html),localStorage={getItem(k){if(fail.read)throw Error('blocked');return storage.get(k)??null},setItem(k,v){if(fail.write||fail.backup&&k==='pf-profile-backup')throw Error('full');storage.set(k,String(v))}};
 const context={window:{},document:ui.document,localStorage};vm.runInNewContext(source,context,{filename:'js/v31.js'});
 context.window.PF31.render();return {p:context.window.PF31,ui,storage};
}
function age(p,seconds=60){for(let i=0;i<seconds*20;i++)p.tick(.05)}
function finish(p,{win=true,kills=10,valid=true,mode='rush'}={}){p.complete({win,kills,valid,mode})}
if(process.argv.includes('--malformed')){
 process.env.PF_UI_DOM='1';const {api,ui}=require('./harness.cjs');
 assert.equal(api.profile.profile.xp,0);assert.equal(api.opt.mode,'slayer');assert.equal(api.opt.map,'neon');assert.equal(api.opt.q,'low');assert.equal(api.LO.col,0);assert.equal(api.LO.helm,0);assert.equal(ui.document.getElementById('sens').value,6);assert.deepEqual(api.storyDone(),{});
 api.openLoad('start');api.deploy();assert.equal(api.state,'play');api.toMenu();assert.equal(__errs.length,0);
 console.log('Pass: malformed profile/preferences/loadout/story/mission/sensitivity recover at full game startup.');
}else if(process.argv.includes('--reload')){
 process.env.PF_UI_DOM='1';const {api,ui}=require('./harness.cjs');
 const $=id=>ui.document.getElementById(id);
 assert.equal(api.profile.profile.active,0);assert.equal(api.profile.profile.xp,+process.env.PF_EXPECT_XP);
 assert.equal(api.LO.col,6);assert.equal(api.LO.helm,2);assert.equal(api.opt.mode,'rush');assert.equal(api.opt.q,'low');assert.equal(api.opt.map,'frost');
 assert.equal(localStorage.getItem('pf-sens'),'8');assert.equal(api.storyDone().s1,1);
 const completed=JSON.parse(localStorage.getItem('pf-mis'));assert.equal(completed.m1,1);assert.equal(completed.s1,1);
 const chapter2=$('oStory').querySelector('[data-v="s2"]');assert(!chapter2.classList.contains('lock'));chapter2.click();assert.equal(api.opt.mode,'s2');api.opt.mode='rush';
 api.openLoad('start');assert($('lrows').textContent.includes('Relay Mint'));assert($('pfLoadUnlocks').textContent.includes('Relay Mint: unlocked'));
 api.deploy();assert.equal(api.MAPID,'prism');assert.equal(api.state,'play');api.toMenu();assert.equal(__errs.length,0);
 console.log('Pass: full game reload restores XP, rank, unlocked paint, helmet, preferences and story; Rush smoke contract.');
}else{
 // Separate profile instances share the same local save, as a real reload would.
 const legacy={'pf-opt':'{"q":"low","mode":"rush","map":"frost","size":8}', 'pf-lo':'{"col":5,"helm":2}', 'pf-story':'{"s1":1,"s2":1}', 'pf-mis':'{"m1":1}', 'pf-sens':'8'};
 const storage=new Map(Object.entries(legacy));let {p,ui}=boot(storage);
 assert.equal(p.profile.version,1);assert.equal(p.profile.xp,0);assert(p.allowed('col',5));assert(!p.allowed('col',6));
 for(const [name,threshold] of p.ranks.slice(1))for(const x of [threshold-5,threshold]){
  const rounds=Math.ceil(x/200),record={version:1,revision:99,seq:rounds,settled:rounds,active:0,xp:x,rounds,wins:rounds};
  const boundary=boot(new Map([['pf-profile',JSON.stringify(record)]]));
  const stats=boundary.ui.document.getElementById('pfProfileStats').textContent;
  assert.equal(stats.startsWith(name+' /'),x===threshold);assert.equal(boundary.p.allowed('col',threshold===200?6:threshold===500?7:8),x>=Math.min(threshold,1000));
 }
 p.begin('rush');age(p);finish(p);assert.equal(p.profile.xp,200);assert.equal(p.profile.rounds,1);assert.equal(p.profile.wins,1);assert.equal(p.profile.active,0);
 assert(ui.document.getElementById('pfRoundXP').textContent.includes('Promoted to Scout'));assert(p.allowed('col',6));assert(!p.allowed('col',7));
 assert.equal(ui.document.getElementById('pfXP').getAttribute('aria-valuenow'),'0');
 const once=storage.get('pf-profile');finish(p);assert.equal(storage.get('pf-profile'),once);
 ({p}=boot(storage));finish(p);assert.equal(p.profile.xp,200);assert.equal(p.profile.rounds,1);
 // Restart, reload, quit, invalid finish, short completion, and huge dt cannot farm XP.
 p.begin('rush');age(p,30);p.begin('rush');age(p,30);finish(p);assert.equal(p.profile.xp,200);
 p.begin('rush');age(p);p.abandon();finish(p);assert.equal(p.profile.xp,200);
 p.begin('rush');age(p);({p}=boot(storage));assert.equal(p.profile.active,0);finish(p);assert.equal(p.profile.xp,200);
 p.begin('rush');age(p);finish(p,{valid:false});assert.equal(p.profile.xp,200);
 p.begin('rush');p.tick(99999);p.tick(NaN);p.tick(-1);finish(p);assert.equal(p.profile.xp,200);
 p.begin('rush');age(p);finish(p,{mode:'slayer'});assert.equal(p.profile.xp,200);
 // Exact threshold crossing, locked choices, maximum rank and bounded kill XP.
 for(const threshold of [500,1000,1800]){
  while(p.profile.xp<threshold){p.begin('rush');age(p);finish(p,{win:false,kills:0})}
  assert(ui);assert.equal(p.profile.xp,threshold);assert.equal(p.allowed('col',threshold===500?7:8),true);
 }
 assert(p.allowed('col',8));({p,ui}=boot(storage));assert(ui.document.getElementById('pfProfileStats').textContent.includes('Pathfinder'));
 assert.equal(ui.document.getElementById('pfXP').getAttribute('aria-valuemax'),'1');assert.equal(ui.document.getElementById('pfXPFill').style.width,'100%');
 const xp=p.profile.xp;p.begin('rush');age(p);finish(p,{kills:99999});assert.equal(p.profile.xp-xp,200);
 for(const [key,value] of Object.entries(legacy))assert.equal(storage.get(key),value);
 // Malformed/truncated JSON, bad types, negatives, unsafe numbers and ledger corruption.
 const valid=storage.get('pf-profile');
 for(const raw of ['{','null','[]','42',JSON.stringify({...JSON.parse(valid),xp:-1}),JSON.stringify({...JSON.parse(valid),xp:'200'}),JSON.stringify({...JSON.parse(valid),xp:999999}),JSON.stringify({...JSON.parse(valid),seq:Number.MAX_SAFE_INTEGER+1}),JSON.stringify({...JSON.parse(valid),wins:999999}),JSON.stringify({...JSON.parse(valid),active:1})]){
  const copy=new Map(storage);copy.set('pf-profile',raw);const recovered=boot(copy);
  assert.equal(recovered.p.profile.xp,p.profile.xp);assert(recovered.ui.document.getElementById('pfProfileNotice').textContent.includes('recovered'));
  assert.equal(copy.get('pf-profile'),copy.get('pf-profile-backup'));
 }
 const broken=new Map([['pf-profile','{'],['pf-profile-backup','null'],...Object.entries(legacy)]),reset=boot(broken);
 assert.equal(reset.p.profile.xp,0);for(const [k,v] of Object.entries(legacy))assert.equal(broken.get(k),v);
 // A newer backup wins after an interrupted primary write; future schema is untouched.
 const newer=new Map(storage);newer.set('pf-profile',once);assert.equal(boot(newer).p.profile.xp,p.profile.xp);
 const future=new Map([['pf-profile','{"version":2,"xp":999}']]),before=Array.from(future);const f=boot(future);f.p.begin('rush');age(f.p);finish(f.p);assert.deepEqual(Array.from(future),before);
 for(const fail of [{read:true},{write:true}]){const unavailable=boot(new Map(),fail);unavailable.p.begin('rush');age(unavailable.p);finish(unavailable.p);assert.equal(unavailable.p.profile.xp,0);assert(unavailable.ui.document.getElementById('pfRoundXP').textContent.includes('No XP'))}
 const flaky={},full=boot(new Map(),flaky);full.p.begin('rush');age(full.p);flaky.write=true;finish(full.p);assert.equal(full.p.profile.xp,0);flaky.write=false;finish(full.p);assert.equal(full.p.profile.xp,0);assert.equal(boot(full.storage).p.profile.xp,0);
 const noBackup=boot(new Map(),{backup:true});noBackup.p.begin('rush');age(noBackup.p);finish(noBackup.p);assert.equal(noBackup.p.profile.xp,200);assert.equal(boot(noBackup.storage).p.profile.xp,200);
 const shared=new Map(),tabA=boot(shared).p;tabA.begin('rush');age(tabA);const tabB=boot(shared).p;tabB.begin('rush');age(tabB);finish(tabA);assert.equal(tabA.profile.xp,0);finish(tabB);assert.equal(tabB.profile.xp,200);finish(tabB);assert.equal(tabB.profile.xp,200);
 console.log('Pass: v31 schema/recovery, read/write failures, future-version preservation, reload/duplicate ledger, restart/quit/short/invalid rejection, ranks, capped XP and shared-storage rounds.');

 process.env.PF_UI_DOM='1';const {api,qa,timers,ui:gameUI}=require('./harness.cjs'),$=id=>gameUI.document.getElementById(id);
 const clickNextColor=()=>{$('lrows').querySelector('[data-i="5"]').querySelector('[data-d="1"]').click()};
 api.opt.mode='rush';api.opt.size=4;api.opt.q='low';api.openLoad('start');
 for(let i=0;i<6;i++){clickNextColor();assert(api.LO.col<6)}assert.equal(api.LO.col,0);
 api.deploy();const r=api.RUSH;assert.equal(api.MAPID,'prism');
 const elapsed=()=>api.profile.round.elapsed;
 api.update(.05);api.pause();const paused=elapsed();for(let i=0;i<50;i++)api.update(.05);assert.equal(elapsed(),paused);api.resume();
 // Exercise 60 seconds through the actual update hook, keeping combat harmless.
 for(let i=0;i<1200;i++){
  for(const u of api.units)if(u!==api.P){u.alive=false;u.resp=1e9}
  for(const d of r.drones)d.alive=false;
  api.P.hp=100;api.P.sh=100;api.update(.05);
 }
 assert(elapsed()>=60);api.P.kills=10;r.cores.a.hp=0;api.update(.05);
 assert.equal(api.state,'end');assert.equal(api.profile.profile.xp,200);assert($('pfRoundXP').textContent.includes('+200 XP'));assert($('pfRoundXP').textContent.includes('Relay Mint'));
 const saved=localStorage.getItem('pf-profile');for(let i=0;i<3;i++)api.endMatch();assert.equal(localStorage.getItem('pf-profile'),saved);
 api.toMenu();api.openLoad('start');for(let i=0;i<6;i++)clickNextColor();assert.equal(api.LO.col,6);
 assert($('lrows').textContent.includes('Relay Mint'));assert($('pfLoadUnlocks').textContent.includes('Prism Violet: 500 XP'));
 api.LO.helm=2;localStorage.setItem('pf-lo',JSON.stringify(api.LO));api.deploy();qa.draw(.05);api.toMenu();
 // All end paths share the ledger. Hold defenses must win at timeout, including
 // Chapter 1 after lighting the beacon through the real objective update.
 assert(api.modes.frontier,'Exploration is present but has no round-completion XP');
 for(const mode of Object.keys(api.modes).filter(mode=>mode!=='frontier')){
  api.opt.mode=mode;api.openLoad('start');api.deploy();api.cineEnd();
  const hold=mode==='m1'||mode==='s1';
  if(hold){
   for(const u of api.units)if(u!==api.P){u.alive=false;u.resp=1e9}
   if(mode==='s1'){
    assert.equal(api.MIS.phase,'light');const U=api.MIS.up;api.P.x=U.x;api.P.z=U.z;
    for(let i=0;i<61;i++)api.update(.05);
    assert.equal(api.MIS.phase,'main');assert.equal(U.lit,true);
   }
   assert.equal(api.MIS.kind,'hold');assert(api.MIS.up.hp>0);api.P.kills=0;
  }
  age(api.profile);
  const old=api.profile.profile.xp,rounds=api.profile.profile.rounds,wins=api.profile.profile.wins;
  api.timeLeft=.01;api.update(.05);assert.equal(api.state,'end',mode);
  assert(api.profile.profile.xp>=old+100,mode);assert.equal(api.profile.profile.rounds,rounds+1,mode);
  if(hold){
   assert.equal(api.profile.profile.xp,old+150,mode+' exact victory XP');assert.equal(api.profile.profile.wins,wins+1,mode+' win recorded');
   assert.equal($('endT').textContent,mode==='s1'?'CHAPTER 1 COMPLETE':'MISSION COMPLETE');assert($('pfRoundXP').textContent.includes('Victory 50'));
   assert.equal(JSON.parse(localStorage.getItem('pf-mis'))[mode],1,mode+' saved completion');
   if(mode==='s1'){
    assert.equal(api.storyDone().s1,1);assert.equal(api.STORY_NEXT,'s2');assert($('bAgain').textContent.includes('NEXT CHAPTER'));
    const chapter2=$('oStory').querySelector('[data-v="s2"]');assert(!chapter2.classList.contains('lock'));
   }
  }
  const record=localStorage.getItem('pf-profile');api.endMatch();assert.equal(localStorage.getItem('pf-profile'),record,mode);api.toMenu();
  if(mode==='s1'){$('oStory').querySelector('[data-v="s2"]').click();assert.equal(api.opt.mode,'s2')}
 }
 // A destroyed objective, explicit failure, unlit beacon or early exit cannot
 // inherit the hold victory fallback. Existing completion marks stay intact.
 for(const [mode,reason] of [['m1','destroyed'],['s1','destroyed'],['m1','failed'],['s1','unlit'],['m1','early']]){
  api.opt.mode=mode;api.openLoad('start');api.deploy();api.cineEnd();age(api.profile);api.P.kills=0;
  if(reason==='destroyed'){api.MIS.phase='main';api.MIS.up.hp=0}
  if(reason==='failed')api.MIS.result=false;
  const old=api.profile.profile,story=localStorage.getItem('pf-story'),missions=localStorage.getItem('pf-mis');
  if(reason==='early')api.endMatch();else{api.timeLeft=.01;api.update(.05)}
  assert.equal(api.state,'end');assert.equal(api.profile.profile.xp,old.xp+(reason==='early'?0:100),mode+' '+reason);
  assert.equal(api.profile.profile.wins,old.wins);assert.equal(api.profile.profile.rounds,old.rounds+(reason==='early'?0:1));
  assert.equal($('endT').textContent,mode==='s1'?'CHAPTER FAILED':'MISSION FAILED');assert.equal(api.STORY_NEXT,null);
  assert.equal(localStorage.getItem('pf-story'),story);assert.equal(localStorage.getItem('pf-mis'),missions);
  const record=localStorage.getItem('pf-profile');api.endMatch();assert.equal(localStorage.getItem('pf-profile'),record);api.toMenu();
 }
 api.opt.mode='rush';api.openLoad('start');api.deploy();age(api.profile);api.restartMatch();assert.equal(api.profile.round.elapsed,0);api.timeLeft=.01;api.update(.05);const noFarm=api.profile.profile.xp;assert($('pfRoundXP').textContent.includes('No XP'));api.toMenu();
 api.openLoad('start');api.deploy();age(api.profile);api.endMatch();assert.equal(api.profile.profile.xp,noFarm);assert($('pfRoundXP').textContent.includes('No XP'));api.toMenu();
 api.openLoad('start');api.deploy();api.detonate();const delayed=timers.filter(t=>t.ms===3500).at(-1);assert(delayed);api.restartMatch();age(api.profile);delayed.fn();assert.equal(api.state,'play');assert.equal(api.profile.profile.xp,noFarm);api.toMenu();
 Object.assign(api.opt,{mode:'rush',q:'low',map:'frost'});localStorage.setItem('pf-opt',JSON.stringify(api.opt));localStorage.setItem('pf-sens','8');localStorage.setItem('pf-q-set','1');
 const child=spawnSync(process.execPath,[__filename,'--reload'],{encoding:'utf8',env:{...process.env,PF_STORAGE:JSON.stringify(Object.fromEntries(gameUI.storage)),PF_EXPECT_XP:String(api.profile.profile.xp)}});
 assert.equal(child.status,0,child.stdout+child.stderr);process.stdout.write(child.stdout);
 const badSeed={'pf-profile':'{"version":1,"xp":-1}','pf-opt':'{"q":"low","map":"bad","size":-9,"mode":null}','pf-lo':'{"col":-1,"helm":"bad"}','pf-story':'null','pf-mis':'42','pf-sens':'broken','pf-q-set':'1'};
 const malformed=spawnSync(process.execPath,[__filename,'--malformed'],{encoding:'utf8',env:{...process.env,PF_STORAGE:JSON.stringify(badSeed)}});assert.equal(malformed.status,0,malformed.stdout+malformed.stderr);process.stdout.write(malformed.stdout);
 // Bad legacy fields recover individually; valid values keep their original meaning.
 const prefs=api.profile.options({diff:'normal',size:6,party:'on',ships:'on',q:'balanced',map:'neon',build:'on',mode:'slayer',bside:'troop'});assert.equal(prefs.q,'low');assert.equal(prefs.map,'frost');
 localStorage.setItem('pf-opt','{"diff":"broken","size":-9,"q":"low","map":"../bad","mode":null}');assert.equal(api.profile.options({...prefs,diff:'normal',size:6,map:'neon',mode:'slayer'}).mode,'slayer');
 localStorage.setItem('pf-lo','{"col":-1,"helm":999,"pri":null}');assert.deepEqual(plain(api.profile.loadout({col:0,helm:0,pri:0},{col:new Array(9),helm:new Array(3),pri:new Array(5)})),{col:0,helm:0,pri:0});
 localStorage.setItem('pf-story','null');assert.deepEqual(api.storyDone(),{});assert.equal(__errs.length,0);
 console.log('Pass: v31 actual update clock/pause, Rush victory and duplicate completion, all 16 end paths, m1/s1 defense victory +150 XP and wins, saved Chapter 1/Chapter 2 access across reload, failed/early defense rejection, locked/unlocked cycling, preview/draw, restart and invalid finish rejection.');
}
