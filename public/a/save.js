/* The whole gift as a video, saved the way each phone likes it: an iPhone puts it in Photos, everything else downloads it. */
window.saveVideo = (b, base, name, note, tv) => {
  const q = tv ? "?tv" : "", url = base + "/video.mp4" + q, first = b.textContent, say = t => { if (note) note.textContent = t; }, wait = ms => new Promise(r => setTimeout(r, ms)), apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1); let file = null, busy = false;
  const link = () => { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
  b.addEventListener("click", async () => {
    if (file) { try { await navigator.share({ files: [file] }); say("It’s yours to keep."); } catch (e) { if (e.name !== "AbortError") link(); } return; } if (busy) return; busy = true;
    try {
      let size = 0; for (;;) { const r = await fetch("/api" + base + "/video" + q), j = await r.json(); if (!r.ok) throw new Error(j.error); if (j.ready) { size = j.size; break; } b.textContent = "Making the video"; say(j.left > 75 ? `It takes about ${Math.ceil(j.left / 60)} minutes. You can close this and use the same link later.` : "Less than a minute to go."); await wait(4000); if (!b.isConnected) return; }
      if (!apple || !navigator.canShare) { link(); b.textContent = first; say("It’s downloading. Look in your gallery or your downloads."); }
      else { const r = await fetch(url); if (!r.ok) throw new Error(); const R = r.body.getReader(), c = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; c.push(value); n += value.length; b.textContent = `Getting it, ${Math.min(99, Math.round(n / size * 100))}%`; } const f = new File(c, name, { type: "video/mp4" }); if (navigator.canShare({ files: [f] })) { file = f; b.textContent = "Save to Photos"; say("Press once more, then choose Save Video."); } else { link(); b.textContent = first; } }
    } catch (e) { b.textContent = first; say(e.message || "That didn’t work. Please try again in a minute."); } busy = false;
  });
};
