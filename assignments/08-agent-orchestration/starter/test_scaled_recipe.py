import pytest

from features.scaled_recipe import scale_ingredients


def test_scales_integer_and_decimal_quantities():
    assert scale_ingredients(["200 g flour", "1.5 cups milk"], 2) == [
        "400 g flour",
        "3 cups milk",
    ]


def test_leaves_unquantified_ingredients_unchanged():
    assert scale_ingredients(["salt to taste", "pepper"], 3) == [
        "salt to taste",
        "pepper",
    ]


@pytest.mark.parametrize("factor", [0, -1, float("nan"), float("inf"), -float("inf")])
def test_rejects_non_positive_or_non_finite_factor(factor):
    with pytest.raises(ValueError, match="finite positive"):
        scale_ingredients(["200 g flour"], factor)


def test_malformed_text_with_trailing_newline_is_not_truncated():
    ingredient = "200 g flour\nunexpected text"
    assert scale_ingredients([ingredient], 2) == [ingredient]


def test_rejects_scaled_quantity_overflow():
    with pytest.raises(ValueError, match="scaled quantity is out of range"):
        scale_ingredients(["200 g flour"], 1e308)

