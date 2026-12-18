// A detached surface still carries the two appearances of the selected organ.
// Both come from the last view before the edit, in the same depth coordinates.
export function drift(canvas, photo, proxy, map, id, dx, dy, keepProxy, done) {
  const ctx = canvas.getContext('2d');
  const {width: w, height: h} = canvas;
  // A few pixels of one organ can peek out through gaps in other petals.
  // Let only the connected visible piece detach, so no flecks trail behind it.
  let pixels = [];
  const visited = new Uint8Array(w*h);
  for (let i = 0; i < w*h; i++) {
    if (map[4*i] !== id || visited[i]) continue;
    const patch = [i];
    visited[i] = 1;
    for (let j = 0; j < patch.length; j++) {
      const x = patch[j]%w, y = Math.floor(patch[j]/w);
      for (let v = Math.max(0,y-1); v <= Math.min(h-1,y+1); v++) {
        for (let u = Math.max(0,x-1); u <= Math.min(w-1,x+1); u++) {
          const p = v*w+u;
          if (visited[p] || map[p*4] !== id || Math.abs(map[p*4+2] - map[patch[j]*4+2]) > 4) continue;
          visited[p] = 1;
          patch.push(p);
        }
      }
    }
    if (patch.length > pixels.length) pixels = patch;
  }
  let cx = 0, cy = 0, cz = 0;
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (const i of pixels) {
    const x = i % w, y = Math.floor(i/w);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    cx += x; cy += y;
    cz += map[4*i+2];
  }
  let frame;
  const cancel = () => {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, w, h);
  };
  if (!pixels.length || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    frame = requestAnimationFrame(() => { cancel(); done(); });
    return cancel;
  }
  cx /= pixels.length;
  cy /= pixels.length;
  cz /= pixels.length;

  // A masked box filter smooths quantized depth steps within the visible
  // patch. Prefix sums make this independent of filter size.
  const zbuf = new Float32Array(w*h);
  visited.fill(0);
  for (const i of pixels) visited[i] = 1;
  const stride = x1-x0+2, size = stride*(y1-y0+2);
  const total = new Uint32Array(size), count = new Uint32Array(size);
  for (let y = y0; y <= y1; y++) {
    let n = 0, sum = 0;
    for (let x = x0; x <= x1; x++) {
      const p = y*w+x, k = (y-y0+1)*stride + x-x0+1;
      if (visited[p]) { n++; sum += map[4*p+2]; }
      total[k] = sum + total[k-stride];
      count[k] = n + count[k-stride];
    }
  }
  const xyz = [], source = [];
  let radius = 0;
  pixels.sort((a,b) => a-b);
  const span = pixels.length > 4000 ? 11 : 4;
  pixels.forEach(i => {
    const x = i % w, y = Math.floor(i/w);
    const left = Math.max(x0,x-span)-x0, right = Math.min(x1,x+span)-x0+1;
    const top = (Math.max(y0,y-span)-y0)*stride, bot = (Math.min(y1,y+span)-y0+1)*stride;
    const sum = a => a[bot+right]-a[bot+left]-a[top+right]+a[top+left];
    const depth = (sum(total)/sum(count) - cz)*(240/64);
    zbuf[i] = depth;
    radius = Math.max(radius, Math.hypot(x-cx, y-cy, depth));
    xyz.push(x-cx, y-cy, depth);
    source.push(i);
    // A petal seen edge on can span a large depth range in just a few
    // pixels. Add samples along these slopes before tilting it in the air.
    for (const step of [1, w]) {
      if (i < step || !visited[i-step]) continue;
      const dz = zbuf[i-step] - depth;
      if (Math.abs(dz) < 1.25) continue;
      const n = Math.ceil(Math.abs(dz)/1.25);
      for (let q = 1; q < n; q++) {
        const t = q/n;
        xyz.push(x-cx-(step===1?t:0), y-cy-(step===w?t:0), depth+t*dz);
        source.push(t<.5 ? i : i-step);
      }
    }
  });

  const image = ctx.createImageData(w, h);
  const rgba = image.data;
  const accum = new Float32Array(w*h*4), depth = new Float32Array(w*h);
  const leaf = id < 3;
  const side = Math.abs(dx) > 10 ? Math.sign(dx) : (cx < w/2 ? -1 : 1);
  const room = side > 0 ? w-cx : cx;
  const sway = Math.min(78, room*.32);
  const duration = leaf ? 1120 : 1310;
  const distance = h - cy - dy + Math.min(radius, (h-cy)*.65);
  const start = performance.now();
  const {sin, cos, exp, PI} = Math;

  function draw(now) {
    const elapsed = Math.max(0, now-start), t = elapsed/duration;
    if (t >= 1) { cancel(); done(); return; }
    const a = keepProxy ? 0 : Math.min(1, elapsed/250);
    const mix = a*a*(3-2*a);
    // Downward acceleration with linear air resistance, plus a shallow
    // outward arc. The leading edge rocks as the lateral velocity reverses.
    const drop = (3*t - 1 + exp(-3*t))/(2 + exp(-3));
    const x = cx + dx + side*sway*(.82*sin(PI*t) + .34*sin(2.6*PI*t) + .42*t);
    const y = cy + dy + distance*drop - (leaf ? 11 : 6)*sin(2*PI*t)*(1-t);
    const pitch = .51*sin(2.6*PI*t) - .24*t;
    const yaw = side*.28*sin(2*PI*t);
    const roll = side*((leaf ? 1.24 : .91)*t + .23*sin(3.3*PI*t));
    const cp = cos(pitch), sp = sin(pitch), ca = cos(yaw), sa = sin(yaw);
    const cr = cos(roll), sr = sin(roll);
    const light = (1 - .15*(1-cp) - .09*sp)*mix;
    const opacity = Math.min(1, (1-t)*5);
    depth.fill(-Infinity);
    accum.fill(0);
    // Reproject the 3D samples into a small depth buffer. Overlapping kernels
    // keep the surface continuous as it turns and its foreshortening changes.
    for (let j = 0; j < source.length; j++) {
      const i = 4*source[j], k = j*3;
      const v = cp*xyz[k+1] - sp*xyz[k+2];
      const d = sp*xyz[k+1] + cp*xyz[k+2];
      const u = ca*xyz[k] + sa*d;
      const z = ca*d - sa*xyz[k];
      const px = x + cr*u - sr*v, py = y + sr*u + cr*v;
      const red = proxy[i]*(1-mix) + photo[i]*light;
      const green = proxy[i+1]*(1-mix) + photo[i+1]*light;
      const blue = proxy[i+2]*(1-mix) + photo[i+2]*light;
      const alpha = (proxy[i+3]*(1-mix) + photo[i+3]*mix)/255;
      const X = Math.round(px), Y = Math.round(py);
      for (let sy = Math.max(0,Y-1); sy <= Math.min(h-1,Y+1); sy++) {
        const wy = 1.5 - Math.abs(py-sy);
        for (let sx = Math.max(0,X-1); sx <= Math.min(w-1,X+1); sx++) {
          const p = sy*w+sx, o = p*4;
          if (z < depth[p]-9) continue;
          if (z > depth[p]+9) accum[o] = accum[o+1] = accum[o+2] = accum[o+3] = 0;
          depth[p] = Math.max(depth[p],z);
          const f = wy*(1.5 - Math.abs(px-sx)), wt = alpha*f*f;
          accum[o] += red*wt;
          accum[o+1] += green*wt;
          accum[o+2] += blue*wt;
          accum[o+3] += wt;
        }
      }
    }
    const left = Math.max(0, Math.floor(x-radius-2)), right = Math.min(w, Math.ceil(x+radius+2));
    const top = Math.max(0, Math.floor(y-radius-2)), bottom = Math.min(h, Math.ceil(y+radius+2));
    for (let v = top; v < bottom; v++) {
      for (let u = left; u < right; u++) {
        const o = 4*(v*w+u), weight = accum[o+3];
        rgba[o+3] = opacity*255*Math.min(1, weight/1.52);
        if (!weight) continue;
        rgba[o] = accum[o]/weight;
        rgba[o+1] = accum[o+1]/weight;
        rgba[o+2] = accum[o+2]/weight;
      }
    }
    ctx.clearRect(0,0,w,h);
    ctx.putImageData(image,0,0,left,top,right-left,bottom-top);
    frame = requestAnimationFrame(draw);
  }
  draw(start);
  return cancel;
}
