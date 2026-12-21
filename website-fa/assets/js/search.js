/* Brancy search: Persian-aware product search.
   - header search form on every page (live suggestions + recent searches)
   - results page (search.html): filter by category, sort, pagination
   Works fully in the browser on top of window.BRANCY_PRODUCTS. */
(function () {
  "use strict";
  var PRODUCTS = window.BRANCY_PRODUCTS || [];
  var PAGE_SIZE = 9;
  var RECENT_KEY = "brancy_recent_searches";

  /* ---------- text helpers ---------- */
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function faNum(n) {
    return String(n).replace(/\d/g, function (d) { return FA[d]; });
  }
  function faMoney(n) {
    return faNum(Number(n).toLocaleString("en-US").replace(/,/g, "٬"));
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* 1:1 character folding (same length as input, so match positions can be used for highlighting) */
  function fold(s) {
    return String(s).toLowerCase()
      .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[ةۀ]/g, "ه")
      .replace(/[أإٱآ]/g, "ا").replace(/ؤ/g, "و").replace(/ئ/g, "ی")
      .replace(/[۰-۹]/g, function (d) { return String(FA.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); })
      .replace(/[ً-ٟـ]/g, "‌");   // diacritics / tatweel -> neutral char
  }
  function compact(s) { return fold(s).replace(/[\s‌‍]+/g, ""); }
  function words(s) { return fold(s).split(/[\s‌‍\-\/،,.:؛;!؟?()]+/).filter(Boolean); }

  function lev1(a, b) {                       // true if edit distance <= 1
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }

  /* pre-compute an index for every product */
  var INDEX = PRODUCTS.map(function (p) {
    return {
      p: p,
      nameW: words(p.name), nameC: compact(p.name),
      brandC: compact(p.brand), catC: compact(p.category),
      tagW: words(p.tags), tagC: compact(p.tags)
    };
  });

  function scoreToken(ix, t, tc) {
    var s = 0, i, w;
    for (i = 0; i < ix.nameW.length; i++) {
      w = ix.nameW[i];
      if (w === t) { s = Math.max(s, 12); }
      else if (w.indexOf(t) === 0) { s = Math.max(s, 10); }
    }
    var sub = tc.length >= 3;                  // 1-2 letter tokens only match at the start of a word
    if (!s && sub && ix.nameC.indexOf(tc) > -1) s = 7;
    if (sub && ix.brandC.indexOf(tc) > -1) s = Math.max(s, 6);
    if (sub && ix.catC.indexOf(tc) > -1) s = Math.max(s, 5);
    if (!sub && ix.brandC.indexOf(tc) === 0) s = Math.max(s, 6);
    if (!s) {
      for (i = 0; i < ix.tagW.length; i++) {
        if (ix.tagW[i].indexOf(t) === 0) { s = 4; break; }
      }
      if (!s && sub && ix.tagC.indexOf(tc) > -1) s = 3;
    }
    if (!s && tc.length >= 4) {                 // small typo tolerance
      var all = ix.nameW.concat(ix.tagW);
      for (i = 0; i < all.length; i++) {
        w = all[i];
        if (lev1(t, w) || (w.length > t.length && lev1(t, w.slice(0, t.length)))) { s = 2; break; }
      }
    }
    return s;
  }

  /** every word of the query must match something -> AND search */
  function search(query) {
    var toks = words(query);
    if (!toks.length) return PRODUCTS.map(function (p) { return { p: p, score: 0 }; });
    var res = [];
    INDEX.forEach(function (ix) {
      var total = 0, ok = true;
      for (var i = 0; i < toks.length; i++) {
        var sc = scoreToken(ix, toks[i], toks[i]);
        if (!sc) { ok = false; break; }
        total += sc;
      }
      if (ok) {
        if (ix.nameC.indexOf(compact(query)) > -1) total += 8;        // whole phrase in the name
        total += ix.p.rating * 0.2 + Math.min(ix.p.reviews, 300) / 300;   // popular items first on ties
        res.push({ p: ix.p, score: total });
      }
    });
    return res.sort(function (a, b) { return b.score - a.score; });
  }

  function highlight(text, query) {
    var f = fold(text), mark = new Array(text.length + 1).join("0").split("");
    words(query).forEach(function (t) {
      if (t.length < 2) return;
      var at = f.indexOf(t);
      while (at > -1) {
        for (var k = at; k < at + t.length; k++) mark[k] = "1";
        at = f.indexOf(t, at + t.length);
      }
    });
    var out = "", open = false;
    for (var i = 0; i < text.length; i++) {
      if (mark[i] === "1" && !open) { out += "<mark>"; open = true; }
      if (mark[i] !== "1" && open) { out += "</mark>"; open = false; }
      out += esc(text[i]);
    }
    return out + (open ? "</mark>" : "");
  }

  /* ---------- recent searches ---------- */
  function getRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch (e) { return []; }
  }
  function addRecent(q) {
    q = q.trim(); if (!q) return;
    try {
      var list = getRecent().filter(function (x) { return x !== q; });
      list.unshift(q);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
    } catch (e) {}
  }
  function clearRecent() { try { localStorage.removeItem(RECENT_KEY); } catch (e) {} }

  function searchUrl(q, extra) {
    var u = "search.html?q=" + encodeURIComponent(q);
    return extra ? u + extra : u;
  }

  /* ---------- header search (offcanvas) ---------- */
  function initHeaderSearch() {
    var forms = document.querySelectorAll("#AsideOffcanvasSearch form, form.js-search-form");
    forms.forEach(function (form) {
      var input = form.querySelector("input[type=search], input[type=text]");
      if (!input) return;
      form.setAttribute("action", "search.html");
      form.setAttribute("method", "get");
      form.setAttribute("role", "search");
      input.setAttribute("name", "q");
      input.setAttribute("autocomplete", "off");

      var box = document.createElement("div");
      box.className = "search-suggest";
      box.hidden = true;
      box.setAttribute("role", "listbox");
      (input.parentNode.classList.contains("position-relative") ? input.parentNode : form).appendChild(box);
      var active = -1;

      function items() { return box.querySelectorAll("a.search-suggest-item"); }
      function setActive(n) {
        var list = items(); if (!list.length) return;
        active = (n + list.length) % list.length;
        list.forEach(function (el, i) { el.classList.toggle("is-active", i === active); });
      }
      function renderRecent() {
        var r = getRecent();
        if (!r.length) { box.hidden = true; return; }
        box.innerHTML = '<div class="search-suggest-head"><span>جستجوهای اخیر</span><button type="button" class="search-suggest-clear">پاک کردن</button></div>' +
          r.map(function (q) {
            return '<a class="search-suggest-item" href="' + searchUrl(q) + '"><i class="fa fa-history"></i><span>' + esc(q) + '</span></a>';
          }).join("");
        box.hidden = false; active = -1;
      }
      function render() {
        var q = input.value.trim();
        if (!q) { renderRecent(); return; }
        var hits = search(q).slice(0, 5);
        if (!hits.length) {
          box.innerHTML = '<div class="search-suggest-empty">محصولی با «' + esc(q) + '» پیدا نشد؛ املای کلمه را بررسی کنید یا عبارت کوتاه‌تری بنویسید.</div>';
        } else {
          box.innerHTML = hits.map(function (h) {
            var p = h.p;
            return '<a class="search-suggest-item" href="' + searchUrl(p.name) + '">' +
              '<img src="assets/images/' + p.img + '" alt="" width="44" height="54">' +
              '<span class="search-suggest-text"><span class="search-suggest-name">' + highlight(p.name, q) + '</span>' +
              '<span class="search-suggest-meta">' + esc(p.category) + ' · ' + faMoney(p.price) + ' تومان</span></span></a>';
          }).join("") + '<a class="search-suggest-all" href="' + searchUrl(q) + '">نمایش همه نتایج «' + esc(q) + '»</a>';
        }
        box.hidden = false; active = -1;
      }

      input.addEventListener("input", render);
      input.addEventListener("focus", render);
      input.addEventListener("keydown", function (e) {
        if (box.hidden) return;
        if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
        else if (e.key === "Enter" && active > -1) { e.preventDefault(); items()[active].click(); }
        else if (e.key === "Escape") { box.hidden = true; }
      });
      box.addEventListener("click", function (e) {
        if (e.target.closest(".search-suggest-clear")) { clearRecent(); box.hidden = true; return; }
        var a = e.target.closest("a"); if (!a) return;
        e.preventDefault();
        var q = new URL(a.href, location.href).searchParams.get("q") || "";
        addRecent(q); location.href = a.getAttribute("href");
      });
      document.addEventListener("click", function (e) { if (!form.contains(e.target)) box.hidden = true; });
      form.addEventListener("submit", function (e) {
        var q = input.value.trim();
        e.preventDefault();
        if (!q) { input.focus(); return; }
        addRecent(q); location.href = searchUrl(q);
      });
      var off = document.getElementById("AsideOffcanvasSearch");
      if (off) off.addEventListener("shown.bs.offcanvas", function () { input.focus(); });
    });
  }

  /* ---------- results page ---------- */
  function cardHtml(p, q) {
    var stars = "", full = Math.floor(p.rating), half = p.rating - full >= 0.5;
    for (var i = 0; i < 5; i++) {
      stars += '<i class="fa ' + (i < full ? "fa-star" : (i === full && half ? "fa-star-half-o" : "fa-star-o")) + '"></i>';
    }
    return '<div class="col-6 col-lg-4 mb-4 mb-sm-8"><div class="product-item" data-product-id="' + p.id + '">' +
      '<div class="product-thumb"><a class="d-block" href="product-details.html?id=' + p.id + '">' +
      '<img src="assets/images/' + p.img + '" width="370" height="450" alt="' + esc(p.name) + '"></a>' +
      (p.isNew ? '<span class="flag-new">جدید</span>' : "") +
      '<div class="product-action">' +
      '<button type="button" class="product-action-btn action-btn-quick-view" data-bs-toggle="modal" data-bs-target="#action-QuickViewModal"><i class="fa fa-expand"></i></button>' +
      '<button type="button" class="product-action-btn action-btn-cart" data-bs-toggle="modal" data-bs-target="#action-CartAddModal"><span>افزودن به سبد</span></button>' +
      '<button type="button" class="product-action-btn action-btn-wishlist" data-bs-toggle="modal" data-bs-target="#action-WishlistModal"><i class="fa fa-heart-o"></i></button>' +
      '</div></div>' +
      '<div class="product-info"><div class="product-rating"><div class="rating">' + stars + '</div>' +
      '<div class="reviews">' + faNum(p.reviews) + ' نظر</div></div>' +
      '<div class="product-brand">' + esc(p.brand) + ' · ' + esc(p.category) + '</div>' +
      '<h4 class="title"><a href="product-details.html?id=' + p.id + '">' + highlight(p.name, q) + '</a></h4>' +
      '<div class="prices"><span class="price">' + faMoney(p.price) + ' <small>تومان</small></span>' +
      (p.old ? '<span class="price-old">' + faMoney(p.old) + '</span>' : "") + '</div></div>' +
      '<div class="product-action-bottom">' +
      '<button type="button" class="product-action-btn action-btn-quick-view" data-bs-toggle="modal" data-bs-target="#action-QuickViewModal"><i class="fa fa-expand"></i></button>' +
      '<button type="button" class="product-action-btn action-btn-wishlist" data-bs-toggle="modal" data-bs-target="#action-WishlistModal"><i class="fa fa-heart-o"></i></button>' +
      '<button type="button" class="product-action-btn action-btn-cart" data-bs-toggle="modal" data-bs-target="#action-CartAddModal"><span>افزودن به سبد</span></button>' +
      '</div></div></div>';
  }

  function initResultsPage() {
    var root = document.getElementById("search-results");
    if (!root) return;
    var params = new URLSearchParams(location.search);
    var state = {
      q: (params.get("q") || "").trim(),
      cat: params.get("cat") || "",
      sort: params.get("sort") || "relevance",
      page: Math.max(1, parseInt(params.get("page"), 10) || 1)
    };
    var elInput = document.getElementById("search-page-input"),
        elTitle = document.getElementById("search-title"),
        elCount = document.getElementById("search-count"),
        elCats = document.getElementById("search-cats"),
        elSort = document.getElementById("search-sort"),
        elPager = document.getElementById("search-pager"),
        elEmpty = document.getElementById("search-empty");

    elInput.value = state.q;
    elSort.value = state.sort;
    if (state.q) addRecent(state.q);

    var SORTS = {
      relevance: null,
      cheap: function (a, b) { return a.p.price - b.p.price; },
      expensive: function (a, b) { return b.p.price - a.p.price; },
      popular: function (a, b) { return b.p.reviews - a.p.reviews; },
      rating: function (a, b) { return b.p.rating - a.p.rating || b.p.reviews - a.p.reviews; },
      newest: function (a, b) { return (b.p.isNew ? 1 : 0) - (a.p.isNew ? 1 : 0) || b.p.id - a.p.id; }
    };

    function syncUrl() {
      var u = new URLSearchParams();
      if (state.q) u.set("q", state.q);
      if (state.cat) u.set("cat", state.cat);
      if (state.sort !== "relevance") u.set("sort", state.sort);
      if (state.page > 1) u.set("page", state.page);
      var s = u.toString();
      try { history.replaceState(null, "", "search.html" + (s ? "?" + s : "")); } catch (e) {}
    }

    function render() {
      var all = search(state.q);
      var catCount = {};
      all.forEach(function (r) { catCount[r.p.category] = (catCount[r.p.category] || 0) + 1; });
      var cats = Object.keys(catCount).sort(function (a, b) { return catCount[b] - catCount[a]; });
      if (state.cat && !catCount[state.cat]) state.cat = "";

      var list = state.cat ? all.filter(function (r) { return r.p.category === state.cat; }) : all.slice();
      if (SORTS[state.sort]) list.sort(SORTS[state.sort]);

      var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      state.page = Math.min(state.page, pages);
      var slice = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

      elTitle.textContent = state.q ? "نتایج جستجو برای «" + state.q + "»" : "همه محصولات";
      document.title = (state.q ? "جستجوی «" + state.q + "»" : "جستجو") + " | فروشگاه برنسی";
      elCount.textContent = list.length ? faNum(list.length) + " محصول پیدا شد" : "نتیجه‌ای پیدا نشد";

      elCats.innerHTML = cats.length > 1 || state.cat
        ? '<button type="button" class="search-chip' + (!state.cat ? " is-active" : "") + '" data-cat="">همه <span>' + faNum(all.length) + '</span></button>' +
          cats.map(function (c) {
            return '<button type="button" class="search-chip' + (state.cat === c ? " is-active" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + ' <span>' + faNum(catCount[c]) + '</span></button>';
          }).join("")
        : "";

      root.innerHTML = slice.map(function (r) { return cardHtml(r.p, state.q); }).join("");
      if (window.BrancyCart) window.BrancyCart.enhance(root);
      if (window.BrancyWish) window.BrancyWish.paint(root);
      elEmpty.hidden = list.length > 0;
      if (!list.length) renderEmpty();

      var html = "";
      if (pages > 1) {
        html += '<li class="page-item"><a class="page-link previous" href="#" data-page="' + Math.max(1, state.page - 1) + '" aria-label="قبلی"><span class="fa fa-chevron-right" aria-hidden="true"></span></a></li>';
        for (var i = 1; i <= pages; i++) {
          html += '<li class="page-item' + (i === state.page ? " active" : "") + '"><a class="page-link" href="#" data-page="' + i + '">' + faNum(i) + '</a></li>';
        }
        html += '<li class="page-item"><a class="page-link next" href="#" data-page="' + Math.min(pages, state.page + 1) + '" aria-label="بعدی"><span class="fa fa-chevron-left" aria-hidden="true"></span></a></li>';
      }
      elPager.innerHTML = html;
      elPager.parentNode.hidden = pages < 2;
      syncUrl();
    }

    function renderEmpty() {
      var terms = ["سرم", "ضدآفتاب", "رژ لب", "شامپو", "کرم مرطوب‌کننده", "ماسک مو"];
      var box = document.getElementById("search-empty-terms");
      box.innerHTML = terms.map(function (t) {
        return '<a class="search-chip" href="' + searchUrl(t) + '">' + esc(t) + '</a>';
      }).join("");
    }

    elCats.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]"); if (!b) return;
      state.cat = b.getAttribute("data-cat"); state.page = 1; render();
    });
    elSort.addEventListener("change", function () { state.sort = elSort.value; state.page = 1; render(); });
    elPager.addEventListener("click", function (e) {
      var a = e.target.closest("[data-page]"); if (!a) return;
      e.preventDefault(); state.page = parseInt(a.getAttribute("data-page"), 10); render();
      window.scrollTo({ top: document.getElementById("search-top").offsetTop - 20, behavior: "smooth" });
    });
    document.getElementById("search-page-form").addEventListener("submit", function (e) {
      e.preventDefault();
      state.q = elInput.value.trim(); state.cat = ""; state.page = 1;
      if (state.q) addRecent(state.q);
      render();
    });
    render();
  }

  window.BrancySearch = { search: search, fold: fold, cardHtml: cardHtml };
  function boot() { initHeaderSearch(); initResultsPage(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
