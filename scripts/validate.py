#!/usr/bin/env python3
"""Validate glossary data: required fields, duplicate ids, levels, dangling related links."""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REQUIRED = ["id", "term", "level", "one_liner", "what", "why", "how", "when", "where", "example"]
LEVELS = {"beginner", "intermediate", "advanced"}

cats = json.loads((ROOT / "data/categories.json").read_text())
ids, errors, terms = {}, [], []
for c in cats:
    f = ROOT / "data/terms" / f"{c['id']}.json"
    if not f.exists():
        print(f"warning: no file for category {c['id']}")
        continue
    for t in json.loads(f.read_text()):
        terms.append(t)
        for k in REQUIRED:
            if not t.get(k):
                errors.append(f"{f.name}: {t.get('id')} missing {k}")
        if t.get("level") not in LEVELS:
            errors.append(f"{f.name}: {t.get('id')} bad level {t.get('level')}")
        if t["id"] in ids:
            errors.append(f"duplicate id {t['id']} in {f.name} and {ids[t['id']]}")
        ids[t["id"]] = f.name

missing = sorted({r for t in terms for r in t.get("related", []) if r not in ids})
daily = json.loads((ROOT / "daily/index.json").read_text()) if (ROOT / "daily/index.json").exists() else []
for d in daily:
    if d.get("term_id") not in ids:
        errors.append(f"daily {d.get('date')}: unknown term_id {d.get('term_id')}")

print(f"{len(terms)} terms in {len(cats)} categories, {len(daily)} daily illustrations")
if missing:
    print(f"{len(missing)} related ids without entries yet: {', '.join(missing)}")
if errors:
    print("\n".join(errors))
    sys.exit(1)
