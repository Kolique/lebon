from __future__ import annotations

import hashlib
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class Listing(BaseModel):
    sourceSite: str
    externalId: str
    listingUrl: str
    title: str
    description: Optional[str] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    version: Optional[str] = None
    year: Optional[int] = None
    km: Optional[int] = None
    price: Optional[int] = None
    fuel: Optional[str] = None
    transmission: Optional[str] = None
    hp: Optional[int] = None
    vehicleType: Optional[str] = None
    doors: Optional[int] = None
    seats: Optional[int] = None
    color: Optional[str] = None
    city: Optional[str] = None
    postalCode: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    sellerType: Optional[str] = None
    firstOwner: Optional[bool] = None
    serviceHistory: Optional[bool] = None
    critairClass: Optional[str] = None
    equipment: Optional[list[str]] = None
    images: Optional[list[str]] = None
    postedAt: Optional[datetime] = None
    fingerprint: Optional[str] = None

    def compute_fingerprint(self) -> str:
        key = f"{self.brand or ''}|{self.model or ''}|{self.year or ''}|{(self.km or 0) // 5000}|{(self.price or 0) // 500}|{self.postalCode or ''}"
        return hashlib.md5(key.lower().encode()).hexdigest()

    def with_fingerprint(self) -> "Listing":
        if not self.fingerprint:
            self.fingerprint = self.compute_fingerprint()
        return self
