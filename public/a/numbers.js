/* answering a booking. Both buttons ask twice, because one of them moves money */
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-do]"); if (!b) return; if (b.dataset.sure !== "1") { const o = b.textContent; b.dataset.sure = "1"; b.textContent = "Press again to be sure"; setTimeout(() => { if (b.isConnected && b.dataset.sure === "1") { b.dataset.sure = ""; b.textContent = o; } }, 5000); return; }
  b.dataset.sure = "2"; b.disabled = true; b.textContent = "One moment"; try { const r = await fetch(location.pathname.replace(/numbers\/?$/, "box"), { method: "POST", body: JSON.stringify({ id: b.closest("tr").dataset.id, do: b.dataset.do }) }); if (!r.ok) throw 0; location.hash = "boxes"; location.reload(); } catch (x) { b.disabled = false; b.dataset.sure = ""; b.textContent = "That didn’t work. Try again"; }
});
