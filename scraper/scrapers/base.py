from __future__ import annotations

import asyncio
import logging
import random
from abc import ABC, abstractmethod

from fake_useragent import UserAgent

from models import Listing

log = logging.getLogger("scraper")
_ua = UserAgent()


class BaseScraper(ABC):
    source: str
    min_delay_seconds: float = 2.0

    def __init__(self) -> None:
        self._last_request_at = 0.0

    def random_user_agent(self) -> str:
        try:
            return _ua.random
        except Exception:
            return (
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/128.0.0.0 Safari/537.36"
            )

    async def rate_limit(self) -> None:
        loop = asyncio.get_event_loop()
        now = loop.time()
        wait = self.min_delay_seconds - (now - self._last_request_at)
        if wait > 0:
            await asyncio.sleep(wait + random.uniform(0.2, 0.8))
        self._last_request_at = loop.time()

    @abstractmethod
    async def scrape(self, max_pages: int = 3) -> list[Listing]: ...
