# PricePulse

**Daily analyst price target raise alerts — no account, no email, no noise.**

PricePulse scrapes PT raises from a curated list of Wall Street firms every morning at 5:30 AM PST and surfaces them filtered by your interests (AI, biotech, clean energy, semiconductors, and more). No sign-up required — interests are saved in your browser.

---

## Architecture

```
/apps
  /web      → Next.js 14 (App Router) — interests picker, feed, admin, API
  /mobile   → Expo React Native — iOS app
/packages
  /shared   → Shared TypeScript types, firm config, interest categories
```

**Monorepo:** Turborepo + npm workspaces  
**Stack:** Next.js 14, Tailwind CSS, Shadcn/ui, Vercel Data Cache (no database)

---

## How it works

1. Vercel Cron fires `POST /api/scrape` at 5:30 AM PST Mon–Fri
2. Scraper hits Gurufocus (+ optional Benzinga API) per firm
3. Results are enriched with market cap + sector (via FMP or Yahoo Finance) and stored in **Next.js Data Cache** (Vercel's persistent edge cache)
4. All subsequent page/API requests return the cached result instantly
5. Users pick interest categories on first visit — stored in `localStorage`, no backend needed

---

## Quick Start

### Prerequisites
- Node.js 18+

### 1. Clone and install

```bash
git clone https://github.com/cookin-chef/pricepulse
cd pricepulse
npm install
```

### 2. Start development

```bash
npm run dev
# Web → http://localhost:3000
```

No environment variables are required to run locally. The scraper will attempt to fetch from Gurufocus on first page load.

---

## Environment Variables

All optional. Add to `apps/web/.env.local`.

| Variable | Required | Description |
|---|---|---|
| `ADMIN_PASSWORD` | No | Password for `/admin` panel and scrape endpoint. If unset, endpoint is open (fine for local dev). |
| `FMP_API_KEY` | No | [Financial Modeling Prep](https://financialmodelingprep.com) — enables sector tagging and more reliable market cap |
| `BENZINGA_API_KEY` | No | [Benzinga Pro](https://benzinga.com) — structured analyst ratings API (more reliable than scraping) |

---

## Deployment (Vercel)

1. Import the GitHub repo at [vercel.com](https://vercel.com/new)
2. Set **Root Directory** to `apps/web`
3. Leave build settings as detected (Turbo + Next.js)
4. Optionally add `ADMIN_PASSWORD`, `FMP_API_KEY`, `BENZINGA_API_KEY`
5. Deploy

The cron job in `vercel.json` runs automatically on Vercel:

| Schedule | UTC | PST | Route |
|---|---|---|---|
| `30 11 * * 1-5` | 11:30 AM UTC | 5:30 AM PST | `/api/scrape` |

---

## Data Sources

### Primary: Gurufocus scraper
Searches `gurufocus.com/news` per firm for "raises price target". Parses ticker, company, old PT, new PT, rating from headlines.

### Optional: Benzinga API
If `BENZINGA_API_KEY` is set, Benzinga is queried for structured analyst rating data. Recommended for production.

### Market cap + sector
1. Financial Modeling Prep (`/api/v3/profile/{ticker}`) — if `FMP_API_KEY` set, returns both market cap and sector
2. Yahoo Finance chart endpoint — free fallback, returns market cap only

Raises with market caps outside $0–$10B are excluded.

---

## Firm Watchlist

| Bucket | Range | Firms |
|---|---|---|
| 1 | Sub $2B | Canaccord Genuity, H.C. Wainwright, Needham, B. Riley, Lake Street Capital |
| 2 | $2B–$5B | Piper Sandler, Stifel, Raymond James, Oppenheimer, William Blair |
| 3 | $5B–$10B | Jefferies, TD Cowen, RBC Capital, Truist Securities, Baird |

Edit `packages/shared/src/types.ts` → `BUCKET_FIRMS` to update.

---

## Interest Categories

14 categories users can pick from:

AI · AI Infrastructure · Healthcare · Biotech & Pharma · Space & Aerospace · Energy & Oil · Clean Energy · Defense · Drones & Robotics · Semiconductors · Cloud & SaaS · Cybersecurity · Fintech · E-Commerce & Retail

Categories are matched to raises at scrape time using FMP sector strings + company name keywords (`getTagsForRaise()` in `packages/shared/src/types.ts`).

---

## API Routes

| Method | Route | Auth | Description |
|---|---|---|---|
| `GET` | `/api/raises` | None | Get PT raises (`?date=YYYY-MM-DD&bucket=1,2,3`) |
| `POST` | `/api/scrape` | `Bearer <ADMIN_PASSWORD>` | Run scraper for a date, bust + repopulate cache |

---

## Admin Panel

Visit `/admin`. Enter your `ADMIN_PASSWORD` (or leave blank if not set).

- Pick a date and run the scraper manually
- View today's cached raises grouped by bucket
- Use to backfill any missed date

---

## iOS App

```bash
# Set API URL
echo "EXPO_PUBLIC_API_URL=https://your-app.vercel.app" > apps/mobile/.env

cd apps/mobile
npx expo start --ios
```

---

## Local Testing

### Trigger the scraper manually

```bash
curl -X POST "http://localhost:3000/api/scrape?date=2026-04-11"
# With password set:
curl -X POST "http://localhost:3000/api/scrape?date=2026-04-11" \
  -H "Authorization: Bearer YOUR_ADMIN_PASSWORD"
```

---

## Disclaimer

PricePulse is for informational purposes only and is not financial advice.
