"use strict";
/* ============================================================
   Evingo site script. No dependencies.
   ============================================================ */

/* ---------- Settings ---------- */
const CONFIG = Object.freeze({
  /* the public address, shown in messages that point people to email */
  MAIL: "dev@evingo.ca",
  /* the "Evingo sign-up email" Google script, which emails each sign-up to our inbox. It answers {"ok":true} only once
     Google has accepted the email (see Sign-ups in README.md) */
  SIGNUP_MAIL: "https://script.google.com/macros/s/AKfycbxw9T7uP2zzAsW7P-bVUTeKeKpZJaHEitxVloNPOZs65kve99Zcox-Z_D8x0IuvQIWa/exec",
  GOOGLE_FORM: Object.freeze({
    id: "1FAIpQLSeXimiAcKZsenk4PeEplohexuXODkj95E4efXTi8zqCt4tkGw",
    fields: Object.freeze({
      name: "entry.984918207",
      business: "entry.28966049",
      email: "entry.1706403641",
      type: "entry.1855342977",
      city: "entry.1812042633",
      phone: "entry.1834278070",
      interest: "entry.363827994",
      consent: "entry.994563933",
      source: "entry.434184316",
    }),
  }),
  /* the "Evingo site visits" form: how many visits, and how long each lasted (see Visits in README.md) */
  VISITS: Object.freeze({
    id: "1FAIpQLScb4mGt3_lpqlW1bIdHB4df9cxi2l-Hm0e55qcXFCX33opQRQ",
    fields: Object.freeze({ visit: "entry.1776885606", seconds: "entry.1249974092" }),
  }),
});

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ROOT = document.documentElement;
/* reduced motion is read at load and followed live (the listener is near the end of this file) */
let REDUCED = ROOT.classList.contains("reduced");
/* sections only pin on windows wide and tall enough to show all of their content (matches style.css) */
const PIN = matchMedia("(min-width:980.02px) and (min-height:639.02px)");
/* phones and upright tablets: the same scenes, held piece by piece with position: sticky (matches style.css) */
const POCKET = matchMedia("(max-width:980px) and (min-height:500px)");
/* empty stretch under each pinned section, in window heights (padding-bottom in style.css) */
const REST = 0.08;
const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* A phone's address bar slides in and out as you scroll and changes the window's height with it. The scenes are measured
   against a height that ignores that, so nothing on the page moves when the bar does. */
const TOUCH = matchMedia("(hover:none)");
let viewW = innerWidth,
  viewH = innerHeight;
function resized() {
  if (TOUCH.matches && innerWidth === viewW && Math.abs(innerHeight - viewH) < 140) return false;
  viewW = innerWidth;
  viewH = innerHeight;
  return true;
}
/* A value that follows another on a spring with no bounce: it sets off and arrives gently, so what is drawn from it never
   steps, however the scroll does. LANDED is true while the page is being placed out of sight: then it is simply there. */
let LANDED = false;
function glide(stiff, draw) {
  let to = 0,
    at = 0,
    v = 0,
    last = 0,
    on = false;
  function step(now) {
    let left = Math.min(last ? now - last : 16.7, 100) / 1000;
    last = now;
    while (left > 0) {
      const dt = Math.min(left, 0.008);
      left -= dt;
      v += (stiff * stiff * (to - at) - 2 * stiff * v) * dt;
      at += v * dt;
    }
    if (Math.abs(to - at) < 0.0005 && Math.abs(v) < 0.005) {
      at = to;
      v = 0;
      on = false;
    }
    draw(at);
    if (on) requestAnimationFrame(step);
  }
  return {
    to(x) {
      to = x;
      if (REDUCED || LANDED) {
        v = 0;
        if (at !== x) draw((at = x));
      } else if (!on && at !== to) {
        on = true;
        last = 0;
        requestAnimationFrame(step);
      }
    },
    draw: () => draw(at),
  };
}
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/* heavy pieces are built once, when they come near the screen */
/* bars in each waveform seam between sections */
const SEAM_BARS = 44;
function lazy(el, fn, margin) {
  if (!el) return;
  const o = new IntersectionObserver(
    (es) => {
      if (es.some((e) => e.isIntersecting)) {
        o.disconnect();
        fn();
      }
    },
    { rootMargin: margin || "1000px 0px" },
  );
  o.observe(el);
}

/* ---------- Quality tiers: 2 full, 1 lighter, 0 minimal. Lowered live if frames get slow. ---------- */
const NAVI = navigator,
  MEM = NAVI.deviceMemory || 8,
  CORES = NAVI.hardwareConcurrency || 8,
  SAVE = !!(NAVI.connection && NAVI.connection.saveData);
let TIER = REDUCED || SAVE || MEM <= 2 || CORES <= 2 ? 0 : MEM <= 4 || CORES <= 4 || !FINE || innerWidth < 760 ? 1 : 2;
try {
  const q = new URLSearchParams(location.search).get("quality");
  if (q === "low" || q === "mid" || q === "high") TIER = { low: 0, mid: 1, high: 2 }[q];
} catch (e) {
  /* ignore */
}
const Q = {},
  TIER_CBS = [];
function applyTier() {
  /* native scrolling everywhere: a smoothing layer on top of the scroll-driven scenes made them feel floaty */
  Q.smooth = false;
  ROOT.dataset.tier = TIER;
}
applyTier();
function downgrade() {
  if (TIER === 0) return;
  TIER--;
  applyTier();
  TIER_CBS.forEach((f) => {
    try {
      f();
    } catch (e) {
      /* keep going */
    }
  });
}

/* ---------- One shared animation loop; effects join it only while visible ---------- */
const LOOPS = new Set();
let running = false,
  gLast = 0,
  gS = [],
  gArmed = false;
function tick(t) {
  if (document.hidden || !LOOPS.size) {
    running = false;
    gLast = 0;
    return;
  }
  LOOPS.forEach((f) => f(t));
  govern(t);
  requestAnimationFrame(tick);
}
function addLoop(f) {
  LOOPS.add(f);
  if (!running) {
    running = true;
    gLast = 0;
    requestAnimationFrame(tick);
  }
}
function delLoop(f) {
  LOOPS.delete(f);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && LOOPS.size && !running) {
    running = true;
    gLast = 0;
    requestAnimationFrame(tick);
  }
});
function govern(t) {
  if (!gArmed || !gLast) {
    gLast = t;
    return;
  }
  const dt = t - gLast;
  gLast = t;
  if (dt < 200) {
    gS.push(dt);
    if (gS.length >= 120) {
      gS.sort((a, b) => a - b);
      const med = gS[60];
      gS = [];
      if (med > 22) downgrade();
    }
  }
}
$("#yr").textContent = new Date().getFullYear();
if (!location.hash && !ROOT.classList.contains("no-intro")) scrollTo(0, 0);

/* ---------- Eva ---------- */
function evaSVG() {
  /* Eva's mark is the unit's light ring, with the chevron from the logo and two voice bars inside it */
  return '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="18" fill="#0D1012"/><circle cx="20" cy="20" r="18" fill="none" stroke="#19B9CE" stroke-width="4"/><path d="M13.5 14.5l5.5 5.5-5.5 5.5" fill="none" stroke="#19B9CE" stroke-width="3"/><rect class="vb" x="22.6" y="16" width="2.2" height="8" fill="#fff"/><rect class="vb" x="27" y="13.6" width="2.2" height="12.8" fill="#fff"/></svg>';
}
const evaIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("on", e.isIntersecting)));
$$("[data-eva]").forEach((el) => {
  el.innerHTML = evaSVG(el.dataset.eva);
  evaIO.observe(el);
});

/* ---------- Intro: this is Evingo ----------
   One fast film (img/unit/intro*.mp4), cut on a steady beat: the box alone in the dark from every angle, two abstract
   shots, then the name in metal. The name does not cut away: it flies up and becomes the logo in the top bar, while the
   unit wakes where it stood (dark, then the ring, then the light) and glides into its place in the hero as that light
   spreads and becomes the page. */
