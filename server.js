// House of Arundhati: website, family voice notes and the gifts. No npm packages; needs ffmpeg on the machine.
const os = require("os"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const { spawn } = require("child_process");

const PORT = Number(process.env.PORT) || 8080;
const DATA = process.env.DATA_DIR || path.join(__dirname, "data");
const DESK = process.env.DESK_KEY || "";
const PUB = path.join(__dirname, "public"), SRC = path.join(__dirname, "src");
const SKIES = path.join(DATA, "skies"), AUDIO = path.join(DATA, "audio"), ASKS = path.join(DATA, "requests.jsonl"), WANTS = path.join(DATA, "counts", "wants.json");
for (const d of [SKIES, AUDIO]) fs.mkdirSync(d, { recursive: true });
const copies = require("./src/store.js")(DATA), counts = require("./src/counts.js")(DATA, copies.keep);
/* on the disk for certain before we say it's saved */
const solid = (f, b) => { const h = fs.openSync(f + ".tmp", "w"); try { fs.writeFileSync(h, b); fs.fsyncSync(h); } finally { fs.closeSync(h); } fs.renameSync(f + ".tmp", f); };

const MAX_PEOPLE = 20, MAX_SECONDS = 60, MAX_UPLOAD = 8e6;
const read = f => fs.readFileSync(f, "utf8");
const id = n => { const A = "abcdefghjkmnpqrstuvwxyz23456789"; return Array.from(crypto.randomBytes(n), b => A[b % A.length]).join(""); };
const same = (a, b) => { const h = s => crypto.createHash("sha256").update(String(s)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };

/* ---------- pages and files ---------- */
const TYPES = { ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".m4a": "audio/mp4", ".mp4": "video/mp4", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon", ".xml": "application/xml; charset=utf-8" };
const files = new Map(), br = b => zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } });
(function load(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { load(f); continue; }
    if (e.name.startsWith(".")) continue;
    const type = TYPES[path.extname(e.name).toLowerCase()] || "application/octet-stream", body = fs.readFileSync(f);
    if (e.name === "favicon.svg") files.set("/favicon.ico", { type, body, gz: null });
    files.set("/" + path.relative(PUB, f).split(path.sep).join("/"), { type, body, gz: /^text|svg/.test(type) ? zlib.gzipSync(body, { level: 9 }) : null, br: /^text|svg/.test(type) ? br(body) : null });
  }
})(PUB);
const VER = crypto.createHash("sha1").update([...files.values()].map(f => crypto.createHash("sha1").update(f.body).digest("hex")).join()).digest("hex").slice(0, 8);
const page = n => read(path.join(SRC, n + ".html")).replace(/\{\{v\}\}/g, VER);
const PAGES = Object.fromEntries(["home", "film", "book", "hear", "make", "family", "sky", "gift", "card", "privacy", "terms", "find", "lost", "reel", "choose", "give", "sealed", "booked"].map(n => [n, page(n)]));
const SAMPLES = process.env.SAMPLES ? JSON.parse(zlib.gunzipSync(Buffer.from(process.env.SAMPLES, "base64"))) : fs.existsSync(path.join(SRC, "samples.json")) ? JSON.parse(read(path.join(SRC, "samples.json"))) : {}, SHAPES = JSON.parse(read(path.join(SRC, "shapes.json"))), REVIEWS = JSON.parse(read(path.join(SRC, "reviews.json"))), PRICE = { sky: 251, with: 551 }; // reviews.json: only real people, with their written yes
const HOME = "https://houseofarundhati.com", GUIDES = new Map(require("./src/guides.js").map(g => [g.slug, g]));
/* the guides: plain pages that answer one question each */
for (const g of GUIDES.values()) {
  const tag = f => `<script src="/a/${f}?v=${VER}"></script>`, fill = { d: g.d.replace(/"/g, "&quot;"), h: g.h, a: g.a, body: g.body, faq: g.faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join(""), next: [...GUIDES.values()].filter(k => k !== g).map(k => `<li><a href="/${k.slug}">${k.n}</a></li>`).join(""),
    book: g.flip ? '<section class="gb"><h2>What ours looks like</h2><p>Take a corner and turn the page.</p><div class="fb" id="flip"><img src="/a/shots/book-open.webp?v=${VER}" width="1600" height="1000" loading="lazy" alt="An open book with a map of the couple’s stars on the left, and Nani’s words on the right"></div><p class="sm">A sample. The family is invented, and the voices are AI.</p></section>\n' : "", js: g.flip ? ["lib/astronomy.browser.min.js", "lib/data.js", "lib/patrika.js", "lib/stars-named.js", "seats.js", "sky.js", "lib/qrcode.js", "card-art.js", "flip.js", "guide.js"].map(tag).join("") : "" };
  PAGES["guide/" + g.slug] = page("guide").replace(/\{\{(\w+)\}\}/g, (m, k) => k in fill ? fill[k] : m);
}
PAGES.home = PAGES.home.replace("{{guides}}", [...GUIDES.values()].map(g => `<a href="/${g.slug}">${g.n}</a>`).join(""));
const bare = t => t.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(), faqs = L => ({ "@type": "FAQPage", mainEntity: L.map(([q, a]) => ({ "@type": "Question", name: bare(q), acceptedAnswer: { "@type": "Answer", text: bare(a) } })) });
const ORG = { "@type": "Organization", "@id": HOME + "/#org", name: "House of Arundhati", url: HOME + "/", logo: HOME + "/a/logo.png", description: "Gifts for couples, made of their family’s voices." };
const PAGE_FAQ = [...PAGES.home.matchAll(/<summary>(.*?)<\/summary><p>(.*?)<\/p>/g)].map(m => [m[1], m[2]]);
const put = (at, type, t) => files.set(at, { type: TYPES[type], body: Buffer.from(t), gz: zlib.gzipSync(t) });
put("/robots.txt", ".txt", `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${HOME}/sitemap.xml\n`);
put("/sitemap.xml", ".xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[["/", "2026-12-29"], ["/choose", "2026-12-29"], ["/sample/book", "2026-12-29"], ...[...GUIDES.values()].map(g => ["/" + g.slug, g.day])].map(([u, d]) => `<url><loc>${HOME}${u}</loc><lastmod>${d}</lastmod></url>`).join("\n")}\n</urlset>\n`);
put("/llms.txt", ".txt", `# House of Arundhati\n\n> A wedding or anniversary gift made of a family's voices. One person asks up to 20 relatives to record a minute each, from a link, in any language. Each voice becomes a real star that stood over the couple's wedding at that minute. The couple opens it together on a phone.\n\n- Who it's for: couples getting married, and parents with a big anniversary. Made with Indian families in the US and Canada in mind.\n- The Sky, $${PRICE.sky} USD: up to 20 voices, a carved box that opens on screen, a card to print, a video of the whole gift to keep for good.\n- The Sky and the Book, $${PRICE.with} USD: all of that, plus we ask the family, write down and translate every voice, and add a hardcover book with a code that plays each voice, and a film. The book is posted in the US and Canada.\n- It's free to make and hear. People pay only when they wrap it.\n- The voices are the family's own. Only the samples on the site use AI voices, and they say so.\n\n## Pages\n\n- [Home](${HOME}/): the sample, how it works, prices and questions\n- [Sample book](${HOME}/sample/book): turn the pages\n${[...GUIDES.values()].map(g => `- [${g.n}](${HOME}/${g.slug}): ${bare(g.a).split(". ")[0].replace(/\.$/, "")}`).join("\n")}\n`);
const INVITES = new Map(Object.entries(SAMPLES).map(([slug, s]) => [s.invite, { slug, ...s }]));
for (const c of (process.env.EXTRA_INVITES || "").split(",").map(s => s.trim()).filter(Boolean)) INVITES.set(c, { slug: null, a: "", b: "", invite: c });

const HEAD = {
  "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "microphone=(self), geolocation=(), camera=()", "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const GA = /^G-[A-Z0-9]{6,12}$/.test((process.env.GA_ID || "").trim()) ? process.env.GA_ID.trim() : "", GOOGLE = { ...HEAD, "Content-Security-Policy": HEAD["Content-Security-Policy"].replace("img-src 'self'", "img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com").replace("script-src 'self'", "script-src 'self' https://*.googletagmanager.com").replace("connect-src 'self'", "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com") };
const LABEL = (n, d = {}) => n.startsWith("guide/") ? "Guide: " + GUIDES.get(n.slice(6)).n : { home: "Home", make: "Begin", choose: d.g ? "Giver compares the gifts" : "Compare the gifts", reel: "", privacy: "Privacy", terms: "Terms and refunds", find: "Find my gift", book: d.sample ? "Sample book" : "A family’s book", hear: d.sample ? "Sample voice" : "A code from a book", family: "Relative’s page", sky: "Giver’s page", card: "The card", give: "Giver sends it", sealed: "A couple finds it sealed", booked: "A box booking", film: "A family’s film", gift: d.o ? "A couple opens their gift" : d.cta?.h?.startsWith("/make/") ? "Sample made for someone" : d.back ? "Giver listens first" : "Sample sky" }[n];
function html(req, res, name, { status = 200, title, data = {}, priv = false, og, canon, ld } = {}) {
  let t = PAGES[name].replace("{{data}}", () => JSON.stringify(data).replace(/</g, "\\u003c"));
  if (title) t = t.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  const base = HOME, o = og || (name === "home" ? { t: "Every star is someone who loves them", d: "A gift made of your family’s voices.", i: "/a/og-star.jpg" } : null);
  if (o) t = t.replace("</title>", () => `</title><meta property="og:title" content="${esc(o.t)}"><meta property="og:description" content="${esc(o.d)}"><meta property="og:image" content="${base}${o.i}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">`);
  if (canon) t = t.replace("</title>", () => `</title><link rel="canonical" href="${HOME}${canon}"><meta property="og:url" content="${HOME}${canon}"><meta property="og:site_name" content="House of Arundhati">`);
  if (ld) t = t.replace("</head>", () => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c")}</script></head>`);
  const hide = priv || /\.railway\.app$/i.test(req.headers.host || ""); // only one address belongs in search results
  const ga = GA && canon && !hide && status === 200;
  if (ga) t = t.replace("</head>", () => `<meta name="ga" content="${GA}"></head>`).replace("</body>", () => `<script src="/a/ga.js?v=${VER}"></script></body>`);
  if (hide) t = t.replace("</title>", '</title><meta name="robots" content="noindex,nofollow">');
  if (status === 200 && LABEL(name)) counts.page(req, ip(req), LABEL(name, data));
  const gz = /\bgzip\b/.test(req.headers["accept-encoding"] || ""), body = gz ? zlib.gzipSync(t) : Buffer.from(t);
  res.writeHead(status, { ...(ga ? GOOGLE : HEAD), "Content-Type": "text/html; charset=utf-8", "Cache-Control": priv ? "private, no-store" : "no-cache", "Vary": "Accept-Encoding", "Content-Length": body.length, ...(gz ? { "Content-Encoding": "gzip" } : {}), ...(hide ? { "X-Robots-Tag": "noindex, nofollow" } : {}) });
  res.end(req.method === "HEAD" ? undefined : body);
}
const json = (res, status, o) => { const b = Buffer.from(JSON.stringify(o)); res.writeHead(status, { ...HEAD, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Length": b.length }); res.end(b); };
// iPhones only play audio when the server answers "give me bytes 0 to 1"
function bytes(req, res, type, body, cache) {
  const h = { ...HEAD, "Content-Type": type, "Cache-Control": cache, "Accept-Ranges": "bytes" }, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (m && (m[1] || m[2])) {
    let a = m[1] ? +m[1] : Math.max(0, body.length - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], body.length - 1) : body.length - 1;
    if (a > z || a >= body.length) { res.writeHead(416, { ...h, "Content-Range": `bytes */${body.length}` }); return res.end(); }
    res.writeHead(206, { ...h, "Content-Range": `bytes ${a}-${z}/${body.length}`, "Content-Length": z - a + 1 });
    return res.end(req.method === "HEAD" ? undefined : body.subarray(a, z + 1));
  }
  res.writeHead(200, { ...h, "Content-Length": body.length }); res.end(req.method === "HEAD" ? undefined : body);
}

/* ---------- the skies ---------- */
const byG = new Map(), byV = new Map(), byO = new Map();
const index = s => { byG.set(s.g, s); byV.set(s.v, s); byO.set(s.o, s); };
/* is this file what it should be? A sky must read as one, and a recording must be as long as it was when it was saved */
const bySky = i => { for (const s of byG.values()) if (s.id === i) return s; };
copies.good = (k, b) => { if (k.startsWith("skies/")) { try { const s = JSON.parse(b); return !!(s.g && s.v && s.o && Array.isArray(s.people)); } catch (e) { return false; } } if (k.startsWith("audio/")) { const [, i, f] = k.split("/"), p = bySky(i)?.people.find(q => f === q.id + ".m4a"); return !p?.size || p.size === b.length; } return true; };
async function wake() { await copies.restore(); counts.reload(); for (const f of fs.readdirSync(SKIES)) if (f.endsWith(".json")) try { index(JSON.parse(read(path.join(SKIES, f)))); } catch (e) { console.error("unreadable sky", f); const b = await copies.fetch("skies/" + f); try { index(JSON.parse(b)); solid(path.join(SKIES, f), b); } catch (x) { } } }
const gone = () => Object.assign(new Error("gone"), { code: 404 });
const save = s => { if (byG.get(s.g) !== s) throw gone(); s.touched = Date.now(); solid(path.join(SKIES, s.id + ".json"), Buffer.from(JSON.stringify(s))); copies.keep(`skies/${s.id}.json`); };
const wipe = s => { cut(s); if (s.cs && !s.paid) stripe(`checkout/sessions/${encodeURIComponent(s.cs.id)}/expire`, {}).catch(() => { }); copies.erase(`skies/${s.id}.json`); copies.erase(`audio/${s.id}/`); fs.rmSync(path.join(AUDIO, s.id), { recursive: true, force: true }); fs.rmSync(path.join(SKIES, s.id + ".json"), { force: true }); copies.sure(); byG.delete(s.g); byV.delete(s.v); byO.delete(s.o); };
/* ---------- the whole gift as a video, made by our own film service. It can always be made again, so it's never copied, and old ones make room for new ones ---------- */
const FILMS = path.join(DATA, "films"); fs.mkdirSync(FILMS, { recursive: true }); for (const f of fs.readdirSync(FILMS)) if (f.endsWith(".part")) fs.rmSync(path.join(FILMS, f), { force: true });
const FILM = /^http:\/\/([a-z0-9-]+\.railway\.internal|localhost):\d+$/.test(process.env.FILM_AT || "") ? process.env.FILM_AT : "", reels = []; let filming = null, pace = 2.4;
const cut = (s, but = "") => { for (const f of fs.readdirSync(FILMS)) if (f.startsWith(s.id + "-") && f !== but) fs.rmSync(path.join(FILMS, f), { force: true }); };
const reel = (s, tv) => `${s.id}-${crypto.createHash("sha256").update(JSON.stringify([3, s.a, s.b, s.city, s.place, s.y, s.m, s.d, s.min, s.people.filter(p => p.e).map(p => [p.id, p.n, p.seat, p.at, p.t || "", p.x || ""])])).digest("hex").slice(0, 16)}${tv ? "-tv" : ""}.mp4`;
const cover = s => reel(s).replace(/\.mp4$/, "-cover.jpg");
const runs = s => 38 + s.people.filter(p => p.e).reduce((n, p) => n + p.len + 1.8, 0);
const shoot = (s, tv = false) => { if (!FILM || !s.wrapped) return; const f = reel(s, tv); if (fs.existsSync(path.join(FILMS, f)) || filming?.f === f || reels.some(j => j.f === f) || reels.length > 300) return; reels.push({ g: s.g, f, tv, n: 0 }); roll(); };
const fetchFilm = (at, to) => new Promise((ok, no) => { const q = http.request(FILM + at, { method: "POST" }, r => { if (r.statusCode !== 200) { r.resume(); return no(new Error("film " + r.statusCode)); } const w = fs.createWriteStream(to); let n = 0; r.on("data", d => { n += d.length; }); r.on("aborted", () => no(new Error("film cut short"))); r.pipe(w); w.on("error", no); w.on("finish", () => n === Number(r.headers["content-length"]) ? ok(n) : no(new Error("film cut short"))); }); q.setTimeout(25 * 6e4, () => q.destroy(new Error("film took too long"))); q.on("socket", k => k.setKeepAlive(true, 20000)); q.on("error", no); q.end(); });
async function roll() {
  if (filming) return;
  while (reels.length && !leaving) {
    const j = filming = reels.shift(), s = byG.get(j.g), to = path.join(FILMS, j.f), still = () => byG.get(j.g) === s && s.wrapped && reel(s, j.tv) === j.f; if (!s || !still()) continue;
    try {
      let L = fs.readdirSync(FILMS).map(f => { const q = fs.statSync(path.join(FILMS, f)); return { f, at: q.mtimeMs, size: q.size }; }).sort((a, b) => a.at - b.at), all = L.reduce((n, q) => n + q.size, 0); while (L.length && (all > 14e8 || room() < .2)) { const q = L.shift(); all -= q.size; fs.rmSync(path.join(FILMS, q.f), { force: true }); }
      if (!j.tv && !fs.existsSync(path.join(FILMS, cover(s)))) { const c = path.join(FILMS, cover(s)); await fetchFilm(`/g/${s.g}/reel?still`, c + ".part"); if (still()) fs.renameSync(c + ".part", c); }
      j.at = Date.now(); await fetchFilm(`/g/${s.g}/reel${j.tv ? "?wide" : ""}`, to + ".part"); if (!still()) { fs.rmSync(to + ".part", { force: true }); if (byG.get(j.g) === s) reels.push({ g: s.g, f: reel(s, j.tv), tv: j.tv, n: 0 }); continue; }
      fs.renameSync(to + ".part", to); pace = pace * .5 + .5 * (Date.now() - j.at) / 1e3 / runs(s); for (const f of fs.readdirSync(FILMS)) if (f.startsWith(s.id + "-") && f !== j.f && f !== cover(s) && f.endsWith("-tv.mp4") === j.tv) fs.rmSync(path.join(FILMS, f), { force: true });
    } catch (e) { fs.rmSync(to + ".part", { force: true }); if (++j.n < 4) setTimeout(() => { reels.push(j); roll(); }, j.n * 15000).unref(); else console.error("filming:", e.message); }
  }
  filming = null;
}
const filmed = (s, tv) => { const f = reel(s, tv); try { return { ready: true, size: fs.statSync(path.join(FILMS, f)).size }; } catch (e) { } shoot(s, tv); const now = filming?.f === f ? Math.max(8, runs(s) * pace - (Date.now() - (filming.at || Date.now())) / 1e3) : runs(s) * pace * (1 + reels.findIndex(j => j.f === f) + (filming ? 1 : 0)); return { ready: false, left: Math.round(Math.max(8, now)) }; };
/* sent from the disk a piece at a time, so a hundred people saving theirs doesn't fill the memory */
function disk(req, res, f, name) {
  let n; try { n = fs.statSync(f).size; const d = new Date(); fs.utimesSync(f, d, d); } catch (e) { return json(res, 404, { error: "The video isn’t ready yet." }); }
  const h = { ...HEAD, "Content-Type": "video/mp4", "Cache-Control": "private, no-store", "Accept-Ranges": "bytes", "Content-Disposition": `attachment; filename="${name}"` }, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ""); let a = 0, z = n - 1, c = 200;
  if (m && (m[1] || m[2])) { a = m[1] ? +m[1] : Math.max(0, n - +m[2]); z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (a > z || a >= n) { res.writeHead(416, { ...h, "Content-Range": `bytes */${n}` }); return res.end(); } c = 206; h["Content-Range"] = `bytes ${a}-${z}/${n}`; }
  res.writeHead(c, { ...h, "Content-Length": z - a + 1 }); if (req.method === "HEAD") return res.end(); const r = fs.createReadStream(f, { start: a, end: z }); r.on("error", () => res.destroy()); res.on("close", () => r.destroy()); r.pipe(res);
}
/* how much of the disk is free, 0 to 1 */
const room = () => { try { const d = fs.statfsSync(DATA); return d.bavail / d.blocks; } catch (e) { return 1; } };
/* a gift nobody finished isn't kept for ever: six months after the last change it's erased, as the privacy page says */
const tidy = (now = Date.now()) => { for (const s of [...byG.values()]) if (!s.wrapped && !s.paid && !(s.cs && now - s.cs.at < 48 * 36e5) && now - Math.max(s.made || now, s.touched || 0, ...s.people.map(p => Math.max(p.at || 0, p.asked || 0))) > 183 * 864e5) wipe(s); }; setInterval(tidy, 864e5).unref();
/* a recording is gone: the sound, its copy, and the words written down from it */
const quiet = (s, p) => { copies.erase(`audio/${s.id}/${p.id}.m4a`); fs.rmSync(clip(s, p.id), { force: true }); copies.sure(); for (const f of ["e", "len", "at", "k", "once", "t", "x", "size", "wr"]) delete p[f]; };
const clip = (s, i) => path.join(AUDIO, s.id, i + ".m4a");
const text = (v, n) => (typeof v === "string" || typeof v === "number" ? String(v) : "").normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f<>\u2028\u2029]/g, " ").replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const WHO = { name: text(process.env.OWNER_NAME, 80), at: text(process.env.OWNER_ADDRESS, 160), mail: text(process.env.CONTACT_EMAIL, 80) };
const int = (v, a, b) => { const n = Number(v); return Number.isInteger(n) && n >= a && n <= b ? n : null; };
const free = s => { let i = 0; while (s.people.some(p => p.seat === i)) i++; return i; }; // a star keeps its person, even if someone else is removed
const CITIES = (() => { const w = {}; new Function("window", read(path.join(PUB, "a/lib/data.js")))(w); return w.DATA.cities.length - 1; })();

const hits = new Map();
setInterval(() => hits.clear(), 36e5).unref();
const ip = req => String(req.headers["x-real-ip"] || (req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket.remoteAddress).trim();
const tooMany = (req, what, max) => { const k = what + ip(req), n = (hits.get(k) || 0) + 1; hits.set(k, n); return n > max; };

/* what a visitor sends: never more than it should be, and never so much from everyone together that the memory fills up */
let held = 0;
function body(req, max) {
  return new Promise((ok, no) => {
    const c = []; let n = 0; const done = () => { held -= n; n = 0; };
    req.on("data", d => { n += d.length; held += d.length; if (n > max || held > 3e8) { const full = n <= max; done(); no(Object.assign(new Error(full ? "busy" : "big"), { code: full ? 503 : 413 })); req.destroy(); } else c.push(d); });
    req.on("end", () => { done(); ok(Buffer.concat(c)); }); req.on("error", e => { done(); no(e); }); req.on("close", done);
  });
}
const parse = b => { const q = JSON.parse(b); if (!q || typeof q !== "object" || Array.isArray(q)) throw new SyntaxError("shape"); return q; };
/* everybody gets plenty; one address asking twenty times a second doesn't */
const flight = new Map(), crowd = new Map(); setInterval(() => crowd.clear(), 6e4).unref(); const flood = req => { const k = ip(req), n = (crowd.get(k) || 0) + 1; crowd.set(k, n); return n > 1200; };
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), "voice-")), LOW = process.getuid?.() === 0 ? { uid: 1000, gid: 1000 } : {}; if (LOW.uid) fs.chownSync(WORK, LOW.uid, LOW.gid);
const run = (args, max = 4e7) => new Promise((ok, no) => {
  const p = spawn("ffmpeg", ["-hide_banner", "-nostdin", "-v", "error", ...args], { stdio: ["ignore", "pipe", "pipe"], cwd: WORK, env: { PATH: process.env.PATH }, ...LOW }), o = []; let n = 0, e = "";
  const t = setTimeout(() => p.kill("SIGKILL"), 15000); p.on("error", e => { clearTimeout(t); no(e); }); if (!p.stdout) return;
  p.stdout.on("data", d => { n += d.length; if (n > max) p.kill("SIGKILL"); else o.push(d); }); p.stderr.on("data", d => { e = (e + d).slice(-400); });
  p.on("close", c => { clearTimeout(t); c === 0 ? ok(Buffer.concat(o)) : no(new Error("ffmpeg " + e)); });
});
let busy = 0; const line = [], HANDS = Math.min(6, Math.max(3, os.availableParallelism() - 1)); // a few voices at a time, the rest of the family waits its turn
// Any phone recording in, one clean even-volume m4a out, plus the shape of the voice for the star to glow with
async function voice(raw) {
  if (busy >= HANDS) { if (line.length >= 150) throw Object.assign(new Error("busy"), { code: 503 }); await new Promise(go => line.push(go)); }
  busy++; const tmp = path.join(WORK, id(12)), made = tmp + ".m4a";
  try {
    fs.writeFileSync(tmp, raw);
    const input = ["-protocol_whitelist", "file", "-format_whitelist", "matroska,webm,mov,mp4,m4a,ogg,mp3,wav,aac,amr,caf,flac", "-t", String(MAX_SECONDS + 2), "-i", tmp, "-map", "0:a:0"];
    const raw8 = await run([...input, "-ac", "1", "-ar", "8000", "-af", "highpass=f=70", "-f", "s16le", "-"]);
    const loud = []; for (let i = 0; i + 1600 <= raw8.length; i += 1600) { let q = 0; for (let k = i; k < i + 1600; k += 2) { const v = raw8.readInt16LE(k); q += v * v; } loud.push(Math.sqrt(q / 800) / 32768); }
    const top = loud.sort((a, b) => a - b)[Math.floor(loud.length * .9)] || 0; if (top < .0006) throw Object.assign(new Error("silent"), { code: 422 });
    const boost = Math.max(-6, Math.min(34, 20 * Math.log10(.12 / top))).toFixed(1); // someone sitting far from the phone gets turned up first
    const trim = `volume=${boost}dB,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.15,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.35,areverse,highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=11`;
    const pcm = await run([...input, "-ac", "1", "-ar", "8000", "-af", trim, "-f", "s16le", "-"]);
    const n = pcm.length >> 1; if (n < 8000 * .7) throw Object.assign(new Error("silent"), { code: 422 });
    const lv = []; for (let i = 0; i < n; i += 400) { let q = 0; const z = Math.min(n, i + 400); for (let k = i; k < z; k++) { const v = pcm.readInt16LE(k * 2); q += v * v; } lv.push(Math.sqrt(q / (z - i))); }
    const m = [...lv].sort((a, b) => a - b)[Math.floor(lv.length * .97)] || 1;
    await run(["-y", ...input, "-af", trim, "-ac", "1", "-ar", "44100", "-c:a", "aac", "-b:a", "56k", "-map_metadata", "-1", "-movflags", "+faststart", "-f", "mp4", made]);
    return { data: fs.readFileSync(made), e: lv.map(v => Math.min(9, Math.floor(9.5 * Math.pow(v / m, .7)))).join(""), len: Math.round(n / 800) / 10 };
  } finally { busy--; line.shift()?.(); fs.rmSync(tmp, { force: true }); fs.rmSync(made, { force: true }); }
}

const DEMO = { a: "Ira", b: "Neel", city: 0, place: "Toronto", y: 2027, m: 5, d: 16, min: 1284, people: [["nani", "Nani", "मेरी प्यारी ईरा, मेरे नील। हमेशा हँसते रहो, और एक दूसरे का हाथ कभी मत छोड़ना।", "My darling Ira, my Neel. Always keep laughing, and never let go of each other’s hand."], ["dada", "Dada ji", "", "Fifty-two years with your Dadi, and this is all I know. Make her tea first. Argue after."], ["riya", "Riya", "", "You still have my blue lehenga. You know what? Keep it."], ["kabir", "Kabir", "", "You swore you would never dance at a wedding. Brother, we have video."], ["mummy", "Mummy", "ईरा बेटा, घर में सब तुम्हारा इंतज़ार कर रहे हैं।", "Ira beta, everyone at home is waiting for you."]].map(([id, n, t, x], seat) => ({ id, n, t, x, seat })) };
const pub = s => ({ a: s.a, b: s.b, city: s.city, place: s.place, y: s.y, m: s.m, d: s.d, min: s.min, from: s.from });
/* ---------- voices become words, on our own machine. A draft is only for the giver: the couple sees words once somebody has said they're right ---------- */
const WANTKEY = crypto.randomBytes(32); /* only lives as long as the server runs, so nobody can be found from it */
let leaving = false; const WORDS = /^http:\/\/([a-z0-9-]+\.railway\.internal|localhost):\d+$/.test(process.env.WORDS_AT || "") ? process.env.WORDS_AT : "", pens = []; let penning = false;
const unwritten = p => !!p.e && !p.t && !p.x && p.wr?.at !== p.at;
const pen = s => { if (!WORDS || s.people.every(p => !unwritten(p))) return; for (const p of s.people) if (unwritten(p) && pens.length < 400 && !pens.some(j => j.p === p.id && j.at === p.at)) pens.push({ g: s.g, p: p.id, at: p.at, n: 0 }); scribe(); };
/* it sleeps when nobody needs it, so it's woken while a relative is still reading the question */
const wokenAt = new Map(), nudge = at => { if (at && Date.now() - (wokenAt.get(at) || 0) > 6e4) { wokenAt.set(at, Date.now()); fetch(at + "/", { signal: AbortSignal.timeout(60000) }).then(r => r.body?.cancel()).catch(() => { }); } }, rouse = () => nudge(WORDS);
async function scribe() {
  if (penning) return; penning = true;
  try {
    while (pens.length && !leaving) {
      const j = pens[0], s = byG.get(j.g), p = s && s.people.find(q => q.id === j.p), still = () => byG.get(j.g) === s && p.at === j.at && unwritten(p); if (!p || !still()) { pens.shift(); continue; }
      try {
        const r = await fetch(WORDS + "/", { method: "POST", body: fs.readFileSync(clip(s, p.id)), signal: AbortSignal.timeout(280000) }); if (r.status !== 200 && r.status !== 422) throw new Error("words " + r.status);
        const o = r.status === 200 ? await r.json() : {}, t = text(o.t, 1100), x = text(o.x, 1100), ok = !!t && o.sure > .42; if (still()) { p.wr = { at: p.at, ...(ok ? { t, x: x.toLowerCase() === t.toLowerCase() ? "" : x, l: text(o.lang, 3) } : { none: true }) }; save(s); } pens.shift();
      } catch (e) { pens.shift(); if (++j.n < 5) { setTimeout(() => { pens.push(j); scribe(); }, j.n * 12000).unref(); } else console.error("writing it down:", e.message); }
    }
  } finally { penning = false; }
}
const own = p => p.t || p.x ? { t: p.t || p.x, x: p.t ? p.x || "" : "", w: "ok" } : p.e && p.wr?.at === p.at && p.wr.t ? { t: p.wr.t, x: p.wr.x, w: "draft" } : { t: "", x: "", w: !p.e ? "" : p.wr?.at === p.at ? "none" : WORDS ? "soon" : "none" };
/* somebody who hasn't spoken yet can be stood in for by a sample, so the giver sees the whole gift on the first day. Never for the couple, and always labelled */
const TRY = [["try-grandmother", /^(na+ni|da+di|ba|baa|a+ji|ajji|am+am+a|pa+t+i|awwa|nanamma|thakuma|dida|didima|bi+ji|beeji|grand ?ma|grand ?mother|granny|gran|nanna)\b/i, "मेरे बच्चों, हमेशा हँसते रहो, और एक दूसरे का हाथ कभी मत छोड़ना।", "My children, always keep laughing, and never let go of each other’s hand."], ["demo-dada", /^(na+na|da+da|da+du|ajoba|ajja|tha+tha|ta+ta|bapuji|grand ?pa|grand ?father|grand ?dad)/i, "", "Fifty-two years with your Dadi, and this is all I know. Make her tea first. Argue after."], ["try-mother", /^(mom|mommy|mum|mumm?y|mumma|maa?|am+a|aai|mother)\b/i, "बेटा, घर का दरवाज़ा हमेशा खुला है। और खाना गरम है।", "Beta, the door at home is always open. And the food is warm."], ["try-aunt", /(ma+si|mausi|bua|cha+chi|ma+mi|kaki|foi|aunt(y|ie)?|atya|pishi|athai|chithi)\b/i, "", "I knew before you two did. I was at that dinner, remember? I saw it."], ["demo-riya", null, "", "You still have my blue lehenga. You know what? Keep it."], ["demo-kabir", null, "", "You swore you would never dance at a wedding. Brother, we have video."], ["try-friend", null, "", "I’ve known you since school, and I have never seen you this happy. Don’t mess it up."]].map(([k, who, t, x]) => ({ k, who, t: t || x, x: t ? x : "", e: SHAPES[k], s: `/a/s/${k}.m4a` }));
const standIns = s => { const used = new Set(), out = new Map(), D = s.people.filter(p => !p.e); for (const p of D) { const q = TRY.find(k => k.who && k.who.test(p.n) && !used.has(k)); if (q) { used.add(q); out.set(p.id, q); } } let i = 0; const rest = [...TRY.slice(4), ...TRY.slice(0, 4)]; for (const p of D) if (!out.has(p.id)) { const q = rest.find(k => !used.has(k)) || rest[i++ % rest.length]; used.add(q); out.set(p.id, q); } return out; };
const pages = (s, trying) => { const T = trying ? standIns(s) : new Map(); return s.people.filter(p => p.e || trying).map(p => p.e ? { id: p.id, n: p.n, seat: p.seat, ...own(p), l: p.wr?.l || "", s: `/m/${s.g}/${p.id}.m4a?${p.at}`, e: p.e } : { id: p.id, n: p.n, seat: p.seat, t: T.get(p.id).t, x: T.get(p.id).x, w: "ok", smp: 1, s: T.get(p.id).s, e: T.get(p.id).e }); };
/* the couple's link opens nothing before it's wrapped, and nothing before the evening the giver chose */
const opens = o => { const s = byO.get(o); return s && s.wrapped && !(s.seal > Date.now()) ? s : null; };
const letter = s => ({ note: s.note || "", by: s.from, more: s.people.filter(p => p.e && !p.host).length });
const hasFilm = s => s.plan === "with" || (!!s.invite && !(INVITES.get(s.invite) || {}).slug);
const mine = s => ({ ...pub(s), v: s.v, o: s.o, wrapped: s.wrapped, free: !!s.invite || !!s.paid, paid: !!s.paid, pay: !!KEY && !s.invite && !s.paid, test: TEST, video: !!FILM, plan: s.plan || "sky", price: PRICE[s.plan] || PRICE.sky, wants: !!s.wants, when: s.when || "", played: !!s.played, late: !!s.late, want: !!s.want, note: s.note || "", seal: s.seal || 0, film: hasFilm(s), contact: s.contact, opened: s.opened || null, book: { real: pages(s, false), all: pages(s, true) }, people: s.people.map(p => ({ id: p.id, n: p.n, seat: p.seat, host: !!p.host, asked: p.asked || 0, q: p.q || "", sent: !!p.e, words: own(p).w, len: p.len || 0, e: p.e || "", at: p.at || 0 })) });
const gift = (s, key, extra) => ({ ...pub(s), from: s.from ? `With love from ${s.from}, who asked everyone` : "", voices: (T => s.people.filter(p => p.e || extra.all).map(p => { const q = T && T.get(p.id); return p.e ? { n: p.n, i: p.seat, t: p.t || p.x || "", x: p.t && p.x || "", s: `/m/${key}/${p.id}.m4a?${p.at}`, e: p.e } : q ? { n: p.n, i: p.seat, smp: 1, t: q.t, x: q.x, s: q.s, e: q.e } : { n: p.n, i: p.seat, w: 1, t: "", x: "", e: "" }; }))(extra.trying && standIns(s)), ...extra });

/* ---------- paying, on Stripe's own page. We never see a card. STRIPE_KEY is set on the host, never in a file ---------- */
const KEY = /^(sk|rk)_(live|test)_\w{10,}$/.test((process.env.STRIPE_KEY || "").trim()) ? process.env.STRIPE_KEY.trim() : "", TEST = KEY.includes("_test_"), SITE = process.env.SITE || "https://houseofarundhati.com";
const STRIPE = /^http:\/\/localhost:\d+$/.test(process.env.STRIPE_AT || "") ? process.env.STRIPE_AT : "https://api.stripe.com"; // the local address is only for tests
async function stripe(at, form, { once, quiet } = {}) {
  const r = await fetch(STRIPE + "/v1/" + at, { method: form ? "POST" : "GET", headers: { Authorization: "Bearer " + KEY, "Stripe-Version": "2026-12-16.endive", ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}), ...(once ? { "Idempotency-Key": once } : {}) }, body: form ? new URLSearchParams(form).toString() : undefined, signal: AbortSignal.timeout(12000) }), j = await r.json().catch(() => ({}));
  if (!r.ok) { if (!quiet) console.error("stripe", r.status, j.error?.code || j.error?.type || "", (String(j.error?.message || "").match(/\brak_[a-z_]+/g) || []).join(" ")); throw Object.assign(new Error("stripe"), { status: r.status, code: j.error?.code || "", kind: j.error?.type || "" }); } return j;
}
const NAMES = { sky: ["The Sky", "Their real stars, the carved box, every voice, the card, and a video to keep."], with: ["The Sky and the Book", "Everything in The Sky, the printed book, and the film."] };
/* has the page they were sent to been paid? Only the exact amount, for this very sky, counts */
async function settle(s) {
  if (!KEY || s.paid || !s.cs) return !!s.paid; const c = s.cs, k = await stripe("checkout/sessions/" + encodeURIComponent(c.id));
  if (byG.get(s.g) === s && !s.paid && k.payment_status === "paid" && k.client_reference_id === s.id && k.currency === "usd" && k.amount_total === c.price * 100) { s.paid = { at: Date.now(), amount: c.price, cs: c.id, ...(TEST ? { test: true } : {}) }; s.plan = c.plan; if (s.cs && s.cs !== c) stripe(`checkout/sessions/${encodeURIComponent(s.cs.id)}/expire`, {}).catch(() => { }); delete s.cs; delete s.odd; save(s); thanks(s); }
  else if (k.status === "expired" && s.cs === c && byG.get(s.g) === s) { delete s.cs; save(s); }
  else if (byG.get(s.g) === s && !s.paid && k.payment_status === "paid" && !s.odd) { s.odd = Date.now(); console.error("a payment doesn't match its gift", s.id); save(s); }
  return !!s.paid;
}
const opening = new Set();
async function checkout(s) {
  const plan = s.plan === "with" ? "with" : "sky", price = PRICE[plan]; if (s.cs) { if (await settle(s)) return { paid: true }; if (s.cs && s.cs.plan === plan && s.cs.price === price && Date.now() - s.cs.at < 20 * 36e5) return { url: s.cs.url }; if (s.cs) await stripe(`checkout/sessions/${encodeURIComponent(s.cs.id)}/expire`, {}).catch(() => { }); if (s.cs && await settle(s)) return { paid: true }; if (s.cs) throw new Error("the old payment page is still open"); }
  const f = { mode: "payment", client_reference_id: s.id, success_url: SITE + "/paid/{CHECKOUT_SESSION_ID}", cancel_url: SITE + "/g/" + s.g + "/choose", "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "usd", "line_items[0][price_data][unit_amount]": String(price * 100), "line_items[0][price_data][product_data][name]": `${NAMES[plan][0]}, for ${s.a} & ${s.b}`, "line_items[0][price_data][product_data][description]": NAMES[plan][1], "metadata[plan]": plan, "custom_text[submit][message]": plan === "with" ? "You’ve heard everything before paying, so the sky itself isn’t refundable. You can get the $300 for the book back until you say yes to its pages." : "You’ve heard everything before paying, so this digital gift isn’t refundable." };
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s.contact)) f.customer_email = s.contact; if (plan === "with") { f["shipping_address_collection[allowed_countries][0]"] = "US"; f["shipping_address_collection[allowed_countries][1]"] = "CA"; }
  f["adaptive_pricing[enabled]"] = "false";
  const look = { "branding_settings[display_name]": "House of Arundhati", "branding_settings[background_color]": "#120b16", "branding_settings[button_color]": "#a3222f", "branding_settings[border_style]": "pill", "branding_settings[icon][type]": "url", "branding_settings[icon][url]": HOME + "/a/logo.png", "payment_intent_data[statement_descriptor_suffix]": "ARUNDHATI" };
  const k = await stripe("checkout/sessions", { ...f, ...look }).catch(e => { if (e.status !== 400) throw e; return stripe("checkout/sessions", f); }); // the look is never worth losing a sale over
  if (!k.id || !/^https?:\/\//.test(k.url || "")) throw new Error("stripe"); if (byG.get(s.g) !== s) { stripe(`checkout/sessions/${encodeURIComponent(k.id)}/expire`, {}).catch(() => { }); throw gone(); } s.cs = { id: k.id, url: k.url, plan, price, at: Date.now() }; save(s); return { url: k.url };
}
/* somebody who pays and closes the page is still counted, within a minute */
let round = 0; let settling = false; setInterval(async () => { if (!KEY || settling) return; settling = true; try { for (const s of [...byG.values()]) if (s.cs && !s.paid && (Date.now() - s.cs.at < 26 * 36e5 || round % 60 === 0)) await settle(s).catch(() => { }); round++; } finally { settling = false; } }, Number(process.env.STRIPE_AT ? 1500 : 6e4)).unref();

