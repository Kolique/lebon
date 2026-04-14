"""Basic tests on scraper data shapes and normalizer."""
from __future__ import annotations

from normalizer import (
    detect_equipment, extract_km, extract_price, extract_year,
    normalize_fuel, normalize_transmission, normalize_vehicle_type,
)
from seed import build_seed_listings
from deduper import dedupe_batch


def test_normalize_fuel() -> None:
    assert normalize_fuel("Essence") == "petrol"
    assert normalize_fuel("diesel") == "diesel"
    assert normalize_fuel("ÉLECTRIQUE".lower()) == "electric"
    assert normalize_fuel(None) is None


def test_normalize_transmission() -> None:
    assert normalize_transmission("Automatique") == "automatic"
    assert normalize_transmission("manuelle") == "manual"


def test_normalize_vehicle_type() -> None:
    assert normalize_vehicle_type("SUV") == "suv"
    assert normalize_vehicle_type("berline") == "sedan"


def test_detect_equipment() -> None:
    eq = detect_equipment("Avec GPS, Apple CarPlay, caméra de recul et jantes alu")
    assert "gps" in eq and "apple_carplay" in eq and "rear_camera" in eq and "alloy_wheels" in eq


def test_extract_helpers() -> None:
    assert extract_km("120 000 km au compteur") == 120000
    assert extract_price("15 900 € à débattre") == 15900
    assert extract_year("Renault Clio 2020") == 2020


def test_seed_listings_valid() -> None:
    items = build_seed_listings(20)
    assert len(items) == 20
    for it in items:
        assert it.price and it.price > 0
        assert it.year and it.year >= 2000
        assert it.brand and it.model
        assert it.images and len(it.images) >= 3


def test_dedupe_keeps_cheaper() -> None:
    items = build_seed_listings(10)
    # force same fingerprint between first two
    items[0].fingerprint = "same"
    items[1].fingerprint = "same"
    items[0].price = 20000
    items[1].price = 18000
    out = dedupe_batch(items)
    ids = [it.externalId for it in out]
    assert items[1].externalId in ids
    assert items[0].externalId not in ids
