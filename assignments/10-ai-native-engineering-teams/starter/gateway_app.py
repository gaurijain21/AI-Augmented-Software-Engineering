"""Task-aware LiteLLM gateway for Week 10.

All model traffic goes through ``call_model``. Defaults use two local Ollama models;
set EASY_MODEL, HARD_MODEL, and FALLBACK_MODEL in the environment to change routing.
Local Ollama inference has no per-request provider charge.
"""

from __future__ import annotations

import os
import time
from dataclasses import dataclass
from typing import Any

import litellm


EASY_MODEL = os.getenv("EASY_MODEL", "ollama/llama3.2:1b")
HARD_MODEL = os.getenv("HARD_MODEL", "ollama/llama3.1:8b")
FALLBACK_MODEL = os.getenv("FALLBACK_MODEL", "ollama/qwen2.5:0.5b")
MODEL_TIMEOUT_SECONDS = float(os.getenv("MODEL_TIMEOUT_SECONDS", "90"))


@dataclass(frozen=True)
class CallResult:
    text: str
    model: str
    fallback_used: bool
    latency_seconds: float
    cost_usd: float
    input_tokens: int
    output_tokens: int


def _is_local_model(model: str) -> bool:
    return model.startswith("ollama/") or model.startswith("ollama_chat/")


def _response_cost(response: Any, model: str) -> float:
    """Return measured LiteLLM cost, explicitly treating local Ollama as $0."""
    if _is_local_model(model):
        return 0.0
    cost = litellm.completion_cost(completion_response=response, model=model)
    if cost is None:
        raise ValueError(f"LiteLLM has no price for {model!r}; refusing to invent a cost")
    return float(cost)


def _invoke(model: str, prompt: str, max_tokens: int) -> tuple[str, float, int, int]:
    started = time.perf_counter()
    response = litellm.completion(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        timeout=MODEL_TIMEOUT_SECONDS,
        num_retries=0,
        max_tokens=max_tokens,
        temperature=0,
    )
    latency = time.perf_counter() - started
    text = response["choices"][0]["message"]["content"]
    if not isinstance(text, str) or not text.strip():
        raise RuntimeError(f"{model} returned an empty response")
    usage = response.get("usage") or {}
    input_tokens = int(usage.get("prompt_tokens") or usage.get("input_tokens") or 0)
    output_tokens = int(usage.get("completion_tokens") or usage.get("output_tokens") or 0)
    if not input_tokens:
        input_tokens = int(litellm.token_counter(model="gpt-4o-mini", messages=[{"role": "user", "content": prompt}]))
    if not output_tokens:
        output_tokens = int(litellm.token_counter(model="gpt-4o-mini", text=text.strip()))
    return text.strip(), _response_cost(response, model), input_tokens, output_tokens


def call_model(model: str, prompt: str, max_tokens: int = 128) -> CallResult:
    """Call a primary model once, then use the fallback once on error/timeout.

    The primary and fallback are compared before retrying, so a bad configuration
    cannot recursively fall back to itself.
    """
    started = time.perf_counter()
    try:
        text, cost, input_tokens, output_tokens = _invoke(model, prompt, max_tokens)
        return CallResult(text, model, False, time.perf_counter() - started, cost, input_tokens, output_tokens)
    except Exception as primary_error:  # provider and timeout errors are both eligible
        if not FALLBACK_MODEL or FALLBACK_MODEL == model:
            raise RuntimeError(
                f"Primary model {model!r} failed and no distinct fallback is configured"
            ) from primary_error
        try:
            text, cost, input_tokens, output_tokens = _invoke(FALLBACK_MODEL, prompt, max_tokens)
            return CallResult(
                text, FALLBACK_MODEL, True, time.perf_counter() - started, cost,
                input_tokens, output_tokens,
            )
        except Exception as fallback_error:
            raise RuntimeError(
                f"Primary {model!r} and fallback {FALLBACK_MODEL!r} both failed"
            ) from fallback_error


def route_with_metrics(task: str, prompt: str) -> CallResult:
    """Route supported tasks to the configured primary model and capture metrics."""
    routes = {"easy": EASY_MODEL, "hard": HARD_MODEL}
    try:
        primary = routes[task]
    except KeyError as exc:
        raise ValueError(f"Unsupported task {task!r}; expected one of {tuple(routes)}") from exc
    result = call_model(primary, prompt, max_tokens=8 if task == "easy" else 96)
    print(
        f"[{task}] primary={primary} effective={result.model} "
        f"fallback={result.fallback_used} latency={result.latency_seconds:.3f}s "
        f"cost=${result.cost_usd:.8f}"
    )
    return result


def route(task: str, prompt: str) -> str:
    """Return only the model text, preserving the starter's simple API."""
    return route_with_metrics(task, prompt).text


def classify_sentiment(review: str) -> str:
    prompt = (
        "Classify the sentiment of the review. Reply with exactly one word: "
        "positive, negative, or neutral. Do not add punctuation.\n\n"
        f"Review: {review}"
    )
    return route("easy", prompt)


def explain_bug(code: str) -> str:
    prompt = (
        "In at most two sentences, explain the bug, its triggering edge case, and a "
        "concrete fix. Do not include a code block.\n\n"
        f"Code:\n{code}"
    )
    return route("hard", prompt)


if __name__ == "__main__":
    print(classify_sentiment("This product totally changed my morning routine!"))
    print(explain_bug("def avg(xs): return sum(xs) / len(xs)  # crashes on []"))

