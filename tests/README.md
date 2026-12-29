# Tests

Run them on this machine only, never against somebody else's site. They need Node, ffmpeg, Chrome, and `puppeteer-core` (or set `PUPPETEER` to where it is).

- `up.sh` starts a fresh local copy. Run it first for: `full`, `pub2`, `prev`, `stars`, `play`, `pause`, `flip`, `flip2`, `seo`, `load`.
- These start their own server: `attack` (what a bored crowd would try), `copies` (lost disk, crash, erase), `pay` (a stand-in for Stripe), `ga` (nothing before a yes), `tidy` (six-month clean-up).
- Run tests that play sound one at a time.
