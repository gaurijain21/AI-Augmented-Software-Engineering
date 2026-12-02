# Week 10 - AI-Native Teams: Gateway & Routing

The app sends all requests through one LiteLLM gateway. Sentiment uses a small local
Ollama model; bug explanations use a larger local model. If the chosen model errors or
times out, the gateway tries the configured fallback once. Local calls cost $0 per
request.

## Setup

```powershell
python -m pip install -r requirements.txt
ollama pull llama3.2:1b
ollama pull llama3.1:8b
ollama pull qwen2.5:0.5b
python gateway_app.py
```

Defaults: `EASY_MODEL=ollama/llama3.2:1b`,
`HARD_MODEL=ollama/llama3.1:8b`, and `FALLBACK_MODEL=ollama/qwen2.5:0.5b`.
Override them with environment variables. Do not commit provider keys.

## Benchmark

Run 10 sentiment and 10 bug-explanation inputs and save every measured result:

```powershell
python benchmark.py --out results/benchmark.csv
```

The CSV records primary/effective model, fallback use, end-to-end latency, local cost,
and a simple expected-answer check. The quality check is a smoke check, not a substitute
for human review.

