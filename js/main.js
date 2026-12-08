/* ==========================================================================
   Main interactions — Dance zone VIVACE (Style C)
   Vanilla JS: header, drawer, reveal, progress, petals, parallax, count-up
   ========================================================================== */

(function () {
  "use strict";

  // Opening curtain (same flow as the practical edition): ~1.85s, tap to skip, skipped on hash links / reduced motion
  var curtain = document.getElementById("opening-curtain");
  if (curtain) {
    var curtainDone = false;
    var dismissCurtain = function () {
      if (curtainDone) return;
      curtainDone = true;
      curtain.classList.add("is-done");
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.location.hash) {
      dismissCurtain();
    } else {
      curtain.addEventListener("click", dismissCurtain, { once: true });
      window.setTimeout(dismissCurtain, 1850);
    }
  }

  var root = document.documentElement;
  root.classList.add("js-ready");

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Header / floating bar / progress ---------------------------------- */
  var header = document.querySelector("[data-site-header]");
  var floatingBar = document.querySelector("[data-floating-bar]");
  var footer = document.querySelector(".site-footer");
  var progress = document.querySelector("[data-progress]");
  var acornCompanion = document.querySelector("[data-acorn-companion]");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header && !header.classList.contains("site-header--solid")) {
      header.classList.toggle("is-scrolled", y > 40);
    }
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
    }
    if (floatingBar) {
      var near = false;
      if (footer) {
        near = footer.getBoundingClientRect().top < window.innerHeight - 40;
      }
      var barVisible = y > 360 && !near;
      floatingBar.classList.toggle("is-visible", barVisible);
      if (acornCompanion) {
        acornCompanion.classList.toggle("is-above-bar", barVisible);
      }
    }
  }

  /* 2. Drawer ------------------------------------------------------------- */
  var toggle = document.querySelector("[data-menu-toggle]");
  var drawer = document.querySelector("[data-drawer]");
  var closeBtn = document.querySelector("[data-drawer-close]");

  function setDrawer(open) {
    if (!toggle || !drawer) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    drawer.classList.toggle("is-open", open);
    if (open) { drawer.removeAttribute("inert"); } else { drawer.setAttribute("inert", ""); }
    document.body.classList.toggle("is-locked", open);
  }

  if (toggle && drawer) {
    toggle.addEventListener("click", function () {
      setDrawer(toggle.getAttribute("aria-expanded") !== "true");
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        setDrawer(false);
        toggle.focus();
      });
    }
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        setDrawer(false);
      });
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        setDrawer(false);
        toggle.focus();
      }
    });
  }

  /* 3. Reveal on scroll --------------------------------------------------- */
  var targets = document.querySelectorAll("[data-reveal], .section-title");
  if (targets.length) {
    if (prefersReduced || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) {
        el.classList.add("is-visible");
      });
    } else {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              en.target.classList.add("is-visible");
              io.unobserve(en.target);
            }
          });
        },
        { threshold: 0, rootMargin: "0px 0px -8% 0px" }
      );
      targets.forEach(function (el) {
        io.observe(el);
      });
    }
  }

  /* 4. Count-up ----------------------------------------------------------- */
  var counters = document.querySelectorAll("[data-count]");
  function runCount(el) {
    var to = parseInt(el.getAttribute("data-count"), 10);
    var comma = el.hasAttribute("data-comma");
    var dur = 1600;
    var start = performance.now();
    function fmt(n) {
      return comma ? n.toLocaleString("en-US") : String(n);
    }
    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * eased));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (counters.length) {
    if (prefersReduced || !("IntersectionObserver" in window)) {
      counters.forEach(function (el) {
        el.textContent = el.hasAttribute("data-comma")
          ? parseInt(el.getAttribute("data-count"), 10).toLocaleString("en-US")
          : el.getAttribute("data-count");
      });
    } else {
      var cio = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              runCount(en.target);
              cio.unobserve(en.target);
            }
          });
        },
        { threshold: 0.6 }
      );
      counters.forEach(function (el) {
        cio.observe(el);
      });
    }
  }

  /* 5. Falling music notes, petals & leaves (decorative) ---------------- */
  function petalSvg(kind) {
    if (kind === 0) {
      /* soft pink flower petal (Style B) */
      return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 C 34 10 36 28 20 38 C 4 28 6 10 20 2 Z" fill="#f4a6b8"/><path d="M20 6 C 20 16 20 26 20 36" stroke="#e8788f" stroke-width="1.4" fill="none"/></svg>';
    }
    if (kind === 1) {
      /* eighth note in warm champagne gold */
      return '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#d8b96a" stroke="#d8b96a" stroke-width="2" stroke-linecap="round"><ellipse cx="14" cy="31" rx="6" ry="4.4" stroke="none" transform="rotate(-20 14 31)"/><path d="M19.5 30 V7 C22 14 30 15 29 23" fill="none"/></g></svg>';
    }
    if (kind === 2) {
      /* botanical green leaf (Style B) */
      return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 36 C 2 14 16 3 36 4 C 37 24 24 37 4 36 Z" fill="#4f9a76"/><path d="M6 34 C 14 24 24 14 33 7" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" fill="none"/></svg>';
    }
    if (kind === 3) {
      /* beamed note pair in soft rose */
      return '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#e48ca3" stroke="#e48ca3" stroke-width="2" stroke-linecap="round"><ellipse cx="9" cy="31" rx="5.2" ry="3.8" stroke="none" transform="rotate(-20 9 31)"/><ellipse cx="28" cy="27" rx="5.2" ry="3.8" stroke="none" transform="rotate(-20 28 27)"/><path d="M13.6 30 V9 L32.6 5 V26 M13.6 13 L32.6 9" fill="none"/></g></svg>';
    }
    if (kind === 4) {
      /* quarter note in warm silver */
      return '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#b5bcc2" stroke="#b5bcc2" stroke-width="2" stroke-linecap="round"><ellipse cx="17" cy="31" rx="6.4" ry="4.6" stroke="none" transform="rotate(-20 17 31)"/><path d="M22.6 30 V6" fill="none"/></g></svg>';
    }
    /* white blossom petal with pink outline */
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 C 31 9 33 25 20 36 C 7 25 9 9 20 3 Z" fill="#ffffff" stroke="#f4a6b8" stroke-width="2"/></svg>';
  }

  if (!prefersReduced) {
    var layer = document.createElement("div");
    layer.className = "petals";
    layer.setAttribute("aria-hidden", "true");
    var count = window.innerWidth < 700 ? 10 : 14;
    for (var i = 0; i < count; i++) {
      var p = document.createElement("span");
      p.className = "petal";
      var rnd = function (a, b) {
        return a + Math.random() * (b - a);
      };
      p.style.setProperty("--x", rnd(0, 96).toFixed(1) + "%");
      p.style.setProperty("--s", rnd(22, 36).toFixed(0) + "px");
      p.style.setProperty("--t", rnd(24, 38).toFixed(1) + "s");
      p.style.setProperty("--dl", (-rnd(0, 38)).toFixed(1) + "s");
      p.style.setProperty("--r", rnd(4.5, 7.5).toFixed(1) + "s");
      p.style.setProperty("--sway", rnd(-90, 110).toFixed(0) + "px");
      p.innerHTML = petalSvg(i % 6);
      layer.appendChild(p);
    }
    var hero = document.querySelector(".hero");
    if (hero) {
      /* Home: inside the hero the petals sit BEHIND the headline/copy (z-index below .hero-copy) */
      var heroLayer = layer.cloneNode(true);
      heroLayer.classList.add("petals--hero");
      hero.insertBefore(heroLayer, hero.firstChild);
      /* Fixed layer takes over only after the hero has scrolled away */
      layer.classList.add("petals--after-hero");
      window.addEventListener(
        "scroll",
        function () {
          layer.classList.toggle("is-on", window.scrollY > hero.offsetHeight - 120);
        },
        { passive: true }
      );
    }
    document.body.appendChild(layer);
  }

  /* 6. Parallax photos ---------------------------------------------------- */
  var parallax = document.querySelectorAll("[data-parallax]");
  function parallaxTick() {
    var vh = window.innerHeight;
    parallax.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var center = r.top + r.height / 2 - vh / 2;
      var shift = Math.max(-1, Math.min(1, center / vh)) * -9; // % of own height
      el.style.transform = "translate3d(0," + (shift - 8).toFixed(2) + "%,0)";
    });
  }

  var ticking = false;
  function onFrame() {
    ticking = false;
    onScroll();
    if (!prefersReduced && parallax.length) parallaxTick();
  }
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onFrame);
      }
    },
    { passive: true }
  );
  /* 7. Scroll-following acorn companion (tap speech bubble & hop) ---------- */
  if (acornCompanion) {
    var acornBtn = acornCompanion.querySelector("[data-acorn-btn]");
    var acornBubble = acornCompanion.querySelector("[data-acorn-bubble]");
    var ACORN_LINES = [
      "いっしょに踊ろう♪",
      "きょうもステキな1日に！",
      "ワルツって気持ちいいよ〜",
      "無料体験、気軽にきてね♪",
      "ステップたのしいね！",
      "またタップしてくれた♪",
      "VIVACEへようこそ！"
    ];
    var acornIndex = -1;
    var acornBubbleTimer = null;
    var acornHopTimer = null;
    var acornLastY = window.scrollY || window.pageYOffset;
    var acornScrollResetTimer = null;

    if (acornBtn && acornBubble) {
      acornBtn.addEventListener("click", function () {
        acornIndex = (acornIndex + 1) % ACORN_LINES.length;
        acornBubble.textContent = ACORN_LINES[acornIndex];
        acornBubble.classList.add("is-open");

        if (acornBubbleTimer) window.clearTimeout(acornBubbleTimer);
        acornBubbleTimer = window.setTimeout(function () {
          acornBubble.classList.remove("is-open");
        }, 3800);

        if (!prefersReduced) {
          acornBtn.classList.remove("is-hopping");
          void acornBtn.offsetWidth;
          acornBtn.classList.add("is-hopping");
          if (acornHopTimer) window.clearTimeout(acornHopTimer);
          acornHopTimer = window.setTimeout(function () {
            acornBtn.classList.remove("is-hopping");
          }, 520);
        }
      });

      if (!prefersReduced) {
        window.addEventListener(
          "scroll",
          function () {
            var curY = window.scrollY || window.pageYOffset;
            var delta = curY - acornLastY;
            acornLastY = curY;
            var offset = Math.max(-6, Math.min(6, -delta * 0.18));
            acornBtn.style.setProperty("--acorn-scroll-y", offset.toFixed(1) + "px");
            if (acornScrollResetTimer) window.clearTimeout(acornScrollResetTimer);
            acornScrollResetTimer = window.setTimeout(function () {
              acornBtn.style.setProperty("--acorn-scroll-y", "0px");
            }, 160);
          },
          { passive: true }
        );
      }
    }
  }

  window.addEventListener("resize", onFrame);
  onFrame();
})();
