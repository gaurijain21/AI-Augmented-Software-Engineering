"""Helpers for scaling recipe ingredients."""

import re
import math


_QUANTITY = re.compile(r"(\d+(?:\.\d+)?)\s+(.+)")


def scale_ingredients(ingredients: list[str], factor: float) -> list[str]:
    """Scale leading numeric quantities, leaving free-form ingredients unchanged."""
    if not math.isfinite(factor) or factor <= 0:
        raise ValueError("factor must be a finite positive number")

    scaled = []
    for ingredient in ingredients:
        match = _QUANTITY.fullmatch(ingredient)
        if match is None:
            scaled.append(ingredient)
            continue

        quantity = float(match.group(1)) * factor
        if not math.isfinite(quantity):
            raise ValueError("scaled quantity is out of range")
        scaled.append(f"{quantity:g} {match.group(2)}")
    return scaled

