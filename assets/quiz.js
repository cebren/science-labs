(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  var bank = null, grade = null, picked = {}, count = "20", mode = "each";
  var run = null; // {qs:[], i, answers:[], order:[]}
  var GC = {7:"#A4501E", 8:"#1D5FA8", 9:"#2E7A4F"};

  function store(k, v){ try { localStorage.setItem("cf-quiz-" + k, JSON.stringify(v)); } catch(e) {} }
  function load(k, d){ try { var v = localStorage.getItem("cf-quiz-" + k); return v ? JSON.parse(v) : d; } catch(e) { return d; } }
  function el(tag, cls, text){ var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function press(groupId, attr, val){ document.querySelectorAll("#" + groupId + " button").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset[attr] === String(val) ? "true" : "false"); }); }
  function topic(key){ return bank.topics.find(function(t){ return t.key === key; }); }

  // ---------- setup ----------
  function available(){ return bank ? bank.questions.filter(function(q){ return picked[q.t]; }).length : 0; }
  function wanted(){ var a = available(); return count === "all" ? a : Math.min(+count, a); }
  function summary(){
    var a = available(), n = wanted(), nt = Object.keys(picked).filter(function(k){ return picked[k]; }).length;
    document.querySelectorAll("#qz-count button").forEach(function(b){ var v = b.dataset.n; b.disabled = v !== "all" && +v > a && a > 0; });
    var s = $("qz-summary");
    if (!bank){ s.textContent = "Choose a grade to begin."; $("qz-start").disabled = true; return; }
    if (!nt){ s.textContent = "Turn on at least one topic."; $("qz-start").disabled = true; return; }
    s.textContent = n + " questions from " + nt + (nt === 1 ? " topic" : " topics") + " (" + a + " in the bank)" + (count !== "all" && +count > a ? ". Only " + a + " are available for these topics." : ".");
    $("qz-start").disabled = false;
  }
  function renderTopics(){
    var box = $("qz-topics"); box.textContent = "";
    bank.units.forEach(function(u){
      var ts = bank.topics.filter(function(t){ return t.unit === u; }); if (!ts.length) return;
      var grp = el("fieldset", "qz-unit"); var lg = el("legend"); lg.appendChild(el("span", null, u));
      var tog = el("button", "qz-unit-tog", "All"); tog.type = "button";
      tog.addEventListener("click", function(){ var on = !ts.every(function(t){ return picked[t.key]; }); ts.forEach(function(t){ picked[t.key] = on; }); save(); renderTopics(); });
      lg.appendChild(tog); grp.appendChild(lg);
      var wrap = el("div", "qz-chips");
      ts.forEach(function(t){
        var id = "qt-" + t.key, lab = el("label", "qz-chip"); lab.htmlFor = id;
        var cb = el("input"); cb.type = "checkbox"; cb.id = id; cb.checked = !!picked[t.key];
        cb.addEventListener("change", function(){ picked[t.key] = cb.checked; save(); summary(); });
        var code = el("span", "qz-code", t.codes.join(" · ")), name = el("span", "qz-name", t.title.replace(/ Lab$/, "")), n = el("span", "qz-n", t.n + " questions");
        lab.appendChild(cb); lab.appendChild(code); lab.appendChild(name); lab.appendChild(n); wrap.appendChild(lab);
      });
      grp.appendChild(wrap); box.appendChild(grp);
    });
    summary();
  }
  function save(){ if (grade) store("picked-" + grade, picked); }
  function setGrade(g){
    grade = String(g); press("qz-grade", "g", grade); store("grade", grade);
    document.documentElement.style.setProperty("--qc", GC[grade]);
    try { history.replaceState(null, "", "#science-" + grade); } catch(e) {}
    bank = null; $("qz-topics").innerHTML = '<p class="qz-note">Loading the question bank.</p>'; summary();
    fetch("/assets/quiz/science-" + grade + ".json").then(function(r){ return r.json(); }).then(function(d){
      if (String(d.grade) !== grade) return;
      bank = d; var saved = load("picked-" + grade, null);
      picked = {}; d.topics.forEach(function(t){ picked[t.key] = saved ? !!saved[t.key] : true; });
      renderTopics();
    }).catch(function(){ $("qz-topics").innerHTML = '<p class="qz-note">The question bank could not load. Check your connection and reload the page.</p>'; });
  }

  // ---------- play ----------
  function show(id){ ["qz-setup","qz-play","qz-done"].forEach(function(s){ $(s).hidden = s !== id; }); var hd = document.querySelector(".site-head"), off = hd && getComputedStyle(hd).position === "sticky" ? hd.offsetHeight + 8 : 8; window.scrollTo(0, $(id).getBoundingClientRect().top + window.scrollY - off); }
  function start(qs){
    run = {qs: qs.map(function(q){ return {q: q, order: shuffle([0,1,2,3].slice(0, q.o.length))}; }), i: 0, answers: [], right: 0};
    show("qz-play"); ask();
  }
  function ask(){
    var it = run.qs[run.i], q = it.q, t = topic(q.t);
    $("qz-pos").textContent = "Question " + (run.i + 1) + " of " + run.qs.length;
    $("qz-score").textContent = mode === "each" ? run.right + " correct" : "";
    $("qz-fill").style.width = (run.i / run.qs.length * 100) + "%";
    $("qz-topic").textContent = t ? t.codes.join(" · ") + " · " + t.title.replace(/ Lab$/, "") : "";
    $("qz-q").textContent = q.q; $("qz-fb").textContent = ""; $("qz-fb").className = "qz-fb";
    var box = $("qz-opts"); box.textContent = "";
    it.order.forEach(function(oi, k){
      var b = el("button", "qz-opt"); b.type = "button"; b.dataset.oi = oi;
      b.appendChild(el("span", "qz-key", String(k + 1))); b.appendChild(el("span", null, q.o[oi]));
      b.addEventListener("click", function(){ choose(oi); });
      box.appendChild(b);
    });
    $("qz-next").disabled = true; $("qz-next").textContent = run.i === run.qs.length - 1 ? "See my result" : "Next";
    $("qz-q").focus({preventScroll: true});
  }
  function choose(oi){
    var it = run.qs[run.i], q = it.q, done = run.answers[run.i] !== undefined && mode === "each";
    if (done) return;
    run.answers[run.i] = oi;
    var buttons = $("qz-opts").querySelectorAll(".qz-opt");
    if (mode === "each"){
      var ok = oi === q.a; if (ok) run.right++;
      buttons.forEach(function(b){ var v = +b.dataset.oi; b.disabled = true; if (v === q.a) b.classList.add("right"); else if (v === oi) b.classList.add("wrong"); });
      var fb = $("qz-fb"); fb.className = "qz-fb " + (ok ? "ok" : "no");
      fb.textContent = ""; fb.appendChild(el("b", null, ok ? "Correct. " : "Not quite. ")); fb.appendChild(document.createTextNode(q.x || ""));
      $("qz-score").textContent = run.right + " correct";
    } else {
      buttons.forEach(function(b){ b.classList.toggle("picked", +b.dataset.oi === oi); });
    }
    $("qz-next").disabled = false; $("qz-next").focus({preventScroll: true});
  }
  function next(){ if (run.answers[run.i] === undefined) return; if (run.i < run.qs.length - 1){ run.i++; ask(); } else finish(); }
  function finish(){
    var n = run.qs.length, answered = run.answers.filter(function(a){ return a !== undefined; }).length;
    var right = run.qs.reduce(function(s, it, i){ return s + (run.answers[i] === it.q.a ? 1 : 0); }, 0);
    var pct = answered ? Math.round(right / answered * 100) : 0;
    $("qz-result").textContent = right + " out of " + answered + " (" + pct + "%)";
    $("qz-result-note").textContent = answered < n ? "You answered " + answered + " of " + n + " questions." : (pct >= 80 ? "Strong work. Try a bigger quiz or new topics." : pct >= 60 ? "Good progress. Review the missed questions, then retry them." : "Keep going. Review the explanations below and revisit the labs for the topics that need work.");
    var by = {};
    run.qs.forEach(function(it, i){ if (run.answers[i] === undefined) return; var k = it.q.t; by[k] = by[k] || {r: 0, n: 0}; by[k].n++; if (run.answers[i] === it.q.a) by[k].r++; });
    var bt = $("qz-bytopic"); bt.textContent = "";
    Object.keys(by).forEach(function(k){
      var t = topic(k), r = by[k], row = el("div", "qz-trow"), p = Math.round(r.r / r.n * 100);
      var a = el("a", "qz-tname", (t ? t.codes.join(" · ") + " · " + t.title : k)); if (t) a.href = t.lab;
      var bar = el("div", "qz-tbar"); var fill = el("i"); fill.style.width = p + "%"; bar.appendChild(fill);
      row.appendChild(a); row.appendChild(bar); row.appendChild(el("span", "qz-tnum", r.r + "/" + r.n)); bt.appendChild(row);
    });
    var rv = $("qz-review"); rv.textContent = ""; var missed = 0;
    run.qs.forEach(function(it, i){
      var your = run.answers[i]; if (your === undefined || your === it.q.a) return; missed++;
      var li = el("li"); li.appendChild(el("p", "qz-rq", it.q.q));
      li.appendChild(el("p", "qz-ryour", "Your answer: " + it.q.o[your]));
      li.appendChild(el("p", "qz-rright", "Correct answer: " + it.q.o[it.q.a]));
      if (it.q.x) li.appendChild(el("p", "qz-rx", it.q.x));
      var t = topic(it.q.t); if (t){ var a = el("a", null, "Review in the " + t.title); a.href = t.lab; li.appendChild(a); }
      rv.appendChild(li);
    });
    $("qz-review-h").textContent = missed ? "Questions to review (" + missed + ")" : "Review";
    if (!missed) rv.appendChild(el("li", "qz-perfect", "You got every answered question right."));
    $("qz-retry").hidden = !missed;
    $("qz-fill").style.width = "100%";
    show("qz-done"); $("qz-result").focus({preventScroll: true});
  }
  function build(){ return shuffle(bank.questions.filter(function(q){ return picked[q.t]; })).slice(0, wanted()); }

  // ---------- wire ----------
  document.querySelectorAll("#qz-grade button").forEach(function(b){ b.addEventListener("click", function(){ setGrade(b.dataset.g); }); });
  document.querySelectorAll("#qz-count button").forEach(function(b){ b.addEventListener("click", function(){ count = b.dataset.n; press("qz-count", "n", count); store("count", count); summary(); }); });
  document.querySelectorAll("#qz-mode button").forEach(function(b){ b.addEventListener("click", function(){ mode = b.dataset.m; press("qz-mode", "m", mode); store("mode", mode); }); });
  $("qz-all").addEventListener("click", function(){ if (!bank) return; bank.topics.forEach(function(t){ picked[t.key] = true; }); save(); renderTopics(); });
  $("qz-none").addEventListener("click", function(){ if (!bank) return; bank.topics.forEach(function(t){ picked[t.key] = false; }); save(); renderTopics(); });
  $("qz-start").addEventListener("click", function(){ if (bank && wanted()) start(build()); });
  $("qz-next").addEventListener("click", next);
  $("qz-quit").addEventListener("click", finish);
  $("qz-again").addEventListener("click", function(){ start(build()); });
  $("qz-retry").addEventListener("click", function(){ start(run.qs.filter(function(it, i){ return run.answers[i] !== undefined && run.answers[i] !== it.q.a; }).map(function(it){ return it.q; })); });
  $("qz-change").addEventListener("click", function(){ show("qz-setup"); });
  document.addEventListener("keydown", function(e){
    if ($("qz-play").hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = parseInt(e.key, 10), bs = $("qz-opts").querySelectorAll(".qz-opt");
    if (k >= 1 && k <= bs.length && !bs[k - 1].disabled){ e.preventDefault(); bs[k - 1].click(); }
    else if (e.key === "Enter" && !$("qz-next").disabled && !(document.activeElement && document.activeElement.tagName === "BUTTON")){ e.preventDefault(); next(); }
  });

  count = load("count", "20"); if (["20","40","50","100","all"].indexOf(count) < 0) count = "20"; press("qz-count", "n", count);
  mode = load("mode", "each"); if (mode !== "end") mode = "each"; press("qz-mode", "m", mode);
  var h = (location.hash || "").match(/science-([789])/);
  setGrade(h ? h[1] : load("grade", "7"));
})();
