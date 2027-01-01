#!/usr/bin/env python3
"""Starter Pack redesign. Run from the repository root.

Outside links (Zperiod in the chemistry labs) live in redesign/links.json and show only when that file is present.

  python3 _build/redesign.py lab <key>       dress one lab page (needs _build/redesign/labs/<key>.json and <key>.play.html)
  python3 _build/redesign.py check <key>     prove no lab content was lost; prints a JSON report
  python3 _build/redesign.py front           write the new /science-starter-pack/ front page
  python3 _build/redesign.py fixes           apply the site-wide fixes (dates, scrolling, covered text, year plan wording, use page)
  python3 _build/redesign.py preview <item> <out.html>   one self-contained file for the review page. item: front, or a lab key

Every command can be run again safely. A lab's additions sit between <!--cfr--> and <!--/cfr--> marks.
Taking those out gives back the original page exactly: check compares it with the page in git (HEAD, or --base REF).
"""
import base64, html, json, os, re, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(here, "redesign"); SITE = "https://confluenceeducation.ca"
slug = lambda t: re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-"); e = lambda s: html.escape(s or "", quote=True)
read = lambda p: open(p, encoding="utf-8", newline="").read()
def write(p, s): open(p, "w", encoding="utf-8", newline="").write(s)
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
cat = json.load(open(os.path.join(here, "catalog.json"))); hosted = json.load(open(os.path.join(here, "decks-hosted.json")))
BLOCK = re.compile(r"<!--cfr-->.*?<!--/cfr-->", re.S)
THEMED = re.compile(r'(<body)( data-cfr-theme="[a-z]+")')
SITEBAR = re.compile(r"<nav data-cf-home.*?</nav>(?:<a data-cf-float.*?</script>|<script>.*?</script>)?", re.S)  # navigation that add_links.py writes, not lab content
def strip(s): return THEMED.sub(r"\1", BLOCK.sub("", s))
def info(key):
    l = next(x for x in cat["labs"] if x["key"] == key); same = [x for x in cat["labs"] if x.get("url") == l["url"]]
    return l, same, f"science-starter-pack/labs/grade-{l['grade']}/{slug(l['title'])}/index.html"

def links():  # outside sites worth visiting. Approved as its own item ("links"): without links.json, nothing is shown
    p = os.path.join(D, "links.json"); return json.load(open(p)) if os.path.exists(p) else {"labs": {}}

def dress(key, s):
    l, same, fp = info(key); c = json.load(open(os.path.join(D, "labs", key + ".json"))); g = l["grade"]; s = strip(s)
    play = read(os.path.join(D, "labs", key + ".play.html")).strip()
    deck = next((hosted[r["url"]]["path"] for r in l.get("resources", []) if r.get("type") == "slides" and r["url"] in hosted), None)
    codes = " ".join(f"<strong>Science {g} {e(x['code'])}.</strong> {e(x['understanding'])}" for x in same)
    pills = (f'<a href="{deck}">Slides</a>' if deck else "") + f'<a href="/science-starter-pack/year-plans/science-{g}/">Year plan</a><button type="button" data-cfr-copy>Copy student link</button>'
    data = {k: c[k] for k in ("key", "challenges", "plain", "stories", "lessons", "text", "tabs", "head") if k in c}
    data.update(title=l["title"], url=f"{SITE}/{os.path.dirname(fp)}/")
    f = links(); more = f["labs"].get(key)
    if more: data["more"] = more
    note = f'<p><strong>Outside link.</strong> {e(f["about"]["teacher"])}</p>' if more else ""
    b = lambda x: "<!--cfr-->" + x + "<!--/cfr-->"
    stage = (f'<a class="cfr-skip" href="#cfr-stage">Skip to the activity</a><div class="cfr cfr-strip"><div><strong>{e(l["title"])}</strong>'
             '<button type="button" data-cfr-teach aria-expanded="false" aria-controls="cfr-teach">Teacher tools</button></div></div>'
             f'<div class="cfr cfr-teach" id="cfr-teach" hidden><div><p>{codes} Every statement and where it is taught is in the Coverage tab.</p>{note}<div class="cfr-pills">{pills}</div></div></div>'
             f'<script type="application/json" id="cfr-data">{js(data)}</script><script src="/assets/lab.js"></script>'
             f'<section class="cfr cfr-stage" id="cfr-stage" tabindex="-1" aria-label="Challenge">{play}</section>')
    s = re.sub(r"<body", f'<body data-cfr-theme="{c["theme"]}"', s, count=1)
    i = s.index(c.get("before", '<header class="top"')); s = s[:i] + b(stage) + s[i:]
    i = s.index("<!--cfr-->"); return s[:i] + b('<link rel="stylesheet" href="/assets/lab.css?v=colours">') + s[i:]

