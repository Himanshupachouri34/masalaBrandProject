# Dark-pattern checklist (task 4.4)

Run by QA with developer-3 on **home, product, cart and checkout**, on a
360 px phone screen, in English and Hindi. Every row must pass before a
release. Based on India's Guidelines for Prevention and Regulation of Dark
Patterns, 2023 (CCPA), as listed in the P0 plan.

Mark each cell **Pass**, **Fail** (file a task) or **N/A** (say why).

| # | Check | How to test | Home | Product | Cart | Checkout |
|---|-------|-------------|------|---------|------|----------|
| 1 | **No false urgency.** No countdown, "only X left", "Y people viewing" or "selling fast" unless it is true and comes from live data. | Look for timers and scarcity text. For any stock count shown, set the stock in admin and check the page matches. | | | | |
| 2 | **No pre-ticked items.** No add-on, gift wrap, donation, insurance or marketing opt-in is ticked or added for the shopper. | Load each page fresh. Every checkbox is unticked; the cart holds only what was added. The privacy notice opt-in (4.3) is unticked. | | | | |
| 3 | **No last-step fees.** The total before the pay button already includes shipping, the COD fee and every other charge, and the amount charged equals it. | Add items below and above the free-shipping threshold. Switch COD on in admin and pick it. The cart total, the total above Pay and the amount in the gateway test screen must all match. | | | | |
| 4 | **Offer end dates shown.** Any offer, discount or free-shipping promise shows its end date, or says it has none. | Look for offer banners and badges. Each states when it ends. | | | | |
| 5 | **No basket sneaking.** Nothing appears in the cart that the shopper didn't add. | Add one item, go to checkout and back. The cart is unchanged. | | | | |
| 6 | **No confirm-shaming.** Declining a choice isn't worded to shame ("No, I don't like saving money"). | Read every decline button and link. | | | | |
| 7 | **No forced sign-up.** Checkout works as a guest by phone and email. | Complete checkout without creating an account (2.4). | | | | |
| 8 | **Price shown is the price paid.** Pack price, MRP and price per 100 g match the cart line. | Compare the product page with the cart for each pack size. | | | | |
| 9 | **Unserviceable told early.** A pincode we can't deliver to is told before the pay button. | Type a pincode outside the mock courier's list (such as 999999). | N/A | N/A | N/A | |

## What the code already guarantees

These are covered by unit tests, so QA checks them on screen rather than
re-testing the maths:

- Total includes shipping and every fee, and the pay step charges the shown
  total or nothing: `tests/unit/cart.test.ts` ("full total before the pay
  button", "total never changes after the pay button").
- The cart prices only what the shopper added: `tests/unit/cart.test.ts`
  ("no pre-ticked add-ons").
- COD fee is part of the total, and COD is off by default:
  `tests/unit/cod.test.ts`.
- Unserviceable pincodes are reported before payment:
  `tests/unit/guest-checkout.test.ts`.

## Record

| Date | Build (commit) | Tester | Result | Tasks filed |
|------|----------------|--------|--------|-------------|
| | | | | |
