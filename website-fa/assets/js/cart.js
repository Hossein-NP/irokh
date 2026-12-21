/* Brancy shopping cart (front-end).
   - guest cart in localStorage, merged into the user's cart on login
   - stock limits, max quantity per item, coupons, free-shipping threshold
   - mini cart (offcanvas), header badge, add-to-cart modal, quick view, cart page, checkout page
   Prices are ALWAYS read from window.BRANCY_PRODUCTS, never from the page, so they cannot drift.
   For a real shop the totals must be recalculated on the server before payment. */
(function () {
  "use strict";
  var PRODUCTS = window.BRANCY_PRODUCTS || [];
  var BY_ID = {}; PRODUCTS.forEach(function (p) { BY_ID[p.id] = p; });

  var MAX_QTY = 10;                  // per item
  var FREE_SHIP_FROM = 2000000;      // toman
  var SHIP = { standard: 80000, express: 150000 };
  var COUPONS = {
    BRANCY10: { type: "percent", value: 10, cap: 200000, min: 0,      label: "۱۰٪ تخفیف (حداکثر ۲۰۰٬۰۰۰ تومان)" },
    WELCOME:  { type: "fixed",   value: 100000,           min: 500000, label: "۱۰۰٬۰۰۰ تومان تخفیف برای خرید بالای ۵۰۰٬۰۰۰ تومان" },
    FREESHIP: { type: "ship",    min: 0,                              label: "ارسال رایگان" }
  };

  /* ---------- helpers ---------- */
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function money(n) { return faNum(Math.round(n).toLocaleString("en-US").replace(/,/g, "٬")); }
  function latin(s) { return String(s).replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function read(k, f) { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function session() { return read("brancy_session", null); }
  function cartKey() { var s = session(); return s ? "brancy_cart_" + s.mobile : "brancy_cart_guest"; }
  function limitFor(p) { return Math.max(0, Math.min(MAX_QTY, p.stock)); }

  /* ---------- store ---------- */
  var state = { items: [], coupon: "" };
  var notice = "";                    // message when load() had to fix the cart

  function sanitize(raw) {
    var out = [], changed = false, seen = {};
    (raw.items || []).forEach(function (it) {
      var p = BY_ID[it.id];
      if (!p || seen[it.id]) { changed = true; return; }
      var lim = limitFor(p), q = Math.floor(Number(it.qty) || 0);
      if (lim < 1) { changed = true; return; }                        // out of stock now
      if (q > lim) { q = lim; changed = true; }
      if (q < 1) { changed = true; return; }
      seen[it.id] = 1; out.push({ id: it.id, qty: q });
    });
    return { items: out, coupon: COUPONS[raw.coupon] ? raw.coupon : "", changed: changed };
  }
  function load() {
    var s = sanitize(read(cartKey(), { items: [], coupon: "" }));
    state = { items: s.items, coupon: s.coupon };
    notice = s.changed ? "تعدادی از اقلام سبد به‌دلیل تغییر موجودی به‌روزرسانی شدند." : "";
    if (s.changed) write(cartKey(), state);
  }
  function save() { write(cartKey(), state); render(); }

  function find(id) { for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i]; return null; }
  function count() { return state.items.reduce(function (n, i) { return n + i.qty; }, 0); }

  /** add(id, qty) -> { ok, qty (now in cart), message } */
  function add(id, qty) {
    var p = BY_ID[id]; qty = Math.max(1, Math.floor(qty || 1));
    if (!p) return { ok: false, message: "این محصول پیدا نشد." };
    var lim = limitFor(p);
    if (lim < 1) return { ok: false, message: "این محصول فعلاً ناموجود است." };
    var it = find(id), have = it ? it.qty : 0;
    if (have >= lim) return { ok: false, qty: have, message: lim < MAX_QTY ? "بیشتر از موجودی (" + faNum(lim) + " عدد) نمی‌توانید سفارش دهید." : "حداکثر تعداد مجاز برای هر کالا " + faNum(MAX_QTY) + " عدد است." };
    var next = Math.min(lim, have + qty), capped = have + qty > lim;
    if (it) it.qty = next; else state.items.push({ id: id, qty: next });
    save();
    return { ok: true, qty: next, capped: capped, message: capped ? (lim < MAX_QTY ? "به‌دلیل محدودیت موجودی فقط " : "حداکثر تعداد مجاز " + faNum(MAX_QTY) + " عدد است؛ فقط ") + faNum(next - have) + " عدد اضافه شد." : "" };
  }
  function setQty(id, qty) {
    var it = find(id), p = BY_ID[id]; if (!it || !p) return;
    qty = Math.floor(Number(qty) || 0);
    if (qty < 1) return remove(id);
    var lim = limitFor(p);
    if (qty > lim) { toast(lim < MAX_QTY ? "موجودی این کالا " + faNum(lim) + " عدد است." : "حداکثر تعداد مجاز " + faNum(MAX_QTY) + " عدد است.", "warn"); qty = lim; }
    it.qty = qty; save();
  }
  function remove(id) {
    var it = find(id); if (!it) return;
    var backup = { id: it.id, qty: it.qty };
    state.items = state.items.filter(function (x) { return x.id !== id; });
    save();
    toast("«" + BY_ID[id].name + "» از سبد حذف شد.", "info", { label: "بازگردانی", fn: function () { add(backup.id, backup.qty); } });
  }
  function clear() { state.items = []; state.coupon = ""; save(); }

  /* ---------- totals ---------- */
  function totals(shipMethod) {
    var sub = 0;
    state.items.forEach(function (i) { sub += BY_ID[i.id].price * i.qty; });
    var old = 0; state.items.forEach(function (i) { old += (BY_ID[i.id].old || BY_ID[i.id].price) * i.qty; });
    var c = COUPONS[state.coupon], discount = 0, couponMsg = "", couponOk = false, freeShipCoupon = false;
    if (c) {
      if (sub < c.min) couponMsg = "برای استفاده از این کد، سبد باید حداقل " + money(c.min) + " تومان باشد.";
      else {
        couponOk = true;
        if (c.type === "percent") discount = Math.min(c.cap, Math.round(sub * c.value / 100));
        else if (c.type === "fixed") discount = Math.min(c.value, sub);
        else freeShipCoupon = true;
      }
    }
    var method = shipMethod || "standard", afterDiscount = sub - discount;
    var shipping = sub === 0 ? 0 : (method === "standard" && (afterDiscount >= FREE_SHIP_FROM || freeShipCoupon)) ? 0 : (freeShipCoupon && method === "express" ? SHIP.express - SHIP.standard : SHIP[method]);
    return {
      subtotal: sub, savedOnPrice: Math.max(0, old - sub), discount: discount, shipping: shipping,
      total: afterDiscount + shipping, count: count(), coupon: state.coupon, couponOk: couponOk, couponMsg: couponMsg,
      remainingForFree: Math.max(0, FREE_SHIP_FROM - afterDiscount), freeShip: sub > 0 && (afterDiscount >= FREE_SHIP_FROM || freeShipCoupon)
    };
  }
  function applyCoupon(code) {
    code = latin(code).trim().toUpperCase();
    if (!code) return { ok: false, message: "کد تخفیف را وارد کنید." };
    var c = COUPONS[code];
    if (!c) return { ok: false, message: "این کد تخفیف معتبر نیست." };
    if (!state.items.length) return { ok: false, message: "ابتدا محصولی به سبد اضافه کنید." };
    var sub = totals().subtotal;
    if (sub < c.min) return { ok: false, message: "برای این کد، سبد باید حداقل " + money(c.min) + " تومان باشد." };
    state.coupon = code; save();
    return { ok: true, message: "کد تخفیف اعمال شد: " + c.label };
  }
  function removeCoupon() { state.coupon = ""; save(); }

  /* ---------- guest -> user merge ---------- */
  function mergeGuest() {
    var guest = sanitize(read("brancy_cart_guest", { items: [], coupon: "" }));
    if (!session() || !guest.items.length) { load(); render(); return; }
    var mine = sanitize(read(cartKey(), { items: [], coupon: "" }));
    guest.items.forEach(function (g) {
      var m = mine.items.filter(function (x) { return x.id === g.id; })[0], lim = limitFor(BY_ID[g.id]);
      if (m) m.qty = Math.min(lim, m.qty + g.qty); else mine.items.push({ id: g.id, qty: Math.min(lim, g.qty) });
    });
    write(cartKey(), { items: mine.items, coupon: mine.coupon || guest.coupon });
    try { localStorage.removeItem("brancy_cart_guest"); } catch (e) {}
    load(); render();
  }

  /* ---------- toast ---------- */
  function toast(msg, type, action) {
    var box = document.getElementById("cart-toasts");
    if (!box) { box = document.createElement("div"); box.id = "cart-toasts"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    var t = document.createElement("div"); t.className = "cart-toast cart-toast-" + (type || "info");
    t.innerHTML = "<span>" + esc(msg) + "</span>" + (action ? '<button type="button">' + esc(action.label) + "</button>" : "");
    box.appendChild(t);
    function close() { t.classList.add("is-out"); setTimeout(function () { t.remove(); }, 250); }
    if (action) t.querySelector("button").addEventListener("click", function () { action.fn(); close(); });
    setTimeout(close, action ? 6000 : 3500);
  }

  /* ---------- rendering ---------- */
  function lineHtml(it, cls) {
    var p = BY_ID[it.id], atMax = it.qty >= limitFor(p);
    return '<li class="' + cls + '" data-id="' + p.id + '">' +
      '<a class="mc-thumb" href="product-details.html?id=' + p.id + '"><img src="assets/images/' + p.img + '" alt="" width="68" height="84"></a>' +
      '<div class="mc-info"><a class="mc-title" href="product-details.html?id=' + p.id + '">' + esc(p.name) + "</a>" +
      '<div class="mc-unit">' + money(p.price) + " تومان</div>" +
      (p.stock <= 5 ? '<div class="mc-low">تنها ' + faNum(p.stock) + " عدد باقی مانده</div>" : "") +
      '<div class="mc-row">' + stepper(it.qty, atMax, p.name) + '<span class="mc-line">' + money(p.price * it.qty) + " <small>تومان</small></span></div></div>" +
      '<button type="button" class="mc-remove" data-act="remove" aria-label="حذف ' + esc(p.name) + '">×</button></li>';
  }
  function stepper(q, atMax, name) {
    return '<div class="mc-qty" role="group" aria-label="تعداد">' +
      '<button type="button" data-act="dec" aria-label="کاهش تعداد">−</button>' +
      '<input type="text" inputmode="numeric" value="' + faNum(q) + '" data-act="qty" aria-label="تعداد ' + esc(name) + '">' +
      '<button type="button" data-act="inc" aria-label="افزایش تعداد"' + (atMax ? " disabled" : "") + ">+</button></div>";
  }
  function shipBar(t) {
    if (!t.subtotal) return "";
    var pct = Math.min(100, Math.round((t.subtotal - t.discount) / FREE_SHIP_FROM * 100));
    return '<div class="ship-bar' + (t.freeShip ? " is-free" : "") + '"><p>' + (t.freeShip ? "🎉 ارسال سفارش شما رایگان است" : "با <b>" + money(t.remainingForFree) + " تومان</b> دیگر خرید، ارسال رایگان می‌شود") + '</p><div><span style="width:' + pct + '%"></span></div></div>';
  }

  function renderMini() {
    var body = document.querySelector("#AsideOffcanvasCart .offcanvas-body"); if (!body) return;
    var t = totals();
    if (!state.items.length) {
      body.innerHTML = '<div class="mc-empty"><i class="fa fa-shopping-basket"></i><p>سبد خرید شما خالی است</p><a class="btn-total" href="product.html">شروع خرید</a></div>';
      return;
    }
    body.innerHTML = shipBar(t) + '<ul class="aside-cart-product-list mc-list">' + state.items.map(function (i) { return lineHtml(i, "mc-item"); }).join("") + "</ul>" +
      (t.discount ? '<p class="cart-total mc-discount"><span>تخفیف (' + esc(state.coupon) + "):</span><span class=\"amount\">" + money(t.discount) + " تومان</span></p>" : "") +
      '<p class="cart-total"><span>جمع کل:</span><span class="amount">' + money(t.subtotal - t.discount) + " تومان</span></p>" +
      '<a class="btn-total" href="product-cart.html">مشاهده سبد خرید</a><a class="btn-total" href="product-checkout.html">تسویه حساب</a>';
  }
  function renderBadge() {
    var n = count();
    document.querySelectorAll('.header-action-btn[data-bs-target="#AsideOffcanvasCart"]').forEach(function (b) {
      var bd = b.querySelector(".cart-badge");
      if (!bd) { bd = document.createElement("span"); bd.className = "cart-badge"; bd.setAttribute("aria-hidden", "true"); b.appendChild(bd); }
      var prev = bd.getAttribute("data-n");
      bd.textContent = n > 99 ? "۹۹+" : faNum(n); bd.hidden = n === 0; bd.setAttribute("data-n", n);
      b.setAttribute("aria-label", n ? "سبد خرید، " + faNum(n) + " کالا" : "سبد خرید خالی است");
      if (prev !== null && String(prev) !== String(n) && n > Number(prev)) { bd.classList.remove("bump"); void bd.offsetWidth; bd.classList.add("bump"); }
    });
  }

  function summaryHtml(t, opts) {
    opts = opts || {};
    return '<dl class="sum-list">' +
      '<div><dt>جمع کالاها (' + faNum(t.count) + ' عدد)</dt><dd>' + money(t.subtotal) + " تومان</dd></div>" +
      (t.savedOnPrice ? '<div class="sum-save"><dt>سود شما از تخفیف قیمت</dt><dd>' + money(t.savedOnPrice) + " تومان</dd></div>" : "") +
      (t.discount ? '<div class="sum-save"><dt>کد تخفیف ' + esc(t.coupon) + "</dt><dd>" + money(t.discount) + " تومان</dd></div>" : "") +
      '<div><dt>هزینه ارسال' + (opts.shipNote || "") + "</dt><dd>" + (t.shipping ? money(t.shipping) + " تومان" : '<span class="sum-free">رایگان</span>') + "</dd></div>" +
      '<div class="sum-total"><dt>مبلغ قابل پرداخت</dt><dd>' + money(t.total) + " تومان</dd></div></dl>";
  }

  /* ---------- cart page ---------- */
  function renderCartPage() {
    var root = document.getElementById("cart-page-body"); if (!root) return;
    var t = totals();
    if (!state.items.length) {
      root.innerHTML = '<div class="cart-empty"><i class="fa fa-shopping-basket"></i><h3>سبد خرید شما خالی است</h3><p>هنوز محصولی انتخاب نکرده‌اید. از میان پرفروش‌ترین‌ها شروع کنید.</p><a class="auth-submit" href="product.html">مشاهده‌ی محصولات</a></div>';
      return;
    }
    root.innerHTML = (notice ? '<div class="auth-alert alert alert-info mb-4">' + esc(notice) + "</div>" : "") +
      '<div class="row g-5"><div class="col-lg-8">' + shipBar(t) +
      '<ul class="mc-list cart-lines">' + state.items.map(function (i) { return lineHtml(i, "mc-item cart-line"); }).join("") + "</ul>" +
      '<div class="cart-tools"><a href="product.html" class="cart-link"><i class="fa fa-chevron-right"></i> ادامه‌ی خرید</a>' +
      '<button type="button" class="cart-link cart-link-danger" data-act="clear">خالی‌کردن سبد</button></div></div>' +
      '<div class="col-lg-4"><div class="cart-summary"><h4>خلاصه‌ی سفارش</h4>' +
      '<form class="coupon-form" id="coupon-form" novalidate>' +
      (state.coupon && t.couponOk
        ? '<div class="coupon-applied"><i class="fa fa-tag"></i><span>' + esc(state.coupon) + '</span><button type="button" data-act="coupon-remove">حذف</button></div>'
        : '<label for="coupon-input" class="visually-hidden">کد تخفیف</label><input id="coupon-input" type="text" placeholder="کد تخفیف دارید؟" autocomplete="off" dir="ltr"><button type="submit">اعمال</button>') +
      '</form><p class="coupon-msg" id="coupon-msg" role="status">' + esc(t.couponMsg) + "</p>" +
      summaryHtml(t, { shipNote: " (پیش‌فرض)" }) +
      '<button type="button" class="auth-submit" data-act="checkout">ادامه و تسویه حساب</button>' +
      '<p class="cart-secure"><i class="fa fa-lock"></i> هزینه‌ی ارسال دقیق در مرحله‌ی بعد بر اساس روش ارسال محاسبه می‌شود.</p></div></div></div>';
  }

  function render() { renderBadge(); renderMini(); renderCartPage(); if (typeof window.__renderCheckout === "function") window.__renderCheckout(); }

  /* ---------- product cards, quick view, add modal ---------- */
  function idOf(el) { var c = el.closest("[data-product-id]"); return c ? Number(c.getAttribute("data-product-id")) : 0; }

  function enhance(root) {
    (root || document).querySelectorAll(".product-item[data-product-id]").forEach(function (card) {
      var p = BY_ID[card.getAttribute("data-product-id")]; if (!p) return;
      card.querySelectorAll('a[href="product-details.html"]').forEach(function (a) { a.setAttribute("href", "product-details.html?id=" + p.id); });
      card.querySelectorAll(".action-btn-cart").forEach(function (b) {
        b.removeAttribute("data-bs-toggle"); b.removeAttribute("data-bs-target");
        if (limitFor(p) < 1) { b.disabled = true; var s = b.querySelector("span"); if (s) s.textContent = "ناموجود"; }
      });
      var thumb = card.querySelector(".product-thumb");
      if (limitFor(p) < 1 && thumb && !thumb.querySelector(".flag-out")) {
        card.classList.add("is-out"); var f = document.createElement("span"); f.className = "flag-out"; f.textContent = "ناموجود"; thumb.appendChild(f);
      } else if (p.stock > 0 && p.stock <= 5 && !card.querySelector(".stock-low")) {
        var info = card.querySelector(".product-info");
        if (info) { var l = document.createElement("div"); l.className = "stock-low"; l.textContent = "تنها " + faNum(p.stock) + " عدد باقی مانده"; info.appendChild(l); }
      }
    });
  }

  function showAddedModal(p, qtyInCart) {
    var m = document.getElementById("action-CartAddModal"); if (!m || !window.bootstrap) return;
    var img = m.querySelector(".thumb img"); img.src = "assets/images/" + p.img; img.alt = p.name; img.style.objectFit = "contain";
    var a = m.querySelector(".product-name a"); a.textContent = p.name;
    var box = m.querySelector(".modal-action-product"), extra = box.querySelector(".cart-modal-extra");
    if (!extra) { extra = document.createElement("div"); extra.className = "cart-modal-extra"; box.appendChild(extra); }
    var t = totals();
    extra.innerHTML = '<p>' + faNum(qtyInCart) + " عدد از این کالا در سبد شماست · جمع سبد: <b>" + money(t.subtotal - t.discount) + " تومان</b></p>" +
      '<div class="cart-modal-btns"><button type="button" class="auth-ghost" data-bs-dismiss="modal">ادامه‌ی خرید</button><a class="auth-submit" href="product-cart.html">مشاهده‌ی سبد خرید</a></div>';
    bootstrap.Modal.getOrCreateInstance(m).show();
  }
  function addAndNotify(id, qty) {
    var r = add(id, qty), p = BY_ID[id];
    if (!r.ok) { toast(r.message, "warn"); return r; }
    if (r.message) toast(r.message, "warn");
    showAddedModal(p, r.qty);
    return r;
  }

  function fillQuickView(card) {
    var p = BY_ID[idOf(card)]; var m = document.getElementById("action-QuickViewModal"); if (!p || !m) return;
    m.setAttribute("data-product-id", p.id);
    m.querySelector(".product-single-thumb img").src = "assets/images/" + p.img;
    m.querySelector(".product-details-collection").textContent = p.category;
    m.querySelector(".product-details-title").textContent = p.name;
    var full = Math.floor(p.rating), half = p.rating - full >= 0.5, st = "";
    for (var i = 0; i < 5; i++) st += '<i class="fa ' + (i < full ? "fa-star" : (i === full && half ? "fa-star-half-o" : "fa-star-o")) + '"></i>';
    m.querySelector(".product-review-icon").innerHTML = st;
    m.querySelector(".product-review-show").textContent = faNum(p.reviews) + " نظر";
    m.querySelector(".product-details-content > p").textContent = p.desc || "";
    m.querySelector(".pro-qty input").value = 1;
    m.querySelector(".product-details-action .price").innerHTML = money(p.price) + " <small>تومان</small>" + (p.old ? ' <del class="qv-old">' + money(p.old) + "</del>" : "");
    var btn = m.querySelector(".product-details-cart-wishlist .btn");
    btn.removeAttribute("data-bs-toggle"); btn.removeAttribute("data-bs-target");
    var out = limitFor(p) < 1; btn.disabled = out; btn.textContent = out ? "ناموجود" : "افزودن به سبد";
    var low = m.querySelector(".qv-stock");
    if (!low) { low = document.createElement("p"); low.className = "qv-stock"; m.querySelector(".product-details-pro-qty").appendChild(low); }
    low.textContent = out ? "این محصول فعلاً موجود نیست." : (p.stock <= 5 ? "تنها " + faNum(p.stock) + " عدد در انبار باقی مانده" : "");
  }

  function bindGlobal() {
    document.addEventListener("click", function (e) {
      /* card "add to cart" */
      var cartBtn = e.target.closest(".product-item .action-btn-cart");
      if (cartBtn) { e.preventDefault(); var id = idOf(cartBtn); if (id) addAndNotify(id, 1); return; }
      /* quick view "add to cart" */
      var qv = e.target.closest("#action-QuickViewModal .product-details-cart-wishlist .btn");
      if (qv) {
        var m = document.getElementById("action-QuickViewModal"), n = parseInt(latin(m.querySelector(".pro-qty input").value), 10);
        if (!(n >= 1)) { toast("تعداد را درست وارد کنید.", "warn"); m.querySelector(".pro-qty input").value = 1; return; }
        var inst = bootstrap.Modal.getInstance(m); if (inst) inst.hide();
        setTimeout(function () { addAndNotify(Number(m.getAttribute("data-product-id")), n); }, 300);
        return;
      }
      /* steppers / remove inside the mini cart and the cart page */
      var act = e.target.closest("[data-act]"); if (!act) return;
      var li = act.closest("[data-id]"), a = act.getAttribute("data-act");
      if (li) {
        var id2 = Number(li.getAttribute("data-id")), it = find(id2); if (!it) return;
        if (a === "inc") setQty(id2, it.qty + 1); else if (a === "dec") setQty(id2, it.qty - 1); else if (a === "remove") remove(id2);
        return;
      }
      if (a === "clear") { if (confirm("همه‌ی کالاهای سبد حذف شوند؟")) clear(); }
      else if (a === "coupon-remove") removeCoupon();
      else if (a === "checkout") { goCheckout(); }
    });
    document.addEventListener("change", function (e) {
      var inp = e.target.closest('input[data-act="qty"]'); if (!inp) return;
      var li = inp.closest("[data-id]"); if (!li) return;
      var n = parseInt(latin(inp.value), 10); var id = Number(li.getAttribute("data-id"));
      if (isNaN(n)) { render(); return; }
      setQty(id, n);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.matches('input[data-act="qty"]')) { e.preventDefault(); e.target.blur(); }
    });
    document.addEventListener("submit", function (e) {
      if (e.target.id !== "coupon-form") return;
      e.preventDefault();
      var r = applyCoupon(document.getElementById("coupon-input").value);
      if (r.ok) toast(r.message, "ok");
      else { var msg = document.getElementById("coupon-msg"); if (msg) { msg.textContent = r.message; msg.classList.add("is-error"); } }
    });
    var qvm = document.getElementById("action-QuickViewModal");
    if (qvm) qvm.addEventListener("show.bs.modal", function (e) { if (e.relatedTarget) fillQuickView(e.relatedTarget); });
    window.addEventListener("storage", function (e) { if (e.key === cartKey() || e.key === "brancy_session") { load(); render(); } });
  }

  function goCheckout() {
    if (!state.items.length) { toast("سبد خرید شما خالی است.", "warn"); return; }
    location.href = session() ? "product-checkout.html" : "account-login.html?next=product-checkout.html";
  }

  /* ---------- checkout page ---------- */
  var PROVINCES = ["تهران", "البرز", "اصفهان", "فارس", "خراسان رضوی", "آذربایجان شرقی", "آذربایجان غربی", "اردبیل", "ایلام", "بوشهر", "چهارمحال و بختیاری", "خراسان جنوبی", "خراسان شمالی", "خوزستان", "زنجان", "سمنان", "سیستان و بلوچستان", "قزوین", "قم", "کردستان", "کرمان", "کرمانشاه", "کهگیلویه و بویراحمد", "گلستان", "گیلان", "لرستان", "مازندران", "مرکزی", "هرمزگان", "همدان", "یزد"];

  function initCheckout() {
    var root = document.getElementById("checkout-page"); if (!root) return;
    var s = session();
    if (!s) { location.replace("account-login.html?next=product-checkout.html"); return; }
    var form = document.getElementById("checkout-form"), sumBox = document.getElementById("checkout-summary"), itemsBox = document.getElementById("checkout-items");
    var prov = form.elements.province;
    prov.innerHTML = '<option value="">انتخاب استان…</option>' + PROVINCES.map(function (p) { return "<option>" + p + "</option>"; }).join("");
    form.elements.name.value = s.name || ""; form.elements.mobile.value = (s.mobile || "").replace(/\d/g, function (d) { return FA[d]; });
    var addrKey = "brancy_addresses_" + s.mobile, addrs = read(addrKey, []);
    function fillAddress(a) {
      if (!a) return;
      form.elements.name.value = a.name || ""; form.elements.mobile.value = String(a.mobile || "").replace(/\d/g, function (d) { return FA[d]; });
      form.elements.province.value = a.province || ""; form.elements.city.value = a.city || "";
      form.elements.address.value = a.address || ""; form.elements.postal.value = String(a.postal || "").replace(/\d/g, function (d) { return FA[d]; });
    }
    var pick = document.getElementById("co-saved");
    if (addrs.length && pick) {
      pick.innerHTML = addrs.map(function (a) { return '<option value="' + a.id + '">' + esc((a.label || "آدرس") + " — " + a.province + "، " + a.city) + (a.def ? " (پیش‌فرض)" : "") + "</option>"; }).join("") + '<option value="">+ ثبت آدرس جدید</option>';
      var def = addrs.filter(function (a) { return a.def; })[0] || addrs[0];
      pick.value = def.id; fillAddress(def); pick.closest(".co-saved").hidden = false;
      pick.addEventListener("change", function () {
        var a = addrs.filter(function (x) { return String(x.id) === pick.value; })[0];
        if (a) fillAddress(a); else { ["city", "address", "postal"].forEach(function (k) { form.elements[k].value = ""; }); form.elements.province.value = ""; }
        refresh();
      });
    }

    function method() { return form.elements.ship.value || "standard"; }
    function tehran() { return prov.value === "تهران"; }
    function refresh() {
      var cod = form.querySelector('input[name="pay"][value="cod"]'), codRow = cod.closest(".opt");
      codRow.classList.toggle("is-disabled", !tehran()); cod.disabled = !tehran();
      if (!tehran() && cod.checked) form.querySelector('input[name="pay"][value="online"]').checked = true;
      var t = totals(method());
      form.querySelector("[data-ship-price=standard]").textContent = t.freeShip || t.subtotal === 0 ? "رایگان" : money(SHIP.standard) + " تومان";
      var stdT = totals("standard"), expT = totals("express");
      form.querySelector("[data-ship-price=standard]").textContent = stdT.shipping ? money(stdT.shipping) + " تومان" : "رایگان";
      form.querySelector("[data-ship-price=express]").textContent = money(expT.shipping) + " تومان";
      form.querySelector("[data-eta=standard]").textContent = tehran() ? "۱ تا ۲ روز کاری" : "۳ تا ۵ روز کاری";
      form.querySelector("[data-eta=express]").textContent = tehran() ? "تحویل در همان روز یا فردا" : "۱ تا ۲ روز کاری";
      sumBox.innerHTML = summaryHtml(t);
    }
    window.__renderCheckout = function () {
      if (!state.items.length && !root.classList.contains("is-done")) { root.classList.add("is-empty"); }
      itemsBox.innerHTML = state.items.map(function (i) {
        var p = BY_ID[i.id]; return '<li><img src="assets/images/' + p.img + '" alt="" width="46" height="56"><span class="co-name">' + esc(p.name) + '</span><span class="co-qty">× ' + faNum(i.qty) + '</span><b>' + money(p.price * i.qty) + "</b></li>";
      }).join("");
      refresh();
    };
    form.addEventListener("change", refresh);
    window.__renderCheckout();

    function err(name, msg) {
      var el = form.elements[name]; if (!el || !el.closest) return;
      var box = el.closest(".auth-field"), fb = box && box.querySelector(".invalid-feedback");
      el.classList.toggle("is-invalid", !!msg); if (fb) fb.textContent = msg || "";
    }
    form.addEventListener("input", function (e) { if (e.target.name) err(e.target.name, ""); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements, ok = true, first = null;
      function bad(n, m) { err(n, m); ok = false; if (!first) first = f[n]; }
      ["name", "mobile", "province", "city", "address", "postal"].forEach(function (n) { err(n, ""); });
      var name = f.name.value.trim(), mobile = latin(f.mobile.value).replace(/\s/g, ""), postal = latin(f.postal.value).replace(/\s|-/g, "");
      if (name.length < 3) bad("name", "نام گیرنده را وارد کنید.");
      if (!/^09\d{9}$/.test(mobile)) bad("mobile", "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷).");
      if (!f.province.value) bad("province", "استان را انتخاب کنید.");
      if (f.city.value.trim().length < 2) bad("city", "شهر را وارد کنید.");
      if (f.address.value.trim().length < 10) bad("address", "آدرس را کامل‌تر (خیابان، پلاک، واحد) بنویسید.");
      if (!/^\d{10}$/.test(postal)) bad("postal", "کد پستی باید ۱۰ رقم باشد.");
      if (!ok) { first.focus(); return; }
      if (!state.items.length) { toast("سبد خرید شما خالی است.", "warn"); return; }
      // re-check stock one last time
      var before = JSON.stringify(state.items); load();
      if (JSON.stringify(state.items) !== before) { render(); toast("موجودی بعضی کالاها تغییر کرد؛ سبد را بررسی کنید.", "warn"); return; }

      var t = totals(method()), id = "BR" + String(Date.now()).slice(-8);
      var order = {
        id: id, at: Date.now(), step: 0, status: f.pay.value === "cod" ? "ثبت‌شده (پرداخت در محل)" : "پرداخت موفق (نمایشی)",
        items: state.items.map(function (i) { var p = BY_ID[i.id]; return { id: p.id, name: p.name, qty: i.qty, price: p.price }; }),
        totals: t, ship: method(), pay: f.pay.value, notes: f.notes.value.trim(),
        address: { name: name, mobile: mobile, province: f.province.value, city: f.city.value.trim(), address: f.address.value.trim(), postal: postal }
      };
      var orders = read("brancy_orders_" + s.mobile, []); orders.unshift(order); write("brancy_orders_" + s.mobile, orders);
      var dup = addrs.some(function (x) { return x.postal === postal && x.address === f.address.value.trim(); });
      if (!dup) {
        addrs.push({ id: Date.now(), label: "آدرس " + faNum(addrs.length + 1), name: name, mobile: mobile, province: f.province.value, city: f.city.value.trim(), address: f.address.value.trim(), postal: postal, def: !addrs.length });
        write(addrKey, addrs);
      }
      root.classList.add("is-done");
      var eta = form.querySelector("[data-eta=" + method() + "]").textContent;
      document.getElementById("order-done").innerHTML =
        '<div class="auth-avatar ok"><i class="fa fa-check"></i></div><h3 class="auth-title">سفارش شما ثبت شد</h3>' +
        '<p class="auth-sub">کد پیگیری: <bdi class="order-code">' + id + "</bdi></p>" +
        '<dl class="sum-list done-sum"><div><dt>مبلغ پرداختی</dt><dd>' + money(t.total) + " تومان</dd></div><div><dt>تحویل تخمینی</dt><dd>" + esc(eta) + '</dd></div><div><dt>ارسال به</dt><dd>' + esc(f.province.value + "، " + f.city.value.trim()) + "</dd></div></dl>" +
        '<p class="demo-note">این سفارش نمایشی است: درگاه پرداخت واقعی وصل نیست و سفارش فقط در همین مرورگر ذخیره شد.</p>' +
        '<a class="auth-submit" href="product.html">ادامه‌ی خرید</a>';
      clear();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    load(); bindGlobal(); enhance(document); render(); initCheckout();
    if (document.getElementById("cart-page-body") && notice) toast(notice, "info");
  }
  window.__brancyToast = toast;
  window.BrancyCart = { provinces: PROVINCES, add: add, remove: remove, setQty: setQty, clear: clear, totals: totals, applyCoupon: applyCoupon, mergeGuest: mergeGuest, sync: function () { load(); render(); }, enhance: enhance, count: count, state: function () { return JSON.parse(JSON.stringify(state)); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