let introResolve;
const INTRO = new Promise((r) => {
  introResolve = r;
});
(function () {
  const intro = $("#intro");
  let done = false,
    tidy = null, /* undoes what the flying name borrowed from the top bar */
    wake = [],
    leaving = false,
    homing = false;
  const onResize = () => {
    if (leaving || homing) finish();
  };
  /* The page comes in gently. Pieces that never overlap the unit settle first; the headline, which sits over the unit,
     rises in line by line (blur to sharp) only once the unit has landed, so nothing ever pops in front of it. */
  const EASE_IN = "cubic-bezier(.2,.7,.2,1)";
  const rise = (el, delay, dist, duration, blur) => {
    if (el)
      el.animate(
        [
          { opacity: 0, transform: "translateY(" + dist + "px)", filter: blur ? "blur(10px)" : "blur(0px)" },
          { opacity: 1, transform: "none", filter: "blur(0px)" },
        ],
        { duration, delay, easing: EASE_IN, fill: "backwards" },
      );
  };
  const settleRest = (d0) =>
    [tidy ? null : $("#nav"), $(".hx-journey")].forEach((el, i) =>
      rise(el, d0 + i * 320, i ? 24 : 0, 1000),
    );
  const revealHero = (d0) => {
    $$("#h1 > span").forEach((s, i) => rise(s, d0 + i * 130, 34, 1200, true));
    rise($(".hero .lede"), d0 + 430, 20, 1000);
    rise($(".hero .ctas"), d0 + 560, 20, 1000);
  };
  /* (without the intro, the same reveal runs from style.css on the very first frame: html.no-intro) */
  const finish = () => {
    if (done) return;
    done = true;
    try {
      sessionStorage.setItem("evingo-intro", "1");
    } catch (e) {
      /* ignore */
    }
    document.body.classList.remove("locked");
    /* the film is unloaded, not just paused, so its buffers are freed */
    const f = $("#inFilm");
    if (f) {
      f.pause();
      f.removeAttribute("src");
      f.load();
    }
    if (tidy) tidy();
    wake = [];
    removeEventListener("resize", onResize);
    if (intro) intro.remove();
    const u = $("#heroUnit");
    if (u) u.style.opacity = "";
    gArmed = true;
    introResolve();
  };
  if (!intro || REDUCED || ROOT.classList.contains("no-intro") || !intro.animate) {
    finish();
    return;
  }
  document.body.classList.add("locked");
  const fly = $("#inFly"),
    film = $("#inFilm"),
    glow = $("#inGlow"),
    litImg = $("#inLit"),
    bg = $("#inBg"),
    say = $("#inSay"),
    skipB = $("#introSkip");
  const SOFT = "cubic-bezier(.45,.05,.35,1)",
    GLIDE = "cubic-bezier(.6,0,.15,1)",
    OUT = "cubic-bezier(.2,.7,.2,1)";
  const go = (el, kf, duration, delay, easing) =>
    el.animate(kf, { duration, delay: delay || 0, easing: easing || SOFT, fill: "both" });
  let timer = 0,
    guard = setTimeout(finish, 15000);
  /* where the name stands in the film's last frame: middle and width, as shares of the picture (wide cut, tall cut) */
  const NAME = { wide: [0.4995, 0.5171, 0.7417], tall: [0.4993, 0.5047, 0.6264] };
  /* the unit with its lights down and with only the ring lit, for waking up in front of the visitor */
  const loadWake = () => {
    wake = ["on-dark", "on-ring"].map((n) => {
      const im = new Image();
      im.alt = "";
      im.sizes = litImg.sizes;
      im.srcset = "img/unit/" + n + "-s.webp?v=3 960w, img/unit/" + n + ".webp?v=3 1712w";
      im.src = "img/unit/" + n + "-s.webp?v=3";
      return im;
    });
  };
  function home() {
    if (leaving || done || timer) return;
    homing = true;
    const nav = $("#nav"),
      brand = $(".brand", nav),
      small = $("svg", brand),
      mark = small.cloneNode(true),
      tall = film.videoHeight > film.videoWidth,
      [cx, cy, share] = tall ? NAME.tall : NAME.wide,
      fit = getComputedStyle(film).objectFit === "contain" ? Math.min : Math.max,
      box = film.getBoundingClientRect(),
      k = fit(box.width / film.videoWidth, box.height / film.videoHeight),
      w = share * film.videoWidth * k,
      s = small.getBoundingClientRect(),
      h = (w * s.height) / s.width,
      x = box.left + box.width / 2 + (cx - 0.5) * film.videoWidth * k - w / 2,
      y = box.top + box.height / 2 + (cy - 0.5) * film.videoHeight * k - h / 2;
    /* the same drawing as the logo, laid out at the size it has in the film so it is sharp from the first moment */
    mark.setAttribute("class", "wm in-mark");
    mark.removeAttribute("role");
    mark.setAttribute("aria-hidden", "true");
    mark.style.color = getComputedStyle(brand).color;
    mark.style.width = w + "px";
    mark.style.height = h + "px";
    mark.style.left = x + "px";
    mark.style.top = y + "px";
    document.body.appendChild(mark);
    /* the bar itself is ink on ink here, so it is simply there when the light arrives */
    nav.classList.add("over-intro");
    brand.style.opacity = "0";
    tidy = () => {
      mark.remove();
      brand.style.opacity = "";
      nav.classList.remove("over-intro");
      tidy = null;
    };
    const bar = { duration: 420, delay: 260, easing: "linear", fill: "backwards" };
    nav.animate([{ opacity: 0 }, { opacity: 1 }], bar);
    $(".nav-r", nav).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 620, delay: 980, easing: OUT, fill: "backwards" });
    go(film, [{ opacity: 1 }, { opacity: 0 }], 200, 40, "linear");
    go(mark, [{ opacity: 0 }, { opacity: 1 }], 110, 0, "linear");
    go(
      mark,
      [
        { transform: "none" },
        { transform: "translate(" + (s.left - x).toFixed(2) + "px," + (s.top - y).toFixed(2) + "px) scale(" + (s.width / w).toFixed(5) + ")" },
      ],
      1050,
      180,
      GLIDE,
    ).finished.then(() => {
      if (done) return;
      brand.style.opacity = "";
      mark.remove();
    }, () => {});
    /* the unit wakes: a shape in the dark, its ring, then the light that the page comes in with */
    const [dark, ring] = wake,
      ready = wake.every((im) => im.complete && im.naturalWidth);
    fly.style.opacity = "1";
    if (ready) {
      fly.prepend(dark, ring);
      go(dark, [{ opacity: 0 }, { opacity: 1 }], 520, 260, SOFT);
      go(ring, [{ opacity: 0 }, { opacity: 1 }], 380, 640, SOFT);
    }
    go(litImg, [{ opacity: 0 }, { opacity: 1 }], ready ? 620 : 700, ready ? 900 : 300, SOFT).finished.then(() => {
      dark.remove();
      ring.remove();
    }, () => {});
    go(fly, [{ scale: "1.07" }, { scale: "1" }], 900, 0, OUT);
    timer = setTimeout(leave, 900);
  }
  /* follows the film to its end. If the picture stops moving for a second (a busy or struggling computer), the intro
     moves on instead of waiting. Only time spent on screen counts, so a hidden tab picks up where it left off. */
  let seenAt = -1,
    still = 0,
    lastTick = 0;
  function roll(now) {
    if (leaving || done || timer) return;
    if (film.ended || film.currentTime >= film.duration - 0.02) return home();
    if (film.currentTime !== seenAt) still = 0;
    else if (lastTick) still += Math.min(now - lastTick, 100);
    seenAt = film.currentTime;
    lastTick = now;
    if (still > 1000) return skip();
    requestAnimationFrame(roll);
  }
  /* video compression shifts the background by a shade, so the backdrop takes its colour from the film itself */
  function matchBlack() {
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 1;
      const x = c.getContext("2d");
      x.drawImage(film, 60, 60, 8, 8, 0, 0, 1, 1);
      const p = x.getImageData(0, 0, 1, 1).data;
      if (p[3] === 255 && p[0] + p[1] + p[2] < 90) bg.style.background = "rgb(" + p[0] + "," + p[1] + "," + p[2] + ")";
    } catch (e) {
      /* keep the page colour */
    }
  }
  function play() {
    if (leaving || done || timer) return;
    matchBlack();
    loadWake();
    film.style.opacity = "1";
    requestAnimationFrame(roll);
  }
  /* no video (blocked, slow or unsupported): the unit simply fades up, is introduced and moves on */
  function plain() {
    if (leaving || done || timer) return;
    go(fly, [{ opacity: 0 }, { opacity: 1 }], 600);
    say.classList.add("on");
    timer = setTimeout(leave, 1300);
  }
  function leave() {
    if (leaving || done) return;
    leaving = true;
    clearTimeout(timer);
    clearTimeout(guard);
    guard = setTimeout(finish, 3500);
    fly.style.opacity = "1";
    say.classList.remove("on");
    film.pause();
    go(film, [{ opacity: 0 }], 1);
    /* land exactly on the unit in the hero, then swap for it; it is laid out at its final size so it arrives sharp */
    /* the hero shows a tilted close-up of the lid: land on its untilted box, then tilt as it settles */
    const hu = $("#heroUnit"),
      endT = getComputedStyle(hu).transform;
    hu.style.transform = "none";
    const st = hu.getBoundingClientRect(),
      r = fly.getBoundingClientRect(),
      seen = st.width && st.top < innerHeight * 0.96;
    hu.style.transform = "";
    if (seen) {
      intro.appendChild(fly);
      fly.classList.add("landing");
      fly.style.left = st.left + "px";
      fly.style.top = st.top + "px";
      fly.style.width = st.width + "px";
    }
    /* the lights come up: a soft disc of the page's own paper grows from behind the unit until the dark is gone, and
       only then does the page show through, paper on paper. Only sizes and opacity change, so it stays smooth. */
    const from = [r.left + r.width / 2, r.top + r.height / 2],
      to = seen ? [st.left + st.width / 2, st.top + st.height / 2] : from,
      disc = (p, k) => "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px) translate(-50%,-50%) scale(" + k + ")";
    go(glow, [{ transform: disc(from, 0.3) }, { transform: disc(to, 9.5) }], 900, 90, "cubic-bezier(.55,0,.4,1)");
    go(glow, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], 1250, 90, "linear");
    go(bg, [{ opacity: 1 }, { opacity: 0 }], 40, 810);
    /* the film's black frame closes in to the hero's tile, so the unit is cropped exactly where the page will crop it */
    if (seen) {
      const top = $("#top"),
        hr = top.getBoundingClientRect(),
        rad = parseFloat(getComputedStyle(top).borderTopLeftRadius) || 0;
      go(
        intro,
        [
          { clipPath: "inset(0px 0px 0px 0px round 0px)" },
          {
            clipPath:
              "inset(" +
              Math.max(0, hr.top).toFixed(1) +
              "px " +
              (innerWidth - hr.right).toFixed(1) +
              "px " +
              Math.max(0, innerHeight - hr.bottom).toFixed(1) +
              "px " +
              hr.left.toFixed(1) +
              "px round " +
              rad +
              "px)",
          },
        ],
        1080,
        220,
        GLIDE,
      );
    }
    go(skipB, [{ opacity: 0 }], 250);
    const move = go(
      fly,
      seen
        ? [
            {
              transform:
                "translate(" +
                (r.left - st.left).toFixed(2) +
                "px," +
                (r.top - st.top).toFixed(2) +
                "px) scale(" +
                (r.width / st.width).toFixed(5) +
                ")",
            },
            { transform: endT && endT !== "none" ? endT : "none" },
          ]
        : [{ transform: "none" }, { transform: "translateY(-24px) scale(.94)" }],
      1300,
      0,
      GLIDE,
    );
    /* the page settles in as the light reaches it, the headline while the unit is still gliding home: no empty beat */
    settleRest(640);
    revealHero(seen ? 720 : 420);
    if (seen) {
      /* the hero is painted underneath for two frames before the still goes, so nothing can flash */
      hu.style.opacity = ".001";
      const ready = Promise.race([
        Promise.all($$("img", hu).map((im) => im.decode().catch(() => {}))),
        new Promise((r) => setTimeout(r, 2000)),
      ]);
      Promise.all([move.finished, ready]).then(() => {
        hu.style.opacity = "";
        requestAnimationFrame(() => requestAnimationFrame(finish));
      }, finish);
    } else go(fly, [{ opacity: 1 }, { opacity: 0 }], 520, 350).finished.then(finish, finish);
  }
  /* skipping never cuts: the film fades to the unit, which then glides in as usual */
  const skip = () => {
    if (leaving || done || timer) return;
    go(film, [{ opacity: 0 }], 220);
    say.classList.remove("on");
    go(fly, [{ opacity: 0 }, { opacity: 1 }], 220);
    timer = setTimeout(leave, 200);
  };
  $("#introSkip").addEventListener("click", skip);
  intro.addEventListener("click", skip);
  /* scrolling skips the intro but must not move the page underneath while the unit is landing */
  const onScrollTry = (e) => {
      if (e.cancelable) e.preventDefault();
      skip();
    },
    TRY = ["wheel", "touchmove"];
  TRY.forEach((n) => addEventListener(n, onScrollTry, { passive: false }));
  INTRO.then(() => TRY.forEach((n) => removeEventListener(n, onScrollTry)));
  addEventListener("resize", onResize);
  const onKey = (e) => {
    if (done) {
      removeEventListener("keydown", onKey);
      return;
    }
    if ([" ", "PageDown", "PageUp", "End", "Home", "ArrowDown", "ArrowUp"].includes(e.key)) e.preventDefault();
    skip();
  };
  addEventListener("keydown", onKey);
  /* if the film can't play through within 2.6 s, the intro uses the still instead, so the headline is never held up */
  const gaveUp = new Promise((r) => setTimeout(() => r(false), 2600));
  const NET = NAVI.connection || {},
    slow = SAVE || /2g|3g/.test(NET.effectiveType || "");
  if (slow) {
    Promise.race([litImg.decode(), new Promise((_, no) => setTimeout(no, 4000))]).then(plain, () => {
      if (!leaving && !timer) finish();
    });
    return;
  }
  /* js/film.js has already chosen the film and started the download; without one (no H.264) the still does the job */
  if (!film.hasAttribute("data-early")) {
    plain();
    return;
  }
  const loaded = new Promise((r) => {
    if (film.readyState >= 4) return r(true);
    film.addEventListener("canplaythrough", () => r(true), { once: true });
    film.addEventListener("error", () => r(false), { once: true });
    /* iPhones only fetch the start of a video until it is told to play */
    film.addEventListener(
      "suspend",
      () => {
        if (film.readyState < 4 && !done && !leaving && !timer)
          film.play().then(
            () => r(true),
            () => r(false),
          );
      },
      { once: true },
    );
    /* the early download may already have stopped at that point before this listener existed */
    if (film.readyState > 0 && film.networkState === HTMLMediaElement.NETWORK_IDLE)
      film.play().then(
        () => r(true),
        () => r(false),
      );
  });
  Promise.all([Promise.race([loaded, gaveUp]), litImg.decode().catch(() => {})]).then(([ok]) => {
    if (done || leaving || timer) return;
    if (!ok) {
      plain();
      return;
    }
    film.play().then(play, plain);
  });
})();

/* ---------- Scrolling: native everywhere (lenis stays null; the hooks below are kept harmless) ---------- */
let lenis = null;
function lenisRaf(t) {
  if (lenis) lenis.raf(t);
}
TIER_CBS.push(() => {
  if (!Q.smooth && lenis) {
    delLoop(lenisRaf);
    lenis.destroy();
    lenis = null;
  }
});
const spotOf = (el) => Math.max(0, topOf(el) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
function headOf(el) {
  const h = $("h1,h2", el) || el;
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
}
function goTo(el) {
  headOf(el);
  toY(spotOf(el));
}
/* Going far: a panel fills the screen, the page is placed behind it, and the panel clears. The menu is already such a
   panel; from anywhere else one rises from the bottom. Nobody watches the sections in between rush past. */
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(r));
let leaping = false;
async function land(el) {
  const place = () => {
    LANDED = true;
    try {
      scrollTo(0, spotOf(el));
      onScroll();
    } finally {
      LANDED = false;
    }
  };
  place();
  await frame();
  /* give the pictures that will be on screen a moment to arrive */
  const near = $$("img", el).filter((im) => !im.complete && im.getBoundingClientRect().top < viewH);
  if (near.length) await Promise.race([Promise.all(near.map((im) => im.decode().catch(() => {}))), pause(500)]);
  await frame();
  place(); /* anything built on arrival may have moved it */
  await frame();
}
async function leap(el) {
  if (leaping) return;
  const menu = document.body.classList.contains("menu-open");
  if (REDUCED || !el.animate || (!menu && Math.abs(spotOf(el) - scrollY) < viewH * 1.2)) {
    if (menu) setMenu(false);
    return goTo(el);
  }
  leaping = true;
  const EASE = "cubic-bezier(0.7, 0, 0.15, 1)";
  let panel = null;
  try {
    if (menu) {
      document.body.classList.add("leaping"); /* the menu's words clear, its panel stays */
      /* a quick tap can come while the panel is still on its way down: it covers everything before the page moves */
      const down = drawer.getAnimations ? drawer.getAnimations().map((a) => a.finished.catch(() => {})) : [pause(620)];
      await Promise.all([pause(200), Promise.race([Promise.all(down), pause(900)])]);
    } else {
      panel = document.createElement("div");
      panel.className = "panel";
      document.body.append(panel);
      await panel.animate([{ transform: "translate3d(0,100%,0)" }, { transform: "none" }], { duration: 460, easing: EASE, fill: "both" }).finished;
    }
    await land(el);
    leaping = false; /* the page is in place: from here a tap counts, even while the panel lifts */
    if (menu) {
      setMenu(false);
      document.body.classList.add("leaping"); /* its words stay away while it lifts */
    }
    headOf(el);
    if (panel) await panel.animate([{ transform: "none" }, { transform: "translate3d(0,-100%,0)" }], { duration: 620, easing: EASE, fill: "both" }).finished;
    else await pause(700);
  } catch (e) {
    leaping = false;
    if (menu) setMenu(false);
    goTo(el);
  } finally {
    if (panel) panel.remove();
    if (!leaping) document.body.classList.remove("leaping");
  }
}
/* where something sits in the page, ignoring any transform it has at the moment */
function topOf(el) {
  let y = 0;
  for (let e = el; e; e = e.offsetParent) y += e.offsetTop;
  return y;
}
function toY(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.3 });
  else scrollTo({ top: y, behavior: REDUCED ? "auto" : "smooth" });
}

