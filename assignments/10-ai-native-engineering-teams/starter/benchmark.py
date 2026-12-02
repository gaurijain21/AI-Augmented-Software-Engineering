"""Run a reproducible 10-per-task benchmark and save individual observations to CSV."""

from __future__ import annotations

import argparse
import csv
import statistics
from pathlib import Path

from gateway_app import EASY_MODEL, FALLBACK_MODEL, HARD_MODEL, route_with_metrics


CASES = {
    "easy": [
        ("The delivery arrived early and the packaging was excellent.", "positive"),
        ("I love how simple this app is to use.", "positive"),
        ("The support team solved my problem quickly.", "positive"),
        ("The battery lasts all day, which is fantastic.", "positive"),
        ("This is the best purchase I have made this year.", "positive"),
        ("The item arrived broken and nobody replied to my email.", "negative"),
        ("The update made the app slower and harder to use.", "negative"),
        ("I regret buying this; it stopped working after one day.", "negative"),
        ("The instructions were confusing and the setup failed.", "negative"),
        ("The product is okay, but it is neither better nor worse than expected.", "neutral"),
    ],
    "hard": [
        ("def first(items):\n    return items[0]\n# Empty input raises IndexError", "empty list"),
        ("def average(values):\n    return sum(values) / len(values)\n# Empty input raises ZeroDivisionError", "empty list"),
        ("def find_user(users, user_id):\n    for user in users:\n        if user['id'] is user_id:\n            return user\n# Integer IDs may compare incorrectly", "identity comparison"),
        ("def remove_item(items, target):\n    for i, item in enumerate(items):\n        if item == target:\n            items.pop(i)\n# Adjacent duplicate values can be skipped", "mutating while iterating"),
        ("def read_config(path):\n    f = open(path)\n    return f.read()\n# File handle is never closed", "resource leak"),
        ("def percent(part, total):\n    return part / total * 100\n# total may be zero", "zero denominator"),
        ("def get_name(user):\n    return user['profile']['name']\n# profile or name may be missing", "missing nested key"),
        ("def is_admin(user):\n    return user.get('role') == 'admin'\n# role can be supplied by an untrusted client", "authorization trust boundary"),
        ("def total(prices):\n    result = 0\n    for price in prices:\n        result += price\n    return result\n# prices may contain strings", "type mismatch"),
        ("def cached_get(cache, key):\n    if key in cache:\n        return cache[key]\n    value = load(key)\n    cache[key] = value\n    return value\n# Two concurrent misses can both load and overwrite", "concurrency race"),
    ],
}


def _sentiment_ok(actual: str, expected: str) -> bool:
    return actual.strip().lower().strip(".! ") == expected


def _hard_bug_check(index: int, actual: str) -> bool:
    """Small, case-specific smoke rubric; outputs are also reviewed manually."""
    text = actual.lower()
    checks = {
        1: "empty" in text and ("indexerror" in text or "empty list" in text),
        2: "empty" in text and ("zero" in text or "division" in text),
        3: "identity" in text and ("equality" in text or "==" in text),
        4: ("adjacent" in text and ("skip" in text or "skipped" in text))
        or ("duplicate" in text and ("skip" in text or "skipped" in text)),
        5: "file handle" in text
        and ("closed" in text or "close" in text)
        and "does not exist" not in text,
        6: "zero" in text and ("division" in text or "zerodivisionerror" in text),
        7: "missing" in text and ("keyerror" in text or "key" in text),
        8: (
            "authorization" in text
            or "privilege" in text
            or "trust boundary" in text
            or "security vulnerability" in text
            or "unauthorized access" in text
        )
        and ("role" in text or "admin" in text),
        9: "string" in text and ("typeerror" in text or "non-numeric" in text),
        10: "concurr" in text and "cache" in text,
    }
    return checks[index]


def run(output: Path) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    for task, cases in CASES.items():
        for index, (payload, expected) in enumerate(cases, start=1):
            prompt = (
                "Classify the sentiment of the review. Reply with exactly one word: "
                "positive, negative, or neutral.\n\nReview: " + payload
                if task == "easy"
                else "In at most two sentences, explain the bug, its triggering edge case, "
                "and a concrete fix. Do not include a code block.\n\nCode:\n" + payload
            )
            result = route_with_metrics(task, prompt)
            # Hypothetical all-strong cloud baseline: GPT-4o mini at current published
            # text-token rates. This estimate makes no cloud requests.
            hosted_strong_estimate = (
                result.input_tokens * 0.15 + result.output_tokens * 0.60
            ) / 1_000_000
            quality = (
                _sentiment_ok(result.text, expected)
                if task == "easy"
                else _hard_bug_check(index, result.text)
            )
            rows.append(
                {
                    "task": task,
                    "input_number": index,
                    "primary_model": EASY_MODEL if task == "easy" else HARD_MODEL,
                    "effective_model": result.model,
                    "fallback_used": result.fallback_used,
                    "latency_seconds": f"{result.latency_seconds:.3f}",
                    "cost_usd": f"{result.cost_usd:.8f}",
                    "input_tokens": result.input_tokens,
                    "output_tokens": result.output_tokens,
                    "all_strong_gpt4o_mini_estimate_usd": f"{hosted_strong_estimate:.8f}",
                    "expected_check": expected,
                    "quality_check_passed": quality,
                    "quality_check_method": "case-specific smoke rubric; manual review in writeup",
                    "response": result.text.replace("\n", " "),
                }
            )
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    for task in CASES:
        subset = [row for row in rows if row["task"] == task]
        lats = [float(row["latency_seconds"]) for row in subset]
        passed = sum(bool(row["quality_check_passed"]) for row in subset)
        print(
            f"{task}: n={len(subset)}, mean={statistics.mean(lats):.3f}s, "
            f"median={statistics.median(lats):.3f}s, p95={max(lats):.3f}s, "
            f"quality={passed}/{len(subset)}, "
            f"cost=${sum(float(row['cost_usd']) for row in subset):.8f}"
        )
    print(f"Wrote {len(rows)} records to {output}")
    print(f"Configured models: easy={EASY_MODEL}, hard={HARD_MODEL}, fallback={FALLBACK_MODEL}")
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("results/benchmark.csv"))
    args = parser.parse_args()
    run(args.out)

