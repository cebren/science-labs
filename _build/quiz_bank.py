#!/usr/bin/env python3
"""Build the practice quiz banks (assets/quiz/science-<g>.json) from every lab's own quiz.
Run from the repository root. add_links.py runs it, so new or changed labs are picked up."""
import json, os, re, subprocess, tempfile
here = os.path.dirname(os.path.abspath(__file__))
tmp = tempfile.mktemp(suffix=".json")
subprocess.run(["node", os.path.join(here, "quiz_extract.js"), os.getcwd(), tmp], check=True, stderr=subprocess.DEVNULL)
raw = json.load(open(tmp)); os.remove(tmp)
cat = json.load(open(os.path.join(here, "catalog.json")))
slug = lambda t: re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")
FIX = {"Which list names the four parts of a function in this lab?": "Which list names the four parts of a function in the Programs and Instructions Lab?"}
os.makedirs("assets/quiz", exist_ok=True)
total = 0
for g in (7, 8, 9):
    topics, qs, seen_lab, seen_q = [], [], set(), set()
    for l in sorted([l for l in cat["labs"] if l["grade"] == g and l.get("url")], key=lambda l: l.get("seq", 0)):
        rel = f"grade-{g}/{slug(l['title'])}"
        if rel in seen_lab:  # one lab covering several codes: add the code to its topic
            t = next(t for t in topics if t["lab"].endswith(rel + "/")); t["codes"].append(l["code"]); continue
        seen_lab.add(rel)
        items = raw.get(rel, [])
        if not items: continue
        key = l["key"]
        topics.append({"key": key, "codes": [l["code"]], "unit": l["unit"], "title": l["title"], "topic": l["topic"],
                       "lab": f"/science-starter-pack/labs/{rel}/", "n": 0})
        for it in items:
            q = FIX.get(it["q"], it["q"]).strip()
            if q.lower() in seen_q: continue
            seen_q.add(q.lower())
            qs.append({"t": key, "q": q, "o": it["o"], "a": it["a"], "x": it["ex"]})
            topics[-1]["n"] += 1
    units = [u["name"] for u in cat["units"] if u["grade"] == g]
    json.dump({"grade": g, "units": units, "topics": topics, "questions": qs}, open(f"assets/quiz/science-{g}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    total += len(qs)
    print(f"Science {g}: {len(topics)} topics, {len(qs)} questions")
print("quiz bank total", total)
