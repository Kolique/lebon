import asyncio
import logging
import os
from contextlib import asynccontextmanager

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI, Header, HTTPException

from api_client import ApiClient
from config import settings
from deduper import dedupe_batch
from scrapers.base import BaseScraper
from scrapers.leboncoin import LeBonCoinScraper
from scrapers.lacentrale import LaCentraleScraper
from scrapers.paruvendu import ParuVenduScraper
from scrapers.autoscout24 import AutoScout24Scraper
from seed import build_seed_listings

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(levelname)s %(message)s")
log = logging.getLogger("scraper.main")

SCRAPERS: dict[str, BaseScraper] = {
    "leboncoin": LeBonCoinScraper(),
    "lacentrale": LaCentraleScraper(),
    "paruvendu": ParuVenduScraper(),
    "autoscout24": AutoScout24Scraper(),
}

api = ApiClient()
scheduler: AsyncIOScheduler | None = None


async def run_scraper(name: str) -> dict:
    if name not in SCRAPERS:
        raise HTTPException(404, detail=f"Unknown scraper: {name}")
    scraper = SCRAPERS[name]
    try:
        items = await scraper.scrape()
    except Exception as e:
        log.exception("scraper %s crashed: %s", name, e)
        return {"source": name, "scraped": 0, "error": str(e)}
    items = dedupe_batch(items)
    if not items:
        return {"source": name, "scraped": 0, "ingested": {"inserted": 0, "updated": 0}}
    result = await api.ingest(items)
    return {"source": name, "scraped": len(items), "ingested": result}


async def run_all_scrapers() -> list[dict]:
    log.info("Starting full scrape cycle")
    results = await asyncio.gather(*(run_scraper(name) for name in SCRAPERS), return_exceptions=True)
    out: list[dict] = []
    for r in results:
        if isinstance(r, Exception):
            out.append({"error": str(r)})
        else:
            out.append(r)
    log.info("Scrape cycle results: %s", out)
    return out


async def run_seed() -> dict:
    log.info("Seeding DB with fake listings")
    items = build_seed_listings(40)
    result = await api.ingest(items)
    log.info("Seed result: %s", result)
    return {"seeded": len(items), "ingested": result}


@asynccontextmanager
async def lifespan(app: FastAPI):
    global scheduler
    # Give API a few seconds to be ready
    await asyncio.sleep(3)

    if settings.seed_on_startup:
        try:
            await run_seed()
        except Exception as e:
            log.exception("seed failed: %s", e)

    if settings.enable_scheduler:
        scheduler = AsyncIOScheduler()
        scheduler.add_job(
            run_all_scrapers,
            "interval",
            minutes=settings.scrape_interval_minutes,
            id="scrape_all",
            max_instances=1,
            coalesce=True,
        )
        scheduler.start()
        log.info("Scheduler started, interval=%d min", settings.scrape_interval_minutes)

    yield

    if scheduler:
        scheduler.shutdown(wait=False)


app = FastAPI(title="AutoDeals Scraper", lifespan=lifespan)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}


def _check_key(x_api_key: str | None) -> None:
    if not x_api_key or x_api_key != settings.scraper_api_key:
        raise HTTPException(401, detail="Invalid or missing X-API-Key")


@app.post("/scrape/{source}")
async def scrape_source(source: str, x_api_key: str | None = Header(None, alias="X-API-Key")):
    _check_key(x_api_key)
    return await run_scraper(source)


@app.post("/scrape/all")
async def scrape_all(x_api_key: str | None = Header(None, alias="X-API-Key")):
    _check_key(x_api_key)
    return await run_all_scrapers()


@app.post("/seed")
async def seed(x_api_key: str | None = Header(None, alias="X-API-Key")):
    _check_key(x_api_key)
    return await run_seed()
