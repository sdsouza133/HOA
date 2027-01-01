/* Twenty bright stars, far apart, in a fixed order for one place and minute. Everyone keeps the same star from the first message to the finished gift. */
window.pickSeats = function (all, pair) {
  const R = Math.PI / 180, sep = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / R, P = [];
  const L = all.filter(o => { const h = Math.asin(o.v[2]) / R; return h > 9 && h < 88; }).sort((a, b) => a.m - b.m);
  for (const gap of [32, 26, 21, 17, 13, 10, 7, 4]) for (const o of L) { if (P.length >= 20) return P; if (P.includes(o) || P.some(p => sep(p.v, o.v) < gap) || (pair[2] > .05 && sep(pair, o.v) < Math.max(9, Math.min(14, gap * .8)))) continue; P.push(o); }
  return P;
};
/* long messages are shown a line or two at a time, in step with the voice */
window.partsOf = function (v) {
  const T = v.t || "", X = v.x || "", k = Math.max(1, Math.ceil(Math.max(T.length, X.length) / 130)), cut = s => { const out = Array(k).fill(""); let n = 0; for (const w of s.split(" ")) { const i = Math.min(k - 1, Math.floor((n + w.length / 2) / (s.length + 1) * k)); out[i] += (out[i] ? " " : "") + w; n += w.length + 1; } return out; }, a = cut(T), b = cut(X);
  return a.map((t, i) => ({ t: T ? (i ? "" : "“") + t + (i === k - 1 ? "”" : "") : "", x: b[i] }));
};
