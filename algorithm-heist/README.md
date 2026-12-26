# The Algorithm Heist

The shop: a live 3D phone that turns, unlocks and opens as you scroll, with the sales page around it, then Stripe Checkout and instant delivery. The server code has no dependencies.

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
| The page | `site/index.html`, `site/style.css`, `site/app.js` |
| The 3D phone, its lighting, and how the words move with it | `scene/`, built into `site/main.js` |
| What's on the phone's screen: `NAME-4k.webp` (1760×3824) for large screens, `NAME.webp` for phones | `site/scr/` |
| Still pictures for browsers that can't draw 3D | `site/fb/` |
| Builds `public/` | `npm run build` |
| Starts Stripe Checkout | `api/checkout.js` |
| Checks the order with Stripe, then opens a file | `api/deliver.js` |
| The paid files, encrypted | `vault/` |

After changing anything in `scene/`, run `npm install` and `npm run build` in that folder.

The paid files are encrypted because this repository is public. Never commit the originals or the key. To replace them, put the new files in a folder outside the repository and run:

    DELIVERY_KEY=... npm run seal -- /path/to/folder

## Check it

    npm test
    npm run dev                  # http://localhost:4173
    STRIPE_SECRET_KEY=... DELIVERY_KEY=... npm run preflight

three.js (MIT) and Archivo (SIL Open Font License) are credited in `site/licences.txt`.