/* ---------- Layered drawer menu ---------- */
const menuBtn = $("#menuBtn"),
  drawer = $("#drawer");
let menuT = 0;
/* the page behind the menu stays put under a finger, unless the menu itself needs to scroll */
function holdPage() {
  const list = drawer.firstElementChild;
  drawer.style.touchAction = list.style.touchAction = list.scrollHeight > list.clientHeight ? "" : "none";
}
addEventListener("resize", () => {
  if (!drawer.hidden) holdPage();
});
function setMenu(open) {
  if (open && leaping) return;
  clearTimeout(menuT);
  document.body.classList.remove("leaping");
  if (open && drawer.hidden) {
    drawer.hidden = false;
    holdPage();
    void drawer.offsetWidth;
  }
  if (!open)
    menuT = setTimeout(() => {
      if (!document.body.classList.contains("menu-open")) drawer.hidden = true;
    }, 800);
  document.body.classList.toggle("menu-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.textContent = open ? "Close" : "Menu";
  drawer.setAttribute("aria-hidden", String(!open));
  if (lenis) open ? lenis.stop() : lenis.start();
  drawer.inert = !open;
  $("#main").inert = open;
  $(".foot").inert = open;
  $("#skipLink").inert = open;
  if (MBAR) MBAR.el.inert = open || !MBAR.on;
  if (open)
    menuT = setTimeout(() => {
      const a = $("a", drawer);
      if (a) a.focus({ preventScroll: true });
    }, 400);
}
menuBtn.addEventListener("click", () => {
  if (!leaping) setMenu(!document.body.classList.contains("menu-open"));
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !leaping && document.body.classList.contains("menu-open")) {
    setMenu(false);
    menuBtn.focus();
  }
});
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener("click", (e) => {
    const h = a.getAttribute("href");
    if (!h || h.length < 2 || !/^#[a-z][\w-]*$/i.test(h)) return;
    e.preventDefault();
    if (a.dataset.mode) presetMode(a.dataset.mode);
    const el = $(h);
    if (el) leap(el);
    else setMenu(false);
  }),
);

/* ---------- Scenes on phones: how far through its stretch a held scene is, 0 to 1 ----------
   pin holds the pieces; last is the lowest of them. Sizes are read once per layout, so a scroll only reads one box. */
function heldScene(pin, last) {
  let end = 0,
    run = 1;
  return {
    measure() {
      const s = getComputedStyle(last);
      end = (parseFloat(s.top) || 0) + last.offsetHeight + (parseFloat(getComputedStyle(pin).paddingBottom) || 0);
      run = Math.max(1, parseFloat(getComputedStyle(pin, "::after").height) || 1);
    },
    at: () => 1 - (pin.getBoundingClientRect().bottom - end) / run,
    /* the page position where the scene is x of the way through */
    y: (x) => topOf(pin) + pin.offsetHeight - end - run * (1 - x),
  };
}
const HELD = {
  on: false,
  unit: heldScene($(".unit .pin"), $("#parts")),
  calls: heldScene($(".problem .pin"), $(".problem .sheet")),
  measure() {
    this.on = POCKET.matches && !REDUCED && CSS.supports("height", "1svh");
    if (!this.on) return;
    this.unit.measure();
    this.calls.measure();
  },
};

/* ---------- The phone test: ten calls ring one after another as you scroll ---------- */
const callCount = $("#callCount"),
  odo = $("#odo"),
  calls = $$("#calls li"),
  phoneShot = $("#phoneShot"),
  callsKey = $("#callsKey"),
  probSec = $("#problem"),
  tallyNote = $(".tally .of span");
const ANSWERED = new Set([1, 6]),
  SEG = 0.085,
  START = 0.06;
let lastLog = "";
/* the lit row slides down the log, and the count rolls: both on springs */
const callBar = $("#callBar"),
  barAt = glide(20, (y) => (callBar.style.transform = "translate3d(0," + (y * 100).toFixed(2) + "%,0)")),
  odoAt = glide(11, (n) => (odo.style.transform = "translate3d(0," + (-n).toFixed(3) + "em,0)"));
function layBar() {
  callBar.style.top = calls[0].offsetTop + "px";
  callBar.style.height = calls[0].offsetHeight + "px";
}
/* the chip above the phone: who it's calling, for how long, and how it ended */
const phChip = $("#phChip");
let phTimer = 0;
function phoneChip(ringing, done) {
  if (!phChip) return;
  clearInterval(phTimer);
  const label = phChip.children[1],
    time = phChip.children[2],
    n = (x) => String(x).padStart(2, "0");
  if (ringing >= 0) {
    phChip.className = "ph-chip ring";
    label.textContent = "Calling clinic " + n(ringing + 1);
    let s = 0;
    time.textContent = "0:00";
    phTimer = setInterval(() => {
      s++;
      time.textContent = "0:" + n(s);
      if (s === 4) clearInterval(phTimer); /* nothing here moves for more than five seconds */
    }, 1000);
    return;
  }
  if (done >= 10) {
    phChip.className = "ph-chip miss";
    label.textContent = "8 of 10 didn't pick up";
    time.textContent = "";
    return;
  }
  if (done > 0) {
    const ok = ANSWERED.has(done - 1);
    phChip.className = "ph-chip " + (ok ? "ok" : "miss");
    label.textContent = "Clinic " + n(done) + (ok ? " answered" : " · no answer");
    time.textContent = "";
    return;
  }
  phChip.className = "ph-chip";
  label.textContent = "Ready to dial";
  time.textContent = "";
}
function renderProblem(r, vh, held) {
  const wide = PIN.matches;
  const p = HELD.on
    ? clamp(held * 1.06, 0, 1)
    : wide
    ? clamp((vh * 0.35 - r.top) / (r.height - vh * (0.75 + REST)), 0, 1)
    : clamp((vh * 0.75 - r.top) / (r.height * 0.8), 0, 1);
  const k = (p - START) / SEG,
    done = clamp(Math.floor(k + 0.3), 0, 10),
    cur = Math.floor(k);
  const ringing = cur >= 0 && cur < 10 && k - cur < 0.7 ? cur : -1;
  const key = done + "," + ringing + "," + (p > 0.97);
  if (key === lastLog) return;
  lastLog = key;
  phoneShot.className = "phone-shot " + (done >= 10 ? "missed" : done > 0 || ringing >= 0 ? "ring" : "idle");
  phoneShot.classList.toggle("calling", ringing >= 0);
  phoneShot.classList.toggle("ok", ringing < 0 && done > 0 && done < 10 && ANSWERED.has(done - 1));
  phoneChip(ringing, done);
  let missed = 0;
  calls.forEach((c, i) => {
    const st = c.lastChild;
    if (i === ringing) {
      c.className = "ring";
      st.textContent = "Ringing";
    } else if (i < done && i !== ringing) {
      const ok = ANSWERED.has(i);
      c.className = ok ? "ok" : "miss";
      st.textContent = ok ? "Answered" : "No answer";
      if (!ok) missed++;
    } else {
      c.className = "";
      st.textContent = "Waiting";
    }
  });
  odoAt.to(missed);
  if (ringing >= 0) barAt.to(ringing);
  callBar.classList.toggle("on", ringing >= 0);
  /* the count reads as a running tally until the tenth call, so a paused page never disagrees with the headline */
  if (tallyNote) tallyNote.textContent = done >= 10 ? "didn't pick up" : "missed so far";
  const placed = Math.min(10, Math.max(done, ringing + 1));
  callCount.textContent = "Calls placed " + String(placed).padStart(2, "0") + " of 10";
  callsKey.textContent =
    ringing >= 0
      ? "Dialling clinic " + String(ringing + 1).padStart(2, "0")
      : placed >= 10
        ? "Two answered, eight rang out or went to voicemail"
        : placed
          ? "Next call"
          : "Dialling clinic 01";
}

/* ---------- The call monitor: three screens go live in turn as you scroll ---------- */
const callSec = $("#call"),
  mpanes = $$(".mpane"),
  monTrace = $("#monTrace"),
  monState = $("#monState");
let STAGE = [0, 0, 0],
  MONP = 0,
  lastMon = "";
function computeStages(vh) {
  if (PIN.matches) {
    const r = callSec.getBoundingClientRect(),
      P = clamp((-r.top / (r.height - vh * (1 + REST))) * 1.02, 0, 1);
    STAGE = [0, 1, 2].map((i) => clamp(P * 3.15 - i * 1.05, 0, 1));
    MONP = P;
    return;
  }
  const R = mpanes.map((p) => p.getBoundingClientRect());
  /* panes that share a row take turns from left to right */
  STAGE = R.map((r) => {
    const row = R.filter((o) => Math.abs(o.top - r.top) < 4);
    return clamp(((vh * 0.85 - r.top) / (r.height * 0.9)) * row.length - row.indexOf(r), 0, 1);
  });
  MONP = (STAGE[0] + STAGE[1] + STAGE[2]) / 3;
}
function renderMonitor() {
  const key = STAGE.map((v) => (v >= 1 ? 2 : v > 0 ? 1 : 0)).join("") + ((MONP * 200) | 0);
  if (key === lastMon) return;
  lastMon = key;
  mpanes.forEach((p, i) => {
    const v = STAGE[i],
      st = v >= 1 ? "done" : v > 0 ? "live" : "";
    if (p.dataset.st !== st) {
      p.dataset.st = st;
      p.classList.toggle("live", st === "live");
      p.classList.toggle("done", st === "done");
      $(".chip", p).textContent = st === "done" ? "Done" : st === "live" ? "Live" : "Standby";
    }
  });
  monTrace.style.clipPath = "inset(0 " + ((1 - MONP) * 100).toFixed(2) + "% 0 0)";
  const li = STAGE.findIndex((v) => v > 0 && v < 1);
  monState.parentElement.classList.toggle("live", li >= 0);
  monState.textContent =
    li >= 0 ? ["Answering", "Booking", "Writing the note"][li] : STAGE[2] >= 1 ? "Call complete" : "Standby";
}

/* ---------- The unit: a studio render of every part, stacked so scrolling lifts the box apart ----------
   Each file in img/unit/ is one part on a transparent background, all framed the same way (268 x 226 units).
   Drawn back to front; up and across are how far a part travels when the unit is fully open. */
