/* ==========================================================================
   Percussion UI Sound — Dance zone VIVACE (Style C)
   Shared across all 4 pages (index / lesson / events / access).
   100% Web Audio API synthesis (no external audio files).
   Warm, gentle ballroom / Latin percussion one-shots (<= 0.5s).
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "vivace_sound_enabled";
  var MASTER_VOLUME = 0.23; // Modest, refined volume (never startling)
  var MASTER_LOWPASS_HZ = 3600; // Softly rounds off any sharp high frequencies
  var MIN_TRIGGER_GAP_MS = 35;

  var ctx = null;
  var masterBus = null;
  var noiseBuffer = null;
  var unlocked = false;
  var lastTriggerAt = 0;
  var enabled = loadEnabled();

  /* 1. Persistence (default ON; remembers OFF in localStorage) ------------ */
  function loadEnabled() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) !== "off";
    } catch (e) {
      return true;
    }
  }

  function saveEnabled(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, state ? "on" : "off");
    } catch (e) {
      /* ignore storage restrictions (private browsing, etc.) */
    }
  }

  /* 2. AudioContext setup & iOS / mobile zero-latency warm-up ------------- */
  function getAudioCtor() {
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function buildNoiseBuffer(audioCtx) {
    var length = Math.max(1, Math.floor(audioCtx.sampleRate * 0.6));
    var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    var data = buffer.getChannelData(0);
    // Slightly pink-tilted smooth noise to avoid harsh digital fizz
    var b0 = 0;
    var b1 = 0;
    var b2 = 0;
    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      var sample = (b0 + b1 + b2 + white * 0.18) * 1.45;
      data[i] = Math.max(-1, Math.min(1, sample));
    }
    return buffer;
  }

  function ensureContext() {
    if (ctx) return ctx;
    var Ctor = getAudioCtor();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch (e) {
      return null;
    }

    // Master bus: inputGain -> warm lowpass -> gentle limiter -> destination
    var gain = ctx.createGain();
    gain.gain.value = MASTER_VOLUME;

    var lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = MASTER_LOWPASS_HZ;
    lowpass.Q.value = 0.5;

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.12;

    gain.connect(lowpass);
    lowpass.connect(comp);
    comp.connect(ctx.destination);

    masterBus = gain;
    noiseBuffer = buildNoiseBuffer(ctx);
    return ctx;
  }

  function warmUp() {
    var audioCtx = ensureContext();
    if (!audioCtx) return null;

    if (audioCtx.state === "suspended" || audioCtx.state === "interrupted") {
      try {
        var res = audioCtx.resume();
        if (res && typeof res.catch === "function") {
          res.catch(function () {});
        }
      } catch (e) {
        /* ignore */
      }
    }

    if (!unlocked) {
      unlocked = true;
      try {
        var silent = audioCtx.createBuffer(1, 1, 22050);
        var src = audioCtx.createBufferSource();
        src.buffer = silent;
        src.connect(audioCtx.destination);
        src.start(0);
      } catch (e) {
        /* ignore */
      }
    }

    return audioCtx;
  }

  // Pre-allocate AudioContext & noise buffer eagerly if permitted
  try {
    ensureContext();
  } catch (e) {
    /* will lazily create on first gesture */
  }

  // Warm up on the very first touch / pointer / key gesture anywhere on page
  function onFirstGesture() {
    warmUp();
  }
  window.addEventListener("touchstart", onFirstGesture, { capture: true, passive: true });
  window.addEventListener("pointerdown", onFirstGesture, { capture: true, passive: true });
  window.addEventListener("keydown", onFirstGesture, { capture: true, passive: true });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && ctx && (ctx.state === "suspended" || ctx.state === "interrupted")) {
      unlocked = false;
    }
  });

  /* 3. Synthesis helpers -------------------------------------------------- */
  function getNoiseBuffer(audioCtx) {
    if (audioCtx === ctx && noiseBuffer) return noiseBuffer;
    return buildNoiseBuffer(audioCtx);
  }

  function createFilteredNoise(audioCtx, filterType, freq, q) {
    var src = audioCtx.createBufferSource();
    src.buffer = getNoiseBuffer(audioCtx);
    var filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    if (typeof q === "number") filter.Q.value = q;
    src.connect(filter);
    return { src: src, out: filter };
  }

  function makeLowpass(audioCtx, freq, q) {
    var lp = audioCtx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = freq;
    lp.Q.value = typeof q === "number" ? q : 0.6;
    return lp;
  }

  /* 4. Ballroom / Latin percussion instruments (all <= 0.4s, soft & warm) - */
  var INSTRUMENTS = {
    // クラベス: warm rosewood "tok" (~0.13s)
    claves: function (audioCtx, dest, t) {
      var lp = makeLowpass(audioCtx, 2700, 0.7);
      lp.connect(dest);

      var partials = [
        { freq: 1460, gain: 0.42, dur: 0.115 },
        { freq: 2190, gain: 0.14, dur: 0.065 },
        { freq: 730, gain: 0.14, dur: 0.095 }
      ];
      partials.forEach(function (p) {
        var osc = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(p.gain, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
        osc.connect(g);
        g.connect(lp);
        osc.start(t);
        osc.stop(t + p.dur + 0.02);
      });

      var tap = createFilteredNoise(audioCtx, "bandpass", 1550, 2.2);
      var tg = audioCtx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.14, t + 0.002);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);
      tap.out.connect(tg);
      tg.connect(lp);
      tap.src.start(t);
      tap.src.stop(t + 0.03);
    },

    // アゴゴ: velvety mellow samba bell (~0.29s)
    agogo: function (audioCtx, dest, t) {
      var lp = makeLowpass(audioCtx, 2500, 0.6);
      lp.connect(dest);

      var partials = [
        { freq: 660, gain: 0.34, dur: 0.27 },
        { freq: 1320, gain: 0.12, dur: 0.17 },
        { freq: 1715, gain: 0.06, dur: 0.11 }
      ];
      partials.forEach(function (p) {
        var osc = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.freq * 1.006, t);
        osc.frequency.exponentialRampToValueAtTime(p.freq, t + 0.025);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(p.gain, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
        osc.connect(g);
        g.connect(lp);
        osc.start(t);
        osc.stop(t + p.dur + 0.02);
      });

      var stick = createFilteredNoise(audioCtx, "bandpass", 1700, 2.4);
      var sg = audioCtx.createGain();
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.linearRampToValueAtTime(0.09, t + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
      stick.out.connect(sg);
      sg.connect(lp);
      stick.src.start(t);
      stick.src.stop(t + 0.03);
    },

    // シェーカー（ガンザ）: silky brushed sand stroke (~0.18s)
    shaker: function (audioCtx, dest, t) {
      var hp = audioCtx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1150;

      var bp = audioCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2350;
      bp.Q.value = 0.95;

      var lp = makeLowpass(audioCtx, 3300, 0.5);

      var src = audioCtx.createBufferSource();
      src.buffer = getNoiseBuffer(audioCtx);

      var g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.72, t + 0.028);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.175);

      src.connect(hp);
      hp.connect(bp);
      bp.connect(lp);
      lp.connect(g);
      g.connect(dest);

      src.start(t);
      src.stop(t + 0.195);
    },

    // パンデイロ: warm thumb frame-drum tone + soft jingle whisper (~0.26s)
    pandeiro: function (audioCtx, dest, t) {
      // 1) Warm skin thumb thump
      var skinLp = makeLowpass(audioCtx, 950, 0.7);
      skinLp.connect(dest);

      var body = audioCtx.createOscillator();
      var bg = audioCtx.createGain();
      body.type = "sine";
      body.frequency.setValueAtTime(215, t);
      body.frequency.exponentialRampToValueAtTime(146, t + 0.085);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.54, t + 0.005);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
      body.connect(bg);
      bg.connect(skinLp);
      body.start(t);
      body.stop(t + 0.25);

      // Soft rim harmonic
      var rim = audioCtx.createOscillator();
      var rg = audioCtx.createGain();
      rim.type = "triangle";
      rim.frequency.setValueAtTime(340, t);
      rim.frequency.exponentialRampToValueAtTime(280, t + 0.04);
      rg.gain.setValueAtTime(0.0001, t);
      rg.gain.linearRampToValueAtTime(0.11, t + 0.004);
      rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      rim.connect(rg);
      rg.connect(skinLp);
      rim.start(t);
      rim.stop(t + 0.1);

      // 2) Subtle muffled jingle shimmer
      var jingle = createFilteredNoise(audioCtx, "bandpass", 2850, 1.8);
      var jLp = makeLowpass(audioCtx, 3500, 0.5);
      var jg = audioCtx.createGain();
      jg.gain.setValueAtTime(0.0001, t + 0.008);
      jg.gain.linearRampToValueAtTime(0.36, t + 0.032);
      jg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      jingle.out.connect(jLp);
      jLp.connect(jg);
      jg.connect(dest);
      jingle.src.start(t + 0.008);
      jingle.src.stop(t + 0.24);
    },

    // マラカス: warm double-grain gourd rattle (~0.21s)
    maracas: function (audioCtx, dest, t) {
      var lp = makeLowpass(audioCtx, 2950, 0.6);
      lp.connect(dest);

      var rattle = createFilteredNoise(audioCtx, "bandpass", 1780, 1.15);
      var g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.76, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.068);
      g.gain.linearRampToValueAtTime(0.62, t + 0.092);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.195);
      rattle.out.connect(g);
      g.connect(lp);
      rattle.src.start(t);
      rattle.src.stop(t + 0.21);

      // Gentle dried-gourd resonance
      var gourd = audioCtx.createOscillator();
      var gg = audioCtx.createGain();
      gourd.type = "sine";
      gourd.frequency.setValueAtTime(530, t);
      gg.gain.setValueAtTime(0.0001, t);
      gg.gain.linearRampToValueAtTime(0.08, t + 0.008);
      gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      gourd.connect(gg);
      gg.connect(lp);
      gourd.start(t);
      gourd.stop(t + 0.07);
    },

    // コンガ: warm open palm tone (~0.30s)
    conga: function (audioCtx, dest, t) {
      var lp = makeLowpass(audioCtx, 1350, 0.7);
      lp.connect(dest);

      var body = audioCtx.createOscillator();
      var bg = audioCtx.createGain();
      body.type = "sine";
      body.frequency.setValueAtTime(252, t);
      body.frequency.exponentialRampToValueAtTime(188, t + 0.06);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.58, t + 0.006);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.275);
      body.connect(bg);
      bg.connect(lp);
      body.start(t);
      body.stop(t + 0.295);

      var shell = audioCtx.createOscillator();
      var sg = audioCtx.createGain();
      shell.type = "sine";
      shell.frequency.setValueAtTime(392, t);
      shell.frequency.exponentialRampToValueAtTime(346, t + 0.045);
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.linearRampToValueAtTime(0.14, t + 0.005);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      shell.connect(sg);
      sg.connect(lp);
      shell.start(t);
      shell.stop(t + 0.15);

      var palm = createFilteredNoise(audioCtx, "bandpass", 740, 1.3);
      var pg = audioCtx.createGain();
      pg.gain.setValueAtTime(0.0001, t);
      pg.gain.linearRampToValueAtTime(0.24, t + 0.004);
      pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
      palm.out.connect(pg);
      pg.connect(lp);
      palm.src.start(t);
      palm.src.stop(t + 0.045);
    },

    // ボンゴ: buoyant rounded high drum (~0.22s)
    bongo: function (audioCtx, dest, t) {
      var lp = makeLowpass(audioCtx, 1850, 0.7);
      lp.connect(dest);

      var body = audioCtx.createOscillator();
      var bg = audioCtx.createGain();
      body.type = "sine";
      body.frequency.setValueAtTime(438, t);
      body.frequency.exponentialRampToValueAtTime(332, t + 0.045);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.48, t + 0.004);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.195);
      body.connect(bg);
      bg.connect(lp);
      body.start(t);
      body.stop(t + 0.215);

      var over = audioCtx.createOscillator();
      var og = audioCtx.createGain();
      over.type = "triangle";
      over.frequency.setValueAtTime(660, t);
      over.frequency.exponentialRampToValueAtTime(550, t + 0.03);
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(0.09, t + 0.003);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      over.connect(og);
      og.connect(lp);
      over.start(t);
      over.stop(t + 0.1);

      var tap = createFilteredNoise(audioCtx, "bandpass", 1220, 1.5);
      var tg = audioCtx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.22, t + 0.003);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
      tap.out.connect(tg);
      tg.connect(lp);
      tap.src.start(t);
      tap.src.stop(t + 0.035);
    },

    // スルド: plush felt-mallet samba bass (~0.36s)
    surdo: function (audioCtx, dest, t) {
      var lp = makeLowpass(audioCtx, 540, 0.7);
      lp.connect(dest);

      var low = audioCtx.createOscillator();
      var lg = audioCtx.createGain();
      low.type = "sine";
      low.frequency.setValueAtTime(124, t);
      low.frequency.exponentialRampToValueAtTime(84, t + 0.085);
      lg.gain.setValueAtTime(0.0001, t);
      lg.gain.linearRampToValueAtTime(0.64, t + 0.009);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      low.connect(lg);
      lg.connect(lp);
      low.start(t);
      low.stop(t + 0.36);

      // Gentle upper harmonic so mobile speakers convey warmth clearly
      var warm = audioCtx.createOscillator();
      var wg = audioCtx.createGain();
      warm.type = "sine";
      warm.frequency.setValueAtTime(204, t);
      warm.frequency.exponentialRampToValueAtTime(148, t + 0.065);
      wg.gain.setValueAtTime(0.0001, t);
      wg.gain.linearRampToValueAtTime(0.18, t + 0.008);
      wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      warm.connect(wg);
      wg.connect(lp);
      warm.start(t);
      warm.stop(t + 0.18);

      var mallet = createFilteredNoise(audioCtx, "lowpass", 360, 0.7);
      var mg = audioCtx.createGain();
      mg.gain.setValueAtTime(0.0001, t);
      mg.gain.linearRampToValueAtTime(0.22, t + 0.006);
      mg.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
      mallet.out.connect(mg);
      mg.connect(lp);
      mallet.src.start(t);
      mallet.src.stop(t + 0.05);
    },

    // カシシ: woven-basket shaker with soft gourd base tap (~0.17s)
    caxixi: function (audioCtx, dest, t) {
      var lp = makeLowpass(audioCtx, 3400, 0.55);
      lp.connect(dest);

      var base = audioCtx.createOscillator();
      var bg = audioCtx.createGain();
      base.type = "sine";
      base.frequency.setValueAtTime(675, t);
      base.frequency.exponentialRampToValueAtTime(555, t + 0.028);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.26, t + 0.003);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      base.connect(bg);
      bg.connect(lp);
      base.start(t);
      base.stop(t + 0.07);

      var seeds = createFilteredNoise(audioCtx, "bandpass", 2650, 1.4);
      var sg = audioCtx.createGain();
      sg.gain.setValueAtTime(0.0001, t + 0.004);
      sg.gain.linearRampToValueAtTime(0.62, t + 0.018);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      seeds.out.connect(sg);
      sg.connect(lp);
      seeds.src.start(t + 0.004);
      seeds.src.stop(t + 0.18);
    }
  };

  function playInstrument(name) {
    if (!enabled) return false;
    var synth = INSTRUMENTS[name];
    if (!synth) return false;

    var nowMs = performance.now();
    if (nowMs - lastTriggerAt < MIN_TRIGGER_GAP_MS) return false;
    lastTriggerAt = nowMs;

    var audioCtx = warmUp();
    if (!audioCtx || !masterBus) return false;

    try {
      var startAt = audioCtx.currentTime + 0.002;
      synth(audioCtx, masterBus, startAt);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* 5. Target resolution (major buttons, links, navigation only) ---------- */
  function resolveNavInstrument(href) {
    if (!href) return null;
    if (href.indexOf("lesson.html") !== -1) return "bongo";
    if (href.indexOf("events.html") !== -1) return "agogo";
    if (href.indexOf("access.html") !== -1) return "conga";
    if (href.indexOf("index.html") !== -1) return "claves";
    return null;
  }

  function resolveRoutineInstrument(summaryEl) {
    var text = (summaryEl.textContent || "").toLowerCase();
    if (text.indexOf("samba") !== -1) return "agogo";
    if (text.indexOf("tango") !== -1) return "conga";
    if (text.indexOf("cha cha") !== -1) return "claves";
    return "shaker"; // Slow Foxtrot etc.
  }

  function resolveInstrument(target) {
    if (!target || typeof target.closest !== "function") return null;

    // Sound ON/OFF button itself MUST NEVER play a sound
    if (target.closest("[data-sound-toggle]")) return null;

    // Header brand logo
    if (target.closest("a.brand-link")) return "surdo";

    // Mobile menu toggle & drawer close
    if (target.closest("button.menu-toggle")) return "caxixi";
    if (target.closest("button.drawer-close")) return "shaker";

    // Global / drawer / footer navigation links
    var navLink = target.closest("a.nav-link, a.drawer-link, a.footer-nav-link");
    if (navLink) {
      return resolveNavInstrument(navLink.getAttribute("href") || "");
    }

    // LINE reservation / consultation CTA buttons
    if (target.closest("a.btn-line")) return "pandeiro";

    // Prominent telephone buttons & styled phone links (excludes small plain address text)
    if (target.closest('a.hero-tel, a.info-tel, a.btn[href^="tel:"]')) return "maracas";

    // Map link button (access.html)
    if (target.closest(".entrance a.btn-ghost")) return "shaker";

    // Monthly calendar month tabs (lesson.html, dynamically rendered by calendar.js)
    if (target.closest("button.cal-tab")) return "caxixi";

    // Routine accordion summaries (lesson.html)
    var routineSummary = target.closest(".routine-item > summary");
    if (routineSummary) return resolveRoutineInstrument(routineSummary);

    // FAQ accordion summaries (lesson.html)
    if (target.closest(".faq-item > summary")) return "shaker";

    return null;
  }

  // Trigger on pointerdown for zero-latency iPhone tap response
  document.addEventListener(
    "pointerdown",
    function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var inst = resolveInstrument(e.target);
      if (inst) playInstrument(inst);
    },
    { passive: true }
  );

  // Accessible keyboard activation
  document.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    var target = e.target;
    if (e.key === " " && target && target.tagName === "A") return;
    var inst = resolveInstrument(target);
    if (inst) playInstrument(inst);
  });

  /* 6. Small Sound ON/OFF button in header -------------------------------- */
  var ICON_ON =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M4.5 9.5h3.8L13 5.5v13l-4.7-4H4.5z" fill="currentColor"/>' +
    '<path d="M16.2 9.2a4.2 4.2 0 0 1 0 5.6M18.6 6.8a7.4 7.4 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    "</svg>";

  var ICON_OFF =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M4.5 9.5h3.8L13 5.5v13l-4.7-4H4.5z" fill="currentColor" opacity="0.55"/>' +
    '<path d="M16.2 9.2l4.6 5.6M20.8 9.2l-4.6 5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    "</svg>";

  var toggleBtn = null;

  function renderToggle() {
    if (!toggleBtn) return;
    toggleBtn.setAttribute("aria-pressed", String(enabled));
    toggleBtn.setAttribute(
      "aria-label",
      enabled ? "ボタンの効果音：オン（押すとオフになります）" : "ボタンの効果音：オフ（押すとオンになります）"
    );
    toggleBtn.classList.toggle("is-muted", !enabled);
    toggleBtn.innerHTML =
      '<span class="sound-toggle-icon" aria-hidden="true">' +
      (enabled ? ICON_ON : ICON_OFF) +
      "</span>" +
      '<span class="sound-toggle-text"><span class="sound-toggle-prefix">音 </span>' +
      (enabled ? "ON" : "OFF") +
      "</span>";
  }

  function mountToggle() {
    var headerInner = document.querySelector(".header-inner");
    if (!headerInner || headerInner.querySelector("[data-sound-toggle]")) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sound-toggle";
    btn.setAttribute("data-sound-toggle", "");
    btn.title = "ボタン効果音のON / OFF";
    btn.addEventListener("click", function () {
      enabled = !enabled;
      saveEnabled(enabled);
      renderToggle();
      // Intentionally silent: ON/OFF button never plays a sound
    });

    var menuToggle = headerInner.querySelector("[data-menu-toggle]");
    if (menuToggle) {
      headerInner.insertBefore(btn, menuToggle);
    } else {
      headerInner.appendChild(btn);
    }

    toggleBtn = btn;
    renderToggle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountToggle);
  } else {
    mountToggle();
  }

  window.addEventListener("storage", function (e) {
    if (e.key === STORAGE_KEY) {
      enabled = e.newValue !== "off";
      renderToggle();
    }
  });

  // Expose lightweight read-only / QA interface
  window.VIVACE_SOUND = {
    instruments: Object.keys(INSTRUMENTS),
    isEnabled: function () {
      return enabled;
    },
    setEnabled: function (state) {
      enabled = !!state;
      saveEnabled(enabled);
      renderToggle();
    },
    play: playInstrument,
    resolveInstrument: resolveInstrument,
    synthMap: INSTRUMENTS
  };
})();
