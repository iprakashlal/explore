/* Real and natural looks, shared by every template (synced as assets/natural.js; the Studio imports it too).
   - Real photos instead of drawn art: the site's own photo set (content.photos, found by the Studio with the owner's Unsplash or
     Pexels key and written into its empty picture slots) replaces element-pack drawings and drawn placeholder pictures.
   - Natural backgrounds instead of gradient meshes and blobs: plain, a soft tint, paper, linen, stone, or a dimmed photo.
   - No floating shapes, blobs, mesh glows or abstract moving backgrounds: older settings map to the nearest natural one.
   - Light pages on mobile data: pictures load lazily and decode off the main thread; photos fade in, the hero photo zooms slowly.
   - Photographers are credited in the footer (Unsplash asks for it; Pexels appreciates it).
   - Words and borders always read on what is behind them, in every theme: a text colour that would vanish on the page
     colour is swapped for the theme's own dark (or light) colour before the theme is applied, and once the page is
     drawn any words still lost on a plain-coloured box (a light card on a dark page, a pale panel) are turned the
     same way. Words over photos and gradients are left alone (their background can't be known).
   Source of truth: src/fx/natural.js. */
(function () {
  "use strict";
  var G = typeof window !== "undefined" ? window : globalThis;
  if (G.SiteNatural) return;
  /** Loaded by a site's page (a script tag), not bundled into the Studio. */
  var SITE = typeof document !== "undefined" && !!document.currentScript && /natural\.js/.test(document.currentScript.src || "");

  /** The natural backgrounds every template understands (html[data-pattern]). */
  var PATTERNS = ["none", "tint", "paper", "linen", "stone", "photo", "blockprint", "madhubani", "warli", "kolam", "paisley", "jaali", "temple", "truckart", "bandhani"];
  var PATTERN_MAP = { mesh: "tint", glass: "tint", aurora: "tint", rings: "tint", grain: "paper", noise: "paper", dots: "paper", grid: "paper", cross: "paper", topo: "paper", lines: "linen", columns: "linen", diagonal: "linen", waves: "linen", gingham: "linen", stripes: "linen", checker: "linen", terrazzo: "stone", tiles: "stone", deco: "paper", leaves: "paper" };
  /** Hero picture shapes that were blobs become an arch: a natural frame for a photo. */
  var ART_MAP = { blob: "arch", organic: "arch" };
  /** Moving backgrounds that are abstract shapes or gradients; the natural ones (sand, dunes, fireflies, ripples, petals) stay. */
  var ABSTRACT_BG = /^(motion|synth|liquid|terrain|aurora|stars|flow|silk|bubbles|rain|hex|orbit|warp|sandlogo|midnight|blueprint|midnightdraft)$/;
  var OVERLAY_OFF = /^(aurora|scanlines|halftone|grid)$/;
  /** The portfolio's drawn hero graphics; a natural one takes their place (work photos, else the name as type). */
  var DRAWN_GRAPHIC = /^(|elements|orb|rings|dots|blob|lines)$/;

  /** A theme with only natural settings (a copy; older values map to their nearest natural one). */
  function theme(t) {
    if (!t || typeof t !== "object") return t;
    var o = {}; for (var k in t) o[k] = t[k];
    var p = String(o.pattern == null ? "" : o.pattern);
    if (PATTERNS.indexOf(p) < 0) o.pattern = p === "" ? "none" : PATTERN_MAP[p] || "paper";
    if (ART_MAP[o.heroArt]) o.heroArt = ART_MAP[o.heroArt];
    // Floating decorative shapes (solid, outlined, blurred blobs) are gone; the restaurant's small title flourishes are line drawings and stay.
    if (o.ornament === "solid" || o.ornament === "outline" || o.ornament === "soft") o.ornament = "none";
    if (OVERLAY_OFF.test(String(o.overlay || ""))) o.overlay = "none";
    if (o.herofx === "float") o.herofx = "breathe";
    // Drawn (non-natural) moving backgrounds are off unless the owner picked one since they came back to the list
    // (animBgPicked, set by the editor); one saved from before stays off.
    if (ABSTRACT_BG.test(String(o.animBg || "-")) && o.animBgPicked !== 2) o.animBg = "";
    // A moving background a theme brought (animBgFrom: that theme's id) goes when the site moves to another theme; one the
    // owner picked in the list (which clears animBgFrom) stays.
    if (o.animBgFrom && o.animBgFrom !== o.preset) { o.animBg = ""; o.animBgFrom = ""; }
    // The portfolio's drawn layers: blueprint grid, corner glow, line network, 3D shapes and floating solids.
    ["showGrid", "showGlow", "showNetwork", "show3D", "showSolids"].forEach(function (k) { if (k in o) o[k] = false; });
    if (SITE) { readable(o); guardSoon(); } // on a site's own pages only: the Studio keeps the colours as chosen
    return o;
  }

  // ---- Words and borders that read on their background -------------------------------------------------------
  /** "#rgb", "#rrggbb", "rgb(…)", "rgba(…)" or "color(srgb …)" as [r, g, b, alpha]; null when it is none of these. */
  function rgba(v) {
    v = String(v == null ? "" : v).trim(); var m;
    if ((m = /^#([0-9a-f]{3})$/i.exec(v))) return [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16), 1];
    if ((m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v))) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), m[2] ? parseInt(m[2], 16) / 255 : 1];
    if ((m = /^rgba?\(([^)]+)\)$/i.exec(v))) { var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return p.length >= 3 && !p.slice(0, 3).some(isNaN) ? [p[0], p[1], p[2], p.length > 3 && !isNaN(p[3]) ? p[3] : 1] : null; }
    if ((m = /^color\(srgb\s+([^)]+)\)$/i.exec(v))) { var q = m[1].split(/[\s\/]+/).filter(Boolean).map(parseFloat); return q.length >= 3 && !q.slice(0, 3).some(isNaN) ? [q[0] * 255, q[1] * 255, q[2] * 255, q.length > 3 && !isNaN(q[3]) ? q[3] : 1] : null; }
    return null;
  }
  function lum(c) { var f = function (n) { n /= 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function hex(c) { return "#" + [0, 1, 2].map(function (i) { return Math.max(0, Math.min(255, Math.round(c[i]))).toString(16).padStart(2, "0"); }).join("").toUpperCase(); }
  function mix(a, b, w) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * w; }).concat([1]); }
  var INK = [16, 20, 28, 1], PAPER = [255, 255, 255, 1], PAL = [];
  /** The colour to write on `bg`: the theme's own colour that reads best there, else near-black or white. */
  function pick(bg) {
    var best = null, br = 0; PAL.forEach(function (c) { var r = ratio(c, bg); if (r > br) { br = r; best = c; } });
    return best && br >= 4.5 ? best : lum(bg) > 0.3 ? INK : PAPER;
  }
  /** The theme's text, secondary text and border colours, changed only where they would not show on the page colour. */
  function readable(o) {
    var bg = rgba(o.bg); PAL = ["text", "deep", "surface", "bg"].map(function (k) { return rgba(o[k]); }).filter(function (c) { return c && c[3] === 1; });
    if (!bg) return;
    var tx = rgba(o.text); if (!tx || ratio(tx, bg) < 3) { tx = pick(bg); o.text = hex(tx); }
    var so = rgba(o.soft); if ("soft" in o && (!so || ratio(so, bg) < 2)) o.soft = hex(mix(tx, bg, 0.32));
    var li = rgba(o.line); if ("line" in o && li && ratio(li, bg) < 1.06) o.line = hex(mix(tx, bg, 0.8));
  }

  /** What is behind an element: the nearest plain colour up the tree. null when a picture, a video or anything
   *  layered sits there instead (words over those are the design's own business). */
  function behind(el, memo) {
    var chain = [], out = null, n = el;
    while (n && n.nodeType === 1) {
      if (memo.has(n)) { out = memo.get(n); break; }
      chain.push(n);
      var cs = getComputedStyle(n), root = n === document.documentElement || n === document.body, img = cs.backgroundImage || "none", c = rgba(cs.backgroundColor);
      if (!root && (cs.position === "absolute" || cs.position === "fixed") && !(c && c[3] >= 0.9)) { out = null; break; }
      if (!root && img !== "none" && !(/^url\(["']?data:image\/svg[^)]*\)$/i.test(img) && c && c[3] >= 0.9)) { out = null; break; } // a photo or a gradient: unknown (a drawn pattern over a plain colour is that colour)
      if (!root && n.querySelector(":scope > img, :scope > video, :scope > canvas, :scope > picture") && [].some.call(n.children, function (k) { return /^(IMG|VIDEO|CANVAS|PICTURE)$/.test(k.tagName) && /absolute|fixed/.test(getComputedStyle(k).position); })) { out = null; break; }
      if (c && c[3] >= 0.9) { out = c; break; }
      if (c && c[3] > 0.25 && !root) { out = null; break; } // a see-through tint: what shows is a blend
      if (n === document.documentElement) { out = rgba(n.style.background) || PAPER; break; }
      n = n.parentElement;
    }
    chain.forEach(function (k) { memo.set(k, out); });
    return out;
  }
  var guardT = 0, guardAt = 0, watching = false;
  /** One pass over the drawn page: words (and the colours a box hands to what is inside it) that do not show on the
   *  plain colour behind them are turned to the theme's dark or light colour. Earlier turns are undone first, so a
   *  theme change starts clean. */
  function guard() {
    guardT = 0; guardAt = Date.now();
    if (typeof document === "undefined" || !document.body) return;
    [].forEach.call(document.querySelectorAll("[data-ink]"), function (el) { el.style.removeProperty("color"); el.style.removeProperty("--text"); el.style.removeProperty("--soft"); el.style.removeProperty("--line"); el.removeAttribute("data-ink"); });
    // Turning a box's words also turns what its children inherit, so a child with a colour of its own (a dark chip
    // inside a light card) is looked at again: up to three rounds, each adding to the last.
    for (var round = 0; round < 3; round++) if (!guardRound()) break;
  }
  function guardRound() {
    var memo = new WeakMap(), todo = [], all = document.body.getElementsByTagName("*"), max = Math.min(all.length, 9000);
    for (var i = 0; i < max; i++) {
      var el = all[i], tag = el.tagName;
      if (/^(SCRIPT|STYLE|OPTION|SVG|PATH|IMG|VIDEO|CANVAS|BR|HR|INPUT|TEXTAREA|SELECT|IFRAME)$/i.test(tag) || el.namespaceURI !== "http://www.w3.org/1999/xhtml") continue;
      var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") continue;
      var own = rgba(cs.backgroundColor), words = false;
      for (var k = el.firstChild; k; k = k.nextSibling) if (k.nodeType === 3 && /\S/.test(k.nodeValue)) { words = true; break; }
      var box = own && own[3] >= 0.9 && el !== document.body && !!el.firstElementChild;
      if (!words && !box) continue;
      var col = rgba(cs.color); if (!col || col[3] < 0.5) continue;                       // clipped or hidden words: left alone
      if (cs.webkitTextFillColor && rgba(cs.webkitTextFillColor) && rgba(cs.webkitTextFillColor)[3] < 0.5) continue;
      var bg = behind(el, memo); if (!bg) continue;
      if (ratio(col, bg) >= 1.8) continue;                                                 // soft and accent-coloured words are the design's choice; only lost ones are turned
      if (words && cs.textShadow && cs.textShadow !== "none") continue;                   // lit or outlined lettering reads by its shadow
      todo.push([el, pick(bg), bg, box]);
    }
    todo.forEach(function (t) {
      var el = t[0], c = hex(t[1]);
      el.style.setProperty("color", c, "important");
      if (t[3]) { el.style.setProperty("--text", c); el.style.setProperty("--soft", hex(mix(t[1], t[2], 0.32))); el.style.setProperty("--line", hex(mix(t[1], t[2], 0.8))); }
      el.setAttribute("data-ink", "");
    });
    return todo.length;
  }
  /** Runs the pass once the page has been drawn, and again when new parts are added to it. */
  function guardSoon() {
    if (typeof document === "undefined" || typeof requestAnimationFrame === "undefined") return;
    if (!watching && document.body && typeof MutationObserver !== "undefined") { watching = true;
      new MutationObserver(function () { if (!guardT) guardT = setTimeout(guard, Math.max(350, 900 - (Date.now() - guardAt))); }).observe(document.body, { childList: true, subtree: true }); }
    clearTimeout(guardT); guardT = setTimeout(guard, 120);
  }

  var C0 = null, PH = [];
  /** The site's photo set: a photo for any seed (number or words), or "" when the site has none. */
  function photo(key) {
    if (!PH.length) return "";
    var i; if (typeof key === "number") i = key; else { var h = 0, s = String(key == null ? "" : key); for (var j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) >>> 0; i = h; }
    return PH[((i % PH.length) + PH.length) % PH.length].url || "";
  }
  var isDrawn = function (u) { return /^data:image\/svg\+xml/i.test(String(u || "")); };

  /** Makes the content natural before a template draws it: the theme's settings, the portfolio's hero graphic, section patterns,
   *  and drawn placeholder pictures swapped for the site's photos. Called at the start of each template's render(). */
  function content(C) {
    if (!C || typeof C !== "object") return C;
    C0 = C; PH = C.photos && Array.isArray(C.photos.list) ? C.photos.list.filter(function (x) { return x && x.url; }) : [];
    if (C.theme) { var n = theme(C.theme); for (var k in n) C.theme[k] = n[k]; }
    if (C.hero && typeof C.hero === "object" && "graphic" in C.hero && DRAWN_GRAPHIC.test(String(C.hero.graphic || ""))) {
      var work = (C.work && C.work.items) || [];
      C.hero.graphic = work.some(function (w) { return w && w.image && w.image.url; }) ? "cards" : "monogram";
    }
    if (C.sectionBg && typeof C.sectionBg === "object") for (var s in C.sectionBg) { var b = C.sectionBg[s]; if (b && b.pattern === "mesh") b.pattern = "grain"; if (b && ABSTRACT_BG.test(String(b.anim || "-")) && b.animPicked !== 2) b.anim = ""; }
    if (PH.length) { var i = 0; walk(C, function (o) { if (isDrawn(o.url)) o.url = photo(i++); }); }
    patchMotifs();
    schedule();
    return C;
  }
  function walk(o, f, d) {
    if (!o || typeof o !== "object" || (d || 0) > 8) return;
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) walk(o[i], f, (d || 0) + 1); return; }
    if (typeof o.url === "string") f(o);
    for (var k in o) if (k !== "photos" && o[k] && typeof o[k] === "object") walk(o[k], f, (d || 0) + 1);
  }

  /** Element-pack drawings (assets/motifs.js) become the site's photos, or a plain natural surface when it has none. */
  function patchMotifs() {
    var M = G.SiteMotifs; if (!M || M.__natural) return;
    M.__natural = true;
    var baseSvg = M.svg;
    M.svg = function (pack, key, title, gloss) {
      // An element pack the owner picked (theme.motifPicked, set by the editor) shows as itself.
      if (C0 && C0.theme && C0.theme.motifPicked === 2 && pack !== "geometric") return baseSvg(pack, key, title, gloss);
      var u = photo(key);
      return u ? '<img class="nat-ph" src="' + u.replace(/"/g, "&quot;") + '" alt="" loading="lazy" decoding="async">' : '<span class="nat-plain" aria-hidden="true"></span>';
    };
    var base = M.photo;
    // (A picked photo, clip or custom pack's own pictures come first.)
    M.photo = function (pack, key, w) { var own = C0 && C0.theme && C0.theme.motifPicked === 2 && M.media && M.media[pack]; return (own ? "" : photo(key)) || base(pack, key, w); };
  }

  /* ---------------- Indian art-style patterns ----------------
     Hand-drawn repeat tiles after India's own crafts: Jaipur block print, Madhubani, Warli, kolam, paisley (buta), Mughal
     jaali, temple arches, truck art and bandhani. One colour each, so they take the theme's colour: as a mask behind the
     whole page (html[data-pattern]) and, through art(), as a section's still pattern (assets/fx.js). */
  var ART_NAMES = { blockprint: "Block print (Jaipur buti)", madhubani: "Madhubani fish and borders", warli: "Warli dancers", kolam: "Kolam dots and loops", paisley: "Paisley (buta)", jaali: "Jaali lattice", temple: "Temple arches", truckart: "Truck art", bandhani: "Bandhani dots" };
  function rr(n) { return Math.round(n * 10) / 10; }
  function petals(x, y, n, len, wid, F, rot) { var o = ""; for (var i = 0; i < n; i++) o += "<ellipse cx='" + rr(x) + "' cy='" + rr(y - len) + "' rx='" + wid + "' ry='" + len + "' transform='rotate(" + rr((rot || 0) + i * 360 / n) + " " + rr(x) + " " + rr(y) + ")' " + F + "/>"; return o; }
  function tile(name, S, F, H) {
    var o = "", i, x, sw = function (w) { return S.replace("stroke-width='1.6'", "stroke-width='" + w + "'"); };
    switch (name) {
      case "blockprint": {
        var buti = function (x, y) { return petals(x, y, 6, 4.4, 2.5, H) + "<circle cx='" + x + "' cy='" + y + "' r='2.2' " + F + "/><ellipse cx='" + (x + 8) + "' cy='" + (y + 8) + "' rx='3.6' ry='1.5' transform='rotate(45 " + (x + 8) + " " + (y + 8) + ")' " + H + "/><ellipse cx='" + (x - 8) + "' cy='" + (y + 8) + "' rx='3.6' ry='1.5' transform='rotate(-45 " + (x - 8) + " " + (y + 8) + ")' " + H + "/>"; };
        return [56, 56, buti(14, 13) + buti(42, 41) + "<circle cx='42' cy='13' r='1.3' " + F + "/><circle cx='14' cy='41' r='1.3' " + F + "/>"];
      }
      case "madhubani":
        o = "<path d='M0 3h84M0 9h84M0 81h84M0 87h84' " + S + "/>";
        for (i = 0; i < 84; i += 7) o += "<path d='M" + i + " 3l3.5 6 3.5-6M" + i + " 81l3.5 6 3.5-6' " + sw(1) + "/>";
        o += "<path d='M16 45C28 31 48 31 58 45C48 59 28 59 16 45Z' " + S + "/><path d='M58 45l12-10-2 10 2 10z' " + S + "/><circle cx='24' cy='43' r='2' " + F + "/>";
        o += "<path d='M32 38q4 7 0 14M39 36q4 9 0 18M46 38q3 7 0 14' " + sw(1.1) + "/><path d='M21 50q4 3 8 1' " + sw(1.1) + "/>";
        return [84, 90, o];
      case "warli":
        for (i = 0; i < 3; i++) {
          x = 15 + i * 30;
          o += "<circle cx='" + x + "' cy='9' r='3.4' " + F + "/><path d='M" + (x - 5.5) + " 14h11l-5.5 9zM" + x + " 23l-5.5 9h11z' " + F + "/>";
          o += "<path d='M" + (x - 3) + " 32l-3.5 9M" + (x + 3) + " 32l3.5 9M" + (x - 5) + " 16l-10 7M" + (x + 5) + " 16l10 7' " + S + "/>";
        }
        for (i = 3; i < 90; i += 6) o += "<circle cx='" + i + "' cy='47' r='.9' " + F + "/>";
        return [90, 52, o];
      case "kolam":
        o = "<path d='M20 2C27 10 30 13 38 20C30 27 27 30 20 38C13 30 10 27 2 20C10 13 13 10 20 2Z' " + S + "/>";
        o += "<path d='M0 11A11 11 0 0 0 11 0M29 0A11 11 0 0 0 40 11M40 29A11 11 0 0 0 29 40M11 40A11 11 0 0 0 0 29' " + S + "/>";
        o += "<circle cx='20' cy='20' r='1.8' " + F + "/><circle cx='0' cy='0' r='1.8' " + F + "/><circle cx='40' cy='0' r='1.8' " + F + "/><circle cx='0' cy='40' r='1.8' " + F + "/><circle cx='40' cy='40' r='1.8' " + F + "/>";
        o += "<circle cx='20' cy='0' r='1.1' " + F + "/><circle cx='0' cy='20' r='1.1' " + F + "/><circle cx='40' cy='20' r='1.1' " + F + "/><circle cx='20' cy='40' r='1.1' " + F + "/>";
        return [40, 40, o];
      case "paisley": {
        var buta = function (x, y) { return "<g transform='translate(" + x + " " + y + ") rotate(-24)'><path d='M0 15C-12 9-12-9 0-14C9-17 15-7 10 0C7 4 2 2 3-2' " + S + "/><path d='M0 9C-7 5-7-5 0-8C4-9 7-5 5-2' " + sw(1.1) + "/><circle cx='-1' cy='3' r='1.6' " + F + "/>" + "<circle cx='-9' cy='15' r='1' " + F + "/><circle cx='-4' cy='19' r='1' " + F + "/></g>"; };
        return [64, 64, buta(20, 22) + buta(52, 54) + buta(-12, 54) + buta(52, -10) + buta(-12, -10)];
      }
      case "jaali":
        o = "<path d='M14 14h12v12H14zM20 11.5l8.5 8.5-8.5 8.5-8.5-8.5z' " + S + "/>";
        o += "<path d='M20 0v11.5M20 28.5V40M0 20h11.5M28.5 20H40M0 0l14 14M40 0L26 14M0 40l14-14M40 40L26 26' " + S + "/><circle cx='20' cy='20' r='1.5' " + F + "/>";
        return [40, 40, o];
      case "temple":
        o = "<path d='M7 66V34C7 26 13 24 15 20C17 14 23 12 25 8Q31 1 37 8C39 12 45 14 47 20C49 24 55 26 55 34V66' " + S + "/>";
        o += "<path d='M14 66V36C14 31 18 29 20 26C22 21 27 19 29 16Q31 13 33 16C35 19 40 21 42 26C44 29 48 31 48 36V66' " + sw(1) + "/>";
        o += "<path d='M31 22v8' " + S + "/><circle cx='31' cy='33' r='2.4' " + F + "/><circle cx='31' cy='3' r='1.6' " + F + "/>";
        return [62, 72, "<g transform='translate(0 5)'>" + o + "</g>"];
      case "truckart":
        o = "<path d='M0 9l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6' " + sw(2.2) + "/><path d='M0 44h48' " + S + " stroke-dasharray='2 4'/>";
        o += petals(24, 27, 8, 5.4, 2.6, H) + "<circle cx='24' cy='27' r='3' " + F + "/><circle cx='5' cy='27' r='2.2' " + F + "/><circle cx='43' cy='27' r='2.2' " + F + "/>";
        return [48, 48, o];
      case "bandhani": {
        var dots = function (x, y) { return "<circle cx='" + x + "' cy='" + (y - 3.6) + "' r='1.5' " + F + "/><circle cx='" + (x + 3.6) + "' cy='" + y + "' r='1.5' " + F + "/><circle cx='" + x + "' cy='" + (y + 3.6) + "' r='1.5' " + F + "/><circle cx='" + (x - 3.6) + "' cy='" + y + "' r='1.5' " + F + "/>"; };
        return [28, 28, dots(7, 7) + dots(21, 21)];
      }
    }
    return null;
  }
  /** A pattern tile as a CSS url() in colour c (default black, for masks); alpha dims it. "" for an unknown name. */
  function art(name, c, alpha) {
    c = String(c || "#000"); var S = "fill='none' stroke='" + c + "' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'", F = "fill='" + c + "'", H = "fill='" + c + "' fill-opacity='.55'";
    var t = tile(name, S, F, H); if (!t) return "";
    return "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + t[0] + "' height='" + t[1] + "' viewBox='0 0 " + t[0] + " " + t[1] + "'><g opacity='" + (alpha == null ? 1 : alpha) + "'>" + t[2] + "</g></svg>") + "\")";
  }
  // Painted as the body's own background (a layer behind it would sit under a template's page colour), in the theme's colour.
  function artCss() {
    var all = Object.keys(ART_NAMES).map(function (k) { return "[data-pattern=" + k + "]"; }).join(",");
    return "html:is(" + all + ") body{background-image:var(--nat-art,none)}@media print{html:is(" + all + ") body{background-image:none}}";
  }
  /** Every page pattern (the drawn ones above and each template's own dots, grids, lines…) can take its own colour and
   *  strength (Brand & theme → Colours → Pattern): html[data-pattern-color|alpha] → --pat-c / --pat-a, used by PAT_CSS. */
  function ownPattern(H) {
    var c = H.getAttribute("data-pattern-color") || "", a = parseFloat(H.getAttribute("data-pattern-alpha") || "");
    if (/^#[0-9a-f]{6}$/i.test(c)) H.style.setProperty("--pat-c", c); else H.style.removeProperty("--pat-c");
    if (a > 0 && a <= 1) H.style.setProperty("--pat-a", String(Math.min(1, a * 2.5))); else H.style.removeProperty("--pat-a");
  }
  /** The menu bar's own colour (Brand & theme → Colours → Menu bar): painted on the part that shows as the bar (the header
   *  itself, or the floating pill inside a see-through header), with its words turned light or dark to read on it. */
  /** One colour for all the site's words (Brand & theme → Colours → All text): body text, secondary text and headings on
   *  the page and its cards. Words on a coloured fill (buttons, badges, dark bands) keep their own, and the readable-text
   *  guard (fx.js) still steps in wherever a chosen colour would disappear into what it sits on. */
  function ownFont(H) {
    var c = H.getAttribute("data-font-color") || "";
    if (/^#[0-9a-f]{6}$/i.test(c)) H.style.setProperty("--all-ink", c); else H.style.removeProperty("--all-ink");
  }
  var FONT_CSS = "html[style*='--all-ink']{--text:var(--all-ink)!important;--ink:var(--all-ink)!important;--soft:color-mix(in srgb,var(--all-ink) 74%,transparent)!important}" +
    "html[style*='--all-ink'] body{color:var(--all-ink)}" +
    "html[style*='--all-ink'] :is(h1,h2,h3,h4,.h1,.h2,.h3,.title,.eyebrow,.lead):not(.btn *,.badge *,.chip *,[data-ink],[data-ink] *,.has-sbg *,.cta-box *,.ctaband *,.banner *,.hx-cb-panel *,[data-hdr-paint] *){color:var(--all-ink)!important;-webkit-text-fill-color:currentColor}";
  /** Button colours (Brand & theme → Colours → Main buttons / Other buttons): html[data-btn-bg|btn2-bg] fill the buttons, their
   *  words turn light or dark to read on it, and data-btn-border|btn2-border ("on"/"off") add or take away the outline. */
  function inkOn(c) {
    var n = parseInt(c.slice(1), 16), f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    var L = 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
    return (L + 0.05) / 0.0556 > 1.05 / (L + 0.05) ? "#14151a" : "#ffffff";
  }
  function ownButtons(H) {
    [["data-btn-bg", "--btn-bg", "--btn-ink"], ["data-btn2-bg", "--btn2-bg", "--btn2-ink"]].forEach(function (k) {
      var c = H.getAttribute(k[0]) || "";
      if (/^#[0-9a-f]{6}$/i.test(c)) { H.style.setProperty(k[1], c); H.style.setProperty(k[2], inkOn(c)); } else { H.style.removeProperty(k[1]); H.style.removeProperty(k[2]); }
    });
  }
  var B1 = ".btn.pri,.b.pri,.ksu-btn.pri", B2 = ".btn:not(.pri):not(.inv):not(.wish):not(.off),.b:not(.pri),.ksu-btn:not(.pri)";
  function btnCss(sel, v, attr) {
    var on = function (x) { return sel.split(",").map(function (q) { return x + " " + q; }).join(","); };
    var has = "html[style*='" + v + "-bg']", hov = function (x) { return sel.split(",").map(function (q) { return x + " " + q + ":hover"; }).join(","); };
    return on(has) + "{background:var(" + v + "-bg)!important;background-image:none!important;color:var(" + v + "-ink)!important;-webkit-text-fill-color:var(" + v + "-ink)!important;border-color:var(" + v + "-bg)!important}" +
      hov(has) + "{background:var(" + v + "-bg)!important;color:var(" + v + "-ink)!important;filter:brightness(1.07)}" +
      on(has) + " *{color:inherit!important;-webkit-text-fill-color:inherit!important}" +
      on("html[" + attr + "=on]") + "{border:2px solid var(--text,currentColor)!important}" +
      on("html[" + attr + "=on]" + has) + "{border-color:var(--text,var(" + v + "-ink))!important}" +
      on("html[" + attr + "=off]") + "{border-color:transparent!important;outline:0}";
  }
  var BTN_CSS = btnCss(B1, "--btn", "data-btn-border") + btnCss(B2, "--btn2", "data-btn2-border");
  var HDR = "header.nav,header.hdr,.hdr,header.vx-hdr,header.sp-top,body>header";
  function ownHeader(H) {
    var c = H.getAttribute("data-header-bg") || "", old = document.querySelectorAll("[data-hdr-paint]");
    for (var i = 0; i < old.length; i++) old[i].removeAttribute("data-hdr-paint");
    if (!/^#[0-9a-f]{6}$/i.test(c)) { H.style.removeProperty("--hdr-bg"); H.style.removeProperty("--hdr-ink"); return; }
    var n = parseInt(c.slice(1), 16), f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    var L = 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
    H.style.setProperty("--hdr-bg", c); H.style.setProperty("--hdr-ink", (L + 0.05) / 0.0556 > 1.05 / (L + 0.05) ? "#14151a" : "#ffffff");
    var heads = document.querySelectorAll(HDR);
    for (var k = 0; k < heads.length; k++) {
      var h = heads[k], seen = function (e) { var b = getComputedStyle(e).backgroundColor; var m = /rgba?\(([^)]+)\)/.exec(b); if (!m) return false; var p = m[1].split(/[ ,/]+/); return p.length < 4 || +p[3] > 0.1; };
      var pill = h.querySelector(".nav-in");
      (pill && !seen(h) && seen(pill) ? pill : h).setAttribute("data-hdr-paint", "");
    }
  }
  var HDR_CSS = "[data-hdr-paint]{background:var(--hdr-bg)!important;color:var(--hdr-ink)!important;--text:var(--hdr-ink);--soft:color-mix(in srgb,var(--hdr-ink) 72%,transparent);--line:color-mix(in srgb,var(--hdr-ink) 18%,transparent);--on-deep:var(--hdr-ink);border-color:color-mix(in srgb,var(--hdr-ink) 14%,transparent)!important}" +
    "[data-hdr-paint] :is(a,.brand,.logo-name,.menubtn):not(.btn){color:inherit!important}";
  // the templates draw their own patterns on body::before (the portfolio on .plane.p1) with the line colour or the text's
  var PAT_CSS = "html[style*='--pat-c'] body::before,html[style*='--pat-c'] .plane.p1{--line:var(--pat-c);color:var(--pat-c)}" +
    // strength: the line patterns only (textures such as paper or grain, the photo and the frosted glass keep their own; the
    // hand-drawn craft patterns take it in their tiles)
    (function () { var on = "html[style*='--pat-a']:not(" + ["none", "tint", "paper", "linen", "stone", "photo", "grain", "noise", "glass"].concat(Object.keys(ART_NAMES)).map(function (k) { return "[data-pattern=" + k + "]"; }).join(",") + ")";
      return on + " body::before," + on + " .plane.p1{opacity:var(--pat-a)!important}"; })();
  function artPaint(H) {
    var p = H.getAttribute("data-pattern") || "";
    ownPattern(H); ownHeader(H); ownFont(H); ownButtons(H);
    if (!ART_NAMES[p]) { H.style.removeProperty("--nat-art"); return; }
    // the pattern's own colour and strength (Brand & theme → Colours → Pattern), else the theme's accent, faint
    var cs = getComputedStyle(H), own = H.getAttribute("data-pattern-color") || "", c = /^#[0-9a-f]{6}$/i.test(own) ? own : (cs.getPropertyValue("--c1") || cs.getPropertyValue("--accent") || "").trim() || "#888";
    var al = parseFloat(H.getAttribute("data-pattern-alpha") || ""), alpha = al > 0 && al <= 1 ? al : H.getAttribute("data-dark") === "true" ? 0.16 : 0.14;
    var key = p + "|" + c + "|" + alpha;
    if (H.getAttribute("data-nat-art") === key) return;
    H.setAttribute("data-nat-art", key); H.style.setProperty("--nat-art", art(p, c, alpha));
  }


  /* ---------------- the page ---------------- */
  var NOISE = function (f, o, a) { return "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + a + "' height='" + a + "'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='" + f + "' numOctaves='" + o + "' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>") + "\")"; };
  var CSS =
    // Natural backgrounds, behind everything on the page.
    "html:is([data-pattern=tint],[data-pattern=paper],[data-pattern=linen],[data-pattern=stone],[data-pattern=photo]) body::before{content:'';position:fixed;inset:0;z-index:-1;pointer-events:none}" +
    "html[data-pattern=tint] body::before{background:linear-gradient(180deg,color-mix(in srgb,var(--c1,var(--accent,currentColor)) 8%,transparent),transparent 70%)}" +
    "html[data-pattern=paper] body::before{background-image:" + NOISE(".85", 3, 220) + ";opacity:.13;mix-blend-mode:multiply}" +
    "html[data-pattern=paper][data-dark=true] body::before,html[data-pattern=stone][data-dark=true] body::before{mix-blend-mode:screen;opacity:.07}" +
    "html[data-pattern=linen] body::before{background-image:repeating-linear-gradient(0deg,color-mix(in srgb,currentColor 5%,transparent) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,color-mix(in srgb,currentColor 4%,transparent) 0 1px,transparent 1px 4px);opacity:.7}" +
    "html[data-pattern=stone] body::before{background-image:" + NOISE(".012", 4, 520) + "," + NOISE(".9", 2, 180) + ";opacity:.12;mix-blend-mode:multiply}" +
    "html[data-pattern=photo] body::before{background:linear-gradient(color-mix(in srgb,var(--bg,#fff) 86%,transparent),color-mix(in srgb,var(--bg,#fff) 90%,transparent)),var(--nat-photo,none) center/cover no-repeat}" +
    // Drawn art's places, when there is no photo for them: a calm surface in the theme's colours.
    ".nat-ph{display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit}" +
    ".nat-plain{display:block;width:100%;height:100%;min-height:100%;border-radius:inherit;background:linear-gradient(160deg,color-mix(in srgb,var(--c1,var(--accent,#888)) 14%,var(--surface,#f4f1ea)),var(--surface,#f4f1ea))}" +
    // Photos fade in as they arrive; the hero's photo zooms in very slowly (not for visitors who ask for less motion).
    "img.nat-fade{opacity:0;transition:opacity .7s ease}img.nat-fade.nat-on{opacity:1}" +
    "@media (prefers-reduced-motion:no-preference){[data-edit$='hero.image']>img,.hero-media:not(.col)>img{animation:nat-zoom 26s ease-in-out infinite alternate;transform-origin:50% 40%}}" +
    "@keyframes nat-zoom{from{scale:1}to{scale:1.045}}" +
    // Leftover gradient blobs and orbs in a few hero layouts.
    ".hp-dot,.vx-orb,.vx-orb2{display:none!important}" +
    // The photographers' credit.
    artCss() +
    ".nat-credit{margin:14px auto 0;max-width:1200px;padding:0 20px;font-size:11.5px;line-height:1.5;opacity:.62;text-align:center}.nat-credit a{color:inherit;text-decoration:underline;text-underline-offset:2px}";

  function style() {
    if (typeof document === "undefined" || document.getElementById("nat-css")) return;
    var s = document.createElement("style"); s.id = "nat-css"; s.textContent = CSS + PAT_CSS + HDR_CSS + FONT_CSS + BTN_CSS; (document.head || document.documentElement).appendChild(s);
  }

  /** Pictures: lazy below the first screen, decoded off the main thread, and faded in when they arrive. */
  function tidy(root) {
    var imgs = (root || document).querySelectorAll ? (root || document).querySelectorAll("img:not([data-nat])") : [];
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i]; im.setAttribute("data-nat", "");
      if (!im.hasAttribute("decoding")) im.decoding = "async";
      var top = im.getBoundingClientRect ? im.getBoundingClientRect().top : 0;
      if (!im.hasAttribute("loading") && top > (G.innerHeight || 800) * 1.2) im.loading = "lazy";
      if (!im.complete && !im.closest("[class*=logo],header,nav")) {
        im.classList.add("nat-fade");
        var on = function () { this.classList.add("nat-on"); };
        im.addEventListener("load", on, { once: true }); im.addEventListener("error", on, { once: true });
      }
    }
  }
  /** Who took the photos the page shows, under the footer. */
  function credit() {
    if (!C0 || typeof document === "undefined") return;
    var seen = {}, by = [], src = "";
    walk(C0, function (o) { var c = o.auto && o.credit; if (c && c.by && !seen[c.by]) { seen[c.by] = 1; by.push(c); src = c.src || src; } });
    var old = document.querySelector(".nat-credit"); if (old) old.remove();
    if (!by.length || (C0.footer && C0.footer.photoCredit === false)) return; // Contact & footer → Footer: the owner can hide it
    var foot = document.querySelector("footer"); if (!foot) return;
    var p = document.createElement("p"); p.className = "nat-credit";
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var link = function (c) { return c.link ? '<a href="' + esc(c.link) + '" target="_blank" rel="noopener noreferrer">' + esc(c.by) + "</a>" : esc(c.by); };
    p.innerHTML = "Photos by " + by.slice(0, 6).map(link).join(", ") + (by.length > 6 ? " and others" : "") + " on " + (src === "pexels" ? '<a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer">Pexels</a>' : '<a href="https://unsplash.com/?utm_source=picaffectz&amp;utm_medium=referral" target="_blank" rel="noopener noreferrer">Unsplash</a>');
    foot.appendChild(p);
  }
  var queued = false;
  function schedule() {
    if (queued || typeof requestAnimationFrame === "undefined") return; queued = true;
    requestAnimationFrame(function () {
      queued = false; style(); tidy(); credit();
      var H = document.documentElement;
      artPaint(H);
      if (H.getAttribute("data-pattern") === "photo" && PH[0]) H.style.setProperty("--nat-photo", 'url("' + PH[0].url.replace(/"/g, "%22") + '")');
    });
  }
  if (typeof document !== "undefined") {
    style();
    var mo = typeof MutationObserver !== "undefined" ? new MutationObserver(function (list) { for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].addedNodes.length; j++) { var n = list[i].addedNodes[j]; if (n.nodeType === 1) tidy(n.tagName === "IMG" ? n.parentNode : n); } }) : null;
    var go = function () { if (mo && document.body) mo.observe(document.body, { childList: true, subtree: true }); tidy(); };
    // a pattern, its colour or its strength changed on the page (the editor's preview): paint it again
    try { new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["data-pattern", "data-pattern-color", "data-pattern-alpha", "data-header-bg", "data-font-color", "data-btn-bg", "data-btn2-bg", "data-btn-border", "data-btn2-border", "data-dark"] }); } catch (e) {}
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }

  G.SiteNatural = { theme: theme, content: content, photo: photo, patterns: PATTERNS, art: art, artNames: ART_NAMES, readable: readable, ink: guard };
})();
