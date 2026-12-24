/* Brancy compare: state in localStorage (guests too), compare buttons on product cards,
   a floating tray, and a heart/compare counter in the header. Max 4 products. */
(function () {
  "use strict";
  var KEY = "brancy_compare", MAX = 4, P = window.BRANCY_PRODUCTS || [], BY = {};
  P.forEach(function (p) { BY[p.id] = p; });
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function read() { try { return (JSON.parse(localStorage.getItem(KEY)) || []).filter(function (id) { return BY[id]; }).slice(0, MAX); } catch (e) { return []; } }
  function write(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }
  function toast(m, t) { if (window.__brancyToast) window.__brancyToast(m, t); }
  function list() { return read(); }
  function has(id) { return read().indexOf(id) > -1; }
  function toggle(id) {
    var l = read(), i = l.indexOf(id);
    if (i > -1) { l.splice(i, 1); write(l); changed(id, false); return false; }
    if (l.length >= MAX) { toast("حداکثر " + faNum(MAX) + " محصول را می‌توان مقایسه کرد. ابتدا یکی را حذف کنید.", "warn"); return null; }
    l.push(id); write(l); changed(id, true); return true;
  }
  function remove(id) { var l = read().filter(function (x) { return x !== id; }); write(l); changed(id, false); }
  function clear() { write([]); changed(0, false); }
  function changed(id, on) { paint(); tray(); document.dispatchEvent(new CustomEvent("brancy:compare", { detail: { id: id, on: on } })); }

  function paint(root) {
    var l = read();
    (root || document).querySelectorAll(".action-btn-compare, .pd-compare-btn").forEach(function (b) {
      var id = Number(b.getAttribute("data-compare-id")), on = l.indexOf(id) > -1;
      b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", on ? "حذف از مقایسه" : "افزودن به مقایسه");
      b.title = on ? "حذف از مقایسه" : "افزودن به مقایسه";
      var t = b.querySelector("span"); if (t) t.textContent = on ? "در مقایسه" : "مقایسه";
    });
  }
  function addButtons() {
    document.querySelectorAll(".product-item[data-product-id]").forEach(function (card) {
      if (card.querySelector(".action-btn-compare")) return;
      var th = card.querySelector(".product-thumb"); if (!th) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "action-btn-compare";
      b.setAttribute("data-compare-id", card.getAttribute("data-product-id")); b.innerHTML = '<i class="fa fa-exchange"></i>';
      th.appendChild(b);
    });
    paint();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".action-btn-compare, .pd-compare-btn"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var id = Number(b.getAttribute("data-compare-id")), r = toggle(id);
    if (r === true) toast("به مقایسه اضافه شد.", "ok"); else if (r === false) toast("از مقایسه حذف شد.", "info");
  }, true);

  /* floating tray */
  var trayEl;
  function tray() {
    if (/product-compare\.html$/.test(location.pathname)) return;
    var l = read();
    if (!trayEl) { trayEl = document.createElement("div"); trayEl.className = "cmp-tray"; trayEl.setAttribute("role", "region"); trayEl.setAttribute("aria-label", "مقایسه‌ی محصولات"); document.body.appendChild(trayEl); }
    trayEl.classList.toggle("is-open", l.length > 0); document.body.classList.toggle("cmp-open", l.length > 0);
    var slots = ""; for (var k = l.length; k < MAX; k++) slots += '<span class="cmp-slot" aria-hidden="true">+</span>';
    trayEl.innerHTML = '<div class="cmp-thumbs">' + l.map(function (id) { var p = BY[id];
      return '<span class="cmp-thumb" title="' + p.name.replace(/"/g, "") + '"><img src="assets/images/' + p.img + '" alt="' + p.name.replace(/"/g, "") + '"><button type="button" data-cmp-rm="' + id + '" aria-label="حذف ' + p.name.replace(/"/g, "") + '">×</button></span>'; }).join("") + slots + "</div>" +
      '<div class="cmp-info"><b>' + faNum(l.length) + " از " + faNum(MAX) + "</b><span>" + (l.length < 2 ? "حداقل ۲ محصول انتخاب کنید" : "آماده‌ی مقایسه") + "</span></div>" +
      '<button type="button" class="cmp-clear" data-cmp-clear aria-label="پاک کردن همه"><i class="fa fa-trash-o"></i><span>پاک کردن</span></button>' +
      '<a class="cmp-go' + (l.length < 2 ? " is-disabled" : "") + '" href="product-compare.html"' + (l.length < 2 ? ' aria-disabled="true"' : "") + ">مقایسه<span class=\"cmp-n\">" + faNum(l.length) + "</span></a>";
  }
  document.addEventListener("click", function (e) {
    var r = e.target.closest("[data-cmp-rm]"); if (r) { remove(Number(r.getAttribute("data-cmp-rm"))); return; }
    if (e.target.closest("[data-cmp-clear]")) { clear(); return; }
    var g = e.target.closest(".cmp-go.is-disabled"); if (g) { e.preventDefault(); toast("برای مقایسه حداقل دو محصول انتخاب کنید.", "warn"); }
  });

  /* header: wishlist link with counter */
  function headerCount() {
    var a = document.querySelector(".header-wish-btn"); if (!a) return;
    var s = null; try { s = JSON.parse(localStorage.getItem("brancy_session")); } catch (e) {}
    var n = window.BrancyWish && s ? window.BrancyWish.list().length : 0, b = a.querySelector(".cart-badge");
    if (b) { b.textContent = faNum(n); b.hidden = !n; }
  }
  document.addEventListener("brancy:wishlist", headerCount);
  window.addEventListener("storage", function (e) { if (e.key && /^brancy_(wish|session|compare)/.test(e.key)) { headerCount(); paint(); tray(); } });

  var timer;
  function boot() {
    addButtons(); tray(); headerCount();
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(addButtons, 60); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.BrancyCompare = { list: list, has: has, toggle: toggle, remove: remove, clear: clear, paint: paint, max: MAX };
})();