def check(key, new, base="HEAD"):
    _, _, fp = info(key); old = subprocess.run(["git", "show", f"{base}:{fp}"], capture_output=True, check=True).stdout.decode()
    a, b = SITEBAR.sub("", strip(old)), SITEBAR.sub("", strip(new)); count = lambda p, x: len(re.findall(p, x))
    words = len(re.sub(r"<[^>]+>", " ", re.sub(r"<(style)\b.*?</\1>", " ", a, flags=re.S)).split())
    iwk = re.search(r'<section id="ways-of-knowing".*?</section>', a, re.S)
    return {"same": a == b, "original_bytes": len(a.encode()), "words": words, "tabs": count(r'role="tab"', a), "ways_of_knowing": bool(iwk), "iwk_same": bool(iwk) and iwk.group(0) in new,
            "iwk_stories": count(r'class="cfk-card"', a)}

def front():
    d = json.load(open(os.path.join(D, "front.json"))); fp = "science-starter-pack/index.html"; s = read(fp)
    for k, v in d["labs"].items():  # so searching for a story, nation or person finds its lab
        p = os.path.join(here, "iwk", k + ".json")
        if os.path.exists(p) and 'data-cf-iwk="' + k in read(info(k)[2]): w = json.load(open(p)); v["know"] = " ".join([w["heading"]] + [c["title"] + " " + " ".join(c.get("peoples", [])) for c in w["connections"]])
    x = links(); d["more"] = x.get("about")
    for k, v in x["labs"].items(): d["labs"][k]["more"] = v
    stories = "".join(f'<a href="{e(x["href"])}"><b>{e(x["title"])}</b><span>{e(x["where"])}</span></a>' for x in d["stories"])
    P = "/science-starter-pack"; grade = lambda path, w="Science": "".join(f'<a href="{P}{path}science-{g}/">{w} {g}</a>' for g in (7, 8, 9))
    main = f'''<link rel="stylesheet" href="/assets/front.css">
<div class="fp">
<section class="fp-hero"><img src="/assets/pics/hero.svg" alt=""><div class="in">
<p><strong>Alberta Science (Grades 7–9)</strong></p>
<h1>Science Starter Pack</h1>
<p>Build an atom, wire a circuit, read a cliff full of fossils. Free interactive labs and slide decks for every understanding in Alberta's new Science 7 to 9 curriculum, with no login.</p>
<p class="pick">Pick your grade</p>
<div class="fp-g">{"".join(f'<button type="button" data-g="{g}" aria-pressed="false">Science<b>{g}</b></button>' for g in (7, 8, 9))}</div>
</div></section>
<section class="in fp-labs" id="find" aria-labelledby="fp-h">
<div class="fp-bar"><h2 id="fp-h">Find a lab</h2><div><div class="fp-who" role="group" aria-label="Who is this for"><button type="button" data-w="student" aria-pressed="true">I'm a student</button><button type="button" data-w="teacher" aria-pressed="false">I'm a teacher</button></div>
<label class="fp-find"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="7.5" cy="7.5" r="5.5"/><path d="M12 12l4.5 4.5"/></svg><input id="fp-q" type="search" aria-label="Search all labs by topic, word or code" placeholder="Search all labs" autocomplete="off"></label></div></div>
<div class="fp-units" id="fp-units" role="group" aria-label="Topics"></div>
<p id="fp-n" role="status">Loading the labs.</p>
<div class="fp-cards" id="fp-cards"></div>
<aside class="fp-more" id="fp-more" hidden></aside>
<noscript><p>Open the labs by grade: {grade("/")}</p></noscript>
</section>
<section class="fp-know"><div class="in"><div><h2>Ways of knowing, inside the labs</h2>
<p>Like the meeting of two rivers, learning happens where different ways of knowing meet. Each story links to public, cited sources and connects to the science in its lab.</p>
<p class="soft">Indigenous knowledge belongs to the nations and communities that hold it. For deeper learning, invite an Elder or Knowledge Keeper through your school division's Indigenous education team, and follow local protocol.</p></div><div>{stories}</div></div></section>
<section class="fp-plan"><div class="in"><h2>Planning a lesson?</h2><div class="g">
<div><h3>Year plans (draft)</h3><p>Day by day plans for each grade, with every lesson linked to its lab and slide deck.</p>{grade("/year-plans/")}</div>
<div><h3>Practice quizzes</h3><p>Choose the topics and the number of questions.</p><a href="{P}/practice-quiz/">Build a quiz</a></div>
<div><h3>All labs by grade</h3><p>Every understanding in teaching order, with its curriculum statements.</p>{grade("/")}</div>
<div><h3>Assign without accounts</h3><p>Copy a student link from any lab and paste it into Google Classroom. Nothing is collected.</p><button type="button" data-w="teacher" data-jump>Show teacher tools</button></div>
</div></div></section>
<section class="fp-note"><div class="in">
<p>{DATES} Codes such as F2.K5 are labels added for this collection; the draft itself is unnumbered.</p>
<p>Free for classroom use with attribution to Dr. Lance Pedersen. Full terms will be finalized soon. <a href="/use/">How to use the Starter Pack</a></p>
</div></section>
</div>
<script type="application/json" id="fp-data">{js({k: d[k] for k in ("units", "labs", "more")})}</script>
<script src="/assets/front.js" defer></script>
'''
    i = s.index('<main id="main">') + 16; j = s.index("</main>"); return s[:i] + "\n" + main + s[j:]

