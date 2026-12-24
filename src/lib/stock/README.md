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
