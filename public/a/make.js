{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], KEEP = "sky-draft"; let jump = 0;
  const st = { s: 0, a: "", b: "", city: 9, place: "Edison", y: 2027, m: 5, d: 16, min: 1140, from: "", contact: "", people: [], who: "" };
  try { const k = JSON.parse(sessionStorage.getItem(KEEP) || "null"); if (k && (k.skip || k.invite === PAGE.invite)) { Object.assign(st, k, { s: 0 }); jump = k.skip; delete st.skip; } } catch (e) { }
  if (!PAGE.invite) st.plan = new URLSearchParams(location.search).get("with") === "us" ? "with" : st.plan === "with" ? "with" : "sky";
  const keep = () => { try { sessionStorage.setItem(KEEP, JSON.stringify({ ...st, invite: PAGE.invite })); } catch (e) { } };
  const sky = makeSky($("#sky"), { city: st.city, y: st.y, m: st.m, d: st.d, radius: (w, h) => Math.min(w * .43, h * (w < 700 ? .2 : .25)), cy: w => w < 700 ? .31 : .34, onframe: () => names.place() });
  const names = pinNames(sky, $("#ppl"), (p, i) => { const b = document.createElement("button"), s = document.createElement("span"); b.type = "button"; b.className = "dark"; s.textContent = p.n; b.append(s); b.setAttribute("aria-label", `Remove ${p.n}`); b.title = "Press to remove"; b.addEventListener("click", () => { st.people.splice(i, 1); folk(); }); return b; });
  /* six small stars at the top that join up as you go */
  const XY = [[6, 20], [28, 8], [50, 18], [74, 6], [96, 16], [118, 8]], prog = n => { $("#prog").setAttribute("aria-label", `Step ${Math.max(1, n)} of 6`); $("#prog").innerHTML = XY.slice(1).map((p, i) => `<path d="M${XY[i]}L${p}" class="${i + 1 < n ? "on" : ""}"/>`).join("") + XY.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i + 1 === n ? 4 : 2.6}" class="${i + 1 <= n ? "on" : ""}"/>`).join(""); };
  const wy = () => innerWidth < 700 ? .3 : .32, first = PAGE.invite ? 0 : 1;
  function go(n) {
    st.s = n; keep(); $$(".step").forEach(e => e.classList.toggle("on", +e.dataset.s === n)); $("#back").hidden = n <= first; prog(n); $("#stage").classList.toggle("turn", n === 4); $("#ppl").classList.toggle("on", n === 5);
    if (n === 1) both(); else sky.write("");
    if (n === 4) { sky.city(st.city); sky.date(st.y, st.m, st.d); sky.mode("turn"); sky.hour(st.min); } else if (n === 5) { sky.city(st.city); sky.date(st.y, st.m, st.d); sky.S.min = st.min; sky.mode("people"); folk(); } else { sky.S.min = 1290; sky.mode("drift"); }
    const el = $(`.step[data-s="${n}"]`); setTimeout(() => (n === 1 ? (st.a ? el.querySelector("h2") : $("#a")) : n === 6 ? $("#me") : el.querySelector("h1,h2")).focus({ preventScroll: true }), 420);
  }
  $$("[data-go]").forEach(b => b.addEventListener("click", () => go(+b.dataset.go))); $("#back").addEventListener("click", () => go(st.s - 1));
  /* who it's for */
  if (PAGE.invite) { $("#hi").textContent = PAGE.a ? `This one is yours, ${PAGE.a} and ${PAGE.b}` : "This one is yours to give"; $("#hip").textContent = "It’s one of the first ten, and it’s free. You’ll need about five minutes and the names of a few people who love them."; }
  $$("[data-who]").forEach(b => b.addEventListener("click", () => { if (b.dataset.who === "us" && PAGE.a) { st.a = PAGE.a; st.b = PAGE.b; } else if (st.who !== b.textContent) st.a = st.b = ""; st.who = b.textContent; $("#a").value = st.a; $("#b").value = st.b; go(1); }));
  /* names */
  const both = () => { st.a = $("#a").value.trim(); st.b = $("#b").value.trim(); $("#n1").disabled = !(st.a && st.b); sky.write(st.a && st.b ? `${st.a} & ${st.b}` : st.a || st.b, wy()); };
  $("#a").value = st.a; $("#b").value = st.b; $("#a").addEventListener("input", both); $("#b").addEventListener("input", both); $("#a").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("#b").focus(); } }); $("#b").addEventListener("keydown", e => { if (e.key === "Enter" && !$("#n1").disabled) $("#n1").click(); }); $("#n1").addEventListener("click", () => { bell([293.7, 440]); go(2); });
  const on2 = n => $(`.step[data-s="${n}"]`).classList.contains("on");
  /* place */
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "");
  function chips() {
    const q = norm($("#city").value.trim()), all = DATA.cities.map((c, i) => [c[0], i]), L = q ? all.filter(([n]) => norm(n).split(" ").some(w => w.startsWith(q)) || norm(n).startsWith(q)).slice(0, 6) : [9, 27, 22, 23, 21, 36].map(i => all[i]), d = $("#cs"); d.innerHTML = "";
    if (!L.length) { const p = document.createElement("p"); p.textContent = "We don’t have that one yet. Choose the nearest big city, and the sky will look the same."; d.append(p); }
    L.forEach(([n, i]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.addEventListener("click", () => { st.city = i; st.place = n.split(", ")[0]; sky.city(i); sky.date(st.y, st.m, st.d); $("#city").value = n; setTimeout(() => { if (st.city === i && on2(2)) go(3); }, sky.calm ? 0 : 800); }); d.append(b); });
  }
  $("#city").addEventListener("input", chips); $("#city").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("#cs button")?.click(); } }); chops(); chips();
  /* day */
  function chops() { const D = $("#dd"), M = $("#mm"), Y = $("#yy"); MONTHS.forEach((n, i) => M.append(new Option(n, i + 1))); for (let y = new Date().getFullYear() + 3; y >= 1945; y--) Y.append(new Option(y, y)); const days = () => { const n = new Date(+Y.value, +M.value, 0).getDate(), v = Math.min(+D.value || st.d, n); D.innerHTML = ""; for (let i = 1; i <= n; i++) D.append(new Option(i, i)); D.value = v; }; M.value = st.m; Y.value = st.y; days(); D.value = st.d;[D, M, Y].forEach(s => s.addEventListener("change", () => { days(); st.d = +D.value; st.m = +M.value; st.y = +Y.value; })); }
  /* hour */
  sky.S.onhour = m => { st.min = Math.round(m / 5) * 5 % 1440; $("#ck").textContent = clock(st.min); const r = $("#rg"); r.value = st.min; r.setAttribute("aria-valuetext", clock(st.min)); };
  $("#rg").addEventListener("input", e => sky.hour(+e.target.value)); $("#dunno").addEventListener("click", () => { sky.hour(1200, true); st.min = 1200; keep(); $("#dunno").textContent = "Then we’ll say eight in the evening"; setTimeout(() => { $("#dunno").textContent = "Nobody remembers the hour"; if (!on2(4) || st.min !== 1200) return; sky.S.min = st.min = 1200; go(5); }, sky.calm ? 900 : 2400); });
  /* people */
  const IDEAS = ["Maa", "Papa", "Nani", "Nana", "Dadi", "Dada", "Masi", "Chachu", "Bua", "Mama", "Didi", "Bhaiya", "Best friend"];
  function folk() {
    sky.setPeople(st.people.map(n => ({ n, id: n, sent: false }))); names.set(st.people.map(n => ({ n }))); const c = st.people.length; $("#pc").textContent = c === 0 ? "Add at least three people. Each one gets a star." : c < 3 ? `${c === 1 ? "One star" : "Two stars"}. ${3 - c} more to begin.` : c >= 19 ? "Nineteen stars, and yours makes twenty. That’s a full sky." : `${c} stars, all dark until they speak.`; $("#n5").disabled = c < 3;
    const d = $("#ideas"); d.innerHTML = ""; IDEAS.filter(n => !st.people.includes(n)).slice(0, innerWidth < 700 ? 5 : 8).forEach(n => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.addEventListener("click", () => add(n)); d.append(b); }); keep();
  }
  const add = n => { n = n.trim(); if (!n || st.people.length >= 19 || st.people.some(p => p.toLowerCase() === n.toLowerCase())) return; st.people.push(n); bell([[293.7, 330, 370, 440, 493.9, 587.3][st.people.length % 6]], 0, .07); folk(); };
  $("#pf").addEventListener("submit", e => { e.preventDefault(); add($("#pn").value); $("#pn").value = ""; }); $("#n5").addEventListener("click", () => { const left = $("#pn").value.trim(); if (left) { add(left); $("#pn").value = ""; } go(6); });
  /* you */
  const ok = () => { st.from = $("#me").value.trim(); st.contact = $("#how").value.trim(); $("#n6").disabled = !(st.from && st.contact.length > 4); keep(); }; $("#me").value = st.from; $("#how").value = st.contact; ok(); $("#me").addEventListener("input", ok); $("#how").addEventListener("input", ok); $("#how").addEventListener("keydown", e => { if (e.key === "Enter" && !$("#n6").disabled) $("#n6").click(); });
  $("#n6").addEventListener("click", async () => {
    const b = $("#n6"), t = b.textContent; b.disabled = true; b.textContent = "Hanging them now"; $("#er").textContent = "";
    try { const r = await fetch("/api/sky", { method: "POST", body: JSON.stringify({ ...st, invite: PAGE.invite || "", src: (() => { try { return sessionStorage.getItem("from") || ""; } catch (e) { return ""; } })() }) }), j = await r.json(); if (!r.ok) throw new Error(j.error); try { sessionStorage.removeItem(KEEP); } catch (e) { } location.href = "/g/" + j.g + "#new"; } catch (e) { $("#er").textContent = e instanceof TypeError ? "We couldn’t reach the server. Check your connection and try again." : e.message; b.disabled = false; b.textContent = t; }
  });
  go(jump && st.a && st.b && !PAGE.invite ? jump : first);
}
