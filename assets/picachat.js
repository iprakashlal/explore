/* Picachat: the website's own chat window. It answers only from this website's public content (what its pages show
   visitors), by a search that runs in the visitor's browser: no AI, nothing is sent anywhere, nothing is stored.
   It never reads or repeats e-mail addresses, phone numbers, people's names (testimonials, team, reviewers), hidden or
   switched-off parts, links, settings, orders, payments or any code. Contact questions are answered with the way to the
   Contact section, not with the details themselves.
   content.addons.picachat = { on, name, greeting, side, color, suggest: [question…], flows }
   Package parts (content.cms.hide, Studio → Project defaults → Site admin Features):
     "x-picachat"        the chat window itself (Basic)
     "x-picachat-flows"  every guided flow; without it, the first three (Pro)
     "x-picachat-brand"  no "Powered by Picachat" line (Ultimate)
     "x-picachat-live"   Talk to a person: an anonymous conversation with the owner, answered in the site admin (Pro).
                         The visitor is known only by a random key kept in this browser; nothing asks for a name, e-mail
                         or phone, and the database hides any e-mail address or phone number typed before saving.
   window.Picachat.mount(C, { preview, kind, site }): safe to call again after every render. */
(function () {
  "use strict";
  if (window.Picachat) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ---------------- what may be read ---------------- */
  // Whole parts of the content that are never read: settings, admin, orders, payments, code, look, links.
  var SKIP_TOP = /^(theme|cms|seo|poweredBy|backend|payments|checkout|orders|accountPage|settings|labels|nav|footer|contactForm|addons|velocity|ticker|warranty|sections|site|translations|lang|consent|festival|maint|maintenance|dna|look|fx|admin|members|users|customers|entries|forms?|api|code|analytics)$/i;
  // Keys never read anywhere: personal details, people, links, pictures, technical fields.
  var SKIP_KEY = /^(e-?mail|mail|emails|phone|phones|tel|mobile|whatsapp|wa|address|addr|street|pin|pincode|zip|postcode|lat|lng|lon|map|maps|geo|url|urls|link|links|href|src|image|images|img|photo|photos|picture|video|videos|icon|logo|avatar|svg|color|colour|bg|font|style|css|html|js|script|code|token|secret|key|keys|password|hash|id|uid|slug|sku|at|created|updated|by|author|person|reviewer|client|customer|who|owner|handle|username|user|social|socials|instagram|facebook|twitter|linkedin|youtube|github|cv|resume|file|files|doc|docs|attachment|ip|meta|cfg|config|api|webhook|gateway|razorpay|stripe|upi|vpa|account|bank|ifsc|gst|gstin|pan|tax|coupon|coupons|code|admins|team_emails|sample|anim|motion|layout|variant|shape|on|hidden|hide|draft|visible|order|sort)$/i;
  // Collections of people: their names (and roles) are left out; what they said or did stays.
  var PEOPLE = /(testimonial|review|team|people|staff|member|speaker|client|chef|crew|founder|author|host|guest|judge|mentor|quote)/i;
  var PEOPLE_KEY = /^(name|names|title|role|position|designation|company|org|organisation|organization|from|city|location)$/i;
  var MAIL = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi, PHONE = /(\+?\d[\d\s().-]{7,}\d)/g, URLISH = /(https?:\/\/|www\.)\S+/gi;
  var CODEISH = /(<\/?[a-z][^>]*>|[{};]\s*$|=>|function\s*\(|\$\{|<script|javascript:)/i;
  function clean(s) {
    s = String(s == null ? "" : s).replace(/<[^>]+>/g, " ").replace(URLISH, " ").replace(MAIL, " ").replace(PHONE, function (m) { return /\d{4}\s*[-–]\s*\d{2,4}/.test(m) && m.replace(/\D/g, "").length <= 8 ? m : " "; });
    // dates read as dates (12 Mar 2027)
    s = s.replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+Z?)?\b/g, function (m, y, mo, d) { var M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+mo - 1]; return M ? +d + " " + M + " " + y : m; });
    return s.replace(/\s+/g, " ").trim();
  }
  function off(o) { return o && typeof o === "object" && (o.on === false || o.hidden === true || o.hide === true || o.draft === true || o.visible === false || o.private === true); }

  /* ---------------- the index ---------------- */
  var LABEL = { about: "About", skills: "Skills", work: "Work", projects: "Projects", learning: "Learning", contact: "Contact", hero: "Home", products: "Products", categories: "Categories", shop: "Shop", policies: "Policies", home: "Home", highlights: "Highlights", specials: "Specials", food: "Menu", offers: "Offers", gallery: "Gallery", events: "Events", press: "Press", order: "Order online", reserve: "Book a table", hours: "Opening hours", faq: "Questions", cta: "Get in touch", services: "Services", stats: "Numbers", process: "How we work", pricing: "Pricing", schedule: "Schedule", tickets: "Tickets", register: "Register", venue: "Venue", event: "The event", portfolio: "Portfolio", testimonials: "What people say", clients: "Clients", team: "Team", notice: "Notice" };
  var TITLE_KEYS = ["title", "name", "q", "question", "heading", "label", "dish", "item"];
  function nice(k) { return LABEL[k] || String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, function (c) { return c.toUpperCase(); }); }
  function build(C, kind, cur) {
    var docs = [];
    function texts(o, inPeople, depth, out, flat) {
      if (depth > 5 || o == null || off(o)) return;
      if (typeof o === "string") { if (!CODEISH.test(o)) { var t = clean(o); if (t.length > 1 && !(/^[a-z]{1,3}$/.test(t))) out.push(t); } return; }
      if (typeof o === "number") return;
      if (Array.isArray(o)) { o.forEach(function (x) { texts(x, inPeople, depth + 1, out); }); return; }
      if (typeof o !== "object") return;
      Object.keys(o).forEach(function (k) {
        if (SKIP_KEY.test(k) || /(^|[A-Z_])(email|phone|url|link|image|img|photo|icon|logo|token|secret|key|id)$/i.test(k)) return;
        if (inPeople && PEOPLE_KEY.test(k)) return;
        var v = o[k];
        if (/^(price|amount|from|cost|fee|mrp)$/i.test(k) && (typeof v === "number" || /^\d[\d,.]*$/.test(String(v)))) { out.push("price " + cur + Number(String(v).replace(/,/g, "")).toLocaleString("en-IN")); return; }
        if (/^(veg|vegetarian)$/i.test(k) && typeof v === "boolean") { out.push(v ? "vegetarian veg" : "non-vegetarian non-veg"); return; }
        if (/^(stock|qty|seats|left|available)$/i.test(k) && typeof v === "number") { out.push(v > 0 ? "in stock available " + v + " left" : "sold out not available"); return; }
        if (/^open2?$/i.test(k) && v) { out.push("opens " + clean(v)); return; }
        if (/^close2?$/i.test(k) && v) { out.push("closes " + clean(v)); return; }
        if (/^closed$/i.test(k) && v === true) { out.push("closed"); return; }
        if (flat && Array.isArray(v) && v.length && v[0] && typeof v[0] === "object") return;
        texts(v, inPeople || PEOPLE.test(k), depth + 1, out);
      });
    }
    function titleOf(it, people) {
      if (people) return "";
      for (var i = 0; i < TITLE_KEYS.length; i++) { var v = it[TITLE_KEYS[i]]; if (typeof v === "string" && clean(v)) return clean(v); }
      return "";
    }
    Object.keys(C || {}).forEach(function (sec) {
      if (SKIP_TOP.test(sec)) return;
      var S = C[sec]; if (S == null || off(S)) return;
      var people = PEOPLE.test(sec);
      if (typeof S === "string") { var t0 = clean(S); if (t0.length > 2 && !CODEISH.test(S)) docs.push({ sec: sec, title: nice(sec), text: t0 }); return; }
      if (typeof S !== "object") return;
      // the section's own words (its title and intro), then each of its items as an answer of its own
      var own = [], lists = [];
      if (Array.isArray(S)) lists.push([sec, S]);
      else Object.keys(S).forEach(function (k) {
        var v = S[k];
        if (Array.isArray(v) && v.length && typeof v[0] === "object") { if (!SKIP_KEY.test(k)) lists.push([k, v]); }
        else if (!SKIP_KEY.test(k) && !(people && PEOPLE_KEY.test(k))) texts(v, people, 1, own);
      });
      var head = (!people && S && typeof S === "object" && !Array.isArray(S) && (clean(S.title) || clean(S.heading))) || nice(sec);
      own = own.filter(function (x) { return x !== head; }); if (own.length) docs.push({ sec: sec, title: head, text: own.join(". ") });
      // each item is an answer; a list inside an item (a menu group's dishes) gives answers of its own
      function addList(key, arr, ppl, ctx, depth) {
        if (depth > 3) return;
        arr.forEach(function (it, i) {
          if (!it || typeof it !== "object" || off(it)) return;
          var out = [], title = titleOf(it, ppl); texts(it, ppl, 1, out, true);
          out = out.filter(function (x) { return x !== title; });
          if (out.length || title) docs.push({ sec: sec, title: title || ctx, text: (ctx && title && ctx !== head ? ctx + " · " : "") + out.join(" · "), item: it.slug || it.id || "", i: i, kind: key });
          Object.keys(it).forEach(function (k) { var v = it[k]; if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && !SKIP_KEY.test(k)) addList(k, v, ppl || PEOPLE.test(k), title || ctx, depth + 1); });
        });
      }
      lists.forEach(function (L) { addList(L[0], L[1], people || PEOPLE.test(L[0]), head, 1); });
    });
    docs.forEach(function (d) { d.tw = words(d.title); d.bw = words(d.text + " " + nice(d.sec) + " " + (d.kind || "")); d.len = d.bw.length; });
    var avg = docs.reduce(function (a, d) { return a + d.len; }, 0) / Math.max(1, docs.length), df = {};
    docs.forEach(function (d) { var seen = {}; d.tw.concat(d.bw).forEach(function (w) { if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; } }); });
    return { docs: docs, df: df, avg: avg, n: docs.length, vocab: Object.keys(df) };
  }

  /* ---------------- words ---------------- */
  var STOP = {}; "a an the is are am was were be been do does did i me my we our you your it its of to in on at for from with and or but if then so as by about can could would should will shall may might have has had this that these those there here what which who whom whose when where why how any some all please tell know want need get show give much many more most just also very there's what's i'm i'd let us".split(" ").forEach(function (w) { STOP[w] = 1; });
  var SYN = { veg: "vegetarian", vegetarian: "veg", nonveg: "non-veg", timing: "hours", timings: "hours", time: "hours", open: "hours", opening: "hours", close: "hours", closing: "hours", cost: "price", rate: "price", rates: "price", charges: "price", fees: "price", fee: "price", cheap: "price", budget: "price", rs: "price", rupees: "price", book: "reserve", booking: "reserve", reservation: "reserve", table: "reserve", ticket: "tickets", pass: "tickets", passes: "tickets", entry: "tickets", refund: "refunds", return: "refunds", returns: "refunds", exchange: "refunds", deliver: "shipping", delivery: "shipping", ship: "shipping", dispatch: "shipping", kurti: "kurta", kurtas: "kurta", job: "work", experience: "work", hire: "contact", available: "availability", reach: "contact", call: "contact", whatsapp: "contact", mail: "contact", email: "contact", phone: "contact", number: "contact", address: "contact", location: "venue", where: "venue", services: "service", offer: "offers", discount: "offers", deal: "offers", deals: "offers", sale: "offers", menu: "food", dish: "food", dishes: "food", eat: "food", skills: "skill", tech: "skill", stack: "skill", projects: "project", portfolio: "project" };
  function stem(w) { return w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : w; }
  function words(s) {
    var out = [];
    String(s || "").toLowerCase().replace(/[’']/g, "").replace(/non[\s-]veg/g, "nonveg").split(/[^a-z0-9₹$€£]+/).forEach(function (w) {
      if (!w || STOP[w] || w.length < 2 && !/\d/.test(w)) return;
      if (/^[₹$€£]\d/.test(w)) out.push("price");
      if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/.test(w)) out.push("date");
      out.push(stem(w)); if (SYN[w]) out.push(stem(SYN[w]));
    });
    return out;
  }
  function near(a, b) { // one letter wrong, missing or extra
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  function expand(q, ix) {
    var out = [];
    q.forEach(function (w) {
      if (ix.df[w]) { out.push(w); return; }
      if (w.length >= 5) { var f = ix.vocab.filter(function (v) { return v.length >= 4 && near(w, v); }); if (f.length) { out.push(f[0]); return; } }
      out.push(w);
    });
    return out;
  }
  function search(ix, text) {
    var q = expand(words(text), ix); if (!q.length) return [];
    var res = ix.docs.map(function (d) {
      var s = 0, hit = 0;
      q.forEach(function (w) {
        var tf = 0, tt = 0; d.bw.forEach(function (x) { if (x === w) tf++; }); d.tw.forEach(function (x) { if (x === w) tt++; });
        if (!tf && !tt) return; hit++;
        var idf = Math.log(1 + (ix.n - (ix.df[w] || 0) + 0.5) / ((ix.df[w] || 0) + 0.5));
        s += idf * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * d.len / (ix.avg || 1)))) + idf * 2.6 * Math.min(tt, 2);
      });
      if (q.indexOf(stem(d.sec.toLowerCase())) >= 0) s += 1.2;
      return { d: d, s: s * (0.6 + 0.4 * hit / q.length), hit: hit };
    }).filter(function (r) { return r.hit; });
    res.sort(function (a, b) { return b.s - a.s; });
    return res;
  }
  function snippet(d, text) {
    if (d.text.length <= 240) return d.text || d.title;
    var q = words(text), parts = d.text.split(/(?<=[.!?])\s+|\.\s/).filter(Boolean), best = parts[0] || d.text, bs = -1;
    parts.forEach(function (p) { var w = words(p), s = 0; q.forEach(function (x) { if (w.indexOf(x) >= 0) s++; }); if (s > bs) { bs = s; best = p; } });
    var i = parts.indexOf(best), out = best; if (out.length < 90 && parts[i + 1]) out += ". " + parts[i + 1];
    return out.length > 240 ? out.slice(0, 237).replace(/\s+\S*$/, "") + "…" : out;
  }

  /* ---------------- where an answer is on the site ---------------- */
  var K = "portfolio";
  var PAGES = { store: { products: function (d) { return d.item ? "product.html?p=" + encodeURIComponent(d.item) : "shop.html"; }, categories: function () { return "shop.html"; }, shop: function () { return "shop.html"; }, policies: function (d) { return "policies.html" + (d.item ? "#" + encodeURIComponent(d.item) : ""); } } };
  var IDS = { food: "food", hours: "contact", event: "about", home: "hero" };
  function placeOf(d) {
    var id = IDS[d.sec] || d.sec, el = document.getElementById(id);
    if (el) return { el: el };
    var p = PAGES[K] && PAGES[K][d.sec]; if (p) return { href: p(d) };
    return null;
  }
  function go(place) {
    if (!place) return;
    if (place.el) { place.el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); try { place.el.setAttribute("tabindex", "-1"); place.el.focus({ preventScroll: true }); } catch (e) { /* not focusable */ } close(); }
    else if (place.href) location.href = place.href;
  }
  function contactPlace() { var el = document.getElementById("contact") || document.getElementById("cta"); return el ? { el: el } : K === "store" ? { href: "index.html#contact" } : null; }

  /* ---------------- guided flows: buttons that take visitors where things get done on the site ---------------- */
  function sec(id) { return document.getElementById(id) ? { el: document.getElementById(id) } : null; }
  var FLOWS = {
    portfolio: [["Work together", function () { return [say("Happy to hear it. The best way is the contact form; it goes straight to the owner."), contactPlace() && btn("Open Contact", contactPlace())]; }],
      ["See projects", function () { return list("projects", "Here are the projects on this site:") || list("work", "Here's the work history:"); }],
      ["Skills", function () { return list("skills", "The skills listed here:"); }],
      ["Work history", function () { return list("work", "Work history:"); }]],
    store: [["Find a product", function () { ask = "product"; return [say("What are you looking for? Type a name, a colour or a budget (for example \"blue kurta under 1500\").")]; }],
      ["Shipping & returns", function () { return answer("shipping delivery returns refund"); }],
      ["Browse the shop", function () { return [say("Here's everything in the shop."), btn("Open the shop", { href: "shop.html" })]; }],
      ["Offers", function () { return answer("offer discount sale"); }]],
    restaurant: [["See the menu", function () { return [say("Here's the menu."), sec("food") && btn("Open the menu", sec("food"))]; }],
      ["Book a table", function () { return sec("reserve") ? [say("You can book a table on the page; it takes a minute."), btn("Book a table", sec("reserve"))] : answer("reserve table booking"); }],
      ["Opening hours", function () { return answer("hours open timing"); }],
      ["Veg options", function () { ask = "veg"; return answer("vegetarian veg"); }],
      ["Order online", function () { return sec("order") ? [say("Order online here:"), btn("Order online", sec("order"))] : answer("order online delivery"); }]],
    business: [["Get a quote", function () { return [say("Tell us what you need on the contact form; we'll reply with a quote."), contactPlace() && btn("Open Contact", contactPlace())]; }],
      ["Services", function () { return list("services", "The services offered:"); }],
      ["Pricing", function () { return sec("pricing") ? [say("Here are the plans and prices."), btn("See pricing", sec("pricing"))] : answer("price pricing plan"); }],
      ["How it works", function () { return list("process", "How it works:"); }]],
    events: [["Tickets", function () { return sec("tickets") ? [say("Here are the ticket types and prices."), btn("See tickets", sec("tickets"))] : answer("ticket price"); }],
      ["Register", function () { return sec("register") ? [say("You can register on the page."), btn("Register", sec("register"))] : answer("register"); }],
      ["Schedule", function () { return list("schedule", "The schedule:"); }],
      ["Venue", function () { return answer("venue where location"); }]],
  };
  FLOWS.portfolio.done = 1;

  /* ---------------- the window ---------------- */
  var C = null, IX = null, P = {}, root = null, log = null, input = null, ask = "", opened = false, hideParts = [], PREVIEW = false;
  var LIVE = { on: false, host: null, t: "", k: "", last: 0, seen: {}, timer: 0, idle: 0 };
  var CSS = [
    ".pc-root{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom,0px) + var(--pc-lift,0px) + var(--sf-bottom,0px));z-index:2147482001;font:400 14.5px/1.45 var(--fb,system-ui,sans-serif);color:var(--pc-ink)}",
    ".pc-root[data-side=right]{right:18px}.pc-root[data-side=left]{left:18px}",
    ".pc-btn{display:inline-flex;align-items:center;gap:9px;height:54px;padding:0 18px 0 14px;border:0;border-radius:99px;background:var(--pc-acc);color:var(--pc-on);font:700 14.5px/1 var(--fb,system-ui,sans-serif);cursor:pointer;box-shadow:0 12px 30px -12px rgba(0,0,0,.45);transition:transform .2s}",
    ".pc-btn:hover{transform:translateY(-2px)}.pc-btn:focus-visible,.pc-root button:focus-visible,.pc-in:focus-visible{outline:2px solid var(--pc-acc);outline-offset:2px}",
    ".pc-dot{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--pc-on);color:var(--pc-acc);font-weight:800}",
    ".pc-win{position:absolute;bottom:66px;width:min(370px,calc(100vw - 36px));height:min(560px,calc(100dvh - 120px));display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:var(--pc-bg);border:1px solid var(--pc-line);box-shadow:0 30px 70px -24px rgba(0,0,0,.5);opacity:0;transform:translateY(12px) scale(.98);pointer-events:none;transition:opacity .2s,transform .2s}",
    ".pc-root[data-side=right] .pc-win{right:0}.pc-root[data-side=left] .pc-win{left:0}.pc-root.pc-open .pc-win{opacity:1;transform:none;pointer-events:auto}",
    ".pc-head{display:flex;align-items:center;gap:10px;padding:13px 14px;background:var(--pc-acc);color:var(--pc-on)}.pc-head b{display:block;font-size:15px}.pc-head small{display:block;font-size:12px;opacity:.85}",
    ".pc-x{margin-left:auto;width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:inherit;font-size:18px;line-height:1;cursor:pointer}",
    ".pc-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px;overscroll-behavior:contain}",
    ".pc-m{max-width:84%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere}.pc-bot{align-self:flex-start;background:var(--pc-soft);color:var(--pc-ink);border-bottom-left-radius:5px}.pc-me{align-self:flex-end;background:var(--pc-acc);color:var(--pc-on);border-bottom-right-radius:5px}",
    ".pc-card{align-self:stretch;border:1px solid var(--pc-line);border-radius:14px;padding:11px 12px;background:var(--pc-bg)}.pc-card b{display:block;margin-bottom:3px}.pc-card p{margin:0;color:var(--pc-mute);font-size:13.5px}",
    ".pc-row{display:flex;flex-wrap:wrap;gap:7px}.pc-chip{border:1px solid var(--pc-acc);background:transparent;color:var(--pc-link);border-radius:99px;padding:6px 11px;font:600 13px/1.2 var(--fb,system-ui,sans-serif);cursor:pointer}.pc-chip:hover{background:var(--pc-soft)}",
    ".pc-go{margin-top:9px;border:0;border-radius:99px;padding:7px 13px;background:var(--pc-acc);color:var(--pc-on);font:700 13px/1 var(--fb,system-ui,sans-serif);cursor:pointer}",
    ".pc-form{display:flex;gap:8px;padding:10px;border-top:1px solid var(--pc-line);background:var(--pc-bg)}",
    ".pc-in{flex:1;min-width:0;height:42px;border-radius:99px;border:1px solid var(--pc-line);background:var(--pc-soft);color:var(--pc-ink);padding:0 15px;font:inherit}.pc-in::placeholder{color:var(--pc-mute)}",
    ".pc-send{width:42px;height:42px;border-radius:50%;border:0;background:var(--pc-acc);color:var(--pc-on);font-size:18px;cursor:pointer}",
    ".pc-own{border-left:3px solid var(--pc-acc)}.pc-own::before{content:attr(data-by);display:block;font-size:11px;font-weight:700;opacity:.8;margin-bottom:2px}.pc-wait{opacity:.55}",
    ".pc-btn.pc-new::after{content:\"\";position:absolute;top:4px;right:6px;width:12px;height:12px;border-radius:50%;background:#E5484D;border:2px solid var(--pc-bg)}.pc-btn{position:relative}",
    ".pc-by{padding:0 0 8px;text-align:center;font-size:11px;color:var(--pc-mute);background:var(--pc-bg)}",
    "@media (max-width:560px){.pc-btn .pc-l{display:none}.pc-btn{padding:0;width:54px;justify-content:center}.pc-win{position:fixed;inset:auto 0 0 0;width:100vw;height:min(88dvh,640px);border-radius:20px 20px 0 0}.pc-root[data-side] .pc-win{left:0;right:0}}",
    "@media (prefers-reduced-motion:reduce){.pc-win,.pc-btn{transition:none}}@media print{.pc-root{display:none}}"
  ].join("\n");
  function lum(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return null; var n = parseInt(m[1], 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function rgbHex(s) { var m = /rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(s || ""); return m ? "#" + [m[1], m[2], m[3]].map(function (x) { return (+x).toString(16).padStart(2, "0"); }).join("") : (/^#[0-9a-f]{6}$/i.test(s || "") ? s : null); }
  function paint() {
    // the site's own colours; text and borders always contrast with what is behind them
    var cs = getComputedStyle(document.body), acc = rgbHex(P.color) || rgbHex(cs.getPropertyValue("--accent").trim()) || rgbHex(cs.getPropertyValue("--c1").trim()) || "#3D5AFE";
    var bg = rgbHex(cs.getPropertyValue("--surface").trim()) || rgbHex(cs.backgroundColor) || "#ffffff", dark = (lum(bg) || 1) < 0.25;
    var on = (lum(acc) || 0) > 0.45 ? "#111318" : "#ffffff";
    var s = root.style; s.setProperty("--pc-acc", acc); s.setProperty("--pc-on", on); s.setProperty("--pc-bg", bg);
    s.setProperty("--pc-ink", dark ? "#F3F4F8" : "#14161C"); s.setProperty("--pc-mute", dark ? "rgba(243,244,248,.68)" : "rgba(20,22,28,.62)");
    s.setProperty("--pc-soft", dark ? "rgba(255,255,255,.07)" : "rgba(17,19,24,.05)"); s.setProperty("--pc-line", dark ? "rgba(255,255,255,.14)" : "rgba(17,19,24,.12)");
    s.setProperty("--pc-link", Math.abs((lum(acc) || 0) - (lum(bg) || 1)) > 0.25 ? acc : (dark ? "#F3F4F8" : "#14161C"));
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function say(t) { return { say: t }; }
  function btn(label, place) { return place ? { btn: label, place: place } : null; }
  function put(items) {
    (items || []).forEach(function (it) {
      if (!it) return;
      if (it.say) log.appendChild(el("div", "pc-m pc-bot", esc(it.say)));
      if (it.card) { var c = el("div", "pc-card", "<b>" + esc(it.card.title) + "</b><p>" + esc(it.card.text) + "</p>"); if (it.card.place) { var g = el("button", "pc-go", esc(it.card.go || "Take me there")); g.type = "button"; g.onclick = function () { go(it.card.place); }; c.appendChild(g); } log.appendChild(c); }
      if (it.btn) { var r = el("div", "pc-row"), b = el("button", "pc-go", esc(it.btn)); b.type = "button"; b.onclick = function () { go(it.place); }; r.appendChild(b); log.appendChild(r); }
      if (it.chips) { var row = el("div", "pc-row"); it.chips.forEach(function (ch) { var x = el("button", "pc-chip", esc(ch[0])); x.type = "button"; x.onclick = function () { me(ch[0]); put(ch[1] ? ch[1]() : answer(ch[0])); }; row.appendChild(x); }); log.appendChild(row); }
    });
    log.scrollTop = log.scrollHeight;
  }
  function me(t) { log.appendChild(el("div", "pc-m pc-me", esc(t))); }
  function list(secId, lead) {
    var ds = IX.docs.filter(function (d) { return d.sec === secId && d.kind; }).slice(0, 6); if (!ds.length) return null;
    return [say(lead)].concat(ds.map(function (d) { return { card: { title: d.title, text: snippet(d, d.title), place: placeOf(d), go: "Open" } }; }));
  }
  function flows() {
    var all = FLOWS[K] || []; var n = hideParts.indexOf("x-picachat-flows") >= 0 || P.flows === false ? Math.min(3, all.length) : all.length;
    return P.flows === "off" ? [] : all.slice(0, n);
  }
  var GREET = /^(hi+|hello+|hey+|hii+|namaste|good (morning|afternoon|evening)|yo)\b/i, THANKS = /^(thanks?|thank you|thx|ty|great|ok(ay)?|cool|nice|awesome)\b/i;
  var CONTACT = /\b(contact|reach|call|phone|number|e-?mail|mail|whats\s?app|address|talk to (a )?(person|human|someone)|speak to|get in touch)\b/i;
  function answer(text) {
    var t = String(text || "").trim(); if (!t) return [];
    if (GREET.test(t) && t.split(/\s+/).length <= 3) return [say(P.greeting || "Hi! Ask me anything about this website."), { chips: flows().concat(talkChip()) }];
    if (THANKS.test(t) && t.split(/\s+/).length <= 3) return [say("You're welcome! Anything else?")];
    // orders are personal: the chat never looks one up
    if (/\b(track|tracking|where('?s| is)|status)\b[^.?!]*\border\b|\border (status|tracking)\b/i.test(t)) { var cpo = contactPlace(); return [say("For your order's status, use the link in your order e-mail. If you need help, the team can check it for you."), cpo && btn("Open Contact", cpo)]; }
    if (CONTACT.test(t)) { var cp = contactPlace(); return [say(liveOk() ? "You can write to the team right here, or use the Contact section." : cp ? "The Contact section has every way to reach the team." : "You can reach the team through this website's contact options."), cp && btn("Open Contact", cp), liveOk() && { chips: talkChip() }]; }
    // a guided button's words typed in: that button
    var fl = flows().filter(function (f) { return f[0].toLowerCase() === t.toLowerCase(); })[0]; if (fl) return fl[1]() || [];
    var q = t; if (ask === "veg") q += " vegetarian veg";
    if (/\b(how much|cost|costs|charges?|fees?|rates?|budget)\b/i.test(t)) q += " price pricing";
    if (/\b(when|what day|which day|dates?)\b/i.test(t)) q += " date day schedule";
    var max = /(under|below|less than|upto|up to|within|max)\s*(?:rs\.?|₹|inr)?\s*([\d,]+)/i.exec(t), cap = max ? +max[2].replace(/,/g, "") : 0;
    var r = search(IX, q);
    if (cap) r = r.filter(function (x) { var m = /price \D*([\d,]+)/.exec(x.d.text); return !m || +m[1].replace(/,/g, "") <= cap; });
    if (ask === "product") r = r.filter(function (x) { return x.d.sec === "products"; }).concat(r.filter(function (x) { return x.d.sec !== "products"; }));
    if (!r.length || r[0].s < 0.8) {
      var cp2 = contactPlace();
      return [say("I couldn't find that on this website. Try other words, or ask the team directly."), cp2 && btn("Open Contact", cp2), { chips: talkChip().concat(flows()) }];
    }
    // asked for several (a budget, "veg dishes", "products in blue"): the matching items, those with a price first
    if (cap || /\b(dishes|items|products|options|things|veg|vegetarian|vegan|which|list|all)\b/i.test(t)) {
      var priced = r.filter(function (x) { return /price /.test(x.d.text) && x.d.kind; });
      // only general words with a budget ("products under 1000"): every priced item within it
      if (!priced.length && cap) priced = IX.docs.filter(function (d) { var m = /price \D*([\d,]+)/.exec(d.text); return m && d.kind && +m[1].replace(/,/g, "") <= cap; }).map(function (d) { return { d: d, s: 1 }; });
      if (/\b(veg|vegetarian)\b/i.test(t) && !/non[\s-]?veg/i.test(t)) priced = priced.filter(function (x) { return /\bveg(etarian)?\b/.test(x.d.text) && !/non-?veg/.test(x.d.text); });
      var seenT = {}; priced = priced.filter(function (x) { var k = x.d.title.toLowerCase(); if (seenT[k]) return false; seenT[k] = 1; return true; });
      if (priced.length > 1) return [say(priced.length > 4 ? "Here are some that match:" : "These match:")].concat(priced.slice(0, 4).map(function (x) { return { card: { title: x.d.title, text: snippet(x.d, t), place: placeOf(x.d), go: "Open" } }; }));
    }
    var top = r[0].d, out = [{ card: { title: top.title, text: snippet(top, t), place: placeOf(top) } }];
    var more = r.slice(1, 4).filter(function (x) { return x.s > r[0].s * 0.45 && x.d.title !== top.title; });
    if (more.length) out.push(say("Also related:"), { chips: more.map(function (x) { var d = x.d; return [d.title, function () { return [{ card: { title: d.title, text: snippet(d, t), place: placeOf(d) } }]; }]; }) });
    return out;
  }
  /* ---------------- talk to a person ---------------- */
  function hostOf() { try { var e = document.getElementById("site-host"), h = e ? JSON.parse(e.textContent) : null; if (h && /^(https:\/\/|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$))/.test(h.api || "") && /^[a-z0-9][a-z0-9-]{0,59}$/.test(h.site || "")) return h; } catch (x) { /* none */ } return null; }
  function liveOk() { return !PREVIEW && P.live !== false && hideParts.indexOf("x-picachat-live") < 0 && !!LIVE.host; }
  function store(w) { var k = "pc:" + LIVE.host.site; try { if (w) localStorage.setItem(k, JSON.stringify({ t: LIVE.t, k: LIVE.k })); else { var v = JSON.parse(localStorage.getItem(k) || "null"); if (v && /^[a-f0-9]{32}$/.test(v.k)) { LIVE.k = v.k; LIVE.t = /^[a-f0-9]{24}$/.test(v.t || "") ? v.t : ""; } } } catch (x) { /* private mode */ } }
  function key() { if (!LIVE.k) { LIVE.k = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); store(true); } return LIVE.k; }
  function api(path) { return String(LIVE.host.api).replace(/\/+$/, "") + "/pc/" + encodeURIComponent(LIVE.host.site) + "/" + path; }
  function showMsgs(list) {
    var any = false;
    (list || []).forEach(function (m) {
      if (LIVE.seen[m.id]) return; LIVE.seen[m.id] = 1; LIVE.last = Math.max(LIVE.last, +m.id || 0); any = true;
      if (m.who === "o") { var d = el("div", "pc-m pc-bot pc-own", esc(m.body)); d.setAttribute("data-by", "Team"); log.appendChild(d); }
      else log.appendChild(el("div", "pc-m pc-me", esc(m.body)));
    });
    if (any) log.scrollTop = log.scrollHeight;
    return any;
  }
  function poll(first) {
    if (!LIVE.t || !liveOk()) return Promise.resolve();
    return fetch(api("poll") + "?t=" + LIVE.t + "&k=" + key() + "&since=" + (first ? 0 : LIVE.last), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return; if (!j.t) { LIVE.t = ""; store(true); return; }
      var news = (j.msgs || []).filter(function (m) { return !LIVE.seen[m.id]; });
      if (opened) showMsgs(j.msgs); else if (news.some(function (m) { return m.who === "o"; })) root.querySelector(".pc-btn").classList.add("pc-new");
    }).catch(function () {});
  }
  function tick() { clearTimeout(LIVE.timer); if (!LIVE.t || !liveOk()) return; LIVE.timer = setTimeout(function () { if (!document.hidden) poll(false).then(tick); else tick(); }, opened && LIVE.on ? 5000 : 60000); }
  function goLive() {
    LIVE.on = true; input.placeholder = "Write a message…"; input.setAttribute("aria-label", "Your message to the team");
    root.querySelector(".pc-head small").textContent = P.away ? String(P.away).slice(0, 80) : "A person replies here";
    var out = [say("You're writing to the team now. They'll reply here; come back to this page to see it. Please don't share personal details: e-mail addresses and phone numbers are hidden."), { chips: [["Back to answers", function () { LIVE.on = false; input.placeholder = "Ask anything about this website…"; input.setAttribute("aria-label", "Your question"); root.querySelector(".pc-head small").textContent = root.getAttribute("data-sub") || ""; return [say("Ask me anything about this website.")]; }]] }];
    if (LIVE.t) poll(true).then(tick);
    return out;
  }
  function sendLive(t) {
    var pend = el("div", "pc-m pc-me pc-wait", esc(t)); log.appendChild(pend); log.scrollTop = log.scrollHeight;
    fetch(api("send"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: key(), t: LIVE.t, body: t, page: location.href, since: LIVE.last }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) {
        pend.remove();
        if (!x.ok) { put([say((x.j && x.j.error) || "That didn't send. Please try again.")]); return; }
        if (x.j.t && x.j.t !== LIVE.t) { LIVE.t = x.j.t; store(true); }
        showMsgs(x.j.msgs); tick();
      }).catch(function () { pend.remove(); put([say("That didn't send. Check your connection and try again.")]); });
  }
  function talkChip() { return liveOk() ? [["Talk to a person", goLive]] : []; }
  function open(on) {
    opened = on; root.classList.toggle("pc-open", on);
    var b = root.querySelector(".pc-btn"); b.setAttribute("aria-expanded", String(on));
    if (on) {
      root.querySelector(".pc-btn").classList.remove("pc-new");
      if (!log.childNodes.length) { put([say(P.greeting || "Hi! Ask me anything about this website."), { chips: (P.suggest || []).filter(Boolean).slice(0, 4).map(function (s) { return [s]; }).concat(flows(), talkChip()) }]); if (LIVE.t && liveOk()) { put([say("Your conversation with the team:")]); poll(true); } }
      tick(); setTimeout(function () { input.focus(); }, 60);
    }
    else b.focus();
  }
  function close() { if (opened) open(false); }
  var placeT = 0;
  function place() {
    if (!root || !root.isConnected) return;
    var right = root.getAttribute("data-side") !== "left", top = 0;
    [".fx-badge", "#sa-chat", "#sa-badge"].forEach(function (sel) {
      var e = document.querySelector(sel); if (!e || e === root || root.contains(e)) return;
      var r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === "hidden") return;
      var mine = right ? r.right > innerWidth * 0.5 : r.left < innerWidth * 0.5; if (!mine) return;
      top = Math.max(top, innerHeight - r.top);
    });
    // 18px is the button's own distance from the bottom; 10px of air above what's below it
    var lift = top ? Math.max(0, Math.round(top + 10 - 18)) : 0;
    root.style.setProperty("--pc-lift", lift + "px");
  }
  function mount(content, o) {
    o = o || {}; C = content || {}; K = o.kind || K;
    var A = (C.addons || {}).picachat || {}; P = A; hideParts = (C.cms && Array.isArray(C.cms.hide)) ? C.cms.hide : [];
    var old = document.getElementById("pc-root");
    if (!A.on || hideParts.indexOf("x-picachat") >= 0) { if (old) old.remove(); return; }
    if (!document.getElementById("pc-css")) { var st = document.createElement("style"); st.id = "pc-css"; st.textContent = CSS; document.head.appendChild(st); }
    var cur = (C.shop && C.shop.currency) || (C.settings && C.settings.currency) || "₹";
    var SYM = { INR: "₹", USD: "$", EUR: "€", GBP: "£", AED: "AED ", JPY: "¥" };
    IX = build(C, K, SYM[cur] || (/^[A-Z]{3}$/.test(cur) ? cur + " " : cur));
    if (old) { root = old; root.setAttribute("data-side", A.side === "left" ? "left" : "right"); paint(); place(); return; }
    PREVIEW = !!o.preview; LIVE.host = hostOf(); if (LIVE.host) store(false);
    var name = String(A.name || "Picachat").slice(0, 40), site = String(o.site || "").slice(0, 60);
    root = el("div", "pc-root"); root.id = "pc-root"; root.setAttribute("data-side", A.side === "left" ? "left" : "right"); root.setAttribute("data-sub", site ? "Answers from " + site : "Answers from this website");
    var win = el("div", "pc-win"); win.setAttribute("role", "dialog"); win.setAttribute("aria-label", name); win.id = "pc-win";
    win.innerHTML = '<div class="pc-head"><span class="pc-dot" aria-hidden="true">' + esc(name.charAt(0).toUpperCase()) + '</span><span><b>' + esc(name) + '</b><small>' + esc(site ? "Answers from " + site : "Answers from this website") + '</small></span><button type="button" class="pc-x" aria-label="Close">×</button></div><div class="pc-log" role="log" aria-live="polite"></div><form class="pc-form"><input class="pc-in" maxlength="1000" autocomplete="off" aria-label="Your question" placeholder="Ask anything about this website…"><button class="pc-send" aria-label="Send">↑</button></form>' + (hideParts.indexOf("x-picachat-brand") >= 0 || A.brand === false ? "" : '<div class="pc-by">Powered by Picachat · answers come from this website only</div>');
    var b = el("button", "pc-btn", '<span class="pc-dot" aria-hidden="true">' + esc(name.charAt(0).toUpperCase()) + '</span><span class="pc-l">' + esc(A.label || "Ask " + name) + "</span>");
    b.type = "button"; b.setAttribute("aria-controls", "pc-win"); b.setAttribute("aria-expanded", "false");
    root.appendChild(win); root.appendChild(b); document.body.appendChild(root);
    log = win.querySelector(".pc-log"); input = win.querySelector(".pc-in");
    b.onclick = function () { open(!opened); }; win.querySelector(".pc-x").onclick = function () { open(false); };
    win.querySelector(".pc-form").onsubmit = function (e) { e.preventDefault(); var t = input.value.trim().slice(0, LIVE.on ? 1000 : 200); if (!t) return; input.value = ""; if (LIVE.on) return sendLive(t); me(t); put(answer(t)); ask = ask === "product" || ask === "veg" ? ask : ""; };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && opened) open(false); });
    // never over what else sits in its corner (the "Powered by" badge, the site's chat button, a badge): just above the highest
    place(); setTimeout(place, 900); setTimeout(place, 2500); addEventListener("resize", place);
    if (window.MutationObserver) new MutationObserver(function () { clearTimeout(placeT); placeT = setTimeout(place, 120); }).observe(document.body, { childList: true });
    paint();
    // a reply waiting from an earlier conversation: a dot on the button
    if (LIVE.t && liveOk()) poll(false).then(tick);
  }
  window.Picachat = { mount: mount, _build: build, _search: search, _answer: function (t) { return answer(t); } };
})();
