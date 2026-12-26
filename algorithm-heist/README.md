# The Algorithm Heist

The shop: a sales page built around the owner's own YouTube Studio screenshots, with a live 3D phone, then Stripe Checkout, instant downloads and a confirmation email. The server code has no dependencies. Stripe is the only record of orders, so there is no database to look after.

## Open it

Do these in order. Until steps 2 and 3 are done, the buy buttons say that checkout isn't open and nobody can be charged.

1. **Vercel.** Import this repository and set **Root Directory** to `algorithm-heist`.
2. **Seller.** Fill in `sellerName` and `sellerAddress` in `site.config.json`. UK law requires both on a shop. This repository is public, so use a business address.
3. **Keys.** In Vercel's environment variables, add:

   | Name | What it is |
   |---|---|
   | `STRIPE_SECRET_KEY` | A restricted key: **write** on Checkout Sessions, **read** on Payment Intents and Charges. Start with a test key |
   | `DELIVERY_KEY` | Unlocks the downloads. It was sent to you privately |
   | `SITE_URL` | Your address, such as `https://thealgorithmheist.com` |

4. **Email.** Make an account at resend.com, verify your domain there, then add `RESEND_API_KEY` and `MAIL_FROM` (for example `The Algorithm Heist <orders@your-domain>`). Without these, orders still work, but nobody gets a confirmation email, and the lost-link and refund forms open the buyer's own email app instead.
5. **Webhook.** In Stripe, add an endpoint at `https://your-site/api/webhook` with these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`. This is what sends the confirmation email even if the buyer closes the tab.
6. **Ways to pay.** Stripe's Settings, then Payment methods. On 26 December 2026, cards and Apple Pay were on and Google Pay was off. If you turn Google Pay on, add it to the sentence under the price in `site/index.html`.
7. **Try it.** With the test key, buy it with card `4242 4242 4242 4242`. Open every download, check the email, ask for your link again, ask for a refund, refund it in Stripe and check that the link stops working.
8. **Go live.** Swap in the live key and the live webhook secret, then redeploy.

`npm run preflight` lists whatever is still missing.

Price, currency, refund days and support email are in `site.config.json`.

## Looking after buyers

- **Lost link.** Buyers get a new one themselves at `/recover.html`. The page never says whether an address has bought.
- **Refund.** Buyers ask at `/refund.html`. You and they both get an email. Nothing is paid back until you refund it in full in Stripe, and then their link stops working by itself.
- **Bought twice.** Pressing the button twice opens the same order. If somebody does pay twice, the second email tells both of you.
- **Every order.** `STRIPE_SECRET_KEY=... npm run orders` lists them, with where each buyer came from and whether they've asked for a refund.
- **Where they came from.** Add `?utm_source=tiktok` (or `instagram`, or anything short) to a link you post. It's saved with the order, and `npm run orders` counts them.
- **Tax.** VAT on digital sales depends on where the buyer lives. Ask an accountant before you sell abroad.

## How it works

| Part | Where |
|---|---|
| The page | `site/index.html`, `site/style.css`, `site/app.js` |
| The sums and the free tool | `site/work.js` |
| The 3D phone, its lighting, and how the words move with it | `scene/`, built into `site/main.js` |
| The picture shown before the 3D arrives | `scene/first.js`, minified inside `site/index.html`, with `site/fb/phone-*.webp` and `word-*.webp` |
| Original screenshots, opened by the viewer | `site/ev/` |
| Still pictures for browsers that can't draw 3D | `site/fb/` |
| Starts Stripe Checkout | `api/checkout.js` |
| Hears from Stripe and sends the confirmation | `api/webhook.js` |
| Checks the order with Stripe, then opens a file | `api/deliver.js` |
| Sends a lost link, takes a refund request | `api/recover.js`, `api/refund.js` |
| The paid files, encrypted | `vault/` |

After changing anything in `scene/`, run `npm install` and `npm run build` in that folder.

The paid files are encrypted because this repository is public. Never commit the originals or the key. To replace them, put the new files in a folder outside the repository and run:

    DELIVERY_KEY=... npm run seal -- /path/to/folder

## Check it

    npm test
    npm run dev                  # http://localhost:4173
    npm run preflight

three.js (MIT) and Archivo (SIL Open Font License) are credited in `site/licences.txt`.
