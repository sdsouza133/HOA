/* The carved box, with any two names pressed into its copper plate. Thirty pictures from shut to open; the names are laid on in perspective. */
window.carvedBox = () => {
  const im = BOX.frames.map(u => { const i = new Image(); i.src = u; return i; }), plate = document.createElement("canvas"); plate.width = plate.height = 1400; const mix = (a, b, t) => a + (b - a) * t, last = im.length - 1;
  const parts = t => window.Intl?.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(t)].map(s => s.segment) : [...t];
  function around(x, text, r, size, font, gap, up) {
    x.font = `${size}px ${font}`; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#1b0c0a"; const L = parts(text), w = L.map(k => x.measureText(k).width + gap), all = w.reduce((a, b) => a + b, 0); let s = -all / 2;
    L.forEach((k, i) => { const m = (s + w[i] / 2) / r; s += w[i]; const a = up ? -Math.PI / 2 + m : Math.PI / 2 - m; x.save(); x.translate(1000 + Math.cos(a) * r, 1000 + Math.sin(a) * r); x.rotate(up ? a + Math.PI / 2 : a - Math.PI / 2); x.fillText(k, 0, 0); x.restore(); });
  }
  /* the plate's near and far edges are level, so it can be laid down one row at a time */
  function lay(c, fw, fh, alpha) {
    const [[ax, ay], [bx], [cx, dy], [ex]] = BOX.quad, top = ay * fh, bot = dy * fh, wt = (bx - ax) * fw, wb = (cx - ex) * fw, k = wb / wt, rows = Math.ceil(bot - top), at = f => f / (k - f * (k - 1)), was = c.globalAlpha; c.globalAlpha = was * alpha;
    for (let i = 0; i < rows; i++) { const f = i / rows, v = at(f), h = at((i + 1) / rows) - v; c.drawImage(plate, 0, v * 1400, 1400, Math.max(1, h * 1400), mix(ax, ex, f) * fw, top + i, mix(wt, wb, f), 1.6); } c.globalAlpha = was;
  }
  return {
    ready: Promise.all(im.map(i => i.decode().catch(() => { }))),
    press(names, line) { const x = plate.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 1400, 1400); x.setTransform(.7, 0, 0, .7, 0, 0); around(x, names, 790, Math.min(96, 1650 / (names.length * .58)), "Rozha", 6, true); around(x, line, 840, 50, "Tiro", 4, false); },
    /* open goes from 0, shut, to 1 */
    draw(c, fw, fh, open, edge = "5,3,8") { const t = Math.max(0, Math.min(1, open)), i = Math.round(t * t * (3 - 2 * t) * last), m = im[i]; if (!m.complete || !m.naturalWidth) return false; c.drawImage(m, 0, 0, fw, fh); if (edge) { const g = c.createRadialGradient(fw / 2, fh * .56, fw * .36, fw / 2, fh * .56, fw * .56); g.addColorStop(0, `rgba(${edge},0)`); g.addColorStop(1, `rgba(${edge},1)`); c.fillStyle = g; c.fillRect(-2, -2, fw + 4, fh + 4); } if (i > 17) lay(c, fw, fh, Math.min(1, (i - 17) / 6) * .86); return true; }
  };
};
