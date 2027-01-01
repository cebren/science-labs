#!/usr/bin/env python3
"""Optional "Go further" sections. Run from the repository root: python3 _build/extensions.py <key> [...]
Each key needs extensions/<key>.html and <key>.json (after: the lesson label it follows; note: its teacher note).
Safe to run again: a section sits between <!--ext--> and <!--/ext--> marks and is replaced, never doubled."""
import json, os, re, sys
here = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(here, "extensions")
cat = json.load(open(os.path.join(here, "catalog.json"))); slug = lambda t: re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")
rd = lambda p: open(p, encoding="utf-8", newline="").read(); b = lambda x: "<!--ext-->" + x + "<!--/ext-->"
for k in sys.argv[1:]:
    l = next(x for x in cat["labs"] if x["key"] == k); fp = f"science-starter-pack/labs/grade-{l['grade']}/{slug(l['title'])}/index.html"
    s = old = re.sub(r"<!--ext-->.*?<!--/ext-->", "", rd(fp), flags=re.S); c = json.load(open(os.path.join(D, k + ".json")))
    i = s.index(c["after"], s.index('<article class="lesson"')); i = s.index("</article>", i) + 10
    s = s[:i] + b("<style>" + rd(os.path.join(D, "common.css")) + "</style>" + rd(os.path.join(D, k + ".html")).strip()) + s[i:]
    i = s.index("</ul>", s.index("Teacher notes</h3>")); s = s[:i] + b(c["note"]) + s[i:]
    assert re.sub(r"<!--ext-->.*?<!--/ext-->", "", s, flags=re.S) == old
    open(fp, "w", encoding="utf-8", newline="").write(s); print(fp)
