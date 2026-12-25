# The Algorithm Heist

The shop: one unbroken film that plays as you scroll, with the whole sales page on top of it, then Stripe Checkout and instant delivery. It has no dependencies.

## Open it

1. In Vercel, import this repository and set **Root Directory** to `algorithm-heist`.
2. Fill in `sellerName` and `sellerAddress` in `site.config.json`. UK law requires both on a shop. This repository is public, so use a business address.
3. Add two environment variables in Vercel: `STRIPE_SECRET_KEY` from Stripe, and `DELIVERY_KEY`, which was sent to you privately. A restricted Stripe key is safest: it needs **write** on Checkout Sessions, and **read** on Payment Intents and Charges. `npm run preflight` tells you if one is missing.
4. Start with a Stripe **test** key. Buy it with card `4242 4242 4242 4242`, open all five files, refund it in Stripe and check that the link stops working.
5. Swap in the live key and redeploy.

Until steps 2 and 3 are done, the buy buttons say that checkout isn't open and nobody can be charged.

Price, currency, refund days and support email are in `site.config.json`.

## Looking after buyers

- **Lost link:** in Stripe, open the payment, copy the Checkout Session ID (it starts `cs_live_`) and send `https://your-site/delivered.html?session_id=THAT_ID`.
- **Refund:** refund it in full in Stripe. The link stops working by itself.
- **Receipts:** turn on emails for successful payments in Stripe's settings.
- **Tax:** VAT on digital sales depends on where the buyer lives. Ask an accountant before you sell abroad.

## How it works

| Part | Where |
|---|---|
| Pages and free skill | `site/` |
| The film: one photograph for each position, wide and tall, plus the building's real shape, cameras and moving parts | `site/film/` |
| Moves between photographs by drawing the building itself, so there are no fades and no skipped frames; draws the lasers live | `site/scene.js` |
| Ties the film, words, boxes, dial and sound to the scroll | `site/app.js` |
| Builds `public/` | `npm run build` |
| Starts Stripe Checkout | `api/checkout.js` |
| Checks the order with Stripe, then opens a file | `api/deliver.js` |
| The paid files, encrypted | `vault/` |

The paid files are encrypted because this repository is public. Never commit the originals or the key. To replace them, put the new files in a folder outside the repository and run:

    DELIVERY_KEY=... npm run seal -- /path/to/folder

## Check it

    npm test
    npm run dev                  # http://localhost:4173
    STRIPE_SECRET_KEY=... DELIVERY_KEY=... npm run preflight

Fonts: Bodoni Moda and Instrument Sans, under the SIL Open Font License. The licences are in `site/fonts/`.
