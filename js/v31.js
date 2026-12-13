/* Planetfall v31. Local progression; one atomic profile record owns the round ledger. */
window.PF31=(()=>{
 'use strict';
 const KEY='pf-profile',BACKUP='pf-profile-backup',MAX=1000000000;
 const ranks=[['Recruit',0],['Scout',200],['Vanguard',500],['Sentinel',1000],['Pathfinder',1800]];
 const paints=[['Relay Mint',200],['Prism Violet',500],['Solar Ember',1000]];
 const fresh=()=>({version:1,revision:0,seq:0,settled:0,active:0,xp:0,rounds:0,wins:0});
 const int=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX;
 let profile=fresh(),run=null,notice='',result='',blocked=false;
 function decode(raw){
  try{
   const p=JSON.parse(raw);
   if(!p||Array.isArray(p)||p.version!==1)return null;
   if(!['revision','seq','settled','active','xp','rounds','wins'].every(k=>int(p[k])))return null;
   if(p.rounds>p.settled||p.wins>p.rounds||(p.active?(p.active!==p.seq||p.settled!==p.seq-1):(p.settled!==p.seq)))return null;
   if(p.xp%5||p.xp<100*p.rounds+50*p.wins||p.xp>150*p.rounds+50*p.wins)return null;
   return Object.fromEntries(['version','revision','seq','settled','active','xp','rounds','wins'].map(k=>[k,p[k]]));
  }catch(e){return null}
 }
 function read(){
  try{
   const a=localStorage.getItem(KEY),b=localStorage.getItem(BACKUP);
   // A future schema belongs to a newer game. Never overwrite either copy.
   for(const raw of [a,b]){try{if(JSON.parse(raw)?.version>1){blocked=true;notice='Newer profile version found. XP saving is unavailable in this build.';return null}}catch(e){}}
   const primary=decode(a),backup=decode(b);
   if(backup&&(!primary||backup.revision>primary.revision)){notice='Profile recovered from the local backup.';return backup}
   if(primary)return primary;
   if(a!==null||b!==null)notice='Malformed profile recovered. A new local profile is ready.';
   return fresh();
  }catch(e){notice='Local storage unavailable. XP cannot be saved.';return null}
 }
 function write(next){
  if(blocked)return false;
  next={...next,revision:next.revision+1};
  if(!decode(JSON.stringify(next))){notice='Profile limit reached. XP cannot be saved.';return false}
  try{localStorage.setItem(KEY,JSON.stringify(next))}catch(e){notice='Local storage unavailable. XP was not saved.';return false}
  profile=next;
  if(notice.startsWith('Local storage unavailable')||notice==='Profile saved; local backup unavailable.')notice='';
  try{localStorage.setItem(BACKUP,JSON.stringify(next))}catch(e){notice='Profile saved; local backup unavailable.'}
  return true;
 }
 const rank=(xp=profile.xp)=>{let i=ranks.length-1;while(i&&xp<ranks[i][1])i--;return i};
 const allowed=(k,i)=>k!=='col'||i<6||!!paints[i-6]&&profile.xp>=paints[i-6][1];
 function summary(){
  const i=rank(),next=ranks[i+1];
  return ranks[i][0]+' / '+profile.xp+' XP · '+(next?(next[1]-profile.xp)+' XP to '+next[0]:'Maximum rank')+' · '+profile.rounds+' rounds / '+profile.wins+' wins';
 }
 function render(){
  const $=id=>document.getElementById(id),i=rank(),next=ranks[i+1];
  for(const id of ['pfProfileStats','pfLoadProfile'])if($(id))$(id).textContent=summary();
  const bar=$('pfXP');if(bar){const span=next?next[1]-ranks[i][1]:1,value=next?profile.xp-ranks[i][1]:span;
   bar.setAttribute('aria-valuemax',span);bar.setAttribute('aria-valuenow',value);bar.setAttribute('aria-valuetext',summary());
   $('pfXPFill').style.width=(next?100*value/span:100)+'%';
  }
  const choices=paints.map(([name,xp])=>name+': '+(profile.xp>=xp?'unlocked':xp+' XP')).join(' · ');
  for(const id of ['pfUnlocks','pfLoadUnlocks'])if($(id))$(id).textContent=choices;
  if($('pfProfileNotice'))$('pfProfileNotice').textContent=notice;
  if($('pfRoundXP'))$('pfRoundXP').textContent=result;
 }
 function abandon(){
  const abandoned=run;run=null;
  const latest=read();
  if(latest){profile=latest;if(abandoned&&profile.active===abandoned.id)write({...profile,settled:profile.seq,active:0})}
  render();
 }
 function begin(mode){
  run=null;result='';const latest=read();
  if(latest){profile=latest;const next={...profile,seq:profile.seq+1,settled:profile.seq,active:profile.seq+1};
   if(write(next))run={id:profile.active,mode,elapsed:0};
  }
  render();
 }
 function tick(dt){if(run&&Number.isFinite(dt)&&dt>0)run.elapsed+=Math.min(dt,.05)}
 function complete({valid,win,kills,mode}){
  const ended=run;run=null;
  if(!ended){if(!result){result='No XP saved: no active round. '+notice;render()}return} // Includes repeat callbacks and respawns.
  const latest=read();
  if(!latest){result='No XP saved. '+notice;render();return}
  profile=latest;
  if(profile.active!==ended.id||profile.settled>=ended.id){result='No XP: this round is no longer active.';render();return}
  const eligible=valid&&mode===ended.mode&&ended.elapsed>=60-1e-6;
  const killXP=Math.min(10,Math.max(0,Math.floor(Number.isFinite(kills)?kills:0)))*5;
  const earned=eligible?100+(win?50:0)+killXP:0;
  const oldXP=profile.xp,oldRank=rank();
  if(!write({...profile,settled:ended.id,active:0,xp:profile.xp+earned,rounds:profile.rounds+(eligible?1:0),wins:profile.wins+(eligible&&win?1:0)})){
   result='No XP saved. '+notice;
  }else if(!eligible){result='No XP: finish an operation with at least 60 seconds of active play. Restart, quit and reload discard unfinished progress.'}
  else{
   result='+'+earned+' XP · Completion 100'+(win?' + Victory 50':'')+(killXP?' + Eliminations '+killXP:'')+' · '+summary();
   if(rank()>oldRank)result+=' · Promoted to '+ranks[rank()][0]+'!';
   const unlocked=paints.filter(([,xp])=>oldXP<xp&&profile.xp>=xp).map(([name])=>name);
   if(unlocked.length)result+=' · Unlocked: '+unlocked.join(', ')+'. Choose in loadout → Armor Color.';
  }
  render();
 }
 // Legacy data stays in its original keys. Only known fields are accepted.
 function options(defaults){
  const choices={diff:['easy','normal','hard'],size:[2,4,6,8],party:['on','off'],ships:['on','off'],q:['low','balanced','high'],map:['mesa','city','frost','jungle','acres','gorge','docks','neon','ironworks','outpost','relic','tidal','dropzone'],build:['on','off'],mode:['frontier','rush','slayer','infection','gungame','kc','fiesta','br','ball','m1','m2','m3','s1','s2','s3','s4','s5'],bside:['troop','hero']};
  try{const saved=JSON.parse(localStorage.getItem('pf-opt'));if(saved&&typeof saved==='object')for(const k of Object.keys(defaults))if(choices[k].includes(saved[k]))defaults[k]=saved[k]}catch(e){}
  return defaults;
 }
 function loadout(defaults,choices){
  try{const saved=JSON.parse(localStorage.getItem('pf-lo'));if(saved&&typeof saved==='object')for(const k of Object.keys(defaults))if(Number.isInteger(saved[k])&&saved[k]>=0&&saved[k]<choices[k].length&&allowed(k,saved[k]))defaults[k]=saved[k]}catch(e){}
  return defaults;
 }
 function marks(key){try{const p=JSON.parse(localStorage.getItem(key));return p&&typeof p==='object'&&!Array.isArray(p)?Object.fromEntries(Object.entries(p).filter(([k,v])=>/^(s[1-5]|m[1-3])$/.test(k)&&(v===1||v===true))):{}}catch(e){return {}}}
 const loaded=read();if(loaded){profile=loaded;if(profile.active)write({...profile,settled:profile.seq,active:0});else write(profile)}
 return {begin,tick,complete,abandon,render,allowed,options,loadout,marks,get profile(){return {...profile}},get round(){return run?{...run}:null},ranks:ranks.map(r=>[...r])};
})();
