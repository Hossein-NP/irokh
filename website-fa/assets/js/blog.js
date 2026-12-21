/* Brancy magazine: list page (blog-right-sidebar.html) + article page (blog-details.html).
   Articles live in this array; replace with an API call later. */
(function () {
  "use strict";
  var POSTS = [
    { id: 1, title: "راهنمای کامل روتین پوست در زمستان؛ از پاکسازی تا ضدآفتاب", cat: "مراقبت پوست", author: "دکتر مریم صالحی", date: "2026-12-14", read: 7, img: 1, tags: ["پوست خشک", "روتین", "مرطوب‌کننده"],
      excerpt: "سرما و هوای خشک بیرون و گرمای خانه، سد دفاعی پوست را ضعیف می‌کند. با چند تغییر ساده در روتین روزانه می‌توانید پوستی نرم و آبرسانی‌شده داشته باشید.",
      body: [["p", "با آمدن زمستان، رطوبت هوا کاهش پیدا می‌کند و پوست سریع‌تر آب از دست می‌دهد. نتیجه‌اش خشکی، پوسته‌پوسته شدن و حساسیت بیشتر است. خبر خوب این است که با کمی تغییر در روتین می‌شود جلوی بیشتر این مشکلات را گرفت."],
        ["h", "۱. پاکسازی ملایم"], ["p", "ژل‌ها و فوم‌های قوی چربی طبیعی پوست را می‌شویند. در زمستان از یک پاک‌کننده‌ی ملایم بدون سولفات استفاده کنید و صورت را با آب ولرم بشویید، نه آب داغ."],
        ["h", "۲. لایه‌ی آبرسان زیر مرطوب‌کننده"], ["p", "سرم‌های حاوی هیالورونیک اسید را روی پوست کمی نمدار بزنید و بلافاصله روی آن کرم مرطوب‌کننده بمالید تا آب در پوست حبس شود."],
        ["ul", ["شب‌ها از کرم غنی‌تر و روزها از لایه‌ی سبک‌تر استفاده کنید.", "لایه‌برداری را به هفته‌ای یک بار کاهش دهید.", "لب و دست‌ها را فراموش نکنید."]],
        ["h", "۳. ضدآفتاب را کنار نگذارید"], ["p", "اشعه‌ی UV در زمستان هم وجود دارد، به‌خصوص اگر در برف یا پشت پنجره‌ی آفتاب‌گیر باشید. هر روز صبح یک ضدآفتاب SPF30 تا SPF50 بزنید."]],
      shop: ["سرم هیالورونیک", "سرم"] },
    { id: 2, title: "ویتامین C را چطور و چه زمانی در روتین پوست استفاده کنیم؟", cat: "مراقبت پوست", author: "نگار فرهمند", date: "2026-12-09", read: 5, img: 2, tags: ["ویتامین C", "روشن‌کننده", "سرم"],
      excerpt: "ویتامین C یکی از پراستفاده‌ترین آنتی‌اکسیدان‌ها برای روشن‌کردن پوست و کم‌رنگ‌کردن لکه‌هاست؛ اما ترتیب و زمان استفاده‌ی درست اهمیت دارد.",
      body: [["p", "ویتامین C با خنثی‌کردن رادیکال‌های آزاد از پوست در برابر آسیب محافظت می‌کند و به یکنواختی رنگ پوست کمک می‌کند. بهترین زمان استفاده، صبح و قبل از ضدآفتاب است."],
        ["h", "ترتیب درست مصرف"], ["ul", ["پاک‌کننده", "سرم ویتامین C روی پوست خشک", "مرطوب‌کننده", "ضدآفتاب"]],
        ["p", "اگر پوست حساس دارید، با غلظت کم شروع کنید و ابتدا یک روز در میان استفاده کنید. سرم را در ظرف تیره و دور از نور نگه دارید تا اکسید نشود."]],
      shop: ["سرم ویتامین C", "سرم"] },
    { id: 3, title: "انتخاب ضدآفتاب مناسب پوست چرب و مختلط؛ ۵ نکته‌ی مهم", cat: "ضدآفتاب", author: "دکتر مریم صالحی", date: "2026-12-03", read: 6, img: 3, tags: ["ضدآفتاب", "پوست چرب", "SPF"],
      excerpt: "ضدآفتاب‌های سنگین برای پوست چرب آزاردهنده‌اند. بافت، عدد SPF و نوع فیلتر را چطور انتخاب کنیم که هم محافظت کامل باشد و هم براق نشویم؟",
      body: [["p", "بسیاری از افراد با پوست چرب به‌خاطر حس چسبندگی، ضدآفتاب را کنار می‌گذارند. اما امروز فرمول‌های سبک، بی‌رنگ و مات‌کننده زیاد پیدا می‌شود."],
        ["h", "نکته‌های انتخاب"], ["ul", ["SPF بین ۳۰ تا ۵۰ برای استفاده‌ی روزانه کافی است.", "به‌دنبال برچسب Broad Spectrum یا محافظت UVA/UVB باشید.", "بافت ژلی یا فلوئید برای پوست چرب مناسب‌تر است.", "هر ۲ تا ۳ ساعت در مواجهه‌ی مستقیم با آفتاب تجدید کنید.", "ضدآفتاب رنگی می‌تواند جای پایه‌ی سبک را هم بگیرد."]]],
      shop: ["ضدآفتاب", "ضدآفتاب"] },
    { id: 4, title: "ماندگاری میکاپ را تا آخر شب حفظ کنید: از پرایمر تا اسپری فیکس", cat: "آرایش", author: "رزا کمالی", date: "2026-11-28", read: 4, img: 1, tags: ["میکاپ", "اسپری فیکس", "مهمانی"],
      excerpt: "آرایشی که بعد از چند ساعت می‌ریزد یا حالت کیکی پیدا می‌کند معمولاً مشکلش در آماده‌سازی پوست و ترتیب لایه‌هاست، نه کیفیت محصول.",
      body: [["p", "ماندگاری آرایش از پوست شروع می‌شود. پوست باید آبرسانی شده اما چرب نباشد. بعد از کرم مرطوب‌کننده چند دقیقه صبر کنید تا کاملاً جذب شود."],
        ["h", "مراحل پیشنهادی"], ["ul", ["پرایمر فقط در نواحی چرب مثل T-zone", "پایه‌ی نازک و لایه‌لایه", "پودر مات‌کننده‌ی سبک", "اسپری فیکس‌کننده از فاصله‌ی ۲۰ تا ۳۰ سانتی‌متر"]]],
      shop: ["اسپری فیکس‌کننده", "فیکس کننده"] },
    { id: 5, title: "رژ لب مات یا مایع؟ راهنمای انتخاب بر اساس فرم لب و مناسبت", cat: "آرایش", author: "رزا کمالی", date: "2026-11-21", read: 4, img: 2, tags: ["رژ لب", "آرایش لب"],
      excerpt: "رژ لب‌های مات ماندگاری بالایی دارند اما اگر لب خشک باشد می‌توانند آزاردهنده شوند. چند ترفند ساده برای استفاده‌ی راحت‌تر.",
      body: [["p", "قبل از رژ لب مات، لب‌ها را با بالم مغذی آماده کنید و اضافه‌ی آن را با دستمال بگیرید. این کار باعث می‌شود رنگ یکدست بنشیند و ترک نیفتد."],
        ["h", "کدام را انتخاب کنیم؟"], ["ul", ["رژ جامد: مناسب استفاده‌ی روزمره و تجدید سریع", "رژ مایع مات: مناسب مهمانی و ماندگاری چندساعته", "لب‌های نازک: رنگ‌های روشن‌تر و کرم‌تر جلوه‌ی پرتری می‌دهند"]]],
      shop: ["رژ لب", "رژ لب"] },
    { id: 6, title: "ریزش مو در پاییز و زمستان؛ علت‌ها و راه‌های کاهش آن", cat: "مراقبت مو", author: "دکتر آرش نیکخواه", date: "2026-11-15", read: 6, img: 3, tags: ["ریزش مو", "شامپو", "ماسک مو"],
      excerpt: "افزایش ریزش مو در فصل‌های سرد طبیعی است، اما اگر شدید و طولانی شد باید دنبال علت‌های دیگر مثل کم‌خونی یا استرس گشت.",
      body: [["p", "چرخه‌ی رشد مو در پاییز تغییر می‌کند و بخشی از موها همزمان وارد فاز ریزش می‌شوند. معمولاً این وضعیت بعد از ۶ تا ۸ هفته خودبه‌خود بهتر می‌شود."],
        ["h", "چه کارهایی کمک می‌کند؟"], ["ul", ["شستشو با شامپوی ملایم و تقویت‌کننده", "ماسک‌های ترمیم‌کننده‌ی حاوی کراتین هفته‌ای یک تا دو بار", "پرهیز از سشوار داغ و بستن محکم مو", "تغذیه‌ی کافی و کنترل سطح آهن و ویتامین D"]],
        ["p", "اگر ریزش مو بیش از سه ماه ادامه داشت یا نواحی بدون مو دیدید، حتماً به پزشک پوست و مو مراجعه کنید."]],
      shop: ["شامپو ضدریزش", "شامپو"] },
    { id: 7, title: "نیاسینامید چیست و برای کدام نوع پوست مناسب است؟", cat: "مراقبت پوست", author: "نگار فرهمند", date: "2026-11-08", read: 5, img: 1, tags: ["نیاسینامید", "منافذ باز", "پوست چرب"],
      excerpt: "نیاسینامید (ویتامین B3) به کنترل چربی، کم‌رنگ‌کردن منافذ و بهبود لک‌ها کمک می‌کند و تقریباً برای اکثر پوست‌ها قابل‌تحمل است.",
      body: [["p", "نیاسینامید یکی از مواد چندمنظوره در مراقبت پوست است. غلظت ۵ تا ۱۰ درصد برای بیشتر افراد مناسب است و می‌توان آن را صبح و شب استفاده کرد."],
        ["h", "فواید اصلی"], ["ul", ["کنترل ترشح چربی", "کاهش ظاهر منافذ باز", "تقویت سد دفاعی پوست", "کمک به یکنواختی رنگ پوست"]],
        ["p", "در شروع استفاده، ممکن است کمی قرمزی یا گزگز خفیف داشته باشید. در این صورت تعداد دفعات را کم کنید."]],
      shop: ["سرم نیاسینامید", "نیاسینامید"] },
    { id: 8, title: "مراقبت از دست و ناخن در هوای سرد", cat: "نکات و آموزش", author: "رزا کمالی", date: "2026-11-02", read: 3, img: 2, tags: ["کرم دست", "ناخن", "زمستان"],
      excerpt: "دست‌ها بیشتر از هر جای دیگر بدن در معرض سرما و شست‌وشو هستند. چند عادت ساده از ترک‌خوردگی و شکنندگی ناخن جلوگیری می‌کند.",
      body: [["p", "بعد از هر بار شست‌وشوی دست‌ها کرم مغذی بزنید، حتی اگر فقط کمی. شب‌ها یک لایه‌ی ضخیم‌تر بمالید و دستکش نخی بپوشید تا صبح نرم‌تر شوند."],
        ["ul", ["هنگام ظرف‌شویی از دستکش استفاده کنید.", "ناخن‌ها را با روغن یا کرم ناخن ماساژ دهید.", "از استون زیاد استفاده نکنید."]]],
      shop: ["کرم دست و ناخن", "کرم دست"] },
    { id: 9, title: "۷ اشتباه رایج در مراقبت از پوست که باید همین امروز کنار بگذارید", cat: "نکات و آموزش", author: "دکتر مریم صالحی", date: "2026-10-25", read: 8, img: 3, tags: ["روتین", "اشتباهات رایج", "پوست حساس"],
      excerpt: "استفاده‌ی هم‌زمان از چند ماده‌ی فعال، شستن بیش از حد صورت و رد کردن ضدآفتاب از اشتباه‌هایی است که مانع نتیجه‌گیری می‌شود.",
      body: [["p", "بیشتر مشکلات پوستی از انتخاب نادرست محصول ناشی نمی‌شود، بلکه از روش استفاده است. این فهرست را با روتین خودتان مقایسه کنید."],
        ["ul", ["شستن صورت بیش از دو بار در روز", "لایه‌برداری روزانه", "استفاده هم‌زمان از چند اسید و رتینول", "نادیده‌گرفتن ضدآفتاب", "فشردن جوش‌ها با دست", "تغییر مداوم محصولات بدون صبر کافی (حداقل ۴ تا ۸ هفته)", "خوابیدن با آرایش"]],
        ["p", "تغییر یک یا دو مورد از این عادت‌ها گاهی بیشتر از خرید یک محصول جدید اثر دارد."]],
      shop: ["محصولات مراقبت پوست", "پوست"] }
  ];
  var PER = 6, FA = "۰۱۲۳۴۵۶۷۸۹";
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var dateFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric" });
  function fdate(iso) { return dateFmt.format(new Date(iso + "T12:00:00")); }
  function fold(s) { return String(s).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\u200c]/g, " ").replace(/[٠-٩۰-۹]/g, function (d) { return String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(d) % 10); }).toLowerCase(); }
  function byId(id) { return POSTS.filter(function (p) { return p.id === id; })[0]; }
  function sorted() { return POSTS.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  var CATS = {}; POSTS.forEach(function (p) { CATS[p.cat] = (CATS[p.cat] || 0) + 1; });
  var TAGS = {}; POSTS.forEach(function (p) { p.tags.forEach(function (t) { TAGS[t] = (TAGS[t] || 0) + 1; }); });
  var catColor = { "مراقبت پوست": "", "ضدآفتاب": "post-category-two", "آرایش": "post-category-three", "مراقبت مو": "post-category-two", "نکات و آموزش": "post-category-three" };

  /* ---------- shared sidebar ---------- */
  function sidebar(active) {
    var cats = Object.keys(CATS).map(function (c) { return '<li><a href="blog-right-sidebar.html?cat=' + encodeURIComponent(c) + '"' + (active && active.cat === c ? ' class="is-on"' : "") + ">" + esc(c) + " <span>(" + faNum(CATS[c]) + ")</span></a></li>"; }).join("");
    var recent = sorted().slice(0, 3).map(function (p) {
      return '<div class="blog-widget-single-post"><a href="blog-details.html?id=' + p.id + '"><img src="assets/images/blog/' + p.img + '.webp" width="75" height="78" loading="lazy" alt=""><span class="title">' + esc(p.title) + '</span></a><span class="date">' + fdate(p.date) + "</span></div>";
    }).join("");
    var tags = Object.keys(TAGS).map(function (t) { return '<li><a href="blog-right-sidebar.html?tag=' + encodeURIComponent(t) + '">' + esc(t) + "</a></li>"; }).join("");
    return '<div class="blog-sidebar-widget">' +
      '<div class="blog-search-widget"><form action="blog-right-sidebar.html" role="search"><input type="search" name="q" placeholder="جستجو در مقاله‌ها…" aria-label="جستجو در مجله" value="' + esc(active && active.q || "") + '"><button type="submit" aria-label="جستجو"><i class="fa fa-search"></i></button></form></div>' +
      '<div class="blog-widget"><h4 class="blog-widget-title">دسته‌بندی‌ها</h4><ul class="blog-widget-category">' + cats + "</ul></div>" +
      '<div class="blog-widget"><h4 class="blog-widget-title">تازه‌ترین مقاله‌ها</h4><div class="blog-widget-post">' + recent + "</div></div>" +
      '<div class="blog-widget mb-0"><h4 class="blog-widget-title">برچسب‌های پرکاربرد</h4><ul class="blog-widget-tags">' + tags + "</ul></div></div>";
  }
  function card(p, big, cls) {
    return '<div class="' + (cls || (big ? "col-12" : "col-sm-6")) + ' mb-8"><article class="post-item' + (big ? " post-featured" : "") + '">' +
      '<a href="blog-details.html?id=' + p.id + '" class="thumb"><img src="assets/images/blog/' + p.img + '.webp" width="370" height="320" loading="lazy" alt="' + esc(p.title) + '"></a>' +
      '<div class="content"><a class="post-category ' + (catColor[p.cat] || "") + '" href="blog-right-sidebar.html?cat=' + encodeURIComponent(p.cat) + '">' + esc(p.cat) + "</a>" +
      '<h3 class="title"><a href="blog-details.html?id=' + p.id + '">' + esc(p.title) + "</a></h3>" +
      '<p class="post-excerpt">' + esc(p.excerpt) + "</p>" +
      '<ul class="meta"><li class="author-info"><span>نویسنده:</span> ' + esc(p.author) + '</li><li class="post-date"><time datetime="' + p.date + '">' + fdate(p.date) + "</time></li><li>" + faNum(p.read) + " دقیقه مطالعه</li></ul></div></article></div>";
  }

  /* ---------- list page ---------- */
  var list = document.getElementById("blog-list");
  if (list) {
    var qs = new URLSearchParams(location.search);
    var st = { q: (qs.get("q") || "").trim(), cat: qs.get("cat") || "", tag: qs.get("tag") || "", page: Math.max(1, parseInt(qs.get("page"), 10) || 1) };
    var found = sorted().filter(function (p) {
      if (st.cat && p.cat !== st.cat) return false;
      if (st.tag && p.tags.indexOf(st.tag) < 0) return false;
      if (st.q) { var hay = fold(p.title + " " + p.excerpt + " " + p.tags.join(" ") + " " + p.cat); return fold(st.q).split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; }); }
      return true;
    });
    var pages = Math.max(1, Math.ceil(found.length / PER)); if (st.page > pages) st.page = pages;
    var slice = found.slice((st.page - 1) * PER, st.page * PER);
    var label = st.q ? "نتیجه‌ی جستجو برای «" + st.q + "»" : st.cat ? "دسته‌ی " + st.cat : st.tag ? "برچسب «" + st.tag + "»" : "همه‌ی مقاله‌ها";
    document.getElementById("blog-info").innerHTML = "<b>" + esc(label) + "</b> · " + faNum(found.length) + " مقاله" + (st.q || st.cat || st.tag ? ' <a href="blog-right-sidebar.html">حذف فیلتر</a>' : "");
    list.innerHTML = found.length ? slice.map(function (p, i) { return card(p, i === 0 && st.page === 1 && !st.q && !st.cat && !st.tag); }).join("")
      : '<div class="col-12"><div class="blog-empty"><i class="fa fa-file-text-o"></i><h3>مقاله‌ای پیدا نشد</h3><p>عبارت دیگری را جستجو کنید یا از دسته‌بندی‌ها استفاده کنید.</p><a href="blog-right-sidebar.html" class="search-empty-link">مشاهده‌ی همه‌ی مقاله‌ها</a></div></div>';
    var pager = document.getElementById("blog-pager");
    if (pages > 1) {
      var base = new URLSearchParams(); if (st.q) base.set("q", st.q); if (st.cat) base.set("cat", st.cat); if (st.tag) base.set("tag", st.tag);
      var link = function (n) { var u = new URLSearchParams(base); if (n > 1) u.set("page", n); var s = u.toString(); return "blog-right-sidebar.html" + (s ? "?" + s : ""); };
      var h = "";
      if (st.page > 1) h += '<li class="page-item"><a class="page-link previous" href="' + link(st.page - 1) + '" aria-label="قبلی"><span class="fa fa-chevron-right"></span></a></li>';
      for (var i = 1; i <= pages; i++) h += '<li class="page-item' + (i === st.page ? " active" : "") + '"><a class="page-link" href="' + link(i) + '"' + (i === st.page ? ' aria-current="page"' : "") + ">" + faNum(i) + "</a></li>";
      if (st.page < pages) h += '<li class="page-item"><a class="page-link next" href="' + link(st.page + 1) + '" aria-label="بعدی"><span class="fa fa-chevron-left"></span></a></li>';
      pager.innerHTML = h;
    }
    document.getElementById("blog-side").innerHTML = sidebar(st);
    document.title = label + " | مجله‌ی برنسی";
  }

  /* ---------- article page ---------- */
  var art = document.getElementById("blog-article");
  if (art) {
    var id = parseInt(new URLSearchParams(location.search).get("id"), 10), p = byId(id) || sorted()[0];
    var all = sorted(), idx = all.map(function (x) { return x.id; }).indexOf(p.id);
    var newer = all[idx - 1], older = all[idx + 1];
    document.title = p.title + " | مجله‌ی برنسی";
    document.getElementById("blog-crumb").textContent = "جزئیات مقاله";
    var DET = "assets/images/blog/";
    var blocks = p.body.map(function (b) {
      return b[0] === "h" ? "<h4 class=\"blog-detail-sub\">" + esc(b[1]) + "</h4>" : b[0] === "p" ? '<p class="desc">' + esc(b[1]) + "</p>" : '<ul class="blog-detail-list">' + b[1].map(function (x) { return "<li>• " + esc(x) + "</li>"; }).join("") + "</ul>";
    });
    var head = blocks.slice(0, 2).join(""), rest = blocks.slice(2).join("");
    var chips = '<a class="category" href="blog-right-sidebar.html?cat=' + encodeURIComponent(p.cat) + '">' + esc(p.cat) + "</a>" +
      p.tags.slice(0, 1).map(function (t) { return '<a class="category" data-bg-color="#957AFF" style="background-color:#957AFF" href="blog-right-sidebar.html?tag=' + encodeURIComponent(t) + '">' + esc(t) + "</a>"; }).join("");
    art.innerHTML =
      '<h1 class="blog-detail-title">' + esc(p.title) + "</h1>" +
      '<div class="blog-detail-category">' + chips + "</div>" +
      '<img class="blog-detail-img mb-7 mb-lg-10" src="' + DET + 'blog-detail1.webp" width="1170" height="1012" alt="' + esc(p.title) + '">' +
      '<div class="row justify-content-center"><div class="col-lg-10"><div class="row"><div class="col-md-7"><ul class="blog-detail-meta">' +
      '<li class="meta-admin"><img src="' + DET + 'admin.webp" width="48" height="48" alt=""> ' + esc(p.author) + '</li><li><time datetime="' + p.date + '">' + fdate(p.date) + "</time></li><li>" + faNum(p.read) + " دقیقه مطالعه</li></ul></div>" +
      '<div class="col-md-5"><div class="blog-detail-social"><span>اشتراک‌گذاری:</span>' +
      '<a href="https://t.me/share/url?url=" id="sh-tg" target="_blank" rel="noopener" aria-label="تلگرام"><i class="fa fa-telegram"></i></a>' +
      '<a href="https://wa.me/?text=" id="sh-wa" target="_blank" rel="noopener" aria-label="واتساپ"><i class="fa fa-whatsapp"></i></a>' +
      '<a href="#" id="blog-copy" aria-label="کپی لینک"><i class="fa fa-link"></i></a></div></div></div>' +
      '<p class="desc mt-4 mt-lg-7" style="font-weight:600">' + esc(p.excerpt) + "</p>" + head + "</div></div>" +
      '<img class="blog-detail-img mt-6 mt-lg-8" src="' + DET + 'blog-detail2.webp" width="1170" height="700" alt="">' +
      '<div class="row justify-content-center"><div class="col-lg-10">' + (rest || "") + "</div></div>" +
      '<div class="row justify-content-center"><div class="col-lg-8"><blockquote class="blog-detail-blockquote mt-6 mt-lg-10 mb-6 mb-lg-10"><p class="desc">' + esc(p.excerpt) + '</p><span class="user-name">' + esc(p.author) + '</span>' +
      '<svg class="quote-icon" width="84" height="60" viewBox="0 0 84 60" aria-hidden="true"><path fill="#ff6565" fill-opacity=".18" d="M0 60V35C0 15 10 3 30 0l3 8C22 11 17 18 17 27h16v33H0zm48 0V35C48 15 58 3 78 0l3 8c-11 3-16 10-16 19h16v33H48z"/></svg></blockquote></div></div>' +
      '<div class="row justify-content-center"><div class="col-lg-10"><div class="blog-detail-tagrow">' + p.tags.map(function (t) { return '<a href="blog-right-sidebar.html?tag=' + encodeURIComponent(t) + '">#' + esc(t.replace(/\s+/g, "_")) + "</a>"; }).join("") + '</div><img class="blog-detail-img" src="' + DET + 'blog-detail3.webp" width="1070" height="340" alt=""></div></div>';
    document.getElementById("sh-tg").href += encodeURIComponent(location.href);
    document.getElementById("sh-wa").href += encodeURIComponent(p.title + " " + location.href);
    document.getElementById("blog-copy").addEventListener("click", function (e) {
      e.preventDefault(); var el = e.currentTarget, ic = el.innerHTML;
      var done = function () { el.innerHTML = '<i class="fa fa-check"></i>'; setTimeout(function () { el.innerHTML = ic; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(done, done); else done();
    });
    /* promo banner */
    document.getElementById("blog-banner").innerHTML = '<a href="search.html?q=' + encodeURIComponent(p.shop[1]) + '" class="blog-promo"><span><small>محصول پیشنهادی این مقاله</small><b>' + esc(p.shop[0]) + '</b></span><u>مشاهده در فروشگاه <i class="fa fa-angle-left"></i></u></a>';
    /* prev / next */
    function pn(x, cls, label, img) {
      return '<div class="col-sm-6">' + (x ? '<a href="blog-details.html?id=' + x.id + '" class="blog-next-previous ' + cls + '"><div class="thumb"><span class="arrow">' + label + '</span><img src="' + DET + img + '" width="93" height="80" alt=""></div><div class="content"><h4 class="title">' + esc(x.title) + '</h4><h5 class="post-date">' + fdate(x.date) + "</h5></div></a>" : "") + "</div>";
    }
    document.getElementById("blog-prevnext").innerHTML = pn(older, "", "قبلی", "next-previous1.webp") + pn(newer, "blog-next", "بعدی", "next-previous2.webp");
    /* comments (stored in this browser) */
    var CK = "brancy_comments_" + p.id, sess = null;
    try { sess = JSON.parse(localStorage.getItem("brancy_session")); } catch (e) {}
    function loadC() { try { return JSON.parse(localStorage.getItem(CK)) || []; } catch (e) { return []; } }
    var order = "new", box = document.getElementById("blog-comments");
    box.innerHTML = '<div class="row justify-content-center"><div class="col-lg-10"><h4 class="blog-comment-form-title">دیدگاه‌ها <span id="cm-count"></span></h4>' +
      '<div class="blog-comment-form-info"><div class="blog-comment-form-social"><span>اشتراک‌گذاری:</span><a href="https://t.me/share/url?url=' + encodeURIComponent(location.href) + '" target="_blank" rel="noopener" aria-label="تلگرام"><i class="fa fa-telegram"></i></a><a href="https://wa.me/?text=' + encodeURIComponent(location.href) + '" target="_blank" rel="noopener" aria-label="واتساپ"><i class="fa fa-whatsapp"></i></a></div>' +
      '<select class="blog-comment-form-select js-native" id="cm-sort" aria-label="مرتب‌سازی"><option value="new">جدیدترین</option><option value="old">قدیمی‌ترین</option></select></div>' +
      '<form class="blog-comment-form" id="cm-form" novalidate><img class="blog-comment-img" src="' + DET + 'form1.webp" width="110" height="110" alt=""><div class="cm-field"><textarea class="blog-comment-control" id="cm-text" placeholder="دیدگاه خود را بنویسید…" maxlength="1000" aria-label="دیدگاه"></textarea><div class="cm-bar"><span class="cm-err" id="cm-err" role="alert"></span><button type="submit" class="btn cm-send">ارسال دیدگاه</button></div></div></form>' +
      '<ul class="cm-list" id="cm-list"></ul></div></div>';
    function drawC() {
      var l = loadC().slice(); if (order === "new") l.reverse();
      document.getElementById("cm-count").textContent = l.length ? "(" + faNum(l.length) + ")" : "";
      document.getElementById("cm-list").innerHTML = l.length ? l.map(function (c) {
        return '<li><span class="cm-av">' + esc(c.name.charAt(0)) + '</span><div><b>' + esc(c.name) + '</b><time>' + new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(c.at)) + "</time><p>" + esc(c.text) + "</p></div></li>";
      }).join("") : '<li class="cm-none">هنوز دیدگاهی ثبت نشده؛ اولین نفر باشید.</li>';
    }
    document.getElementById("cm-sort").addEventListener("change", function (e) { order = e.target.value; drawC(); });
    document.getElementById("cm-form").addEventListener("submit", function (e) {
      e.preventDefault(); var t = document.getElementById("cm-text"), err = document.getElementById("cm-err"), v = t.value.trim();
      if (v.length < 5) { err.textContent = "دیدگاه باید حداقل ۵ نویسه باشد."; return; }
      err.textContent = ""; var l = loadC(); l.push({ name: (sess && sess.name) || "کاربر مهمان", text: v, at: Date.now() });
      try { localStorage.setItem(CK, JSON.stringify(l)); } catch (x) {}
      t.value = ""; drawC();
    });
    drawC();
    /* more posts */
    var more = all.filter(function (x) { return x.id !== p.id; }).sort(function (a, b) { return (b.cat === p.cat) - (a.cat === p.cat) || (a.date < b.date ? 1 : -1); }).slice(0, 3);
    document.getElementById("blog-more").innerHTML = more.map(function (r) { return card(r, false, "col-sm-6 col-lg-4"); }).join("");
  }
})();
