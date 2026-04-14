"""Mapping des valeurs brutes des sources vers le schéma commun."""
from __future__ import annotations

import re

FUEL_MAP = {
    "essence": "petrol", "petrol": "petrol", "gasoline": "petrol",
    "diesel": "diesel", "gasoil": "diesel", "gazole": "diesel",
    "hybride": "hybrid", "hybrid": "hybrid",
    "electrique": "electric", "électrique": "electric", "electric": "electric",
    "gpl": "gpl", "lpg": "gpl",
}

TRANSMISSION_MAP = {
    "manuelle": "manual", "manual": "manual", "mécanique": "manual",
    "automatique": "automatic", "automatic": "automatic", "auto": "automatic",
}

VEHICLE_TYPE_MAP = {
    "suv": "suv", "4x4": "suv", "crossover": "suv",
    "berline": "sedan", "sedan": "sedan",
    "citadine": "hatchback", "hatchback": "hatchback", "compacte": "hatchback",
    "break": "break", "estate": "break", "station wagon": "break",
    "coupe": "coupe", "coupé": "coupe",
    "cabriolet": "cabriolet", "convertible": "cabriolet", "cabrio": "cabriolet",
    "monospace": "minivan", "minivan": "minivan",
}

EQUIPMENT_KEYWORDS = {
    "rear_camera": ["caméra de recul", "camera de recul", "rear camera"],
    "gps": ["gps", "navigation"],
    "cruise_control": ["régulateur", "cruise control", "limiteur"],
    "heated_seats": ["sièges chauffants", "heated seats"],
    "panoramic_roof": ["toit panoramique", "toit pano", "panoramic"],
    "apple_carplay": ["apple carplay", "carplay"],
    "android_auto": ["android auto"],
    "parking_sensors": ["radars de recul", "capteurs de stationnement", "parking sensors"],
    "bluetooth": ["bluetooth"],
    "alloy_wheels": ["jantes alu", "alloy"],
    "leather_seats": ["sièges cuir", "cuir", "leather"],
    "air_conditioning": ["climatisation", "clim", "air conditioning"],
}


def normalize_fuel(v: str | None) -> str | None:
    if not v:
        return None
    key = v.strip().lower()
    return FUEL_MAP.get(key, None)


def normalize_transmission(v: str | None) -> str | None:
    if not v:
        return None
    key = v.strip().lower()
    return TRANSMISSION_MAP.get(key, None)


def normalize_vehicle_type(v: str | None) -> str | None:
    if not v:
        return None
    key = v.strip().lower()
    return VEHICLE_TYPE_MAP.get(key, None)


def detect_equipment(text: str) -> list[str]:
    found: list[str] = []
    lower = text.lower()
    for code, kws in EQUIPMENT_KEYWORDS.items():
        if any(kw in lower for kw in kws):
            found.append(code)
    return found


_KM_RE = re.compile(r"(\d[\d\s\.]*)\s*km", re.I)
_PRICE_RE = re.compile(r"(\d[\d\s\.]*)\s*€")
_YEAR_RE = re.compile(r"\b(19[89]\d|20[0-4]\d)\b")
_HP_RE = re.compile(r"(\d{2,3})\s*(ch|cv|hp)", re.I)


def parse_int(val: str | None) -> int | None:
    if not val:
        return None
    digits = re.sub(r"[^\d]", "", val)
    return int(digits) if digits else None


def extract_km(text: str) -> int | None:
    m = _KM_RE.search(text)
    return parse_int(m.group(1)) if m else None


def extract_price(text: str) -> int | None:
    m = _PRICE_RE.search(text)
    return parse_int(m.group(1)) if m else None


def extract_year(text: str) -> int | None:
    m = _YEAR_RE.search(text)
    return int(m.group(1)) if m else None


def extract_hp(text: str) -> int | None:
    m = _HP_RE.search(text)
    return int(m.group(1)) if m else None
