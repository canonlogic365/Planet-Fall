/* Private local transport. No networking occurs until Create or Join is selected. */
window.PF32=(()=>{
 'use strict';
 let api,session='',id='',source=null,snap=null,generation=0,pending=false,sending=false,elapsed=0,seq=0,round=-1,notice='';
 const $=id=>document.getElementById(id);
 const supported=()=>location.protocol==='http:'&&location.hostname==='127.0.0.1'&&typeof fetch==='function'&&typeof EventSource==='function';
 function status(s){notice=s;if($('pfNetStatus'))$('pfNetStatus').textContent=s}
 function render(){
  if(!api)return;
  const joined=!!session;
  $('pfNetConnect').hidden=joined;$('pfNetLobby').hidden=!joined;$('pfNetBar').hidden=!joined;
  $('pfNetOpen').disabled=pending;$('pfNetJoin').disabled=pending;
  if(!snap){$('pfNetStatus').textContent=notice;return}
  const me=snap.players.find(p=>p.id===id),host=snap.host===id;
  const roster=snap.players.map(p=>p.name+' / '+(p.team==='m'?'Marines':'Aliens')+' / '+(p.ready?'ready':'waiting')).join(' · ');
  $('pfNetRoster').textContent=roster;
  $('pfNetCode').textContent=snap.code;
  $('pfNetReady').hidden=snap.phase!=='lobby';$('pfNetReady').textContent=me?.ready?'UNREADY':'READY';
  $('pfNetStart').hidden=snap.phase!=='lobby'||!host;
  $('pfNetStart').disabled=snap.players.length!==2||!snap.players.every(p=>p.ready);
  const text='LOCAL '+snap.code+' · '+snap.phase.toUpperCase()+' · '+(snap.phase==='play'?'Slayer / Prism Divide · '+snap.score.m+' : '+snap.score.a:roster);
  $('pfNetLive').textContent=text;
  $('pfNetStatus').textContent=notice||(snap.players.length<2?'Waiting for another local client.':'Both players ready, then host starts.');
 }
 async function post(action,data={},key=session){
  const response=await fetch('api/'+action,{method:'POST',headers:{'Content-Type':'application/json',...(key?{'X-PF-Session':key}:{})},body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(5000)});
  const result=await response.json();if(!response.ok){const error=new Error(result.error||'Local server unavailable.');error.status=response.status;throw error}return result;
 }
 function accept(s){
  if(!session||!s.players.some(p=>p.id===id))return;
  snap=s;
  if(s.round!==round){round=s.round;seq=0}
  api.netSnapshot(s,id);render();
 }
 async function connect(action){
  if(pending||session)return;
  if(!supported()){status('Local multiplayer needs node server.cjs and http://127.0.0.1:8787. Static offline operations remain available.');return}
  pending=true;status('Connecting to the local server…');render();const g=++generation;
  try{
   const data={name:$('pfNetName').value||'Marine'};if(action==='join')data.code=($('pfNetInput').value||'').trim().toUpperCase();
   const r=await post(action,data,'');
   if(g!==generation){post('leave',{},r.session).catch(()=>{});return}
   session=r.session;id=r.id;round=-1;notice='';elapsed=0;api.netEnter();accept(r.snapshot);
   source=new EventSource('api/events?session='+encodeURIComponent(session));
   source.onmessage=e=>{if(g!==generation)return;try{accept(JSON.parse(e.data))}catch{disconnect('Invalid local snapshot. Rejoin the room.')}};
   source.onerror=()=>{if(g===generation)disconnect('Local connection lost. Create or join again; the match does not reconnect automatically.')};
  }catch(e){if(g===generation)status(e.message)}finally{pending=false;render()}
 }
 function disconnect(message='Left the local room.'){
  const old=session;generation++;source?.close();source=null;session='';id='';snap=null;round=-1;sending=false;notice=message;
  if(old)post('leave',{},old).catch(()=>{});
  api?.netExit();render();
 }
 async function command(action,data={}){try{await post(action,data);notice='';render()}catch(e){status(e.message)}}
 function frame(dt){
  if(!session||!snap)return;
  elapsed+=dt;if(elapsed<.05||sending)return;
  if(snap.phase!=='play'&&elapsed<1)return;
  elapsed=0;const g=generation;
  const action=snap.phase==='play'?'input':'ping';
  const data=action==='input'?{round:snap.round,seq:seq++,...api.netInput()}:{};
  sending=true;post(action,data).catch(e=>{if(g===generation&&!(action==='input'&&e.status===409))disconnect(e.message)}).finally(()=>{if(g===generation)sending=false});
 }
 function init(game){
  api=game;api.multiplayer=window.PF32;
  $('pfNetOpen').onclick=()=>connect('create');$('pfNetJoin').onclick=()=>connect('join');
  $('pfNetReady').onclick=()=>command('ready',{ready:!snap?.players.find(p=>p.id===id)?.ready});
  $('pfNetStart').onclick=()=>command('start');
  $('pfNetLeave').onclick=()=>disconnect();$('pfNetLobbyLeave').onclick=()=>disconnect();
  status(supported()?'Private play on this computer only. Open this same address in a second tab or browser.':'Local multiplayer: start node server.cjs, then open http://127.0.0.1:8787.');render();
 }
 return {init,frame,disconnect,rematch:()=>command('rematch'),get active(){return !!session},get snapshot(){return snap?JSON.parse(JSON.stringify(snap)):null}};
})();
