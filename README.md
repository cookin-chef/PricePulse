# PricePulse

**Daily analyst price target raise notifications for equity investors.**

PricePulse monitors analyst PT raises from a curated list of Wall Street firms and delivers a clean morning digest at 7:00 AM ET — organized by market cap bucket — so you never miss a meaningful upgrade before the market opens.

---

## Architecture

```
/apps
  /web      → Next.js 14 (App Router) — landing page, admin, API routes
  /mobile   → Expo React Native — iOS app with push notifications
/packages
  /shared   → Shared TypeScript types, firm config, utility functions
/emails     → React Email templates (digest + welcome)
/supabase
  /migrations → SQL schema for Supabase
```

**Monorepo:** Turborepo
**Stack:** Next.js 14, Tailwind CSS, Shadcn/ui, Supabase (Postgres), Resend, React Email, Expo

---

## Quick Start

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)
- A [Resend](https://resend.com) account (free tier: 3,000 emails/mo)
- Optional: Benzinga Pro API key, Financial Modeling Prep API key

### 1. Clone and install

```bash
git clone https://github.com/your-org/pricepulse
cd pricepulse
npm install
```

### 2. Set up environment variables

```bash
cp apps/web/.env.example apps/web/.env.local
```

Fill in the values (see Environment Variables section below).

### 3. Run the Supabase migration

Open your Supabase project → SQL Editor → paste and run:

```
supabase/migrations/001_initial_schema.sql
```

Or with the Supabase CLI:
```bash
supabase db push
```

### 4. Start development

```bash
# Web app
npm run dev --workspace=apps/web
# → http://localhost:3000

# Email previews
npm run dev --workspace=emails
# → http://localhost:3001

# iOS app (requires Expo CLI)
npm run start --workspace=apps/mobile
```

---

## Environment Variables

All variables go in `apps/web/.env.local`.

| Variable | Required | Description |
|---|---|---|
| `SUPABASE_URL` | Yes | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Supabase anonymous/public key |
| `SUPABASE_SERVICE_KEY` | Yes | Supabase service role key (server-side only) |
| `RESEND_API_KEY` | Yes | Resend API key for sending emails |
| `ADMIN_PASSWORD` | Yes | Password for /admin panel |
| `CRON_SECRET` | Yes | Secret for authorizing Vercel cron calls |
| `NEXT_PUBLIC_BASE_URL` | Yes | Public URL of your deployed app (for email links) |
| `BENZINGA_API_KEY` | No | Benzinga Pro API — primary data source if available |
| `FMP_API_KEY` | No | Financial Modeling Prep — more reliable market cap lookup |

---

## Deployment (Vercel)

### Deploy the web app

```bash
cd apps/web
vercel deploy --prod
```

Set all environment variables in Vercel dashboard → Settings → Environment Variables.

### Cron jobs

`vercel.json` already configures two cron jobs (weekdays only):

| Schedule | UTC | ET | Route |
|---|---|---|---|
| `30 11 * * 1-5` | 11:30 AM UTC | 6:30 AM ET | `/api/scrape` |
| `0 12 * * 1-5` | 12:00 PM UTC | 7:00 AM ET | `/api/send-digest` |

Note: Adjust for DST. During EDT (summer), UTC-4 means 11:30 UTC = 7:30 AM ET.

Vercel sends cron requests with `Authorization: Bearer <CRON_SECRET>`. Set `CRON_SECRET` in Vercel env vars.

---

## Data Sources

### Primary: Web scraper (Gurufocus)
Searches `gurufocus.com/news` per firm for "raises price target" + today's date.
Parses ticker, company, old PT, new PT, rating from news headlines.

### Fallback: Benzinga API
If `BENZINGA_API_KEY` is set, Benzinga is used as the primary source for structured analyst rating data. This is more reliable and recommended for production.

### Market cap lookup
1. Financial Modeling Prep (`/api/v3/profile/{ticker}`) — if `FMP_API_KEY` set
2. Yahoo Finance chart endpoint — free, no key needed

Raises with market caps outside $0–$10B are excluded from all buckets.

---

## Firm Watchlist

| Bucket | Range | Firms |
|---|---|---|
| 1 | Sub $2B | Canaccord Genuity, H.C. Wainwright, Needham, B. Riley, Lake Street Capital |
| 2 | $2B–$5B | Piper Sandler, Stifel, Raymond James, Oppenheimer, William Blair |
| 3 | $5B–$10B | Jefferies, TD Cowen, RBC Capital, Truist Securities, Baird |

Edit `packages/shared/src/types.ts` → `BUCKET_FIRMS` to update.

---

## API Routes

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/api/subscribe` | None | Subscribe email |
| `GET` | `/api/raises` | None | Get PT raises (params: date, bucket) |
| `POST` | `/api/scrape` | Cron/Admin | Run scraper for a date |
| `POST` | `/api/send-digest` | Cron/Admin | Send digest emails |
| `GET` | `/api/unsubscribe` | Token | Unsubscribe via token |
| `POST` | `/api/push-token` | None | Update iOS push token |
| `POST` | `/api/admin/trigger` | Admin password | Manual scrape/send trigger |
| `GET` | `/api/admin/stats` | Admin password | Subscriber count + digest logs |

---

## Admin Panel

Visit `/admin` in your browser. Enter your `ADMIN_PASSWORD`.

Features:
- View subscriber count and recent digest logs
- Browse today's scraped PT raises by bucket
- Manually trigger scrape, send, or both for any date
- Select any date for historical reprocessing

---

## iOS App

The Expo app (`apps/mobile`) connects to your deployed Next.js API.

```bash
# Set API URL
echo "EXPO_PUBLIC_API_URL=https://your-app.vercel.app" > apps/mobile/.env

# Start
cd apps/mobile
npx expo start --ios
```

### Build for App Store (EAS)
```bash
npm install -g eas-cli
eas build --platform ios
eas submit --platform ios
```

---

## Email Templates

React Email templates are in `/emails/src/`:
- `DigestEmail.tsx` — Daily digest (bucket tables, ratings, PT changes)
- `WelcomeEmail.tsx` — Sent on subscribe

Preview them locally:
```bash
npm run dev --workspace=emails
```

---

## Database Schema

See `supabase/migrations/001_initial_schema.sql` for full schema.

- **subscribers** — email subscribers with bucket preferences and push tokens
- **pt_raises** — scraped price target raises with full metadata
- **digest_log** — record of each daily digest send

---

## Local Testing

### Manually trigger the scraper

```bash
curl -X POST http://localhost:3000/api/scrape \
  -H "Authorization: Bearer YOUR_ADMIN_PASSWORD"
```

### Manually send a test digest

```bash
curl -X POST http://localhost:3000/api/send-digest \
  -H "Authorization: Bearer YOUR_ADMIN_PASSWORD"
```

---

## Disclaimer

PricePulse is for informational purposes only and is not financial advice.
