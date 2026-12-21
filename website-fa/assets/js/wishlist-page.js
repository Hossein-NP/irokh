/* Wishlist page: requires a signed-in user. */
(function () {
  "use strict";
  var root = document.getElementById("wl-root"); if (!root) return;
  var P = window.BRANCY_PRODUCTS || [], BY = {}; P.forEach(function (p) { BY[p.id] = p; });
  var FA = "۰۱۲۳۴۵۶۷۸۹", W = window.BrancyWish, C = window.BrancyCart;
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function money(n) { return faNum(Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "٬")); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m, t) { if (window.__brancyToast) window.__brancyToast(m, t); }
  var s = null; try { s = JSON.parse(localStorage.getItem("brancy_session")); } catch (e) {}
  if (!s) { location.replace("account-login.html?next=product-wishlist.html"); return; }

  function render() {
    var ids = W.list(), items = ids.map(function (id) { return BY[id]; });
    document.getElementById("wl-count").textContent = items.length ? faNum(items.length) + " محصول در علاقه‌مندی‌ها" : "";
    if (!items.length) {
      root.innerHTML = '<div class="wl-empty"><i class="fa fa-heart-o"></i><h3>فهرست علاقه‌مندی‌های شما خالی است</h3><p>روی آیکون قلب محصولات بزنید تا اینجا ذخیره شوند.</p><a class="nf-btn nf-btn-primary" href="product.html"><i class="fa fa-shopping-bag"></i> مشاهده فروشگاه</a></div>'; return;
    }
    var avail = items.filter(function (p) { return p.stock > 0; }).length;
    root.innerHTML = '<div class="wl-bar"><button type="button" class="nf-btn nf-btn-primary" data-all' + (avail ? "" : " disabled") + '><i class="fa fa-cart-plus"></i> افزودن همه‌ی موجودها به سبد</button><button type="button" class="nf-btn" data-clear><i class="fa fa-trash-o"></i> خالی کردن فهرست</button></div>' +
      '<div class="wl-list">' + items.map(function (p) {
        var out = p.stock < 1, cmp = window.BrancyCompare && window.BrancyCompare.has(p.id);
        return '<div class="wl-row' + (out ? " is-out" : "") + '" data-id="' + p.id + '">' +
          '<button type="button" class="wl-rm" data-rm aria-label="حذف"><i class="fa fa-times"></i></button>' +
          '<a class="wl-img" href="product-details.html?id=' + p.id + '"><img src="assets/images/' + p.img + '" alt="' + esc(p.name) + '"></a>' +
          '<div class="wl-info"><div class="wl-brand">' + esc(p.brand) + " · " + esc(p.category) + '</div><a class="wl-name" href="product-details.html?id=' + p.id + '">' + esc(p.name) + "</a>" +
          '<span class="wl-stock ' + (out ? "is-out" : p.stock <= 5 ? "is-low" : "is-ok") + '">' + (out ? "ناموجود" : p.stock <= 5 ? "تنها " + faNum(p.stock) + " عدد باقی مانده" : "موجود در انبار") + "</span></div>" +
          '<div class="wl-price">' + money(p.price) + ' <small>تومان</small>' + (p.old ? '<del>' + money(p.old) + "</del>" : "") + "</div>" +
          '<div class="wl-act"><button type="button" class="nf-btn nf-btn-primary" data-add' + (out ? " disabled" : "") + '>' + (out ? "ناموجود" : "افزودن به سبد") + '</button>' +
          '<button type="button" class="pd-compare-btn wl-cmp' + (cmp ? " is-on" : "") + '" data-compare-id="' + p.id + '"><i class="fa fa-exchange"></i> <span>' + (cmp ? "در مقایسه" : "مقایسه") + "</span></button></div></div>";
      }).join("") + "</div>";
  }
  root.addEventListener("click", function (e) {
    var row = e.target.closest(".wl-row"), id = row && Number(row.getAttribute("data-id"));
    if (e.target.closest("[data-rm]")) { W.toggle(id); toast("از علاقه‌مندی‌ها حذف شد.", "info"); render(); }
    else if (e.target.closest("[data-add]")) { var r = C.add(id, 1); toast(r.ok ? "به سبد خرید اضافه شد." : r.message, r.ok ? "ok" : "warn"); }
    else if (e.target.closest("[data-all]")) { var n = 0; W.list().forEach(function (i) { if (BY[i].stock > 0 && C.add(i, 1).ok) n++; }); toast(n ? faNum(n) + " محصول به سبد اضافه شد." : "محصول موجودی برای افزودن نیست.", n ? "ok" : "warn"); }
    else if (e.target.closest("[data-clear]")) { if (confirm("همه‌ی محصولات از علاقه‌مندی‌ها حذف شوند؟")) { W.list().forEach(function (i) { W.toggle(i); }); render(); } }
  });
  document.addEventListener("brancy:compare", function () { if (window.BrancyCompare) window.BrancyCompare.paint(root); });
  render();
})();