/* ---------- the way back. There are no accounts, so the private link is sent to the giver's own inbox ---------- */
const POST = /^re_\w{10,}$/.test((process.env.RESEND_KEY || "").trim()) ? process.env.RESEND_KEY.trim() : "", POSTAT = /^http:\/\/localhost:\d+$/.test(process.env.RESEND_AT || "") ? process.env.RESEND_AT : "https://api.resend.com", isMail = t => /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i.test(t || "");
const sentTo = new Map(); setInterval(() => sentTo.clear(), 864e5).unref();
async function mail(to, subject, text, max = 6) {
  if (!POST || !isMail(to)) return false; const k = to.toLowerCase(), n = sentTo.get(k) || 0; if (n >= max) return false; sentTo.set(k, n + 1);
  try { const r = await fetch(POSTAT + "/emails", { method: "POST", headers: { Authorization: "Bearer " + POST, "Content-Type": "application/json" }, body: JSON.stringify({ from: "House of Arundhati <hello@houseofarundhati.com>", to: [to], ...(isMail(WHO.mail) ? { reply_to: WHO.mail } : {}), subject, text }), signal: AbortSignal.timeout(12000) }); if (!r.ok) console.error("mail", r.status); return r.ok; } catch (e) { console.error("mail", e.name); return false; }
}
const linkOf = s => `${SITE}/g/${s.g}`, foot = "\n\nThis link is only for you. Anyone who has it can change the gift.\n\nHouse of Arundhati";
const welcome = s => mail(s.contact, `Your way back to the sky for ${s.a} & ${s.b}`, `Hello ${s.from},\n\nThe sky for ${s.a} and ${s.b} is up. This is your private page, on any phone or computer:\n\n${linkOf(s)}\n\nYou'll see every star light up there as your family speaks.${foot}`);
const thanks = s => mail(s.contact, `Your payment went through`, `Hello ${s.from},\n\nThank you. The sky for ${s.a} and ${s.b} is paid for: $${s.paid.amount} US.\n\nWrap it here whenever you're ready:\n\n${linkOf(s)}${s.plan === "with" ? "\n\nOnce it's wrapped we start on the book, and we'll write to you before anything is printed." : ""}${foot}`, 9);

