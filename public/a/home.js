{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, wait = ms => new Promise(r => setTimeout(r, ms));
  const DEMO = [["nani", "Nani", "“मेरी प्यारी ईरा, मेरे नील। हमेशा हँसते रहो, और एक दूसरे का हाथ कभी मत छोड़ना।”", "My darling Ira, my Neel. Always keep laughing, and never let go of each other’s hand."], ["dada", "Dada ji", "“Fifty-two years with your Dadi, and this is all I know. Make her tea first. Argue after.”", ""], ["riya", "Riya", "“You still have my blue lehenga. You know what? Keep it.”", ""], ["kabir", "Kabir", "“You swore you would never dance at a wedding. Brother, we have video.”", ""], ["mummy", "Mummy", "“ईरा बेटा, घर में सब तुम्हारा इंतज़ार कर रहे हैं।”", "Ira beta, everyone at home is waiting for you."]];
  const F = PAGE.film || { a: "Ira", b: "Neel", city: 0, place: "Toronto", y: 2027, m: 5, d: 16, min: 1284, voices: DEMO.map((q, i) => ({ n: q[1], t: q[2].replace(/[“”]/g, ""), x: q[3], i, s: `/a/s/demo-${q[0]}.m4a`, e: PAGE.demo[q[0]] })) }, V = F.voices, own = !!PAGE.film, pair = `${F.a} & ${F.b}`, future = new Date(F.y, F.m - 1, F.d) > new Date();
  try { const k = JSON.parse(localStorage.getItem("my-sky") || "null"); if (k && $("#go") && /^[a-z0-9]{20}$/.test(k.g)) { const a = $("#go"); a.href = "/g/" + k.g; a.textContent = `${k.a} & ${k.b}`; a.setAttribute("aria-label", `Back to the sky for ${k.a} and ${k.b}`); } } catch (e) { }

  /* ---------- the film: where each part starts, in screen heights ---------- */
  const T = { box: .75, open: 1.35, zoom: 2.55, names: 3.05, turn: 4.05, ring: 5.65, v: 6.35, step: .98 }, N = V.length; T.fin = T.v + N * T.step; T.end = T.fin + 1.05;
  const film = $("#film"), pin = $("#pin"); film.style.height = `calc(${(T.end + 1) * 100}svh)`;
  let p = 0, scene = "", hidden = false, on = -1, t0 = 0;
  let Q = [], part = 0;
  const sky = makeSky($("#sky"), { city: F.city, y: F.y, m: F.m, d: F.d, min: 1290, radius: (w, h) => Math.min(w * .43, h * (w < 700 ? .23 : .275)), cy: (w) => w < 700 ? .38 : .385, oneY: (w) => w < 700 ? .3 : .33, paused: () => hidden, onframe() { names.place(); if (!sky) return; const e = on >= 0 ? V[on].e : ""; if (on >= 0 && Q.length > 1) { const k = Math.min(Q.length - 1, Math.floor((snd && vo.duration ? vo.currentTime / vo.duration : (performance.now() - t0) / 50 / (e.length || 1)) * Q.length)); if (k !== part && k >= 0) { part = k; $("#sq").textContent = Q[k].t; $("#sx").textContent = Q[k].x; } } sky.S.level = on < 0 ? 0 : snd && !vo.paused ? +(e[Math.floor(vo.currentTime * 20)] || 0) / 9 : snd ? 0 : +(e[Math.floor((performance.now() - t0) / 50)] || 0) / 11; } });
  const names = pinNames(sky, $("#ppl"), (q, i) => { const b = document.createElement("button"), s = document.createElement("span"); b.type = "button"; s.textContent = q.n; b.append(s); b.setAttribute("aria-label", `Hear ${q.n}`); b.addEventListener("click", () => { sound(true); on = i; sky.S.sel = i; voice(i); }); return b; }); names.set(V);
  const folk = k => sky.setPeople(V.map((q, i) => ({ id: "v" + i, n: q.n, seat: q.i, sent: i < k })));

  /* ---------- the box ---------- */
  const fc = $("#box"), fx = fc.getContext("2d"), fr = $("#fr"); let im = [], cur = -1;
  const esc = PT.esc, long = `${F.place}, ${F.d} ${MONTHS[F.m - 1]} ${F.y}, ${clock(F.min)}`; $("#lay").innerHTML = '<svg viewBox="0 0 2000 2000"><defs><path id="la" d="M210,1000a790,790 0 0 1 1580,0"/><path id="ld" d="M160,1000a840,840 0 0 0 1680,0"/></defs><text font-size="' + Math.min(96, 1650 / (pair.length * .58)).toFixed(0) + '" font-family="Rozha" fill="#1b0c0a" letter-spacing="6"><textPath href="#la" startOffset="50%" text-anchor="middle">' + esc(pair) + '</textPath></text><text font-size="50" font-family="Tiro" fill="#1b0c0a" letter-spacing="4"><textPath href="#ld" startOffset="50%" text-anchor="middle">' + esc(long) + '</textPath></text></svg>';
  function quad(p, s) { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, d = y1 - y2, e = y3 - y2, f = y0 - y1 + y2 - y3, D = a * e - b * d, g = (c * e - b * f) / D, h = (a * f - c * d) / D; return `matrix3d(${[(x1 - x0 + g * x1) / s, (y1 - y0 + g * y1) / s, 0, g / s, (x3 - x0 + h * x3) / s, (y3 - y0 + h * y3) / s, 0, h / s, 0, 0, 1, 0, x0, y0, 0, 1].map(v => v.toFixed(9)).join()})`; }
  const H = () => pin.clientHeight, fit = () => { const w = innerWidth, h = H(), fw = Math.max(Math.min(w * .92, h * 1.12), Math.min(w * 1.5, h * .9)), fh = fw * .75, k = Math.min(devicePixelRatio || 1, 2); fr.style.width = fw + "px"; fr.style.height = fh + "px"; fc.width = Math.min(1260, fw * k); fc.height = fc.width * .75; $("#lay").style.transform = quad(BOX.quad.map(q => [q[0] * fw, q[1] * fh]), 1000); cur = -1; draw(); };
  const load = () => { if (!im.length) im = BOX.frames.map(u => { const i = new Image(); i.onload = () => { cur = -1; draw(); }; i.src = u; return i; }); };

  /* ---------- what's on screen at each point of the scroll ---------- */
  const show = (e, o, y = 0) => { e.style.opacity = o.toFixed(3); e.style.visibility = o > .01 ? "visible" : "hidden"; e.style.transform = y ? `translateY(${y.toFixed(1)}px)` : ""; }, band = (a, z, f = .16) => Math.min(cl((p - a) / f), cl((z - p) / f)), CAP = $$(".cap");
  function enter(s) {
    if (s === scene) return; scene = s; $("#ppl").classList.toggle("on", s === "ring" || s === "fin");
    if (s === "sky") { sky.write(""); sky.S.min = 1290; sky.mode("drift"); } else if (s === "names") { sky.S.min = 1290; sky.mode("drift"); sky.write(pair, .4); } else if (s === "turn") { sky.write(""); sky.mode("turn"); } else if (s === "ring") { sky.write(""); sky.S.min = F.min; folk(0); sky.mode("people"); } else if (s === "fin") { sky.write(""); sky.S.min = F.min; folk(N); sky.mode("people"); }
    if (/^v/.test(s)) { const i = +s.slice(1), new1 = !(sky.S.people[i] && sky.S.people[i].sent); sky.write(""); sky.S.min = F.min; folk(i + 1); sky.mode("one", i); if (new1) sky.flash(i); $("#sn").textContent = V[i].smp ? `A sample voice, until ${V[i].n} speaks` : V[i].t ? V[i].n : ""; Q = partsOf(V[i]); part = 0; $("#sq").textContent = V[i].t ? Q[0].t : V[i].n; $("#sq").lang = /[\u0900-\u097f]/.test(V[i].t) ? "hi" : "en"; $("#sx").textContent = Q[0].x; on = i; t0 = performance.now(); if (snd) voice(i); } else { on = -1; if (said) hush(); }
  }
  function draw() {
    const r = film.getBoundingClientRect(), h = H(); p = -r.top / h; $("#hd")?.classList.toggle("solid", p > T.end + .4); hidden = r.bottom < 0 || (p > T.open + .1 && p < T.zoom + .1); if (r.bottom < -h * .5) { if (on >= 0 || !vo.paused) { on = -1; hush(); } stopFilm(); duck(true); return; } duck(false);
    if (p > .1) load();
    show($("#hero"), cl(1 - (p - .3) / .35), -cl(p / .7) * 60);
    const bo = p < T.zoom ? cl((p - T.box) / .3) : 1 - cl((p - T.zoom - .2) / .3), z = cl((p - T.zoom) / .55); show($("#boxw"), bo); if (bo > 0 && im.length) { const o = cl((p - T.open) / (T.zoom - T.open - .15)), i = Math.round(sm(o) * (im.length - 1)), m = im[i]; if (i !== cur && m.complete && m.naturalWidth) { fx.drawImage(m, 0, 0, fc.width, fc.height); cur = i; } $("#lay").style.opacity = cl((i - 17) / 6) * .86; fr.style.transform = z ? `scale(${Math.exp(z * z * 2.2).toFixed(4)})` : ""; }
    const B = [[T.box + .08, T.open + .1], [T.open + .55, T.zoom + .1], [T.names + .2, T.turn - .05], [T.turn + .1, T.ring - .05], [T.ring + .1, T.v - .05]]; CAP.forEach((c, i) => show(c, band(...B[i])));
    if (p < T.zoom + .1) enter("sky"); else if (p < T.turn) enter("names"); else if (p < T.ring) enter("turn"); else if (p < T.v) enter("ring"); else if (p < T.fin) enter("v" + Math.min(N - 1, Math.floor((p - T.v) / T.step))); else enter("fin");
    if (scene === "turn") { const m = F.min - 209 + 209 * sm((p - T.turn - .12) / (T.ring - T.turn - .45)); sky.S.min = m; $("#ck").textContent = clock(m); }
    if (/^v/.test(scene)) { const i = +scene.slice(1), a = T.v + i * T.step; show($("#say"), Math.min(cl((p - a - .06) / .14), cl((a + T.step - p) / .12))); } else show($("#say"), 0); show($("#fin"), cl((p - T.fin - .25) / .3)); $("#ctl").hidden = p < .35 || p > T.fin + .1; $("#note").style.opacity = p > .35 && p < T.box ? 0 : 1;
  }
  let tick = 0; addEventListener("scroll", () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; draw(); }); }, { passive: true }); addEventListener("resize", fit); new ResizeObserver(fit).observe(pin);

  /* ---------- sound ---------- */
  let snd = false, ac = null, bed = null, said = null, tune = null, touched = false; const vo = new Audio(), got = new Map(), asked = new Map(); vo.preload = "auto";
  /* files are fetched before they're needed, so a press is answered at once */
  const early = u => { if (u && !asked.has(u)) asked.set(u, fetch(u).then(r => r.ok ? r.blob() : Promise.reject()).then(b => got.set(u, URL.createObjectURL(b))).catch(() => asked.delete(u))); }, song = () => tune ||= fetch("/a/bed.m4a").then(r => r.arrayBuffer()).catch(() => { tune = null; });
  addEventListener("load", () => setTimeout(() => { if (navigator.connection?.saveData) return; song(); early(V[0].s); }, 600));
  /* phones only allow sound that begins inside a real tap, so the player and the music are both opened here, before anything waits */
  function sound(v) {
    snd = v; try { localStorage.setItem("quiet", v ? "" : "1"); } catch (e) { }
    if (v) { if (!touched) { touched = true; if (!vo.src) { vo.src = "/a/s/hush.m4a"; vo.play().catch(() => { }); } }
      if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); bed = ac.createGain(); bed.gain.value = 0; bed.connect(ac.destination); song().then(b => ac.decodeAudioData(b)).then(b => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(bed); s.start(); level(); }).catch(() => { }); } catch (e) { ac = bed = null; }
      if (ac && ac.state !== "running") ac.resume(); } else hush();
    $("#sd").textContent = v ? "Turn sound off" : "Turn sound on"; const m = $("#mu"); if (m) { m.setAttribute("aria-pressed", v); m.setAttribute("aria-label", v ? "Turn sound off" : "Turn sound on"); } level();
  }
  /* sound is on from the first tap anywhere, unless they switched it off before */
  { let no = false; try { no = localStorage.getItem("quiet") === "1"; } catch (e) { } if (!own && !no) { const first = e => { if (e.target.closest?.("#play,#pp,#sd,#mu,.ck,a,input,.fb,.fb-n")) return; for (const n of ["pointerup", "click"]) removeEventListener(n, first); if (!snd) sound(true); }; for (const n of ["pointerup", "click"]) addEventListener(n, first); } }
  let away = false; const level = () => { if (bed) bed.gain.setTargetAtTime(!snd || away ? 0 : vo.paused || vo.ended ? .45 : .07, ac.currentTime, vo.paused || vo.ended ? .9 : .25); }, duck = v => { if (v !== away) { away = v; level(); } }; for (const n of ["play", "pause", "ended"]) vo.addEventListener(n, level);
  function voice(i) { const w = { i }; w.done = new Promise(r => { w.end = r; }); said?.end(); said = w; vo.src = got.get(V[i].s) || V[i].s; early(V[i + 1]?.s); vo.play().catch(() => setTimeout(w.end, 4200)); } function hush() { vo.pause(); said?.end(); said = null; } vo.addEventListener("ended", () => { if (scene === "fin") { on = -1; sky.S.sel = -1; } said?.end(); });

  /* a phone call pauses the voice, so the film stops with it instead of running on in silence */
  vo.addEventListener("pause", () => { if (run && said && !vo.ended) stopFilm(); });

  /* ---------- play it like a film: it scrolls itself and waits for every voice ---------- */
  let run = 0; const lab = () => { $("#pp").textContent = run ? "Pause" : "Play"; }, stopFilm = () => { if (run) { run = 0; lab(); } };
  const glide = (to, ms, id) => new Promise(done => { const a = p, s = performance.now(); (function f(n) { if (run !== id) return done(false); const t = cl((n - s) / ms); scrollTo({ top: film.offsetTop + (a + (to - a) * (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)) * H(), behavior: "instant" }); t < 1 ? requestAnimationFrame(f) : done(true); })(s); });
  async function playFilm() {
    const id = run = Math.random() + 1; lab(); const go = async (to, ms, stay = 0) => { if (run !== id) return false; if (to <= p + .02) return true; const ok = await glide(to, ms * cl((to - p) / 1.2, .35, 1), id); if (ok && stay) await wait(stay); return ok && run === id; };
    for (const s of [[T.open - .12, 1900, 500], [T.zoom - .02, 3000, 700], [T.names + .5, 1700, 1100], [T.ring - .3, 3800, 800], [T.ring + .4, 1200, 700]]) if (!await go(...s)) return;
    for (let i = 0; i < N; i++) { const at = T.v + i * T.step + .5; if (p > at + .3) continue; if (!await go(at, 1500)) return; for (let k = 0; scene !== "v" + i && k < 60; k++) await wait(50); if (run !== id) return; if (snd) { if (said?.i !== i || (vo.paused && !vo.ended)) voice(i); await Promise.race([said.done, wait(own ? 64000 : 17000)]); } else await wait(4200); if (run !== id) return; await wait(700); }
    if (await go(T.fin + .7, 2400) && run === id) stopFilm();
  }
  $("#play").addEventListener("click", async () => { window.tell?.("play"); load(); sound(true); playFilm(); }); $("#mu")?.addEventListener("click", () => { sound(!snd); if (snd && on >= 0) voice(on); }); $("#pp").addEventListener("click", () => run ? (stopFilm(), hush()) : playFilm()); $("#sd").addEventListener("click", () => { sound(!snd); if (snd && on >= 0) voice(on); });
  for (const n of ["wheel", "touchmove"]) addEventListener(n, stopFilm, { passive: true }); addEventListener("keydown", e => { if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key) && !/BUTTON|INPUT|SUMMARY/.test(document.activeElement.tagName)) stopFilm(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) { stopFilm(); vo.pause(); ac && ac.suspend(); } else ac && snd && ac.resume(); });

  /* ---------- what people say: dark until somebody has really said it ---------- */
  $("#where").textContent = `The real sky over ${F.place}, at the minute they ${future ? "marry" : "married"}`; if (own) { $("#fh").textContent = `${F.a} and ${F.b}`; document.title = pair; $("#bk").href = F.back; $("#play").addEventListener("click", () => document.documentElement.requestFullscreen?.().catch(() => { })); }
  if ($("#words")) { const R = PAGE.reviews || [], ex = new URLSearchParams(location.search).get("look") === "reviews", L = R.length ? R : ex ? [1, 2, 3].map(() => ({ t: "Their words go here, exactly as they wrote them.", n: "Example, not a real review", stars: 5 })) : [], D = $("#words"), XY = [[10, 44], [95, 18], [190, 40], [292, 12], [384, 34]], lit = L.length > 0;
    D.innerHTML = `<svg viewBox="0 0 394 60" aria-hidden="true">${XY.slice(1).map((q, i) => `<path d="M${XY[i]}L${q}" stroke="${lit ? "#ffd6a0" : "#ffffff2e"}" stroke-width="1.3"/>`).join("")}${XY.map(([x, y]) => lit ? `<circle cx="${x}" cy="${y}" r="17" fill="#ffd69c" opacity=".22"/><circle cx="${x}" cy="${y}" r="6" fill="#fff6e6"/>` : `<circle cx="${x}" cy="${y}" r="8.5" fill="#050308" stroke="#ffdcb4" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="2" fill="#ffdcb4"/>`).join("")}</svg><h2></h2><p></p>`;
    D.querySelector("h2").textContent = lit ? "What families told us" : "Five stars, all still dark"; D.querySelector("p").textContent = lit ? "In their own words." : "We’re new. These light up when the first families tell us how it went, in their own words.";
    if (lit) { const g = document.createElement("div"); g.className = "revs"; L.slice(0, 6).forEach(r => { const f = document.createElement("figure"), s = document.createElement("i"), q = document.createElement("blockquote"), c = document.createElement("figcaption"); s.textContent = "★".repeat(r.stars || 5); s.setAttribute("aria-label", `${r.stars || 5} out of 5`); q.textContent = `“${r.t}”`; c.textContent = r.n + (r.gifted ? ". Received it as a gift" : ""); f.append(s, q, c); g.append(f); }); D.append(g); } }

  /* ---------- the book you turn by hand ---------- */
  if ($("#flip")) { const near = new IntersectionObserver(q => { if (!q[0].isIntersecting) return; near.disconnect(); const bare = t => t.replace(/[“”]/g, ""); window.BOOK = flipBook($("#flip"), { ...F, at: "/sample", sample: true, people: DEMO.map((q, i) => ({ id: q[0], n: q[1], seat: i, t: q[3] ? bare(q[2]) : "", x: q[3] || bare(q[2]), s: `/a/s/demo-${q[0]}.m4a`, e: PAGE.demo[q[0]] })) }, { onvoice: hush }); }, { rootMargin: "1400px 0px" }); near.observe($("#flip")); }

  /* ---------- the wooden box opens as you scroll ---------- */
  if ($("#wbx")) {
    let nm = "Ira & Neel", ln = "Toronto, 16 May 2027, 9:24 pm"; try { const d = JSON.parse(sessionStorage.getItem("sky-draft") || "null"); if (d?.a && d?.b) { nm = `${d.a} & ${d.b}`; ln = "Their city, their day, their hour"; } } catch (e) { }
    let W = null, tk = 0; const pn = $("#wpin"), still = matchMedia("(prefers-reduced-motion:reduce)").matches, WC = $$(".wc"), on = () => { tk = 0; if (!W) return; const r = pn.getBoundingClientRect(), q = still ? 1 : cl(-r.top / Math.max(1, r.height - innerHeight)), f = q < .07 ? 0 : q < .42 ? (q - .07) / .35 * .547 : q < .54 ? .547 : q < .90 ? .547 + (q - .54) / .36 * .453 : 1; W.draw(f); if (!still) WC.forEach((e, i) => e.classList.toggle("on", [q < .1, q > .17 && q < .36, q > .43 && q < .62, q > .84][i])); };
    const near = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; near.disconnect(); W = woodBox($("#wbx"), { names: nm, line: ln }); W.load(); on(); }, { rootMargin: "1600px 0px" }); near.observe(pn); addEventListener("scroll", () => { if (!tk) tk = requestAnimationFrame(on); }, { passive: true }); addEventListener("resize", on);
    const b = $("#b50"); if (!PAGE.boxes) { b.textContent = "Tell us you’d love one"; b.addEventListener("click", () => { location.href = "/choose#box"; }); } else b.addEventListener("click", () => { const [a, z] = nm === "Ira & Neel" ? ["", ""] : nm.split(" & "); bookBox(b, t => { $("#b5e").textContent = t; }, { a, b: z }); });
  }

  /* ---------- the last screen is already the first step ---------- */
  if ($("#mine")) {
  let last = null; const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !last) { last = makeSky($("#last"), { city: 0, min: 1290, paused: () => { const r = $("#last").getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight; } }); type(); } }, { rootMargin: "400px" }); near.observe($("#mine"));
  const type = () => { const a = $("#na").value.trim(), b = $("#nb").value.trim(); $("#nn").disabled = !(a && b); if (last) last.write(a && b ? `${a} & ${b}` : a || b, innerWidth < 700 ? .28 : .3); }; $("#na").addEventListener("input", type); $("#nb").addEventListener("input", type); $("#na").addEventListener("keydown", e => { if (e.key === "Enter" && !$("#nb").value) { e.preventDefault(); $("#nb").focus(); } });
  $("#mf").addEventListener("submit", e => { e.preventDefault(); const a = $("#na").value.trim(), b = $("#nb").value.trim(); if (!a || !b) return; try { sessionStorage.setItem("sky-draft", JSON.stringify({ a, b, skip: 2 })); } catch (x) { } location.href = "/choose"; });
  }
  fit(); draw(); if (location.hash) setTimeout(() => { const t = $(location.hash); t && t.scrollIntoView({ behavior: "instant" }); }, 60);
}
