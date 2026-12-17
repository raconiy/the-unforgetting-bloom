'use strict';
const labels={lily:'Lily',tea:'Apricot rose',blush:'Blush rose',peony:'Peony',dahlia:'Dahlia',sun:'Hibiscus',crocus:'Crocus',rose:'Rose',all:'All four'};
const variants=['rose','lily','dahlia','crocus'];
const options={room:[],memory:['rose','dahlia','crocus'],
 visit:['lily','tea','dahlia','sun','crocus','peony','blush'],
 orbit:['lily','crocus','dahlia','rose'],
 edit:['rose','dahlia'],paths:[],life:['all',...variants]
};
const titles={memory:'Recovering the folds of a petal',room:'A garden in motion',visit:'Out of sight, into bloom',orbit:'Around a bloom',edit:'Remove a petal',paths:'One flower, many futures',life:'From bud to wilt'};
const waypoints={room:[[0,'First visit'],[32,'Far side'],[64,'Full bloom'],[96,'Front'],[128,'Revisit']],
 visit:[[0,'Start'],[32,'First visit'],[64,'Far side'],[96,'Full bloom'],[128,'Front'],[160,'Revisit']],
 rewind:[[0,'Start'],[32,'First visit'],[64,'Open'],[96,'Revisit'],[128,'Reopen']],
 orbit:[[0,'0°'],[24,'90°'],[48,'180°'],[72,'270°'],[96,'360°']],
 edit:[[32,'Select'],[48,'Open'],[64,'Bloom'],[96,'Turn'],[128,'Side view']],
 paths:[[0,'Start'],[32,'Branch'],[64,'Diverge'],[96,'Rewind C'],[128,'Meet again']],
 life:[[0,'Bud'],[32,'Unfold'],[64,'Bloom'],[96,'Fade'],[128,'Wilt'],[160,'End']]
};
const state={scene:'garden',id:'',t:0,play:false,rate:1,view:'pair',phase:'orbit',petal:96,cut:false,zoom:false,stop:0,overlay:true};
let panes=[],low=0,high=160,stamp=0,version=0,playingID=0,drag=null;
const streams=new Map();
const sec=f=>(f+.22)/16;
const code=(i)=>String(i).padStart(3,'0');
// The panorama opens at frame 64. Frame 62 is the preceding shared keyframe.
// Both -bloom files are stream copies of the original 62–128 frames.
function sourceAt(path,f){
 const offset=path.startsWith('room/')&&f>=62?62:0;
 return {m:movie(path+(offset?'-bloom':'')),frame:f-offset};
}
function movie(path){
 let m=streams.get(path);
 if(m){streams.delete(path);streams.set(path,m);return m}
 const v=document.createElement('video');v.preload='auto';v.muted=true;v.playsInline=true;
 const ready=new Promise((res,rej)=>{
   v.onloadeddata=()=>{if(path.startsWith('room/')?(v.videoWidth!==1920||v.videoHeight!==856):(v.videoWidth!==832||v.videoHeight!==480))rej(new Error('Video size '+path));else res()};
   v.onerror=()=>rej(new Error('Cannot read '+path));
 });
 v.src='media/'+path+'.mp4';v.load();
 m={v,path,ready,frame:0,chain:Promise.resolve()};
 streams.set(path,m);return m;
}
function evict(){
 while(streams.size>10){
  let key=streams.keys().next().value,m=streams.get(key);streams.delete(key);
  m.chain.finally(()=>{m.v.removeAttribute('src');m.v.load()}).catch(()=>{});
 }
}
function at(m,f,serial){
 const act=async()=>{
   if(serial!==stamp)return;
   await m.ready;
   if(serial!==stamp||m.frame===f)return;
   let v=m.v;
   await new Promise((res,rej)=>{
     // Slow range requests may take several seconds. Only time out a stalled transfer.
     let timeout;
     const reset=()=>{clearTimeout(timeout);timeout=setTimeout(finish,30000)};
     const finish=e=>{
       clearTimeout(timeout);
       v.removeEventListener('seeked',finish);
       v.removeEventListener('error',finish);
       v.removeEventListener('progress',reset);
       if(e?.type==='seeked'&&v.readyState>=2)res();
       else rej(new Error('Seek failed '+m.path+' @ '+f));
     };
     v.addEventListener('seeked',finish);
     v.addEventListener('error',finish);
     v.addEventListener('progress',reset);
     reset();m.frame=null;v.currentTime=sec(f);
   });
   m.frame=f;
 };
 return m.chain=m.chain.catch(()=>{}).then(act);
}
function pause(){
  state.play=false;playingID++;$('#go').innerHTML=svg('play');$('#go').setAttribute('aria-label','Play');
}
function currentMode(){return state.scene==='orbit'?state.phase:state.scene}
function openScene(scene,id,opts={}){
 pause();stamp++;version++;
 if(scene==='garden'){
   $('#garden').hidden=false;$('#study').hidden=true;
   state.scene='garden';panes=[];$('#panels').replaceChildren();material(false);
 }else{
  Object.assign(state,{scene,id:id||options[scene][0]||'rose',t:({room:64,visit:32,orbit:0,edit:32,paths:32,life:64})[scene],
   view:'pair',phase:'orbit',petal:id==='dahlia'?11:96,cut:false,zoom:false,overlay:true,stop:0},opts);
  $('#garden').hidden=true;$('#study').hidden=false;
  $('#study').dataset.scene=scene;
  $('#title').textContent=currentMode()==='rewind'?'Open, rewind, reopen':titles[scene];
  $('#numeral').textContent=scene==='room'?'00':'0'+Object.keys(scenes).indexOf(scene);
  $('#chooser').innerHTML=options[scene].map(k=>`<button data-id="${k}" aria-pressed="${state.id===k}">${labels[k]}</button>`).join('');
  $('#chooser').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    let key=b.dataset.id;if(key===state.id)return;
    let same=scene==='edit'?{}:{t:state.t,phase:state.phase,view:state.view==='proxy'&&key!=='all'?'pair':state.view};
    if(scene==='life'&&key==='all')same.view='pair';
    openScene(scene,key,same);
  });
 }
 $$('[data-scene]').forEach(b=>b.setAttribute('aria-current',b.dataset.scene===(scene==='room'?'garden':scene)));
 if(scene==='memory')return microscope();
 if(scene!=='garden')return rebuild();
}
function structure(){
 const {scene,id,t,view,cut,petal,phase}=state;
 let base=currentMode()+'/'+id;
 let pair=(url,a='3D proxy',b='Generated flower')=>[[url+'-proxy',a],[url,b]];
 if(scene==='room')return [['room/plate-proxy','3D proxies'],['room/plate','Generated flowers']];
 if(scene==='paths'){
   let urls=['edit/A','edit/B','rewind/rose','edit/D'],text=['Grow, then turn','Turn, then grow','Rewind and reopen','Remove, then grow'];
   return urls.map((u,i)=>[u+(view==='proxy'?'-proxy':''),text[i],null,'ABCD'[i]]);
 }
 if(scene==='life'&&id==='all')return variants.map((k,i)=>['life/'+k+(view==='proxy'?'-proxy':''),['Apricot rose','Speckled lily','Dahlia','Crocus'][i]]);
 if(scene==='edit'){
   const a='edit/'+(id==='rose'?'A':'DA'),d='edit/'+(id==='rose'?'D'+(petal===97?'':petal):'DD');
   if(view==='both')return [[a,'Intact'],[d,'Petal removed']];
   if(view==='quad')return [[a+'-proxy','Intact proxy'],[a,'Intact'],[d+'-proxy','Edited proxy'],[d,'Petal removed']];
   return pair(cut?d:a,cut?'Edited proxy':'Select on proxy',cut?'Petal removed':'Intact');
 }
 if(view==='compare'){
   let [first,ret]=scene==='visit'?[32,160]:phase==='orbit'?[0,96]:[32,96];
   return [[base,'First visit',first],[base,'Return',ret]];
 }
 return pair(base);
}
function makePanel([path,label,f,letter],i){
 const panel=document.createElement('div');
 panel.className='panel';
 panel.innerHTML=`<div class="frame"><canvas width="832" height="480" aria-label="${label}"></canvas><svg class="mask" viewBox="0 0 832 480" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="plate">${letter?'<b>'+letter+'</b>':''}<span>${label}</span>${f!=null?'<em>F '+code(f)+'</em>':''}</div>`;
 let sheet=panel.querySelector('canvas');
 if(state.scene==='room'){sheet.width=1920;sheet.height=856}
 let item={panel,sheet,ct:sheet.getContext('2d',{alpha:false}),mask:panel.querySelector('.mask'),m:null,path,f,label};
 if(state.scene==='life'&&state.id==='all'){
   let link=document.createElement('button');link.innerHTML=svg('zoom');link.className='expandone icon';link.setAttribute('aria-label','Open '+label);link.onclick=()=>openScene('life',variants[i],{t:state.t});panel.appendChild(link);
 }
 return item;
}
async function rebuild(){
 pause();version++;const token=version;
 const marks=waypoints[currentMode()];
 low=marks[0][0];high=marks[marks.length-1][0];
 state.t=Math.max(low,Math.min(high,state.t));
 const compare=state.view==='compare';
 if(compare)state.t=currentMode()==='visit'?160:96;
 const panels=$('#panels');panels.classList.remove('loaded','micro');
 panels.classList.toggle('orbit',currentMode()==='orbit'&&!compare);
 $('#notice').hidden=true;
 panes=structure().map(makePanel);
 panels.classList.toggle('quad',panes.length===4);
 panels.replaceChildren(...panes.map(p=>p.panel));
 if(state.scene==='room')attachDivider(panels);
 applyZoom();
 let seek=$('#seek');seek.min=low;seek.max=high;
 $('#ticks').innerHTML=marks.map(([t,s],i)=>`<button style="left:${100*(t-low)/(high-low)}%" data-frame="${t}">${s}</button>`).join('');
 $$('#ticks button').forEach(b=>b.onclick=()=>jump(+b.dataset.frame));
 $('#dashes').innerHTML=marks.map(([t])=>`<i style="left:${100*(t-low)/(high-low)}%"></i>`).join('');
 setButtons();
 await draw(state.t);
 if(token===version)evict();
}
function applyZoom(){
 $('#panels').classList.toggle('magnify',state.zoom);
 $('#panels').style.setProperty('--origin',state.scene==='edit'?({95:'61% 22%',96:'34% 45%',97:'63% 58%',11:'50% 31%'}[state.petal]):state.id==='lily'?'50% 39%':'50% 43%');
}
const actButton=(id,text,on=false,cls='',icon='')=>`<button data-act="${id}" aria-pressed="${on}" class="${cls}">${icon?svg(icon):''}${text}</button>`;
function setButtons(){
 let {scene,id,view,cut,phase,zoom,overlay}=state,compare=view==='compare';
 let items=[];
 if(scene==='room'){items.push(actButton('desk','3D proxies'),actButton('split','Split'),actButton('render','Flowers'),actButton('flower','Explore one','', 'solid','arrow'));}
 if(scene==='edit'){
   if(cut){
     items.push(actButton('restore','Restore',false,'','undo'),actButton('quad','All four',view==='quad'),actButton('both',view==='both'?'Show proxy':'Compare',view==='both','', 'compare'));
   }else{
     if(id==='rose')items.push(actButton('select','Next petal',false));
     items.push(actButton('remove','Remove petal',false,'solid'));
   }
 }else if(scene==='paths'||(scene==='life'&&id==='all')){
   items.push(actButton('proxy','3D proxies',view==='proxy','','cube'));
 }else if(scene==='visit'||scene==='orbit'){
   if(scene==='orbit')items.push(actButton('phase',phase==='orbit'?'Open & rewind':'360° orbit',false));
   items.push(actButton('compare',compare?'Back to motion':'Compare visits',compare,'','compare'));
 }
 if(panes.length===2&&scene!=='room')items.push(actButton('zoom',zoom?'Fit':'Detail',zoom,'','zoom'));
 $('#switches').innerHTML=items.join('');
 $$('#switches button').forEach(b=>b.onclick=()=>use(b.dataset.act));
}
async function choosePetal(p){
 pause();state.t=32;state.cut=false;state.petal=p;state.view='pair';state.zoom=false;
 await rebuild();
}
async function cutPetal(){
 if(state.cut)return;
 state.cut=true;state.view='both';state.t=32;state.zoom=false;
 let v=version+1;await rebuild();if(v===version)play(64);
}
async function use(action){
 if(action==='flower')return openScene('visit','lily');
 if(['desk','split','render'].includes(action))return divider({desk:100,split:50,render:0}[action]);
 if(action==='zoom'){state.zoom=!state.zoom;applyZoom();setButtons();return}
 if(action==='select')return choosePetal({95:97,97:96,96:95}[state.petal]);
 if(action==='restore')return choosePetal(state.petal);
 if(action==='remove')return cutPetal();
 if(action==='phase'){
   let toRewind=state.phase==='orbit';
   state.phase=toRewind?'rewind':'orbit';state.view='pair';state.t=toRewind?32:0;
   $('#title').textContent=toRewind?'Open, rewind, reopen':titles.orbit;
 }else if(action==='compare'){
   state.view=state.view==='compare'?'pair':'compare';
   if(state.view==='pair')state.t=currentMode()==='orbit'?0:32;
 }else state.view=state.view===action?'pair':action;
 state.zoom=false;
 await rebuild();
}
function overlay(i,t){
 let layer=panes[i].mask;
 if(state.scene!=='edit'||state.view!=='pair'||i!==0)return;
 let choices=state.id==='rose'?[95,96,97]:[11];
 let active=!state.cut&&t===32&&!state.play;
 layer.innerHTML=(active?choices:[state.petal]).map(p=>{
   let dot=PETALS[p][t];if(!dot||!dot.area||!dot.center)return '';
   let [cx,cy]=dot.center,chosen=state.petal===p;
   return `<g class="${chosen?'selected':''} ${active?'actionable':''} ${state.cut?'removed':''}" data-petal="${p}"${active?' role="button" tabindex="0" aria-label="Select petal '+p+'"':''}>
      <path d="${dot.paths.map(a=>'M'+a.join('L')+'Z').join(' ')}"/>${active?`<g transform="translate(${cx} ${cy})"><circle r="18"/><path d="${chosen?'M-8 0l5 5 11-11':'M-8 0h16M0-8V8'}"/></g>`:''}</g>`;
 }).join('');
 if(active)layer.querySelectorAll('.actionable').forEach(g=>{
   g.onclick=()=>{const n=+g.dataset.petal;if(n===state.petal)cutPetal();else choosePetal(n)};
   g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.stopPropagation();e.preventDefault();g.onclick()}};
 });
}
function message(t){
 let {scene,id,view,cut,petal,phase}=state;
 if(scene==='room')return 'Drag the divider to compare individually rendered flowers with their 3D proxies.';
 if(view==='compare')return 'Same proxy and viewpoint. Compare the petal edges and markings.';
 if(scene==='edit'){
   if(!cut)return t===32?(id==='rose'?'Choose an outlined petal on the proxy, then remove it.':'The top petal is selected. Remove it to reveal the petals behind it.'):'Remove the selected petal to branch from frame 32.';
   return t<=32?'Both branches share the same first 33 frames.':t<=64?'One petal is missing. The surrounding petals continue to open.':'Follow the gap as the flower turns through 90°.';
 }
 if(scene==='paths')return t<33?'Four histories begin with the same rose.':t===128?'A, B and C reach the same pose. D follows A with one outer petal removed.':'A and B reverse the order of growth and rotation. C revisits an earlier state. D loses one petal.';
 if(scene==='life')return id==='all'?'Four directed life cycles. Select a flower to see its proxy.':'Geometry and pigmentation change together as the flower ages.';
 if(scene==='orbit'&&phase==='orbit')return 'Drag across the flower to turn it through 360° at full bloom.';
 if(scene==='orbit')return t<=64?'Open the flower, rewind to the first visit, then reopen.':t<=96?'Return to the same geometry and viewpoint as frame 32.':'Reopen the same flower from a new angle.';
 return t<=32?'Remember this view. The flower will open on the far side.':t<=64?'The camera moves around the half-open flower.':t<=96?'The flower continues to grow while the front is hidden.':t<=128?'The viewpoint returns. The flower has grown.':t<160?'Rewind growth to restore the earlier shape.':'The proxy matches frame 32. Compare the two visits.';
}
function status(t){
 const pct=(t-low)/(high-low);
 $('#seek').value=t;$('.scrub').style.setProperty('--done',pct*100+'%');
 $('#counter').innerHTML=`<span>${code(t)}</span> / ${code(high)}`;
 $$('#ticks button').forEach(b=>b.classList.toggle('now',t===+b.dataset.frame));
 const caption=message(t);
 if($('#message').textContent!==caption)$('#message').textContent=caption;
 let first=panes[0],data=TRAJ[first.path.replace('-proxy','')];
 let b=$('#panels .telemetry');
 if(state.view!=='compare'&&state.scene!=='life'&&state.scene!=='paths'&&state.scene!=='room'&&state.view!=='quad'){
   if(!b){b=document.createElement('span');b.className='telemetry';first.panel.appendChild(b)}
   let yaw=(data[t][1]-data[0][1]+360)%360;
   if((currentMode()==='orbit'&&t===96)||(state.scene==='visit'&&t>=128))yaw=360;
   b.textContent=state.scene==='edit'?'Petal '+state.petal+'   /   '+Math.round(yaw)+'°':Math.round(data[t][0]*100)+'% growth     ·     '+Math.round(yaw)+'°';
 }
}
async function draw(t){
 const serial=++stamp;
 t=Math.min(high,Math.max(low,Math.round(t)));
 state.t=t;
 if(state.scene==='garden'||state.scene==='memory')return;
 let list=panes;
 status(t);
 try{
  await Promise.all(list.map(async pane=>{
    let frame=pane.f??t;
    if(pane.fixedPainted)return;
    const source=sourceAt(pane.path,frame);
    pane.m=source.m;
    await at(pane.m,source.frame,serial);
    if(serial!==stamp)return;
    if(pane.f!=null){
      pane.ct.drawImage(pane.m.v,0,0);pane.fixedPainted=true;
    }
  }));
  if(serial!==stamp)return;
  list.forEach((p,i)=>{
    if(p.f==null)p.ct.drawImage(p.m.v,0,0);
    overlay(i,t);
  });
  $('#notice').hidden=true;
  $('#panels').classList.add('loaded');
  $('#panels').dataset.drawn=t;
 }catch(e){
  if(serial===stamp){pause();$('#notice').hidden=false;$('#notice').textContent='Media unavailable. Open the complete folder in Chrome or Safari.';console.error(e)}
 }
}
async function jump(t){
 pause();if(state.view==='compare'){state.view='pair';state.t=t;return rebuild()}
 return draw(t)
}
async function play(until=high){
 if(state.play){pause();return}
 if(state.scene==='garden'||state.scene==='memory')return;
 if(state.view==='compare'){state.view='pair';state.t=low;await rebuild()}
 if(state.t>=until)await draw(low);
 state.play=true;const seq=++playingID;
 $('#go').innerHTML=svg('pause');$('#go').setAttribute('aria-label','Pause');
 if(state.scene==='edit')overlay(0,state.t);
 let start=performance.now();
 const advance=async now=>{
   if(seq!==playingID||!state.play)return;
   let delta=now-start,ms=1000/16/state.rate;
   if(delta>=ms-.25){
      start=Math.max(start+ms,now-ms);
      await draw(state.t+1);
      if(seq!==playingID||!state.play)return;
      if(state.t>=until){pause();return}
   }
   requestAnimationFrame(advance)
 };
 requestAnimationFrame(advance);
}
$('#go').onclick=()=>play();
$('#reset').onclick=()=>jump(low);
$('#seek').oninput=e=>jump(+e.target.value);
$('#speed').onclick=()=>{
 let rates=[.5,1,1.5,2];state.rate=rates[(rates.indexOf(state.rate)+1)%rates.length];$('#speed').textContent=state.rate+'×';
};
$('#panels').onpointerdown=e=>{
 if(currentMode()!=='orbit'||state.view==='compare')return;
 let frame=e.target.closest('.panel');if(!frame)return;
 pause();drag={x:e.clientX,base:state.t,width:frame.offsetWidth*.8};
 $('#panels').setPointerCapture(e.pointerId);
};
$('#panels').onpointermove=e=>{
 if(!drag)return;
 let t=drag.base+Math.round(96*(e.clientX-drag.x)/drag.width);
 draw(t>96||t<0?(t%96+96)%96:t);
};
$('#panels').onlostpointercapture=()=>drag=null;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('keydown',e=>{
 if($('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){openScene('garden');return}
 if(e.key.toLowerCase()==='f'){fullscreen();return}
 if(state.scene==='garden'||state.scene==='memory')return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();jump(state.t+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?8:1));
 }else if(e.code==='Space'){e.preventDefault();play()}
});
function divider(x){
 x=Math.min(100,Math.max(0,x));$('#panels').style.setProperty('--split',x+'%');
 const input=$('#wipe');if(input)input.value=x;
 const wrap=$('#panels .divider');if(wrap)wrap.style.opacity=x<=0||x>=100?0:1;
}
function attachDivider(panels){
 const range=document.createElement('input');
 range.id='wipe';range.type='range';range.min=0;range.max=100;range.step=.1;
 range.setAttribute('aria-label','Reveal the 3D proxies');
 range.oninput=()=>divider(+range.value);
 range.onkeydown=e=>e.stopPropagation();
 panels.appendChild(range);
 panels.insertAdjacentHTML('beforeend','<div class="divider"><span>‹ &nbsp; ›</span></div>');
 divider(33)
}
openScene('garden');
