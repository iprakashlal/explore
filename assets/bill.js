/* A bill as a real PDF file, made in the browser with no library (assets/bill.js).
   window.SiteBill.pdf({ file, shop: { name, lines[] }, title, no, date, status, to[], rows[{ name, qty, amount }],
     text[], totals[[label, value]], total: [label, value], foot[], toLabel?, qr?: rows of 0/1 (a ticket's code to scan) })
     → true when the file was downloaded.
   One A4 page (more are added when the list is long), Helvetica. It writes Latin letters only: when a name or address
   uses another script it returns false, so the caller can fall back to its printable page. */
(function () {
  "use strict";
  // Helvetica's widths (thousandths of the size) for the characters 32 to 126; anything else counts as 556.
  var W = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  var SWAP = { "\u20B9": "Rs. ", "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u2022": "-", "\u00A0": " ", "\u202F": " ", "\u2009": " ", "\u20AC": "EUR ", "\u2713": "", "\u2192": "->" };
  /** Text as the PDF's fonts can show it; null when it has letters they don't have. */
  function plain(s) {
    var out = String(s == null ? "" : s).replace(/[\u20B9\u2018\u2019\u201C\u201D\u2013\u2014\u2026\u2022\u00A0\u202F\u2009\u20AC\u2713\u2192]/g, function (c) { return SWAP[c]; }).replace(/[\r\t]/g, " ");
    for (var i = 0; i < out.length; i++) if (out.charCodeAt(i) > 255) return null;
    return out;
  }
  function width(s, size, bold) { var w = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); w += c >= 32 && c <= 126 ? W[c - 32] : 556; } return w * size / 1000 * (bold ? 1.07 : 1); }
  function wrap(s, size, max, bold) {
    var lines = [], cur = "";
    String(s).split(/\n/).forEach(function (para) {
      cur = "";
      para.split(/ +/).forEach(function (word) {
        while (width(word, size, bold) > max && word.length > 1) { var n = word.length; while (n > 1 && width(word.slice(0, n), size, bold) > max) n--; if (cur) { lines.push(cur); cur = ""; } lines.push(word.slice(0, n)); word = word.slice(n); }
        var t = cur ? cur + " " + word : word;
        if (width(t, size, bold) > max && cur) { lines.push(cur); cur = word; } else cur = t;
      });
      lines.push(cur);
    });
    return lines;
  }
  var esc = function (s) { return s.replace(/[\\()]/g, "\\$&").replace(/[\x80-\xFF]/g, function (c) { return "\\" + c.charCodeAt(0).toString(8); }); };

  function pdf(d) {
    // every piece of text first: one letter the fonts can't show and the whole bill is left to the printable page
    var bad = false, P = function (s) { var x = plain(s); if (x == null) { bad = true; return ""; } return x; };
    var shop = d.shop || {}, D = { name: P(shop.name), shopLines: (shop.lines || []).filter(Boolean).map(P), title: P(d.title || "Bill"), no: P(d.no), date: P(d.date), status: P(d.status),
      to: (d.to || []).filter(Boolean).map(P), rows: (d.rows || []).map(function (r) { return { name: P(r.name), qty: P(r.qty), amount: P(r.amount) }; }), text: (d.text || []).map(P),
      totals: (d.totals || []).map(function (t) { return [P(t[0]), P(t[1])]; }), total: d.total ? [P(d.total[0]), P(d.total[1])] : null, foot: (d.foot || []).filter(Boolean).map(P) };
    if (bad) return false;

    var PW = 595.28, PH = 841.89, L = 48, R = PW - 48, pages = [], ops = [], y = 0;
    var T = function (s, x, yy, size, bold, grey, right) { if (!s) return; if (right) x -= width(s, size, bold); ops.push((grey ? "0.42 g" : "0.07 g") + " BT /" + (bold ? "F2" : "F1") + " " + size + " Tf " + x.toFixed(2) + " " + yy.toFixed(2) + " Td (" + esc(s) + ") Tj ET"); };
    var rule = function (yy, w, grey) { ops.push((grey ? "0.82 G" : "0.07 G") + " " + w + " w " + L + " " + yy.toFixed(2) + " m " + R + " " + yy.toFixed(2) + " l S"); };
    var page = function () { if (ops.length) pages.push(ops.join("\n")); ops = []; y = PH - 56; };
    var need = function (h) { if (y - h < 56) { page(); } };
    page();
    // head: the shop on the left, the bill's own details on the right
    var top = y; T(D.name, L, y, 18, true); y -= 20;
    D.shopLines.forEach(function (l) { wrap(l, 9.5, 300).forEach(function (x) { T(x, L, y, 9.5, false, true); y -= 13; }); });
    var ry = top; T(D.title, R, ry, 13, true, false, true); ry -= 17; [D.no, D.date, D.status].forEach(function (l) { if (l) { T(l, R, ry, 9.5, false, true, true); ry -= 13; } });
    y = Math.min(y, ry) - 6; rule(y, 1.4); y -= 24;
    // a code to scan (a ticket): rows of 0/1, drawn as squares at the right, beside who it is for
    if (d.qr && d.qr.length) { var qn = d.qr.length, qs = 96 / qn, qx = R - 96, qt = y + 8; ops.push("0 g"); d.qr.forEach(function (row, r) { row.forEach(function (on, c) { if (on) ops.push((qx + c * qs).toFixed(2) + " " + (qt - (r + 1) * qs).toFixed(2) + " " + (qs + 0.05).toFixed(2) + " " + (qs + 0.05).toFixed(2) + " re f"); }); }); var qEnd = qt - 96 - 14; }
    if (D.to.length) { T(P(d.toLabel || "BILLED TO"), L, y, 8, true, true); y -= 15; D.to.forEach(function (l) { wrap(l, 10.5, R - L).forEach(function (x) { T(x, L, y, 10.5); y -= 14.5; }); }); y -= 12; }
    if (d.qr && d.qr.length && y > qEnd) y = qEnd;
    // the items
    var QX = R - 110, hasAmt = D.rows.some(function (r) { return r.amount; }), nameW = (hasAmt ? QX - 40 : R - 60) - L;
    if (D.rows.length) {
      T("ITEM", L, y, 8, true, true); T("QTY", hasAmt ? QX : R, y, 8, true, true, true); if (hasAmt) T("AMOUNT", R, y, 8, true, true, true); y -= 8; rule(y, 0.6, true); y -= 16;
      D.rows.forEach(function (r) {
        var ls = wrap(r.name, 10.5, nameW); need(ls.length * 14 + 12);
        T(r.qty, hasAmt ? QX : R, y, 10.5, false, false, true); if (hasAmt) T(r.amount, R, y, 10.5, false, false, true);
        ls.forEach(function (x) { T(x, L, y, 10.5); y -= 14; }); y -= 4; rule(y + 6, 0.4, true); y -= 8;
      });
    }
    D.text.forEach(function (l) { wrap(l, 10, R - L).forEach(function (x) { need(14); T(x, L, y, 10); y -= 14; }); });
    y -= 6;
    D.totals.forEach(function (t) { need(16); T(t[0], R - 150, y, 10.5, false, true, true); T(t[1], R, y, 10.5, false, false, true); y -= 16; });
    if (D.total) { need(40); y -= 2; rule(y + 8, 1.4); y -= 12; T(D.total[0], L, y, 13, true); T(D.total[1], R, y, 13, true, false, true); y -= 26; }
    D.foot.forEach(function (l) { wrap(l, 9, R - L).forEach(function (x) { need(13); T(x, L, y, 9, false, true); y -= 12.5; }); y -= 4; });
    page();

    // the file: catalog, pages, two fonts, then a page and its content for each sheet
    var objs = [], add = function (s) { objs.push(s); return objs.length; };
    add("<< /Type /Catalog /Pages 2 0 R >>"); add(""); // 2: the page tree, filled in below
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    var kids = [];
    pages.forEach(function (c) { var cn = add("<< /Length " + c.length + " >>\nstream\n" + c + "\nendstream"); kids.push(add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PW + " " + PH + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + cn + " 0 R >>")); });
    objs[1] = "<< /Type /Pages /Kids [" + kids.map(function (k) { return k + " 0 R"; }).join(" ") + "] /Count " + kids.length + " >>";
    var out = "%PDF-1.4\n", offs = [];
    objs.forEach(function (o, i) { offs.push(out.length); out += (i + 1) + " 0 obj\n" + o + "\nendobj\n"; });
    var xref = out.length; out += "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n" + offs.map(function (o) { return ("0000000000" + o).slice(-10) + " 00000 n \n"; }).join("") + "trailer\n<< /Size " + (objs.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    var bytes = new Uint8Array(out.length); for (var i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    var url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" })), a = document.createElement("a");
    a.href = url; a.download = String(d.file || "Bill").replace(/[^\w.-]+/g, "-") + ".pdf"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    return true;
  }
  window.SiteBill = { pdf: pdf };
})();
