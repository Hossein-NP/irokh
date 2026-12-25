/* Home page: product sections are rendered from the catalogue (same cards as the shop: cart, wishlist, compare, details link). */
(function () {
  "use strict";
  var P = window.BRANCY_PRODUCTS || [], S = window.BrancySearch;
  var best = document.getElementById("home-best"), fresh = document.getElementById("home-new");
  if (!S || (!best && !fresh)) return;
  function cards(list) { return list.map(function (p) { return S.cardHtml(p, "").replace(/class="col-6 col-lg-4[^"]*"/, 'class="col-6 col-lg-3 mb-4 mb-sm-8"'); }).join(""); }
  function fill(el, list) {
    if (!el) return; el.innerHTML = cards(list);
    el.querySelectorAll("img").forEach(function (i) { i.loading = "lazy"; i.decoding = "async"; });
    if (window.BrancyCart) window.BrancyCart.enhance(el); if (window.BrancyWish) window.BrancyWish.paint(el);
  }
  function boot() {
    var inStock = P.filter(function (p) { return p.stock > 0; });
    var top = inStock.slice().sort(function (a, b) { return b.reviews - a.reviews; }).slice(0, 8), used = {};
    top.forEach(function (p) { used[p.id] = 1; });
    fill(best, top);
    var fresh4 = P.filter(function (p) { return p.isNew && !used[p.id]; });                 /* no product shown twice on the page */
    if (fresh4.length < 4) fresh4 = fresh4.concat(P.filter(function (p) { return !used[p.id] && fresh4.indexOf(p) < 0 && p.stock > 0; }));
    fill(fresh, fresh4.slice(0, 4));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
