/* SehatSathi reel motion layer.
   The whole page lives inside one slow day: a canvas dawn behind every
   panel whose sky shifts from sunrise peach through midday cream to
   evening plum as you scroll, a sun that drifts toward the cursor and
   can be dragged across the sky, pollen motes and soft medicine-pill
   shapes floating at depth, and a living pulse waveform along the
   bottom whose beat grows as your cursor nears it. Tapping anywhere
   sends a calm ripple ring through the scene. Panels rise in 3D,
   dose cards tilt gently, the big voice actions are magnetic and
   ripple when pressed, and the dose timeline grows a thread.
   Decorative only: no app state is read or written, and nothing moves
   fast, because the users are older adults and people with low vision.
   Guards: high-contrast mode turns the scene off entirely, large-text
   mode calms it, prefers-reduced-motion stills it, small screens get
   fewer motes and no tilt, the loop pauses when the tab is hidden. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var small = window.matchMedia("(max-width: 760px)").matches;
  var doc = document, root = doc.documentElement;

  function calm() {
    if (doc.body.classList.contains("high-contrast")) return 0;
    if (doc.body.classList.contains("large-text")) return 0.4;
    return 1;
  }
  function el(cls) {
    var n = doc.createElement("div");
    n.className = cls; n.setAttribute("aria-hidden", "true");
    doc.body.appendChild(n); return n;
  }
  var canvas = doc.createElement("canvas");
  canvas.className = "ss-scene"; canvas.setAttribute("aria-hidden", "true");
  doc.body.insertBefore(canvas, doc.body.firstChild);
  var ctx = canvas.getContext("2d");
  var word = el("ss-word"); word.textContent = "SEHAT";
  el("ss-grain");
  var progress = el("ss-progress");
  var hint = el("ss-hint");
  hint.textContent = "Drag the sun across the sky. Tap anywhere for a ripple.";

  var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5);
  var pointer = { x: innerWidth * 0.72, y: innerHeight * 0.24, nx: 0, ny: 0, seen: false };
  var sun = { x: 0.72, y: 0.24, tx: 0.72, ty: 0.24, dragging: false };
  var scrollP = 0, lastY = window.scrollY || 0, scrollVel = 0;
  var ripples = [], motes = [], pills = [];
  var i;
  for (i = 0; i < (small ? 26 : 58); i++) {
    motes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6,
      s: 0.12 + Math.random() * 0.4, ph: Math.random() * 6.28, depth: 0.3 + Math.random() });
  }
  var PILL_COLOURS = ["#0b4f3a", "#9a3412", "#8a5a00", "#5b2a6e", "#0e5a63"];
  for (i = 0; i < (small ? 5 : 9); i++) {
    pills.push({ x: Math.random(), y: Math.random(), len: 34 + Math.random() * 30,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.0016,
      depth: 0.35 + Math.random() * 0.9, c: PILL_COLOURS[i % PILL_COLOURS.length],
      ph: Math.random() * 6.28 });
  }

  /* Sky keyframes across the scroll day: dawn, midday, evening. */
  var SKY = [
    [[255, 214, 170], [255, 243, 214], [255, 183, 140]],
    [[214, 240, 220], [251, 243, 228], [190, 226, 205]],
    [[238, 205, 225], [255, 238, 214], [178, 140, 190]]
  ];
  function mix(a, b, f) {
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * f) + "," +
      Math.round(a[1] + (b[1] - a[1]) * f) + "," +
      Math.round(a[2] + (b[2] - a[2]) * f) + ")";
  }
  function skyAt(p, slot) {
    var seg = Math.min(1.999, p * 2), lo = Math.floor(seg), f = seg - lo;
    return mix(SKY[lo][slot], SKY[lo + 1][slot], f);
  }

  function resize() {
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  var rzT = null;
  addEventListener("resize", function () {
    clearTimeout(rzT); rzT = setTimeout(resize, 160);
    small = window.matchMedia("(max-width: 760px)").matches;
  }, { passive: true });

  function drawPill(p, now, f) {
    var x = p.x * W + pointer.nx * 30 * p.depth * f;
    var y = p.y * H + Math.sin(now / 2400 + p.ph) * 14 * f - scrollP * 160 * p.depth;
    y = ((y % (H + 160)) + H + 160) % (H + 160) - 80;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(p.rot + now * p.vr * f);
    ctx.globalAlpha = 0.16 + p.depth * 0.13;
    var l = p.len, w = l * 0.42;
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-l / 2, -w / 2, l, w, w / 2);
    else ctx.rect(-l / 2, -w / 2, l, w);
    ctx.fill();
    ctx.fillStyle = p.c;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, -w / 2, l / 2, w, [0, w / 2, w / 2, 0]);
    else ctx.rect(0, -w / 2, l / 2, w);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    var f = calm();
    ctx.clearRect(0, 0, W, H);
    if (f === 0) return;
    /* Sky wash. */
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, skyAt(scrollP, 0));
    sky.addColorStop(0.55, skyAt(scrollP, 1));
    sky.addColorStop(1, skyAt(scrollP, 2));
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;

    /* The sun: eased toward its target, rays breathing. */
    sun.x += (sun.tx - sun.x) * 0.045;
    sun.y += (sun.ty - sun.y) * 0.045;
    var sx = sun.x * W, sy = sun.y * H;
    var sunR = Math.min(W, H) * 0.085;
    var glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, sunR * 5.2);
    glow.addColorStop(0, "rgba(255,196,96,0.55)");
    glow.addColorStop(0.4, "rgba(255,178,102,0.20)");
    glow.addColorStop(1, "rgba(255,178,102,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, sunR * 5.2, 0, 6.2832); ctx.fill();
    if (!reduced) {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(now / 26000);
      ctx.strokeStyle = "rgba(255,170,80,0.35)"; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (var r = 0; r < 12; r++) {
        var a = r / 12 * 6.2832;
        var inner = sunR * 1.35, outer = sunR * (1.75 + Math.sin(now / 900 + r) * 0.14);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();
    }
    var disc = ctx.createRadialGradient(sx - sunR * 0.3, sy - sunR * 0.3, 0, sx, sy, sunR);
    disc.addColorStop(0, "#fff3d6"); disc.addColorStop(1, "#ffb35c");
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(sx, sy, sunR, 0, 6.2832); ctx.fill();

    pills.forEach(function (p) { drawPill(p, now, f); });

    /* Pollen motes drifting upward, leaning away from the cursor. */
    motes.forEach(function (m) {
      var x = m.x * W + Math.sin(now / 1800 + m.ph) * 18 * m.depth * f;
      var y = m.y * H - (reduced ? 0 : (now * 0.008 * m.s * f) % (H + 40));
      y = ((y % (H + 40)) + H + 40) % (H + 40) - 20;
      if (pointer.seen) {
        var dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy);
        if (d < 150 && d > 1) { x += dx / d * (1 - d / 150) * 34; y += dy / d * (1 - d / 150) * 34; }
      }
      ctx.fillStyle = "rgba(138,90,0," + (0.14 + m.depth * 0.16).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(x, y, m.r, 0, 6.2832); ctx.fill();
    });

    /* Living pulse waveform: the beat grows near the cursor and on tap. */
    var baseY = H * 0.9;
    var near = pointer.seen ? Math.max(0, 1 - Math.abs(pointer.y - baseY) / (H * 0.55)) : 0;
    var amp = (10 + near * 34) * f;
    ctx.strokeStyle = "rgba(11,79,58,0.5)";
    ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath();
    for (var x2 = 0; x2 <= W; x2 += 4) {
      var ph = ((x2 / W) * 3 + (reduced ? 0 : now / 1600)) % 1;
      var beat = ph < 0.08 ? Math.sin(ph / 0.08 * Math.PI) * 1
        : ph < 0.16 ? -Math.sin((ph - 0.08) / 0.08 * Math.PI) * 0.55
        : ph < 0.3 ? Math.sin((ph - 0.16) / 0.14 * Math.PI) * 0.22 : 0;
      var y2 = baseY - beat * amp + Math.sin(x2 / 90 + now / 1400) * 2;
      if (x2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(11,79,58,0.14)"; ctx.lineWidth = 7; ctx.stroke();

    /* Tap ripples. */
    ripples = ripples.filter(function (rp) { return now - rp.t < 1400; });
    ripples.forEach(function (rp) {
      var age = (now - rp.t) / 1400;
      for (var k = 0; k < 3; k++) {
        var rr = age * 300 - k * 46;
        if (rr <= 0) continue;
        ctx.strokeStyle = "rgba(11,79,58," + (0.4 * (1 - age)).toFixed(3) + ")";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rr, 0, 6.2832); ctx.stroke();
      }
    });
  }

  var hero = doc.getElementById("today");
  var raf = null;
  function frame(now) {
    raf = null;
    if (doc.hidden) return;
    var y = window.scrollY || 0;
    var max = root.scrollHeight - innerHeight;
    scrollP = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    scrollVel += ((y - lastY) - scrollVel) * 0.1; lastY = y;
    progress.style.transform = "scaleX(" + scrollP + ")";
    word.style.transform = "translate3d(" + (-scrollP * 16) + "vw," +
      (scrollP * -12) + "vh,0)";
    if (!sun.dragging && pointer.seen && calm() > 0) {
      /* Sun rests high right, drifts a little toward the cursor. */
      sun.tx = 0.72 + pointer.nx * 0.1;
      sun.ty = Math.max(0.1, 0.24 + pointer.ny * 0.07 - scrollP * 0.1);
    }
    draw(now);
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && !reduced) raf = requestAnimationFrame(frame); }
  if (reduced) { draw(0); hint.classList.add("ss-hint-done"); }
  else {
    wake();
    doc.addEventListener("visibilitychange", wake);
    addEventListener("scroll", wake, { passive: true });
    new MutationObserver(function () { wake(); if (calm() === 0) draw(0); })
      .observe(doc.body, { attributes: true, attributeFilter: ["class"] });
  }

  if (!reduced) {
    addEventListener("pointermove", function (e) {
      pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.nx = e.clientX / innerWidth * 2 - 1;
      pointer.ny = e.clientY / innerHeight * 2 - 1;
      pointer.seen = true;
      if (sun.dragging) {
        sun.tx = Math.min(0.96, Math.max(0.04, e.clientX / innerWidth));
        sun.ty = Math.min(0.7, Math.max(0.06, e.clientY / innerHeight));
      }
      wake();
    }, { passive: true });
    addEventListener("pointerdown", function (e) {
      if (calm() === 0) return;
      ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      var sx = sun.x * innerWidth, sy = sun.y * innerHeight;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) < Math.min(innerWidth, innerHeight) * 0.16) {
        sun.dragging = true;
        hint.classList.add("ss-hint-done");
      }
      wake();
    }, { passive: true });
    addEventListener("pointerup", function () { sun.dragging = false; }, { passive: true });
    if (hero) hero.style.touchAction = "pan-y";
  }

  /* Panels rise in 3D as the day scrolls; step nav tracks the scene. */
  var panels = doc.querySelectorAll(".panel, .masthead");
  panels.forEach(function (p, idx) {
    p.classList.add("ss-scene-panel");
    p.style.setProperty("--scene-dir", idx % 2 ? "1" : "-1");
  });
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("ss-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    panels.forEach(function (p) { io.observe(p); });

    var links = {};
    doc.querySelectorAll(".step-nav a").forEach(function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.remove("ss-active"); });
        if (links[en.target.id]) links[en.target.id].classList.add("ss-active");
      });
    }, { rootMargin: "-30% 0px -55% 0px" });
    ["today", "medicines", "appointments", "notes", "summary"].forEach(function (id) {
      var n = doc.getElementById(id); if (n) spy.observe(n);
    });
  } else {
    panels.forEach(function (p) { p.classList.add("ss-in"); });
  }

  /* Gentle 3D tilt on the Today cards, warm glare following the cursor. */
  doc.querySelectorAll(".dash-card").forEach(function (card) {
    if (!fine || reduced || small) return;
    var pending = null;
    card.addEventListener("pointermove", function (e) {
      if (calm() === 0) return;
      var r = card.getBoundingClientRect();
      var rx = ((e.clientY - r.top) / r.height - 0.5) * -2;
      var ry = ((e.clientX - r.left) / r.width - 0.5) * 2;
      card.style.setProperty("--cx", (e.clientX - r.left) + "px");
      card.style.setProperty("--cy", (e.clientY - r.top) + "px");
      if (pending) cancelAnimationFrame(pending);
      pending = requestAnimationFrame(function () {
        card.style.transition = "transform .18s ease-out, box-shadow .4s ease";
        card.style.transform = "perspective(1100px) rotateX(" + rx * 8.5 * calm() +
          "deg) rotateY(" + ry * 8.5 * calm() + "deg) translateY(-4px)";
      });
    });
    card.addEventListener("pointerleave", function () {
      if (pending) cancelAnimationFrame(pending);
      card.style.transition = "transform .9s cubic-bezier(.22,1,.36,1), box-shadow .45s ease";
      card.style.transform = "";
    });
  });

  /* Big voice actions: magnetic lean + a soft press ripple. */
  ["speakDayBtn", "callFamilyBtn", "stopSpeakBtn"].forEach(function (id) {
    var btn = doc.getElementById(id);
    if (!btn || reduced) return;
    if (fine && !small) {
      btn.addEventListener("pointermove", function (e) {
        if (calm() === 0) return;
        var r = btn.getBoundingClientRect();
        btn.style.transform = "translate(" +
          (e.clientX - r.left - r.width / 2) * 0.1 * calm() + "px," +
          (e.clientY - r.top - r.height / 2) * 0.16 * calm() + "px)";
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.transition = "transform .7s cubic-bezier(.34,1.4,.64,1)";
        btn.style.transform = "";
        setTimeout(function () { btn.style.transition = ""; }, 720);
      });
    }
    btn.addEventListener("pointerdown", function (e) {
      var r = btn.getBoundingClientRect();
      var rip = doc.createElement("span");
      rip.className = "ss-btn-ripple"; rip.setAttribute("aria-hidden", "true");
      rip.style.left = (e.clientX - r.left) + "px";
      rip.style.top = (e.clientY - r.top) + "px";
      btn.appendChild(rip);
      setTimeout(function () { rip.remove(); }, 900);
    });
  });

  /* Dose timeline thread grows as doses are marked. */
  var timeline = doc.getElementById("doseTimeline");
  if (timeline && !reduced) {
    var thread = doc.createElement("span");
    thread.className = "ss-thread"; thread.setAttribute("aria-hidden", "true");
    timeline.appendChild(thread);
    var updateThread = function () {
      var items = timeline.querySelectorAll("li");
      var done = timeline.querySelectorAll("li.taken, li.done").length;
      thread.style.transform = "scaleY(" + (items.length ? done / items.length : 0) + ")";
    };
    new MutationObserver(updateThread)
      .observe(timeline, { childList: true, subtree: true, attributes: true });
    updateThread();
  }

  /* Live values breathe a soft pop when the real numbers change. */
  ["statTaken", "statNotes", "ringBig", "dashClock"].forEach(function (id) {
    var node = doc.getElementById(id);
    if (!node || reduced) return;
    var timer = null;
    new MutationObserver(function () {
      if (calm() === 0) return;
      node.classList.remove("ss-pop"); void node.offsetWidth;
      node.classList.add("ss-pop");
      clearTimeout(timer);
      timer = setTimeout(function () { node.classList.remove("ss-pop"); }, 700);
    }).observe(node, { childList: true, characterData: true, subtree: true });
  });
})();
