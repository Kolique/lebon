"""Generate ~40 realistic fake listings to populate the DB on startup."""
from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone
from typing import Any

from models import Listing

# Unsplash collection of car photos (direct URLs, CC0).
CAR_IMAGES = [
    "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200",
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200",
    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200",
    "https://images.unsplash.com/photo-1542362567-b07e54358753?w=1200",
    "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=1200",
    "https://images.unsplash.com/photo-1553440569-bcc63803a83d?w=1200",
    "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1200",
    "https://images.unsplash.com/photo-1542282088-fe8426682b8f?w=1200",
    "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=1200",
    "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=1200",
    "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=1200",
    "https://images.unsplash.com/photo-1532581140115-3e355d1ed1de?w=1200",
    "https://images.unsplash.com/photo-1469285994282-454ceb49e63c?w=1200",
    "https://images.unsplash.com/photo-1570611178717-6df4b1f7d3e6?w=1200",
    "https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?w=1200",
    "https://images.unsplash.com/photo-1563720223185-11003d516935?w=1200",
]

FUELS = ["diesel", "petrol", "hybrid", "electric"]
TRANSMISSIONS = ["manual", "automatic"]
VEHICLE_TYPES = ["suv", "sedan", "hatchback", "break", "coupe"]
COLORS = ["noir", "blanc", "gris", "bleu", "rouge"]
EQUIPMENT_POOL = [
    "gps", "rear_camera", "cruise_control", "heated_seats", "panoramic_roof",
    "apple_carplay", "android_auto", "parking_sensors", "bluetooth",
    "alloy_wheels", "leather_seats", "air_conditioning",
]

CITIES = [
    ("Paris", "75015"), ("Lyon", "69003"), ("Marseille", "13001"),
    ("Toulouse", "31000"), ("Bordeaux", "33000"), ("Nantes", "44000"),
    ("Lille", "59000"), ("Strasbourg", "67000"), ("Rennes", "35000"),
    ("Nice", "06000"), ("Montpellier", "34000"), ("Grenoble", "38000"),
]

MODELS: list[dict[str, Any]] = [
    {"brand": "Renault", "model": "Clio", "type": "hatchback", "base_price": 14000, "fuel_mix": ["petrol", "diesel", "hybrid"]},
    {"brand": "Peugeot", "model": "208", "type": "hatchback", "base_price": 15500, "fuel_mix": ["petrol", "electric"]},
    {"brand": "Peugeot", "model": "3008", "type": "suv", "base_price": 26000, "fuel_mix": ["diesel", "hybrid"]},
    {"brand": "Citroen", "model": "C3", "type": "hatchback", "base_price": 12500, "fuel_mix": ["petrol", "diesel"]},
    {"brand": "Volkswagen", "model": "Golf", "type": "hatchback", "base_price": 18500, "fuel_mix": ["diesel", "petrol"]},
    {"brand": "Volkswagen", "model": "Tiguan", "type": "suv", "base_price": 28000, "fuel_mix": ["diesel"]},
    {"brand": "BMW", "model": "Série 3", "type": "sedan", "base_price": 32000, "fuel_mix": ["diesel", "petrol"]},
    {"brand": "BMW", "model": "X1", "type": "suv", "base_price": 29500, "fuel_mix": ["diesel", "hybrid"]},
    {"brand": "Audi", "model": "A3", "type": "hatchback", "base_price": 24000, "fuel_mix": ["diesel", "petrol"]},
    {"brand": "Audi", "model": "Q5", "type": "suv", "base_price": 38000, "fuel_mix": ["diesel", "hybrid"]},
    {"brand": "Mercedes", "model": "Classe A", "type": "hatchback", "base_price": 27000, "fuel_mix": ["diesel", "petrol"]},
    {"brand": "Toyota", "model": "Yaris", "type": "hatchback", "base_price": 16500, "fuel_mix": ["hybrid", "petrol"]},
    {"brand": "Toyota", "model": "Corolla", "type": "sedan", "base_price": 21000, "fuel_mix": ["hybrid"]},
    {"brand": "Tesla", "model": "Model 3", "type": "sedan", "base_price": 36000, "fuel_mix": ["electric"]},
    {"brand": "Dacia", "model": "Sandero", "type": "hatchback", "base_price": 10500, "fuel_mix": ["petrol", "gpl"]},
    {"brand": "Dacia", "model": "Duster", "type": "suv", "base_price": 16000, "fuel_mix": ["petrol", "diesel"]},
    {"brand": "Ford", "model": "Focus", "type": "hatchback", "base_price": 17500, "fuel_mix": ["petrol", "diesel"]},
    {"brand": "Fiat", "model": "500", "type": "hatchback", "base_price": 11500, "fuel_mix": ["petrol", "electric"]},
]


