/* Private v35 beta: local loading and offline readiness, no game-rule changes. */
window.PF35=(()=>{
 'use strict';
 const build='35.0.0-beta.3',cache='pf-v35-private-beta-3';
 let loaded=0,total=0,failures=new Set(),offline='Static play: keep this complete folder together. Offline pack requires the local server.',reloadNeeded=false;
 const text=(id,value)=>{const el=document.getElementById(id);if(el&&el.textContent!==value)el.textContent=value};
 function render(){
  const assets=failures.size?'Some original art failed to load ('+failures.size+'). Basic geometry remains playable. Reload from the local server to retry.':total&&loaded<total?'Loading original art '+loaded+'/'+total+'; deployment remains available.':total?'Original art loaded.':'Original art loads in the background; deployment remains available.';
  for(const id of ['pfAssetStatus','pfLoadAssets'])text(id,assets);
  text('pfOfflineStatus',offline);
 }
 const manager=THREE.DefaultLoadingManager;
 const progress=manager.onProgress,error=manager.onError,start=manager.onStart,done=manager.onLoad;
 manager.onStart=(url,n,max)=>{loaded=n;total=max;start?.(url,n,max);render()};
 manager.onProgress=(url,n,max)=>{loaded=n;total=max;progress?.(url,n,max);render()};
 manager.onError=url=>{failures.add(url);error?.(url);render()};
 manager.onLoad=()=>{done?.();render()};
 function receive(e){
  if(e.data?.type==='PF_OFFLINE_REPAIRING'){offline='Restoring incomplete offline art pack. Keep the local server running.';render();return}
  if(e.data?.type==='PF_OFFLINE_MISSING'){offline='Offline pack incomplete or evicted. Start the local server at this same address and reload to repair; device saves are retained.';render();return}
  if(e.data?.type!=='PF_OFFLINE_READY')return;
  reloadNeeded=e.data.cache!==cache;
  offline=reloadNeeded?'A different offline build is active. Save, return to menu, then reload for v35.':'Offline pack ready / v35 private beta. Reopen this same address after stopping the server.';
  render();
 }
 async function registerOffline(){
  if(!('serviceWorker' in navigator)||!['http:','https:'].includes(location.protocol)){render();return}
  if(location.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(location.hostname)){render();return}
  offline='Preparing the complete offline art pack. Keep the local server running until ready.';render();
  const sw=navigator.serviceWorker;
  sw.addEventListener('message',receive);
  const check=()=>sw.controller?.postMessage({type:'PF_OFFLINE_STATUS'});
  sw.addEventListener('controllerchange',check);
  check();
  try{
   const registration=await sw.register('sw.js');
   // ready resolves only for an active worker, after the full install succeeds.
   sw.ready.then(()=>{check();if(!sw.controller){offline='Offline pack installed. Reload this address once while the server is running.';render()}});
   check();
   const installing=registration.installing;
   installing?.addEventListener('statechange',()=>{if(installing.state==='redundant'){offline='Offline pack installation failed. Keep the server running and reload to retry.';render()}});
  }catch(e){if(sw.controller){check();return}offline='Offline pack unavailable. Keep the local server running; reload to retry installation.';render()}
 }
 function init(api){api.beta={build,get snapshot(){return {build,cache,loaded,total,failed:failures.size,offline,reloadNeeded}}};render()}
 return {init,registerOffline,render,get snapshot(){return {build,cache,loaded,total,failed:failures.size,offline,reloadNeeded}}};
})();
