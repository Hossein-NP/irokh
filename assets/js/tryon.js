/* Virtual try-on (lips, blush, eyeshadow, eyeliner, brows).
   Everything runs in the browser (MediaPipe Face Mesh bundled in vendor/face_mesh): photos and camera frames are never uploaded.
   Needs http(s) (wasm + camera). Data: shades.js (shades) and models.js (gallery). */
(function () {
  "use strict";
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  var LIP_OUT = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
  var LIP_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
  var EYE_R = { open: [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], lid: [33, 246, 161, 160, 159, 158, 157, 173, 133], mid: 159, low: 145, outer: 33, inner: 133 };
  var EYE_L = { open: [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398], lid: [263, 466, 388, 387, 386, 385, 384, 398, 362], mid: 386, low: 374, outer: 263, inner: 362 };
  var BROWS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];
  var FINISH = { matte: { shine: 0, label: "مات" }, satin: { shine: 0.35, label: "ساتن" }, gloss: { shine: 1, label: "براق" }, shimmer: { shine: 0.7, label: "شیمر" } };
  var TYPE_LABEL = { lips: "شید رژ لب", blush: "شید رژگونه", eyeshadow: "شید سایه", eyeliner: "رنگ خط چشم", brow: "رنگ ابرو" };

  var mesh = null, meshReady = null, stream = null, raf = 0, busy = false, els = {}, smooth = null, skinAt = 0;
  var state = { type: "lips", hex: null, alpha: 0.7, shine: 0, mode: "none", lm: null, src: null, product: null, skin: null, rec: [], list: [] };

  /* ---------- engine ---------- */
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = function () { rej(new Error("load " + src)); }; document.head.appendChild(s); }); }
  function getMesh() {
    if (meshReady) return meshReady;
    meshReady = loadScript("assets/js/vendor/face_mesh/face_mesh.js").then(function () {
      mesh = new window.FaceMesh({ locateFile: function (f) { return "assets/js/vendor/face_mesh/" + f; } });
      mesh.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
      mesh.onResults(function (r) {
        var lm = r.multiFaceLandmarks && r.multiFaceLandmarks[0] || null;
        if (lm && state.mode === "cam") lm = smoothLm(lm); else smooth = null;
        state.lm = lm; state.pending && state.pending();
      });
      return mesh.initialize();
    }).catch(function (e) { meshReady = null; throw e; });
    return meshReady;
  }
  /* exponential smoothing so the makeup does not shake on live video */
  function smoothLm(lm) {
    if (!smooth) { smooth = lm.map(function (p) { return { x: p.x, y: p.y }; }); return smooth; }
    var d = Math.hypot(lm[1].x - smooth[1].x, lm[1].y - smooth[1].y), a = d > 0.04 ? 1 : 0.5;
    for (var i = 0; i < lm.length; i++) { smooth[i].x += (lm[i].x - smooth[i].x) * a; smooth[i].y += (lm[i].y - smooth[i].y) * a; }
    return smooth;
  }

  /* ---------- drawing helpers ---------- */
  function hex2rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function cnv(W, H) { var c = document.createElement("canvas"); c.width = W; c.height = H; return c; }
  function P(lm, i, W, H) { return { x: lm[i].x * W, y: lm[i].y * H }; }
  function poly(ctx, idx, lm, W, H) { idx.forEach(function (i, k) { var p = P(lm, i, W, H); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); }
  function blurred(src, px) { var W = src.width, c = cnv(W, src.height), x = c.getContext("2d"); x.filter = "blur(" + px.toFixed(2) + "px)"; x.drawImage(src, 0, 0); return c; }
  function put(ctx, layer, alpha, mode) { ctx.globalAlpha = Math.max(0, Math.min(1, alpha)); ctx.globalCompositeOperation = mode; ctx.drawImage(layer, 0, 0); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function drawLips(ctx, lm, W, H, col) {
    var lipW = dist(P(lm, 61, W, H), P(lm, 291, W, H)), m = cnv(W, H), mc = m.getContext("2d");
    mc.fillStyle = col; mc.beginPath(); poly(mc, LIP_OUT, lm, W, H); mc.fill();
    mc.globalCompositeOperation = "destination-out"; mc.beginPath(); poly(mc, LIP_IN, lm, W, H); mc.fill();   /* keep teeth / open mouth clean */
    var soft = blurred(m, Math.max(0.6, lipW / 70));
    put(ctx, soft, state.alpha, "color"); put(ctx, soft, state.alpha * 0.55, "multiply");
    if (state.shine > 0) {
      var g = cnv(W, H), gc = g.getContext("2d"), cx = (lm[17].x * 0.5 + lm[14].x * 0.5) * W, cy = (lm[17].y * 0.4 + lm[14].y * 0.6) * H;
      var gr = gc.createRadialGradient(cx, cy - lipW * 0.04, 0, cx, cy, lipW * 0.26);
      gr.addColorStop(0, "rgba(255,255,255,.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      gc.fillStyle = gr; gc.fillRect(0, 0, W, H); gc.globalCompositeOperation = "destination-in"; gc.drawImage(soft, 0, 0);
      put(ctx, g, 0.55 * state.shine, "screen");
    }
  }
  function drawBlush(ctx, lm, W, H, col) {
    var fw = dist(P(lm, 234, W, H), P(lm, 454, W, H)), rgb = hex2rgb(state.hex), g = cnv(W, H), gc = g.getContext("2d");
    [[50, 234], [280, 454]].forEach(function (s) {
      var a = P(lm, s[0], W, H), b = P(lm, s[1], W, H), cx = a.x + (b.x - a.x) * 0.2, cy = a.y + (b.y - a.y) * 0.2 - fw * 0.02, r = fw * 0.17;
      var gr = gc.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, "rgba(" + rgb + ",1)"); gr.addColorStop(0.55, "rgba(" + rgb + ",.55)"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
      gc.fillStyle = gr; gc.beginPath(); gc.ellipse(cx, cy, r, r * 0.8, Math.atan2(b.y - a.y, b.x - a.x) * 0.5, 0, 7); gc.fill();
    });
    put(ctx, g, state.alpha * 0.8, "multiply"); put(ctx, g, state.alpha * 0.5, "color");
    if (state.shine > 0.2) put(ctx, g, 0.18 * state.shine, "screen");
  }
  function drawEyeshadow(ctx, lm, W, H, col) {
    var m = cnv(W, H), mc = m.getContext("2d"), eyeW = 0;
    mc.fillStyle = col;
    [EYE_R, EYE_L].forEach(function (E) {
      var top = E.lid.map(function (i) { return P(lm, i, W, H); }), mid = P(lm, E.mid, W, H), low = P(lm, E.low, W, H), h = dist(mid, low);
      var ux = mid.x - low.x, uy = mid.y - low.y, ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      eyeW = dist(P(lm, E.outer, W, H), P(lm, E.inner, W, H));
      mc.beginPath();
      top.forEach(function (p, k) { k ? mc.lineTo(p.x, p.y) : mc.moveTo(p.x, p.y); });
      for (var k = top.length - 1; k >= 0; k--) {          /* crease line: lift the lid points, most in the middle */
        var t = Math.sin(Math.PI * k / (top.length - 1)), up = h * (0.7 + 1.5 * t);
        mc.lineTo(top[k].x + ux * up, top[k].y + uy * up);
      }
      mc.closePath(); mc.fill();
      mc.globalCompositeOperation = "destination-out"; mc.beginPath(); poly(mc, E.open, lm, W, H); mc.fill(); mc.globalCompositeOperation = "source-over";
    });
    var soft = blurred(m, Math.max(1, eyeW / 9));
    put(ctx, soft, state.alpha * 0.85, "multiply"); put(ctx, soft, state.alpha * 0.55, "color");
    if (state.shine > 0) { var hl = cnv(W, H), hc = hl.getContext("2d"); hc.fillStyle = "#fff"; hc.fillRect(0, 0, W, H); hc.globalCompositeOperation = "destination-in"; hc.drawImage(blurred(m, Math.max(2, eyeW / 4)), 0, 0); put(ctx, hl, 0.22 * state.shine, "overlay"); }
  }
  function drawLiner(ctx, lm, W, H, col) {
    var m = cnv(W, H), mc = m.getContext("2d"), eyeW = 1;
    mc.strokeStyle = col; mc.lineCap = "round"; mc.lineJoin = "round";
    [EYE_R, EYE_L].forEach(function (E) {
      var pts = E.lid.map(function (i) { return P(lm, i, W, H); }), mid = P(lm, E.mid, W, H), low = P(lm, E.low, W, H), outer = pts[0], inner = pts[pts.length - 1];
      eyeW = dist(outer, inner); var ux = mid.x - low.x, uy = mid.y - low.y, ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      var wing = { x: outer.x + (outer.x - inner.x) * 0.2 + ux * eyeW * 0.1, y: outer.y + (outer.y - inner.y) * 0.2 + uy * eyeW * 0.1 };
      mc.lineWidth = Math.max(1.2, eyeW * 0.065);
      mc.beginPath(); mc.moveTo(wing.x, wing.y); mc.lineTo(outer.x, outer.y);
      for (var k = 1; k < pts.length - 1; k++) { var n = pts[k + 1], mx = (pts[k].x + n.x) / 2, my = (pts[k].y + n.y) / 2; mc.quadraticCurveTo(pts[k].x, pts[k].y, mx, my); }
      mc.lineTo(inner.x, inner.y); mc.stroke();
    });
    var soft = blurred(m, Math.max(0.4, eyeW / 90));
    put(ctx, soft, state.alpha, "source-over");
  }
  function drawBrows(ctx, lm, W, H, col) {
    var m = cnv(W, H), mc = m.getContext("2d"); mc.fillStyle = col;
    BROWS.forEach(function (b) { mc.beginPath(); poly(mc, b, lm, W, H); mc.fill(); });
    var fw = dist(P(lm, 234, W, H), P(lm, 454, W, H)), soft = blurred(m, Math.max(0.8, fw / 220));
    put(ctx, soft, state.alpha * 0.9, "multiply"); put(ctx, soft, state.alpha * 0.5, "color");
  }
  var DRAW = { lips: drawLips, blush: drawBlush, eyeshadow: drawEyeshadow, eyeliner: drawLiner, brow: drawBrows };

  function draw(compare) {
    var c = els.canvas, ctx = c.getContext("2d"), s = state.src; if (!s) return;
    var W = c.width, H = c.height;
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.filter = "none";
    ctx.drawImage(s, 0, 0, W, H);
    if (compare || !state.lm || !state.hex) return;
    DRAW[state.type](ctx, state.lm, W, H, "rgb(" + hex2rgb(state.hex).join(",") + ")");
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }

  /* ---------- skin tone + shade recommendation ---------- */
  function lab(r, g, b) {
    function f(v) { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; }
    var R = f(r), G = f(g), B = f(b), X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
    var Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    function g2(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
    var fx = g2(X), fy = g2(Y), fz = g2(Z);
    return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  }
  function hueOf(l) { return Math.atan2(l.b, l.a) * 180 / Math.PI; }
  function median(a) { a.sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
  function sampleSkin() {
    var lm = state.lm, s = state.src, W = els.canvas.width, H = els.canvas.height; if (!lm || !s) return null;
    var c = cnv(W, H), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(s, 0, 0, W, H);
    var fw = dist(P(lm, 234, W, H), P(lm, 454, W, H)), r = Math.max(3, Math.round(fw * 0.03)), R = [], G = [], B = [];
    [50, 280, 205, 425, 151].forEach(function (i) {
      var p = P(lm, i, W, H), x0 = Math.max(0, Math.round(p.x - r)), y0 = Math.max(0, Math.round(p.y - r)), w = Math.min(W - x0, 2 * r), h = Math.min(H - y0, 2 * r);
      if (w < 1 || h < 1) return; var d;
      try { d = x.getImageData(x0, y0, w, h).data; } catch (e) { return; }
      for (var k = 0; k < d.length; k += 4) { R.push(d[k]); G.push(d[k + 1]); B.push(d[k + 2]); }
    });
    if (R.length < 20) return null;
    var rgb = [median(R), median(G), median(B)], l = lab(rgb[0], rgb[1], rgb[2]), hue = hueOf(l);
    var depth = l.L > 78 ? "روشن" : l.L > 68 ? "گندمی روشن" : l.L > 55 ? "گندمی" : l.L > 42 ? "برنزه" : "تیره";
    var under = hue > 58 ? "گرم" : hue < 50 ? "سرد" : "خنثی";
    return { L: l.L, hue: hue, rgb: rgb, depth: depth, under: under };
  }
  function recommend() {
    var sk = state.skin; state.rec = []; if (!sk || state.type === "eyeliner") return;
    var tH = Math.max(0, Math.min(48, sk.hue - 26)), tL = Math.max(18, Math.min(52, sk.L * 0.55 + (state.type === "blush" ? 8 : 0)));
    if (state.type === "brow") { tH = 55; tL = Math.max(15, Math.min(55, sk.L * 0.5)); }
    var sc = state.list.map(function (sh, i) { var rgb = hex2rgb(sh.hex), l = lab(rgb[0], rgb[1], rgb[2]); return { i: i, s: Math.abs(hueOf(l) - tH) / 25 + Math.abs(l.L - tL) / 18 }; }).sort(function (a, b) { return a.s - b.s; });
    state.rec = sc.slice(0, 2).map(function (x) { return x.i; });
  }
  function updateSkinUi() {
    var box = els.skin, sk = state.skin;
    if (!sk) { box.hidden = true; return; }
    box.hidden = false;
    var rec = state.rec.length ? state.list[state.rec[0]] : null;
    box.innerHTML = '<span class="to-skin-dot" style="background:rgb(' + sk.rgb.join(",") + ')"></span><div><b>رنگ پوست تقریبی: ' + sk.depth + " · زیرتن " + sk.under + "</b>" +
      (rec ? '<div>پیشنهاد برای شما: <button type="button" class="to-rec-btn" data-pick="' + state.rec[0] + '">' + rec.name + "</button></div>" : "") +
      '<small>تشخیص تقریبی است و به نور عکس بستگی دارد.</small></div>';
    [].forEach.call(els.shades.children, function (b, i) { b.classList.toggle("is-rec", state.rec.indexOf(i) > -1); });
  }
  function analyse(force) {
    var now = Date.now(); if (!force && now - skinAt < 2500) return; skinAt = now;
    state.skin = sampleSkin(); recommend(); updateSkinUi();
  }

  /* ---------- sources: photo / model / camera ---------- */
  function setStatus(msg, bad) { els.status.textContent = msg || ""; els.status.className = "to-status" + (bad ? " is-bad" : ""); els.status.hidden = !msg; }
  function fit(w, h) { var k = Math.min(1, 900 / Math.max(w, h)); els.canvas.width = Math.round(w * k); els.canvas.height = Math.round(h * k); }
  function stopCam() { cancelAnimationFrame(raf); if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } if (state.mode === "cam") state.mode = "none"; els.canvas.classList.remove("is-mirror"); smooth = null; }
  function tab(name) { [].forEach.call(els.o.querySelectorAll("[data-src]"), function (b) { var on = b.getAttribute("data-src") === name; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on); }); els.models.hidden = name !== "models"; }

  function usePhotoUrl(url, revoke) {
    stopCam(); setStatus("در حال تحلیل چهره…");
    var img = new Image();
    img.onload = function () {
      state.src = img; state.mode = "photo"; state.skin = null; fit(img.naturalWidth, img.naturalHeight); els.stage.classList.add("has-img");
      getMesh().then(function () { return new Promise(function (res) { state.pending = res; mesh.send({ image: img }); }); }).then(function () {
        state.pending = null; if (revoke) URL.revokeObjectURL(url);
        if (!state.lm) { els.save.disabled = true; els.cmp.disabled = true; draw(true); setStatus("چهره‌ای پیدا نشد. یک عکس واضح‌تر و رو به دوربین انتخاب کنید.", true); state.skin = null; updateSkinUi(); return; }
        setStatus(""); analyse(true); draw(); els.save.disabled = false; els.cmp.disabled = false;
      }).catch(function () { setStatus(location.protocol === "file:" ? "این قابلیت با دوبار کلیک روی فایل HTML کار نمی‌کند. سایت را با یک وب‌سرور محلی (مثلاً python -m http.server) باز کنید." : "بارگذاری موتور تشخیص چهره ممکن نشد. اتصال را بررسی کنید و صفحه را دوباره بارگذاری کنید.", true); meshReady = null; });
    };
    img.onerror = function () { setStatus("این تصویر خوانده نشد.", true); };
    img.src = url;
  }
  function useFile(file) {
    if (!file || !/^image\//.test(file.type)) { setStatus("لطفاً یک فایل تصویر (JPG یا PNG) انتخاب کنید.", true); return; }
    usePhotoUrl(URL.createObjectURL(file), true);
  }
  function startCam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setStatus("مرورگر شما از دوربین پشتیبانی نمی‌کند یا صفحه روی https نیست.", true); return; }
    setStatus("در حال راه‌اندازی دوربین…");
    getMesh().then(function () { return navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } }, audio: false }); }).then(function (st) {
      stopCam(); stream = st; var v = els.video; v.srcObject = st; v.setAttribute("playsinline", ""); return v.play();
    }).then(function () {
      var v = els.video; state.src = v; state.mode = "cam"; state.skin = null; fit(v.videoWidth, v.videoHeight); els.canvas.classList.add("is-mirror"); els.stage.classList.add("has-img"); setStatus(""); els.save.disabled = false; els.cmp.disabled = true;
      (function loop() {
        if (state.mode !== "cam") return;
        if (!busy && v.readyState >= 2) {
          busy = true;
          state.pending = function () { busy = false; draw(); if (!state.lm) setStatus("چهره‌ی خود را مقابل دوربین قرار دهید."); else { setStatus(""); analyse(false); } };
          mesh.send({ image: v }).catch(function () { busy = false; });
        }
        raf = requestAnimationFrame(loop);
      })();
    }).catch(function (e) {
      setStatus(e && e.name === "NotAllowedError" ? "دسترسی به دوربین داده نشد. در تنظیمات مرورگر اجازه دهید یا یک عکس انتخاب کنید." : "دوربین در دسترس نیست. می‌توانید عکس آپلود کنید یا از مدل‌های ما استفاده کنید.", true);
    });
  }

  /* ---------- models gallery ---------- */
  var SKIN_LABEL = { light: "روشن", medium: "گندمی", tan: "برنزه", deep: "تیره" }, mf = { skin: "", hair: "" };
  function renderModels() {
    var M = window.BRANCY_MODELS || [], skins = [], hairs = [];
    M.forEach(function (m) { if (skins.indexOf(m.skin) < 0) skins.push(m.skin); if (hairs.indexOf(m.hair) < 0) hairs.push(m.hair); });
    function chips(key, vals, lab) { return '<div class="to-chips" data-key="' + key + '"><button type="button" class="' + (!mf[key] ? "is-on" : "") + '" data-v="">همه</button>' + vals.map(function (v) { return '<button type="button" class="' + (mf[key] === v ? "is-on" : "") + '" data-v="' + v + '">' + (lab ? lab[v] || v : v) + "</button>"; }).join("") + "</div>"; }
    var list = M.filter(function (m) { return (!mf.skin || m.skin === mf.skin) && (!mf.hair || m.hair === mf.hair); });
    els.models.innerHTML = (M.length > 3 ? chips("skin", skins, SKIN_LABEL) + chips("hair", hairs) : "") +
      '<div class="to-model-grid">' + (list.length ? list.map(function (m) { return '<button type="button" class="to-model" data-model="' + m.id + '"><img src="' + m.img + '" alt="' + m.name + '" loading="lazy"><span>' + m.name + " · " + (SKIN_LABEL[m.skin] || "") + "</span></button>"; }).join("") : "<p>مدلی با این ویژگی نیست.</p>") + "</div>";
  }

  /* ---------- modal ---------- */
  function build() {
    var o = document.createElement("div"); o.className = "to-overlay"; o.hidden = true; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "to-title");
    o.innerHTML = '<div class="to-box"><button type="button" class="to-close" aria-label="بستن"><i class="fa fa-times"></i></button>' +
      '<div class="to-stage" id="to-stage"><canvas id="to-canvas" aria-label="پیش‌نمایش آرایش"></canvas><video id="to-video" muted playsinline hidden></video>' +
      '<div class="to-empty"><i class="fa fa-camera"></i><b>یکی از سه روش بالا را انتخاب کنید</b><span>دوربین زنده، عکس خودتان یا یکی از مدل‌های ما</span></div><div class="to-status" id="to-status" hidden></div></div>' +
      '<div class="to-side"><h3 id="to-title">امتحان کن روی صورت من</h3><p class="to-name" id="to-name"></p>' +
      '<div class="to-tabs" role="tablist"><button type="button" role="tab" data-src="cam"><i class="fa fa-video-camera"></i> دوربین زنده</button><button type="button" role="tab" data-src="upload"><i class="fa fa-image"></i> عکس من</button><button type="button" role="tab" data-src="models"><i class="fa fa-users"></i> مدل‌های ما</button></div>' +
      '<input type="file" accept="image/*" id="to-file" hidden><div class="to-models" id="to-models" hidden></div>' +
      '<h4 id="to-shade-title">انتخاب شید</h4><div class="to-shades" id="to-shades" role="radiogroup" aria-label="شید"></div><div class="to-shade-name" id="to-shade-name"></div>' +
      '<div class="to-skin" id="to-skin" hidden></div>' +
      '<label class="to-range">شدت رنگ <input type="range" id="to-alpha" min="20" max="100" value="70"></label>' +
      '<div class="to-btns"><button type="button" class="to-btn" id="to-cmp" disabled><i class="fa fa-eye"></i> نگه‌دارید: قبل</button><button type="button" class="to-btn" id="to-save" disabled><i class="fa fa-download"></i> ذخیره‌ی عکس</button></div>' +
      '<p class="to-note"><i class="fa fa-lock"></i> پردازش فقط در مرورگر شما انجام می‌شود و عکس‌تان به‌هیچ‌جا ارسال نمی‌شود. رنگ نمایش‌داده‌شده تقریبی است و به نور عکس و رنگ پوست بستگی دارد.</p>' +
      '<div class="to-actions"><button type="button" class="btn" id="to-add">افزودن به سبد</button></div></div></div>';
    document.body.appendChild(o);
    els = { o: o, stage: o.querySelector("#to-stage"), canvas: o.querySelector("#to-canvas"), video: o.querySelector("#to-video"), status: o.querySelector("#to-status"), shades: o.querySelector("#to-shades"), sname: o.querySelector("#to-shade-name"), alpha: o.querySelector("#to-alpha"), save: o.querySelector("#to-save"), cmp: o.querySelector("#to-cmp"), name: o.querySelector("#to-name"), models: o.querySelector("#to-models"), skin: o.querySelector("#to-skin"), stitle: o.querySelector("#to-shade-title") };
    o.querySelector(".to-close").addEventListener("click", close);
    o.addEventListener("mousedown", function (e) { if (e.target === o) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !o.hidden) close(); });
    o.querySelector("#to-file").addEventListener("change", function (e) { useFile(e.target.files[0]); e.target.value = ""; });
    o.querySelector(".to-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-src]"); if (!b) return; var n = b.getAttribute("data-src"); tab(n);
      if (n === "cam") startCam(); else if (n === "upload") { stopCam(); o.querySelector("#to-file").click(); } else { stopCam(); renderModels(); }
    });
    els.models.addEventListener("click", function (e) {
      var c = e.target.closest(".to-chips button"); if (c) { mf[c.parentNode.getAttribute("data-key")] = c.getAttribute("data-v"); renderModels(); return; }
      var m = e.target.closest("[data-model]"); if (!m) return;
      var item = (window.BRANCY_MODELS || []).filter(function (x) { return x.id === m.getAttribute("data-model"); })[0]; if (item) usePhotoUrl(item.img, false);
    });
    els.skin.addEventListener("click", function (e) { var b = e.target.closest("[data-pick]"); if (b) pick(Number(b.getAttribute("data-pick"))); });
    els.alpha.addEventListener("input", function (e) { state.alpha = e.target.value / 100; if (state.mode === "photo") draw(); });
    var hold = function (on) { return function (e) { e.preventDefault(); if (state.mode === "photo") draw(on); }; };
    ["mousedown", "touchstart"].forEach(function (ev) { els.cmp.addEventListener(ev, hold(true), { passive: false }); });
    ["mouseup", "mouseleave", "touchend", "touchcancel"].forEach(function (ev) { els.cmp.addEventListener(ev, hold(false)); });
    els.save.addEventListener("click", function () {
      var a = document.createElement("a"); a.download = "brancy-tryon.png";
      var c = cnv(els.canvas.width, els.canvas.height), x = c.getContext("2d");
      if (state.mode === "cam") { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(els.canvas, 0, 0);
      try { a.href = c.toDataURL("image/png"); a.click(); } catch (e) { setStatus("ذخیره‌ی این تصویر ممکن نشد.", true); }
    });
    o.querySelector("#to-add").addEventListener("click", function () {
      var r = window.BrancyCart && window.BrancyCart.add(state.product.id, 1);
      if (window.__brancyToast && r) window.__brancyToast(r.ok ? "به سبد خرید اضافه شد." : r.message, r.ok ? "ok" : "warn");
    });
  }
  function pick(i) {
    var sh = state.list[i]; if (!sh) return; var f = FINISH[sh.finish] || FINISH.matte;
    state.hex = sh.hex; state.alpha = sh.coverage; state.shine = f.shine;
    els.sname.textContent = sh.name + " · " + f.label; els.alpha.value = Math.round(sh.coverage * 100);
    [].forEach.call(els.shades.children, function (b, k) { var on = k === i; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", on ? "true" : "false"); });
    if (state.mode === "photo") draw();
  }
  function configFor(p) { return (window.BRANCY_SHADES || {})[p.id] || (p.category === "رژ لب" ? window.BRANCY_SHADES_DEFAULT : null); }
  function open(p) {
    if (!els.o) build();
    var cfg = configFor(p); if (!cfg) return;
    state.product = p; state.type = cfg.type; state.list = cfg.shades; state.rec = []; state.skin = null;
    els.name.textContent = p.name; els.stitle.textContent = TYPE_LABEL[cfg.type] || "انتخاب شید"; els.skin.hidden = true;
    els.shades.innerHTML = cfg.shades.map(function (s) { return '<button type="button" role="radio" class="to-shade" data-hex="' + s.hex + '" style="background:' + s.hex + '" aria-label="' + s.name + '" title="' + s.name + '"></button>'; }).join("");
    [].forEach.call(els.shades.children, function (b, i) { b.addEventListener("click", function () { pick(i); }); });
    stopCam(); state.src = null; state.lm = null; state.mode = "none"; els.stage.classList.remove("has-img"); els.save.disabled = true; els.cmp.disabled = true; setStatus("");
    pick(0); tab(""); mf.skin = ""; mf.hair = "";
    els.o.hidden = false; document.body.classList.add("to-lock"); els.o.querySelector(".to-close").focus();
    if (state.src) { analyse(true); if (state.mode === "photo") draw(); }
    getMesh().catch(function () {});             /* warm up the engine while the user chooses a source */
  }
  function close() { stopCam(); els.o.hidden = true; document.body.classList.remove("to-lock"); }
  window.BrancyTryOn = { open: open, preload: function () { getMesh().catch(function () {}); } };
})();
