/* Hero graphics for every template: rich, interactive pictures drawn from the site's own words (its name, highlights,
   services, dishes, products, sessions…) in the theme's colours, shown beside the hero text instead of a photo.
   A template calls SiteHeroGfx.render(id, data) for the markup, and SiteHeroGfx.mount(root) after drawing to start the
   ones that move with script (the rest are CSS). All stay still for visitors who ask for less motion, and pause off screen.
     data: { name, initials, role, eyebrow, items: [string], stats: [{ value, label }], image: url, city }
   Source of truth: src/fx/herogfx.js (synced to every template as assets/herogfx.js). */
(function () {
  "use strict";
  var G = typeof window !== "undefined" ? window : globalThis;
  if (G.SiteHeroGfx) return;
  var LIST = [
    ["orbit", "Orbiting highlights"], ["constellation", "Constellation that follows the pointer"], ["globe", "Spinning dotted globe"],
    ["stack3d", "3D card stack that tilts"], ["ticket", "Shiny ticket"], ["phone", "Phone with a scrolling feed"], ["browser", "Browser building your page"],
    ["kanban", "Kanban board at work"], ["dashboard", "Live dashboard"], ["bars3d", "3D bar chart"], ["donut", "Animated rings"], ["gauge", "Gauge"],
    ["calendar", "Calendar with busy days"], ["map", "Map with a route"], ["clock", "Live clock"], ["polaroids", "Scattered polaroids"], ["vinyl", "Spinning record"],
    ["equalizer", "Sound equaliser"], ["chat", "Chat that writes itself"], ["notify", "Notifications sliding in"], ["code", "Code editor"], ["words", "Floating word cloud"],
    ["columns", "Scrolling columns of words"], ["rotator", "Big rotating word"], ["cube", "3D cube you can turn"], ["tiles", "Flipping tiles"], ["radar", "Radar sweep"],
    ["receipt", "Printing receipt"], ["badge", "Swinging ID badge"], ["notes", "Sticky notes board"],
  ];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var plain = function (s) { return String(s == null ? "" : s).replace(/\*/g, "").replace(/\s+/g, " ").trim(); };
  function norm(d) {
    d = d || {};
    var items = (d.items || []).map(plain).filter(Boolean).slice(0, 12), stats = (d.stats || []).filter(function (x) { return x && (x.value || x.label); }).slice(0, 4);
    var name = plain(d.name) || "Your name";
    if (!items.length) items = ["Ideas", "Craft", "Care", "Detail", "Quality", "Speed"];
    while (items.length < 6) items = items.concat(items).slice(0, 6);
    if (!stats.length) stats = [{ value: "10+", label: "Years" }, { value: "200+", label: "Happy clients" }, { value: "4.9★", label: "Rating" }];
    var ini = plain(d.initials) || name.split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
    return { name: name, ini: ini, role: plain(d.role), eyebrow: plain(d.eyebrow), items: items, stats: stats, image: d.image || "", city: plain(d.city) };
  }
  var num = function (v) { var m = /[\d.]+/.exec(String(v || "").replace(/,/g, "")); return m ? +m[0] : 0; };
  var pct = function (d, i) { var n = d.stats.map(function (s) { return num(s.value); }), mx = Math.max.apply(null, n.concat([1])); return Math.max(0.18, (n[i] || mx * 0.5) / mx); };

  var R = {
    orbit: function (d) {
      var its = d.items.slice(0, 6);
      return '<div class="hg hg-orbit"><div class="hg-core"><b>' + esc(d.ini) + '</b></div><div class="hg-ring hg-r0">' + its.map(function (t, i) { return '<span class="hg-chip" style="--a:' + (i * 360 / its.length) + 'deg"><i>' + esc(t) + "</i></span>"; }).join("") + '</div><div class="hg-ring hg-r1"></div></div>';
    },
    constellation: function (d) { return '<div class="hg hg-canvas" data-js="constellation" data-words="' + esc(JSON.stringify(d.items.slice(0, 7))) + '"><canvas></canvas></div>'; },
    globe: function (d) { return '<div class="hg hg-canvas" data-js="globe" data-city="' + esc(d.city || d.name) + '"><canvas></canvas><span class="hg-globe-tag">' + esc(d.city || d.name) + "</span></div>"; },
    stack3d: function (d) {
      return '<div class="hg hg-stack" data-js="tilt">' + d.items.slice(0, 4).map(function (t, i) { return '<div class="hg-sc" style="--i:' + i + '"><span>0' + (i + 1) + "</span><b>" + esc(t) + "</b></div>"; }).join("") + "</div>";
    },
    ticket: function (d) {
      var s = d.stats[0];
      return '<div class="hg hg-ticket" data-js="tilt"><div class="hg-tk"><div class="hg-tk-l"><span>' + esc(d.eyebrow || "Admit one") + "</span><b>" + esc(d.name) + "</b><em>" + esc(d.items[0]) + '</em></div><div class="hg-tk-r"><b>' + esc(s.value) + "</b><span>" + esc(s.label) + '</span></div><i class="hg-shine"></i></div></div>';
    },
    phone: function (d) {
      var row = function (t, i) { return '<div class="hg-post"><i style="--h:' + (i * 47 % 360) + '"></i><div><b>' + esc(t) + "</b><span></span><span></span></div></div>"; };
      return '<div class="hg hg-phone"><div class="hg-ph"><div class="hg-ph-top"><b>' + esc(d.name) + '</b></div><div class="hg-feed"><div class="hg-feed-in">' + d.items.map(row).join("") + d.items.map(row).join("") + "</div></div></div></div>";
    },
    browser: function (d) {
      var url = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "") + ".com";
      return '<div class="hg hg-browser"><div class="hg-bw"><div class="hg-bw-bar"><i></i><i></i><i></i><span class="hg-url">' + esc(url) + '</span></div><div class="hg-bw-page"><b class="hg-bw-h">' + esc(d.name) + '</b><span class="hg-bw-l"></span><span class="hg-bw-l s"></span><div class="hg-bw-btn"></div><div class="hg-bw-grid">' + d.items.slice(0, 3).map(function (t) { return "<div><i></i><span>" + esc(t) + "</span></div>"; }).join("") + "</div></div></div></div>";
    },
    kanban: function (d) {
      var col = function (t, its, n) { return '<div class="hg-kc"><span>' + t + "</span>" + its.map(function (x, i) { return '<div class="hg-kcard' + (n === 0 && i === 0 ? " hg-mv" : "") + '">' + esc(x) + "</div>"; }).join("") + "</div>"; };
      return '<div class="hg hg-kanban">' + col("To do", d.items.slice(0, 2), 0) + col("Doing", d.items.slice(2, 4), 1) + col("Done", d.items.slice(4, 6), 2) + "</div>";
    },
    dashboard: function (d) {
      return '<div class="hg hg-dash"><div class="hg-db-h"><b>' + esc(d.name) + '</b><span><i></i>Live</span></div><div class="hg-db-k">' + d.stats.slice(0, 3).map(function (s) { return "<div><b data-count=\"" + esc(s.value) + '">' + esc(s.value) + "</b><span>" + esc(s.label) + "</span></div>"; }).join("") +
        '</div><svg class="hg-db-sp" viewBox="0 0 300 80" preserveAspectRatio="none"><path d="M0 60 C30 50 50 66 80 44 S130 30 160 38 210 12 240 22 280 8 300 14" fill="none" stroke="var(--hg-a)" stroke-width="3"/><path d="M0 60 C30 50 50 66 80 44 S130 30 160 38 210 12 240 22 280 8 300 14 V80 H0Z" fill="var(--hg-a)" opacity=".12"/></svg></div>';
    },
    bars3d: function (d) {
      return '<div class="hg hg-bars">' + d.stats.slice(0, 4).map(function (s, i) { return '<div class="hg-b" style="--h:' + pct(d, i) + ";--i:" + i + '"><i><em></em></i><b>' + esc(s.value) + "</b><span>" + esc(s.label) + "</span></div>"; }).join("") + "</div>";
    },
    donut: function (d) {
      return '<div class="hg hg-donut"><svg viewBox="0 0 200 200">' + d.stats.slice(0, 3).map(function (s, i) { var r = 84 - i * 22, c = 2 * Math.PI * r; return '<circle cx="100" cy="100" r="' + r + '" class="hg-dn-bg"/><circle cx="100" cy="100" r="' + r + '" class="hg-dn hg-dn' + i + '" style="--c:' + c.toFixed(1) + ";--p:" + pct(d, i).toFixed(3) + '"/>'; }).join("") + '</svg><div class="hg-dn-l">' + d.stats.slice(0, 3).map(function (s, i) { return '<span class="hg-dl' + i + '"><i></i>' + esc(s.value) + " " + esc(s.label) + "</span>"; }).join("") + "</div></div>";
    },
    gauge: function (d) {
      var s = d.stats[0];
      return '<div class="hg hg-gauge"><svg viewBox="0 0 200 120"><path d="M20 110 A80 80 0 0 1 180 110" class="hg-g-bg"/><path d="M20 110 A80 80 0 0 1 180 110" class="hg-g-fg" style="--p:' + pct(d, 0).toFixed(3) + '"/>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { var a = Math.PI * (1 - i / 6); return '<line x1="' + (100 + Math.cos(a) * 66).toFixed(1) + '" y1="' + (110 - Math.sin(a) * 66).toFixed(1) + '" x2="' + (100 + Math.cos(a) * 74).toFixed(1) + '" y2="' + (110 - Math.sin(a) * 74).toFixed(1) + '"/>'; }).join("") + '<g class="hg-g-n" style="--p:' + pct(d, 0).toFixed(3) + '"><path d="M100 110 L96 108 L100 46 L104 108Z"/><circle cx="100" cy="110" r="7"/></g></svg><b>' + esc(s.value) + "</b><span>" + esc(s.label) + "</span></div>";
    },
    calendar: function (d) {
      var c = ""; for (var i = 0; i < 35; i++) c += '<i class="' + ([3, 9, 12, 17, 22, 26, 30].indexOf(i) >= 0 ? "on" : "") + '" style="--i:' + i + '">' + ((i % 31) + 1) + "</i>";
      return '<div class="hg hg-cal"><div class="hg-cal-h"><b>' + esc(d.name) + "</b><span>" + esc(d.items[0]) + '</span></div><div class="hg-cal-g">' + ["M", "T", "W", "T", "F", "S", "S"].map(function (x) { return "<em>" + x + "</em>"; }).join("") + c + "</div></div>";
    },
    map: function (d) {
      return '<div class="hg hg-map"><svg viewBox="0 0 300 300"><defs><pattern id="hgmp" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="var(--hg-ln)" stroke-width="1"/></pattern></defs><rect width="300" height="300" fill="url(#hgmp)"/><path d="M-10 210 C60 190 80 120 150 130 S240 60 310 80" class="hg-road"/><path d="M40 230 C80 200 110 170 150 150 S220 100 250 70" class="hg-route"/>' +
        [[40, 230], [150, 150], [250, 70]].map(function (p, i) { return '<g class="hg-pin" style="--i:' + i + '" transform="translate(' + p[0] + " " + p[1] + ')"><circle r="16" class="hg-pin-p"/><path d="M0 0 C-10 -12 -10 -26 0 -26 C10 -26 10 -12 0 0Z"/><circle cy="-17" r="4" fill="var(--hg-sf)"/></g>'; }).join("") + '</svg><span class="hg-map-tag">' + esc(d.city || d.items[0]) + "</span></div>";
    },
    clock: function (d) {
      return '<div class="hg hg-clock" data-js="clock"><div class="hg-ck">' + Array.from({ length: 12 }, function (_, i) { return '<i style="--i:' + i + '"></i>'; }).join("") + '<em class="hg-hh"></em><em class="hg-mm"></em><em class="hg-ss"></em><u></u></div><span>' + esc(d.city || d.name) + "</span></div>";
    },
    polaroids: function (d) {
      return '<div class="hg hg-pola">' + d.items.slice(0, 4).map(function (t, i) { return '<div class="hg-pl" style="--i:' + i + ";--x:" + ((i - 1.5) * 34) + "%;--y:" + (i % 2 ? 7 : -7) + "%;--r:" + ((i - 1.5) * 8) + 'deg"><div class="hg-pl-p">' + (i === 0 && d.image ? '<img src="' + esc(d.image) + '" alt="">' : "<b>" + esc(t.slice(0, 1)) + "</b>") + "</div><span>" + esc(t) + "</span></div>"; }).join("") + "</div>";
    },
    vinyl: function (d) { return '<div class="hg hg-vinyl"><div class="hg-sleeve"><b>' + esc(d.name) + "</b><span>" + esc(d.items[0]) + '</span></div><div class="hg-rec"><div class="hg-lab"><b>' + esc(d.ini) + "</b></div></div></div>"; },
    equalizer: function (d) { var b = ""; for (var i = 0; i < 18; i++) b += '<i style="--i:' + i + ";--d:" + (0.6 + (i * 37 % 10) / 14).toFixed(2) + 's"></i>'; return '<div class="hg hg-eq"><div class="hg-eq-b">' + b + '</div><b>' + esc(d.name) + "</b><span>" + esc(d.items.slice(0, 3).join(" · ")) + "</span></div>"; },
    chat: function (d) {
      var m = [["hg-them", "Hi! Can you help with " + d.items[0].toLowerCase() + "?"], ["hg-me", "Of course — that's what we do."], ["hg-them", "And " + d.items[1].toLowerCase() + "?"], ["hg-me", "Yes. When would suit you?"], ["hg-them", "Tomorrow works 🙂"]];
      return '<div class="hg hg-chat"><div class="hg-ch-top"><i>' + esc(d.ini) + "</i><b>" + esc(d.name) + '</b><span>online</span></div><div class="hg-ch-b">' + m.map(function (x, i) { return '<p class="' + x[0] + '" style="--i:' + i + '">' + esc(x[1]) + "</p>"; }).join("") + '<p class="hg-me hg-typing" style="--i:5"><i></i><i></i><i></i></p></div></div>';
    },
    notify: function (d) {
      return '<div class="hg hg-notify">' + d.items.slice(0, 5).map(function (t, i) { return '<div class="hg-nt" style="--i:' + i + '"><i>' + esc(d.ini) + "</i><div><b>" + esc(d.name) + "</b><span>" + esc(t) + "</span></div><em>now</em></div>"; }).join("") + "</div>";
    },
    code: function (d) {
      var k = function (x) { return '<span class="hg-k">' + x + "</span>"; }, s = function (x) { return '<span class="hg-s">"' + esc(x) + '"</span>'; };
      var L = [k("const") + " site = {", "  name: " + s(d.name) + ",", "  does: [" + d.items.slice(0, 3).map(s).join(", ") + "],", "  " + esc((d.stats[0].label || "years").toLowerCase().replace(/[^a-z]+/g, "")) + ": " + s(d.stats[0].value) + ",", "};", k("export default") + " site;"];
      return '<div class="hg hg-code"><div class="hg-cd-bar"><i></i><i></i><i></i><span>site.js</span></div><pre>' + L.map(function (l, i) { return '<code style="--i:' + i + '"><em>' + (i + 1) + "</em>" + l + "</code>"; }).join("") + "</pre></div>";
    },
    words: function (d) {
      return '<div class="hg hg-words">' + d.items.slice(0, 9).map(function (t, i) { return '<span style="--i:' + i + ";--x:" + (12 + (i * 37) % 70) + "%;--y:" + (10 + (i * 53) % 78) + "%;--s:" + (0.8 + ((i * 7) % 5) / 4).toFixed(2) + '">' + esc(t) + "</span>"; }).join("") + "</div>";
    },
    columns: function (d) {
      return '<div class="hg hg-cols">' + [0, 1, 2].map(function (c) { var its = d.items.slice(c * 2).concat(d.items.slice(0, c * 2)); var col = its.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join(""); return '<div class="hg-col' + (c === 1 ? " up" : "") + '"><div>' + col + col + "</div></div>"; }).join("") + "</div>";
    },
    rotator: function (d) { return '<div class="hg hg-rot" data-js="rotator" data-words="' + esc(JSON.stringify(d.items.slice(0, 6))) + '"><span>' + esc(d.eyebrow || "We do") + "</span><b>" + esc(d.items[0]) + "</b><i></i></div>"; },
    cube: function (d) {
      var f = ["front", "back", "right", "left", "top", "bottom"];
      return '<div class="hg hg-cube" data-js="cube"><div class="hg-cu">' + f.map(function (x, i) { return '<div class="hg-cf hg-' + x + '"><b>' + esc(i === 0 ? d.ini : d.items[i - 1] || d.name) + "</b></div>"; }).join("") + "</div></div>";
    },
    tiles: function (d) {
      return '<div class="hg hg-tiles">' + d.items.slice(0, 9).concat(d.items).slice(0, 9).map(function (t, i) { return '<div class="hg-tl" style="--i:' + i + '"><div class="hg-tl-in"><span class="hg-tl-f">' + esc(t.slice(0, 1)) + '</span><span class="hg-tl-b">' + esc(t) + "</span></div></div>"; }).join("") + "</div>";
    },
    radar: function (d) { return '<div class="hg hg-canvas hg-radar" data-js="radar" data-words="' + esc(JSON.stringify(d.items.slice(0, 5))) + '"><canvas></canvas></div>'; },
    receipt: function (d) {
      return '<div class="hg hg-receipt"><div class="hg-rc"><b>' + esc(d.name) + "</b><span>" + esc(d.eyebrow || "Thank you") + "</span><hr>" + d.items.slice(0, 5).map(function (t, i) { return '<p style="--i:' + i + '"><span>' + esc(t) + "</span><em>✓</em></p>"; }).join("") + "<hr>" + d.stats.slice(0, 2).map(function (s) { return "<p><span>" + esc(s.label) + "</span><em>" + esc(s.value) + "</em></p>"; }).join("") + '<div class="hg-bc"></div></div></div>';
    },
    badge: function (d) {
      return '<div class="hg hg-badge" data-js="swing"><i class="hg-strap"></i><div class="hg-card"><div class="hg-card-h"></div><div class="hg-av">' + (d.image ? '<img src="' + esc(d.image) + '" alt="">' : "<b>" + esc(d.ini) + "</b>") + "</div><b>" + esc(d.name) + "</b><span>" + esc(d.role || d.items[0]) + '</span><div class="hg-bc"></div></div></div>';
    },
    notes: function (d) {
      return '<div class="hg hg-notes">' + d.items.slice(0, 6).map(function (t, i) { return '<div class="hg-nn" style="--i:' + i + ";--r:" + ((i % 3) - 1) * 4 + 'deg"><b>' + esc(t) + "</b></div>"; }).join("") + "</div>";
    },
  };
  function has(id) { return !!R[id]; }
  function render(id, data) { if (!R[id]) return ""; try { return R[id](norm(data)); } catch (e) { return ""; } }

  /* ---------------- the ones that move with script ---------------- */
  var RM = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function rgbOf(el, v) { var p = document.createElement("i"); p.style.color = v; el.appendChild(p); var c = getComputedStyle(p).color; p.remove(); var m = /(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : [90, 120, 255]; }
  function loop(el, draw) {
    var on = true, seen = true, raf = 0, t0 = performance.now();
    var io = "IntersectionObserver" in G ? new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }) : null; if (io) io.observe(el);
    var f = function (now) { if (!on) return; if (!el.isConnected) { on = false; if (io) io.disconnect(); return; } if (seen) draw((now - t0) / 1000); raf = requestAnimationFrame(f); };
    if (RM) draw(4); else raf = requestAnimationFrame(f);
  }
  function canvasOf(el) {
    var cv = el.querySelector("canvas"), g = cv.getContext("2d"), st = { W: 0, H: 0, D: 1 };
    st.size = function () { var r = el.getBoundingClientRect(); st.D = Math.min(2, G.devicePixelRatio || 1); var w = Math.round(r.width * st.D), h = Math.round(r.height * st.D); if (w !== st.W || h !== st.H) { st.W = cv.width = w; st.H = cv.height = h; } };
    return { cv: cv, g: g, st: st };
  }
  var JS = {
    constellation: function (el) {
      var o = canvasOf(el), g = o.g, s = o.st, a = rgbOf(el, "var(--hg-a)"), t2 = rgbOf(el, "var(--hg-tx)"), words = JSON.parse(el.getAttribute("data-words") || "[]"), P = [], M = { x: -1, y: -1 };
      for (var i = 0; i < 28; i++) P.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.04, vy: (Math.random() - 0.5) * 0.04, w: i < words.length ? words[i] : "" });
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); M.x = (e.clientX - r.left) / r.width; M.y = (e.clientY - r.top) / r.height; });
      el.addEventListener("pointerleave", function () { M.x = M.y = -1; });
      var last = 0;
      loop(el, function (t) {
        s.size(); var W = s.W, H = s.H, D = s.D, dt = Math.min(0.05, t - last); last = t; g.clearRect(0, 0, W, H);
        P.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1; if (M.x >= 0) { var dx = M.x - p.x, dy = M.y - p.y, dd = Math.hypot(dx, dy); if (dd < 0.25) { p.x += dx * 0.02; p.y += dy * 0.02; } } });
        for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) { var dx = (P[i].x - P[j].x) * W, dy = (P[i].y - P[j].y) * H, dd = Math.hypot(dx, dy), lim = Math.min(W, H) * 0.26; if (dd < lim) { g.strokeStyle = "rgba(" + a + "," + (0.35 * (1 - dd / lim)).toFixed(3) + ")"; g.lineWidth = D; g.beginPath(); g.moveTo(P[i].x * W, P[i].y * H); g.lineTo(P[j].x * W, P[j].y * H); g.stroke(); } }
        P.forEach(function (p) { g.fillStyle = "rgba(" + (p.w ? a : t2) + "," + (p.w ? 1 : 0.5) + ")"; g.beginPath(); g.arc(p.x * W, p.y * H, (p.w ? 5 : 2.2) * D, 0, 7); g.fill(); if (p.w) { g.font = "600 " + 12 * D + "px system-ui,sans-serif"; g.fillStyle = "rgba(" + t2 + ",.85)"; g.fillText(p.w, p.x * W + 9 * D, p.y * H + 4 * D); } });
      });
    },
    globe: function (el) {
      var o = canvasOf(el), g = o.g, s = o.st, a = rgbOf(el, "var(--hg-a)"), t2 = rgbOf(el, "var(--hg-tx)"), M = { x: 0 };
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); M.x = ((e.clientX - r.left) / r.width - 0.5) * 2; });
      loop(el, function (t) {
        s.size(); var W = s.W, H = s.H, D = s.D, R0 = Math.min(W, H) * 0.42, cx = W / 2, cy = H / 2, rot = t * 0.35 + M.x; g.clearRect(0, 0, W, H);
        g.strokeStyle = "rgba(" + t2 + ",.12)"; g.lineWidth = D; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.stroke();
        for (var la = -80; la <= 80; la += 8) for (var lo = 0; lo < 360; lo += 8) {
          var p = la * Math.PI / 180, l = lo * Math.PI / 180 + rot, x = Math.cos(p) * Math.sin(l), z = Math.cos(p) * Math.cos(l), y = Math.sin(p); if (z < 0) continue;
          var land = Math.sin(lo * 0.07 + la * 0.11) + Math.cos(lo * 0.05 - la * 0.09) > 0.4;
          g.fillStyle = "rgba(" + (land ? a : t2) + "," + ((land ? 0.9 : 0.22) * (0.35 + z * 0.65)).toFixed(3) + ")"; g.beginPath(); g.arc(cx + x * R0, cy - y * R0, (land ? 2.1 : 1.3) * D * (0.6 + z * 0.4), 0, 7); g.fill();
        }
        var pz = (Math.sin(t * 2) + 1) / 2; g.strokeStyle = "rgba(" + a + "," + (1 - pz).toFixed(3) + ")"; g.lineWidth = 2 * D; g.beginPath(); g.arc(cx + R0 * 0.25, cy - R0 * 0.2, (6 + pz * 18) * D, 0, 7); g.stroke();
        g.fillStyle = "rgb(" + a + ")"; g.beginPath(); g.arc(cx + R0 * 0.25, cy - R0 * 0.2, 5 * D, 0, 7); g.fill();
      });
    },
    radar: function (el) {
      var o = canvasOf(el), g = o.g, s = o.st, a = rgbOf(el, "var(--hg-a)"), t2 = rgbOf(el, "var(--hg-tx)"), words = JSON.parse(el.getAttribute("data-words") || "[]");
      var B = words.map(function (w, i) { return { w: w, a: i * 2.1 + 0.6, r: 0.35 + (i * 0.17) % 0.55 }; });
      loop(el, function (t) {
        s.size(); var W = s.W, H = s.H, D = s.D, R0 = Math.min(W, H) * 0.44, cx = W / 2, cy = H / 2, sw = (t * 1.2) % (Math.PI * 2); g.clearRect(0, 0, W, H);
        g.strokeStyle = "rgba(" + a + ",.35)"; g.lineWidth = D; for (var k = 1; k <= 4; k++) { g.beginPath(); g.arc(cx, cy, R0 * k / 4, 0, 7); g.stroke(); }
        g.beginPath(); g.moveTo(cx - R0, cy); g.lineTo(cx + R0, cy); g.moveTo(cx, cy - R0); g.lineTo(cx, cy + R0); g.stroke();
        var gr = g.createConicGradient ? g.createConicGradient(sw - 0.9, cx, cy) : null;
        if (gr) { gr.addColorStop(0, "rgba(" + a + ",0)"); gr.addColorStop(0.14, "rgba(" + a + ",.35)"); gr.addColorStop(0.15, "rgba(" + a + ",0)"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.fill(); }
        B.forEach(function (b) { var dA = ((sw - b.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), glow = Math.max(0, 1 - dA / 2.6), x = cx + Math.cos(b.a) * b.r * R0, y = cy + Math.sin(b.a) * b.r * R0; g.fillStyle = "rgba(" + a + "," + (0.25 + glow * 0.75).toFixed(3) + ")"; g.beginPath(); g.arc(x, y, (4 + glow * 3) * D, 0, 7); g.fill(); g.font = "600 " + 11 * D + "px system-ui,sans-serif"; g.fillStyle = "rgba(" + t2 + "," + (0.3 + glow * 0.7).toFixed(3) + ")"; g.fillText(b.w, x + 9 * D, y + 4 * D); });
      });
    },
    clock: function (el) {
      var hh = el.querySelector(".hg-hh"), mm = el.querySelector(".hg-mm"), ss = el.querySelector(".hg-ss");
      var tick = function () { if (!el.isConnected) return; var d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60; hh.style.transform = "rotate(" + h * 30 + "deg)"; mm.style.transform = "rotate(" + m * 6 + "deg)"; ss.style.transform = "rotate(" + s * 6 + "deg)"; setTimeout(tick, 1000); };
      tick();
    },
    rotator: function (el) {
      var words = JSON.parse(el.getAttribute("data-words") || "[]"), b = el.querySelector("b"), i = 0; if (RM || words.length < 2) return;
      var next = function () { if (!el.isConnected) return; i = (i + 1) % words.length; b.classList.add("out"); setTimeout(function () { b.textContent = words[i]; b.classList.remove("out"); }, 320); setTimeout(next, 2200); };
      setTimeout(next, 2200);
    },
    tilt: function (el) {
      if (RM) return;
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.setProperty("--rx", (-y * 16).toFixed(2) + "deg"); el.style.setProperty("--ry", (x * 18).toFixed(2) + "deg"); el.style.setProperty("--mx", ((x + 0.5) * 100).toFixed(1) + "%"); });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    },
    swing: function (el) {
      if (RM) return;
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5; el.style.setProperty("--sw", (x * 16).toFixed(2) + "deg"); });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--sw", "0deg"); });
    },
    cube: function (el) {
      var cu = el.querySelector(".hg-cu"), rx = -18, ry = 30, drag = null, auto = !RM;
      var set = function () { cu.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg)"; };
      el.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY, rx: rx, ry: ry }; auto = false; try { el.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } });
      el.addEventListener("pointermove", function (e) { if (!drag) return; ry = drag.ry + (e.clientX - drag.x) * 0.5; rx = drag.rx - (e.clientY - drag.y) * 0.5; set(); });
      el.addEventListener("pointerup", function () { drag = null; });
      set(); loop(el, function () { if (auto) { ry += 0.25; set(); } });
    },
  };
  function mount(root) {
    var els = (root || document).querySelectorAll ? (root || document).querySelectorAll(".hg[data-js]:not([data-on])") : [];
    for (var i = 0; i < els.length; i++) { var el = els[i], k = el.getAttribute("data-js"); el.setAttribute("data-on", ""); try { if (JS[k]) JS[k](el); } catch (e) { /* a still picture */ } }
  }
  /* Floating words sit straight on whatever is behind the graphic: a word in the same colour as that (an accent-coloured
     hero) would vanish, so it takes the theme's text colour, or black or white, whichever reads. */
  function rgbOf(v) { var m = String(v || "").match(/rgba?\(([^)]+)\)/), p; if (m) { p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    m = String(v || "").match(/color\(srgb ([^)]+)\)/); if (m) { p = m[1].split(/[ \/]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; } return null; }
  function lumOf(c) { var f = function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }
  function ratioOf(a, b) { var x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function inkWords(root) {
    if (typeof getComputedStyle === "undefined") return;
    var ws = (root || document).querySelectorAll ? (root || document).querySelectorAll(".hg-words") : [];
    for (var i = 0; i < ws.length; i++) {
      var bg = null; for (var e = ws[i].parentElement; e && e.nodeType === 1; e = e.parentElement) { var c = rgbOf(getComputedStyle(e).backgroundColor); if (c && c.a > 0.9) { bg = c; break; } }
      if (!bg) bg = rgbOf(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
      var sp = ws[i].children;
      for (var j = 0; j < sp.length; j++) { var s = sp[j]; s.style.removeProperty("color"); var fg = rgbOf(getComputedStyle(s).color); if (!fg || ratioOf(fg, bg) >= 1.8) continue;
        var tx = rgbOf(getComputedStyle(ws[i]).getPropertyValue("--hg-tx")) || null, pick = tx && ratioOf(tx, bg) >= 3 ? "var(--hg-tx)" : lumOf(bg) > 0.4 ? "#14161a" : "#ffffff";
        s.style.setProperty("color", pick); }
    }
  }

  var CSS = [
    ".hg{--hg-a:var(--c1,var(--accent,#5B7CFF));--hg-b:var(--c2,var(--accent2,var(--c3,#FF6A3D)));--hg-c:var(--c3,var(--sale,var(--c2,#FFC83A)));--hg-tx:var(--text,#111);--hg-sf:var(--surface,#fff);--hg-ln:var(--line,rgba(0,0,0,.12));--hg-sh:0 30px 60px -30px rgba(0,0,0,.45);position:relative;width:100%;aspect-ratio:1;font-family:var(--fb,system-ui,sans-serif);color:var(--hg-tx);user-select:none}",
    ".hg *{box-sizing:border-box}.hg b,.hg span,.hg em,.hg i{font-style:normal}",
    ".hg-canvas canvas{position:absolute;inset:0;width:100%;height:100%}",
    // orbit
    ".hg-orbit{display:grid;place-items:center}.hg-core{width:28%;aspect-ratio:1;border-radius:50%;background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));display:grid;place-items:center;box-shadow:0 0 0 14px color-mix(in srgb,var(--hg-a) 18%,transparent),var(--hg-sh);font:800 clamp(26px,4vw,48px)/1 var(--fd,var(--fb,system-ui),sans-serif)}",
    ".hg-ring{position:absolute;inset:14%;border:1px dashed var(--hg-ln);border-radius:50%;animation:hgspin 26s linear infinite}.hg-r1{inset:30%;animation-duration:18s;animation-direction:reverse}",
    ".hg-chip{position:absolute;left:50%;top:50%;transform:rotate(var(--a)) translateY(-50%) translateY(calc(-1 * var(--rr,150px)));width:0;height:0}.hg-r0 .hg-chip{--rr:36cqw}",
    ".hg-orbit{container-type:inline-size}.hg-chip i{position:absolute;transform:translate(-50%,-50%) rotate(calc(-1 * var(--a)));white-space:nowrap;padding:7px 13px;border-radius:99px;background:var(--hg-sf);border:1px solid var(--hg-ln);box-shadow:var(--hg-sh);font-size:13px;font-weight:700;animation:hgcounter 26s linear infinite}.hg-r1 .hg-chip i{animation:hgcounter2 18s linear infinite}",
    ".hg-orbit:hover .hg-ring,.hg-orbit:hover .hg-chip i{animation-play-state:paused}",
    "@keyframes hgspin{to{rotate:360deg}}@keyframes hgcounter{to{rotate:-360deg}}@keyframes hgcounter2{to{rotate:360deg}}",
    ".hg-globe-tag{position:absolute;left:60%;top:22%;padding:5px 11px;border-radius:99px;background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));font-size:12px;font-weight:700}",
    // stack / ticket (tilt)
    ".hg-stack{perspective:900px;display:grid;place-items:center}.hg-sc{position:absolute;width:62%;aspect-ratio:1.5;border-radius:18px;padding:18px;display:flex;flex-direction:column;justify-content:space-between;background:color-mix(in srgb,var(--hg-a) calc(100% - var(--i) * 22%),var(--hg-sf));color:var(--on-c1,var(--on-accent,#fff));box-shadow:var(--hg-sh);transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translate3d(calc(var(--i) * 18px),calc(var(--i) * -22px),calc(var(--i) * -40px));transition:transform .3s;z-index:calc(10 - var(--i))}",
    ".hg-sc:nth-child(n+2){color:var(--hg-tx)}.hg-sc span{font:700 12px var(--fm,monospace);opacity:.75}.hg-sc b{font:800 clamp(18px,2.2vw,28px)/1.1 var(--fd,var(--fb,system-ui),sans-serif)}.hg-stack:hover .hg-sc{transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translate3d(calc(var(--i) * 34px),calc(var(--i) * -40px),calc(var(--i) * -40px))}",
    ".hg-ticket{perspective:900px;display:grid;place-items:center}.hg-tk{position:relative;width:86%;aspect-ratio:2.1;display:grid;grid-template-columns:1fr 34%;border-radius:18px;overflow:hidden;background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));box-shadow:var(--hg-sh);transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) rotate(-6deg);transition:transform .25s}",
    ".hg-tk-l{padding:22px;display:flex;flex-direction:column;gap:6px;justify-content:center}.hg-tk-l span{font:700 11px var(--fm,monospace);letter-spacing:.14em;text-transform:uppercase;opacity:.8}.hg-tk-l b{font:800 clamp(20px,2.6vw,32px)/1.05 var(--fd,var(--fb,system-ui),sans-serif)}.hg-tk-l em{opacity:.85;font-size:14px}",
    ".hg-tk-r{border-left:2px dashed rgba(255,255,255,.5);background:var(--hg-b);color:var(--on-c2,#fff);display:grid;place-content:center;text-align:center;gap:2px}.hg-tk-r b{font:800 clamp(24px,3vw,40px) var(--fd,var(--fb,system-ui),sans-serif)}.hg-tk-r span{font-size:12px;opacity:.85}",
    ".hg-shine{position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.45) calc(var(--mx,30%)),transparent calc(var(--mx,30%) + 18%));mix-blend-mode:soft-light;pointer-events:none}",
    // phone
    ".hg-phone{display:grid;place-items:center}.hg-ph{width:52%;aspect-ratio:.5;border-radius:34px;background:var(--hg-sf);border:9px solid var(--hg-tx);box-shadow:var(--hg-sh);overflow:hidden;display:flex;flex-direction:column}.hg-ph-top{padding:12px;text-align:center;font-weight:800;border-bottom:1px solid var(--hg-ln)}",
    ".hg-feed{flex:1;overflow:hidden;mask:linear-gradient(transparent,#000 10%,#000 88%,transparent)}.hg-feed-in{animation:hgfeed 16s linear infinite}.hg-phone:hover .hg-feed-in{animation-play-state:paused}@keyframes hgfeed{to{transform:translateY(-50%)}}",
    ".hg-post{display:flex;gap:9px;padding:10px 12px;border-bottom:1px solid var(--hg-ln)}.hg-post i{flex:none;width:34px;height:34px;border-radius:10px;background:color-mix(in srgb,var(--hg-a) 70%,hsl(var(--h) 70% 55%))}.hg-post div{display:flex;flex-direction:column;gap:5px;min-width:0}.hg-post b{font-size:12.5px}.hg-post span{display:block;height:6px;border-radius:4px;background:var(--hg-ln);width:90%}.hg-post span+span{width:60%}",
    // browser
    ".hg-browser{display:grid;place-items:center}.hg-bw{width:92%;border-radius:14px;background:var(--hg-sf);border:1px solid var(--hg-ln);box-shadow:var(--hg-sh);overflow:hidden}.hg-bw-bar{display:flex;align-items:center;gap:6px;padding:10px 12px;background:color-mix(in srgb,var(--hg-tx) 6%,var(--hg-sf))}.hg-bw-bar i{width:10px;height:10px;border-radius:50%;background:#FF5F57}.hg-bw-bar i:nth-child(2){background:#FEBC2E}.hg-bw-bar i:nth-child(3){background:#28C840}",
    ".hg-url{margin-left:8px;flex:1;padding:4px 10px;border-radius:7px;background:var(--hg-sf);font:12px var(--fm,monospace);overflow:hidden;white-space:nowrap;width:0;animation:hgurl 1.4s steps(18) .3s forwards}@keyframes hgurl{to{width:60%}}",
    ".hg-bw-page{padding:18px;display:flex;flex-direction:column;gap:9px}.hg-bw-page>*{opacity:0;transform:translateY(10px);animation:hgup .6s forwards}.hg-bw-h{font:800 clamp(18px,2.4vw,28px) var(--fd,var(--fb,system-ui),sans-serif);animation-delay:1.4s!important}.hg-bw-l{display:block;height:8px;border-radius:5px;background:var(--hg-ln);width:80%;animation-delay:1.7s!important}.hg-bw-l.s{width:55%;animation-delay:1.9s!important}",
    ".hg-bw-btn{width:30%;height:26px;border-radius:99px;background:var(--hg-a);animation-delay:2.1s!important}.hg-bw-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;animation-delay:2.4s!important}.hg-bw-grid div{border:1px solid var(--hg-ln);border-radius:10px;padding:8px;font-size:11px;font-weight:700;display:flex;flex-direction:column;gap:6px}.hg-bw-grid i{display:block;height:34px;border-radius:7px;background:color-mix(in srgb,var(--hg-b) 30%,var(--hg-sf))}",
    "@keyframes hgup{to{opacity:1;transform:none}}",
    // kanban
    ".hg-kanban{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;align-content:center;padding:6%}.hg-kc{background:color-mix(in srgb,var(--hg-tx) 5%,var(--hg-sf));border:1px solid var(--hg-ln);border-radius:14px;padding:10px;min-height:62%;display:flex;flex-direction:column;gap:8px}.hg-kc>span{font:700 11px var(--fm,monospace);letter-spacing:.1em;text-transform:uppercase;opacity:.7}",
    ".hg-kcard{background:var(--hg-sf);border-radius:10px;padding:9px;font-size:clamp(10.5px,1.1vw,12.5px);overflow-wrap:anywhere;font-weight:700;box-shadow:0 8px 18px -12px rgba(0,0,0,.5);border-left:4px solid var(--hg-a)}.hg-kc:nth-child(2) .hg-kcard{border-left-color:var(--hg-b)}.hg-kc:nth-child(3) .hg-kcard{border-left-color:var(--hg-c)}",
    ".hg-mv{animation:hgmove 6s ease-in-out infinite}@keyframes hgmove{0%,15%{transform:none}35%,60%{transform:translate(calc(100% + 30px),40px) rotate(3deg)}80%,100%{transform:none}}",
    // dashboard
    ".hg-dash{align-self:center;display:flex;flex-direction:column;gap:14px;padding:22px;border-radius:20px;background:var(--hg-sf);border:1px solid var(--hg-ln);box-shadow:var(--hg-sh);aspect-ratio:auto}.hg-db-h{display:flex;justify-content:space-between;align-items:center}.hg-db-h span{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#16a34a}.hg-db-h span i{width:8px;height:8px;border-radius:50%;background:#16a34a;animation:hgpulse 1.4s infinite}",
    ".hg-db-k{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.hg-db-k div{padding:12px;border-radius:12px;background:color-mix(in srgb,var(--hg-a) 8%,var(--hg-sf));display:flex;flex-direction:column;gap:3px}.hg-db-k b{font:800 clamp(18px,2.2vw,28px) var(--fd,var(--fb,system-ui),sans-serif);color:var(--hg-a)}.hg-db-k span{font-size:11.5px;opacity:.7}",
    ".hg-db-sp{width:100%;height:90px}.hg-db-sp path:first-child{stroke-dasharray:500;stroke-dashoffset:500;animation:hgdraw 2.2s .4s forwards}@keyframes hgdraw{to{stroke-dashoffset:0}}@keyframes hgpulse{50%{opacity:.3}}",
    // bars
    ".hg-bars{display:flex;align-items:flex-end;justify-content:center;gap:5%;padding:8% 6% 14%}.hg-b{flex:1;max-width:80px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px}.hg-b i{width:100%;height:calc(var(--h) * 72%);position:relative;background:linear-gradient(var(--hg-a),color-mix(in srgb,var(--hg-a) 60%,#000));transform-origin:bottom;animation:hggrow 1.1s calc(var(--i) * .15s + .2s) cubic-bezier(.2,.8,.2,1) both;transition:filter .2s}",
    ".hg-b:nth-child(2) i{background:linear-gradient(var(--hg-b),color-mix(in srgb,var(--hg-b) 60%,#000))}.hg-b:nth-child(3) i{background:linear-gradient(var(--hg-c),color-mix(in srgb,var(--hg-c) 60%,#000))}.hg-b i em{position:absolute;left:100%;top:-6px;bottom:0;width:18%;background:inherit;filter:brightness(.7);transform:skewY(-40deg);transform-origin:left}.hg-b i::before{content:'';position:absolute;left:0;right:-18%;top:-12px;height:12px;background:inherit;filter:brightness(1.25);transform:skewX(-50deg);transform-origin:bottom}",
    ".hg-b:hover i{filter:brightness(1.15)}.hg-b b{font:800 clamp(16px,2vw,24px) var(--fd,var(--fb,system-ui),sans-serif)}.hg-b span{font-size:11.5px;opacity:.7;text-align:center}@keyframes hggrow{from{transform:scaleY(0)}}",
    // donut
    ".hg-donut{display:grid;place-items:center}.hg-donut svg{width:78%;transform:rotate(-90deg)}.hg-dn-bg{fill:none;stroke:var(--hg-ln);stroke-width:14}.hg-dn{fill:none;stroke:var(--hg-a);stroke-width:14;stroke-linecap:round;stroke-dasharray:var(--c);stroke-dashoffset:var(--c);animation:hgring 1.6s cubic-bezier(.2,.8,.2,1) .2s forwards}.hg-dn1{stroke:var(--hg-b);animation-delay:.4s}.hg-dn2{stroke:var(--hg-c);animation-delay:.6s}",
    "@keyframes hgring{to{stroke-dashoffset:calc(var(--c) * (1 - var(--p)))}}.hg-dn-l{position:absolute;bottom:0;left:0;right:0;display:flex;flex-wrap:wrap;justify-content:center;gap:12px;font-size:12px;font-weight:700}.hg-dn-l i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;background:var(--hg-a)}.hg-dl1 i{background:var(--hg-b)}.hg-dl2 i{background:var(--hg-c)}",
    // gauge
    ".hg-gauge{display:flex;flex-direction:column;align-items:center;justify-content:center}.hg-gauge svg{width:86%;overflow:visible}.hg-g-bg{fill:none;stroke:var(--hg-ln);stroke-width:16;stroke-linecap:round}.hg-g-fg{fill:none;stroke:var(--hg-a);stroke-width:16;stroke-linecap:round;stroke-dasharray:252;stroke-dashoffset:252;animation:hggauge 1.8s cubic-bezier(.2,.8,.2,1) .3s forwards}",
    "@keyframes hggauge{to{stroke-dashoffset:calc(252 * (1 - var(--p)))}}.hg-gauge line{stroke:var(--hg-tx);stroke-width:2;opacity:.4}.hg-g-n{transform-origin:100px 110px;transform:rotate(-90deg);animation:hgneedle 1.8s cubic-bezier(.2,.8,.2,1) .3s forwards;fill:var(--hg-tx)}@keyframes hgneedle{to{transform:rotate(calc(-90deg + var(--p) * 180deg))}}",
    ".hg-gauge>b{font:800 clamp(30px,4vw,52px)/1 var(--fd,var(--fb,system-ui),sans-serif);margin-top:4px}.hg-gauge>span{opacity:.7;font-size:14px}",
    // calendar
    ".hg-cal{align-self:center;padding:20px;border-radius:20px;background:var(--hg-sf);border:1px solid var(--hg-ln);box-shadow:var(--hg-sh);aspect-ratio:auto}.hg-cal-h{display:flex;justify-content:space-between;gap:10px;margin-bottom:12px}.hg-cal-h span{font-size:12px;opacity:.7}.hg-cal-g{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center}",
    ".hg-cal-g em{font:700 11px var(--fm,monospace);opacity:.55}.hg-cal-g i{padding:7px 0;border-radius:9px;font-size:12.5px;font-weight:600;background:color-mix(in srgb,var(--hg-tx) 4%,transparent)}.hg-cal-g i.on{background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));animation:hgpop 3s calc(var(--i) * .08s) infinite}@keyframes hgpop{0%,70%,100%{transform:none}80%{transform:scale(1.18)}}",
    // map
    ".hg-map svg{width:100%;height:100%;border-radius:22px;background:color-mix(in srgb,var(--hg-a) 6%,var(--hg-sf));border:1px solid var(--hg-ln)}.hg-road{fill:none;stroke:color-mix(in srgb,var(--hg-tx) 12%,transparent);stroke-width:14;stroke-linecap:round}.hg-route{fill:none;stroke:var(--hg-a);stroke-width:4;stroke-dasharray:6 8;stroke-linecap:round;animation:hgdash 1.2s linear infinite}@keyframes hgdash{to{stroke-dashoffset:-28}}",
    ".hg-pin path{fill:var(--hg-b)}.hg-pin:nth-of-type(2) path{fill:var(--hg-a)}.hg-pin-p{fill:var(--hg-a);opacity:.25;transform-origin:center;animation:hgping 2s calc(var(--i) * .5s) infinite}@keyframes hgping{from{transform:scale(.2);opacity:.6}to{transform:scale(1.6);opacity:0}}",
    ".hg-map-tag{position:absolute;left:50%;top:44%;transform:translateX(-50%);padding:6px 12px;border-radius:99px;background:var(--hg-sf);box-shadow:var(--hg-sh);font-size:12.5px;font-weight:800}",
    // clock
    ".hg-clock{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}.hg-ck{position:relative;width:76%;aspect-ratio:1;border-radius:50%;background:var(--hg-sf);border:10px solid var(--hg-tx);box-shadow:var(--hg-sh)}.hg-ck i{position:absolute;left:50%;top:4%;width:3px;height:8%;margin-left:-1.5px;background:var(--hg-tx);transform-origin:50% 575%;transform:rotate(calc(var(--i) * 30deg));opacity:.7}",
    ".hg-ck em{position:absolute;left:50%;bottom:50%;transform-origin:50% 100%;border-radius:4px;background:var(--hg-tx)}.hg-hh{width:7px;height:24%;margin-left:-3.5px}.hg-mm{width:5px;height:34%;margin-left:-2.5px}.hg-ss{width:2px;height:38%;margin-left:-1px;background:var(--hg-a)!important;transition:transform .3s cubic-bezier(.4,2.2,.5,1)}.hg-ck u{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:var(--hg-a)}.hg-clock>span{font-weight:800}",
    // polaroids
    ".hg-pola{display:grid;place-items:center}.hg-pl{position:absolute;width:44%;padding:10px 10px 34px;background:#fff;color:#222;box-shadow:var(--hg-sh);transform:translate(var(--x),var(--y)) rotate(var(--r));transition:transform .35s,z-index 0s}",
    ".hg-pl:hover{transform:translate(var(--x),-12%) rotate(0) scale(1.08);z-index:5}.hg-pl-p{aspect-ratio:1;background:linear-gradient(150deg,var(--hg-a),var(--hg-b));display:grid;place-items:center;overflow:hidden}.hg-pl:nth-child(2) .hg-pl-p{background:linear-gradient(150deg,var(--hg-b),var(--hg-c))}.hg-pl-p img{width:100%;height:100%;object-fit:cover}.hg-pl-p b{font:800 48px var(--fd,var(--fb,system-ui),sans-serif);color:#fff}.hg-pl span{position:absolute;left:10px;right:10px;bottom:9px;font:600 13px 'Caveat',cursive,var(--fb);text-align:center}",
    // vinyl
    ".hg-vinyl{display:grid;place-items:center}.hg-sleeve{position:absolute;left:4%;width:62%;aspect-ratio:1;background:linear-gradient(150deg,var(--hg-a),var(--hg-b));border-radius:6px;box-shadow:var(--hg-sh);padding:20px;display:flex;flex-direction:column;justify-content:flex-end;color:#fff;z-index:2}.hg-sleeve b{font:800 clamp(18px,2.4vw,30px)/1.05 var(--fd,var(--fb,system-ui),sans-serif)}.hg-sleeve span{opacity:.85;font-size:13px}",
    ".hg-rec{position:absolute;right:4%;width:62%;aspect-ratio:1;border-radius:50%;background:repeating-radial-gradient(#111 0 2px,#1d1d1d 2px 4px);box-shadow:var(--hg-sh);display:grid;place-items:center;animation:hgspin 6s linear infinite;transition:right .5s}.hg-vinyl:hover .hg-rec{animation-duration:1.6s;right:-4%}.hg-lab{width:34%;aspect-ratio:1;border-radius:50%;background:var(--hg-c);display:grid;place-items:center;color:var(--hg-tx);font:800 18px var(--fd,var(--fb,system-ui),sans-serif);box-shadow:inset 0 0 0 6px rgba(0,0,0,.15)}",
    // equaliser
    ".hg-eq{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:10px;padding:10%}.hg-eq-b{display:flex;align-items:flex-end;gap:4%;width:100%;height:56%}.hg-eq-b i{flex:1;height:100%;border-radius:6px 6px 2px 2px;background:linear-gradient(var(--hg-b),var(--hg-a));transform-origin:bottom;animation:hgeq var(--d) ease-in-out calc(var(--i) * -.13s) infinite alternate}@keyframes hgeq{from{transform:scaleY(.15)}to{transform:scaleY(1)}}",
    ".hg-eq>b{font:800 clamp(20px,2.6vw,32px) var(--fd,var(--fb,system-ui),sans-serif)}.hg-eq>span{opacity:.7;font-size:13px;text-align:center}.hg-eq:hover .hg-eq-b i{animation-duration:calc(var(--d) * .45)}",
    // chat
    ".hg-chat{align-self:center;border-radius:22px;background:var(--hg-sf);border:1px solid var(--hg-ln);box-shadow:var(--hg-sh);overflow:hidden;aspect-ratio:auto}.hg-ch-top{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--hg-ln)}.hg-ch-top i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));font-weight:800;font-size:13px}.hg-ch-top span{margin-left:auto;font-size:11px;color:#16a34a;font-weight:700}",
    ".hg-ch-b{padding:14px;display:flex;flex-direction:column;gap:8px;min-height:240px}.hg-ch-b p{margin:0;max-width:78%;padding:9px 13px;border-radius:16px;font-size:13px;opacity:0;transform:translateY(8px) scale(.96);animation:hgup .4s calc(var(--i) * .9s + .3s) forwards}.hg-ch-b .hg-them{background:color-mix(in srgb,var(--hg-tx) 7%,var(--hg-sf));border-bottom-left-radius:4px}.hg-ch-b .hg-me{align-self:flex-end;background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));border-bottom-right-radius:4px}",
    ".hg-typing{display:flex;gap:4px}.hg-typing i{width:7px;height:7px;border-radius:50%;background:currentColor;animation:hgdot 1s infinite}.hg-typing i:nth-child(2){animation-delay:.15s}.hg-typing i:nth-child(3){animation-delay:.3s}@keyframes hgdot{50%{opacity:.3;transform:translateY(-3px)}}",
    // notifications
    ".hg-notify{display:flex;flex-direction:column;justify-content:center;gap:10px;padding:6%}.hg-nt{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:color-mix(in srgb,var(--hg-sf) 92%,transparent);border:1px solid var(--hg-ln);box-shadow:var(--hg-sh);opacity:0;transform:translateX(30px);animation:hgin2 .6s calc(var(--i) * .6s + .3s) cubic-bezier(.2,.8,.2,1) forwards;transition:transform .2s}",
    ".hg-nt:hover{transform:translateX(-6px)}.hg-nt>i{flex:none;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));font-weight:800;font-size:13px}.hg-nt:nth-child(even)>i{background:var(--hg-b)}.hg-nt div{display:flex;flex-direction:column;min-width:0}.hg-nt b{font-size:13px}.hg-nt span{font-size:12.5px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hg-nt em{margin-left:auto;font-size:11px;opacity:.55}@keyframes hgin2{to{opacity:1;transform:none}}",
    // code
    ".hg-code{align-self:center;border-radius:16px;background:#0F1420;color:#D8DEE9;box-shadow:var(--hg-sh);overflow:hidden;aspect-ratio:auto}.hg-cd-bar{display:flex;align-items:center;gap:6px;padding:10px 12px;background:rgba(255,255,255,.05)}.hg-cd-bar i{width:10px;height:10px;border-radius:50%;background:#FF5F57}.hg-cd-bar i:nth-child(2){background:#FEBC2E}.hg-cd-bar i:nth-child(3){background:#28C840}.hg-cd-bar span{margin-left:8px;font-size:12px;opacity:.6}",
    ".hg-code pre{margin:0;padding:16px 16px 20px;font:500 clamp(11.5px,1.2vw,14px)/1.8 var(--fm,monospace);white-space:pre-wrap}.hg-code code{display:block;opacity:0;animation:hgup .4s calc(var(--i) * .35s + .3s) forwards}.hg-code code em{display:inline-block;width:2em;opacity:.35}.hg-code .hg-k{color:color-mix(in srgb,var(--hg-a) 60%,#fff)}.hg-code .hg-s{color:#A6E3A1}",
    // words / columns / rotator
    ".hg-words span{position:absolute;left:var(--x);top:var(--y);font:800 calc(var(--s) * clamp(14px,1.7vw,22px)) var(--fd,var(--fb,system-ui),sans-serif);color:var(--hg-a);white-space:nowrap;animation:hgfloat 6s calc(var(--i) * -.7s) ease-in-out infinite alternate;transition:transform .25s,color .25s;cursor:default}.hg-words span:nth-child(3n+2){color:var(--hg-b)}.hg-words span:nth-child(3n){color:var(--hg-tx);opacity:.75}.hg-words span:hover{transform:scale(1.3);color:var(--hg-c)}",
    "@keyframes hgfloat{from{translate:0 -6px}to{translate:6px 8px}}",
    ".hg-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;overflow:hidden;mask:linear-gradient(transparent,#000 14%,#000 86%,transparent)}.hg-col>div{display:flex;flex-direction:column;gap:10px;animation:hgfeed 14s linear infinite}.hg-col.up>div{animation-direction:reverse}.hg-cols:hover .hg-col>div{animation-play-state:paused}",
    ".hg-col span{padding:16px 12px;border-radius:14px;background:color-mix(in srgb,var(--hg-a) 10%,var(--hg-sf));border:1px solid var(--hg-ln);font-weight:800;font-size:14px;text-align:center}.hg-col:nth-child(2) span{background:color-mix(in srgb,var(--hg-b) 14%,var(--hg-sf))}",
    ".hg-rot{display:flex;flex-direction:column;justify-content:center;padding:8%;gap:8px;overflow:hidden}.hg-rot span{font:700 13px var(--fm,monospace);letter-spacing:.16em;text-transform:uppercase;opacity:.65}.hg-rot b{font:900 clamp(34px,6vw,84px)/.95 var(--fd,var(--fb,system-ui),sans-serif);color:var(--hg-a);transition:transform .32s,opacity .32s;overflow-wrap:anywhere}.hg-rot b.out{transform:translateY(-40%);opacity:0}.hg-rot i{display:block;width:40%;height:8px;border-radius:5px;background:var(--hg-b)}",
    // cube
    ".hg-cube{display:grid;place-items:center;perspective:900px;cursor:grab;touch-action:none}.hg-cube:active{cursor:grabbing}.hg-cu{position:relative;width:46%;aspect-ratio:1;transform-style:preserve-3d}.hg-cf{position:absolute;inset:0;display:grid;place-items:center;padding:12px;text-align:center;border-radius:14px;background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));font:800 clamp(14px,1.8vw,22px)/1.1 var(--fd,var(--fb,system-ui),sans-serif);border:1px solid rgba(255,255,255,.3);backface-visibility:hidden}",
    ".hg-cu{container-type:inline-size}.hg-front{transform:translateZ(50cqw)}.hg-back{transform:rotateY(180deg) translateZ(50cqw);background:var(--hg-b);color:#fff}.hg-right{transform:rotateY(90deg) translateZ(50cqw);background:var(--hg-b);color:#fff}.hg-left{transform:rotateY(-90deg) translateZ(50cqw);background:color-mix(in srgb,var(--hg-a) 70%,#000)}.hg-top{transform:rotateX(90deg) translateZ(50cqw);background:color-mix(in srgb,var(--hg-b) 70%,#000);color:#fff}.hg-bottom{transform:rotateX(-90deg) translateZ(50cqw)}",
    // tiles
    ".hg-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:4%;perspective:800px}.hg-tl{aspect-ratio:1}.hg-tl-in{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .6s;animation:hgflip 9s calc(var(--i) * .5s) infinite}.hg-tl:hover .hg-tl-in{transform:rotateY(180deg);animation:none}",
    ".hg-tl-in span{position:absolute;inset:0;display:grid;place-items:center;border-radius:14px;backface-visibility:hidden;text-align:center;padding:6px}.hg-tl-in .hg-tl-f{background:color-mix(in srgb,var(--hg-a) calc(30% + var(--i) * 7%),var(--hg-sf));color:var(--hg-tx);font:900 clamp(24px,3.4vw,44px) var(--fd,var(--fb,system-ui),sans-serif)}.hg-tl-in .hg-tl-b{background:var(--hg-a);color:var(--on-c1,var(--on-accent,#fff));transform:rotateY(180deg);font-weight:800;font-size:12.5px}",
    "@keyframes hgflip{0%,40%{transform:none}50%,90%{transform:rotateY(180deg)}100%{transform:none}}",
    // receipt
    ".hg-receipt{display:grid;place-items:start center;overflow:hidden}.hg-rc{width:66%;background:#fff;color:#222;padding:20px 18px 26px;font:500 13px/1.6 var(--fm,monospace);box-shadow:var(--hg-sh);animation:hgprint 2.6s steps(14) both;clip-path:polygon(0 0,100% 0,100% 100%,96% 98%,92% 100%,88% 98%,84% 100%,80% 98%,76% 100%,72% 98%,68% 100%,64% 98%,60% 100%,56% 98%,52% 100%,48% 98%,44% 100%,40% 98%,36% 100%,32% 98%,28% 100%,24% 98%,20% 100%,16% 98%,12% 100%,8% 98%,4% 100%,0 98%)}",
    ".hg-rc>b{display:block;text-align:center;font-size:16px}.hg-rc>span{display:block;text-align:center;opacity:.6;font-size:11px}.hg-rc hr{border:0;border-top:1px dashed #999;margin:10px 0}.hg-rc p{display:flex;justify-content:space-between;gap:10px;margin:0}.hg-rc p em{color:var(--hg-a);font-weight:700}.hg-bc{height:34px;margin-top:12px;background:repeating-linear-gradient(90deg,#222 0 2px,transparent 2px 4px,#222 4px 5px,transparent 5px 8px)}@keyframes hgprint{from{transform:translateY(-100%)}}",
    // badge
    ".hg-badge{display:flex;flex-direction:column;align-items:center}.hg-strap{width:26px;height:22%;background:linear-gradient(90deg,var(--hg-a),color-mix(in srgb,var(--hg-a) 70%,#000));border-radius:3px}.hg-card{width:52%;margin-top:-6px;border-radius:18px;background:var(--hg-sf);border:1px solid var(--hg-ln);box-shadow:var(--hg-sh);padding:0 18px 18px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;transform-origin:50% -40%;transform:rotate(var(--sw,0deg));transition:transform .5s cubic-bezier(.3,1.6,.5,1);animation:hgsway 5s ease-in-out infinite}",
    ".hg-badge:hover .hg-card{animation:none}@keyframes hgsway{0%,100%{rotate:-2deg}50%{rotate:2deg}}.hg-card-h{width:30%;height:10px;border-radius:0 0 8px 8px;background:var(--hg-ln)}.hg-av{width:52%;aspect-ratio:1;border-radius:50%;margin-top:12px;overflow:hidden;background:linear-gradient(150deg,var(--hg-a),var(--hg-b));display:grid;place-items:center;color:#fff;font:800 32px var(--fd,var(--fb,system-ui),sans-serif)}.hg-av img{width:100%;height:100%;object-fit:cover}.hg-card>b{font:800 18px var(--fd,var(--fb,system-ui),sans-serif)}.hg-card>span{font-size:12.5px;opacity:.7}.hg-card .hg-bc{width:80%;height:22px;background:repeating-linear-gradient(90deg,var(--hg-tx) 0 2px,transparent 2px 4px,var(--hg-tx) 4px 5px,transparent 5px 8px);opacity:.6}",
    // notes
    ".hg-notes{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-content:center;padding:6%}.hg-nn{aspect-ratio:1;padding:12px;background:#FFF2A1;color:#222;box-shadow:0 14px 22px -14px rgba(0,0,0,.55);transform:rotate(var(--r));display:flex;align-items:center;justify-content:center;text-align:center;transition:transform .25s;animation:hgwig 4s calc(var(--i) * -.6s) ease-in-out infinite}",
    ".hg-nn:nth-child(3n+2){background:color-mix(in srgb,var(--hg-b) 30%,#fff)}.hg-nn:nth-child(3n){background:color-mix(in srgb,var(--hg-a) 26%,#fff)}.hg-nn b{font:700 clamp(13px,1.5vw,17px)/1.2 'Caveat',var(--fb,cursive)}.hg-nn:hover{transform:scale(1.08) rotate(0);animation:none;z-index:2}@keyframes hgwig{50%{translate:0 -4px}}",
    ".hg-radar canvas{border-radius:50%}",
    // the templates' picture box when it holds a graphic: no frame, crop or tint of its own; "none" centres the hero text
    ".hero-gfx{background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important;aspect-ratio:auto!important;height:auto!important;padding:0!important;outline:0!important;transform:none!important;clip-path:none!important;border-radius:0!important}.hero-gfx::before,.hero-gfx::after{display:none!important}.hero-gfx>.hg{max-width:560px;margin-inline:auto}.hero-gfx{width:100%!important}html:is([data-layout=typeonly],[data-layout=centretype],[data-layout=minimal]):not([data-hero-art=none]) .hero .hero-gfx{display:block!important}@media (min-width:981px){html[data-layout=poster] .hero.has-gfx .hero-in{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:clamp(24px,4vw,56px);align-items:center}html[data-layout=poster] .hero.has-gfx .hero-media{order:0}html[data-layout=overlap] .hero.has-gfx .hero-media{grid-column:8/13}}",
    ".hero-solo .hero-in,.hero-solo .hxw,.hero-solo .hero-grid{grid-template-columns:1fr!important;justify-items:center}.hero-solo :is(.hero-text,.htx,.h-text,.tx){text-align:center;margin-inline:auto;max-width:860px}.hero-solo :is(.cta-row,.cta,.h-cta,.badges,.h-meta,.ev-meta){justify-content:center}",
    "@media (prefers-reduced-motion:reduce){.hg *{animation:none!important;opacity:1!important;transform:none}.hg-dn{stroke-dashoffset:calc(var(--c) * (1 - var(--p)))}.hg-g-fg{stroke-dashoffset:calc(252 * (1 - var(--p)))}}",
  ].join("\n");
  function style() { if (typeof document === "undefined" || document.getElementById("hg-css")) return; var s = document.createElement("style"); s.id = "hg-css"; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
  style();
  /** The graphic a site asked for: a known id, "none" (no picture: the hero text alone, centred), or "" (its picture). */
  function pick(id) { id = String(id || ""); return id === "none" || R[id] ? id : ""; }
  /** The hero's picture box holding a graphic (the template's own class names), with click-to-edit on the setting. */
  function block(id, data, cls, edit) { return '<div class="' + (cls || "hero-media") + ' hero-gfx" data-edit="' + (edit || "hero.graphic") + '">' + render(id, data) + "</div>"; }
  // Graphics are drawn into the page by the templates (and again on every edit): start the moving ones as they arrive.
  if (typeof document !== "undefined" && "MutationObserver" in G) {
    var queued = 0, kick = function () { queued = 0; mount(document); try { inkWords(document); } catch (e) { /* the words keep their colours */ } };
    new MutationObserver(function () { if (!queued) { queued = 1; (G.requestAnimationFrame || setTimeout)(kick); } }).observe(document.documentElement, { childList: true, subtree: true });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", kick); else kick();
  }
  /** The graphic a theme opens with, so every theme shows a different one: spread over all of them by the theme's id.
   *  `first`: graphics a template has of its own (the portfolio's five). `skip`: ones that can't be drawn now (no picture). */
  function themePick(themeId, first, skip) {
    var pool = (first || []).concat(LIST.map(function (x) { return x[0]; })), id = String(themeId || ""), h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    for (var k = 0; k < pool.length; k++) { var g = pool[(h + k) % pool.length]; if (!skip || skip.indexOf(g) < 0) return g; }
    return pool[0] || "";
  }
  G.SiteHeroGfx = { list: LIST, has: has, render: render, mount: mount, pick: pick, block: block, themePick: themePick };
})();
