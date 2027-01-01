// Print files for one book.  node src/make-book.mjs https://houseofarundhati.com/g/<link> <folder>
// Makes inside.pdf (the pages, in order) and cover.pdf (front, then back): 8 x 8 in, with 1/8 in extra for trimming.
import { spawnSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const [, , link, out = "."] = process.argv, draft = process.argv.includes("--draft"), u = new URL(link), at = u.pathname.replace(/\/(book)?$/, ""), sample = at === "/sample"; // https://houseofarundhati.com/sample makes the sample book
const s = sample ? { people: [], wrapped: true } : await (await fetch(`${u.origin}/api${at}`)).json(); if (!s.people) throw new Error("That link has no sky behind it.");
const empty = s.people.filter(p => p.sent && p.words !== "ok").map(p => p.n); if (empty.length && !draft) { console.error("Words nobody has checked yet: " + empty.join(", ")); process.exit(1); }
if (!s.wrapped && !draft) { console.error("It isn't wrapped yet, so the codes in the book wouldn't open."); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
for (const w of ["inside", "cover"]) {
  const f = path.resolve(out, w + ".pdf"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "book-"));
  const made = path.join(tmp, w + ".pdf"), c = spawnSync(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--disable-gpu", "--user-data-dir=" + tmp, "--no-pdf-header-footer", "--virtual-time-budget=9000", "--print-to-pdf=" + made, `${u.origin}${at}/book?${w}`], { timeout: 60000 });
  if (c.status !== 0 || !fs.existsSync(made)) { console.error(`Chrome didn't make ${w}.pdf. Any older one in the folder is not this book.`); process.exit(1); }
  fs.copyFileSync(made, f); fs.rmSync(tmp, { recursive: true, force: true }); console.log(f, (fs.readFileSync(f, "latin1").match(/\/Type\s*\/Page\b/g) || []).length, "pages");
}
