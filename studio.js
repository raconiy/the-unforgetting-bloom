import {frame, warm, render} from './materials.js';
import {drift} from './drift.js';

const $=id=>document.getElementById(id);
const section=$('studio'), glass=section.querySelector('.glass'), stage=section.querySelector('.botanical');
const flower=$('bloom'), tissue=$('tissue'), fall=$('fall');
const photoCtx=flower.getContext('2d',{willReadFrequently:true}), proxyCtx=tissue.getContext('2d');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const collection=[
  ['blush','Blush','rose'],['dahlia','Coral','dahlia'],['gold','Golden','rose'],
  ['crocus','White','crocus'],['lily','Speckled','lily']
].map(([key,first,last])=>({key,first,last,angle:0,mask:0,color:0,history:[]}));
const pigments=[
  ['Original',null],['Champagne','#ffca83'],['Peach','#fc8969'],['Carmine','#cd2548'],
  ['Mauve','#bf87d3'],['Cornflower','#759dea'],['Ivory','#fff2d6']
];
let plant=collection[0], data, layers, target=0, fixedProxy=false, zoom=false;
let sequence=0, pending=false, grip=null, activeFall=null, preview=false, busyTimer, retry, started=false;
const selectors=collection.map((s,i)=>{
  const b=document.createElement('button');
  b.title=s.first+' '+s.last;b.setAttribute('aria-label',b.title);
  b.innerHTML='<img alt="" loading="lazy" src="studio/'+s.key+'/flower.webp">';
  b.onclick=()=>choose(i);$('varieties').append(b);
  return b;
});
const colors=pigments.map(([name,value],i)=>{
  const b=document.createElement('button');
  b.title=name;b.setAttribute('aria-label',name);
  if(i)b.style.setProperty('--pigment',value);
  else b.innerHTML='<img src="flower.svg" alt="">';
  b.onclick=()=>tint(i);
  $('pigments').append(b);return b;
});
const hitLayer=document.createElement('canvas');
hitLayer.width=640;hitLayer.height=480;
hitLayer.setAttribute('aria-hidden','true');stage.append(hitLayer);
const hints=hitLayer.getContext('2d');
const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
function firstOf(start){
  if(!data)return 0;
  for(let j=start;j<start+2;j++)if(data.marks[j])return j;
  return 0;
}
function sync(){
  const {mask,angle,color,history,key}=plant;
  const noImage=!data||pending;
  section.dataset.flower=key;
  section.dataset.removed=mask;
  section.dataset.angle=angle;
  selectors.forEach((b,i)=>pressed(b,plant===collection[i]));
  colors.forEach((b,i)=>{pressed(b,i===color);b.disabled=!data});
  $('shadeName').textContent=pigments[color][0];
  $('turn').value=angle;
  $('turn').setAttribute('aria-valuetext',angle*2+' degrees');
  $('turn').disabled=!data;
  $('straight').textContent=(angle>0?'+':'')+angle*2+'°';
  $('turnLeft').disabled=!data||angle===-10;
  $('turnRight').disabled=!data||angle===10;
  $('leaf').disabled=noImage||!firstOf(1);
  $('petal').disabled=noImage||!firstOf(3);
  $('undoEdit').disabled=noImage||!history.length;
  $('restoreBloom').disabled=!data||(!history.length&&!angle&&!zoom&&!fixedProxy&&!pending);
  $('natural').disabled=$('geometry').disabled=$('magnify').disabled=!data;
  pressed($('geometry'),fixedProxy);pressed($('natural'),!fixedProxy);
  pressed($('magnify'),zoom);glass.classList.toggle('zoom',zoom);
  $('magnify').title=zoom?'Zoom out':'Zoom in';
  $('magnify').setAttribute('aria-label',$('magnify').title);
  glass.setAttribute('aria-busy',String(pending));
  showProxy();mark();
}
function mark(){
  hints.clearRect(0,0,640,480);
  if(!data||pending||activeFall||grip||preview)return;
  if(target){
    const pixels=hints.createImageData(640,480),m=data.map,o=pixels.data;
    for(let p=0;p<m.length;p+=4)if(m[p]===target){
      const edge=m[p-4]!==target||m[p+4]!==target||m[p-2560]!==target||m[p+2560]!==target;
      o[p]=255;o[p+1]=232;o[p+2]=178;o[p+3]=edge?240:60;
    }
    hints.putImageData(pixels,0,0);
  }
  const factor=Math.min(1.55,Math.max(.83,640/(flower.getBoundingClientRect().width||640)));
  data.marks.forEach(({x,y},id)=>{
    hints.save();hints.translate(x,y);hints.scale(factor,factor);
    hints.beginPath();hints.arc(0,0,8,0,2*Math.PI);
    hints.fillStyle=id===target?'#fff4dc':'#101a177a';hints.fill();
    hints.lineWidth=1.2;hints.strokeStyle='#fff7e1ec';hints.stroke();
    hints.beginPath();hints.moveTo(-3.4,0);hints.lineTo(3.4,0);
    hints.strokeStyle=id===target?'#071813':'#fff7e1';hints.stroke();
    hints.restore();
  });
}
function highlight(id) {
  if(id===target)return;
  target=id;
  if(id){
    stage.dataset.hit=id;
    if(plant.angle)warm(plant.key,plant.mask|(1<<(id-1)),plant.angle);
  }else delete stage.dataset.hit;
  mark();
}
function showProxy(){
  const on=fixedProxy||preview||!!grip?.id;
  tissue.style.opacity=on?'1':'0';
}
function paint(){
  layers=render(data,plant.key,pigments[plant.color][1]);
  photoCtx.putImageData(layers.photo,0,0);proxyCtx.putImageData(layers.proxy,0,0);
}
function cancelMotion(){
  if(activeFall)activeFall();
  activeFall=null;preview=false;grip=null;highlight(0);showProxy();
}
function remember(){
  plant.history.push({mask:plant.mask,color:plant.color});
  if(plant.history.length>64)plant.history.shift();
}
function tint(i){
  if(!data||pending)return;
  cancelMotion();fixedProxy=false;
  if(i!==plant.color){remember();plant.color=i;paint()}
  sync();
}
function prepare(){
  const key=plant.key, mask=plant.mask;
  if(!mask)warm(key,1,0);
  warm(key,0,1);
  if(mask)warm(key,mask,1);
}
function loading(t){
  clearTimeout(busyTimer);
  $('busy').hidden=true;$('retryBloom').hidden=true;
  if(t)busyTimer=setTimeout(()=>{$('busy').textContent=t;$('busy').hidden=false},240);
}
// Requests may finish out of order during scrubbing or a species change.
async function loadPose(mask,angle,commit){
  const n=++sequence;
  pending=true;loading(data?'Turning the view…':'Opening the flower…');
  sync();
  try{
    const next=await frame(plant.key,mask,angle);
    if(n!==sequence)return;
    if(commit)commit();
    plant.angle=angle;plant.mask=mask;data=next;
    paint();pending=false;loading();sync();
    prepare();
  }catch(e){
    if(n!==sequence)return;
    console.error(e);pending=false;preview=false;grip=null;loading();
    $('busy').textContent='Could not load this view.';$('busy').hidden=false;
    $('retryBloom').hidden=false;retry=()=>loadPose(mask,angle,commit);sync();
  }
}
$('retryBloom').onclick=()=>retry?.();
function choose(i){
  started=true;cancelMotion();zoom=false;
  plant=collection[i];data=layers=null;
  for(const c of [photoCtx,proxyCtx])c.clearRect(0,0,640,480);
  $('botanicalName').innerHTML=plant.first+' <em>'+plant.last+'</em>';
  loadPose(plant.mask,plant.angle);
}
function turn(a){
  if(!data)return;
  a=Math.min(10,Math.max(-10,Math.round(a)));
  if(plant.angle===a&&!pending)return;
  if(activeFall||preview)cancelMotion();
  highlight(0);
  loadPose(plant.mask,a);
}
$('turn').oninput=e=>turn(Number(e.target.value));
$('turnLeft').onclick=()=>turn(plant.angle-1);
$('turnRight').onclick=()=>turn(plant.angle+1);
$('straight').onclick=()=>turn(0);
$('magnify').onclick=()=>{zoom=!zoom;sync()};
$('geometry').onclick=()=>{fixedProxy=true;sync()};
$('natural').onclick=()=>{fixedProxy=false;sync()};
$('undoEdit').onclick=()=>{
  cancelMotion();
  const prev=plant.history.at(-1);
  if(!prev)return;
  loadPose(prev.mask,plant.angle,()=>{plant.color=prev.color;plant.history.pop()});
};
$('restoreBloom').onclick=()=>{
  cancelMotion();fixedProxy=zoom=false;
  loadPose(0,0,()=>{plant.history=[];plant.color=0});
};
function pluck(id,dx=0,dy=0){
  if(!data||!id||pending||!data.marks[id])return;
  cancelMotion();
  const n=++sequence,mask=plant.mask|(1<<(id-1)),s=plant;
  const before=layers,oldMap=data.map;
  preview=!motion.matches;pending=true;
  sync();loading('Preparing the edit…');
  Promise.all([frame(s.key,mask,s.angle),new Promise(resolve=>setTimeout(resolve,motion.matches?0:265))])
    .then(([next])=>{
      if(n!==sequence)return;
      remember();s.mask=mask;data=next;pending=false;paint();loading();
      if(!motion.matches){
        activeFall=drift(fall,before.photo.data,before.proxy.data,oldMap,id,dx,dy,fixedProxy,()=>{
          activeFall=null;mark();
        });
      }
      preview=false;sync();
      $('flowerStatus').textContent=(id<=2?'Leaf':'Petal')+' removed';
      prepare();
    }).catch(e=>{
      if(n!==sequence)return;
      console.error(e);pending=false;preview=false;loading();sync();
      $('busy').textContent='Could not load the edit.';$('busy').hidden=false;
      $('retryBloom').hidden=false;retry=()=>pluck(id);
    });
}
for(const [button,start] of [[$('leaf'),1],[$('petal'),3]]){
  button.onclick=()=>pluck(firstOf(start));
  button.onpointerenter=button.onfocus=()=>highlight(firstOf(start));
  button.onpointerleave=button.onblur=()=>highlight(0);
}
function point(e){
  const rect=flower.getBoundingClientRect();
  return {x:640*(e.clientX-rect.left)/rect.width,y:480*(e.clientY-rect.top)/rect.height};
}
function hit({x,y}){
  if(!data||pending||x<0||x>=640||y<0||y>=480)return 0;
  const m=data.map[(Math.floor(y)*640+Math.floor(x))*4];
  if(m&&m<5)return m;
  const pad=14*640/flower.getBoundingClientRect().width;
  return Math.max(0,data.marks.findIndex(p=>p&&Math.hypot(x-p.x,y-p.y)<pad));
}
stage.onpointerdown=e=>{
  if(!data||pending||!e.isPrimary||e.button!==0)return;
  cancelMotion();
  const p=point(e);
  grip={pointer:e.pointerId,x:e.clientX,y:e.clientY,id:hit(p),angle:plant.angle};
  stage.setPointerCapture(e.pointerId);showProxy();mark();
};
stage.onpointermove=e=>{
  if(!grip){if(e.pointerType!=='touch')highlight(hit(point(e)));return}
  if(grip.pointer!==e.pointerId)return;
  const dx=e.clientX-grip.x;
  if(!grip.id)turn(grip.angle+dx*30/stage.clientWidth);
};
stage.onpointerup=e=>{
  if(!grip||grip.pointer!==e.pointerId)return;
  const {id,x,y}=grip;grip=null;
  if(id)pluck(id,Math.max(-30,Math.min(30,e.clientX-x)),Math.max(-22,Math.min(22,e.clientY-y)));
  else{showProxy();mark()}
};
stage.onpointerleave=()=>{if(!grip)highlight(0)};
stage.onpointercancel=stage.onlostpointercapture=()=>{if(grip){grip=null;showProxy();mark()}};
flower.ontransitionend=mark;
new ResizeObserver(mark).observe(stage);
sync();
const observer=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){
    observer.disconnect();if(!started)choose(0);
  }
},{rootMargin:'160px'});
observer.observe(section);
