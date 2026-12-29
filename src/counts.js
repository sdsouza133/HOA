// Visitor counts without cookies. Only totals are kept: no names, no addresses, no list of who did what.
// To count a person once a day we scramble their address with a secret that lives in memory and changes every day.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const BOT = /bot|crawl|spider|slurp|preview|external|whatsapp|telegram|headless|lighthouse|curl|wget|python|node|axios|go-http|java|monitor|uptime|scan|feed/i;
const EVENTS = { play: "Played the film", flip: "Turned a page of the book", price: "Reached the prices" };
const day = (t = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(t));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

module.exports = function (DATA, keep) {
  const DIR = path.join(DATA, "counts"); fs.mkdirSync(DIR, { recursive: true }); const file = d => path.join(DIR, d + ".json"), blank = () => ({ visitors: 0, pages: {}, from: {}, events: {} });
  const load = d => { try { return { ...blank(), ...JSON.parse(fs.readFileSync(file(d), "utf8")) }; } catch (e) { return blank(); } };
  let now = day(), C = load(now), salt = crypto.randomBytes(32), seen = new Set(), dirty = false;
  const save = () => { if (!dirty) return; try { fs.writeFileSync(file(now) + ".tmp", JSON.stringify(C)); fs.renameSync(file(now) + ".tmp", file(now)); dirty = false; keep(`counts/${now}.json`); } catch (e) { console.error("counts not saved:", e.code || e.message); } };
  const turn = () => { const d = day(); if (d === now) return; save(); now = d; C = load(d); salt = crypto.randomBytes(32); seen = new Set(); }; setInterval(() => { turn(); save(); }, 20000).unref();
  const add = (o, k) => { if (o[k] || Object.keys(o).length < 200) o[k] = (o[k] || 0) + 1; dirty = true; };
  const skip = req => { const h = req.headers, a = h["user-agent"] || ""; return req.method !== "GET" && req.method !== "POST" || !a || BOT.test(a) || !h["accept-language"] || h["sec-gpc"] === "1" || h.dnt === "1" || /(^|;\s*)mine=1/.test(h.cookie || "") || /prefetch|prerender/i.test(h["sec-purpose"] || h.purpose || ""); };
  const source = (req, host) => { const u = new URL(req.url, "http://x").searchParams, s = (u.get("from") || u.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 30); if (s) return "link: " + s; try { const r = new URL(req.headers.referer || "").hostname.replace(/^www\./, ""); return r && r !== host ? r.slice(0, 60) : ""; } catch (e) { return ""; } };
  return {
    save, day, reload() { C = load(now); },
    page(req, who, label) { turn(); if (skip(req)) return; add(C.pages, label); const h = crypto.createHmac("sha256", salt).update(who + "|" + req.headers["user-agent"]).digest("base64").slice(0, 16), host = (req.headers.host || "").replace(/^www\.|:\d+$/g, ""), s = source(req, host); if (!seen.has(h)) { seen.add(h); C.visitors++; dirty = true; add(C.from, s || "typed it in, or an app"); } else if (s) add(C.from, s); },
    event(req, e) { turn(); if (skip(req) || !Object.hasOwn(EVENTS, e)) return; add(C.events, e); },
    /* the page the owner reads */
    html(skies, price, copy, room = 1) {
      turn(); const D = Array.from({ length: 30 }, (_, i) => day(Date.now() - i * 864e5)), H = D.map(d => d === now ? C : load(d)), sum = (n, f) => H.slice(0, n).reduce((a, h) => a + (f(h) || 0), 0), all = o => Object.values(o).reduce((a, b) => a + b, 0), W = [1, 7, 30], since = n => D[Math.min(n, 30) - 1];
      const when = (t, n) => t && day(t) >= since(n), S = n => skies.filter(s => when(s.made, n)).length, V = n => skies.reduce((a, s) => a + s.people.filter(p => p.e && when(p.at, n)).length, 0), P = n => skies.filter(s => s.paid && !s.paid.test && when(s.paid.at, n));
      const row = (n, f) => `<tr><th scope="row">${n}</th>${W.map(w => `<td>${f(w)}</td>`).join("")}</tr>`, table = (h, b) => `<div class="tb"><table><thead><tr>${h.map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${b}</tbody></table></div>`;
      const from = Object.create(null), pages = Object.create(null); for (const h of H) { for (const [k, v] of Object.entries(h.from)) (from[k] ??= [0, 0, 0])[0] += v; for (const [k, v] of Object.entries(h.pages)) pages[k] = (pages[k] || 0) + v; } for (const s of skies) if (when(s.made, 30)) { const f = from[s.src || "typed it in, or an app"] ??= [0, 0, 0]; f[1]++; if (s.paid && !s.paid.test) f[2]++; }
      return `<h1>Your numbers</h1><p class="ans">${sum(1, h => h.visitors)} people today, ${sum(7, h => h.visitors)} this week. ${P(30).length} paid in the last 30 days.</p>
${table(["", "Today", "7 days", "30 days"], row("People who visited", n => sum(n, h => h.visitors)) + row("Pages they opened", n => sum(n, h => all(h.pages))) + Object.entries(EVENTS).map(([k, n]) => row(n, w => sum(w, h => h.events[k]))).join("") + row("Opened “Begin”", n => sum(n, h => h.pages["Begin"])) + row("Skies started", S) + row("Voices recorded", V) + row("Paid", n => P(n).length) + row("Money in", n => "$" + P(n).reduce((a, s) => a + s.paid.amount, 0)))}
<h2>Where they came from, 30 days</h2>${Object.keys(from).length ? table(["", "Visits", "Skies started", "Paid"], Object.entries(from).sort((a, b) => b[1][0] - a[1][0]).slice(0, 25).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th>${v.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")) : "<p>Nobody yet.</p>"}
<h2>Pages, 30 days</h2>${Object.keys(pages).length ? table(["", "Opened"], Object.entries(pages).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`).join("")) : "<p>Nothing yet.</p>"}
<h2>Every sky</h2>${skies.length ? table(["For", "From", "Write to", "Voices", "Package", "Where it stands"], [...skies].sort((a, b) => b.made - a.made).slice(0, 200).map(s => `<tr><th scope="row">${esc(s.a)} &amp; ${esc(s.b)}</th><td>${esc(s.from)}</td><td>${esc(s.contact)}</td><td>${s.people.filter(p => p.e).length} of ${s.people.length}</td><td>${s.invite ? "Free" : "$" + (price[s.plan] || price.sky)}</td><td>${s.opened ? "Opened" : s.wrapped ? "Wrapped" : s.odd && !s.paid ? "<b>Paid, but the amount doesn’t match. Look in Stripe</b>" : s.paid ? "Paid, not wrapped yet" : s.cs ? "Looked at the payment page" : s.wants ? "<b>Wants to pay. Write to them</b>" : "Being made"}</td></tr>`).join("")) : "<p>None yet.</p>"}
<h2>Safe copies</h2><p>${copy === "off" ? "Off. Nothing is being copied." : copy.problem ? `<b>There’s a problem: ${esc(copy.problem)}.</b> ${copy.waiting} files are waiting.` : `Working. ${copy.waiting ? copy.waiting + " files are on their way." : "Every voice has a second copy."}`} ${room < .2 ? `<b>The disk is nearly full: ${Math.round(room * 100)}% left. Tell Claude.</b>` : `${Math.round(room * 100)}% of the disk is free.`}</p>
<p class="sm">Days end at midnight in New York. Robots and your own visits from this browser aren’t counted. Add <b>?from=name</b> to any link you share, like houseofarundhati.com/?from=planner, and it shows up above.</p>`;
    }
  };
};
