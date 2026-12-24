# Stock (task 2.6)

Stock goes down on every order, and a pack size with no stock left can't be
bought. Two orders for the last pack: the first gets it, the second is refused.

- `types.ts`: the `StockStore` interface that checkout uses.
- `rules.ts`: small rules shared by the shop and checkout (sold out, how many can be picked).
- `memory.ts`: an in-memory store, used by the tests.

## Database store (after F3)

F3 adds the stock field to each pack size. The database store then implements
`StockStore.take` in **one transaction**, with a conditional update per line:

```sql
UPDATE <pack size table>
SET    stock = stock - $quantity
WHERE  id = $skuId AND stock >= $quantity;
```

If any update changes 0 rows, roll the whole transaction back and return the
refusal for that SKU. The `stock >= $quantity` condition is what makes the
second order for the last pack fail even when both arrive at once: Postgres
locks the row for the first update, and the second sees the new stock.
Never read the stock, check it in code and then write it back.

Run the same tests in `tests/unit/stock.test.ts` against the database store
when it lands.

## Starter combo (task 2.2)

`combo.ts` treats the starter combo as one product made of three masalas.
The combo has no stock of its own: `ComboStockStore` wraps the real store,
so buying one combo takes stock from each of its three masalas, and the combo
shows as sold out as soon as any one of them is.

- The combo's price is its own product price, edited in admin with the other products (F3).
- Which three masalas it holds comes from the catalogue (F3), as a `ComboDefinition`.
  Run `assertValidCombo` before saving one in admin.
- The sample combo's contents and price go in `prisma/seed.ts`, prefixed `SAMPLE-`.

## Giving stock back (releaseStock, retakeStock)

Checkout takes stock before payment. The payment flow (2.3, developer-4, #37)
decides when to give it back: after a failed payment, or an abandoned one
(still unpaid after the failed-payment reminder delay). It claims
`Order.stockReleasedAt` so each order is released at most once, then calls
`releaseStock({ id, reference })` exported from `@/lib/stock`, which puts the
order's stored cart lines back. Before a retried payment on a released order
it calls `retakeStock({ id, reference })`, which answers `{ ok: false }` (and
takes nothing) if part of the order sold meanwhile.
