/* A gift in, its video out. It can only film our own site, it has no public address, and it keeps nothing after the answer. */
"use strict";
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), { spawn } = require("child_process"), P = require(process.env.PUPPETEER || "puppeteer-core");
const SITE = process.env.SITE || "https://houseofarundhati.com", CHROME = process.env.CHROME; let waiting = 0, last = Promise.resolve();
const get = async (u, to) => { const r = await fetch(new URL(u, SITE), { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error("file " + r.status); fs.writeFileSync(to, Buffer.from(await r.arrayBuffer())); return to; };
/* the voices at their moments, the music stepping back whenever somebody speaks, and a small bell as each star lights */
function mix(S, dir) {
  const I = [], F = [], end = S.end, vs = [], bs = [], B = [...S.bells, ...S.voices.map(v => [v.at - .35, v.note])], st = "aformat=sample_rates=48000:channel_layouts=stereo";
  S.voices.forEach((v, i) => { I.push("-i", path.join(dir, `v${i}.m4a`)); F.push(`[${i + 2}:a]${st},adelay=${Math.round(v.at * 1000)}:all=1[v${i}]`); vs.push(`[v${i}]`); });
  B.forEach(([t, f], i) => { F.push(`aevalsrc='0.10*min(1,t/0.012)*(exp(-2.6*t)*sin(2*PI*${f}*t)+0.31*exp(-3.6*t)*sin(2*PI*${(f * 2.01).toFixed(1)}*t)+0.18*exp(-4.8*t)*sin(2*PI*${(f * 3.02).toFixed(1)}*t))':d=2.8:s=48000,aformat=channel_layouts=stereo,adelay=${Math.round(Math.max(0, t) * 1000)}:all=1[b${i}]`); bs.push(`[b${i}]`); });
  F.push(`${vs.join("")}amix=inputs=${vs.length}:normalize=0:duration=longest,apad,atrim=0:${end},asplit[vo][key]`, `[1:a]${st},volume=.55,afade=t=in:d=2.5,afade=t=out:st=${end - 3.2}:d=3[bed]`, "[bed][key]sidechaincompress=threshold=0.006:ratio=9:attack=180:release=1100[low]", `${bs.join("")}amix=inputs=${bs.length}:normalize=0:duration=longest,apad,atrim=0:${end}[bell]`, "[vo][low][bell]amix=inputs=3:normalize=0:duration=first,volume=1.5,alimiter=limit=0.89:level=0[a]");
  return [I, F.join(";")];
}
async function film(key, wide, dir, note, still) {
  const b = await P.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--mute-audio", "--disable-features=HardwareMediaKeyHandling,MediaSessionService"] });
  try {
    const p = await b.newPage(); let wrong = ""; p.on("pageerror", e => { wrong = e.message; }); await p.setViewport(still ? { width: 600, height: 315, deviceScaleFactor: 2 } : wide ? { width: 960, height: 540, deviceScaleFactor: 2 } : { width: 540, height: 960, deviceScaleFactor: 2 });
    const r = await p.goto(`${SITE}${key}`, { waitUntil: "load", timeout: 60000 }); if (r.status() !== 200) throw new Error("page " + r.status()); await p.evaluate(() => REEL.ready);
    if (still) { const f = path.join(dir, "cover.jpg"); await p.evaluate(() => { for (let n = 0; n < 14; n++) REEL.frame(n); }); await p.screenshot({ path: f, type: "jpeg", quality: 88 }); return f; }
    const S = await p.evaluate(() => ({ ...REEL.sound, fps: REEL.fps, frames: REEL.frames, w: REEL.canvas.width, h: REEL.canvas.height })); await Promise.all([get(S.bed, path.join(dir, "bed.m4a")), ...S.voices.map((v, i) => get(v.s, path.join(dir, `v${i}.m4a`)))]);
    const [I, F] = mix(S, dir), out = path.join(dir, "film.mp4"); let ff = null, done = null, n = 0, head = null;
    const begin = codec => { const raw = codec.startsWith("avc1"); if (!raw) { head = Buffer.alloc(32); head.write("DKIF", 0); head.writeUInt16LE(32, 6); head.write(codec.startsWith("vp09") ? "VP90" : "VP80", 8); head.writeUInt16LE(S.w, 12); head.writeUInt16LE(S.h, 14); head.writeUInt32LE(S.fps, 16); head.writeUInt32LE(1, 20); }
      ff = spawn("ffmpeg", ["-hide_banner", "-v", "error", "-y", "-f", raw ? "h264" : "ivf", ...(raw ? ["-framerate", String(S.fps)] : []), "-i", "pipe:0", "-stream_loop", "-1", "-t", String(S.end), "-i", path.join(dir, "bed.m4a"), ...I, "-filter_complex", F, "-map", "0:v", "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-color_range", "tv", "-profile:v", "high", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-r", String(S.fps), "-g", "96", "-c:a", "aac", "-b:a", "160k", "-map_metadata", "-1", "-movflags", "+faststart", "-t", String(S.end), out], { stdio: ["pipe", "ignore", "pipe"] });
      let e = ""; ff.stderr.on("data", d => { e = (e + d).slice(-500); }); ff.stdin.on("error", () => { }); done = new Promise((ok, no) => { ff.on("error", no); ff.on("close", c => c === 0 ? ok() : no(new Error("ffmpeg " + c + " " + e))); }); done.catch(() => { }); if (head) ff.stdin.write(head); };
    const put = d => new Promise(ok => { if (ff.stdin.write(d) || ff.exitCode !== null) return ok(); const go = () => { ff.stdin.off("drain", go); ff.off("close", go); ok(); }; ff.stdin.on("drain", go); ff.on("close", go); });
    await p.exposeFunction("give", async (k, v) => { if (k === "codec") { note.codec = v; return begin(v); } const d = Buffer.from(v, "base64"); if (k === "one") { const h = Buffer.alloc(12); h.writeUInt32LE(d.length, 0); h.writeUInt32LE(n, 4); n++; await put(h); } await put(d); });
    await p.evaluate(() => REEL.film(window.give)); if (wrong) throw new Error("drawing: " + wrong); ff.stdin.end(); await done; note.sec = S.end; return out;
  } finally { b.close().catch(() => { }); }
}
http.createServer((q, r) => {
  const u = new URL(q.url, "http://x"), key = u.pathname; if (key === "/") { r.writeHead(200); return r.end("ok"); }
  if (q.method !== "POST" || !/^\/(g\/[a-z0-9]{10,40}|sample)\/reel$/.test(key)) { r.writeHead(404); return r.end(); } if (waiting >= 8) { r.writeHead(503); return r.end(); }
  waiting++; q.resume(); last = last.then(async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "film-")), t = Date.now(), note = {};
    try { const still = u.searchParams.has("still"), f = await film(key, u.searchParams.has("wide"), dir, note, still), size = fs.statSync(f).size; if (!still) console.log("filmed", Math.round(note.sec) + "s in", Math.round((Date.now() - t) / 1000) + "s,", (size / 1e6).toFixed(1) + " MB", note.codec); r.writeHead(200, { "Content-Type": still ? "image/jpeg" : "video/mp4", "Content-Length": size }); await new Promise(ok => { fs.createReadStream(f).pipe(r).on("finish", ok).on("close", ok); }); }
    catch (e) { console.error("couldn't film:", e.message.slice(0, 400).replace(/\/g\/[a-z0-9]+/g, "/g/…")); if (!r.headersSent) r.writeHead(500); r.end(); } finally { waiting--; fs.rmSync(dir, { recursive: true, force: true }); }
  });
}).listen(Number(process.env.PORT) || 8080, "::", () => console.log("camera ready"));