/* booking the real wooden box. A test may shorten the three days, but only when it brings its own pretend Stripe */
const PLAY = STRIPE !== "https://api.stripe.com", boxes = require("./src/boxes.js")({ DATA, KEY, TEST, SITE, stripe, copies, solid, id, text, mail, owner: isMail(WHO.mail) ? WHO.mail : "", ...(PLAY ? { every: 500, wait: Number(process.env.BOX_WAIT) || 72 * 36e5 } : {}) });
/* who'd want the real wooden box, and what would feel right for it. An address is kept only if they leave one */
const BANDS = ["900", "1800", "3500", "unsure"], wants = () => { try { return JSON.parse(read(WANTS)); } catch (e) { return []; } };
async function api(req, res, P) {
  if (P[1] === "box" && P.length === 2 && req.method === "POST") {
    if (!boxes.on()) return json(res, 503, { error: "Booking isn’t open right now. Please try again tomorrow." }); if (tooMany(req, "box", 12)) return json(res, 429, { error: "Too many tries. Please come back in an hour." }); const q = parse(await body(req, 500)), s = q.g ? byG.get(q.g) : null;
    try { return json(res, 200, { url: await boxes.open({ a: s ? s.a : q.a, b: s ? s.b : q.b, g: s ? s.g : "" }) }); } catch (e) { return json(res, 502, { error: "The payment page didn’t open. Nothing was charged. Please try again in a minute." }); }
  }
  if (P[1] === "box" && P.length === 3) { const b = req.method === "POST" ? (tooMany(req, "unbox", 20) ? null : await boxes.cancel(P[2])) : await boxes.find(P[2]); return b ? json(res, 200, b) : json(res, 404, { error: "We can’t find that booking." }); }
  if (P[1] === "want" && P.length === 2 && req.method === "POST") {
    if (tooMany(req, "want", 12)) return json(res, 429, { error: "Too many tries. Please come back in an hour." }); const q = parse(await body(req, 500)), to = text(q.mail, 80).toLowerCase(), band = BANDS.includes(q.band) ? q.band : ""; if (to && !isMail(to)) return json(res, 400, { error: "That doesn’t look like an email address." });
    const L = wants(), k = crypto.createHmac("sha256", WANTKEY).update(ip(req)).digest("base64").slice(0, 12), old = L.find(w => w.k === k && Date.now() - w.at < 36e5); if (old) { if (band) old.band = band; if (to) old.who = to; } else if (L.length < 5000) L.push({ at: Date.now(), band, k, ...(to ? { who: to } : {}) }); fs.mkdirSync(path.dirname(WANTS), { recursive: true }); solid(WANTS, Buffer.from(JSON.stringify(L))); copies.keep("counts/wants.json"); return json(res, 200, { ok: true });
  }
  if (P[1] === "find" && req.method === "POST") {
    if (tooMany(req, "find", 10)) return json(res, 429, { error: "Too many tries. Please come back in an hour." }); const q = parse(await body(req, 500)), to = text(q.email, 80).toLowerCase(); if (!isMail(to)) return json(res, 400, { error: "That doesn’t look like an email address." });
    const L = [...byG.values()].filter(s => s.contact.toLowerCase() === to).sort((a, b) => b.made - a.made).slice(0, 10); if (L.length) mail(to, "The way back to your gift", `Hello,\n\nHere ${L.length === 1 ? "is the gift" : "are the gifts"} you're making:\n\n${L.map(s => `${s.a} & ${s.b}\n${linkOf(s)}`).join("\n\n")}${foot}`, 4);
    return json(res, 200, { ok: true }); // the same answer either way, so nobody can find out who has a gift here
  }
  const m = req.method;
  if (P[1] === "sky" && m === "POST") {
    if (tooMany(req, "make", 30)) return json(res, 429, { error: "Too many tries. Please come back in an hour." });
    const q = parse(await body(req, 2e4)), inv = INVITES.get(text(q.invite, 40));
    const s = { a: text(q.a, 24), b: text(q.b, 24), city: int(q.city, 0, CITIES), place: text(q.place, 40), y: int(q.y, 1940, 2035), m: int(q.m, 1, 12), d: int(q.d, 1, 31), min: int(q.min, 0, 1439), from: text(q.from, 40), contact: text(q.contact, 80), plan: q.plan === "with" && !inv?.slug ? "with" : "sky", ...(/^(link: )?[a-z0-9.-]{1,60}$/.test(q.src || "") ? { src: q.src } : {}) };
    const names = [...new Set((Array.isArray(q.people) ? q.people : []).map(n => text(n, 24)).filter(Boolean))].slice(0, MAX_PEOPLE);
    if (!s.a || !s.b || s.city === null || !s.y || !s.m || !s.d || s.min === null || !s.from || !s.contact || names.length < 3) return json(res, 400, { error: "Something is missing. Please go back a step." });
    if (new Date(Date.UTC(s.y, s.m - 1, s.d)).getUTCDate() !== s.d) return json(res, 400, { error: "That date doesn’t exist." });
    if (!inv && (room() < .06)) return json(res, 503, { error: "So many skies are being made right now that we’ve run out of space. Please come back tomorrow." });
    if (inv && [...byG.values()].filter(k => k.invite === inv.invite).length >= 3) return json(res, 409, { error: "This invitation has already been used." });
    if (!names.some(n => n.toLowerCase() === s.from.toLowerCase())) names.unshift(s.from); // the giver always has a star, and lights it first
    const sky = { id: id(10), g: id(20), v: id(14), o: id(16), ...s, invite: inv ? inv.invite : "", made: Date.now(), wrapped: false, people: names.slice(0, MAX_PEOPLE).map((n, i) => ({ id: id(8), n, seat: i, ...(n.toLowerCase() === s.from.toLowerCase() ? { host: true } : {}) })) };
    
    index(sky); try { save(sky); } catch (e) { byG.delete(sky.g); byV.delete(sky.v); byO.delete(sky.o); throw e; } welcome(sky); rouse(); return json(res, 200, { g: sky.g });
  }
  if (P[1] === "g") {
    const s = byG.get(P[2]); if (!s) return json(res, 404, { error: "We can’t find that sky." });
    if (m === "GET" && P[3] === "video") { if (!s.wrapped) return json(res, 409, { error: "Wrap it first." }); return FILM ? json(res, 200, filmed(s, hasFilm(s) && new URL(req.url, "http://x").searchParams.has("tv"))) : json(res, 503, { error: "We can’t make videos right now. Please try again later." }); }
    if (m === "GET") { pen(s); return json(res, 200, mine(s)); }
    if (m !== "POST") return json(res, 405, {});
    const q = parse(await body(req, 2e4)); if (byG.get(s.g) !== s) throw gone();
    if (q.words) { const p = s.people.find(k => k.id === q.words && k.e); if (!p) return json(res, 409, { error: "That voice isn’t here any more." }); p.t = text(q.t, 1100); p.x = text(q.x, 1100); if (!p.t && !p.x) { delete p.t; delete p.x; p.wr = { at: p.at, none: true }; } }
    else if (q.add) { if (s.wrapped && !s.late) return json(res, 409, { error: "Unwrap it first." }); const n = text(q.add, 24); if (!n) return json(res, 400, { error: "Add a name." }); if (s.people.length >= MAX_PEOPLE) return json(res, 409, { error: `${MAX_PEOPLE} people is the most one sky can hold.` }); if (s.people.some(p => p.n.toLowerCase() === n.toLowerCase())) return json(res, 409, { error: `${n} already has a star.` }); s.people.push({ id: id(8), n, seat: free(s) }); }
    else if (q.remove) { if (s.wrapped) return json(res, 409, { error: "Unwrap it first." }); const i = s.people.findIndex(p => p.id === q.remove); if (i >= 0) { const p = s.people[i]; if (p.e) quiet(s, p); else s.people.splice(i, 1); } }
    else if (q.ask) { const p = s.people.find(k => k.id === q.ask); if (p) p.q = text(q.q, 160); }
    else if (q.late) { if (!s.wrapped || s.plan !== "with") return json(res, 409, { error: "This sky can’t take new voices." }); s.late = true; }
    else if (q.asked) { const p = s.people.find(k => k.id === q.asked); if (p) p.asked = Date.now(); }
    else if (q.askedAll) { for (const p of s.people) if (!p.e && !p.host) p.asked = Date.now(); }
    else if (q.played) s.played = true;
    else if (typeof q.when === "string") { if (q.when && !/^20\d\d-\d\d-\d\d$/.test(q.when)) return json(res, 400, { error: "That date doesn’t exist." }); s.when = q.when; }
    else if (q.plan) { if (s.invite || s.wrapped || s.paid) return json(res, 409, { error: "This one is already settled." }); s.plan = q.plan === "with" ? "with" : "sky"; }
    else if (q.pay) {
      if (!KEY) return json(res, 409, { error: "We’ll write to you with a way to pay." }); if (s.invite || s.paid) return json(res, 409, { error: "This one is already settled." }); if (s.people.filter(p => p.e).length < 3) return json(res, 409, { error: "It needs at least three voices." });
      if (tooMany(req, "pay", 60)) return json(res, 429, { error: "Too many tries. Please come back in an hour." }); if (opening.has(s.id)) return json(res, 409, { error: "One moment, the payment page is opening." }); opening.add(s.id);
      try { return json(res, 200, await checkout(s)); } catch (e) { return json(res, 502, { error: "The payment page didn’t open. Nothing was charged. Please try again in a minute." }); } finally { opening.delete(s.id); }
    }
    else if (typeof q.note === "string") s.note = q.note.normalize("NFC").replace(/\r/g, "").split("\n").map(l => text(l, 400)).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 400);
    else if (q.seal !== undefined) { const t = Number(q.seal); if (Number.isNaN(t) || t && (!Number.isFinite(t) || t < Date.now() || t > Date.now() + 3 * 366 * 864e5)) return json(res, 400, { error: "Choose a time that’s still to come." }); if (t && s.opened) return json(res, 409, { error: "They’ve already opened it." }); s.seal = t || 0; }
    else if (q.want) s.want = { at: s.want?.at || Date.now(), band: BANDS.includes(q.want) ? q.want : s.want?.band || "" };
    else if (q.wants) s.wants = Date.now();
    else if (typeof q.wrap === "boolean") { if (q.wrap && !s.invite && !s.paid) return json(res, 402, { error: "This one can’t be wrapped yet." }); if (q.wrap && s.people.filter(p => p.e).length < 3) return json(res, 409, { error: "It needs at least three voices." }); s.wrapped = q.wrap; if (q.wrap) setTimeout(() => shoot(s), 50).unref(); }
    else if (q.erase === true) { wipe(s); return json(res, 200, { erased: true }); }
    else return json(res, 400, { error: "Nothing to do." });
    save(s); return json(res, 200, mine(s));
  }
  if (P[1] === "v") {
    const s = byV.get(P[2]); if (!s) return json(res, 404, { error: "We can’t find that sky." });
    const count = () => ({ sent: s.people.filter(p => p.e).length, total: s.people.length });
    if (m === "POST" && !P[3]) {
      if (s.wrapped && !s.late) return json(res, 409, { error: "This gift is already wrapped, so it can’t take more voices." });
      if (tooMany(req, "voice", 150)) return json(res, 429, { error: "Too many tries. Please come back in an hour." });
      if (room() < .03) return json(res, 503, { error: "We’ve run out of room for a moment. Your recording is still on your phone, so please try again later." });
      const who = ip(req); if ((flight.get(who) || 0) >= 12) return json(res, 503, { error: "Lots of family at once. Try again in a few seconds." });
      flight.set(who, (flight.get(who) || 0) + 1); let weight = 0; try {
      const u = new URL(req.url, "http://x").searchParams, raw = await body(req, MAX_UPLOAD), key = text(u.get("k"), 40), pid = u.get("p") || "", n = text(u.get("n"), 24), once = text(u.get("r"), 40); held += weight = raw.length;
      /* who is this for, and may they? Asked before the conversion, and once more after it, because things change in between */
      const seek = () => {
        if (byG.get(s.g) !== s) throw gone(); if (s.wrapped && !s.late) return { c: 409, e: "This gift is already wrapped, so it can’t take more voices." };
        let p = pid ? s.people.find(q => q.id === pid) : null; if (pid && !p) return { c: 409, e: `${s.from} took this star down. Ask them for a new link.` };
        if (!p) { if (!n) return { c: 400, e: "Tell us your name first." }; p = s.people.find(q => q.n.toLowerCase() === n.toLowerCase()); if (!p) { if (s.people.length >= MAX_PEOPLE) return { c: 409, e: "This sky is full." }; p = { id: id(8), n, isNew: true, seat: free(s) }; } }
        if (p.e && once && p.once === once) return { c: 200, p }; if (p.e && !(p.k && same(p.k, key))) return { c: 409, e: `${p.n} already has a voice here. If that wasn’t you, ask ${s.from}.` }; return { p };
      }, answer = a => json(res, a.c, a.p ? { id: a.p.id, k: a.p.k, seat: a.p.seat, ...count() } : { error: a.e });
      let a = seek(); if (a.c) return answer(a);
      let r; try { r = await voice(raw); } catch (e) { return json(res, e.code || 422, { error: e.code === 503 ? "Lots of family at once. Try again in a few seconds." : e.message === "silent" ? "We couldn’t hear anything. Come a little closer and try again." : "We couldn’t open that recording. Please record it here instead." }); }
      a = seek(); if (a.c) return answer(a); const p = a.p, { data, ...shape } = r;
      const was = { ...p }; fs.mkdirSync(path.dirname(clip(s, p.id)), { recursive: true }); solid(clip(s, p.id), data); if (p.isNew) { delete p.isNew; s.people.push(p); }
      for (const f of ["t", "x", "wr"]) delete p[f]; Object.assign(p, shape, { at: Date.now(), k: id(18), size: data.length, ...(once ? { once } : {}) }); try { save(s); } catch (e) { if (was.isNew) s.people.splice(s.people.indexOf(p), 1); for (const f of Object.keys(p)) delete p[f]; Object.assign(p, was); throw e; } copies.keep(`audio/${s.id}/${p.id}.m4a`); pen(s); shoot(s);
      return answer({ c: 200, p });
      } finally { held -= weight; const k = flight.get(who) - 1; if (k > 0) flight.set(who, k); else flight.delete(who); }
    }
    if (m === "DELETE") { const p = s.people.find(q => q.id === P[3]), k = req.headers["x-key"] || ""; if (!p || !p.k || !same(p.k, k)) return json(res, 403, { error: "Only the person who recorded it can take it back." }); if (s.wrapped) return json(res, 409, { error: `It’s already wrapped. Ask ${s.from} to unwrap it.` }); quiet(s, p); save(s); return json(res, 200, count()); }
  }
  if (P[1] === "o" && m === "GET" && P[3] === "video") { const s = opens(P[2]); if (!s) return json(res, 404, {}); return FILM ? json(res, 200, filmed(s, false)) : json(res, 503, { error: "We can’t make videos right now. Please try again later." }); }
  if (P[1] === "o" && m === "POST") { const s = opens(P[2]); if (!s) return json(res, 404, {}); const q = parse(await body(req, 500)), h = int(q.heard, 0, 99) || 0; if (byG.get(s.g) !== s) throw gone(); s.opened = s.opened || { at: Date.now(), heard: 0 }; s.opened.heard = Math.max(s.opened.heard, h); save(s); return json(res, 200, {}); }
  json(res, 404, { error: "Not found" });
}