const UNIT = (function () {
  const scene = $("#scene");
  if (!scene) return null;
  const VW = 268,
    VH = 226,
    PARTS = [
      { id: "base", part: "base", up: 0, across: 0 },
      { id: "ssd", part: "ssd", up: 36, across: 38, tag: ["E", 76, 48] },
      { id: "ata", part: "ata", up: 52, across: -10, tag: ["F", 10, 51] },
      { id: "cpu", part: "cpu", up: 100, across: 0, tag: ["D", 88, 47] },
      { id: "cool", part: "cool", up: 140, across: 12, tag: ["C", 86, 38] },
      { id: "ring", part: "ring", up: 176, across: -52, tag: ["B", 35, 51] },
      { id: "front", part: "base", up: 0, across: 0, tag: ["G", 93, 85] },
      { id: "lid", part: "lid", up: 228, across: 0, tag: ["A", 77, 17] },
      { id: "screws", part: "lid", up: 242, across: 0 },
    ];
  /* the lid leaves first and every other part follows a beat later */
  const LAG = { ring: 0.1, cool: 0.19, cpu: 0.28, ssd: 0.36, ata: 0.45 };
  let ly = [];
  /* on phones: the box is open OPEN of the way through the scene, then its parts are named one at a time */
  const OPEN = 0.3;
  const opened = glide(13, lay);
  function lay(sep) {
    scene.style.setProperty("--tag", clamp((sep - 0.55) / 0.3, 0, 1).toFixed(2));
    scene.classList.toggle("lettered", sep > 0.7); /* the letters are up: they can be pointed at */
    ly.forEach((el, i) => {
      const p = PARTS[i],
        u = clamp((sep - (LAG[p.part] || 0)) / 0.55, 0, 1),
        k = 1 - Math.pow(1 - u, 3);
      el.style.transform =
        "translate3d(" +
        (((p.across * k) / VW) * 100).toFixed(3) +
        "%," +
        (((-p.up * k) / VH) * 100).toFixed(3) +
        "%,0)";
    });
  }
  const api = {
    mob: false,
    step(x) {
      const n = notes.length,
        i = x < OPEN + 0.04 ? 0 : clamp(1 + Math.floor(((x - OPEN - 0.04) / (0.94 - OPEN)) * (n - 1)), 1, n - 1),
        k = clamp(x / OPEN, 0, 1);
      api.set(k * k * (3 - 2 * k));
      if (i !== at) {
        at = i;
        notes.forEach((li, k) => li.classList.toggle("at", k === i));
        list.style.setProperty("--at", i);
      }
      const part = x > OPEN * 0.8 && x < 1 ? notes[i].dataset.l : "";
      if (part !== named) focus((named = part));
    },
    unstep() {
      if (at < 0) return;
      at = -1;
      named = "";
      notes.forEach((li) => li.classList.remove("at"));
      focus("");
    },
    set: opened.to,
  };
  /* one part at a time, from either side: its letter on the box, or its note in the list. Everything else steps back. */
  const list = $("#parts"), notes = $$("#parts li");
  let letting = 0,
    at = -1,
    named = "";
  function focus(part) {
    clearTimeout(letting);
    scene.classList.toggle("focus", !!part);
    list.classList.toggle("focus", !!part);
    ly.forEach((el, i) => el.classList.toggle("hl", PARTS[i].part === part));
    notes.forEach((li) => li.classList.toggle("hl", li.dataset.l === part));
  }
  function answers(el, part) {
    el.addEventListener("click", () => {
      const i = notes.findIndex((li) => li.dataset.l === part);
      if (HELD.on && i >= 0) toY(HELD.unit.y(i ? OPEN + 0.04 + ((i - 0.5) / (notes.length - 1)) * (0.94 - OPEN) : OPEN));
    });
    el.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch" && !HELD.on) focus(part); });
    /* a moment's grace, so moving from one letter to the next doesn't flash everything back in between */
    el.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch" && !HELD.on) { clearTimeout(letting); letting = setTimeout(focus, 90, ""); } });
    /* on a touch screen: tap to pick a part, tap it again (or anywhere else) to let go */
    el.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "touch" || HELD.on) return;
      e.stopPropagation();
      focus(el.classList.contains("hl") || el.parentElement.classList.contains("hl") ? "" : part);
    });
  }
  addEventListener("pointerup", (e) => { if (e.pointerType === "touch" && !HELD.on && scene.classList.contains("focus")) focus(""); });
  function build() {
    scene.innerHTML = PARTS.map(
      (p) =>
        '<div class="ly"><img src="img/unit/' +
        p.id +
        '-s.webp" srcset="img/unit/' +
        p.id +
        "-s.webp 900w, img/unit/" +
        p.id +
        '.webp 1800w" sizes="(max-width:640px) 60vw, (max-width:980px) 72vw, min(48vw,60vh)" alt="" width="1800" height="1518" decoding="async" draggable="false">' +
        (p.tag ? "<i>" + p.tag[0] + "</i>" : "") +
        "</div>",
    ).join("");
    ly = $$(".ly", scene);
    /* the letter tags are placed through the CSSOM (the Content Security Policy allows no inline style attributes) */
    ly.forEach((el, i) => {
      const t = PARTS[i].tag,
        tag = $("i", el);
      if (t && tag) {
        tag.style.left = t[1] + "%";
        tag.style.top = t[2] + "%";
        answers(tag, PARTS[i].part);
      }
    });
    /* every part appears together, never a half-loaded unit */
    const shown = () => {
      ly.forEach((el) => {
        el.style.opacity = "";
      });
    };
    ly.forEach((el) => {
      el.style.opacity = "0";
    });
    Promise.race([
      Promise.all($$("img", scene).map((im) => im.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 6000)),
    ]).then(shown);
    notes.forEach((li) => answers(li, li.dataset.l));
    opened.draw();
    if (named) focus(named); /* the reader landed mid-scene, before the layers existed */
  }
  lazy(scene, build, "1000px 0px");
  return api;
})();
const partsLi = $$("#parts li");

/* ---------- What Eva handles: the list picks which mini-screen is shown ---------- */
const FEAT = (function () {
  const sec = $("#features"),
    shot = $("#featShot"),
    caps = $$(".capr"),
    screens = $$(".fs", shot),
    n = caps.length;
  let cur = -1;
  /* the screens sit side by side on one strip, and the strip slides to the one being read about */
  const strip = glide(10, (x) =>
    screens.forEach((m, k) => (m.style.transform = "translate3d(" + ((k - x) * 100).toFixed(3) + "%,0,0)")),
  );
  strip.draw();
  function pick(i) {
    if (i === cur) return;
    cur = i;
    caps.forEach((o, k) => o.classList.toggle("act", k === i));
    strip.to(i);
  }
  const side = () => shot.offsetLeft > caps[0].offsetWidth / 2; /* the screen sits beside the list, not above it */
  const range = (vh) => sec.offsetHeight - vh * 1.04;
  caps.forEach((c, i) =>
    $("button", c).addEventListener("click", () => {
      const vh = viewH;
      if (PIN.matches) toY(topOf(sec) + ((i + 0.45) / n) * range(vh));
      else toY(topOf(c) - (side() ? vh * 0.3 : shot.offsetHeight + 102));
    }),
  );
  const syncAria = () =>
    caps.forEach((c, i) => {
      const b = $("button", c);
      if (PIN.matches) b.setAttribute("aria-expanded", String(i === cur));
      else b.removeAttribute("aria-expanded"); /* every item is open here, and the button only scrolls to it */
    });
  pick(0);
  syncAria();
  let pinned = PIN.matches;
  return {
    render(vh) {
      if (PIN.matches !== pinned) {
        pinned = PIN.matches;
        syncAria();
      }
      const r = sec.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      const was = cur;
      if (PIN.matches) {
        const x = clamp(-r.top / range(vh), 0, 0.9999) * n,
          i = Math.floor(x);
        pick(i);
        caps.forEach((c, k) => c.style.setProperty("--g", k === i ? (x - i).toFixed(3) : "0"));
      } else {
        const b = shot.getBoundingClientRect().bottom,
          line = side() ? vh * 0.5 : b + (vh - b) * 0.34;
        let i = 0;
        caps.forEach((c, k) => {
          if (c.getBoundingClientRect().top < line) i = k;
        });
        pick(i);
      }
      if (cur !== was) syncAria();
    },
  };
})();

/* ---------- The founders: a field of board-formed concrete monoliths, seen front-on with depth stepping back. Their
   heights trace the envelope of a spoken phrase, so the skyline is a voice. As the section scrolls into view the
   pillars rise out of the ground, rippling out from the one that answers (the tallest in the front row); then teal
   light races out from that pillar across the field; and as the section leaves, they wash to paper and sink, so the
   dark tile hands over to the light sign-up tile below. Drawn on a canvas wide enough for any window, with every
   height and colour blended and eased toward the scroll. Reduced motion: the finished skyline, still. ---------- */
const TEAMART = (function () {
  const host = $("#teamArt");
  if (!host) return null;
  const COLS = 28, ROWS = 7, S = 40, A = 0.8, DX = 0.55, DY = 0.32, BOARD = 8;
  /* a pillar as concrete, touched by the teal light, and washed to paper: top, front, its board marks, side, its marks */
  const LOOK = {
    stone: ["#3A4247", "#22282C", "#2C3338", "#15191C", "#1D2226"],
    first: ["#19B9CE", "#22282C", "#2C3338", "#15191C", "#1D2226"], /* the one that answers: lit from the start */
    teal: ["#19B9CE", "#1B2D31", "#233A3F", "#111E21", "#17282B"],
    paper: ["#F2F4F4", "#DCE1E2", "#CDD3D5", "#B8C0C3", "#AEB6B9"],
  };
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  /* a small fixed hash, so the field looks the same on every visit */
  const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  /* a phrase: bursts of speech with short pauses, loudest in the middle, going on quietly past both ends */
  const env = (i, j) => {
    const t = i / (COLS - 1);
    const words = Math.pow(Math.abs(Math.sin(t * Math.PI * 3.6 + 0.35 + j * 0.22)), 0.85);
    return (0.22 + 0.78 * Math.max(0, t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0)) * words;
  };
  const make = (i, j) => ({ i, j, H: S * (0.3 + 9.5 * env(i, j) * (1 - j / (ROWS + 0.5)) * (0.78 + 0.22 * hash(i, j))) });
  let lit = make(0, 0), tall = 0;
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const c = make(i, j);
      if (j === 0 && c.H > lit.H) lit = c;
      tall = Math.max(tall, c.H + j * S * DY);
    }
  let ctx, canvas, cols = [], looks = null, ready = false, W = 0, H = 0, q = 1, aw = 0, bw = 0, bh = 0;
  let inE = 0, outE = 0, inV = 0, outV = 0, inT = 0, outT = 0, running = false, last = 0;
  /* one full-height pillar in one look, drawn once: from then on a pillar is this picture, lifted out of the ground */
  function pillar([top, front, frontLine, side, sideLine], tallest) {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = aw + bw;
    c.height = Math.ceil(tallest) + bh;
    g.fillStyle = side;
    g.beginPath();
    g.moveTo(aw, bh); g.lineTo(aw + bw, 0); g.lineTo(aw + bw, c.height); g.lineTo(aw, c.height);
    g.fill();
    g.fillStyle = front;
    g.fillRect(0, bh, aw, c.height);
    /* the marks shuttering boards leave in poured concrete: level on the front, receding on the side */
    const step = Math.max(4, Math.round(BOARD * q)), line = Math.max(1, Math.round(0.8 * q));
    g.fillStyle = frontLine;
    g.strokeStyle = sideLine;
    g.lineWidth = line;
    g.beginPath();
    for (let y = bh + step; y < c.height + bh; y += step) {
      g.fillRect(0, y, aw, line);
      g.moveTo(aw, y + line / 2); g.lineTo(aw + bw, y + line / 2 - bh);
    }
    g.stroke();
    g.fillStyle = top;
    g.beginPath();
    g.moveTo(0, bh); g.lineTo(aw, bh); g.lineTo(aw + bw, 0); g.lineTo(bw, 0);
    g.fill();
    return c;
  }
  /* the scale comes from the height alone; the field then gets as many columns as the width needs, both ways */
  function layout() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    W = w; H = h;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const cw = canvas.width;
    q = canvas.height / (tall + S * 1.6);
    aw = Math.round(A * S * q); bw = Math.round(A * S * DX * q); bh = Math.round(A * S * DY * q);
    const ox = cw / 2 - ((COLS * S + ROWS * S * DX) / 2) * q;
    cols = [];
    for (let j = ROWS - 1; j >= 0; j--) {
      const first = Math.floor((-ox / q - (j + 1) * S * DX) / S) - 1, end = Math.ceil(((cw - ox) / q - j * S * DX) / S) + 1;
      for (let i = first; i <= end; i++) {
        const c = make(i, j);
        c.x = Math.round(ox + (i * S + j * S * DX) * q);
        c.y = canvas.height - Math.round(j * S * DY * q);
        c.h = c.H * q;
        if (c.x < cw && c.x + aw + bw > 0) cols.push(c);
      }
    }
    /* distance from the answering pillar, 0 to 1: the order things happen in */
    let far = 1;
    cols.forEach((c) => { c.d = Math.hypot(c.i - lit.i, c.j * 1.6); far = Math.max(far, c.d); });
    cols.forEach((c) => { c.d /= far; c.lit = c.j === 0 && c.i === lit.i; });
    const tallest = Math.max(...cols.map((c) => c.h));
    looks = {};
    for (const k in LOOK) looks[k] = pillar(LOOK[k], tallest);
  }
  function draw() {
    if (!looks) return;
    const rise = inE / 0.8, spread = (inE - 0.55) / 0.43, sink = smooth((outE - 0.12) / 0.88);
    const down = sink * canvas.height * 0.3, w = aw + bw;
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const c of cols) {
      const t = clamp(rise * 1.7 - c.d * 0.7, 0, 1);
      if (t <= 0) continue;
      const h = c.h * (0.45 * smooth(t) + 0.55 * (1 - Math.pow(1 - t, 3))) * (1 - 0.97 * sink), y = c.y + down - h - bh;
      if (y > canvas.height || h < 0.5) continue;
      const teal = smooth((spread * 1.35 - c.d) / 0.35), white = smooth((outE * 1.45 - c.d * 0.85 - (c.j / ROWS) * 0.15) / 0.45);
      const put = (look, alpha) => { ctx.globalAlpha = alpha; ctx.drawImage(look, 0, 0, w, h + bh, c.x, y, w, h + bh); };
      if (white < 1) {
        if (teal < 1) put(c.lit ? looks.first : looks.stone, Math.min(1, t * 6));
        if (teal > 0) put(looks.teal, teal);
      }
      if (white > 0) put(looks.paper, white);
    }
  }
  /* a spring with no bounce: it picks up speed and slows down gently, so the notches of a mouse wheel never show */
  const STIFF = 8.5;
  function tick(now) {
    let left = Math.min(last ? now - last : 16.7, 100) / 1000;
    last = now;
    while (left > 0) {
      const dt = Math.min(left, 0.008);
      left -= dt;
      inV += (STIFF * STIFF * (inT - inE) - 2 * STIFF * inV) * dt;
      outV += (STIFF * STIFF * (outT - outE) - 2 * STIFF * outV) * dt;
      inE += inV * dt;
      outE += outV * dt;
    }
    if (Math.abs(inT - inE) + Math.abs(outT - outE) < 0.0006 && Math.abs(inV) + Math.abs(outV) < 0.004) { inE = inT; outE = outT; inV = outV = 0; running = false; }
    draw();
    if (running) requestAnimationFrame(tick);
  }
  /* r: the field's box (read by onScroll before anything writes). Two stretches of scroll: coming in (its top enters the
     window, until its bottom reaches the window's bottom) the pillars rise and the light spreads, peaking exactly as the
     section's end arrives; going on, they wash to paper and sink away with the reader. */
  function render(r, vh) {
    if (!ready || REDUCED || !r) return;
    inT = clamp((vh - r.top) / r.height, 0, 1);
    outT = clamp((vh - r.bottom) / (vh * 0.68), 0, 1);
    /* out of sight: be where the scroll is, with nothing to catch up on */
    if (r.bottom < 0 || r.top > vh) { inE = inT; outE = outT; inV = outV = 0; }
    if (!running && (inE !== inT || outE !== outT)) { running = true; last = 0; requestAnimationFrame(tick); }
  }
  function build() {
    canvas = document.createElement("canvas");
    ctx = canvas.getContext("2d");
    if (!ctx) return;
    host.appendChild(canvas);
    layout();
    ready = true;
    if (REDUCED) inE = inT = 1;
    else { render(host.getBoundingClientRect(), viewH); inE = inT; outE = outT; }
    draw();
    new ResizeObserver(() => { if (host.clientWidth !== W || host.clientHeight !== H) { layout(); draw(); } }).observe(host);
  }
  /* reduced motion switched on mid-visit: the finished skyline */
  function still() { if (ready) { inE = inT = 1; outE = outT = inV = outV = 0; draw(); } }
  lazy(host, build, "900px 0px");
  return { render, still, get ready() { return ready; } };
})();

