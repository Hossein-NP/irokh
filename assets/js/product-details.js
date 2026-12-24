/* Product details page: data comes from window.BRANCY_PRODUCTS, id from ?id=. */
(function () {
  "use strict";
  var root = document.getElementById("pd-root"); if (!root) return;
  var P = window.BRANCY_PRODUCTS || [], FA = "۰۱۲۳۴۵۶۷۸۹";
  var id = parseInt(new URLSearchParams(location.search).get("id"), 10);
  var p = P.filter(function (x) { return x.id === id; })[0] || P[0];
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function latin(s) { return String(s).replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); }); }
  function money(n) { return faNum(Math.round(n).toLocaleString("en-US").replace(/,/g, "٬")); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function stars(r) { var h = "", f = Math.floor(r), half = r - f >= 0.5; for (var i = 0; i < 5; i++) h += '<i class="fa ' + (i < f ? "fa-star" : i === f && half ? "fa-star-half-o" : "fa-star-o") + '"></i>'; return h; }
  function toast(m, t) { if (window.__brancyToast) window.__brancyToast(m, t); }
  var cart = window.BrancyCart, wish = window.BrancyWish;

  var MAIN = { 1: 1, 7: 1, 8: 1 };   /* serums use the dropper-bottle photo */
  var mainImg = MAIN[p.id] ? "assets/images/shop/product-details/1.webp" : "assets/images/" + p.img;
  var SPEC = window.BRANCY_SPECS(p);
  var spec = [["برند", p.brand], ["دسته‌بندی", p.category]].concat(SPEC, [["کشور سازنده", "ایران"], ["کد کالا", "BR-" + faNum(1000 + p.id)]]);
  var off = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
  var out = (p.stock || 0) < 1;

  document.title = p.name + " | فروشگاه برنسی";
  document.getElementById("pd-crumb").textContent = p.name;

  var RK = "brancy_reviews_" + p.id, SEED = [
    { n: "سارا م.", i: 1, r: 5, t: "بافتش خیلی سبک بود و بعد از دو هفته استفاده تفاوتش رو حس کردم. بسته‌بندی هم تمیز و سالم رسید.", d: "۲ هفته پیش" },
    { n: "نیلوفر ک.", i: 2, r: 4, t: "کیفیت خوبیه و بوی آزاردهنده نداره. فقط ای کاش حجمش کمی بیشتر بود.", d: "۱ ماه پیش" },
    { n: "امیرحسین ر.", i: 3, r: 5, t: "برای همسرم گرفتم و راضی بود. ارسال هم سریع انجام شد، حتماً دوباره خرید می‌کنم.", d: "۲ ماه پیش" }
  ];
  function myReviews() { try { return JSON.parse(localStorage.getItem(RK)) || []; } catch (e) { return []; } }
  var rating = 0;

  root.innerHTML =
    '<div class="row product-details"><div class="col-lg-6"><div class="product-details-thumb"><img src="' + mainImg + '" width="570" height="693" alt="' + esc(p.name) + '">' + ((p.isNew || off) ? '<div class="pd-flags">' + (p.isNew ? '<span class="pd-tag pd-tag-new">جدید</span>' : "") + (off ? '<span class="pd-tag pd-tag-off">' + faNum(off) + "٪ تخفیف</span>" : "") + "</div>" : "") + "</div></div>" +
    '<div class="col-lg-6"><div class="product-details-content"><h5 class="product-details-collection">' + esc(p.brand) + " · " + esc(p.category) + "</h5>" +
    '<h1 class="product-details-title">' + esc(p.name) + "</h1>" +
    '<div class="product-details-review"><div class="product-review-icon">' + stars(p.rating) + '</div><button type="button" class="product-review-show" id="pd-goto-reviews"><span id="pd-rc">' + faNum(p.reviews) + "</span> نظر</button></div>" +
    '<p class="pd-desc">' + esc(p.desc || "") + "</p>" +
    '<ul class="pd-points"><li><i class="fa fa-check"></i> اصالت و سلامت فیزیکی کالا تضمین می‌شود</li><li><i class="fa fa-truck"></i> ارسال رایگان برای خرید بالای ۲٬۰۰۰٬۰۰۰ تومان</li><li><i class="fa fa-undo"></i> ۷ روز مهلت مرجوعی</li></ul>' +
    '<div class="pd-stock ' + (out ? "is-out" : p.stock <= 5 ? "is-low" : "is-ok") + '">' + (out ? "ناموجود" : p.stock <= 5 ? "تنها " + faNum(p.stock) + " عدد باقی مانده" : "موجود در انبار") + "</div>" +
    '<div class="pd-buy"><div class="pd-price-row"><h4 class="price">' + money(p.price) + " <small>تومان</small></h4>" + (p.old ? '<del class="pd-old">' + money(p.old) + "</del>" : "") + "</div>" +
    '<div class="pd-btn-row"><div class="pd-qty" role="group" aria-label="تعداد"><button type="button" id="pd-minus" aria-label="کم کردن">−</button><input id="pd-qty" type="text" inputmode="numeric" value="۱" aria-label="تعداد"' + (out ? " disabled" : "") + '><button type="button" id="pd-plus" aria-label="زیاد کردن">+</button></div>' +
    '<button type="button" class="btn pd-add" id="pd-add"' + (out ? " disabled" : "") + '><i class="fa fa-shopping-basket"></i> ' + (out ? "ناموجود" : "افزودن به سبد") + "</button>" +
    '<button type="button" class="pd-icon-btn btn-wishlist" id="pd-wish" aria-label="افزودن به علاقه‌مندی‌ها" title="علاقه‌مندی"><i class="fa fa-heart-o"></i></button>' +
    '<button type="button" class="pd-icon-btn pd-compare-btn pd-cmp-icon" data-compare-id="' + p.id + '" aria-label="افزودن به مقایسه" title="مقایسه"><i class="fa fa-exchange"></i><span></span></button></div>' +
    ((window.BRANCY_SHADES && window.BRANCY_SHADES[p.id]) || p.category === "رژ لب" ? '<button type="button" class="pd-tryon-btn" id="pd-tryon"><i class="fa fa-magic"></i> امتحان کن روی صورت من <span>جدید</span></button>' : "") + "</div></div></div></div>" +
    '<div class="row" id="pd-tabs-row"><div class="col-lg-7"><div class="nav product-details-nav" role="tablist"><button class="nav-link" id="specification-tab" data-bs-toggle="tab" data-bs-target="#specification" type="button" role="tab" aria-controls="specification" aria-selected="false">مشخصات</button><button class="nav-link active" id="review-tab" data-bs-toggle="tab" data-bs-target="#review" type="button" role="tab" aria-controls="review" aria-selected="true">نظرات کاربران</button></div>' +
    '<div class="tab-content"><div class="tab-pane" id="specification" role="tabpanel" aria-labelledby="specification-tab"><ul class="product-details-info-wrap">' + spec.map(function (s) { return "<li><span>" + esc(s[0]) + "</span><p>" + esc(s[1]) + "</p></li>"; }).join("") + "</ul><p>" + esc(p.desc || "") + '</p></div><div class="tab-pane fade show active" id="review" role="tabpanel" aria-labelledby="review-tab"><div id="pd-reviews"></div></div></div></div>' +
    '<div class="col-lg-5"><div class="product-reviews-form-wrap"><h4 class="product-form-title">دیدگاه خود را بنویسید</h4><div class="product-reviews-form"><form id="pd-form" novalidate>' +
    '<div class="form-input-item"><textarea class="form-control" name="text" placeholder="نظر خود را درباره‌ی این محصول بنویسید" maxlength="1000" aria-label="نظر"></textarea><div class="pd-err"></div></div>' +
    '<div class="form-input-item"><input class="form-control" type="text" name="name" placeholder="نام و نام خانوادگی" aria-label="نام"><div class="pd-err"></div></div>' +
    '<div class="form-input-item"><input class="form-control pd-ltr" type="email" name="email" placeholder="ایمیل (اختیاری)" aria-label="ایمیل"><div class="pd-err"></div></div>' +
    '<div class="form-input-item"><div class="pd-rate"><span class="title">امتیاز شما</span><div class="pd-stars" id="pd-stars" role="radiogroup" aria-label="امتیاز">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" role="radio" aria-checked="false" data-v="' + n + '" aria-label="' + faNum(n) + ' ستاره"><i class="fa fa-star-o"></i></button>'; }).join("") + '</div></div><div class="pd-err" id="pd-rate-err"></div>' +
    '<div class="reviews-form-checkbox"><input class="form-check-input" type="checkbox" id="pd-anon"><label class="form-check-label" for="pd-anon">نظر به‌صورت ناشناس نمایش داده شود.</label></div></div>' +
    '<div class="form-input-item mb-0"><button type="submit" class="btn">ثبت دیدگاه</button></div></form></div></div></div></div>';

  /* related */
  var rel = P.filter(function (x) { return x.id !== p.id; }).sort(function (a, b) { return (b.category === p.category) - (a.category === p.category) || b.rating - a.rating; }).slice(0, 4);
  document.getElementById("pd-related").innerHTML = rel.map(function (r) {
    return '<div class="col-6 col-lg-3 mb-4 mb-sm-8"><div class="product-item product-st2-item" data-product-id="' + r.id + '"><div class="product-thumb"><a class="d-block" href="product-details.html?id=' + r.id + '"><img src="assets/images/' + r.img + '" width="370" height="450" alt="' + esc(r.name) + '"></a>' + (r.isNew ? '<span class="flag-new">جدید</span>' : "") +
      '<div class="product-action"><button type="button" class="product-action-btn action-btn-quick-view" data-bs-toggle="modal" data-bs-target="#action-QuickViewModal"><i class="fa fa-expand"></i></button><button type="button" class="product-action-btn action-btn-cart"><span>افزودن به سبد</span></button><button type="button" class="product-action-btn action-btn-wishlist"><i class="fa fa-heart-o"></i></button></div></div>' +
      '<div class="product-info"><div class="product-rating"><div class="rating">' + stars(r.rating) + '</div><div class="reviews">' + faNum(r.reviews) + ' نظر</div></div><h4 class="title"><a href="product-details.html?id=' + r.id + '">' + esc(r.name) + '</a></h4><div class="prices"><span class="price">' + money(r.price) + " <small>تومان</small></span>" + (r.old ? '<span class="price-old">' + money(r.old) + "</span>" : "") + "</div></div></div></div>";
  }).join("");
  if (cart) cart.enhance(document.getElementById("pd-related"));
  if (wish) wish.paint(document.getElementById("pd-related"));

  /* reviews list */
  function drawReviews() {
    var mine = myReviews().slice().reverse(), all = mine.map(function (m) { return { n: m.n, img: null, r: m.r, t: m.t, d: "همین حالا" }; }).concat(SEED.map(function (s) { return { n: s.n, img: "assets/images/shop/product-details/comment" + s.i + ".webp", r: s.r, t: s.t, d: s.d }; }));
    document.getElementById("pd-rc").textContent = faNum(p.reviews + mine.length);
    document.getElementById("pd-reviews").innerHTML = all.map(function (x, i) {
      return '<div class="product-review-item' + (i === all.length - 1 ? " mb-0" : "") + '"><div class="product-review-top"><div class="product-review-thumb">' + (x.img ? '<img src="' + x.img + '" alt="">' : '<span class="pd-av">' + esc(x.n.charAt(0)) + "</span>") + '</div><div class="product-review-content"><span class="product-review-name">' + esc(x.n) + '</span><span class="product-review-designation">' + x.d + '</span><div class="product-review-icon">' + stars(x.r) + '</div></div></div><p class="desc">' + esc(x.t) + "</p></div>";
    }).join("") + '<p class="pd-more">نمایش ' + faNum(all.length) + " نظر از " + faNum(p.reviews + mine.length) + " نظر ثبت‌شده</p>";
  }
  drawReviews();

  /* actions */
  var qtyEl = document.getElementById("pd-qty");
  function qty() { return Math.max(1, Math.min(10, parseInt(latin(qtyEl.value), 10) || 1)); }
  function setQ(n) { qtyEl.value = faNum(Math.max(1, Math.min(Math.min(10, p.stock || 1), n))); }
  document.getElementById("pd-minus").addEventListener("click", function () { setQ(qty() - 1); });
  document.getElementById("pd-plus").addEventListener("click", function () { setQ(qty() + 1); });
  qtyEl.addEventListener("change", function () { setQ(qty()); });
  document.getElementById("pd-add").addEventListener("click", function () {
    var r = cart.add(p.id, qty()); toast(r.ok ? (r.message || "به سبد خرید اضافه شد.") : r.message, r.ok ? "ok" : "warn");
  });
  var tb = document.getElementById("pd-tryon");
  if (tb) { ["pointerenter", "touchstart", "focus"].forEach(function (ev) { tb.addEventListener(ev, function () { if (window.BrancyTryOn) window.BrancyTryOn.preload(); }, { once: true, passive: true }); }); }
  if (tb) tb.addEventListener("click", function () { window.BrancyTryOn ? window.BrancyTryOn.open(p) : toast("بارگذاری ابزار هنوز تمام نشده است.", "warn"); });
  var wb = document.getElementById("pd-wish");
  function paintW() { var on = wish && wish.has(p.id); wb.classList.toggle("is-wished", !!on); wb.firstChild.className = "fa " + (on ? "fa-heart" : "fa-heart-o"); }
  wb.addEventListener("click", function () { var on = wish.toggle(p.id); if (on === null) return; paintW(); }); paintW();
  document.addEventListener("brancy:wishlist", paintW);
  document.getElementById("pd-goto-reviews").addEventListener("click", function () {
    var t = document.getElementById("review-tab"); if (window.bootstrap) bootstrap.Tab.getOrCreateInstance(t).show();
    document.getElementById("pd-tabs-row").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* review form */
  var form = document.getElementById("pd-form"), sess = null;
  try { sess = JSON.parse(localStorage.getItem("brancy_session")); } catch (e) {}
  if (sess && sess.name) form.elements.name.value = sess.name;
  var starBtns = [].slice.call(document.querySelectorAll("#pd-stars button"));
  function paintS(n) { starBtns.forEach(function (b) { var on = +b.getAttribute("data-v") <= n; b.firstChild.className = "fa " + (on ? "fa-star" : "fa-star-o"); b.setAttribute("aria-checked", +b.getAttribute("data-v") === rating ? "true" : "false"); }); }
  starBtns.forEach(function (b) {
    b.addEventListener("click", function () { rating = +b.getAttribute("data-v"); paintS(rating); document.getElementById("pd-rate-err").textContent = ""; });
    b.addEventListener("mouseenter", function () { paintS(+b.getAttribute("data-v")); });
  });
  document.getElementById("pd-stars").addEventListener("mouseleave", function () { paintS(rating); });
  function err(n, m) { var el = form.elements[n]; if (!el) return; el.classList.toggle("is-bad", !!m); el.parentNode.querySelector(".pd-err").textContent = m || ""; }
  form.addEventListener("input", function (e) { if (e.target.name) err(e.target.name, ""); });
  form.addEventListener("submit", function (e) {
    e.preventDefault(); var v = form.elements, ok = true;
    ["text", "name", "email"].forEach(function (n) { err(n, ""); });
    if (v.text.value.trim().length < 10) { err("text", "نظر باید حداقل ۱۰ نویسه باشد."); ok = false; }
    if (v.name.value.trim().length < 3 && !document.getElementById("pd-anon").checked) { err("name", "نام خود را وارد کنید یا گزینه‌ی ناشناس را بزنید."); ok = false; }
    if (v.email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.value.trim())) { err("email", "ایمیل معتبر نیست."); ok = false; }
    if (!rating) { document.getElementById("pd-rate-err").textContent = "امتیاز خود را انتخاب کنید."; ok = false; }
    if (!ok) return;
    var l = myReviews(); l.push({ n: document.getElementById("pd-anon").checked ? "کاربر ناشناس" : v.name.value.trim(), r: rating, t: v.text.value.trim(), at: Date.now() });
    try { localStorage.setItem(RK, JSON.stringify(l)); } catch (x) {}   /* BACKEND: POST /api/products/:id/reviews */
    v.text.value = ""; rating = 0; paintS(0); drawReviews(); toast("دیدگاه شما ثبت شد. ممنون!", "ok");
    document.getElementById("review").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
})();
