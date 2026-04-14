"""Cross-source dedup helper.

L'API fait déjà l'upsert par (source, external_id). Ici on déduplique au sein
d'un même batch pour éviter d'envoyer plusieurs fois la même annonce quand
plusieurs scrapers remontent la même voiture.
"""
from __future__ import annotations

from models import Listing


def dedupe_batch(items: list[Listing]) -> list[Listing]:
    seen: dict[tuple[str, str], Listing] = {}
    by_fp: dict[str, Listing] = {}
    out: list[Listing] = []
    for item in items:
        item.with_fingerprint()
        key = (item.sourceSite, item.externalId)
        if key in seen:
            continue
        seen[key] = item

        fp = item.fingerprint or ""
        if fp in by_fp:
            # Keep the cheapest one if both have price
            existing = by_fp[fp]
            if (item.price or 10**9) < (existing.price or 10**9):
                out.remove(existing)
                by_fp[fp] = item
                out.append(item)
            continue
        by_fp[fp] = item
        out.append(item)
    return out
