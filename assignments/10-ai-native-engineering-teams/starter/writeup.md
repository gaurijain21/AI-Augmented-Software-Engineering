# Week 10 - AI-Native Teams: Gateway, Routing, and Cost

## Routing and fallback configuration

All model requests pass through `call_model()` in `gateway_app.py`. Sentiment (easy)
uses `ollama/llama3.2:1b`; bug explanations (hard) use `ollama/llama3.1:8b`. If a
primary errors or times out, the gateway tries `ollama/qwen2.5:0.5b` once. The fallback
is distinct from both primary models, and the function avoids retrying when the primary
is itself the fallback. Model names and timeout are configurable through environment
variables. These local defaults need no API key, and no keys are committed.

The fallback path is covered by a test that simulates a primary timeout and verifies one
fallback call. No fallback was needed during the 20 benchmark requests.

## Benchmark method and results

I ran 10 sentiment reviews and 10 bug examples sequentially through the gateway using
local Ollama models. Latency is end-to-end request time measured with `time.perf_counter`;
the first cold request is included. The CSV records primary/effective model, fallback
use, latency, local cost, token counts, and a case-specific smoke check. All 20 measured
requests used local Ollama, so each provider cost was $0.00000000.

The smoke checks passed on 9/10 sentiment inputs and 8/10 bug examples. The 1B model
mislabeled the neutral review as negative. On bug case 4, the 8B model noticed adjacent
removals and proposed a valid reverse-iteration fix, but incorrectly said the issue would
raise `IndexError` instead of explaining that adjacent matches can be skipped. On case 5,
it found the unclosed file handle and recommended a `with` block, but gave an inaccurate
trigger involving a nonexistent path. It correctly caught the client-controlled-role
security issue in case 8. The smoke checks are small task-specific indicators, not a
complete correctness guarantee.

| Task | Run | Primary model | Effective model | Fallback | Latency (s) | Cost/request (USD) |
|---|---:|---|---|---|---:|---:|
| Sentiment | 1 | llama3.2:1b | llama3.2:1b | No | 6.341 | 0.00000000 |
| Sentiment | 2 | llama3.2:1b | llama3.2:1b | No | 2.340 | 0.00000000 |
| Sentiment | 3 | llama3.2:1b | llama3.2:1b | No | 0.192 | 0.00000000 |
| Sentiment | 4 | llama3.2:1b | llama3.2:1b | No | 0.174 | 0.00000000 |
| Sentiment | 5 | llama3.2:1b | llama3.2:1b | No | 0.183 | 0.00000000 |
| Sentiment | 6 | llama3.2:1b | llama3.2:1b | No | 0.188 | 0.00000000 |
| Sentiment | 7 | llama3.2:1b | llama3.2:1b | No | 0.182 | 0.00000000 |
| Sentiment | 8 | llama3.2:1b | llama3.2:1b | No | 0.198 | 0.00000000 |
| Sentiment | 9 | llama3.2:1b | llama3.2:1b | No | 0.175 | 0.00000000 |
| Sentiment | 10 | llama3.2:1b | llama3.2:1b | No | 0.204 | 0.00000000 |
| Bug explanation | 1 | llama3.1:8b | llama3.1:8b | No | 10.056 | 0.00000000 |
| Bug explanation | 2 | llama3.1:8b | llama3.1:8b | No | 7.016 | 0.00000000 |
| Bug explanation | 3 | llama3.1:8b | llama3.1:8b | No | 10.468 | 0.00000000 |
| Bug explanation | 4 | llama3.1:8b | llama3.1:8b | No | 11.059 | 0.00000000 |
| Bug explanation | 5 | llama3.1:8b | llama3.1:8b | No | 9.792 | 0.00000000 |
| Bug explanation | 6 | llama3.1:8b | llama3.1:8b | No | 8.367 | 0.00000000 |
| Bug explanation | 7 | llama3.1:8b | llama3.1:8b | No | 10.919 | 0.00000000 |
| Bug explanation | 8 | llama3.1:8b | llama3.1:8b | No | 12.462 | 0.00000000 |
| Bug explanation | 9 | llama3.1:8b | llama3.1:8b | No | 11.969 | 0.00000000 |
| Bug explanation | 10 | llama3.1:8b | llama3.1:8b | No | 12.282 | 0.00000000 |

| Route | Mean latency | Median latency | Slowest | Smoke checks | Local cost/request |
|---|---:|---:|---:|---:|---:|
| Sentiment (1B) | 1.018 s | 0.190 s | 6.341 s | 9/10 | $0.00 |
| Bug explanation (8B) | 10.439 s | 10.694 s | 12.462 s | 8/10 | $0.00 |

## Recommended policy and savings

Keep clear sentiment requests on the 1B local model because it was fast after warm-up
and cost nothing per call. Escalate neutral or ambiguous reviews to a stronger model.
Route bug explanations to the 8B model and require tests or human review for
security-sensitive findings. The 0.5B fallback can keep the gateway responding when a
primary is unavailable, but it is not a correctness guarantee.

For an all-strong hosted comparison, I used the starter's `gpt-4o-mini` as a hypothetical
reference; no hosted calls were made. The current listed rates are $0.15 per million
input tokens and $0.60 per million output tokens. Applying those rates to the measured
prompt and response token counts estimates $0.00068430 for this 20-request sample. The
local policy cost $0, avoiding that estimated amount (about 100% of the sample's modeled
API charge). This estimate uses local models' token counts, so hosted responses and
billing could differ. Compared with always using the strong **local** model, direct
provider-cost savings are $0 because both options run locally. Pricing source:
[OpenAI API pricing](https://platform.openai.com/pricing/).

## What I learned

Putting model calls behind a gateway made routing, timeout handling, fallback behavior,
and cost logging explicit instead of scattering them through the application. The small
model was fast on sentiment but missed the neutral example, while the 8B model took about
10 seconds per bug and still had a partial explanation and an inaccurate trigger. Local
inference kept direct provider costs at zero; the hosted comparison is an estimate, not a
bill or hosted benchmark. A fallback can keep a feature responding after an outage, but
tests and human review are still needed to trust the answer, especially for security code.

## Reproduce

```powershell
python -m pip install -r requirements.txt
ollama pull llama3.2:1b
ollama pull llama3.1:8b
ollama pull qwen2.5:0.5b
python -m pytest -q
python benchmark.py --out results/benchmark.csv
```

