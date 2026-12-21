/* Brancy shop page (product.html): grid + right sidebar (search, price, categories, tags).
   Filters live in the URL: ?q= &cat= &tag= &min= &max= &page= */
(function () {
  "use strict";
  var P = window.BRANCY_PRODUCTS || [], S = window.BrancySearch;
  var root = document.getElementById("shop-results"); if (!root || !S) return;
  var FA = "۰۱۲۳۴۵۶۷۸۹", PER = 9;
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function money(n) { return faNum(Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var TAGS = ["آبرسان", "ضدآفتاب", "رژ لب", "سرم", "ضدلک", "مات", "مو", "ویتامین", "پوست چرب", "کرم"];
  var prices = P.map(function (p) { return p.price; }), PMIN = Math.floor(Math.min.apply(null, prices) / 10000) * 10000, PMAX = Math.ceil(Math.max.apply(null, prices) / 10000) * 10000;
  var u = new URLSearchParams(location.search);
  var st = { q: (u.get("q") || "").trim(), cat: u.get("cat") || "", tag: u.get("tag") || "",
    min: Math.max(PMIN, parseInt(u.get("min"), 10) || PMIN), max: Math.min(PMAX, parseInt(u.get("max"), 10) || PMAX), page: Math.max(1, parseInt(u.get("page"), 10) || 1) };

  function url(over) {
    var o = Object.assign({}, st, over), q = new URLSearchParams();
    if (o.q) q.set("q", o.q); if (o.cat) q.set("cat", o.cat); if (o.tag) q.set("tag", o.tag);
    if (o.min > PMIN) q.set("min", o.min); if (o.max < PMAX) q.set("max", o.max); if (o.page > 1) q.set("page", o.page);
    var s = q.toString(); return "product.html" + (s ? "?" + s : "");
  }
  function ids(list) { var m = {}; list.forEach(function (r) { m[r.p.id] = 1; }); return m; }
  function filtered(skipCat) {
    var list = S.search(st.q);
    if (st.tag) { var t = ids(S.search(st.tag)); list = list.filter(function (r) { return t[r.p.id]; }); }
    list = list.filter(function (r) { return r.p.price >= st.min && r.p.price <= st.max && (skipCat || !st.cat || r.p.category === st.cat); });
    if (!st.q) list.sort(function (a, b) { return (b.p.isNew - a.p.isNew) || b.p.rating - a.p.rating; });
    return list;
  }

  function sidebar() {
    var cats = {}, base = filtered(true);
    base.forEach(function (r) { cats[r.p.category] = (cats[r.p.category] || 0) + 1; });
    var ul = document.getElementById("shop-cats");
    ul.innerHTML = '<li><a href="' + url({ cat: "", page: 1 }) + '"' + (!st.cat ? ' class="is-on"' : "") + ">همه محصولات <span>(" + faNum(base.length) + ")</span></a></li>" +
      Object.keys(cats).map(function (c) { return '<li><a href="' + url({ cat: c, page: 1 }) + '"' + (st.cat === c ? ' class="is-on"' : "") + ">" + esc(c) + " <span>(" + faNum(cats[c]) + ")</span></a></li>"; }).join("");
    document.getElementById("shop-tags").innerHTML = TAGS.filter(function (t) { return S.search(t).length; }).map(function (t) {
      return '<li><a href="' + url({ tag: st.tag === t ? "" : t, page: 1 }) + '"' + (st.tag === t ? ' class="is-on"' : "") + ">" + esc(t) + "</a></li>"; }).join("");
    var f = document.getElementById("shop-search"); f.value = st.q;
  }

  function priceUi() {
    var a = document.getElementById("pf-min"), b = document.getElementById("pf-max"), la = document.getElementById("pf-lmin"), lb = document.getElementById("pf-lmax"), fill = document.getElementById("pf-fill");
    [a, b].forEach(function (e) { e.min = PMIN; e.max = PMAX; e.step = 10000; });
    a.value = st.min; b.value = st.max;
    function show() {
      var x = +a.value, y = +b.value; if (x > y) { if (this === a) { x = y; a.value = x; } else { y = x; b.value = y; } }
      la.textContent = money(x) + " تومان"; lb.textContent = money(y) + " تومان";
      fill.style.right = ((x - PMIN) / (PMAX - PMIN) * 100) + "%"; fill.style.left = (100 - (y - PMIN) / (PMAX - PMIN) * 100) + "%";
    }
    a.addEventListener("input", show); b.addEventListener("input", show);
    [a, b].forEach(function (e) { e.addEventListener("change", function () { location.href = url({ min: +a.value, max: +b.value, page: 1 }); }); });
    show();
  }

  function render() {
    var list = filtered(false), total = list.length, pages = Math.max(1, Math.ceil(total / PER)); st.page = Math.min(st.page, pages);
    var slice = list.slice((st.page - 1) * PER, st.page * PER);
    document.getElementById("shop-count").textContent = total ? "نمایش " + faNum(slice.length) + " از " + faNum(total) + " محصول" : "محصولی یافت نشد";
    var title = document.getElementById("shop-title"); title.textContent = st.cat || (st.q ? "نتایج «" + st.q + "»" : "همه محصولات");
    root.innerHTML = slice.map(function (r) { return S.cardHtml(r.p, st.q).replace('class="col-6 col-lg-4 mb-4 mb-sm-8"', 'class="col-6 col-lg-4 col-xl-4 mb-4 mb-sm-8"'); }).join("");
    if (window.BrancyCart) window.BrancyCart.enhance(root); if (window.BrancyWish) window.BrancyWish.paint(root);
    document.getElementById("shop-empty").hidden = total > 0;
    var pg = document.getElementById("shop-pager"); pg.parentNode.hidden = pages < 2;
    var h = '<li class="page-item' + (st.page === 1 ? " disabled" : "") + '"><a class="page-link previous" href="' + url({ page: st.page - 1 }) + '" aria-label="قبلی"><span class="fa fa-chevron-right"></span></a></li>';
    for (var i = 1; i <= pages; i++) h += '<li class="page-item' + (i === st.page ? " active" : "") + '"><a class="page-link" href="' + url({ page: i }) + '">' + faNum(i) + "</a></li>";
    h += '<li class="page-item' + (st.page === pages ? " disabled" : "") + '"><a class="page-link next" href="' + url({ page: st.page + 1 }) + '" aria-label="بعدی"><span class="fa fa-chevron-left"></span></a></li>';
    pg.innerHTML = h;
    var rel = P.slice().sort(function (a, b) { return b.rating - a.rating || b.reviews - a.reviews; }).slice(0, 4);
    document.getElementById("shop-related").innerHTML = rel.map(function (p) { return S.cardHtml(p, "").replace('col-6 col-lg-4', 'col-6 col-lg-3'); }).join("");
    if (window.BrancyCart) window.BrancyCart.enhance(document.getElementById("shop-related")); if (window.BrancyWish) window.BrancyWish.paint(document.getElementById("shop-related"));
  }

  function boot() { sidebar(); priceUi(); render(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