/* ---------- Investors: a firm handshake, drawn as an ink sketch. When the section arrives the hands swing in and lock;
   they shake for a few seconds and come to rest, still clasped (nothing here moves for more than five seconds); and as
   it is about to leave, either way, they let go and draw back. Sixteen drawings of the swing sit in one image, played on the page's own clock: in between two drawings
   each arm is moved along its own path, and the last drawing is the clasp that shakes, its arms hinged at the sleeves.
   So it runs at the screen's full rate, can turn round at any moment, and needs no video. Everything is multiplied onto
   the section's own paper colour. Reduced motion: the still of the clasp. ---------- */
const SHAKE = (function () {
  const host = $("#shake");
  if (!host) return null;
  const canvas = $("canvas", host), ctx = canvas && canvas.getContext("2d");
  const W = 960, H = 600, LAST = 15;
  /* how far each arm travels from one drawing to the next: the left one right and up, the right one left and up */
  const LEFT = [0, 72, 72, 76, 72, 56, 28, 20, 16, 8, 8, 4, 4, 4, 0];
  const RIGHT = [0, 64, 72, 56, 56, 36, 20, 18, 0, 0, 0, 0, 0, 0, 0];
  const SWING_IN = 0.62, SWING_OUT = 0.72, SHAKE_FOR = 3.4, REST_BY = 4.5; /* seconds; the last two count from the hands' arrival, in real time */
  const STRIP = 20;
  let ready = false, running = false, last = 0, paper = "#F2F4F4", sheet, fw = W, fh = H;
  let s = 0, amp = 0, beat = 0, spent = 0; /* where the swing is (0 empty, LAST locked), how strong the shake is, its clock, and the time since they arrived */
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function build() {
    if (REDUCED || !ctx) return;
    const bg = getComputedStyle(host.closest(".paper") || document.body).backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") paper = bg;
    const src = host.clientWidth * (devicePixelRatio || 1) > 760 ? host.dataset.swing : host.dataset.swingS;
    /* the sheet is large: it is decoded away from the page's own thread, and laid onto the paper colour once, so
       nothing is left to do when the hands come in but move them */
    fetch(src)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error("drawings " + res.status))))
      .then((blob) => createImageBitmap(blob))
      .then((bmp) => {
        sheet = document.createElement("canvas");
        sheet.width = bmp.width;
        sheet.height = bmp.height;
        const g = sheet.getContext("2d");
        g.fillStyle = paper;
        g.fillRect(0, 0, bmp.width, bmp.height);
        g.globalCompositeOperation = "multiply";
        g.drawImage(bmp, 0, 0);
        fw = bmp.width / 4;
        fh = bmp.height / 4;
        bmp.close();
        ready = true;
        if (inside(false)) s = LAST; /* already on screen, showing the still of the clasp: carry on from there */
        paint();
        host.classList.add("live");
        wake();
      })
      .catch(() => {}); /* the still stays */
  }
  /* where the drawing's middle sits in the window: 0 at the top, 1 at the bottom. The lines for arriving and leaving
     differ a little, so resting on one never makes the hands dither. */
  function inside(now) {
    const r = host.getBoundingClientRect(), c = (r.top + r.height / 2) / viewH;
    return now ? c > 0.22 && c < 1.02 : c > 0.28 && c < 0.97;
  }
  function paint() {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    if (s <= 0) return;
    const n = Math.round(s), f = s - n, gap = f < 0 ? n - 1 : n;
    const l = f * (LEFT[gap] || 0), r = f * (RIGHT[gap] || 0);
    /* the shake: a firm, even pump that breathes a little, with the faintest sway */
    const pump = -amp * (36 + 9 * Math.sin(beat * 1.1)) * Math.sin(beat * 9.2), sway = amp * 3.5 * Math.sin(beat * 4.6);
    const sx = (n % 4) * fw, sy = Math.floor(n / 4) * fh, k = fw / W;
    /* the drawing goes down in narrow strips, each moved by its own amount */
    const dx = (x) => { const m = smooth((x - 336) / 288); return l * (1 - m) - r * m + sway * hinge(x); };
    const dy = (x) => { const m = smooth((x - 336) / 288); return -l * (1 - m) - r * m + pump * hinge(x); };
    for (let x = 0; x < W; x += STRIP) {
      const a = x + dx(x), b = x + STRIP + dx(x + STRIP);
      ctx.drawImage(sheet, sx + x * k, sy, STRIP * k, fh, a, dy(x + STRIP / 2), b - a + 0.6, H);
    }
  }
  /* full movement at the hands, much less out at the sleeves */
  const hinge = (x) => 1 - 0.78 * smooth((Math.abs(x - W / 2) - 130) / 350);
  function tick(now) {
    const r = host.getBoundingClientRect();
    /* right off the screen, or motion switched off: stop, ready to come in fresh */
    if (REDUCED || r.bottom < 0 || r.top > viewH) {
      s = amp = spent = 0;
      running = false;
      paint();
      if (REDUCED) { ready = false; host.classList.remove("live"); }
      return;
    }
    const real = (last ? now - last : 16.7) / 1000, dt = Math.min(real, 0.05), here = inside(s > 0);
    last = now;
    if (!here) spent = 0;
    if (here) {
      spent += real;
      if (s < LAST) {
        s = Math.min(LAST, Math.max(s, 0.5) + (dt / SWING_IN) * (LAST - 0.5));
        beat = 0;
      } else {
        beat += dt;
        if (spent < SHAKE_FOR) amp += (1 - amp) * (1 - Math.exp(-dt / 0.28)); /* locked: the shake grows out of stillness */
        else amp *= Math.exp(-real / 0.16); /* ...and dies away */
      }
      /* at rest, still clasped: scrolling wakes this again. A slow device is brought here on time, wherever it had got to */
      if (spent >= REST_BY || (spent >= SHAKE_FOR && s === LAST && amp < 0.004)) {
        s = LAST;
        amp = 0;
        running = false;
        paint();
        return;
      }
    } else if (amp > 0.03) {
      amp *= Math.exp(-dt / 0.075); /* the shake settles... */
      beat += dt;
    } else if (s > 0) {
      amp = 0;
      s = Math.max(0, s - (dt / SWING_OUT) * LAST); /* ...and they let go */
    } else {
      running = false;
      paint();
      return;
    }
    paint();
    requestAnimationFrame(tick);
  }
  function wake() {
    if (!ready || running || REDUCED) return;
    running = true;
    last = 0;
    requestAnimationFrame(tick);
  }
  lazy(host, build, "2400px 0px"); /* early: well before anyone can scroll here */
  return { render: wake, get ready() { return ready; } };
})();

/* ---------- Between sections: every section is a tile on the frame, and a voice waveform runs along each seam ---------- */
(function () {
  const all = $$("main > section, .foot");
  const seamIO = REDUCED
    ? null
    : new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("on", e.isIntersecting)), {
        rootMargin: "-18% 0px -18% 0px",
      });
  all.forEach((s, i) => {
    if (!i) return;
    const seam = document.createElement("div");
    seam.className = "seam";
    seam.setAttribute("aria-hidden", "true");
    /* bars are styled through the CSSOM (the Content Security Policy allows no inline style attributes) */
    for (let b = 0; b < SEAM_BARS; b++) {
      const d = Math.abs(b - (SEAM_BARS - 1) / 2) / (SEAM_BARS / 2),
        a = (1 - d * 0.8) * (0.3 + 0.7 * Math.abs(Math.sin(b * 1.7 + i * 2.3))),
        bar = document.createElement("i");
      bar.style.setProperty("--h", Math.max(0.12, a).toFixed(2));
      bar.style.setProperty("--d", Math.round(d * 36));
      seam.appendChild(bar);
    }
    s.before(seam);
    if (seamIO) seamIO.observe(seam);
  });
})();

/* ---------- Scroll-driven bits: read everything first, then write ---------- */
const nav = $("#nav"),
  unitSec = $("#unit"),
  hero = $("#top"),
  heroUnit = $("#heroUnit"),
  joinSec = $("#join"),
  teamArt = $("#teamArt"),
  shakeEl = $("#shake");
/* the phones-only "Request a pilot" bar: shown once the hero has gone, hidden again near the sign-up form */
const MBAR_MQ = matchMedia("(max-width:640px)"),
  MBAR = $("#mbar") ? { el: $("#mbar"), on: false } : null;
let sPend = false,
  lastHero = -1;
/* The hero unit floats free, and it has somewhere to go. On a big screen it is lifted out of the page (fixed) at exactly
   the spot the layout gives it. Scrolling carries it, in one eased arc, into the landing spot in the black "Meet the box"
   section below: it straightens, grows or shrinks to fit the spot, and its studio lights go down until only the ring
   glows. Once there it simply travels with that section, like part of the page. */
const huLit = $(".hu-lt"),
  huPar = $(".hu-par"),
  meetSlot = $("#meetSlot"),
  heroFloor = $(".hx-floor");
/* the lights-down and ring layers are only needed when the unit travels (wide screens), so phones never download them */
const HERO_SIZES = "(max-width:980px) 100vw, 52vw";
let huRing = null;
function travelLayers() {
  if (huRing) return;
  const bob = $(".hu-bob"),
    mk = (cls, base) => {
      const im = new Image(1712, 1112);
      im.className = cls;
      im.alt = "";
      im.decoding = "async";
      im.sizes = HERO_SIZES;
      im.srcset = "img/unit/" + base + "-s.webp?v=3 960w, img/unit/" + base + ".webp?v=3 1712w";
      im.src = "img/unit/" + base + "-s.webp?v=3";
      return im;
    };
  huRing = mk("hu-rg", "on-ring");
  bob.prepend(huRing);
  bob.prepend(mk("hu-dk", "on-dark"));
}
/* where the unit does not travel, the landing spot does the lighting itself: the unit is there in its studio light, and
   the light goes down to the glowing ring as it comes up the screen */
let meetLit = null,
  meetDim = -1;
