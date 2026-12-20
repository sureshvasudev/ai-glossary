# AI Glossary: from Machine Learning to Agentic AI

A deep, plain-language AI glossary for everyone, from curious beginners to practising engineers.
Every term follows the same format:

- **One-liner**: the idea in a sentence
- **What** it is, **Why** it matters, **How** it works
- **When** to use it and **Where** you see it
- **Pros & cons** (where they apply)
- A concrete **example**

Live site: https://sureshvasudev.github.io/ai-glossary/

## Categories

1. ML Foundations
2. Deep Learning & Neural Nets
3. Data & Preprocessing
4. Model Architecture
5. Model Training (Pre-training)
6. Fine-tuning & Alignment
7. Inference & Deployment
8. Prompting & Context Engineering
9. Retrieval & Knowledge (RAG)
10. Evaluation & Benchmarks
11. Agentic AI
12. Safety, Ethics & Governance

## Daily illustrations

One interactive illustration is published a day under `daily/` and listed in `daily/index.json`
(newest shown at `#/daily`). Each entry links back to its glossary term.

## Data format

Terms live in `data/terms/<category-id>.json`, one array per category:

```json
{
  "id": "lowercase-kebab-id",
  "term": "Display Name",
  "aka": ["synonyms"],
  "level": "beginner | intermediate | advanced",
  "one_liner": "…", "what": "…", "why": "…", "how": "…", "when": "…", "where": "…",
  "pros": ["…"], "cons": ["…"],
  "example": "…",
  "related": ["other-term-ids"],
  "tags": ["…"]
}
```

Run `python3 scripts/validate.py` before committing: it checks required fields, duplicate ids and
lists related ids that don't have entries yet.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```
