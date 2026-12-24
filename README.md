# masalaBrandProject

Website for an organic masala (spice) brand sourced from Hathras, Uttar Pradesh.

## Project overview

This is a direct-to-consumer (D2C) website for an organic masala brand. Customers will browse the range, learn about the brand and how its spices are sourced from Hathras, and buy directly from the brand.

## Current status

This is a **dummy build**.

- It runs **locally only** for now.
- All products, prices, images and text are **sample data**. Every sample value starts with `SAMPLE-`, so a search for `SAMPLE` finds them all.
- Payments use **Razorpay test mode only**. The courier is a **mock**. Emails go to a local inbox (Mailpit), never to real people.
- A production version comes later, once the dummy build is reviewed.

## Planned scope

- **Product catalog and product pages:** every masala, with description, ingredients, pack sizes and price.
- **Cart and checkout:** UPI, card and net banking (test mode), and cash on delivery.
- **Lab reports:** a QR code on each pack opens that batch's lab report.
- **About / brand story, contact and policy pages.**
- **Hindi and English** on the key pages.
- **Admin:** edit products, prices and content without a developer.

## Tech stack

| Part | Choice |
| --- | --- |
| App (shop, admin and API in one) | [Next.js](https://nextjs.org) 16 with TypeScript, App Router |
| Database | PostgreSQL 17 with [Prisma](https://www.prisma.io) 7, run in Docker Compose |
| Styling | [Tailwind CSS](https://tailwindcss.com) 4, mobile first |
| Languages | [next-intl](https://next-intl.dev): English (`/en`) and Hindi (`/hi`) |
| Unit tests | [Vitest](https://vitest.dev) |
| End-to-end tests | [Playwright](https://playwright.dev), on a 360 px phone screen |
| Local email | [Mailpit](https://mailpit.axllent.org) |

## Getting started

You need:

- **Node.js 22.18 or newer** ([download](https://nodejs.org)). With nvm: `nvm use` (the repo has an `.nvmrc`).
- **Docker Desktop** or Docker Engine with Compose ([download](https://docs.docker.com/get-docker/)), running.
- **Git.**

Then:

```bash
git clone https://github.com/Himanshupachouri34/masalaBrandProject.git
cd masalaBrandProject
npm run setup
```

`npm run setup` does everything, and is safe to run again:

1. Creates `.env` from `.env.example` (if you don't have one yet).
2. Installs packages.
3. Starts Postgres and Mailpit with Docker Compose.
4. Applies the database migrations.
5. Loads the sample data from `prisma/seed.ts`.
6. Starts the site.

Open:

- **Shop:** http://localhost:3000 (goes to `/en`; Hindi is at http://localhost:3000/hi)
- **Admin:** http://localhost:3000/admin (sign in with `ADMIN_PASSWORD` from your `.env`; the sample password is `SAMPLE-admin-password`)
- **Orders and test payments:** http://localhost:3000/admin/orders
- **Health check:** http://localhost:3000/api/health (shows whether the database is reachable)
- **Email inbox (Mailpit):** http://localhost:8025
- **Checkout privacy notice preview:** http://localhost:3000/en/preview/privacy-notice (until checkout, task 2.4, shows the notice)

### Day to day

Open **Docker Desktop** first and wait until it says it is running. Then, each
time you start work, and **always after `git pull`** (other tasks add new
tables and sample data):

```bash
npm ci                    # 1. packages, exactly as in package-lock.json
npm run services:up       # 2. start Postgres and Mailpit
npx prisma migrate deploy # 3. apply new database migrations
npm run db:seed           # 4. load the sample data (safe to repeat)
npm run dev               # 5. start the site at http://localhost:3000
```

Run them in this order: migrations need Postgres running, and the sample data
needs the tables the migrations create.

Stop the services with `npm run services:down`. Your data stays in a Docker volume until you run `docker compose down -v`.

### If the database isn't ready

The shop still opens when the database is down or out of date, with contact
details shown as "Not set yet", and the terminal prints **one** warning that
starts with `[database]` and names the fix. (Before issue #39 it printed long
`Invalid getPrisma().siteSetting...` errors on every page.)

| Warning says | Fix |
| --- | --- |
| Can't reach Postgres | Start Docker Desktop, then `npm run services:up` and `npx prisma migrate deploy` |
| No tables yet, or missing new ones | `npx prisma migrate deploy`, then `npm run db:seed` |
| Postgres refused the login | Another Postgres (Homebrew or Postgres.app on a Mac) is using port 5432. Stop it (`brew services stop postgresql`, or quit Postgres.app), then `npm run services:up` |
| The database doesn't exist | `npm run services:up`, then `npx prisma migrate deploy` and `npm run db:seed` |

Check the database with http://localhost:3000/api/health. To start the local
database again from nothing: `npm run db:reset` (wipes local data, reapplies
migrations and reseeds).

### Windows

`npm run setup` is a bash script. On Windows, run it from **Git Bash** or **WSL**, or run the steps by hand:

```bash
copy .env.example .env
npm install
docker compose up -d --wait
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run setup` | Full first-time setup, then starts the site |
| `npm run dev` | Starts the site in development mode |
| `npm run build` / `npm run start` | Production build, and runs it |
| `npm run check` | Typecheck, lint and unit tests together. Run before every pull request |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests on a phone-sized screen (Playwright). Run `npm run build` first, and `npx playwright install chromium` once |
| `npm run speed` | Speed check: Lighthouse on the key pages, phone profile with simulated 4G. Run `npm run build` first; needs the seeded database and Playwright's Chromium (`npx playwright install chromium`, used through `CHROME_PATH`). Reports go to `.lighthouseci/` |
| `npm run services:up` / `services:down` | Starts or stops Postgres and Mailpit |
| `npm run db:migrate -- --name <change>` | Creates and applies a migration after you edit `prisma/schema.prisma` |
| `npm run db:seed` | Reloads the sample data |
| `npm run db:reset` | Wipes the local database, reapplies migrations and reseeds |
| `npm run db:studio` | Opens Prisma Studio to browse the local database |
| `npm run invoice:sample` | Issues a GST invoice for a SAMPLE test order and emails it to Mailpit. Add `-- --other-state` for an IGST invoice |

## Settings (`.env`)

All settings live in `.env`, which is **never committed** (this repo is public). `.env.example` lists every setting with a safe local default. When you add a setting, add it to `.env.example` and to `src/lib/env.ts`.

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL` | Local Postgres from Docker Compose |
| `QR_BASE_URL` | Base of the links printed in batch QR codes. To scan from a phone on the same Wi-Fi, set it to your laptop's local address, such as `http://192.168.1.20:3000` (see below) |
| `SITE_URL` | Base address of the shop, used for links in emails (such as the cart link in the failed-payment reminder) and in the mock courier's tracking and label links |
| `FAILED_PAYMENT_REMINDER_DELAY_MINUTES` | Minutes to wait after a failed payment before the reminder email (default `0`, straight away). The order is checked again first, and nothing is sent if it has been paid. A restart drops a waiting reminder in the dummy build |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` | Mailpit, the local mail catcher. The app refuses any SMTP host that isn't on this laptop |
| `PAYMENT_PROVIDER` | `mock` (default: a local stand-in, no keys needed) or `razorpay` (Razorpay test mode, needs the two keys below) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay **test** keys only. The app refuses any key that doesn't start with `rzp_test_` |
| `COURIER_PROVIDER` | `mock` (the only option in the dummy build) |
| `MOCK_COURIER_STEP_MINUTES` | Mock courier only: minutes between tracking events (default 2). `0` jumps straight to the last status |
| `ADMIN_PASSWORD` | Password for the admin screens. Admin sign-in stays off until this and `ADMIN_SESSION_SECRET` are set. If your `.env` is older than task F3, copy both lines from `.env.example` |
| `ADMIN_SESSION_SECRET` | Signs the admin session cookie. At least 32 characters |
| `UPLOAD_DIR` | Folder for photos uploaded in admin (git-ignored), served at `/api/media/<name>` |

### Mock courier

The courier is a local mock (`src/lib/courier/mock.ts`) behind the `CourierService` interface. Code gets it from `getCourier()`, so a real aggregator later only adds a new class in `src/lib/courier/`.

| Sample pincode | City | Delivers in | COD | Behaviour |
| --- | --- | --- | --- | --- |
| `204101` | Hathras | 2 days | Yes | Delivered |
| `110001` | New Delhi | 3 days | Yes | Delivered |
| `400001` | Mumbai | 5 days | No | Delivered |
| `560001` | Bengaluru | 5 days | Yes | Fails delivery and is returned |

Any other pincode is not served. A booked parcel moves one status every `MOCK_COURIER_STEP_MINUTES`: booked, picked up, in transit, out for delivery, then delivered (or returned). The mock's own tracking page is at `/api/mock-courier/track/<AWB>` and the printable label at `/api/mock-courier/label/<AWB>`.

### Testing QR codes from a phone

`npm run dev` serves the site on all network interfaces, so a phone on the same Wi-Fi can open `http://<your-laptop-address>:3000`. Set `QR_BASE_URL` to that address and restart the site.

Only the site is reachable this way. Postgres (port 5432) and Mailpit (ports 1025 and 8025) are bound to `127.0.0.1` in `docker-compose.yml`, so they stay reachable from your laptop only. Keep it that way: don't publish their ports on other addresses.

### Trying a payment (test mode)

Payments never use real money. Until the cart is built:

1. Open http://localhost:3000/admin/orders and press **Create a test order**.
2. Press **Open pay page** on the new order, then **Pay**.
3. With `PAYMENT_PROVIDER="mock"` a test panel opens: pick UPI app, UPI QR, card or net banking, then **Pay (test success)** or **Fail (test failure)**.
4. Back in `/admin/orders` the order shows as **Paid** or **Payment failed** (with the reason), and a paid order can be **Refunded**. A failed payment also sends one reminder email to Mailpit (task 2.8).

To use Razorpay's own test checkout instead, put your Razorpay **test** keys in `.env` and set `PAYMENT_PROVIDER="razorpay"`. On an Android phone on the same Wi-Fi (see below), UPI shows the installed UPI apps; on a computer it shows a QR code. Use Razorpay's test UPI IDs, test cards and test bank pages from its docs to make a payment succeed or fail.

### Testing payments without keys (QA and automation)

`PAYMENT_PROVIDER="mock"` (the default in `.env.example`) is the mock of Razorpay's checkout. It needs no Razorpay account and no keys, and no money moves. `npm run test:e2e` always starts the site with the mock, even if your `.env` says `razorpay`. If you run your own server for the tests, start it with `PAYMENT_PROVIDER=mock`, because Playwright reuses a server that is already running.

- **In the browser:** the pay page shows a test panel (`data-testid="mock-checkout"`) with the methods in Razorpay's order, UPI first, and a success and a failure button. The result page has `data-testid="pay-result"` with `data-status` set to `paid`, `failed`, `pending` or `refunded`. Each row in `/admin/orders` has `data-testid="order-row"`, `data-reference` and `data-status`.
- **Without a browser,** the same steps are three requests:
  1. `POST /api/payments/start` with `{"orderId": "..."}` returns `providerOrderId`.
  2. `POST /api/payments/mock` with `{"providerOrderId": "...", "method": "upi_intent" | "upi_qr" | "card" | "netbanking", "outcome": "success" | "failure"}` records what the shopper did. It only exists while the provider is `mock`.
  3. `POST /api/payments/confirm` with `{"orderId": "...", "providerOrderId": "..."}` asks the gateway how it went and returns `orderStatus`.
- **Examples:** `tests/e2e/payments.spec.ts` pays by each method, fails and retries, refunds, and opens the Hindi pay page.

Razorpay test keys are only for a manual check of Razorpay's own checkout. They go in your local `.env` (copied from `.env.example`), never in a committed file.

### From checkout to payment

Checkout (task 2.4) hands over to payment by calling `startPaymentForCheckout()` from `src/lib/payments/checkout-handoff.ts` with the guest's details, the locked total, the cart token and the language. It creates the order and returns the pay page (`/{locale}/pay/{orderId}`) to send the shopper to. `checkoutPaymentStarter` in the same file fits checkout's `PaymentStarter` port.

## Project layout

```
.
├── docker-compose.yml       Postgres and Mailpit
├── docs/design-system.md    Design tokens, components and how to use them
├── .env.example             Every setting, with local defaults
├── messages/                Text for each language (en.json, hi.json)
├── prisma/
│   ├── schema.prisma        Database schema
│   ├── migrations/          Database migrations (committed)
│   └── seed.ts              THE sample data file: every SAMPLE- value lives here
├── scripts/setup.sh         npm run setup
├── src/
│   ├── app/
│   │   ├── [locale]/        Shop pages, under /en and /hi (design preview at /en/design-system)
│   │   ├── admin/           Admin screens (English only): products, pack sizes, pages, orders
│   │   └── api/             API routes (health check, uploaded photos)
│   ├── components/
│   │   ├── layout/          Site header, language switch, footer
│   │   ├── product/         Product card
│   │   └── ui/              Button, Sample tag, container, logo
│   ├── i18n/                Language routing and message loading
│   ├── lib/
│   │   ├── admin/           Admin sign-in (signed session cookie)
│   │   ├── catalog/         Product and page reads, writes and form rules
│   │   ├── courier/         Courier interface and the mock courier
│   │   ├── db/              Prisma client
│   │   ├── invoice/         GST invoices: numbering, tax split, PDF, email
│   │   ├── mail/            Mailer (Mailpit only) and its sample-address guard
│   │   ├── media/           Photo uploads (JPEG, PNG, WebP up to 5 MB)
│   │   ├── money/           Paise maths, GST and rupee input
│   │   ├── payments/        Payment gateways (mock, Razorpay test mode) and checkout steps
│   │   ├── reminders/       Failed-payment reminder email
│   │   ├── env.ts           Reads and checks settings
│   │   └── qr.ts            Batch QR links
│   ├── proxy.ts             Sends visitors to /en or /hi
│   └── styles/              Design tokens (globals.css) and the brand font (fonts.ts)
└── tests/
    ├── unit/                Vitest
    └── e2e/                 Playwright
```

## Speed target

Key pages must show their main content within **2.5 seconds** and be usable within **3 seconds** on a mid-range Android phone with simulated 4G (Lighthouse's mobile profile). The **Speed check** on every pull request (`.github/workflows/speed.yml`) fails when a page misses either, or when images aren't compressed, in a modern format and sized, or the main picture is lazy loaded. When you build a key page (product, combo, cart), add it to `KEY_PAGES` in `lighthouserc.cjs`.

To keep pages fast:

- Use `next/image` for every picture, with `sizes` set, so it is resized, served as AVIF or WebP and lazy loaded below the fold.
- Give the first large image on a page `priority`, and no others.
- Load fonts with `next/font` (it subsets them and shows text while they load).
- Keep client components small; anything that can render on the server should.

## Conventions

- **Mobile first:** write base styles for a 360 px screen, then add `sm:`, `md:`, `lg:` for bigger ones.
- **Design system:** build pages from the components in `src/components` and the tokens in `src/styles/globals.css`, with 48 px tap targets (`min-h-tap`). See [docs/design-system.md](docs/design-system.md) and the live preview at http://localhost:3000/en/design-system.
- **Money in paise:** store and calculate prices as whole paise (`14900` is ₹149.00). Use `src/lib/money/gst.ts` for GST.
- **Text through messages:** shop text goes in `messages/en.json` and `messages/hi.json`, not in components. Use `Link` from `@/i18n/navigation` so links keep the language.
- **Sample data in one place:** placeholders go in `prisma/seed.ts`, prefixed `SAMPLE-` (numbers sit in constants named `SAMPLE_…`). No real prices, supplier names or lab reports in this repo.
- **Sample tag on screen:** show any text value that may be a placeholder with `<SampleText value={…} />`, and put `<SampleTag />` beside a price or number from sample data. Both come from `src/components/sample/`.
- **Settings through `getEnv()`:** don't read `process.env` directly in app code.
- **Courier behind the interface:** code talks to `getCourier()`, never to a courier directly.
- **Payments behind the interface:** code talks to `getPaymentGateway()` and `src/lib/payments/service.ts`, never to Razorpay directly. The server always asks the gateway how a payment went; it never trusts the browser's word alone.
- **Admin actions check the session:** every admin page and Server Action calls `requireAdmin()` first, because Server Actions can be called by a direct POST.
- **Combos:** a COMBO product's masalas are `ComboItem` rows (pack size and quantity each). `loadComboDefinitions()` in `src/lib/catalog/combos.ts` turns them into 2.2's `ComboDefinition`s.
- **Claims guard:** product and page text can't say "organic" or "Jaivik", or use the "Hathras Hing" GI name, until admin records the certificate under Certificates. Health claims are never allowed. Rules and word lists: `src/lib/catalog/claims.ts`. Badges come only from recorded facts.
- **Orders copy product details:** an `OrderItem` keeps the name, SKU, grams, price and GST at the time of the order, so old orders still read correctly after a product changes.
- **Email through `getMailer()`:** never create a mail transport directly. It only sends to Mailpit, and only to sample addresses: the part before the @ starts with `SAMPLE-` and the domain ends in `.invalid` (for example `SAMPLE-asha@sample.invalid`). Use addresses like that when you test checkout.

## GST invoices

Every paid order gets a GST tax invoice, emailed as a PDF (task 2.5).

- **When:** `confirmPayment()` (2.3) issues it as soon as a payment turns the order paid. Calling `invoicePaidOrder()` again for the same order reuses the invoice and its number. Until the cart (2.1) and checkout (2.4) store line items and an address, the invoice shows one line for the order amount and a SAMPLE address.
- **Numbers:** `<prefix>/<FY>/<sequence>`, such as `SAMPLE/2627/0001`. At most 16 characters, consecutive, restarting each financial year (April to March, Indian time).
- **Tax:** prices include GST. A buyer in Uttar Pradesh pays CGST + SGST; other states pay IGST. Shipping is taxed at the main item's rate.
- **Seller details:** GSTIN, FSSAI number, address, default HSN and number prefix are SiteSetting values loaded by `prisma/seed.ts`. While they are `SAMPLE-` values the PDF and email are marked SAMPLE.
- **Email:** goes to the buyer, with a copy to `invoiceCopyEmail`, through `getMailer()`, so only to Mailpit and sample addresses.
- **Try it:** `npm run invoice:sample`, then open http://localhost:8025.

## Team workflow

Work moves through the team in this order:

1. **Product Manager:** defines what to build and why.
2. **Tech Lead:** turns requirements into technical tasks.
3. **Developers:** build the tasks.
4. **Senior Developer:** reviews the work.
5. **QA:** tests the reviewed work.
6. **Manager:** signs off.

## Branches and pull requests

Code moves **develop → release → master**:

- Start every task on its own branch from `develop`, and open the pull request **into `develop`**.
- `develop` goes to `release`, and `release` to `master`, by pull request.
- The Senior Developer reviews every pull request before it is merged. No direct pushes to `develop`, `release` or `master`.
- Run `npm run check` before opening a pull request, and keep the run steps above working.
