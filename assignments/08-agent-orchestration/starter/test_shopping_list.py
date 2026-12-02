import json
import sqlite3

from features.shopping_list import get_shopping_list


def create_database(path, recipes):
    with sqlite3.connect(path) as connection:
        connection.execute(
            "CREATE TABLE recipes (id INTEGER PRIMARY KEY, ingredients TEXT NOT NULL)"
        )
        connection.executemany(
            "INSERT INTO recipes (id, ingredients) VALUES (?, ?)",
            [(recipe_id, json.dumps(ingredients)) for recipe_id, ingredients in recipes],
        )


def test_merges_ingredients_and_deduplicates_without_reordering(tmp_path):
    database = tmp_path / "recipes.db"
    create_database(
        database,
        [
            (1, ["200 g flour", "1 egg", "salt"]),
            (2, ["200 G FLOUR", " 1 EGG ", "milk"]),
        ],
    )

    assert get_shopping_list(database, [1, 2]) == [
        "200 g flour",
        "1 egg",
        "salt",
        "milk",
    ]


def test_uses_requested_recipe_order_and_skips_missing_ids(tmp_path):
    database = tmp_path / "recipes.db"
    create_database(database, [(1, ["flour"]), (2, ["sugar"])])

    assert get_shopping_list(database, [2, 999, 1]) == ["sugar", "flour"]


def test_empty_recipe_ids_return_an_empty_list(tmp_path):
    database = tmp_path / "recipes.db"
    create_database(database, [(1, ["flour"])])

    assert get_shopping_list(database, []) == []


def test_duplicate_recipe_ids_and_blank_ingredients_are_ignored(tmp_path):
    database = tmp_path / "recipes.db"
    create_database(database, [(1, [" rice ", "", "Rice", "beans"])])

    assert get_shopping_list(database, [1, 1]) == ["rice", "beans"]

