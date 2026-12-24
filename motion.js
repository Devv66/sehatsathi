/* SehatSathi motion layer.
   A slow aurora dawn inside the Today panel that drifts toward the
   cursor, soft orbs at different depths on scroll, a thread that grows
   down the dose timeline, scrollspy on the step navigation and a gentle
   pulse when the clock minute turns. Decorative only: no app state is
   read or written. High-contrast mode and reduced motion stand it down;
   large-text mode halves the movement. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  function calmFactor() {
    if (document.body.classList.contains("high-contrast")) return 0;
    if (document.body.classList.contains("large-text")) return 0.45;
    return 1;
  }

  /* ---------- Scroll progress ---------- */
  var progress = document.createElement("div");
  progress.className = "ss-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  var hero = document.getElementById("today");
  var aurora = null, sunlight = null, orbs = [];
  if (hero) {
    aurora = document.createElement("div");
    aurora.className = "ss-aurora";
    aurora.setAttribute("aria-hidden", "true");
    hero.insertBefore(aurora, hero.firstChild);
    sunlight = document.createElement("div");
    sunlight.className = "ss-sunlight";
    sunlight.setAttribute("aria-hidden", "true");
    hero.insertBefore(sunlight, aurora.nextSibling);
    [[92, "6%", "10%", 0.5], [56, "88%", "16%", 0.9], [40, "76%", "78%", 1.3], [64, "14%", "84%", 0.7]
    ].forEach(function (spec) {
      var orb = document.createElement("span");
      orb.className = "ss-orb";
      orb.setAttribute("aria-hidden", "true");
      orb.style.width = spec[0] + "px";
      orb.style.height = spec[0] + "px";
      orb.style.left = spec[1];
      orb.style.top = spec[2];
      orb.dataset.depth = spec[3];
      hero.appendChild(orb);
      orbs.push(orb);
    });
  }

  /* ---------- Slow sunlight + orb drift (heavy lerp = calm) ---------- */
  var target = { x: 0.7, y: 0.2, nx: 0, ny: 0 };
  var current = { x: 0.7, y: 0.2, nx: 0, ny: 0 };
  var scrollY = window.scrollY || 0;
  var drifting = false;

  function drift() {
    var f = calmFactor();
    current.x += (target.x - current.x) * 0.035;
    current.y += (target.y - current.y) * 0.035;
    current.nx += (target.nx - current.nx) * 0.04;
    current.ny += (target.ny - current.ny) * 0.04;
    if (hero) {
      hero.style.setProperty("--ss-mx", (current.x * 100) + "%");
      hero.style.setProperty("--ss-my", (current.y * 100) + "%");
    }
    if (aurora) {
      aurora.style.translate = (current.nx * -26 * f) + "px " +
        (current.ny * -16 * f + scrollY * 0.10 * f) + "px";
    }
    orbs.forEach(function (orb, i) {
      var depth = parseFloat(orb.dataset.depth);
      var bob = reduced ? 0 : Math.sin(performance.now() / 2600 + i * 1.7) * 7 * f;
      orb.style.transform = "translate3d(" + (current.nx * 22 * depth * f) + "px," +
        (current.ny * 14 * depth * f + bob - scrollY * 0.05 * depth * f) + "px,0)";
    });
    var settled = Math.abs(target.x - current.x) < 0.001 &&
                  Math.abs(target.nx - current.nx) < 0.001;
    if (!settled || (!reduced && f > 0 && heroVisible)) {
      requestAnimationFrame(drift);
    } else { drifting = false; }
  }
  function kickDrift() {
    if (!drifting && !reduced) { drifting = true; requestAnimationFrame(drift); }
  }
  var heroVisible = true;
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      if (heroVisible) kickDrift();
    }, { threshold: 0.02 }).observe(hero);
  }

  if (hero && finePointer && !reduced) {
    hero.addEventListener("pointermove", function (e) {
      var rect = hero.getBoundingClientRect();
      target.x = (e.clientX - rect.left) / rect.width;
      target.y = (e.clientY - rect.top) / rect.height;
      target.nx = target.x - 0.5;
      target.ny = target.y - 0.5;
      hero.classList.add("ss-pointer");
      kickDrift();
    }, { passive: true });
    hero.addEventListener("pointerleave", function () {
      hero.classList.remove("ss-pointer");
      target.x = 0.7; target.y = 0.2; target.nx = 0; target.ny = 0;
      kickDrift();
    });
  }
  kickDrift();

  /* ---------- Scroll: progress + parallax ---------- */
  var scrollTicking = false;
  window.addEventListener("scroll", function () {
    scrollY = window.scrollY || 0;
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(function () {
        scrollTicking = false;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
        kickDrift();
      });
    }
  }, { passive: true });

  /* ---------- Dashboard cards: sheen follows cursor, lift is tiny ---------- */
  document.querySelectorAll(".dash-card").forEach(function (card) {
    if (!finePointer || reduced) return;
    card.addEventListener("pointermove", function (e) {
      var rect = card.getBoundingClientRect();
      card.style.setProperty("--ss-cx", (e.clientX - rect.left) + "px");
      card.style.setProperty("--ss-cy", (e.clientY - rect.top) + "px");
      var f = calmFactor();
      var rx = ((e.clientY - rect.top) / rect.height - 0.5) * -3 * f;
      var ry = ((e.clientX - rect.left) / rect.width - 0.5) * 3 * f;
      card.style.transition = "transform 0.25s ease-out, box-shadow 0.45s ease, border-color 0.45s ease";
      card.style.transform = "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg) translateY(-2px)";
    });
    card.addEventListener("pointerleave", function () {
      card.style.transition = "transform 0.8s cubic-bezier(0.22,1,0.36,1), box-shadow 0.45s ease, border-color 0.45s ease";
      card.style.transform = "";
    });
  });

  /* ---------- Big buttons lean a few pixels toward the hand ---------- */
  ["speakDayBtn", "callFamilyBtn"].forEach(function (id) {
    var btn = document.getElementById(id);
    if (!btn || !finePointer || reduced) return;
    btn.addEventListener("pointermove", function (e) {
      var rect = btn.getBoundingClientRect();
      var dx = (e.clientX - (rect.left + rect.width / 2)) * 0.06 * calmFactor();
      var dy = (e.clientY - (rect.top + rect.height / 2)) * 0.10 * calmFactor();
      btn.style.transition = "transform 0.2s ease-out";
      btn.style.transform = "translate(" + dx + "px," + dy + "px)";
    });
    btn.addEventListener("pointerleave", function () {
      btn.style.transition = "transform 0.6s cubic-bezier(0.34,1.56,0.64,1)";
      btn.style.transform = "";
    });
  });

  /* ---------- Clock minute pulse (watches the real clock text) ---------- */
  var clock = document.getElementById("dashClock");
  if (clock && !reduced && "MutationObserver" in window) {
    var lastMinute = clock.textContent;
    new MutationObserver(function () {
      if (clock.textContent !== lastMinute) {
        lastMinute = clock.textContent;
        clock.classList.remove("ss-tick");
        void clock.offsetWidth;
        clock.classList.add("ss-tick");
      }
    }).observe(clock, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Panels arrive, timeline thread grows, step scrollspy ---------- */
  if ("IntersectionObserver" in window) {
    var panelObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("ss-arrived");
          panelObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".panel:not(.hero)").forEach(function (panel) {
      panelObserver.observe(panel);
    });

    var timeline = document.getElementById("doseTimeline");
    if (timeline) {
      new IntersectionObserver(function (entries, observer) {
        if (entries[0].isIntersecting) {
          timeline.classList.add("ss-thread-in");
          observer.disconnect();
        }
      }, { threshold: 0.25 }).observe(timeline);
    }

    var navLinks = {};
    document.querySelectorAll(".step-nav a").forEach(function (a) {
      navLinks[a.getAttribute("href").slice(1)] = a;
    });
    if (navLinks.today) navLinks.today.classList.add("ss-active");
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && navLinks[entry.target.id]) {
          Object.keys(navLinks).forEach(function (k) { navLinks[k].classList.remove("ss-active"); });
          navLinks[entry.target.id].classList.add("ss-active");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    ["today", "medicines", "appointments", "notes", "summary"].forEach(function (id) {
      var section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* ---------- Real-time data reaction: stats glow when the day changes ---------- */
  if (!reduced && "MutationObserver" in window) {
    ["statTaken", "statNotes", "ringBig"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var last = el.textContent;
      new MutationObserver(function () {
        if (el.textContent === last) return;
        last = el.textContent;
        if (calmFactor() === 0) return;
        el.animate(
          [{ transform: "scale(1.14)" }, { transform: "scale(1)" }],
          { duration: 640, easing: "cubic-bezier(0.34,1.56,0.64,1)" }
        );
        var card = el.closest(".dash-card");
        if (card) card.animate(
          [{ boxShadow: "0 0 0 4px rgba(255,217,138,0.75), 0 22px 44px rgba(0,0,0,0.26)" },
           { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25), 0 14px 30px rgba(0,0,0,0.18)" }],
          { duration: 1000, easing: "ease-out" }
        );
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

})();
