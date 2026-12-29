/* Booking the real wooden box: $50, and an answer within three days.
   If the owner hasn't said "we'll make it" by then, the money goes back by itself. The buyer can take it back sooner. Nothing here can charge anybody: people pay on Stripe's own page.
   open: on the payment page. booked: paid, waiting for an answer. making: the owner said yes. returning: a refund is on its way. back: refunded. */
"use strict";
const fs = require("fs"), path = require("path");
module.exports = function ({ DATA, KEY, TEST, SITE, stripe, copies, solid, id, text, mail, owner, wait = 72 * 36e5, every = 6e4 }) {
  const FILE = path.join(DATA, "counts", "boxes.json"), PRICE = 50; let L = [], able = false, busy = false, told = false;
  const load = () => { try { L = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { L = []; } }, save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); solid(FILE, Buffer.from(JSON.stringify(L))); copies.keep("counts/boxes.json"); };
  /* we only take $50 from anybody if we're able to give it back. This asks Stripe to refund a payment that doesn't exist: "no such payment" means the key may refund, "not allowed" means it may not */
  const check = async () => { if (!KEY) return able = false; try { await stripe("refunds", { payment_intent: "pi_000000000000000000000000" }, { quiet: true }); able = false; } catch (e) { if (e.status) { const now = e.code === "resource_missing"; if (now !== able || !told) console.log(`may the key refund? ${now ? "yes" : "no"} (${e.status} ${e.code || e.kind})`); told = true; able = now; } } return able; };
  const who = b => b.a && b.b ? `${b.a} & ${b.b}` : "a couple", day = t => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "America/New_York" }).format(new Date(t)), link = b => `${SITE}/booked/${b.cs}`;

  async function open({ a, b, g }) {
    if (!KEY || !able) throw Object.assign(new Error("off"), { off: true }); const box = { id: "bx" + id(12), a: text(a, 24), b: text(b, 24), ...(g ? { g } : {}), made: Date.now(), state: "open" };
    const f = { mode: "payment", client_reference_id: box.id, success_url: SITE + "/booked/{CHECKOUT_SESSION_ID}", cancel_url: SITE + (g ? `/g/${g}/choose` : "/choose") + "#box", "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "usd", "line_items[0][price_data][unit_amount]": String(PRICE * 100), "line_items[0][price_data][product_data][name]": `Booking a wooden box${box.a && box.b ? `, for ${who(box)}` : ""}`, "line_items[0][price_data][product_data][description]": "It comes off the full price. You get all of it back if you say no, or if we don’t answer in three days.", "metadata[kind]": "box", "custom_text[submit][message]": "Within three days we’ll write to you with the full price and the date. If we can’t make it, or you’d rather not, all $50 comes back. If you hear nothing from us, it comes back by itself.", "adaptive_pricing[enabled]": "false" };
    const look = { "branding_settings[display_name]": "House of Arundhati", "branding_settings[background_color]": "#120b16", "branding_settings[button_color]": "#a3222f", "branding_settings[border_style]": "pill", "branding_settings[icon][type]": "url", "branding_settings[icon][url]": SITE + "/a/logo.png", "payment_intent_data[statement_descriptor_suffix]": "ARUNDHATI" };
    const k = await stripe("checkout/sessions", { ...f, ...look }).catch(e => { if (e.status !== 400) throw e; return stripe("checkout/sessions", f); }); if (!k.id || !/^https?:\/\//.test(k.url || "")) throw new Error("stripe");
    box.cs = k.id; L.push(box); save(); return k.url;
  }
  /* only the exact amount, for this very booking, counts */
  async function settle(b) {
    if (b.state !== "open") return b; const k = await stripe("checkout/sessions/" + encodeURIComponent(b.cs)); if (b.state !== "open") return b;
    if (k.payment_status === "paid" && k.client_reference_id === b.id && k.currency === "usd" && k.amount_total === PRICE * 100 && typeof k.payment_intent === "string") {
      Object.assign(b, { state: "booked", at: Date.now(), due: Date.now() + wait, pi: k.payment_intent, who: text(k.customer_details?.email || "", 80), ...(TEST ? { test: true } : {}) }); save();
      mail(b.who, "Your wooden box is booked", `Hello,\n\nThank you. Your $50 has booked a wooden box for ${who(b)}.\n\nWe'll write to you by ${day(b.due)} with the full price and the date it would be ready. The $50 comes off that price. If we can't make it, or you'd rather not, all of it comes back to you. If you hear nothing from us by then, it comes back by itself.\n\nYour booking is here at any time:\n\n${link(b)}\n\nHouse of Arundhati`); if (owner) mail(owner, `Someone booked a wooden box: ${who(b)}`, `${b.who} paid $50 for ${who(b)}.\n\nAnswer by ${day(b.due)}, on your numbers page. If you don't, the $50 goes back to them by itself.`, 60);
    } else if (k.status === "expired") { L.splice(L.indexOf(b), 1); save(); }
    return b;
  }
  /* once only, however often it's asked: Stripe ignores a second refund with the same name */
  async function refund(b, why) {
    if (!["booked", "making", "returning"].includes(b.state)) return b.state === "back"; if (b.state !== "returning") { b.state = "returning"; b.why = why; b.tries = 0; save(); } if (b.trying) return false; b.trying = true;
    try { const r = await stripe("refunds", { payment_intent: b.pi, "metadata[box]": b.id }, { once: "box-" + b.id }); if (!["succeeded", "pending"].includes(r.status)) throw new Error("refund " + r.status); Object.assign(b, { state: "back", returned: Date.now() }); delete b.next; mail(b.who, "Your $50 is on its way back", `Hello,\n\n${b.why === "buyer" ? "As you asked, we've" : "We couldn't promise you a wooden box in time, so we've"} sent back your $50. Banks usually take five to ten days to show it.\n\nHouse of Arundhati`); return true; }
    catch (e) { b.tries = (b.tries || 0) + 1; b.next = Date.now() + Math.min(36e5, every * 5 * b.tries); console.error("a box refund didn't go through:", b.id, e.status || e.message); return false; } finally { delete b.trying; save(); }
  }
  async function round() {
    if (busy || !KEY) return; busy = true;
    try { for (const b of [...L]) { if (b.state === "open") { if (Date.now() - b.made < 26 * 36e5) await settle(b).catch(() => { }); else { await settle(b).catch(() => { }); if (b.state === "open") { L.splice(L.indexOf(b), 1); save(); } } } else if (b.state === "booked" && Date.now() >= b.due) await refund(b, "late"); else if (b.state === "returning" && Date.now() >= (b.next || 0)) await refund(b, b.why); } } finally { busy = false; }
  }
  setInterval(round, every).unref(); setInterval(check, 6 * 36e5).unref();
  const show = b => ({ a: b.a, b: b.b, state: b.state, due: b.due || 0, who: b.who || "", why: b.why || "", test: !!b.test });
  return {
    async start() { load(); for (const b of L) delete b.trying; await check(); if (KEY && !able) console.error("the Stripe key can't refund yet, so the wooden box can't be booked. It needs Charges and Refunds: Write"); }, on: () => able && !!KEY, open, round, check,
    async find(cs) { const b = L.find(k => k.cs === cs); if (!b) return null; await settle(b).catch(() => { }); return show(b); },
    async cancel(cs) { const b = L.find(k => k.cs === cs); if (!b) return null; if (b.state !== "booked" && b.state !== "returning" && b.state !== "back") return { no: true, ...show(b) }; await refund(b, "buyer"); return show(b); },
    /* what the owner pressed */
    async answer(i, what) { const b = L.find(k => k.id === i); if (!b) return null; if (what === "make" && b.state === "booked") { b.state = "making"; b.answered = Date.now(); save(); mail(b.who, "Yes, we'll make your wooden box", `Hello,\n\nGood news: we'll make the wooden box for ${who(b)}. We'll write to you separately with the full price and the date. Your $50 comes off it, and you can still have it back if you'd rather not go on.\n\nHouse of Arundhati`); } else if (what === "refund") await refund(b, "owner"); return b.state; },
    list: () => L.filter(b => b.state !== "open").sort((x, y) => (y.at || 0) - (x.at || 0)), price: PRICE
  };
};
