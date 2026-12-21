/* Compare page: side-by-side table for up to 4 products. */
(function () {
  "use strict";
  var root = document.getElementById("cp-root"); if (!root) return;
  var P = window.BRANCY_PRODUCTS || [], BY = {}; P.forEach(function (p) { BY[p.id] = p; });
  var FA = "۰۱۲۳۴۵۶۷۸۹", CMP = window.BrancyCompare, C = window.BrancyCart, onlyDiff = false;
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function money(n) { return faNum(Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "٬")); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m, t) { if (window.__brancyToast) window.__brancyToast(m, t); }
  function stars(r) { var h = "", f = Math.floor(r), half = r - f >= .5; for (var i = 0; i < 5; i++) h += '<i class="fa ' + (i < f ? "fa-star" : i === f && half ? "fa-star-half-o" : "fa-star-o") + '"></i>'; return h; }

  function rows(items) {
    var minP = Math.min.apply(null, items.map(function (p) { return p.price; })), maxR = Math.max.apply(null, items.map(function (p) { return p.rating; }));
    var R = [
      { k: "قیمت", v: function (p) { return money(p.price) + " تومان" + (p.old ? '<del>' + money(p.old) + "</del>" : ""); }, best: function (p) { return items.length > 1 && p.price === minP; }, raw: function (p) { return p.price; } },
      { k: "امتیاز", v: function (p) { return '<span class="cp-stars">' + stars(p.rating) + "</span> " + faNum(p.rating.toFixed(1).replace(".", "٫")) + " (" + faNum(p.reviews) + " نظر)"; }, best: function (p) { return items.length > 1 && p.rating === maxR; }, raw: function (p) { return p.rating; } },
      { k: "برند", v: function (p) { return esc(p.brand); }, raw: function (p) { return p.brand; } },
      { k: "دسته‌بندی", v: function (p) { return esc(p.category); }, raw: function (p) { return p.category; } },
      { k: "موجودی", v: function (p) { return p.stock < 1 ? '<b class="cp-out">ناموجود</b>' : p.stock <= 5 ? "تنها " + faNum(p.stock) + " عدد" : "موجود"; }, raw: function (p) { return p.stock < 1 ? 0 : p.stock <= 5 ? 1 : 2; } },
      { k: "تخفیف", v: function (p) { return p.old ? faNum(Math.round((1 - p.price / p.old) * 100)) + "٪" : "—"; }, raw: function (p) { return p.old ? Math.round((1 - p.price / p.old) * 100) : 0; } }
    ];
    var labels = [], map = {};
    items.forEach(function (p) { window.BRANCY_SPECS(p).forEach(function (s) { if (!map[s[0]]) { map[s[0]] = {}; labels.push(s[0]); } map[s[0]][p.id] = s[1]; }); });
    labels.forEach(function (l) { R.push({ k: l, v: function (p) { return map[l][p.id] != null ? esc(map[l][p.id]) : "—"; }, raw: function (p) { return map[l][p.id] == null ? "—" : map[l][p.id]; } }); });
    return R;
  }

  function render() {
    var ids = CMP.list(), items = ids.map(function (i) { return BY[i]; });
    if (items.length < 1) { root.innerHTML = '<div class="wl-empty"><i class="fa fa-exchange"></i><h3>محصولی برای مقایسه انتخاب نشده</h3><p>در فروشگاه روی آیکون مقایسه‌ی محصولات بزنید (حداکثر ' + faNum(CMP.max) + ' محصول).</p><a class="nf-btn nf-btn-primary" href="product.html"><i class="fa fa-shopping-bag"></i> رفتن به فروشگاه</a></div>'; return; }
    var R = rows(items), h = '<div class="cp-bar"><label class="cp-diff"><input type="checkbox" id="cp-diff"' + (onlyDiff ? " checked" : "") + '> فقط تفاوت‌ها</label>' +
      (items.length < CMP.max ? '<a class="nf-btn" href="product.html"><i class="fa fa-plus"></i> افزودن محصول</a>' : "") + '<button type="button" class="nf-btn" data-clear><i class="fa fa-trash-o"></i> پاک کردن همه</button></div>';
    if (items.length < 2) h += '<p class="cp-hint">برای دیدن تفاوت‌ها، حداقل یک محصول دیگر اضافه کنید.</p>';
    h += '<div class="cp-scroll"><table class="cp-table"><thead><tr><th></th>' + items.map(function (p) {
      var out = p.stock < 1;
      return '<td class="cp-head"><button type="button" class="cp-rm" data-rm="' + p.id + '" aria-label="حذف"><i class="fa fa-times"></i></button><a href="product-details.html?id=' + p.id + '"><img src="assets/images/' + p.img + '" alt="' + esc(p.name) + '"></a>' +
        '<a class="cp-name" href="product-details.html?id=' + p.id + '">' + esc(p.name) + '</a><button type="button" class="nf-btn nf-btn-primary" data-add="' + p.id + '"' + (out ? " disabled" : "") + ">" + (out ? "ناموجود" : "افزودن به سبد") + "</button></td>"; }).join("") + "</tr></thead><tbody>";
    R.forEach(function (r) {
      var vals = items.map(function (p) { return String(r.raw(p)); }), same = vals.every(function (v) { return v === vals[0]; });
      if (onlyDiff && same && items.length > 1) return;
      h += '<tr class="' + (same && items.length > 1 ? "is-same" : "") + '"><th scope="row">' + r.k + "</th>" + items.map(function (p) { return '<td class="' + (r.best && r.best(p) ? "is-best" : "") + '">' + r.v(p) + "</td>"; }).join("") + "</tr>";
    });
    root.innerHTML = h + "</tbody></table></div>";
  }
  root.addEventListener("click", function (e) {
    var rm = e.target.closest("[data-rm]"), ad = e.target.closest("[data-add]");
    if (rm) { CMP.remove(Number(rm.getAttribute("data-rm"))); }
    else if (ad) { var r = C.add(Number(ad.getAttribute("data-add")), 1); toast(r.ok ? "به سبد خرید اضافه شد." : r.message, r.ok ? "ok" : "warn"); }
    else if (e.target.closest("[data-clear]")) { CMP.clear(); }
  });
  root.addEventListener("change", function (e) { if (e.target.id === "cp-diff") { onlyDiff = e.target.checked; render(); } });
  document.addEventListener("brancy:compare", render);
  render();
})();