function renderMeet(r, vh) {
  if (r.bottom < -40 || r.top > vh * 1.4) return;
  if (!meetLit) {
    meetLit = new Image(1712, 1112);
    meetLit.className = "ms-lit";
    meetLit.alt = "";
    meetLit.decoding = "async";
    meetLit.sizes = "(max-width:980px) 100vw, 52vw";
    meetLit.srcset = $("#heroLit").srcset;
    meetLit.src = $("#heroLit").getAttribute("src");
    meetSlot.append(meetLit);
  }
  const mid = (r.top + r.height / 2) / vh,
    d = clamp((0.82 - mid) / 0.34, 0, 1),
    k = Math.round(d * d * (3 - 2 * d) * 200) / 200;
  if (k !== meetDim) meetSlot.style.setProperty("--dim", (meetDim = k));
}
const HU = { travel: false, gone: false, cx: 0, cy: 0, w: 0, h: 0, left: 0, top: 0, sx: 0, sy: 0, sw: 0, end: 1 };
function heroLayout() {
  heroUnit.classList.remove("fixed");
  heroUnit.style.left =
    heroUnit.style.top =
    heroUnit.style.width =
    heroUnit.style.transform =
    heroUnit.style.visibility =
      "";
  huLit.style.opacity = "";
  if (huRing) huRing.style.opacity = ""; /* back to the studio-lit unit until scrolling says otherwise */
  HU.travel = !REDUCED && PIN.matches && !!meetSlot;
  HU.gone = false;
  HELD.measure();
  layBar();
  ROOT.classList.toggle("travel", HU.travel);
  if ((HU.travel || REDUCED) && meetDim >= 0) {
    meetDim = -1;
    meetSlot.style.removeProperty("--dim");
  }
  lastHero = -1;
  if (!HU.travel) return;
  travelLayers();
  heroUnit.style.transform = "none";
  const r = heroUnit.getBoundingClientRect();
  heroUnit.style.transform = "";
  const sY = scrollY,
    sl = meetSlot.getBoundingClientRect(),
    slTop = topOf(meetSlot);
  Object.assign(HU, {
    left: r.left,
    top: r.top + sY,
    w: r.width,
    h: r.height,
    cx: r.left + r.width / 2,
    cy: r.top + sY + r.height / 2,
    sx: sl.left + sl.width / 2,
    sy: slTop + meetSlot.offsetHeight / 2,
    sw: sl.width,
  });
  HU.end = Math.max(
    1,
    HU.sy - viewH / 2,
  ); /* the scroll at which the landing spot sits in the middle of the window */
  heroUnit.classList.add("fixed");
  heroUnit.style.left = HU.left + "px";
  heroUnit.style.top = HU.top + "px";
  heroUnit.style.width = HU.w + "px";
}
function renderHero(r, vh) {
  const sy = scrollY,
    p = clamp(sy / (r.height || vh), 0, 1),
    t = clamp(sy / (HU.travel ? HU.end : vh), 0, 1);
  const k = Math.round(sy);
  if (k === lastHero) return;
  lastHero = k;
  if (heroFloor && p <= 1) heroFloor.style.setProperty("--hp", p.toFixed(3));
  if (!HU.travel) return;
  /* well past the landing spot there is nothing to draw, so the unit is hidden once and left alone */
  const gone = HU.sy - sy < -vh * 0.7;
  if (gone) {
    if (!HU.gone) {
      HU.gone = true;
      heroUnit.style.visibility = "hidden";
    }
    return;
  }
  if (HU.gone) {
    HU.gone = false;
    heroUnit.style.visibility = "";
  }
  const e = t * t * t * (t * (t * 6 - 15) + 10); /* smootherstep: leaves gently, arrives gently */
  const dx = (HU.sx - HU.cx) * e,
    dy = (HU.sy - HU.cy) * e - sy,
    sc = 1 + (HU.sw / HU.w - 1) * e,
    rot = -7 * (1 - e),
    light = clamp((t - 0.3) / 0.5, 0, 1);
  heroUnit.style.transform =
    "translate(" +
    dx.toFixed(1) +
    "px," +
    dy.toFixed(1) +
    "px) translate(50%,50%) rotate(" +
    rot.toFixed(2) +
    "deg) scale(" +
    sc.toFixed(4) +
    ") translate(-50%,-50%)";
  huLit.style.opacity = (1 - light).toFixed(3);
  huRing.style.opacity = light.toFixed(3);
}
heroLayout();
addEventListener("resize", () => {
  if (!resized()) return;
  heroLayout(); /* starts the hero's own bookkeeping afresh */
  onScroll();
});
/* a little life: the unit leans toward the pointer */
if (FINE && !REDUCED)
  addEventListener(
    "pointermove",
    (e) => {
      if (scrollY > innerHeight) return;
      const x = e.clientX / innerWidth - 0.5,
        y = e.clientY / innerHeight - 0.5;
      huPar.style.transform =
        "translate3d(" +
        (x * 18).toFixed(1) +
        "px," +
        (y * 12).toFixed(1) +
        "px,0) rotate(" +
        (x * 2).toFixed(2) +
        "deg)";
    },
    { passive: true },
  );
