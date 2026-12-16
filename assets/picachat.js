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
          Object.keys(it).forEach(function (k) { var v = it[k]; if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && !SKIP_KEY.test(k)) addList(k, v, ppl || PEOPLE.test(k), title || ctx, depth + 1); });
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
    "hours open timing": "समय टाइम बजे खुला खुलता खुलते खुली बंद वेळ उघडे केव्हा સમય ખુલ્લું ਸਮਾਂ ਖੁੱਲ੍ਹਾ সময় খোলা நேரம் திறந்து సమయం తెరిచి ಸಮಯ ತೆರೆದ സമയം തുറന്ന وقت کھلا مفتوح samay khula khulta khulte khuli band vel neram samayam horario abierto abren horaires ouvert öffnungszeiten geöffnet",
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
  function stem(w) { return w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : w; }
  function words(s) {
    var out = [];
    String(s || "").toLowerCase().replace(/[’']/g, "").replace(/non[\s-]veg/g, "nonveg").split(/[^\p{L}\p{M}\p{N}₹$€£]+/u).forEach(function (w) {
      if (!w || STOP[w] || w.length < 2 && !/\d/.test(w)) return;
      var lx = lexOf(w); if (lx) { lx.split(" ").forEach(function (x) { out.push(stem(x)); }); if (!/^[a-z0-9]+$/.test(w)) return; }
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
      if (it.card) {
        var cd = it.card, c = el("div", "pc-card", "<b>" + esc(cd.title) + "</b>" + (cd.sub ? '<small class="pc-sub">' + esc(cd.sub) + "</small>" : "") + (cd.lines && cd.lines.length ? '<ul class="pc-facts">' + cd.lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "") + (cd.text ? "<p>" + esc(cd.text) + "</p>" : ""));
        var acts = el("div", "pc-acts");
        (cd.acts || []).forEach(function (x) { var a2 = el("a", "pc-go pc-ghost", esc(x.label)); a2.href = x.href; if (/^https?:/.test(x.href)) { a2.target = "_blank"; a2.rel = "noopener"; } acts.appendChild(a2); });
        if (cd.place) { var g = el("button", "pc-go", esc(cd.go || "Take me there")); g.type = "button"; g.onclick = function () { go(cd.place); }; acts.appendChild(g); }
        if (acts.childNodes.length) c.appendChild(acts);
        log.appendChild(c);
      }
      if (it.btn) { var r = el("div", "pc-row"), b = el("button", "pc-go", esc(it.btn)); b.type = "button"; b.onclick = function () { go(it.place); }; r.appendChild(b); log.appendChild(r); }
      if (it.chips) { var row = el("div", "pc-row"); it.chips.forEach(function (ch) { var x = el("button", "pc-chip", esc(ch[0])); x.type = "button"; x.onclick = function () { me(ch[0]); put(ch[1] ? ch[1]() : answer(ch[0])); }; row.appendChild(x); }); log.appendChild(row); }
    });
    log.scrollTop = log.scrollHeight;
  }
  function me(t) { log.appendChild(el("div", "pc-m pc-me", esc(t))); }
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
    if (f.diet) L.push(f.diet);
    if (f.hours) L.push("Hours: " + f.hours);
    if (f.when) L.push("When: " + f.when);
    if (f.where) L.push("Where: " + f.where);
    return L;
  }
  function cardOf(d, q) {
    var lines = factLines(d), desc = d.desc || (lines.length ? "" : snippet(d, q));
    var f = d.facts || {}, sub = [f.org, f.period].filter(Boolean).join(" · ");
    return { card: { title: d.title, sub: sub || (d.ctx && d.ctx !== d.title ? d.ctx : ""), lines: lines, text: desc ? polish(cut(desc, 220)) : "", place: placeOf(d), go: d.kind ? "Open" : "Take me there" } };
  }
  function leadOf(d) {
    var f = d.facts; if (!f) return "";
    if (f.price && f.stock) return d.title + " is " + f.price + " and " + (/^in stock/i.test(f.stock) ? "in stock" + f.stock.replace(/^in stock/i, "") : "currently out of stock") + ".";
    if (f.price) return d.title + " is " + f.price + ".";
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
    return [say("Here's how to reach " + clean(name) + ":"), { card: { title: "Contact", lines: L, acts: acts.slice(0, 4), place: cp, go: "Contact section" } }, liveOk() && { chips: talkChip() }];
  }
  /* Never about the website's systems: sign-in, security, hosting, code, databases, keys, admin. */
  var SECURE = /\b(admin|administrator|hidden (settings|content|pages?|data|files?)|private (data|settings)|settings of (the|this) (site|website)|password|passcode|passwd|otp|one[- ]time code|pin code of (the )?admin|admin (panel|page|login|password|email|account|access)|login (details|credentials|page of admin)|credentials?|back-?end|server|hosting|host(ed)? on|cloudflare|worker|database|db password|sql|api ?keys?|secret|tokens?|source ?code|view source|html|javascript|script|cms|hack|hacking|exploit|vulnerab\w*|injection|firewall|ssh|ftp|cpanel|wp-admin|config(uration)? file|env(ironment)? var\w*|ip address|which (platform|host|cms|framework|technology)|built (with|on|using)|tech stack of (this|the) (site|website))\b|पासवर्ड|एडमिन|सर्वर|डेटाबेस|हैक|contraseña|mot de passe|passwort/i;
  var GREET = /^(hi+|hello+|hey+|hii+|namaste|good (morning|afternoon|evening)|yo)\b/i, THANKS = /^(thanks?|thank you|thx|ty|great|ok(ay)?|cool|nice|awesome)\b/i;
  var CONTACT = /\b(contact|reach|call|phone|number|e-?mail|mail|whats\s?app|address|talk to (a )?(person|human|someone)|speak to|get in touch)\b/i;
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
  function answer(text, noFlow) {
    var t = String(text || "").trim(); if (!t) return [];
    if (SECURE.test(t)) return [say("I can only help with what this website offers: its content, products, prices, availability, delivery and how to get in touch. I can't share anything about its systems or security."), { chips: flows() }];
    if ((GREET.test(t) || anyIn(t, LEX_HELLO)) && t.split(/\s+/).length <= 3) return [say(greeting()), { chips: flows().concat(talkChip()) }];
    if ((THANKS.test(t) || anyIn(t, LEX_THANKS)) && t.split(/\s+/).length <= 4) return [say("You're welcome! Is there anything else I can help with?")];
    // orders are personal: the chat never looks one up
    if (/\b(track|tracking|where('?s| is)|status)\b[^.?!]*\border\b|\border (status|tracking)\b/i.test(t)) { var cpo = contactPlace(); return [say("For your order's status, use the link in your order e-mail. If you need help, the team can check it for you."), cpo && btn("Open Contact", cpo)]; }
    var toks = String(t).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    var askContact = CONTACT.test(t) || toks.some(function (w) { return CSET[w] || Object.keys(CSET).some(function (k) { return k.length >= 3 && !/^[a-z]+$/.test(k) && w.indexOf(k) === 0; }); });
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
    var itn = !noFlow && intentOf(t);
    if (!noFlow && !itn) { var na = unavailable(t); if (na) return na; }
    if (itn) {
      // other words the website knows ("party", "catering", "price"): a real question, answered from the content
      var rest = expand(words(t.replace(INTENTS[K].filter(function (x) { return x[0] === itn.id; })[0][1], " ")).filter(function (w) { return INFO.indexOf(w) < 0 && STOPQ.indexOf(w) < 0; }), IX).filter(function (w) { return IX.df[w] && STOPQ.indexOf(w) < 0 && INFO.indexOf(w) < 0; });
      if (!rest.length || !r.length) return itn.run() || [];
    }
    if (cap) r = r.filter(function (x) { var m = /price \D*([\d,]+)/.exec(x.d.text); return !m || +m[1].replace(/,/g, "") <= cap; });
    if (ask === "product") r = r.filter(function (x) { return x.d.sec === "products"; }).concat(r.filter(function (x) { return x.d.sec !== "products"; }));
    if (!r.length || r[0].s < 0.8) {
      var cp2 = contactPlace();
      return [say("I couldn't find that on this website. Try other words, or ask the team directly."), cp2 && btn("Open Contact", cp2), { chips: talkChip().concat(flows()) }];
    }
    // asked for several (a budget, "veg dishes", "products in blue"): the matching items, those with a price first
    if (cap || /\b(dishes|items|products|options|things|veg|vegetarian|vegan|which|list|all)\b/i.test(t) || words(t).indexOf("vegetarian") >= 0) {
      var priced = r.filter(function (x) { return /price /.test(x.d.text) && x.d.kind; });
      // only general words with a budget ("products under 1000"): every priced item within it
      if (!priced.length && cap) priced = IX.docs.filter(function (d) { var m = /price \D*([\d,]+)/.exec(d.text); return m && d.kind && +m[1].replace(/,/g, "") <= cap; }).map(function (d) { return { d: d, s: 1 }; });
      if (/\b(veg|vegetarian)\b/i.test(t) && !/non[\s-]?veg/i.test(t)) priced = priced.filter(function (x) { return /\bveg(etarian)?\b/.test(x.d.text) && !/non-?veg/.test(x.d.text); });
      var seenT = {}; priced = priced.filter(function (x) { var k = x.d.title.toLowerCase(); if (seenT[k]) return false; seenT[k] = 1; return true; });
      if (priced.length > 1) return [say(priced.length > 4 ? "Here are the closest matches:" : "These match what you asked:")].concat(priced.slice(0, 4).map(function (x) { return cardOf(x.d, t); }));
    }
    var qw0 = expand(words(t), IX), DAYN = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    // opening hours: the whole week in one answer, the day asked about first
    var hrs = IX.docs.filter(function (d) { return d.facts && d.facts.hours && d.facts.day; });
    if (hrs.length && (qw0.indexOf("hour") >= 0 || r[0].d.facts && r[0].d.facts.hours)) {
      var day = DAYN.filter(function (x) { return qw0.indexOf(stem(x)) >= 0 || qw0.indexOf(x) >= 0; })[0];
      if (/\b(today|aaj)\b|आज|இன்று|ఈరోజు|ಇಂದು|ഇന്ന്|আজ|આજે|hoy|aujourd|heute/i.test(t)) day = DAYN[new Date().getDay()];
      var hit = day && hrs.filter(function (d) { return d.facts.day.toLowerCase().indexOf(day) === 0; })[0];
      var ln = hrs.map(function (d) { return d.facts.day + ": " + d.facts.hours; });
      return [say(hit ? (hit.facts.hours === "Closed" ? "We're closed on " + hit.facts.day + "." : "On " + hit.facts.day + ", we're open " + hit.facts.hours + ".") : "Here are the opening hours:"), { card: { title: "Opening hours", lines: ln, place: placeOf(hrs[0]), go: "Take me there" } }];
    }
    // a section asked for by its name alone ("skills", "experience", "projects", "services"): its items
    var SECS = { skill: "skills", work: "work", experience: "work", project: "projects", service: "services", schedule: "schedule", speaker: "speakers", process: "process", offer: "offers", special: "specials" };
    var generic = qw0.filter(function (w) { return !SECS[w] && ["about", "list", "all", "show", "your", "tell"].indexOf(w) < 0; });
    var secAsk = qw0.map(function (w) { return SECS[w]; }).filter(function (sid) { return sid && IX.docs.some(function (d) { return d.sec === sid && d.kind; }); })[0];
    if (secAsk && !generic.some(function (w) { return IX.df[w] && !SECS[w]; })) { var Ls = list(secAsk, "Here's " + (secAsk === "work" ? "the work experience" : "what's listed under " + nice(secAsk)) + ":"); if (Ls) return Ls; }
    // only "how much?" with nothing named: which one
    var named = qw0.filter(function (w) { return IX.df[w] && ["price", "cost", "pricing", "food", "menu", "product", "item", "service", "ticket"].indexOf(w) < 0; });
    if (!named.length && qw0.indexOf("price") >= 0) {
      var pr = IX.docs.filter(function (d) { return d.facts && d.facts.price; }), seenP = {};
      pr = pr.filter(function (d) { var k = d.title.toLowerCase(); if (seenP[k]) return false; seenP[k] = 1; return true; });
      if (pr.length) return [say("Which one would you like the price of? Here are a few:"), { chips: pr.slice(0, 6).map(function (d) { return [d.title, function () { var l = leadOf(d); return (l ? [say(l)] : []).concat([cardOf(d, d.title)]); }]; }) }];
    }
    var top = r[0].d, lead = leadOf(top), out = [];
    if (lead) out.push(say(lead));
    out.push(cardOf(top, t));
    // a product asked about with delivery or returns: the shop's own policy beside it
    var qw = words(t);
    if (top.facts && (qw.indexOf("shipping") >= 0 || qw.indexOf("refund") >= 0)) { var pol = search(IX, qw.indexOf("shipping") >= 0 ? "shipping delivery" : "refunds return").filter(function (x) { return !x.d.facts; })[0]; if (pol) out.push(cardOf(pol.d, t)); }
    var seenM = {}; seenM[top.title.toLowerCase()] = 1;
    var more = r.slice(1, 6).filter(function (x) { var k = x.d.title.toLowerCase(); if (seenM[k] || x.s <= r[0].s * 0.45) return false; seenM[k] = 1; return true; }).slice(0, 3);
    if (more.length) out.push(say("Related:"), { chips: more.map(function (x) { var d = x.d; return [d.title, function () { var fi = intentOf(d.title); if (fi) return fi.run() || []; var l = leadOf(d); return (l ? [say(l)] : []).concat([cardOf(d, t)]); }]; }) });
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
  function talkChip() { return liveOk() ? [["Talk to a person", goLive]] : []; }
  function open(on) {
    opened = on; root.classList.toggle("pc-open", on);
    var b = root.querySelector(".pc-btn"); b.setAttribute("aria-expanded", String(on));
    if (on) {
      root.querySelector(".pc-btn").classList.remove("pc-new");
      if (!log.childNodes.length) { put([say(greeting()), { chips: (P.suggest || []).filter(Boolean).slice(0, 4).map(function (s) { return [s]; }).concat(flows(), talkChip()) }]); if (LIVE.t && liveOk()) { put([say("Your conversation with the team:")]); poll(true); } }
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
    win.innerHTML = '<div class="pc-head">' + dotHtml() + '<span><b>' + esc(name) + '</b><small>' + esc(site ? "Answers from " + site : "Answers from this website") + '</small></span><button type="button" class="pc-x" aria-label="Close">×</button></div><div class="pc-log" role="log" aria-live="polite"></div><form class="pc-form"><input class="pc-in" maxlength="1000" autocomplete="off" aria-label="Your question" placeholder="Ask anything about this website…"><button class="pc-send" aria-label="Send">↑</button></form>' + (hideParts.indexOf("x-picachat-brand") >= 0 || A.brand === false ? "" : '<div class="pc-by">Powered by Picachat</div>');
    var b = el("button", "pc-btn", '' + dotHtml() + '<span class="pc-l">' + esc(A.label || "Ask " + name) + "</span>");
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
