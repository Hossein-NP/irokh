/* Count-up numbers: starts when the element scrolls into view (once). Persian digits + separators. */
(function () {
  "use strict";
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function fmt(n, pre) { return pre + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return FA[d]; }); }
  function run(el) {
    var to = +el.getAttribute("data-count"), pre = el.getAttribute("data-prefix") || "", dur = 1800, t0 = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = fmt(to, pre); return; }
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(to * e, pre);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function boot() {
    var els = [].slice.call(document.querySelectorAll("[data-count]")); if (!els.length) return;
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.textContent = fmt(+e.getAttribute("data-count"), e.getAttribute("data-prefix") || ""); }); return; }
    els.forEach(function (e) { e.textContent = fmt(0, e.getAttribute("data-prefix") || ""); });
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); run(x.target); } }); }, { threshold: 0.4 });
    els.forEach(function (e) { io.observe(e); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
