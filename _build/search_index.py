#!/usr/bin/env python3
"""Build assets/labs.json, the index behind the Starter Pack search. Run from the repository root.
add_links.py runs this, so make_deck.py and iwk.py keep it current."""
import json, os, re, glob
cat = json.load(open("_build/catalog.json"))
hosted = json.load(open("_build/decks-hosted.json")) if os.path.exists("_build/decks-hosted.json") else {}
slug = lambda t: re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")
out = {"units": cat["units"], "labs": []}
for l in cat["labs"]:
    e = {k: l.get(k) for k in ("key", "grade", "unit", "seq", "code", "topic", "symbol", "title", "understanding", "outcome")}
    e["K"] = l.get("K", []); e["S"] = l.get("S", [])
    if l.get("status") == "built" and l.get("url"):
        lab = f"/science-starter-pack/labs/grade-{l['grade']}/{slug(l['title'])}/"
        if os.path.exists(lab.strip("/") + "/index.html"):
            e["lab"] = lab
            e["iwk"] = "data-cf-iwk" in open(lab.strip("/") + "/index.html").read()
    deck = next((r["url"] for r in l.get("resources", []) if r.get("type") == "slides"), None)
    if deck and deck in hosted:
        p = hosted[deck]["path"]; e["deck"] = p
        pp = glob.glob(p.strip("/") + "/*.pptx")
        if pp: e["pptx"] = "/" + pp[0]
    out["labs"].append(e)
os.makedirs("assets", exist_ok=True)
json.dump(out, open("assets/labs.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("search index:", len(out["labs"]), "entries")
