"""Recipe Box - agent orchestration assignment.

A tiny FastAPI service for recipes and tags, with a static frontend. Use it as the
playground for concurrent multi-agent work and a generator-critic loop.

Run:
    pip install -r requirements.txt
    uvicorn main:app --reload
    # open http://localhost:8000/
Test:
    pytest
"""
import json
import math
import sqlite3
from contextlib import closing
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel

from features.shopping_list import get_shopping_list
from features.scaled_recipe import scale_ingredients

BASE = Path(__file__).parent
DB_PATH = BASE / "recipes.db"

app = FastAPI(title="Recipe Box")


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with closing(get_db()) as conn:
        conn.execute(
            """CREATE TABLE IF NOT EXISTS recipes (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                title       TEXT NOT NULL,
                ingredients TEXT NOT NULL,  -- JSON list of strings
                tags        TEXT NOT NULL   -- JSON list of strings
            )"""
        )
        conn.commit()


init_db()


class RecipeIn(BaseModel):
    title: str
    ingredients: list[str] = []
    tags: list[str] = []


def _row_to_recipe(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "ingredients": json.loads(row["ingredients"]),
        "tags": json.loads(row["tags"]),
    }


@app.get("/")
def index():
    return FileResponse(BASE / "static" / "index.html")


@app.post("/recipes")
def create_recipe(recipe: RecipeIn):
    with closing(get_db()) as conn:
        cur = conn.execute(
            "INSERT INTO recipes (title, ingredients, tags) VALUES (?, ?, ?)",
            (recipe.title, json.dumps(recipe.ingredients), json.dumps(recipe.tags)),
        )
        conn.commit()
        rid = cur.lastrowid
    return {"id": rid, **recipe.model_dump()}


@app.get("/recipes")
def list_recipes(tag: str | None = None):
    with closing(get_db()) as conn:
        rows = conn.execute("SELECT * FROM recipes ORDER BY id").fetchall()
    recipes = [_row_to_recipe(r) for r in rows]
    if tag is None:
        return recipes

    requested_tag = tag.strip().casefold()
    if not requested_tag:
        return []
    return [
        recipe
        for recipe in recipes
        if any(
            isinstance(recipe_tag, str) and recipe_tag.casefold() == requested_tag
            for recipe_tag in recipe["tags"]
        )
    ]


@app.get("/shopping-list")
def shopping_list(ids: str = Query(..., description="Comma-separated recipe IDs")):
    parts = [part.strip() for part in ids.split(",")]
    if not parts or any(not part for part in parts):
        raise HTTPException(status_code=422, detail="ids must be comma-separated positive integers")
    try:
        recipe_ids = [int(part) for part in parts]
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="ids must be comma-separated positive integers") from exc
    if any(recipe_id <= 0 for recipe_id in recipe_ids):
        raise HTTPException(status_code=422, detail="ids must be positive integers")
    return {"ingredients": get_shopping_list(DB_PATH, recipe_ids)}


@app.get("/recipes/{recipe_id}/scaled")
def get_scaled_recipe(recipe_id: int, factor: float):
    if not math.isfinite(factor) or factor <= 0:
        raise HTTPException(status_code=422, detail="factor must be a finite positive number")

    with closing(get_db()) as conn:
        row = conn.execute("SELECT * FROM recipes WHERE id = ?", (recipe_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="unknown recipe")

    recipe = _row_to_recipe(row)
    try:
        recipe["ingredients"] = scale_ingredients(recipe["ingredients"], factor)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    recipe["factor"] = factor
    return recipe


@app.get("/recipes/{recipe_id}")
def get_recipe(recipe_id: int):
    with closing(get_db()) as conn:
        row = conn.execute("SELECT * FROM recipes WHERE id = ?", (recipe_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="unknown recipe")
    return _row_to_recipe(row)

