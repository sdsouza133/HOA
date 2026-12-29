// Keeps a second copy of every sky and every voice in a separate, private storage bucket in another part of the country.
// Each save is copied within seconds. If the disk is ever empty, everything comes back when the server starts. Erased things are erased there too.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const sha = b => crypto.createHash("sha256").update(b).digest("hex"), mac = (k, v) => crypto.createHmac("sha256", k).update(v).digest(), md5 = b => crypto.createHash("md5").update(b).digest("hex"), nap = ms => new Promise(r => setTimeout(r, ms));

module.exports = function (DATA, env = process.env) {
  const { COPY_BUCKET: B, COPY_ID: ID, COPY_SECRET: SECRET, COPY_ENDPOINT: END } = env, REGION = env.COPY_REGION || "auto", on = !!(B && ID && SECRET && /^https?:\/\//.test(END || ""));
  const local = on && /^http:\/\/localhost:\d+$/.test(END), base = on ? (local ? `${END}/${B}` : END.replace("://", `://${B}.`).replace(/\/$/, "")) : "", GONE = path.join(DATA, "gone.json");
  const REFILL = path.join(DATA, "refilling"), self = { good: () => true }; const kept = k => /^(skies\/[a-z0-9]+\.json|audio\/[a-z0-9]+\/[a-z0-9]+\.m4a|counts\/([0-9-]+|wants|boxes)\.json|requests\.jsonl)$/.test(k);
  async function call(method, key, { query = {}, data = Buffer.alloc(0) } = {}) {
    const e = s => encodeURIComponent(s).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase()), u = new URL(base + "/" + key.split("/").map(e).join("/")), q = Object.keys(query).sort().map(k => `${e(k)}=${e(query[k])}`).join("&"), t = new Date().toISOString().replace(/[-:]|\.\d+/g, ""), d = t.slice(0, 8), h = sha(data), scope = `${d}/${REGION}/s3/aws4_request`;
    const canon = [method, u.pathname, q, `host:${u.host}\nx-amz-content-sha256:${h}\nx-amz-date:${t}\n`, "host;x-amz-content-sha256;x-amz-date", h].join("\n"), sig = crypto.createHmac("sha256", mac(mac(mac(mac("AWS4" + SECRET, d), REGION), "s3"), "aws4_request")).update(`AWS4-HMAC-SHA256\n${t}\n${scope}\n${sha(canon)}`).digest("hex");
    const r = await fetch(u.origin + u.pathname + (q ? "?" + q : ""), { method, headers: { "x-amz-content-sha256": h, "x-amz-date": t, Authorization: `AWS4-HMAC-SHA256 Credential=${ID}/${scope}, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=${sig}` }, body: method === "PUT" ? data : undefined, signal: AbortSignal.timeout(30000) });
    if (!r.ok && !(method === "DELETE" && r.status === 404)) { await r.arrayBuffer().catch(() => { }); throw Object.assign(new Error(`copy ${method} ${r.status}`), { status: r.status }); } return r;
  }
  async function list(prefix = "") { const out = new Map(); let next; do { const x = await (await call("GET", "", { query: { "list-type": "2", prefix, ...(next ? { "continuation-token": next } : {}) } })).text(); for (const m of x.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) { const g = n => (new RegExp(`<${n}>([\\s\\S]*?)</${n}>`).exec(m[1]) || [])[1] || ""; out.set(g("Key").replace(/&amp;/g, "&"), g("ETag").replace(/&quot;|&#34;|"/g, "")); } next = /<IsTruncated>true/.test(x) ? (/<NextContinuationToken>([\s\S]*?)</.exec(x) || [])[1]?.replace(/&amp;/g, "&") : null; } while (next); return out; }

  /* what still has to be copied, and what still has to be erased. The erase list is on disk, so a restart can't forget it */
  const todo = new Set(); let gone = new Set(), unsaid = false, busy = false, last = 0, wrong = "", stored = 0; try { gone = new Set(JSON.parse(fs.readFileSync(GONE, "utf8"))); } catch (e) { }
  const note = () => { try { fs.writeFileSync(GONE + ".tmp", JSON.stringify([...gone])); fs.renameSync(GONE + ".tmp", GONE); unsaid = false; } catch (e) { unsaid = true; } };
  async function work() {
    if (!on || busy) return; busy = true; let wait = 1000;
    while (todo.size || gone.size) {
      const k = gone.size ? [...gone][0] : [...todo][0], bye = gone.has(k);
      try {
        if (bye) { if (k.endsWith("/")) for (const f of (await list(k)).keys()) await call("DELETE", f); else await call("DELETE", k); gone.delete(k); note(); }
        else { todo.delete(k); const f = path.join(DATA, k); if (fs.existsSync(f)) { const b = fs.readFileSync(f); if (self.good(k, b)) { await call("PUT", k, { data: b }); stored++; } else console.error("a damaged file was not copied:", k.split("/")[0]); } }
        last = Date.now(); wrong = ""; wait = 1000;
      } catch (e) { if (!bye) todo.add(k); if (wrong !== e.message) console.error(e.message); wrong = e.message; if (stop) break; await nap(wait); wait = Math.min(60000, wait * 2); }
    }
    busy = false;
  }
  let stop = false, soon = 0; const later = () => { if (on && !soon) soon = setTimeout(() => { soon = 0; work(); }, 700); };
  if (gone.size) later(); // an erase that a restart interrupted
  return Object.assign(self, {
    on, state: () => on ? { waiting: todo.size + gone.size, lastCopy: last ? new Date(last).toISOString().slice(0, 16) : null, copiedSinceStart: stored, problem: wrong || null } : "off",
    keep(k) { if (!on || !kept(k)) return; todo.add(k); later(); },
    erase(k) { if (!on) return; todo.forEach(t => (t === k || (k.endsWith("/") && t.startsWith(k))) && todo.delete(t)); gone.add(k); note(); later(); },
    /* if the disk was too full to write the erase list down, try again now that there's room */
    sure() { if (on && unsaid) note(); },
    /* before anything is served: an empty disk is filled again from the copies */
    async restore() {
      if (!on || (!fs.existsSync(REFILL) && fs.readdirSync(path.join(DATA, "skies")).some(f => f.endsWith(".json")))) return 0; fs.writeFileSync(REFILL, ""); let all; for (let i = 0; ; i++) try { all = await list(); break; } catch (e) { if (i > 4) throw e; await nap(1000 * 2 ** i); }
      const keys = [...all.keys()].filter(k => kept(k) && ![...gone].some(g => g === k || (g.endsWith("/") && k.startsWith(g)))); let i = 0, n = 0;
      await Promise.all(Array.from({ length: 6 }, async () => { while (i < keys.length) { const k = keys[i++], f = path.join(DATA, k); if (fs.existsSync(f) && md5(fs.readFileSync(f)) === all.get(k)) continue; for (let t = 0; ; t++) try { const b = Buffer.from(await (await call("GET", k)).arrayBuffer()); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".tmp", b); fs.renameSync(f + ".tmp", f); n++; break; } catch (e) { if (t > 3) throw e; await nap(500 * 2 ** t); } } })); fs.rmSync(REFILL, { force: true }); if (n) console.log(`brought back ${n} files from the copies`); return n;
    },
    /* one file that can't be read any more */
    async fetch(k) { if (!on) return null; for (let t = 0; t < 5; t++) try { return Buffer.from(await (await call("GET", k)).arrayBuffer()); } catch (e) { if (e.status === 404) return null; await nap(500 * 2 ** t); } return null; },
    /* now and then, compare everything and copy whatever is missing or different */
    async check() { if (!on) return; const all = await list(), walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : []; for (const f of walk(DATA)) { const k = path.relative(DATA, f).split(path.sep).join("/"); if (!kept(k)) continue; let b; try { b = await fs.promises.readFile(f); } catch (e) { continue; } if (all.get(k) === md5(b)) continue;
      if (self.good(k, b)) { todo.add(k); continue; } const c = all.has(k) ? await self.fetch(k) : null; if (c && self.good(k, c)) { fs.writeFileSync(f + ".tmp", c); fs.renameSync(f + ".tmp", f); console.log("mended a damaged file from its copy"); } else console.error("a damaged file has no good copy:", k.split("/")[0]); } later(); return all.size; },
    async finish(ms) { clearTimeout(soon); const t = Date.now(); work(); while ((todo.size || gone.size || busy) && Date.now() - t < ms) await nap(50); stop = true; }
  });
};
