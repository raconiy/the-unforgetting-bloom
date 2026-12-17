'use strict';
const crops={rose:[350,160],dahlia:[338,135],crocus:[288,136]};
let inspection;
async function microscope(){
 const id=state.id,tag=++stamp;
 panes=[];
 $('#notice').hidden=true;
 const p=$('#panels');p.className='micro';
 const descriptions=['First visit','World memory','Tissue memory'];
 p.innerHTML=['tissue-C-32','world-C-96','tissue-C-96'].map((file,i)=>`<div class="column"><div class="detailhead"><span>${descriptions[i]}</span><small>F ${i?'096':'032'}</small></div><div class="source"><div class="loupe"><img draggable="false" alt="${descriptions[i]}" src="media/detail/${id==='rose'?'pink':id}-${file}.png"><div class="box"></div></div></div><div class="crop"><canvas width="900" height="540" aria-label="Enlarged tissue detail"></canvas></div></div>`).join('');
 $('#switches').innerHTML=actButton('recenter','Reset','', '', 'undo')+actButton('openC','See the motion',false,'solid','arrow');
 $('#message').textContent='The same flower opens and rewinds. Drag on any upper image to inspect the same patch across all three views.';
 const items=$$('.column').map(el=>({im:el.querySelector('img'),box:el.querySelector('.box'),c:el.querySelector('canvas').getContext('2d')}));
 await Promise.all(items.map(x=>x.im.decode()));
 if(tag!==stamp)return;
 function show(x,y){
   x=Math.max(90,Math.min(630,x));y=Math.max(54,Math.min(426,y));
   for(const {im,box,c} of items){
    box.style.left=(x-90)*100/720+'%';box.style.top=(y-54)*100/480+'%';
    c.drawImage(im,Math.round(x)-90,Math.round(y)-54,180,108,0,0,900,540)
   }
   inspection={x,y};
 }
 function track(e){
   const b=e.currentTarget.getBoundingClientRect();
   show((e.clientX-b.left)*720/b.width,(e.clientY-b.top)*480/b.height)
 }
 $$('.loupe').forEach(el=>{
   el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);track(e)};
   el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))track(e)};
 });
 $('#panels').classList.add('loaded');
 show(...crops[id]);
 $('[data-act="recenter"]').onclick=()=>show(...crops[id]);
 $('[data-act="openC"]').onclick=()=>openScene('orbit',id,{phase:'rewind',t:32});
}
