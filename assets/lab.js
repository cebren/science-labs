/* Starter Pack redesign layer: teacher tools, lesson helpers, results. The lab's own script is untouched. */
(function(){
  var box = document.getElementById("cfr-data"); if (!box) return;
  var D = JSON.parse(box.textContent), KEY = "cfr-" + D.key, st = {done:[], note:""};
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch(e) {}
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e) {} }
  function $(s, r){ return (r || document).querySelector(s); }
  function el(t, c, x){ var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function copy(btn, text, label){ function say(t){ btn.textContent = t; setTimeout(function(){ btn.textContent = label; }, 2500); }
    try { navigator.clipboard.writeText(text).then(function(){ say("Copied"); }, function(){ say("Copying is blocked here"); }); } catch(e) { say("Copying is blocked here"); } }
  var count = null;
  function tally(){ if (count) count.textContent = st.done.length + " of " + D.challenges; }
  window.CFR = { data:D, done:function(){ return st.done.slice(); }, solve:function(i){ if (st.done.indexOf(i) < 0){ st.done.push(i); save(); tally(); } } };

  // teacher tools
  var tb = $("[data-cfr-teach]"), tp = $("#cfr-teach");
  if (tb) tb.addEventListener("click", function(){ tp.hidden = !tp.hidden; tb.setAttribute("aria-expanded", String(!tp.hidden)); tb.textContent = tp.hidden ? "Teacher tools" : "Hide teacher tools"; });
  var cl = $("[data-cfr-copy]"); if (cl) cl.addEventListener("click", function(){ copy(cl, D.url, "Copy student link"); });

  function dress(){
  // the lab scrolls to the page top when a tab is chosen: bring the tabs into view instead
  var nav = $(D.tabs || "nav.tabs");
  function toTabs(){ if (nav) window.scrollTo(0, nav.getBoundingClientRect().top + window.scrollY); }
  document.addEventListener("click", function(e){ if (e.target.closest && e.target.closest("[role=tab]")) setTimeout(toTabs, 0); });
  function toStory(e){ var w = document.getElementById("ways-of-knowing"); if (w){ e.preventDefault(); w.scrollIntoView(); } }

  // lesson helpers: simpler words and read aloud. The full lesson text always stays on the page.
  var speech = window.speechSynthesis, talking = null;
  function hush(){ if (talking){ talking.textContent = "Read it to me"; talking = null; } if (speech) speech.cancel(); }
  var lessons = document.querySelectorAll(D.lessons || "#learn .lesson");
  Array.prototype.forEach.call(lessons, function(L, i){
    var t = $(D.text || ".text", L) || L, h = (D.head && $(D.head, L)) || $("h3", t); if (!h) return;
    var bar = el("div", "cfr cfr-tools"), plain = null;
    if (D.plain && D.plain[i]){
      plain = el("p", "cfr cfr-plain", D.plain[i]); plain.hidden = true;
      var sb = el("button", null, "Simpler words"); sb.type = "button"; sb.setAttribute("aria-pressed", "false");
      sb.addEventListener("click", function(){ plain.hidden = !plain.hidden; sb.setAttribute("aria-pressed", String(!plain.hidden)); hush(); });
      bar.appendChild(sb);
    }
    if (speech && window.SpeechSynthesisUtterance){
      var rb = el("button", null, "Read it to me"); rb.type = "button";
      rb.addEventListener("click", function(){
        if (talking === rb){ hush(); return; } hush();
        var words = plain && !plain.hidden ? plain.textContent : h.textContent + ". " + Array.prototype.map.call(t.querySelectorAll("p:not(.cfr *):not(.cfr):not(.model *), li:not(.cfr *):not(.model *)"), function(p){ return p.textContent; }).join(" ");
        var u = new SpeechSynthesisUtterance(words); u.lang = "en-CA"; u.rate = .95; u.onend = function(){ if (talking === rb) hush(); };
        talking = rb; rb.textContent = "Stop reading"; speech.speak(u);
      });
      bar.appendChild(rb);
    }
    h.after(bar); if (plain) bar.after(plain);
    (D.stories || []).forEach(function(s){ if (s.lesson !== i) return;
      var c = el("aside", "cfr cfr-story"); c.appendChild(el("p", "tag", "Ways of knowing · " + s.tag)); c.appendChild(el("h3", null, s.title)); c.appendChild(el("p", null, s.text));
      var a = el("a", null, "Read the full story, its sources and the questions"); a.href = "#ways-of-knowing"; a.addEventListener("click", toStory); c.appendChild(a); t.appendChild(c); });
  });
  window.addEventListener("pagehide", hush);

  // results to hand in
  var main = $("main") || $("footer").previousElementSibling, R = el("section", "cfr cfr-res"), W = el("div"), A = el("div"), B = el("div");
  R.setAttribute("aria-labelledby", "cfr-res-h");
  var rh = el("h2", null, "My results"); rh.id = "cfr-res-h"; A.appendChild(rh);
  var p = el("p", null, "Challenges solved: "); count = el("strong"); p.appendChild(count); A.appendChild(p);
  A.appendChild(el("p", null, "Copy your results and paste them where your teacher asks, such as Google Classroom. Nothing is sent anywhere by this page."));
  var lb = el("label", null, "What surprised you?"), ta = el("textarea"); ta.id = "cfr-note"; lb.htmlFor = "cfr-note"; ta.value = st.note || ""; ta.addEventListener("input", function(){ st.note = ta.value; save(); });
  var gb = el("button", "cfr-go", "Copy my results"); gb.type = "button";
  gb.addEventListener("click", function(){ copy(gb, D.title + "\nChallenges solved: " + st.done.length + " of " + D.challenges + "\nWhat surprised me: " + (st.note || "(blank)"), "Copy my results"); });
  B.appendChild(lb); B.appendChild(ta); B.appendChild(gb); W.appendChild(A); W.appendChild(B); R.appendChild(W); main.after(R); tally();

  // an outside site worth visiting
  if (D.more){ var O = el("aside", "cfr cfr-more"), Q = el("div"), T = el("div"), G = el("p", "go"); O.setAttribute("aria-label", "Keep exploring");
    T.appendChild(el("p", "tag", "Keep exploring on another site")); T.appendChild(el("h2", null, D.more.title)); T.appendChild(el("p", null, D.more.text));
    D.more.links.forEach(function(x){ var a = el("a", null, x[0]); a.href = x[1]; a.target = "_blank"; a.rel = "noopener"; a.appendChild(el("small", null, "opens in a new tab")); G.appendChild(a); });
    Q.appendChild(T); Q.appendChild(G); O.appendChild(Q); main.after(O); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dress); else dress();
})();
