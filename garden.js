'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const paths={
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
  expand:'<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
  close:'<path d="M5 5l14 14M19 5L5 19"/>',
  play:'<path fill="currentColor" stroke="none" d="M6.4 4.5q0-2 1.6-1l12 7.5q1.6 1 0 2L8 20.5q-1.6 1-1.6-1z"/>',
  pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
  arrow:'<path d="M3 12h17M14 5l7 7-7 7"/>',
  undo:'<path d="M3 10a9 9 0 1 1 2 8m-2-8V4m0 6h6"/>',
  compare:'<path d="M12 2v20M9 5H3v14h6m6-14h6v14h-6"/>',
  cube:'<path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5v10"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',zoom:'<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3-3v6"/>',
  check:'<path d="M4 12l6 6L21 5"/>',chev:'<path d="m6 9 6 6 6-6"/>'
};
const svg=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6" aria-hidden="true">${paths[id]}</svg>`;
const scenes={garden:'Garden',visit:'Revisit',orbit:'Orbit',edit:'Petal edit',paths:'Many futures',memory:'Memory',life:'Life cycle'};
$('#navigation').innerHTML=Object.entries(scenes).map(([k,v])=>`<button data-scene="${k}">${v}</button>`).join('');
$$('[data-icon]').forEach(b=>b.innerHTML=svg(b.dataset.icon));
const layout=[
 // specimen, horizontal and vertical center, width, angle, distance from focus, exposure
 ['linen',63,33,23,-20,2,.62],
 ['flute',83,28,22,12,4,.52],
 ['flare',93,33,23,21,1.8,.73],
 ['berry',101,36,24,15,1.1,.68],
 ['cosmos',54,55.5,22,-22,1.7,.67],
 ['silene',81,45,31,9,.7,.89],
 ['snow',99,58,19,30,.7,.9],
 ['sol',90,64,27,-13,0,.93],
 ['flare',48,78,18,-16,1,.62],
 ['alcina',65.6,55,35,-12,0,1],
 ['stella',82,71,32,16,0,1],
 ['berry',55.2,85,27,-17,0,.84],
 ['rio',97,91,28,18,.5,1],
 ['viola',44,98,21,-22,1,.82],
 ['snow',66.5,92,21,-7,.4,.9],
 ['viola',77,96,18,6,0,.97],['cosmos',84,110,23,-15,2,.72],
 ['silene',106,110,35,14,2,.79],
 ['linen',29,119,29,-59,4,.5],
 ['berry',8,129,38,-42,6,.42]
];
const pinData=[
 ['tea',65,42,'Apricot rose'],['peony',83,33,'Peony'],['lily',83,69,'Speckled lily'],
 ['sun',94,54,'Hibiscus'],['dahlia',49,56,'Dahlia'],['crocus',66.4,86,'Crocus']
];
function buildGarden(){
  $('#bed').innerHTML=layout.map(([id,x,y,w,deg,blur,br],i)=>`<div class="stem" style="left:${x}%;top:${y}%;width:${w}%;transform:translate(-50%,-50%) rotate(${deg}deg);filter:brightness(${br}) blur(${blur}px);--z:${(i/18-.38).toFixed(3)}"><img draggable="false" alt="" src="media/art/${id}.webp"><img draggable="false" alt="" src="media/art/${id}-p.webp"></div>`).join('');
  $('#pins').innerHTML=pinData.map(([id,x,y,name])=>`<button aria-label="Explore ${name}" class="pin ${x>87?'left':''}" style="left:${x}%;top:${y}%" data-specimen="${id}"><span>${svg('plus')}</span><b>${name}</b></button>`).join('');
  $$('.pin').forEach(p=>p.onclick=()=>openScene('visit',p.dataset.specimen));
}
buildGarden();
const garden=$('#garden'),painting=$('#painting');
function material(value){
  garden.classList.toggle('porcelain',value);
  $('#material').setAttribute('aria-checked',value);
}
$('#material').onclick=()=>material(!garden.classList.contains('porcelain'));
$('#enter').onclick=()=>openScene('room');
$$('[data-scene]').forEach(a=>a.onclick=()=>openScene(a.dataset.scene));
function fullscreen(){
  if(document.fullscreenElement)document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
  else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
}
$('#expand').onclick=fullscreen;
$('#about').onclick=()=>{pause();$('#details').showModal()};
$('.filmstart').onclick=()=>{$('#cinema').showModal();const vid=$('#cinema video');vid.currentTime=0;vid.play().catch(()=>{})};
$('#cinema').onclose=()=>$('#cinema video').pause();
$$('dialog').forEach(d=>{
  d.querySelector('.x').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d&&e.clientX>=0){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
});
if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
  garden.addEventListener('pointermove',e=>{
    painting.style.setProperty('--dx',((e.clientX/innerWidth-.5)*26)+'px');
    painting.style.setProperty('--dy',((e.clientY/innerHeight-.5)*18)+'px');
  });
}
