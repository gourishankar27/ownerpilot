# Deployment Guide

This guide covers three paths:

1. Online for testers (`Render`), for the phone app
2. Hosted demo (`Vercel + Render + Supabase`)
3. Private self-hosted mode (`Docker Compose + Ollama`)

## Online for testers

[`render.yaml`](../render.yaml) describes the web app, the private API, the database and
the hourly reminder job. Nothing is created until you do the steps below. It was checked
against Render's documentation, but not run there yet.

### Before you start

- A Render account with a payment card. Look at the monthly price it shows before you
  create anything.
- A web domain, such as `example.com`.
- An account with an email sending service that gives you SMTP details. Add your domain
  there and set the DNS records it asks for, so emails do not land in spam.
- An email address where testers can write to you.

### Steps

1. In Render, choose **New > Blueprint** and pick this repository.
2. Fill in what it asks for: `SUPPORT_EMAIL`, `SMTP_HOST`, `SMTP_USERNAME`,
   `SMTP_PASSWORD` and `MAIL_FROM` (such as `OwnerPilot <hello@example.com>`). The two
   secrets are made for you.
3. Create it. The database tables are made before the first start.
4. Add your domain to the `ownerpilot` service, and set its `NEXT_PUBLIC_APP_URL` to the
   full address, such as `https://app.example.com`. Without it the app only accepts
   sign-ins on its `onrender.com` address.
5. Turn on backups for the database and check how long they are kept. Photos are kept in
   the database too, usually well under 1 MB each, so watch its size.

### Check before you invite anyone

- Create an account on a phone, price a job, share a quote and mark an invoice paid.
- Ask for a new password and check that the email arrives.
- Turn on a reminder for an invoice to yourself, and see the next hourly run in the log.
- Try a wrong password several times from one phone, and check that another network can
  still sign in. If not, `CLIENT_IP_HEADER` names the wrong header.
- Share your page from **More**, and open its link and a review link on a phone that is not
  signed in. Both links must start with your own address (`NEXT_PUBLIC_APP_URL`).
- Read `/privacy` and make sure every line is true for your setup.
- Delete the test account from **More**.

Anyone with the address can sign up, after they open a link in an email. Keep
`CONFIRM_EMAIL` on, because an account can send reminder emails (at most 30 a day). If the
SMTP details are wrong, nobody new can start, so check this first with your own address.

### Turn on the AI helper

The helper on the Ask screen and spoken jobs are off until the API has an `ANTHROPIC_API_KEY`. Everything
else works without it.

1. Create an account at [platform.claude.com](https://platform.claude.com). It is billed
   separately from a Claude subscription. Add a small amount of credit, keep auto-reload
   off and set a monthly spend limit.
2. Create an API key just for OwnerPilot, and paste it into `ANTHROPIC_API_KEY` of the
   `ownerpilot-api` service. Never put it in the repository.
3. Before you turn it on, run the real questions in
   `apps/api/tests/test_work_helper_live.py` with your key. It takes a minute or two and
   shows every answer.
4. Ask a few questions whose answers you know. Look at the cost in the console after a day.

People can report an answer under it. Reports are kept in the table `work.ai_reports` and
emailed to `SUPPORT_EMAIL`. Read them: they show what the helper's rules must do better, and
Google Play asks apps with AI answers to act on them.

`AI_QUESTIONS_A_MONTH` is the limit for one account. `AI_QUESTIONS_FOR_EVERYONE` is the
limit for all accounts together in a calendar month, a second guard next to the spend limit.

### Turn on paid plans

Without the settings below there are no plans: nobody sees a price and everyone has
everything. Do it all in Stripe's test mode first, then once more in live mode.

1. Create a [Stripe](https://dashboard.stripe.com) account and finish its questions about
   you and your bank.
2. Add one product with two prices that repeat, one by the month and one by the year. The
   app reads the amounts from Stripe. Copy the two price ids (`price_...`) into
   `STRIPE_PRICE_MONTH` and `STRIPE_PRICE_YEAR`.
3. Turn on the customer portal, so people can change their card, switch and cancel.
4. Add a webhook to `https://your-address/api/stripe` with the events
   `customer.subscription.created`, `customer.subscription.updated` and
   `customer.subscription.deleted`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
5. Put a secret key into `STRIPE_SECRET_KEY`, and the address of the app into `APP_URL`.
   Keys go into the `ownerpilot-api` service, never into the repository.
6. Choose what the free plan leaves out: `FREE_JOBS_A_MONTH` (0 means no limit),
   `PAID_PARTS` (any of `papers,reminders,photos,tax,planner`) and the two question limits
   `AI_QUESTIONS_A_MONTH` and `AI_QUESTIONS_A_MONTH_PAID`.
7. In test mode, buy a plan with Stripe's test card, change it, cancel it, and delete an
   account that has one. Check in Stripe that the subscription ended.

Ask a tax professional if you must collect sales tax on subscriptions. The app does not.
The Android app shows the plan but no prices, because Google Play has its own rules for
selling inside an app.

New versions do not go live by themselves. Press **Manual Deploy** when you want one.

## Hosted demo

Vercel's free plan is only for personal, non-commercial use.

### 1) Supabase (Postgres + pgvector)

- Create a new Supabase project.
- In SQL editor, run:

```sql
create extension if not exists vector;
```

- Copy connection string and use it as `DATABASE_URL` for API and Web server-side env.

### 2) Render (API)

- Create a new Web Service from this repo.
- Root directory: repo root.
- Build command:

```bash
pip install uv && uv sync --project apps/api
```

- Start command:

```bash
uv run --project apps/api uvicorn api.main:app --host 0.0.0.0 --port $PORT
```

- Required env vars:
  - `DATABASE_URL`
  - `CORS_ORIGINS` (set to your Vercel app URL)
  - `RFQ_AUTH_SECRET` = strong random string, at least 32 characters
  - `DEMO_WORKSPACE_SLUG`
  - `DEMO_WORKSPACE_NAME`
  - Optional BYO keys: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`

### 3) Vercel (Web)

- Import the same repo in Vercel.
- Set project root to `apps/web`.
- Required env vars:
  - `NEXT_PUBLIC_APP_URL` = deployed Vercel URL
  - `NEXT_PUBLIC_API_BASE_URL` = Render API URL
  - `INTERNAL_API_BASE_URL` = same Render API URL
  - `DATABASE_URL` = Supabase DB URL
  - `AUTH_SECRET` = a different strong random string, at least 32 characters
  - `RFQ_AUTH_SECRET` = the same value as on Render

## Self-hosted mode (Windows-first)

From repo root, copy `.env.example` to `.env`, set `AUTH_SECRET` and `RFQ_AUTH_SECRET`
to two different random values of at least 32 characters, then run:

```bash
pnpm docker:up
pnpm demo:seed
```

App URLs:

- Web: `http://localhost:3000`
- API: `http://localhost:8000`
- Postgres: `localhost:5433`
- Ollama: `http://localhost:11434`

Optional local model pull:

```bash
docker exec -it ownerpilot-ollama ollama pull llama3.1
```

Stop stack:

```bash
pnpm docker:down
```

## Runtime modes

- `local-open`: Ollama-first (default, no paid APIs required)
- `byo-cloud`: cloud providers via env keys
- `hybrid`: local-first, cloud fallback