DATES = "The curriculum is in draft. Field testing is optional in 2026/27, piloting is optional in 2027/28, and Alberta lists 2028/29 for full implementation."
OLD = "The curriculum is in draft, with optional field testing in 2026/27 and full implementation planned for 2027/28."
TEXT = {  # file: [(before, after)]
 "science-starter-pack/index.html": [(OLD, DATES), ("New curriculum, 2027/28</p>", "New curriculum</p>")],
 "use/index.html": [("<p>Decks are being added to the site over the next day. Until a deck is added, its button opens the deck in its original viewer.</p>\n", ""),
   ("Licence terms will be finalized soon. Until then, please contact us before adapting or republishing the materials.", "You may edit the slide decks for your own classes. Licence terms will be finalized soon. Until then, please contact us before republishing the materials or sharing an adapted version beyond your school.")],
}
PLAN = [("projected EPSB 2027/28 calendar", "projected 2027/28 school calendar"), ("projected EPSB calendar", "projected school calendar"), ("EPSB has not published the 2027/28 calendar", "The 2027/28 school calendar is not published yet"),
        ("Dan's note package", "Teacher note package"), ("Dan's note key", "Teacher note key"), ("Dan's Notes", "Teacher Notes"), ("Dan's", "Teacher notes"), ("CRISPR activity (A. Green)", "CRISPR activity")]
# in the shared site bar: no floating button over the text, and pages open at the top
FLOAT = re.compile(r"""            '<a data-cf-float .*?observe\(n\);\}\)\(\);</script>'\)""", re.S)
BAR = '''            '<script>(function(){var h=location.hash.slice(1),moved=false,T=/^(learn|bench|sort|cards|quiz|written|coverage)$/;'
            '["wheel","touchstart","keydown","pointerdown"].forEach(function(k){addEventListener(k,function(){moved=true;},{once:true,passive:true});});'
            'var N=(performance.getEntriesByType("navigation")||[])[0];if(N&&N.type!=="navigate")moved=true;function go(){if(moved)return;var t=h&&document.getElementById(h);if(!h)scrollTo(0,0);else if(T.test(h)){var n=document.querySelector("nav.tabs,[role=tablist]");if(n)scrollTo(0,n.getBoundingClientRect().top+scrollY);}else if(t)t.scrollIntoView();}'
            'addEventListener("load",function(){go();setTimeout(go,60);});'
            'document.addEventListener("DOMContentLoaded",function(){var n=document.querySelector("nav.tabs>.wrap[role=tablist]");if(!n)return;var a=document.createElement("a");a.href="/science-starter-pack/";a.setAttribute("aria-label","Back to the Science Starter Pack");'
            'a.textContent="\\\\u2190 Labs";a.style.cssText="flex:none;align-self:center;margin-left:12px;min-height:44px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;background:#14303F;color:#fff;font:700 15px/1 \\'Atkinson Hyperlegible\\',sans-serif;text-decoration:none";'
            'var p=n.parentNode;p.style.display="flex";n.style.flex="1 1 auto";n.style.minWidth="0";p.insertBefore(a,n);});})();</script>')'''
