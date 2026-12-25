# The Algorithm Heist

The shop: a scroll film, a sales page, Stripe Checkout and instant delivery. It has no dependencies.

## Open it

1. In Vercel, import this repository and set **Root Directory** to `algorithm-heist`.
2. Fill in `sellerName` and `sellerAddress` in `site.config.json`. UK law requires both on a shop. This repository is public, so use a business address.
3. Add two environment variables in Vercel: `STRIPE_SECRET_KEY` from Stripe, and `DELIVERY_KEY`, which was sent to you privately.
4. Start with a Stripe **test** key. Buy it with card `4242 4242 4242 4242`, open all five files, refund it in Stripe and check that the link stops working.
5. Swap in the live key and redeploy.

Until steps 2 and 3 are done, the buy buttons say that checkout isn't open and nobody can be charged.

Price, currency, refund days and support email are in `site.config.json`.

## How it works

| Part | Where |
|---|---|
| Pages, film frames, free skill | `site/` |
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
