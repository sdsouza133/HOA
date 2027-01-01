/* where this visit started, kept only until the tab is closed, so we know which link led to a sky. tell("play") adds one to a total, nothing more */
{
  try { if (!sessionStorage.getItem("from")) { const u = new URLSearchParams(location.search), n = (u.get("from") || u.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 30); let r = ""; try { r = new URL(document.referrer).hostname.replace(/^www\./, ""); } catch (e) { } const s = n ? "link: " + n : r && r !== location.hostname.replace(/^www\./, "") ? r : ""; if (s) sessionStorage.setItem("from", s); } } catch (e) { }
  const told = new Set(); window.tell = e => { if (told.has(e)) return; told.add(e); try { navigator.sendBeacon("/api/hit", e); window.gtag?.("event", { play: "play_film", flip: "turn_book", price: "see_prices" }[e] || e); } catch (x) { } };
  const p = document.querySelector("#price"); if (p) { const o = new IntersectionObserver(q => { if (q[0].isIntersecting) { o.disconnect(); tell("price"); } }, { threshold: .3 }); o.observe(p); }
}