def fixes():
    log = []
    def sub(fp, pairs):
        s = read(fp); t = s
        for a, b in pairs:
            if a in t: log.append({"file": fp, "before": a, "after": b, "times": t.count(a)}); t = t.replace(a, b)
        if t != s: write(fp, t)
    for fp, pairs in TEXT.items(): sub(fp, pairs)
    for g in (7, 8, 9): sub(f"_build/plans/science-{g}.html", PLAN)
    fp = "_build/add_links.py"; s = read(fp)
    if "data-cf-float href" in s: s, n = FLOAT.subn(lambda m: BAR, s); assert n == 1; s = s.replace("(<a data-cf-float.*?</script>)?", "(<a data-cf-float.*?</script>|<script>.*?</script>)?"); write(fp, s); log.append({"file": fp, "before": "site bar", "after": "site bar", "times": 1})
    subprocess.run([sys.executable, fp], check=True); return log

def preview(item, out):
    if item == "front": s = front(); base = "/science-starter-pack/"
    else: l, _, fp = info(item); s = dress(item, read(fp)); base = "/" + os.path.dirname(fp) + "/"
    uri = lambda p: "data:image/svg+xml;base64," + base64.b64encode(open(p, "rb").read()).decode()
    if item == "front":
        d = json.loads(re.search(r'id="fp-data">(.*?)</script>', s, re.S).group(1)); d["index"] = json.load(open("assets/labs.json"))
        used = {x["pic"] for x in list(d["labs"].values()) + list(d["units"].values())}; d["inline"] = {p: uri(f"assets/pics/{p}.svg") for p in sorted(used)}
        s = re.sub(r'(id="fp-data">).*?(</script>)', lambda m: m[1] + js(d) + m[2], s, flags=re.S); s = s.replace("/assets/pics/hero.svg", uri("assets/pics/hero.svg"))
    s = re.sub(r'<link rel="stylesheet" href="/assets/([\w.]+)">', lambda m: "<style>" + read("assets/" + m[1]) + "</style>", s)
    s = re.sub(r'<script src="/assets/([\w.]+)"( defer)?></script>', lambda m: "<script>" + read("assets/" + m[1]).replace("</script", "<\\/script") + "</script>", s)
    s = re.sub(r'(href|src)="/(?!/)', lambda m: f'{m[1]}="{SITE}/', s)
    s = re.sub(r"<head>", '<head><meta name="robots" content="noindex">', s, count=1)
    shim = ('<script>addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(a&&/^https?:/.test(a.getAttribute("href"))){a.target="_blank";a.rel="noopener";}'
            'else if(a&&a.getAttribute("href").charAt(0)==="/"){e.preventDefault();open("' + SITE + '"+a.getAttribute("href"),"_blank","noopener");}},true);</script>')
    s = re.sub(r"(<body[^>]*>)", lambda m: m[1] + shim, s, count=1); write(out, s); print("preview", item, len(s))

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "lab": fp = info(a[1])[2]; write(fp, dress(a[1], read(fp))); print(json.dumps(check(a[1], read(fp))))
    elif a[0] == "check": print(json.dumps(check(a[1], dress(a[1], read(info(a[1])[2])), a[a.index("--base") + 1] if "--base" in a else "HEAD")))
    elif a[0] == "front": write("science-starter-pack/index.html", front()) ; print("front page written")
    elif a[0] == "fixes": print(json.dumps(fixes(), ensure_ascii=False, indent=1))
    elif a[0] == "preview": preview(a[1], a[2])
    else: sys.exit(__doc__)
