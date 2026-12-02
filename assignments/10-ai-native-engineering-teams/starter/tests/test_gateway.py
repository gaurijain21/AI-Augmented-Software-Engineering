from unittest.mock import patch

import pytest

import gateway_app


def test_routes_easy_and_hard_to_different_models():
    with patch.object(gateway_app, "call_model") as call:
        call.return_value = gateway_app.CallResult("ok", "model", False, 0.01, 0.0, 1, 1)
        gateway_app.route("easy", "prompt")
        gateway_app.route("hard", "prompt")
    assert [c.args[0] for c in call.call_args_list] == [
        gateway_app.EASY_MODEL,
        gateway_app.HARD_MODEL,
    ]


def test_fallback_runs_once_after_primary_exception():
    with patch.object(gateway_app, "_invoke", side_effect=[TimeoutError(), ("recovered", 0.0, 1, 1)]) as invoke:
        result = gateway_app.call_model("ollama/primary", "prompt")
    assert result.text == "recovered"
    assert result.model == gateway_app.FALLBACK_MODEL
    assert result.fallback_used is True
    assert invoke.call_count == 2


def test_no_recursive_fallback_when_primary_is_fallback():
    with patch.object(gateway_app, "_invoke", side_effect=TimeoutError()) as invoke:
        with pytest.raises(RuntimeError, match="no distinct fallback"):
            gateway_app.call_model(gateway_app.FALLBACK_MODEL, "prompt")
    assert invoke.call_count == 1


def test_local_cost_is_zero():
    assert gateway_app._response_cost({}, "ollama/llama3.2:1b") == 0.0


def test_unknown_task_is_rejected():
    with pytest.raises(ValueError, match="Unsupported task"):
        gateway_app.route_with_metrics("other", "prompt")

