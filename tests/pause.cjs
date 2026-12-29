// pause and play again, and a phone call in the middle of a voice (about 25 s)
const P = require(process.env.PUPPETEER || "puppeteer-core"), z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await P.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--mute-audio", "--autoplay-policy=no-user-gesture-required", "--disable-features=HardwareMediaKeyHandling,MediaSessionService"] }), p = await b.newPage(), er = [];
  p.on("pageerror", e => er.push(e.message)); await p.evaluateOnNewDocument(() => { const A = window.Audio; window.Audio = function (...a) { const x = new A(...a); window.VO = x; return x; }; });
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.goto("http://localhost:8791/"); await z(1000); await p.evaluate(() => scrollTo({ top: innerHeight * 5.35, behavior: "instant" })); await z(400);
  const s = async w => console.log(w + ":", await p.evaluate(() => `${VO.src.split("/").pop() || "no voice"} ${VO.paused ? "quiet" : "playing"} at ${VO.currentTime.toFixed(1)}, button says ${document.querySelector("#pp").textContent}, name ${document.querySelector("#sn").textContent}`));
  await p.evaluate(() => document.querySelector("#play").click()); await z(6000); await s("Nani speaking"); await p.evaluate(() => document.querySelector("#pp").click()); await z(600); await s("pressed Pause"); await p.evaluate(() => document.querySelector("#pp").click()); await z(1500); await s("pressed Play"); await p.evaluate(() => VO.pause()); await z(600); await s("a call comes in"); await p.evaluate(() => document.querySelector("#pp").click()); await z(1500); await s("Play after the call"); await z(15000); await s("later");
  console.log("errors", er.length ? er : "none"); await b.close(); process.exit();
})().catch(e => { console.log("FAIL", e.message); process.exit(1); });
