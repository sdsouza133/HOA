// press Play and let the film run by itself; note when each part starts and that it waits for every voice
const P = require(process.env.PUPPETEER || "puppeteer-core");
const z = ms => new Promise(r => setTimeout(r, ms)), B = process.argv[2] || "http://localhost:8791";
(async () => {
  const b = await P.launch({ executablePath: process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--mute-audio", "--disable-features=HardwareMediaKeyHandling,MediaSessionService,AudioServiceSandbox", "--autoplay-policy=no-user-gesture-required"] });
  const p = await b.newPage(), er = [];
  p.on("pageerror", e => er.push(e.message)); p.on("console", m => m.type() === "error" && er.push(m.text()));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await p.goto(B + "/"); await z(1200); await p.click("#play"); const t = Date.now(); let was = "", out = [];
  while (Date.now() - t < 100000) {
    const s = await p.evaluate(() => { const v = [...document.querySelectorAll("#hero,.cap,#say,#fin")].filter(e => +getComputedStyle(e).opacity > .6)[0]; return v ? (v.id === "say" ? document.querySelector("#sn").textContent : v.textContent.trim().slice(0, 34)) : ""; });
    if (s && s !== was) { was = s; out.push(`${((Date.now() - t) / 1000).toFixed(1)}s ${s.replace(/\d+:\d+ .m/, "clock ")}`); }
    if (/^One sky/.test(s)) break; await z(200);
  }
  console.log(out.join("\n")); await z(1500); console.log("button after:", await p.$eval("#pp", e => e.textContent), "| errors", er.length ? er : "none");
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await z(400); await p.click("#play"); await z(2500);
  await p.evaluate(() => dispatchEvent(new Event("touchmove"))); await z(200); const a = await p.evaluate(() => scrollY); await z(900); const c = await p.evaluate(() => scrollY); const fine = a === c && /^One sky/.test(was) && !er.length; console.log(fine ? "ok  " : "BAD ", "a finger stops it:", a === c, await p.$eval("#pp", e => e.textContent));
  await b.close(); process.exit(fine ? 0 : 1);
})().catch(e => { console.log("FAIL", e.message); process.exit(1); });
