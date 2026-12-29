# House of Arundhati (houseofarundhati.com)

Website, family voice notes and the finished gifts. One Node file (`server.js`), no npm packages, ffmpeg for audio.

- Pages: `/` home, `/make/<invite>` intake, `/v/<link>` family records, `/g/<link>` giver's sky, `/g/<link>/card` printable card, `/g/<link>/listen` preview, `/o/<link>` the couple opens it, `/s/<name>` ten samples.
- The ten samples and their invite codes are not in this repo. On Railway they're in `SAMPLES` (gzip, then base64); locally in `src/samples.json`, which git ignores. Anyone can start at `/make`; without an invite the sky can be filled and previewed, but wrapping asks us to write back (`wantsWrapping` in the desk).
- Hosting: Railway project "house-of-arundhati", service "web", volume at `/data` (recordings live only there). Deploy: `railway up --service web`.
- Keychain: `arundhati-desk-key` (account `arundhati`) opens `/desk/<key>`, the list of skies and requests; `arundhati-own-invite` is the owner's own invite.
- Test locally: `DATA_DIR=/some/empty/folder EXTRA_INVITES=test PORT=8791 node server.js`
- Domain: houseofarundhati.com, bought in the user's InboxKit (DNS there, nothing proxied). `www` redirects to the bare name.
- Reviews: add real ones to `src/reviews.json` as `{"t": "their words", "n": "Name, city", "stars": 5, "gifted": true}`, only with their written yes. `/?look=reviews` shows the design with marked examples.
- Prices live in `PRICE` in `server.js` and in `src/home.html`.

