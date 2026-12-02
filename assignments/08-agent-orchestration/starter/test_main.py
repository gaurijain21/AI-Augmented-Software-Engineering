from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_create_and_get_recipe():
    r = client.post(
        "/recipes",
        json={"title": "Pancakes", "ingredients": ["flour", "milk"], "tags": ["breakfast"]},
    )
    assert r.status_code == 200
    rid = r.json()["id"]
    r2 = client.get(f"/recipes/{rid}")
    assert r2.status_code == 200
    assert r2.json()["title"] == "Pancakes"
    assert r2.json()["tags"] == ["breakfast"]


def test_list_recipes():
    client.post("/recipes", json={"title": "Toast"})
    r = client.get("/recipes")
    assert r.status_code == 200
    assert any(rec["title"] == "Toast" for rec in r.json())


def test_list_recipes_can_filter_by_tag_case_insensitively():
    matching = client.post(
        "/recipes",
        json={"title": "Filter Breakfast", "tags": ["breakfast", "quick"]},
    )
    non_matching = client.post(
        "/recipes",
        json={"title": "Filter Dinner", "tags": ["dinner"]},
    )
    assert matching.status_code == 200
    assert non_matching.status_code == 200

    response = client.get("/recipes", params={"tag": " BREAKFAST "})

    assert response.status_code == 200
    titles = [recipe["title"] for recipe in response.json()]
    assert "Filter Breakfast" in titles
    assert "Filter Dinner" not in titles


def test_list_recipes_with_blank_tag_returns_no_matches():
    client.post("/recipes", json={"title": "Blank Tag Test", "tags": ["breakfast"]})

    response = client.get("/recipes", params={"tag": "   "})

    assert response.status_code == 200
    assert response.json() == []


def test_unknown_recipe_404():
    r = client.get("/recipes/99999")
    assert r.status_code == 404

