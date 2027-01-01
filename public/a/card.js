{
  const $ = s => document.querySelector(s), G = PAGE; $("#nm").textContent = `${G.a} & ${G.b}`; $("#ln").textContent = `${G.n} people who love you left something in your sky.`; $("#bk").href = location.pathname.replace(/\/card$/, ""); $("#pr").addEventListener("click", () => print());
  const q = qrcode(0, "M"); q.addData(`${location.origin}/o/${G.o}`); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x},${y}h1v1h-1z`; $("#qr").innerHTML = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#1b0c0a"/></svg>`;
  $("#st").innerHTML = cardArt(G);
}
