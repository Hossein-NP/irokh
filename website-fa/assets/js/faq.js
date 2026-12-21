/* FAQ: category chips + live search over the accordion items. */
(function () {
  "use strict";
  var acc = document.getElementById("FaqAccordion"); if (!acc) return;
  var items = [].slice.call(acc.querySelectorAll(".accordion-item")), q = document.getElementById("faq-q"), none = document.getElementById("faq-none"), cat = "";
  function fold(s) { return String(s).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ").replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }).toLowerCase(); }
  var texts = items.map(function (i) { return fold(i.textContent); });
  function apply() {
    var words = fold(q.value).trim().split(/\s+/).filter(Boolean), shown = 0, opened = false;
    items.forEach(function (it, i) {
      var ok = (!cat || it.getAttribute("data-cat") === cat) && words.every(function (w) { return texts[i].indexOf(w) > -1; });
      it.hidden = !ok; if (ok) shown++;
      if (!ok) { var c = it.querySelector(".collapse.show"); if (c && window.bootstrap) bootstrap.Collapse.getOrCreateInstance(c, { toggle: false }).hide(); }
    });
    none.hidden = shown > 0;
  }
  q.addEventListener("input", apply);
  document.querySelector(".faq-chips").addEventListener("click", function (e) {
    var b = e.target.closest(".faq-chip"); if (!b) return;
    cat = b.getAttribute("data-cat"); [].forEach.call(document.querySelectorAll(".faq-chip"), function (x) { x.classList.toggle("is-on", x === b); }); apply();
  });
})();
