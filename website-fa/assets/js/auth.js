/* Brancy auth (front-end demo).
   IMPORTANT: there is no server yet, so accounts live in this browser's localStorage only.
   Passwords are salted + hashed (SHA-256) before storing, but this is NOT real security.
   Replace the three functions marked "BACKEND" with calls to your API when the server exists. */
(function () {
  "use strict";
  var USERS_KEY = "brancy_users", SESSION_KEY = "brancy_session";
  var FA = "۰۱۲۳۴۵۶۷۸۹", AR = "٠١٢٣٤٥٦٧٨٩";

  function latinDigits(s) {
    return String(s).replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); })
                    .replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); });
  }
  function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } }
  function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function normMobile(v) {
    v = latinDigits(v).replace(/[\s\-]/g, "");
    if (/^\+989\d{9}$/.test(v)) v = "0" + v.slice(3);
    else if (/^00989\d{9}$/.test(v)) v = "0" + v.slice(4);
    else if (/^9\d{9}$/.test(v)) v = "0" + v;
    return v;
  }
  function isMobile(v) { return /^09\d{9}$/.test(v); }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  function toHex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function randomSalt() {
    var a = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return toHex(a);
  }
  function hash(password, salt) {
    var data = new TextEncoder().encode(salt + ":" + password);
    return window.crypto.subtle.digest("SHA-256", data).then(toHex);
  }

  /* ---------- BACKEND: replace these three with API calls ---------- */
  function apiRegister(u) {
    var users = read(USERS_KEY, []);
    if (users.some(function (x) { return x.mobile === u.mobile; })) return Promise.reject({ field: "mobile", message: "با این شماره موبایل قبلاً ثبت‌نام شده است. وارد شوید." });
    if (u.email && users.some(function (x) { return x.email && x.email === u.email; })) return Promise.reject({ field: "email", message: "این ایمیل قبلاً ثبت شده است." });
    var salt = randomSalt();
    return hash(u.password, salt).then(function (h) {
      users.push({ name: u.name, mobile: u.mobile, email: u.email, salt: salt, hash: h, createdAt: Date.now() });
      if (!write(USERS_KEY, users)) return Promise.reject({ field: "", message: "ذخیره‌سازی در مرورگر ممکن نیست (حالت ناشناس یا بسته‌بودن حافظه)." });
      return { name: u.name, mobile: u.mobile };
    });
  }
  function apiLogin(id, password) {
    var users = read(USERS_KEY, []);
    var user = users.filter(function (x) { return x.mobile === id || (x.email && x.email === id.toLowerCase()); })[0];
    var fail = { field: "password", message: "شماره موبایل / ایمیل یا رمز عبور اشتباه است." };
    if (!user) return Promise.reject(fail);
    return hash(password, user.salt).then(function (h) {
      if (h !== user.hash) return Promise.reject(fail);
      return { name: user.name, mobile: user.mobile };
    });
  }
  function apiLogout() { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} }
  /* ----------------------------------------------------------------- */

  function getSession() { return read(SESSION_KEY, null); }
  function setSession(u, remember) {
    write(SESSION_KEY, { name: u.name, mobile: u.mobile, at: Date.now(), remember: !!remember });
  }
  function expired(s) {   // "remember me" off -> session lasts one day, on -> 30 days
    return s && Date.now() - s.at > (s.remember ? 30 : 1) * 864e5;
  }

  /* ---------- header: show logged-in state on every page ---------- */
  function markHeader() {
    var s = getSession();
    if (expired(s)) { apiLogout(); s = null; }
    document.querySelectorAll('a.header-action-btn[href="account-login.html"], a.header-action-btn[data-account]').forEach(function (a) {
      a.setAttribute("data-account", "1");
      a.setAttribute("href", s ? "account-dashboard.html" : "account-login.html");
      a.classList.toggle("is-logged-in", !!s);
      a.setAttribute("aria-label", s ? "حساب کاربری " + s.name : "ورود یا ثبت‌نام");
      a.title = s ? s.name : "ورود / ثبت‌نام";
    });
  }

  /* ---------- login page ---------- */
  function setErr(input, msg) {
    var fb = input.parentNode.querySelector(".invalid-feedback") || input.closest(".auth-field").querySelector(".invalid-feedback");
    input.classList.toggle("is-invalid", !!msg);
    if (fb) fb.textContent = msg || "";
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  }
  function showAlert(form, msg, type) {
    var box = form.querySelector(".auth-alert");
    box.className = "auth-alert alert alert-" + (type || "danger");
    box.textContent = msg; box.hidden = !msg;
  }
  function busy(form, on) {
    var b = form.querySelector("button[type=submit]");
    b.disabled = on; b.classList.toggle("is-busy", on);
  }
  function safeNext() {
    var n = new URLSearchParams(location.search).get("next") || "";
    return /^[a-z0-9\-]+\.html(\?[a-z0-9=&%_.\-]*)?$/i.test(n) ? n : "index.html";
  }

  function initAuthPage() {
    var page = document.getElementById("auth-page");
    if (!page) return;
    var panels = { login: document.getElementById("auth-login"), register: document.getElementById("auth-register"), done: document.getElementById("auth-done") };
    var tabs = page.querySelectorAll("[data-auth-tab]");
    var tabBar = document.getElementById("auth-tabs");

    function show(name) {
      Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== name; });
      tabBar.hidden = name === "done";
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-auth-tab") === name;
        t.classList.toggle("is-active", on); t.setAttribute("aria-selected", on);
      });
      if (name !== "done") { var f = panels[name].querySelector("input"); if (f && document.activeElement === document.body) f.focus(); }
    }
    function showDone() {
      var s = getSession();
      document.getElementById("auth-user-name").textContent = s.name;
      document.getElementById("auth-user-mobile").textContent = s.mobile.replace(/\d/g, function (d) { return FA[d]; });
      show("done");
    }
    tabs.forEach(function (t) { t.addEventListener("click", function () { show(t.getAttribute("data-auth-tab")); }); });
    page.querySelectorAll("[data-auth-switch]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); show(a.getAttribute("data-auth-switch")); });
    });

    /* show / hide password */
    page.querySelectorAll(".auth-eye").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var inp = btn.parentNode.querySelector("input"), on = inp.type === "password";
        inp.type = on ? "text" : "password";
        btn.setAttribute("aria-label", on ? "پنهان کردن رمز" : "نمایش رمز");
        btn.querySelector("i").className = "fa " + (on ? "fa-eye-slash" : "fa-eye");
      });
    });
    /* clear error as soon as the user edits */
    page.querySelectorAll("input").forEach(function (i) { i.addEventListener("input", function () { setErr(i, ""); }); });

    /* password strength meter */
    var pw = document.getElementById("reg-password"), meter = document.getElementById("pw-meter"), label = document.getElementById("pw-label");
    function strength(v) {
      var s = 0;
      if (v.length >= 8) s++;
      if (v.length >= 12) s++;
      if (/[a-z]/i.test(v) && /\d/.test(v)) s++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
      if (/[^A-Za-z0-9]/.test(v)) s++;
      return Math.min(4, s);
    }
    pw.addEventListener("input", function () {
      var n = pw.value ? Math.max(1, strength(pw.value)) : 0;
      meter.setAttribute("data-level", n);
      label.textContent = ["", "ضعیف", "متوسط", "خوب", "قوی"][n];
    });

    /* login */
    var fl = document.getElementById("login-form");
    fl.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = fl.elements.id, pass = fl.elements.password, ok = true;
      var raw = id.value.trim(), val = isEmail(raw) ? raw.toLowerCase() : normMobile(raw);
      showAlert(fl, "");
      if (!raw) { setErr(id, "شماره موبایل یا ایمیل را وارد کنید."); ok = false; }
      else if (!isMobile(val) && !isEmail(val)) { setErr(id, "شماره موبایل (مثل ۰۹۱۲۱۲۳۴۵۶۷) یا ایمیل معتبر وارد کنید."); ok = false; }
      if (!pass.value) { setErr(pass, "رمز عبور را وارد کنید."); ok = false; }
      if (!ok) { fl.querySelector(".is-invalid").focus(); return; }
      busy(fl, true);
      apiLogin(val, pass.value).then(function (u) {
        setSession(u, fl.elements.remember.checked); markHeader(); if (window.BrancyCart) window.BrancyCart.mergeGuest(); if (window.BrancyWish) window.BrancyWish.merge();
        var next = safeNext();
        if (next !== "index.html" || new URLSearchParams(location.search).has("next")) { location.href = next; } else { showDone(); }
      }).catch(function (err) {
        showAlert(fl, (err && err.message) || "ورود انجام نشد. دوباره تلاش کنید.");
      }).then(function () { busy(fl, false); });
    });

    /* register */
    var fr = document.getElementById("register-form");
    fr.addEventListener("submit", function (e) {
      e.preventDefault();
      var el = fr.elements, ok = true;
      var name = el.name.value.trim().replace(/\s+/g, " "), mobile = normMobile(el.mobile.value), email = el.email.value.trim().toLowerCase();
      showAlert(fr, "");
      if (name.length < 3 || !/\s/.test(name)) { setErr(el.name, "نام و نام خانوادگی را کامل وارد کنید."); ok = false; }
      if (!isMobile(mobile)) { setErr(el.mobile, "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)."); ok = false; }
      if (email && !isEmail(email)) { setErr(el.email, "ایمیل واردشده معتبر نیست."); ok = false; }
      if (el.password.value.length < 8 || !/[a-z]/i.test(el.password.value) || !/\d/.test(el.password.value)) {
        setErr(el.password, "رمز عبور باید حداقل ۸ کاراکتر و شامل حرف انگلیسی و عدد باشد."); ok = false;
      }
      if (el.password2.value !== el.password.value) { setErr(el.password2, "تکرار رمز عبور با رمز اصلی یکسان نیست."); ok = false; }
      if (!el.terms.checked) { setErr(el.terms, "برای ادامه باید قوانین را بپذیرید."); ok = false; }
      if (!ok) { fr.querySelector(".is-invalid").focus(); return; }
      busy(fr, true);
      apiRegister({ name: name, mobile: mobile, email: email, password: el.password.value }).then(function (u) {
        setSession(u, true); markHeader(); if (window.BrancyCart) window.BrancyCart.mergeGuest(); if (window.BrancyWish) window.BrancyWish.merge();
        var next = new URLSearchParams(location.search).has("next") ? safeNext() : "";
        if (next) location.href = next; else showDone();
      }).catch(function (err) {
        if (err && err.field && fr.elements[err.field]) { setErr(fr.elements[err.field], err.message); fr.elements[err.field].focus(); }
        else showAlert(fr, (err && err.message) || "ثبت‌نام انجام نشد. دوباره تلاش کنید.");
      }).then(function () { busy(fr, false); });
    });

    document.getElementById("auth-logout").addEventListener("click", function () {
      apiLogout(); markHeader(); if (window.BrancyCart) window.BrancyCart.sync(); fl.reset(); fr.reset(); meter.setAttribute("data-level", 0); label.textContent = ""; show("login");
    });
    document.getElementById("auth-forgot").addEventListener("click", function (e) {
      e.preventDefault();
      showAlert(fl, "بازیابی رمز عبور نیازمند سرور و سرویس پیامک است و در این نسخه‌ی نمایشی فعال نیست.", "info");
    });

    if (new URLSearchParams(location.search).get("next") === "product-checkout.html" && !(getSession() && !expired(getSession()))) {
      showAlert(fl, "برای ثبت سفارش ابتدا وارد حساب خود شوید یا ثبت‌نام کنید؛ سبد خرید شما حفظ می‌شود.", "info");
    }
    if (getSession() && !expired(getSession())) showDone();
    else show(new URLSearchParams(location.search).get("tab") === "register" ? "register" : "login");
  }

  /* ---------- profile API for the dashboard ---------- */
  function updateProfile(patch) {
    var s = getSession(), users = read(USERS_KEY, []);
    var u = users.filter(function (x) { return s && x.mobile === s.mobile; })[0];
    if (!u) return Promise.reject({ message: "حساب کاربری پیدا نشد." });
    var email = (patch.email || "").trim().toLowerCase();
    if (email && users.some(function (x) { return x !== u && x.email === email; })) return Promise.reject({ field: "email", message: "این ایمیل قبلاً برای حساب دیگری ثبت شده است." });
    u.name = patch.name; u.email = email;
    write(USERS_KEY, users);
    s.name = u.name; write(SESSION_KEY, s); markHeader();
    return Promise.resolve({ name: u.name, email: u.email });
  }
  function changePassword(oldPw, newPw) {
    var s = getSession(), users = read(USERS_KEY, []);
    var u = users.filter(function (x) { return s && x.mobile === s.mobile; })[0];
    if (!u) return Promise.reject({ message: "حساب کاربری پیدا نشد." });
    return hash(oldPw, u.salt).then(function (h) {
      if (h !== u.hash) return Promise.reject({ field: "old", message: "رمز عبور فعلی درست نیست." });
      var salt = randomSalt();
      return hash(newPw, salt).then(function (nh) { u.salt = salt; u.hash = nh; write(USERS_KEY, users); return true; });
    });
  }
  function getUser() {
    var s = getSession(); if (!s) return null;
    var u = read(USERS_KEY, []).filter(function (x) { return x.mobile === s.mobile; })[0] || {};
    return { name: s.name, mobile: s.mobile, email: u.email || "", createdAt: u.createdAt || s.at };
  }
  window.BrancyAuth = {
    session: function () { var s = getSession(); return expired(s) ? null : s; },
    user: getUser, updateProfile: updateProfile, changePassword: changePassword, validPassword: function (v) { return v.length >= 8 && /[a-z]/i.test(v) && /\d/.test(v); },
    logout: function () { apiLogout(); markHeader(); if (window.BrancyCart) window.BrancyCart.sync(); }
  };

  function boot() { markHeader(); initAuthPage(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