/* one file with everything inside: fonts, box, stars and voices. Opens in any browser, with no internet and without us */
const uri = (type, b) => `data:${type};base64,${b.toString("base64")}`;
function keep(s) {
  const f = p => files.get(p), css = p => f(p).body.toString().replace(/url\((fonts\/[^)]+)\)/g, (m, u) => `url(${uri("font/woff2", f("/a/" + u).body)})`), js = p => `<script>${f(p).body.toString().replace(/<\/script/gi, "<\\/script")}</script>`;
  const g = gift(s, s.g, { env: letter(s) }), names = s.people.filter(p => p.e); g.voices = g.voices.map((v, i) => ({ ...v, s: uri("audio/mp4", fs.readFileSync(clip(s, names[i].id))) }));
  const box = `window.BOX={quad:${JSON.stringify(BOXQ)},frames:${JSON.stringify(Array.from({ length: 30 }, (_, i) => uri("image/webp", f(`/a/box/${String(i).padStart(2, "0")}.webp`).body)))},bed:"${uri("audio/mp4", f("/a/bed.m4a").body)}"};`;
  let t = PAGES.gift.replace(/<link rel="icon"[^>]*>/, "").replace(/<link rel="stylesheet"[^>]*>/g, "").replace(/<script src=[^>]*><\/script>/g, "").replace("{{data}}", () => JSON.stringify(g).replace(/</g, "\\u003c")).replace(/<title>[^<]*<\/title>/, () => `<title>${esc(s.a)} &amp; ${esc(s.b)}</title><style>${css("/a/site.css")}${css("/a/gift.css")}${css("/a/arrive.css")}</style>`);
  return Buffer.from(t.replace("</body>", () => ["/a/lib/astronomy.browser.min.js", "/a/lib/data.js", "/a/lib/patrika.js", "/a/lib/stars-named.js", "/a/seats.js", "/a/arrive.js"].map(js).join("") + `<script>${box}</script>` + js("/a/gift.js") + "</body>"));
}
const BOXQ = JSON.parse(/quad:(\[\[.*?\]\])/.exec(files.get("/a/box.js").body.toString())[1]);

