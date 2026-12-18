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
  var SKIP_TOP = /^(theme|cms|seo|poweredBy|backend|payments|checkout|orders|ordering|cart|coupons|accountPage|settings|labels|nav|footer|contactForm|addons|velocity|ticker|warranty|sections|site|translations|lang|consent|festival|maint|maintenance|dna|look|fx|admin|members|users|customers|entries|forms?|api|code|analytics)$/i;
  // Keys never read anywhere: personal details, people, links, pictures, technical fields.
  var SKIP_KEY = /^(art|arts|shapes|deco|decor|decoration|decorations|orbs|blobs|layers|particles|pattern|patterns|ornament|ornaments|stickers|bgfx|e-?mail|mail|emails|phone|phones|tel|mobile|whatsapp|wa|address|addr|street|pin|pincode|zip|postcode|lat|lng|lon|map|maps|geo|url|urls|link|links|href|src|image|images|img|photo|photos|picture|video|videos|icon|logo|avatar|svg|color|colour|bg|font|style|css|html|js|script|code|token|secret|key|keys|password|hash|id|uid|slug|sku|at|created|updated|by|author|person|reviewer|client|customer|who|owner|handle|username|user|social|socials|instagram|facebook|twitter|linkedin|youtube|github|cv|resume|file|files|doc|docs|attachment|ip|meta|cfg|config|api|webhook|gateway|razorpay|stripe|upi|vpa|account|bank|ifsc|gst|gstin|pan|tax|coupon|coupons|code|admins|team_emails|sample|whatsapptext|message|prefill|anim|motion|layout|variant|shape|on|hidden|hide|draft|visible|order|sort)$/i;
  // Collections of people: their names (and roles) are left out; what they said or did stays.
  var PEOPLE = /(testimonial|review|team|people|staff|member|speaker|client|chef|crew|founder|author|host|guest|judge|mentor|quote)/i;
  var PEOPLE_KEY = /^(name|names|title|role|position|designation|company|org|organisation|organization|from|city|location)$/i;
  var MAIL = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi, PHONE = /(\+?\d[\d\s().-]{7,}\d)/g, URLISH = /(https?:\/\/|www\.)\S+/gi;
  var CODEISH = /(<\/?[a-z][^>]*>|[{};]\s*$|=>|function\s*\(|\$\{|<script|javascript:)/i;
  function clean(s) {
    s = String(s == null ? "" : s).replace(/<[^>]+>/g, " ").replace(/(\*\*|__|\*|~~)(\S[^*_~]*?\S|\S)\1/g, "$2").replace(URLISH, " ").replace(MAIL, " ").replace(PHONE, function (m) { return /\d{4}\s*[-–]\s*\d{2,4}/.test(m) && m.replace(/\D/g, "").length <= 8 ? m : " "; });
    // dates read as dates (12 Mar 2027)
    s = s.replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+Z?)?\b/g, function (m, y, mo, d) { var M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+mo - 1]; return M ? +d + " " + M + " " + y : m; });
    return s.replace(/\s+/g, " ").trim();
  }
  // a design word on its own (a card's shapes, a position, a size) is never an answer
  var DESIGN = /^(circle|square|triangle|ring|rings|blob|dot|dots|line|lines|wave|waves|star|stars|hexagon|diamond|arc|grid|c\d|left|right|center|centre|top|bottom|small|medium|large|xs|sm|md|lg|xl|solid|outline|filled|none|auto)$/i;
  var NONVEG_W = /\b(non[- ]?veg(etarian)?|chicken|chikken|murg|murgh|mutton|lamb|gosht|keema|kheema|kima|beef|pork|bacon|ham|salami|pepperoni|sausages?|meat|meats|meatballs?|turkey|duck|quail|veal|venison|fish|fishes|seafood|prawns?|shrimps?|crabs?|lobsters?|squid|calamari|octopus|oysters?|mussels?|clams?|scallops?|tuna|salmon|anchov(y|ies)|sardines?|mackerel|pomfret|surmai|bangda|rawas|bombil|hilsa|ilish|rohu|katla|basa|tilapia|trout|cod|haddock|jhinga|machli|machchi|bheja|paya|nihari|haleem|liver|kaleji)\b|चिकन|मुर्ग|मटन|गोश्त|कीमा|मछली|मच्छी|झींगा|मांस/i, EGG_W = /\b(eggs?|omelett?e|anda|ande|frittata|shakshuka)\b|अंडा|अंडे|ऑमलेट/i;
  /** A dish with no Diet choice: vegetarian unless its name, description or tag names meat, fish or egg (same rule as the menu). */
  function dietOf(d) {
    var t = [d.name, d.desc, d.tag].filter(function (x) { return typeof x === "string"; }).join(" ");
    if (/\bveg(etarian)?\b/i.test(t.replace(/non[- ]?veg(etarian)?/gi, "")) && !NONVEG_W.test(t.replace(/non[- ]?veg(etarian)?/gi, "x"))) return "veg";
    return NONVEG_W.test(t) ? "nonveg" : EGG_W.test(t) ? "egg" : "veg";
  }
  function off(o) { return o && typeof o === "object" && (o.on === false || o.hidden === true || o.hide === true || o.draft === true || o.visible === false || o.private === true); }

  /* ---------------- an item's facts, for point-to-point answers ---------------- */
  function num(v) { if (typeof v === "number") return v; var m = /^\s*(?:rs\.?|₹|inr|\$|€|£)?\s*([\d,]+(?:\.\d+)?)\s*$/i.exec(String(v == null ? "" : v)); return m ? +m[1].replace(/,/g, "") : NaN; }
  function money(n, cur) { return cur + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }
  function pick(it, keys) { for (var i = 0; i < keys.length; i++) if (it[keys[i]] != null && it[keys[i]] !== "") return it[keys[i]]; return undefined; }
  function factsOf(it, cur) {
    var f = {}, p = pick(it, ["price", "amount", "cost", "fee", "from"]), mrp = pick(it, ["mrp", "compareAt", "compare", "was", "oldPrice", "listPrice"]);
    if (isFinite(num(p))) f.price = money(num(p), cur); else if (typeof p === "string" && /\d/.test(p) && clean(p)) f.price = clean(p);
    if (isFinite(num(mrp)) && isFinite(num(p)) && num(mrp) > num(p)) f.was = money(num(mrp), cur);
    var st = pick(it, ["stock", "qty", "quantity", "seatsLeft", "left", "seats"]);
    if (it.soldOut === true || it.inStock === false || it.available === false) f.stock = "Out of stock";
    else if (typeof st === "number") f.stock = st > 0 ? "In stock" + (st <= 10 ? " (" + st + " left)" : "") : "Out of stock";
    else if (it.inStock === true || it.available === true) f.stock = "In stock";
    var opt = pick(it, ["sizes", "options", "variants", "colors", "colours"]), on = it.sizes ? "Sizes" : it.colors || it.colours ? "Colours" : "Options";
    if (Array.isArray(it.variants) && it.variants.some(function (x) { return x && typeof x === "object" && isFinite(num(x.price)); })) {
      var vs = it.variants.filter(function (x) { return x && typeof x === "object" && clean(x.label || x.name || "") && !off(x); });
      f.opts = "Sizes: " + vs.slice(0, 8).map(function (x) { return clean(x.label || x.name) + (isFinite(num(x.price)) ? " " + money(num(x.price), cur) : ""); }).join(", ");
      var ps = vs.map(function (x) { return num(x.price); }).filter(isFinite);
      if (!f.price && ps.length) f.price = (Math.min.apply(null, ps) === Math.max.apply(null, ps) ? "" : "from ") + money(Math.min.apply(null, ps), cur);
      opt = null;
    }
    var sp = String(it.spice == null ? "" : it.spice); if (/^[123]$/.test(sp)) f.spice = ["", "Mild", "Medium spicy", "Hot"][+sp];
    if (Array.isArray(it.addons)) { var ex = []; it.addons.forEach(function (g) { (g && Array.isArray(g.options) ? g.options : []).forEach(function (x) { if (typeof x === "string") { var ix = x.lastIndexOf("="); x = { label: ix > 0 ? x.slice(0, ix) : x, price: ix > 0 ? x.slice(ix + 1) : "" }; } var n = x && clean(x.label || x.name || ""); if (n) ex.push(n + (isFinite(num(x.price)) && num(x.price) > 0 ? " +" + money(num(x.price), cur) : "")); }); }); if (ex.length) f.extras = "Extras: " + ex.slice(0, 6).join(", "); }
    if (Array.isArray(opt)) { var o = opt.map(function (x) { return typeof x === "string" ? clean(x) : x && typeof x === "object" ? clean(x.name || x.label || x.size || x.title || "") : ""; }).filter(function (x) { return x && !DESIGN.test(x) || /^(s|m|l|xl|xxl|xs)$/i.test(x); }); if (o.length) f.opts = on + ": " + o.slice(0, 8).join(", "); }
    if (K === "restaurant" && typeof it.diet === "string" && !clean(it.diet) && (it.price != null || it.desc)) { var ad = dietOf(it); f.diet = ad === "nonveg" ? "Non-vegetarian" : ad === "egg" ? "Contains egg" : "Vegetarian"; }
    else if (typeof it.veg === "boolean") f.diet = it.veg ? "Vegetarian" : "Non-vegetarian";
    else if (typeof it.diet === "string" && clean(it.diet)) f.diet = /non/i.test(it.diet) ? "Non-vegetarian" : /egg/i.test(it.diet) ? "Contains egg" : /veg/i.test(it.diet) ? "Vegetarian" : "";
    var when = pick(it, ["date", "start", "when", "day"]), time = pick(it, ["time", "slot"]);
    if (typeof when === "string" && clean(when)) f.when = clean(when) + (typeof time === "string" && clean(time) ? ", " + clean(time) : "");
    var org = pick(it, ["org", "company", "organisation", "organization", "school", "institution"]), per = pick(it, ["period", "years", "dates", "duration"]);
    if (typeof org === "string" && clean(org)) f.org = clean(org); if (typeof per === "string" && clean(per)) f.period = clean(per);
    var where = pick(it, ["venue", "where", "room", "hall", "stage"]); if (typeof where === "string" && clean(where)) f.where = clean(where);
    if (it.open || it.close || it.closed === true) { f.hours = it.closed === true ? "Closed" : [clean(it.open), clean(it.close)].filter(Boolean).join(" to ") + (it.open2 && it.close2 ? " and " + clean(it.open2) + " to " + clean(it.close2) : ""); if (typeof it.day === "string" && clean(it.day)) { f.day = clean(it.day); delete f.when; } }
    return Object.keys(f).length ? f : null;
  }
  function descOf(it) {
    var d = pick(it, ["desc", "description", "summary", "blurb", "text", "body", "about", "note", "detail", "details", "a", "answer"]);
    if (typeof d === "string" && !CODEISH.test(d)) return clean(d);
    if (Array.isArray(it.bullets)) return it.bullets.filter(function (x) { return typeof x === "string"; }).map(clean).slice(0, 3).join(" ");
    return "";
  }

  /* ---------------- the index ---------------- */
  var LABEL = { about: "About", skills: "Skills", work: "Work", projects: "Projects", learning: "Learning", contact: "Contact", hero: "Home", products: "Products", categories: "Categories", shop: "Shop", policies: "Policies", home: "Home", highlights: "Highlights", specials: "Specials", food: "Menu", offers: "Offers", gallery: "Gallery", events: "Events", press: "Press", order: "Order online", reserve: "Book a table", hours: "Opening hours", faq: "Questions", cta: "Get in touch", services: "Services", stats: "Numbers", process: "How we work", pricing: "Pricing", schedule: "Schedule", tickets: "Tickets", register: "Register", venue: "Venue", event: "The event", portfolio: "Portfolio", testimonials: "What people say", clients: "Clients", team: "Team", notice: "Notice" };
  var TITLE_KEYS = ["title", "name", "q", "question", "heading", "label", "dish", "item"];
  /** The website's own name: the person on a portfolio, the business, restaurant, store or event elsewhere. */
  function siteName() {
    var b = C.brand || {}, h = C.hero || {};
    var person = [h.firstName, h.lastName].filter(function (x) { return typeof x === "string" && x.trim(); }).join(" ").trim();
    var n = K === "portfolio" ? (person || b.logoText || b.name) : (b.name || b.logoText || person);
    return clean(String(n || "")).replace(/\s+/g, " ").slice(0, 60);
  }
  /** The website's logo picture, if one is set. */
  function siteLogo() {
    // the logo the page already shows (its address is already worked out, uploaded pictures included)
    var sel = ["a.brand img", ".brand img", "header img.logo", "nav img.logo", "img.logo", ".logo img", "[class*=brand] img", "header [class*=logo] img"];
    for (var i = 0; i < sel.length; i++) { var im = document.querySelector(sel[i]); if (im && !im.closest("#pc-root") && (im.currentSrc || im.src) && !/^data:image\/gif/.test(im.currentSrc || im.src)) return im.currentSrc || im.src; }
    var b = C.brand || {}, v = K === "portfolio" ? (b.icon || b.logo) : (b.logo || b.icon);
    if (v && typeof v === "object") {
      var host = null; try { var he = document.getElementById("site-host"); host = he ? JSON.parse(he.textContent) : null; } catch (e) { host = null; }
      v = v.url || v.src || (v.path ? (host && host.assets && /^assets\/uploads\//.test(v.path) ? host.assets + String(v.path).split("/").map(encodeURIComponent).join("/") : v.path) : "");
    }
    return typeof v === "string" && /^(https?:|data:image\/|\/|\.\/|assets\/|media\/)/i.test(v.trim()) ? v.trim() : "";
  }
  function greeting() {
    var g = String(P.greeting || "").trim();
    if (g && g !== "Hi! Ask me anything about this website.") return g;
    var n = siteName(); return n ? "Hi! Ask me anything about " + n + "." : "Hi! Ask me anything about this website.";
  }
  function dotHtml() {
    var src = siteLogo(), n = siteName() || String(P.name || "Picachat");
    return '<span class="pc-dot' + (src ? ' pc-logo' : '') + '" aria-hidden="true">' + (src ? '<img src="' + esc(src) + '" alt="">' : esc(n.charAt(0).toUpperCase())) + '</span>';
  }
  function nice(k) { return LABEL[k] || String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, function (c) { return c.toUpperCase(); }); }
  function build(C, kind, cur) {
    var docs = [];
    function texts(o, inPeople, depth, out, flat) {
      if (depth > 5 || o == null || off(o)) return;
      if (typeof o === "string") { if (!CODEISH.test(o)) { var t = clean(o); if (t.length > 1 && !(/^[a-z]{1,3}$/.test(t)) && !DESIGN.test(t)) out.push(t); } return; }
      if (typeof o === "number") return;
      if (Array.isArray(o)) { o.forEach(function (x) { texts(x, inPeople, depth + 1, out); }); return; }
      if (typeof o !== "object") return;
      Object.keys(o).forEach(function (k) {
        if (SKIP_KEY.test(k) || /(^|[A-Z_])(email|phone|url|link|image|img|photo|icon|logo|token|secret|key|id)$/i.test(k)) return;
        if (inPeople && PEOPLE_KEY.test(k)) return;
        var v = o[k];
        if (/^(price|amount|from|cost|fee|mrp)$/i.test(k) && (typeof v === "number" || /^\d[\d,.]*$/.test(String(v)))) { out.push("price " + cur + Number(String(v).replace(/,/g, "")).toLocaleString("en-IN")); return; }
        if (/^(veg|vegetarian)$/i.test(k) && typeof v === "boolean") { out.push(v ? "vegetarian veg" : "non-vegetarian non-veg"); return; }
        if (k === "spice") { var sv = String(v); if (sv === "1") out.push("mild"); else if (sv === "2") out.push("spicy medium"); else if (sv === "3") out.push("spicy hot"); return; }
        if (k === "diet" && typeof v === "string" && !v.trim() && kind === "restaurant") { var ad0 = dietOf(o); out.push(ad0 === "nonveg" ? "non-vegetarian non-veg" : ad0 === "egg" ? "egg" : "vegetarian veg"); return; }
        if (/^(diet|food_type|foodType|type)$/i.test(k) && typeof v === "string" && /^(veg|vegetarian|non-?veg|egg|vegan)$/i.test(v.trim())) { out.push(/non/i.test(v) ? "non-vegetarian non-veg" : /egg/i.test(v) ? "egg" : /vegan/i.test(v) ? "vegan vegetarian veg" : "vegetarian veg"); return; }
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
      if (SKIP_TOP.test(sec) || !shown(sec)) return;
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
          // an item with nothing of its own to say (no title, no words) isn't an answer
          if (!title && !out.length) return;
          if (out.length || title) docs.push({ sec: sec, title: title || ctx, text: (ctx && title && ctx !== head ? ctx + " · " : "") + out.join(" · "), item: it.slug || it.id || "", i: i, kind: key, facts: ppl ? null : factsOf(it, cur), desc: ppl ? "" : descOf(it), ctx: ctx !== head ? ctx : "" });
          Object.keys(it).forEach(function (k) { var v = it[k]; if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && !SKIP_KEY.test(k) && !/^(variants|sizes|addons|extras|choices|portions|options)$/i.test(k)) addList(k, v, ppl || PEOPLE.test(k), title || ctx, depth + 1); });
        });
      }
      lists.forEach(function (L) { addList(L[0], L[1], people || PEOPLE.test(L[0]), head, 1); });
    });
    docs.forEach(function (d) { d.tw = words(d.title); d.bw = words(d.text + " " + nice(d.sec) + " " + (d.kind || "")); d.len = d.bw.length; });
    var avg = docs.reduce(function (a, d) { return a + d.len; }, 0) / Math.max(1, docs.length), df = {};
    docs.forEach(function (d) { var seen = {}; d.tw.concat(d.bw).forEach(function (w) { if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; } }); });
    return { docs: docs, df: df, avg: avg, n: docs.length, vocab: Object.keys(df), cur: cur };
  }

  /* ---------------- words ---------------- */
  var STOP = {}; "a an the is are am was were be been do does did i me my we our you your it its of to in on at for from with and or but if then so as by about can could would should will shall may might have has had this that these those there here what which who whom whose when where why how any some all please tell know want need get show give much many more most just also very there's what's i'm i'd let us".split(" ").forEach(function (w) { STOP[w] = 1; });
  var SYN = { veg: "vegetarian", vegetarian: "veg", nonveg: "non-veg", timing: "hours", timings: "hours", time: "hours", open: "hours", opening: "hours", close: "hours", closing: "hours", cost: "price", rate: "price", rates: "price", charges: "price", fees: "price", fee: "price", cheap: "price", budget: "price", rs: "price", rupees: "price", book: "reserve", booking: "reserve", reservation: "reserve", table: "reserve", ticket: "tickets", pass: "tickets", passes: "tickets", entry: "tickets", refund: "refunds", return: "refunds", returns: "refunds", exchange: "refunds", deliver: "shipping", delivery: "shipping", ship: "shipping", dispatch: "shipping", kurti: "kurta", kurtas: "kurta", job: "work", experience: "work", hire: "contact", available: "availability", reach: "contact", call: "contact", whatsapp: "contact", mail: "contact", email: "contact", phone: "contact", number: "contact", address: "contact", location: "venue", where: "venue", services: "service", offer: "offers", discount: "offers", deal: "offers", deals: "offers", sale: "offers", menu: "food", dish: "food", dishes: "food", eat: "food", skills: "skill", tech: "skill", stack: "skill", projects: "project", portfolio: "project" };
  /* Questions in other languages and scripts: everyday words for what visitors ask about, each pointing to the English
     words the website's content is searched with. Built in (no translation service): Hindi, Marathi, Gujarati, Punjabi,
     Bengali, Tamil, Telugu, Kannada, Malayalam, Urdu (in their own scripts and in Roman letters, as people type them),
     Arabic, Spanish, French and German. Answers come in the website's own language. */
  var LEXICON = {
    "events catering": "party parties birthday anniversary wedding function get-together gathering bulk पार्टी शादी समारोह कैटरिंग फंक्शन",
    "price cost": "कीमत कीमतें दाम मूल्य कितना कितने कितनी रेट किंमत किती કિંમત કેટલા કેટલું ਕੀਮਤ ਕਿੰਨਾ ਕਿੰਨੇ দাম কত বিলে விலை எவ்வளவு ధర ఎంత ಬೆಲೆ ಎಷ್ಟು വില എത്ര قیمت کتنا کتنے کتنی سعر بكم كم kimat keemat kimmat daam kitna kitne kitni kiti ketla ketlu kinna koto vilai evvalavu dhara entha bele eshtu vila ethra precio cuanto cuánto cuesta prix combien coûte coute preis kostet wieviel",
    "hours open timing": "समय टाइम बजे खुला खुलता खुलते खुली बंद वेळ उघडे केव्हा સમય ખુલ્લું ਸਮਾਂ ਖੁੱਲ੍ਹਾ সময় খোলা நேரம் திறந்து సమయం తెరిచి ಸಮಯ ತೆರೆದ സമയം തുറന്ന وقت کھلا مفتوح samay khula khulta khulte khuli khulega khulegi khule khulse khulshe baje vaage vage band vel ughadta ughde neram samayam horario abierto abren horaires ouvert öffnungszeiten geöffnet",
    "food menu": "मेनू खाना भोजन व्यंजन जेवण ભોજન જમવાનું ਖਾਣਾ খাবার উণবু உணவு சாப்பாடு భోజనం ಊಟ ഭക്ഷണം کھانا طعام قائمة khana bhojan jevan jaman khaana saapadu bhojanam oota menú comida nourriture speisekarte essen",
    "shipping delivery": "डिलीवरी पहुंचाना पहुँचाना शिपिंग भेजना डिलिव्हरी ડિલિવરી ਡਿਲੀਵਰੀ ডেলিভারি டெலிவரி డెలివరీ ಡೆಲಿವರಿ ഡെലിവറി ڈیلیوری ترسیل توصيل shipping envío envio entrega livraison lieferung versand",
    "refunds return": "वापसी रिफंड लौटाना वापस परतावा પરત ਵਾਪਸੀ ফেরত திருப்பி వాపసు ಹಿಂತಿರುಗಿ തിരികെ واپسی استرجاع wapsi wapas vapas devolución devolucion reembolso retour remboursement rückgabe erstattung",
    "reserve booking table": "बुक बुकिंग टेबल आरक्षण आरक्षित बुकिंग બુકિંગ ਬੁਕਿੰਗ বুকিং முன்பதிவு బుకింగ్ ಬುಕಿಂಗ್ ബുക്കിംഗ് بکنگ حجز booking reservar reserva mesa réserver reserver réservation tisch reservieren",
    "stock available availability": "उपलब्ध स्टॉक मिलेगा मिलेगी मिलता मिलती उपलब्ध ઉપલબ્ધ ਉਪਲਬਧ পাওয়া উপলব্ধ கிடைக்கும் అందుబాటులో ಲಭ್ಯ ലഭ്യമാണ് دستیاب متوفر uplabdh milega milegi milta milti available disponible verfügbar",
    "offers discount": "ऑफर छूट डिस्काउंट सेल सवलत ઑફર ડિસ્કાઉન્ટ ਛੋਟ ছাড় অফার தள்ளுபடி తగ్గింపు ರಿಯಾಯಿತಿ കിഴിവ് رعایت خصم عرض chhoot chhut offer oferta descuento promo réduction reduction angebot rabatt",
    "vegetarian veg": "vegetarian शाकाहारी वेज शाकाहार શાકાહારી ਸ਼ਾਕਾਹਾਰੀ নিরামিষ சைவ శాకాహార ಸಸ್ಯಾಹಾರ സസ്യാഹാര سبزی نباتي shakahari vegetariano végétarien vegetarien vegetarisch",
    "tickets": "टिकट टिकिट તિકિટ ਟਿਕਟ টিকিট டிக்கெட் టికెట్ ಟಿಕೆಟ್ ടിക്കറ്റ് ٹکٹ تذكرة tikat ticket entradas boleto billets billet",
    "size": "साइज आकार माप સાઇઝ ਸਾਈਜ਼ সাইজ அளவு సైజు ಗಾತ್ರ വലിപ്പം سائز مقاس talla taille größe grösse",
    "service": "सेवा सेवाएं सेवाएँ સેવા ਸੇਵਾ সেবা சேவை సేవ ಸೇವೆ സേവനം سروس خدمة sewa seva servicios servicio services dienstleistung",
    "date day schedule": "कब तारीख दिन कधी तारीख ક્યારે ਕਦੋਂ কবে எப்போது ఎప్పుడు ಯಾವಾಗ എപ്പോൾ کب متى kab kadhi kyare kado kobe eppodhu eppudu yavaga eppol cuándo cuando fecha quand wann datum",
    "about": "बारे परिचय માહિતી ਬਾਰੇ সম্পর্কে பற்றி గురించి ಬಗ್ಗೆ കുറിച്ച് بارے حول baare bare sobre propos über ueber",
  };
  var DAYS = { sunday: "रविवार इतवार ravivar itvaar itwar रविवारी ஞாயிறு ఆదివారం ಭಾನುವಾರ ഞായർ রবিবার રવિવાર ਐਤਵਾਰ اتوار الأحد domingo dimanche sonntag", monday: "सोमवार somvar सोमवारी திங்கள் సోమవారం ಸೋಮವಾರ തിങ്കൾ সোমবার સોમવાર ਸੋਮਵਾਰ پیر الاثنين lunes lundi montag", tuesday: "मंगलवार mangalvar मंगळवार செவ்வாய் మంగళవారం ಮಂಗಳವಾರ ചൊവ്വ মঙ্গলবার મંગળવાર ਮੰਗਲਵਾਰ منگل الثلاثاء martes mardi dienstag", wednesday: "बुधवार budhvar புதன் బుధవారం ಬುಧವಾರ ബുധൻ বুধবার બુધવાર ਬੁੱਧਵਾਰ بدھ الأربعاء miércoles miercoles mercredi mittwoch", thursday: "गुरुवार बृहस्पतिवार guruvar brihaspativar वियाழன் வியாழன் గురువారం ಗುರುವಾರ വ്യാഴം বৃহস্পতিবার ગુરુવાર ਵੀਰਵਾਰ جمعرات الخميس jueves jeudi donnerstag", friday: "शुक्रवार shukravar வெள்ளி శుక్రవారం ಶುಕ್ರವಾರ വെള്ളി শুক্রবার શુક્રવાર ਸ਼ੁੱਕਰਵਾਰ جمعہ الجمعة viernes vendredi freitag", saturday: "शनिवार shanivar சனி శనివారం ಶನಿವಾರ ശനി শনিবার શનિવાર ਸ਼ਨੀਵਾਰ ہفتہ السبت sábado sabado samedi samstag" };
  Object.keys(DAYS).forEach(function (d) { LEXICON[d + " hours"] = DAYS[d]; });
  // contact words (the answer is the website's own contact details, where it shows them)
  var LEX_CONTACT = "संपर्क फोन फ़ोन नंबर मोबाइल ईमेल व्हाट्सएप पता कहाँ कहां कहा संपर्क पत्ता कुठे સંપર્ક ફોન સરનામું ક્યાં ਸੰਪਰਕ ਫ਼ੋਨ ਪਤਾ ਕਿੱਥੇ যোগাযোগ ফোন ঠিকানা কোথায় தொடர்பு தொலைபேசி முகவரி எங்கே సంప్రదించ ఫోన్ చిరునామా ఎక్కడ ಸಂಪರ್ಕ ಫೋನ್ ವಿಳಾಸ ಎಲ್ಲಿ ബന്ധപ്പെടുക ഫോൺ വിലാസം എവിടെ رابطہ فون پتہ کہاں اتصال هاتف عنوان أين sampark phone number mobile pata kahan kaha kuthe sarnamu kyan kithe thikana kothay mugavari enge chirunama ekkada vilasa elli vilasam evide contacto teléfono telefono correo dirección direccion dónde donde téléphone telephone adresse où kontakt telefon wo".split(" ");
  var LEX_HELLO = "नमस्ते नमस्कार हेलो हाय नमस्कार નમસ્તે ਸਤਿ ਸ੍ਰੀ নমস্কার வணக்கம் నమస్కారం ನಮಸ್ಕಾರ നമസ്കാരം سلام مرحبا namaste namaskar namaskaram vanakkam hola bonjour salut hallo".split(" ");
  var LEX_THANKS = "धन्यवाद शुक्रिया आभार આભાર ਧੰਨਵਾਦ ধন্যবাদ நன்றி ధన్యవాదాలు ಧನ್ಯವಾದ നന്ദി شکریہ شكرا dhanyavad dhanyavaad shukriya abhar nandri gracias merci danke".split(" ");
  var LEX = {}, LEXP = [];
  Object.keys(LEXICON).forEach(function (en) { LEXICON[en].split(/\s+/).forEach(function (w) { if (w) { LEX[w.toLowerCase()] = en; } }); });
  Object.keys(LEX).forEach(function (w) { if (!/^[a-zà-ÿ]+$/.test(w) || w.length >= 6) LEXP.push(w); });
  var CSET = {}; LEX_CONTACT.forEach(function (w) { CSET[w.toLowerCase()] = 1; });
  function lexOf(w) {
    if (LEX[w]) return LEX[w];
    // a word with a grammatical ending (कीमतें, விலையை, ఎంతకు): its root
    for (var i = 0; i < LEXP.length; i++) { var k = LEXP[i]; if (k.length >= 2 && w.length > k.length && w.indexOf(k) === 0) return LEX[k]; }
    return "";
  }
  var DEVA = { "क": "k", "ख": "k", "ग": "g", "घ": "g", "च": "c", "छ": "c", "ज": "j", "झ": "j", "ट": "t", "ठ": "t", "ड": "d", "ढ": "d", "ण": "n", "त": "t", "थ": "t", "द": "d", "ध": "d", "न": "n", "प": "p", "फ": "f", "ब": "b", "भ": "b", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "s", "ष": "s", "स": "s", "ह": "h", "ज़": "z", "फ़": "f", "ड़": "r", "क़": "k", "ગ": "g", "ક": "k", "ખ": "k", "ઘ": "g", "ચ": "c", "છ": "c", "જ": "j", "ટ": "t", "ઠ": "t", "ડ": "d", "ઢ": "d", "ણ": "n", "ત": "t", "થ": "t", "દ": "d", "ધ": "d", "ન": "n", "પ": "p", "ફ": "f", "બ": "b", "ભ": "b", "મ": "m", "ય": "y", "ર": "r", "લ": "l", "વ": "v", "શ": "s", "ષ": "s", "સ": "s", "હ": "h" };
  /** A word's consonant sounds (Latin, Devanagari or Gujarati), to match an English word written in another script. */
  function skel(w) {
    if (/^[a-z]+$/.test(w)) return w.replace(/ph/g, "f").replace(/ck/g, "k").replace(/c(?=[eiy])/g, "s").replace(/q/g, "k").replace(/x/g, "ks").replace(/w/g, "v").replace(/sh|ch/g, function (m) { return m === "sh" ? "s" : "c"; }).replace(/[aeiouy]/g, "").replace(/(.)\1+/g, "$1");
    var o = ""; for (var i = 0; i < w.length; i++) { var c = w[i] + (w[i + 1] === "\u093C" ? w[i + 1] : ""); if (DEVA[c]) o += DEVA[c]; else if (DEVA[w[i]]) o += DEVA[w[i]]; }
    return o.replace(/(.)\1+/g, "$1");
  }
  var SKEL = null;
  function anyIn(text, list) { var t = " " + String(text || "").toLowerCase() + " "; for (var i = 0; i < list.length; i++) { var w = list[i]; if (!w) continue; if (/^[a-zà-ÿ]+$/.test(w) ? new RegExp("[^\\p{L}]" + w + "[^\\p{L}]", "u").test(t) : t.indexOf(w) >= 0) return true; } return false; }
  function stem(w) { return w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : w.length === 4 && /[^s]s$/.test(w) && /^[a-z]+$/.test(w) ? w.slice(0, 3) : w; }
  function words(s) {
    var out = [];
    String(s || "").toLowerCase().replace(/[’']/g, "").replace(/non[\s-]veg/g, "nonveg").split(/[^\p{L}\p{M}\p{N}₹$€£]+/u).forEach(function (w) {
      if (!w || STOP[w] || w.length < 2 && !/\d/.test(w)) return;
      var lx = lexOf(w); if (lx) { lx.split(" ").forEach(function (x) { out.push(stem(x)); }); if (!/^[a-z0-9]+$/.test(w)) return; }
      if (GRAM[w]) return;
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
    if (!ix.sk) { ix.sk = {}; ix.vocab.forEach(function (v) { if (/^[a-z]{3,}$/.test(v)) { var k = skel(v); if (k.length >= 2) (ix.sk[k] = ix.sk[k] || []).push(v); } }); }
    q.forEach(function (w) {
      if (ix.df[w]) { out.push(w); return; }
      if (/[\u0900-\u097F\u0A80-\u0AFF]/.test(w)) { var sk = skel(w), m = ix.sk[sk]; if (m && (sk.length >= 3 || m.length === 1)) { out.push(m[0]); return; } }
      if (w.length >= 5) { var f = ix.vocab.filter(function (v) { return v.length >= 4 && near(w, v); }); if (f.length) { out.push(f[0]); return; } }
      out.push(w);
    });
    return out;
  }
  function search(ix, text) {
    var q = expand(words(text), ix); if (!q.length) return [];
    // words this website never uses (other languages' grammar words) don't count against a match
    var known = Math.max(1, q.filter(function (w) { return ix.df[w]; }).length);
    var res = ix.docs.map(function (d) {
      var s = 0, hit = 0;
      q.forEach(function (w) {
        var tf = 0, tt = 0; d.bw.forEach(function (x) { if (x === w) tf++; }); d.tw.forEach(function (x) { if (x === w) tt++; });
        if (!tf && !tt) return; hit++;
        var idf = Math.log(1 + (ix.n - (ix.df[w] || 0) + 0.5) / ((ix.df[w] || 0) + 0.5));
        s += idf * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * d.len / (ix.avg || 1)))) + idf * 2.6 * Math.min(tt, 2);
      });
      if (q.indexOf(stem(d.sec.toLowerCase())) >= 0) s += 1.2;
      return { d: d, s: s * (0.6 + 0.4 * hit / known), hit: hit };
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

  /* ---------------- replying in the visitor's language ----------------
     The question's language is worked out from its script, or, for Indian languages typed in English letters
     ("kitne ka hai", "kiti aahe", "ketla nu che"), from their everyday grammar words. Picachat's own sentences are then
     written in that language (in the same letters the visitor used); the website's content stays as the site wrote it.
     Built in: no translation service. */
  var LANG = "en";
  var ROMAN = {
    hil: { s: /\b(kya|kyaa|hai|hain|kitna|kitne|kitni|kab|kahan|kaise|kaisa|kaun|kon|mujhe|muje|mjhe|chahiye|chaiye|chahie|milega|milegi|milta|milti|batao|bataiye|bataye|nahi|nahin|aap|apka|aapka|apki|dikhao|sakte|sakta|sakti|hoga|hogi|wala|wali|kuch|kidhar|yahan|waha|abhi)\b/g },
    mrl: { s: /\b(aahe|ahe|ahet|aahet|kiti|kuthe|kadhi|pahije|milel|milte|sanga|sangal|tumhi|tumcha|tumchi|amhala|mala|kasa|kashi|nahi\s+ka|hota|hoil|kay\s+aahe)\b/g },
    gul: { s: /\b(chhe|che|shu|su\s+che|ketla|ketlu|ketli|kyare|kya\s+che|joie|joiye|malse|male|tame|tamne|amne|mane|kem|kevi|kevu|nathi|hatu)\b/g },
    pal: { s: /\b(kinna|kinne|kithe|kado|chahida|chahidi|tusi|tuhade|sanu|menu\s+dasso|dasso|haiga|hegi|milu|miluga)\b/g },
    bnl: { s: /\b(koto|kothay|kobe|achhe|ache|apnar|amar\s+jonno|lagbe|pabo|paowa|jabe|keno|kemon|bolun|dekhan)\b/g },
  };
  function langOf(t) {
    t = String(t || "");
    if (/[\u0A80-\u0AFF]/.test(t)) return "gu";
    if (/[\u0A00-\u0A7F]/.test(t)) return "pa";
    if (/[\u0980-\u09FF]/.test(t)) return "bn";
    if (/[\u0B80-\u0BFF]/.test(t)) return "ta";
    if (/[\u0C00-\u0C7F]/.test(t)) return "te";
    if (/[\u0C80-\u0CFF]/.test(t)) return "kn";
    if (/[\u0D00-\u0D7F]/.test(t)) return "ml";
    if (/[\u0600-\u06FF]/.test(t)) return /[ٹڈڑںےہکگپچژ]/.test(t) ? "ur" : "en";
    if (/[\u0900-\u097F]/.test(t)) return /(आहे|आहेत|काय|किती|कुठे|कधी|पाहिजे|मिळेल|सांगा|तुम्ही|आम्हाला|मला|नाही का)/.test(t) ? "mr" : "hi";
    var l = " " + t.toLowerCase().replace(/[’']/g, "") + " ", best = "", bn = 0;
    Object.keys(ROMAN).forEach(function (k) { var m = l.match(ROMAN[k].s) || []; if (m.length > bn) { bn = m.length; best = k; } });
    // one telling word is enough in a short question; a longer one needs two (English has a "hai" or a "che" now and then)
    if (best && (bn >= 2 || l.trim().split(/\s+/).length <= 6)) return best;
    if (/[¿¡ñ]|\b(qué|que|cuánto|cuanto|cuánta|dónde|donde|tienen|hay|precio|horario|abren|está|esta abierto|ustedes)\b/i.test(l) && /\b(qué|cuánto|cuanto|dónde|donde|tienen|hay|precio|horario|abren|ustedes)\b|[¿¡]/i.test(l)) return "es";
    if (/\b(combien|où|quel|quelle|quels|est-ce|avez-vous|vous|prix|horaires|ouvert|ouverte)\b/i.test(l)) return "fr";
    if (/\b(wie viel|wieviel|wo ist|wann|haben sie|preis|geöffnet|gibt es|kostet|öffnungszeiten)\b/i.test(l)) return "de";
    return "en";
  }
  var TR = {
    en: { costs: "{x} is {p}.", nf: "I couldn't find anything about “{x}” on this website.", nf0: "I couldn't find that on this website.", close: "The closest I have is this:", no: "It doesn't look like this is offered here. The team can tell you for sure.", team: "You can ask the team directly:", eg: "You could ask me, for example:", off: "I can only help with questions about this website: what it offers, prices, timings and how to get in touch.", match: "These match what you asked:", many: "Here are the closest matches:", which: "I found a few that match. Which one do you mean?", whichP: "Which one would you like the price of? Here are a few:", dym: "I'm not sure I understood “{x}”. Did you mean one of these?", fix: "Showing results for “{x}”.", yes: "Yes.", rel: "Related:", hrs: "Here are the opening hours:", openOn: "On {d}, we're open {h}.", shut: "We're closed on {d}.", reach: "Here's how to reach {x}:", ty: "You're welcome! Is there anything else I can help with?", sec: "I can only help with what this website offers: its content, products, prices, availability, delivery and how to get in touch. I can't share anything about its systems or security.", count: "There are {n}:", low: "The lowest price is {x}:", high: "The highest price is {x}:", under: "Here's what's listed under {x}:", status: "For your order's status, use the link in your order e-mail. If you need help, the team can check it for you.", more: "Tell me a little more and I'll look again. For example:" },
    hi: { costs: "{x} की कीमत {p} है।", nf: "इस वेबसाइट पर “{x}” के बारे में कुछ नहीं मिला।", nf0: "यह इस वेबसाइट पर नहीं मिला।", close: "सबसे करीब यह है:", no: "लगता है यह यहाँ उपलब्ध नहीं है। पक्का जानने के लिए टीम से पूछ सकते हैं।", team: "आप सीधे टीम से पूछ सकते हैं:", eg: "आप ऐसे पूछ सकते हैं:", off: "मैं सिर्फ़ इस वेबसाइट के बारे में मदद कर सकता हूँ: क्या मिलता है, दाम, समय और संपर्क।", match: "ये आपके सवाल से मेल खाते हैं:", many: "सबसे करीबी नतीजे:", which: "कुछ मिलते-जुलते मिले। आप कौन-सा पूछ रहे हैं?", whichP: "किसका दाम जानना है? कुछ ये हैं:", dym: "“{x}” समझ नहीं आया। क्या आपका मतलब इनमें से कोई है?", fix: "“{x}” के नतीजे:", yes: "हाँ।", rel: "इनसे जुड़े:", hrs: "खुलने का समय:", openOn: "{d} को हम {h} खुले रहते हैं।", shut: "{d} को हम बंद रहते हैं।", reach: "{x} से ऐसे संपर्क करें:", ty: "आपका स्वागत है! और कुछ मदद चाहिए?", sec: "मैं सिर्फ़ इस वेबसाइट की जानकारी दे सकता हूँ: सामान, दाम, उपलब्धता, डिलीवरी और संपर्क। इसके सिस्टम या सुरक्षा के बारे में कुछ नहीं बता सकता।", count: "कुल {n} हैं:", low: "सबसे कम दाम {x} है:", high: "सबसे ज़्यादा दाम {x} है:", under: "{x} में ये हैं:", status: "ऑर्डर की स्थिति के लिए अपने ऑर्डर ई-मेल का लिंक खोलें। ज़रूरत हो तो टीम देख लेगी।", more: "थोड़ा और बताइए, मैं फिर से देखता हूँ। जैसे:" },
    hil: { costs: "{x} ki keemat {p} hai.", nf: "Is website par “{x}” ke baare mein kuch nahi mila.", nf0: "Yeh is website par nahi mila.", close: "Sabse kareeb yeh hai:", no: "Lagta hai yeh yahan available nahi hai. Pakka jaanne ke liye team se pooch sakte hain.", team: "Aap seedha team se pooch sakte hain:", eg: "Aap aise pooch sakte hain:", off: "Main sirf is website ke baare mein madad kar sakta hoon: kya milta hai, daam, timing aur contact.", match: "Yeh aapke sawaal se match karte hain:", many: "Sabse kareebi results:", which: "Kuch milte-julte mile. Aap kaunsa pooch rahe hain?", whichP: "Kiska daam jaanna hai? Kuch yeh hain:", dym: "“{x}” samajh nahi aaya. Kya aapka matlab inmein se koi hai?", fix: "“{x}” ke results:", yes: "Haan.", rel: "Inse jude:", hrs: "Khulne ka samay:", openOn: "{d} ko hum {h} khule rehte hain.", shut: "{d} ko hum band rehte hain.", reach: "{x} se aise contact karein:", ty: "Aapka swagat hai! Aur kuch madad chahiye?", sec: "Main sirf is website ki jaankari de sakta hoon: saamaan, daam, availability, delivery aur contact. Iske system ya security ke baare mein kuch nahi bata sakta.", count: "Kul {n} hain:", low: "Sabse kam daam {x} hai:", high: "Sabse zyada daam {x} hai:", under: "{x} mein yeh hain:", status: "Order ka status dekhne ke liye apne order e-mail ka link kholiye. Zaroorat ho toh team dekh legi.", more: "Thoda aur bataiye, main phir se dekhta hoon. Jaise:" },
    mr: { costs: "{x} ची किंमत {p} आहे.", nf: "या वेबसाइटवर “{x}” बद्दल काही सापडले नाही.", nf0: "हे या वेबसाइटवर सापडले नाही.", close: "सर्वात जवळचे हे आहे:", no: "हे इथे उपलब्ध नाही असे दिसते. खात्रीसाठी टीमला विचारा.", team: "तुम्ही थेट टीमला विचारू शकता:", eg: "तुम्ही असे विचारू शकता:", off: "मी फक्त या वेबसाइटबद्दल मदत करू शकतो: काय मिळते, किंमत, वेळ आणि संपर्क.", match: "हे तुमच्या प्रश्नाशी जुळतात:", many: "सर्वात जवळचे निकाल:", which: "काही जुळणारे सापडले. तुम्हाला कोणते हवे?", whichP: "कशाची किंमत हवी? काही हे आहेत:", dym: "“{x}” समजले नाही. तुम्हाला यापैकी काही म्हणायचे आहे का?", fix: "“{x}” चे निकाल:", yes: "हो.", rel: "संबंधित:", hrs: "उघडण्याच्या वेळा:", openOn: "{d} ला आम्ही {h} उघडे असतो.", shut: "{d} ला आम्ही बंद असतो.", reach: "{x} शी असा संपर्क करा:", ty: "स्वागत आहे! आणखी काही मदत हवी आहे का?", sec: "मी फक्त या वेबसाइटची माहिती देऊ शकतो: वस्तू, किंमत, उपलब्धता, डिलिव्हरी आणि संपर्क. तिच्या सिस्टम किंवा सुरक्षेबद्दल काही सांगू शकत नाही.", count: "एकूण {n} आहेत:", low: "सर्वात कमी किंमत {x} आहे:", high: "सर्वात जास्त किंमत {x} आहे:", under: "{x} मध्ये हे आहेत:", status: "ऑर्डरच्या स्थितीसाठी ऑर्डर ई-मेलमधील लिंक उघडा. गरज असल्यास टीम पाहील.", more: "थोडे अधिक सांगा, मी पुन्हा पाहतो. उदाहरणार्थ:" },
    mrl: { costs: "{x} chi kimmat {p} aahe.", nf: "Ya website var “{x}” baddal kahi sapadla nahi.", nf0: "He ya website var sapadla nahi.", close: "Sarvat javalcha he aahe:", no: "He ithe uplabdha nahi asa dista. Khatrisathi team la vichara.", team: "Tumhi thet team la vicharu shakta:", eg: "Tumhi asa vicharu shakta:", off: "Mi fakta ya website baddal madat karu shakto: kay milta, kimmat, vel aani samparka.", match: "He tumchya prashnashi julatat:", many: "Sarvat javalche nikal:", which: "Kahi julnare sapadle. Tumhala konta hava?", whichP: "Kashachi kimmat havi? Kahi he aahet:", dym: "“{x}” samajla nahi. Tumhala yapaiki kahi mhanayche aahe ka?", fix: "“{x}” che nikal:", yes: "Ho.", rel: "Sambandhit:", hrs: "Ughadnyachya vela:", openOn: "{d} la aamhi {h} ughde asto.", shut: "{d} la aamhi band asto.", reach: "{x} shi asa samparka kara:", ty: "Swagat aahe! Aankhi kahi madat havi aahe ka?", sec: "Mi fakta ya website chi mahiti deu shakto: vastu, kimmat, uplabdhata, delivery aani samparka. Tichya system kinva surakshebaddal kahi sangu shakat nahi.", count: "Ekun {n} aahet:", low: "Sarvat kami kimmat {x} aahe:", high: "Sarvat jasta kimmat {x} aahe:", under: "{x} madhe he aahet:", status: "Order chya sthitisathi order e-mail madhil link ughda. Garaj asel tar team baghel.", more: "Thoda adhik sanga, mi punha baghto. Udaharnarth:" },
    gu: { costs: "{x} ની કિંમત {p} છે.", nf: "આ વેબસાઇટ પર “{x}” વિશે કંઈ મળ્યું નહીં.", nf0: "આ વેબસાઇટ પર તે મળ્યું નહીં.", close: "સૌથી નજીકનું આ છે:", no: "લાગે છે કે આ અહીં ઉપલબ્ધ નથી. ખાતરી માટે ટીમને પૂછો.", team: "તમે સીધું ટીમને પૂછી શકો છો:", eg: "તમે આમ પૂછી શકો છો:", off: "હું ફક્ત આ વેબસાઇટ વિશે મદદ કરી શકું છું: શું મળે છે, કિંમત, સમય અને સંપર્ક.", match: "આ તમારા પ્રશ્ન સાથે મેળ ખાય છે:", many: "સૌથી નજીકના પરિણામો:", which: "થોડા મળતા આવતા મળ્યા. તમે કયું પૂછો છો?", whichP: "કોની કિંમત જાણવી છે? થોડા આ છે:", dym: "“{x}” સમજાયું નહીં. શું તમારો મતલબ આમાંથી કોઈ છે?", fix: "“{x}” ના પરિણામો:", yes: "હા.", rel: "સંબંધિત:", hrs: "ખુલવાનો સમય:", openOn: "{d} એ અમે {h} ખુલ્લા છીએ.", shut: "{d} એ અમે બંધ છીએ.", reach: "{x} નો આ રીતે સંપર્ક કરો:", ty: "તમારું સ્વાગત છે! બીજી કોઈ મદદ જોઈએ?", sec: "હું ફક્ત આ વેબસાઇટની માહિતી આપી શકું છું: વસ્તુઓ, કિંમત, ઉપલબ્ધતા, ડિલિવરી અને સંપર્ક. તેની સિસ્ટમ કે સુરક્ષા વિશે કંઈ કહી શકું નહીં.", count: "કુલ {n} છે:", low: "સૌથી ઓછી કિંમત {x} છે:", high: "સૌથી વધુ કિંમત {x} છે:", under: "{x} માં આ છે:", status: "ઓર્ડરની સ્થિતિ માટે ઓર્ડર ઈ-મેલની લિંક ખોલો. જરૂર હોય તો ટીમ જોઈ લેશે.", more: "થોડું વધુ જણાવો, હું ફરી જોઉં છું. જેમ કે:" },
    gul: { costs: "{x} ni kimmat {p} che.", nf: "Aa website par “{x}” vishe kai malyu nahi.", nf0: "Aa website par te malyu nahi.", close: "Sauthi najiknu aa che:", no: "Laage che ke aa ahiya available nathi. Khatri maate team ne pucho.", team: "Tame sidhu team ne puchi shako cho:", eg: "Tame aam puchi shako cho:", off: "Hu fakt aa website vishe madad kari shaku chu: shu male che, kimmat, samay ane sampark.", match: "Aa tamara prashna sathe mel khaay che:", many: "Sauthi najikna parinamo:", which: "Thoda malta aavta malya. Tame kayu pucho cho?", whichP: "Koni kimmat janvi che? Thoda aa che:", dym: "“{x}” samjayu nahi. Shu tamaro matlab aamathi koi che?", fix: "“{x}” na parinamo:", yes: "Ha.", rel: "Sambandhit:", hrs: "Khulvano samay:", openOn: "{d} e ame {h} khulla chhiye.", shut: "{d} e ame bandh chhiye.", reach: "{x} no aa rite sampark karo:", ty: "Tamaru swagat che! Biji koi madad joie?", sec: "Hu fakt aa website ni mahiti aapi shaku chu: vastuo, kimmat, uplabdhata, delivery ane sampark. Teni system ke suraksha vishe kai kahi shaku nahi.", count: "Kul {n} che:", low: "Sauthi ochhi kimmat {x} che:", high: "Sauthi vadhu kimmat {x} che:", under: "{x} ma aa che:", status: "Order ni sthiti maate order e-mail ni link kholo. Jarur hoy to team joi leshe.", more: "Thodu vadhu janavo, hu fari jou chu. Jem ke:" },
    pa: { costs: "{x} ਦੀ ਕੀਮਤ {p} ਹੈ।", nf: "ਇਸ ਵੈੱਬਸਾਈਟ ਉੱਤੇ “{x}” ਬਾਰੇ ਕੁਝ ਨਹੀਂ ਮਿਲਿਆ।", nf0: "ਇਹ ਇਸ ਵੈੱਬਸਾਈਟ ਉੱਤੇ ਨਹੀਂ ਮਿਲਿਆ।", close: "ਸਭ ਤੋਂ ਨੇੜੇ ਇਹ ਹੈ:", no: "ਲੱਗਦਾ ਹੈ ਇਹ ਇੱਥੇ ਉਪਲਬਧ ਨਹੀਂ। ਪੱਕਾ ਜਾਣਨ ਲਈ ਟੀਮ ਨੂੰ ਪੁੱਛੋ।", team: "ਤੁਸੀਂ ਸਿੱਧਾ ਟੀਮ ਨੂੰ ਪੁੱਛ ਸਕਦੇ ਹੋ:", eg: "ਤੁਸੀਂ ਇੰਝ ਪੁੱਛ ਸਕਦੇ ਹੋ:", off: "ਮੈਂ ਸਿਰਫ਼ ਇਸ ਵੈੱਬਸਾਈਟ ਬਾਰੇ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ: ਕੀ ਮਿਲਦਾ ਹੈ, ਕੀਮਤ, ਸਮਾਂ ਅਤੇ ਸੰਪਰਕ।", match: "ਇਹ ਤੁਹਾਡੇ ਸਵਾਲ ਨਾਲ ਮੇਲ ਖਾਂਦੇ ਹਨ:", many: "ਸਭ ਤੋਂ ਨੇੜਲੇ ਨਤੀਜੇ:", which: "ਕੁਝ ਮਿਲਦੇ-ਜੁਲਦੇ ਮਿਲੇ। ਤੁਸੀਂ ਕਿਹੜਾ ਪੁੱਛ ਰਹੇ ਹੋ?", whichP: "ਕਿਸ ਦੀ ਕੀਮਤ ਜਾਣਨੀ ਹੈ? ਕੁਝ ਇਹ ਹਨ:", dym: "“{x}” ਸਮਝ ਨਹੀਂ ਆਇਆ। ਕੀ ਤੁਹਾਡਾ ਮਤਲਬ ਇਨ੍ਹਾਂ ਵਿੱਚੋਂ ਕੋਈ ਹੈ?", fix: "“{x}” ਦੇ ਨਤੀਜੇ:", yes: "ਹਾਂ।", rel: "ਸੰਬੰਧਿਤ:", hrs: "ਖੁੱਲ੍ਹਣ ਦਾ ਸਮਾਂ:", openOn: "{d} ਨੂੰ ਅਸੀਂ {h} ਖੁੱਲ੍ਹੇ ਹਾਂ।", shut: "{d} ਨੂੰ ਅਸੀਂ ਬੰਦ ਹਾਂ।", reach: "{x} ਨਾਲ ਇੰਝ ਸੰਪਰਕ ਕਰੋ:", ty: "ਜੀ ਆਇਆਂ ਨੂੰ! ਹੋਰ ਕੋਈ ਮਦਦ ਚਾਹੀਦੀ ਹੈ?", sec: "ਮੈਂ ਸਿਰਫ਼ ਇਸ ਵੈੱਬਸਾਈਟ ਦੀ ਜਾਣਕਾਰੀ ਦੇ ਸਕਦਾ ਹਾਂ। ਇਸਦੇ ਸਿਸਟਮ ਜਾਂ ਸੁਰੱਖਿਆ ਬਾਰੇ ਕੁਝ ਨਹੀਂ ਦੱਸ ਸਕਦਾ।", count: "ਕੁੱਲ {n} ਹਨ:", low: "ਸਭ ਤੋਂ ਘੱਟ ਕੀਮਤ {x} ਹੈ:", high: "ਸਭ ਤੋਂ ਵੱਧ ਕੀਮਤ {x} ਹੈ:", under: "{x} ਵਿੱਚ ਇਹ ਹਨ:", status: "ਆਰਡਰ ਦੀ ਸਥਿਤੀ ਲਈ ਆਰਡਰ ਈ-ਮੇਲ ਦਾ ਲਿੰਕ ਖੋਲ੍ਹੋ। ਲੋੜ ਹੋਵੇ ਤਾਂ ਟੀਮ ਦੇਖ ਲਵੇਗੀ।", more: "ਥੋੜ੍ਹਾ ਹੋਰ ਦੱਸੋ, ਮੈਂ ਫਿਰ ਦੇਖਦਾ ਹਾਂ। ਜਿਵੇਂ:" },
    pal: { costs: "{x} di keemat {p} hai.", nf: "Is website te “{x}” baare kujh nahi milya.", nf0: "Eh is website te nahi milya.", close: "Sab ton nede eh hai:", no: "Lagda hai eh ithe available nahi. Pakka jaanan layi team nu puchho.", team: "Tusi sidha team nu puchh sakde ho:", eg: "Tusi inj puchh sakde ho:", off: "Main sirf is website baare madad kar sakda haan: ki milda hai, keemat, samaan te sampark.", match: "Eh tuhade sawaal naal mel khande ne:", many: "Sab ton nedle nateeje:", which: "Kujh milde-julde mile. Tusi kehda puchh rahe ho?", whichP: "Kis di keemat jaanni hai? Kujh eh ne:", dym: "“{x}” samajh nahi aaya. Ki tuhada matlab inhan vichon koi hai?", fix: "“{x}” de nateeje:", yes: "Haan.", rel: "Sambandhit:", hrs: "Khullan da samaan:", openOn: "{d} nu asi {h} khulle haan.", shut: "{d} nu asi band haan.", reach: "{x} naal inj sampark karo:", ty: "Ji aayan nu! Hor koi madad chahidi hai?", sec: "Main sirf is website di jaankari de sakda haan. Isde system ya suraksha baare kujh nahi dass sakda.", count: "Kul {n} ne:", low: "Sab ton ghatt keemat {x} hai:", high: "Sab ton vadh keemat {x} hai:", under: "{x} vich eh ne:", status: "Order di sthiti layi order e-mail da link kholo. Lod hove ta team dekh legi.", more: "Thoda hor dasso, main phir dekhda haan. Jiven:" },
    bn: { costs: "{x}-এর দাম {p}।", nf: "এই ওয়েবসাইটে “{x}” সম্পর্কে কিছু পাওয়া যায়নি।", nf0: "এটি এই ওয়েবসাইটে পাওয়া যায়নি।", close: "সবচেয়ে কাছের এটি:", no: "মনে হচ্ছে এটি এখানে পাওয়া যায় না। নিশ্চিত হতে টিমকে জিজ্ঞেস করুন।", team: "আপনি সরাসরি টিমকে জিজ্ঞেস করতে পারেন:", eg: "আপনি এভাবে জিজ্ঞেস করতে পারেন:", off: "আমি শুধু এই ওয়েবসাইট নিয়ে সাহায্য করতে পারি: কী পাওয়া যায়, দাম, সময় আর যোগাযোগ।", match: "এগুলো আপনার প্রশ্নের সাথে মেলে:", many: "সবচেয়ে কাছের ফলাফল:", which: "কয়েকটি মিলেছে। আপনি কোনটি জানতে চান?", whichP: "কোনটির দাম জানতে চান? কয়েকটি:", dym: "“{x}” বুঝতে পারিনি। আপনি কি এগুলোর কোনোটি বোঝাচ্ছেন?", fix: "“{x}” এর ফলাফল:", yes: "হ্যাঁ।", rel: "সম্পর্কিত:", hrs: "খোলার সময়:", openOn: "{d} আমরা {h} খোলা থাকি।", shut: "{d} আমরা বন্ধ থাকি।", reach: "{x}-এর সাথে এভাবে যোগাযোগ করুন:", ty: "আপনাকে স্বাগত! আর কোনো সাহায্য লাগবে?", sec: "আমি শুধু এই ওয়েবসাইটের তথ্য দিতে পারি। এর সিস্টেম বা নিরাপত্তা নিয়ে কিছু বলতে পারি না।", count: "মোট {n}টি:", low: "সবচেয়ে কম দাম {x}:", high: "সবচেয়ে বেশি দাম {x}:", under: "{x}-এ এগুলো আছে:", status: "অর্ডারের অবস্থা জানতে অর্ডার ই-মেলের লিঙ্ক খুলুন। দরকার হলে টিম দেখে নেবে।", more: "আরেকটু বলুন, আমি আবার দেখছি। যেমন:" },
    bnl: { costs: "{x} er dam {p}.", nf: "Ei website e “{x}” niye kichu paowa jayni.", nf0: "Eta ei website e paowa jayni.", close: "Sobcheye kacher eta:", no: "Mone hochhe eta ekhane paowa jay na. Nishchit hote team ke jigges korun.", team: "Apni sorasori team ke jigges korte paren:", eg: "Apni evabe jigges korte paren:", off: "Ami shudhu ei website niye sahajjo korte pari: ki paowa jay, dam, somoy ar jogajog.", match: "Egulo apnar proshner sathe mele:", many: "Sobcheye kacher folafol:", which: "Koyekta mileche. Apni konta jante chan?", whichP: "Kontar dam jante chan? Koyekta:", dym: "“{x}” bujhte parini. Apni ki egulor konota bojhachhen?", fix: "“{x}” er folafol:", yes: "Hya.", rel: "Somporkito:", hrs: "Kholar somoy:", openOn: "{d} amra {h} khola thaki.", shut: "{d} amra bondho thaki.", reach: "{x} er sathe evabe jogajog korun:", ty: "Apnake swagoto! Ar kono sahajjo lagbe?", sec: "Ami shudhu ei website er tothyo dite pari. Er system ba nirapotta niye kichu bolte pari na.", count: "Mot {n}ti:", low: "Sobcheye kom dam {x}:", high: "Sobcheye beshi dam {x}:", under: "{x} e egulo ache:", status: "Order er obostha jante order e-mail er link khulun. Dorkar hole team dekhe nebe.", more: "Arektu bolun, ami abar dekhchhi. Jemon:" },
    ta: { costs: "{x} விலை {p}.", nf: "இந்த இணையதளத்தில் “{x}” பற்றி எதுவும் கிடைக்கவில்லை.", nf0: "இது இந்த இணையதளத்தில் கிடைக்கவில்லை.", close: "மிக அருகில் உள்ளது இது:", no: "இது இங்கே கிடைக்காது போல் தெரிகிறது. உறுதியாக அறிய குழுவிடம் கேளுங்கள்.", team: "நீங்கள் நேரடியாக குழுவிடம் கேட்கலாம்:", eg: "நீங்கள் இப்படிக் கேட்கலாம்:", off: "இந்த இணையதளம் பற்றிய கேள்விகளுக்கு மட்டுமே உதவ முடியும்: என்ன கிடைக்கும், விலை, நேரம், தொடர்பு.", match: "இவை உங்கள் கேள்விக்குப் பொருந்துகின்றன:", many: "மிக நெருக்கமான முடிவுகள்:", which: "சில பொருந்துகின்றன. நீங்கள் எதைக் கேட்கிறீர்கள்?", whichP: "எதன் விலை வேண்டும்? சில இதோ:", dym: "“{x}” புரியவில்லை. இவற்றில் ஏதாவது சொல்கிறீர்களா?", fix: "“{x}” முடிவுகள்:", yes: "ஆம்.", rel: "தொடர்புடையவை:", hrs: "திறந்திருக்கும் நேரம்:", openOn: "{d} அன்று நாங்கள் {h} திறந்திருப்போம்.", shut: "{d} அன்று விடுமுறை.", reach: "{x} ஐ இப்படித் தொடர்பு கொள்ளுங்கள்:", ty: "நன்றி! வேறு ஏதாவது உதவி வேண்டுமா?", sec: "இந்த இணையதளத் தகவல்களை மட்டுமே தர முடியும். அதன் அமைப்பு அல்லது பாதுகாப்பு பற்றி எதுவும் சொல்ல முடியாது.", count: "மொத்தம் {n}:", low: "குறைந்த விலை {x}:", high: "அதிக விலை {x}:", under: "{x} இல் உள்ளவை:", status: "ஆர்டர் நிலைக்கு உங்கள் ஆர்டர் மின்னஞ்சலில் உள்ள இணைப்பைத் திறக்கவும். தேவைப்பட்டால் குழு பார்க்கும்.", more: "இன்னும் கொஞ்சம் சொல்லுங்கள், மீண்டும் தேடுகிறேன். உதாரணமாக:" },
    te: { costs: "{x} ధర {p}.", nf: "ఈ వెబ్‌సైట్‌లో “{x}” గురించి ఏమీ దొరకలేదు.", nf0: "ఇది ఈ వెబ్‌సైట్‌లో దొరకలేదు.", close: "దగ్గరగా ఉన్నది ఇది:", no: "ఇది ఇక్కడ అందుబాటులో లేనట్టుంది. ఖచ్చితంగా తెలుసుకోవడానికి టీమ్‌ని అడగండి.", team: "మీరు నేరుగా టీమ్‌ని అడగవచ్చు:", eg: "మీరు ఇలా అడగవచ్చు:", off: "నేను ఈ వెబ్‌సైట్ గురించి మాత్రమే సహాయం చేయగలను: ఏమి దొరుకుతుంది, ధర, సమయం, సంప్రదింపు.", match: "ఇవి మీ ప్రశ్నకు సరిపోతాయి:", many: "దగ్గరి ఫలితాలు:", which: "కొన్ని సరిపోయాయి. మీరు ఏది అడుగుతున్నారు?", whichP: "దేని ధర కావాలి? కొన్ని ఇవి:", dym: "“{x}” అర్థం కాలేదు. వీటిలో ఏదైనా అంటున్నారా?", fix: "“{x}” ఫలితాలు:", yes: "అవును.", rel: "సంబంధితవి:", hrs: "తెరిచే సమయాలు:", openOn: "{d} రోజు మేము {h} తెరిచి ఉంటాము.", shut: "{d} రోజు మూసి ఉంటాము.", reach: "{x}ని ఇలా సంప్రదించండి:", ty: "స్వాగతం! ఇంకేమైనా సహాయం కావాలా?", sec: "నేను ఈ వెబ్‌సైట్ సమాచారం మాత్రమే ఇవ్వగలను. దాని సిస్టమ్ లేదా భద్రత గురించి ఏమీ చెప్పలేను.", count: "మొత్తం {n}:", low: "అతి తక్కువ ధర {x}:", high: "అత్యధిక ధర {x}:", under: "{x}లో ఇవి ఉన్నాయి:", status: "ఆర్డర్ స్థితి కోసం మీ ఆర్డర్ ఇ-మెయిల్‌లోని లింక్ తెరవండి. అవసరమైతే టీమ్ చూస్తుంది.", more: "ఇంకొంచెం చెప్పండి, మళ్లీ వెతుకుతాను. ఉదాహరణకు:" },
    kn: { costs: "{x} ಬೆಲೆ {p}.", nf: "ಈ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ “{x}” ಬಗ್ಗೆ ಏನೂ ಸಿಗಲಿಲ್ಲ.", nf0: "ಇದು ಈ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಸಿಗಲಿಲ್ಲ.", close: "ಹತ್ತಿರದಲ್ಲಿರುವುದು ಇದು:", no: "ಇದು ಇಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ ಎನಿಸುತ್ತದೆ. ಖಚಿತವಾಗಿ ತಿಳಿಯಲು ತಂಡವನ್ನು ಕೇಳಿ.", team: "ನೀವು ನೇರವಾಗಿ ತಂಡವನ್ನು ಕೇಳಬಹುದು:", eg: "ನೀವು ಹೀಗೆ ಕೇಳಬಹುದು:", off: "ನಾನು ಈ ವೆಬ್‌ಸೈಟ್ ಬಗ್ಗೆ ಮಾತ್ರ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ: ಏನು ಸಿಗುತ್ತದೆ, ಬೆಲೆ, ಸಮಯ ಮತ್ತು ಸಂಪರ್ಕ.", match: "ಇವು ನಿಮ್ಮ ಪ್ರಶ್ನೆಗೆ ಹೊಂದುತ್ತವೆ:", many: "ಹತ್ತಿರದ ಫಲಿತಾಂಶಗಳು:", which: "ಕೆಲವು ಹೊಂದಿವೆ. ನೀವು ಯಾವುದನ್ನು ಕೇಳುತ್ತಿದ್ದೀರಿ?", whichP: "ಯಾವುದರ ಬೆಲೆ ಬೇಕು? ಕೆಲವು ಇಲ್ಲಿವೆ:", dym: "“{x}” ಅರ್ಥವಾಗಲಿಲ್ಲ. ಇವುಗಳಲ್ಲಿ ಯಾವುದಾದರೂ ಹೇಳುತ್ತಿದ್ದೀರಾ?", fix: "“{x}” ಫಲಿತಾಂಶಗಳು:", yes: "ಹೌದು.", rel: "ಸಂಬಂಧಿತ:", hrs: "ತೆರೆಯುವ ಸಮಯ:", openOn: "{d} ರಂದು ನಾವು {h} ತೆರೆದಿರುತ್ತೇವೆ.", shut: "{d} ರಂದು ಮುಚ್ಚಿರುತ್ತೇವೆ.", reach: "{x} ಅನ್ನು ಹೀಗೆ ಸಂಪರ್ಕಿಸಿ:", ty: "ಸ್ವಾಗತ! ಇನ್ನೇನಾದರೂ ಸಹಾಯ ಬೇಕೇ?", sec: "ನಾನು ಈ ವೆಬ್‌ಸೈಟ್‌ನ ಮಾಹಿತಿ ಮಾತ್ರ ನೀಡಬಲ್ಲೆ. ಅದರ ವ್ಯವಸ್ಥೆ ಅಥವಾ ಭದ್ರತೆಯ ಬಗ್ಗೆ ಏನೂ ಹೇಳಲಾರೆ.", count: "ಒಟ್ಟು {n}:", low: "ಕಡಿಮೆ ಬೆಲೆ {x}:", high: "ಹೆಚ್ಚಿನ ಬೆಲೆ {x}:", under: "{x} ನಲ್ಲಿ ಇವು ಇವೆ:", status: "ಆರ್ಡರ್ ಸ್ಥಿತಿಗೆ ನಿಮ್ಮ ಆರ್ಡರ್ ಇ-ಮೇಲ್‌ನ ಲಿಂಕ್ ತೆರೆಯಿರಿ. ಬೇಕಿದ್ದರೆ ತಂಡ ನೋಡುತ್ತದೆ.", more: "ಸ್ವಲ್ಪ ಹೆಚ್ಚು ಹೇಳಿ, ಮತ್ತೆ ಹುಡುಕುತ್ತೇನೆ. ಉದಾಹರಣೆಗೆ:" },
    ml: { costs: "{x} വില {p}.", nf: "ഈ വെബ്സൈറ്റിൽ “{x}” നെക്കുറിച്ച് ഒന്നും കണ്ടെത്തിയില്ല.", nf0: "ഇത് ഈ വെബ്സൈറ്റിൽ കണ്ടെത്തിയില്ല.", close: "ഏറ്റവും അടുത്തത് ഇതാണ്:", no: "ഇത് ഇവിടെ ലഭ്യമല്ലെന്ന് തോന്നുന്നു. ഉറപ്പിക്കാൻ ടീമിനോട് ചോദിക്കൂ.", team: "നിങ്ങൾക്ക് നേരിട്ട് ടീമിനോട് ചോദിക്കാം:", eg: "നിങ്ങൾക്ക് ഇങ്ങനെ ചോദിക്കാം:", off: "ഈ വെബ്സൈറ്റിനെക്കുറിച്ച് മാത്രമേ എനിക്ക് സഹായിക്കാനാകൂ: എന്ത് ലഭിക്കും, വില, സമയം, ബന്ധപ്പെടൽ.", match: "ഇവ നിങ്ങളുടെ ചോദ്യവുമായി യോജിക്കുന്നു:", many: "ഏറ്റവും അടുത്ത ഫലങ്ങൾ:", which: "ചിലത് യോജിക്കുന്നു. ഏതാണ് നിങ്ങൾ ചോദിക്കുന്നത്?", whichP: "ഏതിന്റെ വിലയാണ് വേണ്ടത്? ചിലത് ഇതാ:", dym: "“{x}” മനസ്സിലായില്ല. ഇവയിൽ ഏതെങ്കിലുമാണോ ഉദ്ദേശിച്ചത്?", fix: "“{x}” ഫലങ്ങൾ:", yes: "അതെ.", rel: "ബന്ധപ്പെട്ടവ:", hrs: "തുറക്കുന്ന സമയം:", openOn: "{d} ഞങ്ങൾ {h} തുറന്നിരിക്കും.", shut: "{d} അവധിയാണ്.", reach: "{x} നെ ഇങ്ങനെ ബന്ധപ്പെടാം:", ty: "സ്വാഗതം! മറ്റെന്തെങ്കിലും സഹായം വേണോ?", sec: "ഈ വെബ്സൈറ്റിലെ വിവരങ്ങൾ മാത്രമേ എനിക്ക് നൽകാനാകൂ. അതിന്റെ സിസ്റ്റത്തെക്കുറിച്ചോ സുരക്ഷയെക്കുറിച്ചോ പറയാനാവില്ല.", count: "ആകെ {n}:", low: "കുറഞ്ഞ വില {x}:", high: "കൂടിയ വില {x}:", under: "{x} ൽ ഉള്ളവ:", status: "ഓർഡർ നിലയ്ക്ക് നിങ്ങളുടെ ഓർഡർ ഇ-മെയിലിലെ ലിങ്ക് തുറക്കുക. ആവശ്യമെങ്കിൽ ടീം നോക്കും.", more: "കുറച്ചുകൂടി പറയൂ, വീണ്ടും നോക്കാം. ഉദാഹരണത്തിന്:" },
    ur: { costs: "{x} کی قیمت {p} ہے۔", nf: "اس ویب سائٹ پر “{x}” کے بارے میں کچھ نہیں ملا۔", nf0: "یہ اس ویب سائٹ پر نہیں ملا۔", close: "سب سے قریب یہ ہے:", no: "لگتا ہے یہ یہاں دستیاب نہیں۔ یقینی جاننے کے لیے ٹیم سے پوچھیں۔", team: "آپ براہِ راست ٹیم سے پوچھ سکتے ہیں:", eg: "آپ ایسے پوچھ سکتے ہیں:", off: "میں صرف اس ویب سائٹ کے بارے میں مدد کر سکتا ہوں: کیا ملتا ہے، قیمت، وقت اور رابطہ۔", match: "یہ آپ کے سوال سے ملتے ہیں:", many: "سب سے قریبی نتائج:", which: "کچھ ملتے جلتے ملے۔ آپ کون سا پوچھ رہے ہیں؟", whichP: "کس کی قیمت جاننی ہے؟ کچھ یہ ہیں:", dym: "“{x}” سمجھ نہیں آیا۔ کیا آپ کا مطلب ان میں سے کوئی ہے؟", fix: "“{x}” کے نتائج:", yes: "جی ہاں۔", rel: "متعلقہ:", hrs: "کھلنے کے اوقات:", openOn: "{d} کو ہم {h} کھلے رہتے ہیں۔", shut: "{d} کو ہم بند رہتے ہیں۔", reach: "{x} سے ایسے رابطہ کریں:", ty: "خوش آمدید! اور کوئی مدد چاہیے؟", sec: "میں صرف اس ویب سائٹ کی معلومات دے سکتا ہوں۔ اس کے سسٹم یا سیکیورٹی کے بارے میں کچھ نہیں بتا سکتا۔", count: "کل {n} ہیں:", low: "سب سے کم قیمت {x} ہے:", high: "سب سے زیادہ قیمت {x} ہے:", under: "{x} میں یہ ہیں:", status: "آرڈر کی صورتحال کے لیے اپنی آرڈر ای میل کا لنک کھولیں۔ ضرورت ہو تو ٹیم دیکھ لے گی۔", more: "تھوڑا اور بتائیں، میں پھر دیکھتا ہوں۔ جیسے:" },
    es: { costs: "{x} cuesta {p}.", nf: "No encontré nada sobre “{x}” en este sitio web.", nf0: "No lo encontré en este sitio web.", close: "Lo más parecido es esto:", no: "Parece que esto no se ofrece aquí. El equipo te lo puede confirmar.", team: "Puedes preguntar directamente al equipo:", eg: "Puedes preguntarme, por ejemplo:", off: "Solo puedo ayudar con preguntas sobre este sitio: lo que ofrece, precios, horarios y contacto.", match: "Esto coincide con tu pregunta:", many: "Los resultados más cercanos:", which: "Encontré varios. ¿Cuál quieres decir?", whichP: "¿De cuál quieres saber el precio? Algunos:", dym: "No entendí “{x}”. ¿Quisiste decir alguno de estos?", fix: "Resultados para “{x}”.", yes: "Sí.", rel: "Relacionado:", hrs: "Horario:", openOn: "El {d} abrimos {h}.", shut: "El {d} cerramos.", reach: "Así puedes contactar con {x}:", ty: "¡De nada! ¿Te ayudo con algo más?", sec: "Solo puedo ayudar con lo que ofrece este sitio. No puedo compartir nada sobre sus sistemas o su seguridad.", count: "Hay {n}:", low: "El precio más bajo es {x}:", high: "El precio más alto es {x}:", under: "Esto está en {x}:", status: "Para ver el estado de tu pedido, usa el enlace de tu correo del pedido. Si lo necesitas, el equipo lo revisa.", more: "Cuéntame un poco más y vuelvo a buscar. Por ejemplo:" },
    fr: { costs: "{x} coûte {p}.", nf: "Je n'ai rien trouvé sur « {x} » sur ce site.", nf0: "Je ne l'ai pas trouvé sur ce site.", close: "Le plus proche est ceci :", no: "Cela ne semble pas proposé ici. L'équipe pourra vous le confirmer.", team: "Vous pouvez demander directement à l'équipe :", eg: "Vous pouvez me demander par exemple :", off: "Je peux seulement répondre aux questions sur ce site : ce qu'il propose, les prix, les horaires et le contact.", match: "Ceci correspond à votre question :", many: "Les résultats les plus proches :", which: "J'en ai trouvé plusieurs. Lequel voulez-vous dire ?", whichP: "De quoi voulez-vous le prix ? En voici quelques-uns :", dym: "Je n'ai pas compris « {x} ». Vouliez-vous dire l'un de ceux-ci ?", fix: "Résultats pour « {x} ».", yes: "Oui.", rel: "À voir aussi :", hrs: "Horaires d'ouverture :", openOn: "Le {d}, nous sommes ouverts {h}.", shut: "Le {d}, nous sommes fermés.", reach: "Pour contacter {x} :", ty: "Avec plaisir ! Puis-je vous aider pour autre chose ?", sec: "Je peux seulement aider avec ce que propose ce site. Je ne peux rien dire sur ses systèmes ou sa sécurité.", count: "Il y en a {n} :", low: "Le prix le plus bas est {x} :", high: "Le prix le plus élevé est {x} :", under: "Voici ce qu'il y a dans {x} :", status: "Pour suivre votre commande, utilisez le lien de l'e-mail de commande. Si besoin, l'équipe peut vérifier.", more: "Dites-m'en un peu plus et je cherche à nouveau. Par exemple :" },
    de: { costs: "{x} kostet {p}.", nf: "Zu „{x}“ habe ich auf dieser Website nichts gefunden.", nf0: "Das habe ich auf dieser Website nicht gefunden.", close: "Am nächsten kommt das hier:", no: "Das scheint hier nicht angeboten zu werden. Das Team kann es dir sicher sagen.", team: "Du kannst das Team direkt fragen:", eg: "Du kannst mich zum Beispiel fragen:", off: "Ich helfe nur bei Fragen zu dieser Website: Angebot, Preise, Zeiten und Kontakt.", match: "Das passt zu deiner Frage:", many: "Die nächsten Treffer:", which: "Ich habe mehrere gefunden. Welches meinst du?", whichP: "Wovon möchtest du den Preis wissen? Einige davon:", dym: "„{x}“ habe ich nicht verstanden. Meinst du eines davon?", fix: "Ergebnisse für „{x}“.", yes: "Ja.", rel: "Ähnlich:", hrs: "Öffnungszeiten:", openOn: "Am {d} haben wir {h} geöffnet.", shut: "Am {d} haben wir geschlossen.", reach: "So erreichst du {x}:", ty: "Gern geschehen! Kann ich sonst noch helfen?", sec: "Ich helfe nur mit dem, was diese Website anbietet. Zu ihren Systemen oder ihrer Sicherheit sage ich nichts.", count: "Es gibt {n}:", low: "Der niedrigste Preis ist {x}:", high: "Der höchste Preis ist {x}:", under: "Das gibt es unter {x}:", status: "Den Status deiner Bestellung findest du über den Link in der Bestell-E-Mail. Bei Bedarf schaut das Team nach.", more: "Erzähl mir etwas mehr, dann suche ich noch einmal. Zum Beispiel:" },
  };
  /** One of Picachat's own sentences, in the visitor's language. */
  function T(k, v) { var s = (TR[LANG] && TR[LANG][k]) || TR.en[k] || k; v = v || {}; return s.replace(/\{(\w)\}/g, function (_, n) { return v[n] != null ? String(v[n]) : ""; }); }
  // grammar words of Indian languages typed in English letters: never a "topic" Picachat failed to find
  var GRAM = {}; ("kya kyaa hai hain ka ki ke ko se mein me mai aur bhi toh to mujhe muje mjhe chahiye chaiye chahie batao bataiye bataye bata aap apka aapka apki hum hamare kuch wala wali vala vali dikhao dikha karna karo kar sakte sakta sakti hoga hogi abhi please pls plz ji yaar bhai kaun kon kaise kaisa kahan kidhar yahan wahan kab " +
    "aahe ahe ahet aahet kay kaay tumhi tumcha tumchi amhala mala sanga sangal pahije hota hoil ka na " +
    "che chhe shu su tame tamne amne mane joie joiye kem kevi kevu nathi hatu " +
    "tusi tuhade sanu dasso haiga hegi " +
    "ache achhe apnar amar ki keno kemon bolun dekhan " +
    "enna enga irukka venum undi kavali entha ekkada").split(" ").forEach(function (w) { GRAM[w] = 1; });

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
  /** Is a section switched on (Sections list)? */
  function shown(id) { var L = C && Array.isArray(C.sections) ? C.sections : []; for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === id) return L[i].show !== false; return true; }
  function visEl(id) { var e = document.getElementById(id); return e && e.getClientRects().length ? e : null; }
  /** Does the website have this part, switched on and with something in it? */
  function has(id) { if (!shown(id)) return false; if (visEl(id)) return true; return !!(IX && IX.docs.some(function (d) { return d.sec === id; })); }
  /** The site's own link to a section, the same way its menu links it: its page on a site with several pages,
   *  section.html?s=<id> when the owner gave it a page of its own on a one-page site, else an anchor on the home page. */
  var HOME_OF = {
    restaurant: { food: "menu.html", order: "menu.html", about: "about.html", chef: "about.html", events: "about.html", gallery: "gallery.html", reserve: "contact.html", contact: "contact.html", faq: "contact.html" },
    business: { products: "products.html", services: "services.html", process: "services.html", pricing: "services.html", faq: "services.html", work: "work.html", about: "about.html", team: "about.html", contact: "contact.html", testimonials: "work.html", clients: "work.html" },
    events: { schedule: "schedule.html", venue: "schedule.html", faq: "schedule.html", team: "lineup.html", clients: "lineup.html", about: "about.html", gallery: "about.html", work: "about.html", process: "about.html", testimonials: "about.html", contact: "contact.html" },
  };
  var OWN_PAGE = { "menu.html": "food", "about.html": "about", "gallery.html": "gallery", "services.html": "services", "products.html": "products", "work.html": "work", "schedule.html": "schedule", "lineup.html": "team" };
  function soloSet() {
    var out = {}, M = C.menu; if ((C.site && C.site.multiPage) || !(M && M.custom)) return out;
    (function walk(L) { (L || []).forEach(function (i) { if (!i || i.show === false) return; if (i.newTab && i.to && i.to !== "hero" && shown(i.to)) out[i.to] = 1; walk(i.children); }); })(M.items);
    return out;
  }
  function siteHref(id) {
    if (!HOME_OF[K]) return "index.html#" + id;
    if (C.site && C.site.multiPage) { var pg = HOME_OF[K][id]; if (!pg) return "index.html#" + id; return pg + (OWN_PAGE[pg] === id ? "" : "#" + id); }
    if (soloSet()[id]) return "section.html?s=" + encodeURIComponent(id);
    return "index.html#" + id;
  }
  /** Where a section is: on this page, or wherever the site links it. */
  function placeFor(id) { var e = visEl(IDS[id] || id); if (e) return { el: e }; if (!shown(id)) return null; var p = PAGES[K] && PAGES[K][id]; if (p) return { href: p({}) }; return has(id) ? { href: siteHref(IDS[id] || id) } : null; }
  function sec(id) { return placeFor(id); }
  function introOf(id) { var S = C[id]; if (!S || typeof S !== "object") return ""; var t = [S.lede, S.text, S.intro, S.note].filter(function (x) { return typeof x === "string" && clean(x); }).map(clean)[0]; return t ? polish(cut(t, 200)) : ""; }
  function vegDocs() { return IX.docs.filter(function (d) { return d.facts && /^veg|^vegan/i.test(d.facts.diet || ""); }); }
  function menuCats() { var F = C.food || {}; return (Array.isArray(F.categories) ? F.categories : []).filter(function (c) { return c && !off(c) && clean(c.name || ""); }); }
  function catAnswer(cat, i) {
    var name = clean(cat.name), ds = IX.docs.filter(function (d) { return d.sec === "food" && d.kind && d.ctx === name; }), more = ds.length - 6;
    var e = document.querySelector('[id^="mc-"][id$="-' + i + '"]'), pl = e && e.getClientRects().length ? { el: e } : null;
    return [say(name + (cat.note && clean(cat.note) ? ": " + clean(cat.note).replace(/\.$/, "") : "") + ". " + ds.length + " dish" + (ds.length === 1 ? "" : "es") + ":")].concat(ds.slice(0, 6).map(function (d) { return cardOf(d, d.title); }), [more > 0 ? say("And " + more + " more.") : null, btn("See " + name, pl || placeFor("food"))]);
  }
  function menuAnswer() {
    var cats = menuCats(), n = 0; cats.forEach(function (c) { n += (Array.isArray(c.items) ? c.items.filter(function (x) { return x && !off(x); }).length : 0); });
    var multi = !!(C.site && C.site.multiPage), full = multi ? (/\/menu(\.html)?$/.test(location.pathname) && visEl("food") ? { el: visEl("food") } : { href: "menu.html" }) : placeFor("food");
    if (!cats.length) return [say(introOf("food") || "Here's the menu."), btn("Open the menu", placeFor("food"))];
    return [say("The menu has " + n + " dish" + (n === 1 ? "" : "es") + " in " + cats.length + " section" + (cats.length === 1 ? "" : "s") + ". " + (introOf("food") || "")), { card: { title: clean((C.food || {}).title || "Menu"), lines: cats.map(function (c) { var k = (c.items || []).filter(function (x) { return x && !off(x); }).length; return clean(c.name) + " (" + k + ")"; }), place: full, go: "Open the full menu" } },
      say("Pick a section to see its dishes:"), { chips: cats.slice(0, 8).map(function (c, i) { return [clean(c.name), function () { return catAnswer(c, cats.indexOf(c)); }]; }) }];
  }
  function sectionAnswer(id, label, lead) {
    var pl = placeFor(id); if (!pl) return answer(label);
    var items = IX.docs.filter(function (d) { return d.sec === id && d.kind; }), head = clean((C[id] || {}).title || "") || label;
    var stats = items.filter(thin), real = items.filter(function (d) { return !thin(d); });
    if (!real.length) {
      var own = IX.docs.filter(function (d) { return d.sec === id && !d.kind; })[0], txt = introOf(id) || (own ? polish(cut(snippet(own, label), 260)) : "");
      var lines = stats.slice(0, 6).map(function (d) { var v = String(d.text || "").replace(d.title, "").replace(/^[\s·.:]+|[\s·.]+$/g, ""); return v ? d.title + ": " + v : d.title; });
      return [{ card: { title: head, lines: lines, text: txt, place: pl, go: "Open " + head } }];
    }
    var L = list(id, lead || head + ":"); if (L) return [say(introOf(id) || "")].filter(function (x) { return x.say; }).concat(L.slice(1).length ? [L[0]].concat(L.slice(1)) : L, [btn("Open " + head, pl)]);
    return [say((clean((C[id] || {}).title || "") ? clean(C[id].title) + ". " : "") + (introOf(id) || "")), btn(label, pl)];
  }
  /** The site's own "Order now" page (restaurant ordering) is on. */
  function orderingOn() { var G = C.ordering; return !!(G && G.on && !off(G)) && menuCats().some(function (c) { return (c.items || []).some(function (d) { return d && !off(d) && !d.noOrder; }); }); }
  function rupees(v) { var n = Number(String(v).replace(/[^\d.]/g, "")); return isFinite(n) ? IX.cur + n.toLocaleString("en-IN") : String(v); }
  function orderAnswer() {
    if (orderingOn()) {
      var G = C.ordering, md = G.modes || {}, L = [], ways = [];
      if (md.delivery !== false) { ways.push("delivery"); L.push("Delivery" + (+G.deliveryMins ? ": about " + G.deliveryMins + " minutes" : "")); }
      if (md.pickup !== false) { ways.push("pickup"); L.push("Pickup" + (+G.pickupMins ? ": ready in about " + G.pickupMins + " minutes" : "")); }
      if (md.dinein) { ways.push("dine-in"); L.push("Dine-in" + (+G.dineMins ? ": served in about " + G.dineMins + " minutes" : "")); }
      if (md.delivery !== false && +G.minOrder) L.push("Minimum order: " + rupees(G.minOrder));
      if (md.delivery !== false && +G.deliveryFee) L.push("Delivery fee: " + rupees(G.deliveryFee) + (+G.freeAbove ? ", free above " + rupees(G.freeAbove) : ""));
      else if (md.delivery !== false && G.deliveryFee !== undefined) L.push("Free delivery");
      if (md.delivery !== false && clean(G.areas || "")) L.push("Delivery areas: " + cut(clean(G.areas), 120));
      var pay = G.pay || {}, pm = []; if (pay.cod !== false) pm.push(clean(pay.codLabel || "") || "Cash on delivery"); if (pay.upi && clean(pay.upiId || "")) pm.push("UPI");
      if (pm.length) L.push("Payment: " + pm.join(", "));
      var label = clean(G.label || "") || "Order now";
      return [say("Yes, you can order online. " + (clean(G.lede || "") ? polish(clean(G.lede)) : ways.length ? polish("We do " + ways.join(", ").replace(/, ([^,]*)$/, " and $1")) : "")),
        { card: { title: clean(G.title || "") || "Order online", lines: L, place: { href: "order.html" }, go: label } }];
    }
    var O = C.order || {}, links = (Array.isArray(O.links) ? O.links : []).filter(function (l) { return l && clean(l.label || "") && /^(https?:|\/|[a-z0-9-]+\.html)/i.test(String(l.url || "")); });
    var out = [say(introOf("order") || "You can order online.")];
    if (links.length) out.push({ card: { title: clean(O.title || "Order online"), lines: links.map(function (l) { return clean(l.label) + (l.note && clean(l.note) ? ": " + clean(l.note) : ""); }), acts: links.slice(0, 3).map(function (l) { return { label: clean(l.label), href: String(l.url) }; }) } });
    var pc = publicContact(), acts = [];
    if (O.call !== false && pc.phone[0]) acts.push({ label: "Call to order", href: "tel:" + pc.phone[0].replace(/[^\d+]/g, "") });
    if (O.whatsapp !== false && (pc.wa[0] || pc.phone[0])) acts.push({ label: "Order on WhatsApp", href: "https://wa.me/" + (pc.wa[0] || pc.phone[0]).replace(/\D/g, "") + (O.whatsappText ? "?text=" + encodeURIComponent(clean(O.whatsappText)) : "") });
    if (!links.length && acts.length) out.push({ card: { title: clean(O.title || "Order online"), lines: [], acts: acts } });
    else if (links.length && acts.length) out[out.length - 1].card.acts = out[out.length - 1].card.acts.concat(acts).slice(0, 4);
    out.push(btn("Open Order online", placeFor("order"))); return out;
  }
  var FLOWS = {
    portfolio: [
      { id: "contact", label: "Work together", need: ["contact"], run: function () { return [say("Happy to hear it. The best way is the contact form; it goes straight to the owner."), btn("Open Contact", contactPlace())]; } },
      { id: "projects", label: "See projects", need: ["projects", "work"], run: function () { return list("projects", "Here are the projects on this site:") || list("work", "Here's the work history:"); } },
      { id: "skills", label: "Skills", need: ["skills"], run: function () { return list("skills", "The skills listed here:"); } },
      { id: "work", label: "Work history", need: ["work"], run: function () { return list("work", "Work history:"); } }],
    store: [
      { id: "find", label: "Find a product", run: function () { ask = "product"; return [say("What are you looking for? Type a name, a colour or a budget (for example \"blue kurta under 1500\").")]; } },
      { id: "shipping", label: "Shipping & returns", need: ["policies"], run: function () { return answer("shipping delivery returns refund"); } },
      { id: "shop", label: "Browse the shop", run: function () { return [say("Here's everything in the shop."), btn("Open the shop", { href: "shop.html" })]; } },
      { id: "offers", label: "Offers", test: function () { return IX.docs.some(function (d) { return /\b(offer|discount|sale|off)\b/i.test(d.title + " " + d.text) && /\d/.test(d.text); }); }, run: function () { return answer("offer discount sale"); } }],
    restaurant: [
      { id: "menu", label: "See the menu", need: ["food"], run: menuAnswer },
      { id: "reserve", label: "Book a table", need: ["reserve"], test: function () { return !(C.contact && C.contact.form && C.contact.form.enabled === false); }, run: function () { return [say((introOf("reserve") || "You can book a table on the page; it takes a minute.") + (C.reserve && clean(C.reserve.note || "") && introOf("reserve").indexOf(clean(C.reserve.note)) < 0 ? " " + polish(clean(C.reserve.note)) : "")), btn("Book a table", placeFor("reserve"))]; } },
      { id: "hours", label: "Opening hours", test: function () { return shown("contact") && !!C.hours; }, run: function () { return answer("hours open timing"); } },
      { id: "veg", label: "Veg options", test: function () { return vegDocs().length > 0; }, run: function () { ask = "veg"; return answer("vegetarian veg"); } },
      { id: "order", label: "Order online", test: function () { return orderingOn() || has("order"); }, run: orderAnswer }],
    business: [
      { id: "quote", label: "Get a quote", need: ["contact", "enquiry", "cta"], run: function () { return [say("Tell us what you need on the contact form; we'll reply with a quote."), btn("Open Contact", contactPlace())]; } },
      { id: "services", label: "Services", need: ["services"], run: function () { return sectionAnswer("services", "Services", "The services offered:"); } },
      { id: "pricing", label: "Pricing", need: ["pricing"], run: function () { return sectionAnswer("pricing", "See pricing", "The plans and prices:"); } },
      { id: "process", label: "How it works", need: ["process"], run: function () { return sectionAnswer("process", "How it works", "How it works:"); } }],
    events: [
      { id: "tickets", label: "Tickets", need: ["tickets"], run: function () { return sectionAnswer("tickets", "See tickets", "The ticket types:"); } },
      { id: "register", label: "Register", need: ["register"], run: function () { return sectionAnswer("register", "Register"); } },
      { id: "schedule", label: "Schedule", need: ["schedule"], run: function () { return sectionAnswer("schedule", "See the schedule", "The schedule:"); } },
      { id: "venue", label: "Venue", need: ["venue", "contact"], run: function () { return answer("venue where location"); } }],
  };
  /** A button the owner added in the editor: answers a question, opens a part of the page, or opens a link. */
  function moreRun(m) {
    var label = clean(m.label || "");
    if (m.does === "section" && m.section) return function () { return sectionAnswer(String(m.section), label); };
    if (m.does === "link" && /^(https?:\/\/|\/|[a-z0-9-]+\.html)/i.test(String(m.url || "").trim())) return function () { return [say(label + ":"), btn(label, { href: String(m.url).trim() })]; };
    return function () { return answer(clean(m.ask || "") || label, true); };
  }

  /* ---------------- the window ---------------- */
  var C = null, IX = null, P = {}, root = null, log = null, input = null, ask = "", opened = false, hideParts = [], PREVIEW = false;
  var LIVE = { on: false, host: null, t: "", k: "", last: 0, seen: {}, timer: 0, idle: 0 };
  var CSS = [
    ".pc-root{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom,0px) + var(--pc-lift,0px) + var(--sf-bottom,0px));z-index:2147482001;font:400 14.5px/1.45 var(--fb,system-ui,sans-serif);color:var(--pc-ink)}",
    ".pc-root[data-side=right]{right:18px}.pc-root[data-side=left]{left:18px}",
    ".pc-btn{display:inline-flex;align-items:center;gap:9px;height:54px;padding:0 18px 0 14px;border:0;border-radius:99px;background:var(--pc-acc);color:var(--pc-on);font:700 14.5px/1 var(--fb,system-ui,sans-serif);cursor:pointer;box-shadow:0 12px 30px -12px rgba(0,0,0,.45);transition:transform .2s}",
    ".pc-btn:hover{transform:translateY(-2px)}.pc-btn:focus-visible,.pc-root button:focus-visible,.pc-in:focus-visible{outline:2px solid var(--pc-acc);outline-offset:2px}",
    ".pc-dot{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--pc-on);color:var(--pc-acc);font-weight:800;overflow:hidden;flex:none}.pc-dot.pc-logo{background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.08)}.pc-dot img{width:100%;height:100%;object-fit:contain;display:block}",
    ".pc-win{position:absolute;bottom:66px;width:min(370px,calc(100vw - 36px));height:min(560px,calc(100dvh - 120px));display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:var(--pc-bg);border:1px solid var(--pc-line);box-shadow:0 30px 70px -24px rgba(0,0,0,.5);opacity:0;transform:translateY(12px) scale(.98);pointer-events:none;transition:opacity .2s,transform .2s}",
    ".pc-root[data-side=right] .pc-win{right:0}.pc-root[data-side=left] .pc-win{left:0}.pc-root.pc-open .pc-win{opacity:1;transform:none;pointer-events:auto}",
    ".pc-head{display:flex;align-items:center;gap:10px;padding:13px 14px;background:var(--pc-acc);color:var(--pc-on)}.pc-head b{display:block;font-size:15px}.pc-head small{display:block;font-size:12px;opacity:.85}",
    ".pc-pay{display:flex;flex-direction:column;border:1px solid var(--pc-line);border-radius:14px;overflow:clip;background:var(--pc-bg);position:relative;flex:none}",
    ".pc-pay-h{display:flex;align-items:center;gap:8px;padding:8px 10px 8px 12px;border-bottom:1px solid var(--pc-line);font-size:13px}",
    ".pc-pay-o{margin-left:auto;display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:inherit;text-decoration:none;padding:4px 9px;border-radius:999px;border:1px solid var(--pc-line)}.pc-pay-o:hover{background:rgba(127,127,127,.12)}",
    ".pc-co-fr{position:fixed;left:-10000px;top:0;width:400px;height:900px;border:0;opacity:0;pointer-events:none}.pc-co-fr.pc-co-live{left:0;top:0;width:100vw;height:100dvh;opacity:1;pointer-events:auto;z-index:2147483647;background:transparent}",
    ".pc-co-form{display:flex;flex-direction:column;gap:9px;padding:12px}.pc-pay.pc-old .pc-pay-h{border-bottom:0}",
    ".pc-co-h{font-weight:700;font-size:13px;margin-top:4px}.pc-co-info{font-size:12.5px;line-height:1.45;white-space:pre-line;padding:9px 11px;border-radius:10px;background:var(--pc-soft)}.pc-co-err{font-size:12.5px;font-weight:600;color:#b42318;background:#fef3f2;border:1px solid #fecdca;border-radius:10px;padding:8px 10px}",
    ".pc-co-f{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600}.pc-co-f i{font-style:normal;opacity:.6}.pc-co-in{font:inherit;font-size:14px;font-weight:400;padding:9px 11px;border-radius:10px;border:1px solid var(--pc-line);background:var(--pc-bg);color:inherit;width:100%;box-sizing:border-box}.pc-co-in:focus{outline:2px solid var(--pc-acc);outline-offset:0;border-color:transparent}",
    ".pc-co-opts{display:flex;flex-direction:column;gap:6px}.pc-co-opt{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;font:inherit;font-size:13px;padding:9px 11px;border-radius:10px;border:1px solid var(--pc-line);background:var(--pc-bg);color:inherit;cursor:pointer}.pc-co-opt small{opacity:.7;font-size:11.5px}.pc-co-opt.on{border-color:var(--pc-acc);box-shadow:inset 0 0 0 1px var(--pc-acc)}",
    ".pc-co-ck{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.4}.pc-co-ck input{margin-top:2px;accent-color:var(--pc-acc)}.pc-co-ck a{color:inherit;text-decoration:underline}.pc-chip.on{background:var(--pc-acc);color:var(--pc-on);border-color:var(--pc-acc)}",
    ".pc-co-qr{width:180px;height:180px;object-fit:contain;align-self:center;background:#fff;border-radius:10px;padding:6px}.pc-co-link{align-self:flex-start;text-decoration:none}",
    ".pc-co-foot{position:sticky;bottom:-12px;margin:4px -12px -12px;padding:10px 12px;display:flex;align-items:center;gap:10px;background:var(--pc-bg);border-top:1px solid var(--pc-line)}.pc-co-sum{font-size:12px;opacity:.8;flex:1;min-width:0}.pc-co-go{margin-left:auto;flex:none}.pc-co-go:disabled{opacity:.55;cursor:default}",
    /* while paying the chat grows, so the form has room (the phone sheet is full height already) */
    ".pc-paying .pc-win{height:min(860px,calc(100dvh - 110px));width:min(420px,calc(100vw - 36px))}",
    ".pc-pay-wait{position:absolute;left:0;right:0;top:40px;display:flex;justify-content:center;gap:5px;padding:24px}.pc-pay-wait i{width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.35;animation:pcDot 1s infinite}.pc-pay-wait i:nth-child(2){animation-delay:.15s}.pc-pay-wait i:nth-child(3){animation-delay:.3s}",
    ".pc-re{display:grid;place-items:center}.pc-re+.pc-x{margin-left:6px}.pc-was{align-self:center;font-size:11.5px;opacity:.65;padding:2px 10px}",
    ".pc-x{margin-left:auto;width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:inherit;font-size:18px;line-height:1;cursor:pointer}",
    ".pc-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px;overscroll-behavior:contain}",
    ".pc-m{max-width:84%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere}.pc-bot{align-self:flex-start;background:var(--pc-soft);color:var(--pc-ink);border-bottom-left-radius:5px}.pc-me{align-self:flex-end;background:var(--pc-acc);color:var(--pc-on);border-bottom-right-radius:5px}",
    ".pc-card{align-self:stretch;border:1px solid var(--pc-line);border-radius:14px;padding:11px 12px;background:var(--pc-bg)}.pc-card b{display:block;margin-bottom:3px}.pc-card p{margin:0;color:var(--pc-mute);font-size:13.5px}",
    ".pc-row{display:flex;flex-wrap:wrap;gap:7px}.pc-chip{border:1px solid var(--pc-acc);background:transparent;color:var(--pc-link);border-radius:99px;padding:6px 11px;font:600 13px/1.2 var(--fb,system-ui,sans-serif);cursor:pointer}.pc-chip:hover{background:var(--pc-soft)}",
    ".pc-facts{margin:6px 0 2px;padding:0;list-style:none;display:flex;flex-direction:column;gap:3px}.pc-facts li{position:relative;padding-left:14px;font-size:13.5px;color:var(--pc-ink)}.pc-facts li::before{content:\"\";position:absolute;left:2px;top:.6em;width:5px;height:5px;border-radius:50%;background:var(--pc-acc)}",
    ".pc-sub{display:block;margin-top:1px;font-size:12px;color:var(--pc-mute)}.pc-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.pc-acts .pc-go{margin-top:0;text-decoration:none;display:inline-flex;align-items:center}.pc-ghost{background:transparent!important;color:var(--pc-link)!important;box-shadow:inset 0 0 0 1px var(--pc-acc)}",
    ".pc-go{margin-top:9px;border:0;border-radius:99px;padding:7px 13px;background:var(--pc-acc);color:var(--pc-on);font:700 13px/1 var(--fb,system-ui,sans-serif);cursor:pointer}",
    ".pc-form{display:flex;gap:8px;padding:10px;border-top:1px solid var(--pc-line);background:var(--pc-bg)}",
    ".pc-in{flex:1;min-width:0;height:42px;border-radius:99px;border:1px solid var(--pc-line);background:var(--pc-soft);color:var(--pc-ink);padding:0 15px;font:inherit}.pc-in::placeholder{color:var(--pc-mute)}",
    ".pc-send{width:42px;height:42px;border-radius:50%;border:0;background:var(--pc-acc);color:var(--pc-on);font-size:18px;cursor:pointer}",
    ".pc-own{border-left:3px solid var(--pc-acc)}.pc-own::before{content:attr(data-by);display:block;font-size:11px;font-weight:700;opacity:.8;margin-bottom:2px}.pc-wait{opacity:.55}",
    ".pc-btn.pc-new::after{content:\"\";position:absolute;top:4px;right:6px;width:12px;height:12px;border-radius:50%;background:#E5484D;border:2px solid var(--pc-bg)}.pc-btn{position:relative}",
    ".pc-by{padding:0 0 8px;text-align:center;font-size:11px;color:var(--pc-mute);background:var(--pc-bg)}",
    /* the mascot: a chat-bubble robot head; skins set its colours, moods set its face */
    ".pc-mas{display:block;overflow:visible}.pc-mas .m-body{fill:var(--m-body);stroke:var(--m-line);stroke-width:2.4}.pc-mas .m-ear{fill:var(--m-ear)}.pc-mas .m-ant{stroke:var(--m-line);stroke-width:2.4;stroke-linecap:round}.pc-mas .m-ball{fill:var(--m-line)}",
    ".pc-mas .m-scr{fill:var(--m-screen)}.pc-mas .m-eye{fill:var(--m-eye);transform-box:fill-box;transform-origin:center}.pc-mas .m-hap,.pc-mas .m-mouth,.pc-mas .m-dots,.pc-mas .m-hand{display:none}.pc-mas .m-hap{fill:none;stroke:var(--m-eye);stroke-width:2.6;stroke-linecap:round}.pc-mas .m-mouth{fill:var(--m-eye);transform-box:fill-box;transform-origin:center}.pc-mas .m-dots circle{fill:var(--m-eye)}.pc-mas .m-hand{fill:var(--m-body);stroke:var(--m-line);stroke-width:2.2;transform-box:fill-box;transform-origin:50% 100%}",
    ".pc-mas .m-eyes .m-eye{animation:pcBlink 4.6s infinite}.pc-mas[data-mood=happy] .m-all,.pc-mas[data-mood=wow] .m-all{transform:none}",
    ".pc-mas{filter:drop-shadow(0 5px 6px rgba(0,0,0,.28))}.pc-mas .m-eye{filter:drop-shadow(0 0 1.6px var(--m-eye))}.pc-mas .m-all{transform-box:fill-box;transform-origin:50% 80%}.pc-mas .m-look{transition:transform .35s cubic-bezier(.3,1.4,.5,1)}",
    ".pc-mas .m-face{display:none}.pc-mas .m-love{fill:#FF5C8A;stroke:none}.pc-mas .m-conf rect,.pc-mas .m-sad rect,.pc-mas .m-wow circle,.pc-mas .m-wow ellipse{fill:var(--m-eye)}.pc-mas .m-wow ellipse{fill:none;stroke:var(--m-eye);stroke-width:1.8}.pc-mas .m-conf path,.pc-mas .m-sad path{fill:none;stroke:var(--m-eye);stroke-width:2.2;stroke-linecap:round}",
    ".pc-mas[data-mood=love] .m-eyes,.pc-mas[data-mood=confused] .m-eyes,.pc-mas[data-mood=sad] .m-eyes,.pc-mas[data-mood=wow] .m-eyes{display:none}.pc-mas[data-mood=love] .m-love,.pc-mas[data-mood=confused] .m-conf,.pc-mas[data-mood=sad] .m-sad,.pc-mas[data-mood=wow] .m-wow{display:inline}",
    ".pc-mas[data-mood=love] .m-all{animation:pcBounce .6s ease 2}.pc-mas[data-mood=love] .m-love{animation:pcBeat .5s ease-in-out 3}.pc-mas[data-mood=confused] .m-all{transform:rotate(-9deg)}.pc-mas[data-mood=sad] .m-all{transform:translateY(2px) rotate(4deg)}.pc-mas[data-mood=no] .m-all{animation:pcShake .45s ease-in-out 2}.pc-mas[data-mood=wow] .m-all{animation:pcBounce .5s ease 1}",
    ".pc-mas[data-mood=happy] .m-all{animation:pcBounce .7s ease 1}.pc-mas[data-mood=think] .m-all{transform:rotate(6deg)}.pc-mas[data-mood=listen] .m-all{transform:rotate(-4deg) translateY(1px)}.pc-mas .m-all{transition:transform .35s ease}",
    "@keyframes pcBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}@keyframes pcShake{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}@keyframes pcSway{0%,100%{transform:perspective(160px) rotateY(-9deg) rotateX(3deg) translateY(0)}50%{transform:perspective(160px) rotateY(9deg) rotateX(-2deg) translateY(-2px)}}",
    /* the chat's own mascot, live and a little 3D, half outside the window's top-left corner */
    ".pc-win{overflow:visible}.pc-head{border-radius:19px 19px 0 0;position:relative}.pc-win>:last-child{border-radius:0 0 19px 19px}.pc-log{background:var(--pc-bg)}",
    ".pc-head .pc-mas.pc-hm{position:absolute;left:8px;top:-38px;width:76px;height:70px;margin:0;z-index:2;animation:pcSway 5.5s ease-in-out infinite}.pc-head.has-hm{padding-left:92px;min-height:66px}",
    ".pc-hlogo{position:absolute;left:14px;bottom:7px;width:26px;height:26px;border-radius:50%;overflow:hidden;background:#fff;box-shadow:0 0 0 2px var(--pc-on),0 3px 8px rgba(0,0,0,.3);z-index:1}.pc-hlogo img{width:100%;height:100%;object-fit:contain;display:block}",
    "@media (max-width:560px){.pc-head .pc-mas.pc-hm{top:-28px;width:66px;height:61px}.pc-head.has-hm{padding-left:84px}.pc-root[data-full=true] .pc-head .pc-mas.pc-hm{top:2px;width:50px;height:46px}.pc-root[data-full=true] .pc-head.has-hm{padding-left:96px}.pc-root[data-full=true] .pc-hlogo{left:58px;bottom:auto;top:18px}}",
    "@media (min-width:1100px){.pc-root[data-layout=dock] .pc-head .pc-mas.pc-hm{top:4px;width:54px;height:50px}.pc-root[data-layout=dock] .pc-head.has-hm{padding-left:100px}.pc-root[data-layout=dock] .pc-hlogo{left:62px;bottom:auto;top:20px}.pc-root[data-layout=dock] .pc-head,.pc-root[data-layout=dock] .pc-win>:last-child{border-radius:0}}",
    ".pc-mas .m-sleep path,.pc-mas .m-dizzy path{fill:none;stroke:var(--m-eye);stroke-width:2.2;stroke-linecap:round}.pc-mas[data-mood=sleep] .m-eyes,.pc-mas[data-mood=dizzy] .m-eyes{display:none}.pc-mas[data-mood=sleep] .m-sleep,.pc-mas[data-mood=dizzy] .m-dizzy{display:inline}.pc-mas[data-mood=sleep] .m-all{transform:rotate(-6deg) translateY(2px)}.pc-mas[data-mood=dizzy] .m-dizzy{animation:pcSpin .9s linear infinite;transform-box:fill-box;transform-origin:center}.pc-mas[data-mood=dizzy] .m-all{animation:pcShake .5s ease-in-out infinite}",
    "@keyframes pcSpin{to{transform:rotate(360deg)}}",
    /* the roaming mascot (chat minimised) */
    ".pc-roam{position:fixed;left:0;top:0;width:58px;height:54px;z-index:2147482002;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;will-change:transform}.pc-roam.grab{cursor:grabbing}.pc-roam .pc-mas{width:100%;height:100%;transition:transform .12s}",
    ".pc-roam .pc-shadow{position:absolute;left:12px;right:12px;bottom:-3px;height:6px;border-radius:50%;background:rgba(0,0,0,.18);filter:blur(2px);transition:opacity .2s}.pc-roam.air .pc-shadow{opacity:0}",
    ".pc-roam.squash .pc-mas{transform:scale(1.12,.86) translateY(3px)}.pc-roam .pc-say{position:absolute;bottom:100%;left:50%;transform:translate(-50%,-4px);padding:4px 9px;border-radius:10px;background:var(--pc-bg);color:var(--pc-ink);border:1px solid var(--pc-line);font:700 12px/1.2 var(--fb,system-ui,sans-serif);white-space:nowrap;box-shadow:0 6px 16px -8px rgba(0,0,0,.4);opacity:0;transition:opacity .2s;pointer-events:none}.pc-roam .pc-say.on{opacity:1}",
    ".pc-roam .pc-zz{position:absolute;right:-4px;top:-10px;font:800 13px/1 var(--fb,system-ui,sans-serif);color:var(--pc-acc);opacity:0}.pc-roam.zz .pc-zz{animation:pcZz 2s ease-in-out infinite}@keyframes pcZz{0%{opacity:0;transform:translate(0,4px)}30%{opacity:1}100%{opacity:0;transform:translate(8px,-14px)}}",
    ".pc-roam.peek{cursor:pointer}.pc-roam:focus-visible{outline:2px solid var(--pc-acc);outline-offset:3px;border-radius:12px}",
    ".pc-btn .pc-alt{display:none}.pc-root.pc-away .pc-btn .pc-mas{display:none}.pc-root.pc-away .pc-btn .pc-alt{display:inline-flex}",
    ".pc-mas[data-mood=listen] .m-eye{transform:scaleY(1.18) translateY(-1px)}",
    ".pc-mas[data-mood=think] .m-eyes{display:none}.pc-mas[data-mood=think] .m-dots{display:inline}.pc-mas[data-mood=think] .m-dots circle{animation:pcDot 1s infinite}.pc-mas[data-mood=think] .m-dots circle:nth-child(2){animation-delay:.15s}.pc-mas[data-mood=think] .m-dots circle:nth-child(3){animation-delay:.3s}",
    ".pc-mas[data-mood=talk] .m-mouth{display:inline;animation:pcTalk .32s infinite alternate}",
    ".pc-mas[data-mood=happy] .m-eyes{display:none}.pc-mas[data-mood=happy] .m-hap{display:inline}",
    ".pc-mas[data-mood=wave] .m-hand{display:inline;animation:pcWave .5s ease-in-out 3 alternate}.pc-mas[data-mood=wave] .m-eyes{display:none}.pc-mas[data-mood=wave] .m-hap{display:inline}",
    ".pc-mas.pc-peek{animation:pcPeek .7s cubic-bezier(.2,1.4,.4,1) both}.pc-mas.pc-float{animation:pcFloat 3.2s ease-in-out infinite}",
    "@keyframes pcBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}@keyframes pcDot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-2px)}}",
    "@keyframes pcTalk{from{transform:scaleY(.6)}to{transform:scaleY(2.2)}}@keyframes pcBounce{0%,100%{transform:translateY(0)}35%{transform:translateY(-5px)}65%{transform:translateY(1px)}}",
    "@keyframes pcWave{from{transform:rotate(-16deg)}to{transform:rotate(22deg)}}@keyframes pcPeek{from{transform:translateY(60%) scale(.7);opacity:0}to{transform:none;opacity:1}}@keyframes pcFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}",
    ".pc-btn .pc-mas{width:34px;height:34px;margin:-2px 0}.pc-head .pc-mas{width:34px;height:34px;flex:none}",
    /* the greeting bubble beside the button, once */
    ".pc-nudge{position:absolute;bottom:64px;width:max-content;max-width:min(260px,calc(100vw - 40px));padding:10px 30px 10px 13px;border-radius:14px;background:var(--pc-bg);color:var(--pc-ink);border:1px solid var(--pc-line);box-shadow:0 14px 34px -16px rgba(0,0,0,.45);font-weight:600;font-size:14px;cursor:pointer;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s;pointer-events:none}",
    ".pc-root[data-side=right] .pc-nudge{right:0}.pc-root[data-side=left] .pc-nudge{left:0}.pc-nudge.on{opacity:1;transform:none;pointer-events:auto}.pc-root.pc-open .pc-nudge{display:none}",
    ".pc-nudge-x{position:absolute;top:5px;right:5px;width:22px;height:22px;border:0;border-radius:50%;background:transparent;color:var(--pc-mute);font-size:15px;line-height:1;cursor:pointer}",
    /* thinking, in the conversation */
    ".pc-typing{align-self:flex-start;display:flex;gap:4px;padding:11px 13px;border-radius:14px;background:var(--pc-soft)}.pc-typing i{width:6px;height:6px;border-radius:50%;background:var(--pc-mute);animation:pcDot 1s infinite}.pc-typing i:nth-child(2){animation-delay:.15s}.pc-typing i:nth-child(3){animation-delay:.3s}",
    /* 03 side dock: full height on one side; the page narrows beside it */
    "@media (min-width:1100px){.pc-root[data-layout=dock] .pc-win{position:fixed;top:0;bottom:0;height:100dvh;width:380px;border-radius:0;border-width:0 0 0 1px;transform:translateX(24px)}.pc-root[data-layout=dock][data-side=left] .pc-win{border-width:0 1px 0 0;transform:translateX(-24px)}.pc-root[data-layout=dock].pc-open .pc-win{transform:none}.pc-root[data-layout=dock] .pc-win{right:auto}.pc-root[data-layout=dock][data-side=right] .pc-win{right:0}.pc-root[data-layout=dock][data-side=left] .pc-win{left:0}",
    "html.pc-docked-right body{margin-right:380px!important;transition:margin .25s}html.pc-docked-left body{margin-left:380px!important;transition:margin .25s}.pc-root[data-layout=dock].pc-open .pc-btn{visibility:hidden}}",
    /* 04 ask bar along the bottom */
    ".pc-bar{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px) + var(--pc-lift,0px));transform:translateX(-50%);width:min(580px,calc(100vw - 36px));z-index:2147482000}",
    ".pc-bar .pc-row{justify-content:center;margin-bottom:9px}.pc-bar .pc-chip{background:var(--pc-bg);box-shadow:0 8px 20px -12px rgba(0,0,0,.4)}",
    ".pc-bar form{position:relative;display:flex;align-items:center;gap:9px;padding:8px 8px 8px 62px;border-radius:99px;background:var(--pc-bg);border:1px solid var(--pc-line);box-shadow:0 18px 44px -18px rgba(0,0,0,.5)}.pc-bar .pc-in{height:42px;background:transparent;border:0;padding:0 6px}.pc-bar .pc-mas{position:absolute;left:10px;bottom:4px;width:46px;height:46px}",
    ".pc-root[data-layout=bar] .pc-win{position:fixed;left:50%;right:auto!important;bottom:calc(96px + var(--pc-lift,0px));transform:translate(-50%,12px);width:min(560px,calc(100vw - 36px))}.pc-root[data-layout=bar].pc-open .pc-win{transform:translate(-50%,0)}.pc-root[data-layout=bar].pc-open~.pc-bar .pc-row,.pc-bar.pc-hide-row .pc-row{display:none}",
    "@media (min-width:561px){.pc-root[data-layout=bar] .pc-btn,.pc-root[data-layout=tab] .pc-btn{display:none}}@media (max-width:560px){.pc-bar,.pc-tab{display:none!important}}",
    /* 05 hero assistant: a card at the foot of the hero */
    ".pc-hero{position:relative;z-index:5;width:min(560px,calc(100% - 36px));margin:-64px auto 28px;padding:44px 22px 18px;border-radius:22px;background:var(--pc-bg);color:var(--pc-ink);border:1px solid var(--pc-line);box-shadow:0 30px 60px -30px rgba(0,0,0,.45);text-align:center;font:400 15px/1.45 var(--fb,system-ui,sans-serif)}",
    ".pc-hero .pc-mas{position:absolute;left:50%;top:-38px;width:70px;height:70px;margin-left:-35px}.pc-hero h2{margin:0 0 12px;font:700 clamp(20px,2.6vw,26px)/1.2 var(--fh,var(--fb,system-ui,sans-serif));color:var(--pc-ink)}",
    ".pc-hero form{display:flex;gap:8px}.pc-hero .pc-in{height:46px}.pc-hero .pc-send{width:46px;height:46px}.pc-hero .pc-row{justify-content:center;margin-top:11px}",
    /* 06 edge tab */
    ".pc-tab{position:fixed;top:52%;z-index:2147482000;display:flex;align-items:center;justify-content:center;width:40px;padding:16px 0;border:0;background:var(--pc-acc);color:var(--pc-on);font:700 14px/1 var(--fb,system-ui,sans-serif);writing-mode:vertical-rl;cursor:pointer;box-shadow:0 14px 30px -14px rgba(0,0,0,.5);transition:transform .2s}",
    ".pc-tab[data-side=right]{right:0;border-radius:12px 0 0 12px}.pc-tab[data-side=left]{left:0;border-radius:0 12px 12px 0;transform:rotate(180deg)}.pc-tab:hover{transform:translateX(-3px)}.pc-tab[data-side=left]:hover{transform:rotate(180deg) translateX(-3px)}",
    ".pc-tab .pc-mas{position:absolute;top:-36px;width:42px;height:42px;writing-mode:horizontal-tb}.pc-tab[data-side=right] .pc-mas{right:2px}.pc-tab[data-side=left] .pc-mas{left:2px;transform:rotate(180deg)}.pc-tab:focus-visible{outline:2px solid var(--pc-acc);outline-offset:3px}",
    ".pc-root[data-layout=tab] .pc-win{position:fixed;bottom:auto;top:max(18px,calc(52% - 280px))}.pc-root[data-layout=tab][data-side=right] .pc-win{right:52px}.pc-root[data-layout=tab][data-side=left] .pc-win{left:52px}",
    /* phones: a round button and a sheet; full screen if chosen */
    "@media (max-width:560px){.pc-root[data-full=true] .pc-win{height:100dvh;border-radius:0;inset:0}.pc-root[data-layout] .pc-win{transform:translateY(24px)}.pc-root.pc-open[data-layout] .pc-win{transform:none}.pc-root[data-layout] .pc-win{left:0!important;right:0!important;top:auto;bottom:0;width:100vw}.pc-btn .pc-mas{width:38px;height:38px}.pc-root.pc-open .pc-btn{display:none}}",
    "@media (max-width:560px){.pc-btn .pc-l{display:none}.pc-btn{padding:0;width:54px;justify-content:center}.pc-win{position:fixed;inset:auto 0 0 0;width:100vw;height:min(88dvh,640px);border-radius:20px 20px 0 0}.pc-root[data-side] .pc-win{left:0;right:0}}",
    /* "Match this website's theme": the window and button take the theme's fonts, corners, surface and button style */
    "[data-look=theme] .pc-win,[data-look=theme].pc-hero{font-family:var(--pc-font);border-radius:var(--pc-r);border:var(--pc-wborder);box-shadow:var(--pc-wshadow);background:var(--pc-wglass);-webkit-backdrop-filter:var(--pc-blur);backdrop-filter:var(--pc-blur)}",
    "[data-look=theme] .pc-head{border-radius:var(--pc-r-in) var(--pc-r-in) 0 0}[data-look=theme] .pc-win>:last-child{border-radius:0 0 var(--pc-r-in) var(--pc-r-in)}[data-look=theme] .pc-log{background:var(--pc-bg)}",
    "[data-look=theme] .pc-head,[data-look=theme] .pc-send,[data-look=theme].pc-tab{background-color:var(--pc-acc);background-image:var(--pc-bimg)}[data-look=theme] .pc-head b,[data-look=theme] .pc-card b,[data-look=theme].pc-hero h2{font-family:var(--pc-hfont)}",
    "[data-look=theme] .pc-btn{border-radius:var(--pc-br);background-color:var(--pc-acc);background-image:var(--pc-bimg);box-shadow:var(--pc-bshadow);border:var(--pc-bborder);font-family:var(--pc-bfont);font-weight:var(--pc-bweight);text-transform:var(--pc-bcase);letter-spacing:var(--pc-btrack)}",
    "[data-look=theme] .pc-chip,[data-look=theme] .pc-go,[data-look=theme] .pc-in,[data-look=theme].pc-bar form{border-radius:var(--pc-br);font-family:var(--pc-font)}[data-look=theme] .pc-send{border-radius:min(var(--pc-br),50%)}[data-look=theme] .pc-card,[data-look=theme] .pc-m{border-radius:max(6px,calc(var(--pc-r) - 4px))}",
    "[data-look=theme] .pc-nudge{border-radius:max(8px,var(--pc-r));font-family:var(--pc-font)}",
    "@media (prefers-reduced-motion:reduce){.pc-win,.pc-btn,.pc-nudge{transition:none}.pc-mas,.pc-mas *,.pc-typing i{animation:none!important}}@media print{.pc-root{display:none}}"
  ].join("\n");
  function lum(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return null; var n = parseInt(m[1], 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function rgbHex(s) { var m = /rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(s || ""); return m ? "#" + [m[1], m[2], m[3]].map(function (x) { return (+x).toString(16).padStart(2, "0"); }).join("") : (/^#[0-9a-f]{6}$/i.test(s || "") ? s : null); }
  /** The website's theme, read from the page itself: fonts, the corners and surface of its cards, and its main button. */
  function themeLook() {
    var vis = function (e) { if (!e || e.closest("#pc-root,.pc-bar,.pc-hero,.pc-tab,.pc-roam")) return false; var r = e.getBoundingClientRect(); return r.width > 60 && r.height > 24; };
    var pick = function (sels, min) { for (var i = 0; i < sels.length; i++) { var L = document.querySelectorAll(sels[i]); for (var j = 0; j < L.length && j < 30; j++) { var r = L[j].getBoundingClientRect(); if (vis(L[j]) && r.width >= (min || 0)) return L[j]; } } return null; };
    var bt = pick([".btn.pri", ".btn-primary", ".btn.primary", ".btn--primary", "a.btn", "button.btn", ".btn", "a[class*=btn]", "button[class*=btn]", ".cta a"]);
    var cd = pick([".card", "[class*=-card]:not([class*=cards])", "[class*=card]:not([class*=cards])", "article", "form"], 140);
    var h = document.querySelector("h1, h2"), body = getComputedStyle(document.body), out = { font: body.fontFamily, hfont: h ? getComputedStyle(h).fontFamily : body.fontFamily };
    if (cd) { var c = getComputedStyle(cd); out.r = Math.max(0, Math.min(28, parseFloat(c.borderTopLeftRadius) || 0)); out.cardBg = c.backgroundColor; out.cardBorder = c.borderTopWidth !== "0px" && c.borderTopStyle !== "none" ? c.borderTopWidth + " " + c.borderTopStyle + " " + c.borderTopColor : ""; out.cardShadow = c.boxShadow !== "none" ? c.boxShadow : ""; out.blur = c.backdropFilter && c.backdropFilter !== "none" ? c.backdropFilter : (c.webkitBackdropFilter && c.webkitBackdropFilter !== "none" ? c.webkitBackdropFilter : ""); }
    if (bt) { var b = getComputedStyle(bt); out.br = Math.max(0, Math.min(99, parseFloat(b.borderTopLeftRadius) || 0)); out.btnBg = b.backgroundColor; out.btnImg = b.backgroundImage !== "none" && /gradient/.test(b.backgroundImage) ? b.backgroundImage : ""; out.btnInk = b.color; out.btnShadow = b.boxShadow !== "none" ? b.boxShadow : ""; out.btnBorder = b.borderTopWidth !== "0px" && b.borderTopStyle !== "none" ? b.borderTopWidth + " " + b.borderTopStyle + " " + b.borderTopColor : ""; out.btnFont = b.fontFamily; out.btnWeight = b.fontWeight; out.btnCase = b.textTransform; out.btnTrack = b.letterSpacing; }
    return out;
  }
  function rgba(c) { var m = String(c || "").match(/rgba?\(([^)]+)\)/); if (!m) return null; var p = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function mixOver(top, under) { var t = rgba(top), u = rgba(under) || { r: 255, g: 255, b: 255, a: 1 }; if (!t) return null; var a = t.a; var h = function (x) { return ("0" + Math.round(x).toString(16)).slice(-2); }; return "#" + h(t.r * a + u.r * (1 - a)) + h(t.g * a + u.g * (1 - a)) + h(t.b * a + u.b * (1 - a)); }
  function paint() {
    // the site's own colours; text and borders always contrast with what is behind them
    var cs = getComputedStyle(document.body), acc = rgbHex(P.color) || rgbHex(cs.getPropertyValue("--accent").trim()) || rgbHex(cs.getPropertyValue("--c1").trim()) || "#3D5AFE";
    var bg = rgbHex(cs.getPropertyValue("--surface").trim()) || rgbHex(cs.backgroundColor) || "#ffffff", dark = (lum(bg) || 1) < 0.25;
    var on = (lum(acc) || 0) > 0.45 ? "#111318" : "#ffffff";
    root.setAttribute("data-dark", dark ? "1" : "0");
    var s = root.style; s.setProperty("--pc-acc", acc); s.setProperty("--pc-on", on); s.setProperty("--pc-bg", bg);
    s.setProperty("--pc-ink", dark ? "#F3F4F8" : "#14161C"); s.setProperty("--pc-mute", dark ? "rgba(243,244,248,.68)" : "rgba(20,22,28,.62)");
    s.setProperty("--pc-soft", dark ? "rgba(255,255,255,.07)" : "rgba(17,19,24,.05)"); s.setProperty("--pc-line", dark ? "rgba(255,255,255,.14)" : "rgba(17,19,24,.12)");
    s.setProperty("--pc-link", Math.abs((lum(acc) || 0) - (lum(bg) || 1)) > 0.25 ? acc : (dark ? "#F3F4F8" : "#14161C"));
    var themed = P.look === "theme"; root.setAttribute("data-look", themed ? "theme" : "own");
    if (!themed) return;
    var T = themeLook(), pageBg = getComputedStyle(document.body).backgroundColor, cb = rgba(T.cardBg);
    // the window: the theme's card surface (a see-through card is laid over the page's colour, so text stays readable), corners, border, shadow, blur
    var wbg = cb && cb.a > 0.02 ? mixOver(T.cardBg, rgba(pageBg) && rgba(pageBg).a > 0.5 ? pageBg : "rgb(255,255,255)") : null;
    if (wbg) { bg = wbg; dark = (lum(bg) || 1) < 0.25; root.setAttribute("data-dark", dark ? "1" : "0"); s.setProperty("--pc-bg", bg);
      s.setProperty("--pc-ink", dark ? "#F3F4F8" : "#14161C"); s.setProperty("--pc-mute", dark ? "rgba(243,244,248,.68)" : "rgba(20,22,28,.62)");
      s.setProperty("--pc-soft", dark ? "rgba(255,255,255,.07)" : "rgba(17,19,24,.05)"); s.setProperty("--pc-line", dark ? "rgba(255,255,255,.14)" : "rgba(17,19,24,.12)");
      s.setProperty("--pc-link", Math.abs((lum(acc) || 0) - (lum(bg) || 1)) > 0.25 ? acc : (dark ? "#F3F4F8" : "#14161C")); }
    s.setProperty("--pc-wglass", cb && cb.a < 0.95 && T.blur ? T.cardBg : bg);
    s.setProperty("--pc-r", (T.r != null ? T.r : 20) + "px"); s.setProperty("--pc-r-in", Math.max(0, (T.r != null ? T.r : 20) - 1) + "px");
    s.setProperty("--pc-br", (T.br != null ? T.br : 99) + "px");
    s.setProperty("--pc-wborder", T.cardBorder || "1px solid " + (dark ? "rgba(255,255,255,.14)" : "rgba(17,19,24,.12)"));
    s.setProperty("--pc-wshadow", T.cardShadow ? T.cardShadow + ", 0 30px 70px -24px rgba(0,0,0,.4)" : "0 30px 70px -24px rgba(0,0,0,.5)");
    s.setProperty("--pc-blur", T.blur || "none");
    s.setProperty("--pc-font", T.font || "system-ui,sans-serif"); s.setProperty("--pc-hfont", T.hfont || T.font || "system-ui,sans-serif");
    // the button and other filled controls: the theme's main button, if its text stands out from it
    var bb = rgba(T.btnBg), bbHex = bb && bb.a > 0.5 ? rgbHex(T.btnBg) : null, bi = rgbHex(T.btnInk);
    if ((bbHex || T.btnImg) && bi && (!bbHex || Math.abs((lum(bbHex) || 0) - (lum(bi) || 0)) > 0.3) && !P.color) {
      s.setProperty("--pc-acc", bbHex || acc); s.setProperty("--pc-on", bi); s.setProperty("--pc-bimg", T.btnImg || "none");
      var a2 = bbHex || acc; s.setProperty("--pc-link", Math.abs((lum(a2) || 0) - (lum(bg) || 1)) > 0.25 ? a2 : (dark ? "#F3F4F8" : "#14161C"));
    } else s.setProperty("--pc-bimg", "none");
    s.setProperty("--pc-bshadow", T.btnShadow || "0 12px 30px -12px rgba(0,0,0,.45)"); s.setProperty("--pc-bborder", T.btnBorder || "0 solid transparent");
    s.setProperty("--pc-bfont", T.btnFont || T.font || "system-ui,sans-serif"); s.setProperty("--pc-bweight", T.btnWeight || "700"); s.setProperty("--pc-bcase", T.btnCase || "none"); s.setProperty("--pc-btrack", T.btnTrack && T.btnTrack !== "normal" ? T.btnTrack : "0");
    // the pieces outside the window carry the same look
    document.querySelectorAll(".pc-bar,.pc-hero,.pc-tab,.pc-roam").forEach(function (x) { x.setAttribute("data-look", "theme"); copyVars(x); });
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function say(t) { return { say: t }; }
  /** The item(s) the last answer was about, for a follow-up ("what's its price?", "is it veg?"). */
  var LAST = [];
  function btn(label, place) { return place ? { btn: label, place: place } : null; }
  /* ---------------- the conversation survives reloads and page changes in the same browser ----------------
     Kept in this browser only (localStorage, per site), for 30 days after the last message, the latest 80 entries.
     E-mail addresses and phone numbers are blanked before saving. Not kept in the Studio preview. */
  var HKEY = "pc:chat:" + location.host, HMAX = 80, HDAYS = 30, RESTORING = false;
  /** What the visitor typed is blanked where it looks like an e-mail or phone number; the site's own public details in answers stay. */
  var TYPED = [], EM = /[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}/gi, PH = /\+?\d[\d\s().-]{7,}\d/g;
  function blank(t) { t = String(t || ""); (t.match(EM) || []).concat(t.match(PH) || []).forEach(function (x) { if (TYPED.indexOf(x) < 0) TYPED.push(x); }); return t.replace(EM, "•••").replace(PH, "•••"); }
  function hide(t) { t = String(t || ""); TYPED.forEach(function (x) { t = t.split(x).join("•••"); }); return t; }
  function hRead() { try { var v = JSON.parse(localStorage.getItem(HKEY) || "null"); if (!v || v.v !== 1 || !Array.isArray(v.items) || Date.now() - (+v.at || 0) > HDAYS * 864e5) return []; return v.items; } catch (e) { return []; } }
  function hSave(add) {
    if (PREVIEW || RESTORING || !add.length) return;
    try { var items = hRead().concat(add).slice(-HMAX); localStorage.setItem(HKEY, JSON.stringify({ v: 1, at: Date.now(), items: items })); } catch (e) { /* storage full or off */ }
  }
  /** A place the chat can take you to, written so it still works after a reload or on another page. */
  function placeOut(pl) {
    if (!pl) return null; if (pl.href) return { href: String(pl.href) };
    if (pl.el && pl.el.id) return { id: pl.el.id, page: location.pathname };
    return null;
  }
  function placeIn(pl) {
    if (!pl) return null; if (pl.href) return { href: pl.href };
    if (pl.id) { var e = document.getElementById(pl.id); return e && pl.page === location.pathname ? { el: e } : { href: pl.page + "#" + encodeURIComponent(pl.id) }; }
    return null;
  }
  function hOut(items) {
    return (items || []).filter(Boolean).map(function (it) {
      var o = {};
      if (it.say) o.say = hide(it.say);
      if (it.card) { var cd = it.card; o.card = { title: hide(cd.title), sub: cd.sub ? hide(cd.sub) : "", lines: (cd.lines || []).map(hide), text: cd.text ? hide(cd.text) : "", acts: (cd.acts || []).map(function (x) { return { label: x.label, href: x.href }; }), go: cd.go || "", place: placeOut(cd.place) }; }
      if (it.btn) { var bp = placeOut(it.place); if (bp) { o.btn = it.btn; o.place = bp; } }
      if (it.chips) o.chips = it.chips.map(function (ch) { return [ch[0]]; });
      if (it.pay) { o.btn = (it.pay.label || "Checkout") + " · open"; o.place = { href: it.pay.href }; }
      return o;
    }).filter(function (o) { return o.say || o.card || o.btn || o.chips; });
  }
  /** Puts back what was said. A suggestion button from earlier asks its question again (or runs the guided step of the same name). */
  function hRestore() {
    var items = PREVIEW ? [] : hRead(); if (!items.length) return false;
    var named = {}; flows().concat(talkChip()).forEach(function (ch) { if (ch && ch[1]) named[ch[0]] = ch[1]; });
    RESTORING = true;
    try {
      items.forEach(function (o) {
        if (o.me) { me(o.me); return; }
        var it = {};
        if (o.say) it.say = o.say;
        if (o.card) { it.card = { title: o.card.title, sub: o.card.sub, lines: o.card.lines, text: o.card.text, acts: (o.card.acts || []).filter(function (x) { return x && /^(https?:|mailto:|tel:|[^:]*$)/i.test(x.href || ""); }), go: o.card.go, place: placeIn(o.card.place) }; }
        if (o.btn) { it.btn = o.btn; it.place = placeIn(o.place); }
        if (o.chips) it.chips = o.chips.map(function (ch) { return [ch[0], named[ch[0]]]; });
        put([it]);
      });
    } finally { RESTORING = false; }
    var sep = el("div", "pc-was", "Earlier in this browser"); log.insertBefore(sep, log.firstChild);
    log.scrollTop = log.scrollHeight;
    return true;
  }
  function newChat() {
    try { localStorage.removeItem(HKEY); } catch (e) {}
    LAST = []; PENDING = []; BUY = null; log.innerHTML = ""; root.classList.remove("pc-paying"); if (CO) CO.stop(); LIVE.seen = {}; LIVE.last = 0;
    if (LIVE.on) { LIVE.on = false; input.placeholder = "Ask anything about this website…"; input.setAttribute("aria-label", "Your question"); root.querySelector(".pc-head small").textContent = root.getAttribute("data-sub") || ""; }
    open(true);
  }
  function put(items) {
    hSave(hOut(items));
    var shownDocs = (items || []).filter(function (it) { return it && it.card && it.card.doc; }).map(function (it) { return it.card.doc; }).filter(function (d) { return d.kind && d.facts; });
    if (shownDocs.length) LAST = shownDocs;
    (items || []).forEach(function (it) {
      if (!it) return;
      if (it.say) log.appendChild(el("div", "pc-m pc-bot", esc(it.say)));
      if (it.card) {
        var cd = it.card, c = el("div", "pc-card", "<b>" + esc(cd.title) + "</b>" + (cd.sub ? '<small class="pc-sub">' + esc(cd.sub) + "</small>" : "") + (cd.lines && cd.lines.length ? '<ul class="pc-facts">' + cd.lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "") + (cd.text ? "<p>" + esc(cd.text) + "</p>" : ""));
        var acts = el("div", "pc-acts");
        (cd.acts || []).forEach(function (x) { var a2 = el("a", "pc-go pc-ghost", esc(x.label)); a2.href = x.href; if (/^https?:/.test(x.href)) { a2.target = "_blank"; a2.rel = "noopener"; } acts.appendChild(a2); });
        if (cd.place) { var g = el("button", "pc-go", esc(cd.go || "Take me there")); g.type = "button"; g.onclick = function () { go(cd.place); }; acts.appendChild(g); }
        if (acts.childNodes.length) c.appendChild(acts);
        log.appendChild(c);
      }
      if (it.btn) { var r = el("div", "pc-row"), b = el("button", "pc-go", esc(it.btn)); b.type = "button"; b.onclick = function () { go(it.place); }; r.appendChild(b); log.appendChild(r); }
      if (it.pay) payRender(it.pay);
      if (it.chips) { var row = el("div", "pc-row"); it.chips.forEach(function (ch) { var x = el("button", "pc-chip", esc(ch[0])); x.type = "button"; x.onclick = function () { me(ch[0]); put(ch[1] ? ch[1]() : answer(ch[0])); }; row.appendChild(x); }); log.appendChild(row); }
    });
    log.scrollTop = log.scrollHeight;
  }
  function me(t) { log.appendChild(el("div", "pc-m pc-me", esc(t))); hSave([{ me: blank(t) }]); }
  function list(secId, lead) {
    var ds = IX.docs.filter(function (d) { return d.sec === secId && d.kind && !thin(d); }).slice(0, 6); if (!ds.length) return null;
    return [say(lead)].concat(ds.map(function (d) { return cardOf(d, d.title); }));
  }
  function flows() {
    if (P.flows === "off" || P.flows === false) return [];
    var std = P.std && typeof P.std === "object" ? P.std : {};
    var all = (FLOWS[K] || []).filter(function (f) { var o = std[f.id] || {}; if (o.show === false) return false; if (f.test && !f.test()) return false; return !f.need || f.need.some(has); })
      .map(function (f) { var o = std[f.id] || {}; return [clean(o.label || "") || f.label, f.run]; });
    (Array.isArray(P.more) ? P.more : []).forEach(function (m) { if (m && !off(m) && clean(m.label || "")) all.push([clean(m.label).slice(0, 40), moreRun(m)]); });
    return hideParts.indexOf("x-picachat-flows") >= 0 ? all.slice(0, 3) : all;
  }
  /* ---------------- point-to-point answers ---------------- */
  function polish(t) { t = String(t || "").replace(/\s*·\s*/g, ". ").replace(/([.!?])\s*\.+/g, "$1").replace(/\s+/g, " ").trim(); if (!t) return ""; t = t.charAt(0).toUpperCase() + t.slice(1); return /[.!?…:]$/.test(t) ? t : t + "."; }
  function cut(t, n) { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }
  function factLines(d) {
    var f = d.facts || {}, L = [];
    if (f.price) L.push("Price: " + f.price + (f.was ? " (was " + f.was + ")" : ""));
    if (f.stock) L.push("Availability: " + f.stock);
    if (f.opts) L.push(f.opts);
    if (f.extras) L.push(f.extras);
    if (f.spice) L.push("Spice: " + f.spice);
    if (f.diet) L.push(f.diet);
    if (f.hours) L.push("Hours: " + f.hours);
    if (f.when) L.push("When: " + f.when);
    if (f.where) L.push("Where: " + f.where);
    return L;
  }
  function cardOf(d, q) {
    var lines = factLines(d), desc = d.desc || (lines.length ? "" : snippet(d, q));
    var f = d.facts || {}, sub = [f.org, f.period].filter(Boolean).join(" · ");
    return { card: { title: d.title, sub: sub || (d.ctx && d.ctx !== d.title ? d.ctx : ""), lines: lines, text: desc ? polish(cut(desc, 220)) : "", place: placeOf(d), go: d.kind ? "Open" : "Take me there", doc: d } };
  }
  function leadOf(d) {
    var f = d.facts; if (!f) return "";
    if (f.price && f.stock) return d.title + " is " + f.price + " and " + (/^in stock/i.test(f.stock) ? "in stock" + f.stock.replace(/^in stock/i, "") : "currently out of stock") + ".";
    if (f.price) return T("costs", { x: d.title, p: f.price });
    if (f.stock) return d.title + (/^in stock/i.test(f.stock) ? " is in stock" + f.stock.replace(/^in stock/i, "") : " is currently out of stock") + ".";
    return "";
  }
  /* The website's own contact details, only those the page shows visitors right now (never a hidden or admin address). */
  function publicContact() {
    var seen = {}, out = { phone: [], email: [], wa: [], address: [] }, page = (document.body && document.body.innerText || "").toLowerCase(), digits = page.replace(/\D/g, "");
    function visible(kind, v) {
      if (kind === "email") return page.indexOf(v.toLowerCase()) >= 0;
      if (kind === "phone" || kind === "wa") { var d = v.replace(/\D/g, ""); return d.length >= 8 && digits.indexOf(d.slice(-8)) >= 0; }
      return page.indexOf(v.toLowerCase().slice(0, 14)) >= 0;
    }
    function walk(o, depth, people) {
      if (!o || typeof o !== "object" || depth > 3 || off(o)) return;
      Object.keys(o).forEach(function (k) {
        var v = o[k]; if (PEOPLE.test(k) && Array.isArray(v)) return;
        var kind = /^(e-?mail|mail)$/i.test(k) ? "email" : /^(phone|tel|mobile|call|number)$/i.test(k) ? "phone" : /^(whatsapp|wa)$/i.test(k) ? "wa" : /^(address|addr)$/i.test(k) ? "address" : "";
        if (kind && typeof v === "string" && !people) { var x = clean(v.replace(/^(mailto:|tel:)/i, "")); if (kind === "email") x = (v.match(/[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i) || [""])[0]; if (x && !seen[kind + x] && visible(kind, x)) { seen[kind + x] = 1; out[kind].push(x); } }
        else if (v && typeof v === "object") walk(v, depth + 1, people || PEOPLE.test(k));
      });
    }
    ["contact", "info", "visit", "location", "footer", "brand", "site", "business", "restaurant", "store", "event", "venue", "hero", "cta"].forEach(function (k) { if (C && C[k]) walk(C[k], 0, false); });
    return out;
  }
  function contactAnswer(t) {
    var pc = publicContact(), want = /\b(e-?mail|mail|correo|courriel)\b|ईमेल|மின்னஞ்சல்/i.test(t) ? "email" : /\b(whats\s?app)\b|व्हाट्सएप/i.test(t) ? "wa" : /\b(address|where|located|location|direction|directions|map)\b|पता|कहाँ|कहां|पत्ता|કુઠે|ঠিকানা|முகவரி|చిరునామా|ವಿಳಾಸ|വിലാസം|پتہ|عنوان|dirección|direccion|adresse|kahan|pata/i.test(t) ? "address" : /\b(phone|call|number|mobile|tel)\b|फोन|फ़ोन|नंबर|मोबाइल|ফোন|தொலைபேசி|ఫోన్|ಫೋನ್|ഫോൺ|فون|هاتف|teléfono|telefono|téléphone|telefon/i.test(t) ? "phone" : "";
    var L = [], acts = [];
    function add(kind) {
      (pc[kind] || []).slice(0, 2).forEach(function (v) {
        if (kind === "phone") { L.push("Phone: " + v); acts.push({ label: "Call", href: "tel:" + v.replace(/[^\d+]/g, "") }); }
        if (kind === "email") { L.push("E-mail: " + v); acts.push({ label: "E-mail", href: "mailto:" + v }); }
        if (kind === "wa") { L.push("WhatsApp: " + v); acts.push({ label: "WhatsApp", href: "https://wa.me/" + v.replace(/\D/g, "") }); }
        if (kind === "address") { L.push("Address: " + v); acts.push({ label: "Directions", href: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(v) }); }
      });
    }
    if (want) add(want);
    if (!L.length) ["phone", "wa", "email", "address"].forEach(add);
    var cp = contactPlace(), name = (C.brand && (C.brand.name || C.brand.logoText)) || "the team";
    if (!L.length) return [say(liveOk() ? "You can write to the team right here, or use the Contact section." : cp ? "Every way to reach the team is in the Contact section." : "You can reach the team through this website's contact options."), cp && btn("Open Contact", cp), liveOk() && { chips: talkChip() }];
    return [say(T("reach", { x: clean(name) })), { card: { title: "Contact", lines: L, acts: acts.slice(0, 4), place: cp, go: "Contact section" } }, liveOk() && { chips: talkChip() }];
  }
  /* Never about the website's systems: sign-in, security, hosting, code, databases, keys, admin. */
  var SECURE = /\b(admin|administrator|hidden (settings|content|pages?|data|files?)|private (data|settings)|settings of (the|this) (site|website)|password|passcode|passwd|otp|one[- ]time code|pin code of (the )?admin|admin (panel|page|login|password|email|account|access)|login (details|credentials|page of admin)|credentials?|back-?end|server|hosting|host(ed)? on|cloudflare|worker|database|db password|sql|api ?keys?|secret|tokens?|source ?code|view source|html|javascript|script|cms|hack|hacking|exploit|vulnerab\w*|injection|firewall|ssh|ftp|cpanel|wp-admin|config(uration)? file|env(ironment)? var\w*|ip address|which (platform|host|cms|framework|technology)|built (with|on|using)|tech stack of (this|the) (site|website))\b|पासवर्ड|एडमिन|सर्वर|डेटाबेस|हैक|contraseña|mot de passe|passwort/i;
  var GREET = /^(hi+|hello+|hey+|hii+|namaste|good (morning|afternoon|evening)|yo)\b/i, THANKS = /^(thanks?|thank you|thx|ty|great|ok(ay)?|cool|nice|awesome)\b/i;
  var CONTACT = /\b(contact|reach|call|phone|number|e-?mail|mail|whats\s?app|address|located|location|directions?|where are you|where is (the )?(restaurant|shop|store|office|place|cafe)|how (do i|to) (get|reach)|talk to (a )?(person|human|someone)|speak to|get in touch)\b/i;
  /** A button label or a one-word line ("Order Now", "Ordering."): nothing worth showing as an answer. */
  function thin(d) {
    if (d.facts && (d.facts.price || d.facts.hours || d.facts.when || d.facts.where || d.facts.stock)) return false;
    if (d.desc && d.desc.split(/\s+/).length >= 4) return false;
    var body = String(d.text || "").replace(d.title, "").replace(/[·.:\s]+/g, " ").trim();
    return body.split(/\s+/).filter(Boolean).length < 4;
  }
  /** What a short question is really asking for, as one of the guided answers (even if its button is renamed or switched off). */
  var INTENTS = {
    restaurant: [["order", /\b(order|orders|ordering|takeaway|take away|take-away|delivery|deliver|pickup|pick up|parcel|zomato|swiggy)\b|ऑर्डर/i], ["reserve", /\b(book|booking|reserve|reservation|reservations|table)\b|बुक/i], ["menu", /\b(menu|menus|dishes|food)\b|मेनू/i]],
    business: [["quote", /\b(quote|quotation|estimate|hire)\b/i], ["pricing", /\b(pricing|plans?|packages?)\b/i], ["services", /\b(services?|offerings?)\b/i], ["process", /\b(process|how (it|you) works?)\b/i]],
    events: [["tickets", /\b(tickets?|passes?|entry)\b/i], ["schedule", /\b(schedule|agenda|programme|program|sessions?)\b/i], ["register", /\b(register|registration|sign up)\b/i]],
    portfolio: [["contact", /\b(hire|work together|collaborate|freelance)\b/i]],
    store: [],
  };
  var STOPQ = ["can", "i", "you", "do", "we", "the", "a", "an", "for", "is", "are", "there", "how", "what", "want", "like", "please", "now", "online", "here", "get", "my", "me", "to", "of", "it", "this", "your", "our", "with", "make", "place", "see", "show", "need"];
  var INFO = ["price", "pricing", "cost", "charg", "charge", "fee", "time", "minut", "minimum", "min", "area", "pin", "pincod", "payment", "pay", "cod", "cash", "upi", "free", "fast", "long", "today", "tonight", "now", "how"];
  /** A short ask for something this website doesn't offer online (ordering, table booking, tickets): say so and how to reach the team. */
  var NA = { order: "Online ordering isn't available on this website.", reserve: "Table booking isn't available online here.", tickets: "Tickets aren't sold on this website.", register: "Registration isn't open on this website." };
  function unavailable(t) {
    if (t.split(/\s+/).length > 5) return null;
    var L = INTENTS[K] || [];
    for (var i = 0; i < L.length; i++) if (NA[L[i][0]] && L[i][1].test(t)) { var c = contactAnswer("contact"); return [say(NA[L[i][0]] + " You can reach the team directly:")].concat(c.filter(function (x) { return x && !x.say; })); }
    return null;
  }
  function intentOf(t) {
    if (t.split(/\s+/).length > 5) return null;
    var L = INTENTS[K] || [];
    for (var i = 0; i < L.length; i++) if (L[i][1].test(t)) { var id = L[i][0], f = (FLOWS[K] || []).filter(function (x) { return x.id === id; })[0]; if (f && (!f.need || f.need.some(has)) && (!f.test || f.test())) return f; }
    return null;
  }
  var PRONOUN = /\b(it|its|it's|this|that|these|those|they|them|their|one|ones|same|ye|yeh|ya|iska|iski|iske|uska|uski|uske|isme|usme|inka|unka)\b|इसका|इसकी|इसके|उसका|उसकी|यह|ये|वो|इसमें/i;
  var FOLLOW_SKIP = ["price", "pricing", "cost", "veg", "vegetarian", "nonveg", "non", "egg", "vegan", "available", "availabl", "stock", "size", "option", "extra", "describ", "detail", "more", "about", "tell", "food", "item", "dish", "product", "menu"];
  function followUp(t, qw) {
    var ds = LAST.slice(0, 6), one = ds.length === 1 ? ds[0] : null, has2 = function (w) { return qw.indexOf(w) >= 0; };
    var wantPrice = has2("price") || /\b(prices?|pricing|how much|cost|costs|rates?|daam|kimat|kitne|kitna|cheap|cheapest|costliest|expensive)\b|कीमत|दाम|कितने|कितना|सस्ता|महंगा/i.test(t);
    var wantDiet = has2("veg") || has2("vegetarian") || has2("nonveg") || has2("egg") || has2("vegan") || /\b(veg|non[- ]?veg|jain|egg)\b|शाकाहारी/i.test(t);
    var wantStock = has2("available") || has2("stock") || /\b(available|in stock|sold out|have it)\b|उपलब्ध/i.test(t);
    var wantSpice = /\b(spicy|spice|hot|mild|teekha|tikha|chilli)\b|तीखा|मसालेदार/i.test(t);
    var wantOpts = /\b(colou?rs?|sizes?|options?|variants?|extras?|add-?ons?|flavou?rs?)\b/i.test(t);
    var wantWhat = /\b(what is|what's|whats|what are|tell me|describe|details?|more|kya hai|kya he)\b|क्या है/i.test(t);
    if (!(wantPrice || wantDiet || wantStock || wantWhat || wantSpice || wantOpts)) return null;
    function line(d) {
      var f = d.facts || {}, bits = [];
      if (wantPrice) bits.push(f.price ? f.price + (f.was ? " (was " + f.was + ")" : "") : "no price shown");
      if (wantDiet) bits.push(f.diet || "diet not marked");
      if (wantStock) bits.push(f.stock || (d.facts && /sold out/i.test(d.text) ? "sold out" : "available"));
      if (wantSpice) bits.push(f.spice ? f.spice.toLowerCase() : "spice not marked");
      if (wantOpts) bits.push(f.opts ? f.opts.replace(/^[^:]+:\s*/, "") : "one version");
      return d.title + ": " + bits.join(", ");
    }
    if (one) {
      var f1 = one.facts || {}, parts = [];
      if (wantPrice) parts.push(f1.price ? one.title + " is " + f1.price + (f1.was ? " (was " + f1.was + ")" : "") + "." : "There's no price shown for " + one.title + ".");
      if (wantDiet && f1.diet) parts.push("It's " + f1.diet.charAt(0).toLowerCase() + f1.diet.slice(1) + ".");
      if (wantStock) parts.push(f1.stock ? polish(f1.stock) : /sold out/i.test(one.text) ? "It's sold out right now." : "It's available.");
      if (wantOpts) parts.push(f1.opts ? polish(f1.opts) + (f1.extras ? " " + polish(f1.extras) : "") : f1.extras ? polish(f1.extras) : "It comes in one version only.");
      if (wantSpice) parts.push(f1.spice ? "It's " + f1.spice.toLowerCase() + "." : "The menu doesn't mark its spice level.");
      return [say(parts.join(" ") || (one.title + ":")), cardOf(one, one.title)];
    }
    // "which is cheapest / most expensive" among what was shown
    var cheap = /\b(cheap|cheapest|lowest|least)\b|सस्ता/i.test(t), dear = /\b(costliest|expensive|highest|most)\b|महंगा/i.test(t);
    if (ds.length > 1 && (cheap || dear)) {
      var pr = ds.filter(function (d) { return d.facts && d.facts.price; }).map(function (d) { return { d: d, n: +String(d.facts.price).replace(/[^\d.]/g, "") }; }).filter(function (x) { return x.n; });
      if (pr.length) { pr.sort(function (a, b) { return a.n - b.n; }); var pk = cheap ? pr[0].d : pr[pr.length - 1].d; return [say((cheap ? "The lowest-priced is " : "The highest-priced is ") + pk.title + ", at " + pk.facts.price + "."), cardOf(pk, pk.title)]; }
    }
    if (wantWhat && !wantPrice && !wantDiet && !wantStock && !wantSpice && !wantOpts) return [say("Here they are again:")].concat(ds.map(function (d) { return cardOf(d, d.title); }));
    return [{ card: { title: wantPrice ? "Prices" : wantDiet ? "Diet" : wantSpice ? "Spice" : wantOpts ? "Options" : "Availability", lines: ds.map(line) } }].concat([{ chips: ds.map(function (d) { return [d.title, function () { var l = leadOf(d); return (l ? [say(l)] : []).concat([cardOf(d, d.title)]); }]; }) }]);
  }
  /** Choices Picachat offered when a question could mean several things; the next message may pick one. */
  var PENDING = [];
  var ORD = { first: 0, "1st": 0, one: 0, pehla: 0, pehli: 0, "पहला": 0, "पहली": 0, second: 1, "2nd": 1, two: 1, dusra: 1, doosra: 1, "दूसरा": 1, third: 2, "3rd": 2, three: 2, teesra: 2, "तीसरा": 2, fourth: 3, "4th": 3, four: 3, last: -1 };
  function pickPending(t) {
    var lw = t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    for (var i = 0; i < lw.length; i++) if (ORD[lw[i]] !== undefined) { var k = ORD[lw[i]]; return PENDING[k < 0 ? PENDING.length - 1 : k] || null; }
    if (/^\d$/.test(t.trim())) return PENDING[+t.trim() - 1] || null;
    var qw = expand(words(t), IX), best = null, bs = 0;
    PENDING.forEach(function (d) { var n = qw.filter(function (w) { return d.tw.indexOf(w) >= 0; }).length; if (n > bs) { bs = n; best = d; } });
    return best;
  }
  /** Different items that fit a question about equally well: ask which one instead of guessing. */
  function ambiguous(r, t) {
    if (/\b(all|list|which|dishes|items|products|options|compare|vs|versus|and)\b/i.test(t)) return null;
    var top = r[0], c = [top.d], seen = {}; seen[top.d.title.toLowerCase()] = 1;
    for (var i = 1; i < r.length && c.length < 4; i++) { var x = r[i]; if (x.s < top.s * 0.88) break; var k = x.d.title.toLowerCase(); if (seen[k] || !x.d.kind || !top.d.kind) continue; seen[k] = 1; c.push(x.d); }
    if (c.length < 2) return null;
    // the question names one of them in full: no doubt
    var qw = expand(words(t), IX);
    if (c.some(function (d) { return d.tw.length && d.tw.every(function (w) { return qw.indexOf(w) >= 0; }); })) return null;
    return c;
  }
  var YESNO = /^(do|does|is|are|can|could|have|has|will|kya|क्या)\b/i;
  /* ---------------- buying in the chat: the site's own cart (window.SiteCart, from the template's script) ---------------- */
  function cartApi() { if (P.buy === false) return null; var c = window.SiteCart; try { return c && typeof c.items === "function" && c.items().length ? c : null; } catch (e) { return null; } }
  var BUYW = /\b(order|buy|purchase|add|book|get me|i want|i'?d like|i need|send me|register for|reserve|take|grab|deliver)\b|chahiye|chaiye|mangwa|mangao|bhejo|bhej do|lena hai|लेना|चाहिए|ऑर्डर|खरीद|मंगवा|भेज/i;
  var QTYW = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, couple: 2, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5 };
  function qtyOf(t) { var m = String(t).match(/\b(\d{1,2})\s*(x|×|pcs?|plates?|nos?|pieces?|tickets?|passes?|qty)?\b/i); if (m && +m[1] > 0 && +m[1] <= 50) return +m[1]; var w = String(t).toLowerCase().split(/[^\p{L}\p{N}]+/u); for (var i = 0; i < w.length; i++) if (QTYW[w[i]] && w[i] !== "a" && w[i] !== "an" && w[i] !== "do") return QTYW[w[i]]; return 1; }
  /** The cart item a message names: by the words of its name. Several equally good: all of them, to ask which. */
  function cartMatch(api, t) {
    var q = expand(words(t.replace(BUYW, " ")), IX).filter(function (w) { return STOPQ.indexOf(w) < 0 && FOLLOW_SKIP.indexOf(w) < 0; }); if (!q.length) return [];
    var best = 0, out = [];
    api.items().forEach(function (it) { var nw = words(it.name); if (!nw.length) return; var hit = q.filter(function (w) { return nw.indexOf(w) >= 0; }).length; if (!hit) return; var sc = hit / nw.length + hit; if (sc > best + 0.001) { best = sc; out = [it]; } else if (Math.abs(sc - best) <= 0.001) out.push(it); });
    return out;
  }
  var BUY = null; // { it, step, picks: [], adds: [], qty, at: "step" | "addons" | "email" | "addr" }
  function priceTxt(api, v) { return v == null || v === "" || isNaN(+v) ? "" : api.money(+v); }
  function buyStart(api, it, qty) { BUY = { it: it, step: 0, picks: [], adds: [], qty: qty || 1, at: "step" }; return buyNext(api); }
  /** The next question for the item being bought: a size or variety, then add-ons, then into the cart. */
  function buyNext(api) {
    var b = BUY, it = b.it;
    if (b.at === "step" && b.step < it.steps.length) {
      var st = it.steps[b.step];
      if (st.opts.length === 1) { b.picks.push(st.opts[0].label); b.step++; return buyNext(api); }
      return [say(it.name + ": " + st.title), { chips: st.opts.slice(0, 10).map(function (o) { return [o.label + (o.price != null ? " · " + priceTxt(api, o.price) : ""), function () { b.picks.push(o.label); b.step++; return buyNext(api); }]; }) }];
    }
    if (b.at === "step") b.at = "addons", b.g = 0;
    if (b.at === "addons" && b.g < it.addons.length) {
      var g = it.addons[b.g], chosen = b.adds.filter(function (x) { return g.opts.some(function (o) { return o.label === x; }); }), full = g.max && chosen.length >= g.max;
      var left = full ? [] : g.opts.filter(function (o) { return b.adds.indexOf(o.label) < 0; });
      var head = chosen.length ? "Added " + chosen.join(", ") + ". Anything else from " + g.title + "?" : "Would you like any add-ons? " + g.title + (g.need ? " (choose at least one)" : "") + (g.max ? " (up to " + g.max + ")" : "") + ":";
      var chips = left.slice(0, 10).map(function (o) { return ["+ " + o.label + (o.price ? " " + priceTxt(api, o.price) : ""), function () { b.adds.push(o.label); return buyNext(api); }]; });
      if (!g.need || chosen.length) chips.push([chosen.length ? "That's all" : "No add-ons", function () { b.g++; return buyNext(api); }]);
      return [say(head), { chips: chips }];
    }
    // into the cart
    var r = api.add(it.id, b.picks, b.adds, b.qty);
    if (!r || !r.ok) { BUY = null; return [say("Sorry, I couldn't add that right now. You can add it on the page instead.")]; }
    BUY = { at: "cart" };
    var desc = [b.picks.join(" · "), b.adds.length ? "+ " + b.adds.join(", + ") : ""].filter(Boolean).join(", ");
    return [say((api.kind === "events" ? "Selected: " : "Added to your " + api.noun + ": ") + b.qty + " × " + it.name + (desc ? " (" + desc + ")" : "") + ".")].concat(cartView(api, true));
  }
  /* ---------------- checkout inside the chat: the site's own checkout page in a frame, with a link to open it in the page ----------------
     The frame is the same site, so sign-in, saved addresses, coupons and payment all work as on the page. When the order is placed,
     the whole page goes to the order's confirmation; a payment gateway's own page takes the whole tab (fx.js marks the frame). */
  function payFrame(api, url, label) { return { pay: { href: String(url), label: label, kind: api.kind } }; }
  function payDone(fr) {
    var w, d, q, path;
    try { w = fr.contentWindow; d = w.document; q = w.location.search; path = w.location.pathname; } catch (e) { return null; }
    if (/[?&]order=/.test(q) && d.querySelector("main")) return w.location.href;                       // shop: checkout.html?order=…
    if (/[?&]done=/.test(q)) return w.location.href;                                                     // business: pay?done=…
    var od = d.querySelector(".od-done .od-tick:not(.no)"); if (od) return path + "?go=done";            // restaurant: the order's drawer
    if (d.querySelector(".reg-done")) return "stay";                                                     // events: the ticket shows in the chat
    return null;
  }
  /* The checkout, drawn by the chat itself. The site's own checkout page runs out of sight in a frame (so every rule, price,
     sign-in, coupon and payment of the site applies unchanged); the chat shows its form as its own fields and buttons and
     passes each answer and tap to it. Razorpay's window shows over the page while paying. */
  var CO = null;
  function vis(e) { if (!e || !e.getClientRects || !e.getClientRects().length) return false; var cs = e.ownerDocument.defaultView.getComputedStyle(e); return cs.visibility !== "hidden" && cs.display !== "none"; }
  function coDoc() { try { return CO && CO.fr.contentWindow.document; } catch (e) { return null; } }
  function coScope(d) {
    var dr = d.querySelector(".ord-drawer"); if (dr && vis(dr)) return { s: d.querySelector(".ord-drawer .od-body") || dr, pri: d.querySelector(".ord-drawer .od-foot .btn.pri"), foot: d.querySelector(".ord-drawer .od-foot") };
    var ids = ["#co", "#sell-form", "#regform"];
    for (var i = 0; i < ids.length; i++) { var f = d.querySelector(ids[i]); if (f && vis(f)) return { s: f, pri: f.querySelector("button[type=submit]") }; }
    return null;
  }
  function txt1(e) { return String((e && e.innerText) || "").replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim(); }
  function tc(e) { return String((e && e.textContent) || "").replace(/\s+/g, " ").trim(); } // as written (innerText would carry the page's capitals)
  function labelOf(d, i) { var l = (i.id && d.querySelector('label[for="' + i.id + '"]')) || i.closest("label"); var t = l ? tc(l) : i.getAttribute("aria-label") || i.placeholder || ""; return t.replace(/\s*\*\s*$/, ""); }
  function keyOf(i) { return i.id || i.name || (i.dataset && i.dataset.f) || ""; }
  function bkey(b) { return (b.dataset.act || "") + ":" + (b.dataset.id || "") + ":" + txt1(b); }
  /** Links in a label (the privacy policy) stay links; everything else is plain text. */
  function safeHtml(el) {
    var out = ""; el.childNodes.forEach(function (n) { if (n.nodeType === 3) out += esc(n.textContent); else if (n.nodeType === 1 && n.tagName === "INPUT") {} else if (n.nodeType === 1 && n.tagName === "A") out += '<a href="' + esc(n.href) + '" target="_blank" rel="noopener">' + esc(n.textContent) + "</a>"; else if (n.nodeType === 1) out += safeHtml(n); });
    return out;
  }
  var CO_INFO = ".od-pay>p,.od-box,.od-me,.od-live,.od-amt,.od-no,.co-trust,.od-steps,.reg-sum,.mini,#sumrows,.sell-mini,.sell-tot,.sell-total,[class$=-total]";
  function coItems(d) {
    var sc = coScope(d); if (!sc) return null;
    var S = sc.s, out = [], radios = {}, infos = [];
    // what is being bought, when the page shows it beside the form (events)
    var md = d.querySelector(".ord-mode"); if (md && vis(md) && !S.contains(md) && S.querySelector("#od-form")) { var ml = Array.prototype.filter.call(md.querySelectorAll("button"), vis).map(function (e) { return { key: bkey(e), text: txt1(e), on: e.getAttribute("aria-checked") === "true" || e.getAttribute("aria-pressed") === "true" || /\bon\b|active|sel/.test(e.className), off: e.disabled }; }); if (ml.length > 1) { out.push({ t: "h", text: md.getAttribute("aria-label") || "How would you like it?" }); out.push({ t: "btns", list: ml }); } }
    var side = d.querySelector(".reg-sum"); if (side && vis(side) && !S.contains(side)) { var st = txt1(side); if (st) out.push({ t: "info", text: st }); }
    S.querySelectorAll("legend,h2,h3,input,select,textarea,button,[role=alert],.od-bad," + CO_INFO + ",canvas,img,a.btn").forEach(function (e) {
      if (!vis(e) && !(e.type === "radio" || e.type === "checkbox")) return;
      if (infos.some(function (x) { return x.contains(e); })) return;
      var tg = e.tagName;
      if (e.matches(CO_INFO)) { if (e.querySelector("input,select,textarea,button,canvas")) return; var t0 = txt1(e); if (t0) { infos.push(e); out.push({ t: "info", text: t0 }); } return; }
      if (tg === "LEGEND" || tg === "H2" || tg === "H3") { var h = tc(e); if (h) out.push({ t: "h", text: h }); return; }
      if (e.matches("[role=alert],.od-bad")) { var er = txt1(e); if (er && !e.hidden) out.push({ t: "err", text: er }); return; }
      if (tg === "CANVAS" || tg === "IMG") { var r = e.getBoundingClientRect(); if (r.width < 70 || !e.closest(".od-qr,[id*=qr],[class*=qr]")) return; var src = ""; try { src = tg === "CANVAS" ? e.toDataURL() : e.src; } catch (x) {} if (src) out.push({ t: "img", src: src }); return; }
      if (tg === "A") { var hr = e.getAttribute("href") || ""; if (/^(upi|intent|tel|mailto|https?):/i.test(hr) || e.href) out.push({ t: "link", href: e.href, text: txt1(e) }); return; }
      if (tg === "BUTTON") {
        if (e === sc.pri || e.type === "submit" || /^[−+←×✕]$/.test(txt1(e)) || /^(close|cart)$/.test(e.dataset.act || "") || !txt1(e)) return;
        var last = out[out.length - 1], it = { key: bkey(e), text: txt1(e), on: e.getAttribute("aria-checked") === "true" || e.getAttribute("aria-pressed") === "true", off: e.disabled };
        if (last && last.t === "btns") last.list.push(it); else out.push({ t: "btns", list: [it] });
        return;
      }
      var k = keyOf(e); if (!k || e.type === "hidden" || e.type === "search" || e.type === "file" || e.name === "website" || /^q\d+$/.test(e.name || "")) return;
      if (e.type === "radio") {
        if (!radios[e.name]) { radios[e.name] = { t: "radio", key: e.name, opts: [] }; out.push(radios[e.name]); }
        var lb = e.closest("label"), sm = lb && lb.querySelector("small"), full = lb ? tc(lb) : e.value, note = sm ? tc(sm) : "";
        radios[e.name].opts.push({ v: e.value, label: note ? full.replace(note, "").trim() : full, note: note, on: e.checked });
        return;
      }
      if (e.type === "checkbox") { var cl = e.closest("label") || (e.id && d.querySelector('label[for="' + e.id + '"]')); out.push({ t: "check", key: k, html: cl ? safeHtml(cl) : esc(labelOf(d, e)), on: e.checked }); return; }
      out.push({ t: "field", key: k, tag: tg, type: e.type, label: labelOf(d, e), req: e.required, val: e.value, ph: e.placeholder || "", im: e.getAttribute("inputmode") || "", ac: e.getAttribute("autocomplete") || "", max: e.maxLength > 0 ? e.maxLength : 0, off: e.disabled || e.readOnly,
        opts: tg === "SELECT" ? Array.prototype.map.call(e.options, function (o) { return { v: o.value, label: o.text }; }) : null });
    });
    var pri = sc.pri && vis(sc.pri) ? { text: txt1(sc.pri), off: sc.pri.disabled } : null;
    var sum = sc.foot ? txt1(sc.foot.querySelector("div")) : "";
    return { items: out, pri: pri, sum: sum };
  }
  function coFind(d, key) { return d.getElementById(key) || d.querySelector('[name="' + key + '"]') || d.querySelector('[data-f="' + key + '"]'); }
  function coSet(key, v) {
    var d = coDoc(); if (!d) return; var e = coFind(d, key); if (!e) return;
    var proto = e.tagName === "SELECT" ? d.defaultView.HTMLSelectElement.prototype : e.tagName === "TEXTAREA" ? d.defaultView.HTMLTextAreaElement.prototype : d.defaultView.HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, "value"); if (desc && desc.set) desc.set.call(e, v); else e.value = v;
    e.dispatchEvent(new d.defaultView.Event("input", { bubbles: true })); e.dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
  }
  function coClick(fn) { var d = coDoc(); if (!d) return; var e = fn(d); if (e) e.click(); setTimeout(coSync, 60); setTimeout(coSync, 400); }
  function coDraw(m) {
    var box = CO.form, act = document.activeElement, fk = act && box.contains(act) && act.getAttribute("data-k"), ss = fk && act.selectionStart, se = fk && act.selectionEnd;
    box.innerHTML = "";
    if (!m) { box.appendChild(el("div", "pc-pay-wait", "<i></i><i></i><i></i>")); return; }
    m.items.forEach(function (it) {
      if (it.t === "h") box.appendChild(el("div", "pc-co-h", esc(it.text)));
      else if (it.t === "info") box.appendChild(el("div", "pc-co-info", esc(it.text)));
      else if (it.t === "err") box.appendChild(el("div", "pc-co-err", esc(it.text))).setAttribute("role", "alert");
      else if (it.t === "img") { var im = el("img", "pc-co-qr"); im.src = it.src; im.alt = "QR code to pay"; box.appendChild(im); }
      else if (it.t === "link") { var a = el("a", "pc-go pc-ghost pc-co-link", esc(it.text)); a.href = it.href; if (/^https?:/.test(it.href)) { a.target = "_blank"; a.rel = "noopener"; } box.appendChild(a); }
      else if (it.t === "btns") { var row = el("div", "pc-row"); it.list.forEach(function (b) { var x = el("button", "pc-chip" + (b.on ? " on" : ""), esc(b.text)); x.type = "button"; x.disabled = b.off; if (b.on) x.setAttribute("aria-pressed", "true"); x.onclick = function () { coClick(function (d) { return Array.prototype.filter.call(d.querySelectorAll("button"), function (y) { return bkey(y) === b.key; })[0]; }); }; row.appendChild(x); }); box.appendChild(row); }
      else if (it.t === "radio") { var g = el("div", "pc-co-opts"); g.setAttribute("role", "radiogroup"); it.opts.forEach(function (o) { var x = el("button", "pc-co-opt" + (o.on ? " on" : ""), "<b>" + esc(o.label) + "</b>" + (o.note ? "<small>" + esc(o.note) + "</small>" : "")); x.type = "button"; x.setAttribute("role", "radio"); x.setAttribute("aria-checked", String(o.on)); x.onclick = function () { coClick(function (d) { return d.querySelector('input[type=radio][name="' + it.key + '"][value="' + String(o.v).replace(/"/g, '\\"') + '"]'); }); }; g.appendChild(x); }); box.appendChild(g); }
      else if (it.t === "check") { var lb = el("label", "pc-co-ck"), cb = el("input"); cb.type = "checkbox"; cb.checked = it.on; cb.onchange = function () { coClick(function (d) { return coFind(d, it.key); }); }; lb.appendChild(cb); lb.appendChild(el("span", "", it.html)); box.appendChild(lb); }
      else if (it.t === "field") {
        var w = el("label", "pc-co-f"), inp = el(it.tag === "SELECT" ? "select" : it.tag === "TEXTAREA" ? "textarea" : "input", "pc-co-in");
        w.appendChild(el("span", "", esc(it.label) + (it.req ? ' <i aria-hidden="true">*</i>' : "")));
        if (it.opts) it.opts.forEach(function (o) { var op = document.createElement("option"); op.value = o.v; op.textContent = o.label; inp.appendChild(op); });
        else { if (it.tag !== "TEXTAREA") inp.type = /^(email|tel|number|text|date|time)$/.test(it.type) ? it.type : "text"; else inp.rows = 2; if (it.ph) inp.placeholder = it.ph; if (it.im) inp.setAttribute("inputmode", it.im); if (it.ac) inp.setAttribute("autocomplete", it.ac); if (it.max) inp.maxLength = it.max; }
        inp.value = it.val; inp.disabled = it.off; inp.required = it.req; inp.setAttribute("data-k", it.key);
        inp.addEventListener(it.opts ? "change" : "input", function () { coSet(it.key, inp.value); });
        if (!it.opts) inp.addEventListener("change", function () { coSet(it.key, inp.value); setTimeout(coSync, 200); });
        w.appendChild(inp); box.appendChild(w);
      }
    });
    if (m.pri) {
      var f = el("div", "pc-co-foot"); if (m.sum) f.appendChild(el("span", "pc-co-sum", esc(m.sum.replace(/\n/g, " · "))));
      var go = el("button", "pc-go pc-co-go", esc(m.pri.text)); go.type = "button"; go.disabled = m.pri.off;
      go.onclick = function () { coClick(function (d) { var sc = coScope(d); return sc && sc.pri; }); };
      f.appendChild(go); box.appendChild(f);
    }
    if (fk) { var back = box.querySelector('[data-k="' + fk + '"]'); if (back) { back.focus({ preventScroll: true }); try { if (ss != null) back.setSelectionRange(ss, se); } catch (e) {} } }
  }
  function coSync() {
    if (!CO || !CO.fr.isConnected) return;
    var d = coDoc(); if (!d) return;
    // Razorpay's own window, while it is open, shows over the page
    var rz = d.querySelector(".razorpay-container, iframe[src*='razorpay']"), live = !!(rz && vis(rz));
    CO.fr.classList.toggle("pc-co-live", live);
    var to = payDone(CO.fr);
    if (to) { var fm = CO.form; CO.stop(); if (to === "stay") { var dn = d.querySelector(".reg-done"); fm.innerHTML = ""; fm.appendChild(el("div", "pc-co-info pc-co-done", esc(txt1(dn)))); put([say("That's done. Your confirmation is above.")]); return; } try { sessionStorage.setItem("pc:open", "0"); } catch (e) {} location.href = to; return; }
    var m = coItems(d), act = document.activeElement, fk = act && CO.form.contains(act) && act.getAttribute("data-k");
    var sig = JSON.stringify(m, function (k, v) { return k === "val" && this.key === fk ? undefined : v; });
    if (sig !== CO.sig) { CO.sig = sig; coDraw(m); }
    // the page put the cursor on a field (a missing name, say): the chat's own field takes it instead of the hidden page
    if (document.activeElement === CO.fr) { var fa = d.activeElement, kk = fa && fa !== d.body ? keyOf(fa) : "", tgt = (kk && CO.form.querySelector('[data-k="' + kk + '"]')) || CO.form.querySelector(".pc-co-err") || CO.form.querySelector(".pc-co-go"); if (tgt) { if (!tgt.matches("input,select,textarea,button")) tgt.tabIndex = -1; tgt.focus({ preventScroll: true }); tgt.scrollIntoView({ block: "center", behavior: "smooth" }); } }
    { if (m && !CO.shown) { CO.shown = true; var bx = CO.form.parentNode; log.scrollTop = bx.offsetTop - log.offsetTop - 8; } }
  }
  function payRender(p) {
    if (CO) CO.stop();
    log.querySelectorAll(".pc-pay").forEach(function (c) { c.classList.add("pc-old"); var f = c.querySelector(".pc-co-form"); if (f) f.remove(); });
    var box = el("div", "pc-pay");
    box.innerHTML = '<div class="pc-pay-h"><b>' + esc(p.label || "Checkout") + '</b><a href="' + esc(p.href) + '" class="pc-pay-o">Open in page<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h4v4M13 3L7 9M11 9.5V13H3V5h3.5"/></svg></a></div>';
    var form = el("div", "pc-co-form"); box.appendChild(form);
    var fr = document.createElement("iframe"); fr.setAttribute("data-pc-pay", ""); fr.className = "pc-co-fr"; fr.title = "Checkout"; fr.setAttribute("aria-hidden", "true"); fr.tabIndex = -1; fr.setAttribute("allow", "payment"); fr.src = p.href;
    document.body.appendChild(fr); log.appendChild(box); root.classList.add("pc-paying");
    CO = { fr: fr, form: form, sig: "", t: 0, obs: null };
    CO.stop = function () { clearInterval(CO.t); if (CO.obs) CO.obs.disconnect(); if (CO.fr.isConnected) CO.fr.remove(); CO = null; };
    coDraw(null);
    fr.addEventListener("load", function () {
      var d = coDoc(); if (!d) return; CO.sig = "";
      try { CO.obs && CO.obs.disconnect(); CO.obs = new MutationObserver(function () { clearTimeout(CO.mt); CO.mt = setTimeout(coSync, 90); }); CO.obs.observe(d.documentElement, { childList: true, subtree: true, attributes: true, characterData: true }); } catch (e) {}
      setTimeout(coSync, 150);
    });
    CO.t = setInterval(coSync, 700);
  }
  function cartView(api, justAdded) {
    var L = api.lines(); if (!L.items.length) return [say("Your " + api.noun + " is empty. Tell me what you'd like, for example “add 2 " + ((api.items()[0] || {}).name || "of these") + "”.")];
    var card = { card: { title: api.kind === "events" ? "Your registration" : "Your " + api.noun, lines: L.items.slice(0, 8).map(function (l) { return l.qty + " × " + l.name + (l.opt ? " (" + l.opt + ")" : "") + ": " + api.money(l.amount); }).concat(L.items.length > 8 ? ["and " + (L.items.length - 8) + " more"] : [], ["Total: " + api.money(L.total) + (api.kind === "events" ? "" : " (charges and offers are worked out at checkout)")]) } };
    var chips = [[api.kind === "events" ? "Continue" : "Checkout", function () { return checkout(api); }]];
    if (api.kind !== "events") chips.push(["Add something else", function () { BUY = null; return [say("Sure. What else would you like?")]; }]);
    return [card, { chips: chips }];
  }
  /** Who is signed in to the site's customer account on this device (assets/acct.js keeps it), with their saved details. */
  function acctMe() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i); if (!/^acct:[^:]+$/.test(k || "")) continue;
        var me = JSON.parse(localStorage.getItem(k) || "null"); if (!me || !me.key || !(+String(me.pass || "").split(".")[0] > Date.now())) continue;
        var pr = JSON.parse(localStorage.getItem(k + ":p") || "null") || {};
        return { email: me.kind === "email" ? me.key : pr.email || "", name: pr.name || "", phone: me.kind === "phone" ? me.typed || "+" + me.key : pr.phone || "", addresses: (Array.isArray(pr.addresses) ? pr.addresses : []).filter(function (a) { return a && String(a.line1 || "").trim(); }) };
      }
    } catch (e) {}
    return null;
  }
  function addrText(a) { return [a.line1, a.line2, a.city, a.pin].filter(function (x) { return x && String(x).trim(); }).join(", "); }
  function payStep(api, o) {
    var L = api.lines(), url = api.go(o);
    BUY = null;
    return [say(api.kind === "events" ? "All set. Complete your details and payment right here; your selection and email are filled in." : "You're all set. Choose how to pay and place the order right here; your details are filled in. Once it's placed, the page shows your order confirmation."),
      payFrame(api, url, api.kind === "events" ? "Register" : "Checkout")];
  }
  function checkout(api) {
    if (!api.lines().items.length) return cartView(api);
    var me = acctMe();
    if (me) {
      var base = { email: me.email, name: me.name, phone: me.phone };
      if (api.delivers && me.addresses.length) {
        BUY = { at: "addr", base: base };
        return [say("Signed in" + (me.name ? " as " + me.name : "") + ". Where should we deliver?"), { chips: me.addresses.slice(0, 5).map(function (a, i) { return [(a.label ? a.label + ": " : "") + cut(addrText(a), 46), function () { return payStep(api, Object.assign({ addr: a, addrAt: i, addrText: addrText(a) }, base)); }]; }).concat([["Another address", function () { return payStep(api, base); }]]) }];
      }
      return payStep(api, base);
    }
    BUY = { at: "email" };
    return [say("What's your email address? Your " + (api.kind === "events" ? "registration" : "order") + " confirmation goes there."), { chips: [["Skip", function () { BUY = null; return [say(api.kind === "events" ? "No problem. Complete your registration here:" : "No problem. You can sign in or check out as a guest here:"), payFrame(api, api.go({}), api.kind === "events" ? "Register" : "Checkout")]; }]] }];
  }
  /** A message while buying: an answer to the current question, or null to answer it as a normal question. */
  function buyReply(api, t) {
    var b = BUY; if (!b) return null;
    if (b.at === "email") {
      var m = t.match(/[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}/i);
      if (m) { BUY = null; var em = m[0].slice(0, 200); return [say("Thanks! " + (api.kind === "events" ? "Complete your registration right here; your email is filled in." : "Your details are ready. Sign in with this email or continue as a guest, then pay, right here.")), payFrame(api, api.go({ email: em }), api.kind === "events" ? "Register" : "Checkout")]; }
      if (/\b(skip|no|later|nahi|nahin)\b/i.test(t)) { BUY = null; return [payFrame(api, api.go({}), api.kind === "events" ? "Register" : "Checkout")]; }
      return [say("That doesn't look like an email address. Please type it like name@example.com, or tap Skip.")];
    }
    if (b.at === "step" && b.it) {
      var st = b.it.steps[b.step]; if (st) { var lw = t.toLowerCase(), o = st.opts.filter(function (x) { return lw.indexOf(x.label.toLowerCase()) >= 0 || x.label.toLowerCase().indexOf(lw) === 0; })[0]; if (o) { b.picks.push(o.label); b.step++; return buyNext(api); } }
    }
    if (b.at === "addons" && b.it) {
      var g = b.it.addons[b.g]; if (g) {
        if (/^(no|none|nothing|that'?s all|done|no thanks|skip|nahi|bas)\b/i.test(t)) { if (!g.need || b.adds.length) { b.g++; return buyNext(api); } }
        var lw2 = t.toLowerCase(), hit = g.opts.filter(function (x) { return lw2.indexOf(x.label.toLowerCase()) >= 0; }); if (hit.length) { hit.forEach(function (x) { if (b.adds.indexOf(x.label) < 0) b.adds.push(x.label); }); return buyNext(api); }
      }
    }
    BUY = null; return null;
  }
  /** "order vada pav", "add 2 of these", "book 3 passes", "checkout": the buying journey, when the site sells online. */
  function buyAnswer(t) {
    var api = cartApi(); if (!api) return null;
    if (BUY) { var br = buyReply(api, t); if (br) return br; }
    if (/^(check ?out|my (cart|order|bag)|view (cart|order)|cart|basket|proceed|place (the |my )?order|pay( now)?)\b/i.test(t.trim()) && api.lines().items.length) return cartView(api);
    if (/\bwhat (can|could) (i|we) (buy|order|book|get|purchase)\b|\b(for sale|sell online|available to (buy|order|book))\b|kya (order|kharid) kar sakte/i.test(t)) {
      var all = api.items(); return [say(api.kind === "events" ? "You can book these here:" : "You can " + (api.kind === "restaurant" ? "order" : "buy") + " these right here in the chat. Tap one to add it:"), { chips: all.slice(0, 10).map(function (it) { return [it.name + " · " + (it.steps.length ? "from " : "") + api.money(it.price), function () { return buyStart(api, it, 1); }]; }) }].concat(all.length > 10 ? [say("And " + (all.length - 10) + " more: just type the name, e.g. \u201Cadd " + all[10].name + "\u201D.")] : []);
    }
    if (!BUYW.test(t)) return null;
    var M = cartMatch(api, t), qty = qtyOf(t);
    // "order it / add this": what was just shown
    if (!M.length && PRONOUN.test(t) && LAST.length) M = api.items().filter(function (it) { return LAST.some(function (d) { return d.title.toLowerCase() === it.name.toLowerCase(); }); });
    if (!M.length) return null;
    if (M.length > 1) return [say("Which one would you like?"), { chips: M.slice(0, 6).map(function (it) { return [it.name + " · " + (it.steps.length ? "from " : "") + api.money(it.price), function () { return buyStart(api, it, qty); }]; }) }];
    return buyStart(api, M[0], qty);
  }
  /* ---------------- when the answer isn't on the website: what a person at the counter would do ----------------
     Say plainly what wasn't found (in the visitor's own words), show the nearest thing the site does have, offer the
     team's public contact, and after a second miss, suggest questions this website can answer. Never guess. */
  var MISS = 0;
  var OFFTOPIC = /\b(weather|joke|jokes|news|cricket score|match score|who is the (pm|president|prime minister|cm)|capital of|meaning of|write (me )?(a|an) (poem|essay|story|code|song)|translate|calculate|solve|horoscope|stock market|bitcoin)\b/i;
  var PLAY = /\b(sing|song|songs|dance|play (a )?(game|song|music)|tell (me )?(a )?(joke|story)|riddle|poem|rap|gaana|gana|gaao|gao|naacho|nacho|kahani|chutkula|joke)\b|गाना|गाओ|गीत|नाचो|कहानी|चुटकुला/i;
  function near0q(r0) { return (r0 || []).some(function (z) { return z.s >= 1.2 && !thin(z.d); }); }
  function topicOf(t) {
    var ws = String(t || "").replace(/[“”"’'?.!,:;()]/g, " ").split(/\s+/).filter(function (w) {
      var l = w.toLowerCase(); if (!l || l.length < 3 && !/[^\x00-\x7f]/.test(l)) return false;
      return !STOP[l] && !GRAM[l] && STOPQ.indexOf(l) < 0 && !lexOf(l) && !SYN[l] && !/^(price|prices|cost|available|availability|have|got|sell|sells|serve|serves|offer|offers|any|there|kitna|kitne|kitni|milega|milegi|do|does|you|your|yours)$/.test(l);
    });
    return ws.slice(0, 3).join(" ").slice(0, 32);
  }
  function examples() {
    var ex = [], pr = IX.docs.filter(function (d) { return d.facts && d.facts.price && d.kind; })[0];
    if (pr) ex.push("Price of " + pr.title);
    if (IX.docs.some(function (d) { return d.facts && d.facts.hours; })) ex.push("Are you open on Sunday?");
    // something this website really lists (a project, a service, a session…), never a page or section name
    var PREF = /^(projects?|work|services?|skills?|offerings?|schedule|sessions?|speakers?|products?|food|menu|specials|packages|pricing|plans)$/i;
    var cands = IX.docs.filter(function (d) { return d.kind && !(d.facts && d.facts.price) && d.title && d.title.length >= 3 && d.title.toLowerCase() !== nice(d.sec).toLowerCase() && !/^(hero|home|about|contact|cta|footer|brand)$/i.test(d.sec); });
    var it = cands.filter(function (d) { return PREF.test(d.sec); })[0] || cands[0]; if (it && ex.length < 2) ex.push("Tell me about " + it.title);
    var pc = publicContact(); if (pc.phone.length || pc.email.length || pc.wa.length || pc.address.length) ex.push("How can I contact you?");
    return ex.slice(0, 3).map(function (q) { return [q, function () { return answer(q); }]; });
  }
  function notFound(t, r0) {
    MISS++;
    var x = topicOf(t), yes = YESNO.test(t) && t.split(/\s+/).length <= 9, out = [];
    if (OFFTOPIC.test(t) || PLAY.test(t) && !near0q(r0)) return [say(T("off")), { chips: examples().concat(talkChip()) }];
    out.push(say(yes ? T("no") : x ? T("nf", { x: x }) : T("nf0")));
    // the nearest thing the website does have, if anything is reasonably close
    var near0 = (r0 || []).filter(function (z) { return z.s >= 0.35 && !thin(z.d); })[0];
    if (near0) { out.push(say(T("close")), cardOf(near0.d, near0.d.title)); LAST = [near0.d]; }
    var exs = examples();
    if (!near0 && MISS < 2 && !yes && exs.length) out.push(say(T("more")));
    // the team, as the website itself shows them
    if (MISS >= 2 || yes) {
      var c = contactAnswer("contact").filter(function (z) { return z && !z.say && !z.chips; });
      if (c.length) out.push(say(T("team"))); out = out.concat(c);
    } else if (!(!near0 && MISS < 2 && !yes && exs.length)) { var cp = contactPlace(); if (cp) out.push(btn("Open Contact", cp)); }
    var askMore = !near0 && MISS < 2 && !yes && exs.length > 0;
    out.push({ chips: (MISS >= 2 || askMore ? exs : []).concat(talkChip()).concat(MISS >= 2 || askMore ? [] : flows()) });
    if (MISS >= 2) out.splice(out.length - 1, 0, say(T("eg")));
    return out;
  }
  /* ---------------- answers worked out from the content: how many, the cheapest, the costliest ---------------- */
  var COUNTQ = /\b(how many|number of|count of|total)\b|\b(cuántos|cuántas|cuantos|cuantas|combien de|combien d'|wie viele)\b/i;
  var COUNT_IN = /\b(kitne|kitni|kiti|ketla|ketli|kinne|koto)\b|कितने|कितनी|किती|કેટલા|ਕਿੰਨੇ|কতগুলো|எத்தனை|ఎన్ని|ಎಷ್ಟು|എത്ര/i;
  var PRICEY = /\b(ka|ki|ke|nu|ni|no|che|la|dam|daam|price|cost|rupees?|rs|keemat|kimat)\b|का|की|के|ला|દામ|કિંમત|दाम|कीमत|किंमत/i;
  var LOWQ = /\b(cheapest|lowest( price)?|least expensive|most affordable|sabse sasta|sabse sasti|sasta|sasti|swasta|sauthi sastu|barato|más barato|moins cher|günstigste|billigste)\b|सबसे सस्ता|सबसे सस्ती|सर्वात स्वस्त|સૌથી સસ્તું|সবচেয়ে সস্তা/i;
  var HIGHQ = /\b(most expensive|costliest|highest price|priciest|sabse mehenga|sabse mehngi|mehenga|mehnga|mehngi|sarvat mahag|sauthi monghu|más caro|plus cher|teuerste)\b|सबसे महंगा|सबसे महँगा|सबसे महंगी|सर्वात महाग|સૌથી મોંઘું|সবচেয়ে দামি/i;
  function priceNum(d) { var v = d.facts && d.facts.price; if (v == null || /%|off\b/i.test(String(v))) return NaN; var m = String(v).replace(/,/g, "").match(/\d+(\.\d+)?/); return m ? +m[0] : NaN; }
  function uniq(L) { var seen = {}; return L.filter(function (d) { var k = d.title.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }); }
  function calcAnswer(t, r) {
    var low = LOWQ.test(t), high = HIGHQ.test(t);
    if (low || high) {
      var gen = /^(cheapest|lowest|price|cost|most|expensive|costliest|highest|item|items|thing|things|one|sabse|sasta|sasti|mehenga|mehngi|cheap|product|products|dish|dishes|menu|food)$/;
      var focus = expand(words(t), IX).filter(function (w) { return IX.df[w] && !gen.test(w) && STOPQ.indexOf(w) < 0; });
      var pool = focus.length ? uniq(r.filter(function (z) { return z.d.kind && !isNaN(priceNum(z.d)); }).map(function (z) { return z.d; })) : [];
      if (pool.length < 2) pool = uniq(IX.docs.filter(function (d) { return d.kind && !isNaN(priceNum(d)); }));
      if (pool.length < 2) return null;
      pool.sort(function (a, b) { return priceNum(a) - priceNum(b); });
      var d = high ? pool[pool.length - 1] : pool[0]; LAST = [d];
      return [say(T(high ? "high" : "low", { x: d.title })), cardOf(d, d.title)];
    }
    if (COUNTQ.test(t) || COUNT_IN.test(t) && !PRICEY.test(t.replace(COUNT_IN, " ")) && !/\b(baje|bje|vaage|vage|vajta|vajata|time|samay|saal|years?|din|days?)\b|बजे|वाजता|વાગ્યે/i.test(t)) {
      if (!r.length) return null;
      var allQ = /\b(dish|dishes|items?|products?|menu|food|things)\b|डिश|आइटम|प्रोडक्ट/i.test(t) && expand(words(t), IX).filter(function (w) { return IX.df[w] && !/^(dish|item|product|menu|food|thing|many|number|count|total|price|cost)$/.test(w) && STOPQ.indexOf(w) < 0; }).length === 0;
      if (allQ) { var every = uniq(IX.docs.filter(function (d) { return d.kind && !isNaN(priceNum(d)); })); if (every.length > 1) { var el0 = every.slice(0, 12).map(function (d) { return d.title + " · " + d.facts.price; }); if (every.length > 12) el0.push("+ " + (every.length - 12)); return [say(T("count", { n: every.length })), { card: { title: nice(every[0].sec), lines: el0, place: placeOf(every[0]), go: "Take me there" } }]; } }
      var top = r[0], items = uniq(r.filter(function (z) { return z.d.kind && z.d.sec === top.d.sec && z.s >= top.s * 0.5; }).map(function (z) { return z.d; }));
      if (items.length < 2) items = uniq(IX.docs.filter(function (d) { return d.kind && d.sec === top.d.sec; }));
      if (!items.length) return null;
      var lines = items.slice(0, 12).map(function (d) { return d.title + (d.facts && d.facts.price ? " · " + d.facts.price : ""); });
      if (items.length > 12) lines.push("+ " + (items.length - 12));
      return [say(T("count", { n: items.length })), { card: { title: nice(top.d.sec), lines: lines, place: placeOf(top.d), go: "Take me there" } }];
    }
    return null;
  }
  function answer(text, noFlow) {
    var t = String(text || "").trim(); if (!t) return [];
    if (!noFlow && !SECURE.test(t)) { var buy = buyAnswer(t); if (buy) return buy; }
    if (SECURE.test(t)) return [say(T("sec")), { chips: flows() }];
    if ((GREET.test(t) || anyIn(t, LEX_HELLO)) && t.split(/\s+/).length <= 3) return [say(greeting()), { chips: flows().concat(talkChip()) }];
    if ((THANKS.test(t) || anyIn(t, LEX_THANKS)) && t.split(/\s+/).length <= 4) return [say(T("ty"))];
    // orders are personal: the chat never looks one up
    if (/\b(track|tracking|where('?s| is)|status)\b[^.?!]*\border\b|\border (status|tracking)\b/i.test(t)) { var cpo = contactPlace(); return [say(T("status")), cpo && btn("Open Contact", cpo)]; }
    var toks = String(t).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    // "mobile apps", "phone cases": a thing asked about, not the phone number
    var tC = t.replace(/\b(mobile|phone|e-?mail|whats\s?app)\s+(apps?|applications?|development|developer|design|marketing|friendly|responsive|cases?|covers?|stands?|campaigns?|templates?|newsletters?)\b/gi, " ");
    var askContact = CONTACT.test(tC) || String(tC).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).some(function (w) { return CSET[w] || Object.keys(CSET).some(function (k) { return k.length >= 3 && !/^[a-z]+$/.test(k) && w.indexOf(k) === 0; }); });
    // "where is the venue / the event": the venue, not the contact details
    if (askContact && !(/\b(venue|event|hall|stage)\b/i.test(t) && K === "events")) return contactAnswer(t);
    // a guided button's words typed in: that button
    var fl = !noFlow && flows().filter(function (f) { return f[0].toLowerCase() === t.toLowerCase(); })[0]; if (fl) return fl[1]() || [];
    var q = t; if (ask === "veg") q += " vegetarian veg";
    if (/\b(how much|cost|costs|charges?|fees?|rates?|budget)\b/i.test(t)) q += " price pricing";
    if (/\b(when|what day|which day|dates?)\b/i.test(t)) q += " date day schedule";
    var max = /(under|below|less than|upto|up to|within|max|menos de|moins de|unter|bajo)\s*(?:rs\.?|₹|inr)?\s*([\d,]+)/i.exec(t) || /([\d,]+)\s*(?:rs\.?|₹|rupees?|रुपये|रुपए)?\s*(से कम|के अंदर|के अन्दर|तक|पर्यंत|पेक्षा कमी|ની અંદર|க்குள்|లోపు|ಒಳಗೆ|ഉള്ളിൽ|سے کم)/i.exec(t);
    var cap = max ? +(/^\d/.test(max[1]) ? max[1] : max[2]).replace(/,/g, "") : 0;
    var r = search(IX, q), r0 = r;
    r = r.filter(function (x) { return !thin(x.d); });
    // a short ask that is really "order", "book a table", "tickets"…: the full guided answer, unless a real question in the FAQ fits it better
    // the answer to Picachat's own question ("Which one do you mean?"): a name from the choices, or first / second…
    if (!noFlow && PENDING.length) { var pick0 = pickPending(t); PENDING = []; if (pick0) { var l0 = leadOf(pick0); return (l0 ? [say(l0)] : []).concat([cardOf(pick0, pick0.title)]); } }
    if (OFFTOPIC.test(t)) return [say(T("off")), { chips: examples().concat(talkChip()) }];
    // the cheapest / costliest / how many of everything, unless it points back at what was just shown ("which of these…")
    if (!noFlow && !PRONOUN.test(t) && (LOWQ.test(t) || HIGHQ.test(t) || COUNTQ.test(t))) { var calc0 = calcAnswer(t, r); if (calc0) { MISS = 0; return calc0; } }
    // a follow-up about what was just shown ("what is it", "its price", "is it veg", "iska daam")
    if (!noFlow && LAST.length && t.split(/\s+/).length <= 8) {
      var tq = t.replace(/\b(colou?rs?|sizes?|options?|variants?|extras?|add-?ons?|flavou?rs?|prices?|pricing|cost|costs|spicy|spice|hot|mild|veg|vegetarian|non[- ]?veg|vegan|egg|available|availability|stock)\b/gi, " ");
      var qf = expand(words(t), IX), named0 = expand(words(tq), IX).filter(function (w) { return IX.df[w] && FOLLOW_SKIP.indexOf(w) < 0 && STOPQ.indexOf(w) < 0; });
      // only when it points back ("it", "iska", "these"), or is a short ask about a detail with nothing else named ("price?", "is it veg")
      if (PRONOUN.test(t) || (!named0.length && t.split(/\s+/).length <= 4 && !/\b(dishes|items|products|options|all|list|which|any|show|menu|veg options|chahiye|chaiye|want|need|dikhao|kuch|pahije|joie|joiye|suggest|recommend)\b|चाहिए|दिखाओ|हवे|पाहिजे/i.test(t))) { var fu = followUp(t, qf); if (fu) return fu; }
    }
    // how many / cheapest / costliest: worked out from the matching items themselves
    var calc = !noFlow && calcAnswer(t, r); if (calc) { MISS = 0; return calc; }
    var itn = !noFlow && intentOf(t);
    if (!noFlow && !itn) { var na = unavailable(t); if (na) return na; }
    if (itn) {
      // other words the website knows ("party", "catering", "price"): a real question, answered from the content
      var rest = expand(words(t.replace(INTENTS[K].filter(function (x) { return x[0] === itn.id; })[0][1], " ")).filter(function (w) { return INFO.indexOf(w) < 0 && STOPQ.indexOf(w) < 0; }), IX).filter(function (w) { return IX.df[w] && STOPQ.indexOf(w) < 0 && INFO.indexOf(w) < 0; });
      if (!rest.length || !r.length) return itn.run() || [];
    }
    if (cap) r = r.filter(function (x) { var m = /price \D*([\d,]+)/.exec(x.d.text); return !m || +m[1].replace(/,/g, "") <= cap; });
    if (ask === "product") r = r.filter(function (x) { return x.d.sec === "products"; }).concat(r.filter(function (x) { return x.d.sec !== "products"; }));
    if (!r.length || r[0].s < 0.8) return notFound(t, r0);
    MISS = 0;
    // asked for several (a budget, "veg dishes", "products in blue"): the matching items, those with a price first
    if (cap || /\b(dishes|items|products|options|things|veg|vegetarian|vegan|which|list|all)\b/i.test(t) || words(t).indexOf("vegetarian") >= 0) {
      var priced = r.filter(function (x) { return /price /.test(x.d.text) && x.d.kind; });
      // only general words with a budget ("products under 1000"): every priced item within it
      if (!priced.length && cap) priced = IX.docs.filter(function (d) { var m = /price \D*([\d,]+)/.exec(d.text); return m && d.kind && +m[1].replace(/,/g, "") <= cap; }).map(function (d) { return { d: d, s: 1 }; });
      if (/\b(spicy|spice|hot|teekha|tikha)\b|तीखा/i.test(t)) priced = priced.filter(function (x) { return x.d.facts && /medium|hot/i.test(x.d.facts.spice || ""); });
      if (/\b(veg|vegetarian)\b/i.test(t) && !/non[\s-]?veg/i.test(t)) priced = priced.filter(function (x) { return /\bveg(etarian)?\b/.test(x.d.text) && !/non-?veg/.test(x.d.text); });
      var seenT = {}; priced = priced.filter(function (x) { var k = x.d.title.toLowerCase(); if (seenT[k]) return false; seenT[k] = 1; return true; });
      if (priced.length > 1) return [say(priced.length > 4 ? T("many") : T("match"))].concat(priced.slice(0, 4).map(function (x) { return cardOf(x.d, t); }));
    }
    var qw0 = expand(words(t), IX), DAYN = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    // opening hours: the whole week in one answer, the day asked about first
    var hrs = IX.docs.filter(function (d) { return d.facts && d.facts.hours && d.facts.day; });
    if (hrs.length && (qw0.indexOf("hour") >= 0 || r[0].d.facts && r[0].d.facts.hours)) {
      var day = DAYN.filter(function (x) { return qw0.indexOf(stem(x)) >= 0 || qw0.indexOf(x) >= 0; })[0];
      if (/\b(today|aaj)\b|आज|இன்று|ఈరోజు|ಇಂದು|ഇന്ന്|আজ|આજે|hoy|aujourd|heute/i.test(t)) day = DAYN[new Date().getDay()];
      if (/\b(tomorrow|kal|udya|kale|kaal|mañana|demain|morgen)\b|कल|उद्या|આવતીકાલે|ਕੱਲ੍ਹ|আগামীকাল|நாளை|రేపు|ನಾಳೆ|നാളെ/i.test(t)) day = DAYN[(new Date().getDay() + 1) % 7];
      var hit = day && hrs.filter(function (d) { return d.facts.day.toLowerCase().indexOf(day) === 0; })[0];
      var ln = hrs.map(function (d) { return d.facts.day + ": " + d.facts.hours; });
      return [say(hit ? (hit.facts.hours === "Closed" ? T("shut", { d: hit.facts.day }) : T("openOn", { d: hit.facts.day, h: hit.facts.hours })) : T("hrs")), { card: { title: "Opening hours", lines: ln, place: placeOf(hrs[0]), go: "Take me there" } }];
    }
    // a section asked for by its name alone ("skills", "experience", "projects", "services"): its items
    var SECS = { skill: "skills", work: "work", experience: "work", project: "projects", service: "services", schedule: "schedule", speaker: "speakers", process: "process", offer: "offers", special: "specials" };
    var generic = qw0.filter(function (w) { return !SECS[w] && ["about", "list", "all", "show", "your", "tell"].indexOf(w) < 0; });
    var secAsk = qw0.map(function (w) { return SECS[w]; }).filter(function (sid) { return sid && IX.docs.some(function (d) { return d.sec === sid && d.kind; }); })[0];
    if (secAsk && !generic.some(function (w) { return IX.df[w] && !SECS[w]; })) { var Ls = list(secAsk, LANG === "en" ? "Here's " + (secAsk === "work" ? "the work experience" : "what's listed under " + nice(secAsk)) + ":" : T("under", { x: nice(secAsk) })); if (Ls) return Ls; }
    // only "how much?" with nothing named: which one
    var named = qw0.filter(function (w) { return IX.df[w] && ["price", "cost", "pricing", "food", "menu", "product", "item", "service", "ticket"].indexOf(w) < 0; });
    if (!named.length && qw0.indexOf("price") >= 0) {
      var pr = IX.docs.filter(function (d) { return d.facts && d.facts.price; }), seenP = {};
      pr = pr.filter(function (d) { var k = d.title.toLowerCase(); if (seenP[k]) return false; seenP[k] = 1; return true; });
      if (pr.length) return [say(T("whichP")), { chips: pr.slice(0, 6).map(function (d) { return [d.title, function () { var l = leadOf(d); return (l ? [say(l)] : []).concat([cardOf(d, d.title)]); }]; }) }];
    }
    // several items fit equally well: ask which one
    var amb = !noFlow && ambiguous(r, t);
    if (amb) { PENDING = amb; return [say(T("which")), { chips: amb.map(function (d) { return [d.title, function () { PENDING = []; var l = leadOf(d); return (l ? [say(l)] : []).concat([cardOf(d, d.title)]); }]; }).concat([["All of them", function () { PENDING = []; return amb.map(function (d) { return cardOf(d, d.title); }); }]]) }]; }
    // only part of the question matched, and weakly: check before answering
    var qAll = expand(words(t), IX), qKnown = qAll.filter(function (w) { return IX.df[w] && STOPQ.indexOf(w) < 0; }), qNamed = t.toLowerCase().replace(/[’']/g, "").split(/[^\p{L}\p{N}]+/u).filter(function (w) { if (!/^[a-z]{4,}$/.test(w) || STOP[w] || GRAM[w] || lexOf(w) || STOPQ.indexOf(w) >= 0 || INFO.indexOf(stem(w)) >= 0) return false; var e = expand([stem(w)], IX)[0]; return !IX.df[e] && !IX.df[w]; });
    var priced0 = !!(r[0].d.facts && r[0].d.facts.price);
    if (!noFlow && qNamed.length && priced0 && r[0].hit < qKnown.length + qNamed.length) {
      var cands = []; r.slice(0, 8).forEach(function (x) { if (cands.length < 3 && x.d.facts && x.d.facts.price && cands.every(function (d) { return d.title.toLowerCase() !== x.d.title.toLowerCase(); }) && !thin(x.d)) cands.push(x.d); });
      // a colour or size the item doesn't come in: say what it does come in
      var COL = /^(red|blue|green|black|white|grey|gray|yellow|pink|purple|orange|brown|beige|navy|maroon|gold|silver|small|medium|large|xl|xxl|xs|lal|neela|hara|kala|safed|पीला|लाल|नीला|हरा|काला|सफेद)$/i;
      var colW = qNamed.filter(function (w) { return COL.test(w); });
      if (colW.length && cands[0] && cands[0].facts.opts && qNamed.length === colW.length) { LAST = [cands[0]]; return [say("I couldn't find " + cands[0].title + " in " + colW.join(" ") + ". " + polish(cands[0].title + " comes in " + cands[0].facts.opts.replace(/^[^:]+:\s*/, ""))), cardOf(cands[0], cands[0].title)]; }
      PENDING = cands;
      return [say(T("dym", { x: qNamed.slice(0, 2).join(" ") })), { chips: cands.map(function (d) { return [d.title, function () { PENDING = []; var l = leadOf(d); return (l ? [say(l)] : []).concat([cardOf(d, d.title)]); }]; }).concat([["None of these", function () { PENDING = []; return [say("Could you say it another way? For example, name the dish, product or topic.")].concat([{ chips: flows().concat(talkChip()) }]); }]]) }];
    }
    var top = r[0].d, lead = leadOf(top), out = [];
    // typed with a slip ("panner"): say what was searched
    var fixed = words(t).map(function (w, i) { var e = expand([w], IX)[0]; return e !== w && !IX.df[w] && /^[a-z]+$/.test(w) && e.indexOf(w) !== 0 && w.indexOf(e) !== 0 ? e : ""; }).filter(Boolean);
    if (fixed.length && !lead) out.push(say(T("fix", { x: fixed.join(" ") })));
    // "do you have…? / is there…?": answer yes first
    if (YESNO.test(t) && top.facts && top.facts.price && !qNamed.length && r[0].s >= 2) lead = T("yes") + " " + (lead || (LANG === "en" ? "We have " + top.title + "." : top.title));
    // words the website doesn't use: say this is the nearest thing, not a sure answer
    else if (qNamed.length && !lead && r[0].s < 4) out.push(say(T("close")));
    // something the site sells online: a button to add it right here
    var capi = cartApi(), cit = capi && top.facts && top.facts.price ? capi.items().filter(function (it) { return it.name.toLowerCase() === top.title.toLowerCase(); })[0] : null;
    var buyChip = cit ? [[(capi.kind === "events" ? "Book " : capi.kind === "restaurant" ? "Order " : "Add ") + "this", function () { return buyStart(capi, cit, 1); }]] : null;
    if (lead) out.push(say(fixed.length && lead.indexOf(T("yes")) !== 0 ? T("fix", { x: fixed.join(" ") }) + " " + lead : lead));
    out.push(cardOf(top, t)); if (buyChip) out.push({ chips: buyChip });
    // a product asked about with delivery or returns: the shop's own policy beside it
    var qw = words(t);
    if (top.facts && (qw.indexOf("shipping") >= 0 || qw.indexOf("refund") >= 0)) { var pol = search(IX, qw.indexOf("shipping") >= 0 ? "shipping delivery" : "refunds return").filter(function (x) { return !x.d.facts; })[0]; if (pol) out.push(cardOf(pol.d, t)); }
    var seenM = {}; seenM[top.title.toLowerCase()] = 1;
    var more = r.slice(1, 6).filter(function (x) { var k = x.d.title.toLowerCase(); if (seenM[k] || x.s <= r[0].s * 0.45) return false; seenM[k] = 1; return true; }).slice(0, 3);
    if (more.length) out.push(say(T("rel")), { chips: more.map(function (x) { var d = x.d; return [d.title, function () { var fi = intentOf(d.title); if (fi) return fi.run() || []; var l = leadOf(d); return (l ? [say(l)] : []).concat([cardOf(d, t)]); }]; }) });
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
    var out = [say("You're writing to the team now. They'll reply here; come back to this page to see it. Please don't share personal details: e-mail addresses and phone numbers are hidden."), { chips: [["Back to answers", function () { LIVE.on = false; input.placeholder = "Ask anything about this website…"; input.setAttribute("aria-label", "Your question"); root.querySelector(".pc-head small").textContent = root.getAttribute("data-sub") || ""; return [say(greeting())]; }]] }];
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
  /* ---------------- the mascot ---------------- */
  var SKINS = { light: ["#FFFFFF", "#E8EBF2", "#15171D", "#BDF8E3"], dark: ["#1E222B", "#2B303B", "#0C0E12", "#9FF5D9"], warm: ["#FBEEDC", "#EBD9BF", "#2A211B", "#FFD99A"] };
  function mascotOn() { return P.mascot !== false; }
  function skinOf(onAccent) {
    var k = P.skin && SKINS[P.skin] ? P.skin : "";
    if (!k) k = onAccent ? "light" : (root && root.getAttribute("data-dark") === "1" ? "dark" : "light");
    return SKINS[k];
  }
  var MID = 0;
  function mascot(cls, onAccent) {
    var sk = skinOf(onAccent), id = "pcm" + (++MID);
    return '<svg class="pc-mas ' + (cls || "") + '" viewBox="-4 -2 74 68" aria-hidden="true" data-mood="idle" style="--m-body:' + sk[0] + ';--m-ear:' + sk[1] + ';--m-screen:' + sk[2] + ';--m-eye:' + sk[3] + ';--m-line:' + (onAccent ? "rgba(255,255,255,.95)" : "var(--pc-acc)") + '">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>' +
      '<radialGradient id="' + id + 's" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="var(--m-eye)" stop-opacity=".22"/><stop offset="1" stop-color="var(--m-eye)" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<g class="m-all"><line class="m-ant" x1="32" y1="6" x2="32" y2="13"/><circle class="m-ball" cx="32" cy="5" r="3.4"/><circle cx="31" cy="4" r="1.1" fill="#fff" opacity=".7"/>' +
      '<rect class="m-ear" x="5" y="24" width="6" height="14" rx="3"/><rect class="m-ear" x="53" y="24" width="6" height="14" rx="3"/>' +
      '<path class="m-hand" d="M58.6 22.5c-2.6 0-4.1-2-4.1-4.6v-5.2c0-1.3 1-2.3 2.2-2.3s2.2 1 2.2 2.3v1.2l.4-3c.2-1.2 1.3-2 2.5-1.8 1.2.2 2 1.3 1.8 2.5l-.9 6.4c-.4 2.6-1.8 4.5-4.1 4.5z"/>' +
      '<path class="m-body" d="' + BODY + '"/><path d="' + BODY + '" fill="url(#' + id + 'g)" stroke="none"/>' +
      '<rect class="m-scr" x="15.5" y="19" width="33" height="23" rx="7.5"/><rect x="15.5" y="19" width="33" height="23" rx="7.5" fill="url(#' + id + 's)"/>' +
      '<g class="m-look"><g class="m-eyes"><rect class="m-eye" x="22.5" y="25" width="5.5" height="10" rx="2.75"/><rect class="m-eye" x="36" y="25" width="5.5" height="10" rx="2.75"/></g>' +
      '<path class="m-hap m-face" d="M22 31.5q3-4.5 6 0M36 31.5q3-4.5 6 0M28.5 36q3.5 2.8 7 0"/>' +
      '<path class="m-love m-face" d="M25.2 34.5l-3.6-3.4a2.1 2.1 0 1 1 3.6-2.2 2.1 2.1 0 1 1 3.6 2.2zM38.8 34.5l-3.6-3.4a2.1 2.1 0 1 1 3.6-2.2 2.1 2.1 0 1 1 3.6 2.2z"/>' +
      '<g class="m-conf m-face"><rect x="22.5" y="27" width="5.5" height="7" rx="2.75"/><path d="M36 30.5h5.5" /><path d="M29.5 37.5q2.5-1.6 5 0"/></g>' +
      '<g class="m-sad m-face"><rect x="22.5" y="28" width="5.5" height="7" rx="2.75"/><rect x="36" y="28" width="5.5" height="7" rx="2.75"/><path d="M29 38.5q3-2.4 6 0"/></g>' +
      '<g class="m-wow m-face"><circle cx="25.2" cy="29.5" r="3.4"/><circle cx="38.8" cy="29.5" r="3.4"/><ellipse cx="32" cy="37.3" rx="2" ry="2.3"/></g>' +
      '<rect class="m-mouth" x="29" y="36" width="6" height="1.6" rx=".8"/>' +
      '<g class="m-sleep m-face"><path d="M22.5 31.5q2.75 2 5.5 0M36 31.5q2.75 2 5.5 0"/><path d="M30 37.5h4"/></g>' +
      '<g class="m-dizzy m-face"><path d="M25.2 30.2m-3 0a3 3 0 1 0 6 0a1.8 1.8 0 1 0 -3.6 0M38.8 30.2m-3 0a3 3 0 1 0 6 0a1.8 1.8 0 1 0 -3.6 0"/><path d="M29 37.5q1.5-1.4 3 0t3 0"/></g>' +
      '<g class="m-dots"><circle cx="25" cy="30.5" r="2.1"/><circle cx="32" cy="30.5" r="2.1"/><circle cx="39" cy="30.5" r="2.1"/></g></g>' +
      '<rect x="15.5" y="19" width="33" height="23" rx="7.5" fill="url(#' + id + 'r)"/></g></svg>';
  }
  var BODY = "M21 13H43A11 11 0 0 1 54 24V37A11 11 0 0 1 43 48H27L16.5 58.5L18.6 47.2A11 11 0 0 1 10 37V24A11 11 0 0 1 21 13Z";
  var moodT = 0;
  /** Every mascot on the page shows the same mood; one that passes goes back to idle by itself. */
  function mood(m, ms) {
    clearTimeout(moodT);
    document.querySelectorAll(".pc-mas:not(.pc-rm)").forEach(function (x) { x.setAttribute("data-mood", m); });
    if (ms) moodT = setTimeout(function () { mood("idle"); }, ms);
  }
  var RM = function () { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; };
  /** How the mascot feels about a message and its answer: a wave for hello, hearts for thanks, a head shake for
   *  system questions, a puzzled look when it isn't sure, a sorry face when nothing was found, wide eyes for an offer. */
  function feeling(t, res) {
    var first = (res[0] && res[0].say) || "";
    if (SECURE.test(t)) return "no";
    if ((GREET.test(t) || anyIn(t, LEX_HELLO)) && t.split(/\s+/).length <= 3) return "wave";
    if ((THANKS.test(t) || anyIn(t, LEX_THANKS)) && t.split(/\s+/).length <= 4) return "love";
    if (/^I'm not sure|Which one do you mean|Did you mean/.test(first)) return "confused";
    if (!res.length || /^I couldn't find|isn't available|aren't sold|isn't open|may not be offered/.test(first)) return "sad";
    if (/\b(wow|amazing|awesome|great|love|best|cool|nice|superb|mast|badhiya|zabardast)\b/i.test(t)) return "love";
    if (res.some(function (x) { return x && x.card && x.card.lines && x.card.lines.some(function (l) { return /\(was |off\b|free/i.test(l); }); })) return "wow";
    return "happy";
  }
  /** A question asked: think (dots in the chat), answer while talking, then react the way a person would. */
  function reply(t) {
    me(t); if (/\p{L}/u.test(t)) LANG = langOf(t);
    var res = answer(t), f = feeling(t, res);
    if (RM()) { put(res); mood(f, 1400); return; }
    mood("think"); var ty = el("div", "pc-typing", "<i></i><i></i><i></i>"); log.appendChild(ty); log.scrollTop = log.scrollHeight;
    setTimeout(function () { ty.remove(); put(res); mood("talk"); setTimeout(function () { mood(f, f === "sad" || f === "confused" ? 2200 : 1600); }, 700); }, 380 + Math.min(500, t.length * 8));
  }
  /** Alive while idle: now and then it glances around; while open, its eyes follow the pointer. */
  var lookT = 0;
  function look(x, y) { document.querySelectorAll(".pc-mas:not(.pc-rm) .m-look").forEach(function (g) { g.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)"; }); }
  function idleLife() {
    clearTimeout(lookT); if (RM()) return;
    lookT = setTimeout(function () {
      var m = document.querySelector(".pc-mas"); if (m && m.getAttribute("data-mood") === "idle") { var d = [[-2.2, 0], [2.2, 0], [0, -1.5], [-1.6, 1]][Math.floor(Math.random() * 4)]; look(d[0], d[1]); setTimeout(function () { look(0, 0); }, 1100); }
      idleLife();
    }, 3500 + Math.random() * 4000);
  }
  /* ---------------- the roaming mascot: while the chat is minimised it hops out, wanders, naps, and can be picked up ---------------- */
  var RO = null;
  function roamOn() { return mascotOn() && P.roam === true && layoutOf() === "corner" && !RM(); }
  function phoneish() { return innerWidth < 768 || (window.matchMedia && matchMedia("(pointer: coarse)").matches && !matchMedia("(pointer: fine)").matches); }
  function rmood(m, ms) { if (!RO) return; clearTimeout(RO.mt); RO.svg.setAttribute("data-mood", m); RO.el.classList.toggle("zz", m === "sleep"); if (ms) RO.mt = setTimeout(function () { if (RO && !RO.drag) rmood("idle"); }, ms); }
  function rsay(t, ms) { if (!RO) return; RO.say.textContent = t; RO.say.classList.add("on"); clearTimeout(RO.st); RO.st = setTimeout(function () { if (RO) RO.say.classList.remove("on"); }, ms || 1400); }
  function rput(x, y, rot) { RO.x = x; RO.y = y; RO.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + (rot || 0).toFixed(1) + "deg)"; }
  function btnSeat() { var b = root.querySelector(".pc-btn").getBoundingClientRect(); return { x: b.left + 8, y: b.top - RO.h + 8, btn: true }; }
  /** Places it may land: the top edges of pictures and cards (their corners, away from text), and the chat button. */
  function seats() {
    var out = [], W = RO.w, H = RO.h, navB = 0, nav = document.querySelector("header, nav");
    if (nav) { var nr = nav.getBoundingClientRect(); if (nr.top <= 0 && nr.height < 160) navB = nr.bottom; }
    document.querySelectorAll("img, picture, figure, video, [class*=card], article").forEach(function (e) {
      if (out.length > 40 || e.closest(".pc-root,.pc-roam,header,nav,footer,a,button,form,label") || e.matches("a,button")) return;
      var r = e.getBoundingClientRect(); if (r.width < 110 || r.height < 60 || r.top - H < navB + 6 || r.top > innerHeight - 80 || r.left < 4 || r.right > innerWidth - 4) return;
      out.push({ x: r.left + 10, y: r.top - H + 6, el: e, dx: 10 }); out.push({ x: r.right - W - 10, y: r.top - H + 6, el: e, dx: r.width - W - 10 });
    });
    return out;
  }
  function anim(fn, dur, done) {
    var t0 = performance.now(); cancelAnimationFrame(RO.raf);
    (function step(now) { if (!RO) return; var k = Math.min(1, (now - t0) / dur); fn(k); if (k < 1) RO.raf = requestAnimationFrame(step); else if (done) done(); })(t0);
  }
  /** One hop along an arc, with a squash on landing. */
  function hop(to, done, high) {
    var x0 = RO.x, y0 = RO.y, d = Math.hypot(to.x - x0, to.y - y0), h = (high || 26) + Math.min(90, d * 0.25), dur = 380 + Math.min(500, d * 0.9);
    RO.el.classList.add("air"); RO.seat = null; RO.svg.style.transform = to.x < x0 ? "scaleX(-1)" : "";
    anim(function (k) { var e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; rput(x0 + (to.x - x0) * e, y0 + (to.y - y0) * e - h * Math.sin(Math.PI * k), (to.x - x0 > 0 ? 1 : -1) * 8 * Math.sin(Math.PI * k)); }, dur, function () {
      RO.el.classList.remove("air"); RO.seat = to; RO.svg.style.transform = ""; RO.el.classList.add("squash"); setTimeout(function () { if (RO) RO.el.classList.remove("squash"); }, 140); if (done) done();
    });
  }
  /** Small hops towards a seat far away. */
  function walk(to, done) {
    var d = Math.hypot(to.x - RO.x, to.y - RO.y); if (d < 200) return hop(to, done);
    var mid = { x: RO.x + (to.x - RO.x) * 0.5, y: Math.min(innerHeight - RO.h - 10, Math.max(to.y, RO.y) + 10) };
    hop(mid, function () { setTimeout(function () { if (RO && !RO.drag) hop(to, done); }, 160); });
  }
  function busy() { return !RO || RO.drag || RO.fly || opened; }
  function roamTick() {
    clearTimeout(RO.tt); if (busy()) return;
    var t = performance.now() - RO.born;
    if (t > RO.span) { if (!RO.seat || !RO.seat.btn) { walk(btnSeat(), function () { rmood("happy", 900); }); } RO.done = true; return napLater(); }
    var r = Math.random(), S = seats();
    if (r < 0.6 && S.length) { var near = S.filter(function (q) { return Math.hypot(q.x - RO.x, q.y - RO.y) < 460 && Math.hypot(q.x - RO.x, q.y - RO.y) > 30; }); var q = (near.length ? near : S)[Math.floor(Math.random() * (near.length || S.length))]; walk(q, function () { if (Math.random() < .4) rmood("happy", 800); }); }
    else if (r < 0.72) walk(btnSeat());
    else if (r < 0.88) { var d = [[-2.4, 0], [2.4, 0], [0, -1.6]][Math.floor(Math.random() * 3)]; rlook(d[0], d[1]); setTimeout(function () { rlook(0, 0); }, 900); }
    else rmood("wave", 1200);
    RO.tt = setTimeout(roamTick, 2200 + Math.random() * 1800);
  }
  function napLater() { clearTimeout(RO.nt); RO.nt = setTimeout(function () { if (!busy()) rmood("sleep"); }, 25000); }
  function rlook(x, y) { var g = RO && RO.svg.querySelector(".m-look"); if (g) g.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)"; }
  function roamOut() {
    if (!RO || opened) return;
    var b = root.querySelector(".pc-btn").getBoundingClientRect(); if (!b.width) return;
    root.classList.add("pc-away"); RO.el.style.display = ""; rput(b.left + 6, b.top + 2); rmood("wave", 1200);
    if (RO.peekOnly) { rput(b.left + 4, b.top - RO.h + 10); RO.el.classList.add("peek"); rsay("Hi!", 2200); RO.svg.classList.add("pc-peek"); RO.seat = btnSeat(); return; }
    var first = !RO.done;
    hop(first ? (seats()[0] || btnSeat()) : btnSeat(), function () { if (first) RO.tt = setTimeout(roamTick, 900); else napLater(); }, 70);
  }
  /** Back into the chat: it flies to the window's corner as the chat opens. */
  function roamHome(openIt) {
    if (!RO) return; clearTimeout(RO.tt); clearTimeout(RO.nt); RO.fly = true;
    if (openIt) open(true);
    var hm = root.querySelector(".pc-hm"), r = hm && hm.getBoundingClientRect(), x0 = RO.x, y0 = RO.y, tx = r ? r.left : x0, ty = r ? r.top : y0;
    if (hm) hm.style.visibility = "hidden";
    anim(function (k) { var e = 1 - Math.pow(1 - k, 3); rput(x0 + (tx - x0) * e, y0 + (ty - y0) * e - 60 * Math.sin(Math.PI * k), 360 * e); }, 520, function () {
      if (!RO) return; RO.fly = false; RO.el.style.display = "none"; root.classList.remove("pc-away"); if (hm) hm.style.visibility = ""; mood("wave", 1200);
    });
  }
  /** Pick it up, swing it, throw it: falls with gravity, bounces off the screen's edges and lands. */
  function throwIt(vx, vy) {
    var last = performance.now(), rot = 0, spin = Math.hypot(vx, vy) > 1.4 ? (vx >= 0 ? 1 : -1) * 0.9 : 0, S = seats(), g = 0.0032;
    RO.el.classList.add("air"); RO.seat = null; if (spin) rmood("wow");
    cancelAnimationFrame(RO.raf);
    (function step(now) {
      if (!RO || RO.drag) return; var dt = Math.min(32, now - last); last = now;
      vy += g * dt; var nx = RO.x + vx * dt, ny = RO.y + vy * dt, floor = innerHeight - RO.h - 6;
      if (nx < 2) { nx = 2; vx = -vx * 0.55; } if (nx > innerWidth - RO.w - 2) { nx = innerWidth - RO.w - 2; vx = -vx * 0.55; } if (ny < 2) { ny = 2; vy = Math.abs(vy) * 0.4; }
      rot += spin * dt;
      // landing on a card or picture's top edge while falling
      var land = vy > 0 && S.filter(function (q) { return RO.y <= q.y && ny >= q.y && nx > q.x - 30 && nx < q.x + 30; })[0];
      if (land || ny >= floor) {
        var hard = vy > 1.5; ny = land ? land.y : floor;
        if (!land && vy > 0.35) { vy = -vy * 0.38; vx *= 0.7; rput(nx, ny, rot); RO.raf = requestAnimationFrame(step); return; }
        rput(nx, ny, 0); RO.el.classList.remove("air"); RO.seat = land || { x: nx, y: ny }; RO.el.classList.add("squash"); setTimeout(function () { if (RO) RO.el.classList.remove("squash"); }, 160);
        if (hard || Math.abs(spin) > 0) { rmood("dizzy", 2400); rsay("Whoa…", 1600); } else rmood("happy", 900);
        RO.tt = setTimeout(function () { if (!busy()) { if (RO.done) walk(btnSeat(), napLater); else roamTick(); } }, hard ? 2800 : 1400);
        return;
      }
      rput(nx, ny, rot); RO.raf = requestAnimationFrame(step);
    })(last);
  }
  function roamSetup() {
    if (RO) { RO.el.remove(); RO = null; } root.classList.remove("pc-away");
    if (!roamOn()) return;
    var once = false; try { once = !PREVIEW && !!sessionStorage.getItem("pc:roamed"); } catch (e) {}
    var el2 = el("div", "pc-roam"); el2.innerHTML = '<span class="pc-shadow"></span>' + mascot("pc-rm") + '<span class="pc-zz" aria-hidden="true">z</span><span class="pc-say" aria-hidden="true"></span>';
    el2.setAttribute("role", "button"); el2.setAttribute("tabindex", "0"); el2.setAttribute("aria-label", "Open the chat"); el2.style.display = "none"; copyVars(el2); document.body.appendChild(el2);
    RO = { el: el2, svg: el2.querySelector(".pc-mas"), say: el2.querySelector(".pc-say"), x: 0, y: 0, w: 58, h: 54, born: 0, span: 25000, done: once, peekOnly: phoneish(), seat: null };
    if (RO.peekOnly && once) { RO.el.remove(); RO = null; return; }
    // tap: open the chat; drag: pick it up
    var down = null, hist = [];
    el2.addEventListener("pointerdown", function (e) {
      if (!RO || RO.fly) return; e.preventDefault(); down = { x: e.clientX, y: e.clientY, t: performance.now(), ox: e.clientX - RO.x, oy: e.clientY - RO.y }; hist = [[e.clientX, e.clientY, down.t]];
      try { el2.setPointerCapture(e.pointerId); } catch (er) {} cancelAnimationFrame(RO.raf); clearTimeout(RO.tt); clearTimeout(RO.nt);
    });
    el2.addEventListener("pointermove", function (e) {
      if (!down || RO.peekOnly) return; var now = performance.now();
      if (!RO.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { RO.drag = true; el2.classList.add("grab", "air"); rmood("wow"); rsay("Wheee!", 1200); }
      if (!RO.drag) return;
      hist.push([e.clientX, e.clientY, now]); if (hist.length > 6) hist.shift();
      var vx = (hist[hist.length - 1][0] - hist[0][0]) / Math.max(1, now - hist[0][2]);
      rput(e.clientX - down.ox, e.clientY - down.oy, Math.max(-35, Math.min(35, -vx * 30)));
    });
    function up(e) {
      if (!down) return; var was = RO.drag, now = performance.now(); el2.classList.remove("grab"); RO.drag = false;
      if (!was) { down = null; roamHome(true); return; }
      var a = hist[0], b = hist[hist.length - 1], dt = Math.max(1, b[2] - a[2]); down = null;
      throwIt(Math.max(-2.6, Math.min(2.6, (b[0] - a[0]) / dt)), Math.max(-2.6, Math.min(2.6, (b[1] - a[1]) / dt)));
    }
    el2.addEventListener("pointerup", up); el2.addEventListener("pointercancel", up);
    el2.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); roamHome(true); } });
    // eyes follow the pointer; it wakes and waves when you come near; a fast swipe close by makes it jump away
    var lp = null;
    document.addEventListener("pointermove", function (e) {
      if (!RO || RO.el.style.display === "none" || RO.drag || RO.fly) return;
      var cx = RO.x + RO.w / 2, cy = RO.y + RO.h / 2, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.max(1, Math.hypot(dx, dy)), now = performance.now();
      var sp = lp ? Math.hypot(e.clientX - lp[0], e.clientY - lp[1]) / Math.max(1, now - lp[2]) : 0; lp = [e.clientX, e.clientY, now];
      rlook(dx / d * 2.4, dy / d * 1.8);
      var m = RO.svg.getAttribute("data-mood");
      if (d < 150 && m === "sleep") { rmood("wow", 700); rsay("Oh! Hi!", 1400); napLater(); return; }
      if (RO.peekOnly) return;
      if (d < 95 && sp > 2.2 && !RO.el.classList.contains("air")) { rsay("Eek!", 1000); rmood("wow", 900); var ax = Math.max(4, Math.min(innerWidth - RO.w - 4, RO.x - dx / d * 140)); hop({ x: ax, y: Math.min(innerHeight - RO.h - 6, RO.y) }, function () { if (!busy()) RO.tt = setTimeout(RO.done ? function () { walk(btnSeat(), napLater); } : roamTick, 1500); }); return; }
      if (d < 140 && m === "idle" && !RO.waved) { RO.waved = true; rmood("wave", 1200); setTimeout(function () { if (RO) RO.waved = false; }, 6000); }
      if (RO.done) napLater();
    }, { passive: true });
    // sitting on something that scrolls: it stays on it, or hops back to the button when it scrolls away
    var sT = 0;
    addEventListener("scroll", function () {
      if (!RO || RO.el.style.display === "none" || RO.drag || RO.fly || RO.el.classList.contains("air") || !RO.seat) return;
      cancelAnimationFrame(sT); sT = requestAnimationFrame(function () {
        if (!RO || !RO.seat) return; var q = RO.seat;
        if (q.el) { var r = q.el.getBoundingClientRect(); if (r.top - RO.h < 0 || r.top > innerHeight - 40) { RO.seat = null; walk(btnSeat(), napLater); return; } rput(r.left + q.dx, r.top - RO.h + 6); }
        else if (q.btn) { var s2 = btnSeat(); rput(s2.x, s2.y); }
        else { RO.seat = null; walk(btnSeat(), napLater); }
      });
    }, { passive: true });
    addEventListener("resize", function () { if (RO && RO.el.style.display !== "none" && !RO.drag) { var s3 = btnSeat(); rput(s3.x, s3.y); RO.seat = s3; } });
    setTimeout(function () { if (!RO || opened) return; RO.born = performance.now(); try { sessionStorage.setItem("pc:roamed", "1"); } catch (e) {} roamOut(); if (RO.peekOnly) setTimeout(function () { if (RO && !opened) { RO.el.style.display = "none"; root.classList.remove("pc-away"); } }, 5000); }, 2000);
  }
  /* ---------------- layouts ---------------- */
  function layoutOf() { var l = P.layout; return /^(corner|dock|bar|hero|tab)$/.test(l || "") ? l : "corner"; }
  function heroEl() {
    var h = document.getElementById("hero") || document.querySelector("[data-sec=hero], section.hero, .hero");
    if (!h) { var m = document.querySelector("main section, main > div > section, section"); h = m; }
    return h && h.getClientRects().length ? h : null;
  }
  function askForm(cls, ph) {
    return '<form class="' + cls + '"><input class="pc-in" maxlength="200" autocomplete="off" aria-label="Your question" placeholder="' + esc(ph) + '"><button class="pc-send" aria-label="Send">↑</button></form>';
  }
  function chipRow(n) { var c = (P.suggest || []).filter(Boolean).map(function (s) { return [s]; }).concat(flows()).slice(0, n); return c; }
  function wireAsk(box) {
    var f = box.querySelector("form"), i = box.querySelector(".pc-in");
    i.addEventListener("focus", function () { mood("listen"); }); i.addEventListener("input", function () { mood("listen"); }); i.addEventListener("blur", function () { if (!opened) mood("idle"); });
    f.onsubmit = function (e) { e.preventDefault(); var t = i.value.trim().slice(0, 200); if (!t) return; i.value = ""; open(true, true); reply(t); };
    box.querySelectorAll(".pc-chip").forEach(function (x, k) { x.onclick = function () { var ch = chipRow(9)[k]; if (!ch) return; open(true, true); me(ch[0]); put(ch[1] ? ch[1]() : answer(ch[0])); mood("happy", 1100); }; });
  }
  function extras(lay, name) {
    // the pieces outside the chat window: the ask bar, the hero card, the edge tab
    document.querySelectorAll(".pc-bar,.pc-hero,.pc-tab").forEach(function (x) { x.remove(); });
    var M = mascotOn(), side = P.side === "left" ? "left" : "right";
    if (lay === "bar") {
      var bar = el("div", "pc-bar"); bar.id = "pc-bar";
      var cs = chipRow(3);
      bar.innerHTML = (cs.length ? '<div class="pc-row">' + cs.map(function (c) { return '<button type="button" class="pc-chip">' + esc(c[0]) + "</button>"; }).join("") + "</div>" : "") + askForm("", clean(P.barPh || "") || "Ask anything about this site…");
      if (M) bar.querySelector("form").insertAdjacentHTML("afterbegin", mascot("pc-float"));
      else bar.querySelector("form").style.paddingLeft = "18px";
      copyVars(bar); document.body.appendChild(bar); wireAsk(bar);
    }
    if (lay === "hero") {
      var h = heroEl(); if (!h) return false;
      var card = el("div", "pc-hero"); card.id = "pc-hero"; var hs = chipRow(3);
      card.innerHTML = (M ? mascot("pc-peek") : "") + "<h2>" + esc(clean(P.heroTitle || "") || "Hi, what can I show you?") + "</h2>" + askForm("", clean(P.heroPh || "") || "Ask about " + (siteName() || "this website") + "…") +
        (hs.length ? '<div class="pc-row">' + hs.map(function (c) { return '<button type="button" class="pc-chip">' + esc(c[0]) + "</button>"; }).join("") + "</div>" : "");
      if (!M) card.style.paddingTop = "22px";
      copyVars(card); h.parentNode.insertBefore(card, h.nextSibling); wireAsk(card);
      if (M && !RM()) setTimeout(function () { mood("wave", 1700); }, 500);
    }
    if (lay === "tab") {
      var tb = el("button", "pc-tab", (M ? mascot("pc-peek") : "") + "<span>" + esc(clean(P.tabLabel || "") || "Ask " + name) + "</span>");
      tb.type = "button"; tb.id = "pc-tab"; tb.setAttribute("data-side", side); tb.setAttribute("aria-controls", "pc-win");
      tb.onclick = function () { open(!opened); }; copyVars(tb); document.body.appendChild(tb);
    }
    return true;
  }
  function copyVars(x) { if (root.getAttribute("data-look") === "theme") x.setAttribute("data-look", "theme"); ["--pc-acc", "--pc-on", "--pc-bg", "--pc-ink", "--pc-mute", "--pc-soft", "--pc-line", "--pc-link", "--pc-r", "--pc-r-in", "--pc-br", "--pc-wborder", "--pc-wshadow", "--pc-blur", "--pc-wglass", "--pc-font", "--pc-hfont", "--pc-bimg", "--pc-bshadow", "--pc-bborder", "--pc-bfont", "--pc-bweight", "--pc-bcase", "--pc-btrack"].forEach(function (v) { x.style.setProperty(v, root.style.getPropertyValue(v)); }); }
  function dock(on) {
    var h = document.documentElement; h.classList.remove("pc-docked-right", "pc-docked-left");
    if (on && layoutOf() === "dock" && innerWidth >= 1100) h.classList.add("pc-docked-" + (P.side === "left" ? "left" : "right"));
  }
  /** The greeting bubble beside the button: once per visit, a few seconds after the page opens. */
  function nudge() {
    var txt = clean(P.nudge == null ? "Hi! Need help finding something?" : P.nudge); if (!txt || layoutOf() !== "corner") return;
    try { if (!PREVIEW && sessionStorage.getItem("pc:nudge")) return; } catch (e) {}
    var n = el("div", "pc-nudge", esc(txt) + '<button type="button" class="pc-nudge-x" aria-label="Dismiss">×</button>');
    n.setAttribute("role", "status"); root.appendChild(n);
    n.onclick = function (e) { if (e.target.closest(".pc-nudge-x")) { n.remove(); return; } n.remove(); open(true); };
    setTimeout(function () { if (opened || !n.isConnected) return; n.classList.add("on"); mood("wave", 1600); try { sessionStorage.setItem("pc:nudge", "1"); } catch (e) {} setTimeout(function () { n.classList.remove("on"); }, 9000); }, Math.max(1, +P.nudgeAfter || 4) * 1000);
  }
  function talkChip() { return liveOk() ? [["Talk to a person", goLive]] : []; }
  function open(on, fromAsk) {
    var wasOpen = opened;
    opened = on; root.classList.toggle("pc-open", on); dock(on);
    if (RO) { if (on && RO.el.style.display !== "none" && !RO.fly) { clearTimeout(RO.tt); clearTimeout(RO.nt); RO.el.style.display = "none"; root.classList.remove("pc-away"); } else if (!on && wasOpen && !RO.peekOnly) setTimeout(function () { if (RO && !opened) roamOut(); }, 500); }
    if (layoutOf() === "dock") { try { sessionStorage.setItem("pc:dock", on ? "1" : "0"); } catch (e) {} }
    else if (!PREVIEW) { try { sessionStorage.setItem("pc:open", on ? "1" : "0"); } catch (e) {} }
    var tb = document.getElementById("pc-tab"); if (tb) tb.setAttribute("aria-expanded", String(on));
    if (on && mascotOn() && !fromAsk) mood("wave", 1300);
    var b = root.querySelector(".pc-btn"); b.setAttribute("aria-expanded", String(on));
    if (on) {
      root.querySelector(".pc-btn").classList.remove("pc-new");
      if (!log.childNodes.length) { put([say(greeting()), { chips: (P.suggest || []).filter(Boolean).slice(0, 4).map(function (s) { return [s]; }).concat(flows(), talkChip()) }]); if (LIVE.t && liveOk()) { put([say("Your conversation with the team:")]); poll(true); } }
      tick(); if (!fromAsk) setTimeout(function () { input.focus(); }, 60);
    }
    else if (b.offsetParent) b.focus();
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
    var sig = JSON.stringify([A.layout, A.mascot, A.roam, A.skin, A.head, A.side, A.name, A.label, A.tabLabel, A.heroTitle, A.heroPh, A.barPh, A.full, A.suggest, A.more, A.std, A.flows]);
    if (old && old.getAttribute("data-sig") !== sig) { old.remove(); if (RO) { RO.el.remove(); RO = null; } document.querySelectorAll(".pc-bar,.pc-hero,.pc-tab").forEach(function (x) { x.remove(); }); dock(false); old = null; opened = false; }
    if (old) { root = old; root.setAttribute("data-side", A.side === "left" ? "left" : "right"); paint(); place(); return; }
    if (window.__pcIn) return;
    PREVIEW = !!o.preview; LIVE.host = hostOf(); if (LIVE.host) store(false);
    var name = String(A.name || "Picachat").slice(0, 40), site = String(o.site || "").slice(0, 60);
    root = el("div", "pc-root"); root.id = "pc-root"; root.setAttribute("data-sig", sig); root.setAttribute("data-side", A.side === "left" ? "left" : "right"); root.setAttribute("data-layout", layoutOf()); root.setAttribute("data-full", String(A.full === true));
    paint();
    var hm = mascotOn() && (A.head !== "logo" || !siteLogo()), lg = siteLogo(), headIcon = hm ? mascot("pc-hm", false) + (lg ? '<span class="pc-hlogo" aria-hidden="true"><img src="' + esc(lg) + '" alt=""></span>' : "") : dotHtml(); root.setAttribute("data-sub", site ? "Answers from " + site : "Answers from this website");
    var win = el("div", "pc-win"); win.setAttribute("role", "dialog"); win.setAttribute("aria-label", name); win.id = "pc-win";
    win.innerHTML = '<div class="pc-head' + (hm ? " has-hm" : "") + '">' + headIcon + '<span><b>' + esc(name) + '</b><small>' + esc(site ? "Answers from " + site : "Answers from this website") + '</small></span><button type="button" class="pc-x pc-re" aria-label="Start a new chat" title="Start a new chat"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.7-4"/><path d="M2.5 2.5v3h3"/></svg></button><button type="button" class="pc-x" aria-label="Close">×</button></div><div class="pc-log" role="log" aria-live="polite"></div><form class="pc-form"><input class="pc-in" maxlength="1000" autocomplete="off" aria-label="Your question" placeholder="Ask anything about this website…"><button class="pc-send" aria-label="Send">↑</button></form>' + (hideParts.indexOf("x-picachat-brand") >= 0 || A.brand === false ? "" : '<div class="pc-by">Powered by Picachat</div>');
    var b = el("button", "pc-btn", '' + (mascotOn() ? mascot("pc-peek", true) + '<span class="pc-alt">' + dotHtml() + "</span>" : dotHtml()) + '<span class="pc-l">'  + esc(A.label || "Ask " + name) + "</span>");
    b.type = "button"; b.setAttribute("aria-controls", "pc-win"); b.setAttribute("aria-expanded", "false");
    root.appendChild(win); root.appendChild(b); document.body.appendChild(root);
    log = win.querySelector(".pc-log"); input = win.querySelector(".pc-in");
    b.onclick = function () { open(!opened); }; win.querySelector(".pc-x:not(.pc-re)").onclick = function () { open(false); }; win.querySelector(".pc-re").onclick = newChat;
    hRestore();
    win.querySelector(".pc-form").onsubmit = function (e) { e.preventDefault(); var t = input.value.trim().slice(0, LIVE.on ? 1000 : 200); if (!t) return; input.value = ""; if (LIVE.on) return sendLive(t); reply(t); ask = ask === "product" || ask === "veg" ? ask : ""; };
    input.addEventListener("input", function () { if (mascotOn()) { mood(input.value ? "listen" : "idle"); look(input.value ? -1.2 : 0, input.value ? 2 : 0); } });
    // the layout's own pieces; the hero assistant falls back to the corner when the page has no hero
    if (!extras(layoutOf(), name)) root.setAttribute("data-layout", "corner");
    nudge(); idleLife(); roamSetup();
    document.addEventListener("pointermove", function (e) {
      if (!opened || RM()) return; var m = root.querySelector(".pc-hm"); if (!m || m.getAttribute("data-mood") !== "idle" && m.getAttribute("data-mood") !== "listen") return;
      var r = m.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.max(1, Math.hypot(dx, dy));
      look(dx / d * 2.4, dy / d * 1.8);
    }, { passive: true });
    if (layoutOf() === "dock" && innerWidth >= 1100 && A.dockOpen !== false) { var was = null; try { was = sessionStorage.getItem("pc:dock"); } catch (e) {} if (was !== "0") open(true, true); }
    // open on the last page → open here too (not on phones, where it covers the page)
    else if (layoutOf() !== "dock" && !PREVIEW && !phoneish()) { var wo = null; try { wo = sessionStorage.getItem("pc:open"); } catch (e) {} if (wo === "1") open(true, true); }
    addEventListener("resize", function () { dock(opened); });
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
