/* The whole gift as a video. Nothing here runs in real time: each frame is drawn on its own clock, so the film is smooth on any machine.
   The film service opens this page, asks for the frames one by one, and lays the sound underneath from REEL.sound. */
{
  const G = PAGE, V = G.voices, N = V.length, FPS = 24, both = `${G.a} & ${G.b}`, cv = document.querySelector("#reel"), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
  let T = 0, line = []; performance.now = () => T * 1e3 + 5e3; window.requestAnimationFrame = f => { line.push(f); return 0; };

  /* ---------- the order of things, in seconds ---------- */
  const P = { shut: 1.7, open: 2.9, zoom: 1.7, names: 4.6, turn: 5.8, ring: 3.2, fin: 7.6 }, at = {}; let t = 0; for (const k of ["shut", "open", "zoom", "names", "turn", "ring"]) { at[k] = t; t += P[k]; }
  const long = v => v.e.length / 20, SAY = V.map(v => { const o = { t, on: t + 1.05, len: long(v) }; t += 1.05 + o.len + .75; return o; }); at.fin = t; const END = t + P.fin;
  const NOTE = [293.7, 330, 370, 440, 493.9, 587.3, 659.3, 740, 880];

  /* ---------- the sky, exactly as they see it in the gift ---------- */
  const wide = innerWidth > innerHeight, one = wide ? .3 : .34;
  const sky = makeSky(cv, { city: G.city, y: G.y, m: G.m, d: G.d, min: 1290, radius: (w, h) => wide ? h * .3 : Math.min(w * .43, h * .24), cy: () => wide ? .37 : .4, oneY: () => one, onframe: over });
  const c = cv.getContext("2d"), W = innerWidth, H = innerHeight, U = Math.min(W, H) / 540, folk = k => sky.setPeople(V.map((q, i) => ({ id: "v" + i, n: q.n, seat: q.i, sent: i < k })));
  const INK = "#f5eee4", DIM = "#c9bbb0", GOLD = "#ffdcae", ROZ = "Rozha", TIR = "Tiro, 'Noto Serif', 'Noto Serif Devanagari', 'Noto Serif Gujarati', 'Noto Serif Gurmukhi', 'Noto Serif Tamil', 'Noto Serif Telugu', 'Noto Serif Bengali', 'Noto Serif Kannada', 'Noto Serif Malayalam', Georgia, serif";

  /* ---------- the box, and their names pressed into the copper ---------- */
  const chest = carvedBox();
  function box(now) {
    if (now > at.names + .5) return; const o = cl((now - at.open) / (P.open - .2)), z = cl((now - at.zoom) / P.zoom), a = 1 - cl((z - .62) / .38), fw = Math.max(Math.min(W * .98, H * 1.12), Math.min(W * 1.42, H * .8)), fh = fw * .75, s = Math.exp(z * z * 2.2);
    c.globalAlpha = a; c.fillStyle = "#050308"; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H * (wide ? .5 : .52)); c.scale(s, s); c.translate(-fw / 2, -fh / 2); chest.draw(c, fw, fh, o); c.restore(); c.globalAlpha = 1;
  }

  /* ---------- words on the screen ---------- */
  const rows = (t, w) => { const out = []; let l = ""; for (const k of t.split(" ")) { const n = l ? l + " " + k : k; if (l && c.measureText(n).width > w) { out.push(l); l = k; } else l = n; } if (l) out.push(l); return out; };
  function text(t, y, size, font, col, a, lead = 1.32, w = W * (wide ? .72 : .84)) { if (!t || a <= .003) return 0; size *= U; c.font = `${size}px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"; let L = rows(t, w); if (L.length > 1) { let lo = w * .5, hi = w; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (rows(t, m).length > L.length) lo = m; else hi = m; } L = rows(t, hi); } c.globalAlpha = a; c.fillStyle = col; c.shadowColor = "#050308"; c.shadowBlur = 22 * U; L.forEach((k, i) => c.fillText(k, W / 2, y + size * lead * (i + .5))); c.shadowBlur = 0; c.globalAlpha = 1; return L.length * size * lead; }
  /* the couple's names: on one line if they can be, a little smaller if that's what it takes, and never on top of what comes next */
  const fit = (t, size, font, least = .7, w = W * (wide ? .72 : .84)) => { c.font = `${size * U}px ${font}`; const k = w / c.measureText(t).width; return k >= 1 ? size : k >= least ? size * k * .99 : size * least; };
  const band = (now, a, z, f = .55) => sm(Math.min((now - a) / f, (z - now) / f)), low = wide ? .7 : .68;
  function names(now) { // everyone's name beside their star, once the whole sky is in view
    const a = scene === "ring" ? band(now, at.ring + 1.1, at.ring + P.ring - .1) : scene === "fin" ? band(now, at.fin + 1.5, END + 1) : 0; if (a <= 0) return; const D = []; c.font = `${17 * U}px ${TIR}`; c.textAlign = "center"; c.textBaseline = "middle"; const S = V.map((_, i) => sky.spot(i));
    V.forEach((v, i) => { const p = S[i]; if (!p) return; const w = c.measureText(v.n).width / 2 + 3, h = 11 * U, bx = y => [p[0] - w, y - h, p[0] + w, y + h], hit = q => D.concat(S.filter((k, j) => k && j !== i).map(k => [k[0] - 7, k[1] - 7, k[0] + 7, k[1] + 7])).filter(k => q[0] < k[2] && q[2] > k[0] && q[1] < k[3] && q[3] > k[1]).length, d = p[1] + 24 * U, u = p[1] - 24 * U, y = hit(bx(u)) < hit(bx(d)) ? u : d; D.push(bx(y)); c.globalAlpha = a * .92; c.fillStyle = INK; c.shadowColor = "#050308"; c.shadowBlur = 8 * U; c.fillText(v.n, cl(p[0], w + 6, W - w - 6), y); c.shadowBlur = 0; }); c.globalAlpha = 1;
  }
  function over() {
    const now = T; box(now);
    /* the very first frame is the picture their phone shows for the video, so it already has the box and their names */
    text("For", H * (wide ? .05 : .11), 24, TIR, DIM, band(now, -1, at.zoom - .1)); text(both, H * (wide ? .05 : .11) + 34 * U, fit(both, 50, ROZ), ROZ, GOLD, band(now, -1, at.zoom - .1), 1.15);
    text("From everyone who loves you", H * (wide ? .88 : .83), 27, TIR, INK, band(now, -1, at.zoom - .1));
    text(G.future ? "This is the sky you’ll marry under" : "This is the sky you got married under", H * low, 30, TIR, INK, band(now, at.names + 1.3, at.turn - .05));
    if (scene === "turn") { const a = band(now, at.turn + .1, at.ring - .05); const y = H * low; text(clock(sky.S.min), y - 40 * U, 64, TIR, INK, a, 1.1); text(`${G.d} ${MONTHS[G.m - 1]} ${G.y}, over ${G.place}`, y + 40 * U, 25, TIR, DIM, a); }
    text("Every star is someone who loves you", H * low, 30, TIR, INK, band(now, at.ring + .2, at.ring + P.ring - .1)); names(now);
    if (on >= 0) {
      const v = V[on], s = SAY[on], a = band(now, s.t + .55, s.t + 1.05 + s.len + .7, .4), Q = partsOf(v), k = Math.min(Q.length - 1, Math.max(0, Math.floor((now - s.on) / s.len * Q.length))), into = (now - s.on) - k * s.len / Q.length, b = a * (k ? sm(into / .3) : 1) * (k < Q.length - 1 ? sm((s.len / Q.length - into) / .25) : 1); let y = H * (wide ? .53 : .55);
      if (v.t) { y += text(v.n, y, 25, TIR, GOLD, a) + 14 * U; const f = Q[k].t.length > 105 ? 29 : 34; y += text(Q[k].t, y, wide ? f * .86 : f, TIR, INK, b, 1.36) + 14 * U; text(Q[k].x, y, wide ? 21 : 23, TIR, DIM, b, 1.4); }
      else { y += text(v.n, y + 24 * U, 58, ROZ, INK, a, 1.15) + 40 * U; const st = sky.star(on); if (st) text(`This star is ${st}`, y, 24, TIR, DIM, a); }
    }
    if (scene === "fin") { const y = H * (wide ? .69 : .7), a = band(now, at.fin + 1.2, END + 1), z = wide ? 22 : 25, e = y + Math.max((wide ? 50 : 62) * U, text(both, y, fit(both, wide ? 44 : 54, ROZ), ROZ, GOLD, a, 1.15)) + (wide ? 4 : 12) * U; text(`${G.place}, ${G.d} ${MONTHS[G.m - 1]} ${G.y}`, e, z, TIR, INK, a); text("This constellation is yours", e + (wide ? 30 : 42) * U, z, TIR, DIM, a); text("House of Arundhati", H * (wide ? .935 : .945), 18, TIR, DIM, a * .8); }
    const f = (now - END + 1.1) / 1.0; if (f > 0) { c.globalAlpha = cl(f); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }

  /* ---------- one frame ---------- */
  let scene = "", on = -1;
  function enter(s, i = -1) {
    const id = s + i; if (id === scene + on) return; scene = s; on = i; sky.write(s === "names" ? both : "", wide ? .4 : .42);
    if (s === "dark") sky.mode("drift"); else if (s === "names") { sky.S.min = 1290; sky.mode("drift"); } else if (s === "turn") sky.mode("turn"); else if (s === "ring") { sky.S.min = G.min; folk(0); sky.mode("people"); } else if (s === "fin") { folk(N); sky.mode("people"); } else if (s === "voice") { folk(i + 1); sky.mode("one", i); }
  }
  let lit = -1;
  function frame(n) {
    T = n / FPS; if (T < at.zoom + P.zoom * .5) enter("dark"); else if (T < at.turn) enter("names"); else if (T < at.ring) enter("turn"); else if (T < at.ring + P.ring) enter("ring"); else if (T >= at.fin) enter("fin"); else { let i = N - 1; while (i > 0 && T < SAY[i].t) i--; enter("voice", i); }
    if (scene === "turn") sky.S.min = G.min - 209 + 209 * sm((T - at.turn - .35) / (P.turn - 1.7));
    if (on >= 0) { const s = SAY[on]; sky.S.level = T < s.on ? 0 : (+(V[on].e[Math.floor((T - s.on) * 20)] || 0)) / 9; if (T >= s.on - .3 && lit !== on) { lit = on; sky.flash(on); } } else sky.S.level = 0;
    const go = line; line = []; for (const f of go) f(performance.now());
  }
  const all = both + V.map(v => v.n + (v.t || "") + (v.x || "")).join("") + G.place + "0123456789:,’“”abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ ";
  const ready = Promise.all([document.fonts.load("60px Rozha", all), document.fonts.load("30px Tiro", all), chest.ready]).then(() => { chest.press(both, `${G.place}, ${G.d} ${MONTHS[G.m - 1]} ${G.y}, ${clock(G.min)}`); for (let n = -30; n < 0; n++) frame(0); });
  window.REEL = { ready, fps: FPS, seconds: END, frames: Math.ceil(END * FPS), frame, canvas: cv, sound: { bed: "/a/bed.m4a", end: END, voices: V.map((v, i) => ({ s: v.s, at: SAY[i].on, len: SAY[i].len, note: NOTE[i % 9] })), bells: [[at.names + 1, 587.3], [at.ring - 1.3, 440], ...[0, 2, 4, 5, 7].map((k, i) => [at.fin + .6 + i * .26, NOTE[k]])] },
    /* draws and squeezes many frames at a time. give(bytes as base64, whether it's a key frame) hands them over */
    async film(give, from = 0, to = this.frames) {
      const W2 = cv.width, H2 = cv.height; let codec = "avc1.640033", why; for (const k of ["avc1.640033", "avc1.4d0033", "avc1.42e033", "vp09.00.41.08", "vp8"]) { const q = await VideoEncoder.isConfigSupported({ codec: k, width: W2, height: H2, bitrate: 14e6, framerate: FPS }).catch(e => { why = e; }); if (q?.supported) { codec = k; break; } }
      const S = codec.startsWith("avc1"); let bag = []; const E = new VideoEncoder({ output: k => { const b = new Uint8Array(k.byteLength); k.copyTo(b); bag.push(b); }, error: e => { throw e; } }); E.configure({ codec, width: W2, height: H2, bitrate: 14e6, framerate: FPS, latencyMode: "quality", ...(S ? { avc: { format: "annexb" } } : {}) }); await give("codec", codec);
      const send = async () => { if (!bag.length) return; const L = bag; bag = []; if (S) { const n = L.reduce((a, b) => a + b.length, 0), u = new Uint8Array(n); let o = 0; for (const b of L) { u.set(b, o); o += b.length; } await give("data", u.toBase64 ? u.toBase64() : btoa(Array.from({ length: Math.ceil(n / 8192) }, (_, i) => String.fromCharCode(...u.subarray(i * 8192, i * 8192 + 8192))).join(""))); } else for (const b of L) await give("one", b.toBase64 ? b.toBase64() : btoa(Array.from({ length: Math.ceil(b.length / 8192) }, (_, i) => String.fromCharCode(...b.subarray(i * 8192, i * 8192 + 8192))).join(""))); };
      for (let n = from; n < to; n++) { frame(n); const f = new VideoFrame(cv, { timestamp: Math.round((n - from) * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); E.encode(f, { keyFrame: (n - from) % 96 === 0 }); f.close(); while (E.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2)); if (n % 24 === 23) await send(); }
      await E.flush(); await send(); E.close();
    } };
}
