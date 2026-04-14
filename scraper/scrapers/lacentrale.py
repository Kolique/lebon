"""LaCentrale scraper.

LaCentrale expose une API interne utilisée par son front (Next.js). On la
requête directement en JSON. Fallback Playwright si blocage.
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

log = logging.getLogger("scraper.lacentrale")

LC_API = "https://www.lacentrale.fr/listing"
LC_LISTING_API = "https://api-rest.lacentrale.fr/v1/listing"


class LaCentraleScraper(BaseScraper):
    source = "lacentrale"

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=2, min=2, max=20),
        retry=retry_if_exception_type(httpx.HTTPError),
        reraise=False,
    )
    async def _search(self, client: httpx.AsyncClient, page: int) -> dict[str, Any] | None:
        headers = {
            "User-Agent": self.random_user_agent(),
            "Accept": "application/json, text/plain, */*",
            "Accept-Language": "fr-FR,fr;q=0.9",
            "Referer": "https://www.lacentrale.fr/listing",
        }
        params = {
            "page": page,
            "sortBy": "dateFirstOnline_DESC",
        }
        await self.rate_limit()
        try:
            resp = await client.get(
                LC_LISTING_API, params=params, headers=headers, timeout=15.0,
            )
            if resp.status_code >= 400:
                log.warning("LC HTTP %s", resp.status_code)
                return None
            return resp.json()
        except httpx.HTTPError as e:
            log.warning("LC network error: %s", e)
            return None

    async def scrape(self, max_pages: int = 2) -> list[Listing]:
        out: list[Listing] = []
        async with httpx.AsyncClient(follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                data = await self._search(client, page)
                if not data:
                    break
                items = data.get("hits") or data.get("results") or data.get("items") or []
                if not items:
                    break
                for item in items:
                    listing = self._parse_item(item)
                    if listing:
                        out.append(listing)
        log.info("LC scraped %d listings", len(out))
        return out

    def _parse_item(self, item: dict[str, Any]) -> Listing | None:
        try:
            external_id = str(item.get("reference") or item.get("id") or item.get("classifiedId"))
            if not external_id or external_id == "None":
                return None
            price = item.get("customerPrice") or item.get("price")
            make = item.get("make") or item.get("brand")
            model = item.get("model")
            title = f"{make} {model}".strip() if make else (item.get("title") or "")
            description = item.get("description") or ""
            equipment = detect_equipment(f"{title} {description}")
            images = item.get("photos") or item.get("images") or []
            if isinstance(images, list) and images and isinstance(images[0], dict):
                images = [img.get("url") or img.get("src") for img in images if img]
            return Listing(
                sourceSite=self.source,
                externalId=external_id,
                listingUrl=f"https://www.lacentrale.fr/auto-occasion-annonce-{external_id}.html",
                title=title or "Annonce",
                description=description,
                brand=make,
                model=model,
                version=item.get("trimLevel") or item.get("version"),
                year=int(item["year"]) if item.get("year") else None,
                km=int(item["mileage"]) if item.get("mileage") else None,
                price=int(price) if price else None,
                fuel=normalize_fuel(item.get("energy") or item.get("fuel")),
                transmission=normalize_transmission(item.get("gearbox")),
                hp=int(item["din"]) if item.get("din") else None,
                vehicleType=normalize_vehicle_type(item.get("category")),
                doors=int(item["doors"]) if item.get("doors") else None,
                seats=int(item["seats"]) if item.get("seats") else None,
                color=item.get("color"),
                city=item.get("city"),
                postalCode=item.get("zipCode") or item.get("zipcode"),
                sellerType="professional" if item.get("customerFamilyCode") == "PRO" else "private",
                equipment=equipment or None,
                images=[u for u in images if u],
                postedAt=self._parse_date(item.get("dateFirstOnline") or item.get("firstOnlineDate")),
            )
        except (KeyError, ValueError, TypeError) as e:
            log.debug("parse LC item failed: %s", e)
            return None

    @staticmethod
    def _parse_date(v: str | None) -> datetime | None:
        if not v:
            return None
        try:
            return datetime.fromisoformat(str(v).replace("Z", "+00:00"))
        except ValueError:
            return None
