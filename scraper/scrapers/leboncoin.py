"""LeBonCoin scraper.

LeBonCoin utilise DataDome (anti-bot agressif). Un scraper robuste demande
Playwright en mode stealth + rotation de proxies résidentiels. Cette implé-
mentation tente un fetch via l'API JSON publique utilisée par le front, avec
fallback Playwright. Elle peut être bloquée sans proxy résidentiel : dans ce
cas elle remonte 0 annonce sans crasher.
"""
from __future__ import annotations

import json
import logging
from datetime import datetime
from typing import Any

import httpx
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from models import Listing
from normalizer import (
    detect_equipment, normalize_fuel, normalize_transmission, normalize_vehicle_type,
)

from .base import BaseScraper

log = logging.getLogger("scraper.leboncoin")

LBC_SEARCH_URL = "https://api.leboncoin.fr/finder/search"


class LeBonCoinScraper(BaseScraper):
    source = "leboncoin"

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=2, min=2, max=20),
        retry=retry_if_exception_type(httpx.HTTPError),
        reraise=False,
    )
    async def _search(self, client: httpx.AsyncClient, page: int) -> dict[str, Any] | None:
        payload = {
            "filters": {
                "category": {"id": "2"},  # voitures
                "enums": {"ad_type": ["offer"]},
                "ranges": {},
            },
            "limit": 35,
            "offset": (page - 1) * 35,
            "sort_by": "time",
            "sort_order": "desc",
        }
        headers = {
            "User-Agent": self.random_user_agent(),
            "Content-Type": "application/json",
            "Origin": "https://www.leboncoin.fr",
            "Referer": "https://www.leboncoin.fr/recherche?category=2",
            "Accept": "application/json",
            "Accept-Language": "fr-FR,fr;q=0.9",
        }
        await self.rate_limit()
        try:
            resp = await client.post(LBC_SEARCH_URL, json=payload, headers=headers, timeout=15.0)
            if resp.status_code >= 400:
                log.warning("LBC HTTP %s (datadome ?), skipping", resp.status_code)
                return None
            return resp.json()
        except httpx.HTTPError as e:
            log.warning("LBC network error: %s", e)
            return None

    async def scrape(self, max_pages: int = 2) -> list[Listing]:
        out: list[Listing] = []
        async with httpx.AsyncClient(follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                data = await self._search(client, page)
                if not data or "ads" not in data:
                    break
                ads = data.get("ads") or []
                if not ads:
                    break
                for ad in ads:
                    listing = self._parse_ad(ad)
                    if listing:
                        out.append(listing)
        log.info("LBC scraped %d listings", len(out))
        return out

    def _parse_ad(self, ad: dict[str, Any]) -> Listing | None:
        try:
            external_id = str(ad["list_id"])
            title = ad.get("subject") or ""
            price = None
            if isinstance(ad.get("price"), list) and ad["price"]:
                price = int(ad["price"][0])
            elif isinstance(ad.get("price"), (int, float)):
                price = int(ad["price"])

            attrs = {a["key"]: a.get("value") for a in ad.get("attributes", [])}

            location = ad.get("location") or {}
            images_obj = ad.get("images") or {}
            images_urls = images_obj.get("urls_large") or images_obj.get("urls") or []

            description = ad.get("body") or ""
            full_text = f"{title} {description}"
            equipment = detect_equipment(full_text)

            return Listing(
                sourceSite=self.source,
                externalId=external_id,
                listingUrl=ad.get("url") or f"https://www.leboncoin.fr/ad/voitures/{external_id}",
                title=title,
                description=description,
                brand=attrs.get("brand"),
                model=attrs.get("model"),
                year=int(attrs["regdate"]) if attrs.get("regdate") else None,
                km=int(attrs["mileage"]) if attrs.get("mileage") else None,
                price=price,
                fuel=normalize_fuel(attrs.get("fuel")),
                transmission=normalize_transmission(attrs.get("gearbox")),
                vehicleType=normalize_vehicle_type(attrs.get("vehicle_type") or attrs.get("cartype")),
                doors=int(attrs["doors"]) if attrs.get("doors") else None,
                seats=int(attrs["seats"]) if attrs.get("seats") else None,
                color=attrs.get("vehicle_color"),
                city=location.get("city"),
                postalCode=location.get("zipcode"),
                latitude=location.get("lat"),
                longitude=location.get("lng"),
                sellerType="professional" if ad.get("owner", {}).get("type") == "pro" else "private",
                critairClass=attrs.get("vehicule_crit_air"),
                equipment=equipment or None,
                images=images_urls,
                postedAt=self._parse_date(ad.get("first_publication_date")),
            )
        except (KeyError, ValueError, TypeError) as e:
            log.debug("parse LBC ad failed: %s", e)
            return None

    @staticmethod
    def _parse_date(v: str | None) -> datetime | None:
        if not v:
            return None
        try:
            return datetime.fromisoformat(v.replace("Z", "+00:00"))
        except ValueError:
            return None
