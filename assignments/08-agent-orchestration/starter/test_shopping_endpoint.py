from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_shopping_list_merges_requested_recipes_and_deduplicates():
    first = client.post(
        "/recipes",
        json={
            "title": "Flour recipe",
            "ingredients": ["200 g Flour", "1 cup milk", "Salt"],
            "tags": [],
        },
    ).json()
    second = client.post(
        "/recipes",
        json={
            "title": "Egg recipe",
            "ingredients": ["200 G flour", "2 eggs"],
            "tags": [],
        },
    ).json()

    response = client.get(f"/shopping-list?ids={second['id']},{first['id']}")

    assert response.status_code == 200
    assert response.json()["ingredients"] == [
        "200 G flour",
        "2 eggs",
        "1 cup milk",
        "Salt",
    ]


def test_shopping_list_rejects_invalid_ids():
    assert client.get("/shopping-list?ids=abc,2").status_code == 422
    assert client.get("/shopping-list?ids=1,,2").status_code == 422


def test_shopping_list_ignores_unknown_recipe_ids():
    response = client.get("/shopping-list?ids=999999")

    assert response.status_code == 200
    assert response.json() == {"ingredients": []}

