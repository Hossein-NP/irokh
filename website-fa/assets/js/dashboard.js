/* Brancy customer dashboard.
   Sections (hash routes): #overview  #orders  #orders/<code>  #wishlist  #addresses  #profile
   All data comes from localStorage (orders placed at checkout, saved addresses, wishlist, profile).
   Swap the read/write helpers for API calls when the back-end exists. */
(function () {
  "use strict";
  var root = document.getElementById("dash");
  if (!root) return;

  var Auth = window.BrancyAuth, Cart = window.BrancyCart, Wish = window.BrancyWish;
  var PRODUCTS = window.BRANCY_PRODUCTS || [], BY_ID = {};
  PRODUCTS.forEach(function (p) { BY_ID[p.id] = p; });
  var sess = Auth.session();
  if (!sess) { location.replace("account-login.html?next=account-dashboard.html"); return; }

  var mobile = sess.mobile;
  var K = { orders: "brancy_orders_" + mobile, addr: "brancy_addresses_" + mobile, prefs: "brancy_prefs_" + mobile };
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  var MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
  var STEPS = [
    { t: "ثبت سفارش", i: "fa-file-text-o" }, { t: "آماده‌سازی", i: "fa-cube" },
    { t: "ارسال شده", i: "fa-truck" }, { t: "تحویل داده شد", i: "fa-check" }
  ];
  var LEVELS = [
    { name: "برنزی", min: 0, cls: "bronze" }, { name: "نقره‌ای", min: 5000000, cls: "silver" }, { name: "طلایی", min: 15000000, cls: "gold" }
  ];

  /* ---------- helpers ---------- */
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function latin(s) { return String(s).replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); }); }
  function money(n) { return faNum(Math.round(n).toLocaleString("en-US").replace(/,/g, "٬")); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function read(k, f) { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var dateFmt = new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" });
  var timeFmt = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" });
  var ymFmt = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { year: "numeric", month: "numeric" });
  function fmtDate(ts) { return dateFmt.format(new Date(ts)); }
  function ym(ts) { var p = ymFmt.formatToParts(new Date(ts)), y = 0, m = 0; p.forEach(function (x) { if (x.type === "year") y = +x.value; if (x.type === "month") m = +x.value; }); return { y: y, m: m }; }
  function toast(m, t, a) { if (window.__brancyToast) window.__brancyToast(m, t, a); }

  function orders() { return read(K.orders, []); }
  function saveOrders(o) { write(K.orders, o); }
  function stepOf(o) { return o.cancelled ? -1 : Math.min(3, o.step || 0); }
  function statusOf(o) { return o.cancelled ? { t: "لغو شده", c: "cancel" } : [{ t: "ثبت شده", c: "new" }, { t: "در حال آماده‌سازی", c: "prep" }, { t: "ارسال شده", c: "ship" }, { t: "تحویل داده شده", c: "done" }][stepOf(o)]; }
  function badge(o) { var s = statusOf(o); return '<span class="d-badge d-' + s.c + '">' + s.t + "</span>"; }
  function isActive(o) { return !o.cancelled && stepOf(o) < 3; }
  function spend() { return orders().reduce(function (n, o) { return o.cancelled ? n : n + o.totals.total; }, 0); }
  function level(total) {
    var cur = LEVELS[0], next = null;
    LEVELS.forEach(function (l, i) { if (total >= l.min) { cur = l; next = LEVELS[i + 1] || null; } });
    return { cur: cur, next: next, pct: next ? Math.min(100, Math.round((total - cur.min) / (next.min - cur.min) * 100)) : 100 };
  }
  function addresses() { return read(K.addr, []); }
  function wishIds() { return Wish ? Wish.list() : []; }

  /* ---------- demo data (for previewing the dashboard) ---------- */
  function seedDemo() {
    var DAY = 864e5, now = Date.now(), a = addresses()[0] || { name: sess.name, mobile: mobile, province: "تهران", city: "تهران", address: "خیابان ولیعصر، کوچه گلها، پلاک ۱۲، واحد ۳", postal: "1234567890" };
    var specs = [[4, 2, [[1, 1], [2, 1]]], [21, 3, [[3, 2], [11, 1]]], [48, 3, [[6, 1], [4, 1], [10, 2]]], [85, 3, [[7, 1], [9, 1]]], [130, 3, [[12, 1], [13, 2], [5, 1]]]];
    var list = specs.map(function (s, i) {
      var items = s[2].map(function (x) { var p = BY_ID[x[0]]; return { id: p.id, name: p.name, qty: x[1], price: p.price }; });
      var sub = items.reduce(function (n, it) { return n + it.price * it.qty; }, 0), ship = sub >= 2000000 ? 0 : 80000;
      return { id: "BR9" + (1000 + i * 137) + String(i), demo: true, at: now - s[0] * DAY, step: s[1], status: "نمونه", items: items, totals: { subtotal: sub, discount: 0, shipping: ship, total: sub + ship }, ship: "standard", pay: "online", notes: "", address: { name: sess.name, mobile: a.mobile, province: a.province, city: a.city, address: a.address, postal: a.postal } };
    });
    saveOrders(list.concat(orders().filter(function (o) { return !o.demo; })).sort(function (x, y) { return y.at - x.at; }));
    toast("چند سفارش نمونه برای پیش‌نمایش اضافه شد.", "ok");
  }

  /* ---------- views ---------- */
  function emptyBox(icon, title, text, btn) {
    return '<div class="d-empty"><i class="fa ' + icon + '"></i><h4>' + title + "</h4><p>" + text + "</p>" + (btn || "") + "</div>";
  }
  function thumbs(o, max) {
    var h = o.items.slice(0, max || 4).map(function (it) { var p = BY_ID[it.id]; return '<img src="assets/images/' + (p ? p.img : "shop/1.webp") + '" alt="' + esc(it.name) + '" title="' + esc(it.name) + '">'; }).join("");
    if (o.items.length > (max || 4)) h += '<span class="d-more">+' + faNum(o.items.length - (max || 4)) + "</span>";
    return '<div class="d-thumbs">' + h + "</div>";
  }
  function tracker(o) {
    var s = stepOf(o);
    if (s < 0) return '<div class="d-cancelled"><i class="fa fa-times-circle"></i> این سفارش لغو شده است.</div>';
    return '<ol class="d-track">' + STEPS.map(function (st, i) {
      return '<li class="' + (i < s ? "is-done" : i === s ? "is-now" : "") + '"><span class="dot"><i class="fa ' + (i <= s ? (i < s || s === 3 ? "fa-check" : st.i) : st.i) + '"></i></span><span class="lbl">' + st.t + "</span></li>";
    }).join("") + "</ol>";
  }

  function vOverview() {
    var os = orders(), total = spend(), lv = level(total), act = os.filter(isActive);
    var wish = wishIds();
    var hr = new Date().getHours(), greet = hr < 5 ? "شب بخیر" : hr < 12 ? "صبح بخیر" : hr < 17 ? "روز بخیر" : hr < 21 ? "عصر بخیر" : "شب بخیر";
    var user = Auth.user() || {};
    var h = '<section class="d-hero"><div><p class="d-hello">' + greet + "،</p><h2>" + esc(sess.name) + '</h2><p class="d-sub">عضو برنسی از ' + fmtDate(user.createdAt || sess.at) + '</p></div>' +
      '<div class="d-hero-side"><span class="d-level ' + lv.cur.cls + '"><i class="fa fa-star"></i> باشگاه ' + lv.cur.name + '</span><a href="product.html" class="d-btn d-btn-light">ادامه‌ی خرید</a></div></section>';

    h += '<section class="d-stats">' +
      stat("fa-shopping-bag", "سفارش‌ها", faNum(os.length), "orders") +
      stat("fa-credit-card", "مجموع خرید", money(total) + " <small>تومان</small>", "orders") +
      stat("fa-truck", "در جریان", faNum(act.length), "orders/active") +
      stat("fa-heart", "علاقه‌مندی‌ها", faNum(wish.length), "wishlist") + "</section>";

    h += '<div class="d-grid">';
    /* left column */
    h += '<div class="d-col">';
    h += '<section class="d-card"><header><h3>پیگیری سفارش</h3></header>' + (act.length
      ? act.slice(0, 1).map(function (o) { return '<div class="d-active"><div class="d-active-top"><div><b>سفارش ' + o.id + '</b><small>' + fmtDate(o.at) + "</small></div>" + badge(o) + "</div>" + tracker(o) + '<a class="d-link" href="#orders/' + o.id + '">مشاهده‌ی جزئیات <i class="fa fa-angle-left"></i></a></div>'; }).join("")
      : '<p class="d-muted">سفارش در جریانی ندارید.</p>') + "</section>";

    h += '<section class="d-card"><header><h3>آخرین سفارش‌ها</h3><a class="d-link" href="#orders">همه‌ی سفارش‌ها</a></header>' + (os.length
      ? '<div class="d-table-wrap"><table class="d-table"><thead><tr><th>کد سفارش</th><th>تاریخ</th><th>وضعیت</th><th>مبلغ</th><th></th></tr></thead><tbody>' + os.slice(0, 4).map(function (o) {
        return '<tr><td data-l="کد سفارش"><b dir="ltr">' + o.id + '</b></td><td data-l="تاریخ">' + fmtDate(o.at) + '</td><td data-l="وضعیت">' + badge(o) + '</td><td data-l="مبلغ">' + money(o.totals.total) + ' تومان</td><td><a class="d-link" href="#orders/' + o.id + '">جزئیات</a></td></tr>';
      }).join("") + "</tbody></table></div>"
      : emptyBox("fa-shopping-bag", "هنوز سفارشی ثبت نکرده‌اید", "اولین خرید شما اینجا نمایش داده می‌شود.", '<div class="d-actions"><a class="d-btn" href="product.html">مشاهده‌ی محصولات</a><button type="button" class="d-btn d-btn-ghost" data-act="seed">پیش‌نمایش با داده‌ی نمونه</button></div>')) + "</section>";

    h += '<section class="d-card"><header><h3>خرید ماهانه</h3><small class="d-muted">۶ ماه اخیر</small></header>' + chart(os) + "</section>";
    h += "</div>";
    /* right column */
    h += '<div class="d-col">';
    h += '<section class="d-card d-loyalty ' + lv.cur.cls + '"><header><h3>باشگاه مشتریان</h3></header><div class="d-points"><b>' + faNum(Math.floor(total / 10000)) + '</b><span>امتیاز</span></div>' +
      '<div class="d-bar"><span style="width:' + lv.pct + '%"></span></div>' +
      (lv.next ? "<p>" + money(lv.next.min - total) + " تومان تا سطح <b>" + lv.next.name + "</b></p>" : "<p>شما در بالاترین سطح باشگاه هستید 🎉</p>") +
      '<ul class="d-perks"><li>هر ۱۰ هزار تومان خرید = ۱ امتیاز</li><li>ارسال رایگان ویژه‌ی سطح نقره‌ای و بالاتر</li></ul></section>';
    h += '<section class="d-card"><header><h3>پیشنهاد برای شما</h3></header>' + recommend() + "</section>";
    h += "</div></div>";
    return h;
  }
  function stat(icon, label, val, href) {
    return '<a class="d-stat" href="#' + href + '"><span class="ic"><i class="fa ' + icon + '"></i></span><span class="tx"><small>' + label + "</small><b>" + val + "</b></span></a>";
  }
  function recommend() {
    var cats = {}, owned = wishIds();
    orders().forEach(function (o) { o.items.forEach(function (it) { var p = BY_ID[it.id]; if (p) cats[p.category] = (cats[p.category] || 0) + 1; }); });
    owned.forEach(function (id) { var p = BY_ID[id]; if (p) cats[p.category] = (cats[p.category] || 0) + 2; });
    var pool = PRODUCTS.filter(function (p) { return p.stock > 0 && owned.indexOf(p.id) === -1; });
    pool.sort(function (a, b) { return ((cats[b.category] || 0) - (cats[a.category] || 0)) || (b.rating - a.rating) || (b.reviews - a.reviews); });
    return '<ul class="d-reco">' + pool.slice(0, 3).map(function (p) {
      return '<li><img src="assets/images/' + p.img + '" alt=""><div><b>' + esc(p.name) + "</b><small>" + money(p.price) + ' تومان</small></div><button type="button" class="d-icon-btn" data-act="addcart" data-id="' + p.id + '" aria-label="افزودن به سبد"><i class="fa fa-cart-plus"></i></button></li>';
    }).join("") + "</ul>";
  }
  function chart(os) {
    var now = ym(Date.now()), buckets = [], i;
    for (i = 5; i >= 0; i--) { var m = now.m - i, y = now.y; while (m < 1) { m += 12; y--; } buckets.push({ y: y, m: m, v: 0 }); }
    os.forEach(function (o) { if (o.cancelled) return; var k = ym(o.at); buckets.forEach(function (b) { if (b.y === k.y && b.m === k.m) b.v += o.totals.total; }); });
    var max = Math.max.apply(null, buckets.map(function (b) { return b.v; }));
    if (!max) return '<p class="d-muted d-chart-empty">با ثبت اولین سفارش، نمودار خرید شما اینجا نمایش داده می‌شود.</p>';
    var W = 480, H = 190, bw = 44, gap = (W - bw * 6) / 7, svg = "";
    buckets.slice().reverse().forEach(function (b, idx) {     // oldest bar on the right (RTL)
      var h = Math.max(b.v ? 6 : 2, Math.round(b.v / max * 130)), x = gap + idx * (bw + gap), y = 150 - h;
      svg += '<g><title>' + MONTHS[b.m - 1] + ": " + money(b.v) + ' تومان</title><rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="8" class="' + (b.v ? "bar" : "bar0") + '"/>' +
        (b.v ? '<text x="' + (x + bw / 2) + '" y="' + (y - 7) + '" class="val">' + faNum(Math.round(b.v / 1000)) + "</text>" : "") +
        '<text x="' + (x + bw / 2) + '" y="174" class="mon">' + MONTHS[b.m - 1] + "</text></g>";
    });
    return '<div class="d-chart"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="نمودار خرید ماهانه (به هزار تومان)">' + '<line x1="0" y1="150" x2="' + W + '" y2="150" class="axis"/>' + svg + "</svg><small>مبالغ به هزار تومان</small></div>";
  }

  var filterState = { f: "all", q: "" };
  function vOrders() {
    var os = orders(), counts = { all: os.length, active: os.filter(isActive).length, done: os.filter(function (o) { return !o.cancelled && stepOf(o) === 3; }).length, cancel: os.filter(function (o) { return o.cancelled; }).length };
    var list = os.filter(function (o) {
      var okF = filterState.f === "all" || (filterState.f === "active" && isActive(o)) || (filterState.f === "done" && !o.cancelled && stepOf(o) === 3) || (filterState.f === "cancel" && o.cancelled);
      var q = latin(filterState.q).trim().toLowerCase();
      return okF && (!q || o.id.toLowerCase().indexOf(q) > -1 || o.items.some(function (it) { return it.name.indexOf(filterState.q.trim()) > -1; }));
    });
    var tabs = [["all", "همه"], ["active", "در جریان"], ["done", "تحویل‌شده"], ["cancel", "لغوشده"]].map(function (t) {
      return '<button type="button" class="d-tab' + (filterState.f === t[0] ? " is-on" : "") + '" data-act="filter" data-f="' + t[0] + '">' + t[1] + " <span>" + faNum(counts[t[0]]) + "</span></button>";
    }).join("");
    var h = '<div class="d-bar-top"><div class="d-tabs" role="tablist">' + tabs + '</div><label class="d-search"><i class="fa fa-search"></i><input id="order-q" type="search" placeholder="جستجوی کد سفارش یا نام محصول" value="' + esc(filterState.q) + '"></label></div>';
    if (!os.length) return h + emptyBox("fa-shopping-bag", "هنوز سفارشی ثبت نکرده‌اید", "بعد از اولین خرید، سفارش‌ها و وضعیت ارسال اینجا نمایش داده می‌شود.", '<div class="d-actions"><a class="d-btn" href="product.html">شروع خرید</a><button type="button" class="d-btn d-btn-ghost" data-act="seed">پیش‌نمایش با داده‌ی نمونه</button></div>');
    if (!list.length) return h + emptyBox("fa-search", "سفارشی پیدا نشد", "فیلتر یا عبارت جستجو را تغییر دهید.");
    return h + '<div class="d-orders">' + list.map(function (o) {
      return '<article class="d-order"><header><div><b dir="ltr">' + o.id + "</b><small>" + fmtDate(o.at) + " · " + timeFmt.format(new Date(o.at)) + "</small></div>" + badge(o) + "</header>" +
        '<div class="d-order-body">' + thumbs(o, 4) + '<div class="d-order-sum"><small>' + faNum(o.items.reduce(function (n, i) { return n + i.qty; }, 0)) + " کالا</small><b>" + money(o.totals.total) + " تومان</b></div></div>" +
        '<footer><a class="d-btn d-btn-sm" href="#orders/' + o.id + '">جزئیات و پیگیری</a><button type="button" class="d-btn d-btn-sm d-btn-ghost" data-act="reorder" data-id="' + o.id + '"><i class="fa fa-repeat"></i> خرید مجدد</button></footer></article>';
    }).join("") + "</div>";
  }

  function vOrderDetail(id) {
    var o = orders().filter(function (x) { return x.id === id; })[0];
    if (!o) return emptyBox("fa-question-circle", "سفارش پیدا نشد", "ممکن است این سفارش حذف شده باشد.", '<a class="d-btn" href="#orders">بازگشت به سفارش‌ها</a>');
    var a = o.address, t = o.totals;
    return '<a class="d-link d-back" href="#orders"><i class="fa fa-angle-right"></i> همه‌ی سفارش‌ها</a>' +
      '<section class="d-card"><header><div><h3>سفارش <bdi dir="ltr">' + o.id + "</bdi></h3><small class=\"d-muted\">ثبت‌شده در " + fmtDate(o.at) + " ساعت " + timeFmt.format(new Date(o.at)) + "</small></div>" + badge(o) + "</header>" + tracker(o) +
      (o.demo ? '<p class="d-note">این یک سفارش نمونه برای پیش‌نمایش است.</p>' : "") + "</section>" +
      '<div class="d-grid d-grid-even"><section class="d-card"><header><h3>اقلام سفارش</h3></header><ul class="d-items">' + o.items.map(function (it) {
        var p = BY_ID[it.id]; return '<li><img src="assets/images/' + (p ? p.img : "shop/1.webp") + '" alt=""><div class="n"><b>' + esc(it.name) + "</b><small>" + money(it.price) + " تومان × " + faNum(it.qty) + "</small></div><b>" + money(it.price * it.qty) + "</b></li>";
      }).join("") + "</ul></section>" +
      '<section class="d-card"><header><h3>خلاصه‌ی پرداخت</h3></header><dl class="d-dl"><div><dt>جمع کالاها</dt><dd>' + money(t.subtotal) + " تومان</dd></div>" +
      (t.discount ? '<div><dt>تخفیف</dt><dd class="ok">' + money(t.discount) + " تومان</dd></div>" : "") +
      "<div><dt>هزینه ارسال</dt><dd>" + (t.shipping ? money(t.shipping) + " تومان" : '<span class="ok">رایگان</span>') + '</dd></div><div class="tot"><dt>مبلغ کل</dt><dd>' + money(t.total) + " تومان</dd></div></dl>" +
      '<dl class="d-dl d-dl-plain"><div><dt>روش ارسال</dt><dd>' + (o.ship === "express" ? "سریع (پیک / تیپاکس)" : "عادی (پست پیشتاز)") + "</dd></div><div><dt>روش پرداخت</dt><dd>" + (o.pay === "cod" ? "پرداخت در محل" : "آنلاین") + "</dd></div></dl></section></div>" +
      '<section class="d-card"><header><h3>اطلاعات تحویل</h3></header><p class="d-addr"><b>' + esc(a.name) + "</b> · <bdi dir=\"ltr\">" + esc(a.mobile) + "</bdi><br>" + esc(a.province + "، " + a.city + "، " + a.address) + "<br><small class=\"d-muted\">کد پستی: " + faNum(a.postal) + "</small></p>" + (o.notes ? '<p class="d-muted">توضیحات: ' + esc(o.notes) + "</p>" : "") + "</section>" +
      '<div class="d-actions d-actions-end"><button type="button" class="d-btn d-btn-ghost" data-act="print" data-id="' + o.id + '"><i class="fa fa-print"></i> چاپ فاکتور</button>' +
      (!o.cancelled && stepOf(o) === 0 ? '<button type="button" class="d-btn d-btn-danger" data-act="cancel" data-id="' + o.id + '">لغو سفارش</button>' : "") +
      '<button type="button" class="d-btn" data-act="reorder" data-id="' + o.id + '"><i class="fa fa-repeat"></i> خرید مجدد</button></div>';
  }

  function vWishlist() {
    var ids = wishIds();
    if (!ids.length) return emptyBox("fa-heart-o", "فهرست علاقه‌مندی‌ها خالی است", "با زدن روی آیکون قلب، محصولات مورد علاقه‌تان را اینجا نگه دارید.", '<a class="d-btn" href="product.html">مشاهده‌ی محصولات</a>');
    return '<div class="d-wish">' + ids.map(function (id) {
      var p = BY_ID[id], out = p.stock < 1, off = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
      return '<article class="d-wcard' + (out ? " is-out" : "") + '"><div class="im"><img src="assets/images/' + p.img + '" alt="">' + (off ? '<span class="off">' + faNum(off) + "٪</span>" : "") + (out ? '<span class="outflag">ناموجود</span>' : "") +
        '<button type="button" class="d-icon-btn rm" data-act="unwish" data-id="' + p.id + '" aria-label="حذف از علاقه‌مندی‌ها"><i class="fa fa-times"></i></button></div>' +
        '<div class="bd"><small>' + esc(p.category) + "</small><b>" + esc(p.name) + '</b><div class="pr">' + money(p.price) + " <small>تومان</small>" + (p.old ? "<del>" + money(p.old) + "</del>" : "") + '</div>' +
        '<button type="button" class="d-btn d-btn-sm" data-act="addcart" data-id="' + p.id + '"' + (out ? " disabled" : "") + ">" + (out ? "ناموجود" : "افزودن به سبد") + "</button></div></article>";
    }).join("") + "</div>";
  }

  var editingAddr = null;
  function vAddresses() {
    var l = addresses(), h = '<div class="d-bar-top"><h3 class="d-h3">آدرس‌های من</h3>' + (editingAddr === null ? '<button type="button" class="d-btn d-btn-sm" data-act="addr-new"><i class="fa fa-plus"></i> آدرس جدید</button>' : "") + "</div>";
    if (editingAddr !== null) return h + addrForm(editingAddr === 0 ? {} : l.filter(function (a) { return a.id === editingAddr; })[0] || {});
    if (!l.length) return h + emptyBox("fa-map-marker", "آدرسی ذخیره نشده", "آدرس‌ها را اینجا ثبت کنید تا در خرید بعدی سریع‌تر انتخاب شوند.", '<button type="button" class="d-btn" data-act="addr-new">افزودن آدرس</button>');
    return h + '<div class="d-addrs">' + l.map(function (a) {
      return '<article class="d-acard' + (a.def ? " is-def" : "") + '"><header><b>' + esc(a.label || "آدرس") + "</b>" + (a.def ? '<span class="d-badge d-done">پیش‌فرض</span>' : "") + "</header>" +
        "<p><b>" + esc(a.name) + '</b> · <bdi dir="ltr">' + esc(a.mobile) + "</bdi></p><p>" + esc(a.province + "، " + a.city + "، " + a.address) + '</p><small class="d-muted">کد پستی: ' + faNum(a.postal) + "</small>" +
        '<footer><button type="button" class="d-link" data-act="addr-edit" data-id="' + a.id + '">ویرایش</button>' + (a.def ? "" : '<button type="button" class="d-link" data-act="addr-def" data-id="' + a.id + '">انتخاب به‌عنوان پیش‌فرض</button>') + '<button type="button" class="d-link d-danger" data-act="addr-del" data-id="' + a.id + '">حذف</button></footer></article>';
    }).join("") + "</div>";
  }
  function field(name, label, val, o) {
    o = o || {};
    return '<div class="d-f' + (o.wide ? " wide" : "") + '"><label for="f-' + name + '">' + label + "</label>" +
      (o.html || '<input id="f-' + name + '" name="' + name + '" type="' + (o.type || "text") + '" value="' + esc(val || "") + '"' + (o.ph ? ' placeholder="' + o.ph + '"' : "") + (o.dir ? ' dir="' + o.dir + '"' : "") + (o.ro ? " readonly" : "") + (o.ac ? ' autocomplete="' + o.ac + '"' : "") + ">") + '<div class="d-err" role="alert"></div></div>';
  }
  function addrForm(a) {
    var prov = '<select id="f-province" name="province"><option value="">انتخاب استان…</option>' + (Cart ? Cart.provinces : []).map(function (p) { return "<option" + (a.province === p ? " selected" : "") + ">" + p + "</option>"; }).join("") + "</select>";
    return '<form id="addr-form" class="d-card d-form" novalidate data-id="' + (a.id || "") + '"><header><h3>' + (a.id ? "ویرایش آدرس" : "آدرس جدید") + '</h3></header><div class="d-fgrid">' +
      field("label", "عنوان آدرس", a.label, { ph: "مثلاً خانه، محل کار" }) + field("name", "نام گیرنده", a.name || sess.name) +
      field("mobile", "موبایل گیرنده", a.mobile ? faNum(a.mobile) : faNum(mobile), { type: "tel", dir: "ltr" }) + field("province", "استان", "", { html: prov }) +
      field("city", "شهر", a.city) + field("postal", "کد پستی (۱۰ رقم)", a.postal ? faNum(a.postal) : "", { type: "tel", dir: "ltr" }) +
      '<div class="d-f wide"><label for="f-address">آدرس کامل</label><textarea id="f-address" name="address" rows="3" placeholder="خیابان، کوچه، پلاک، واحد">' + esc(a.address || "") + '</textarea><div class="d-err" role="alert"></div></div>' +
      '</div><label class="d-check"><input type="checkbox" name="def"' + (a.def || !addresses().length ? " checked" : "") + "> این آدرس، آدرس پیش‌فرض من باشد</label>" +
      '<div class="d-actions d-actions-end"><button type="button" class="d-btn d-btn-ghost" data-act="addr-cancel">انصراف</button><button type="submit" class="d-btn">ذخیره‌ی آدرس</button></div></form>';
  }

  function vProfile() {
    var u = Auth.user() || {}, pr = read(K.prefs, { sms: true, news: false });
    return '<div class="d-grid d-grid-even"><form id="profile-form" class="d-card d-form" novalidate><header><h3>اطلاعات حساب</h3></header><div class="d-fgrid one">' +
      field("name", "نام و نام خانوادگی", u.name) + field("mobile", "شماره موبایل", faNum(u.mobile || mobile), { ro: true, dir: "ltr" }) + field("email", "ایمیل", u.email, { type: "email", dir: "ltr", ph: "name@example.com" }) +
      '</div><p class="d-hint">تغییر شماره موبایل نیازمند تأیید با کد پیامکی است و در این نسخه‌ی نمایشی فعال نیست.</p><div class="d-actions d-actions-end"><button type="submit" class="d-btn">ذخیره‌ی تغییرات</button></div></form>' +
      '<form id="pw-form" class="d-card d-form" novalidate><header><h3>تغییر رمز عبور</h3></header><div class="d-fgrid one">' +
      field("old", "رمز عبور فعلی", "", { type: "password", dir: "ltr", ac: "current-password" }) + field("new1", "رمز عبور جدید", "", { type: "password", dir: "ltr", ac: "new-password" }) + field("new2", "تکرار رمز جدید", "", { type: "password", dir: "ltr", ac: "new-password" }) +
      '</div><p class="d-hint">حداقل ۸ کاراکتر، شامل حرف انگلیسی و عدد.</p><div class="d-actions d-actions-end"><button type="submit" class="d-btn">تغییر رمز</button></div></form></div>' +
      '<section class="d-card"><header><h3>اطلاع‌رسانی‌ها</h3></header><label class="d-switch"><input type="checkbox" data-pref="sms"' + (pr.sms ? " checked" : "") + '><span></span> پیامک وضعیت سفارش</label><label class="d-switch"><input type="checkbox" data-pref="news"' + (pr.news ? " checked" : "") + "><span></span> خبرنامه و تخفیف‌های ویژه</label></section>";
  }

  /* ---------- router ---------- */
  var SECTIONS = {
    overview: { t: "نمای کلی", i: "fa-tachometer", v: vOverview },
    orders: { t: "سفارش‌ها", i: "fa-shopping-bag", v: vOrders },
    wishlist: { t: "علاقه‌مندی‌ها", i: "fa-heart-o", v: vWishlist },
    addresses: { t: "آدرس‌ها", i: "fa-map-marker", v: vAddresses },
    profile: { t: "حساب و امنیت", i: "fa-user-o", v: vProfile }
  };
  function route() {
    var h = location.hash.replace(/^#\/?/, ""), parts = h.split("/"), name = parts[0] || "overview";
    if (name === "orders" && parts[1] === "active") { filterState.f = "active"; location.replace("#orders"); return; }
    if (!SECTIONS[name]) name = "overview";
    var view = document.getElementById("dash-view"), title = SECTIONS[name].t;
    if (name === "orders" && parts[1]) { view.innerHTML = vOrderDetail(decodeURIComponent(parts[1])); title = "جزئیات سفارش"; }
    else view.innerHTML = SECTIONS[name].v();
    document.getElementById("dash-title").textContent = title;
    document.title = title + " | حساب کاربری برنسی";
    renderNav(name);
    if (name !== "addresses") editingAddr = null;
    window.scrollTo({ top: Math.max(0, root.offsetTop - 90), behavior: "auto" });
  }
  function renderNav(active) {
    var os = orders(), counts = { orders: os.filter(isActive).length, wishlist: wishIds().length, addresses: addresses().length };
    document.getElementById("dash-nav-list").innerHTML = Object.keys(SECTIONS).map(function (k) {
      var s = SECTIONS[k];
      return '<li><a href="#' + k + '" class="' + (k === active ? "is-on" : "") + '"' + (k === active ? ' aria-current="page"' : "") + '><i class="fa ' + s.i + '"></i><span>' + s.t + "</span>" + (counts[k] ? '<em>' + faNum(counts[k]) + "</em>" : "") + "</a></li>";
    }).join("") + '<li class="d-nav-out"><button type="button" data-act="logout"><i class="fa fa-sign-out"></i><span>خروج از حساب</span></button></li>';
    document.getElementById("dash-name").textContent = sess.name;
    document.getElementById("dash-mobile").textContent = faNum(mobile);
    document.getElementById("dash-avatar").textContent = sess.name.trim().charAt(0);
  }
  function rerender() { var y = window.scrollY; route(); window.scrollTo(0, y); }

  /* ---------- invoice ---------- */
  function printOrder(o) {
    var box = document.getElementById("print-area"), a = o.address, t = o.totals;
    box.innerHTML = '<div class="inv"><header><div><h2>فاکتور فروش</h2><p>فروشگاه اینترنتی برنسی</p></div><div><p>شماره سفارش: <b dir="ltr">' + o.id + "</b></p><p>تاریخ: " + fmtDate(o.at) + "</p></div></header>" +
      "<section><b>گیرنده:</b> " + esc(a.name) + " — " + esc(a.mobile) + "<br>" + esc(a.province + "، " + a.city + "، " + a.address) + " — کد پستی: " + faNum(a.postal) + '</section><table><thead><tr><th>ردیف</th><th>کالا</th><th>تعداد</th><th>قیمت واحد</th><th>مبلغ</th></tr></thead><tbody>' +
      o.items.map(function (it, i) { return "<tr><td>" + faNum(i + 1) + "</td><td>" + esc(it.name) + "</td><td>" + faNum(it.qty) + "</td><td>" + money(it.price) + "</td><td>" + money(it.price * it.qty) + "</td></tr>"; }).join("") +
      '</tbody></table><dl><div><dt>جمع کالاها</dt><dd>' + money(t.subtotal) + "</dd></div><div><dt>تخفیف</dt><dd>" + money(t.discount) + "</dd></div><div><dt>هزینه ارسال</dt><dd>" + money(t.shipping) + "</dd></div><div class=\"tot\"><dt>مبلغ قابل پرداخت (تومان)</dt><dd>" + money(t.total) + "</dd></div></dl></div>";
    document.body.classList.add("printing-invoice");
    var done = function () { document.body.classList.remove("printing-invoice"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done); window.print();
  }

  /* ---------- events ---------- */
  function setErr(form, name, msg) {
    var el = form.elements[name]; if (!el) return;
    el.classList.toggle("is-bad", !!msg);
    var e = el.closest(".d-f"); if (e) e.querySelector(".d-err").textContent = msg || "";
  }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"), id = b.getAttribute("data-id");
    if (act === "logout") { Auth.logout(); location.href = "account-login.html"; }
    else if (act === "seed") { seedDemo(); rerender(); }
    else if (act === "filter") { filterState.f = b.getAttribute("data-f"); rerender(); }
    else if (act === "addcart") {
      var r = Cart.add(Number(id), 1);
      toast(r.ok ? "به سبد خرید اضافه شد." : r.message, r.ok ? "ok" : "warn");
    }
    else if (act === "unwish") { Wish.toggle(Number(id)); rerender(); }
    else if (act === "reorder") {
      var o = orders().filter(function (x) { return x.id === id; })[0], added = 0, skipped = 0;
      o.items.forEach(function (it) { var r = Cart.add(it.id, it.qty); if (r.ok) added++; else skipped++; });
      if (added) location.href = "product-cart.html"; else toast("هیچ‌کدام از اقلام این سفارش در حال حاضر موجود نیست.", "warn");
    }
    else if (act === "cancel") {
      if (!confirm("این سفارش لغو شود؟")) return;
      var os = orders(); os.forEach(function (x) { if (x.id === id) { x.cancelled = true; x.status = "لغو شده"; } }); saveOrders(os);
      toast("سفارش لغو شد.", "info"); rerender();
    }
    else if (act === "print") { printOrder(orders().filter(function (x) { return x.id === id; })[0]); }
    else if (act === "addr-new") { editingAddr = 0; rerender(); }
    else if (act === "addr-edit") { editingAddr = Number(id); rerender(); }
    else if (act === "addr-cancel") { editingAddr = null; rerender(); }
    else if (act === "addr-def") { var l = addresses(); l.forEach(function (a) { a.def = String(a.id) === id; }); write(K.addr, l); rerender(); toast("آدرس پیش‌فرض تغییر کرد.", "ok"); }
    else if (act === "addr-del") {
      if (!confirm("این آدرس حذف شود؟")) return;
      var ls = addresses().filter(function (a) { return String(a.id) !== id; }); if (ls.length && !ls.some(function (a) { return a.def; })) ls[0].def = true;
      write(K.addr, ls); rerender(); toast("آدرس حذف شد.", "info");
    }
  });
  root.addEventListener("input", function (e) {
    if (e.target.id === "order-q") { filterState.q = e.target.value; var pos = e.target.selectionStart; rerender(); var i = document.getElementById("order-q"); i.focus(); i.setSelectionRange(pos, pos); }
    if (e.target.closest(".d-f")) { var f = e.target.closest("form"); if (f) setErr(f, e.target.name, ""); }
  });
  root.addEventListener("change", function (e) {
    var p = e.target.getAttribute("data-pref"); if (!p) return;
    var pr = read(K.prefs, { sms: true, news: false }); pr[p] = e.target.checked; write(K.prefs, pr); toast("تنظیمات ذخیره شد.", "ok");
  });
  root.addEventListener("submit", function (e) {
    var f = e.target; e.preventDefault();
    if (f.id === "addr-form") {
      var v = f.elements, ok = true, first = null;
      function bad(n, m) { setErr(f, n, m); ok = false; if (!first) first = v[n]; }
      ["name", "mobile", "province", "city", "postal", "address"].forEach(function (n) { setErr(f, n, ""); });
      var mob = latin(v.mobile.value).replace(/\s/g, ""), post = latin(v.postal.value).replace(/[\s-]/g, "");
      if (v.name.value.trim().length < 3) bad("name", "نام گیرنده را وارد کنید.");
      if (!/^09\d{9}$/.test(mob)) bad("mobile", "شماره موبایل معتبر نیست.");
      if (!v.province.value) bad("province", "استان را انتخاب کنید.");
      if (v.city.value.trim().length < 2) bad("city", "شهر را وارد کنید.");
      if (!/^\d{10}$/.test(post)) bad("postal", "کد پستی باید ۱۰ رقم باشد.");
      if (v.address.value.trim().length < 10) bad("address", "آدرس را کامل‌تر بنویسید.");
      if (!ok) { first.focus(); return; }
      var l = addresses(), id = Number(f.getAttribute("data-id")) || 0;
      var rec = { id: id || Date.now(), label: v.label.value.trim() || "آدرس " + faNum(l.length + 1), name: v.name.value.trim(), mobile: mob, province: v.province.value, city: v.city.value.trim(), address: v.address.value.trim(), postal: post, def: v.def.checked };
      if (id) l = l.map(function (a) { return a.id === id ? rec : a; }); else l.push(rec);
      if (rec.def) l.forEach(function (a) { a.def = a.id === rec.id; }); else if (!l.some(function (a) { return a.def; })) l[0].def = true;
      write(K.addr, l); editingAddr = null; rerender(); toast("آدرس ذخیره شد.", "ok");
    }
    else if (f.id === "profile-form") {
      var nm = f.elements.name.value.trim().replace(/\s+/g, " "), em = f.elements.email.value.trim();
      setErr(f, "name", ""); setErr(f, "email", ""); var good = true;
      if (nm.length < 3 || !/\s/.test(nm)) { setErr(f, "name", "نام و نام خانوادگی را کامل وارد کنید."); good = false; }
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setErr(f, "email", "ایمیل معتبر نیست."); good = false; }
      if (!good) return;
      Auth.updateProfile({ name: nm, email: em }).then(function () { sess = Auth.session(); toast("اطلاعات حساب به‌روزرسانی شد.", "ok"); renderNav("profile"); })
        .catch(function (er) { setErr(f, er.field || "name", er.message); });
    }
    else if (f.id === "pw-form") {
      var o1 = f.elements.old.value, n1 = f.elements.new1.value, n2 = f.elements.new2.value, g2 = true;
      ["old", "new1", "new2"].forEach(function (n) { setErr(f, n, ""); });
      if (!o1) { setErr(f, "old", "رمز فعلی را وارد کنید."); g2 = false; }
      if (!Auth.validPassword(n1)) { setErr(f, "new1", "رمز جدید باید حداقل ۸ کاراکتر و شامل حرف انگلیسی و عدد باشد."); g2 = false; }
      else if (n1 === o1) { setErr(f, "new1", "رمز جدید باید با رمز فعلی متفاوت باشد."); g2 = false; }
      if (n2 !== n1) { setErr(f, "new2", "تکرار رمز با رمز جدید یکسان نیست."); g2 = false; }
      if (!g2) return;
      Auth.changePassword(o1, n1).then(function () { f.reset(); toast("رمز عبور با موفقیت تغییر کرد.", "ok"); })
        .catch(function (er) { setErr(f, er.field || "old", er.message); });
    }
  });
  window.addEventListener("hashchange", route);
  document.addEventListener("brancy:wishlist", function () { renderNav((location.hash.replace(/^#\/?/, "").split("/")[0]) || "overview"); });
  route();
})();
