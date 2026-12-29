/* one voice, from its code in the book */
{
  const $ = s => document.querySelector(s), G = JSON.parse($("#data").textContent), a = new Audio(G.s), star = $("#st i"); a.preload = "auto";
  $("#n").textContent = G.n; $("#w").textContent = G.t || G.x; if (/[\u0900-\u097f]/.test(G.t)) $("#w").lang = "hi"; $("#x").textContent = G.t && G.x ? G.x : ""; $("#w").hidden = !(G.t || G.x); $("#x").hidden = !(G.t && G.x); $("#all").href = G.all; if (G.sample) { $("#all").textContent = "Open the whole sky"; $("#sm").hidden = false; } $("#st").setAttribute("aria-label", `Hear ${G.n}`);
  const rest = h => { star.style.transform = ""; $("#h").textContent = h; }, glow = () => { if (a.paused) return; star.style.transform = `scale(${(1 + (+G.e[Math.floor(a.currentTime * 20)] || 0) * .11).toFixed(2)})`; requestAnimationFrame(glow); };
  $("#st").addEventListener("click", () => { if (!a.paused) { a.pause(); rest("Touch the star"); return; } a.play().then(() => { $("#h").textContent = "Turn your sound on"; glow(); }).catch(() => rest("Touch it once more")); }); a.addEventListener("ended", () => rest("Touch it to hear it again"));
}
