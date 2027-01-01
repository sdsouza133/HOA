// the public path after the film: names carried over, box first, own voice last, price at wrapping
const P = require(process.env.PUPPETEER || "puppeteer-core"), fs = require("fs");
const z = ms => new Promise(r => setTimeout(r, ms)), B = "http://localhost:8791", O = require("path").join(__dirname, "out") + "/";
(async () => {
  const b = await P.launch({ executablePath: process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + __dirname + "/mic.wav", "--mute-audio", "--disable-features=HardwareMediaKeyHandling,MediaSessionService,AudioServiceSandbox", "--autoplay-policy=no-user-gesture-required"] });
  const p = await b.newPage(), er = [];
  p.on("pageerror", e => er.push(e.message)); p.on("console", m => m.type() === "error" && er.push(m.text()));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const c = q => p.evaluate(q => { const e = document.querySelector(q); if (!e || e.disabled) throw new Error("cannot press " + q); e.click(); }, q), t = q => p.$eval(q, e => e.textContent), s = n => p.screenshot({ path: O + "q-" + n + ".jpg", type: "jpeg", quality: 80 }), next = async w => console.log(w + ":", await t("#next h2"), "|", await t("#next p"), "|", await t("#next .b"));
  await p.goto(B + "/make?with=us"); await p.evaluate(() => sessionStorage.setItem("sky-draft", JSON.stringify({ a: "Meera", b: "Anil", skip: 2 }))); await p.reload(); await z(700);
  await p.type("#city", "mumb"); await c("#cs button"); await z(1300); await c('[data-s="3"] .b'); await z(500); await c('[data-s="4"] .b'); await z(700);
  for (const n of ["Rohan", "Nani", "Masi"]) { await p.type("#pn", n); await p.keyboard.press("Enter"); await z(100); }
  await c("#n5"); await z(500); await p.type("#me", "Kavya"); await p.type("#how", "kavya@example.com");
  await Promise.all([p.waitForNavigation(), c("#n6")]); await p.waitForFunction(() => document.querySelector("#hang").classList.contains("go"), { timeout: 25000 }); await z(1400); await s("hung"); await c("#hlater"); await z(1600); await s("home"); await next("first");
  await Promise.all([p.waitForNavigation(), c("#next .b")]); await z(700); await p.goBack(); await z(1200); await next("after looking");
  const g = await p.evaluate(() => PAGE.g), api = (u, o) => fetch(B + u, o).then(r => r.json()), post = o => api("/api/g/" + g, { method: "POST", body: JSON.stringify(o) }); let S = await api("/api/g/" + g); console.log("plan", S.plan, "price", S.price);
  await post({ askedAll: true }); for (const q of S.people.filter(q => !q.host).slice(0, 2)) await fetch(`${B}/api/v/${S.v}?p=${q.id}`, { method: "POST", body: fs.readFileSync(__dirname + "/mic.wav") });
  await p.reload(); await z(1200); await next("everyone asked"); await Promise.all([p.waitForNavigation(), c("#next .b")]); await z(1500); console.log("recording page:", await t("#hey"));
  await c("#mic"); await p.waitForFunction(() => document.querySelector("#mic").classList.contains("go")); await z(2600); await c("#mic"); await z(600); await c("#send"); await p.waitForFunction(() => document.querySelector('[data-s="3"]').classList.contains("on"), { timeout: 15000 }); await z(600); console.log(await t("#dn"), "|", await t("#ds")); await Promise.all([p.waitForNavigation(), c("#on2")]);
  for (const q of S.people.filter(q => !q.host).slice(2)) await fetch(`${B}/api/v/${S.v}?p=${q.id}`, { method: "POST", body: fs.readFileSync(__dirname + "/mic.wav") }); await post({ played: true }); await p.reload(); await z(1200); await next("all in and heard"); await s("wrap"); await c("#next .tx"); await z(700); await next("after choosing just the sky"); console.log("price now", (await api("/api/g/" + g)).price); await c("#next .tx"); await z(700); await next("and back"); await s("wrap2");
  console.log("errors", er.length ? er : "none"); await b.close(); process.exit();
})().catch(e => { console.log("FAIL", e.message); process.exit(1); });