/* the float (and the notes) start once the page has arrived: after the intro, or after the first-frame reveal */
INTRO.then(() =>
  setTimeout(() => hero.classList.add("alive"), ROOT.classList.contains("no-intro") && !REDUCED ? 1150 : 0),
);
function onScroll() {
  sPend = false;
  const vh = viewH,
    wide = PIN.matches,
    sy = scrollY;
  computeStages(vh);
  const heroR = hero.getBoundingClientRect(),
    probR = probSec.getBoundingClientRect(),
    ur = UNIT && wide && !REDUCED ? unitSec.getBoundingClientRect() : null;
  const joinR = MBAR ? joinSec.getBoundingClientRect() : null;
  const teamR = TEAMART && TEAMART.ready ? teamArt.getBoundingClientRect() : null;
  const shakeR = SHAKE && SHAKE.ready ? shakeEl.getBoundingClientRect() : null;
  const meetR = !HU.travel && !REDUCED && meetSlot ? meetSlot.getBoundingClientRect() : null,
    held = HELD.on ? { unit: HELD.unit.at(), calls: HELD.calls.at() } : null,
    sceneR = UNIT && !held && !wide && !REDUCED ? $("#scene").getBoundingClientRect() : null;
  FEAT.render(vh); /* measures before anything below writes to the page, so no layout is forced mid-frame */
  nav.classList.toggle("solid", sy > 40);
  if (MBAR) {
    /* out of the way while a scene has the whole screen */
    const busy = held && [held.unit, held.calls].some((x) => x > -0.02 && x < 1);
    const on = MBAR_MQ.matches && heroR.bottom < 0 && joinR.top > vh * 0.6 && !busy;
    if (on !== MBAR.on) {
      MBAR.on = on;
      MBAR.el.classList.toggle("show", on);
      MBAR.el.inert = !on || document.body.classList.contains("menu-open");
    }
  }
  renderHero(heroR, vh); /* keeps running past the hero, so the travelling unit always finishes fading out */
  if (probR.bottom > 0 && probR.top < vh) renderProblem(probR, vh, held && held.calls);
  if (meetR) renderMeet(meetR, vh);
  renderMonitor();
  if (teamR) TEAMART.render(teamR, vh);
  if (shakeR) SHAKE.render(shakeR, vh);
  if (UNIT) {
    if (!held) UNIT.unstep();
    if (held) {
      UNIT.mob = false;
      if (held.unit > -0.6 && held.unit < 1.3) UNIT.step(held.unit);
      partsLi.forEach((c) => c.classList.add("on"));
    } else if (sceneR) {
      /* a phone on its side: nothing is held, the box opens as it comes up the screen */
      UNIT.mob = false;
      if (sceneR.bottom > 0 && sceneR.top < vh) UNIT.set(Math.sin((clamp((vh * 0.95 - sceneR.top) / (vh * 0.9), 0, 1) * Math.PI) / 2));
      partsLi.forEach((c) => c.classList.add("on"));
    } else if (ur) {
      UNIT.mob = false;
      if (ur.bottom > 0 && ur.top < vh) {
        const ep = clamp(-ur.top / (ur.height - vh * (1 + REST)), 0, 1),
          sep = Math.sin((Math.min(ep * 1.3, 1) * Math.PI) / 2);
        UNIT.set(sep);
        partsLi.forEach((c, i) => c.classList.toggle("on", sep > 0.1 + i * 0.085));
      }
    } else if (!UNIT.mob) {
      UNIT.set(1);
      UNIT.mob = true;
      partsLi.forEach((c) => c.classList.add("on"));
    }
  }
}
addEventListener(
  "scroll",
  () => {
    if (!sPend) {
      sPend = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true },
);
onScroll();

/* ============================================================
   Sign-up: a short conversation with Eva.
   Every answer is cleaned, length-limited and checked without backtracking regexes.
   Submissions go to the Google Sheet and are emailed to the founders.
   ============================================================ */
const form = $("#form"),
  steps = $$(".step", form),
  logEl = $("#log"),
  nextB = $("#next"),
  backB = $("#back"),
  errLine = $("#stepErr"),
  errBox = $("#formError"),
  ticket = $("#ticket");
const ORDER = Object.freeze({
  pilot: ["mode", "name", "business", "type", "city", "contact", "consent"],
  wait: ["mode", "name", "business", "type", "city", "contact", "interest", "consent"],
  investor: ["mode", "name", "business", "contact", "consent"],
});
/* what the required consent box says for each kind of request; the optional updates box is separate and starts unticked */
const CONTACT_TXT = Object.freeze({
  pilot: "Yes, contact me about this pilot request.",
  wait: "Yes, email me waitlist updates and early-access news. I can unsubscribe at any time.",
  investor: "Yes, contact me about this request.",
});
const LIMITS = Object.freeze({ name: 80, business: 120, city: 60, email: 120, phone: 32 });
const MODES = Object.freeze(["pilot", "wait", "investor"]);
const TYPES = Object.freeze(Array.from(form.querySelectorAll('input[name="type"]')).map((i) => i.value));
const INTERESTS = Object.freeze(Array.from(form.querySelectorAll('input[name="interest"]')).map((i) => i.value));
let MODE = "pilot",
  idx = 0,
  firstTouch = 0,
  advT = 0,
  byPointer = false,
  sending = false;

/* Strip control, zero-width, bidirectional and blank-looking characters; fold look-alike Unicode forms (NFKC). */
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\u034F\u115F\u1160\u17B4\u17B5\u180B-\u180D\u2800\u3164\uFFA0\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/gu;
function clean(v, max) {
  return String(v == null ? "" : v)
    .normalize("NFKC")
    .replace(INVISIBLE, "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
function okEmail(e) {
  if (e.length < 6 || e.length > LIMITS.email) return false;
  for (let i = 0; i < e.length; i++) {
    const c = e.charCodeAt(i);
    if (c <= 32 || c >= 127 || ',;"<>'.includes(e[i])) return false; /* the email script refuses these too */
  }
  const at = e.indexOf("@");
  if (at < 1 || at !== e.lastIndexOf("@")) return false;
  const dom = e.slice(at + 1),
    dot = dom.lastIndexOf(".");
  return dot > 0 && dot < dom.length - 2 && dom.indexOf("..") === -1 && dom[0] !== "." && dom[0] !== "-";
}
function okPhone(p) {
  if (p.length < 7 || p.length > LIMITS.phone) return false;
  p = p.replace(/ ?(ext\.?|extension|x) ?[0-9]{1,6}$/i, ""); /* many clinics give an extension */
  let digits = 0;
  for (const ch of p) {
    if (ch >= "0" && ch <= "9") digits++;
    else if ("+()-. ".indexOf(ch) === -1) return false;
  }
  return digits >= 7 && digits <= 15;
}
const pick = (n, allowed) => {
  const el = form.querySelector('input[name="' + n + '"]:checked');
  const v = el ? el.value : "";
  return allowed.indexOf(v) === -1 ? "" : v;
};
function val(k) {
  switch (k) {
    case "mode":
      return pick("mode", MODES);
    case "type":
      return pick("type", TYPES);
    case "interest":
      return pick("interest", INTERESTS);
    case "consent":
      return $("#f-contact").checked ? "yes" : "";
    case "updates":
      return MODE === "wait" || $("#f-updates").checked ? "yes" : "";
    case "email":
      return clean($("#f-email").value, LIMITS.email).toLowerCase();
    case "trap":
      return clean($("#f-ev7").value, 200);
    default: {
      const el = $("#f-" + k);
      return el ? clean(el.value, LIMITS[k] || 120) : "";
    }
  }
}
const seq = () => ORDER[MODE],
  stepEl = (k) => steps.find((s) => s.dataset.step === k);
function setTicket() {
  [
    ["name", "name"],
    ["business", "business"],
    ["type", "type"],
    ["city", "city"],
    ["email", "email"],
  ].forEach(([k, n]) => {
    const row = $('.tr[data-k="' + k + '"]', ticket),
      v = val(n);
    row.classList.toggle("set", !!v);
    $("b", row).textContent = v || "Not yet";
  });
  const inv = MODE === "investor";
  $("#tkType").textContent = { pilot: "Pilot request", wait: "Waitlist", investor: "Investor or partner" }[MODE];
  $("#tkTitle").textContent = val("business") || (inv ? "New contact" : "New clinic");
  $("#tkBizL").textContent = inv ? "Organization" : "Clinic";
  $("#bizQ").textContent = inv ? "Which organization are you with?" : "Which clinic are you with?";
  $("#contactTxt").textContent = CONTACT_TXT[MODE];
  $("#updatesRow").hidden = MODE === "wait"; /* joining the waitlist is itself a request for updates */
}
const nextLabel = () =>
  idx === seq().length - 1
    ? { pilot: "Request my pilot", wait: "Join the waitlist", investor: "Send to the founders" }[MODE]
    : "Next";
function show(i, focus) {
  idx = clamp(i, 0, seq().length - 1);
  const k = seq()[idx],
    n = seq().length;
  steps.forEach((s) => {
    s.hidden = s.dataset.step !== k;
  });
  errLine.textContent = "";
  $("#stepTxt").textContent = "Question " + (idx + 1) + " of " + n;
  $("#progBar").style.transform = "scaleX(" + (idx / (n - 1)).toFixed(3) + ")";
  backB.disabled = idx === 0;
  nextB.textContent = nextLabel();
  if (focus) {
    const s = stepEl(k),
      f = $("input:not([type=radio]),input[type=radio]:checked", s) || $("input", s);
    if (f)
      setTimeout(() => {
        f.focus({ preventScroll: true });
        s.scrollIntoView({ block: "nearest" });
      }, 60);
  }
}
function setMode(m) {
  if (MODES.indexOf(m) === -1) return;
  if (m !== MODE) $("#f-contact").checked = false; /* the box says something else for each kind of request */
  MODE = m;
  const r = form.querySelector('input[name="mode"][value="' + m + '"]');
  if (r) r.checked = true;
  setTicket();
}
function presetMode(m) {
  if (sending) return;
  const k = seq()[idx];
  setMode(m);
  /* never past a question this kind of request still needs answered */
  const at = seq().indexOf(k),
    open = seq().findIndex((s, i) => i > 0 && CHECK[s]()),
    first = open < 0 ? seq().length - 1 : open;
  show(at < 1 ? first : Math.min(at, first), false);
}
const CHECK = {
  mode: () => (val("mode") ? "" : "Pick one to continue."),
  name: () => (val("name").length >= 2 ? "" : "Please tell me your name."),
  business: () =>
    val("business").length >= 2 ? "" : MODE === "investor" ? "Which organization is it?" : "Which clinic is it?",
  type: () => (val("type") ? "" : "Pick the closest match."),
  city: () => (val("city").length >= 2 ? "" : "Which city or town is it in?"),
  contact: () =>
    !okEmail(val("email"))
      ? "Enter your email like this: name@clinic.ca"
      : val("phone") && !okPhone(val("phone"))
        ? "Enter the phone number like this: 306 555 0123, or leave it empty."
        : "",
  interest: () => (val("interest") ? "" : "Pick one to continue."),
  consent: () => (val("consent") ? "" : "Please tick the first box so we can reply to you."),
};
function answerText(k) {
  return k === "mode"
    ? { pilot: "I run or manage a clinic", wait: "Keep me posted", investor: "I'm an investor or partner" }[MODE]
    : k === "contact"
      ? val("email")
      : k === "consent"
        ? "Yes"
        : val(k);
}
function logPair(k) {
  const q = $("legend", stepEl(k)).textContent;
  logEl.insertAdjacentHTML("beforeend", "<p>" + esc(q) + '</p><p class="a">' + esc(answerText(k)) + "</p>");
  while (logEl.children.length > 4) logEl.removeChild(logEl.firstChild);
}
function next() {
  clearTimeout(advT);
  if (sending) return;
  const k = seq()[idx],
    s = stepEl(k),
    e = CHECK[k]();
  if (!firstTouch) firstTouch = performance.now();
  const bad = !e ? null : k === "contact" ? $(okEmail(val("email")) ? "#f-phone" : "#f-email") : $("input", s);
  $$("input", s).forEach((i) => {
    if (i.type !== "radio") i.setAttribute("aria-invalid", String(i === bad));
    if (i === bad) i.setAttribute("aria-describedby", "stepErr");
    else i.removeAttribute("aria-describedby");
  });
  errLine.textContent = e;
  if (e) {
    bad.focus();
    return;
  }
  if (k === "mode") setMode(val("mode"));
  if (idx === seq().length - 1) {
    submit();
    return;
  }
  logPair(k);
  show(idx + 1, true);
}
form.addEventListener("submit", (ev) => {
  ev.preventDefault();
  next();
});
backB.addEventListener("click", () => {
  if (sending) return;
  show(idx - 1, true);
  for (let j = 0; j < 2 && logEl.lastChild; j++) logEl.removeChild(logEl.lastChild);
});
/* a tap moves on by itself; with a keyboard you can arrow through the choices and press Enter or Next */
form.addEventListener("pointerdown", () => {
  byPointer = true;
});
form.addEventListener("keydown", () => {
  byPointer = false;
});
form.addEventListener("change", (e) => {
  if (e.target.type === "radio") {
    if (e.target.name === "mode") setMode(e.target.value);
    setTicket();
    clearTimeout(advT);
    if (byPointer) advT = setTimeout(next, 260);
  }
});
form.addEventListener("input", () => {
  if (!firstTouch) firstTouch = performance.now();
  setTicket();
  if (errLine.textContent) {
    errLine.textContent = "";
    $$("input", stepEl(seq()[idx])).forEach((i) => {
      i.removeAttribute("aria-invalid");
      i.removeAttribute("aria-describedby");
    });
  }
});
/* anything that a spreadsheet would read as a formula is turned into plain text */
const cell = (s) => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);
function withTimeout(ms) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  return { signal: c.signal, done: () => clearTimeout(t) };
}
const MAIL = CONFIG.MAIL;
/* errors stay in one live region that is always rendered, so screen readers announce each new message */
function formError(msg) {
  errBox.textContent = msg;
  const a = document.createElement("a");
  a.className = "link";
  a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Evingo");
  a.textContent = MAIL;
  errBox.append(" ", a, ".");
}
/* while a message is on its way the button says so, keeps the keyboard focus and ignores more presses */
function setSending(on) {
  sending = on;
  nextB.setAttribute("aria-disabled", String(on));
  backB.setAttribute("aria-disabled", String(on));
  nextB.textContent = on ? "Sending…" : nextLabel();
  $("#formStatus").textContent = on ? "Sending your answers" : "";
}
/* a short code that is the same for the same answers; the answers can't be read back from it */
function codeOf(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function sentLately(code) {
  try {
    const [t, c] = (localStorage.getItem("evingo-sent") || "").split(":");
    if (Date.now() - (Number(t) || 0) < 120000) return !c || c === code;
    localStorage.removeItem("evingo-sent"); /* only needed for two minutes */
    return false;
  } catch (e) {
    return false;
  }
}
sentLately(""); /* clears an old note left by an earlier visit */
let sheetCode = ""; /* the answers the sheet already has */
async function submit() {
  errBox.textContent = "";
  /* anything that looks automated is still sent, but marked, so a real sign-up is never lost */
  const suspect = !!val("trap") || performance.now() - firstTouch < 2500;
  const inv = MODE === "investor",
    updates = val("updates") ? "Yes" : "No";
  const d = {
    name: val("name"),
    business: val("business"),
    email: val("email"),
    phone: val("phone"),
    type: inv ? "n/a" : val("type"),
    city: inv ? "n/a" : val("city"),
    interest: MODE === "pilot" ? "Wants to be a pilot business" : inv ? "Investor or partner" : val("interest"),
  };
  const label = { pilot: "Pilot request", wait: "Waitlist signup", investor: "Investor or partner" }[MODE];
  const F = CONFIG.GOOGLE_FORM,
    b = new URLSearchParams();
  b.append(F.fields.name, cell(d.name));
  b.append(F.fields.business, cell(d.business));
  b.append(F.fields.email, cell(d.email));
  b.append(F.fields.type, d.type);
  b.append(F.fields.city, cell(d.city));
  b.append(F.fields.phone, cell(d.phone));
  b.append(F.fields.interest, d.interest);
  b.append(F.fields.consent, updates);
  b.append(F.fields.source, (location.hostname || "evingo") + (suspect ? " possible-spam " : " ") + MODE);
  /* the same answers sent again within two minutes: say plainly that nothing new was sent */
  const code = codeOf(MODE + JSON.stringify(d) + updates);
  if (sentLately(code)) {
    formError("You already sent this a moment ago, so we didn't send it again. To change anything, email us at");
    return;
  }
  setSending(true);
  const g = withTimeout(15000),
    m = withTimeout(25000); /* a script that has been idle takes a few seconds to wake */
  /* The sheet copy is sent "no-cors", so the page can never see whether it arrived: it is a backup only, never proof of sending. */
  /* pressing send again after a failed email doesn't add the same row twice */
  if (sheetCode !== code)
    fetch("https://docs.google.com/forms/d/e/" + F.id + "/formResponse", {
      method: "POST",
      mode: "no-cors",
      body: b,
      signal: g.signal,
      referrerPolicy: "no-referrer",
      credentials: "omit",
      keepalive: true, /* still sent if the visitor leaves the page */
    })
      .catch(() => {
        sheetCode = ""; /* it didn't go, so the next try sends it again */
      })
      .finally(g.done);
  else g.done();
  sheetCode = code;
  let sent = false;
  try {
    /* plain text, so the browser doesn't ask the script for permission first (Google's scripts can't answer that) */
    const r = await fetch(CONFIG.SIGNUP_MAIL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      signal: m.signal,
      referrerPolicy: "no-referrer",
      credentials: "omit",
      keepalive: true, /* still sent if the visitor leaves the page */
      body: JSON.stringify({
        kind: label,
        name: d.name,
        business: d.business,
        email: d.email,
        phone: d.phone,
        type: inv ? "Not asked" : d.type,
        city: inv ? "Not asked" : d.city,
        /* the script only emails the fields it knows, so the spam mark travels in this one */
        interest: d.interest + (suspect ? " (possible spam, check first)" : ""),
        updates,
      }),
    });
    const j = await r.json().catch(() => null);
    sent = r.ok && !!j && j.ok === true;
  } catch (e) {
    sent = false;
  } finally {
    m.done();
  }
  setSending(false);
  if (sent) {
    try {
      localStorage.setItem("evingo-sent", Date.now() + ":" + code);
    } catch (e) {
      /* ignore */
    }
    done();
    /* a slow or lost reply doesn't prove the message was lost, so this never claims that it was */
  } else formError("We couldn't confirm that your answers arrived. Please try again in a moment, or email us at");
}
function done() {
  form.hidden = true;
  const s = $("#success");
  s.hidden = false;
  ticket.classList.add("is-sent");
  $("#sTitle").textContent = {
    pilot: "Thanks, we'll be in touch soon",
    wait: "You're on the waitlist",
    investor: "Thanks, the founders will reach out",
  }[MODE];
  $("#sText").textContent = {
    pilot: "Siddharth or Gurangad will email you to set up a short call about a pilot at your clinic. Nothing is set up until you agree.",
    wait: "We'll email you with updates and early access as Evingo develops.",
    investor: "Siddharth and Gurangad will email you to set up a conversation.",
  }[MODE];
  s.focus({ preventScroll: true });
  s.scrollIntoView({ block: "nearest" });
}
show(0, false);
setTicket();
ROOT.dataset.ready = "1"; /* js/boot.js uncovers the page if this never happens */
nextB.disabled = false; /* off in the page itself, so nothing can be sent before this script is ready */

/* ---------- Pull the plug. The unit starts unplugged; as the section comes into view the plug seats into DC IN and
   the unit powers on. Pulling it powers the unit off and the call takes the backup route stop by stop while the alerts
   arrive; plugging it back in powers it up and syncs the messages. ---------- */
(function () {
  const btn = $("#plugBtn"),
    stage = $("#ogStage"),
    stops = $$("#ogRoute li"),
    call = $("#ogCall"),
    live = $("#ogLive"),
    state = $("#ogState em"),
    txt = $(".pl-txt");
  const tA = $("#toastA"),
    tB = $("#toastB"),
    tC = $("#toastC");
  if (!btn || !stage) return;
  const plug = $(".ogs-plug"),
    unit = $(".ogs-unit"),
    port = $("#ogPort");
  let timers = [],
    pulled = false,
    first = true,
    busy = true;
  /* with reduced motion the steps keep their timing (so each one can be read and heard); only the movement is dropped */
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  /* The button stays focusable while an animation runs: it is marked aria-disabled and ignores presses until it's ready */
  const setBusy = (on) => {
    busy = on;
    btn.setAttribute("aria-disabled", String(on));
  };
  const at = (n, kind) => {
    stops.forEach((s, k) => {
      s.classList.toggle("now", k === n);
      s.classList.toggle("down", pulled && k === 0);
      if (k === n) s.setAttribute("aria-current", "step");
      else s.removeAttribute("aria-current");
    });
    $("span", stops[0]).textContent = pulled ? "Offline" : "Answers on site";
    call.style.setProperty("--n", n);
    call.className = "ogs-call" + (kind ? " " + kind : "");
  };
  /* captions add up as the story goes on, so nobody has to read against the clock */
  const say = (t, add) => {
    if (!add) live.textContent = "";
    const line = document.createElement("span");
    line.textContent = t + " ";
    live.append(line);
  };
  const setState = (on) => {
    state.textContent = on ? "Online" : "Offline";
    if (port) port.textContent = on ? "65 W adapter · battery backup" : "DC IN · unplugged";
  };
  /* The plug has weight. Out, it resists, strains, then pops free and recoils; in, it accelerates, seats hard a little past
     home, and the unit takes the knock. The camera leans in toward the port while it happens. One keyframed motion each. */
  const OUT = "translate(-22%,22%)";
  /* the DC cable hangs from the plug to the brick: redrawn from the plug's real position on every frame it moves */
  const wires = $(".ogs-wires"),
    plEnd = $("#plEnd"),
    cable = $("#ogCable"),
    cableHi = $("#ogCableHi"),
    IN = { x: -16, y: 52.5 };
  const wire = () => {
    if (!wires || !plEnd) return;
    const wr = wires.getBoundingClientRect(),
      pr = plEnd.getBoundingClientRect();
    if (!wr.width) return;
    const k = 180 / wr.width,
      x = (pr.left + pr.width / 2 - wr.left) * k - 80,
      y = (pr.top + pr.height / 2 - wr.top) * k;
    const sag = 7 + Math.max(0, 10 - Math.hypot(x - IN.x, y - IN.y)) * 0.6; /* closer ends, more slack */
    const d = (dy) =>
      "M" +
      IN.x +
      " " +
      (IN.y + dy) +
      " C " +
      (IN.x + 4) +
      " " +
      (IN.y + sag + dy) +
      ", " +
      (x - 3).toFixed(2) +
      " " +
      (y + sag * 0.8 + dy).toFixed(2) +
      ", " +
      x.toFixed(2) +
      " " +
      (y + dy).toFixed(2);
    cable.setAttribute("d", d(0));
    cableHi.setAttribute("d", d(-0.35));
  };
  let tracking = 0;
  /* the cable follows the plug only while it moves, and never in a hidden tab */
  const track = (anims) => {
    tracking++;
    const tick = () => {
      wire();
      if (tracking && !document.hidden) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    Promise.all(anims.filter(Boolean).map((a) => a.finished.catch(() => {}))).then(() => {
      setTimeout(() => {
        tracking = Math.max(0, tracking - 1);
        wire();
      }, 30);
    });
  };
  addEventListener("resize", wire);
  /* a tab hidden mid-animation stops the cable loop; redraw it once the tab is back */
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wire(); });
  requestAnimationFrame(wire);
  const move = (el, frames, ms) =>
    REDUCED || !el.animate ? null : el.animate(frames, { duration: ms, easing: "linear", fill: "none" });
  const pullOut = () => {
    move(
      plug,
      [
        { transform: "none", easing: "cubic-bezier(.4,0,.9,.6)" },
        { transform: "translate(-1.6%,1.6%) rotate(-1.2deg)", offset: 0.18, easing: "ease-in-out" },
        { transform: "translate(-.8%,.8%) rotate(.6deg)", offset: 0.27 },
        { transform: "translate(-2.8%,2.8%) rotate(-1.8deg)", offset: 0.37 },
        { transform: "translate(-2%,2%) rotate(.9deg)", offset: 0.45 },
        { transform: "translate(-3.4%,3.4%) rotate(-2.2deg)", offset: 0.53, easing: "cubic-bezier(.15,.85,.3,1)" },
        { transform: "translate(-30%,30%) rotate(4deg)", offset: 0.62, easing: "cubic-bezier(.3,0,.3,1)" },
        { transform: "translate(-19%,19%) rotate(-2deg)", offset: 0.74, easing: "ease-in-out" },
        { transform: "translate(-24%,24%) rotate(1deg)", offset: 0.86, easing: "ease-in-out" },
        { transform: "translate(-21.5%,21.5%) rotate(-.4deg)", offset: 0.94, easing: "ease-out" },
        { transform: OUT },
      ],
      1400,
    );
    const zoomOut = move(
      unit,
      [
        { transform: "none", easing: "cubic-bezier(.4,0,.2,1)" },
        { transform: "scale(1.1)", offset: 0.53, easing: "cubic-bezier(.2,.9,.3,1)" },
        { transform: "scale(1.075) translate(.7%,-.5%)", offset: 0.62, easing: "ease-in-out" },
        { transform: "scale(1.08) translate(-.3%,.2%)", offset: 0.7, easing: "cubic-bezier(.4,0,.2,1)" },
        { transform: "none" },
      ],
      1400,
    );
    track([zoomOut, plug.getAnimations()[0]]);
    stage.classList.remove("plugged");
    later(840, () => {
      stage.classList.remove("boot");
      stage.classList.add("off", "freed");
      setState(false);
    });
  };
  const powerOn = (done) => {
    move(
      plug,
      [
        { transform: OUT, easing: "cubic-bezier(.55,0,.95,.45)" },
        { transform: "translate(1.8%,-1.8%)", offset: 0.56, easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: "translate(-.9%,.9%)", offset: 0.67, easing: "ease-in-out" },
        { transform: "translate(.45%,-.45%)", offset: 0.79, easing: "ease-in-out" },
        { transform: "translate(-.15%,.15%)", offset: 0.9, easing: "ease-out" },
        { transform: "none" },
      ],
      1150,
    );
    const zoomIn = move(
      unit,
      [
        { transform: "none", easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: "scale(1.08)", offset: 0.5, easing: "cubic-bezier(.2,.9,.3,1)" },
        { transform: "scale(1.1) translate(1.1%,-.8%)", offset: 0.57, easing: "ease-out" },
        { transform: "scale(1.07) translate(-.4%,.3%)", offset: 0.68, easing: "cubic-bezier(.4,0,.2,1)" },
        { transform: "none" },
      ],
      1150,
    );
    track([zoomIn, plug.getAnimations()[0]]);
    stage.classList.add("plugged");
    later(640, () => stage.classList.remove("freed")); /* the barrel disappears into the port on impact */
    later(660, () => {
      stage.classList.remove("off");
      stage.classList.add("boot");
      setState(true);
      later(1100, () => stage.classList.remove("boot"));
      if (done) done();
    });
  };
  stage.classList.add("off", "freed");
  setState(false);
  setBusy(true);
  at(0, "dead");
  new IntersectionObserver(
    (es, o) => {
      if (!es[0].isIntersecting || !first) return;
      o.disconnect();
      first = false;
      INTRO.then(() => {
        say("Plugging in.");
        powerOn(() => {
          setBusy(false);
          at(0, "");
          say("Everything's normal. Eva answers on the unit inside the clinic.");
        });
      });
    },
    { threshold: 0.2 },
  ).observe(stage);
  btn.addEventListener("click", () => {
    if (busy) return;
    live.setAttribute("aria-live", "polite"); /* read out only once someone asks for it, not while scrolling past */
    timers.forEach(clearTimeout);
    timers = [];
    pulled = !pulled;
    stage.classList.toggle("pulled", pulled);
    btn.classList.toggle("is-out", pulled);
    txt.textContent = pulled ? "Plug it back in" : "Pull the plug";
    if (pulled) {
      tC.classList.remove("in");
      setBusy(true);
      pullOut();
      later(1400, () => setBusy(false));
      later(840, () => {
        at(0, "dead");
        say("The unit goes quiet. It normally checks in with us every minute.");
      });
      later(2300, () => {
        at(1, "ring");
        say("Calls take the backup route. A backup Eva at our office answers and takes a full message.", true);
      });
      later(4100, () => {
        tA.classList.add("in");
        say(
          "We already know. After 3 minutes without a check-in, the Evingo team gets a text and an email, with no patient details.",
          true,
        );
      });
      later(4600, () => tB.classList.add("in"));
      later(6400, () => {
        at(2, "ring");
        say("If the backup can't answer either, your front desk rings for 20 seconds.", true);
      });
      later(8000, () => {
        at(3, "ring");
        say("Still no answer? The caller reaches your clinic's own voicemail, where your staff already look.", true);
      });
    } else {
      tA.classList.remove("in");
      tB.classList.remove("in");
      say("Plugging back in.");
      setBusy(true);
      later(1150, () => setBusy(false));
      powerOn(() => {
        at(0, "");
        say("The unit is back. Messages from the backup are synced to it, encrypted, and deleted from the backup.", true);
        later(250, () => tC.classList.add("in"));
        later(5200, () => tC.classList.remove("in"));
      });
    }
  });
})();

