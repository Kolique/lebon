# AutoDeals — Agrégateur d'annonces voitures d'occasion

Scan continu de **Leboncoin, La Centrale, ParuVendu, AutoScout24**. Configure une recherche une fois, reçois une notif instantanée dès qu'une bonne affaire apparaît.

## Stack

- **web/** — Next.js 14 (App Router) · TypeScript strict · Tailwind · React Query · React Hook Form + Zod · socket.io-client
- **api/** — NestJS · TypeORM · PostgreSQL · BullMQ + Redis · JWT · WebSockets · web-push · Resend
- **scraper/** — Python 3.11 · FastAPI · Playwright · httpx + selectolax · APScheduler · tenacity
- **supabase/migrations** — SQL du schéma (PostgreSQL 16 compatible Supabase)

```
autodeals/
├── web/            # Next.js frontend
├── api/            # NestJS REST + WebSockets
├── scraper/        # Python scraper + scheduler
├── supabase/       # migrations SQL
└── docker-compose.yml
```

## Démarrage rapide (dev)

```bash
# 1. Lance Postgres + Redis + API + Scraper
docker compose up -d --build

# 2. Frontend en dev (hot reload)
cd web
cp .env.example .env.local
npm install
npm run dev
```

Ouvre http://localhost:3000. Crée un compte, une recherche, les 40 annonces seed sont déjà en base.

## Prérequis

- Docker + Docker Compose
- Node.js 20+
- Python 3.11+ (seulement pour dev hors Docker)

## Configuration des services externes

### Supabase (prod) ou Postgres (dev)

En dev, Docker Compose lance un Postgres local et exécute automatiquement `supabase/migrations/001_init.sql` au premier démarrage.

En prod (Supabase cloud) :

1. Crée un projet sur https://supabase.com
2. Copie le contenu de `supabase/migrations/001_init.sql` dans l'éditeur SQL
3. Récupère la `DATABASE_URL` dans **Project Settings → Database**

### Resend (emails)

1. Inscris-toi sur https://resend.com
2. Crée une API key
3. Renseigne `RESEND_API_KEY` et `RESEND_FROM` dans `api/.env`

Sans Resend configuré, les emails sont simplement skippés (les notifs in-app + push continuent de fonctionner).

### VAPID keys (web push)

```bash
# Génère une paire de clés
npx web-push generate-vapid-keys
```

Puis mets :
- `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` dans `api/.env`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` dans `web/.env.local` (même valeur que `VAPID_PUBLIC_KEY`)

### Playwright (pour le scraper)

L'image Docker utilisée (`mcr.microsoft.com/playwright/python`) contient déjà Chromium.

Si tu veux faire tourner le scraper en local sans Docker :

```bash
cd scraper
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
playwright install chromium
uvicorn main:app --reload
```

## Variables d'environnement

Chaque dossier contient un `.env.example` :

- `api/.env` : `DATABASE_URL`, `REDIS_HOST`, `JWT_SECRET`, `INTERNAL_API_KEY`, `RESEND_API_KEY`, `VAPID_*`, `FRONTEND_URL`
- `scraper/.env` : `API_BASE_URL`, `INTERNAL_API_KEY`, `SCRAPER_API_KEY`, `SCRAPE_INTERVAL_MINUTES`, `SEED_ON_STARTUP`
- `web/.env.local` : `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`

## Commandes utiles

### Seed manuel (40 annonces fictives)

```bash
curl -X POST http://localhost:8000/seed \
  -H "X-API-Key: dev_scraper_key_change_me"
```

### Déclencher un scrape manuel

```bash
# Toutes les sources
curl -X POST http://localhost:8000/scrape/all \
  -H "X-API-Key: dev_scraper_key_change_me"

# Une source précise
curl -X POST http://localhost:8000/scrape/leboncoin \
  -H "X-API-Key: dev_scraper_key_change_me"
```

### Tests

```bash
# API (scoring + utils)
cd api && npm install && npm test

# Scraper (normalizer, dedup, seed shapes)
cd scraper && pip install -r requirements.txt pytest && pytest
```

### Type check

```bash
cd web && npm run type-check
cd api && npx tsc --noEmit
```

## Scoring des annonces

Score sur 100 calculé côté API à chaque ingest :

| Critère | Points max | Logique |
|---|---|---|
| Prix vs médiane marché | 40 | Comparé à la médiane des annonces actives même marque/modèle/année ±1 (≥5 comparables) |
| Kilométrage vs âge | 20 | Attendu = (année courante − année) × 15 000 |
| Équipement | 15 | 1 pt / équipement détecté, max 15 |
| Fraîcheur annonce | 10 | <1h = 10 / <6h = 7 / <24h = 4 / <7j = 2 |
| Type vendeur | 5 | Particulier = 5, Pro = 3 |
| Complétude fiche | 10 | 1 pt par champ non-null |

Catégories :
- **≥ 80** — 🔥 Excellente affaire
- **≥ 65** — ✅ Bonne affaire
- **≥ 45** — ⚖️ Correct
- **< 45** — ❌ Trop cher

Des `pros` et `cons` en français sont générés automatiquement.

## Pipeline de notification

1. Le scraper push les listings vers `POST /api/ingest/listings` (header `X-Internal-Key`)
2. L'API upsert + scoring + enqueue un job BullMQ `listings.new`
3. Le worker `AlertsWorker` match le listing contre chaque `search` active
4. Respect de `alert_min_score`, `alert_max_price`, `alert_max_age_minutes`
5. Dispatch sur les canaux configurés :
   - **in-app** via WebSocket (`/ws` namespace, authentifié JWT)
   - **email** via Resend
   - **push** via Web Push (VAPID)
6. Déduplication via contrainte unique `(user_id, search_id, listing_id, channel)`

## Scraping — avertissement honnête

Leboncoin et La Centrale utilisent **DataDome** et d'autres anti-bots. Les scrapers HTTP directs (sans proxy résidentiel) **seront souvent bloqués**. Le code implémente :

- User-Agent rotatif (`fake-useragent`)
- Délai min 2 s entre requêtes (même source)
- Retry exponentiel via `tenacity`
- Fallback silencieux si HTTP 4xx/5xx (0 annonce remontée, pas de crash)
- Fingerprint `md5(brand|model|year|km/5k|price/500|postal)` pour dedup cross-source

**Pour du scraping fiable en prod, il faut :**
- Un pool de proxies résidentiels (Bright Data, Smartproxy…)
- Playwright en mode stealth (`playwright-stealth` à installer)
- Rotation de sessions / cookies

Le seed script (`scraper/seed.py`) peuple immédiatement la base avec 40 annonces réalistes variées pour que l'UI soit testable sans dépendre du scraping.

## Déploiement cible

- **web** → Vercel (build Next.js standard)
- **api + scraper + redis + postgres** → Railway (chaque service en process séparé, BDD managée)

## Roadmap MVP — statut

- [x] Infra (Docker Compose, migrations, seed)
- [x] Auth + searches CRUD
- [x] Scraper base + seed + stubs LBC/LC + stubs PV/AS24
- [x] Ingest + scoring
- [x] Frontend auth + landing + dashboard
- [x] Formulaire recherche + page détail
- [x] Favoris, masquer, vu, comparateur
- [x] BullMQ + alertes + Resend
- [x] WebSocket in-app
- [x] Web Push (VAPID)
- [ ] Scrapers ParuVendu + AutoScout24 (stubs à remplir)
- [ ] Scraping LBC/LC robuste avec proxies résidentiels

## Licence

Usage interne / privé.
