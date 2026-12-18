'use strict';
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const garden=$('#garden'), lens=$('#lens'), switcher=$('#switch'), mobile=matchMedia('(max-width:760px)');
const arrangements=[
 {name:'First light',lens:[58,58],phone:[26,71],plants:[
 ['linen',58,29,25,-16,.66,2.8],['cream',97,22,18,27,.6,3],
 ['berry',90,35,33,8,.75,2.1],['cosmos',53.5,56,26,-30,.91,1.0],
 ['silene',102,48,29,20,.93,.4],['snow',61,68,23,-22,.93,0],
 ['alcina',70,51,43,-2,1,0],['stella',86,62,35,10,1,0],
 ['viola',70,80,25,-19,1,.4],['lemon',97,73,23,20,.92,1],
 ['berry',48,87,33,-16,.62,4],['cosmos',89,100,38,19,.55,4],
 ['linen',51,87,26,-34,.92,.6],['snow',67,105,41,-18,.5,7]
 ]},
 {name:'High summer',lens:[62,51],phone:[35,66],plants:[
 ['flare',93,33,24,17,.75,2],['cream',63,30,19,-21,.94,1],
 ['silene',84,41,40,17,1,0],['linen',99,43,25,31,1,.5],
 ['cosmos',56,51,23,-28,.8,1],['sol',68,55,33,-15,1,0],
 ['flute',91,64,27,14,.88,0],['snow',50,68,26,-29,.85,.7],
 ['stella',77,75,34,-17,.98,0],['rio',97,85,36,6,.89,.7],
 ['viola',58,85,33,-16,.98,1],['berry',72,106,42,16,.79,5]
 ]},
 {name:'Afterglow',lens:[85,50],phone:[69,65],plants:[
 ['linen',86,24,34,15,.87,1.2],['flare',58,47,29,-26,.75,1.8],
 ['satin',97,42,30,30,.87,.6],['berry',76,47,49,-2,1,0],
 ['lemon',48,67,23,-15,.74,1.2],['stella',60,61,35,-6,.92,0],
 ['viola',87,67,32,16,1,0],['snow',73,79,32,-22,1,0],
 ['cosmos',103,76,34,13,.83,1.6],['silene',55,100,46,-20,.86,4],
 ['cream',89,104,32,8,.8,4]
 ]}
];
let active=0,spot=[0,0],finger=null,loaded=0;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function move(x,y){
 const w=garden.clientWidth,h=garden.clientHeight,r=lens.offsetWidth/2;
 x=clamp(x,r+10,w-r-10);y=clamp(y,r+76,h-r-80);
 spot=[x,y];garden.style.setProperty('--lx',x+'px');garden.style.setProperty('--ly',y+'px');
}
function home(){
 const p=arrangements[active][mobile.matches?'phone':'lens'];
 move(garden.clientWidth*p[0]/100,garden.clientHeight*p[1]/100);
}
function arrange(idx){
 active=(idx+3)%3;const a=arrangements[active];
 let el=$('#arr'+active);
 if(!el){
   el=document.createElement('div');el.className='scene';el.id='arr'+active;
   for(const proxy of [false,true]){
     const view=document.createElement('div');view.className='gardenView'+(proxy?' geo':'');
     const group=document.createElement('div');group.className='cluster';
     for(const [id,x,y,size,rot,b,blur] of a.plants){
       const img=new Image(); img.alt='';img.draggable=false;
       img.src='media/art/'+id+(proxy?'-p':'')+'.webp';
       img.style.cssText='left:'+x+'%;top:'+y+'%;width:'+size+'%;--turn:'+rot+'deg;--br:'+(proxy?Math.pow(b,.7):b)+';--blur:'+blur+'px';
       group.append(img);
     }
     view.append(group);el.append(view);
   }
   $('#florals').append(el);
 }
 const id=++loaded;
 const show=()=>{
   if(id!==loaded)return;garden.classList.add('ready');
   $$('.scene').forEach(s=>s.classList.toggle('on',el===s));home();
   $('#plateName').innerHTML='<small>0'+(active+1)+' / 03</small>'+a.name;
 };
 Promise.allSettled($$('img',el).map(img=>img.decode())).then(show);
}
function swap(){
 const all=garden.classList.toggle('showAll');switcher.setAttribute('aria-pressed',all);
 $('span',switcher).textContent=all?'Return to flowers':'Show all proxies';
 $('#hint').textContent=all?'Shaded geometry':'Drag the lens across the garden';
 if(all){finger=null;garden.classList.remove("moving");if(lens===document.activeElement)switcher.focus({preventScroll:true})}
}
switcher.onclick=swap;$('#before').onclick=()=>arrange(active-1);$('#after').onclick=()=>arrange(active+1);
lens.onpointerdown=e=>{
 if(e.button!==0||finger)return;
 finger={x:e.clientX,y:e.clientY,origin:spot,id:e.pointerId,moved:false};
 lens.setPointerCapture(e.pointerId);garden.classList.add('moving');
};
lens.onpointermove=e=>{
 if(!finger||e.pointerId!==finger.id)return;
 const dx=e.clientX-finger.x,dy=e.clientY-finger.y;
 if(Math.hypot(dx,dy)>4)finger.moved=true;
 if(finger.moved)move(finger.origin[0]+dx,finger.origin[1]+dy);
};
lens.onpointerup=e=>{if(finger?.id===e.pointerId&&!finger.moved)swap()};
lens.onlostpointercapture=lens.onpointercancel=()=>{finger=null;garden.classList.remove('moving')};
lens.onclick=e=>{if(!e.detail)swap()};
lens.onkeydown=e=>{
 const [x,y]=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key]||[];
 if(x!=null){e.preventDefault();move(spot[0]+x*24,spot[1]+y*24)}
};
window.addEventListener('resize',home);arrange(0);
const pano=$('#panorama'),wipe=$('#sweep');
function split(n){
 wipe.value=n;pano.style.setProperty('--pos',n+'%');
 $('.wire b',pano).style.left=(n<4?'20px':n>96?'-20px':'0');
 wipe.setAttribute('aria-valuetext',n+' percent proxy');
}
wipe.oninput=()=>split(+wipe.value);
$$('[data-split]').forEach(b=>b.onclick=()=>split(+wipe.value===+b.dataset.split?32:+b.dataset.split));
$('#compare').onclick=()=>{
 const c=$('#compare'), box=$('#match');box.hidden=!box.hidden;c.setAttribute('aria-pressed',!box.hidden);
 c.innerHTML=(box.hidden?'Compare first and last views':'Close comparison')+icon(box.hidden?'r':'close');
 if(!box.hidden){pauseAll();box.scrollIntoView({block:'nearest'})}
};
const labels=['Grow, then turn','Turn, then grow','Rewind and reopen','Remove a petal, then grow'];
const branchPaths=['edit/A','edit/B','rewind/rose','edit/D'];
const paired=[];
branchPaths.forEach((p,i)=>{
 const fig=document.createElement('figure');
 for(const geom of [true,false]){
  const stem=p+(geom?'-proxy':'');
  fig.insertAdjacentHTML('beforeend','<div class="frame '+(geom?'p':'g')+'"><img loading="lazy" src="stills/'+stem.split('/')[1]+'.jpg" alt="'+(geom?'Proxy':'Generated result')+'"><canvas width="832" height="480"></canvas></div>');
  paired.push([stem,fig.lastChild.querySelector('canvas')]);
 }
 fig.insertAdjacentHTML('beforeend','<figcaption><em>'+'ABCD'[i]+'</em>'+labels[i]+'</figcaption>');
 $('#branches').append(fig);
});
$$('.tabs button').forEach(b=>b.onclick=()=>{
 $('#branches').dataset.view=b.dataset.view;
 $('#branchNote').textContent=({p:'Each proxy follows a different sequence of controls.',g:'All four paths begin with the same rose.',both:'Each path pairs a 3D proxy with the flower it controls.'})[b.dataset.view]+' These are precomputed sequences.';
 $$('.tabs button').forEach(t=>t.setAttribute('aria-pressed',t===b));
});
// Present only complete, synchronized sets of frames, even while scrubbing.
const players=[];
function pauseAll(){players.forEach(p=>p.pause())}
// A slow download is fine. Time out only when a load or seek stops progressing.
function waitForVideo(video,event,action){
 return new Promise((resolve,reject)=>{
  let guard;
  const reset=()=>{clearTimeout(guard);guard=setTimeout(()=>finish(Error('Stalled '+event)),25000)};
  const failed=()=>finish(video.error||Error('Video unavailable'));
  const done=()=>finish();
  function finish(err){
   clearTimeout(guard);
   video.removeEventListener(event,done);
   video.removeEventListener('error',failed);
   video.removeEventListener('progress',reset);
   if(err)reject(err);else resolve();
  }
  video.addEventListener(event,done);
  video.addEventListener('error',failed);
  video.addEventListener('progress',reset);
  reset();
  try{action?.()}catch(err){finish(err)}
 });
}
function stream(path,sheet){
 let v=null,cur=-1,offset=0;
 function release(){
  if(v){v.removeAttribute('src');v.load();v=null}
  cur=-1;
 }
 function buffered(t){
  if(!v)return false;
  const sec=(t-offset+.2)/16;
  for(let i=0;i<v.buffered.length;i++){
   if(v.buffered.start(i)<=sec&&sec<v.buffered.end(i))return true;
  }
  return false;
 }
 async function seek(t){
  if(t===cur)return;
  // The two panorama excerpts start at the same keyframe, local frame 62.
  // Keep a buffered full clip when playing straight through this boundary.
  const skip=path.startsWith('room/')&&t>=62&&
   (offset===62||!v||(Math.abs(t-cur)>1&&!buffered(t)))?62:0;
  if(!v||offset!==skip||v.error){
   release();offset=skip;
   v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
   await waitForVideo(v,'loadedmetadata',()=>{
    v.src='media/'+path+(offset?'-bloom':'')+'.mp4';v.load();
   });
  }
  if(cur!==-1||t!==offset){
   await waitForVideo(v,'seeked',()=>{v.currentTime=(t-offset+.2)/16});
  }
  if(v.readyState<2)await waitForVideo(v,'loadeddata');
  cur=t;
 }
 return {seek,release,draw(){sheet.getContext('2d').drawImage(v,0,0,sheet.width,sheet.height)}};
}
function transport(root,pairs,steps,offset,stage){
 let streams=null,busy=false,shown=64,target=64,playing=false,timer=null;
 const pad=n=>(n+offset+'').padStart(3,'0');
 root.innerHTML='<button class="start" aria-label="Play sequence">'+icon('tri')+'</button><div class="scrub"><input type="range" min="0" max="128" value="64" aria-label="Frame in sequence"><div class="marks"></div></div><output class="frameNo"></output>';
 const start=$('.start',root),bar=$('input',root),num=$('output',root);
 const marks=steps.map((label,i)=>{
   const button=document.createElement('button');button.textContent=label;
   if(i>0&&i<4)button.style.left=(i*25)+'%';
   button.onclick=()=>{pause();jump(i*32)};$('.marks',root).append(button);return button;
 });
 function reflect(t){
   bar.value=t;bar.setAttribute('aria-valuetext','Frame '+(t+offset));bar.style.setProperty('--at',t/128*100+'%');
   num.textContent=pad(t)+' / '+pad(128);marks.forEach((el,i)=>el.setAttribute('aria-current',i*32===t));
 }
 function pause(){
   clearTimeout(timer);playing=false;start.innerHTML=icon('tri');start.setAttribute('aria-label',shown===128?'Replay sequence':'Play sequence');
 }
 async function jump(t){
   target=t;reflect(t);if(busy)return;
   busy=true;root.setAttribute('aria-busy','true');
   try{
    streams??=pairs.map(pair=>stream(...pair));
    do{
     const f=target,then=performance.now();
     await Promise.all(streams.map(m=>m.seek(f)));
     if(f!==target)continue;
     streams.forEach(m=>m.draw());shown=f;
     if(playing){
       if(f===128)pause();
       else timer=setTimeout(()=>jump(f+1),Math.max(0,85-(performance.now()-then)));
     }
    }while(shown!==target);
   }catch(err){
    pause();streams?.forEach(m=>m.release());streams=null;target=shown;reflect(shown);console.warn('Playback unavailable',err);
    num.innerHTML='<a href="original.html">Open studies ↗</a>';
   }finally{busy=false;root.removeAttribute('aria-busy')}
 }
 bar.oninput=()=>{pause();jump(+bar.value)};
 start.onclick=()=>{
  if(playing){pause();return}
  pauseAll();playing=true;start.innerHTML=icon('stop');start.setAttribute('aria-label','Pause sequence');
  jump(shown===128||!streams&&shown===64?0:target);
 };
 players.push({pause});reflect(shown);
 new IntersectionObserver(([e])=>{if(!e.isIntersecting)pause()}).observe(stage);
}
transport($('#time'),[['room/plate',$('.still canvas')],['room/plate-proxy',$('.under canvas')]],['First visit','Far side','Full bloom','Front view','Revisit'],32,pano);
transport($('#branchTime'),paired,['Bud','Branch','Diverge','Rewind C','Final pose'],0,$('#branches'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll()});
const cinema=$('#cinema'),film=$('video',cinema),filmSource=film.getAttribute('src');
let resumeAt=0,autoMuted=false;
$('#screen').onclick=()=>{
 pauseAll();cinema.showModal();
 if(!film.hasAttribute('src')){
  film.src=filmSource;
  if(resumeAt)film.currentTime=resumeAt;
 }
 if(autoMuted){film.muted=false;autoMuted=false}
 film.play().catch(err=>{
  if(err.name==='NotAllowedError'&&location.hash==='#film'&&cinema.open){
   film.muted=true;autoMuted=true;film.play().catch(()=>{});
  }
 });
};
$('#dismiss').onclick=()=>cinema.close();
cinema.onclose=()=>{
 // Stop the large film transfer while the user explores the paired studies.
 resumeAt=film.ended?0:film.currentTime;
 film.pause();film.removeAttribute('src');film.load();
 if(location.hash==='#film')history.replaceState(history.state,'',location.pathname+location.search);
};
function openSharedStudy(){
 const hash=location.hash;
 if(hash==='#rose'||hash==='#lily'){
  location.replace('original.html'+hash);
  return;
 }
 if(hash==='#film'&&!cinema.open)$('#screen').click();
 else if(hash!=='#film'&&cinema.open)cinema.close();
}
window.addEventListener('hashchange',openSharedStudy);
openSharedStudy();

const motes=document.createElement('div');motes.className='motes';motes.ariaHidden='true';
for(let j=1;j<=22;j++){
 const dot=document.createElement('i');
 dot.style.cssText='left:'+(31+j*31%68)+'%;top:'+(14+j*13%74)+'%;animation-duration:'+(7+j*.47)+'s;animation-delay:-'+(j*7.6)+'s;filter:blur('+(j%4)*.55+'px)';
 motes.append(dot);
}
garden.insertBefore(motes,$('.lowlight'));
