from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def _create_recipe(ingredients):
    response = client.post(
        "/recipes",
        json={"title": "Scaled recipe", "ingredients": ingredients, "tags": []},
    )
    assert response.status_code == 200
    return response.json()["id"]


def test_scaled_recipe_scales_quantities_and_preserves_unquantified_items():
    recipe_id = _create_recipe(["200 g flour", "1.5 cups milk", "salt to taste"])

    response = client.get(f"/recipes/{recipe_id}/scaled?factor=0.5")

    assert response.status_code == 200
    assert response.json()["ingredients"] == ["100 g flour", "0.75 cups milk", "salt to taste"]
    assert response.json()["factor"] == 0.5


def test_scaled_recipe_rejects_invalid_and_overflowing_factors():
    recipe_id = _create_recipe(["200 g flour"])

    assert client.get(f"/recipes/{recipe_id}/scaled?factor=0").status_code == 422
    assert client.get(f"/recipes/{recipe_id}/scaled?factor=nan").status_code == 422
    assert client.get(f"/recipes/{recipe_id}/scaled?factor=1e308").status_code == 422


def test_scaled_recipe_returns_404_for_unknown_id():
    assert client.get("/recipes/999999/scaled?factor=2").status_code == 404

