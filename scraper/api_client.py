import logging
from typing import Iterable

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential

from config import settings
from models import Listing

log = logging.getLogger("api_client")


class ApiClient:
    def __init__(self) -> None:
        self.base = settings.api_base_url.rstrip("/")
        self.key = settings.internal_api_key

    @retry(stop=stop_after_attempt(4), wait=wait_exponential(multiplier=1, min=2, max=16), reraise=True)
    async def ingest(self, items: Iterable[Listing]) -> dict[str, int]:
        payload = {"items": [i.with_fingerprint().model_dump(mode="json") for i in items]}
        if not payload["items"]:
            return {"inserted": 0, "updated": 0}
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                f"{self.base}/api/ingest/listings",
                json=payload,
                headers={"X-Internal-Key": self.key},
            )
            resp.raise_for_status()
            return resp.json()
