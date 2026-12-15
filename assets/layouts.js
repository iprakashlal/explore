/* Site Layouts: fully separate page structures for the portfolio template.
   Source of truth: src/fx/layouts.js (synced to templates as assets/layouts.js).

   Each kit renders the same content (hero, about, skills, work, projects, learning, contact)
   with its own structure, CSS and signature interaction:
     render(c, h) → HTML        init(root, c, h) → cleanup function (optional)
   h (from the template): esc, rich, safeUrl, imgUrl, mo(key,color,size,extra), photo(key,w),
   pimg(key,alt,w,cls), itemImg(item,key,alt,w,cls), copy(text), motion, signal (AbortSignal). */
(function (root) {
  "use strict";
  /* A text as the letters a reader sees: a consonant stays with its vowel signs and conjuncts (Hindi, Tamil, Bengali…),
     and an emoji with its parts, so letter-by-letter effects never tear a word apart. */
  var chars = window.SiteChars || (window.SiteChars = function (s) {
    s = String(s == null ? "" : s); var seg = null, out = [], mark = null, join = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u200D]$/;
    try { if (window.Intl && Intl.Segmenter) seg = Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s), function (x) { return x.segment; }); } catch (e) {}
    if (!seg) seg = s.match(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\s\S]/g) || [];
    try { mark = new RegExp("^[\\p{M}\\u200C\\u200D]", "u"); } catch (e) { mark = /^[\u0300-\u036F\u0900-\u0903\u093A-\u094F\u200C\u200D]/; }
    seg.forEach(function (g) { var n = out.length; if (n && (mark.test(g) || join.test(out[n - 1]))) out[n - 1] += g; else out.push(g); });
    return out;
  });
  var K = {};
  function on(c, id) { return c.sections.some(function (s) { return s.id === id && s.visible; }); }
  // The social wall, kind words and the message form are placed by the page around the contact panel, so they are not in these menus.
  function navOf(c) { return c.sections.filter(function (s) { return s.visible && s.id !== "contact" && !/^(wall|testimonials|message)$/.test(s.id) && (s.id !== "projects" || c.projects.items.length); }); }
  /** Projects to show: the real ones, or (with none yet) the work entries as case studies. */
  function projectsOf(c) {
    if (c.projects.items.length) return c.projects.items.map(function (p) { return { title: p.title, body: p.body, tags: p.tags || [], url: p.url, linkLabel: p.linkLabel, image: p.image }; });
    return c.work.items.map(function (w) { return { title: w.title, body: w.org + (w.bullets[0] ? " — " + w.bullets[0] : ""), tags: [w.period], image: w.image }; });
  }
  function paras(h, s) { return String(s || "").split(/\n\s*\n/).map(function (p) { return "<p>" + h.rich(p) + "</p>"; }).join(""); }
  function links(h, c, cls) { return c.contact.links.map(function (l) { return '<a class="' + (cls || "") + '" href="' + h.esc(h.safeUrl(l.url)) + '" target="_blank" rel="noopener">' + h.esc(l.label) + " ↗</a>"; }).join(""); }
  function mail(h, c, cls) { return c.contact.email ? '<button type="button" class="' + (cls || "") + '" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.email) + "</button>" : ""; }
  function name(c) { return (c.hero.firstName + " " + c.hero.lastName).trim(); }
  function bindCopy(root, h) { root.querySelectorAll("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { h.copy(b.getAttribute("data-copy")); }); }); }
  function inView(els, fn, opt) {
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { fn(e, true); }); return function () {}; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.target, e.isIntersecting, e); }); }, opt || { threshold: 0.2 });
    els.forEach(function (e) { io.observe(e); });
    return function () { io.disconnect(); };
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  /** A word the layout shows (menu buttons, hints): the owner's wording from content.labels, or the default. */
  // A word the layout writes itself, from Menu & order → Page layout labels: a click on it in the editor's preview opens that box.
  function L(h, k, d) { return '<span data-edit="labels.' + k + '">' + h.esc((h.lab && h.lab(k, d)) || d) + "</span>"; }
  /** The owner's logo icon before the name in a header, when it is switched on for the menu. */
  function ic(h) { return h.logoIc ? h.logoIc() : ""; }

  /* =====================================================================
     1. SOLARE: type specimen. Pointer-reactive letter spacing, hover-reveal images.
     ===================================================================== */
  K.solare = {
    name: "Type specimen",
    css: [
      ".k-solare{--pad:clamp(20px,5vw,72px)}",
      ".ks-top{position:fixed;inset:0 0 auto;z-index:50;display:flex;justify-content:space-between;align-items:center;padding:18px var(--pad);font-size:12px;letter-spacing:.24em;text-transform:uppercase;mix-blend-mode:difference;color:#fff}",
      ".ks-top a{color:inherit;text-decoration:none}.ks-top nav{display:flex;gap:26px}",
      "@media(max-width:760px){.ks-top nav{display:none}}",
      ".ks-hero{min-height:100svh;display:grid;place-items:center;text-align:center;position:relative;overflow:hidden;padding:120px var(--pad) 80px}",
      ".ks-sun{position:absolute;width:min(62vw,620px);aspect-ratio:1;border-radius:50%;overflow:hidden;opacity:.55;filter:saturate(1.2);box-shadow:0 0 140px 40px color-mix(in srgb,var(--c1) 45%,transparent)}",
      ".ks-sun img{width:100%;height:100%;object-fit:cover;animation:ksspin 90s linear infinite}",
      "@keyframes ksspin{to{transform:rotate(360deg) scale(1.15)}}",
      ".ks-name{position:relative;font-family:var(--fd);font-size:clamp(54px,13vw,210px);line-height:.9;font-weight:400;text-transform:uppercase;--ls:.32em;letter-spacing:var(--ls);margin-right:calc(var(--ls)*-1);transition:letter-spacing .25s}",
      ".ks-name i{display:block;font-style:italic;text-transform:none;letter-spacing:-.02em;margin:0;color:var(--c1)}",
      ".ks-role{position:relative;max-width:520px;margin:28px auto 0;font-size:17px;color:var(--soft)}",
      ".ks-hint{position:absolute;bottom:26px;left:50%;translate:-50% 0;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--soft)}",
      ".ks-hint::after{content:'';display:block;width:1px;height:42px;background:currentColor;margin:10px auto 0;animation:kshint 2s ease-in-out infinite;transform-origin:top}",
      "@keyframes kshint{50%{transform:scaleY(.3)}}",
      ".ks-sec{padding:clamp(80px,12vw,160px) var(--pad);border-top:1px solid var(--line)}",
      ".ks-lab{display:flex;justify-content:space-between;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:var(--soft);margin-bottom:48px}",
      ".ks-big{font-family:var(--fd);font-size:clamp(34px,6.4vw,96px);line-height:1;letter-spacing:-.02em;font-weight:400;max-width:15ch}",
      ".ks-big em{color:var(--c1)}",
      ".ks-cols{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,6vw,96px);margin-top:56px;color:var(--soft);font-size:17px;line-height:1.7}",
      ".ks-cols p+p{margin-top:1em}",
      ".ks-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));border-top:1px solid var(--line);margin-top:72px}",
      ".ks-nums div{padding:28px 0;border-bottom:1px solid var(--line)}",
      ".ks-nums b{display:block;font-family:var(--fd);font-weight:400;font-size:clamp(56px,8vw,120px);line-height:1;color:var(--text)}",
      ".ks-nums span{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}",
      ".ks-weights{display:grid;grid-template-columns:repeat(3,1fr);border-left:1px solid var(--line)}",
      ".ks-w{border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:28px;min-height:230px;display:flex;flex-direction:column;justify-content:space-between;transition:background .4s,color .4s;cursor:default}",
      ".ks-w h3{font-family:var(--fd);font-weight:400;font-size:clamp(30px,3.6vw,52px);line-height:1;transition:letter-spacing .5s}",
      ".ks-w p{color:var(--soft);font-size:15px;transition:color .4s}.ks-w small{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}",
      ".ks-w:hover{background:var(--c1);color:var(--on-c1)}.ks-w:hover p,.ks-w:hover small{color:inherit}.ks-w:hover h3{letter-spacing:.08em}",
      "@media(max-width:760px){.ks-weights{grid-template-columns:1fr}.ks-cols{grid-template-columns:1fr}}",
      ".ks-rows{list-style:none;padding:0;margin:0;border-top:1px solid var(--line)}",
      ".ks-row{display:grid;grid-template-columns:150px 1fr auto;gap:24px;align-items:baseline;padding:30px 0;border-bottom:1px solid var(--line);position:relative}",
      ".ks-row h3{font-family:var(--fd);font-weight:400;font-size:clamp(28px,4vw,58px);line-height:1;transition:transform .5s cubic-bezier(.2,.8,.2,1),color .3s}",
      ".ks-row:hover h3{transform:translateX(18px);color:var(--c1)}",
      ".ks-row span,.ks-row small{color:var(--soft);font-size:13px;letter-spacing:.12em;text-transform:uppercase}",
      "@media(max-width:760px){.ks-row{grid-template-columns:1fr}}",
      ".ks-float{position:fixed;left:0;top:0;width:300px;aspect-ratio:4/5;pointer-events:none;z-index:40;border-radius:6px;overflow:hidden;opacity:0;scale:.6;transition:opacity .35s,scale .45s cubic-bezier(.2,.8,.2,1)}",
      ".ks-float.on{opacity:1;scale:1}.ks-float img,.ks-float span{width:100%;height:100%;object-fit:cover;display:block}",
      ".ks-end{text-align:center}.ks-end .ks-big{margin:0 auto}",
      ".ks-mail{margin-top:42px;font:inherit;font-family:var(--fd);font-size:clamp(22px,3vw,40px);background:none;border:0;border-bottom:1px solid currentColor;color:var(--c1);cursor:pointer;padding:4px 0}",
      ".ks-links{display:flex;gap:28px;justify-content:center;margin-top:32px;flex-wrap:wrap}.ks-links a{color:var(--soft);font-size:13px;letter-spacing:.2em;text-transform:uppercase;text-decoration:none}",
      ".ks-foot{display:flex;justify-content:space-between;padding:26px var(--pad);font-size:12px;color:var(--soft);letter-spacing:.1em;border-top:1px solid var(--line)}",
    ].join("\n"),
    render: function (c, h) {
      var H = c.hero, A = c.about, i = 0;
      var spaced = h.esc(H.firstName).split("").join("");
      var out = '<header class="ks-top"><a href="#top">' + ic(h) + h.esc(c.brand.logoText) + "</a><nav>" + navOf(c).map(function (s) { return '<a href="#' + s.id + '">' + h.esc(s.navLabel) + "</a>"; }).join("") + '</nav><a href="#contact">' + h.esc(c.brand.contactLabel) + "</a></header><main id=\"top\">";
      out += '<section class="ks-hero"><div class="ks-sun">' + (h.heroPic ? '<img src="' + h.esc(h.heroPic) + '" alt="">' : h.pimg(0, "", 1000)) + '</div><div><h1 class="ks-name" data-fx-text>' + spaced + "<i>" + h.esc(H.lastName) + "</i></h1>" + '<p class="ks-role">' + h.rich(H.role) + '</p></div><span class="ks-hint">' + L(h, "scrollHint", "Scroll to discover") + '</span></section>';
      if (on(c, "about")) out += '<section class="ks-sec" id="about"><div class="ks-lab"><span>' + h.esc(A.eyebrow) + "</span><span>01</span></div><h2 class=\"ks-big\">" + h.rich(A.storyHeading || A.title) + '</h2><div class="ks-cols"><div>' + paras(h, A.story) + "</div><div><p>" + h.rich(A.quote) + "</p><p>" + A.facts.map(function (f) { return "<b>" + h.esc(f.k) + "</b> · " + h.esc(f.v); }).join("<br>") + '</p></div></div><div class="ks-nums">' + A.stats.concat(H.meta.map(function (m) { return { value: m.value, suffix: "", label: m.label }; })).map(function (s) { return "<div><b>" + h.esc(s.value) + h.esc(s.suffix || "") + "</b><span>" + h.esc(s.label) + "</span></div>"; }).join("") + "</div></section>";
      if (on(c, "skills")) out += '<section class="ks-sec" id="skills"><div class="ks-lab"><span>' + h.esc(c.skills.eyebrow) + '</span><span>02</span></div><h2 class="ks-big" style="margin-bottom:56px">' + h.rich(c.skills.title) + '</h2><div class="ks-weights">' + c.skills.items.map(function (s) { return '<div class="ks-w"><small>' + h.esc(s.tag) + "</small><h3>" + h.esc(s.title) + "</h3><p>" + h.esc(s.body) + "</p></div>"; }).join("") + "</div></section>";
      if (on(c, "work")) out += '<section class="ks-sec" id="work"><div class="ks-lab"><span>' + h.esc(c.work.eyebrow) + '</span><span>03</span></div><h2 class="ks-big" style="margin-bottom:56px">' + h.rich(c.work.title) + '</h2><ul class="ks-rows">' + c.work.items.map(function (w) { return '<li class="ks-row" data-img="' + (i++) + '"><span>' + h.esc(w.period) + "</span><h3>" + h.esc(w.title) + "</h3><small>" + h.esc(w.org) + "</small></li>"; }).join("") + (on(c, "projects") ? c.projects.items.map(function (p) { return '<li class="ks-row" data-img="' + (i++) + '"><span>' + L(h, "project", "Project") + '</span><h3>' + h.esc(p.title) + "</h3><small>" + h.esc((p.tags || []).join(" · ")) + "</small></li>"; }).join("") : "") + "</ul></section>";
      if (on(c, "learning")) out += '<section class="ks-sec" id="learning"><div class="ks-lab"><span>' + h.esc(c.learning.eyebrow) + '</span><span>04</span></div><ul class="ks-rows">' + c.learning.items.map(function (l) { return '<li class="ks-row"><span>' + h.esc(l.period) + "</span><h3>" + h.esc(l.title) + "</h3><small>" + h.esc(l.sub) + "</small></li>"; }).join("") + "</ul></section>";
      if (on(c, "contact")) out += '<section class="ks-sec ks-end" id="contact"><div class="ks-lab"><span>' + h.esc(c.contact.eyebrow) + '</span><span>05</span></div><h2 class="ks-big">' + h.rich(c.contact.title) + "</h2>" + mail(h, c, "ks-mail") + '<div class="ks-links">' + links(h, c) + "</div></section>";
      out += '</main><footer class="ks-foot"><span>' + h.esc(c.contact.footerLeft) + "</span><span>" + h.esc(c.contact.footerRight) + '</span></footer><div class="ks-float" aria-hidden="true"></div>';
      return out;
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var name = root.querySelector(".ks-name"), hero = root.querySelector(".ks-hero"), fl = root.querySelector(".ks-float");
      var sig = { signal: h.signal };
      if (h.motion && name) hero.addEventListener("pointermove", function (e) {
        var r = name.getBoundingClientRect(), d = Math.min(1, Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) / (innerWidth * 0.6));
        name.style.setProperty("--ls", (0.05 + d * 0.4).toFixed(3) + "em");
      }, sig);
      var x = 0, y = 0, tx = 0, ty = 0, run = false, imgs = {};
      function loop() { x = lerp(x, tx, 0.15); y = lerp(y, ty, 0.15); fl.style.transform = "translate3d(" + (x + 24) + "px," + (y - 160) + "px,0) rotate(" + ((tx - x) * 0.04).toFixed(2) + "deg)"; if (run) requestAnimationFrame(loop); }
      root.querySelectorAll(".ks-row[data-img]").forEach(function (row) {
        row.addEventListener("pointerenter", function (e) {
          var k = +row.getAttribute("data-img"); if (!imgs[k]) imgs[k] = h.pimg(k, "", 600);
          fl.innerHTML = imgs[k]; fl.classList.add("on"); tx = x = e.clientX; ty = y = e.clientY; if (!run && h.motion) { run = true; loop(); }
        }, sig);
        row.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; if (!h.motion) fl.style.transform = "translate3d(" + (tx + 24) + "px," + (ty - 160) + "px,0)"; }, sig);
        row.addEventListener("pointerleave", function () { fl.classList.remove("on"); run = false; }, sig);
      });
    },
  };

  /* =====================================================================
     2. TECH LEAD: sticky profile sidebar + dashboard. Active-section tracking, live clock, sparklines.
     ===================================================================== */
  K["tech-lead"] = {
    name: "Profile dashboard",
    css: [
      ".k-tech-lead{display:grid;grid-template-columns:minmax(260px,340px) 1fr;min-height:100vh;max-width:1360px;margin:0 auto}",
      "@media(max-width:900px){.k-tech-lead{grid-template-columns:1fr}}",
      ".kt-side{position:sticky;top:0;height:100vh;padding:40px 32px;display:flex;flex-direction:column;gap:22px;border-right:1px solid var(--line)}",
      "@media(max-width:900px){.kt-side{position:relative;height:auto;border-right:0;border-bottom:1px solid var(--line)}}",
      ".kt-av{width:92px;height:92px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 4px var(--surface),0 0 0 5px var(--line)}",
      ".kt-av img,.kt-av span{width:100%;height:100%;object-fit:cover}",
      ".kt-side h1{font-family:var(--fd);font-size:28px;line-height:1.1;letter-spacing:-.02em}",
      ".kt-side p{color:var(--soft);font-size:15px}",
      ".kt-status{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--soft)}.kt-status i{width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 #22c55e;animation:ktping 2s infinite}",
      "@keyframes ktping{70%{box-shadow:0 0 0 8px transparent}}",
      ".kt-nav{display:flex;flex-direction:column;gap:2px;margin-top:8px}",
      ".kt-nav a{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;color:var(--soft);text-decoration:none;font-size:15px;transition:background .2s,color .2s}",
      ".kt-nav a::before{content:'';width:14px;height:1px;background:currentColor;transition:width .3s}",
      ".kt-nav a.on{color:var(--text);background:var(--surface)}.kt-nav a.on::before{width:28px;background:var(--c1)}",
      ".kt-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto}.kt-links a,.kt-links button{font:inherit;font-size:13px;padding:7px 12px;border-radius:999px;border:1px solid var(--line);color:var(--text);background:none;text-decoration:none;cursor:pointer}",
      ".kt-links a:hover,.kt-links button:hover{border-color:var(--c1);color:var(--c1)}",
      ".kt-main{padding:56px clamp(20px,4vw,64px);display:flex;flex-direction:column;gap:96px;min-width:0}",
      ".kt-hero h2{font-family:var(--fd);font-size:clamp(34px,4.6vw,64px);line-height:1.05;letter-spacing:-.035em;max-width:18ch}",
      ".kt-hero h2 em{color:var(--c1);font-style:normal}",
      ".kt-strip{display:flex;gap:14px;margin-top:40px}",
      ".kt-strip figure{flex:1;margin:0;aspect-ratio:3/4;border-radius:14px;overflow:hidden;transition:transform .5s cubic-bezier(.2,.8,.2,1),flex .5s}",
      ".kt-strip figure:nth-child(odd){transform:rotate(-2.5deg)}.kt-strip figure:nth-child(even){transform:rotate(2deg) translateY(12px)}",
      ".kt-strip figure:hover{transform:none;flex:1.6}.kt-strip img,.kt-strip span{width:100%;height:100%;object-fit:cover}",
      "@media(max-width:700px){.kt-strip figure:nth-child(n+4){display:none}}",
      ".kt-h{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:24px}",
      ".kt-h h3{font-family:var(--fd);font-size:26px;letter-spacing:-.02em}.kt-h span{color:var(--soft);font-size:14px}",
      ".kt-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}",
      ".kt-stat{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:20px;position:relative;overflow:hidden}",
      ".kt-stat small{color:var(--soft);font-size:13px}.kt-stat b{display:block;font-family:var(--fd);font-size:44px;letter-spacing:-.03em;margin:6px 0}",
      ".kt-stat em{font-style:normal;font-size:13px;font-weight:700;color:#16a34a}",
      ".kt-spark{width:100%;height:46px;margin-top:8px}.kt-spark path{fill:none;stroke:var(--c1);stroke-width:2;stroke-dasharray:400;stroke-dashoffset:400;transition:stroke-dashoffset 1.6s ease}",
      ".kt-spark .area{fill:color-mix(in srgb,var(--c1) 14%,transparent);stroke:none;opacity:0;transition:opacity 1s .8s}",
      ".kt-stat.in .kt-spark path{stroke-dashoffset:0}.kt-stat.in .kt-spark .area{opacity:1}",
      ".kt-skills{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}",
      ".kt-skill{display:flex;gap:14px;align-items:flex-start;padding:16px;border-radius:14px;border:1px solid var(--line)}",
      ".kt-skill .shp{flex:none}.kt-skill h4{font-size:16px}.kt-skill p{color:var(--soft);font-size:14px}",
      ".kt-work{list-style:none;margin:0;padding:0;counter-reset:w}",
      ".kt-job{display:grid;grid-template-columns:52px 1fr auto;gap:18px;padding:22px 0;border-top:1px solid var(--line);align-items:start}",
      ".kt-logo{width:52px;height:52px;border-radius:12px;display:grid;place-items:center;font-family:var(--fd);font-weight:800;font-size:20px;color:var(--on-c1);background:var(--c1)}",
      ".kt-job:nth-child(3n+2) .kt-logo{background:var(--c2)}.kt-job:nth-child(3n) .kt-logo{background:var(--c3);color:var(--text)}",
      ".kt-job h4{font-size:18px}.kt-job p{color:var(--soft);font-size:15px}.kt-job ul{margin:8px 0 0 18px;color:var(--soft);font-size:14px}.kt-job time{color:var(--soft);font-size:13px;white-space:nowrap}",
      ".kt-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}",
      ".kt-proj{border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--surface);text-decoration:none;color:inherit;display:flex;flex-direction:column}",
      ".kt-proj figure{margin:0;aspect-ratio:16/10;overflow:hidden}.kt-proj img,.kt-proj figure span{width:100%;height:100%;object-fit:cover;transition:transform .6s}",
      ".kt-proj:hover img{transform:scale(1.05)}.kt-proj div{padding:16px}.kt-proj h4{font-size:17px}.kt-proj p{color:var(--soft);font-size:14px;margin-top:4px}",
      ".kt-badges{display:flex;flex-wrap:wrap;gap:12px}.kt-badge{display:flex;gap:12px;align-items:center;padding:12px 16px 12px 12px;border-radius:999px;background:var(--surface);border:1px solid var(--line)}",
      ".kt-badge b{display:block;font-size:14px}.kt-badge span{font-size:12px;color:var(--soft)}",
      ".kt-cta{border-radius:22px;padding:36px;background:var(--deep);color:var(--on-deep)}.kt-cta h3{font-family:var(--fd);font-size:clamp(26px,3vw,40px);letter-spacing:-.02em}",
      ".kt-cta p{opacity:.75;margin:10px 0 20px}.kt-cta button{font:inherit;font-weight:700;padding:12px 18px;border-radius:12px;border:0;background:var(--c1);color:var(--on-c1);cursor:pointer}",
    ].join("\n"),
    render: function (c, h) {
      var H = c.hero, A = c.about;
      var av = h.heroPic ? '<img src="' + h.esc(h.heroPic) + '" alt="' + h.esc(name(c)) + '">' : h.pimg(0, "", 300);
      var out = '<aside class="kt-side"><div class="kt-av">' + av + '</div><div><h1>' + h.esc(name(c)) + "</h1><p>" + h.esc(H.eyebrow) + '</p></div><span class="kt-status"><i></i><span data-clock>' + L(h, "available", "Available") + '</span></span><nav class="kt-nav">' + navOf(c).map(function (s) { return '<a href="#' + s.id + '" data-nav="' + s.id + '">' + h.esc(s.navLabel) + "</a>"; }).join("") + (on(c, "contact") ? '<a href="#contact" data-nav="contact">' + h.esc(c.brand.contactLabel) + "</a>" : "") + '</nav><div class="kt-links">' + links(h, c) + mail(h, c) + "</div></aside><main class=\"kt-main\" id=\"top\">";
      out += '<section class="kt-hero"><h2 data-fx-text>' + h.rich(H.role) + '</h2><div class="kt-strip">' + [0, 1, 2, 3, 4].map(function (k) { return "<figure>" + h.pimg(k, "", 500) + "</figure>"; }).join("") + "</div></section>";
      if (on(c, "about")) {
        var stats = A.stats.map(function (s) { return { v: +s.value || 0, suf: s.suffix || "", l: s.label }; }).concat(H.meta.filter(function (m) { return /\d/.test(m.value); }).map(function (m) { return { v: parseFloat(m.value) || 0, suf: String(m.value).replace(/[\d.]/g, ""), l: m.label }; }));
        out += '<section id="about"><div class="kt-h"><h3>' + h.esc(A.eyebrow) + "</h3><span>" + h.esc(A.lede) + '</span></div><div class="kt-stats">' + stats.map(function (s, i) {
          var pts = [], v = 10; for (var k = 0; k < 12; k++) { v = Math.max(4, Math.min(40, v + ((k * 7 + i * 13) % 11) - 3)); pts.push([k * 18, 46 - v]); }
          var d = "M" + pts.map(function (p) { return p.join(" "); }).join("L");
          return '<div class="kt-stat"><small>' + h.esc(s.l) + '</small><b data-to="' + s.v + '" data-suf="' + h.esc(s.suf) + '">0</b><em>↑ ' + (12 + i * 9) + '%</em><svg class="kt-spark" viewBox="0 0 198 46" preserveAspectRatio="none"><path class="area" d="' + d + 'L198 46L0 46Z"/><path d="' + d + '"/></svg></div>';
        }).join("") + '</div><div style="margin-top:28px;color:var(--soft);max-width:70ch;font-size:17px;line-height:1.7">' + paras(h, A.story) + "</div></section>";
      }
      if (on(c, "skills")) out += '<section id="skills"><div class="kt-h"><h3>' + h.esc(c.skills.eyebrow) + "</h3><span>" + h.esc(c.skills.title) + '</span></div><div class="kt-skills">' + c.skills.items.map(function (s) { return '<div class="kt-skill">' + h.mo(s.shape, "var(--" + (s.color === "surface" || s.color === "deep" ? "c1" : s.color) + ")", 36) + "<div><h4>" + h.esc(s.title) + "</h4><p>" + h.esc(s.detail) + "</p></div></div>"; }).join("") + "</div></section>";
      if (on(c, "work")) out += '<section id="work"><div class="kt-h"><h3>' + h.esc(c.work.eyebrow) + '</h3></div><ol class="kt-work">' + c.work.items.map(function (w) { return '<li class="kt-job"><span class="kt-logo">' + h.esc((w.org || "?").trim()[0]) + "</span><div><h4>" + h.esc(w.title) + "</h4><p>" + h.esc(w.org) + (w.orgNote ? " · " + h.esc(w.orgNote) : "") + "</p>" + (w.bullets.length ? "<ul>" + w.bullets.map(function (b) { return "<li>" + h.esc(b) + "</li>"; }).join("") + "</ul>" : "") + "</div><time>" + h.esc(w.period) + "</time></li>"; }).join("") + "</ol></section>";
      if (on(c, "projects")) { var pr = projectsOf(c); out += '<section id="projects"><div class="kt-h"><h3>' + h.esc(c.projects.title) + "</h3><span>" + h.esc(c.projects.lede) + '</span></div><div class="kt-projects">' + pr.map(function (p, i) { return '<a class="kt-proj" ' + (p.url ? 'href="' + h.esc(h.safeUrl(p.url)) + '" target="_blank" rel="noopener"' : "") + "><figure>" + h.itemImg(p, i + 2, p.title, 700) + "</figure><div><h4>" + h.esc(p.title) + "</h4><p>" + h.esc(p.body) + "</p></div></a>"; }).join("") + "</div></section>"; }
      if (on(c, "learning")) out += '<section id="learning"><div class="kt-h"><h3>' + h.esc(c.learning.title) + '</h3></div><div class="kt-badges">' + c.learning.items.map(function (l) { return '<div class="kt-badge">' + h.mo(l.shape, "var(--c1)", 34) + "<div><b>" + h.esc(l.title) + "</b><span>" + h.esc(l.sub) + " · " + h.esc(l.period) + "</span></div></div>"; }).join("") + "</div></section>";
      if (on(c, "contact")) out += '<section id="contact" class="kt-cta"><h3>' + h.rich(c.contact.title) + "</h3><p>" + h.esc(c.contact.body) + "</p>" + (c.contact.email ? '<button type="button" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.copyLabel) + " · " + h.esc(c.contact.email) + "</button>" : "") + "</section>";
      return out + '<footer style="color:var(--soft);font-size:13px;display:flex;justify-content:space-between"><span>' + h.esc(c.contact.footerLeft) + "</span><span>" + h.esc(c.contact.footerRight) + "</span></footer></main>";
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var navs = root.querySelectorAll("[data-nav]"), clock = root.querySelector("[data-clock]");
      var stop1 = inView(Array.prototype.slice.call(root.querySelectorAll("main section[id]")), function (el, vis) {
        if (vis) navs.forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-nav") === el.id); });
      }, { rootMargin: "-45% 0px -50% 0px" });
      var stop2 = inView(Array.prototype.slice.call(root.querySelectorAll(".kt-stat")), function (el, vis) {
        if (!vis || el.classList.contains("in")) return; el.classList.add("in");
        var b = el.querySelector("b"), to = +b.getAttribute("data-to"), suf = b.getAttribute("data-suf"), t0 = performance.now();
        (function step(t) { var p = h.motion ? Math.min(1, (t - t0) / 1400) : 1; b.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); })(t0);
      });
      function tick() { if (clock) clock.textContent = ((h.lab && h.lab("availableAt", "")) || ((h.lab && h.lab("available", "")) || "Available") + " · {time} local").replace("{time}", new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })); }
      tick(); var iv = setInterval(tick, 20000);
      return function () { stop1(); stop2(); clearInterval(iv); };
    },
  };

  /* =====================================================================
     3. KINETIC NOIR: horizontal scroll track driven by vertical scroll.
     ===================================================================== */
  K["kinetic-noir"] = {
    name: "Horizontal reel",
    css: [
      ".kk-top{position:fixed;inset:0 0 auto;z-index:50;display:flex;justify-content:space-between;padding:18px 28px;font-family:var(--fd);text-transform:uppercase;letter-spacing:.06em;font-size:15px}",
      ".kk-top a{color:var(--text);text-decoration:none}",
      ".kk-pin{position:relative}.kk-view{position:sticky;top:0;height:100vh;overflow:hidden}",
      ".kk-track{display:flex;height:100%;will-change:transform}",
      ".kk-p{flex:none;height:100%;padding:90px 5vw 70px;display:flex;flex-direction:column;justify-content:center;border-right:1px solid var(--line);position:relative}",
      ".kk-hero{width:100vw}.kk-hero h1{font-family:var(--fd);text-transform:uppercase;font-size:clamp(70px,17vw,300px);line-height:.82;letter-spacing:-.02em}",
      ".kk-hero h1 span{display:block}.kk-hero h1 .o{color:transparent;-webkit-text-stroke:2px var(--text)}",
      ".kk-hero p{max-width:440px;margin-top:28px;font-size:18px;color:var(--soft)}",
      ".kk-tag{position:absolute;top:90px;left:5vw;font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--c1)}",
      ".kk-w{width:min(80vw,820px)}.kk-w h2{font-family:var(--fd);text-transform:uppercase;font-size:clamp(44px,7vw,110px);line-height:.9}",
      ".kk-w p{color:var(--soft);font-size:17px;max-width:52ch;margin-top:20px;line-height:1.6}",
      ".kk-num{font-family:var(--fd);font-size:clamp(120px,22vw,340px);line-height:.8;color:transparent;-webkit-text-stroke:1.5px var(--line);position:absolute;right:4vw;bottom:40px;pointer-events:none}",
      ".kk-job{width:min(86vw,980px);display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}",
      ".kk-job figure{margin:0;height:62vh;overflow:hidden;clip-path:inset(0 100% 0 0);transition:clip-path 1.1s cubic-bezier(.7,0,.2,1)}",
      ".kk-job.in figure{clip-path:inset(0 0 0 0)}.kk-job img,.kk-job figure span{width:100%;height:100%;object-fit:cover;scale:1.2}",
      ".kk-job h3{font-family:var(--fd);text-transform:uppercase;font-size:clamp(36px,5vw,76px);line-height:.9}",
      ".kk-job .org{color:var(--c1);font-size:14px;letter-spacing:.2em;text-transform:uppercase;margin:16px 0}",
      ".kk-job ul{color:var(--soft);margin-left:18px;line-height:1.6}",
      ".kk-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line);margin-top:30px;border:1px solid var(--line)}",
      ".kk-grid div{background:var(--bg);padding:22px;transition:background .3s,color .3s}.kk-grid div:hover{background:var(--c1);color:var(--on-c1)}",
      ".kk-grid h4{font-family:var(--fd);text-transform:uppercase;font-size:24px}.kk-grid p{font-size:14px;opacity:.75}",
      ".kk-end{width:100vw;align-items:flex-start}.kk-end h2{font-family:var(--fd);text-transform:uppercase;font-size:clamp(50px,10vw,170px);line-height:.85}",
      ".kk-end button{margin-top:30px;font:inherit;font-family:var(--fd);text-transform:uppercase;font-size:clamp(20px,3vw,36px);background:var(--c1);color:var(--on-c1);border:0;padding:16px 26px;cursor:pointer}",
      ".kk-end .lk{display:flex;gap:24px;margin-top:24px}.kk-end .lk a{color:var(--soft);text-transform:uppercase;letter-spacing:.14em;font-size:13px;text-decoration:none}",
      ".kk-bar{position:fixed;left:28px;right:28px;bottom:22px;z-index:50;display:flex;align-items:center;gap:16px;font-size:12px;letter-spacing:.2em;font-family:var(--fd)}",
      ".kk-bar i{flex:1;height:2px;background:var(--line);position:relative}.kk-bar i b{position:absolute;inset:0;background:var(--c1);transform-origin:0 50%;transform:scaleX(0)}",
      "@media(max-width:760px){.kk-view{position:relative;height:auto}.kk-track{flex-direction:column;transform:none!important}.kk-p{width:100%!important;height:auto;min-height:80vh;border-right:0;border-bottom:1px solid var(--line)}.kk-job{grid-template-columns:1fr}.kk-job figure{height:44vh;clip-path:none}.kk-grid{grid-template-columns:1fr 1fr}.kk-bar{display:none}}",
    ].join("\n"),
    render: function (c, h) {
      var H = c.hero, A = c.about, n = 0, panels = [];
      panels.push('<section class="kk-p kk-hero" id="top"><span class="kk-tag">' + h.esc(H.eyebrow) + '</span><h1 data-fx-text><span>' + h.esc(H.firstName) + '</span><span class="o">' + h.esc(H.lastName) + "</span></h1><p>" + h.rich(H.role) + "</p></section>");
      if (on(c, "about")) panels.push('<section class="kk-p kk-w" id="about"><span class="kk-tag">' + h.esc(A.eyebrow) + "</span><h2>" + h.rich(A.title) + "</h2>" + paras(h, A.story) + '<span class="kk-num">0' + (++n) + "</span></section>");
      if (on(c, "skills")) panels.push('<section class="kk-p kk-w" id="skills" style="width:min(92vw,1100px)"><span class="kk-tag">' + h.esc(c.skills.eyebrow) + "</span><h2>" + h.rich(c.skills.title) + '</h2><div class="kk-grid">' + c.skills.items.map(function (s) { return "<div><h4>" + h.esc(s.title) + "</h4><p>" + h.esc(s.detail) + "</p></div>"; }).join("") + '</div><span class="kk-num">0' + (++n) + "</span></section>");
      if (on(c, "work")) c.work.items.forEach(function (w, i) { panels.push('<section class="kk-p kk-job" ' + (i ? "" : 'id="work"') + "><figure>" + h.itemImg(w, i, w.title, 900) + '</figure><div><span class="kk-tag" style="position:static">' + h.esc(w.period) + "</span><h3>" + h.esc(w.title) + '</h3><p class="org">' + h.esc(w.org) + "</p>" + (w.bullets.length ? "<ul>" + w.bullets.map(function (b) { return "<li>" + h.esc(b) + "</li>"; }).join("") + "</ul>" : "") + "</div></section>"); });
      if (on(c, "projects") && c.projects.items.length) c.projects.items.forEach(function (p, i) { panels.push('<section class="kk-p kk-job" ' + (i ? "" : 'id="projects"') + "><figure>" + h.itemImg(p, i + 3, p.title, 900) + '</figure><div><span class="kk-tag" style="position:static">' + L(h, "project", "Project") + '</span><h3>' + h.esc(p.title) + '</h3><p style="color:var(--soft)">' + h.esc(p.body) + "</p></div></section>"); });
      if (on(c, "learning")) panels.push('<section class="kk-p kk-w" id="learning"><span class="kk-tag">' + h.esc(c.learning.eyebrow) + "</span><h2>" + h.rich(c.learning.title) + "</h2>" + c.learning.items.map(function (l) { return '<p style="color:var(--text);font-size:20px"><b>' + h.esc(l.title) + '</b> <span style="color:var(--soft)">' + h.esc(l.sub) + " · " + h.esc(l.period) + "</span></p>"; }).join("") + "</section>");
      if (on(c, "contact")) panels.push('<section class="kk-p kk-end" id="contact"><span class="kk-tag">' + h.esc(c.contact.eyebrow) + "</span><h2>" + h.rich(c.contact.title) + "</h2>" + (c.contact.email ? '<button type="button" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.email) + "</button>" : "") + '<div class="lk">' + links(h, c) + "</div></section>");
      return '<header class="kk-top"><a href="#top">' + ic(h) + h.esc(c.brand.logoText) + '</a><a href="#contact">' + h.esc(c.brand.contactLabel) + '</a></header><main class="kk-pin"><div class="kk-view"><div class="kk-track">' + panels.join("") + '</div></div></main><div class="kk-bar"><span data-i>01</span><i><b></b></i><span>' + String(panels.length).padStart(2, "0") + "</span></div>";
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var pin = root.querySelector(".kk-pin"), track = root.querySelector(".kk-track"), bar = root.querySelector(".kk-bar b"), idx = root.querySelector("[data-i]"), panels = root.querySelectorAll(".kk-p");
      var mobile = matchMedia("(max-width:760px)"), cur = 0, target = 0, run = false;
      function size() { pin.style.height = mobile.matches ? "" : (track.scrollWidth - innerWidth + innerHeight) + "px"; }
      function read() { var r = pin.getBoundingClientRect(), max = track.scrollWidth - innerWidth; target = Math.max(0, Math.min(max, -r.top)); if (!run) { run = true; requestAnimationFrame(step); } }
      function step() {
        cur = h.motion ? lerp(cur, target, 0.12) : target; if (Math.abs(cur - target) < 0.5) { cur = target; run = false; }
        if (!mobile.matches) track.style.transform = "translate3d(" + (-cur).toFixed(1) + "px,0,0)";
        var max = Math.max(1, track.scrollWidth - innerWidth), p = cur / max;
        bar.style.transform = "scaleX(" + p + ")";
        var i = 0; panels.forEach(function (el, k) { if (el.offsetLeft - innerWidth * 0.5 <= cur) i = k; el.classList.toggle("in", el.offsetLeft - innerWidth * 0.75 < cur); });
        idx.textContent = String(i + 1).padStart(2, "0");
        if (run) requestAnimationFrame(step);
      }
      size(); read();
      addEventListener("scroll", read, { passive: true, signal: h.signal });
      addEventListener("resize", function () { size(); read(); }, { signal: h.signal });
      // anchor links: scroll to the panel's horizontal position
      root.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
          var el = root.querySelector(a.getAttribute("href")); if (!el || mobile.matches) return;
          e.preventDefault(); e.stopPropagation();
          scrollTo({ top: pin.offsetTop + (el.id === "top" ? 0 : el.offsetLeft), behavior: h.motion ? "smooth" : "auto" });
        }, { signal: h.signal });
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size(); read(); });
      return function () { pin.style.height = ""; };
    },
  };

  /* =====================================================================
     4. DECODE: a working terminal. Typed commands, clickable file tree, history.
     ===================================================================== */
  K.decode = {
    name: "Terminal",
    css: [
      ".k-decode{min-height:100vh;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:clamp(10px,3vw,40px)}",
      ".kd-win{width:min(1180px,100%);min-width:0;height:min(86vh,900px);display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr auto;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:0 0 0 1px color-mix(in srgb,var(--c1) 20%,transparent),0 40px 120px -40px color-mix(in srgb,var(--c1) 45%,transparent);overflow:hidden;font-family:var(--fb)}",
      ".kd-bar{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--line);font-size:13px;color:var(--soft)}",
      ".kd-bar i{width:11px;height:11px;border-radius:50%;background:var(--c2)}.kd-bar i+i{background:var(--c3)}.kd-bar i+i+i{background:var(--c1)}.kd-bar span{margin-left:10px}",
      ".kd-body{display:grid;grid-template-columns:220px 1fr;min-height:0}",
      "@media(max-width:760px){.kd-body{grid-template-columns:minmax(0,1fr)}.kd-tree{display:none}}",
      ".kd-tree{border-right:1px solid var(--line);padding:14px;font-size:14px;overflow:auto}",
      ".kd-tree b{display:block;color:var(--soft);font-weight:400;margin-bottom:8px}",
      ".kd-tree button{display:block;width:100%;text-align:left;font:inherit;background:none;border:0;color:var(--text);padding:5px 8px;border-radius:6px;cursor:pointer}",
      ".kd-tree button:hover,.kd-tree button.on{background:color-mix(in srgb,var(--c1) 18%,transparent);color:var(--c1)}",
      ".kd-out{min-width:0;overflow-wrap:anywhere;overflow:auto;padding:18px 22px;font-size:15px;line-height:1.6}",
      ".kd-out .cmd{color:var(--c1)}.kd-out .cmd::before{content:'❯ ';color:color-mix(in srgb,var(--c3) 55%,var(--text))}",
      ".kd-out .blk{margin:6px 0 18px;white-space:pre-wrap}.kd-out .dim{color:var(--soft)}.kd-out h1{font-family:var(--fd);font-size:clamp(28px,5vw,60px);line-height:1;color:var(--c1);margin:8px 0;text-shadow:0 0 18px color-mix(in srgb,var(--c1) 55%,transparent)}",
      ".kd-out a,.kd-out button.lnk{color:color-mix(in srgb,var(--c3) 55%,var(--text));font:inherit;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}",
      "/* The accent mixed toward the text colour, so it reads on a light terminal too. */\n.kd-out :is(em,mark,.hl,u){color:color-mix(in srgb,var(--c3) 55%,var(--text))}",
      ".kd-out table{border-collapse:collapse}.kd-out td{padding:2px 18px 2px 0;vertical-align:top}",
      ".kd-out .bar{display:inline-block;height:10px;background:var(--c1);vertical-align:middle;box-shadow:0 0 10px var(--c1)}",
      ".kd-in{display:flex;align-items:center;gap:8px;padding:12px 18px;border-top:1px solid var(--line)}",
      ".kd-in label{color:color-mix(in srgb,var(--c3) 55%,var(--text));white-space:nowrap}.kd-in input{flex:1;font:inherit;font-size:15px;background:none;border:0;outline:0;color:var(--text);caret-color:var(--c1)}",
      ".kd-chips{display:flex;gap:6px;flex-wrap:wrap}.kd-chips button{font:inherit;font-size:12px;padding:3px 9px;border:1px solid var(--line);border-radius:999px;background:none;color:var(--soft);cursor:pointer}",
      ".kd-chips button:hover{color:var(--c1);border-color:var(--c1)}",
      ".kd-photo{width:120px;height:120px;object-fit:cover;filter:grayscale(1) contrast(1.2);border:1px solid var(--line);float:right;margin:0 0 10px 14px}",
    ].join("\n"),
    render: function (c, h) {
      var user = (c.hero.firstName || "guest").toLowerCase().replace(/[^a-z0-9]/g, "") || "guest";
      var files = [["whoami", "~/" + user], ["about", "about.md"], ["skills", "skills/"], ["work", "work.log"], ["projects", "projects/"], ["learning", "learning.txt"], ["contact", "contact.sh"]].filter(function (f) { return f[0] === "whoami" || on(c, f[0]); });
      return '<main id="top"><div class="kd-win"><div class="kd-bar"><i></i><i></i><i></i><span>' + h.esc(user) + "@portfolio: ~ — " + ic(h) + h.esc(c.brand.logoText) + '</span></div><div class="kd-body"><nav class="kd-tree" aria-label="Sections"><b>' + L(h, "explorer", "EXPLORER") + '</b>' + files.map(function (f) { return '<button type="button" data-run="' + f[0] + '">' + (f[1].slice(-1) === "/" ? "▸ " : "· ") + h.esc(f[1]) + "</button>"; }).join("") + '</nav><div class="kd-out" aria-live="polite" tabindex="0"></div></div><form class="kd-in"><label for="kd-cmd">' + h.esc(user) + ' ~ ❯</label><input id="kd-cmd" autocomplete="off" spellcheck="false" placeholder="type help, or click a file"><div class="kd-chips">' + files.slice(1).map(function (f) { return '<button type="button" data-run="' + f[0] + '">' + f[0] + "</button>"; }).join("") + "</div></form></div></main>" +
        '<noscript><h1>' + h.esc(name(c)) + "</h1><p>" + h.esc(c.hero.role) + "</p></noscript>";
    },
    init: function (root, c, h) {
      var out = root.querySelector(".kd-out"), form = root.querySelector(".kd-in"), input = root.querySelector("#kd-cmd"), hist = [], hi = 0, busy = Promise.resolve();
      var A = c.about;
      function bar(n, max) { return '<span class="bar" style="width:' + Math.round(8 + (n / max) * 140) + 'px"></span>'; }
      var CMDS = {
        help: function () { return '<span class="dim">' + L(h, "commands", "Commands:") + '</span> ' + Object.keys(CMDS).filter(function (k) { return k !== "help" && (k === "whoami" || k === "clear" || on(c, k)); }).map(function (k) { return '<button class="lnk" type="button" data-run="' + k + '">' + k + "</button>"; }).join("  ") + '\n<span class="dim">' + L(h, "termTip", "Tip: ↑/↓ for history, Tab to complete.") + '</span>'; },
        whoami: function () { return (h.heroPic ? '<img class="kd-photo" alt="" src="' + h.esc(h.heroPic) + '">' : "") + '<span class="dim">' + h.esc(c.hero.eyebrow) + "</span><h1>" + h.esc(name(c)) + "</h1>" + h.rich(c.hero.role) + "\n" + c.hero.meta.map(function (m) { return '<span class="dim">' + h.esc(m.label) + ":</span> " + h.esc(m.value); }).join("   "); },
        about: function () { return "<b>" + h.rich(A.storyHeading) + "</b>\n\n" + h.esc(A.story) + "\n\n" + A.stats.map(function (s) { return h.esc(s.label) + ": " + h.esc(s.value) + h.esc(s.suffix); }).join("\n") + "\n" + A.facts.map(function (f) { return '<span class="dim">' + h.esc(f.k).padEnd(8) + "</span> " + h.esc(f.v); }).join("\n"); },
        skills: function () { var n = c.skills.items.length; return "<table>" + c.skills.items.map(function (s, i) { return "<tr><td>" + h.esc(s.title) + "</td><td>" + bar(n - i, n) + '</td><td class="dim">' + h.esc(s.detail) + "</td></tr>"; }).join("") + "</table>"; },
        work: function () { return c.work.items.map(function (w) { return '<span class="dim">[' + h.esc(w.period) + "]</span> <b>" + h.esc(w.title) + "</b> @ " + h.esc(w.org) + (w.current ? ' <span style="color:var(--c1)">● now</span>' : "") + "\n" + w.bullets.map(function (b) { return "  └ " + h.esc(b); }).join("\n"); }).join("\n\n"); },
        projects: function () { return projectsOf(c).map(function (p) { return "<b>" + h.esc(p.title) + "</b> — " + h.esc(p.body) + (p.url ? ' <a href="' + h.esc(h.safeUrl(p.url)) + '" target="_blank" rel="noopener">' + L(h, "open", "open ↗") + '</a>' : ""); }).join("\n"); },
        learning: function () { return c.learning.items.map(function (l) { return '<span class="dim">' + h.esc(l.period) + "</span>  " + h.esc(l.title) + ", " + h.esc(l.sub); }).join("\n") + (c.learning.languages.length ? '\n\n<span class="dim">' + h.esc(c.learning.languagesLabel) + ":</span> " + c.learning.languages.map(h.esc).join(", ") : ""); },
        contact: function () { return h.rich(c.contact.title) + "\n" + h.esc(c.contact.body) + "\n\n" + (c.contact.email ? '<button class="lnk" type="button" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.email) + "</button> (click to copy)\n" : "") + c.contact.links.map(function (l) { return '<a href="' + h.esc(h.safeUrl(l.url)) + '" target="_blank" rel="noopener">' + h.esc(l.label) + "</a>"; }).join("  "); },
        clear: function () { out.innerHTML = ""; return null; },
      };
      function print(cmd) {
        var key = cmd.trim().toLowerCase().split(/\s+/)[0].replace(/\.(md|log|txt|sh)$|\/$/, "");
        if (key === "cat" || key === "ls" || key === "cd" || key === "./contact") key = cmd.trim().toLowerCase().split(/\s+/)[1] ? cmd.trim().toLowerCase().split(/\s+/)[1].replace(/\.(md|log|txt|sh)$|\/$/, "") : "help";
        if (key === "contact.sh") key = "contact";
        root.querySelectorAll(".kd-tree button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-run") === key); });
        busy = busy.then(function () {
          return new Promise(function (res) {
            var line = document.createElement("div"); line.className = "cmd"; out.appendChild(line);
            var i = 0, text = cmd;
            (function type() {
              line.textContent = text.slice(0, ++i);
              if (i < text.length && h.motion) setTimeout(type, 28 + Math.random() * 40);
              else {
                var fn = CMDS[key], html = fn ? fn() : '<span class="dim">' + L(h, "notFound", "command not found: {cmd}. Try").replace("{cmd}", h.esc(key)) + " </span><button class=\"lnk\" type=\"button\" data-run=\"help\">help</button>";
                if (html !== null) { var blk = document.createElement("div"); blk.className = "blk"; blk.innerHTML = html; out.appendChild(blk); blk.querySelectorAll("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { h.copy(b.getAttribute("data-copy")); }); }); }
                out.scrollTop = out.scrollHeight; setTimeout(res, h.motion ? 120 : 0);
              }
            })();
          });
        });
      }
      root.addEventListener("click", function (e) { var b = e.target.closest("[data-run]"); if (b) { e.preventDefault(); print(b.getAttribute("data-run") === "whoami" ? "whoami" : "cat " + b.getAttribute("data-run")); input.focus({ preventScroll: true }); } }, { signal: h.signal });
      form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value.trim(); if (!v) return; hist.push(v); hi = hist.length; input.value = ""; print(v); }, { signal: h.signal });
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowUp" && hist.length) { hi = Math.max(0, hi - 1); input.value = hist[hi]; e.preventDefault(); }
        else if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; e.preventDefault(); }
        else if (e.key === "Tab") { var m = Object.keys(CMDS).filter(function (k) { return k.indexOf(input.value) === 0; }); if (m.length === 1) { input.value = m[0]; e.preventDefault(); } }
      }, { signal: h.signal });
      print("whoami"); print("help");
    },
  };

  /* =====================================================================
     5. GALLERY: an endless canvas you drag around, with a detail viewer.
     ===================================================================== */
  K.gallery = {
    name: "Drag canvas",
    css: [
      ".k-gallery{height:100vh;overflow:hidden;position:relative;cursor:grab;touch-action:none;user-select:none}",
      ".k-gallery.drag{cursor:grabbing}",
      ".kg-top{position:fixed;inset:0 0 auto;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:20px 28px;pointer-events:none}",
      ".kg-top>*{pointer-events:auto}.kg-top h1{font-family:var(--fd);font-weight:400;text-transform:uppercase;letter-spacing:.18em;font-size:15px}",
      ".kg-top p{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}",
      ".kg-top button{font:inherit;font-size:12px;letter-spacing:.16em;text-transform:uppercase;padding:9px 14px;border:1px solid var(--text);background:var(--bg);color:var(--text);cursor:pointer}",
      ".kg-plane{position:absolute;inset:0}",
      ".kg-t{position:absolute;left:0;top:0;will-change:transform;transition:box-shadow .4s}",
      ".kg-t>div{width:100%;height:100%;transition:transform .6s cubic-bezier(.2,.8,.2,1)}",
      ".kg-t:hover>div{transform:scale(1.04)}",
      ".kg-ph{overflow:hidden;background:var(--surface)}.kg-ph img,.kg-ph span.mo-fallback{width:100%;height:100%;object-fit:cover;pointer-events:none}",
      ".kg-cap{position:absolute;left:0;bottom:-26px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--soft);white-space:nowrap}",
      ".kg-txt{background:var(--surface);border:1px solid var(--line);padding:24px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}",
      ".kg-txt small{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--soft)}",
      ".kg-txt h2,.kg-txt h3{font-family:var(--fd);font-weight:400;line-height:1.05;font-size:clamp(20px,2vw,30px)}",
      ".kg-txt.big h2{font-size:clamp(34px,4vw,60px);text-transform:uppercase}",
      ".kg-txt p{font-size:14px;color:var(--soft)}",
      ".kg-txt.ink{background:var(--deep);color:var(--on-deep);border:0}.kg-txt.ink small,.kg-txt.ink p{color:inherit;opacity:.7}",
      ".kg-txt.acc{background:var(--c1);color:var(--on-c1);border:0}.kg-txt.acc small,.kg-txt.acc p{color:inherit;opacity:.8}",
      ".kg-view{position:fixed;inset:0;z-index:30;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(10px);display:none;place-items:center;padding:30px;cursor:auto}",
      ".kg-view.on{display:grid;animation:kgin .4s ease}@keyframes kgin{from{opacity:0}}",
      ".kg-card{display:grid;grid-template-columns:1.1fr 1fr;gap:40px;max-width:1080px;width:100%;align-items:center}",
      ".kg-card figure{margin:0;aspect-ratio:4/5;overflow:hidden;background:var(--surface)}.kg-card img,.kg-card figure span{width:100%;height:100%;object-fit:cover}",
      ".kg-card h2{font-family:var(--fd);font-weight:400;font-size:clamp(32px,4vw,60px);line-height:1}.kg-card p{color:var(--soft);margin-top:16px}",
      ".kg-card button{margin-top:24px;font:inherit;font-size:12px;letter-spacing:.16em;text-transform:uppercase;padding:10px 16px;border:1px solid var(--text);background:none;color:var(--text);cursor:pointer}",
      "@media(max-width:760px){.kg-card{grid-template-columns:1fr}.kg-card figure{aspect-ratio:16/10}}",
      ".k-gallery.list{height:auto;overflow:visible;cursor:auto;touch-action:auto}",
      ".k-gallery.list .kg-plane{position:static;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:40px 24px;padding:100px 28px 60px}",
      ".k-gallery.list .kg-t{position:relative;transform:none!important;width:auto!important;height:auto!important;min-height:200px}",
      ".k-gallery.list .kg-ph{aspect-ratio:4/5}",
    ].join("\n"),
    render: function (c, h) {
      var t = [], A = c.about;
      t.push({ k: "txt big ink", w: 2, h: 1, html: "<small>" + h.esc(c.hero.eyebrow) + "</small><h2 data-fx-text>" + h.esc(name(c)) + "</h2><p>" + h.esc(String(c.hero.role).replace(/\*/g, "")) + "</p>" });
      projectsOf(c).forEach(function (p, i) { t.push({ k: "ph", w: 1, h: 1.3, img: p, i: i, cap: p.title, title: p.title, body: p.body, tags: (p.tags || []).join(" · ") }); });
      if (on(c, "about")) { t.push({ k: "txt", w: 1.4, h: 1, html: "<small>" + h.esc(A.eyebrow) + "</small><h3>" + h.rich(A.storyHeading) + "</h3><p>" + h.esc(A.story.split(/\n\s*\n/)[0]) + "</p>" }); A.stats.forEach(function (s) { t.push({ k: "txt acc", w: 0.8, h: 0.8, html: "<small>" + h.esc(s.label) + '</small><h2 style="font-size:56px">' + h.esc(s.value) + h.esc(s.suffix) + "</h2>" }); }); if (A.quote) t.push({ k: "txt", w: 1.2, h: 0.8, html: "<h3>" + h.rich(A.quote) + "</h3><small>" + h.esc(A.quoteLabel) + "</small>" }); }
      if (on(c, "skills")) c.skills.items.forEach(function (s) { t.push({ k: "txt", w: 0.9, h: 0.9, html: "<small>" + h.esc(s.tag) + "</small>" + h.mo(s.shape, "var(--c1)", 64) + "<h3>" + h.esc(s.title) + "</h3><p>" + h.esc(s.detail) + "</p>" }); });
      [6, 7, 8].forEach(function (k, j) { t.push({ k: "ph", w: 1, h: j === 1 ? 0.8 : 1.2, img: null, i: k, cap: "", title: c.brand.logoText, body: "" }); });
      if (on(c, "contact")) t.push({ k: "txt ink", w: 1.4, h: 0.9, html: "<small>" + h.esc(c.contact.eyebrow) + "</small><h3>" + h.rich(c.contact.title) + "</h3>" + (c.contact.email ? '<p><button type="button" data-copy="' + h.esc(c.contact.email) + '" style="font:inherit;color:inherit;background:none;border:0;border-bottom:1px solid;cursor:pointer;padding:0">' + h.esc(c.contact.email) + "</button></p>" : "") });
      K.gallery._tiles = t;
      return '<header class="kg-top"><h1>' + ic(h) + h.esc(c.brand.logoText) + "</h1><p>" + L(h, "dragHint", "Drag to explore") + "</p><button type=\"button\" data-list>" + L(h, "listView", "List view") + "</button></header><main id=\"top\" class=\"kg-plane\">" + t.map(function (x, i) {
        var inner = x.k === "ph" ? '<div class="kg-ph">' + h.itemImg(x.img, x.i, x.title, 700) + "</div>" + (x.cap ? '<span class="kg-cap">' + h.esc(x.cap) + "</span>" : "") : '<div class="kg-' + x.k.split(" ").join(" ") + '">' + x.html + "</div>";
        return '<article class="kg-t" data-t="' + i + '">' + inner + "</article>";
      }).join("") + '</main><div class="kg-view" role="dialog" aria-modal="true"></div>';
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var tiles = Array.prototype.slice.call(root.querySelectorAll(".kg-t")), data = K.gallery._tiles, view = root.querySelector(".kg-view");
      var U = Math.max(200, Math.min(300, innerWidth / 5)), G = 40, cols = Math.ceil(Math.sqrt(tiles.length * 1.6)), x = 0, y = 0, vx = 0, vy = 0, drag = false, moved = 0, lx = 0, ly = 0, raf = 0;
      var pos = [], cx = 0, cy = 0, rowH = 0, W = 0, Hh = 0;
      tiles.forEach(function (el, i) {
        var d = data[i], w = d.w * U, hh = d.h * U;
        if (i % cols === 0 && i) { cx = 0; cy += rowH + G * 2; rowH = 0; }
        pos.push([cx + (i % 2 ? 0 : G * 0.6), cy + ((i * 37) % 60)]); el.style.width = w + "px"; el.style.height = hh + "px";
        cx += w + G * 1.5; rowH = Math.max(rowH, hh + 60); W = Math.max(W, cx); Hh = Math.max(Hh, cy + rowH);
      });
      W += G; Hh += G;
      function wrap(v, m) { return ((v % m) + m) % m; }
      function place() {
        tiles.forEach(function (el, i) {
          var px = wrap(pos[i][0] + x, W) - W * 0.25, py = wrap(pos[i][1] + y, Hh) - Hh * 0.25;
          el.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0)";
        });
      }
      function loop() { if (!drag) { x += vx; y += vy; vx *= 0.93; vy *= 0.93; } place(); if (drag || Math.abs(vx) + Math.abs(vy) > 0.05) raf = requestAnimationFrame(loop); else raf = 0; }
      x = innerWidth * 0.1; y = innerHeight * 0.05; place();
      var list = matchMedia("(max-width:640px)").matches;
      function setList(on) { list = on; root.classList.toggle("list", on); root.querySelector("[data-list]").textContent = on ? (h.lab ? h.lab("canvasView", "Canvas view") : "Canvas view") : (h.lab ? h.lab("listView", "List view") : "List view"); if (!on) place(); }
      setList(list);
      root.querySelector("[data-list]").addEventListener("click", function () { setList(!list); }, { signal: h.signal });
      root.addEventListener("pointerdown", function (e) { if (list || e.target.closest("button,a,.kg-view")) return; drag = true; moved = 0; lx = e.clientX; ly = e.clientY; root.classList.add("drag"); try { root.setPointerCapture(e.pointerId); } catch (_) {} if (!raf) raf = requestAnimationFrame(loop); }, { signal: h.signal });
      root.addEventListener("pointermove", function (e) { if (!drag) return; var dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; x += dx; y += dy; vx = dx; vy = dy; moved += Math.abs(dx) + Math.abs(dy); }, { signal: h.signal });
      root.addEventListener("pointerup", function (e) {
        if (!drag) return; drag = false; root.classList.remove("drag"); if (!h.motion) { vx = vy = 0; }
        if (moved < 6) { var el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest(".kg-t"); if (t) open(+t.getAttribute("data-t")); }
      }, { signal: h.signal });
      addEventListener("wheel", function (e) { if (list || view.classList.contains("on")) return; e.preventDefault(); x -= e.deltaX; y -= e.deltaY; place(); }, { passive: false, signal: h.signal });
      function open(i) {
        var d = data[i]; if (d.k !== "ph") return;
        view.innerHTML = '<div class="kg-card"><figure>' + h.itemImg(d.img, d.i, d.title, 1200) + "</figure><div><small style=\"letter-spacing:.18em;text-transform:uppercase;color:var(--soft);font-size:12px\">" + h.esc(d.tags || "") + "</small><h2>" + h.esc(d.title) + "</h2><p>" + h.esc(d.body) + '</p><button type="button" data-close>' + L(h, "close", "Close") + '</button></div></div>';
        view.classList.add("on"); view.querySelector("[data-close]").focus();
      }
      view.addEventListener("click", function (e) { if (e.target === view || e.target.closest("[data-close]")) view.classList.remove("on"); }, { signal: h.signal });
      addEventListener("keydown", function (e) { if (e.key === "Escape") view.classList.remove("on"); }, { signal: h.signal });
      return function () { cancelAnimationFrame(raf); };
    },
  };

  /* =====================================================================
     6. VELVET CINEMA: full-screen scenes with snap, Ken Burns backdrops and a scene counter.
     ===================================================================== */
  K["velvet-cinema"] = {
    name: "Cinema scenes",
    css: [
      "html.kv-snap{scroll-snap-type:y mandatory}",
      /* The social photo wall and the video are added as scenes of their own. */
      ".k-velvet-cinema #site-wall,.k-velvet-cinema #site-video{scroll-snap-align:start;min-height:100vh;display:grid;align-items:center}",
      ".kv-s{min-height:100vh;scroll-snap-align:start;position:relative;display:grid;place-items:center;overflow:hidden;padding:110px clamp(20px,6vw,90px) 90px;text-align:center;isolation:isolate}",
      ".kv-bg{position:absolute;inset:0;z-index:-2}.kv-bg img,.kv-bg span{width:100%;height:100%;object-fit:cover;transform:scale(1.18);transition:transform 9s ease-out,filter 1.2s;filter:brightness(.35) saturate(.9)}",
      ".kv-s.in .kv-bg img{transform:scale(1.02)}",
      ".kv-s::after{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at center,transparent 30%,color-mix(in srgb,var(--bg) 92%,#000) 100%)}",
      ".kv-in{max-width:980px;opacity:0;transform:translateY(40px);transition:opacity 1.2s .2s,transform 1.2s .2s cubic-bezier(.2,.8,.2,1)}",
      ".kv-s.in .kv-in{opacity:1;transform:none}",
      ".kv-sc{display:block;font-size:12px;letter-spacing:.42em;text-transform:uppercase;color:var(--c1);margin-bottom:26px}",
      ".kv-s h1{font-family:var(--fd);font-weight:400;text-transform:uppercase;letter-spacing:.06em;font-size:clamp(48px,10vw,150px);line-height:.95}",
      ".kv-s h2{font-family:var(--fd);font-weight:400;font-size:clamp(36px,6vw,88px);line-height:1;text-transform:uppercase;letter-spacing:.04em}",
      ".kv-s h2 em,.kv-s h1 em{color:var(--c1)}",
      ".kv-s p{color:var(--soft);font-size:18px;line-height:1.7;max-width:60ch;margin:20px auto 0}",
      ".kv-by{font-family:var(--fd);font-style:italic;font-size:22px;color:var(--soft);margin-top:18px}",
      ".kv-cred{display:grid;gap:34px;margin-top:40px}",
      ".kv-cred div small{display:block;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--soft)}",
      ".kv-cred div b{display:block;font-family:var(--fd);font-weight:400;font-size:clamp(26px,3.6vw,46px);text-transform:uppercase;letter-spacing:.06em}",
      ".kv-cred div span{color:var(--c1);font-size:14px;letter-spacing:.14em;text-transform:uppercase}",
      ".kv-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:40px;text-align:left}",
      ".kv-grid div{border-top:1px solid var(--c1);padding-top:14px}.kv-grid h3{font-family:var(--fd);font-weight:400;font-size:24px;text-transform:uppercase;letter-spacing:.06em}.kv-grid p{margin:6px 0 0;font-size:15px}",
      "@media(max-width:760px){.kv-grid{grid-template-columns:1fr}}",
      ".kv-dots{position:fixed;right:22px;top:50%;translate:0 -50%;z-index:40;display:flex;flex-direction:column;gap:12px}",
      ".kv-dots a{width:8px;height:8px;border-radius:50%;border:1px solid var(--text);display:block;transition:background .3s,transform .3s}",
      ".kv-dots a.on{background:var(--c1);border-color:var(--c1);transform:scale(1.4)}",
      ".kv-count{position:fixed;left:26px;bottom:22px;z-index:40;font-family:var(--fd);letter-spacing:.3em;font-size:13px;color:var(--soft)}",
      ".kv-top{position:fixed;inset:0 0 auto;z-index:40;display:flex;justify-content:space-between;padding:22px 28px;font-size:12px;letter-spacing:.32em;text-transform:uppercase}",
      ".kv-top a{color:var(--text);text-decoration:none}",
      ".kv-btn{margin-top:34px;font:inherit;font-family:var(--fd);font-size:20px;letter-spacing:.14em;text-transform:uppercase;padding:14px 26px;border:1px solid var(--c1);color:var(--c1);background:none;cursor:pointer;transition:background .3s,color .3s}",
      ".kv-btn:hover{background:var(--c1);color:var(--on-c1)}",
    ].join("\n"),
    render: function (c, h) {
      var S = [], A = c.about, k = 0;
      // Each scene's label is the section's own (content.<section>.scene, set in that section), else "Scene 02".
      function scene(id, inner, ph) { var key = id === "top" ? "hero" : id, own = (c[key] && c[key].scene) || "", hide = (c[key] && c[key].sceneHide) || (c.labels && c.labels.sceneHide);
        S.push('<section class="kv-s"' + (id ? ' id="' + id + '"' : "") + '><div class="kv-bg">' + h.pimg(ph, "", 1600) + '</div><div class="kv-in">' + (hide ? "" : '<span class="kv-sc" data-edit="' + key + '.scene">' + (own ? h.esc(own) : h.esc((h.lab && h.lab("scene", "Scene")) || "Scene") + " " + String(S.length + 1).padStart(2, "0")) + "</span>") + inner + "</div></section>"); }
      scene("top", '<p style="margin:0 auto 16px;letter-spacing:.3em;text-transform:uppercase;font-size:13px">' + h.esc(c.hero.eyebrow) + '</p><h1 data-fx-text>' + h.esc(name(c)) + '</h1><p class="kv-by">' + h.rich(c.hero.role) + "</p>", k++);
      if (on(c, "about")) scene("about", "<h2>" + h.rich(A.storyHeading || A.title) + "</h2>" + paras(h, A.story) + (A.quote ? '<p class="kv-by">' + h.rich(A.quote) + "</p>" : ""), k++);
      if (on(c, "skills")) scene("skills", "<h2>" + h.rich(c.skills.title) + '</h2><div class="kv-grid">' + c.skills.items.map(function (s) { return "<div><h3>" + h.esc(s.title) + "</h3><p>" + h.esc(s.detail) + "</p></div>"; }).join("") + "</div>", k++);
      if (on(c, "work")) scene("work", "<h2>" + h.rich(c.work.title) + '</h2><div class="kv-cred">' + c.work.items.map(function (w) { return "<div><small>" + h.esc(w.period) + "</small><b>" + h.esc(w.title) + "</b><span>" + h.esc(w.org) + "</span></div>"; }).join("") + "</div>", k++);
      if (on(c, "projects") && c.projects.items.length) scene("projects", "<h2>" + h.rich(c.projects.title) + '</h2><div class="kv-grid">' + c.projects.items.map(function (p) { return "<div><h3>" + h.esc(p.title) + "</h3><p>" + h.esc(p.body) + "</p></div>"; }).join("") + "</div>", k++);
      if (on(c, "learning")) scene("learning", "<h2>" + h.rich(c.learning.title) + '</h2><div class="kv-cred">' + c.learning.items.map(function (l) { return "<div><small>" + h.esc(l.period) + "</small><b>" + h.esc(l.title) + "</b><span>" + h.esc(l.sub) + "</span></div>"; }).join("") + "</div>", k++);
      if (on(c, "contact")) scene("contact", "<h2>" + h.rich(c.contact.title) + "</h2><p>" + h.esc(c.contact.body) + "</p>" + (c.contact.email ? '<button class="kv-btn" type="button" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.email) + "</button>" : "") + '<p style="display:flex;gap:22px;justify-content:center">' + links(h, c) + "</p>", k++);
      return '<header class="kv-top"><a href="#top">' + ic(h) + h.esc(c.brand.logoText) + '</a><span style="color:var(--soft)">' + L(h, "scenes", "A portfolio in {n} scenes").replace("{n}", S.length) + '</span></header><main>' + S.join("") + '</main><nav class="kv-dots" aria-label="Scenes">' + S.map(function (_, i) { return '<a href="#" data-go="' + i + '" aria-label="Scene ' + (i + 1) + '"></a>'; }).join("") + '</nav><div class="kv-count"><span data-n>01</span> / ' + String(S.length).padStart(2, "0") + "</div>";
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      document.documentElement.classList.add("kv-snap");
      var sc = Array.prototype.slice.call(root.querySelectorAll(".kv-s")), dots = root.querySelectorAll(".kv-dots a"), n = root.querySelector("[data-n]"), cur = 0;
      var stop = inView(sc, function (el, vis) { if (vis) { el.classList.add("in"); cur = sc.indexOf(el); n.textContent = String(cur + 1).padStart(2, "0"); dots.forEach(function (d, i) { d.classList.toggle("on", i === cur); }); } }, { threshold: 0.55 });
      dots.forEach(function (d) { d.addEventListener("click", function (e) { e.preventDefault(); sc[+d.getAttribute("data-go")].scrollIntoView({ behavior: h.motion ? "smooth" : "auto" }); }, { signal: h.signal }); });
      addEventListener("keydown", function (e) {
        if (/input|textarea/i.test((e.target || {}).tagName || "")) return;
        var to = e.key === "ArrowDown" || e.key === "PageDown" ? cur + 1 : e.key === "ArrowUp" || e.key === "PageUp" ? cur - 1 : -1;
        if (to >= 0 && to < sc.length) { e.preventDefault(); sc[to].scrollIntoView({ behavior: h.motion ? "smooth" : "auto" }); }
      }, { signal: h.signal });
      if (!h.motion) sc.forEach(function (s) { s.classList.add("in"); });
      return function () { stop(); document.documentElement.classList.remove("kv-snap"); };
    },
  };

  /* =====================================================================
     7. STUDIO POP: a pin board of stickers, notes and polaroids you can drag around.
     ===================================================================== */
  K["studio-pop"] = {
    name: "Sticker board",
    css: [
      ".k-studio-pop{background-image:radial-gradient(color-mix(in srgb,var(--text) 14%,transparent) 1.4px,transparent 1.6px);background-size:26px 26px;overflow-x:hidden}",
      ".kp-top{display:flex;justify-content:space-between;align-items:center;padding:20px clamp(16px,4vw,48px)}",
      ".kp-top b{font-family:var(--fd);font-size:20px}.kp-top nav{display:flex;gap:8px;flex-wrap:wrap}",
      ".kp-top nav a{padding:8px 14px;border-radius:999px;background:var(--surface);border:2px solid var(--text);color:var(--text);text-decoration:none;font-weight:700;font-size:14px;box-shadow:3px 3px 0 var(--text);transition:transform .2s,box-shadow .2s}",
      ".kp-top nav a:hover{transform:translate(-2px,-2px) rotate(-3deg);box-shadow:5px 5px 0 var(--text)}",
      ".kp-hero{position:relative;min-height:88vh;display:grid;place-items:center;text-align:center;padding:40px 16px}",
      ".kp-hero h1{font-family:var(--fd);font-size:clamp(64px,15vw,230px);line-height:.85;letter-spacing:-.04em;position:relative;z-index:1}",
      ".kp-hero h1 span{display:inline-block;transition:transform .4s cubic-bezier(.2,1.8,.4,1)}.kp-hero h1 span:hover{transform:translateY(-14px) rotate(-8deg);color:var(--c1)}",
      ".kp-hero p{position:relative;z-index:1;font-size:20px;max-width:540px;margin:20px auto 0}",
      ".kp-hint{display:inline-block;margin-top:22px;padding:6px 12px;border-radius:999px;background:var(--c3);color:var(--text);font-weight:700;font-size:13px;transform:rotate(-3deg)}",
      ".kp-st{position:absolute;z-index:2;cursor:grab;touch-action:none;filter:drop-shadow(0 8px 10px rgba(0,0,0,.18));transition:scale .25s}",
      ".kp-st:active{cursor:grabbing;scale:1.1}.kp-st .shp{pointer-events:none}",
      ".kp-board{display:grid;grid-template-columns:repeat(12,1fr);gap:28px;padding:40px clamp(16px,4vw,48px) 100px;max-width:1300px;margin:0 auto}",
      ".kp-card{grid-column:span 4;background:var(--surface);border:2.5px solid var(--text);border-radius:22px;padding:24px;box-shadow:6px 6px 0 var(--text);position:relative;transition:transform .4s cubic-bezier(.2,1.6,.4,1)}",
      ".kp-card:nth-child(4n+1){rotate:-1.5deg}.kp-card:nth-child(4n+2){rotate:1.2deg}.kp-card:nth-child(4n+3){rotate:-.6deg}",
      ".kp-card:hover{transform:translateY(-6px) rotate(1deg) scale(1.02)}",
      ".kp-card.w8{grid-column:span 8}.kp-card.w6{grid-column:span 6}.kp-card.w12{grid-column:span 12}",
      ".kp-card.c1{background:var(--c1);color:var(--on-c1)}.kp-card.c2{background:var(--c2);color:var(--on-c2,#fff)}.kp-card.c3{background:var(--c3)}",
      "@media(max-width:860px){.kp-card,.kp-card.w8,.kp-card.w6{grid-column:span 12}}",
      ".kp-card h2{font-family:var(--fd);font-size:clamp(30px,3.6vw,52px);line-height:.95;letter-spacing:-.03em}",
      ".kp-card h3{font-family:var(--fd);font-size:22px}.kp-card p{font-size:16px;opacity:.85;margin-top:8px}",
      ".kp-tape{position:absolute;top:-14px;left:50%;width:90px;height:26px;translate:-50% 0;rotate:-4deg;background:color-mix(in srgb,var(--c3) 70%,transparent);border-radius:3px}",
      ".kp-pills{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}",
      ".kp-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 14px 8px 8px;border-radius:999px;border:2px solid var(--text);background:var(--bg);font-weight:700;cursor:grab;touch-action:none;transition:transform .3s cubic-bezier(.2,1.6,.4,1)}",
      ".kp-pill:hover{transform:rotate(-4deg) scale(1.05)}",
      ".kp-polas{display:flex;flex-wrap:wrap;gap:26px;justify-content:center;margin-top:10px}",
      ".kp-pola{width:230px;background:#fff;color:#222;padding:12px 12px 16px;box-shadow:0 14px 26px -10px rgba(0,0,0,.35);cursor:grab;touch-action:none;transition:transform .4s cubic-bezier(.2,1.6,.4,1)}",
      ".kp-pola:nth-child(odd){rotate:-4deg}.kp-pola:nth-child(even){rotate:3deg}.kp-pola:hover{transform:scale(1.05) rotate(2deg)}",
      ".kp-pola figure{margin:0;aspect-ratio:1;overflow:hidden;background:#eee}.kp-pola img,.kp-pola figure span{width:100%;height:100%;object-fit:cover;pointer-events:none}",
      ".kp-pola b{display:block;margin-top:10px;font-family:var(--fd);font-size:18px}.kp-pola small{color:#666}",
      ".kp-big{display:inline-block;margin-top:18px;font:inherit;font-family:var(--fd);font-size:clamp(22px,3vw,34px);padding:16px 28px;border-radius:999px;border:3px solid var(--text);background:var(--c3);color:var(--text);box-shadow:5px 5px 0 var(--text);cursor:pointer;animation:kpjig 3s ease-in-out infinite}",
      "@keyframes kpjig{0%,90%,100%{rotate:0}93%{rotate:-4deg}96%{rotate:4deg}}",
    ].join("\n"),
    render: function (c, h) {
      var H = c.hero, A = c.about, cards = [];
      var spots = [[6, 14, 110], [80, 10, 96], [12, 66, 84], [84, 62, 120], [44, 6, 70], [60, 76, 76], [28, 34, 58], [70, 36, 64]];
      var stickers = spots.map(function (s, i) { return '<span class="kp-st" data-drag style="left:' + s[0] + "%;top:" + s[1] + "%;rotate:" + ((i * 23) % 40 - 20) + 'deg">' + h.mo(i, "var(--" + ["c1", "c2", "c3"][i % 3] + ")", s[2]) + "</span>"; }).join("");
      if (on(c, "about")) { cards.push('<article class="kp-card w8" id="about"><span class="kp-tape"></span><h2>' + h.rich(A.storyHeading) + "</h2>" + paras(h, A.story) + "</article>"); A.stats.forEach(function (s, i) { cards.push('<article class="kp-card c' + (i % 2 ? 2 : 1) + '"><h2 style="font-size:72px">' + h.esc(s.value) + h.esc(s.suffix) + "</h2><p>" + h.esc(s.label) + "</p></article>"); }); if (A.quote) cards.push('<article class="kp-card c3 w6"><h3>' + h.rich(A.quote) + "</h3><p>" + h.esc(A.quoteLabel) + "</p></article>"); }
      if (on(c, "skills")) cards.push('<article class="kp-card w12" id="skills"><h2>' + h.rich(c.skills.title) + '</h2><p>' + L(h, "stickerHint", "Grab a sticker and move it around.") + '</p><div class="kp-pills">' + c.skills.items.map(function (s, i) { return '<span class="kp-pill" data-drag>' + h.mo(s.shape, "var(--" + ["c1", "c2", "c3"][i % 3] + ")", 34) + h.esc(s.title) + "</span>"; }).join("") + "</div></article>");
      if (on(c, "work")) cards.push('<article class="kp-card w12" id="work" style="background:transparent;border-style:dashed;box-shadow:none"><h2 style="text-align:center;margin-bottom:24px">' + h.rich(c.work.title) + '</h2><div class="kp-polas">' + c.work.items.map(function (w, i) { return '<div class="kp-pola" data-drag><figure>' + h.itemImg(w, i, w.title, 500) + "</figure><b>" + h.esc(w.title) + "</b><small>" + h.esc(w.org) + " · " + h.esc(w.period) + "</small></div>"; }).join("") + "</div></article>");
      if (on(c, "projects") && c.projects.items.length) cards.push('<article class="kp-card w12" id="projects" style="background:transparent;border-style:dashed;box-shadow:none"><h2 style="text-align:center;margin-bottom:24px">' + h.rich(c.projects.title) + '</h2><div class="kp-polas">' + c.projects.items.map(function (p, i) { return '<div class="kp-pola" data-drag><figure>' + h.itemImg(p, i + 3, p.title, 500) + "</figure><b>" + h.esc(p.title) + "</b><small>" + h.esc(p.body) + "</small></div>"; }).join("") + "</div></article>");
      if (on(c, "learning")) cards.push('<article class="kp-card w6" id="learning"><h3>' + h.rich(c.learning.title) + "</h3>" + c.learning.items.map(function (l) { return "<p><b>" + h.esc(l.title) + "</b> · " + h.esc(l.sub) + "</p>"; }).join("") + "</article>");
      if (on(c, "contact")) cards.push('<article class="kp-card w6 c1" id="contact"><h2>' + h.rich(c.contact.title) + "</h2>" + (c.contact.email ? '<button class="kp-big" type="button" data-copy="' + h.esc(c.contact.email) + '">' + L(h, "sayHi", "Say hi 👋") + '</button>' : "") + '<p style="display:flex;gap:16px;margin-top:20px">' + links(h, c) + "</p></article>");
      var letters = chars(H.firstName || "").map(function (ch) { return "<span>" + h.esc(ch) + "</span>"; }).join("");
      return '<header class="kp-top"><b>' + ic(h) + h.esc(c.brand.logoText) + "</b><nav>" + navOf(c).map(function (s) { return '<a href="#' + s.id + '">' + h.esc(s.navLabel) + "</a>"; }).join("") + '</nav></header><main id="top"><section class="kp-hero">' + stickers + '<div><h1 data-fx-text>' + letters + "<br>" + h.esc(H.lastName) + "</h1><p>" + h.rich(H.role) + '</p><span class="kp-hint">✋ drag the stickers</span></div></section><section class="kp-board">' + cards.join("") + '</section></main><footer style="text-align:center;padding:30px;font-weight:700">' + h.esc(c.contact.footerLeft) + "</footer>";
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var cur = null, sx = 0, sy = 0, ox = 0, oy = 0, z = 10;
      root.addEventListener("pointerdown", function (e) {
        var el = e.target.closest("[data-drag]"); if (!el || e.target.closest("a,button")) return;
        cur = el; sx = e.clientX; sy = e.clientY;
        var t = (el.style.translate || "0px 0px").split(" "); ox = parseFloat(t[0]) || 0; oy = parseFloat(t[1]) || 0;
        el.style.zIndex = ++z; el.style.transition = "none"; try { el.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault();
      }, { signal: h.signal });
      root.addEventListener("pointermove", function (e) { if (!cur) return; var dx = e.clientX - sx, dy = e.clientY - sy; cur.style.translate = (ox + dx) + "px " + (oy + dy) + "px"; cur.style.rotate = Math.max(-25, Math.min(25, dx * 0.08)) + "deg"; }, { signal: h.signal });
      function up() { if (!cur) return; cur.style.transition = "rotate .6s cubic-bezier(.2,1.8,.4,1)"; cur.style.rotate = ((Math.random() * 16) - 8).toFixed(1) + "deg"; cur = null; }
      root.addEventListener("pointerup", up, { signal: h.signal }); root.addEventListener("pointercancel", up, { signal: h.signal });
    },
  };

  /* =====================================================================
     8. EDITORIAL MOTION: a broadsheet newspaper with a live reading index.
     ===================================================================== */
  K["editorial-motion"] = {
    name: "Broadsheet",
    css: [
      ".k-editorial-motion{max-width:1320px;margin:0 auto;padding:0 clamp(16px,3vw,40px)}",
      ".ke-mast{text-align:center;padding:26px 0 14px;border-bottom:4px double var(--text)}",
      ".ke-mast .row{display:flex;justify-content:space-between;font-size:12px;letter-spacing:.14em;text-transform:uppercase;border-bottom:1px solid var(--text);padding-bottom:8px}",
      ".ke-mast h1{font-family:var(--fd);font-size:clamp(48px,11vw,170px);line-height:.95;letter-spacing:-.02em;margin:14px 0 6px}",
      ".ke-mast nav{display:flex;justify-content:center;gap:clamp(12px,3vw,36px);border-top:1px solid var(--text);padding-top:8px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;flex-wrap:wrap}",
      ".ke-mast nav a{color:var(--text);text-decoration:none}.ke-mast nav a:hover{color:var(--c2)}",
      ".ke-wrap{display:grid;grid-template-columns:1fr 220px;gap:40px}",
      "@media(max-width:980px){.ke-wrap{grid-template-columns:1fr}.ke-index{display:none}}",
      ".ke-lead{display:grid;grid-template-columns:1.5fr 1fr;gap:32px;padding:30px 0;border-bottom:1px solid var(--text)}",
      "@media(max-width:760px){.ke-lead{grid-template-columns:1fr}}",
      ".ke-kick{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--c2);font-weight:700}",
      ".ke-lead h2{font-family:var(--fd);font-size:clamp(36px,5.4vw,78px);line-height:1;letter-spacing:-.02em;margin:10px 0}",
      ".ke-lead h2 em{font-style:italic;color:var(--c2)}",
      ".ke-by{font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--soft);border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:8px 0;margin:14px 0}",
      ".ke-cols{column-count:2;column-gap:28px;column-rule:1px solid var(--line);font-size:16px;line-height:1.65;text-align:justify;hyphens:auto}",
      ".ke-cols p+p{text-indent:1.4em}",
      ".ke-cols.drop>p:first-child::first-letter{float:left;font-family:var(--fd);font-size:5.4em;line-height:.8;padding:6px 8px 0 0;color:var(--c2)}",
      ".ke-fig{margin:0;position:relative;overflow:hidden;border:1px solid var(--text)}",
      ".ke-fig .im{aspect-ratio:4/5;overflow:hidden}.ke-fig img,.ke-fig .im span{width:100%;height:118%;object-fit:cover;filter:grayscale(.3) contrast(1.05);will-change:transform}",
      ".ke-fig figcaption{font-size:12px;font-style:italic;color:var(--soft);padding:8px;border-top:1px solid var(--text)}",
      ".ke-sec{padding:36px 0;border-bottom:1px solid var(--text)}",
      ".ke-sec>header{display:flex;align-items:baseline;gap:16px;border-bottom:3px solid var(--text);margin-bottom:22px;padding-bottom:6px}",
      ".ke-sec>header h2{font-family:var(--fd);font-size:clamp(28px,3.4vw,46px);line-height:1}",
      ".ke-sec>header span{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft);margin-left:auto}",
      ".ke-three{display:grid;grid-template-columns:repeat(3,1fr);gap:0}",
      ".ke-three>*{padding:0 20px;border-left:1px solid var(--line)}.ke-three>*:first-child{border-left:0;padding-left:0}",
      "@media(max-width:760px){.ke-three{grid-template-columns:1fr}.ke-three>*{border-left:0;padding:14px 0;border-top:1px solid var(--line)}}",
      ".ke-three h3{font-family:var(--fd);font-size:24px;line-height:1.1;margin:6px 0}",
      ".ke-three p{font-size:15px;line-height:1.6;color:var(--soft)}",
      ".ke-pull{font-family:var(--fd);font-style:italic;font-size:clamp(26px,3vw,40px);line-height:1.2;text-align:center;padding:30px 10%;border-top:1px solid var(--text);border-bottom:1px solid var(--text);margin:26px 0}",
      ".ke-stats{display:flex;gap:40px;flex-wrap:wrap}.ke-stats b{font-family:var(--fd);font-size:54px;display:block;line-height:1}.ke-stats span{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--soft)}",
      ".ke-index{position:sticky;top:20px;align-self:start;padding-top:30px;font-size:13px}",
      ".ke-index b{display:block;font-size:11px;letter-spacing:.2em;text-transform:uppercase;border-bottom:1px solid var(--text);padding-bottom:6px;margin-bottom:10px}",
      ".ke-index a{display:block;color:var(--text);text-decoration:none;padding:8px 0;border-bottom:1px solid var(--line)}",
      ".ke-index i{display:block;height:2px;background:var(--line);margin-top:6px}.ke-index i u{display:block;height:100%;background:var(--c2);transform-origin:0 50%;transform:scaleX(0);text-decoration:none}",
      ".ke-class{display:grid;grid-template-columns:repeat(4,1fr);gap:0;border:1px solid var(--text)}",
      ".ke-class>div{padding:14px;border-right:1px solid var(--line);font-size:14px}.ke-class>div:last-child{border-right:0}",
      "@media(max-width:760px){.ke-class{grid-template-columns:1fr 1fr}}",
      ".ke-foot{display:flex;justify-content:space-between;font-size:12px;letter-spacing:.1em;text-transform:uppercase;padding:20px 0;border-top:4px double var(--text);margin-top:30px}",
      ".ke-cols a{margin-right:16px;color:var(--c2)}",
      ".ke-copy{font:inherit;background:var(--text);color:var(--bg);border:0;padding:10px 16px;font-size:14px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;margin-top:10px}",
    ].join("\n"),
    render: function (c, h) {
      var H = c.hero, A = c.about, secs = [];
      var date = new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
      var out = '<header class="ke-mast"><div class="row"><span>' + L(h, "vol", "Vol.") + " " + new Date().getFullYear() + '</span><span>' + h.esc(date) + "</span><span>" + L(h, "edition", "Portfolio edition") + "</span></div><h1>" + h.esc(c.brand.logoText) + "</h1><nav>" + navOf(c).map(function (s) { return '<a href="#' + s.id + '">' + h.esc(s.navLabel) + "</a>"; }).join("") + (on(c, "contact") ? '<a href="#contact">' + h.esc(c.brand.contactLabel) + "</a>" : "") + '</nav></header><div class="ke-wrap"><main id="top">';
      out += '<article class="ke-lead"><div><span class="ke-kick">' + h.esc(H.eyebrow) + '</span><h2 data-fx-text>' + h.rich(H.role) + '</h2><div class="ke-by">' + L(h, "by", "By") + " " + h.esc(name(c)) + " · " + H.meta.map(function (m) { return h.esc(m.value) + " " + h.esc(m.label); }).join(" · ") + '</div><div class="ke-cols drop">' + paras(h, A.story) + '</div></div><figure class="ke-fig"><div class="im">' + (H.photo ? '<img src="' + h.esc(h.imgUrl(H.photo)) + '" alt="' + h.esc(name(c)) + '">' : h.pimg(0, "", 900)) + "</div><figcaption>" + h.esc(name(c)) + ", " + h.esc(H.eyebrow) + ".</figcaption></figure></article>";
      if (on(c, "about")) { secs.push(["about", A.eyebrow]); out += '<section class="ke-sec" id="about"><header><h2>' + h.rich(A.storyHeading) + "</h2><span>" + h.esc(A.eyebrow) + "</span></header>" + (A.quote ? '<blockquote class="ke-pull">' + h.rich(A.quote) + "</blockquote>" : "") + '<div class="ke-stats">' + A.stats.map(function (s) { return "<div><b>" + h.esc(s.value) + h.esc(s.suffix) + "</b><span>" + h.esc(s.label) + "</span></div>"; }).join("") + A.facts.map(function (f) { return '<div><b style="font-size:22px;margin-top:20px">' + h.esc(f.v) + "</b><span>" + h.esc(f.k) + "</span></div>"; }).join("") + "</div></section>"; }
      if (on(c, "work")) { secs.push(["work", c.work.eyebrow]); out += '<section class="ke-sec" id="work"><header><h2>' + h.rich(c.work.title) + "</h2><span>" + h.esc(c.work.eyebrow) + '</span></header><div class="ke-three">' + c.work.items.map(function (w) { return '<article><span class="ke-kick">' + h.esc(w.period) + "</span><h3>" + h.esc(w.title) + ", " + h.esc(w.org) + "</h3>" + w.bullets.map(function (b) { return "<p>" + h.esc(b) + "</p>"; }).join("") + "</article>"; }).join("") + "</div></section>"; }
      if (on(c, "projects") && c.projects.items.length) { secs.push(["projects", c.projects.eyebrow]); out += '<section class="ke-sec" id="projects"><header><h2>' + h.rich(c.projects.title) + "</h2><span>" + h.esc(c.projects.eyebrow) + '</span></header><div class="ke-three">' + c.projects.items.map(function (p, i) { return '<article><figure class="ke-fig"><div class="im" style="aspect-ratio:16/10">' + h.itemImg(p, i + 1, p.title, 700) + "</div></figure><h3>" + h.esc(p.title) + "</h3><p>" + h.esc(p.body) + "</p></article>"; }).join("") + "</div></section>"; }
      if (on(c, "skills")) { secs.push(["skills", c.skills.eyebrow]); out += '<section class="ke-sec" id="skills"><header><h2>' + h.rich(c.skills.title) + "</h2><span>" + h.esc(c.skills.eyebrow) + '</span></header><div class="ke-three">' + c.skills.items.map(function (s) { return '<article><span class="ke-kick">' + h.esc(s.tag) + "</span><h3>" + h.esc(s.title) + "</h3><p>" + h.esc(s.body) + " " + h.esc(s.detail) + "</p></article>"; }).join("") + "</div></section>"; }
      if (on(c, "learning")) { secs.push(["learning", c.learning.eyebrow]); out += '<section class="ke-sec" id="learning"><header><h2>' + L(h, "classifieds", "Classifieds") + '</h2><span>' + h.esc(c.learning.eyebrow) + '</span></header><div class="ke-class">' + c.learning.items.map(function (l) { return "<div><b>" + h.esc(l.title) + "</b><br>" + h.esc(l.sub) + '<br><span style="color:var(--soft)">' + h.esc(l.period) + "</span></div>"; }).join("") + "</div></section>"; }
      if (on(c, "contact")) { secs.push(["contact", c.contact.eyebrow]); out += '<section class="ke-sec" id="contact"><header><h2>' + L(h, "letters", "Letters to the editor") + '</h2><span>' + h.esc(c.contact.eyebrow) + '</span></header><div class="ke-cols"><p><b>' + h.rich(c.contact.title) + "</b></p><p>" + h.esc(c.contact.body) + "</p><p>" + links(h, c) + "</p></div>" + (c.contact.email ? '<button class="ke-copy" type="button" data-copy="' + h.esc(c.contact.email) + '">' + L(h, "writeTo", "Write to") + " " + h.esc(c.contact.email) + "</button>" : "") + "</section>"; }
      out += '</main><aside class="ke-index"><b>' + L(h, "inThisEdition", "In this edition") + '</b>' + secs.map(function (s) { return '<a href="#' + s[0] + '" data-ix="' + s[0] + '">' + h.esc(s[1]) + "<i><u></u></i></a>"; }).join("") + "</aside></div>";
      return out + '<footer class="ke-foot"><span>' + h.esc(c.contact.footerLeft) + "</span><span>" + h.esc(c.contact.footerRight) + "</span></footer>";
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var ix = Array.prototype.slice.call(root.querySelectorAll("[data-ix]")).map(function (a) { return [a.querySelector("u"), root.querySelector("#" + a.getAttribute("data-ix"))]; });
      var figs = root.querySelectorAll(".ke-fig .im");
      function upd() {
        ix.forEach(function (p) { if (!p[1]) return; var r = p[1].getBoundingClientRect(), v = Math.max(0, Math.min(1, (innerHeight * 0.5 - r.top) / Math.max(1, r.height))); p[0].style.transform = "scaleX(" + v + ")"; });
        if (h.motion) figs.forEach(function (f) { var r = f.getBoundingClientRect(), im = f.firstElementChild; if (im) im.style.transform = "translate3d(0," + (((r.top + r.height / 2) - innerHeight / 2) * -0.08).toFixed(1) + "px,0)"; });
      }
      upd(); addEventListener("scroll", upd, { passive: true, signal: h.signal });
    },
  };

  /* =====================================================================
     9. NEUMORPHISM: a soft control panel. Everything is pressed out of one surface: a capsule menu that sinks
        under the section in view, the hero as one raised slab with a round portrait lens and stat dials,
        skills as keys that press down, roles that open like drawers.
     ===================================================================== */
  K.neumorphism = {
    name: "Neumorphism: soft control panel",
    css: [
      ".k-neumorphism{--nhi:color-mix(in srgb,var(--bg) 30%,#fff);--nlo:color-mix(in srgb,var(--bg) 84%,#1a2340);--nup:12px 12px 28px var(--nlo),-12px -12px 28px var(--nhi);--nsm:6px 6px 14px var(--nlo),-6px -6px 14px var(--nhi);--nin:inset 6px 6px 13px var(--nlo),inset -6px -6px 13px var(--nhi);background:var(--bg);color:var(--text);min-height:100vh;padding:0 clamp(14px,3vw,40px) 40px;overflow-x:hidden}",
      ".k-neumorphism.dk{--nhi:color-mix(in srgb,var(--bg) 88%,#fff);--nlo:color-mix(in srgb,var(--bg) 40%,#000)}",
      ".kn-top{position:sticky;top:14px;z-index:40;max-width:1180px;margin:14px auto 0;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 22px;border-radius:999px;background:var(--bg);box-shadow:var(--nsm)}",
      ".kn-top b{font-family:var(--fd);font-size:18px;margin-right:auto;white-space:nowrap}",
      ".kn-top nav{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.kn-top nav::-webkit-scrollbar{display:none}",
      ".kn-top nav a{padding:9px 16px;border-radius:999px;color:var(--soft);text-decoration:none;font-size:14px;font-weight:600;white-space:nowrap;transition:box-shadow .25s,color .25s}",
      ".kn-top nav a:hover{box-shadow:var(--nsm);color:var(--text)}.kn-top nav a.on{box-shadow:var(--nin);color:var(--c1)}",
      "@media(max-width:700px){.kn-top{padding-left:16px}.kn-top nav a{padding:8px 11px;font-size:13px}.kn-top b{display:none}}",
      ".kn-wrap{max-width:1180px;margin:0 auto;display:flex;flex-direction:column;gap:clamp(40px,6vw,72px);padding-top:clamp(28px,4vw,48px)}",
      ".kn-slab{background:var(--bg);border-radius:clamp(28px,4vw,48px);box-shadow:var(--nup);padding:clamp(24px,4vw,56px)}",
      ".kn-well{border-radius:28px;box-shadow:var(--nin);padding:clamp(18px,2.4vw,28px)}",
      ".kn-hero{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:clamp(24px,4vw,56px);align-items:center}",
      "@media(max-width:860px){.kn-hero{grid-template-columns:1fr}}",
      ".kn-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;box-shadow:var(--nin);color:var(--c1);font-size:13px;font-weight:700;letter-spacing:.04em}",
      ".kn-pill i{width:8px;height:8px;border-radius:50%;background:var(--c1);box-shadow:0 0 10px var(--c1)}",
      ".kn-hero h1{font-family:var(--fd);font-size:clamp(44px,7vw,96px);line-height:.98;letter-spacing:-.035em;margin:22px 0 14px}",
      ".kn-hero h1 span{color:var(--c1)}.kn-role{font-size:clamp(17px,1.6vw,21px);color:var(--soft);max-width:44ch}",
      ".kn-acts{display:flex;flex-wrap:wrap;gap:14px;margin-top:28px}",
      ".kn-btn{font:inherit;font-weight:700;font-size:15px;padding:14px 24px;border:0;border-radius:999px;background:var(--bg);color:var(--text);box-shadow:var(--nsm);cursor:pointer;text-decoration:none;transition:box-shadow .18s,color .18s}",
      ".kn-btn:hover{box-shadow:8px 8px 18px var(--nlo),-8px -8px 18px var(--nhi)}.kn-btn:active,.kn-btn.on{box-shadow:var(--nin)}",
      ".kn-btn.pri{background:var(--c1);color:var(--on-c1)}",
      ".kn-lens{justify-self:center;width:min(100%,380px);aspect-ratio:1;border-radius:50%;padding:22px;box-shadow:var(--nup);background:var(--bg);position:relative}",
      ".kn-lens>div{width:100%;height:100%;border-radius:50%;overflow:hidden;box-shadow:var(--nin);padding:12px;background:var(--bg)}",
      ".kn-lens img,.kn-lens>div>span{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}",
      ".kn-lens::after{content:'';position:absolute;inset:-14px;border-radius:50%;border:2px dashed color-mix(in srgb,var(--c1) 35%,transparent);animation:knspin 40s linear infinite}",
      "@keyframes knspin{to{transform:rotate(360deg)}}",
      ".kn-dials{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:clamp(18px,3vw,32px);margin-top:clamp(28px,4vw,44px)}",
      ".kn-dial{aspect-ratio:1;max-width:180px;width:100%;justify-self:center;border-radius:50%;box-shadow:var(--nup);display:grid;place-items:center;text-align:center;position:relative;padding:16px}",
      ".kn-dial svg{position:absolute;inset:10px;width:calc(100% - 20px);height:calc(100% - 20px);transform:rotate(-90deg)}",
      ".kn-dial circle{fill:none;stroke-width:6;stroke-linecap:round}.kn-dial .tr{stroke:color-mix(in srgb,var(--text) 8%,transparent)}",
      ".kn-dial .ar{stroke:var(--c1);stroke-dasharray:0 400;transition:stroke-dasharray 1.6s cubic-bezier(.2,.8,.2,1)}",
      ".kn-dial b{display:block;font-family:var(--fd);font-size:clamp(26px,3vw,38px);line-height:1}.kn-dial small{display:block;color:var(--soft);font-size:12px;margin-top:6px;max-width:12ch;line-height:1.3}",
      ".kn-h{display:flex;align-items:center;gap:16px;margin-bottom:clamp(20px,3vw,32px);flex-wrap:wrap}",
      ".kn-h h2{font-family:var(--fd);font-size:clamp(30px,4vw,52px);letter-spacing:-.03em;line-height:1}",
      ".kn-about{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:28px}",
      "@media(max-width:860px){.kn-about{grid-template-columns:1fr}}",
      ".kn-about .prose p{color:var(--soft);font-size:17px;line-height:1.75;margin-bottom:14px}.kn-about h3{font-family:var(--fd);font-size:24px;margin-bottom:12px}",
      ".kn-quote{font-family:var(--fd);font-size:clamp(22px,2.4vw,30px);line-height:1.25}.kn-quote+small{display:block;margin-top:14px;color:var(--soft)}",
      ".kn-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:24px}",
      ".kn-key{font:inherit;color:inherit;text-align:left;border:0;background:var(--bg);border-radius:26px;padding:20px;box-shadow:var(--nup);cursor:pointer;transition:box-shadow .2s,transform .2s;display:flex;flex-direction:column;gap:12px}",
      ".kn-key:hover{transform:translateY(-2px)}.kn-key.on,.kn-key:active{box-shadow:var(--nin);transform:none}",
      ".kn-key .ic{width:54px;height:54px;border-radius:18px;box-shadow:var(--nin);display:grid;place-items:center}",
      ".kn-key h4{font-size:16px}.kn-key p{color:var(--soft);font-size:13.5px;line-height:1.5}",
      ".kn-key .led{width:8px;height:8px;border-radius:50%;background:color-mix(in srgb,var(--text) 18%,transparent);margin-left:auto;transition:background .3s,box-shadow .3s}",
      ".kn-key.on .led{background:var(--c1);box-shadow:0 0 10px var(--c1)}",
      ".kn-jobs{display:flex;flex-direction:column;gap:18px}",
      ".kn-job{border-radius:30px;box-shadow:var(--nup);background:var(--bg);overflow:hidden}",
      ".kn-job>button{all:unset;box-sizing:border-box;width:100%;display:grid;grid-template-columns:auto 1fr auto auto;gap:18px;align-items:center;padding:18px 22px;cursor:pointer}",
      ".kn-job>button:focus-visible{outline:2px solid var(--c1);outline-offset:-4px;border-radius:30px}",
      ".kn-job .lg{width:48px;height:48px;border-radius:50%;box-shadow:var(--nin);display:grid;place-items:center;font-family:var(--fd);font-weight:800;color:var(--c1)}",
      ".kn-job h4{font-size:17px}.kn-job p{color:var(--soft);font-size:14px}.kn-job time{color:var(--soft);font-size:13px;white-space:nowrap}",
      ".kn-job .tg{width:36px;height:36px;border-radius:50%;box-shadow:var(--nsm);display:grid;place-items:center;transition:transform .3s,box-shadow .3s}",
      ".kn-job.open .tg{transform:rotate(45deg);box-shadow:var(--nin)}",
      ".kn-job .bd{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s cubic-bezier(.2,.8,.2,1)}.kn-job.open .bd{grid-template-rows:1fr}",
      ".kn-job .bd>div{overflow:hidden}.kn-job ul{margin:0;padding:16px 20px 16px 36px;border-radius:22px;box-shadow:var(--nin);color:var(--soft);font-size:14.5px;line-height:1.6}",
      ".kn-job .bx{display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr);gap:20px;align-items:start;margin:0 22px 22px 88px}.kn-job .bx.solo{grid-template-columns:minmax(0,1fr)}.kn-job .bx.solo figure{max-width:420px}",
      ".kn-job .bx figure{margin:0;aspect-ratio:16/10;border-radius:22px;overflow:hidden;box-shadow:var(--nin);padding:8px}.kn-job .bx img,.kn-job .bx figure>span{width:100%;height:100%;object-fit:cover;border-radius:16px;display:block}",
      ".kn-job .lg.ph{padding:4px;overflow:hidden}.kn-job .lg.ph img,.kn-job .lg.ph>span{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}",
      ".kn-job.flat>button{cursor:default}.kn-job.flat .tg{box-shadow:none}",
      "@media(max-width:640px){.kn-job>button{grid-template-columns:auto 1fr auto}.kn-job time{display:none}.kn-job .bx{grid-template-columns:minmax(0,1fr);margin-left:22px}}",
      ".kn-projs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:26px}",
      ".kn-proj{background:var(--bg);border-radius:30px;padding:14px 14px 20px;box-shadow:var(--nup);text-decoration:none;color:inherit;display:flex;flex-direction:column;gap:14px;transition:box-shadow .25s}",
      ".kn-proj:hover{box-shadow:var(--nsm)}.kn-proj figure{margin:0;aspect-ratio:16/11;border-radius:22px;overflow:hidden;box-shadow:var(--nin);padding:8px}",
      ".kn-proj img,.kn-proj figure>span{width:100%;height:100%;object-fit:cover;border-radius:16px;display:block}.kn-proj h4{font-size:17px;padding:0 6px}.kn-proj p{color:var(--soft);font-size:14px;padding:0 6px}",
      ".kn-learn{display:flex;flex-wrap:wrap;gap:16px}",
      ".kn-chip{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;border-radius:999px;box-shadow:var(--nsm)}",
      ".kn-chip .ic{width:40px;height:40px;border-radius:50%;box-shadow:var(--nin);display:grid;place-items:center}.kn-chip b{display:block;font-size:14px}.kn-chip span{font-size:12px;color:var(--soft)}",
      ".kn-contact{text-align:center;display:flex;flex-direction:column;align-items:center;gap:20px}",
      ".kn-contact h2{font-family:var(--fd);font-size:clamp(34px,5vw,64px);letter-spacing:-.03em;line-height:1}.kn-contact>p{color:var(--soft);max-width:52ch}",
      ".kn-big{font:inherit;font-weight:800;font-size:clamp(16px,1.8vw,20px);width:min(100%,420px);padding:24px 30px;border:0;border-radius:999px;background:var(--bg);color:var(--c1);box-shadow:var(--nup);cursor:pointer;transition:box-shadow .15s}",
      ".kn-big:active,.kn-big.done{box-shadow:var(--nin)}",
      ".kn-links{display:flex;flex-wrap:wrap;justify-content:center;gap:14px}.kn-links a{padding:12px 18px;border-radius:999px;box-shadow:var(--nsm);text-decoration:none;font-weight:600;font-size:14px;color:var(--text)}.kn-links a:hover{color:var(--c1)}.kn-links a:active{box-shadow:var(--nin)}",
      ".kn-foot{max-width:1180px;margin:clamp(40px,6vw,64px) auto 0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:16px 24px;border-radius:999px;box-shadow:var(--nin);color:var(--soft);font-size:13px}",
      "@media(prefers-reduced-motion:reduce){.kn-lens::after{animation:none}}",
    ].join("\n"),
    render: function (c, h) {
      var H = c.hero, A = c.about, out = "";
      var av = h.heroPic ? '<img src="' + h.esc(h.heroPic) + '" alt="' + h.esc(name(c)) + '">' : h.pimg(0, "", 600);
      // the about section's numbers, else the hero's highlights that hold a number
      var stats = (A.stats.length ? A.stats.map(function (s) { return { v: parseFloat(s.value) || 0, suf: s.suffix || "", l: s.label }; }) : H.meta.filter(function (m) { return /\d/.test(m.value); }).map(function (m) { return { v: parseFloat(m.value) || 0, suf: String(m.value).replace(/[\d.,]/g, ""), l: m.label }; })).slice(0, 4);
      var max = Math.max.apply(null, stats.map(function (s) { return s.v; }).concat([1]));
      out += '<header class="kn-top"><b>' + ic(h) + h.esc(c.brand.logoText) + "</b><nav>" + navOf(c).map(function (s) { return '<a href="#' + s.id + '" data-nav="' + s.id + '">' + h.esc(s.navLabel) + "</a>"; }).join("") + (on(c, "contact") ? '<a href="#contact" data-nav="contact">' + h.esc(c.brand.contactLabel) + "</a>" : "") + "</nav></header>";
      out += '<main class="kn-wrap" id="top"><section class="kn-slab" id="hero"><div class="kn-hero"><div><span class="kn-pill"><i></i>' + h.esc(H.eyebrow) + '</span><h1 data-fx-text>' + h.esc(H.firstName) + " <span>" + h.esc(H.lastName) + '</span></h1><p class="kn-role">' + h.rich(H.role) + '</p><div class="kn-acts">' + (on(c, "contact") ? '<a class="kn-btn pri" href="#contact">' + h.esc(c.brand.contactLabel) + "</a>" : "") + (on(c, "work") ? '<a class="kn-btn" href="#work">' + h.esc(c.work.eyebrow || c.work.title) + "</a>" : "") + '</div></div><div class="kn-lens"><div>' + av + "</div></div></div>";
      if (stats.length) out += '<div class="kn-dials">' + stats.map(function (s) { return '<div class="kn-dial" data-p="' + Math.max(0.12, Math.min(1, s.v / max)).toFixed(3) + '"><svg viewBox="0 0 100 100"><circle class="tr" cx="50" cy="50" r="44"/><circle class="ar" cx="50" cy="50" r="44"/></svg><div><b data-to="' + s.v + '" data-suf="' + h.esc(s.suf) + '">' + h.esc(s.v + s.suf) + "</b><small>" + h.esc(s.l) + "</small></div></div>"; }).join("") + "</div>";
      out += "</section>";
      if (on(c, "about")) out += '<section id="about"><div class="kn-h"><span class="kn-pill">' + h.esc(A.eyebrow) + '</span></div><div class="kn-about"><div class="kn-slab prose"><h3>' + h.rich(A.storyHeading) + "</h3>" + paras(h, A.story) + "</div>" + (A.quote ? '<div class="kn-well"><p class="kn-quote">' + h.rich(A.quote) + "</p><small>" + h.esc(A.quoteLabel) + "</small></div>" : "") + "</div></section>";
      if (on(c, "skills")) out += '<section id="skills"><div class="kn-h"><span class="kn-pill">' + h.esc(c.skills.eyebrow) + "</span><h2>" + h.rich(c.skills.title) + '</h2></div><div class="kn-keys">' + c.skills.items.map(function (s, i) { return '<button type="button" class="kn-key" data-key><span style="display:flex;align-items:center"><span class="ic">' + h.mo(s.shape, "var(--" + (s.color === "surface" || s.color === "deep" || !s.color ? ["c1", "c2", "c3"][i % 3] : s.color) + ")", 30) + '</span><i class="led"></i></span><h4>' + h.esc(s.title) + "</h4><p>" + h.esc(s.detail) + "</p></button>"; }).join("") + "</div></section>";
      if (on(c, "work")) out += '<section id="work"><div class="kn-h"><span class="kn-pill">' + h.esc(c.work.eyebrow) + "</span><h2>" + h.rich(c.work.title) + '</h2></div><div class="kn-jobs">' + c.work.items.map(function (w, i) {
        // the card image shows in the round badge and, opened, beside the highlights; a role with nothing to open has no toggle
        var pic = w.image ? h.itemImg(w, i, w.title, 700) : "", body = !!(pic || w.bullets.length), op = body && i === 0;
        return '<article class="kn-job' + (op ? " open" : "") + (body ? "" : " flat") + '"><button type="button"' + (body ? ' aria-expanded="' + op + '"' : " tabindex=\"-1\"") + '><span class="lg' + (pic ? " ph" : "") + '">' + (pic || h.esc((w.org || "?").trim()[0])) + "</span><span><h4>" + h.esc(w.title) + "</h4><p>" + h.esc(w.org) + (w.orgNote ? " · " + h.esc(w.orgNote) : "") + "</p></span><time>" + h.esc(w.period) + '</time><span class="tg" aria-hidden="true">' + (body ? "+" : "") + '</span></button><div class="bd"><div>' + (body ? '<div class="bx' + (pic && w.bullets.length ? "" : " solo") + '">' + (pic ? "<figure>" + pic + "</figure>" : "") + (w.bullets.length ? "<ul>" + w.bullets.map(function (b) { return "<li>" + h.esc(b) + "</li>"; }).join("") + "</ul>" : "") + "</div>" : "") + "</div></div></article>"; }).join("") + "</div></section>";
      if (on(c, "projects")) { var pr = projectsOf(c); out += '<section id="projects"><div class="kn-h"><span class="kn-pill">' + h.esc(c.projects.eyebrow || "") + "</span><h2>" + h.rich(c.projects.title) + '</h2></div><div class="kn-projs">' + pr.map(function (p, i) { return '<a class="kn-proj" ' + (p.url ? 'href="' + h.esc(h.safeUrl(p.url)) + '" target="_blank" rel="noopener"' : "") + "><figure>" + h.itemImg(p, i + 2, p.title, 700) + "</figure><h4>" + h.esc(p.title) + "</h4><p>" + h.esc(p.body) + "</p></a>"; }).join("") + "</div></section>"; }
      if (on(c, "learning")) out += '<section id="learning"><div class="kn-h"><span class="kn-pill">' + h.esc(c.learning.eyebrow || "") + "</span><h2>" + h.rich(c.learning.title) + '</h2></div><div class="kn-learn">' + c.learning.items.map(function (l) { return '<div class="kn-chip"><span class="ic">' + h.mo(l.shape, "var(--c1)", 24) + "</span><div><b>" + h.esc(l.title) + "</b><span>" + h.esc(l.sub) + (l.period ? " · " + h.esc(l.period) : "") + "</span></div></div>"; }).join("") + "</div></section>";
      if (on(c, "contact")) out += '<section id="contact" class="kn-slab kn-contact"><span class="kn-pill">' + h.esc(c.contact.eyebrow || c.brand.contactLabel || "") + "</span><h2>" + h.rich(c.contact.title) + "</h2><p>" + h.esc(c.contact.body) + "</p>" + (c.contact.email ? '<button type="button" class="kn-big" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.email) + "</button>" : "") + '<div class="kn-links">' + links(h, c) + "</div></section>";
      return out + '</main><footer class="kn-foot"><span>' + h.esc(c.contact.footerLeft) + "</span><span>" + h.esc(c.contact.footerRight) + "</span></footer>";
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var k = root.closest(".k-neumorphism") || root;
      // the light edge and the shade are mixed for a light or a dark page
      try { var bg = getComputedStyle(k).backgroundColor.match(/\d+(\.\d+)?/g).map(Number); k.classList.toggle("dk", 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2] < 110); } catch (e) {}
      root.querySelectorAll("[data-key]").forEach(function (b) { b.addEventListener("click", function () { b.classList.toggle("on"); b.setAttribute("aria-pressed", b.classList.contains("on")); }, { signal: h.signal }); });
      root.querySelectorAll(".kn-job:not(.flat)>button").forEach(function (b) { b.addEventListener("click", function () { var j = b.parentNode, o = !j.classList.contains("open"); j.classList.toggle("open", o); b.setAttribute("aria-expanded", o); }, { signal: h.signal }); });
      root.querySelectorAll(".kn-big").forEach(function (b) { b.addEventListener("click", function () { b.classList.add("done"); setTimeout(function () { b.classList.remove("done"); }, 900); }, { signal: h.signal }); });
      var navs = root.querySelectorAll("[data-nav]");
      var stop1 = inView(Array.prototype.slice.call(root.querySelectorAll("main section[id]")), function (el, vis) { if (vis) navs.forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-nav") === el.id); }); }, { rootMargin: "-45% 0px -50% 0px" });
      var stop2 = inView(Array.prototype.slice.call(root.querySelectorAll(".kn-dial")), function (el, vis) {
        if (!vis || el.classList.contains("in")) return; el.classList.add("in");
        var ar = el.querySelector(".ar"), p = +el.getAttribute("data-p"); if (ar) ar.style.strokeDasharray = (276.5 * p).toFixed(1) + " 400";
        var b = el.querySelector("b"), to = +b.getAttribute("data-to"), suf = b.getAttribute("data-suf"), t0 = performance.now(), dec = to % 1 ? 1 : 0;
        (function step(t) { var q = h.motion ? Math.min(1, (t - t0) / 1400) : 1; b.textContent = (to * (1 - Math.pow(1 - q, 3))).toFixed(dec) + suf; if (q < 1) requestAnimationFrame(step); })(t0);
      });
      return function () { stop1(); stop2(); };
    },
  };

  /* =====================================================================
     10. SPATIAL UI: windows floating in a lit room, as on a headset. A glass tab bar floats at the side, the hero
         window and the portrait in front of it turn toward the pointer, every section is a window that comes forward
         from the depth as it scrolls in, and tiles catch a soft light where the pointer rests.
     ===================================================================== */
  K["spatial-ui"] = {
    name: "Spatial UI: floating windows",
    css: [
      ".k-spatial-ui{--win:color-mix(in srgb,var(--surface) 46%,transparent);--rim:rgb(255 255 255 / .16);--drop:0 60px 100px -46px rgb(0 0 0 / .8),0 16px 30px -16px rgb(0 0 0 / .5);position:relative;min-height:100vh;color:var(--text);overflow-x:clip;padding:0 clamp(12px,3vw,40px) 60px clamp(96px,9vw,130px)}",
      ".k-spatial-ui.lt{--win:color-mix(in srgb,var(--surface) 62%,transparent);--rim:rgb(255 255 255 / .8);--drop:0 60px 100px -46px rgb(20 30 70 / .4),0 16px 30px -16px rgb(20 30 70 / .2)}",
      "@media(max-width:760px){.k-spatial-ui{padding:0 12px 120px}}",
      // the room sits behind the page, so the page itself has no background of its own
      "html:has(.k-spatial-ui){background:var(--bg)}body:has(.k-spatial-ui){background:transparent!important}",
      ".ksu-room{position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(60% 45% at 50% 112%,color-mix(in srgb,var(--c1) 45%,transparent),transparent 70%),radial-gradient(40% 38% at 4% 4%,color-mix(in srgb,var(--c2) 34%,transparent),transparent 70%),radial-gradient(42% 40% at 98% 10%,color-mix(in srgb,var(--c3) 28%,transparent),transparent 70%),var(--bg)}",
      ".ksu-room::after{content:'';position:absolute;left:-25%;right:-25%;bottom:-30vh;height:70vh;opacity:.32;background-image:linear-gradient(color-mix(in srgb,var(--c1) 65%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--c1) 65%,transparent) 1px,transparent 1px);background-size:72px 72px;transform:perspective(620px) rotateX(64deg);transform-origin:50% 0;-webkit-mask-image:linear-gradient(transparent,#000 30%,transparent 92%);mask-image:linear-gradient(transparent,#000 30%,transparent 92%)}",
      ".ksu-glass{background:var(--win);-webkit-backdrop-filter:blur(36px) saturate(1.8);backdrop-filter:blur(36px) saturate(1.8);border:1px solid var(--rim);box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),inset 0 -1px 0 rgb(0 0 0 / .1),var(--drop)}",
      ".ksu-bar{position:fixed;left:clamp(14px,2vw,28px);top:50%;transform:translateY(-50%);z-index:50;display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:40px}",
      ".ksu-bar a{position:relative;display:grid;place-items:center;width:48px;height:48px;border-radius:50%;text-decoration:none;color:var(--text);font-weight:800;font-size:15px;transition:background .25s,transform .25s}",
      ".ksu-bar a:hover{background:color-mix(in srgb,var(--text) 12%,transparent);transform:scale(1.08)}.ksu-bar a.on{background:color-mix(in srgb,var(--text) 18%,transparent)}",
      ".ksu-bar a span{position:absolute;left:calc(100% + 14px);top:50%;translate:0 -50%;white-space:nowrap;padding:7px 14px;border-radius:999px;font-size:13px;font-weight:600;opacity:0;pointer-events:none;transition:opacity .2s,translate .2s;background:var(--win);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid var(--rim)}",
      ".ksu-bar a:hover span,.ksu-bar a:focus-visible span{opacity:1;translate:4px -50%}",
      "@media(max-width:760px){.ksu-bar{top:auto;bottom:14px;left:50%;transform:translateX(-50%);flex-direction:row;max-width:calc(100% - 24px);overflow-x:auto}.ksu-bar a span{display:none}}",
      ".ksu-stage{max-width:1180px;margin:0 auto;display:flex;flex-direction:column;gap:clamp(36px,6vw,80px);padding-top:clamp(28px,5vw,60px)}",
      ".ksu-hero{position:relative;min-height:min(86vh,820px);display:grid;place-items:center;perspective:1600px}",
      ".ksu-scene{position:relative;width:100%;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);align-items:center;transform-style:preserve-3d;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .6s cubic-bezier(.2,.8,.2,1)}",
      "@media(max-width:860px){.ksu-scene{grid-template-columns:1fr}}",
      ".ksu-main{border-radius:44px;padding:clamp(28px,5vw,72px);transform:translateZ(0)}",
      ".ksu-chip{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;font-size:13px;font-weight:600;background:color-mix(in srgb,var(--text) 9%,transparent);border:1px solid var(--rim)}",
      ".ksu-chip i{width:8px;height:8px;border-radius:50%;background:var(--c1);box-shadow:0 0 12px var(--c1)}",
      ".ksu-main h1{font-family:var(--fd);font-size:clamp(46px,7.4vw,104px);line-height:.96;letter-spacing:-.04em;margin:22px 0 16px}",
      ".ksu-main p{color:var(--soft);font-size:clamp(17px,1.6vw,21px);max-width:44ch}",
      ".ksu-orn{display:flex;gap:10px;flex-wrap:wrap;margin-top:30px}",
      ".ksu-btn{font:inherit;font-weight:700;font-size:15px;padding:13px 22px;border-radius:999px;border:1px solid var(--rim);background:color-mix(in srgb,var(--text) 9%,transparent);color:var(--text);cursor:pointer;text-decoration:none;transition:transform .22s,box-shadow .22s,background .22s;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}",
      ".ksu-btn:hover{transform:scale(1.05);box-shadow:0 0 0 1px rgb(255 255 255 / .3),0 14px 30px -10px color-mix(in srgb,var(--c1) 75%,transparent)}",
      ".ksu-btn.pri{background:var(--c1);color:var(--on-c1);border-color:transparent;box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 12px 28px -10px color-mix(in srgb,var(--c1) 80%,transparent)}",
      ".ksu-pic{position:relative;margin-left:-14%;border-radius:36px;padding:10px;transform:translateZ(90px) translate(var(--px,0px),var(--py,0px));transition:transform .6s cubic-bezier(.2,.8,.2,1)}",
      "@media(max-width:860px){.ksu-pic{margin:-40px 8% 0;transform:none}}",
      ".ksu-pic figure{margin:0;aspect-ratio:4/5;border-radius:28px;overflow:hidden}.ksu-pic img,.ksu-pic figure>span{width:100%;height:100%;object-fit:cover;display:block}",
      ".ksu-grab{display:block;width:72px;height:6px;border-radius:9px;margin:14px auto 0;background:color-mix(in srgb,var(--text) 30%,transparent)}",
      ".ksu-win{border-radius:40px;padding:clamp(24px,4.4vw,60px);opacity:0;transform:perspective(1400px) translateZ(-160px) rotateX(8deg);filter:blur(6px);transition:opacity .9s,transform 1s cubic-bezier(.2,.8,.2,1),filter .9s}",
      ".ksu-win.in,.ksu-still .ksu-win{opacity:1;transform:none;filter:none}",
      ".ksu-h{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:clamp(20px,3vw,34px)}",
      ".ksu-h h2{font-family:var(--fd);font-size:clamp(30px,4vw,54px);letter-spacing:-.035em;line-height:1}",
      ".ksu-tile{position:relative;border-radius:26px;padding:22px;background:color-mix(in srgb,var(--surface) 40%,transparent);border:1px solid var(--rim);box-shadow:inset 0 1px 0 rgb(255 255 255 / .25);overflow:hidden;transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s}",
      ".ksu-tile::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(240px circle at var(--gx,50%) var(--gy,50%),rgb(255 255 255 / .22),transparent 60%)}",
      ".ksu-tile:hover{transform:translateY(-6px) scale(1.02);box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 30px 50px -24px rgb(0 0 0 / .55),0 0 0 1.5px color-mix(in srgb,var(--c1) 55%,transparent)}.ksu-tile:hover::before{opacity:1}",
      ".ksu-about{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:22px}@media(max-width:860px){.ksu-about{grid-template-columns:1fr}}",
      ".ksu-about .prose p{color:var(--soft);font-size:17px;line-height:1.75;margin-bottom:14px}.ksu-about h3{font-family:var(--fd);font-size:24px;margin-bottom:12px}",
      ".ksu-stats{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-content:start}.ksu-stats b{display:block;font-family:var(--fd);font-size:clamp(30px,3.4vw,46px);line-height:1}.ksu-stats small{color:var(--soft);font-size:13px}",
      ".ksu-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}",
      ".ksu-grid h4{font-size:16px;margin-top:12px}.ksu-grid p{color:var(--soft);font-size:14px;line-height:1.5}",
      ".ksu-rail{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(280px,360px);gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 4px 18px;scrollbar-width:thin}",
      ".ksu-rail>*{scroll-snap-align:start}.ksu-rail time{display:inline-block;font-size:12px;font-weight:700;padding:5px 11px;border-radius:999px;background:color-mix(in srgb,var(--c1) 22%,transparent)}",
      ".ksu-rail h4{font-size:18px;margin-top:14px}.ksu-rail p{color:var(--soft);font-size:14px}.ksu-rail ul{margin:12px 0 0 18px;color:var(--soft);font-size:14px;line-height:1.55}",
      ".ksu-projs{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px}.ksu-projs a{text-decoration:none;color:inherit;padding:10px 10px 18px}",
      ".ksu-projs figure{margin:0;aspect-ratio:16/10;border-radius:18px;overflow:hidden}.ksu-projs img,.ksu-projs figure>span{width:100%;height:100%;object-fit:cover;display:block}.ksu-projs h4{font-size:17px;margin:14px 8px 4px}.ksu-projs p{color:var(--soft);font-size:14px;margin:0 8px}",
      ".ksu-learn{display:flex;flex-wrap:wrap;gap:12px}.ksu-learn>div{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;border-radius:999px}.ksu-learn b{display:block;font-size:14px}.ksu-learn span{font-size:12px;color:var(--soft)}",
      ".ksu-contact{text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px}.ksu-contact h2{font-family:var(--fd);font-size:clamp(34px,5vw,68px);letter-spacing:-.035em;line-height:1}.ksu-contact>p{color:var(--soft);max-width:52ch}",
      ".ksu-contact>.ksu-btn{font-size:clamp(16px,1.8vw,20px);padding:18px 30px}",
      ".ksu-foot{max-width:1180px;margin:40px auto 0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 24px;border-radius:999px;color:var(--soft);font-size:13px}",
      "@media(prefers-reduced-motion:reduce){.ksu-scene,.ksu-pic{transform:none!important}.ksu-win{opacity:1;transform:none;filter:none}}",
    ].join("\n"),
    render: function (c, h) {
      var H = c.hero, A = c.about, out = '<div class="ksu-room" aria-hidden="true"></div>';
      var av = h.heroPic ? '<img src="' + h.esc(h.heroPic) + '" alt="' + h.esc(name(c)) + '">' : h.pimg(0, "", 700);
      var items = navOf(c).concat(on(c, "contact") ? [{ id: "contact", navLabel: c.brand.contactLabel }] : []);
      out += '<nav class="ksu-bar ksu-glass" aria-label="' + h.esc(c.brand.logoText) + '"><a href="#top" data-nav="top" aria-label="' + h.esc(c.brand.logoText) + '">' + (ic(h) || "●") + "<span>" + h.esc(c.brand.logoText) + "</span></a>" + items.map(function (s) { var t = String(s.navLabel || s.id); return '<a href="#' + s.id + '" data-nav="' + s.id + '" aria-label="' + h.esc(t) + '">' + h.esc(chars(t)[0] || "•") + "<span>" + h.esc(t) + "</span></a>"; }).join("") + "</nav>";
      out += '<main class="ksu-stage" id="top"><section class="ksu-hero" id="hero"><div class="ksu-scene"><div class="ksu-main ksu-glass"><span class="ksu-chip"><i></i>' + h.esc(H.eyebrow) + '</span><h1 data-fx-text>' + h.esc(name(c)) + "</h1><p>" + h.rich(H.role) + '</p><div class="ksu-orn">' + (on(c, "contact") ? '<a class="ksu-btn pri" href="#contact">' + h.esc(c.brand.contactLabel) + "</a>" : "") + (on(c, "projects") || on(c, "work") ? '<a class="ksu-btn" href="#' + (on(c, "projects") ? "projects" : "work") + '">' + h.esc(on(c, "projects") ? c.projects.title : c.work.title) + "</a>" : "") + '</div></div><div class="ksu-pic ksu-glass"><figure>' + av + '</figure></div></div><span class="ksu-grab" aria-hidden="true"></span></section>';
      function win(id, cls, head, body) { return '<section id="' + id + '" class="ksu-win ksu-glass ' + (cls || "") + '">' + head + body + '</section>'; }
      function hd(eb, t) { return '<div class="ksu-h"><h2>' + h.rich(t) + "</h2>" + (eb ? '<span class="ksu-chip">' + h.esc(eb) + "</span>" : "") + "</div>"; }
      if (on(c, "about")) out += win("about", "", hd(A.eyebrow, A.storyHeading || ""), '<div class="ksu-about"><div class="prose">' + paras(h, A.story) + (A.quote ? '<p style="font-family:var(--fd);font-size:22px;color:var(--text)">' + h.rich(A.quote) + "</p>" : "") + '</div><div class="ksu-stats">' + A.stats.map(function (s) { return '<div class="ksu-tile"><b>' + h.esc(s.value) + h.esc(s.suffix) + "</b><small>" + h.esc(s.label) + "</small></div>"; }).join("") + "</div></div>");
      if (on(c, "skills")) out += win("skills", "", hd(c.skills.eyebrow, c.skills.title), '<div class="ksu-grid">' + c.skills.items.map(function (s, i) { return '<div class="ksu-tile">' + h.mo(s.shape, "var(--" + (s.color === "surface" || s.color === "deep" || !s.color ? ["c1", "c2", "c3"][i % 3] : s.color) + ")", 38) + "<h4>" + h.esc(s.title) + "</h4><p>" + h.esc(s.detail) + "</p></div>"; }).join("") + "</div>");
      if (on(c, "work")) out += win("work", "", hd(c.work.eyebrow, c.work.title), '<div class="ksu-rail">' + c.work.items.map(function (w) { return '<article class="ksu-tile"><time>' + h.esc(w.period) + "</time><h4>" + h.esc(w.title) + "</h4><p>" + h.esc(w.org) + (w.orgNote ? " · " + h.esc(w.orgNote) : "") + "</p>" + (w.bullets.length ? "<ul>" + w.bullets.slice(0, 3).map(function (b) { return "<li>" + h.esc(b) + "</li>"; }).join("") + "</ul>" : "") + "</article>"; }).join("") + "</div>");
      if (on(c, "projects")) { var pr = projectsOf(c); out += win("projects", "", hd(c.projects.eyebrow, c.projects.title), '<div class="ksu-projs">' + pr.map(function (p, i) { return '<a class="ksu-tile" ' + (p.url ? 'href="' + h.esc(h.safeUrl(p.url)) + '" target="_blank" rel="noopener"' : "") + "><figure>" + h.itemImg(p, i + 2, p.title, 700) + "</figure><h4>" + h.esc(p.title) + "</h4><p>" + h.esc(p.body) + "</p></a>"; }).join("") + "</div>"); }
      if (on(c, "learning")) out += win("learning", "", hd(c.learning.eyebrow, c.learning.title), '<div class="ksu-learn">' + c.learning.items.map(function (l) { return '<div class="ksu-tile">' + h.mo(l.shape, "var(--c1)", 30) + "<div><b>" + h.esc(l.title) + "</b><span>" + h.esc(l.sub) + (l.period ? " · " + h.esc(l.period) : "") + "</span></div></div>"; }).join("") + "</div>");
      if (on(c, "contact")) out += win("contact", "ksu-contact", '<span class="ksu-chip"><i></i>' + h.esc(c.contact.eyebrow || c.brand.contactLabel || "") + "</span><h2>" + h.rich(c.contact.title) + "</h2><p>" + h.esc(c.contact.body) + "</p>", (c.contact.email ? '<button type="button" class="ksu-btn pri" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.email) + "</button>" : "") + '<div class="ksu-orn" style="justify-content:center">' + links(h, c, "ksu-btn") + "</div>");
      return out + '</main><footer class="ksu-foot ksu-glass"><span>' + h.esc(c.contact.footerLeft) + "</span><span>" + h.esc(c.contact.footerRight) + "</span></footer>";
    },
    init: function (root, c, h) {
      bindCopy(root, h);
      var k = root.closest(".k-spatial-ui") || root;
      try { var bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim(), n = parseInt(bg.replace("#", ""), 16); if (!isNaN(n)) k.classList.toggle("lt", 0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255) > 140); } catch (e) {}
      if (!h.motion) k.classList.add("ksu-still");
      var navs = root.querySelectorAll("[data-nav]");
      var stop1 = inView(Array.prototype.slice.call(root.querySelectorAll("main section[id]")), function (el, vis) { if (vis) navs.forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-nav") === el.id || (el.id === "hero" && a.getAttribute("data-nav") === "top")); }); }, { rootMargin: "-45% 0px -50% 0px" });
      var stop2 = inView(Array.prototype.slice.call(root.querySelectorAll(".ksu-win")), function (el, vis) { if (vis) el.classList.add("in"); }, { threshold: 0.08 });
      var scene = root.querySelector(".ksu-scene"), pic = root.querySelector(".ksu-pic"), raf = 0, px = 0, py = 0;
      function move() { raf = 0; if (scene) { scene.style.setProperty("--ry", (px * 7).toFixed(2) + "deg"); scene.style.setProperty("--rx", (-py * 5).toFixed(2) + "deg"); } if (pic) { pic.style.setProperty("--px", (px * 26).toFixed(1) + "px"); pic.style.setProperty("--py", (py * 20).toFixed(1) + "px"); } }
      if (h.motion) addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; if (!raf) raf = requestAnimationFrame(move); }, { passive: true, signal: h.signal });
      // where the pointer rests, the glass catches the light
      root.addEventListener("pointermove", function (e) { var t = e.target.closest && e.target.closest(".ksu-tile"); if (!t) return; var r = t.getBoundingClientRect(); t.style.setProperty("--gx", (e.clientX - r.left) + "px"); t.style.setProperty("--gy", (e.clientY - r.top) + "px"); }, { passive: true, signal: h.signal });
      return function () { stop1(); stop2(); };
    },
  };

  /* ---------- the sections the page adds to a layout: the social photo wall, kind words and the message form ----------
     Each page-style layout says how such a section looks in it: x.cls (the section's classes), x.head (its heading, in the
     layout's own markup), x.secs (the elements the wall is placed among) and the styles for the quotes, the form and the photos.
     Text passed to head is already safe HTML. */
  function X(id, x, css) { K[id].x = x; K[id].css += "\n" + css.join("\n"); }
  X("solare", { cls: "ks-sec", head: function (eb, title, text) { return '<div class="ks-lab"><span>' + eb + '</span><span></span></div><h2 class="ks-big">' + title + "</h2>" + (text ? '<p class="px-lede">' + text + "</p>" : "") + '<div class="px-gap"></div>'; } }, [
    ".k-solare .px-gap{height:56px}.k-solare .px-lede{color:var(--soft);font-size:17px;line-height:1.7;max-width:56ch;margin-top:28px}",
    ".k-solare .pf-q{gap:0;grid-template-columns:repeat(3,1fr);border-left:1px solid var(--line);border-top:1px solid var(--line)}",
    ".k-solare .pf-q figure{border:0;border-right:1px solid var(--line);border-bottom:1px solid var(--line);border-radius:0;background:none;padding:28px;min-height:230px;transition:background .4s,color .4s}",
    ".k-solare .pf-q figure:hover{background:var(--c1);color:var(--on-c1)}.k-solare .pf-q figure:hover figcaption,.k-solare .pf-q figure:hover figcaption b{color:inherit}",
    ".k-solare .pf-q blockquote{font-family:var(--fd);font-size:clamp(20px,2vw,30px);line-height:1.2}",
    ".k-solare .pf-q figcaption{font-size:12px;letter-spacing:.14em;text-transform:uppercase}",
    ".k-solare .pf-f{max-width:760px;gap:30px;grid-template-columns:1fr 1fr}.k-solare .pf-f .mf-m,.k-solare .pf-f button{grid-column:1/-1}",
    ".k-solare .pf-f label span{font-size:12px;letter-spacing:.2em;text-transform:uppercase}",
    ".k-solare .pf-f input,.k-solare .pf-f textarea{background:none;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:10px 0;font-size:20px}",
    ".k-solare .pf-f input:focus,.k-solare .pf-f textarea:focus{outline:0;border-color:var(--c1)}",
    ".k-solare .pf-b,.k-solare .sw-btn{font:inherit;font-family:var(--fd);font-weight:400;font-size:clamp(22px,3vw,40px);background:none;border:0;border-bottom:1px solid currentColor;border-radius:0;color:var(--c1);padding:4px 0;cursor:pointer;text-decoration:none}",
    ".k-solare .sw-t{border-radius:6px;border:0}.k-solare .sw-fw{margin-top:42px}",
    "@media(max-width:760px){.k-solare .pf-q,.k-solare .pf-f{grid-template-columns:1fr}}",
  ]);
  X("tech-lead", { cls: "kt-x", head: function (eb, title, text) { return '<div class="kt-h"><h3>' + title + "</h3><span>" + eb + "</span></div>" + (text ? '<p class="px-lede">' + text + "</p>" : ""); } }, [
    ".k-tech-lead .px-lede{color:var(--soft);font-size:15px;margin:-12px 0 22px;max-width:60ch}",
    ".k-tech-lead .pf-q{gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}.k-tech-lead .pf-q figure{border-radius:16px;padding:20px}.k-tech-lead .pf-q blockquote{font-size:15px}",
    ".k-tech-lead .pf-f{max-width:none;grid-template-columns:1fr 1fr;gap:14px;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:20px}.k-tech-lead .pf-f .mf-m,.k-tech-lead .pf-f button{grid-column:1/-1}",
    ".k-tech-lead .pf-f label span{font-size:13px}.k-tech-lead .pf-f input,.k-tech-lead .pf-f textarea{background:var(--bg);border-radius:10px;font-size:15px;padding:10px 12px}",
    ".k-tech-lead .pf-b,.k-tech-lead .sw-btn{font:inherit;font-size:14px;font-weight:600;padding:9px 16px;border-radius:999px;border:1px solid var(--c1);background:var(--c1);color:var(--on-c1);cursor:pointer;text-decoration:none}",
    ".k-tech-lead .sw-g{gap:12px}.k-tech-lead .sw-t{border-radius:14px}.k-tech-lead .sw-fw{margin-top:18px}",
    "@media(max-width:640px){.k-tech-lead .pf-f{grid-template-columns:1fr}}",
  ]);
  X("studio-pop", { cls: "kp-card w12 kp-x", secs: ".kp-board > article", head: function (eb, title, text) { return "<h2>" + title + "</h2>" + (text ? "<p>" + text + "</p>" : "") + '<div class="px-gap"></div>'; } }, [
    ".k-studio-pop .px-gap{height:22px}.k-studio-pop .sw.kp-x{background:transparent;border-style:dashed;box-shadow:none;text-align:center}",
    ".k-studio-pop .pf-q{gap:18px}.k-studio-pop .pf-q figure{background:var(--bg);border:2.5px solid var(--text);border-radius:18px;box-shadow:4px 4px 0 var(--text);padding:20px}",
    ".k-studio-pop .pf-q figure:nth-child(3n+1){rotate:-1.2deg}.k-studio-pop .pf-q figure:nth-child(3n){rotate:1.2deg}.k-studio-pop .pf-q blockquote{font-size:17px;font-weight:600}",
    ".k-studio-pop .pf-f{max-width:640px}.k-studio-pop .pf-f label span{font-weight:700;color:inherit}",
    ".k-studio-pop .pf-f input,.k-studio-pop .pf-f textarea{background:var(--bg);border:2.5px solid var(--text);border-radius:14px;font-weight:600}",
    ".k-studio-pop .pf-b,.k-studio-pop .sw-btn{font:inherit;font-family:var(--fd);font-size:20px;padding:12px 22px;border-radius:999px;border:3px solid var(--text);background:var(--c3);color:var(--text);box-shadow:4px 4px 0 var(--text);cursor:pointer;text-decoration:none}",
    ".k-studio-pop .sw .sw-g{display:flex!important;flex-wrap:wrap;justify-content:center;gap:26px;padding:6px;columns:auto}.k-studio-pop .sw .sw-t{width:230px;flex:none;margin:0;background:#fff;border:0;border-radius:0;padding:10px 10px 30px;box-shadow:0 14px 26px -10px rgba(0,0,0,.35);overflow:visible;aspect-ratio:auto}",
    ".k-studio-pop .sw-t img{aspect-ratio:1/1;height:auto}.k-studio-pop .sw-t:nth-child(odd){rotate:-2deg}.k-studio-pop .sw-t:nth-child(even){rotate:1.6deg}.k-studio-pop .sw-t:hover{rotate:0deg}",
    ".k-studio-pop .sw-c{position:static;opacity:1;transform:none;background:none;color:#222;padding:8px 0 0;text-align:center}.k-studio-pop .sw-t .sw-c{margin-bottom:-22px}",
    ".k-studio-pop .sw.kp-x .sw-fw{margin-top:26px;justify-content:center}",
  ]);
  X("editorial-motion", { cls: "ke-sec", head: function (eb, title, text) { return "<header><h2>" + title + "</h2><span>" + eb + "</span></header>" + (text ? '<p class="px-lede">' + text + "</p>" : ""); } }, [
    ".k-editorial-motion :is(.pf-w,.sw-in)>header{display:flex;align-items:baseline;gap:16px;border-bottom:3px solid var(--text);margin-bottom:22px;padding-bottom:6px}",
    ".k-editorial-motion :is(.pf-w,.sw-in)>header h2{font-family:var(--fd);font-size:clamp(28px,3.4vw,46px);line-height:1;margin:0}.k-editorial-motion :is(.pf-w,.sw-in)>header span{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft);margin-left:auto}",
    ".k-editorial-motion .px-lede{font-size:16px;line-height:1.65;color:var(--soft);max-width:70ch;margin:0 0 22px}",
    ".k-editorial-motion .pf-q{gap:0;grid-template-columns:repeat(3,1fr)}.k-editorial-motion .pf-q figure{background:none;border:0;border-left:1px solid var(--line);border-radius:0;padding:0 20px}",
    ".k-editorial-motion .pf-q figure:first-child{border-left:0;padding-left:0}.k-editorial-motion .pf-q blockquote{font-family:var(--fd);font-size:22px;line-height:1.25;font-style:italic}",
    ".k-editorial-motion .pf-q figcaption{font-size:12px;letter-spacing:.12em;text-transform:uppercase}",
    ".k-editorial-motion .pf-f{max-width:none;grid-template-columns:1fr 1fr;gap:18px 28px}.k-editorial-motion .pf-f .mf-m,.k-editorial-motion .pf-f button{grid-column:1/-1}",
    ".k-editorial-motion .pf-f label span{font-size:12px;letter-spacing:.2em;text-transform:uppercase}",
    ".k-editorial-motion .pf-f input,.k-editorial-motion .pf-f textarea{background:none;border:1px solid var(--text);border-radius:0;font-size:16px}",
    ".k-editorial-motion .pf-b,.k-editorial-motion .sw-btn{font:inherit;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;padding:12px 18px;border-radius:0;border:1px solid var(--text);background:var(--text);color:var(--bg);cursor:pointer;text-decoration:none}",
    ".k-editorial-motion .has-sbg :is(.pf-b,.sw-btn){background:transparent;color:var(--text)}",
    ".k-editorial-motion .sw-g{gap:10px}.k-editorial-motion .sw-t{border-radius:0;border:1px solid var(--text);filter:grayscale(.25)}.k-editorial-motion .sw-fw{margin-top:22px}",
    "@media(max-width:760px){.k-editorial-motion .pf-q,.k-editorial-motion .pf-f{grid-template-columns:1fr}.k-editorial-motion .pf-q figure{border-left:0;padding:14px 0;border-top:1px solid var(--line)}}",
  ]);

  X("neumorphism", { cls: "kn-x", head: function (eb, title, text) { return '<div class="kn-h">' + (eb ? '<span class="kn-pill">' + eb + "</span>" : "") + "<h2>" + title + "</h2></div>" + (text ? '<p class="px-lede">' + text + "</p>" : ""); } }, [
    ".k-neumorphism .pf-extra{max-width:1180px;margin:clamp(40px,6vw,72px) auto 0}.k-neumorphism .px-lede{color:var(--soft);margin:-10px 0 22px}",
    ".k-neumorphism .pf-q{gap:24px}.k-neumorphism .pf-q figure{background:var(--bg);border:0;border-radius:30px;box-shadow:var(--nup);padding:26px}",
    ".k-neumorphism .pf-f{max-width:720px;background:var(--bg);border-radius:36px;box-shadow:var(--nup);padding:clamp(22px,3vw,36px);gap:18px}",
    ".k-neumorphism .pf-f input,.k-neumorphism .pf-f textarea{background:var(--bg);border:0;border-radius:18px;box-shadow:var(--nin);padding:14px 16px}",
    ".k-neumorphism .pf-b,.k-neumorphism .sw-btn{font:inherit;font-weight:700;padding:14px 24px;border:0;border-radius:999px;background:var(--c1);color:var(--on-c1);box-shadow:var(--nsm);cursor:pointer;text-decoration:none}",
    ".k-neumorphism .pf-b:active,.k-neumorphism .sw-btn:active{box-shadow:var(--nin)}",
    ".k-neumorphism .sw-g{gap:20px}.k-neumorphism .sw-t{border:10px solid var(--bg);border-radius:26px;box-shadow:var(--nup)}",
  ]);
  X("spatial-ui", { cls: "ksu-x ksu-glass", head: function (eb, title, text) { return '<div class="ksu-h"><h2>' + title + "</h2>" + (eb ? '<span class="ksu-chip">' + eb + "</span>" : "") + "</div>" + (text ? '<p class="px-lede">' + text + "</p>" : ""); } }, [
    ".k-spatial-ui .pf-extra{max-width:1180px;margin:clamp(36px,6vw,80px) auto 0;border-radius:40px;padding:clamp(24px,4.4vw,60px)}.k-spatial-ui .px-lede{color:var(--soft);margin:-10px 0 22px}",
    ".k-spatial-ui .pf-q{gap:16px}.k-spatial-ui .pf-q figure{background:color-mix(in srgb,var(--surface) 40%,transparent);border:1px solid var(--rim);border-radius:26px;padding:22px}",
    ".k-spatial-ui .pf-f{max-width:760px;gap:16px}.k-spatial-ui .pf-f input,.k-spatial-ui .pf-f textarea{background:color-mix(in srgb,var(--bg) 50%,transparent);border:1px solid var(--rim);border-radius:16px;color:var(--text)}",
    ".k-spatial-ui .pf-b,.k-spatial-ui .sw-btn{font:inherit;font-weight:700;padding:13px 22px;border-radius:999px;border:0;background:var(--c1);color:var(--on-c1);cursor:pointer;text-decoration:none;box-shadow:0 12px 28px -10px color-mix(in srgb,var(--c1) 80%,transparent)}",
    ".k-spatial-ui .sw-g{gap:14px}.k-spatial-ui .sw-t{border-radius:22px;border:1px solid var(--rim)}",
  ]);


  /* =====================================================================================================================
     Immersive layouts (2026 set), researched from award-winning interactive portfolios: each opens with one memorable
     interaction and keeps the rest quiet. They share one readable body (kxBody) for the sections after the opening,
     styled per layout, so every section the owner fills in shows in each of them.
       cursor-index   a typographic index of work; a picture follows the pointer over each row
       zoom-through   your name is a window onto a photo that grows to fill the screen as you scroll
       ring           your work on a 3D ring that turns as you drag or scroll
       terminal-cli   a command line visitors can type into (or tap), with the plain page below it
       spotlight      a dark stage; the pointer is a torch that uncovers the photo under your name
       slices         a full-screen slideshow of your work, each picture cut into sliding strips
       bento-live     a bento board of live tiles: status, your local time, counters, a skills ticker
     Nothing moves for reduced motion; on touch screens every pointer effect has a tap or scroll equivalent.
     ===================================================================================================================== */
  function kxSecs(c) { return c.sections.filter(function (s) { return s.visible && /^(about|skills|work|projects|learning|contact)$/.test(s.id) && (s.id !== "projects" || c.projects.items.length); }); }
  function kxHead(h, S, d) { return '<header class="kx-h">' + (S.eyebrow ? '<p class="kx-eb">' + h.esc(S.eyebrow) + "</p>" : "") + "<h2>" + h.rich(S.title || d || "") + "</h2>" + (S.lede ? '<p class="kx-lede">' + h.esc(S.lede) + "</p>" : "") + "</header>"; }
  /** The sections after a layout's opening, in the owner's order. o.proj: how projects show ("rows", "alt", "grid"). */
  function kxBody(c, h, o) {
    o = o || {}; var out = "";
    kxSecs(c).forEach(function (s) {
      var id = s.id, S = c[id] || {};
      if (id === "about") {
        var A = c.about;
        out += '<section class="kx-sec kx-about" id="about"><div class="kx-in">' + kxHead(h, { eyebrow: A.eyebrow, title: A.storyHeading || A.title }) +
          '<div class="kx-two"><div class="kx-story">' + paras(h, A.story) + (A.quote ? '<blockquote class="kx-quote">' + h.rich(A.quote) + "</blockquote>" : "") + "</div>" +
          '<dl class="kx-stats">' + (A.stats || []).map(function (x) { return "<div><dt>" + h.esc(x.label) + '</dt><dd data-count="' + h.esc(x.value) + '">' + h.esc(x.value) + h.esc(x.suffix || "") + "</dd></div>"; }).join("") + "</dl></div></div></section>";
      } else if (id === "skills") {
        out += '<section class="kx-sec kx-skills" id="skills"><div class="kx-in">' + kxHead(h, S) + '<ul class="kx-skl">' + S.items.map(function (k) { return "<li><h3>" + h.esc(k.title) + "</h3><p>" + h.esc(k.body) + (k.detail ? " " + h.esc(k.detail) : "") + "</p></li>"; }).join("") + "</ul></div></section>";
      } else if (id === "work") {
        out += '<section class="kx-sec kx-work" id="work"><div class="kx-in">' + kxHead(h, S) + '<ol class="kx-roles">' + S.items.map(function (w) {
          return '<li><span class="kx-when">' + h.esc(w.period) + "</span><div><h3>" + h.esc(w.title) + (w.org ? ' <span class="kx-org">' + h.esc(w.org) + "</span>" : "") + "</h3>" + (w.bullets || []).map(function (b) { return "<p>" + h.esc(b) + "</p>"; }).join("") + "</div></li>";
        }).join("") + "</ol></div></section>";
      } else if (id === "projects") {
        var P = c.projects.items, mode = o.proj || "grid";
        out += '<section class="kx-sec kx-projects kx-p-' + mode + '" id="projects"><div class="kx-in">' + kxHead(h, S) + '<div class="kx-pl">' + P.map(function (p, i) {
          var link = p.url ? '<a class="kx-link" href="' + h.esc(h.safeUrl(p.url)) + '" target="_blank" rel="noopener">' + h.esc(p.linkLabel || "Open") + "</a>" : "";
          return '<article class="kx-pj"><figure>' + h.itemImg(p, i + 1, p.title, 1000) + "</figure><div><h3>" + h.esc(p.title) + "</h3><p>" + h.esc(p.body) + "</p>" + ((p.tags || []).length ? '<ul class="kx-tags">' + p.tags.map(function (t) { return "<li>" + h.esc(t) + "</li>"; }).join("") + "</ul>" : "") + link + "</div></article>";
        }).join("") + "</div></div></section>";
      } else if (id === "learning") {
        out += '<section class="kx-sec kx-learn" id="learning"><div class="kx-in">' + kxHead(h, S) + '<ul class="kx-ed">' + S.items.map(function (l) { return "<li><b>" + h.esc(l.title) + "</b><span>" + h.esc(l.sub) + "</span><small>" + h.esc(l.period) + "</small></li>"; }).join("") + "</ul></div></section>";
      } else if (id === "contact") {
        var C = c.contact;
        out += '<section class="kx-sec kx-contact" id="contact"><div class="kx-in">' + (C.eyebrow ? '<p class="kx-eb">' + h.esc(C.eyebrow) + "</p>" : "") + '<h2 class="kx-big">' + h.rich(C.title) + "</h2>" + (C.body ? '<p class="kx-lede">' + h.esc(C.body) + "</p>" : "") +
          '<div class="kx-reach">' + mail(h, c, "kx-mail") + '<div class="kx-links">' + links(h, c) + "</div></div></div></section>";
      }
    });
    return out + '<footer class="kx-foot"><span>' + h.esc(c.contact.footerLeft || "") + "</span><span>" + h.esc(c.contact.footerRight || "") + "</span></footer>";
  }
  /** A small menu: the name and the sections, for the layouts that keep one. */
  function kxNav(c, h, cls) {
    return '<header class="kx-nav ' + (cls || "") + '"><a href="#top" class="kx-logo">' + ic(h) + h.esc(c.brand.logoText) + "</a><nav>" + kxSecs(c).filter(function (s) { return s.id !== "contact"; }).map(function (s) { return '<a href="#' + s.id + '">' + h.esc(s.navLabel) + "</a>"; }).join("") + (on(c, "contact") ? '<a href="#contact" class="kx-cta">' + h.esc(c.brand.contactLabel) + "</a>" : "") + "</nav></header>";
  }
  /** Counts the stats up once, when they come into view. */
  function kxCount(root, h) {
    if (!h.motion) return;
    return inView(Array.prototype.slice.call(root.querySelectorAll("[data-count]")), function (el, vis) {
      if (!vis || el._done) return; el._done = 1;
      var raw = el.getAttribute("data-count"), m = /^(\D*)([\d.,]+)(.*)$/.exec(raw); if (!m) return;
      var end = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length, suf = el.textContent.slice(raw.length), t0 = performance.now();
      (function step(t) { var k = Math.min(1, (t - t0) / 1100), v = end * (1 - Math.pow(1 - k, 3)); el.textContent = m[1] + v.toFixed(dec) + m[3] + suf; if (k < 1 && !h.signal.aborted) requestAnimationFrame(step); })(t0);
    }, { threshold: 0.6 });
  }
  /** Body styles every layout below starts from; each adds its own on top. */
  var KX_BASE = [
    "#siteInner[class*=k-kx-]{--pad:clamp(20px,5vw,80px)}",
    "[class*=k-kx-] .kx-in{max-width:1240px;margin:0 auto;padding:0 var(--pad)}",
    "[class*=k-kx-] .kx-sec{padding:clamp(72px,11vw,150px) 0}",
    "[class*=k-kx-] .kx-h{max-width:780px;margin-bottom:clamp(32px,5vw,64px)}",
    "[class*=k-kx-] .kx-h h2{font-family:var(--fd);font-size:clamp(34px,5.2vw,76px);line-height:1;letter-spacing:-.02em;margin:0}",
    "[class*=k-kx-] .kx-eb{color:var(--soft);font-size:15px;margin:0 0 14px}",
    "[class*=k-kx-] .kx-lede{color:var(--soft);font-size:18px;line-height:1.6;max-width:60ch;margin:18px 0 0}",
    "[class*=k-kx-] .kx-two{display:grid;grid-template-columns:1.4fr 1fr;gap:clamp(28px,6vw,90px);align-items:start}",
    "@media(max-width:860px){[class*=k-kx-] .kx-two{grid-template-columns:1fr}}",
    "[class*=k-kx-] .kx-story p{font-size:18px;line-height:1.7;max-width:62ch;margin:0 0 1em}",
    "[class*=k-kx-] .kx-quote{font-family:var(--fd);font-size:clamp(22px,2.4vw,32px);line-height:1.25;margin:28px 0 0;padding:0}",
    "[class*=k-kx-] .kx-stats{display:grid;grid-template-columns:1fr 1fr;gap:28px 20px;margin:0}",
    "[class*=k-kx-] .kx-stats dt{color:var(--soft);font-size:14px;order:2}[class*=k-kx-] .kx-stats div{display:flex;flex-direction:column}",
    "[class*=k-kx-] .kx-stats dd{margin:0;font-family:var(--fd);font-size:clamp(40px,5vw,72px);line-height:1;font-variant-numeric:tabular-nums}",
    "[class*=k-kx-] .kx-skl{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1px;background:var(--line);border:1px solid var(--line)}",
    "[class*=k-kx-] .kx-skl li{background:var(--bg);padding:28px}[class*=k-kx-] .kx-skl h3{font-family:var(--fd);font-size:24px;margin:0 0 10px}[class*=k-kx-] .kx-skl p{color:var(--soft);margin:0;line-height:1.6}",
    "[class*=k-kx-] .kx-roles{list-style:none;padding:0;margin:0}",
    "[class*=k-kx-] .kx-roles li{display:grid;grid-template-columns:220px 1fr;gap:24px;padding:28px 0;border-top:1px solid var(--line)}",
    "[class*=k-kx-] .kx-roles h3{font-family:var(--fd);font-size:clamp(22px,2.4vw,32px);margin:0 0 8px;line-height:1.15}[class*=k-kx-] .kx-org{color:var(--soft);font-weight:400}",
    "[class*=k-kx-] .kx-roles p{margin:4px 0;color:var(--soft);line-height:1.6}[class*=k-kx-] .kx-when{color:var(--soft);font-variant-numeric:tabular-nums;padding-top:6px}",
    "@media(max-width:700px){[class*=k-kx-] .kx-roles li{grid-template-columns:1fr;gap:6px}}",
    "[class*=k-kx-] .kx-pl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:clamp(20px,3vw,40px)}",
    "[class*=k-kx-] .kx-pj figure{margin:0 0 16px;aspect-ratio:4/3;overflow:hidden;border-radius:var(--r,10px);background:var(--surface)}",
    "[class*=k-kx-] .kx-pj figure>*{width:100%;height:100%;object-fit:cover;display:block}",
    "[class*=k-kx-] .kx-pj h3{font-family:var(--fd);font-size:26px;margin:0 0 8px}[class*=k-kx-] .kx-pj p{color:var(--soft);line-height:1.6;margin:0}",
    "[class*=k-kx-] .kx-tags{list-style:none;display:flex;flex-wrap:wrap;gap:6px;padding:0;margin:12px 0 0}[class*=k-kx-] .kx-tags li{font-size:13px;padding:4px 10px;border:1px solid var(--line);border-radius:999px;color:var(--soft)}",
    "[class*=k-kx-] .kx-link{display:inline-block;margin-top:14px;color:var(--c1);font-weight:600}",
    "[class*=k-kx-] .kx-p-alt .kx-pl{grid-template-columns:1fr;gap:clamp(56px,9vw,120px)}",
    "[class*=k-kx-] .kx-p-alt .kx-pj{display:grid;grid-template-columns:1.3fr 1fr;gap:clamp(24px,5vw,72px);align-items:center}",
    "[class*=k-kx-] .kx-p-alt .kx-pj:nth-child(even) figure{order:2}[class*=k-kx-] .kx-p-alt .kx-pj figure{aspect-ratio:16/11;margin:0}",
    "@media(max-width:800px){[class*=k-kx-] .kx-p-alt .kx-pj{grid-template-columns:1fr}[class*=k-kx-] .kx-p-alt .kx-pj:nth-child(even) figure{order:0}}",
    "[class*=k-kx-] .kx-ed{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:24px}",
    "[class*=k-kx-] .kx-ed li{display:flex;flex-direction:column;gap:4px;padding-top:16px;border-top:2px solid var(--text)}[class*=k-kx-] .kx-ed b{font-family:var(--fd);font-size:21px;font-weight:600}[class*=k-kx-] .kx-ed span,[class*=k-kx-] .kx-ed small{color:var(--soft)}",
    "[class*=k-kx-] .kx-big{font-family:var(--fd);font-size:clamp(44px,8vw,130px);line-height:.95;letter-spacing:-.03em;margin:0;max-width:14ch}",
    "[class*=k-kx-] .kx-reach{display:flex;flex-wrap:wrap;align-items:center;gap:20px 40px;margin-top:40px}",
    "[class*=k-kx-] .kx-mail{font:inherit;font-size:clamp(20px,2.4vw,30px);background:none;border:0;border-bottom:2px solid var(--c1);color:var(--text);padding:4px 0;cursor:pointer}",
    "[class*=k-kx-] .kx-links{display:flex;flex-wrap:wrap;gap:18px}[class*=k-kx-] .kx-links a{color:var(--text)}",
    "[class*=k-kx-] .kx-foot{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding:28px var(--pad);color:var(--soft);font-size:14px;border-top:1px solid var(--line)}",
    "[class*=k-kx-] .kx-nav{position:fixed;inset:0 0 auto;z-index:40;display:flex;justify-content:space-between;align-items:center;gap:20px;padding:18px var(--pad)}",
    "[class*=k-kx-] .kx-nav nav{display:flex;gap:clamp(14px,2.4vw,32px);align-items:center}[class*=k-kx-] .kx-nav a{color:inherit;text-decoration:none}",
    "[class*=k-kx-] .kx-logo{font-family:var(--fd);font-size:18px;display:flex;align-items:center;gap:10px}",
    "[class*=k-kx-] .kx-cta{padding:8px 16px;border:1px solid currentColor;border-radius:999px}",
    "@media(max-width:760px){[class*=k-kx-] .kx-nav nav a:not(.kx-cta){display:none}}",
    "[class*=k-kx-] .kx-nav{background:color-mix(in srgb,var(--bg) 80%,transparent);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}",
    ":is(.k-kx-zoom,.k-kx-spot,.k-kx-slices) .kx-nav{background:none;-webkit-backdrop-filter:none;backdrop-filter:none}",
    "[class*=k-kx-] :focus-visible{outline:2px solid var(--c1);outline-offset:3px}",
  ].join("\n");
  function kxKit(id, name, css, render, init, extra) {
    K["kx-" + id] = { name: name, css: KX_BASE + "\n" + css.join("\n"), render: render, init: function (root, c, h) { bindCopy(root, h); var stop = kxCount(root, h), s2 = init ? init(root, c, h) : null; return function () { if (stop) stop(); if (s2) s2(); }; } };
    X("kx-" + id, { cls: "kx-sec", head: function (eb, title, text) { return '<header class="kx-h">' + (eb ? '<p class="kx-eb">' + eb + "</p>" : "") + "<h2>" + title + "</h2>" + (text ? '<p class="kx-lede">' + text + "</p>" : "") + "</header>"; } }, [
      ".k-kx-" + id + " .pf-extra .pf-w{max-width:1240px;margin:0 auto;padding:0 var(--pad)}",
      ".k-kx-" + id + " .pf-q{gap:24px}.k-kx-" + id + " .pf-q figure{background:none;border:0;border-top:1px solid var(--line);border-radius:0;padding:22px 0 0}",
      ".k-kx-" + id + " .pf-q blockquote{font-family:var(--fd);font-size:clamp(20px,2vw,26px);line-height:1.3}",
      ".k-kx-" + id + " .pf-f{max-width:720px}.k-kx-" + id + " .pf-f input,.k-kx-" + id + " .pf-f textarea{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;color:var(--text);font-size:18px;padding:10px 0}",
      ".k-kx-" + id + " .pf-b,.k-kx-" + id + " .sw-btn{font:inherit;font-weight:600;padding:13px 24px;border:0;border-radius:999px;background:var(--c1);color:var(--on-c1);cursor:pointer;text-decoration:none}",
    ].concat(extra || []));
  }

  /* ---------- 1. Cursor reveal index ---------- */
  kxKit("index", "Cursor reveal index: a list of your work, a picture follows the pointer", [
    ".k-kx-index{--r:4px}",
    ".kxi-hero{min-height:92svh;display:flex;flex-direction:column;justify-content:flex-end;padding:120px var(--pad) clamp(40px,6vw,80px)}",
    ".kxi-name{font-family:var(--fd);font-size:clamp(64px,15vw,260px);line-height:.82;letter-spacing:-.045em;margin:0}",
    ".kxi-name span{display:block}.kxi-name span+span{padding-left:clamp(40px,12vw,220px)}",
    ".kxi-row{display:flex;justify-content:space-between;align-items:flex-end;gap:30px;margin-top:clamp(24px,4vw,48px);flex-wrap:wrap}",
    ".kxi-role{font-size:clamp(18px,1.8vw,24px);line-height:1.45;max-width:34ch;margin:0}",
    ".kxi-meta{display:flex;gap:32px;color:var(--soft)}.kxi-meta b{display:block;font-family:var(--fd);font-size:34px;color:var(--text);font-weight:400}",
    ".kxi-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--text)}",
    ".kxi-list li{border-bottom:1px solid var(--line)}",
    ".kxi-list a,.kxi-list button{all:unset;box-sizing:border-box;width:100%;display:grid;grid-template-columns:70px 1fr auto;gap:24px;align-items:baseline;padding:clamp(18px,2.4vw,30px) 0;cursor:pointer;color:var(--text)}",
    ".kxi-list h3{font-family:var(--fd);font-weight:400;font-size:clamp(28px,4.6vw,68px);line-height:1;margin:0;transition:transform .5s cubic-bezier(.2,.8,.2,1),color .3s}",
    ".kxi-list small{color:var(--soft);font-size:15px;font-variant-numeric:tabular-nums}.kxi-list .kxi-t{color:var(--soft);font-size:15px;text-align:right}",
    ".kxi-list li:hover h3,.kxi-list li:focus-within h3{transform:translateX(18px);color:var(--c1)}",
    ".kxi-list .kxi-th{display:none}",
    ".kxi-float{position:fixed;left:0;top:0;width:min(30vw,420px);aspect-ratio:4/5;pointer-events:none;z-index:30;overflow:hidden;border-radius:var(--r);opacity:0;transform:translate3d(-50%,-50%,0) scale(.6);transition:opacity .3s,scale .3s;will-change:transform}",
    ".kxi-float.on{opacity:1}.kxi-float img,.kxi-float span{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}.kxi-float .on{opacity:1}",
    ".kxi-open{padding:16px 0 30px;display:none;grid-template-columns:70px 1fr;gap:24px}.kxi-open p{max-width:60ch;color:var(--soft);line-height:1.6;margin:0}",
    ".kxi-list li.open .kxi-open{display:grid}",
    "@media(hover:none),(max-width:760px){.kxi-float{display:none}.kxi-list .kxi-th{display:block;grid-column:1/-1;aspect-ratio:16/9;overflow:hidden;border-radius:var(--r);margin-top:12px}.kxi-list .kxi-th>*{width:100%;height:100%;object-fit:cover}.kxi-list a,.kxi-list button{grid-template-columns:44px 1fr}.kxi-list .kxi-t{display:none}}",
  ], function (c, h) {
    var H = c.hero, P = projectsOf(c);
    var out = kxNav(c, h) + '<main id="top"><section class="kxi-hero"><h1 class="kxi-name" data-fx-text><span>' + h.esc(H.firstName) + "</span><span>" + h.esc(H.lastName) + '</span></h1><div class="kxi-row"><p class="kxi-role">' + h.rich(H.role) + '</p><div class="kxi-meta">' + (H.meta || []).slice(0, 3).map(function (m) { return "<div><b>" + h.esc(m.value) + "</b>" + h.esc(m.label) + "</div>"; }).join("") + "</div></div></section>";
    out += '<section class="kx-sec" id="index"><div class="kx-in">' + kxHead(h, { eyebrow: c.projects.items.length ? c.projects.eyebrow : c.work.eyebrow, title: c.projects.items.length ? c.projects.title : c.work.title }) + '<ol class="kxi-list">' + P.map(function (p, i) {
      return '<li data-i="' + i + '"><button type="button" aria-expanded="false"><small>' + String(i + 1).padStart(2, "0") + "</small><h3>" + h.esc(p.title) + '</h3><span class="kxi-t">' + h.esc((p.tags || []).slice(0, 2).join(", ")) + '</span><div class="kxi-th">' + h.itemImg(p, i + 1, p.title, 900) + '</div></button><div class="kxi-open"><span></span><div><p>' + h.esc(p.body) + "</p>" + (p.url ? '<a class="kx-link" href="' + h.esc(h.safeUrl(p.url)) + '" target="_blank" rel="noopener">' + h.esc(p.linkLabel || "Open") + "</a>" : "") + "</div></div></li>";
    }).join("") + '</ol></div></section><div class="kxi-float" aria-hidden="true">' + P.map(function (p, i) { return h.itemImg(p, i + 1, "", 700); }).join("") + "</div>";
    var cc = JSON.parse(JSON.stringify(c)); cc.sections = cc.sections.filter(function (s) { return s.id !== "projects"; });
    return out + kxBody(cc, h, {}) + "</main>";
  }, function (root, c, h) {
    var fl = root.querySelector(".kxi-float"), pics = fl ? Array.prototype.slice.call(fl.children) : [], x = 0, y = 0, tx = 0, ty = 0, raf = 0, shown = false;
    root.querySelectorAll(".kxi-list li").forEach(function (li) {
      var b = li.querySelector("button");
      b.addEventListener("click", function () { var o = li.classList.toggle("open"); b.setAttribute("aria-expanded", o ? "true" : "false"); }, { signal: h.signal });
      li.addEventListener("pointerenter", function (e) { if (e.pointerType !== "mouse") return; var i = +li.getAttribute("data-i"); pics.forEach(function (p, j) { p.classList.toggle("on", j === i); }); shown = true; fl.classList.add("on"); if (!raf) raf = requestAnimationFrame(loop); }, { signal: h.signal });
      li.addEventListener("pointerleave", function () { shown = false; fl.classList.remove("on"); }, { signal: h.signal });
    });
    addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; if (!x) { x = tx; y = ty; } }, { passive: true, signal: h.signal });
    function loop() { var k = h.motion ? 0.16 : 1, dx = tx - x; x += dx * k; y += (ty - y) * k; fl.style.transform = "translate3d(" + (x - fl.offsetWidth / 2).toFixed(1) + "px," + (y - fl.offsetHeight / 2).toFixed(1) + "px,0) rotate(" + (h.motion ? Math.max(-12, Math.min(12, dx * 0.08)) : 0).toFixed(2) + "deg)"; raf = shown || Math.abs(dx) > 0.5 ? requestAnimationFrame(loop) : 0; }
    return function () { cancelAnimationFrame(raf); };
  });

  /* ---------- 2. Zoom through ---------- */
  kxKit("zoom", "Zoom through: your name is a window onto a photo that fills the screen as you scroll", [
    ".kxz-pin{height:260vh;position:relative}",
    ".kxz-stage{position:sticky;top:0;height:100svh;overflow:hidden;display:grid;place-items:center;background:var(--bg)}",
    ".kxz-photo{position:absolute;inset:0;background-size:cover;background-position:center;transform:scale(1.15)}",
    ".kxz-mask{position:absolute;inset:0;display:grid;place-items:center;background:var(--bg);mix-blend-mode:normal}",
    ".kxz-word{font-family:var(--fd);font-weight:900;font-size:clamp(80px,22vw,380px);line-height:.8;letter-spacing:-.05em;text-align:center;margin:0;color:transparent;background-image:var(--kxz-img),linear-gradient(135deg,var(--c1),var(--c3));background-size:cover;background-position:center;-webkit-background-clip:text;background-clip:text;transform-origin:50% 52%;will-change:transform}",
    ".kxz-word span{display:block}",
    ".kxz-cover{position:absolute;inset:0;background-image:var(--kxz-img),linear-gradient(135deg,var(--c1),var(--deep));background-size:cover;background-position:center;opacity:0}",
    ".kxz-cover::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 40%,rgba(0,0,0,.6))}",
    ".kxz-cap{position:absolute;left:var(--pad);right:var(--pad);bottom:clamp(28px,6vw,72px);color:#fff;z-index:2;opacity:0;transform:translateY(30px);display:flex;justify-content:space-between;align-items:flex-end;gap:30px;flex-wrap:wrap}",
    ".kxz-cap p{font-size:clamp(20px,2.4vw,34px);line-height:1.25;max-width:26ch;margin:0;font-family:var(--fd)}.kxz-cap small{font-size:15px;opacity:.85}",
    ".kxz-hint{position:absolute;bottom:22px;left:50%;translate:-50% 0;color:var(--soft);font-size:14px}",
    ".k-kx-zoom .kx-nav{color:var(--text)}.k-kx-zoom.past .kx-nav{color:#fff;mix-blend-mode:difference}",
    "@media(prefers-reduced-motion:reduce){.kxz-pin{height:auto}.kxz-stage{position:relative}.kxz-cover,.kxz-cap{opacity:1;transform:none}.kxz-mask,.kxz-hint{display:none}}",
  ], function (c, h) {
    var H = c.hero, img = h.heroPic || h.photo("zoom", 2000);
    return kxNav(c, h) + '<main id="top"><section class="kxz-pin" style="--kxz-img:url(\'' + h.esc(img) + '\')"><div class="kxz-stage"><div class="kxz-cover"></div><div class="kxz-mask"><h1 class="kxz-word"><span>' + h.esc(H.firstName) + "</span><span>" + h.esc(H.lastName) + '</span></h1></div><div class="kxz-cap"><p>' + h.rich(H.role) + "</p><small>" + h.esc(H.eyebrow) + '</small></div><span class="kxz-hint">' + L(h, "scrollHint", "Scroll") + "</span></div></section>" + kxBody(c, h, { proj: "alt" }) + "</main>";
  }, function (root, c, h) {
    var pin = root.querySelector(".kxz-pin"), w = root.querySelector(".kxz-word"), mask = root.querySelector(".kxz-mask"), cov = root.querySelector(".kxz-cover"), cap = root.querySelector(".kxz-cap"), hint = root.querySelector(".kxz-hint");
    if (!h.motion) { cov.style.opacity = 1; cap.style.opacity = 1; cap.style.transform = "none"; mask.style.display = "none"; return; }
    function upd() {
      var r = pin.getBoundingClientRect(), k = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
      var z = Math.pow(1 + k * 3.2, 2.6); w.style.transform = "scale(" + z.toFixed(3) + ")";
      var f = Math.max(0, Math.min(1, (k - 0.45) / 0.25)); mask.style.opacity = (1 - f).toFixed(3); cov.style.opacity = f.toFixed(3);
      var g = Math.max(0, Math.min(1, (k - 0.7) / 0.2)); cap.style.opacity = g.toFixed(3); cap.style.transform = "translateY(" + ((1 - g) * 30).toFixed(1) + "px)";
      hint.style.opacity = (1 - Math.min(1, k * 6)).toFixed(2); root.classList.toggle("past", k > 0.55 && r.bottom > 80);
    }
    upd(); addEventListener("scroll", upd, { passive: true, signal: h.signal }); addEventListener("resize", upd, { signal: h.signal });
  });

  /* ---------- 3. 3D ring ---------- */
  kxKit("ring", "3D ring: your work on a ring that turns as you drag or scroll", [
    ".kxr-hero{position:relative;height:100svh;min-height:620px;overflow:hidden;display:grid;place-items:center;perspective:1400px;touch-action:pan-y;cursor:grab}",
    ".kxr-hero.drag{cursor:grabbing}",
    ".kxr-ring{position:absolute;top:50%;left:50%;width:0;height:0;transform-style:preserve-3d;will-change:transform}",
    ".kxr-card{position:absolute;width:clamp(160px,17vw,250px);aspect-ratio:3/4;left:calc(clamp(160px,17vw,250px) / -2);top:calc(clamp(160px,17vw,250px) * -.66);border-radius:14px;overflow:hidden;backface-visibility:hidden;background:var(--surface);box-shadow:0 30px 60px -30px rgba(0,0,0,.6);border:0;padding:0;cursor:pointer}",
    ".kxr-card>img,.kxr-card>span{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}",
    ".kxr-card b{position:absolute;left:12px;right:12px;bottom:10px;color:#fff;font-size:14px;text-align:left;text-shadow:0 1px 8px rgba(0,0,0,.6);font-weight:600}",
    ".kxr-mid{position:relative;z-index:2;text-align:center;pointer-events:none;padding:0 20px}",
    ".kxr-mid h1{font-family:var(--fd);font-size:clamp(48px,9vw,140px);line-height:.9;letter-spacing:-.03em;margin:0}",
    ".kxr-mid p{color:var(--soft);font-size:clamp(16px,1.6vw,20px);max-width:36ch;margin:18px auto 0;line-height:1.5}",
    ".kxr-hint{position:absolute;bottom:24px;left:50%;translate:-50% 0;color:var(--soft);font-size:14px}",
    ".kxr-view{position:fixed;inset:0;z-index:60;display:none;place-items:center;padding:24px;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(14px)}",
    ".kxr-view.on{display:grid}.kxr-box{display:grid;grid-template-columns:1.1fr 1fr;gap:36px;max-width:1040px;width:100%;align-items:center}",
    ".kxr-box figure{margin:0;aspect-ratio:4/5;border-radius:16px;overflow:hidden}.kxr-box figure>*{width:100%;height:100%;object-fit:cover}",
    ".kxr-box h2{font-family:var(--fd);font-size:clamp(32px,4vw,56px);line-height:1;margin:0 0 14px}.kxr-box p{color:var(--soft);line-height:1.6}",
    ".kxr-box button{font:inherit;margin-top:20px;padding:10px 20px;border-radius:999px;border:1px solid var(--text);background:none;color:var(--text);cursor:pointer}",
    "@media(max-width:760px){.kxr-box{grid-template-columns:1fr}.kxr-box figure{aspect-ratio:16/10}}",
  ], function (c, h) {
    var H = c.hero, P = projectsOf(c), n = Math.max(P.length, 8), cards = [];
    for (var i = 0; i < n; i++) { var p = P[i % Math.max(1, P.length)] || { title: c.brand.logoText }; cards.push('<button type="button" class="kxr-card" data-i="' + (i % Math.max(1, P.length)) + '" aria-label="' + h.esc(p.title) + '">' + h.itemImg(p, i + 1, "", 600) + "<b>" + h.esc(p.title) + "</b></button>"); }
    return kxNav(c, h) + '<main id="top"><section class="kxr-hero" aria-label="' + h.esc(name(c)) + '"><div class="kxr-ring">' + cards.join("") + '</div><div class="kxr-mid"><h1 data-fx-text>' + h.esc(name(c)) + "</h1><p>" + h.rich(H.role) + '</p></div><span class="kxr-hint">' + L(h, "dragHint", "Drag to turn") + '</span></section><div class="kxr-view" role="dialog" aria-modal="true"></div>' + kxBody(c, h, { proj: "grid" }) + "</main>";
  }, function (root, c, h) {
    var hero = root.querySelector(".kxr-hero"), ring = root.querySelector(".kxr-ring"), cards = Array.prototype.slice.call(root.querySelectorAll(".kxr-card")), view = root.querySelector(".kxr-view"), P = projectsOf(c);
    var n = cards.length, a = 0, v = h.motion ? 0.06 : 0, drag = false, lx = 0, moved = 0, raf = 0;
    function lay() { var R = Math.max(260, Math.min(innerWidth * 0.42, 620)); cards.forEach(function (el, i) { el.style.transform = "rotateY(" + (i * 360 / n) + "deg) translateZ(" + R + "px)"; }); }
    function frame() { if (!drag) a += v; v = drag ? v : v * 0.97 + (h.motion ? 0.06 : 0) * 0.03; ring.style.transform = "translateZ(-200px) rotateX(-8deg) rotateY(" + a.toFixed(2) + "deg)"; raf = requestAnimationFrame(frame); }
    lay(); frame(); addEventListener("resize", lay, { signal: h.signal });
    hero.addEventListener("pointerdown", function (e) { drag = true; moved = 0; lx = e.clientX; hero.classList.add("drag"); try { hero.setPointerCapture(e.pointerId); } catch (_) {} }, { signal: h.signal });
    hero.addEventListener("pointermove", function (e) { if (!drag) return; var dx = e.clientX - lx; lx = e.clientX; a += dx * 0.25; v = dx * 0.25; moved += Math.abs(dx); }, { signal: h.signal });
    hero.addEventListener("pointerup", function (e) { if (!drag) return; drag = false; hero.classList.remove("drag"); if (moved < 6) { var el = document.elementFromPoint(e.clientX, e.clientY), cd = el && el.closest(".kxr-card"); if (cd) open(+cd.getAttribute("data-i")); } }, { signal: h.signal });
    hero.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); a -= e.deltaX * 0.15; } }, { passive: false, signal: h.signal });
    cards.forEach(function (cd) { cd.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(+cd.getAttribute("data-i")); } }, { signal: h.signal }); });
    function open(i) {
      var p = P[i]; if (!p) return; var back = document.activeElement;
      view.innerHTML = '<div class="kxr-box"><figure>' + h.itemImg(p, i + 1, p.title, 1200) + "</figure><div><h2>" + h.esc(p.title) + "</h2><p>" + h.esc(p.body) + "</p>" + (p.url ? '<a class="kx-link" href="' + h.esc(h.safeUrl(p.url)) + '" target="_blank" rel="noopener">' + h.esc(p.linkLabel || "Open") + "</a><br>" : "") + '<button type="button" data-close>' + L(h, "close", "Close") + "</button></div></div>";
      view.classList.add("on"); var cl = view.querySelector("[data-close]"); cl.focus(); view._back = back;
    }
    function close() { view.classList.remove("on"); if (view._back && view._back.focus) view._back.focus(); }
    view.addEventListener("click", function (e) { if (e.target === view || e.target.closest("[data-close]")) close(); }, { signal: h.signal });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && view.classList.contains("on")) close(); }, { signal: h.signal });
    return function () { cancelAnimationFrame(raf); };
  });

  /* ---------- 4. Command line ---------- */
  kxKit("cli", "Command line: visitors type (or tap) commands to explore, with the plain page below", [
    ".k-kx-cli{font-family:var(--fb,inherit)}",
    ".kxc-hero{min-height:100svh;display:grid;place-items:center;padding:90px var(--pad) 50px}",
    ".kxc-win{width:min(100%,940px);background:var(--deep);color:var(--on-deep,#e8e8e8);border-radius:14px;box-shadow:0 40px 90px -40px rgba(0,0,0,.7);overflow:hidden;border:1px solid color-mix(in srgb,var(--on-deep,#fff) 12%,transparent)}",
    ".kxc-bar{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid color-mix(in srgb,var(--on-deep,#fff) 12%,transparent);font-size:13px;opacity:.85}",
    ".kxc-bar i{width:12px;height:12px;border-radius:50%;background:#ff5f57}.kxc-bar i:nth-child(2){background:#febc2e}.kxc-bar i:nth-child(3){background:#28c840}.kxc-bar span{margin-left:10px}",
    ".kxc-out{font-family:'JetBrains Mono','Space Mono',ui-monospace,monospace;font-size:clamp(13px,1.35vw,15px);line-height:1.65;padding:20px 22px;height:min(60svh,520px);overflow:auto;white-space:pre-wrap;word-break:break-word}",
    ".kxc-out .p{color:var(--c1)}.kxc-out .d{opacity:.65}.kxc-out b{font-weight:700;color:var(--c3)}.kxc-out a{color:var(--c1)}",
    ".kxc-in{display:flex;gap:10px;align-items:center;padding:12px 22px 16px;font-family:'JetBrains Mono','Space Mono',ui-monospace,monospace;border-top:1px solid color-mix(in srgb,var(--on-deep,#fff) 12%,transparent)}",
    ".kxc-in span{color:var(--c1)}.kxc-in input{flex:1;min-width:0;background:none;border:0;color:inherit;font:inherit;outline:0;caret-color:var(--c1)}",
    ".kxc-chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 22px 18px}",
    ".kxc-chips button{font-family:'JetBrains Mono','Space Mono',ui-monospace,monospace;font-size:13px;padding:6px 12px;border-radius:8px;border:1px solid color-mix(in srgb,var(--on-deep,#fff) 22%,transparent);background:none;color:inherit;cursor:pointer}",
    ".kxc-chips button:hover{background:var(--c1);color:var(--on-c1);border-color:var(--c1)}",
    ".kxc-note{color:var(--soft);font-size:14px;text-align:center;margin-top:18px}",
  ], function (c, h) {
    var host = (c.brand.logoText || "me").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "me";
    var cmds = ["whoami", "about"].concat(on(c, "work") ? ["work"] : [], c.projects.items.length && on(c, "projects") ? ["projects"] : [], on(c, "skills") ? ["skills"] : [], on(c, "contact") ? ["contact"] : [], ["help", "clear"]);
    return kxNav(c, h) + '<main id="top"><section class="kxc-hero"><h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">' + h.esc(String(((c.hero && [c.hero.firstName, c.hero.lastName].filter(Boolean).join(" ")) || c.brand.logoText || "")).replace(/<[^>]*>/g, "")) + '</h1><div style="width:min(100%,940px)"><div class="kxc-win" role="region" aria-label="' + h.esc((h.lab && h.lab("terminal", "Terminal")) || "Terminal") + '"><div class="kxc-bar"><i></i><i></i><i></i><span>' + h.esc(host) + ' — zsh</span></div><div class="kxc-out" aria-live="polite"></div><form class="kxc-in"><span>' + h.esc(host) + ' %</span><input aria-label="' + h.esc((h.lab && h.lab("typeCommand", "Type a command")) || "Type a command") + '" autocomplete="off" spellcheck="false" placeholder="help"></form><div class="kxc-chips">' + cmds.map(function (x) { return '<button type="button" data-cmd="' + x + '">' + x + "</button>"; }).join("") + '</div></div><p class="kxc-note">' + L(h, "cliNote", "Type a command, tap one, or scroll for the plain page.") + "</p></div></section>" + kxBody(c, h, { proj: "grid" }) + "</main>";
  }, function (root, c, h) {
    var out = root.querySelector(".kxc-out"), form = root.querySelector(".kxc-in"), inp = form.querySelector("input"), host = form.querySelector("span").textContent, busy = 0, hist = [], hi = 0;
    var e = h.esc, strip = function (s) { return String(s || "").replace(/\*/g, ""); }, A = c.about, P = projectsOf(c);
    var C = {
      whoami: function () { return "<b>" + e(name(c)) + "</b>\n" + e(strip(c.hero.eyebrow)) + "\n" + e(strip(c.hero.role)); },
      about: function () { return e(strip(A.storyHeading)) + "\n\n" + e(A.story) + ((A.stats || []).length ? "\n\n" + A.stats.map(function (s) { return "  " + e(s.value + (s.suffix || "")) + '  <span class="d">' + e(s.label) + "</span>"; }).join("\n") : ""); },
      work: function () { return c.work.items.map(function (w) { return '<span class="d">' + e(w.period) + "</span>\n<b>" + e(w.title) + "</b> @ " + e(w.org) + "\n" + (w.bullets || []).map(function (b) { return "  - " + e(b); }).join("\n"); }).join("\n\n"); },
      projects: function () { return P.map(function (p, i) { return "<b>" + (i + 1) + ". " + e(p.title) + "</b>\n   " + e(p.body) + (p.url ? '\n   <a href="' + e(h.safeUrl(p.url)) + '" target="_blank" rel="noopener">' + e(p.url) + "</a>" : ""); }).join("\n\n"); },
      skills: function () { return c.skills.items.map(function (s) { return "<b>" + e(s.title) + "</b>  " + e(s.body); }).join("\n"); },
      contact: function () { return e(strip(c.contact.title)) + "\n" + (c.contact.email ? '\n  email   <a href="mailto:' + e(c.contact.email) + '">' + e(c.contact.email) + "</a>" : "") + c.contact.links.map(function (l) { return "\n  " + e(l.label.toLowerCase()).padEnd(8) + '<a href="' + e(h.safeUrl(l.url)) + '" target="_blank" rel="noopener">' + e(l.url.replace(/^https?:\/\//, "")) + "</a>"; }).join(""); },
      help: function () { return Array.prototype.map.call(root.querySelectorAll("[data-cmd]"), function (b) { return "  " + b.getAttribute("data-cmd"); }).join("\n"); },
    };
    function print(html, cls) { var d = document.createElement("div"); if (cls) d.className = cls; d.innerHTML = html; out.appendChild(d); out.scrollTop = out.scrollHeight; return d; }
    function typeOut(cmd, done) {
      var line = print('<span class="p">' + e(host) + "</span> ");
      if (!h.motion) { line.innerHTML += e(cmd); return done(); }
      var i = 0; busy = 1; (function step() { if (h.signal.aborted) return; line.innerHTML = '<span class="p">' + e(host) + "</span> " + e(cmd.slice(0, ++i)); if (i < cmd.length) setTimeout(step, 45); else { busy = 0; done(); } })();
    }
    function run(cmd, typed) {
      cmd = String(cmd || "").trim().toLowerCase(); if (!cmd || busy) return;
      var go = function () { if (cmd === "clear") { out.innerHTML = ""; return; } var f = C[cmd]; print(f ? f() : e(cmd) + ': command not found. Try <b>help</b>.'); print("&nbsp;"); };
      if (typed) { print('<span class="p">' + e(host) + "</span> " + e(cmd)); go(); } else typeOut(cmd, go);
    }
    form.addEventListener("submit", function (ev) { ev.preventDefault(); hist.push(inp.value); hi = hist.length; run(inp.value, true); inp.value = ""; }, { signal: h.signal });
    inp.addEventListener("keydown", function (ev) { if (ev.key === "ArrowUp" && hi > 0) { inp.value = hist[--hi]; ev.preventDefault(); } else if (ev.key === "ArrowDown") { inp.value = hist[++hi] || ""; hi = Math.min(hi, hist.length); } }, { signal: h.signal });
    root.querySelectorAll("[data-cmd]").forEach(function (b) { b.addEventListener("click", function () { run(b.getAttribute("data-cmd")); }, { signal: h.signal }); });
    print('<span class="d">' + e(L(h, "cliWelcome", "Welcome. Type help to see what you can ask.").replace(/<[^>]+>/g, "")) + "</span>\n&nbsp;");
    run("whoami");
  });

  /* ---------- 5. Spotlight ---------- */
  kxKit("spot", "Spotlight: a dark stage where the pointer uncovers the photo under your name", [
    ".kxs-hero{position:relative;height:100svh;min-height:600px;overflow:hidden;background:#050505 radial-gradient(60% 60% at 70% 40%,color-mix(in srgb,var(--c1) 22%,transparent),transparent);color:#fff;cursor:none}",
    ".kxs-photo{position:absolute;inset:0;background-color:color-mix(in srgb,var(--c1) 55%,#000);background-size:cover;background-position:center;filter:saturate(1.1);-webkit-mask-image:radial-gradient(circle var(--rad,220px) at var(--x,50%) var(--y,45%),#000 0,#000 35%,transparent 100%);mask-image:radial-gradient(circle var(--rad,220px) at var(--x,50%) var(--y,45%),#000 0,#000 35%,transparent 100%)}",
    ".kxs-dim{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.08;filter:grayscale(1)}",
    ".kxs-txt{position:absolute;inset:auto var(--pad) clamp(32px,6vw,80px);z-index:2;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-end;gap:30px;flex-wrap:wrap}",
    ".kxs-txt h1{font-family:var(--fd);font-size:clamp(58px,12vw,200px);line-height:.85;letter-spacing:-.04em;margin:0;mix-blend-mode:difference}",
    ".kxs-txt p{max-width:32ch;font-size:clamp(17px,1.6vw,21px);line-height:1.5;margin:0;opacity:.85}",
    ".kxs-ring{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border:1px solid rgba(255,255,255,.7);border-radius:50%;pointer-events:none;z-index:3;transform:translate3d(var(--px,-99px),var(--py,-99px),0)}",
    ".k-kx-spot .kx-nav{color:#fff;mix-blend-mode:difference}",
    ".k-kx-spot .kx-skl li{transition:background .35s,color .35s}.k-kx-spot .kx-skl li:hover{background:var(--c1);color:var(--on-c1)}.k-kx-spot .kx-skl li:hover p{color:inherit;opacity:.85}",
    "@media(hover:none){.kxs-hero{cursor:auto}.kxs-ring{display:none}}",
  ], function (c, h) {
    var H = c.hero, img = h.heroPic || h.photo("spot", 2000);
    return kxNav(c, h) + '<main id="top"><section class="kxs-hero" aria-label="' + h.esc(name(c)) + '"><div class="kxs-dim" style="background-image:url(\'' + h.esc(img) + '\')"></div><div class="kxs-photo" style="background-image:url(\'' + h.esc(img) + '\')"></div><div class="kxs-txt"><h1 data-fx-text>' + h.esc(H.firstName) + "<br>" + h.esc(H.lastName) + "</h1><p>" + h.rich(H.role) + '</p></div><span class="kxs-ring" aria-hidden="true"></span></section>' + kxBody(c, h, { proj: "grid" }) + "</main>";
  }, function (root, c, h) {
    var hero = root.querySelector(".kxs-hero"), ph = root.querySelector(".kxs-photo"), x = 0.5, y = 0.45, tx = 0.5, ty = 0.45, raf = 0, user = false, t0 = performance.now();
    if (!h.motion) { ph.style.setProperty("--rad", "48vmax"); return; }
    hero.addEventListener("pointermove", function (e) { var r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; user = e.pointerType === "mouse"; hero.style.setProperty("--px", e.clientX - r.left + "px"); hero.style.setProperty("--py", e.clientY - r.top + "px"); }, { signal: h.signal });
    function loop(t) {
      if (!user) { var s = (t - t0) / 1000; tx = 0.5 + Math.sin(s * 0.5) * 0.28; ty = 0.45 + Math.sin(s * 0.8) * 0.15; }
      x += (tx - x) * 0.09; y += (ty - y) * 0.09; ph.style.setProperty("--x", (x * 100).toFixed(2) + "%"); ph.style.setProperty("--y", (y * 100).toFixed(2) + "%");
      ph.style.setProperty("--rad", Math.round(Math.min(innerWidth, 1400) * 0.2) + "px"); raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    var io = inView([hero], function (el, vis) { if (vis && !raf) raf = requestAnimationFrame(loop); else if (!vis) { cancelAnimationFrame(raf); raf = 0; } }, { threshold: 0 });
    return function () { cancelAnimationFrame(raf); io(); };
  });

  /* ---------- 6. Sliced slideshow ---------- */
  kxKit("slices", "Sliced slideshow: your work full-screen, each picture cut into sliding strips", [
    ".kxl-show{position:relative;height:100svh;min-height:560px;overflow:hidden;background:var(--deep);color:#fff}",
    ".kxl-slide{position:absolute;inset:0;display:flex;visibility:hidden}",
    ".kxl-slide.on{visibility:visible;z-index:2}.kxl-slide.was{visibility:visible;z-index:1}",
    ".kxl-strip{flex:1;height:100%;background-color:var(--deep);background-size:calc(100% * var(--n)) 100%;background-position:calc(var(--i) * 100% / (var(--n) - 1)) 50%;transform:translateY(100%);transition:transform .9s cubic-bezier(.7,0,.2,1);transition-delay:calc(var(--i) * 70ms)}",
    ".kxl-slide.on .kxl-strip{transform:none}.kxl-slide.was .kxl-strip{transform:none}",
    ".kxl-show::after{content:'';position:absolute;inset:0;z-index:3;background:linear-gradient(90deg,rgba(0,0,0,.6),transparent 60%);pointer-events:none}",
    ".kxl-info{position:absolute;z-index:4;left:var(--pad);bottom:clamp(40px,8vw,100px);max-width:min(560px,80vw)}",
    ".kxl-info small{font-size:15px;opacity:.8;font-variant-numeric:tabular-nums}",
    ".kxl-info h1,.kxl-info h2{font-family:var(--fd);font-size:clamp(40px,7vw,110px);line-height:.92;letter-spacing:-.03em;margin:10px 0 14px}",
    ".kxl-info p{font-size:clamp(16px,1.5vw,20px);line-height:1.5;opacity:.9;margin:0}",
    ".kxl-ctl{position:absolute;z-index:4;right:var(--pad);bottom:clamp(40px,8vw,100px);display:flex;gap:10px}",
    ".kxl-ctl button{width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.5);background:none;color:#fff;font-size:20px;cursor:pointer}.kxl-ctl button:hover{background:#fff;color:#000}",
    ".kxl-bar{position:absolute;z-index:4;left:0;bottom:0;height:3px;background:var(--c1);width:0}",
    // white menu over the full-screen pictures: a soft shadow keeps it readable on a light one
    ".k-kx-slices .kx-nav{color:#fff}.k-kx-slices .kx-nav :is(a,.kx-logo){text-shadow:0 1px 2px rgba(0,0,0,.5),0 0 18px rgba(0,0,0,.4)}.k-kx-slices .kx-nav .kx-cta{text-shadow:none}",
    "@media(prefers-reduced-motion:reduce){.kxl-strip{transition:none}}",
    "@media(max-width:640px){.kxl-ctl{bottom:auto;top:84px}}",
  ], function (c, h) {
    var H = c.hero, P = projectsOf(c), N = 6;
    var sl = [{ t: name(c), b: H.role, img: h.heroPic || h.photo("slices-0", 2000), k: H.eyebrow, h1: 1 }].concat(P.map(function (p, i) { return { t: p.title, b: p.body, img: p.image ? h.imgUrl(p.image) : h.photo(i + 1, 2000), k: (p.tags || []).join(", ") }; }));
    return kxNav(c, h) + '<main id="top"><section class="kxl-show" aria-roledescription="carousel" aria-label="' + h.esc(name(c)) + '">' + sl.map(function (s, i) {
      var strips = ""; for (var j = 0; j < N; j++) strips += '<span class="kxl-strip" style="--i:' + j + ";--n:" + N + (s.img ? ";background-image:url('" + h.esc(s.img) + "')" : "") + '"></span>';
      return '<div class="kxl-slide' + (i ? "" : " on") + '" data-i="' + i + '" aria-hidden="' + (i ? "true" : "false") + '">' + strips + "</div>";
    }).join("") + '<div class="kxl-info" aria-live="polite"></div><div class="kxl-ctl"><button type="button" data-d="-1" aria-label="' + h.esc((h.lab && h.lab("prev", "Previous")) || "Previous") + '">←</button><button type="button" data-d="1" aria-label="' + h.esc((h.lab && h.lab("next", "Next")) || "Next") + '">→</button></div><span class="kxl-bar"></span></section>' + kxBody(c, h, { proj: "alt" }) + "</main>";
  }, function (root, c, h) {
    var H = c.hero, P = projectsOf(c), info = root.querySelector(".kxl-info"), bar = root.querySelector(".kxl-bar"), show = root.querySelector(".kxl-show");
    var sl = Array.prototype.slice.call(root.querySelectorAll(".kxl-slide")), d = [{ t: name(c), b: H.role, k: H.eyebrow, h1: 1 }].concat(P.map(function (p) { return { t: p.title, b: p.body, k: (p.tags || []).join(", ") }; }));
    var i = 0, timer = 0, t0 = 0, raf = 0, DUR = 6500;
    function txt() { var x = d[i]; info.innerHTML = "<small>" + String(i + 1).padStart(2, "0") + " / " + String(sl.length).padStart(2, "0") + (x.k ? "  " + h.esc(x.k) : "") + "</small>" + (x.h1 ? "<h1>" : "<h2>") + h.esc(x.t) + (x.h1 ? "</h1>" : "</h2>") + "<p>" + h.rich(x.b) + "</p>"; }
    function go(n) {
      if (sl.length < 2) return; var prev = i; i = (n + sl.length) % sl.length;
      sl.forEach(function (s, j) { s.classList.toggle("was", j === prev); s.classList.toggle("on", j === i); s.setAttribute("aria-hidden", j === i ? "false" : "true"); });
      var cur = sl[i]; cur.querySelectorAll(".kxl-strip").forEach(function (s) { s.style.transition = "none"; s.style.transform = "translateY(100%)"; }); void cur.offsetWidth;
      cur.querySelectorAll(".kxl-strip").forEach(function (s) { s.style.transition = ""; s.style.transform = ""; });
      txt(); t0 = performance.now();
    }
    txt();
    root.querySelectorAll("[data-d]").forEach(function (b) { b.addEventListener("click", function () { go(i + +b.getAttribute("data-d")); }, { signal: h.signal }); });
    show.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }, { signal: h.signal });
    var sx = 0; show.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true, signal: h.signal });
    show.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); }, { passive: true, signal: h.signal });
    if (h.motion && sl.length > 1) { t0 = performance.now(); (function tick(t) { var k = (t - t0) / DUR; bar.style.width = Math.min(100, k * 100).toFixed(2) + "%"; if (k >= 1 && !show.matches(":hover")) go(i + 1); raf = requestAnimationFrame(tick); })(t0); }
    return function () { cancelAnimationFrame(raf); clearTimeout(timer); };
  });

  /* ---------- 7. Live bento ---------- */
  kxKit("bento", "Live bento: a board of live tiles — status, local time, counters and a skills ticker", [
    ".kxb-hero{padding:100px var(--pad) 40px;max-width:1320px;margin:0 auto}",
    ".kxb-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:minmax(150px,auto);gap:14px}",
    ".kxb-t{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:calc(var(--radius,20px) + 4px);padding:22px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;--mx:50%;--my:50%}",
    ".kxb-t::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(260px circle at var(--mx) var(--my),color-mix(in srgb,var(--c1) 22%,transparent),transparent 60%);opacity:0;transition:opacity .3s}",
    ".kxb-t:hover::before{opacity:1}",
    ".kxb-name{grid-column:span 2;grid-row:span 2}.kxb-name h1{font-family:var(--fd);font-size:clamp(44px,6.4vw,96px);line-height:.9;letter-spacing:-.03em;margin:0}",
    ".kxb-name p{font-size:clamp(17px,1.6vw,20px);line-height:1.5;color:var(--soft);max-width:34ch;margin:16px 0 0}",
    ".kxb-photo{grid-row:span 2;padding:0}.kxb-photo>img,.kxb-photo>span{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
    ".kxb-status{flex-direction:row;align-items:center;gap:12px;justify-content:flex-start}.kxb-dot{width:12px;height:12px;border-radius:50%;background:#2ecc71;box-shadow:0 0 0 0 rgba(46,204,113,.6);animation:kxbp 2s infinite;flex:none}@keyframes kxbp{70%{box-shadow:0 0 0 12px rgba(46,204,113,0)}100%{box-shadow:0 0 0 0 rgba(46,204,113,0)}}",
    ".kxb-status b{font-weight:600}",
    ".kxb-clock b{font-family:var(--fd);font-size:clamp(36px,4vw,56px);line-height:1;font-variant-numeric:tabular-nums}.kxb-clock small,.kxb-stat small{color:var(--soft)}",
    ".kxb-stat b{font-family:var(--fd);font-size:clamp(40px,4.4vw,64px);line-height:1;font-variant-numeric:tabular-nums}",
    ".kxb-acc{background:var(--c1);color:var(--on-c1);border-color:transparent}.kxb-acc small{color:inherit;opacity:.8}",
    ".kxb-tick{grid-column:span 2;justify-content:center;padding:22px 0}.kxb-tick div{display:flex;gap:28px;white-space:nowrap;width:max-content;animation:kxbm 28s linear infinite;font-family:var(--fd);font-size:clamp(22px,2.4vw,32px)}",
    ".kxb-tick div span::after{content:'+';margin-left:28px;color:var(--c1)}@keyframes kxbm{to{transform:translateX(-50%)}}",
    ".kxb-mail{grid-column:span 2;background:var(--deep);color:var(--on-deep);border-color:transparent}.kxb-mail button{all:unset;cursor:pointer;font-family:var(--fd);font-size:clamp(22px,2.6vw,36px);border-bottom:2px solid currentColor;align-self:flex-start}.kxb-mail small{opacity:.75}",
    ".kxb-mail button:focus-visible{outline:2px solid var(--c1);outline-offset:4px}",
    "@media(max-width:980px){.kxb-grid{grid-template-columns:repeat(2,1fr)}.kxb-photo{grid-row:span 2}}",
    "@media(max-width:560px){.kxb-grid{grid-template-columns:1fr}.kxb-name,.kxb-tick,.kxb-mail{grid-column:auto}.kxb-photo{min-height:320px}}",
    "@media(prefers-reduced-motion:reduce){.kxb-tick div,.kxb-dot{animation:none}}",
  ], function (c, h) {
    var H = c.hero, st = (c.about.stats || []).slice(0, 2), sk = c.skills.items.map(function (s) { return s.title; });
    var city = String(H.eyebrow || "").split(/[·|,]/).map(function (x) { return x.trim(); }).filter(Boolean).pop() || "";
    var t = '<div class="kxb-t kxb-name"><div><h1 data-fx-text>' + h.esc(name(c)) + "</h1><p>" + h.rich(H.role) + "</p></div></div>";
    t += '<div class="kxb-t kxb-photo">' + (h.heroPic ? '<img src="' + h.esc(h.heroPic) + '" alt="' + h.esc(name(c)) + '">' : h.pimg("bento-me", name(c), 800)) + "</div>";
    t += '<div class="kxb-t kxb-status"><span class="kxb-dot"></span><div><b>' + L(h, "available", "Available for new work") + "</b><br><small>" + h.esc(H.eyebrow) + "</small></div></div>";
    t += '<div class="kxb-t kxb-clock"><small>' + L(h, "localTime", "Local time") + (city ? " · " + h.esc(city) : "") + '</small><b data-clock>--:--</b></div>';
    st.forEach(function (s, i) { t += '<div class="kxb-t kxb-stat' + (i === 0 ? " kxb-acc" : "") + '"><small>' + h.esc(s.label) + '</small><b data-count="' + h.esc(s.value) + '">' + h.esc(s.value) + h.esc(s.suffix || "") + "</b></div>"; });
    if (sk.length) t += '<div class="kxb-t kxb-tick" aria-label="' + h.esc(c.skills.eyebrow) + '"><div>' + sk.concat(sk).map(function (s) { return "<span>" + h.esc(s) + "</span>"; }).join("") + "</div></div>";
    if (c.contact.email) t += '<div class="kxb-t kxb-mail"><small>' + h.esc(c.contact.eyebrow) + '</small><button type="button" data-copy="' + h.esc(c.contact.email) + '">' + h.esc(c.contact.email) + "</button></div>";
    return kxNav(c, h) + '<main id="top"><section class="kxb-hero"><div class="kxb-grid">' + t + "</div></section>" + kxBody(c, h, { proj: "grid" }) + "</main>";
  }, function (root, c, h) {
    var ck = root.querySelector("[data-clock]"), tm = 0;
    function tick() { if (ck) ck.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
    tick(); tm = setInterval(tick, 15000);
    root.querySelectorAll(".kxb-t").forEach(function (t) { t.addEventListener("pointermove", function (e) { var r = t.getBoundingClientRect(); t.style.setProperty("--mx", e.clientX - r.left + "px"); t.style.setProperty("--my", e.clientY - r.top + "px"); }, { passive: true, signal: h.signal }); });
    return function () { clearInterval(tm); };
  });

  /** Plain words of a field (no tags, no *emphasis* marks); the job title and the place from "Title · Place". */
  function kxPlain(v) { return String(v || "").replace(/<[^>]*>/g, "").replace(/\*/g, "").trim(); }
  function kxTitle(c) { return kxPlain(c.hero.eyebrow).split(/\s+[·|•]\s+/)[0] || name(c); }
  function kxPlace(c) { return kxPlain(c.hero.eyebrow).split(/\s+[·|•]\s+/).slice(1).join(" · "); }
  /** A page layout's own settings (Theme & layout → “This layout's own settings”, content.kx); each layout reads what it uses. */
  function kxOpt(c) { return c.kx || {}; }
  var KX_HEX = /^#[0-9a-f]{6}$/i;
  /** The colour choices a visitor can switch between: the layout's own list when it has well-formed ones, otherwise `def`. */
  function kxTones(list, keys, def) { var own = (list || []).filter(function (t) { return t && keys.every(function (k) { return KX_HEX.test(t[k] || ""); }); }); return own.length ? own.map(function (t) { return [t.name || "Colour"].concat(keys.map(function (k) { return t[k]; })); }) : def; }
  /* ---------- 8. Gravity: a drawn disc of light in deep space ---------- */
  // A canvas of stars and thousands of points orbiting a dark centre (drawn here, no picture); the visitor picks its light.
  kxKit("gravity", "Gravity: a turning disc of light in deep space behind your words; visitors can change its colour", [
    ".kxg-hero{position:relative;min-height:100svh;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;background:#03040c radial-gradient(90% 70% at 70% 30%,#0b1030,#03040c 70%);color:#f4f6ff;padding:120px var(--pad) clamp(28px,5vw,64px)}",
    ".kxg-cv{position:absolute;inset:0;width:100%;height:100%;display:block}",
    ".kxg-txt{position:relative;z-index:2;max-width:980px}",
    ".kxg-txt h1{font-family:var(--fd);font-weight:500;font-size:clamp(44px,7.4vw,112px);line-height:1;letter-spacing:-.035em;margin:0 0 22px;text-wrap:balance}",
    ".kxg-txt p{font-size:clamp(17px,1.5vw,21px);line-height:1.6;max-width:56ch;margin:0;color:rgba(232,236,255,.78)}",
    ".kxg-bar{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;margin-top:clamp(28px,4vw,48px);padding-top:18px;border-top:1px solid rgba(255,255,255,.14)}",
    ".kxg-bar span{font-size:13px;letter-spacing:.24em;color:rgba(232,236,255,.6)}.kxg-bar span b{color:#fff;font-weight:500;margin-left:14px}",
    ".kxg-sw{display:flex;gap:12px}.kxg-sw button{width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.35);padding:3px;background:none;cursor:pointer}",
    ".kxg-sw button i{display:block;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,var(--a) 45%,var(--b))}.kxg-sw button[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.25)}",
    ".k-kx-gravity .kx-nav{background:none;-webkit-backdrop-filter:none;backdrop-filter:none;color:#fff}.k-kx-gravity .kx-nav nav a{font-size:13px;letter-spacing:.22em;text-transform:uppercase}.k-kx-gravity .kx-nav .kx-cta{border-color:rgba(255,255,255,.5)}",
    ".k-kx-gravity .kx-skl{background:none;border:0;gap:18px}.k-kx-gravity .kx-skl li{border:1px solid var(--line);border-radius:18px;background:color-mix(in srgb,var(--surface) 70%,transparent)}",
  ], function (c, h) {
    var H = c.hero, X = kxOpt(c), own = kxTones(X.tones, ["a", "b"], null), tones = own || [["Aurora", "#6fd6ff", "#3b46ff"], ["Ice", "#dff3ff", "#5d7bff"], ["Nebula", "#ff9ee6", "#7a3bff"], ["Tide", "#8dffd9", "#1f8bff"]];
    return kxNav(c, h) + '<main id="top"><section class="kxg-hero"' + (own ? " data-own" : "") + '><canvas class="kxg-cv" aria-hidden="true"></canvas><div class="kxg-txt"><h1>' + h.rich(X.heading || H.role || name(c)) + "</h1><p>" + h.esc(X.sub || kxPlain(H.eyebrow)) + '</p></div>' +
      '<div class="kxg-bar"><span>' + h.esc(name(c).toUpperCase()) + '<b data-tone>' + h.esc(tones[0][0].toUpperCase()) + '</b></span><div class="kxg-sw" role="group" aria-label="Colour of the light"' + (X.noPicker ? ' style="display:none"' : "") + ">" + tones.map(function (t, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" aria-label="' + h.esc(t[0]) + '" data-a="' + t[1] + '" data-b="' + t[2] + '" data-n="' + h.esc(t[0]) + '" style="--a:' + t[1] + ";--b:" + t[2] + '"><i></i></button>'; }).join("") + "</div></div></section>" + kxBody(c, h, { proj: "alt" }) + "</main>";
  }, function (root, c, h) {
    var hero = root.querySelector(".kxg-hero"), cv = root.querySelector(".kxg-cv"), g = cv.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), raf = 0, t = 0, f = root.querySelector(".kxg-sw button"), A = f ? f.getAttribute("data-a") : "#6fd6ff", B = f ? f.getAttribute("data-b") : "#3b46ff";
    var N = innerWidth < 700 ? 900 : 2200, P = [], S = [], i;
    for (i = 0; i < N; i++) { var r = 0.22 + Math.pow(Math.random(), 1.9) * 1.25; P.push({ r: r, a: Math.random() * 6.283, s: (0.5 + Math.random()) * 0.0042 / Math.pow(r, 1.5), z: Math.random(), w: Math.random() < 0.08 ? 2 : 1 }); }
    for (i = 0; i < 160; i++) S.push([Math.random(), Math.random(), Math.random()]);
    function size() { var b = hero.getBoundingClientRect(); W = b.width; H = b.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function hex(c, a) { var n = parseInt(c.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
    function draw() {
      g.clearRect(0, 0, W, H);
      for (var k = 0; k < S.length; k++) { g.fillStyle = "rgba(255,255,255," + (0.25 + 0.5 * S[k][2] * (0.6 + 0.4 * Math.sin(t * 0.02 + k))) + ")"; g.fillRect(S[k][0] * W, S[k][1] * H, 1.2, 1.2); }
      var cx = W * (W < 800 ? 0.78 : 0.74), cy = H * (W < 800 ? 0.26 : 0.34), R = Math.max(W * 0.34, Math.min(W, H) * 0.7), tilt = 0.36, rot = -0.42, cs = Math.cos(rot), sn = Math.sin(rot);
      function put(p, back) {
        var x = Math.cos(p.a) * p.r * R, y = Math.sin(p.a) * p.r * R * tilt; if ((Math.sin(p.a) < 0) !== back) return;
        var X = cx + x * cs - y * sn, Y = cy + x * sn + y * cs, near = 1 - Math.min(1, (p.r - 0.22) / 1.1);
        g.fillStyle = hex(near > 0.8 ? "#ffffff" : p.z > 0.5 ? A : B, 0.12 + near * 0.8); g.fillRect(X, Y, p.w * (0.8 + near), p.w * (0.8 + near));
      }
      for (var a = 0; a < P.length; a++) put(P[a], true);
      var core = R * 0.2, gl = g.createRadialGradient(cx, cy, core * 0.9, cx, cy, core * 2.3); gl.addColorStop(0, hex("#ffffff", 0.85)); gl.addColorStop(0.25, hex(A, 0.5)); gl.addColorStop(1, hex(B, 0));
      g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, core * 2.3, 0, 6.283); g.fill();
      g.fillStyle = "#02030a"; g.beginPath(); g.arc(cx, cy, core, 0, 6.283); g.fill();
      for (var b = 0; b < P.length; b++) put(P[b], false);
    }
    function loop() { t++; for (var a = 0; a < P.length; a++) P[a].a += P[a].s; draw(); raf = requestAnimationFrame(loop); }
    // The first light is the theme's own two colours (unless the layout has colours of its own).
    var cs = getComputedStyle(root), c1 = cs.getPropertyValue("--c1").trim(), c2 = cs.getPropertyValue("--c2").trim();
    if (f && !hero.hasAttribute("data-own") && /^#[0-9a-f]{6}$/i.test(c1) && /^#[0-9a-f]{6}$/i.test(c2)) { A = c1; B = c2; f.setAttribute("data-a", c1); f.setAttribute("data-b", c2); f.setAttribute("data-n", "Theme"); f.setAttribute("aria-label", "Theme"); f.style.setProperty("--a", c1); f.style.setProperty("--b", c2); var tn = root.querySelector("[data-tone]"); if (tn) tn.textContent = "THEME"; }
    size(); draw();
    var ro = "ResizeObserver" in window ? new ResizeObserver(function () { size(); draw(); }) : null; if (ro) ro.observe(hero);
    root.querySelectorAll(".kxg-sw button").forEach(function (bt) { bt.addEventListener("click", function () { A = bt.getAttribute("data-a"); B = bt.getAttribute("data-b"); root.querySelectorAll(".kxg-sw button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === bt)); }); var n = root.querySelector("[data-tone]"); if (n) n.textContent = bt.getAttribute("data-n").toUpperCase(); draw(); }); });
    var io = function () {};
    if (h.motion) { raf = requestAnimationFrame(loop); io = inView([hero], function (el, vis) { if (vis && !raf) raf = requestAnimationFrame(loop); else if (!vis) { cancelAnimationFrame(raf); raf = 0; } }, { threshold: 0 }); }
    return function () { cancelAnimationFrame(raf); io(); if (ro) ro.disconnect(); };
  });

  /* ---------- 9. Colour wash: soft pools of colour drifting behind big type ---------- */
  kxKit("wash", "Colour wash: soft pools of colour drift behind very large type; visitors can change the colours", [
    ".kxw-hero{position:relative;min-height:100svh;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;background:var(--bg);padding:120px var(--pad) clamp(28px,5vw,60px);isolation:isolate}",
    ".kxw-wash{position:absolute;inset:-12%;z-index:-1;filter:blur(clamp(36px,6vw,90px)) saturate(1.25);opacity:.95}",
    ".kxw-wash i{position:absolute;border-radius:50%;width:46%;aspect-ratio:1;background:var(--k);mix-blend-mode:var(--kxw-blend,multiply);animation:kxwDrift var(--d,26s) ease-in-out infinite alternate;will-change:transform}",
    "@keyframes kxwDrift{0%{transform:translate3d(0,0,0) scale(1) rotate(0)}50%{transform:translate3d(var(--x,12%),var(--y,-10%),0) scale(1.25,.85) rotate(40deg)}100%{transform:translate3d(calc(var(--x,12%)*-1),calc(var(--y,-10%)*-.6),0) scale(.9,1.2) rotate(-30deg)}}",
    ".kxw-grain{position:absolute;inset:0;z-index:-1;opacity:.22;mix-blend-mode:multiply;background-image:url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")}",
    ".kxw-big{font-family:var(--fd);font-weight:500;text-transform:uppercase;font-size:clamp(52px,12.4vw,210px);line-height:.86;letter-spacing:-.045em;margin:0;display:flex;flex-direction:column}",
    ".kxw-big span:nth-child(2){align-self:flex-end;text-align:right}",
    ".kxw-meta{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;margin-top:clamp(28px,5vw,64px)}",
    ".kxw-meta p{margin:0;font-size:14px;letter-spacing:.16em;text-transform:uppercase;line-height:1.7;max-width:44ch}",
    ".kxw-dots{display:flex;align-items:center;gap:14px;padding:10px 14px;border:1px solid color-mix(in srgb,var(--text) 22%,transparent);border-radius:999px;background:color-mix(in srgb,var(--bg) 60%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}",
    ".kxw-dots button{width:26px;height:26px;border-radius:50%;border:0;background:var(--k);cursor:pointer;padding:0}.kxw-dots button[aria-pressed=true]{box-shadow:0 0 0 3px var(--bg),0 0 0 5px var(--text)}",
    ".k-kx-wash .kx-nav{background:none;-webkit-backdrop-filter:none;backdrop-filter:none}.k-kx-wash .kx-nav nav a{font-size:14px;letter-spacing:.14em;text-transform:uppercase}.k-kx-wash .kx-logo{text-transform:uppercase;line-height:1;font-size:clamp(18px,2vw,26px);max-width:6ch;white-space:normal}",
    ".k-kx-wash .kx-h h2{text-transform:uppercase;font-weight:500}",
    "@media(prefers-reduced-motion:reduce){.kxw-wash i{animation:none}}",
  ], function (c, h) {
    var H = c.hero, X = kxOpt(c), words = (kxPlain(X.heading) || kxTitle(c)).split(/\s+/), mid = Math.ceil(words.length / 2), l1 = words.slice(0, mid).join(" "), l2 = words.slice(mid).join(" ");
    var sets = kxTones(X.washes, ["a", "b", "c"], null) || [["Mix", "var(--c1)", "var(--c2)", "var(--c3)"], ["One", "var(--c1)", "color-mix(in srgb,var(--c1) 55%,#fff)", "color-mix(in srgb,var(--c1) 70%,#000)"], ["Two", "var(--c2)", "color-mix(in srgb,var(--c2) 55%,#fff)", "var(--c1)"], ["Three", "var(--c3)", "color-mix(in srgb,var(--c3) 55%,#fff)", "var(--c2)"]];
    return kxNav(c, h) + '<main id="top"><section class="kxw-hero"><div class="kxw-wash" aria-hidden="true">' + [[2, 4, "a", 24, 14, -8], [44, -6, "b", 30, -12, 12], [58, 46, "c", 22, -16, -10], [8, 52, "b", 34, 18, 8], [30, 24, "a", 28, 10, 14]].map(function (b) { return '<i data-k="' + b[2] + '" style="left:' + b[0] + "%;top:" + b[1] + "%;--d:" + b[3] + "s;--x:" + b[4] + "%;--y:" + b[5] + '%"></i>'; }).join("") + '</div><div class="kxw-grain" aria-hidden="true"></div>' +
      '<h1 class="kxw-big" aria-label="' + h.esc(words.join(" ")) + '"><span>' + h.esc(l1) + "</span>" + (l2 ? "<span>" + h.esc(l2) + "</span>" : "") + '</h1><div class="kxw-meta"><p>' + h.esc(X.sub || kxPlain(H.role) || name(c)) + (kxPlace(c) ? "<br>" + h.esc(kxPlace(c)) : "") + '</p><div class="kxw-dots" role="group" aria-label="Colours of the wash"' + (X.noPicker ? ' style="display:none"' : "") + ">" +
      sets.map(function (s, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" aria-label="' + h.esc(s[0]) + '" data-a="' + s[1] + '" data-b="' + s[2] + '" data-c="' + s[3] + '" style="--k:' + (i === 0 ? "conic-gradient(" + s[1] + "," + s[2] + "," + s[3] + "," + s[1] + ")" : s[1]) + '"></button>'; }).join("") + "</div></div></section>" + kxBody(c, h, { proj: "grid" }) + "</main>";
  }, function (root) {
    var blobs = root.querySelectorAll(".kxw-wash i"), wash = root.querySelector(".kxw-wash");
    // On a dark page the colours are added as light (screen); on a light one they soak in (multiply).
    var bg = /^#([0-9a-f]{6})$/i.exec(getComputedStyle(root).getPropertyValue("--bg").trim()), n = bg ? parseInt(bg[1], 16) : 0xffffff;
    if (wash && (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.4) { wash.style.setProperty("--kxw-blend", "screen"); wash.style.opacity = ".7"; var gr = root.querySelector(".kxw-grain"); if (gr) gr.style.mixBlendMode = "overlay"; }
    function set(bt) { blobs.forEach(function (b) { b.style.setProperty("--k", bt.getAttribute("data-" + b.getAttribute("data-k"))); }); root.querySelectorAll(".kxw-dots button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === bt)); }); }
    var first = root.querySelector(".kxw-dots button"); if (first) set(first);
    root.querySelectorAll(".kxw-dots button").forEach(function (bt) { bt.addEventListener("click", function () { set(bt); }); });
  });

  /* ---------- 10. Mosaic: your photo built from little lit tiles ---------- */
  kxKit("mosaic", "Mosaic: your photo built from small lit tiles that settle into place, with monospaced type", [
    ".k-kx-mosaic{--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}",
    ".kxm-hero{position:relative;min-height:100svh;overflow:hidden;background:#07070a;color:#f3efe6;display:flex;flex-direction:column;justify-content:space-between;padding:110px var(--pad) clamp(26px,4vw,52px)}",
    ".kxm-cv{position:absolute;inset:0;width:100%;height:100%;display:block}",
    ".kxm-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(80% 70% at 50% 40%,transparent 35%,#000);mask-image:radial-gradient(80% 70% at 50% 40%,transparent 35%,#000)}",
    ".kxm-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,7,10,.55),transparent 30%,transparent 55%,rgba(7,7,10,.9))}",
    ".kxm-top,.kxm-bot{position:relative;z-index:2;font-family:var(--mono);text-transform:uppercase}",
    ".kxm-top p{max-width:34ch;font-size:clamp(14px,1.25vw,17px);line-height:1.75;letter-spacing:.12em;margin:0}",
    ".kxm-bot small{display:block;font-size:13px;letter-spacing:.2em;color:rgba(243,239,230,.7);margin-bottom:14px}",
    ".kxm-bot h1{font-family:var(--fd);font-size:clamp(46px,10.5vw,170px);line-height:.9;letter-spacing:.02em;margin:0;text-transform:uppercase}",
    ".kxm-bot div{display:flex;gap:28px;flex-wrap:wrap;margin-top:14px;font-size:13px;letter-spacing:.2em;color:rgba(243,239,230,.6)}",
    ".k-kx-mosaic .kx-nav{background:none;-webkit-backdrop-filter:none;backdrop-filter:none;color:#f3efe6;font-family:var(--mono);text-transform:uppercase;letter-spacing:.16em;font-size:13px}.k-kx-mosaic .kx-logo{font-family:var(--mono);font-size:14px;border:1px solid currentColor;padding:8px 12px}.k-kx-mosaic .kx-cta{border-radius:0}",
    ".k-kx-mosaic .kx-eb,.k-kx-mosaic .kx-when,.k-kx-mosaic .kx-tags li,.k-kx-mosaic .kx-stats dt{font-family:var(--mono);text-transform:uppercase;letter-spacing:.14em;font-size:12.5px}.k-kx-mosaic .kx-tags li{border-radius:0}",
    ".k-kx-mosaic .kx-pj figure{border-radius:0;image-rendering:auto}",
  ], function (c, h) {
    var H = c.hero, X = kxOpt(c), img = (X.image && h.imgUrl(X.image)) || h.heroPic || h.photo("portrait", 1200);
    return kxNav(c, h) + '<main id="top"><section class="kxm-hero" data-img="' + h.esc(img) + '" data-tile="' + (X.tile === "small" ? 7 : X.tile === "large" ? 18 : "") + '"><canvas class="kxm-cv" aria-hidden="true"></canvas><div class="kxm-grid" aria-hidden="true"></div><div class="kxm-shade" aria-hidden="true"></div>' +
      '<div class="kxm-top"><p>' + h.esc(X.sub || kxPlain(H.role)) + '</p></div><div class="kxm-bot"><small>[ ' + h.esc(X.heading || kxTitle(c)) + " ]</small><h1>" + h.esc(name(c)) + "</h1><div>" + (kxPlace(c) ? "<span>" + h.esc(kxPlace(c)) + "</span>" : "") + "<span>" + h.esc(c.contact.footerLeft || "") + "</span></div></div></section>" + kxBody(c, h, { proj: "grid" }) + "</main>";
  }, function (root, c, h) {
    var hero = root.querySelector(".kxm-hero"), cv = root.querySelector(".kxm-cv"), g = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, cells = [], cols = 0, rows = 0, sz = 0, raf = 0, t0 = 0, mx = -9, my = -9, im = new Image(), ok = false, accent = getComputedStyle(root).getPropertyValue("--c1").trim() || "#ffcf5a";
    function tint() { var m = /^#([0-9a-f]{6})$/i.exec(accent), n = m ? parseInt(m[1], 16) : 0xffcf5a; return [n >> 16, (n >> 8) & 255, n & 255]; }
    function sample() {
      var b = hero.getBoundingClientRect(); W = b.width; H = b.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      sz = +hero.getAttribute("data-tile") || (W < 700 ? 9 : 12); if (W < 700) sz = Math.max(6, Math.round(sz * 0.75)); cols = Math.ceil(W / sz); rows = Math.ceil(H / sz); cells = [];
      var o = document.createElement("canvas"); o.width = cols; o.height = rows; var x = o.getContext("2d"), data = null, T = tint();
      if (ok) { try { var s = Math.max(cols / im.width, rows / im.height), w = im.width * s, hh = im.height * s; x.drawImage(im, (cols - w) / 2, (rows - hh) * 0.3, w, hh); data = x.getImageData(0, 0, cols, rows).data; } catch (e) { data = null; } }
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
        var L, R = 0, G = 0, B = 0;
        if (data) { var i = (r * cols + q) * 4; R = data[i]; G = data[i + 1]; B = data[i + 2]; L = (0.3 * R + 0.59 * G + 0.11 * B) / 255; }
        else { var dx = (q / cols - 0.5) * 1.5, dy = (r / rows - 0.42) * 1.9, d = Math.sqrt(dx * dx + dy * dy); L = Math.max(0, 0.95 - d * 1.5) * (0.82 + 0.18 * Math.sin(q * 0.7) * Math.cos(r * 0.5)); R = T[0]; G = T[1]; B = T[2]; }
        cells.push({ L: L, c: data ? [R * 0.75 + T[0] * 0.25, G * 0.75 + T[1] * 0.25, B * 0.75 + T[2] * 0.25] : [R, G, B], d: Math.random() * 900 + (r / rows) * 500 });
      }
    }
    function draw(now) {
      g.clearRect(0, 0, W, H); var el = now - t0, gap = sz > 10 ? 2 : 1.5;
      for (var i = 0; i < cells.length; i++) {
        var ce = cells[i], k = h.motion ? Math.max(0, Math.min(1, (el - ce.d) / 500)) : 1; if (k <= 0 || ce.L < 0.06) continue;
        var q = i % cols, r = (i / cols) | 0, near = Math.max(0, 1 - Math.hypot(q * sz - mx, r * sz - my) / 150), a = Math.min(1, ce.L * 1.15 + near * 0.5) * k, s = (sz - gap) * (0.45 + 0.55 * Math.min(1, ce.L * 1.4 + near));
        g.fillStyle = "rgba(" + (ce.c[0] | 0) + "," + (ce.c[1] | 0) + "," + (ce.c[2] | 0) + "," + a.toFixed(3) + ")"; g.fillRect(q * sz + (sz - s) / 2, r * sz + (sz - s) / 2 + (1 - k) * 10, s, s);
      }
    }
    function loop(now) { draw(now); if (now - t0 < 1700 || mx > -1) raf = requestAnimationFrame(loop); else raf = 0; }
    function go() { sample(); t0 = performance.now(); cancelAnimationFrame(raf); if (h.motion) raf = requestAnimationFrame(loop); else draw(t0 + 9999); }
    im.crossOrigin = "anonymous"; im.onload = function () { ok = true; go(); }; im.onerror = function () { ok = false; go(); };
    go(); var src = hero.getAttribute("data-img"); if (src) im.src = src;
    function move(e) { var b = hero.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; if (!raf && h.motion) raf = requestAnimationFrame(loop); }
    function out() { mx = -9; my = -9; if (!raf) draw(performance.now()); }
    hero.addEventListener("pointermove", move, { passive: true, signal: h.signal }); hero.addEventListener("pointerleave", out, { signal: h.signal });
    var tm = 0, ro = "ResizeObserver" in window ? new ResizeObserver(function () { clearTimeout(tm); tm = setTimeout(function () { sample(); draw(performance.now() + 9999); }, 150); }) : null; if (ro) ro.observe(hero);
    return function () { cancelAnimationFrame(raf); clearTimeout(tm); if (ro) ro.disconnect(); };
  });

  /* ---------- 11. Desk: your site as a little desktop ---------- */
  // Pictures pegged on a line, and a folder or note for each section: open one and it goes to that section.
  kxKit("desk", "Desk: your work pegged on a line, and a folder for each section to open", [
    ".k-kx-desk{--px:\"Silkscreen\",ui-monospace,Menlo,monospace}",
    ".kxd-hero{position:relative;min-height:100svh;overflow:hidden;color:#fbeedd;background:#170806 radial-gradient(70% 60% at 50% 0,color-mix(in srgb,var(--c1) 55%,#3a0f0a),#170806 70%);padding:0 var(--pad) clamp(30px,5vw,60px);display:flex;flex-direction:column;align-items:center}",
    ".kxd-line{position:relative;display:flex;justify-content:space-between;gap:clamp(8px,2vw,26px);width:100%;max-width:1180px;padding-top:26px;margin-bottom:clamp(26px,5vw,60px)}",
    ".kxd-line::before{content:\"\";position:absolute;left:-4%;right:-4%;top:30px;height:1.5px;background:rgba(251,238,221,.35);border-radius:50%;transform:rotate(-.4deg)}",
    ".kxd-pic{position:relative;flex:1;max-width:150px;background:#f6efe4;padding:6px 6px 22px;box-shadow:0 14px 26px -12px rgba(0,0,0,.7);transform:rotate(var(--t,0deg));transform-origin:50% 0;transition:transform .35s cubic-bezier(.2,.8,.2,1)}",
    ".kxd-pic::before{content:\"\";position:absolute;left:50%;top:-14px;width:9px;height:26px;margin-left:-4.5px;background:#c79a5b;border-radius:2px;box-shadow:inset -2px 0 0 rgba(0,0,0,.18)}",
    ".kxd-pic>*{display:block;width:100%;aspect-ratio:1;object-fit:cover;background:linear-gradient(135deg,var(--c1),var(--c2))}.kxd-pic:nth-child(2n)>*{background:linear-gradient(200deg,var(--c2),var(--c3))}.kxd-pic:nth-child(3n)>*{background:linear-gradient(40deg,var(--c3),var(--c1))}.kxd-pic:hover{transform:rotate(0) translateY(6px) scale(1.06);z-index:2}",
    ".kxd-me{display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;margin-bottom:clamp(26px,4vw,48px)}",
    ".kxd-av{width:92px;height:92px;border-radius:24px;background:#f6efe4;color:#170806;display:grid;place-items:center;font-family:var(--fd);font-size:40px;box-shadow:0 18px 30px -14px rgba(0,0,0,.8);overflow:hidden}.kxd-av img{width:100%;height:100%;object-fit:cover}",
    ".kxd-me h1{font-family:var(--px);font-weight:400;font-size:clamp(24px,3.4vw,40px);letter-spacing:.04em;margin:6px 0 0}.kxd-me p{font-family:ui-monospace,Menlo,monospace;font-size:15px;color:rgba(251,238,221,.72);margin:0;max-width:44ch;line-height:1.6}",
    ".kxd-icons{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:clamp(18px,3vw,36px) clamp(12px,3vw,40px);width:100%;max-width:760px;justify-items:center}",
    ".kxd-ic{display:flex;flex-direction:column;align-items:center;gap:12px;color:inherit;text-decoration:none;font-family:var(--px);font-size:15px;letter-spacing:.03em;background:none;border:0;cursor:pointer;padding:6px;border-radius:12px}",
    ".kxd-ic svg{width:92px;height:76px;filter:drop-shadow(0 12px 12px rgba(0,0,0,.45));transition:transform .25s cubic-bezier(.2,.8,.2,1)}.kxd-ic:hover svg,.kxd-ic:focus-visible svg{transform:translateY(-6px) scale(1.05)}.kxd-ic:hover,.kxd-ic:focus-visible{background:rgba(251,238,221,.08)}",
    ".kxd-dust{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(rgba(251,238,221,.5) 1px,transparent 1.4px);background-size:140px 120px;opacity:.25;animation:kxdDust 40s linear infinite}",
    "@keyframes kxdDust{to{background-position:140px 240px}}",
    ".k-kx-desk .kx-eb{font-family:var(--px);font-size:13px;letter-spacing:.05em}.k-kx-desk .kx-skl li{border-radius:14px}.k-kx-desk .kx-skl{gap:14px;background:none;border:0}.k-kx-desk .kx-skl li{border:1px solid var(--line)}",
    "@media(max-width:620px){.kxd-pic:nth-child(n+5){display:none}}@media(prefers-reduced-motion:reduce){.kxd-dust{animation:none}}",
  ], function (c, h) {
    var H = c.hero, X = kxOpt(c), mine = (X.pics || []).filter(function (p) { return p && p.image; }).slice(0, 8), tilts = [-3, 2, -1.5, 2.5, -2, 1.5];
    // The line's pictures: the layout's own, otherwise the work's (the theme's own stand in while there are none); none when switched off.
    var P = X.noLine ? [] : mine.length ? mine : c.projects.items.slice(0, 6);
    if (!X.noLine && !mine.length && P.length < 4) P = P.concat([{}, {}, {}, {}, {}, {}]).slice(0, 6);
    var folder = '<svg viewBox="0 0 92 76" aria-hidden="true"><path d="M6 14a6 6 0 0 1 6-6h20l8 9h40a6 6 0 0 1 6 6v6H6z" fill="#c98f45"/><rect x="6" y="22" width="80" height="48" rx="7" fill="#eab564"/><rect x="14" y="62" width="64" height="2.5" rx="1.2" fill="#c98f45" opacity=".7"/></svg>';
    var note = '<svg viewBox="0 0 92 76" aria-hidden="true"><path d="M24 4h34l14 14v50a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#f6efe4"/><path d="M58 4v10a4 4 0 0 0 4 4h10z" fill="#d9cfbf"/><rect x="28" y="18" width="14" height="5" rx="2" fill="#e2553d"/><g fill="#b5ab9b"><rect x="28" y="32" width="36" height="2.5" rx="1"/><rect x="28" y="40" width="36" height="2.5" rx="1"/><rect x="28" y="48" width="24" height="2.5" rx="1"/><rect x="28" y="56" width="32" height="2.5" rx="1"/></g></svg>';
    var app = '<svg viewBox="0 0 92 76" aria-hidden="true"><rect x="12" y="4" width="68" height="68" rx="16" fill="#d8452f"/><rect x="18" y="10" width="56" height="56" rx="11" fill="none" stroke="#f6c9bd" stroke-width="2.5"/><circle cx="46" cy="34" r="9" fill="none" stroke="#fff" stroke-width="3.5"/><rect x="41" y="46" width="10" height="3.5" rx="1.5" fill="#fff"/><rect x="42.5" y="52" width="7" height="3" rx="1.5" fill="#fff"/></svg>';
    var secs = kxSecs(c), icons = secs.map(function (s) { return '<a class="kxd-ic" href="#' + s.id + '">' + (s.id === "about" ? note : s.id === "contact" ? app : folder) + "<span>" + h.esc(String(s.navLabel || s.id).toLowerCase()) + (s.id === "about" ? ".txt" : "") + "</span></a>"; }).join("");
    var first = (name(c) || "?").charAt(0).toUpperCase();
    return '<main id="top"><section class="kxd-hero"><div class="kxd-dust" aria-hidden="true"></div>' + (P.length ? '<div class="kxd-line" aria-hidden="true">' + P.map(function (p, i) { return '<div class="kxd-pic" style="--t:' + tilts[i % 6] + 'deg">' + h.itemImg(p, i + 1, p.caption || "", 300) + "</div>"; }).join("") + "</div>" : '<div style="height:90px"></div>') +
      '<div class="kxd-me"><div class="kxd-av">' + (h.heroPic ? '<img src="' + h.esc(h.heroPic) + '" alt="">' : h.esc(first)) + "</div><h1>" + h.esc(name(c)) + "</h1><p>" + h.esc(X.sub || kxPlain(H.eyebrow) || kxPlain(H.role)) + '</p></div><nav class="kxd-icons" aria-label="Sections">' + icons + "</nav></section>" + kxBody(c, h, { proj: "grid" }) + "</main>";
  }, function (root, c, h) {
    // The pixel face for the labels (one small font; the page still reads without it).
    if (!document.getElementById("kxd-font")) { var l = document.createElement("link"); l.id = "kxd-font"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Silkscreen&display=swap"; document.head.appendChild(l); }
  });

  /* ================================================================================================================
     50 page layouts for the classic portfolio page, each with its own structure and behaviour (researched from
     award-winning and archived sites: sideways-scrolling stories, stacking cards, split screens, index lists that
     reveal, tabs, accordions, full-screen slides, zoom tunnels, bento boards, timelines, desks, windows, newspapers…).
     A layout sets data-pl (its own look) and data-pl-beh (its behaviour) on <html>, plus the hero, menu, background,
     colour and heading treatments below; behaviours that move sections around run in plMount, after each render.
     On phones every behaviour falls back to a plain, readable column. Nothing moves for reduced motion.
     ================================================================================================================ */
  var PL = {}, PL_LIST = [];
  var PL_MOTION = ["rise", "blur", "mask", "zoom", "slide", "flip", "skew", "drift"];
  var PL_TEXT = ["lines", "words", "letters", "wipe", "flip", "wave", "scramble", "none"];
  var PL_HOVER = ["lift", "tilt", "shine", "spot", "zoom", "offset", "magnetic"];
  var PL_ABOUT = ["bento", "stack", "columns"], PL_SKILLS = ["cube", "grid", "rows"], PL_WORK = ["stack", "timeline", "grid"];
  var PL_LIVE = ["aurora", "silk", "bubbles", "stars", "flow", "liquid", "terrain", "fireflies", "ripple", "petals", "hex", "orbit"];
  var PL_CLIP = ["v-abstract", "v-ink", "v-light", "v-sky", "v-ocean", "v-city", "v-nature", "v-rain"];
  /** id, name, description, behaviour, [hero, nav, bg, colour, type], extra CSS (with & for this layout's selector). */
  function def(id, name, say, beh, a, css) {
    var i = PL_LIST.length, attrs = { hero: a[0], nav: a[1], bg: a[2], color: a[3], type: a[4] };
    var v = { motionStyle: PL_MOTION[i % 8], textfx: PL_TEXT[(i * 3) % 8], hoverfx: PL_HOVER[(i * 5) % 7], scrollfx: beh === "slides" || beh === "dots" ? "none" : ["progress", "none", "ring", "progress", "none"][i % 5], about: PL_ABOUT[i % 3], skills: PL_SKILLS[(i + 1) % 3], work: PL_WORK[(i + 2) % 3] };
    if (a[0] === "live" || a[2] === "live") { v.animBg = PL_LIVE[i % PL_LIVE.length]; v.animBgWhere = a[0] === "live" ? "" : "page"; v.animBgPicked = 2; }
    PL["pl-" + id] = { name: name, beh: beh, attrs: attrs, css: (css || "").split("&").join('html[data-pl="pl-' + id + '"]'), values: v, live: v.animBg || "", clip: PL_CLIP[i % PL_CLIP.length] };
    PL_LIST.push(["pl-" + id, name + " — " + say]);
  }
  // Sideways stories
  def("panorama", "Panorama", "sections scroll sideways as you scroll down", "hz", ["left", "pill", "glow", "classic", "big"], "& .pl-hz-track>section.sec{border-right:1px solid var(--line)}");
  def("filmreel", "Film reel", "sideways film strip with sprocket edges", "hz", ["giant", "bar", "grain", "dark", "caps"], "& .pl-hz-track{background:var(--deep);color:var(--on-deep,#fff)}& .pl-hz-track>section.sec{border-inline:14px solid transparent;border-image:repeating-linear-gradient(0deg,var(--deep) 0 14px,color-mix(in srgb,var(--on-deep,#fff) 35%,transparent) 14px 28px) 14}& .pl-hz-track :is(.m,.lede,h2,h3,p){color:inherit}");
  def("gallerywalk", "Gallery walk", "a sideways walk past framed sections", "hz", ["frame", "clear", "plain", "classic", "normal"], "& .pl-hz-track>section.sec>.wrap{background:var(--surface);border:10px solid var(--text);box-shadow:0 30px 60px -30px rgba(0,0,0,.4);padding:clamp(20px,3vw,44px)}");
  def("swipe", "Swipe deck", "sections are cards you swipe through sideways", "strip", ["center", "dock", "wash", "tint", "normal"], "& .pl-strip>section.sec{border-radius:32px;background:var(--surface);box-shadow:0 24px 50px -30px rgba(0,0,0,.35)}");
  def("contact-sheet", "Contact sheet", "a photographer's strip of numbered frames", "strip", ["poster", "bar", "plain", "ink", "caps"], "& .pl-strip>section.sec{border:2px solid var(--text);border-radius:0;background:var(--bg)}& .pl-strip>section.sec::before{content:counter(plsec,decimal-leading-zero) ' ▸';counter-increment:plsec;display:block;font:700 12px/1 ui-monospace,monospace;letter-spacing:.2em;padding:14px 18px;border-bottom:2px solid var(--text)}& .pl-strip{counter-reset:plsec}");
  // Stacks and sheets
  def("stack", "Card stack", "each section stacks over the last like cards", "stack", ["left", "pill", "plain", "tint", "normal"], "& main>section.sec{border-radius:36px 36px 0 0;box-shadow:0 -20px 40px -30px rgba(0,0,0,.35)}");
  def("curtain", "Curtain", "full-height sections slide up like curtains", "curtain", ["giant", "clear", "grain", "dark", "caps"], "");
  def("deck", "Shuffled deck", "stacked cards, each a little turned", "stack", ["poster", "dock", "glow", "classic", "big"], "& main>section.sec:nth-of-type(odd){rotate:-.6deg}& main>section.sec:nth-of-type(even){rotate:.6deg}& main>section.sec{border-radius:28px;margin-inline:clamp(8px,2vw,24px)}");
  def("folders", "File folders", "sections are folders with tabs, stacking as you scroll", "stack", ["frame", "bar", "plain", "duo", "normal"], "& main>section.sec{border-radius:0 22px 0 0;margin-top:44px;overflow:visible}& main>section.sec::before{content:attr(id);position:absolute;top:-38px;left:clamp(16px,4vw,48px);padding:10px 22px 8px;border-radius:14px 14px 0 0;background:inherit;font:700 12px/1 var(--fb);letter-spacing:.16em;text-transform:uppercase}");
  // Split screens
  def("split", "Split screen", "your name stays fixed on one half; the rest scrolls beside it", "split", ["panel", "clear", "plain", "classic", "big"], "");
  def("split-photo", "Split portrait", "a fixed half in your accent colour, sections scrolling on the other", "split", ["poster", "clear", "grain", "classic", "caps"], "@media(min-width:1000px){& .hero{background:var(--c1);color:var(--on-c1,#fff)}}");
  def("ledger", "Ledger", "a fixed index column with ruled sections beside it", "split", ["left", "bar", "grid", "ink", "normal"], "& main>section.sec{border-bottom:1px solid var(--text)}");
  // Lists that reveal
  def("index", "Index", "an index of numbered rows; each reveals its element as you pass it", "index", ["giant", "clear", "plain", "classic", "caps"], "");
  def("archive", "Archive", "a catalogue index with years and codes, like an archive drawer", "index", ["left", "bar", "grid", "ink", "normal"], "& .pl-index li{font-family:ui-monospace,monospace;text-transform:uppercase;letter-spacing:.06em}");
  def("credits", "Credits", "rolling film credits, then the sections", "index", ["center", "clear", "grain", "dark", "caps"], "& .pl-index{text-align:center}& .pl-index ol{max-width:760px;margin-inline:auto}");
  // One at a time
  def("tabs", "Tabs", "one section at a time, picked from tabs", "tabs", ["left", "pill", "glow", "classic", "normal"], "");
  def("browser", "Browser", "sections open as tabs in a browser window", "tabs", ["frame", "bar", "grid", "classic", "normal"], "& .pl-tabbed{border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 30px 70px -40px rgba(0,0,0,.5)}& .pl-tabs{background:var(--surface);padding:10px 10px 0;border-bottom:1px solid var(--line)}& .pl-tabs button{border-radius:12px 12px 0 0}");
  def("binder", "Binder", "a ring binder with coloured divider tabs", "tabs", ["poster", "clear", "plain", "tint", "caps"], "& .pl-tabs button:nth-child(3n+1){background:color-mix(in srgb,var(--c1) 22%,var(--surface))}& .pl-tabs button:nth-child(3n+2){background:color-mix(in srgb,var(--c2) 22%,var(--surface))}& .pl-tabs button:nth-child(3n){background:color-mix(in srgb,var(--c3) 22%,var(--surface))}");
  def("accordion", "Accordion", "sections fold open one at a time", "accordion", ["giant", "clear", "plain", "classic", "big"], "");
  def("drawers", "Drawers", "sections pull out like drawers in a cabinet", "accordion", ["frame", "bar", "grain", "ink", "caps"], "& main>section.pl-acc{border:2px solid var(--text);border-radius:10px;margin:10px clamp(10px,3vw,40px)}& main>section.pl-acc>.wrap>.head::after{content:'';width:46px;height:8px;border-radius:8px;background:var(--text);margin-left:auto}");
  def("slides", "Slides", "full-screen slides with arrow keys and dots", "slides", ["center", "dock", "glow", "classic", "big"], "");
  def("keynote", "Keynote", "a talk deck: one bold idea per screen", "slides", ["poster", "clear", "plain", "dark", "caps"], "& main>section.sec:nth-of-type(odd){background:var(--deep);color:var(--on-deep,#fff)}& main>section.sec:nth-of-type(odd) :is(.m,.lede,h2,h3,p){color:inherit}");
  def("dots", "Dot navigation", "a dot rail that tracks where you are", "dots", ["left", "clear", "wash", "classic", "normal"], "");
  // Depth
  def("tunnel", "Tunnel", "sections zoom up from the depths as you scroll", "tunnel", ["live", "clear", "plain", "dark", "caps"], "");
  def("aperture", "Aperture", "each section opens through a growing circle", "circle", ["media", "dock", "plain", "classic", "big"], "");
  def("parallax", "Parallax layers", "headings drift slower than the content", "parallax", ["giant", "pill", "glow", "duo", "big"], "");
  def("scrolly", "Scrollytelling", "paragraphs light up word by word as you read", "scrolly", ["center", "clear", "grain", "classic", "normal"], "");
  def("spotlight", "Spotlight", "the section in view is lit; the rest dims", "spot", ["panel", "clear", "plain", "dark", "normal"], "");
  // Boards and grids
  def("bento", "Bento board", "every section is a tile on one board", "bento", ["frame", "pill", "glow", "classic", "normal"], "");
  def("dashboard", "Dashboard", "a control-room grid of panels", "bento", ["left", "side", "grid", "dark", "caps"], "& main>.pl-board>section.sec{background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid color-mix(in srgb,var(--c1) 40%,var(--line))}");
  def("magazine", "Magazine", "a magazine spread with columns of different widths", "magazine", ["giant", "bar", "plain", "ink", "big"], "");
  def("newspaper", "Newspaper", "a front page: masthead, rules and columns", "news", ["center", "bar", "grain", "ink", "caps"], "");
  def("masonry", "Masonry", "sections packed like stonework", "masonry", ["left", "pill", "wash", "tint", "normal"], "");
  def("swiss", "Swiss grid", "a strict twelve-column grid with big numbers", "numbers", ["left", "bar", "grid", "classic", "big"], "");
  // Lines and journeys
  def("timeline", "Timeline", "sections hang off a centre line, left and right", "timeline", ["center", "pill", "plain", "classic", "normal"], "");
  def("metro", "Metro map", "a coloured route line with stops for each section", "timeline", ["poster", "dock", "plain", "duo", "caps"], "& .pl-line{background:linear-gradient(var(--c1),var(--c2),var(--c3))!important;width:8px!important}& main>section.sec::before{width:26px!important;height:26px!important;border-width:6px!important}");
  def("chapters", "Chapters", "numbered chapters with giant numerals", "numbers", ["giant", "clear", "grain", "classic", "caps"], "& main>section.sec::after{opacity:.12!important}");
  def("marquee", "Marquee", "giant scrolling titles announce each section", "marquee", ["giant", "bar", "plain", "neon", "caps"], "");
  def("diagonal", "Diagonal", "sections cut on a slant, alternating colours", "diagonal", ["poster", "clear", "plain", "tint", "big"], "");
  // Objects and places
  def("desk", "Desk", "sections scattered like papers on a desk, straightening as you reach them", "desk", ["frame", "dock", "grain", "classic", "normal"], "");
  def("zine", "Zine", "cut-and-paste pages with tape and stickers", "zine", ["poster", "clear", "grain", "neon", "caps"], "");
  def("windows", "Windows", "sections open as windows on a desktop", "windows", ["center", "dock", "grid", "classic", "normal"], "");
  def("museum", "Museum", "quiet rooms with wall labels and wide margins", "museum", ["frame", "clear", "plain", "classic", "normal"], "");
  def("postcards", "Postcards", "sections are postcards with stamps", "postcards", ["left", "pill", "wash", "tint", "normal"], "");
  def("receipts", "Receipt roll", "a long till receipt, perforated between sections", "receipt", ["center", "bar", "plain", "ink", "caps"], "");
  // Menus that change the page
  def("overlay", "Overlay menu", "a single button opens a full-screen menu of giant links", "overlay", ["giant", "clear", "glow", "classic", "big"], "");
  def("orbit", "Orbit menu", "a round menu that orbits your name", "orbit", ["center", "clear", "live", "dark", "normal"], "");
  def("video-reel", "Video reel", "a full-screen video hero, then a sideways reel", "hz", ["media", "clear", "plain", "dark", "caps"], "");
  def("book", "Open book", "each section is an open book spread with a centre fold", "book", ["frame", "clear", "grain", "classic", "normal"], "");
  def("live-wall", "Live wall", "a moving background behind glass tiles", "bento", ["live", "pill", "plain", "classic", "normal"], "& main>.pl-board>section.sec{background:color-mix(in srgb,var(--surface) 55%,transparent);backdrop-filter:blur(14px)}");

  function plOf(id) { return PL[id] || null; }
  /** Puts a page layout's attributes on <html> (or takes them off for any other layout). */
  function plApply(el, theme) {
    var p = PL[theme && theme.kit], d = el.dataset, k;
    for (k in { hero: 1, nav: 1, bg: 1, color: 1, type: 1 }) { var nk = "pl" + k[0].toUpperCase() + k.slice(1); if (p) d[nk] = p.attrs[k]; else delete d[nk]; }
    if (p) { d.pl = theme.kit; d.plBeh = p.beh; } else { delete d.pl; delete d.plBeh; delete d.plFlow; }
    var st = typeof document !== "undefined" && document.getElementById("pl-own");
    if (typeof document !== "undefined") { if (!st) { st = document.createElement("style"); st.id = "pl-own"; (document.head || document.documentElement).appendChild(st); } st.textContent = p ? p.css : ""; }
    return p;
  }

  /* ---------------- behaviours (after each render) ---------------- */
  var plOff = [];
  function plClean() { while (plOff.length) { try { plOff.pop()(); } catch (e) {} } }
  function plOn(t, ev, f, o) { t.addEventListener(ev, f, o); plOff.push(function () { t.removeEventListener(ev, f, o); }); }
  function titleOf(s) { var h = s.querySelector(".s-h2,h2"); return (h ? h.textContent : s.id || "").replace(/\s+/g, " ").trim(); }
  function wide(n) { return typeof innerWidth === "number" && innerWidth >= (n || 900); }
  var still = function () { return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches; };
  function jumpTo(id, f) { plOn(document, "click", function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; var t = (a.getAttribute("href") || "").slice(1); if (!t) return; var r = f(t); if (r) { e.preventDefault(); } }); }
  var BEH = {
    hz: function (main, secs) {
      if (!wide(900) || secs.length < 2) return;
      var box = document.createElement("div"), track = document.createElement("div"); box.className = "pl-hz"; track.className = "pl-hz-track";
      secs[0].parentNode.insertBefore(box, secs[0]); box.appendChild(track); secs.forEach(function (s) { track.appendChild(s); });
      var size = function () { box.style.height = (track.scrollWidth - innerWidth + innerHeight) + "px"; };
      var move = function () { var max = track.scrollWidth - innerWidth, p = Math.min(1, Math.max(0, (scrollY - box.offsetTop) / Math.max(1, box.offsetHeight - innerHeight))); track.style.transform = "translate3d(" + (-p * max) + "px,0,0)"; };
      size(); move(); plOn(window, "scroll", move, { passive: true }); plOn(window, "resize", function () { size(); move(); });
      jumpTo("", function (id) { var s = track.querySelector("#" + CSS.escape(id)); if (!s) return false; var max = track.scrollWidth - innerWidth; scrollTo({ top: box.offsetTop + (s.offsetLeft / Math.max(1, max)) * (box.offsetHeight - innerHeight), behavior: still() ? "auto" : "smooth" }); return true; });
    },
    strip: function (main, secs) {
      if (secs.length < 2) return;
      var box = document.createElement("div"); box.className = "pl-strip"; box.tabIndex = 0; box.setAttribute("aria-label", "Sections: scroll sideways");
      secs[0].parentNode.insertBefore(box, secs[0]); secs.forEach(function (s) { box.appendChild(s); });
    },
    split: function () {},
    stack: function () {}, book: function () {}, curtain: function () {}, tunnel: function () {}, circle: function () {}, parallax: function () {}, numbers: function () {}, diagonal: function () {}, magazine: function () {}, masonry: function () {}, museum: function () {}, postcards: function () {}, receipt: function () {}, zine: function () {}, desk: function () {},
    index: function (main, secs) {
      var nav = document.createElement("nav"); nav.className = "pl-index wrap"; nav.setAttribute("aria-label", "Sections");
      nav.innerHTML = "<ol>" + secs.map(function (s, i) { var mo = s.querySelector("svg.mo-anim,.mo-media,svg"); return '<li><a href="#' + s.id + '"><span class="n">' + String(i + 1).padStart(2, "0") + '</span><span class="t">' + titleOf(s).replace(/</g, "&lt;") + '</span><span class="pv" aria-hidden="true">' + (mo ? mo.outerHTML : "") + "</span></a></li>"; }).join("") + "</ol>";
      secs[0].parentNode.insertBefore(nav, secs[0]);
    },
    tabs: function (main, secs) {
      if (secs.length < 2) return;
      var box = document.createElement("div"); box.className = "pl-tabbed wrap";
      var bar = document.createElement("div"); bar.className = "pl-tabs"; bar.setAttribute("role", "tablist");
      secs[0].parentNode.insertBefore(box, secs[0]); box.appendChild(bar);
      var pick = function (i) { secs.forEach(function (s, j) { s.hidden = j !== i; bar.children[j].setAttribute("aria-selected", j === i); }); };
      secs.forEach(function (s, i) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = titleOf(s); b.onclick = function () { pick(i); }; bar.appendChild(b); box.appendChild(s); });
      pick(0);
      jumpTo("", function (id) { var i = secs.findIndex(function (s) { return s.id === id; }); if (i < 0) return false; pick(i); box.scrollIntoView({ behavior: still() ? "auto" : "smooth" }); return true; });
    },
    accordion: function (main, secs) {
      var open = function (i) { secs.forEach(function (s, j) { s.classList.toggle("open", j === i); var h = s.querySelector(".head"); if (h) h.setAttribute("aria-expanded", j === i); }); };
      secs.forEach(function (s, i) { s.classList.add("pl-acc"); var h = s.querySelector(".head"); if (h) { h.setAttribute("role", "button"); h.tabIndex = 0; h.onclick = function () { open(s.classList.contains("open") ? -1 : i); }; h.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); h.click(); } }; } });
      open(0);
      jumpTo("", function (id) { var i = secs.findIndex(function (s) { return s.id === id; }); if (i < 0) return false; open(i); secs[i].scrollIntoView({ behavior: still() ? "auto" : "smooth" }); return true; });
    },
    slides: function (main, secs) { BEH.dots(main, secs); plOn(document, "keydown", function (e) { if (e.target.closest && e.target.closest("input,textarea,select,[contenteditable]")) return; var k = e.key, dir = k === "ArrowDown" || k === "PageDown" ? 1 : k === "ArrowUp" || k === "PageUp" ? -1 : 0; if (!dir) return; var all = [main.querySelector(".hero")].concat(secs).filter(Boolean), y = scrollY + 10, i = 0; all.forEach(function (s, j) { if (s.offsetTop <= y) i = j; }); var t = all[Math.max(0, Math.min(all.length - 1, i + dir))]; if (t) { e.preventDefault(); t.scrollIntoView({ behavior: still() ? "auto" : "smooth" }); } }); },
    dots: function (main, secs) {
      var nav = document.createElement("nav"); nav.className = "pl-dots"; nav.setAttribute("aria-label", "Sections");
      nav.innerHTML = secs.map(function (s) { return '<a href="#' + s.id + '" title="' + titleOf(s).replace(/"/g, "&quot;") + '"><span>' + titleOf(s).replace(/</g, "&lt;") + "</span></a>"; }).join("");
      document.body.appendChild(nav); plOff.push(function () { nav.remove(); });
      if (typeof IntersectionObserver === "function") { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var a = nav.querySelector('a[href="#' + e.target.id + '"]'); nav.querySelectorAll("a").forEach(function (x) { x.classList.toggle("on", x === a); }); } }); }, { rootMargin: "-45% 0px -45% 0px" }); secs.forEach(function (s) { io.observe(s); }); plOff.push(function () { io.disconnect(); }); }
    },
    spot: function (main, secs) { if (typeof IntersectionObserver !== "function") return; var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("pl-lit", e.isIntersecting); }); }, { rootMargin: "-35% 0px -35% 0px" }); secs.forEach(function (s) { io.observe(s); }); plOff.push(function () { io.disconnect(); }); },
    scrolly: function (main, secs) {
      secs.forEach(function (s) { s.querySelectorAll(".lede, .body p, .story p").forEach(function (p) { if (p.dataset.plw || p.querySelector("a,b,em,strong,span")) return; p.dataset.plw = "1"; p.innerHTML = p.textContent.split(/(\s+)/).map(function (w) { return /\S/.test(w) ? '<span class="pl-w">' + w.replace(/</g, "&lt;") + "</span>" : w; }).join(""); }); });
    },
    bento: function (main, secs) { var b = document.createElement("div"); b.className = "pl-board"; secs[0].parentNode.insertBefore(b, secs[0]); secs.forEach(function (s, i) { s.style.setProperty("--pli", i); b.appendChild(s); }); },
    news: function (main, secs) { var m = document.createElement("div"); m.className = "pl-mast wrap"; var d = new Date(); m.innerHTML = '<span>' + d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + "</span><span>Edition No. " + (d.getMonth() + 1) + "</span><span>" + secs.length + " sections</span>"; secs[0].parentNode.insertBefore(m, secs[0]); },
    timeline: function (main, secs) { var l = document.createElement("div"); l.className = "pl-line"; l.setAttribute("aria-hidden", "true"); secs[0].parentNode.insertBefore(l, secs[0]); var sync = function () { var a = secs[0], z = secs[secs.length - 1]; l.style.top = a.offsetTop + "px"; l.style.height = (z.offsetTop + z.offsetHeight - a.offsetTop) + "px"; }; sync(); plOn(window, "resize", sync); setTimeout(sync, 800); },
    marquee: function (main, secs) { secs.forEach(function (s) { var t = titleOf(s).replace(/</g, "&lt;"); if (!t) return; var m = document.createElement("div"); m.className = "pl-mq"; m.setAttribute("aria-hidden", "true"); m.innerHTML = "<div>" + Array(6).join("<span>" + t + "</span><i>✺</i>") + "</div>"; s.parentNode.insertBefore(m, s); }); },
    windows: function (main, secs) { secs.forEach(function (s) { var bar = document.createElement("div"); bar.className = "pl-winbar"; bar.setAttribute("aria-hidden", "true"); bar.innerHTML = "<i></i><i></i><i></i><span>" + titleOf(s).replace(/</g, "&lt;") + "</span>"; s.insertBefore(bar, s.firstChild); }); },
    overlay: function () {
      var nav = document.querySelector("header.nav .nav-in"); if (!nav) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "pl-menubtn"; b.setAttribute("aria-expanded", "false"); b.textContent = "Menu";
      var ov = document.createElement("div"); ov.className = "pl-ov"; ov.hidden = true;
      var links = [].slice.call(nav.querySelectorAll("ul a, .pill-btn")).map(function (a) { return '<a href="' + a.getAttribute("href") + '">' + a.textContent.replace(/</g, "&lt;") + "</a>"; }).join("");
      ov.innerHTML = '<button type="button" class="pl-ovx" aria-label="Close menu">✕</button><nav aria-label="Menu">' + links + "</nav>";
      nav.appendChild(b); document.body.appendChild(ov); plOff.push(function () { ov.remove(); });
      var set = function (o) { ov.hidden = !o; b.setAttribute("aria-expanded", o); document.documentElement.classList.toggle("pl-ov-on", o); };
      b.onclick = function () { set(true); }; ov.onclick = function (e) { if (e.target.closest("a,.pl-ovx")) set(false); };
      plOn(document, "keydown", function (e) { if (e.key === "Escape") set(false); });
    },
    orbit: function () {
      var nav = document.querySelector("header.nav ul"), hero = document.querySelector(".hero .wrap"); if (!nav || !hero) return;
      var o = document.createElement("nav"); o.className = "pl-orbit"; o.setAttribute("aria-label", "Sections");
      var as = [].slice.call(nav.querySelectorAll("a")); o.innerHTML = as.map(function (a, i) { return '<a href="' + a.getAttribute("href") + '" style="--a:' + Math.round(i * 360 / Math.max(1, as.length)) + 'deg">' + a.textContent.replace(/</g, "&lt;") + "</a>"; }).join("");
      hero.appendChild(o);
    },
  };
  function plMount(root, theme) {
    plClean();
    var p = PL[theme && theme.kit]; if (!p || !root) return;
    var m = theme.plMedia && theme.plMedia.kit === theme.kit ? theme.plMedia : null;
    if (p.attrs.hero === "media" || p.attrs.bg === "video") {
      var save = typeof navigator !== "undefined" && navigator.connection && navigator.connection.saveData;
      var el = (m && m.url && !save && !still()) ? '<video src="' + m.url.replace(/"/g, "&quot;") + '"' + (m.poster ? ' poster="' + m.poster.replace(/"/g, "&quot;") + '"' : "") + ' autoplay muted loop playsinline preload="metadata"></video>' : m && m.poster ? '<img src="' + m.poster.replace(/"/g, "&quot;") + '" alt="">' : "";
      var box = document.createElement("div"); box.className = "pl-media" + (el ? "" : " pl-none"); box.setAttribute("aria-hidden", "true"); box.innerHTML = el;
      if (p.attrs.hero === "media") { var h = root.querySelector(".hero"); if (h) h.insertBefore(box, h.firstChild); }
      else { var inner = root.querySelector("#siteInner") || root; box.className += " pl-page"; inner.insertBefore(box, inner.firstChild); }
    }
    var main = root.querySelector("main#top") || root.querySelector("main"); if (!main) return;
    var secs = [].slice.call(main.querySelectorAll(":scope>section.sec")).filter(function (s) { return !s.hidden && s.id; }); if (!secs.length) return;
    try { (BEH[p.beh] || function () {})(main, secs); } catch (e) { /* a layout's behaviour never breaks the page */ }
  }
  function B(b) { return "html[data-kit=classic][data-pl-beh=" + b + "]"; }
  var SDA = "@supports (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){";
  var PL_BEH_CSS = [
    /* sideways story (pinned) */
    ".pl-hz{position:relative}.pl-hz-track{position:sticky;top:0;height:100svh;display:flex;align-items:stretch;will-change:transform;width:max-content}",
    ".pl-hz-track>section.sec{flex:0 0 min(100vw,1180px);width:min(100vw,1180px);height:100svh;overflow:auto;padding-block:clamp(90px,10vh,120px) 40px;scrollbar-width:thin}",
    /* sideways strip (native swipe) */
    ".pl-strip{display:flex;gap:clamp(14px,2vw,28px);overflow-x:auto;scroll-snap-type:x mandatory;padding:clamp(20px,4vw,48px) clamp(14px,4vw,48px) 30px;scrollbar-width:thin}",
    ".pl-strip>section.sec{flex:0 0 min(88vw,860px);scroll-snap-align:center;max-height:min(86svh,900px);overflow:auto;padding-block:clamp(36px,5vw,64px)}",
    /* stacking cards */
    "@media(min-width:760px){" + B("stack") + " main>section.sec{position:sticky;top:calc(70px + var(--pli,0) * 0px);min-height:70svh;background:var(--bg)}" + B("stack") + " main>section.sec:nth-of-type(even){background:var(--surface)}}",
    /* curtain */
    "@media(min-width:760px){" + B("curtain") + " main>section.sec{position:sticky;top:0;min-height:100svh;background:var(--bg);box-shadow:0 -30px 60px -40px rgba(0,0,0,.6)}" + B("curtain") + " main>section.sec:nth-of-type(even){background:var(--surface)}}",
    /* split screen */
    "@media(min-width:1000px){" + B("split") + " .hero{position:fixed;inset:0 auto 0 0;width:42vw;min-height:100svh;padding-inline:clamp(24px,3vw,48px);overflow:hidden;z-index:1}" + B("split") + " .hero-grid{grid-template-columns:1fr!important}" + B("split") + " .hero .stage-wrap{max-width:300px}" +
      B("split") + " main>:not(.hero),"+ B("split") + " .foot{margin-left:42vw}" + B("split") + " main>:not(.hero) .wrap," + B("split") + " .foot .wrap{max-width:calc(58vw - 20px)}" + B("split") + " .belt{display:none}" + B("split") + " .nav{left:42vw}}",
    /* index */
    ".pl-index{padding-block:clamp(40px,6vw,90px)}.pl-index ol{list-style:none;margin:0;padding:0;border-top:1px solid var(--text)}",
    ".pl-index li a{display:grid;grid-template-columns:4ch 1fr auto;align-items:center;gap:18px;padding:clamp(14px,2.4vw,26px) 4px;border-bottom:1px solid var(--text);color:inherit;text-decoration:none;font:600 clamp(22px,4.4vw,64px)/1 var(--fd);letter-spacing:-.02em;transition:padding .35s,color .35s}",
    ".pl-index li a .n{font:600 12px/1 ui-monospace,monospace;letter-spacing:.1em;opacity:.6}.pl-index .pv{width:clamp(40px,6vw,84px);height:clamp(40px,6vw,84px);opacity:0;transform:scale(.6) rotate(-8deg);transition:.4s cubic-bezier(.3,1.4,.5,1)}.pl-index .pv>*{width:100%;height:100%}",
    ".pl-index li a:is(:hover,:focus-visible){padding-left:clamp(12px,3vw,40px);color:var(--c1)}.pl-index li a:is(:hover,:focus-visible) .pv{opacity:1;transform:none}",
    /* tabs */
    ".pl-tabbed{padding-block:clamp(30px,5vw,70px)}.pl-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px}",
    ".pl-tabs button{font:600 14px/1 var(--fb);padding:12px 18px;border:1px solid var(--line);background:var(--surface);color:var(--text);border-radius:999px;cursor:pointer}.pl-tabs button[aria-selected=true]{background:var(--c1);color:var(--on-c1,#fff);border-color:var(--c1)}",
    ".pl-tabbed>section.sec{padding-block:clamp(30px,4vw,60px)}",
    /* accordion */
    "main>section.pl-acc{padding-block:0;border-bottom:1px solid var(--line)}main>section.pl-acc>.wrap>.head{cursor:pointer;padding-block:clamp(22px,3vw,40px);margin:0;align-items:center}",
    "main>section.pl-acc:not(.open)>.wrap>:not(.head){display:none}main>section.pl-acc.open{padding-bottom:clamp(30px,4vw,60px)}main>section.pl-acc>.wrap>.head:focus-visible{outline:2px solid var(--c1);outline-offset:4px}",
    /* slides */
    B("slides") + "{scroll-snap-type:y mandatory}" + B("slides") + " main>:is(.hero,section.sec){scroll-snap-align:start;min-height:100svh;display:flex;flex-direction:column;justify-content:center}",
    ".pl-dots{position:fixed;right:clamp(10px,2vw,24px);top:50%;transform:translateY(-50%);z-index:40;display:flex;flex-direction:column;gap:12px}",
    ".pl-dots a{width:12px;height:12px;border-radius:50%;border:2px solid var(--text);display:block;position:relative;transition:.3s}.pl-dots a.on{background:var(--c1);border-color:var(--c1);transform:scale(1.3)}",
    ".pl-dots a span{position:absolute;right:22px;top:50%;transform:translateY(-50%);white-space:nowrap;font:600 12px/1 var(--fb);background:var(--surface);color:var(--text);padding:6px 10px;border-radius:999px;opacity:0;pointer-events:none;transition:.25s}.pl-dots a:hover span{opacity:1}",
    "@media(max-width:760px){.pl-dots{display:none}}",
    /* depth: scroll-driven (browsers that have it; others show the page plain) */
    SDA + B("tunnel") + " main>section.sec>.wrap{animation:plTunnel linear both;animation-timeline:view();animation-range:entry 0% cover 40%}" +
      B("circle") + " main>section.sec{animation:plCircle linear both;animation-timeline:view();animation-range:entry 0% cover 35%}" +
      B("parallax") + " main>section.sec .head{animation:plPar linear both;animation-timeline:view()}" +
      B("scrolly") + " .pl-w{animation:plWord linear both;animation-timeline:view();animation-range:cover 20% cover 45%}" +
      B("desk") + " main>section.sec>.wrap{animation:plDesk linear both;animation-timeline:view();animation-range:entry 0% cover 40%}" +
      "}}",
    "@keyframes plTunnel{from{transform:scale(.72);opacity:0;filter:blur(8px)}}@keyframes plCircle{from{clip-path:circle(8% at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}@keyframes plPar{from{transform:translateY(90px)}to{transform:translateY(-90px)}}",
    "@keyframes plWord{from{opacity:.18}}@keyframes plDesk{from{transform:rotate(var(--rot,-3deg)) translate(var(--dx,-30px),40px)}}",
    B("desk") + " main>section.sec:nth-of-type(3n+1){--rot:-4deg;--dx:-40px}" + B("desk") + " main>section.sec:nth-of-type(3n+2){--rot:3deg;--dx:30px}" + B("desk") + " main>section.sec:nth-of-type(3n){--rot:-2deg;--dx:10px}",
    B("desk") + " main>section.sec>.wrap{background:var(--surface);border-radius:6px;box-shadow:0 2px 0 var(--line),0 30px 50px -30px rgba(0,0,0,.45);padding:clamp(22px,3vw,48px)}",
    /* spotlight */
    B("spot") + " main>section.sec{transition:opacity .6s,filter .6s}" + B("spot") + " main>section.sec:not(.pl-lit){opacity:.28;filter:saturate(.3)}",
    /* boards */
    ".pl-board{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:clamp(10px,1.4vw,18px);padding:clamp(14px,2.4vw,30px);max-width:1400px;margin:0 auto}",
    ".pl-board>section.sec{grid-column:span 6;padding-block:clamp(22px,3vw,40px);border-radius:28px;background:var(--surface);border:1px solid var(--line);max-height:640px;overflow:auto}",
    ".pl-board>section.sec:nth-child(4n+1){grid-column:span 7}.pl-board>section.sec:nth-child(4n+2){grid-column:span 5}.pl-board>section.sec:nth-child(4n+3){grid-column:span 5}.pl-board>section.sec:nth-child(4n){grid-column:span 7}.pl-board>section.sec:last-child:nth-child(odd){grid-column:1/-1}",
    "@media(max-width:900px){.pl-board{display:block}.pl-board>section.sec{margin-bottom:14px;max-height:none}}",
    /* magazine, masonry, newspaper, swiss numbers */
    "@media(min-width:980px){" + B("magazine") + " main>section.sec:nth-of-type(odd)>.wrap{max-width:1300px;display:grid;grid-template-columns:2fr 1fr;gap:48px}" + B("magazine") + " main>section.sec:nth-of-type(odd)>.wrap>.head{grid-column:2;grid-row:1;position:sticky;top:100px;align-self:start;flex-direction:column;align-items:flex-start}" + B("magazine") + " main>section.sec:nth-of-type(odd)>.wrap>:not(.head){grid-column:1}}",
    B("magazine") + " .s-h2{font-style:italic}" + B("magazine") + " main>section.sec .head .lede::first-letter{float:left;font:700 3.4em/.8 var(--fd);margin:6px 8px 0 0;color:var(--c1)}",
    "@media(min-width:980px){" + B("masonry") + " main{columns:2;column-gap:22px;padding-inline:clamp(14px,2vw,26px)}" + B("masonry") + " main>:is(.hero,.belt){column-span:all}" + B("masonry") + " main>section.sec{break-inside:avoid;margin-bottom:22px;border-radius:26px;background:var(--surface);border:1px solid var(--line);padding-block:clamp(28px,3vw,44px)}}",
    ".pl-mast{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;border-block:3px double var(--text);padding:10px 0;margin-block:24px;font:600 12px/1.4 var(--fb);letter-spacing:.12em;text-transform:uppercase}",
    B("news") + " .s-h2{font-family:Georgia,'Times New Roman',serif;font-weight:900}" + B("news") + " main>section.sec{border-top:1px solid var(--text);padding-block:clamp(40px,6vw,80px)}" +
      "@media(min-width:980px){" + B("news") + " main>section.sec .head .lede{column-count:2;column-gap:28px;column-rule:1px solid var(--line)}}",
    B("numbers") + "{counter-reset:plsec}" + B("numbers") + " main>section.sec{counter-increment:plsec;overflow:hidden}" + B("numbers") + " main>section.sec::after{content:counter(plsec,decimal-leading-zero);position:absolute;right:clamp(8px,3vw,40px);top:clamp(10px,3vw,40px);font:800 clamp(90px,18vw,260px)/.8 var(--fd);color:var(--c1);opacity:.16;pointer-events:none;z-index:0}" + B("numbers") + " main>section.sec>.wrap{z-index:1}",
    /* timeline */
    B("timeline") + " main{position:relative}.pl-line{position:absolute;left:50%;width:2px;margin-left:-1px;background:var(--line);pointer-events:none;z-index:0}",
    "@media(min-width:980px){" + B("timeline") + " main>section.sec>.wrap{max-width:none;width:auto}" + B("timeline") + " main>section.sec:nth-of-type(odd)>.wrap{margin-left:max(20px,calc(50% - 620px));margin-right:calc(50% + 44px)}" + B("timeline") + " main>section.sec:nth-of-type(even)>.wrap{margin-left:calc(50% + 44px);margin-right:max(20px,calc(50% - 620px))}" +
      B("timeline") + " main>section.sec::before{content:'';position:absolute;left:50%;top:clamp(90px,13vw,150px);width:18px;height:18px;margin-left:-9px;border-radius:50%;background:var(--bg);border:4px solid var(--c1);z-index:2}}",
    "@media(max-width:979px){.pl-line{display:none}}",
    /* marquee titles */
    ".pl-mq{overflow:hidden;border-block:1px solid var(--line);padding:12px 0;font:800 clamp(34px,7vw,96px)/1 var(--fd);text-transform:uppercase;white-space:nowrap}.pl-mq>div{display:inline-flex;gap:28px;animation:plMq 26s linear infinite}.pl-mq i{font-style:normal;color:var(--c1)}",
    "@keyframes plMq{to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){.pl-mq>div{animation:none}}",
    /* diagonal */
    B("diagonal") + " main>section.sec{clip-path:polygon(0 4vw,100% 0,100% calc(100% - 4vw),0 100%);margin-block:-2vw;padding-block:calc(clamp(90px,13vw,150px) + 3vw)}" + B("diagonal") + " main>section.sec:nth-of-type(odd){background:color-mix(in srgb,var(--c1) 12%,var(--bg))}" + B("diagonal") + " main>section.sec:nth-of-type(even){background:color-mix(in srgb,var(--c2) 12%,var(--bg))}",
    /* zine */
    B("zine") + " main>section.sec>.wrap{background:var(--surface);padding:clamp(22px,3vw,44px);box-shadow:6px 8px 0 var(--text);border:2px solid var(--text)}" + B("zine") + " main>section.sec:nth-of-type(odd)>.wrap{rotate:-1deg}" + B("zine") + " main>section.sec:nth-of-type(even)>.wrap{rotate:1.2deg}" +
      B("zine") + " main>section.sec>.wrap::before{content:'';position:absolute;top:-14px;left:40%;width:110px;height:28px;background:color-mix(in srgb,var(--c3) 70%,transparent);rotate:-4deg}" + B("zine") + " .s-h2{background:var(--c1);color:var(--on-c1,#fff);display:inline;padding:0 .2em;box-decoration-break:clone;-webkit-box-decoration-break:clone}",
    /* windows */
    ".pl-winbar{display:flex;align-items:center;gap:7px;padding:10px 14px;border-bottom:1px solid var(--line);background:color-mix(in srgb,var(--surface) 80%,var(--line));font:600 12px/1 var(--fb);border-radius:16px 16px 0 0}.pl-winbar i{width:11px;height:11px;border-radius:50%;background:#ff5f57}.pl-winbar i+i{background:#febc2e}.pl-winbar i+i+i{background:#28c840}.pl-winbar span{margin-left:10px;opacity:.7}",
    B("windows") + " main>section.sec{margin:clamp(18px,3vw,40px) auto;max-width:1180px;width:calc(100% - 24px);border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 30px 70px -40px rgba(0,0,0,.5);padding-block:0 clamp(28px,3vw,44px)}" + B("windows") + " main>section.sec>.wrap{padding-top:clamp(24px,3vw,40px)}",
    /* museum, postcards, receipt */
    B("museum") + " main>section.sec>.wrap{max-width:900px}" + B("museum") + " main>section.sec{padding-block:clamp(120px,16vw,220px)}" + B("museum") + " main>section.sec .head{flex-direction:column;align-items:flex-start;border-left:3px solid var(--text);padding-left:18px}" + B("museum") + " main>section.sec .head .m::after{content:' · Room ' counter(plsec,upper-roman)}" + B("museum") + "{counter-reset:plsec}" + B("museum") + " main>section.sec{counter-increment:plsec}",
    B("postcards") + " main>section.sec>.wrap{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:clamp(22px,3vw,44px);box-shadow:0 20px 40px -26px rgba(0,0,0,.4);max-width:1060px}" + B("postcards") + " main>section.sec>.wrap::after{content:'';position:absolute;top:18px;right:18px;width:62px;height:74px;border:3px dashed var(--c1);border-radius:4px;background:color-mix(in srgb,var(--c2) 25%,transparent)}",
    B("receipt") + " main>section.sec>.wrap{max-width:640px;background:var(--surface);padding:clamp(22px,3vw,40px);font-family:ui-monospace,monospace;box-shadow:0 10px 30px -20px rgba(0,0,0,.35)}" + B("receipt") + " main>section.sec>.wrap::after{content:'';position:absolute;left:0;right:0;bottom:-10px;height:10px;background:radial-gradient(circle at 10px -2px,transparent 8px,var(--surface) 8.5px) 0 0/20px 10px repeat-x}" + B("receipt") + " .s-h2{font-family:ui-monospace,monospace;text-transform:uppercase;font-size:clamp(22px,3vw,34px)!important}",
    /* open book */
    B("book") + " main>section.sec>.wrap{max-width:1160px;background:linear-gradient(90deg,var(--surface) 0 calc(50% - 18px),color-mix(in srgb,var(--text) 14%,var(--surface)) 50%,var(--surface) calc(50% + 18px));border-radius:8px 8px 14px 14px;padding:clamp(24px,3.4vw,56px);box-shadow:0 26px 50px -30px rgba(0,0,0,.5),0 6px 0 -2px var(--line),0 12px 0 -4px color-mix(in srgb,var(--line) 70%,transparent)}" +
      "@media(min-width:980px){" + B("book") + " main>section.sec>.wrap>.head{display:grid;grid-template-columns:1fr 1fr;gap:72px}}",
    /* overlay menu */
    B("overlay") + " header.nav .nav-in>ul," + B("overlay") + " header.nav .nav-in>.pill-btn{display:none}",
    ".pl-menubtn{font:700 14px/1 var(--fb);letter-spacing:.1em;text-transform:uppercase;padding:12px 20px;border-radius:999px;border:0;background:var(--c1);color:var(--on-c1,#fff);cursor:pointer}",
    ".pl-ov{position:fixed;inset:0;z-index:90;background:var(--deep);color:var(--on-deep,#fff);display:grid;place-items:center;padding:40px}.pl-ov[hidden]{display:none}.pl-ov nav{display:flex;flex-direction:column;gap:4px;text-align:center}",
    ".pl-ov nav a{font:800 clamp(40px,9vw,120px)/1 var(--fd);color:inherit;text-decoration:none;letter-spacing:-.03em;transition:color .25s,transform .25s}.pl-ov nav a:hover{color:var(--c1);transform:skewX(-6deg)}.pl-ovx{position:absolute;top:20px;right:20px;font-size:22px;background:none;border:0;color:inherit;cursor:pointer;padding:10px}",
    "@media (prefers-reduced-motion:no-preference){.pl-ov:not([hidden]) nav a{animation:plIn .5s cubic-bezier(.2,.8,.2,1) both}.pl-ov nav a:nth-child(2){animation-delay:.06s}.pl-ov nav a:nth-child(3){animation-delay:.12s}.pl-ov nav a:nth-child(4){animation-delay:.18s}.pl-ov nav a:nth-child(n+5){animation-delay:.24s}}@keyframes plIn{from{opacity:0;transform:translateY(40px)}}",
    /* orbit menu */
    ".pl-orbit{position:absolute;left:50%;top:50%;width:min(80vw,620px);aspect-ratio:1;translate:-50% -50%;pointer-events:none;z-index:0}.pl-orbit a{position:absolute;left:50%;top:50%;transform:rotate(var(--a)) translateY(calc(min(80vw,620px) / -2)) rotate(calc(var(--a) * -1));translate:-50% -50%;pointer-events:auto;font:600 13px/1 var(--fb);letter-spacing:.12em;text-transform:uppercase;color:var(--text);text-decoration:none;background:var(--surface);padding:9px 14px;border-radius:999px;border:1px solid var(--line)}",
    "@media (prefers-reduced-motion:no-preference){.pl-orbit{animation:plSpin 60s linear infinite}.pl-orbit a{animation:plSpinBack 60s linear infinite}}@keyframes plSpin{to{rotate:360deg}}@keyframes plSpinBack{from{rotate:0deg}to{rotate:-360deg}}",
    "@media(max-width:760px){.pl-orbit{display:none}}" + B("orbit") + " .hero .h-text{position:relative;z-index:1}",
  ];
  var P = "html[data-kit=classic]";
  var PL_CSS = [
    /* hero */
    P + "[data-pl-hero=left] .hero-grid{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);text-align:left}",
    P + "[data-pl-hero=center] .hero-grid{grid-template-columns:1fr;text-align:center;justify-items:center}" + P + "[data-pl-hero=center] .h-cta," + P + "[data-pl-hero=center] .h-meta{justify-content:center}" + P + "[data-pl-hero=center] .stage-wrap{max-width:520px;width:100%}" + P + "[data-pl-hero=center] .h-text{width:100%;max-width:880px;display:flex;flex-direction:column;align-items:center}",
    P + "[data-pl-hero=giant] .hero-grid{grid-template-columns:1fr}" + P + "[data-pl-hero=giant] .h-name{font-size:clamp(64px,14vw,230px)!important;line-height:.86;letter-spacing:-.04em}" + P + "[data-pl-hero=giant] .stage-wrap{position:absolute;right:clamp(8px,4vw,60px);bottom:6%;width:min(30vw,340px);opacity:.9}",
    P + "[data-pl-hero=poster] .hero{background:var(--c1);color:var(--on-c1,#fff);border-radius:0 0 clamp(28px,5vw,64px) clamp(28px,5vw,64px)}" + P + "[data-pl-hero=poster] .hero :is(.eyebrow,.h-role,.h-meta,.h-meta *){color:inherit}",
    P + "[data-pl-hero=frame] .hero{margin:clamp(70px,9vw,96px) clamp(10px,2.4vw,28px) 0;min-height:min(780px,88svh);border:1.5px solid var(--line);border-radius:clamp(20px,3vw,40px);background:var(--surface)}",
    P + "[data-pl-hero=panel] .hero{background:linear-gradient(90deg,var(--deep) 0 56%,transparent 56%);color:var(--on-deep,#fff)}" + P + "[data-pl-hero=panel] .h-text :is(.eyebrow,.h-role,.h-meta,.h-meta *){color:inherit}" +
      "@media(max-width:860px){" + P + "[data-pl-hero=panel] .hero{background:var(--deep)}}",
    P + "[data-pl-hero=media] .hero{color:#fff;overflow:hidden}" + P + "[data-pl-hero=media] .hero .h-text :is(.eyebrow,.h-role,.h-meta,.h-meta *){color:inherit}" + P + "[data-pl-hero=media] .hero .h-name{text-shadow:0 2px 30px rgba(0,0,0,.35)}" +
      P + "[data-pl-hero=media] .hero .pl-media{position:absolute;inset:0;z-index:0}" + P + "[data-pl-hero=media] .hero .pl-media::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,.62))}" +
      P + "[data-pl-hero=media] .hero .pl-media.pl-none{background:radial-gradient(120% 90% at 20% 10%,var(--c1),transparent 60%),radial-gradient(90% 80% at 90% 90%,var(--c2),transparent 60%),var(--deep)}",
    ".pl-media :is(video,img){width:100%;height:100%;object-fit:cover;display:block}",
    P + "[data-pl-hero=live] .hero{isolation:isolate}",
    /* section flow */
    P + "[data-pl-flow=bands] main>section.sec:nth-of-type(even){background:var(--surface)}",
    P + "[data-pl-flow=cards] main>section.sec{margin:clamp(14px,2.4vw,28px) clamp(10px,2.4vw,28px);border-radius:clamp(22px,3vw,40px);background:var(--surface);border:1px solid color-mix(in srgb,var(--line) 70%,transparent);box-shadow:0 30px 60px -44px color-mix(in srgb,var(--text) 40%,transparent)}",
    "@media(min-width:980px){" + P + "[data-pl-flow=rail] main>section.sec>.wrap{display:grid;grid-template-columns:minmax(220px,.36fr) minmax(0,1fr);gap:clamp(28px,4vw,64px);align-items:start}" + P + "[data-pl-flow=rail] main>section.sec>.wrap>.head{position:sticky;top:110px;flex-direction:column;align-items:flex-start;margin:0}" + P + "[data-pl-flow=rail] main>section.sec>.wrap>:not(.head){grid-column:2}}",
    P + "[data-pl-flow=snap]{scroll-snap-type:y proximity}" + P + "[data-pl-flow=snap] main>:is(.hero,section.sec){scroll-snap-align:start;min-height:100svh;display:flex;flex-direction:column;justify-content:center}",
    "@media(min-width:760px){" + P + "[data-pl-flow=zigzag] main>section.sec:nth-of-type(even) .head{flex-direction:row-reverse;text-align:right}}",
    P + "[data-pl-flow=overlap] main>section.sec{border-radius:clamp(28px,4vw,56px) clamp(28px,4vw,56px) 0 0;margin-top:clamp(-56px,-4vw,-28px);background:var(--bg);box-shadow:0 -24px 50px -40px color-mix(in srgb,var(--text) 50%,transparent)}" + P + "[data-pl-flow=overlap] main>section.sec:nth-of-type(odd){background:var(--surface)}",
    /* menu bar */
    P + "[data-pl-nav=bar] .nav{padding:0}" + P + "[data-pl-nav=bar] .nav-in{max-width:none;margin:0;border-radius:0;border-width:0 0 1px;padding-inline:clamp(16px,4vw,48px)}",
    P + "[data-pl-nav=clear] .nav-in{background:transparent;border-color:transparent;backdrop-filter:none}",
    "@media(min-width:760px){" + P + "[data-pl-nav=dock] .nav{top:auto;bottom:calc(14px + env(safe-area-inset-bottom,0px))}" + P + "[data-pl-nav=dock] .nav-in{max-width:max-content;margin:0 auto;gap:18px;box-shadow:0 18px 40px -20px rgba(0,0,0,.45)}}",
    "@media(min-width:1100px){" + P + "[data-pl-nav=side] .nav{inset:0 auto 0 0;width:96px;padding:0}" + P + "[data-pl-nav=side] .nav-in{height:calc(100% - 24px);margin:12px;flex-direction:column;justify-content:space-between;border-radius:28px;padding:18px 8px}" +
      P + "[data-pl-nav=side] .nav-in ul{flex-direction:column;gap:14px;writing-mode:vertical-rl;transform:rotate(180deg)}" + P + "[data-pl-nav=side] .nav-in .pill-btn{writing-mode:vertical-rl;transform:rotate(180deg);padding:14px 8px}" + P + "[data-pl-nav=side] #siteInner{padding-left:96px}}",
    /* background */
    P + ":is([data-pl-bg=grain],[data-pl-bg=glow],[data-pl-bg=grid],[data-pl-bg=wash]) body::after{content:'';position:fixed;inset:0;z-index:-1;pointer-events:none}",
    P + "[data-pl-bg=grain] body::after{opacity:.09;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")}",
    P + "[data-pl-bg=glow] body::after{background:radial-gradient(40vw 40vw at 12% 8%,color-mix(in srgb,var(--c1) 22%,transparent),transparent 70%),radial-gradient(36vw 36vw at 92% 60%,color-mix(in srgb,var(--c2) 18%,transparent),transparent 70%)}",
    P + "[data-pl-bg=grid] body::after{background-image:linear-gradient(color-mix(in srgb,var(--text) 7%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--text) 7%,transparent) 1px,transparent 1px);background-size:56px 56px;mask-image:linear-gradient(180deg,#000,transparent 85%)}",
    P + "[data-pl-bg=wash] body::after{background:linear-gradient(180deg,color-mix(in srgb,var(--c1) 14%,transparent),transparent 40%,color-mix(in srgb,var(--c3) 12%,transparent))}",
    ".pl-media.pl-page{position:fixed;inset:0;z-index:-1}.pl-media.pl-page::after{content:'';position:absolute;inset:0;background:color-mix(in srgb,var(--bg) 78%,transparent)}.pl-media.pl-page.pl-none{display:none}",
    P + "[data-pl-bg=video] :is(main>section.sec){background:transparent}",
    /* colour treatment */
    P + "[data-pl-color=tint] main>section.sec:nth-of-type(3n+1){background:color-mix(in srgb,var(--c1) 9%,var(--bg))}" + P + "[data-pl-color=tint] main>section.sec:nth-of-type(3n+2){background:color-mix(in srgb,var(--c2) 9%,var(--bg))}" + P + "[data-pl-color=tint] main>section.sec:nth-of-type(3n){background:color-mix(in srgb,var(--c3) 9%,var(--bg))}",
    P + "[data-pl-color=dark] :is(.hero,.foot,#contact){background:var(--deep);color:var(--on-deep,#fff)}" + P + "[data-pl-color=dark] :is(.hero,#contact) :is(.eyebrow,.h-role,.m,.lede,.h-meta *){color:inherit}" +
      // a hero drawn on light cards of its own (bento tiles, the framed card): their words keep the card's own ink
      // the words a theme colours with its text colour (a second line of the name, the intro) turn light on the dark hero too;
      // light cards of the hero's own (bento tiles, the framed card) keep the theme's own text colour
      P + "[data-pl-color=dark]{--pl-text0:var(--text);--pl-soft0:var(--soft)}" + P + "[data-pl-color=dark] :is(.hero,#contact){--text:var(--on-deep,#fff);--soft:color-mix(in srgb,var(--on-deep,#fff) 74%,transparent)}" +
      P + "[data-pl-color=dark] :is(.hero .hx-t,[data-layout=framed] .hero .hero-grid){--text:var(--pl-text0);--soft:var(--pl-soft0);--pl-ink:var(--pl-text0);color:var(--pl-text0)}",
    P + "[data-pl-color=duo] .s-h2 em," + P + "[data-pl-color=duo] .h-name em{color:var(--c1)}" + P + "[data-pl-color=duo] .head .m{color:var(--c2)}" + P + "[data-pl-color=duo] .s-h2{background:linear-gradient(90deg,var(--text) 55%,var(--c1));-webkit-background-clip:text;background-clip:text;color:transparent}",
    P + "[data-pl-color=neon] :is(.h-name,.s-h2){text-shadow:0 0 18px color-mix(in srgb,var(--c1) 55%,transparent),0 0 42px color-mix(in srgb,var(--c1) 30%,transparent)}",
    P + "[data-pl-color=ink] main>section.sec .head{border-bottom:2px solid var(--text);padding-bottom:18px;margin-bottom:clamp(28px,4vw,48px)}" + P + "[data-pl-color=ink] .tile{box-shadow:6px 6px 0 var(--text)}",
    /* heading type */
    P + "[data-pl-type=big] .s-h2{font-size:clamp(40px,7vw,104px)!important;line-height:.95;letter-spacing:-.03em}",
    P + "[data-pl-type=caps] :is(.s-h2,.h-name){text-transform:uppercase;letter-spacing:-.01em}",
    P + "[data-pl-type=outline] .h-name{-webkit-text-stroke:1.6px var(--pl-ink,var(--text));color:transparent}" + P + "[data-pl-type=outline] .h-name *{color:transparent}" +
      P + "[data-pl-hero=poster] .hero{--pl-ink:var(--on-c1,#fff)}" + P + ":is([data-pl-hero=panel],[data-pl-color=dark]) .hero{--pl-ink:var(--on-deep,#fff)}" + P + "[data-pl-hero=media] .hero{--pl-ink:#fff}" + P + "[data-pl-type=outline] .h-name em{-webkit-text-stroke:0;color:var(--c1)}",
    /* every one: never wider than the screen */
    "@media(max-width:760px){" + P + "[data-pl-hero] .hero-grid{grid-template-columns:1fr}" + P + "[data-pl-hero=giant] .stage-wrap{position:relative;right:auto;bottom:auto;width:100%}}",
  ];
  if (typeof document !== "undefined" && !document.getElementById("pl-css")) { var plc = document.createElement("style"); plc.id = "pl-css"; plc.textContent = PL_CSS.concat(PL_BEH_CSS).join("\n"); (document.head || document.documentElement).appendChild(plc); }

  root.SiteLayouts = { kits: K, has: function (id) { return !!K[id]; }, list: Object.keys(K).map(function (k) { return [k, K[k].name]; }), pl: plOf, plList: PL_LIST, plApply: plApply, plMount: plMount };
})(typeof window !== "undefined" ? window : globalThis);
