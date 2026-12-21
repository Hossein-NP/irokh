/* Brancy wishlist: heart buttons on every product card + data for the dashboard.
   Stored per user (or as guest) in localStorage and merged into the account on login. */
(function () {
  "use strict";
  var PRODUCTS = window.BRANCY_PRODUCTS || [], BY_ID = {};
  PRODUCTS.forEach(function (p) { BY_ID[p.id] = p; });
  var FA = "۰۱۲۳۴۵۶۷۸۹";

  function read(k, f) { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function session() { return read("brancy_session", null); }
  function key() { var s = session(); return s ? "brancy_wish_" + s.mobile : "brancy_wish_guest"; }
  function list() { return read(key(), []).filter(function (id) { return BY_ID[id]; }); }
  function has(id) { return list().indexOf(id) > -1; }

  function toast(msg, type) {
    if (window.__brancyToast) return window.__brancyToast(msg, type);
  }
  /* Wishlist needs an account: guests are sent to the login page and return here afterwards. */
  function needLogin() {
    if (session()) return false;
    toast("برای افزودن به علاقه‌مندی‌ها ابتدا وارد حساب کاربری شوید.", "warn");
    var next = (location.pathname.split("/").pop() || "index.html") + location.search;
    setTimeout(function () { location.href = "account-login.html?next=" + encodeURIComponent(next); }, 1300);
    return true;
  }
  function toggle(id) {
    if (needLogin()) return null;
    var l = list(), i = l.indexOf(id), on = i === -1;
    if (on) l.unshift(id); else l.splice(i, 1);
    write(key(), l); paint();
    document.dispatchEvent(new CustomEvent("brancy:wishlist", { detail: { id: id, on: on } }));
    return on;
  }
  function merge() {
    var g = read("brancy_wish_guest", []);
    if (!session() || !g.length) { paint(); return; }
    var mine = read(key(), []);
    g.forEach(function (id) { if (mine.indexOf(id) === -1) mine.push(id); });
    write(key(), mine);
    try { localStorage.removeItem("brancy_wish_guest"); } catch (e) {}
    paint();
  }

  function paint(root) {
    var l = list();
    (root || document).querySelectorAll(".product-item[data-product-id]").forEach(function (card) {
      var on = l.indexOf(Number(card.getAttribute("data-product-id"))) > -1;
      card.querySelectorAll(".action-btn-wishlist").forEach(function (b) {
        b.removeAttribute("data-bs-toggle"); b.removeAttribute("data-bs-target");
        b.classList.toggle("is-wished", on);
        b.setAttribute("aria-pressed", on);
        b.setAttribute("aria-label", on ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها");
        var i = b.querySelector("i"); if (i) i.className = "fa " + (on ? "fa-heart" : "fa-heart-o");
      });
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest(".product-item .action-btn-wishlist"); if (!b) return;
    e.preventDefault();
    var card = b.closest("[data-product-id]"); if (!card) return;
    var id = Number(card.getAttribute("data-product-id"));
    var on = toggle(id);
    if (on === null) return;
    toast(on ? "به علاقه‌مندی‌ها اضافه شد." : "از علاقه‌مندی‌ها حذف شد.", on ? "ok" : "info");
  });
  document.addEventListener("DOMContentLoaded", function () { paint(); });
  window.addEventListener("storage", function (e) { if (e.key && e.key.indexOf("brancy_wish_") === 0) paint(); });

  window.BrancyWish = { list: list, has: has, toggle: toggle, merge: merge, paint: paint };
})();
