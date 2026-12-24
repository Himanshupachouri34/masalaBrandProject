# masalaBrandProject

Website for an organic masala (spice) brand sourced from Hathras, Uttar Pradesh.

## Project overview

This project is a direct-to-consumer (D2C) website for an organic masala brand. The spices are sourced from Hathras, Uttar Pradesh, and the site will let customers browse the range, learn about the brand and its sourcing, and buy directly from the brand.

## Current status

This is a **dummy build**.

- It is meant to run **locally only** for now.
- All products, prices, images and text are **placeholder data**.
- A production version will come later, once the dummy build is reviewed.

## Tech stack

The agreed stack for the build:

- **App:** Next.js with TypeScript, as one app.
- **Database:** PostgreSQL with Prisma, run locally in Docker Compose.
- **Styling:** Tailwind CSS, mobile first.
- **Languages:** next-intl for Hindi and English.
- **Tests:** Vitest for unit tests and Playwright for end-to-end tests.
- **Payments:** Razorpay in test mode only.
- **Shipping:** a mock courier service.
- **Email:** Mailpit, to catch outgoing mail locally.

## Planned scope

At a high level, the website will have:

- **Product catalog:** a listing of all masalas in the range.
- **Product pages:** details for each masala, such as description, ingredients, pack sizes and price.
- **Cart:** add, remove and review products before checkout.
- **About / brand story:** who we are and how the spices are sourced from Hathras.
- **Contact:** a way for customers to reach the brand.

## Getting started

Setup and run steps will be added with the repository skeleton. They will cover starting the services with Docker Compose and loading the seed data.

## Team workflow

Work moves through the team in this order:

1. **Product Manager:** defines what to build and why.
2. **Tech Lead:** turns requirements into technical tasks.
3. **Developers:** build the tasks.
4. **Senior Developer:** reviews the work.
5. **QA:** tests the reviewed work.
6. **Manager:** signs off.

## Contributing

- Create a branch from `develop` for each task.
- Open a pull request from that branch into `develop`.
- Every pull request is reviewed by the Senior Developer before it is merged.
- Code is promoted `develop` → `release` → `master` through promotion pull requests. (`main` is to be renamed `master`.)
