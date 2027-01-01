{
  const $ = s => document.querySelector(s), on = JSON.parse($("#data").textContent).on; $("#ff").hidden = !on; if (on) $("#hand").firstChild.textContent = "Gave us a phone number instead, or nothing arrived? Write to ";
  try { const k = JSON.parse(localStorage.getItem("my-sky") || "null"); if (k && /^[a-z0-9]{20}$/.test(k.g)) { $("#here").href = "/g/" + k.g; $("#here").textContent = `${k.a} & ${k.b}`; $("#same").hidden = false; } } catch (e) { }
  $("#ff").addEventListener("submit", async e => { e.preventDefault(); const b = $("#fb"); b.disabled = true; $("#fm").textContent = "Sending"; try { const r = await fetch("/api/find", { method: "POST", body: JSON.stringify({ email: $("#em").value }) }), j = await r.json(); $("#fm").textContent = r.ok ? "If there’s a gift under that address, its link is on the way. Look in your spam folder too." : j.error; } catch (x) { $("#fm").textContent = "We couldn’t reach the server. Please try again."; } b.disabled = false; });
}
