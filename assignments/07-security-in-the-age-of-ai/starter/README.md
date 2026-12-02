# Week 7 - Bookstore security exercise

This version fixes the planted SQL injection, removes the demo secrets, upgrades the
vulnerable `requests` pin, restricts CORS, and renders review text safely. The LLM
endpoint separates its instructions from the review and labels the review as untrusted
input. It also drops review text after a few common explicit instruction markers; this
is a narrow heuristic for the demo payload, not a general prompt-injection defense.
This is an educational exercise, not a production application.

## Setup and checks

```bash
python -m pip install -r requirements.txt
pytest
semgrep scan --config auto
```

To use the local LLM endpoint, install Ollama, pull `llama3.1:8b`, and start Ollama.
Start the app with `uvicorn main:app --reload`, then run
`python scripts/demo_prompt_injection.py` in another terminal to compare the baseline
attack with the hardened endpoint. The allowed browser origins are configured with
the comma-separated `BOOKSTORE_ALLOWED_ORIGINS` environment variable.

## Injection exercise

The demo script sends a baseline request directly to Ollama, then sends the same
review to the hardened `POST /summarize-review` endpoint and prints both actual
responses. Prompt framing is defense in depth; it reduces the chance that review text
is treated as instructions, but it does not guarantee that every model will resist
injection.

