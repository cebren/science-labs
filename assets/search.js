(function(){
  var list = document.getElementById("find-list"), q = document.getElementById("find-q"), count = document.getElementById("find-count");
  if (!list) return;
  var head = document.querySelector(".site-head");
  function hh(){ if (head) document.documentElement.style.setProperty("--head-h", (getComputedStyle(head).position === "sticky" ? head.offsetHeight : 0) + "px"); }
  hh(); window.addEventListener("resize", hh);
  var data = null, grade = "all", query = "";
  try { var s = localStorage.getItem("cf-find-grade"); if (["all","7","8","9"].indexOf(s) > -1) grade = s; } catch(e) {}
  var h = (location.hash || "").replace("#","");
  if (/^find-science-[789]$/.test(h)) grade = h.slice(-1);
  function el(tag, cls, text){ var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function hay(l){ return [l.title,l.topic,l.code,"science "+l.grade,l.unit,l.understanding,l.outcome].concat((l.K||[]).map(function(x){return x.code+" "+x.text;}),(l.S||[]).map(function(x){return x.code+" "+x.text;})).join(" ").toLowerCase(); }
  function matches(l){ if (!query) return true; var t = l._h || (l._h = hay(l)); return query.split(/\s+/).every(function(w){ return t.indexOf(w) > -1; }); }
  function btn(href, label, cls, attrs){ var a = el("a","fbtn" + (cls ? " " + cls : ""), label); a.href = href; if (attrs) for (var k in attrs) a.setAttribute(k, attrs[k]); return a; }
  function stmts(l){
    var d = el("details"); d.appendChild(el("summary",null,"Curriculum statements (" + ((l.K||[]).length + (l.S||[]).length) + ")"));
    var ul = el("ul","stmts");
    [["Knowledge",l.K||[]],["Skills and procedures",l.S||[]]].forEach(function(p){
      if (!p[1].length) return;
      ul.appendChild(el("li","stmt-h",p[0]));
      p[1].forEach(function(x){ var li = el("li"); li.appendChild(el("code",null,x.code)); li.appendChild(el("span",null,x.text)); ul.appendChild(li); });
    });
    d.appendChild(ul); return d;
  }
  function card(l){
    var ready = !!l.lab;
    var c = el("article","lab" + (ready ? "" : " pending"));
    var t = el("div","tile"); t.setAttribute("aria-hidden","true");
    t.appendChild(el("span","tcode",l.code)); t.appendChild(el("span","sym",l.symbol || (l.topic||"").slice(0,2))); t.appendChild(el("span","tg",String(l.grade)));
    var b = el("div","lab-body");
    var hd = el("h3"); if (ready){ var a = el("a",null,l.title || l.topic); a.href = l.lab; hd.appendChild(a); } else hd.textContent = l.topic; b.appendChild(hd);
    if (ready && l.title && l.title !== l.topic) b.appendChild(el("p","fmeta",l.code + " · " + l.topic));
    b.appendChild(el("p","und",l.understanding));
    var acts = el("div","acts");
    if (ready){
      acts.appendChild(btn(l.lab,"Open the lab","primary"));
      if (l.deck) acts.appendChild(btn(l.deck,"Slide deck"));
      if (l.pptx) acts.appendChild(btn(l.pptx,"PowerPoint / Google Slides",null,{download:""}));
      if (l.iwk) acts.appendChild(btn(l.lab + "#ways-of-knowing","Ways of knowing","iwk"));
    } else acts.appendChild(el("span","soon","Coming soon"));
    b.appendChild(acts); b.appendChild(stmts(l));
    c.appendChild(t); c.appendChild(b); return c;
  }
  function render(){
    if (!data) return;
    list.textContent = ""; var shown = 0;
    [7,8,9].forEach(function(g){
      if (grade !== "all" && String(g) !== grade) return;
      var items = data.labs.filter(function(l){ return l.grade === g && matches(l); });
      if (!items.length) return;
      var sec = el("section","fgrade g" + g);
      var gh = el("div","fgrade-head"); gh.appendChild(el("h3",null,"Science " + g)); gh.appendChild(el("span",null,items.length + (items.length === 1 ? " understanding" : " understandings"))); sec.appendChild(gh);
      data.units.filter(function(u){ return u.grade === g; }).forEach(function(u){
        var ui = items.filter(function(l){ return l.unit === u.name; }).sort(function(a,b){ return (a.seq||0) - (b.seq||0); });
        if (!ui.length) return;
        var us = el("div","funit"); us.appendChild(el("h4",null,u.name));
        var cs = el("div","labs"); ui.forEach(function(l){ cs.appendChild(card(l)); shown++; });
        us.appendChild(cs); sec.appendChild(us);
      });
      list.appendChild(sec);
    });
    count.textContent = shown ? (shown + (shown === 1 ? " understanding" : " understandings") + (query ? " match “" + query + "”" : "")) : "";
    if (!shown){ var e = el("div","fempty"); e.appendChild(el("b",null,"No labs match")); e.appendChild(el("span",null,"Try a shorter word, a code like F2, or set the grade back to All.")); list.appendChild(e); }
  }
  var bs = document.querySelectorAll("#find-grade button");
  function press(){ bs.forEach(function(x){ x.setAttribute("aria-pressed", x.dataset.g === grade ? "true" : "false"); }); }
  bs.forEach(function(b){ b.addEventListener("click", function(){ grade = b.dataset.g; try { localStorage.setItem("cf-find-grade", grade); } catch(e) {} press(); render(); }); });
  press();
  var timer; q.addEventListener("input", function(){ clearTimeout(timer); timer = setTimeout(function(){ query = q.value.trim().toLowerCase(); render(); }, 120); });
  fetch("/assets/labs.json").then(function(r){ return r.json(); }).then(function(d){ data = d; render(); })
    .catch(function(){ list.textContent = ""; var e = el("div","fempty"); e.appendChild(el("b",null,"Search could not load")); e.appendChild(el("span",null,"Use the grade pages above to browse every lab.")); list.appendChild(e); });
})();
