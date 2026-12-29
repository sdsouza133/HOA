/* A book you turn by hand. The page bends and follows the finger, falls when you let go, and a touch on a code plays that voice.
   flipBook(element, {a, b, city, place, y, m, d, min, at, sample, people: [{id, n, seat, t, x, s, e}]}, {start, hint}) */
window.flipBook = function (root, G, O = {}) {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, PI = Math.PI;
  const cv = el("canvas", "fb-c"), gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
  const W = G.people, N = W.length, L = N + 2, calm = matchMedia("(prefers-reduced-motion:reduce)").matches, small = () => root.clientWidth < 700;
  cv.setAttribute("aria-hidden", "true");

  /* ---------- the pages, drawn the way they print: 50 units wide, with the printer's trim cut off ---------- */
  const CUT = .7576, SPAN = 50 - 2 * CUT, PAPER = "#f7f0e2", INK = "#2a1a28", own = n => n + (/s$/i.test(n) ? "’" : "’s"), date = `${G.d} ${MONTHS[G.m - 1]} ${G.y}`;
  const sky = makeSky(document.createElement("canvas"), { city: G.city, y: G.y, m: G.m, d: G.d, min: G.min, still: true }); sky.setPeople(W.map(p => ({ id: p.id, n: p.n, sent: true, seat: p.seat }))); const dots = sky.plan().dots, star = W.map((p, i) => sky.star(i) || "up here");
  let art = null, U = 20;
  const wrap = (c, t, w) => { const out = []; let l = ""; for (const k of t.split(" ")) { const n = l ? l + " " + k : k; if (l && c.measureText(n).width > w) { out.push(l); l = k; } else l = n; } if (l) out.push(l); return out; };
  const put = (c, t, font, size, lead, x, y, w, col, mid) => { c.font = `${size}px ${font}`; c.fillStyle = col; c.textAlign = mid ? "center" : "left"; c.textBaseline = "alphabetic"; const l = wrap(c, t, w); l.forEach((k, i) => c.fillText(k, x, y + size * lead * i + size * (lead / 2 + .32))); return l.length * size * lead; };
  const ROZ = "Rozha, serif", TIR = "Tiro, Georgia, serif";
  const code = (c, u, x, y, s) => { const q = qrcode(0, "M"); q.addData(location.origin + u); q.make(); const n = q.getModuleCount(), k = s / n; c.fillStyle = INK; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (q.isDark(j, i)) c.fillRect(x + i * k, y + j * k, k + .02, k + .02); };
  const DRAW = {
    blank() { },
    title(c) { const h = 5.4; c.font = `${h}px ${ROZ}`; const n = wrap(c, `${G.a} & ${G.b}`, 8 * h).length * h * 1.05, top = (50 - n - 1.4 - 1.8 * 1.5 * 2) / 2; put(c, `${G.a} & ${G.b}`, ROZ, h, 1.05, 25, top, 8 * h, "#7e1522", 1); put(c, G.when || `${date}, ${clock(G.min)}`, TIR, 1.8, 1.5, 25, top + n + 1.4, 44, "#4a3541", 1); if (!G.when) put(c, G.place, TIR, 1.8, 1.5, 25, top + n + 4.1, 44, "#4a3541", 1); if (G.sample) put(c, "A sample. This family is invented, and their voices are AI.", TIR, 1.3, 1.5, 25, 44, 44, "#8b7468", 1); },
    star(c, i) { if (art) c.drawImage(art, 8.5, 5.5, 33, 33); const k = 33 / 400; c.strokeStyle = "#a3222f"; c.lineWidth = 1.8 * k; c.beginPath(); c.arc(8.5 + (200 + dots[i][0] * 186) * k, 5.5 + (200 + dots[i][1] * 186) * k, 13 * k, 0, 7); c.stroke(); put(c, `${own(W[i].n)} star is ${star[i]}`, TIR, 2, 1.3, 25, 42.8, 44, INK, 1); },
    words(c, i) {
      const p = W[i], x = 5.6, w = 39.4; let y = 5.2 + put(c, p.n, ROZ, 5.2, 1.05, x, 5.2, w, "#7e1522"); const two = p.t && p.x, one = p.t || p.x, room = 35.2 - y; let z = 2.9;
      const tall = z => { c.font = `${z}px ${TIR}`; let h = z * .7 + wrap(c, one || " ", w).length * z * 1.42; if (two) { c.font = `${z * .72}px ${TIR}`; h += z * .72 * .7 + wrap(c, p.x, w).length * z * .72 * 1.42; } return h; }; while (z > .8 && tall(z) > room) z -= .08;
      if (one) { y += z * .7; y += put(c, one, TIR, z, 1.42, x, y, w, INK); if (two) put(c, p.x, TIR, z * .72, 1.42, x, y + z * .5, w, "#4a3541"); } else put(c, p.w === "soon" ? `Writing down what ${p.n} said…` : p.w === "none" ? `Type what ${p.n} said, or leave this page to their voice.` : `What ${p.n} said will be written here.`, TIR, 2.1, 1.42, x, y + 1.5, w, "#8b7468");
      code(c, p.smp ? "/sample" : `${G.at}/${p.id}`, x, 38.4, 7); put(c, p.smp ? "A sample voice, until" : "Hear it in", TIR, 1.7, 1.3, x + 8.2, 39.7, 30, p.smp ? "#a3222f" : "#4a3541"); put(c, p.smp ? `${p.n} speaks` : `${own(p.n)} own voice`, TIR, 1.7, 1.3, x + 8.2, 41.9, 30, p.smp ? "#a3222f" : "#4a3541");
    },
    lines(c) { put(c, "In your own words", ROZ, 3, 1.05, 5, 5.2, 40, "#7e1522"); c.fillStyle = "#cbbda9"; for (let i = 0; i < 8; i++) c.fillRect(5, 8.3 + 4.1 * (i + 1), 40, .07); },
    end(c) { put(c, "Hear them all together, in the sky you married under.", TIR, 2, 1.4, 25, 16.5, 32, INK, 1); code(c, G.at, 20.5, 24.5, 9); }
  };
  /* leaf i has a front, seen on the right, and a back, seen on the left once it's turned */
  const FRONT = i => i === 0 ? ["title"] : i <= N ? ["words", i - 1] : ["lines"], BACK = i => i < N ? ["star", i] : i === N ? ["blank"] : ["end"];

  /* ---------- the drawing surface ---------- */
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, "#version 300 es\nprecision highp float;\n" + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `in vec3 aP; in vec3 aN; in vec2 aU; in float aS; uniform vec4 uC; uniform vec3 uF; out vec3 vP, vN; out vec2 vU; out float vS;
    void main(){ float c=cos(uC.w), s=sin(uC.w); vec3 p=vec3(aP.x*c-aP.y*s, aP.x*s+aP.y*c, aP.z); vec3 r=p-vec3(0.,-uC.x*uC.y,uC.x*uC.z); float y=r.y*uC.z+r.z*uC.y, d=r.y*uC.y-r.z*uC.z; const float n=1.5, f=9.; gl_Position=vec4(uF.x*r.x, uF.y*y+uF.z*d, d*(f+n)/(f-n)-2.*f*n/(f-n), d); vP=p; vN=vec3(aN.x*c-aN.y*s, aN.x*s+aN.y*c, aN.z); vU=aU; vS=aS; }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `in vec3 vP, vN; in vec2 vU; in float vS; uniform int uM; uniform sampler2D uA, uB; uniform vec3 uK, uG; uniform vec4 uC; out vec4 o;
    void main(){
      bool f=gl_FrontFacing; vec3 n=normalize(f?vN:-vN), l=normalize(vec3(-.42,.34,.92)); vec3 c;
      if(uM==0){ vec2 u=f?vU:vec2(1.-vU.x,vU.y); c=f?texture(uA,u).rgb:texture(uB,u).rgb; }
      else if(uM==1){ c=uK*(.80+.20*sin(vU.y*uG.x)); } else c=uK;
      c=pow(c,vec3(2.2)); float d=dot(n,l), t=.30+.72*max(d,0.)+(uM==0?.34*max(-d,0.):0.);
      vec3 e=normalize(vec3(0.,-uC.x*uC.y,uC.x*uC.z)-vP), h=normalize(l+e); float g=pow(max(dot(n,h),0.),uM==2?22.:40.)*(uM==2?.05:.035);
      t*=vS*(1.05-.11*length(vP.xy-vec2(-.35,.25))); c=c*t*mix(vec3(1.06,.90,.74),vec3(1.,.968,.915),smoothstep(.25,.95,t))+g*vS;
      if(uM==0&&uG.z>0.&&f){ float r=distance(vU,uG.xy); c=mix(c,vec3(1.,.55,.16),uG.z*exp(-r*r*620.)*.85); c=mix(c,vec3(.98,.70,.36),uG.z*exp(-r*r*70.)*.45); }
      o=vec4(pow(c,vec3(1./2.2)),1.); }`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const u = n => gl.getUniformLocation(pr, n), uM = u("uM"), uA = u("uA"), uB = u("uB"), uK = u("uK"), uG = u("uG"), uC = u("uC"), uF = u("uF"); gl.uniform1i(uA, 0); gl.uniform1i(uB, 1);
  const NS = 44, NR = 14, ST = 9, V = new Float32Array((NS + 1) * (NR + 1) * ST), vb = gl.createBuffer(), ib = gl.createBuffer(), ix = []; for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + NS + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); }
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  [["aP", 3, 0], ["aN", 3, 3], ["aU", 2, 6], ["aS", 1, 8]].forEach(([n, k, o]) => { const a = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, ST * 4, o * 4); });
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const an = gl.getExtension("EXT_texture_filter_anisotropic");

  /* pages are drawn when they're about to be needed and let go when they're far away */
  const TX = new Map(), page = key => { const k = key.join(":"); let t = TX.get(k); if (t) { t.at = performance.now(); return t.t; }
    const S = Math.round(U * SPAN), c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"); x.fillStyle = PAPER; x.fillRect(0, 0, S, S); x.scale(U, U); x.translate(-CUT, -CUT); DRAW[key[0]](x, key[1]);
    const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    TX.set(k, { t: tx, at: performance.now() }); if (TX.size > 16) { const old = [...TX.entries()].sort((a, b) => a[1].at - b[1].at)[0]; gl.deleteTexture(old[1].t); TX.delete(old[0]); } return tx; };
  const drop = () => { for (const t of TX.values()) gl.deleteTexture(t.t); TX.clear(); };

  /* ---------- the shape of paper. A page is 1 wide and 1 tall, the spine runs up the middle ---------- */
  const LEAF = .0052, stack = n => .012 + n * LEAF, rest = (s, T) => .010 + T * sm(s / .10) + .046 * Math.sin(PI * Math.pow(s, .42)) * Math.pow(1 - s, .55);
  const X = new Float32Array(NS + 1), Z = new Float32Array(NS + 1);
  /* t: 0 on the right, 1 on the left. q: 1 when the edge leads (a hand pulls it), below 0 when it trails (it's falling through air) */
  function bend(t, q, TR, TL) { const m = PI * t, a = .84 * Math.sin(PI * t) * q, a0 = m - a, a1 = m + a, w = sm(t), lift = .004 * Math.sin(PI * cl(t * 6, 0, .5)); let x = 0, z = 0; for (let i = 0; i <= NS; i++) { const s = i / NS; X[i] = x; Z[i] = z + (1 - w) * rest(s, TR) + w * rest(s, TL) + lift; const k = (i + .5) / NS, f = a0 + (a1 - a0) * k * (2 - k); x += Math.cos(f) / NS; z += Math.sin(f) / NS; } }
  const lead = (f, v) => cl(f.t + f.dir * .13 * Math.sin(PI * f.t) * f.g * v);

  /* ---------- the eye ---------- */
  let CW = 1, CH = 1, D = 4.3, sT = 0, cT = 1, yaw = 0, yawTo = 0, fx = 1, fy = 1, fs = 0;
  const proj = (x, y, z) => { const c = Math.cos(yaw), s = Math.sin(yaw), a = x * c - y * s, b = x * s + y * c + D * sT, h = z - D * cT, d = b * sT - h * cT; return [(fx * a / d + 1) / 2 * CW, (1 - (fy * (b * cT + h * sT) + fs * d) / d) / 2 * CH]; };
  const plane = (px, py, z) => { const nx = px / CW * 2 - 1, ny = 1 - py / CH * 2, dx = nx / fx, dy = (ny - fs) / fy, wy = dy * cT + sT, wz = dy * sT - cT, k = (z - D * cT) / wz, X0 = dx * k, Y0 = -D * sT + wy * k, c = Math.cos(yaw), s = Math.sin(yaw); return [X0 * c + Y0 * s, -X0 * s + Y0 * c]; };
  function size() {
    CW = root.clientWidth; const sml = small(), tilt = sml ? .50 : .62; sT = Math.sin(tilt); cT = Math.cos(tilt); const k = Math.min(devicePixelRatio || 1, 2); 
    const near = -.52 * sT + D; fx = (sml ? .965 : .90) * near / 1.04; const E = (y, z) => { const b = y + D * sT, h = z - D * cT; return (b * cT + h * sT) / (b * sT - h * cT) * fx * CW / 2; }, foot = E(-.52, -.03), pad = sml ? 10 : 18; CH = Math.round(E(.55, .98) - foot + pad); fy = fx * CW / CH; fs = (pad - foot) / CH * 2 - 1; cv.width = Math.round(CW * k); cv.height = Math.round(CH * k); cv.style.height = CH + "px"; const top = proj(0, .52, 0)[1], bot = proj(0, -.52, 0)[1]; root.style.height = Math.round(bot - top + (sml ? 34 : 60)) + "px"; cv.style.top = Math.round(-top + (sml ? 12 : 22)) + "px"; hit.style.top = (sml ? 12 : 22) + "px"; hit.style.height = Math.round(bot - top) + "px";
    const want = cl(Math.round(CW * k * .47 * 1.12), 420, 1500) / SPAN; if (Math.abs(want - U) / U > .12) { U = want; drop(); } dirty = true; wake();
  }

  /* ---------- filling and drawing a sheet ---------- */
  const shadeAt = (x, y, sd) => { let k = 1 - .42 * Math.exp(-Math.abs(x) * 17); for (const S of sd) { const j = cl(Math.round((y + .5) * NR), 0, NR), lo = S.lo[j], hi = S.hi[j], p = .015 + S.h[j] * .22, a = sm((x - lo + p) / (2 * p)) * (1 - sm((x - hi + p) / (2 * p))); k *= 1 - a * (.62 - .30 * cl(S.h[j])); } return k; };
  function normals() { const w = NS + 1; for (let j = 0; j <= NR; j++) for (let i = 0; i <= NS; i++) { const a = (j * w + Math.max(0, i - 1)) * ST, b = (j * w + Math.min(NS, i + 1)) * ST, c = (Math.max(0, j - 1) * w + i) * ST, d = (Math.min(NR, j + 1) * w + i) * ST, o = (j * w + i) * ST, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[d] - V[c], vy = V[d + 1] - V[c + 1], vz = V[d + 2] - V[c + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, m = Math.hypot(nx, ny, nz) || 1; V[o + 3] = nx / m; V[o + 4] = ny / m; V[o + 5] = nz / m; } }
  const go = () => { gl.bufferSubData(gl.ARRAY_BUFFER, 0, V); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); }, bind = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
  function flat(side, T, key, sd, glow) { for (let j = 0; j <= NR; j++) for (let i = 0; i <= NS; i++) { const c = i / NS, s = side > 0 ? c : 1 - c, o = (j * (NS + 1) + i) * ST, y = j / NR - .5; V[o] = side * s; V[o + 1] = y; V[o + 2] = rest(s, T); V[o + 6] = c; V[o + 7] = j / NR; V[o + 8] = shadeAt(side * s, y, sd); } normals(); const t = page(key); bind(0, t); bind(1, t); gl.uniform1i(uM, 0); gl.uniform3f(uG, glow ? glow[0] : 0, glow ? glow[1] : 0, glow ? glow[2] : 0); go(); }
  function flying(f, TR, TL) { const S = { lo: [], hi: [], h: [] }; for (let j = 0; j <= NR; j++) { const v = j / NR * 2 - 1; bend(lead(f, v), f.q, TR, TL); let lo = 0, hi = 0, h = 0; for (let i = 0; i <= NS; i++) { const o = (j * (NS + 1) + i) * ST; V[o] = X[i]; V[o + 1] = v / 2; V[o + 2] = Z[i]; V[o + 6] = i / NS; V[o + 7] = j / NR; V[o + 8] = 1 - .34 * Math.exp(-i / NS * 15); const q = X[i] + (Z[i] - .05) * .42; if (q < lo) lo = q; if (q > hi) hi = q; if (Z[i] > h) h = Z[i]; } S.lo.push(lo); S.hi.push(hi); S.h.push(h - .05); } return S; }
  /* the cut edges of the pages, and the cover boards */
  const quad = (fn, mode, col, k) => { for (let j = 0; j <= NR; j++) for (let i = 0; i <= NS; i++) { const o = (j * (NS + 1) + i) * ST, r = fn(i / NS, j / NR); V[o] = r[0]; V[o + 1] = r[1]; V[o + 2] = r[2]; V[o + 6] = i / NS; V[o + 7] = j / NR; V[o + 8] = r[3] ?? 1; } normals(); gl.uniform1i(uM, mode); gl.uniform3fv(uK, col); gl.uniform3f(uG, k || 0, 0, 0); go(); };
  const CREAM = [.93, .895, .82], PLUM = [.225, .095, .245];

  /* ---------- the turning ---------- */
  const side = new Array(L).fill(0); let fly = [], held = null, dirty = true, last = 0, raf = 0, seen = false, ready = false, touched = false;
  const right = () => { for (let i = 0; i < L; i++) if (side[i] === 0) return i; return -1; }, left = () => { for (let i = L - 1; i >= 0; i--) if (side[i] === 1) return i; return -1; };
  const lift = (d, g = .8) => { if (fly.length > 3 || fly.some(f => !f.peek && f.dir !== d)) return null; const i = d > 0 ? right() : left(); if (i < 0) return null; const f = { i, t: d > 0 ? 0 : 1, v: 0, q: d, dir: d, g, to: d > 0 ? 0 : 1 }; side[i] = 2; fly.push(f); hush(); return f; };
  const land = f => { side[f.i] = f.to; fly = fly.filter(k => k !== f); thump(f); if (on >= 0 && right() - 1 !== on) hush(); caption(); };
  function step(dt) {
    for (const f of [...fly]) {
      const was = f.t;
      if (f === held) { const k = Math.min(1, dt * 26); f.t += (f.want - f.t) * k; f.v += ((f.t - was) / dt - f.v) * Math.min(1, dt * 14); f.q += (cl(f.dir * .9 + f.v * .12, -1, 1) - f.q) * Math.min(1, dt * 9); }
      else if (f.auto) { f.a += dt / f.auto; const e = cl(f.a), p = e < .5 ? 2.6 * e * e * (1 - .46 * e) : 1 - Math.pow(-2 * e + 2, 2.4) / 2, z = f.dir > 0 ? p : 1 - p; f.t = cl(z); f.v = (f.t - was) / dt; f.q += (f.dir * (1 - 1.75 * sm((e - .30) / .45)) - f.q) * Math.min(1, dt * 12); if (f.a >= 1) { f.t = f.to; land(f); } }
      else { const k = f.peek ? 46 : 30 + 16 * Math.abs(f.t - .5), c = f.peek ? 11 : 7.2; f.v += ((f.goal ?? f.to) - f.t) * k * dt - f.v * c * dt; f.t += f.v * dt; f.q += (cl(-f.v * .34, -.85, .85) + (f.peek ? f.dir : 0) - f.q) * Math.min(1, dt * 7); const e = f.goal ?? f.to; if (f.goal === undefined && ((f.to ? f.t >= 1 : f.t <= 0) || (Math.abs(e - f.t) < .0015 && Math.abs(f.v) < .04))) { f.t = f.to; land(f); } f.t = cl(f.t); }
      rustle(f);
    }
  }
  function draw() {
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform4f(uC, D, sT, cT, yaw); gl.uniform3f(uF, fx, fy, fs);
    const nR = side.filter(k => k === 0).length, nL = side.filter(k => k === 1).length, TR = stack(nR), TL = stack(nL);
    const H = .518, B = 1.028; quad((a, b) => [(a - .5) * 2 * B, (b - .5) * 2 * H, .004, 1 - .5 * Math.exp(-Math.abs(a - .5) * 60)], 2, PLUM); quad((a, b) => [(a - .5) * 2 * B, -H, -.026 + b * .030], 2, PLUM); quad((a, b) => [B, (a - .5) * 2 * H, -.026 + b * .030], 2, PLUM); quad((a, b) => [-B, (.5 - a) * 2 * H, -.026 + b * .030], 2, PLUM);
    const sd = []; const shots = fly.map(f => { const S = flying(f, TR + LEAF, TL + LEAF); sd.push(S); return f; });
    for (const [d, T] of [[1, TR], [-1, TL]]) { quad((a, b) => { const s = d > 0 ? a : 1 - a; return [d * s, -.5, .004 + (rest(s, T) - .004) * b, .84]; }, 1, CREAM, 6.28 * Math.max(3, T / .0045)); quad((a, b) => [d, d * (a - .5), .004 + (rest(1, T) - .004) * b, .74], 1, CREAM, 6.28 * Math.max(3, T / .0045)); }
    const r = right(), l = left(), g = on >= 0 && l === on ? [(8.5 + (200 + dots[on][0] * 186) * .0825 - CUT) / SPAN, 1 - (5.5 + (200 + dots[on][1] * 186) * .0825 - CUT) / SPAN, .25 + .75 * level] : null;
    flat(1, TR, r < 0 ? ["blank"] : FRONT(r), sd); flat(-1, TL, l < 0 ? ["blank"] : BACK(l), sd, g);
    for (const f of shots) { flying(f, TR + LEAF, TL + LEAF); normals(); bind(0, page(FRONT(f.i))); bind(1, page(BACK(f.i))); gl.uniform1i(uM, 0); gl.uniform3f(uG, 0, 0, 0); go(); }
  }
  let ahead = 0; const warm = () => { clearTimeout(ahead); ahead = setTimeout(() => { if (fly.length) return warm(); const r = right(), l = left(); for (const k of [r >= 0 && BACK(r), r >= 0 && r + 1 < L && FRONT(r + 1), l >= 0 && FRONT(l), l > 0 && BACK(l - 1)]) if (k && !TX.has(k.join(":"))) { page(k); dirty = true; return warm(); } }, 60); };
  function frame(now) { raf = 0; const dt = cl((now - last) / 1e3, .001, .034); last = now; if (!ready || !seen) return; yaw += (yawTo - yaw) * Math.min(1, dt * 5); level += ((voicing() ? +(W[on].e?.[Math.floor(vo.currentTime * 20)] || 0) / 9 : 0) - level) * .4; if (fly.length) step(dt); draw(); dirty = false; if (fly.length || held || on >= 0 || Math.abs(yawTo - yaw) > .0004) wake(); else warm(); }
  const wake = () => { if (!raf && ready && seen) { const n = performance.now(); if (n - last > 90) last = n - 16; raf = requestAnimationFrame(frame); } };
  /* frames that follow each other keep their own clock */
  const turn = (d, sec = 1.05, g = .8) => { const f = lift(d, g); if (!f) return false; f.to = d > 0 ? 1 : 0; f.auto = calm ? .01 : sec; f.a = 0; wake(); return true; };

  /* ---------- the hand ---------- */
  const hit = el("div", "fb-h"); let down = null, hover = null; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const xOf = (f, t) => { const k = f.t; f.t = t; const v = f.gv; bend(lead(f, v), f.q, stack(3), stack(3)); f.t = k; const i = Math.round(f.gs * NS); return proj(X[i], v / 2, Z[i])[0]; };
  const find = (f, px) => { let a = 0, b = 1; for (let i = 0; i < 13; i++) { const m = (a + b) / 2; if (xOf(f, m) > px) a = m; else b = m; } return (a + b) / 2; };
  const onCode = ([x, y]) => { if (fly.some(f => !f.peek)) return -1; const r = right(); if (r < 1 || r > N) return -1; const u1 = x * SPAN + CUT, v1 = (.5 - y) * SPAN + CUT; return u1 > 4.5 && u1 < 26 && v1 > 37 && v1 < 47 ? r - 1 : -1; };
  const letGo = p => { if (!p) return; delete p.peek; delete p.goal; };
  hit.addEventListener("pointerdown", e => { if (e.button || down) return; const p = at(e), w = plane(p[0], p[1], .05); if (Math.abs(w[0]) > 1.12 || Math.abs(w[1]) > .62) return; touched = true; rootHint(); down = { id: e.pointerId, p, w, t: performance.now(), moved: false }; try { hit.setPointerCapture(e.pointerId); } catch (x) { } sound(); });
  hit.addEventListener("pointermove", e => {
    const p = at(e);
    if (!down || e.pointerId !== down.id) { if (e.pointerType === "mouse") look(p); return; }
    const dx = p[0] - down.p[0], dy = p[1] - down.p[1];
    if (!down.moved && Math.abs(dx) > 5) { down.moved = true; const d = down.w[0] > 0 ? 1 : -1; let f = hover && hover.dir === d ? hover : null; if (f) { letGo(f); hover = null; } else { letGo(hover); hover = null; f = lift(d); } if (f) { const gv = cl(down.w[1] * 2, -1, 1); f.gv = gv; f.g = Math.abs(gv) < .25 ? (gv < 0 ? -.3 : .3) : gv; f.gs = cl(Math.abs(down.w[0]), .62, 1); f.off = xOf(f, d > 0 ? 0 : 1) - down.p[0]; f.want = f.t; held = f; hit.classList.add("drag"); } }
    if (held) { held.g = cl(held.gv * 1 - dy / CH * 1.6 * (held.gv < 0 ? 1 : 1), -1.25, 1.25); held.want = find(held, p[0] + held.off * (1 - cl(Math.abs(dx) / (CW * .5)))); wake(); }
  });
  const up = e => { if (!down || e.pointerId !== down.id) return; const D0 = down; down = null; hit.classList.remove("drag"); if (held) { const f = held; held = null; f.to = Math.abs(f.v) > 1.1 ? (f.v > 0 ? 1 : 0) : f.t + f.v * .16 > .5 ? 1 : 0; if (e.type === "pointercancel") f.to = f.t > .5 ? 1 : 0; wake(); return; } if (D0.moved || e.type === "pointercancel") return; const c = D0.w[0] > 0 ? onCode(D0.w) : -1; if (c >= 0) return say(c); letGo(hover); const g = D0.w[1] > .05 ? .85 : -.85; if (hover) { const f = hover; hover = null; f.auto = calm ? .01 : 1.0; f.a = .14; f.g = g; f.to = f.dir > 0 ? 1 : 0; wake(); } else turn(D0.w[0] > 0 ? 1 : -1, 1.05, g); };
  hit.addEventListener("pointerup", up); hit.addEventListener("pointercancel", up);
  /* a mouse near the edge lifts the corner a little */
  function look(p) { const w = plane(p[0], p[1], .05); yawTo = calm ? 0 : cl((p[0] / CW - .5) * -.05, -.03, .03); wake(); const code = w[0] > 0 && onCode(w) >= 0; hit.style.cursor = code ? "pointer" : ""; const d = Math.abs(w[1]) < .56 && Math.abs(w[0]) > .70 && Math.abs(w[0]) < 1.05 && !code ? Math.sign(w[0]) : 0; if (hover && hover.dir !== d) { letGo(hover); hover.to = hover.dir > 0 ? 0 : 1; hover = null; } if (d && !hover && !fly.length && !calm) { const f = lift(d, w[1] > 0 ? 1 : -1); if (f) { f.peek = true; f.goal = d > 0 ? .042 : .958; hover = f; wake(); } } if (hover) hover.g += ((w[1] > 0 ? 1 : -1) - hover.g) * .15; }
  hit.addEventListener("pointerleave", () => { yawTo = 0; if (hover) { letGo(hover); hover.to = hover.dir > 0 ? 0 : 1; hover = null; } wake(); });
  hit.addEventListener("dragstart", e => e.preventDefault());

  /* ---------- the voices, and the sound of paper ---------- */
  let on = -1, level = 0, ac = null, air = null, band = null; const vo = new Audio(); vo.preload = "none"; const voicing = () => on >= 0 && !vo.paused;
  const hush = () => { if (on < 0) return; on = -1; vo.pause(); caption(true); wake(); };
  function say(i) { if (!W[i].s) return; if (on === i) return hush(); on = i; O.onvoice?.(); vo.src = W[i].s; vo.play().catch(() => { on = -1; caption(true); }); caption(true); wake(); }
  vo.addEventListener("ended", () => { on = -1; caption(true); wake(); });
  function sound() { if (ac) { if (ac.state === "suspended") ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); let k = 0; for (let i = 0; i < d.length; i++) { k = k * .6 + (Math.random() * 2 - 1) * .4; d[i] = k * (.55 + .45 * Math.random()); } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; band = ac.createBiquadFilter(); band.type = "bandpass"; band.Q.value = .7; band.frequency.value = 2200; air = ac.createGain(); air.gain.value = 0; s.connect(band).connect(air).connect(ac.destination); s.start(); } catch (e) { ac = null; } }
  const rustle = f => { if (!air || !touched) return; const v = Math.min(1, Math.abs(f.v) / 3); air.gain.setTargetAtTime(f.peek ? 0 : v * v * .075, ac.currentTime, .03); band.frequency.setTargetAtTime(1500 + 2600 * v, ac.currentTime, .05); };
  const thump = f => { if (!air) return; air.gain.setTargetAtTime(0, ac.currentTime, .035); if (!touched || f.peek) return; const g = ac.createGain(), o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(130, ac.currentTime); o.frequency.exponentialRampToValueAtTime(58, ac.currentTime + .08); g.gain.setValueAtTime(.05, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0004, ac.currentTime + .13); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .15); };

  /* ---------- the words again as real text: to read on a phone, and for anyone who can't see the book ---------- */
  const cap = el("div", "fb-n"), arrow = (d, n) => { const b = el("button", "fb-a"); b.type = "button"; b.setAttribute("aria-label", n); b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d > 0 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`; b.addEventListener("click", () => { touched = true; rootHint(); sound(); turn(d); }); return b; }, prev = arrow(-1, "Turn back a page"), next = arrow(1, "Turn the page"), mid = el("div", "fb-m"), name = el("strong"), play = el("button", "b q s"), text = el("div", "fb-t"), t1 = el("p"), t2 = el("p"); play.type = "button"; mid.setAttribute("aria-live", "polite"); mid.append(name, play); text.append(t1, t2); cap.append(prev, mid, next); play.addEventListener("click", () => { touched = true; rootHint(); say(+play.dataset.i); });
  function caption(same) { const r = right(), i = r > 0 && r <= N ? r - 1 : -1, p = W[i]; prev.disabled = left() < 0 && !fly.length; next.disabled = r < 0; play.hidden = !p || !p.s; if (p) { play.dataset.i = i; play.textContent = on === i ? "Stop" : p.smp ? "Hear a sample voice" : `Hear ${p.n}`; } if (same) return; O.onpage?.(i); name.textContent = p ? "" : r === 0 ? `${G.a} & ${G.b}` : r === N + 1 ? "Room for your own words" : r < 0 ? "The last page" : ""; name.hidden = !!p && !!p.s; if (p && !p.s) name.textContent = p.n; t1.textContent = p ? p.t || p.x : ""; t1.lang = p && /[\u0900-\u097f]/.test(p.t || "") ? "hi" : ""; t2.textContent = p && p.t ? p.x : ""; }
  const hint = el("p", "fb-i", O.hint || "Take a corner and turn the page"), rootHint = () => { hint.classList.add("off"); window.tell?.("flip"); };

  root.setAttribute("role", "group"); root.setAttribute("aria-label", "A book you can turn page by page"); root.append(cv, hit); root.after(hint, cap, text); cap.addEventListener("keydown", e => { if (e.key === "ArrowRight") next.click(); if (e.key === "ArrowLeft") prev.click(); });
  const parts = [cv, hit, hint, cap, text]; cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ready = false; hush(); root.classList.remove("on"); for (const x of parts) x.hidden = true; }); cv.addEventListener("webglcontextrestored", () => { for (const x of parts) x.remove(); flipBook(root, G, { ...O, start: Math.max(1, side.filter(k => k === 1).length) }); });

  /* ---------- ready, then it turns its first page by itself ---------- */
  const all = W.map(p => p.n + p.t + p.x).join("") + G.a + G.b + G.place + "0123456789:&’,. Hear it in own voice star is A sample";
  const svg = new Image(), load = Promise.all([document.fonts.load("20px Rozha", all), document.fonts.load("20px Tiro", all), new Promise(r => { svg.onload = svg.onerror = r; svg.src = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="1100" height="1100">${cardArt({ ...G, seats: W.map(p => p.seat) })}</svg>`], { type: "image/svg+xml" })); })]);
  for (let i = 0; i < (O.start || 0); i++) side[i] = 1;
  load.then(() => { art = svg.naturalWidth ? svg : null; ready = true; root.classList.add("on"); size(); caption(); new ResizeObserver(() => { if (root.clientWidth !== CW) size(); }).observe(root); new IntersectionObserver(q => { seen = q[0].isIntersecting; if (seen) wake(); else if (on >= 0) hush(); }, { rootMargin: "20% 0px" }).observe(root);
    const first = new IntersectionObserver(q => { if (!q[0].isIntersecting) return; first.disconnect(); setTimeout(() => { if (!touched && !fly.length) turn(1, 1.7, -.9); }, 500); }, { threshold: .75 }); if ((!O.start || O.arrive) && !calm) first.observe(root); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); });
  /* the same people with newer words: only the pages are drawn again */
  const update = P => { let same = true; P.forEach((p, i) => { if (JSON.stringify(p) !== JSON.stringify(W[i])) { same = false; if (on === i && p.s !== W[i].s) hush(); W[i] = p; } }); if (same) return; const all = P.map(p => p.n + p.t + p.x).join(""); Promise.all([document.fonts.load("20px Rozha", all), document.fonts.load("20px Tiro", all)]).then(() => { if (!ready) return; drop(); caption(); dirty = true; wake(); }); };
  const close = () => { hush(); ready = false; for (const x of parts) x.remove(); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
  return { update, close, page: () => { const r = right(); return r > 0 && r <= N ? r - 1 : -1; }, turn, say, state: () => ({ right: right(), left: left(), fly: fly.map(f => ({ i: f.i, t: +f.t.toFixed(3), q: +f.q.toFixed(2) })), on, pages: L, textures: TX.size }), proj };
};
