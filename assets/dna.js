/* Page DNA (content.theme.dna → html[data-dna-*]): seven layout "genes" that rearrange the sections every site already
   has, without new markup and without changing their content or reading order. Chosen per site in the Studio under
   Theme & layout → Layout → Page DNA (each theme brings one, varied per site). Loaded by the page's own script when the
   site has a DNA; with none, nothing here applies and the page is exactly as before.
     head    top | side | center | big           where section titles sit (side: a sticky column beside the content)
     cards   grid | bento | stagger | rail | rows  how lists of cards are laid out (services, work, team, products…)
     flow    std | mirror | zigzag                 picture and text swap sides (everywhere, or every other section)
     pics    soft | round | arch | slant | square  the shape of the pictures in the sections (the hero keeps its own frame)
     rhythm  even | bigsmall | dense | airy        section heights, one after another
     edge    straight | panels | overlap | curve | slant   how one section meets the next
     mark    none | index | rule                   numbered sections, or an editorial rule above each title
   Layout genes act from 900px up; on phones every page keeps its single column (shapes, rhythm and marks still apply).
   Source of truth: src/fx/dna.js (synced to every template as assets/dna.js). */
(function () {
  "use strict";
  if (typeof document === "undefined" || window.SiteDNA) return;
  var R = ":root[data-dna]";
  var g = function (k, v) { return R + "[data-dna-" + k + "=" + v + "]"; };
  // The parts of the five templates (business, restaurant and events share theirs; the shop and the portfolio have their own).
  var SEC = "main>section:not(.hero):not(#hero)";            // every section after the first screen
  var HEAD = ".sh,.sec-h,.sec>.wrap>.head";                    // a section's title block
  var HWRAP = "main>section:not(.hero)>.wrap:not(.faq-grid):has(>:is(.sh,.sec-h)+*)"; // a title block with something after it (the portfolio's titles keep one line, so they stay on top)
  var GRIDS = ".svc-grid,.cases,.people,.quotes,.sp-grid,.of-grid,.ev-grid,.pgrid,.sec .grid,.sec .cats,.values,.steps";
  var BENTO = ".svc-grid,.cases,.sp-grid,.of-grid,.ev-grid,.pgrid,.sec .grid,.sec .cats";
  var RAIL = ".svc-grid,.cases,.people,.quotes,.sp-grid,.of-grid,.ev-grid,.pgrid,.sec .grid";
  var ROWS = ".svc-grid,.steps,.values,.quotes,.of-grid";
  var TWO = ".about-grid:not(.solo),.contact-grid,.venue-grid,.rs-grid";
  var HERO = ".hero-in,.hero>.wrap:has(>.htx+.art),.hero-grid";
  var PICS = ".about-grid img,.people img,.cases img,.sp-grid img,.ev-grid img,.of-grid img,.pgrid img,.sec .grid img,.sec .cats img,.bento img,.venue-grid img";
  var PORTRAIT = ".people img,.about-grid img,.bento img";
  var BAND = "main>section.band,main>.sec:nth-of-type(even)";
  var MQ = "@media (min-width:900px){", END = "}";
  var each = function (sel, pre) { return sel.split(",").map(function (s) { return pre + " " + s; }).join(","); };
  var css = [];

  /* ---- head ---- */
  css.push(MQ + each(HWRAP, g("head", "side")) + "{display:grid;grid-template-columns:minmax(200px,.3fr) minmax(0,1fr);column-gap:clamp(32px,5vw,80px);align-items:start}" +
    each(HWRAP + ">:is(.sh,.sec-h)", g("head", "side")) + "{grid-column:1;grid-row:1/span 20;position:sticky;top:clamp(84px,10vh,120px);margin:0;max-width:none;text-align:left;display:block}" +
    each(HWRAP + ">:not(.sh):not(.sec-h)", g("head", "side")) + "{grid-column:2;min-width:0}" + END);
  // a swapped pair keeps its widths with its halves: the form stays in the wide column, the details in the narrow one (from the width the templates go two-column at)
  css.push("@media (min-width:981px){" + g("flow", "mirror") + " .contact-grid," + g("flow", "zigzag") + " main>section:nth-of-type(even) .contact-grid{grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr)}" +
    g("flow", "mirror") + " .rs-grid," + g("flow", "zigzag") + " main>section:nth-of-type(even) .rs-grid{grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr)}" + END);
  // Beside a title column the contact details and the form share what is left, which differs from look to look (some
  // pages are 1180px wide, some 1760px). So they are not given fixed columns: each takes the room it needs (the form at
  // least 460px, the details at least 440px, enough for an email address on one line) and, where both don't fit, the
  // details move to their own row, laid out side by side.
  css.push(MQ + g("head", "side") + " " + HWRAP + ">.contact-grid{display:flex!important;flex-wrap:wrap;align-items:flex-start}" +
    g("head", "side") + " " + HWRAP + ">.contact-grid>*{flex:1 1 460px;min-width:0}" +
    g("head", "side") + " " + HWRAP + ">.contact-grid>.contact-info{flex:1 1 440px}" +
    g("head", "side") + " " + HWRAP + ">.contact-grid .cl{grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr))}" + END);
  css.push(each(HEAD, g("head", "center")) + "{text-align:center;margin-inline:auto;justify-content:center;flex-direction:column;align-items:center;border-left:0;padding-left:0}" +
    each(".sh p,.sec-h p", g("head", "center")) + "{margin-inline:auto}");
  css.push(each(".sh :is(h2,.h2),.sec-h :is(h2,.h2),.sec>.wrap>.head :is(h2,.h2)", g("head", "big")) + "{font-size:clamp(40px,6.4vw,92px)!important;line-height:.98!important;letter-spacing:-.025em}" +
    each(HEAD, g("head", "big")) + "{max-width:none}" +
    // the portfolio keeps each title on one line: a little smaller, so a long one still fits
    each(".sec>.wrap>.head :is(h2,.h2)", g("head", "big")) + "{font-size:clamp(30px,5.4vw,76px)!important}" +
    "@media (max-width:899px){" + each(".sh :is(h2,.h2),.sec-h :is(h2,.h2)", g("head", "big")) + "{font-size:clamp(32px,10vw,48px)!important}" + each(".sec>.wrap>.head :is(h2,.h2)", g("head", "big")) + "{font-size:clamp(24px,7.4vw,40px)!important}}");

  /* ---- cards ---- */
  css.push(MQ +
    // bento: one big tile, one wide tile (only with four or more items, so short lists stay even)
    each(BENTO.split(",").map(function (s) { return s + ":has(>:nth-child(4))"; }).join(","), g("cards", "bento")) + "{grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-auto-flow:dense}" +
    // beside a side column of titles there is less room: three columns
    each(BENTO.split(",").map(function (s) { return s + ":has(>:nth-child(4))"; }).join(","), g("cards", "bento") + "[data-dna-head=side]") + "{grid-template-columns:repeat(3,minmax(0,1fr))!important}" +
    each(BENTO.split(",").map(function (s) { return s + ":has(>:nth-child(4))>:first-child"; }).join(","), g("cards", "bento")) + "{grid-column:span 2;grid-row:span 2}" +
    each(BENTO.split(",").map(function (s) { return s + ":has(>:nth-child(4))>:nth-child(6n+4)"; }).join(","), g("cards", "bento")) + "{grid-column:span 2}" +
    // stagger: every middle card steps down
    each(GRIDS.split(",").map(function (s) { return s + ">:nth-child(3n+2)"; }).join(","), g("cards", "stagger")) + "{transform:translateY(clamp(24px,3vw,48px))}" +
    each(GRIDS, g("cards", "stagger")) + "{padding-bottom:clamp(24px,3vw,48px)}" +
    // rail: a sideways row that scrolls (and snaps)
    each(RAIL, g("cards", "rail")) + "{display:grid!important;grid-auto-flow:column;grid-template-columns:none!important;grid-auto-columns:minmax(280px,31%);overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;padding-bottom:14px;scrollbar-width:thin}" +
    each(RAIL.split(",").map(function (s) { return s + ">*"; }).join(","), g("cards", "rail")) + "{scroll-snap-align:start}" +
    // rows: one item per line, editorial (no boxes)
    each(ROWS, g("cards", "rows")) + "{grid-template-columns:minmax(0,1fr)!important;gap:0!important}" +
    each(ROWS.split(",").map(function (s) { return s + ">*"; }).join(","), g("cards", "rows")) + "{background:transparent!important;border:0!important;border-top:1px solid var(--line)!important;border-radius:0!important;box-shadow:none!important;padding:clamp(22px,2.6vw,34px) 0!important;transform:none!important}" +
    END);

  /* ---- flow ---- */
  css.push(MQ + each(HERO.split(",").map(function (s) { return s + ">:first-child"; }).join(","), g("flow", "mirror")) + "{order:2}" +
    each(TWO.split(",").map(function (s) { return s + ">:first-child"; }).join(","), g("flow", "mirror")) + "{order:2}" +
    each(TWO.split(",").map(function (s) { return "main>section:nth-of-type(even) " + s + ">:first-child"; }).join(","), g("flow", "zigzag")) + "{order:2}" +
    // with titles in a side column, every other section puts that column on the right
    each("main>section:nth-of-type(even)>.wrap:not(.faq-grid):has(>:is(.sh,.sec-h)+*)", g("flow", "zigzag") + "[data-dna-head=side]") + "{grid-template-columns:minmax(0,1fr) minmax(200px,.3fr)}" +
    each("main>section:nth-of-type(even)>.wrap:not(.faq-grid):has(>:is(.sh,.sec-h)+*)>:is(.sh,.sec-h)", g("flow", "zigzag") + "[data-dna-head=side]") + "{grid-column:2;text-align:right}" +
    each("main>section:nth-of-type(even)>.wrap:not(.faq-grid):has(>:is(.sh,.sec-h)+*)>:not(.sh):not(.sec-h)", g("flow", "zigzag") + "[data-dna-head=side]") + "{grid-column:1;grid-row:1}" +
    each("main>section:nth-of-type(even) :is(.sh,.sec-h)", g("flow", "zigzag") + "[data-dna-head=top]") + "{margin-left:auto;text-align:right;justify-content:flex-end}" + END);

  /* ---- pictures ---- */
  css.push(each(PICS, g("pics", "round")) + "{border-radius:clamp(18px,2.4vw,32px)!important}" + each(".people img", g("pics", "round")) + "{border-radius:50%!important;aspect-ratio:1;object-fit:cover}");
  css.push(each(PORTRAIT, g("pics", "arch")) + "{border-radius:999px 999px clamp(10px,1.4vw,18px) clamp(10px,1.4vw,18px)!important}" + each(".cases img,.sp-grid img,.ev-grid img,.of-grid img,.pgrid img,.sec .grid img,.sec .cats img", g("pics", "arch")) + "{border-radius:clamp(60px,9vw,140px) clamp(60px,9vw,140px) 8px 8px!important}");
  css.push(each(PICS, g("pics", "slant")) + "{clip-path:polygon(0 0,100% 5%,100% 100%,0 95%);border-radius:0!important}");
  css.push(each(PICS, g("pics", "square")) + "{border-radius:0!important}");

  /* ---- rhythm ---- */
  var pad = { airy: "clamp(96px,12vw,176px)", dense: "clamp(40px,5vw,64px)" };
  ["airy", "dense"].forEach(function (k) {
    css.push(each("main>section:not(.hero)", g("rhythm", k)) + "{--sec:" + pad[k] + "}" + each("main>section.sec:not(.hero)", g("rhythm", k)) + "{padding-block:" + pad[k] + "}");
  });
  css.push(each("main>section:not(.hero):nth-of-type(odd)", g("rhythm", "bigsmall")) + "{--sec:" + pad.airy + "}" + each("main>section:not(.hero):nth-of-type(even)", g("rhythm", "bigsmall")) + "{--sec:" + pad.dense + "}" +
    each("main>section.sec:not(.hero):nth-of-type(odd)", g("rhythm", "bigsmall")) + "{padding-block:" + pad.airy + "}" + each("main>section.sec:not(.hero):nth-of-type(even)", g("rhythm", "bigsmall")) + "{padding-block:" + pad.dense + "}");

  /* ---- edges ---- */
  css.push(each(SEC, g("edge", "panels")) + "{margin:0 clamp(8px,2vw,28px) clamp(8px,1.4vw,18px);border-radius:clamp(18px,2.6vw,34px);overflow:clip}" +
    each(SEC + ":not(.band):not(.cta)", g("edge", "panels")) + "{background:color-mix(in srgb,var(--surface,#fff) 72%,var(--bg,#fff))}");
  css.push(MQ + each("main>:is(.hero,#hero)+section", g("edge", "overlap")) + "{position:relative;z-index:2;margin:calc(-1 * clamp(36px,5vw,80px)) clamp(16px,3vw,56px) 0;border-radius:clamp(20px,2.4vw,32px);background:var(--surface,#fff);box-shadow:0 34px 70px -44px rgb(0 0 0/.45)}" +
    each("main>:is(.hero,#hero)", g("edge", "overlap")) + "{padding-bottom:calc(clamp(40px,7vw,88px) + clamp(36px,5vw,80px))}" + END);
  css.push(each(BAND, g("edge", "curve")) + "{border-radius:clamp(32px,5vw,72px) clamp(32px,5vw,72px) 0 0}" +
    each("main>.sec:nth-of-type(even)", g("edge", "curve")) + "{background:color-mix(in srgb,var(--surface,#fff) 70%,var(--bg,#fff))}");
  css.push(each(BAND, g("edge", "slant")) + "{clip-path:polygon(0 clamp(14px,2.6vw,40px),100% 0,100% calc(100% - clamp(14px,2.6vw,40px)),0 100%);padding-block:calc(var(--sec,clamp(56px,8vw,96px)) + clamp(14px,2.6vw,40px))}" +
    each("main>.sec:nth-of-type(even)", g("edge", "slant")) + "{background:color-mix(in srgb,var(--surface,#fff) 70%,var(--bg,#fff))}");

  /* ---- marks ---- */
  css.push(R + " main{counter-reset:dna}" + R + "[data-dna-mark=index] " + SEC + "{counter-increment:dna}" +
    each(".sh :is(h2,.h2)::before,.sec-h :is(h2,.h2)::before,.sec>.wrap>.head :is(h2,.h2)::before", g("mark", "index") + ":not([data-shead=number])") +
    "{content:counter(dna,decimal-leading-zero);display:block;margin-bottom:.6em;font:700 13px/1 var(--fb,inherit);letter-spacing:.14em;color:var(--c1t,var(--c1,var(--accent,currentColor)))}");
  css.push(each(HEAD, g("mark", "rule")) + "{border-top:2px solid var(--text,currentColor);padding-top:clamp(14px,1.6vw,22px)}");

  // Reduced motion: nothing here moves, but a stepped card shouldn't jump while the page reflows.
  css.push("@media (prefers-reduced-motion:reduce){" + R + " *{scroll-behavior:auto}}");

  var st = document.createElement("style"); st.id = "site-dna"; st.textContent = css.join("\n");
  (document.head || document.documentElement).appendChild(st);
  window.SiteDNA = { genes: ["head", "cards", "flow", "pics", "rhythm", "edge", "mark"] };
})();
