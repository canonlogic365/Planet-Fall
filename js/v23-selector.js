/* Planetfall v23 selection UI; existing map and loadout actions are retained. */
window.PF23Selector=(()=>{
 let dialog,openButton,selectButton,deployButton,closeButton,cardList,cards=[],items=[],pos=0,issued='',navT=0,held='',swipe=null,ignoreClickUntil=0;
 const $=id=>document.getElementById(id);
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const descriptions={
  mesa:"Open desert and layered rock formations.",city:"Three urban lanes with cover and crossings.",frost:"Snowbound terrain and station structures.",jungle:"Overgrown paths and an ancient temple.",acres:"Farm buildings and open fields.",dropzone:"A wide island with varied terrain and distinct landmarks.",gorge:"Two bases face each other across a canyon.",docks:"Containers and cranes line an industrial dock.",neon:"Three rain-slick lanes, glowing storefronts and climbable rooftops.",ironworks:"A foundry with factory floors and catwalks.",outpost:"Snow, trenches and a communications tower.",relic:"An oasis and alien arches in the desert.",tidal:"An island stronghold with exposed approaches."
 };
 function selectIndex(next,focus=false){
  if(!items.length)return;
  pos=clamp(next,0,items.length-1);const item=items[pos];
  $('v23MapName').textContent=item.name;$('v23Terrain').textContent=descriptions[item.id]||item.describe;
  $('v23MapNumber').textContent=String(pos+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
  $('v23Hero').src=item.img;$('v23Hero').alt=item.name+' terrain preview';
  cards.forEach((b,i)=>{b.tabIndex=i===pos?0:-1;b.setAttribute('aria-pressed',String(i===pos));});
  if(focus){cards[pos].focus({preventScroll:true});cards[pos].scrollIntoView({block:'nearest',inline:'nearest'});}
 }
 function commit(launch){
  const item=items[pos];if(!item)return;
  item.original.click();issued=item.id;$('v23MapCurrent').textContent=item.name;close();
  if(launch)$('bPlay').click();
 }
 function show(){
  if(!dialog||dialog.open)return;
  const found=items.findIndex(x=>x.id===(issued||document.querySelector('#oMap button.on')?.dataset.v));
  dialog.showModal();selectIndex(Math.max(0,found),true);
 }
 function close(){if(!dialog?.open)return;dialog.close();openButton.focus({preventScroll:true});held='';}
 function step(dir){selectIndex(pos+dir,true);}
 function init(mapList,opt){
  const old=[...document.querySelectorAll('#oMap button[data-v]')];
  items=old.filter(b=>Object.hasOwn(mapList,b.dataset.v)).map(b=>({id:b.dataset.v,name:mapList[b.dataset.v].n,describe:mapList[b.dataset.v].d,original:b,img:'thumbs/'+b.dataset.v+'.jpg'}));
  if(items.length<1)return;
  dialog=$('v23Maps');openButton=$('v23Browse'); selectButton=$('v23Select');deployButton=$('v23Deploy');closeButton=$('v23Close');cardList=$('v23Cards');issued=opt.map;
  $('v23MapCurrent').textContent=items.find(x=>x.id===opt.map)?.name||items[0].name;
  cards=items.map((item,i)=>{
   const b=document.createElement('button');b.type='button';b.className='v23-card';b.dataset.map=item.id;b.tabIndex=-1;
   const img=document.createElement('img');img.src=item.img;img.alt='';img.loading='lazy';img.decoding='async'; b.append(img,document.createTextNode(item.name));
   b.addEventListener('click',()=>{if(performance.now()>=ignoreClickUntil)selectIndex(i,true);});cardList.append(b);return b;
  });
  openButton.hidden=false;document.getElementById('oMap').hidden=true;
  openButton.onclick=show;closeButton.onclick=close;selectButton.onclick=()=>commit(false);deployButton.onclick=()=>commit(true);
  $('v23Prev').onclick=()=>step(-1);$('v23Next').onclick=()=>step(1);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('keydown',e=>{
   if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End','Escape'].includes(e.key)&&!(e.key==='Enter'&&cards.includes(document.activeElement)))return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='Escape')close();else if(e.key==='Enter')commit(false);else if(e.key==='Home')selectIndex(0,true);else if(e.key==='End')selectIndex(items.length-1,true);else step(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1);
  });
  const hero=$('v23Hero');
  hero.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){swipe={x:e.clientX,y:e.clientY,id:e.pointerId};try{hero.setPointerCapture?.(e.pointerId);}catch{}}});
  hero.addEventListener('pointercancel',()=>{swipe=null;});
  hero.addEventListener('pointerup',e=>{if(!swipe||swipe.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.3){ignoreClickUntil=performance.now()+375;step(dx<0?1:-1);}});
  selectIndex(Math.max(0,items.findIndex(x=>x.id===opt.map)));
 }
 function pad(state,gp,pr,b,now){
  if(!dialog)return false;
  if(!dialog.open){if(state==='menu'&&pr(3)){show();return true;}return false;}
  if(pr(1)){close();return true;}
  if(pr(0)){commit(false);return true;}
  if(pr(9)){commit(true);return true;}
  const x=gp.axes[0]||0,y=gp.axes[1]||0;
  const dir=b(12)||b(14)?'-':b(13)||b(15)?'+':Math.max(Math.abs(x),Math.abs(y))>.65?((Math.abs(x)>Math.abs(y)?x:y)<0?'-':'+'):'';
  if(dir&&(dir!==held||now>=navT)){step(dir==='+'?1:-1);navT=now+(dir===held?165:360);}
  held=dir;return true;
 }
 function disconnect(){held='';navT=0;}
 return {init,pad,disconnect};
})();