## The two packages
- The Sky, $251: the giver sends the messages we wrote. Card, and one file to keep (`/g/<link>/keep`, once wrapped).
- The Sky and the Book, $551 (`plan: "with"`): we write to everyone, write down every voice, make the book (`/g/<link>/book`) and the film (`/g/<link>/film`), and `late` lets them add a voice each anniversary.
- Writing the words down: `POST /desk/<key>/words` with `{"g": "<giver link>", "words": {"Nani": ["as she said it", "in English"]}}`. Leave the first empty if they spoke English.
- Print files, once wrapped and once the giver has read every page: `node src/make-book.mjs https://houseofarundhati.com/g/<link> <folder>` makes `inside.pdf` and `cover.pdf` (8 x 8 in plus 1/8 in for trimming). Never start this before the giver has said yes to the pages.
- Printers checked on 29 Dec 2026: PrestoPhoto 8x8 lay-flat with our own printed cover, about $70 for 44 pages plus postage; Dreamship 8x8 matte hardcover, from $12.99 plus $4.99 postage, up to 50 pages, extra pages cost more. Nothing has been ordered yet. Neither offers gold foil art on cloth, so the cover is printed gold.
- Codes in a printed book point to `/o/<link>/<person>`. Never change those addresses, and never erase or unwrap a sky that has a printed book without telling the giver the codes stop working.
- The sample: `/sample/book` (Ira and Neel's book, linked from the homepage), `/sample/<person>` (one page per code), `/sample` (their whole sky). `node src/make-book.mjs https://houseofarundhati.com/sample <folder>` makes print files for a sample to hold; it says on the title page that the family is invented.
- Canada, checked 29 Dec 2026: Prodigi ships worldwide (8.3 in square, not lay-flat, prices need an account); PrestoPhoto lists international post, 1 to 21 business days, buyer pays duty, Canada not named; Blurb ships to Canada but its nearest size is 7 x 7. No Canadian postage price confirmed yet.
- The book you turn by hand: `public/a/flip.js` (WebGL2, no library), used on the homepage and on every `/book` page. Pages are drawn live from the words, so a family sees its own book turn. The layout copies `book.css`, which is what prints, so change both together. Without 3D the picture or the plain page list shows instead.

## Paying
- `STRIPE_KEY` is set only on Railway (web, Variables): a restricted key with "Checkout Sessions: Write". Without it the site saves the request and we write back. With a test key the page says no real money moves.
- `checkout()` makes a Stripe page for the exact price; `settle()` asks Stripe whether it was paid, on return and every minute for people who close the tab. No webhook to set up. Addresses for the book stay in Stripe.

## Search
- Guides live in `src/guides.js`. Each needs a real answer first, sources, and the day prices were checked. They appear by themselves in the sitemap, `/llms.txt`, the footer and "Read next".
- Private pages say noindex, and so does the railway.app address.

## Keeping it safe
- **Second copy.** `src/store.js` copies every sky and voice to the Railway bucket `copies` (US West) within seconds, compares everything every six hours, and refills an empty disk when the server starts. Erasing removes both. Settings: `COPY_BUCKET`, `COPY_ID`, `COPY_SECRET`, `COPY_ENDPOINT`, `COPY_REGION`.
- **Restarts.** Railway checks `/healthz`, always restarts, and gives 30 seconds for voices that are being sent to finish. A phone that loses the connection tries again by itself, and the same recording is never counted twice.
- **Crowds.** 1,200 requests a minute from one address, 150 voices an hour. New skies stop only when the disk is nearly full, and the numbers page warns before that.
- **The audio converter** runs in its own folder as a nobody, without our settings.
- **Unfinished gifts** are erased six months after the last change, as the privacy page says.

## Counting visits
- `src/counts.js` keeps totals only, with no cookies. The owner reads them at `/desk/<key>/numbers`. Add `?from=name` to any shared link to see what it brought.
- `GA_ID` (like G-XXXXXXX) switches on Google Analytics on public pages. It loads only after a yes, and never on a family's pages.
- `OWNER_NAME`, `OWNER_ADDRESS` and `CONTACT_EMAIL` appear in the privacy policy.
- Any transcription service must agree not to keep recordings or train on them, because the policy promises it.

## Lost links
There are no accounts. The giver's private link is emailed to them when they begin and when they pay, and `/find` sends it again. `RESEND_KEY` switches the emails on; without it `/find` gives our address. Relatives never need an email or a login.

## Sound
Phones only allow sound that begins inside a real tap. `home.js` opens the player and the music in that tap and fetches files ahead. Test with `--autoplay-policy=user-gesture-required`, never with the rule switched off.

## The two helpers
Both are private Railway services with no public address. They sleep when nobody needs them, and keep nothing.
- `words/` turns a voice into text, in the language spoken and in English (Whisper large-v3 on our own machine). `WORDS_AT` on the web service points to it. Its text is a draft: only the giver sees it until somebody says it's right, and nothing is printed before that.
- `film/` makes the video of a gift. It opens `/g/<key>/reel`, draws every frame on its own clock, and lays the sound underneath. `FILM_AT` points to it. Videos live in `films/` on the volume, are never copied, and can always be made again.

Deploy them with `railway up ./words --path-as-root --service words` and the same for `film`.

## From choosing to giving
`/choose` shows the sky, the book and the wooden box with any two names. `/g/<key>/choose` does it with the real ones and leads to payment. The wooden box isn't sold: people say they'd want it, and `/desk/<key>/numbers` counts them. `/g/<key>/give` is the letter, the evening it may be opened, and the ways to send it. Until that evening the couple's link shows a sealed envelope and nothing else.

## The wooden box
`src/boxes.js` takes $50 bookings. A booking waits 72 hours for an answer on `/desk/<key>/numbers`; after that it's refunded by itself, once, with a Stripe idempotency key. Booking switches itself off if the Stripe key can't refund. Buyers see where they stand, and can cancel, on `/booked/<session>`. The pictures in `public/a/wood` are Blender renders, and `quads.json` says where the plate and the book's cover are in each one, so `wood.js` can lay any names on them.

## Tests
See `tests/README.md`. Run `attack`, `copies`, `pay` and `ga` before every release.
