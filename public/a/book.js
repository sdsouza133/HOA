/* the printed book: 8 x 8 in with a little extra all round for the printer to trim. ?cover gives the front and the back, ?inside gives the pages */
{
  const $ = s => document.querySelector(s), G = PAGE, W = G.people, pair = `${G.a} & ${G.b}`, ask = new URLSearchParams(location.search), esc = PT.esc;
  const seats = W.map(p => p.seat), art = cardArt({ ...G, seats }), sky = makeSky(document.createElement("canvas"), { city: G.city, y: G.y, m: G.m, d: G.d, min: G.min, still: true }); sky.setPeople(W.map(p => ({ id: p.id, n: p.n, sent: true, seat: p.seat }))); const dots = sky.plan().dots;
  const ring = i => `<circle cx="${(200 + dots[i][0] * 186).toFixed(1)}" cy="${(200 + dots[i][1] * 186).toFixed(1)}" r="13" fill="none" stroke="#a3222f" stroke-width="1.8"/>`, pic = x => `<div class="art"><svg viewBox="0 0 400 400" aria-hidden="true">${art}${x || ""}</svg></div>`;
  const code = u => { const q = qrcode(0, "M"); q.addData(location.origin + u); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x},${y}h1v1h-1z`; return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Code to scan"><path d="${d}" fill="#2a1a28"/></svg>`; };
  const own = n => esc(n) + (/s$/i.test(n) ? "’" : "’s"), lang = t => /[\u0900-\u097f]/.test(t) ? ' lang="hi"' : "";
  const pages = [], add = (side, cls, h) => pages.push(`<section class="pg ${side} ${cls}">${h}</section>`), date = `${G.d} ${MONTHS[G.m - 1]} ${G.y}`;
  const front = () => add("r", "cover", pic() + `<h1><span>${esc(pair)}</span></h1><p class="sub"><span>Everything they said</span></p>`);
  if (!ask.has("inside")) front();
  if (ask.has("cover")) add("l", "cover", '<p class="sub"><span>House of Arundhati</span></p>');
  else {
    add("r", "title", `<h1>${esc(pair)}</h1><p>${esc(date)}, ${clock(G.min)}<br>${esc(G.place)}</p>${G.sample ? "<p class=\"smp\">A sample. This family is invented, and their voices are AI.</p>" : ""}`);
    W.forEach((p, i) => {
      add("l", "", pic(ring(i)) + `<p class="under">${own(p.n)} star is ${esc(sky.star(i) || "up here")}</p>`);
      const w = p.t && p.x ? `<p${lang(p.t)}>${esc(p.t)}</p><p class="en">${esc(p.x)}</p>` : p.t || p.x ? `<p class="only"${lang(p.t || p.x)}>${esc(p.t || p.x)}</p>` : `<p class="wait">${p.w === "soon" ? `Writing down what ${esc(p.n)} said…` : `What ${esc(p.n)} said will be written here.`}</p>`;
      add("r", "", `<div class="say"><h2>${esc(p.n)}</h2><div class="fit">${w}</div></div><a class="qr" href="${p.smp ? "/sample" : `${G.at}/${p.id}`}">${code(p.smp ? "/sample" : `${G.at}/${p.id}`)}<p>${p.smp ? `A sample voice,<br>until ${esc(p.n)} speaks` : `Hear it in<br>${own(p.n)} own voice`}</p></a>`);
    });
    while (pages.length + 1 - (ask.has("inside") ? 0 : 1) < (G.sample && !ask.has("inside") ? 13 : 20)) { add("l", "blank", ""); add("r", "", `<div class="lines"><h2>In your own words</h2>${"<i></i>".repeat(8)}</div>`); }
    add("l", "end", `<p>Hear them all together, in the sky you married under.</p><a href="${G.at}">${code(G.at)}</a>`);
  }
  $("#book").innerHTML = pages.join(""); $("#bk").href = G.back; const left = W.filter(p => p.w && p.w !== "ok").length;
  $("#bp").textContent = G.trying ? "Sample voices are standing in for anyone who hasn’t spoken yet." : !G.has ? "This is how it looks printed. The hardcover comes with The Sky and the Book." : left ? "Some words still need checking. Nothing is printed until you’ve said yes to every page." : "Read every page. Nothing is printed until you’ve said yes.";
  if (ask.has("inside") || ask.has("cover") || !(window.BOOK = flipBook($("#flip"), G))) for (const q of [".fbw", ".each"]) $(q).hidden = true;
  if (G.sample) { $(".bar h1").textContent = "A sample book"; $("#bp").textContent = "Take a corner and turn it. Touch a code to hear the voice, or scan it with another phone."; $("#mk").hidden = false; }
  /* long messages get smaller letters, never cut off */
  document.fonts.ready.then(() => { for (const s of document.querySelectorAll(".say")) { const f = s.querySelector(".fit"); let z = 2.9; while (z > .8 && f.offsetTop + f.offsetHeight > s.clientHeight * .97) { z -= .08; f.style.fontSize = z.toFixed(2) + "em"; } } for (const h of document.querySelectorAll(".cover h1 span,.title h1")) { let z = parseFloat(getComputedStyle(h).fontSize) / parseFloat(getComputedStyle(h.closest(".pg")).fontSize); while (z > 2 && (h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.5)) { z -= .1; h.style.fontSize = z.toFixed(2) + "em"; } } document.documentElement.dataset.ready = 1; });
}
