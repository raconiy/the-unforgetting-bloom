// In each record: byte lengths, a rendered image and a lossless geometry pass.
// R identifies visible tissues, G stores proxy lighting, B stores camera depth
// on removable organs. The geometry pass of an edit is XOR-coded at the same angle.
const W=640, H=480;
const packets=new Map(), decoded=new Map();
function keep(cache, key, value, limit) {
  cache.delete(key);
  cache.set(key,value);
  if(cache.size>limit) cache.delete(cache.keys().next().value);
  return value;
}
function packet(name, file){
  const path='studio/'+name+'/'+file+'.bin';
  if(packets.has(path)) return keep(packets,path,packets.get(path),16);
  const promise=fetch(path).then(async res=>{
    if(!res.ok)throw Error('Unable to load '+file);
    const raw=await res.arrayBuffer(), view=new DataView(raw), records=[];
    for(let p=0;p<raw.byteLength;){
      const a=view.getUint32(p,true), b=view.getUint32(p+4,true);
      p+=8;
      if(!a||!b||p+a+b>raw.byteLength) throw Error('Invalid image record');
      records.push([new Blob([new Uint8Array(raw,p,a)],{type:'image/webp'}),
        new Blob([new Uint8Array(raw,p+a,b)],{type:'image/png'})]);
      p+=a+b;
    }
    return records;
  }).catch(e=>{packets.delete(path);throw e});
  return keep(packets,path,promise,16);
}
const surface=document.createElement('canvas');
surface.width=W;surface.height=H;
const ctx=surface.getContext('2d',{willReadFrequently:true});
async function pixels(blob) {
  const image=await createImageBitmap(blob,{colorSpaceConversion:'none'});
  if(image.width!==W||image.height!==H)throw Error('Unexpected image size');
  ctx.drawImage(image,0,0);
  image.close();
  return ctx.getImageData(0,0,W,H).data;
}
function address(name,mask,angle) {
  const slot=angle===0?(mask?'edits':'first'):mask;
  const index=angle===0?Math.max(0,mask-1):Math.abs(angle)*2-(angle>0?1:2);
  return packet(name,slot).then(records=>records[index]);
}
export function warm(name,mask,angle){
  address(name,mask,angle).catch(()=>{});
}
export function frame(name,mask,angle){
  const key=[name,mask,angle].join('/');
  if(decoded.has(key))return keep(decoded,key,decoded.get(key),12);
  const result=(async()=>{
    const base=mask?frame(name,0,angle):null;
    const [rgb,meta]=await address(name,mask,angle);
    const [raw,map,original]=await Promise.all([pixels(rgb),pixels(meta),base]);
    if(original){
      const parent=original.map;
      for(let p=0;p<map.length;p+=4){
        map[p]^=parent[p];map[p+1]^=parent[p+1];map[p+2]^=parent[p+2];
      }
    }
    return {raw,map,marks:anchors(map)};
  })().catch(e=>{decoded.delete(key);throw e});
  return keep(decoded,key,result,12);
}
// Choose a point inside each silhouette, including long, thin, curved leaves.
function anchors(map){
  const stats=Array.from({length:5},()=>({x:0,y:0,n:0,score:Infinity}));
  for(let p=0;p<map.length;p+=4){
    const id=map[p];if(!id||id>4)continue;
    const obj=stats[id];obj.x+=(p/4)%W;obj.y+=Math.floor(p/(4*W));obj.n++;
  }
  const result=[];
  for(let p=0;p<map.length;p+=4){
    const id=map[p];if(!id||id>4)continue;
    const {x,y,n}=stats[id],u=(p/4)%W,v=Math.floor(p/(4*W));
    const score=(u-x/n)**2+(v-y/n)**2;
    if(score>=stats[id].score)continue;
    stats[id].score=score;result[id]={x:u,y:v};
  }
  return result;
}
// A petal-only duotone ramp. Keep the highlights, folds and local contrast
// of each flower while mapping its base tone to the selected pigment.
export function render(data, name, shade) {
  const {raw,map}=data;
  const photo=new ImageData(W,H), proxy=new ImageData(W,H);
  const a=photo.data,b=proxy.data;
  const rgb=shade&&[1,3,5].map(p=>parseInt(shade.slice(p,p+2),16));
  const mid={blush:.76,dahlia:.53,crocus:.74,gold:.63,lily:.54}[name];
  for(let i=0;i<a.length;i+=4){
    const id=map[i];if(!id)continue;
    const r=raw[i],g=raw[i+1],v=raw[i+2],s=map[i+1];
    if(rgb&&id>=3&&id<=5){
      const l=(.32*r+.57*g+.11*v)/255;
      const shadow=Math.min(1,l/mid),light=Math.max(0,(l-mid)/(1-mid));
      const f=shadow*(1-light);
      for(let c=0;c<3;c++)a[i+c]=rgb[c]*f+255*light+(.08*(raw[i+c]-l*255));
    }else{
      a[i]=r;a[i+1]=g;a[i+2]=v;
    }
    // Antialias the dark matte at the boundary of the flower.
    if(id>=3&&id<=5&&r+g+v<115&&name==='blush'){
      const l=(r+g+v)/115;
      a[i]=rgb?rgb[0]*.68:190;a[i+1]=rgb?rgb[1]*.68:117;a[i+2]=rgb?rgb[2]*.68:133;
      a[i+3]=Math.round(l*255);
    }else a[i+3]=255;
    b[i]=s*.87+11;b[i+1]=s*.98+27;b[i+2]=s*.98+40;
    b[i+3]=255;
  }
  return {photo,proxy};
}