/* ---------- What's inside: the parts of the unit take turns in the hero's small tile. They go round once and stop on
   the first part (and wait while the pointer or keyboard focus is on the tile), so nothing moves for more than a few seconds. ---------- */
(function () {
  const tile = $(".hx-peek"),
    shots = $$(".pk-shots img"),
    names = $$(".pk-names li");
  if (!shots.length) return;
  let i = 0,
    steps = 0,
    held = false,
    timer = 0;
  const show = () => {
    shots.forEach((m, k) => m.classList.toggle("on", k === i));
    names.forEach((n, k) => n.classList.toggle("on", k === i));
  };
  show();
  if (REDUCED) return;
  const stop = () => clearInterval(timer);
  const step = () => {
    if (held) return;
    i = (i + 1) % shots.length;
    show();
    if (++steps >= shots.length) stop();
  };
  ["pointerenter", "focusin"].forEach((n) =>
    tile.addEventListener(n, () => {
      held = true;
    }),
  );
  ["pointerleave", "focusout"].forEach((n) =>
    tile.addEventListener(n, () => {
      held = false;
    }),
  );
  INTRO.then(() => {
    timer = setInterval(step, 2600);
  });
})();

/* ---------- Buttons: the teal fill starts where the pointer comes in,
   follows it across the button, and drains out where it leaves (style.css draws the fill) ---------- */
if (FINE && !REDUCED)
  $$(".btn, .menu-btn, .plug2").forEach((b) => {
    const at = (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty("--mx", (e.clientX - r.left).toFixed(1) + "px");
      b.style.setProperty("--my", (e.clientY - r.top).toFixed(1) + "px");
      return r;
    };
    b.addEventListener("pointerenter", at);
    b.addEventListener("pointermove", at);
    b.addEventListener("pointerleave", at);
  });

/* ---------- Visits: how many, and how long they last ----------
   Two things are sent: a random number made up for this visit, and how many seconds the page has been on screen. Nothing
   says who the visitor is. One count goes on arrival and an updated one each time the page is put away, so the largest
   number of seconds for a visit is how long it lasted. The number lives in session storage, which the browser forgets when
   the tab closes. Not counted: robots, copies of the site on other addresses, and browsers that ask not to be tracked. */
(function () {
  const F = CONFIG.VISITS,
    IDLE = 120000, /* a page nobody has touched for two minutes is no longer being read */
    MOST = 60; /* messages from one page, however often it is put away and brought back */
  if (!/^(www\.)?evingo\.ca$/.test(location.hostname) || ROOT.classList.contains("framed")) return;
  if (navigator.webdriver || navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  if (!window.crypto || !crypto.getRandomValues) return;
  let id = "", /* starts with a letter, so the Sheet never takes it for a sum */
    shown = false, /* a page opened out of sight is a visit only once it has been seen */
    spent = 0, /* milliseconds on screen so far */
    last = 0, /* when it was last added to; 0 while the page is out of sight */
    told = -1,
    sends = 0;
  try {
    const m = /^(v[0-9a-f]{16}):(\d{1,9})$/.exec(sessionStorage.getItem("evingo-visit") || "");
    if (m) {
      id = m[1];
      spent = +m[2];
      told = Math.round(spent / 1000);
    }
  } catch (e) {
    /* private mode: every page counts as a visit of its own */
  }
  if (!id) id = "v" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, "0")).join("");
  function add() {
    if (!last) return;
    const now = performance.now();
    spent += Math.min(now - last, IDLE);
    last = now;
  }
  function tell() {
    if (!shown) return;
    const s = Math.round(spent / 1000);
    try {
      sessionStorage.setItem("evingo-visit", id + ":" + Math.round(spent));
    } catch (e) {
      /* private mode */
    }
    if (s <= told || sends >= MOST) return;
    told = s;
    sends++;
    const b = new URLSearchParams();
    b.append(F.fields.visit, id);
    b.append(F.fields.seconds, String(s));
    fetch("https://docs.google.com/forms/d/e/" + F.id + "/formResponse", {
      method: "POST",
      mode: "no-cors",
      body: b,
      referrerPolicy: "no-referrer",
      credentials: "omit",
      keepalive: true, /* still sent as the page closes */
    }).catch(() => {}); /* a count that is lost is only a count */
  }
  function seen() {
    if (document.visibilityState === "visible") {
      if (last) return;
      shown = true;
      last = performance.now();
      tell(); /* the arrival; after that there is nothing new to say yet */
    } else {
      add();
      last = 0;
      tell();
    }
  }
  document.addEventListener("visibilitychange", seen);
  addEventListener("pagehide", () => {
    add();
    last = 0;
    tell();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) seen();
  });
  ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"].forEach((t) => addEventListener(t, add, { passive: true }));
  seen();
})();

/* ---------- Reduced motion, followed live: switching it on mid-visit stops the scroll-driven motion and smooth scrolling ---------- */
(function () {
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const apply = () => {
    REDUCED = mq.matches;
    ROOT.classList.toggle("reduced", REDUCED);
    if (REDUCED) {
      Q.smooth = false;
      if (lenis) {
        delLoop(lenisRaf);
        lenis.destroy();
        lenis = null;
      }
      if (TEAMART) TEAMART.still();
    }
    heroLayout();
    onScroll();
  };
  if (mq.addEventListener) mq.addEventListener("change", apply);
})();