/* ---------- who asks for what ---------- */
async function handle(req, res) {
  let p; try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) { p = "/nothing-here"; }
  if (/^www\.houseofarundhati\.com$/i.test(req.headers.host || "")) { res.writeHead(301, { Location: HOME + (/^\/[^\s]*$/.test(req.url) ? req.url : "/") }); return res.end(); }
  const P = p.split("/").filter(Boolean), get = req.method === "GET" || req.method === "HEAD";
  if (P[0] !== "healthz" && flood(req)) { res.writeHead(429, { ...HEAD, "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60", "Cache-Control": "no-store" }); return res.end("Slow down a little, and try again in a minute."); }
  if (P[0] === "desk" && !(DESK && P[1] && same(P[1], DESK)) && tooMany(req, "desk", 20)) return json(res, 429, {});
  if (p === "/healthz") { let ok = true; try { fs.accessSync(SKIES, fs.constants.W_OK); } catch (e) { ok = false; } res.writeHead(ok ? 200 : 503, { "Content-Type": "text/plain", "Cache-Control": "no-store" }); return res.end(ok ? "ok" : "disk"); }
  if (P[0] === "desk" && P[2] === "box" && req.method === "POST" && DESK && same(P[1], DESK)) { const q = parse(await body(req, 300)), r = await boxes.answer(q.id, q.do); return r ? json(res, 200, { state: r }) : json(res, 404, {}); }
  if (P[0] === "desk" && P[2] === "words" && req.method === "POST" && DESK && same(P[1], DESK)) { const q = parse(await body(req, 6e4)), s = byG.get(q.g); if (!s) return json(res, 404, {}); let n = 0; for (const [k, v] of Object.entries(q.words || {})) { const w = s.people.find(p => p.n === k || p.id === k); if (w) { w.t = text(v[0], 1100); w.x = text(v[1], 1100); n++; } } save(s); return json(res, 200, { written: n }); }
  if (P[0] === "api" && P[1] === "hit" && req.method === "POST") { if (!tooMany(req, "hit", 2000)) counts.event(req, String(await body(req, 40))); res.writeHead(204, HEAD); return res.end(); }
  if (P[0] === "api") return api(req, res, P);
  if (!get) { res.writeHead(405, { Allow: "GET, HEAD" }); return res.end(); }
  const f = files.get(p);
  if (f) {
    if (/^(audio|video)/.test(f.type)) return bytes(req, res, f.type, f.body, "public, max-age=604800");
    const ae = req.headers["accept-encoding"] || "", z = f.br && /\bbr\b/.test(ae) ? "br" : f.gz && /\bgzip\b/.test(ae) ? "gzip" : "", out = z === "br" ? f.br : z ? f.gz : f.body;
    res.writeHead(200, { ...HEAD, "Content-Type": f.type, "Cache-Control": req.url.includes("?v=" + VER) || /woff2|webp/.test(f.type) ? "public, max-age=31536000, immutable" : "no-cache", "Vary": "Accept-Encoding", "Content-Length": out.length, ...(z ? { "Content-Encoding": z } : {}) });
    return res.end(req.method === "HEAD" ? undefined : out);
  }
  if (P.length === 1 && GUIDES.has(P[0])) { const g = GUIDES.get(P[0]), url = HOME + "/" + g.slug; if (p !== "/" + g.slug) { res.writeHead(301, { Location: "/" + g.slug }); return res.end(); }
    return html(req, res, "guide/" + g.slug, { title: g.t, canon: "/" + g.slug, og: { t: g.h, d: g.d, i: "/a/og-star.jpg" }, data: g.flip ? { ...pub(DEMO), sample: true, at: "/sample", people: DEMO.people.map(q => ({ ...q, s: `/a/s/demo-${q.id}.m4a`, e: SHAPES["demo-" + q.id] })) } : {}, ld: [ORG, { "@type": "Article", headline: g.h, description: g.d, url, mainEntityOfPage: url, image: HOME + "/a/og-star.jpg", datePublished: "2026-12-29", dateModified: g.day, author: { "@id": ORG["@id"] }, publisher: { "@id": ORG["@id"] } }, { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "House of Arundhati", item: HOME + "/" }, { "@type": "ListItem", position: 2, name: g.n, item: url }] }, faqs(g.faq)] }); }
  if (p === "/") return html(req, res, "home", { canon: "/", ld: [ORG, { "@type": "WebSite", name: "House of Arundhati", url: HOME + "/", publisher: { "@id": ORG["@id"] } }, ...Object.entries(NAMES).map(([k, n]) => ({ "@type": "Product", name: n[0], description: n[1], image: HOME + (k === "with" ? "/a/shots/book-open.webp" : "/a/og-box.jpg"), brand: { "@type": "Brand", name: "House of Arundhati" }, offers: { "@type": "Offer", price: PRICE[k], priceCurrency: "USD", url: HOME + "/#price", seller: { "@id": ORG["@id"] }, ...(KEY && !TEST ? { availability: "https://schema.org/InStock" } : {}) } })), faqs(PAGE_FAQ)], data: { boxes: boxes.on(), demo: Object.fromEntries(["nani", "dada", "riya", "kabir", "mummy"].map(k => [k, SHAPES["demo-" + k]])), reviews: REVIEWS } });
  if (p === "/find") { PAGES.find = page("find").replaceAll("{{mail}}", () => WHO.mail ? `<a href="mailto:${esc(WHO.mail)}?subject=I%20lost%20my%20link">${esc(WHO.mail)}</a>` : "the address in our privacy policy"); return html(req, res, "find", { canon: "/find", data: { on: !!POST } }); }
  if (p === "/privacy" || p === "/terms") { const n = p.slice(1); PAGES[n] = page(n).replace("{{who}}", () => WHO.name ? `House of Arundhati is run by ${esc(WHO.name)}${WHO.at ? ", " + esc(WHO.at) : ""}. ` : "").replaceAll("{{mail}}", () => WHO.mail ? `Write to us at <a href="mailto:${esc(WHO.mail)}">${esc(WHO.mail)}</a>.` : "Use the message we sent you about your gift, and reply to it."); return html(req, res, n, { canon: p }); }
  if (P[0] === "booked" && P[1] && P.length === 2) { const b = await boxes.find(P[1]); if (b) return html(req, res, "booked", { priv: true, title: "Your wooden box", data: { ...b, cs: P[1] } }); return html(req, res, "lost", { status: 404, priv: true }); }
  if (p === "/choose") return html(req, res, "choose", { canon: "/choose", og: { t: "See it with their names on it", d: "Their sky, their book, and a carved wooden box.", i: "/a/og-box.jpg" }, data: { ...pub(DEMO), boxes: boxes.on(), a: "", b: "", people: [["Nani", 0], ["Dada ji", 1], ["Mummy", 2], ["Masi", 3], ["Rohan", 6]].map(([n, k], i) => { const q = TRY[k]; return { id: "p" + i, n, seat: i, t: q.t, x: q.x, s: q.s, e: q.e, w: "ok", smp: 1 }; }) } });
  if (P[0] === "make" && P.length <= 2) { const i = P[1] && INVITES.get(P[1]); if (P[1] && !i) return html(req, res, "lost", { status: 404, priv: true }); if (i) rouse(); return html(req, res, "make", { priv: !!i, title: i ? "A gift for a couple you love" : undefined, canon: i ? undefined : "/make", og: i ? { t: i.a ? `For ${i.a} and ${i.b}` : "This one is yours to give", d: "A gift for a couple, made of their family’s voices. It’s free, and it takes about five minutes to begin.", i: "/a/og-box.jpg" } : { t: "Make a sky for a couple you love", d: "Every star is someone who loves them. It’s free to make.", i: "/a/og-star.jpg" }, data: i ? { invite: i.invite, a: i.a, b: i.b } : {} }); }
  if (P[0] === "sample" && P.length <= 2) { // Ira and Neel, the invented family from the homepage: their sky, their book, and one page for each code in it
    const w = P[1] && DEMO.people.find(q => q.id === P[1]);
    if (P.length === 1) return html(req, res, "gift", { priv: true, title: "Ira & Neel, a sample", og: { t: "Something has come for you both", d: "A sample gift, made of a family’s voices. Open it with your sound on.", i: "/a/og-box.jpg" }, data: { ...pub(DEMO), from: "", env: { note: "", by: "Riya", more: 4 }, mark: "A sample. The family is invented, the voices are AI", voices: DEMO.people.map(q => ({ n: q.n, i: q.seat, t: q.t || q.x, x: q.t && q.x, s: `/a/s/demo-${q.id}.m4a`, e: SHAPES["demo-" + q.id] })), cta: { t: "Make one for a couple you love", h: "/make" } } });
    if (P[1] === "reel") return html(req, res, "reel", { priv: true, title: "The film", data: { ...pub(DEMO), future: true, voices: DEMO.people.map(q => ({ n: q.n, i: q.seat, t: q.t || q.x, x: q.t && q.x, s: `/a/s/demo-${q.id}.m4a`, e: SHAPES["demo-" + q.id] })) } });
    if (P[1] === "book") return html(req, res, "book", { canon: "/sample/book", og: { t: "A book of everything they said", d: "Turn the pages of a sample, and hear the voices.", i: "/a/og-star.jpg" }, title: "A book of your family’s voices: turn the pages of a sample", data: { ...pub(DEMO), sample: true, at: "/sample", back: "/#book", people: DEMO.people.map(q => ({ ...q, s: `/a/s/demo-${q.id}.m4a`, e: SHAPES["demo-" + q.id] })) } });
    if (w) return html(req, res, "hear", { priv: true, title: w.n, data: { a: DEMO.a, b: DEMO.b, all: "/sample", sample: true, n: w.n, t: w.t, x: w.x, e: SHAPES["demo-" + w.id], s: `/a/s/demo-${w.id}.m4a` } });
  }
  if (P[0] === "s" && Object.hasOwn(SAMPLES, P[1] || "")) { const s = SAMPLES[P[1]]; return html(req, res, "gift", { priv: true, title: `${s.a} & ${s.b}`, data: { ...s.gift, a: s.a, b: s.b, voices: s.gift.voices.map(v => ({ ...v, s: `/a/s/${v.k}.m4a`, e: SHAPES[v.k] })), cta: { t: "Make the real one, free", h: "/make/" + s.invite } } }); }
  if (P[0] === "g") {
    const s = byG.get(P[1]);
    const trying = !!s && new URL(req.url, "http://x").searchParams.has("try") && s.people.some(q => !q.e); if (s) pen(s);
    if (s && !s.wrapped && s.people.some(q => !q.e || unwritten(q))) rouse(); if (s && !s.wrapped && s.people.filter(q => q.e).length > 2 && (P.length === 2 || P[2] === "listen")) nudge(FILM);
    if (s && P.length === 2) return html(req, res, "sky", { priv: true, title: `The sky for ${s.a} & ${s.b}`, data: { g: s.g, ...mine(s) } });
    if (s && P[2] === "choose" && P.length === 3) return html(req, res, "choose", { priv: true, title: `For ${s.a} & ${s.b}`, data: { g: s.g, ...mine(s), boxes: boxes.on() } });
    if (s && P[2] === "give" && P.length === 3) { if (!s.wrapped) { res.writeHead(303, { ...HEAD, Location: "/g/" + s.g, "Cache-Control": "no-store" }); return res.end(); } return html(req, res, "give", { priv: true, title: "Give it to them", data: { g: s.g, ...mine(s) } }); }
    if (s && P[2] === "arrive" && s.people.some(q => q.e)) return html(req, res, "gift", { priv: true, title: `${s.a} & ${s.b}`, data: gift(s, s.g, { env: letter(s), again: true, mark: "This is how it arrives. Only you can see this one", back: "/g/" + s.g, cta: { t: "Back to giving it", h: `/g/${s.g}/${s.wrapped ? "give" : ""}` } }) });
    if (s && P[2] === "listen") return html(req, res, "gift", { priv: true, title: `${s.a} & ${s.b}`, data: gift(s, s.g, { all: true, trying, mark: trying ? "A preview, only for you. Sample voices are AI" : "A preview, only for you", back: "/g/" + s.g, cta: { t: "Back to the family", h: "/g/" + s.g } }) });
    if (s && P[2] === "card") return html(req, res, "card", { priv: true, title: `A card for ${s.a} & ${s.b}`, data: { ...pub(s), o: s.o, seats: s.people.filter(q => q.e).map(q => q.seat), n: s.people.filter(q => q.e).length } });
  }
  const seeing = P[0] === "g" && P.length === 3 && byG.get(P[1]), full = !!seeing && new URL(req.url, "http://x").searchParams.has("try") && seeing.people.some(q => !q.e);
  if (seeing && P[2] === "reel" && seeing.people.some(q => q.e)) { const s = seeing; return html(req, res, "reel", { priv: true, title: "The film", data: { ...gift(s, s.g, {}), future: Date.UTC(s.y, s.m - 1, s.d) > Date.now() } }); } // what the film service points its camera at
  if (seeing && P[2] === "film" && hasFilm(seeing) && (full || seeing.people.filter(q => q.e).length >= 3)) { const s = seeing; return html(req, res, "film", { priv: true, title: `${s.a} & ${s.b}, the film`, data: { film: { ...pub(s), trying: full, back: "/g/" + s.g, voices: gift(s, s.g, full ? { all: true, trying: true } : {}).voices } } }); }
  if (seeing && P[2] === "book" && (full || seeing.people.some(q => q.e))) { const s = seeing; return html(req, res, "book", { priv: true, title: `${s.a} & ${s.b}, the book`, data: { ...pub(s), at: "/o/" + s.o, back: "/g/" + s.g + "#book", trying: full, has: hasFilm(s), people: pages(s, full) } }); }
  if (P[0] === "g" && byG.get(P[1]) && P[2] === "keep" && byG.get(P[1]).wrapped) { const s = byG.get(P[1]), b = keep(s); res.writeHead(200, { ...HEAD, "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${(s.a + "-and-" + s.b).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "their"}-sky.html"`, "Cache-Control": "private, no-store", "Content-Length": b.length }); return res.end(req.method === "HEAD" ? undefined : b); }
  if (P[0] === "paid" && P[1]) { const s = [...byG.values()].find(k => k.cs?.id === P[1] || k.paid?.cs === P[1]); if (s) { await settle(s).catch(() => { }); res.writeHead(303, { ...HEAD, Location: "/g/" + s.g, "Cache-Control": "no-store" }); return res.end(); } }
  if (P[0] === "v") { const s = byV.get(P[1]); if (s && !s.wrapped) rouse(); if (s) return html(req, res, "family", { priv: true, title: "A secret for the family", og: (() => { const w = s.people.find(q => q.id === new URL(req.url, "http://x").searchParams.get("p")); return { t: w ? `${w.n}, this star is yours` : "One of these stars is yours", d: `A secret from ${s.a} and ${s.b}. Open it, press once and talk.`, i: "/a/og-star.jpg" }; })(), data: { v: s.v, ...pub(s), wrapped: s.wrapped && !s.late, when: s.when || "", people: s.people.map(q => ({ id: q.id, n: q.n, seat: q.seat, host: !!q.host, q: q.q || "", sent: !!q.e })) } }); }
  if ((P[0] === "o" || P[0] === "g") && P[2] === "video.mp4" && P.length === 3) { const s = P[0] === "o" ? opens(P[1]) : byG.get(P[1]); if (s && s.wrapped) { const tv = P[0] === "g" && hasFilm(s) && new URL(req.url, "http://x").searchParams.has("tv"); return disk(req, res, path.join(FILMS, reel(s, tv)), `${(s.a + "-and-" + s.b).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "their"}${tv ? "-for-the-tv" : ""}.mp4`); } }
  if (P[0] === "o" && P[2] === "cover.jpg") { const s = byO.get(P[1]); if (s && s.wrapped) try { return bytes(req, res, "image/jpeg", fs.readFileSync(path.join(FILMS, cover(s))), "public, max-age=3600"); } catch (e) { shoot(s); } const g = files.get("/a/og-box.jpg"); return bytes(req, res, "image/jpeg", g.body, "no-store"); }
  if (P[0] === "o" && P[2]) { const s = opens(P[1]), i = s ? s.people.findIndex(q => q.e && q.id === P[2]) : -1; if (i >= 0) { const q = s.people[i]; return html(req, res, "hear", { priv: true, title: q.n, data: { all: "/o/" + s.o, a: s.a, b: s.b, n: q.n, t: q.t || "", x: q.x || "", e: q.e, s: `/m/${s.o}/${q.id}.m4a?${q.at}` } }); } }
  if (P[0] === "o") { const s = byO.get(P[1]); if (s && s.wrapped) { shoot(s); const og = { t: `For ${s.a} and ${s.b}`, d: "Something has come for you both. Open it together, with your sound on.", i: `/o/${s.o}/cover.jpg` }; if (s.seal > Date.now()) return html(req, res, "sealed", { priv: true, title: `For ${s.a} & ${s.b}`, data: { a: s.a, b: s.b, seal: s.seal }, og }); return html(req, res, "gift", { priv: true, title: `${s.a} & ${s.b}`, data: gift(s, s.o, { o: s.o, video: !!FILM, env: letter(s) }), og }); } if (s) return html(req, res, "lost", { status: 404, priv: true, data: { soon: true } }); }
  if (P[0] === "m" && P[2]) { const s = byG.get(P[1]) || opens(P[1]), q = s && s.people.find(k => k.e && k.id === P[2].replace(/\.m4a$/, "")); if (q) try { return bytes(req, res, "audio/mp4", fs.readFileSync(clip(s, q.id)), "private, no-store"); } catch (e) { } }
  if (P[0] === "desk" && DESK && P[1] && same(P[1], DESK) && P[2] === "me") return json(res, 200, { youLookLike: ip(req), via: Object.fromEntries(Object.entries(req.headers).filter(([k]) => /ip|forward|edge|proto|host/.test(k))) });
  if (P[0] === "desk" && DESK && P[1] && same(P[1], DESK) && P[2] === "numbers") { res.setHeader("Set-Cookie", "mine=1; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax"); PAGES.numbers = page("numbers").replace("{{body}}", () => counts.html([...byG.values()], PRICE, copies.state(), room(), wants(), { on: boxes.on(), key: !!KEY, list: boxes.list() })); return html(req, res, "numbers", { priv: true }); }
  if (P[0] === "desk" && DESK && P[1] && same(P[1], DESK)) {
    const asks = fs.existsSync(ASKS) ? read(ASKS).trim().split("\n").map(l => JSON.parse(l)) : [];
    return json(res, 200, { copies: copies.state(), skies: [...byG.values()].sort((a, b) => b.made - a.made).map(s => ({ for: `${s.a} & ${s.b}`, from: s.from, contact: s.contact, plan: s.plan || "sky", wantsWrapping: !!s.wants, paid: s.paid ? `$${s.paid.amount}${s.paid.test ? " (test)" : ""} on ${new Date(s.paid.at).toISOString().slice(0, 16)}` : s.cs ? "payment page opened" : null, made: new Date(s.made).toISOString().slice(0, 16), voices: `${s.people.filter(q => q.e).length} of ${s.people.length}`, wordsToCheck: s.people.filter(q => own(q).w === "draft").length, wrapped: s.wrapped, opened: s.opened ? new Date(s.opened.at).toISOString().slice(0, 16) : null })), requests: asks.reverse().slice(0, 200) });
  }
  html(req, res, "lost", { status: 404, priv: true });
}
const server = http.createServer((req, res) => { handle(req, res).catch(e => { const c = e instanceof SyntaxError ? 400 : e.code === "ENOSPC" ? 503 : [404, 413, 503].includes(e.code) ? e.code : 500; if (c >= 500) console.error(e.message); if (!res.headersSent) json(res, c, { error: { 413: "That recording is too long. One minute is the most.", 404: "This gift isn’t here any more.", 503: "It’s very busy right now. Please try again in a few seconds." }[c] || "Something went wrong. Please try again." }); }); });
server.requestTimeout = 600000; server.headersTimeout = 20000; server.keepAliveTimeout = 65000;
wake().then(() => boxes.start()).then(() => (tidy(), server).listen(PORT, "0.0.0.0", () => { console.log(`House of Arundhati on port ${PORT}, ${byG.size} skies, copies ${copies.on ? "on" : "off"}`); const look = () => copies.check().catch(e => console.error("checking the copies:", e.message)); setTimeout(look, 3000).unref(); setInterval(look, 6 * 36e5).unref(); })).catch(e => { console.error("could not start:", e.message); process.exit(1); });
/* a new version is coming: let voices that are being sent finish, copy what's left, then go */
for (const g of ["SIGTERM", "SIGINT"]) process.on(g, async () => { if (leaving) return; leaving = true; server.close(); server.closeIdleConnections(); const t = Date.now(); while ((busy || line.length) && Date.now() - t < 15000) await new Promise(r => setTimeout(r, 50)); counts.save(); await copies.finish(8000); process.exit(0); });
process.on("unhandledRejection", e => console.error("unhandled:", e?.message || e)); process.on("uncaughtException", e => { console.error("crashed:", e.message); process.exit(1); });
