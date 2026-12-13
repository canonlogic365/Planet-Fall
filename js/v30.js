/* UI only. Rules, save keys, assets and input mappings remain owned by the game. */
window.PF30=(()=>{
 const $=id=>document.getElementById(id);
 let api,signature='',vitals='',held='',navAt=0;
 const hints={slayer:'Stay with your squad. Reach the team kill target.',infection:'Marines: survive. Infected: convert the survivors.',gungame:'Each kill advances your weapon. Finish all 12.',kc:'Collect enemy tags to score. Recover friendly tags to deny.',fiesta:'New weapons each spawn. Reach the team kill target.'};
 function sync(){
  if(!api)return;
  const mode=api.opt.mode,def=api.modes[mode]||api.modes.slayer;
  const map=mode==='frontier'?'dropzone':mode==='rush'?'prism':mode==='ball'?'court':api.missions[mode]?.map||api.opt.map;
  const sig=[JSON.stringify(api.opt),map,api.state,api.loadOpen,api.P?.team].join('|');
  document.body.dataset.screen=api.loadOpen?'load':api.state;
  document.body.classList.toggle('pf-dialogue',api.state==='play'&&$('sub')._t>0);
  document.body.classList.toggle('pf-dropping',api.state==='play'&&!api.loadOpen&&api.MODE==='br'&&!!api.P?.alive&&!!api.P.drop);
  if(api.P){
   const sh=Math.max(0,Math.ceil(api.P.sh)),hp=Math.max(0,Math.ceil(api.P.hp)),value=sh+' / '+hp;
   if(value!==vitals){vitals=value;$('pfShield').textContent='SH '+sh+' / HP '+hp;
    $('shB').setAttribute('aria-valuenow',sh);$('shB').setAttribute('aria-valuemax',api.P.maxSh||0);
    $('hpB').setAttribute('aria-valuenow',hp);
   }
  }
  if(sig===signature)return;signature=sig;
  document.body.classList.toggle('rushSelected',mode==='rush');
  document.body.classList.toggle('frontierSelected',mode==='frontier');
  document.querySelectorAll('#oMode button,#oMis button,#oStory button').forEach(b=>b.classList.toggle('on',b.dataset.v===mode));
  $('pfArt').dataset.field=map;
  const img=$('pfMapArt');img.hidden=map==='prism'||map==='court';
  if(!img.hidden){img.src='thumbs/'+map+'.jpg';img.alt=api.MAPS[map].n+' terrain preview'}
  $('pfField').textContent=api.MAPS[map]?.n||(map==='prism'?'Prism Divide':'Smashball Arena');
  $('pfMode').textContent=def.n;$('pfBrief').textContent=def.d;
  $('pfRoster').textContent=mode==='frontier'?'Solo expedition':api.opt.size+' v '+api.opt.size;
  $('pfOpposition').textContent=mode==='frontier'?'Seven survey signals':'Marines vs Aliens';
  $('pfSkill').textContent=mode==='frontier'?'No combat required':api.opt.diff==='hard'?'Legendary':api.opt.diff==='easy'?'Easy':'Normal';
  $('pfMapRule').textContent=mode==='frontier'?'Open expedition / no timer or storm':mode==='rush'?'Three protected lanes':mode==='ball'||api.missions[mode]?'Mode-specific battlefield':'Selected battlefield';
  $('bPlay').textContent='PREPARE / '+def.n.toUpperCase();
  $('pfLoadSummary').textContent=def.n+' / '+$('pfField').textContent+' / '+$('pfRoster').textContent;
  $('arenaSetting').hidden=mode==='frontier'||mode==='rush'||mode==='ball'||!!api.missions[mode];
  $('pfSide').hidden=mode!=='ball';
  document.querySelectorAll('#ovStart .seg button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('on'))));
  $('pfObjective').hidden=!hints[api.MODE];
  $('pfObjective').textContent=api.MODE==='infection'&&api.P?.team==='a'?'You are infected. Hunt the remaining marines.':hints[api.MODE]||'';
 }
 function visible(el){return !el.disabled&&!el.closest('[hidden]')&&el.getClientRects().length>0}
 function confirming(){return !$('frontierResetConfirm').hidden}
 function controls(){
  const root=confirming()?$('frontierResetConfirm'):api.loadOpen?$('ovLoad'):api.state==='menu'?$('ovStart'):api.state==='paused'?$('ovPause'):api.state==='end'?$('ovEnd'):null;
  return root?[...root.querySelectorAll('button,input,summary')].filter(visible):[];
 }
 function move(dir){const list=controls();if(!list.length)return;const i=list.indexOf(document.activeElement);const target=list[(i+dir+list.length)%list.length];target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',inline:'nearest'})}
 function tab(e){const list=controls();if(!list.length)return;const i=list.indexOf(document.activeElement);if(i<0||!e.shiftKey&&i===list.length-1||e.shiftKey&&i===0){e.preventDefault();list[e.shiftKey?list.length-1:0].focus({preventScroll:true})}}
 function activate(){const active=document.activeElement;if(controls().includes(active)){if(active.tagName==='SUMMARY')active.parentElement.open=!active.parentElement.open;else active.click()}else $(api.state==='paused'?'bResume':api.state==='end'?'bAgain':'bPlay').click()}
 function pad(state,gp,pr,b,now){
  if(!api||api.loadOpen||!['menu','paused','end'].includes(state)||$('v23Maps').open)return false;
  const modal=confirming();
  if(modal){
   if(pr(1)){$('frontierResetNo').click();return true}
   if(pr(9))return true;
  }
  if(!modal&&state==='menu'&&pr(2)){$('rushPick').click();sync();return true}
  if(!modal&&state==='menu'&&pr(3)&&!$('arenaSetting').hidden){$('v23Browse').click();return true}
  if(pr(1)){if(state==='paused'||state==='end')api.toMenu();else $('bPlay').focus();return true}
  if(pr(9)){$(state==='paused'?'bResume':state==='end'?'bAgain':'bPlay').click();return true}
  if(pr(0)){activate();return true}
  const x=gp.axes[0]||0,y=gp.axes[1]||0;
  const dir=b(12)||b(14)?'-':b(13)||b(15)?'+':Math.max(Math.abs(x),Math.abs(y))>.65?((Math.abs(x)>Math.abs(y)?x:y)<0?'-':'+'):'';
  if(dir&&(dir!==held||now>=navAt)){
   const active=document.activeElement;
   if(active?.tagName==='INPUT'&&active.type==='range'&&(b(14)||b(15)||Math.abs(x)>.65)){
    active.value=Math.max(+active.min,Math.min(+active.max,+active.value+(dir==='+'?1:-1)));active.dispatchEvent(new Event('input',{bubbles:true}));
   }else move(dir==='+'?1:-1);
   navAt=now+(dir===held?170:370);
  }
  held=dir;return true;
 }
 function init(game){
  api=game;
  $('ovStart').addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(b?.closest('.pf-modes'))$('pfNotice').textContent=b.classList.contains('lock')?'Complete Chapter '+(+b.dataset.v.slice(1)-1)+' to unlock this operation.':'';
   sync();
  });$('ovStart').addEventListener('input',sync);
  addEventListener('keydown',e=>{
   if(e.defaultPrevented||api.loadOpen||$('v23Maps').open||!['menu','paused','end'].includes(api.state))return;
   if(confirming()&&e.code==='Escape'){e.preventDefault();$('frontierResetNo').click()}
   else if(e.code==='Tab'){tab(e)}
   else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&document.activeElement?.tagName!=='INPUT'){
    e.preventDefault();move(e.code==='ArrowUp'||e.code==='ArrowLeft'?-1:1);
   }else if(e.code==='Escape'&&!e.repeat&&api.state==='paused'){e.preventDefault();api.resume()}
   else if(e.code==='Enter'&&!controls().includes(document.activeElement)){e.preventDefault();activate()}
  });
  sync();$('bPlay').focus({preventScroll:true});
 }
 return {init,sync,pad,tab,disconnect(){held='';navAt=0}};
})();
