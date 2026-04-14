"""AutoScout24 scraper — stub.

TODO: implémenter via l'API GraphQL interne ou parsing HTML
(https://www.autoscout24.fr/lst).
"""
from __future__ import annotations

import logging

from models import Listing

from .base import BaseScraper

log = logging.getLogger("scraper.autoscout24")


class AutoScout24Scraper(BaseScraper):
    source = "autoscout24"

    async def scrape(self, max_pages: int = 2) -> list[Listing]:
        log.info("AutoScout24Scraper not yet implemented — returning empty")
        return []
