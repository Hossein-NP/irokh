/* Contact form: validation + demo storage (swap `send()` for a real API call). */
(function () {
  "use strict";
  var f = document.getElementById("ct-form"), box = document.getElementById("contact-msg");
  if (!f) return;
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function latin(s) { return String(s).replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); }); }
  function setErr(name, msg) {
    var el = f.elements[name], g = el.closest(".form-group"), e = g.querySelector(".ct-err");
    el.classList.toggle("is-bad", !!msg); e.textContent = msg || "";
  }
  f.addEventListener("input", function (e) { if (e.target.name) setErr(e.target.name, ""); });
  f.addEventListener("submit", function (e) {
    e.preventDefault(); box.className = "form-message"; box.textContent = "";
    var v = f.elements, ok = true, first = null;
    function bad(n, m) { setErr(n, m); ok = false; if (!first) first = v[n]; }
    ["fname", "lname", "mobile", "email", "topic", "message"].forEach(function (n) { setErr(n, ""); });
    if (v.fname.value.trim().length < 2) bad("fname", "نام را وارد کنید.");
    if (v.lname.value.trim().length < 2) bad("lname", "نام خانوادگی را وارد کنید.");
    var mob = latin(v.mobile.value).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(mob)) bad("mobile", "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷).");
    if (v.email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.value.trim())) bad("email", "ایمیل معتبر نیست.");
    if (!v.topic.value) bad("topic", "موضوع پیام را انتخاب کنید.");
    if (v.message.value.trim().length < 10) bad("message", "پیام باید حداقل ۱۰ نویسه باشد.");
    if (!ok) { first.focus(); return; }
    var rec = { id: "MSG" + Date.now().toString().slice(-8), at: Date.now(), name: v.fname.value.trim() + " " + v.lname.value.trim(), mobile: mob, email: v.email.value.trim(), topic: v.topic.value, message: v.message.value.trim() };
    try { var l = JSON.parse(localStorage.getItem("brancy_contact_messages") || "[]"); l.push(rec); localStorage.setItem("brancy_contact_messages", JSON.stringify(l)); } catch (x) {}   /* BACKEND: POST /api/contact */
    f.reset();
    box.className = "form-message ct-ok";
    box.textContent = "پیام شما ثبت شد (کد پیگیری " + rec.id.replace(/\d/g, function (d) { return FA[d]; }) + "). همکاران ما به‌زودی با شما تماس می‌گیرند.";
  });
})();
