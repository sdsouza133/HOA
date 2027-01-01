/* The real wooden box: 54 pictures, from shut to the plate leaning in the lid and the book lying underneath. Any names can be laid on the copper and on the book.
   woodBox(canvas, {names, line}) gives {set, draw(0 to 1), ready}. BOXPARTS is what's inside, and what it's made of. */
window.BOXPARTS = [
  ["lid", "The Box", "Solid walnut", "Carved with a field of stars, and closed with a brass clasp. Seventeen inches wide."],
  ["silk", "The Lining", "Banarasi silk", "Wine red, woven with gold zari flowers."],
  ["plate", "The Plate", "Engraved copper", "Twelve inches square. Their names, and the sky as it stood at their hour."],
  ["book", "The Book", "Hardcover, plum and gold", "Everything their family said. It lies in a well of its own, under the plate."],
  ["pen", "The Pen", "Walnut and brass", "For the pages left empty at the end of the book. Those are theirs to write."],
  ["sindoor", "The Sindoor Box", "Sterling silver", "Small and round, with a beaded rim. For the sindoor she wore that day."]
];
window.WOODV = (document.currentScript?.src.match(/\?v=.*/) || [""])[0];
window.woodBox = (cv, o = {}) => {
  const N = 54, c = cv.getContext("2d"), v = window.WOODV, url = k => `/a/wood/${String(k).padStart(2, "0")}.webp${v}`, im = Array(N).fill(null), mix = (a, b, t) => a + (b - a) * t, tex = () => { const t = document.createElement("canvas"); t.width = t.height = 1200; return t; }, plate = tex(), cover = tex(); let pos = 0, shown = "", Q = null;
  const get = k => im[k] || (im[k] = new Promise(r => { const i = new Image(); i.onload = () => { im[k] = i; r(i); shown = ""; draw(pos); }; i.onerror = () => { im[k] = null; r(null); }; i.src = url(k); }));
  const quads = fetch("/a/wood/quads.json" + v).then(r => r.json()).then(q => { Q = q; shown = ""; draw(pos); }).catch(() => { });
  const parts = t => window.Intl?.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(t)].map(s => s.segment) : [...t];
  function around(x, text, r, size, font, gap, up) { x.font = `${size}px ${font}`; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#1b0c0a"; const L = parts(text), w = L.map(k => x.measureText(k).width + gap), all = w.reduce((a, b) => a + b, 0); let s = -all / 2; L.forEach((k, i) => { const m = (s + w[i] / 2) / r, a = up ? -Math.PI / 2 + m : Math.PI / 2 - m; s += w[i]; x.save(); x.translate(1000 + Math.cos(a) * r, 1000 + Math.sin(a) * r); x.rotate(up ? a + Math.PI / 2 : a - Math.PI / 2); x.fillText(k, 0, 0); x.restore(); }); }
  function set(names, line) {
    document.fonts.load("60px Rozha", names).then(() => document.fonts.load("40px Tiro", line)).then(() => {
      const x = plate.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 1200, 1200); x.setTransform(.6, 0, 0, .6, 0, 0); around(x, names, 790, Math.min(96, 1650 / (names.length * .58)), "Rozha", 6, true); around(x, line, 840, 50, "Tiro", 4, false);
      const y = cover.getContext("2d"); y.clearRect(0, 0, 1200, 1200); let f = 124; y.font = `${f}px Rozha`; const w = y.measureText(names).width; if (w > 1010) f *= 1010 / w; y.font = `${f}px Rozha`; y.textAlign = "center"; y.textBaseline = "middle"; const g = y.createLinearGradient(100, 780, 1100, 900); g.addColorStop(0, "#c79a52"); g.addColorStop(.45, "#efcf8c"); g.addColorStop(1, "#b98842"); y.fillStyle = g; y.fillText(names, 612, 882); shown = ""; draw(pos);
    });
  }
  /* both the plate and the book always have level top and bottom edges, so they can be laid down one row at a time */
  function lay(q, t, W, H, a, from = 0) { const [A, B, C, D] = q, top = A[1] * H, bot = D[1] * H, k = (C[0] - D[0]) / (B[0] - A[0]), n = Math.ceil(bot - top), at = f => f / (k - f * (k - 1)), S = t.width; c.globalAlpha = a; for (let i = 0; i < n; i++) { const y = top + i; if (y < from) continue; const f = i / n, v = at(f), h = at((i + 1) / n) - v, l = mix(A[0], D[0], f) * W, r = mix(B[0], C[0], f) * W; c.drawImage(t, 0, v * S, S, Math.max(1, h * S), l, y, r - l, 1.7); } c.globalAlpha = 1; }
  function draw(p) {
    pos = p; const r = cv.offsetWidth, z = Math.min(devicePixelRatio || 1, 2); if (!r) return; const w = Math.round(Math.min(1200, r * z)), h = Math.round(w * .75); if (cv.width !== w) { cv.width = w; cv.height = h; shown = ""; } const i = Math.max(0, Math.min(N - 1, Math.round(p * (N - 1)))); let k = i; while (k > 0 && !(im[k] instanceof Image)) k--; if (!(im[k] instanceof Image)) return; if (shown === k) return; shown = k; c.drawImage(im[k], 0, 0, w, h); if (!Q) return;
    if (k > 17) lay(Q[k][0], plate, w, h, Math.min(1, (k - 17) / 6) * .84); if (k > 30) lay(Q[k][1], cover, w, h, .95, Q[k][0][3][1] * h + 3);
  }
  set(o.names || "Ira & Neel", o.line || ""); new ResizeObserver(() => { shown = ""; draw(pos); }).observe(cv);
  return { set, draw, first: () => get(0), load() { const L = navigator.connection?.saveData ? [0, 14, 29, 41, 53] : [0, 53, 29, 41, 14, ...Array.from({ length: N }, (_, i) => i)]; let n = 0; const go = () => { while (n < L.length && im[L[n]]) n++; if (n < L.length) Promise.resolve(get(L[n++])).then(go); }; for (let i = 0; i < 6; i++) go(); return quads; }, get at() { return pos; } };
};
/* $50 on Stripe's own page */
window.bookBox = async (b, say, body = {}) => { const o = b.textContent; if (b.dataset.busy) return; b.dataset.busy = 1; b.textContent = "Opening the payment page"; window.tell?.("book"); try { const r = await fetch("/api/box", { method: "POST", body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) throw new Error(j.error); location.href = j.url; } catch (e) { b.textContent = o; say(e.message || "The payment page didn’t open. Nothing was charged."); delete b.dataset.busy; } };
