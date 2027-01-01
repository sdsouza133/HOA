/* The night sky behind every page. Real stars for a real place and minute; names, people and voices light up in it. */
window.makeSky = function (cv, opt = {}) {
  const A = Astronomy, R = Math.PI / 180, calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
  const c = cv.getContext("2d"), S = { mode: "drift", min: opt.min ?? 1290, people: [], sel: -1, level: 0, onhour: null };
  let W = 0, H = 0, K = 1, RR = 1, T0 = 0, A2 = [0, 0, 0], ST = [], LN = [], NM = [], BD = {}, city = DATA.cities[opt.city ?? 0], lat = city[1], lon = city[2], L = 0, sl = 0, co = 1, drift = 0, disc = 0, seen = true, dim = 0;
  const cam = { x: 0, y: 0, k: 1, cy: .5 }, want = { x: 0, y: 0, k: 1, cy: .5 };

  /* ---------- where everything stands ---------- */
  function when(y, m, d) {
    T0 = PT.toUTC(y, m, d, 0, 0, city[3]).getTime();
    const t = A.MakeTime(new Date(T0 + 432e5)), yr = t.ut / 365.25, ob = new A.Observer(city[1], city[2], 0);
    const q = (ra, de) => { const a = ra * R, e = de * R, r = (ra + yr * (3.075 + 1.3362 * Math.sin(a) * Math.tan(e)) * 15 / 3600) * R, f = (de + yr * 20.043 * Math.cos(a) / 3600) * R; return [r, Math.sin(f), Math.cos(f)]; };
    ST = []; for (let i = 0; i < DATA.stars.length; i += 3) ST.push([...q(DATA.stars[i], DATA.stars[i + 1]), DATA.stars[i + 2]]);
    LN = DATA.lines.map(s => { const o = []; for (let i = 0; i < s.length; i += 2) o.push(q(s[i], s[i + 1])); return o; });
    A2 = q(201.306, 54.988);
    NM = [...NAMED.map(([n, a, e, m]) => ({ n, e: q(a, e), m })), ...ST.filter(s => s[3] < 3.6).map(s => ({ n: "", e: s, m: s[3] + 3 }))];
    BD = {}; for (const n of ["Sun", "Moon", "Venus", "Jupiter", "Mars"]) { const p = [0, 1440].map(m => A.Equator(n, A.MakeTime(new Date(T0 + m * 6e4)), ob, true, true)); let d = p[1].ra - p[0].ra; if (d < -12) d += 24; if (d > 12) d -= 24; BD[n] = [p[0].ra * 15 * R, d * 15 * R, p[0].dec * R, (p[1].dec - p[0].dec) * R]; }
  }
  const lst = (m, lo) => (A.SiderealTime(A.MakeTime(new Date(T0 + m * 6e4))) * 15 + lo) * R;
  const at = (e, l = L, s = sl, k = co) => { const q = l - e[0], z = e[1] * s + e[2] * k * Math.cos(q); return [e[2] * Math.sin(q), e[1] * k - e[2] * s * Math.cos(q), z]; };
  const body = (n, m) => { const b = BD[n], f = m / 1440, d = b[2] + b[3] * f; return at([b[0] + b[1] * f, Math.sin(d), Math.cos(d)]); };
  const prj = v => [v[0] / (1 + v[2]), -v[1] / (1 + v[2])], scr = p => [(p[0] - cam.x) * cam.k * RR + W / 2, (p[1] - cam.y) * cam.k * RR + H * cam.cy];
  const sep = (a, b) => Math.acos(cl(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) / R;

  /* ---------- one bright star for each person ---------- */
  let seats = [];
  function seat() {
    const s = Math.sin(city[1] * R), k = Math.cos(city[1] * R), l = lst(S.min, city[2]);
    const all = pickSeats(NM.map(o => ({ n: o.n, m: o.m, v: at(o.e, l, s, k) })), at(A2, l, s, k));
    seats = S.people.map((p, i) => all[p.seat ?? i]);
  }
  const links = () => { const lit = S.people.map((p, i) => i).filter(i => S.people[i].sent && seats[i]), E = []; if (lit.length < 2) return E; const inn = [lit[0]]; while (inn.length < lit.length) { let b = null; for (const i of inn) for (const j of lit) { if (inn.includes(j)) continue; const d = sep(seats[i].v, seats[j].v); if (!b || d < b[0]) b = [d, i, j]; } E.push([b[1], b[2]]); inn.push(b[2]); } return E; };
  let edges = [];

  /* ---------- names written in stars ---------- */
  let dust = [], words = "";
  function write(t, y = .36) {
    words = t; S.wy = y; const n = W < 700 ? 1000 : 1300;
    while (dust.length < n) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * RR; dust.push({ x: W / 2 + Math.cos(a) * q, y: H / 2 + Math.sin(a) * q, vx: 0, vy: 0, r: .5 + Math.random() * 1.3, tw: Math.random() * 6.283, o: 0 }); }
    let pts = [];
    if (t.trim() && W) {
      const o = document.createElement("canvas"), q = o.getContext("2d", { willReadFrequently: true }), rows = W < 700 && t.includes(" & ") ? t.split(/ (?=& )/) : [t]; o.width = W; o.height = Math.round(H * .8);
      let f = Math.min(W * .27, H * (rows.length > 1 ? .15 : .2), 200); q.font = `${f}px Rozha`; const w = Math.max(...rows.map(s => q.measureText(s).width)); if (w > W * .86) f *= W * .86 / w;
      q.font = `${f}px Rozha`; q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = "#fff"; rows.forEach((s, i) => q.fillText(s, W / 2, H * y + (i - (rows.length - 1) / 2) * f * 1.02));
      const D = q.getImageData(0, 0, o.width, o.height).data, g = Math.max(2, Math.round(f / 46)); for (let y = 0; y < o.height; y += g) for (let x = 0; x < o.width; x += g) if (D[(y * o.width + x) * 4 + 3] > 130) pts.push([x + (Math.random() - .5) * g * .9, y + (Math.random() - .5) * g * .9]);
      for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    }
    dust.forEach((p, i) => { if (pts.length) { const t = pts[i % pts.length]; p.tx = t[0]; p.ty = t[1]; p.on = true; } else { const a = Math.random() * 6.283, q = RR * (.6 + Math.random() * .6); p.on = false; p.tx = W / 2 + Math.cos(a) * q; p.ty = H / 2 + Math.sin(a) * q; } });
  }

  /* ---------- drawing ---------- */
  const dot = (x, y, r, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const halo = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const rad = () => (opt.radius ? opt.radius(W, H) : Math.min(W * .45, H * .31)) / RR;
  function aim(now) {
    const people = S.mode === "people" || S.mode === "one";
    if (S.mode === "one" && seats[S.sel]) { const p = prj(seats[S.sel].v); Object.assign(want, { x: p[0], y: p[1], k: rad() * 3.4, cy: opt.oneY ? opt.oneY(W, H) : .36 }); }
    else Object.assign(want, { x: 0, y: 0, k: people ? rad() : 1, cy: people ? (opt.cy ? opt.cy(W, H) : .42) : .5 });
    if (now) Object.assign(cam, want);
  }
  function size() { const r = cv.getBoundingClientRect(); if (!r.width || (r.width === W && r.height === H)) return; W = r.width; H = r.height; K = Math.min(devicePixelRatio || 1, 2); cv.width = W * K; cv.height = H * K; RR = Math.hypot(W, H) * .56; aim(true); if (words) write(words, S.wy); if (ST.length) paint(performance.now()); opt.onsize && opt.onsize(); }

  function paint(now) {
    const day = S.mode === "turn", sun = day ? body("Sun", S.min) : [0, 0, -.6], sa = Math.asin(sun[2]) / R, dk = cl((-sa - 1) / 13), dl = cl((sa + 3) / 14);
    c.setTransform(K, 0, 0, K, 0, 0); c.globalAlpha = 1;
    const b = [[9, 40, 20], [6, 74, 14], [17, 122, 34]].map(([n, d, u]) => mix(n, d, dl) + u * (1 - dk) * (1 - dl)), g = c.createRadialGradient(W / 2, H * cam.cy, 0, W / 2, H * cam.cy, RR * 1.05);
    g.addColorStop(0, `rgb(${b.map(v => v * 1.3 | 0)})`); g.addColorStop(1, `rgb(${b.map(v => v * .5 | 0)})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (day && sa > -17 && sa < 24) { const [x, y] = scr(prj(sun)), q = c.createRadialGradient(x, y, 0, x, y, RR * .9), w = cl(1 - Math.abs(sa + 2) / 17); q.addColorStop(0, `rgba(255,176,108,${.9 * w})`); q.addColorStop(.3, `rgba(222,98,92,${.4 * w})`); q.addColorStop(1, "rgba(222,98,92,0)"); c.fillStyle = q; c.fillRect(0, 0, W, H); }
    if (day && sun[2] > -.02) { const [x, y] = scr(prj(sun)); halo(x, y, Math.max(120, RR * .22), "255,232,190", .75); dot(x, y, Math.max(15, RR * .026), "#fff3d9", 1); }
    const vis = Math.max(.3, dk), HR = cam.k * RR, [ox, oy] = scr([0, 0]);
    if (disc > .01) { const f = c.createRadialGradient(ox, oy, HR * .2, ox, oy, HR); f.addColorStop(0, `rgba(38,26,70,${.55 * disc})`); f.addColorStop(1, `rgba(14,9,30,${.75 * disc})`); c.globalAlpha = 1; c.fillStyle = f; c.beginPath(); c.arc(ox, oy, HR, 0, 7); c.fill(); c.strokeStyle = `rgba(224,162,124,${.5 * disc})`; c.lineWidth = 1.2; c.stroke(); }
    c.strokeStyle = `rgba(255,236,214,${.17 * vis * (1 - .35 * disc) * (1 - .5 * dim)})`; c.lineWidth = .9; c.beginPath(); const low = -.55 + .55 * disc;
    for (const s of LN) { let p = 0; for (const q of s) { const v = at(q), n = v[2] > low ? scr(prj(v)) : 0; if (p && n) c.moveTo(...p), c.lineTo(...n); p = n; } } c.stroke();
    const named = dust.length && dust[0].on, zk = Math.min(2.1, Math.pow(Math.max(1, cam.k), .3)) * mix(1, .72, disc); c.fillStyle = "#fff";
    for (const s of ST) { const v = at(s); if (v[2] < (disc > .5 ? .01 : -.05)) continue; const [x, y] = scr(prj(v)); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; c.globalAlpha = (s[3] < 2.6 ? 1 : .7) * vis * (named ? .38 : 1) * (1 - .5 * dim); c.beginPath(); c.arc(x, y, Math.max(.42, (5.4 - s[3]) * .42) * zk, 0, 7); c.fill(); }
    if (day) { const m = body("Moon", S.min); if (m[2] > -.02) { const [x, y] = scr(prj(m)), q = Math.max(11, RR * .02); dot(x, y, q * 2.3, "rgb(255,249,232)", .14); dot(x, y, q, "#fff6e2", 1); } for (const n of ["Venus", "Jupiter", "Mars"]) { const v = body(n, S.min); if (v[2] < .02) continue; const [x, y] = scr(prj(v)); dot(x, y, 3.4, "#ffcf8a", Math.max(.5, dk)); } }
    c.globalAlpha = 1;
    if (disc > .2) {
      c.lineCap = "round"; for (const e of edges) { const a = scr(prj(seats[e[0]].v)), z = scr(prj(seats[e[1]].v)), t = sm(e.t), q = [mix(a[0], z[0], t), mix(a[1], z[1], t)]; for (const [w, al] of [[6, .15], [1.5, .7]]) { c.strokeStyle = `rgba(255,214,160,${al * disc * (1 - .5 * dim)})`; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...q); c.stroke(); } }
      S.people.forEach((p, i) => {
        const s = seats[i]; if (!s) return; const [x, y] = scr(prj(s.v)), on = S.sel === i, pu = .5 + .5 * Math.sin(now / 900 + i * 1.7), al = (on ? 1 : 1 - .6 * dim) * disc * cl((now - (p.born || 0)) / 500), lit = p.glow ?? (p.sent ? 1 : 0), lv = on ? S.level : 0, z = (on ? 5.4 : 3.8) * (1 + .5 * lv);
        if (lit < .99) { c.globalAlpha = (.5 + .3 * pu) * al * (1 - lit); c.strokeStyle = "#ffdcb4"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, on ? 12 : 7.5, 0, 7); c.stroke(); dot(x, y, 1.8, "#ffdcb4", .8 * al * (1 - lit)); }
        const heat = Math.max(lit, lv); if (heat > .01) { halo(x, y, z * (6 + 2 * pu + 9 * lv + 22 * (p.flash || 0)), "255,214,156", (.45 + .25 * pu + .3 * lv) * heat * al); dot(x, y, z * heat, "#fffaf0", al); }
        if (on && lv > .02) for (let q = 0; q < 3; q++) { const w = (now / 1400 + q / 3) % 1; c.globalAlpha = 1; c.strokeStyle = `rgba(255,206,150,${(1 - w) * .5 * lv})`; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, 70 + w * Math.min(W * .3, 130), 0, 7); c.stroke(); }
      });
    }
    for (const p of dust) { if (p.o < .01) continue; c.globalAlpha = p.o * (.68 + .32 * Math.sin(now / 700 + p.tw)); c.fillStyle = "#ffe7cf"; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }

  let last = 0, pull = null;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1e3) || 0; last = now; if (!seen || !W || opt.paused?.()) return;
    const f = v => calm ? 1 : 1 - Math.exp(-dt * v), people = S.mode === "people" || S.mode === "one";
    if (S.mode === "drift" && !calm) drift += dt * 1.6;
    if (pull !== null) { S.min = mix(S.min, pull, f(2.4)); if (Math.abs(S.min - pull) < .6) { S.min = pull; pull = null; } S.onhour && S.onhour(S.min); }
    lat = mix(lat, city[1], f(1.6)); lon = mix(lon, city[2], f(1.6)); L = lst(S.min + (S.mode === "drift" ? drift : 0), people ? city[2] : lon); const la = people ? city[1] : lat; sl = Math.sin(la * R); co = Math.cos(la * R);
    aim(); const z = f(2.4); cam.k = Math.exp(mix(Math.log(cam.k), Math.log(want.k), z)); for (const k of ["x", "y", "cy"]) cam[k] = mix(cam[k], want[k], z);
    disc = mix(disc, people ? 1 : 0, f(2.4)); dim = mix(dim, S.mode === "one" ? 1 : 0, f(3));
    for (const e of edges) e.t = Math.min(1, (e.t || 0) + (calm ? 1 : dt / 1.3));
    for (const p of S.people) { p.glow = mix(p.glow ?? 0, p.sent ? 1 : 0, f(2.6)); if (p.flash) p.flash = Math.max(0, p.flash - dt / 1.2); }
    for (const p of dust) { const w = p.on ? 1 : 0; p.o = mix(p.o, w, f(w ? 2.2 : 1.5)); if (calm) { p.x = p.tx; p.y = p.ty; } else { p.vx += ((p.tx - p.x) * 20 - p.vx * 7.2) * dt; p.vy += ((p.ty - p.y) * 20 - p.vy * 7.2) * dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
    paint(now); opt.onframe && opt.onframe(now);
  }

  const setPeople = list => { S.people = list.map(p => { const o = S.people.find(q => (q.id && q.id === p.id) || (!p.id && q.n === p.n)); return { ...(o || { born: performance.now() }), ...p }; }); const old = edges; seat(); edges = links().map(e => { e.t = old.find(o => o[0] === e[0] && o[1] === e[1])?.t || 0; return e; }); };
  let drag = null;
  cv.addEventListener("pointerdown", e => { if (S.mode !== "turn") return; pull = null; drag = { x: e.clientX, m: S.min }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!drag) return; const m = drag.m + (e.clientX - drag.x) * 400 / Math.min(430, W * .62); S.min = ((Math.round(m) % 1440) + 1440) % 1440; S.onhour && S.onhour(S.min); });
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => { drag = null; });
  if (!opt.still) { new ResizeObserver(size).observe(cv); document.addEventListener("visibilitychange", () => { seen = !document.hidden; }); }
  const now = new Date(); when(opt.y || now.getFullYear(), opt.m || now.getMonth() + 1, opt.d || now.getDate()); size(); if (!opt.still) requestAnimationFrame(frame);
  document.fonts.load("80px Rozha").then(() => { if (words) write(words, S.wy); });
  return {
    S, write, setPeople, seat, calm, spot: i => seats[i] ? scr(prj(seats[i].v)) : null, star: i => seats[i]?.n || "",
    mode(m, sel = -1) { S.mode = m; S.sel = sel; }, city(i) { city = DATA.cities[i]; }, date(y, m, d) { when(y, m, d); }, hour(m, ease) { if (ease && !calm) pull = m; else { pull = null; S.min = m; S.onhour && S.onhour(m); } },
    plan: () => { const l = lst(S.min, city[2]), a = Math.sin(city[1] * R), k = Math.cos(city[1] * R); return { dots: seats.slice(0, S.people.length).map(o => prj(o.v)), edges, small: ST.filter(q => q[3] < 4.4).map(q => [at(q, l, a, k), q[3]]).filter(q => q[0][2] > .02).map(([v, m]) => [...prj(v), m]) }; },
    flash(i) { if (S.people[i]) S.people[i].flash = 1; }, size, snap() { aim(true); disc = S.mode === "people" ? 1 : 0; }, still: () => Math.abs(cam.k - want.k) < want.k * .012
  };
};
window.clock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
window.MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
window.PAGE = JSON.parse(document.getElementById("data")?.textContent || "{}");
/* soft bell for the moments that matter; only after a touch */
window.bell = (() => { let ac = null; return (notes, gap = .11, v = .1) => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); notes.forEach((f, i) => [1, 2.01, 3.02].forEach((h, k) => { const t = ac.currentTime + i * gap, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v / (1 + k * 2.2), t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + 2.4 / (1 + k * .6)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 2.6); })); } catch (e) { } }; })();
/* names pinned to stars, kept from covering each other */
window.pinNames = function (sky, box, make) {
  let B = [], laid = "";
  return {
    set(list) { box.innerHTML = ""; laid = ""; B = list.map((p, i) => { const b = make(p, i); b.classList.add("pp"); box.append(b); return b; }); },
    place() {
      if (!B.length) return; const calmNow = sky.S.mode === "people" && sky.still(); if (sky.S.mode !== "people") laid = ""; box.classList.toggle("near", calmNow || (laid !== "" && sky.S.mode === "people")); const P = B.map((_, i) => sky.spot(i)); B.forEach((b, i) => { b.hidden = !P[i]; if (P[i]) b.style.transform = `translate(${P[i][0].toFixed(1)}px,${P[i][1].toFixed(1)}px)`; });
      const W = innerWidth, key = W + "x" + innerHeight + B.length; if (laid === key || !calmNow) return; laid = key; const T = [];
      P.forEach((p, i) => { if (!p) return; const s = B[i].querySelector("span"), w = s.offsetWidth / 2 + 3, bx = u => [p[0] - w, p[1] + (u ? -34 : 12), p[0] + w, p[1] + (u ? -12 : 34)], hit = q => T.filter(k => q[0] < k[2] && q[2] > k[0] && q[1] < k[3] && q[3] > k[1]).length + P.filter((k, j) => k && j !== i && k[0] > q[0] - 6 && k[0] < q[2] + 6 && k[1] > q[1] - 6 && k[1] < q[3] + 6).length, d = bx(0), u = bx(1), up = hit(u) < hit(d), q = up ? u : d; B[i].classList.toggle("up", up); T.push(q); s.style.marginLeft = (q[0] < 6 ? 6 - q[0] : q[2] > W - 6 ? W - 6 - q[2] : 0) + "px"; });
    }, all: () => B
  };
};