def _realistic_year(base_age_years: int = 5) -> int:
    return random.randint(datetime.now().year - 9, datetime.now().year - 1)


def _km_for_year(year: int) -> int:
    age = max(1, datetime.now().year - year)
    return int(random.uniform(0.6, 1.4) * age * 15000)


def _price_variation(base: float, year: int, quality: str) -> int:
    age = max(1, datetime.now().year - year)
    depreciation = 0.88 ** age
    price = base * depreciation
    if quality == "excellent":
        price *= random.uniform(0.72, 0.82)  # 20–28% below market
    elif quality == "good":
        price *= random.uniform(0.88, 0.96)
    elif quality == "fair":
        price *= random.uniform(1.00, 1.05)
    else:  # overpriced
        price *= random.uniform(1.12, 1.25)
    return int(round(price / 100) * 100)


def build_seed_listings(count: int = 40) -> list[Listing]:
    listings: list[Listing] = []
    qualities = (["excellent"] * 6 + ["good"] * 14 + ["fair"] * 14 + ["overpriced"] * 6)
    random.shuffle(qualities)

    for i in range(count):
        spec = random.choice(MODELS)
        quality = qualities[i % len(qualities)]
        year = _realistic_year()
        km = _km_for_year(year)
        price = _price_variation(spec["base_price"], year, quality)
        fuel = random.choice(spec["fuel_mix"])
        transmission = random.choices(TRANSMISSIONS, weights=[0.55, 0.45])[0]
        city, postal = random.choice(CITIES)
        equipment_count = {"excellent": 10, "good": 7, "fair": 4, "overpriced": 2}[quality]
        equipment = random.sample(EQUIPMENT_POOL, k=min(equipment_count, len(EQUIPMENT_POOL)))
        images = random.sample(CAR_IMAGES, k=random.randint(3, 6))
        hp = random.choice([90, 100, 110, 130, 150, 180, 200])
        seller = "private" if quality in ("excellent", "good") and random.random() > 0.3 else "professional"
        posted = datetime.now(timezone.utc) - timedelta(minutes=random.randint(5, 60 * 72))
        description_parts = [
            f"{spec['brand']} {spec['model']} {year} en très bon état.",
            f"Entretien régulier, {km} km, carburant {fuel}.",
            f"Équipements : {', '.join(equipment)}.",
        ]

        listings.append(Listing(
            sourceSite="seed",
            externalId=f"seed-{i:04d}",
            listingUrl=f"https://seed.autodeals.local/annonce/{i}",
            title=f"{spec['brand']} {spec['model']} {hp}ch {year}",
            description=" ".join(description_parts),
            brand=spec["brand"],
            model=spec["model"],
            version=None,
            year=year,
            km=km,
            price=price,
            fuel=fuel,
            transmission=transmission,
            hp=hp,
            vehicleType=spec["type"],
            doors=random.choice([3, 5]),
            seats=5,
            color=random.choice(COLORS),
            city=city,
            postalCode=postal,
            sellerType=seller,
            firstOwner=random.random() > 0.5,
            serviceHistory=random.random() > 0.3,
            critairClass=random.choice(["1", "2", "E"]),
            equipment=equipment,
            images=images,
            postedAt=posted,
        ))
    return listings
