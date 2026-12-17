/* Starter Pack front page. Reads /assets/labs.json (the search index) and the pictures and questions in #fp-data. */
(function(){
  var F = JSON.parse(document.getElementById("fp-data").textContent), $ = function(i){ return document.getElementById(i); };
  var TINT = {launch:"#FFF1CC",life:"#DDF3E5",matter:"#FFE3D9",energy:"#FBE0EA",forces:"#DFEBFF",cs:"#E7E3FB",earth:"#F8E6D0",space:"#DDE5F6",cap:"#D6F1EC"};
  var s = {g:8, u:1, who:"student", q:""}, data = null, A = F.base || "/assets/pics/";
  try { var sv = JSON.parse(localStorage.getItem("cf-front") || "{}"); if ([7,8,9].indexOf(sv.g) > -1) s.g = sv.g; if (sv.who === "teacher") s.who = "teacher"; } catch(e) {}
  var hg = /^(?:find-)?science-([789])$/.exec(location.hash.slice(1)); if (hg){ s.g = +hg[1]; s.u = -1; }
  function el(t, c, x){ var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function pic(p){ var i = el("img"); i.src = (F.inline && F.inline[p]) || A + p + ".svg"; i.alt = ""; i.loading = "lazy"; return i; }
  function set(o){ for (var k in o) s[k] = o[k]; try { localStorage.setItem("cf-front", JSON.stringify({g:s.g, who:s.who})); } catch(e) {} render(); }
  function units(){ return data.units.filter(function(u){ return u.grade === s.g; }).map(function(u){ var m = F.units[s.g + "|" + u.name]; return {name:u.name, short:m.short, theme:m.theme, pic:m.pic}; }); }
  // one lab can cover several understandings: group them so it shows once, with every code and statement
  function group(){ var by = {}, out = []; data.labs.forEach(function(l){ if (!l.lab) return; if (by[l.lab]) by[l.lab].all.push(l); else { by[l.lab] = {lab:l.lab, grade:l.grade, unit:l.unit, title:l.title, deck:l.deck, pptx:l.pptx, iwk:l.iwk, key:l.key, all:[l]}; out.push(by[l.lab]); } });
    out.forEach(function(x){ x.all.sort(function(a,b){ return (a.seq||0) - (b.seq||0); }); x.seq = x.all[0].seq || 0; x.card = F.labs[x.all[0].key] || {}; x.theme = F.units[x.grade + "|" + x.unit].theme;
      x.hay = [x.title, x.card.ask || "", x.card.more ? "zperiod" : "", x.card.know || "", x.unit, "science " + x.grade].concat(x.all.map(function(l){ return [l.topic, l.code, l.understanding, l.outcome].concat((l.K||[]).concat(l.S||[]).map(function(k){ return k.code + " " + k.text; })).join(" "); })).join(" ").toLowerCase(); });
    return out.sort(function(a,b){ return a.grade - b.grade || a.seq - b.seq; }); }
  var labs = [];
  function teacher(x){
    var t = el("div", "fp-t");
    x.all.forEach(function(l){ var p = el("p"); p.appendChild(el("strong", null, "Science " + l.grade + " " + l.code + ". ")); p.appendChild(document.createTextNode(l.understanding)); t.appendChild(p); });
    var r = el("div", "p"); function a(h, w){ var n = el("a", null, w); n.href = h; r.appendChild(n); return n; }
    if (x.deck) a(x.deck, "Slides"); if (x.pptx) a(x.pptx, "PowerPoint / Google Slides").setAttribute("download", "");
    var b = el("button", null, "Copy student link"); b.type = "button"; b.addEventListener("click", function(){ function say(w){ b.textContent = w; setTimeout(function(){ b.textContent = "Copy student link"; }, 2500); }
      try { navigator.clipboard.writeText("https://confluenceeducation.ca" + x.lab).then(function(){ say("Link copied"); }, function(){ say("Copying is blocked here"); }); } catch(e) { say("Copying is blocked here"); } }); r.appendChild(b); t.appendChild(r);
    var n = x.all.reduce(function(m, l){ return m + (l.K||[]).length + (l.S||[]).length; }, 0), d = el("details"); d.appendChild(el("summary", null, "Curriculum statements (" + n + ")")); var ul = el("ul");
    x.all.forEach(function(l){ (l.K||[]).concat(l.S||[]).forEach(function(k){ var li = el("li"); li.appendChild(el("b", null, k.code)); li.appendChild(document.createTextNode(k.text)); ul.appendChild(li); }); }); d.appendChild(ul); t.appendChild(d); return t;
  }
  function card(x){
    var c = el("article", "fp-card"), a = el("a"), b = el("span"); c.style.setProperty("--t", TINT[x.theme]); a.href = x.lab; a.appendChild(pic(x.card.pic || "data"));
    b.appendChild(el("span", "nm", x.title.replace(/ Lab$/, ""))); b.appendChild(el("span", "ask", x.card.ask || x.all[0].understanding)); b.appendChild(el("span", "fp-go", "Start")); a.appendChild(b); c.appendChild(a);
    if (x.iwk){ var w = el("p", "fp-iwk"), l = el("a", null, "Ways of knowing"); l.href = x.lab + "#ways-of-knowing"; l.setAttribute("aria-label", "Ways of knowing in the " + x.title); w.appendChild(l); c.appendChild(w); }
    if (s.who === "teacher") c.appendChild(teacher(x)); return c;
  }
  function render(){
    document.querySelectorAll(".fp-g button").forEach(function(b){ b.setAttribute("aria-pressed", String(+b.dataset.g === s.g)); });
    document.querySelectorAll(".fp-who button").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.w === s.who)); });
    if (!data) return;
    var U = units(), q = s.q.trim().toLowerCase(), hit = labs.filter(function(x){ return q ? q.split(/\s+/).every(function(w){ return x.hay.indexOf(w) > -1; }) : x.grade === s.g && (s.u < 0 || x.unit === U[s.u].name); });
    $("fp-h").textContent = q ? "Search results" : "Science " + s.g + (s.u < 0 ? "" : ": " + U[s.u].short);
    var ul = $("fp-units"); ul.hidden = !!q; ul.style.display = q ? "none" : ""; ul.textContent = "";
    U.forEach(function(u, i){ var b = el("button", "fp-u"); b.type = "button"; b.style.setProperty("--t", TINT[u.theme]); b.setAttribute("aria-pressed", String(i === s.u)); b.title = u.name; b.appendChild(pic(u.pic)); b.appendChild(document.createTextNode(u.short)); b.addEventListener("click", function(){ set({u:i}); ul.children[i].focus(); }); ul.appendChild(b); });
    var al = el("button", "fp-all", "Show all topics"); al.type = "button"; al.setAttribute("aria-pressed", String(s.u < 0)); al.addEventListener("click", function(){ set({u:-1}); ul.lastChild.focus(); }); ul.appendChild(al);
    $("fp-n").textContent = q ? (hit.length ? hit.length + (hit.length === 1 ? " lab matches" : " labs match") + " in Science 7, 8 and 9" : "No labs match. Try a shorter word, like atom or rock, or a code like F2.") : hit.length + (hit.length === 1 ? " lab" : " labs") + (s.u < 0 ? " in teaching order" : " in this topic");
    var box = $("fp-cards"); box.className = "fp-cards" + (hit.length < 4 ? " few" : ""); box.textContent = ""; hit.forEach(function(x){ box.appendChild(card(x)); });
    var mo = $("fp-more"), M = F.more, on = !!M && (q ? q === "zperiod" : s.u > -1 && hit.some(function(x){ return x.card.more; })); mo.hidden = !on; mo.textContent = "";
    if (on){ var mt = el("div"), ml = el("a", null, M.links[0][0]); mt.appendChild(el("h3", null, M.title)); mt.appendChild(el("p", null, s.who === "teacher" ? M.teacher : M.text)); ml.href = M.links[0][1]; ml.target = "_blank"; ml.rel = "noopener"; ml.appendChild(el("small", null, "opens in a new tab")); mo.appendChild(mt); mo.appendChild(ml); }
  }
  document.querySelectorAll(".fp-g button").forEach(function(b){ b.addEventListener("click", function(){ $("fp-q").value = ""; set({g:+b.dataset.g, u:+b.dataset.g === 8 ? 1 : 0, q:""}); $("find").scrollIntoView(); }); });
  document.querySelectorAll("[data-w]").forEach(function(b){ b.addEventListener("click", function(){ set({who:b.dataset.w}); if (b.hasAttribute("data-jump")) $("find").scrollIntoView(); }); });
  $("fp-q").addEventListener("input", function(){ s.q = this.value; render(); });
  function go(d){ data = d; labs = group(); render(); }
  if (F.index) go(F.index); else fetch("/assets/labs.json").then(function(r){ return r.json(); }).then(go, function(){ $("fp-n").textContent = "The lab list did not load. Use the Science 7, 8 and 9 links under Planning a lesson."; });
  render();
})();
