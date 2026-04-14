"""ParuVendu scraper — stub.

TODO: implémenter le parsing HTML avec httpx + selectolax sur
https://www.paruvendu.fr/a/voiture-occasion/
"""
from __future__ import annotations

import logging

from models import Listing

from .base import BaseScraper

log = logging.getLogger("scraper.paruvendu")


class ParuVenduScraper(BaseScraper):
    source = "paruvendu"

    async def scrape(self, max_pages: int = 2) -> list[Listing]:
        log.info("ParuVenduScraper not yet implemented — returning empty")
        return []
