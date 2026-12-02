"""Shopping-list query helpers for the Recipe Box SQLite store."""

from __future__ import annotations

import json
import sqlite3
from contextlib import closing
from pathlib import Path
from typing import Iterable


def get_shopping_list(database_path: str | Path, recipe_ids: Iterable[int]) -> list[str]:
    """Merge ingredients for the requested recipes, preserving first-seen order.

    Duplicate recipe IDs are ignored. Ingredient de-duplication trims whitespace
    and compares case-insensitively while preserving the first spelling.
    Unknown recipe IDs are skipped, which lets callers request a mixed set of
    existing and stale IDs without losing the valid recipes.
    """
    requested_ids = list(dict.fromkeys(int(recipe_id) for recipe_id in recipe_ids))
    if not requested_ids:
        return []

    placeholders = ", ".join("?" for _ in requested_ids)
    with closing(sqlite3.connect(str(database_path))) as connection:
        rows = connection.execute(
            f"SELECT id, ingredients FROM recipes WHERE id IN ({placeholders})",
            requested_ids,
        ).fetchall()

    by_id = {int(recipe_id): ingredient_json for recipe_id, ingredient_json in rows}
    result: list[str] = []
    seen: set[str] = set()

    for recipe_id in requested_ids:
        ingredient_json = by_id.get(recipe_id)
        if ingredient_json is None:
            continue
        ingredients = json.loads(ingredient_json)
        if not isinstance(ingredients, list):
            continue
        for ingredient in ingredients:
            if not isinstance(ingredient, str):
                continue
            cleaned = ingredient.strip()
            if not cleaned:
                continue
            normalized = cleaned.casefold()
            if normalized not in seen:
                seen.add(normalized)
                result.append(cleaned)

    return result

