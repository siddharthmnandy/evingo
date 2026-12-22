"use strict";
/* ============================================================
   Evingo site script. No dependencies besides Lenis (smooth scroll).
   ============================================================ */

/* ---------- Settings ---------- */
const CONFIG = Object.freeze({
  /* Signups are emailed through FormSubmit. After confirming the first email, replace
     EMAIL_TARGET with the random alias FormSubmit sends, to keep the address out of the code. */
  EMAIL_TARGET: ["siddharthmnandy", "gmail.com"].join("@"),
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
});

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ROOT = document.documentElement;
/* reduced motion is read at load and followed live (the listener is near the end of this file) */
let REDUCED = ROOT.classList.contains("reduced");
/* sections only pin on windows wide and tall enough to show all of their content (matches style.css) */
const PIN = matchMedia("(min-width:980.02px) and (min-height:639.02px)");
/* empty stretch under each pinned section, in window heights (padding-bottom in style.css) */
const REST = 0.08;
const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
  Q.smooth = TIER === 2 && !REDUCED;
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
if (!location.hash) scrollTo(0, 0);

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

/* ---------- Intro: the unit opens ----------
   A short film (img/unit/open.*, rendered from the same 3D model): the ring lights up in the dark, Eva answers, the box
   opens and each part is named as it lifts out, then it snaps shut. The last frame is the still in #inLit, which glides
   into its place in the hero and stays there. */
let introResolve;
const INTRO = new Promise((r) => {
  introResolve = r;
});
(function () {
  const intro = $("#intro");
  let done = false;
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
    [$("#nav"), $(".hx-peek"), $(".hx-spec"), $(".hx-journey")].forEach((el, i) =>
      rise(el, d0 + i * 110, i ? 24 : 0, 800),
    );
  const revealHero = (d0) => {
    $$("#h1 > span").forEach((s, i) => rise(s, d0 + 120 + i * 140, 34, 1100, true));
    rise($(".hero .lede"), d0 + 600, 20, 900);
    rise($(".hero .ctas"), d0 + 720, 20, 900);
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
    litImg = $("#inLit"),
    bg = $("#inBg"),
    say = $("#inSay"),
    skipB = $("#introSkip"),
    list = $("#inList"),
    items = $$("li", list);
  const SOFT = "cubic-bezier(.45,.05,.35,1)",
    GLIDE = "cubic-bezier(.6,0,.15,1)",
    OUT = "cubic-bezier(.2,.7,.2,1)";
  const go = (el, kf, duration, delay, easing) =>
    el.animate(kf, { duration, delay: delay || 0, easing: easing || SOFT, fill: "both" });
  /* seconds into the film: when each part starts to lift, when the list clears, when the closed unit takes over */
  const LIFTS = [1.18, 1.36, 1.52, 1.68, 1.84, 1.98, 2.12],
    CLEAR = 2.92,
    HANDOVER = 3.77;
  let leaving = false,
    rolling = false,
    timer = 0,
    guard = setTimeout(finish, 9000);
  items.forEach((li, i) => li.style.setProperty("--i", i));
  function roll() {
    if (leaving || done || timer) return;
    const t = film.currentTime;
    say.classList.toggle("on", t > 0.32 && t < 0.98);
    items.forEach((li, i) => li.classList.toggle("on", t >= LIFTS[i]));
    list.classList.toggle("off", t >= CLEAR);
    if (film.ended || t >= HANDOVER) {
      fly.style.opacity = "1";
      leave();
      return;
    }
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
    rolling = true;
    if (!bg.style.background) matchBlack();
    film.style.opacity = "1";
    go(film, [{ opacity: 0 }, { opacity: 1 }], 380);
    roll();
  }
  /* no video (blocked, slow or unsupported): the closed unit simply fades up, says hello and moves on */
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
    list.classList.add("off");
    say.classList.remove("on");
    film.pause();
    go(film, [{ opacity: 0 }], rolling ? 90 : 1);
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
    go(bg, [{ opacity: 1 }, { opacity: 0 }], 850, 50);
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
        1150,
        0,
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
      1150,
      0,
      GLIDE,
    );
    /* the page settles in underneath: the pieces clear of the unit while it lands, the headline once it has landed */
    settleRest(260);
    revealHero(seen ? 1080 : 420);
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
  /* skipping never cuts: the film fades to the closed unit, which then glides in as usual */
  const skip = () => {
    if (leaving || done || timer) return;
    go(film, [{ opacity: 0 }], 220);
    go(fly, [{ opacity: 0 }, { opacity: 1 }], 220);
    list.classList.add("off");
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
  addEventListener("resize", () => {
    if (leaving) finish();
  });
  const onKey = (e) => {
    if (done) {
      removeEventListener("keydown", onKey);
      return;
    }
    if ([" ", "PageDown", "PageUp", "End", "Home", "ArrowDown", "ArrowUp"].includes(e.key)) e.preventDefault();
    skip();
  };
  addEventListener("keydown", onKey);
  /* if the film can't play through within 1.5 s, the intro uses the still instead, so the headline is never held up */
  const gaveUp = new Promise((r) => setTimeout(() => r(false), 1500));
  /* the sharp film for big or dense screens, a lighter one for phones; H.264 first because nearly every device decodes it in hardware */
  const NET = NAVI.connection || {},
    slow = SAVE || /2g|3g/.test(NET.effectiveType || ""),
    need = $(".in-set").offsetWidth * Math.min(window.devicePixelRatio || 1, 2);
  const big =
      need > 900 && Math.min(screen.width, screen.height) > 500 && MEM > 2 && CORES > 2 && (NET.downlink || 10) >= 5,
    type = film.canPlayType('video/mp4; codecs="avc1.64002A"') ? "mp4" : "webm";
  if (slow) {
    Promise.race([litImg.decode(), new Promise((_, no) => setTimeout(no, 4000))]).then(plain, () => {
      if (!leaving && !timer) finish();
    });
    return;
  }
  const early = film.hasAttribute("data-early"); /* js/film.js already chose the film and started the download */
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
    if (early && film.readyState > 0 && film.networkState === HTMLMediaElement.NETWORK_IDLE)
      film.play().then(
        () => r(true),
        () => r(false),
      );
  });
  if (!early) {
    film.preload = "auto";
    film.muted = true;
    film.src = "img/unit/open" + (big ? "" : "-s") + "." + type + "?v=2"; /* v=2: re-encoded, about 60% smaller */
    film.load();
  }
  Promise.all([Promise.race([loaded, gaveUp]), litImg.decode().catch(() => {})]).then(([ok]) => {
    if (done || leaving || timer) return;
    if (!ok) {
      plain();
      return;
    }
    matchBlack();
    film.play().then(play, plain);
  });
})();

/* ---------- Smooth scroll on capable devices ---------- */
let lenis = null;
function lenisRaf(t) {
  if (lenis) lenis.raf(t);
}
/* the smooth-scroll script is only downloaded on the top quality tier */
addEventListener("load", () =>
  INTRO.then(() => {
    if (!Q.smooth) return;
    const sc = document.createElement("script");
    sc.src = "js/lenis.min.js?v=44dcd10f";
    sc.onload = () => {
      if (Q.smooth && window.Lenis && !lenis) {
        lenis = new window.Lenis({ lerp: 0.09 });
        addLoop(lenisRaf);
      }
    };
    document.head.appendChild(sc);
  }),
);
TIER_CBS.push(() => {
  if (!Q.smooth && lenis) {
    delLoop(lenisRaf);
    lenis.destroy();
    lenis = null;
  }
});
function goTo(sel) {
  const el = $(sel);
  if (!el) return;
  const h = $("h1,h2", el) || el;
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
  toY(topOf(el) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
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
function setMenu(open) {
  clearTimeout(menuT);
  if (open && drawer.hidden) {
    drawer.hidden = false;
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
  if (MBAR) MBAR.el.inert = open || !MBAR.on;
  if (open)
    menuT = setTimeout(() => {
      const a = $("a", drawer);
      if (a) a.focus({ preventScroll: true });
    }, 400);
}
menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
    setMenu(false);
    menuBtn.focus();
  }
});
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener("click", (e) => {
    const h = a.getAttribute("href");
    if (!h || h.length < 2 || !/^#[a-z][\w-]*$/i.test(h)) return;
    e.preventDefault();
    const was = document.body.classList.contains("menu-open");
    setMenu(false);
    if (a.dataset.mode) presetMode(a.dataset.mode);
    setTimeout(() => goTo(h), was ? 450 : 0);
  }),
);

/* ---------- The phone test: ten calls ring one after another as you scroll ---------- */
const callCount = $("#callCount"),
  odo = $("#odo"),
  calls = $$("#calls li"),
  phoneShot = $("#phoneShot"),
  callsKey = $("#callsKey"),
  probSec = $("#problem");
const ANSWERED = new Set([1, 6]),
  SEG = 0.085,
  START = 0.06;
let lastLog = "";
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
    }, 1000);
    return;
  }
  if (done >= 10) {
    phChip.className = "ph-chip miss";
    label.textContent = "8 of 10 never picked up";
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
function renderProblem(r, vh) {
  const wide = PIN.matches;
  const p = wide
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
  odo.style.transform = "translateY(" + -missed + "em)";
  const placed = Math.min(10, Math.max(done, ringing + 1));
  callCount.textContent = "Calls placed " + String(placed).padStart(2, "0") + " of 10";
  callsKey.textContent =
    ringing >= 0
      ? "Dialing clinic " + String(ringing + 1).padStart(2, "0")
      : placed >= 10
        ? "Two answered, eight rang out or went to voicemail"
        : placed
          ? "Next call"
          : "Dialing clinic 01";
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
  let ly = [],
    lastSep = 0;
  const api = {
    mob: false,
    set(sep) {
      lastSep = sep;
      scene.style.setProperty("--tag", clamp((sep - 0.55) / 0.3, 0, 1).toFixed(2));
      ly.forEach((el, i) => {
        const p = PARTS[i],
          u = clamp((sep - (LAG[p.part] || 0)) / 0.55, 0, 1),
          k = 1 - Math.pow(1 - u, 3);
        el.style.transform =
          "translate3d(" +
          (((p.across * k) / VW) * 100).toFixed(2) +
          "%," +
          (((-p.up * k) / VH) * 100).toFixed(2) +
          "%,0)";
      });
    },
  };
  function focus(part) {
    scene.classList.toggle("focus", !!part);
    ly.forEach((el, i) => el.classList.toggle("hl", PARTS[i].part === part));
  }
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
    $$("#parts li").forEach((li) => {
      li.addEventListener("pointerenter", () => focus(li.dataset.l));
      li.addEventListener("pointerleave", () => focus(""));
    });
    api.set(lastSep);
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
  function pick(i) {
    if (i === cur) return;
    cur = i;
    caps.forEach((o, k) => o.classList.toggle("act", k === i));
    screens.forEach((m, k) => m.classList.toggle("on", k === i));
  }
  const side = () => shot.offsetLeft > caps[0].offsetWidth / 2; /* the screen sits beside the list, not above it */
  const range = (vh) => sec.offsetHeight - vh * 1.04;
  caps.forEach((c, i) =>
    $("button", c).addEventListener("click", () => {
      const vh = innerHeight;
      if (PIN.matches) toY(topOf(sec) + ((i + 0.45) / n) * range(vh));
      else toY(topOf(c) - (side() ? vh * 0.3 : shot.offsetHeight + 102));
    }),
  );
  const syncAria = () =>
    caps.forEach((c, i) => $("button", c).setAttribute("aria-expanded", String(!PIN.matches || i === cur)));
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
   races out from that pillar across the field; and as the section leaves, the pillars grow and wash to paper, so the
   dark tile hands over to the light sign-up tile below. Drawn once as SVG (no image file). Reduced motion: the
   finished skyline, still. ---------- */
const TEAMART = (function () {
  const host = $("#teamArt");
  if (!host) return null;
  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const COLS = 28, ROWS = 7, S = 40, A = 0.8, DX = 0.55, DY = 0.32;
  const P = (x, y, z) => (x * S + y * S * DX).toFixed(1) + "," + (-y * S * DY - z).toFixed(1);
  const cols = [];
  let ready = false, lastKey = -1;
  function build() {
    /* a small fixed hash, so the field looks the same on every visit */
    const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    /* a phrase: bursts of speech with short pauses, loudest in the middle */
    const env = (i, j) => {
      const t = i / (COLS - 1);
      const words = Math.pow(Math.abs(Math.sin(t * Math.PI * 3.6 + 0.35 + j * 0.22)), 0.85);
      return (0.22 + 0.78 * Math.sin(t * Math.PI)) * words;
    };
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++) {
        const fade = 1 - j / (ROWS + 0.5);
        cols.push({ i, j, H: S * (0.3 + 9.5 * env(i, j) * fade * (0.78 + 0.22 * hash(i, j))), h: -1, st: "" });
      }
    const lit = cols.filter((c) => c.j === 0).reduce((m, c) => (c.H > m.H ? c : m));
    /* distance from the answering pillar, 0 to 1: the order things happen in */
    const far = Math.max(...cols.map((c) => Math.hypot(c.i - lit.i, (c.j - lit.j) * 1.6)));
    cols.forEach((c) => { c.d = Math.hypot(c.i - lit.i, (c.j - lit.j) * 1.6) / far; c.lit = c === lit; });
    const maxH = Math.max(...cols.map((c) => c.H * 1.12 + c.j * S * DY));
    const W = COLS * S + ROWS * S * DX;
    const svg = el("svg", { viewBox: [-S, -maxH - S, W + 2 * S, maxH + 1.5 * S].join(" "), preserveAspectRatio: "xMidYMax slice", focusable: "false" });
    const defs = el("defs", {}, svg);
    /* the marks shuttering boards leave in poured concrete: level on the front faces, receding on the sides */
    [["boardF", "", "#22282C", "#2C3338"], ["boardS", "skewY(-30)", "#15191C", "#1D2226"], ["boardFT", "", "#0E3A40", "#13474E"],
     ["boardST", "skewY(-30)", "#0A2A2F", "#0E3238"], ["boardFW", "", "#DCE1E2", "#CDD3D5"], ["boardSW", "skewY(-30)", "#B8C0C3", "#AEB6B9"]].forEach(([id, tf, base, line]) => {
      const p = el("pattern", { id, width: 40, height: 8, patternUnits: "userSpaceOnUse" }, defs);
      if (tf) p.setAttribute("patternTransform", tf);
      el("rect", { width: 40, height: 8, fill: base }, p);
      el("rect", { y: 7.2, width: 40, height: 0.8, fill: line }, p);
    });
    const g = el("g", {}, svg);
    cols
      .slice()
      .sort((p, q) => q.j - p.j || p.i - q.i)
      .forEach((c) => {
        c.g = el("g", { class: "mono" }, g);
        c.side = el("polygon", { class: "ms" }, c.g);
        c.top = el("polygon", { class: "mt" + (c.lit ? " lit" : "") }, c.g);
        c.front = el("polygon", { class: "mf" }, c.g);
      });
    host.appendChild(svg);
    ready = true;
    render(REDUCED ? null : teamSecBox(), innerHeight);
  }
  const teamSecBox = () => host.getBoundingClientRect();
  const backOut = (t) => { const k = 1.70158; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); };
  function shape(c, h) {
    if (Math.abs(h - c.h) < 0.5) return;
    c.h = h;
    const { i: x, j: y } = c, a = A;
    c.side.setAttribute("points", [P(x + a, y, 0), P(x + a, y + a, 0), P(x + a, y + a, h), P(x + a, y, h)].join(" "));
    c.top.setAttribute("points", [P(x, y, h), P(x + a, y, h), P(x + a, y + a, h), P(x, y + a, h)].join(" "));
    c.front.setAttribute("points", [P(x, y, 0), P(x + a, y, 0), P(x + a, y, h), P(x, y, h)].join(" "));
  }
  /* r: the skyline's box (read by onScroll before anything writes), or null for the finished, still state.
     Two stretches of scroll: coming in (its top enters the window, until its bottom reaches the window's bottom) the
     pillars rise and the teal spreads, peaking exactly as the section's end arrives; going on, they wash to paper and
     sink, the whole field sliding down with the reader. */
  let lastShift = "";
  function render(r, vh) {
    if (!ready) return;
    let inP = 1, outP = 0; /* the finished skyline: risen, teal spread */
    if (r && !REDUCED) {
      if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
      inP = clamp((vh - r.top) / r.height, 0, 1);
      outP = clamp((vh - r.bottom) / (vh * 0.75), 0, 1);
    }
    const key = ((inP * 300) | 0) + ":" + ((outP * 300) | 0);
    if (key === lastKey) return;
    lastKey = key;
    const rise = clamp(inP / 0.8, 0, 1), spread = clamp((inP - 0.55) / 0.4, 0, 1), sink = outP * outP * (3 - 2 * outP);
    cols.forEach((c) => {
      const t = clamp(rise * 1.7 - c.d * 0.7, 0, 1);
      shape(c, c.H * (t <= 0 ? 0.02 : backOut(t)) * (1 - 0.88 * sink));
      const st = outP * 1.3 - 0.04 > c.d + (c.j / ROWS) * 0.15 ? "w" : spread * 1.15 > c.d ? "t" : "";
      if (st !== c.st) { c.st = st; c.g.setAttribute("class", "mono" + (st ? " " + st : "")); }
    });
    /* moving down with the reader while it sinks */
    const shift = r && !REDUCED ? (Math.max(0, vh - r.bottom) * 0.85 * sink).toFixed(1) : "0";
    if (shift !== lastShift) { lastShift = shift; host.style.transform = shift === "0" ? "" : "translateY(" + shift + "px)"; }
  }
  lazy(host, build, "900px 0px");
  return { render, get ready() { return ready; } };
})();

/* ---------- Investors: a firm handshake, drawn as a 3D technical sketch in the site's ink and paper. Two dark suit
   sleeves with white cuffs (one teal cufflink) slide in from the sides as the section scrolls into view, the fingers
   close into a firm grip, it shakes, then lets go and the hands slide back out. A tiny 3D renderer: boxes and
   cylinders, painter's sort, hatching for shade. Reduced motion: the clasp, still. ---------- */
const SHAKE = (function () {
  const host = $("#shake");
  if (!host) return null;
  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  /* --- 3x4 matrices: [r00,r01,r02,tx, r10,r11,r12,ty, r20,r21,r22,tz] --- */
  const mul = (a, b) => {
    const o = new Array(12);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c];
      o[r * 4 + 3] = a[r * 4] * b[3] + a[r * 4 + 1] * b[7] + a[r * 4 + 2] * b[11] + a[r * 4 + 3];
    }
    return o;
  };
  const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
  const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
  const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
  const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
  const ap = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[3], m[4] * v[0] + m[5] * v[1] + m[6] * v[2] + m[7], m[8] * v[0] + m[9] * v[1] + m[10] * v[2] + m[11]];
  /* --- meshes in local space --- */
  const box = (x0, x1, y0, y1, z0, z1) => ({
    v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]],
  });
  /* a cylinder along x, from x0 to x1, around (cy, cz) */
  const cyl = (x0, x1, r, n, cy, cz) => {
    const v = [], f = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; v.push([x0, cy + r * Math.cos(a), cz + r * Math.sin(a)], [x1, cy + r * Math.cos(a), cz + r * Math.sin(a)]); }
    for (let k = 0; k < n; k++) { const a = 2 * k, b = 2 * ((k + 1) % n); f.push([a, b, b + 1, a + 1]); }
    f.push(Array.from({ length: n }, (_, k) => 2 * (n - 1 - k)), Array.from({ length: n }, (_, k) => 2 * k + 1));
    return { v, f };
  };
  /* a prism along x with a rounded-rectangle section (h tall, d deep, corner r), tapering by k toward x1 */
  const slab = (x0, x1, y0, y1, d, r, k) => {
    const cy = (y0 + y1) / 2, hy = (y1 - y0) / 2 - r, hz = d / 2 - r;
    const pts = [];
    for (let q = 0; q < 4; q++) for (let s = 0; s <= 3; s++) {
      const a = (q * Math.PI) / 2 + (s / 3) * (Math.PI / 2);
      pts.push([cy + (Math.sin(a) >= 0 ? hy : -hy) + r * Math.sin(a), (Math.cos(a) >= 0 ? hz : -hz) + r * Math.cos(a)]);
    }
    const v = [], f = [], n = pts.length;
    pts.forEach(([y, z]) => { v.push([x0, y, z], [x1, cy + (y - cy) * k, z * k]); });
    for (let i = 0; i < n; i++) { const a = 2 * i, b = 2 * ((i + 1) % n); f.push([a, a + 1, b + 1, b]); }
    f.push(Array.from({ length: n }, (_, i) => 2 * i), Array.from({ length: n }, (_, i) => 2 * (n - 1 - i) + 1));
    return { v, f };
  };
  /* --- one right hand with its sleeve: wrist at the origin, fingers along +x, thumb up, back of the hand toward +z --- */
  const FINGERS = [[0.53, 0.6, 0.58], [0.15, 0.64, 0.62], [-0.23, 0.6, 0.58], [-0.6, 0.5, 0.48]]; /* y, first and second segment */
  function hand(world, grip, out) {
    const push = (mesh, m, mat) => out.push({ mesh, m, mat });
    push(cyl(-9, -0.74, 0.76, 18, -0.08, 0), world, "sleeve");
    push(cyl(-0.98, -0.22, 0.6, 18, -0.08, 0), world, "cuff");
    push(cyl(-0.32, 0.25, 0.44, 12, -0.06, 0), world, "skin");
    push(slab(0, 1.62, -0.84, 0.74, 0.62, 0.22, 0.94), world, "skin");
    FINGERS.forEach(([y, l1, l2], k) => {
      const c1 = grip * (1.25 + k * 0.05), c2 = grip * 1.15;
      const j1 = mul(world, mul(T(1.62, y, 0), RY(c1)));
      push(cyl(0, l1, 0.185, 9, 0, 0), j1, "skin");
      push(cyl(0, l2, 0.17, 9, 0, 0), mul(j1, mul(T(l1, 0, 0), RY(c2))), "skin");
    });
    const t1 = mul(world, mul(T(0.45, 0.7, -0.02), mul(RZ(0.55 - grip * 0.25), RY(grip * 0.35))));
    push(cyl(0, 0.8, 0.21, 9, 0, 0), t1, "skin");
    push(cyl(0, 0.62, 0.19, 9, 0, 0), mul(t1, mul(T(0.8, 0, 0), mul(RZ(-0.35 - grip * 0.45), RY(grip * 0.5)))), "skin");
    out.push({ link: ap(world, [-0.6, -0.08, 0.61]) });
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  /* p: 0 as the section enters, 0.5 in the middle, 1 as it leaves */
  function scene(p) {
    const enter = smooth(clamp(p / 0.34, 0, 1)), leave = smooth(clamp((p - 0.7) / 0.3, 0, 1));
    const grip = 0.92 * smooth(clamp((p - 0.27) / 0.13, 0, 1)) * (1 - smooth(clamp((p - 0.62) / 0.08, 0, 1)));
    const sp = clamp((p - 0.42) / 0.2, 0, 1), shake = 0.3 * Math.sin(sp * Math.PI * 6) * Math.sin(sp * Math.PI);
    /* like a handshake in a film: both forearms come down from the shoulders, out of frame, and meet low in the middle;
       the hands arrive and leave along their own forearms */
    const gap = 6.5 * (1 - enter) + 6.5 * leave, tilt = -0.52, ca = Math.cos(tilt), sa = Math.sin(tilt);
    const parts = [];
    hand(mul(T(-0.78 * ca - gap * ca, -1.1 - 0.78 * sa * -1 - gap * sa + shake, 0.33), RZ(tilt + shake * 0.06)), grip, parts);
    hand(mul(T(0.78 * ca + gap * ca, -1.1 - 0.78 * sa * -1 - gap * sa + shake, -0.33), mul(RY(Math.PI), RZ(tilt - shake * 0.06))), grip, parts);
    return { parts, yaw: 0.14 - 0.2 * p, pitch: -0.12 };
  }
  /* --- rendering --- */
  const D = 15, F = 2300, L = (() => { const v = [-0.45, 0.72, 0.55], n = Math.hypot(...v); return v.map((x) => x / n); })();
  let svg, layer, pool = [], links = [], ready = false, lastKey = -1;
  function build() {
    svg = el("svg", { viewBox: "-640 -300 1280 600", focusable: "false" });
    const defs = el("defs", {}, svg);
    /* hatching: single for half-shade, cross for shadow; a fine twill for the suit cloth */
    const hatch = (id, bg, line, w, cross, angle) => {
      const p = el("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(" + angle + ")" }, defs);
      el("rect", { width: 6, height: 6, fill: bg }, p);
      el("rect", { width: 6, height: w, fill: line }, p);
      if (cross) el("rect", { width: w, height: 6, fill: line }, p);
    };
    hatch("hk1", "#F4F6F6", "#3A4247", 0.7, false, 45);
    hatch("hk2", "#E6EAEB", "#1A1F23", 0.8, true, 45);
    hatch("hs", "#1A1F23", "#2E353A", 0.7, false, -50);
    layer = el("g", { "stroke-linejoin": "round" }, svg);
    host.appendChild(svg);
    ready = true;
    render(REDUCED ? null : host.getBoundingClientRect(), innerHeight);
  }
  function draw(p) {
    const { parts, yaw, pitch } = scene(p);
    const cam = mul(RX(-pitch), RY(yaw));
    const faces = [];
    links = [];
    parts.forEach((part) => {
      if (part.link) { links.push(ap(cam, part.link)); return; }
      const m = mul(cam, part.m), vs = part.mesh.v.map((v) => ap(m, v));
      part.mesh.f.forEach((idx) => {
        const a = vs[idx[0]], b = vs[idx[1]], c = vs[idx[2]];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const nl = Math.hypot(...n) || 1;
        n = n.map((x) => x / nl);
        if (n[0] * -a[0] + n[1] * -a[1] + n[2] * (D - a[2]) <= 0) return; /* facing away */
        let z = 0;
        const pts = idx.map((i) => { const v = vs[i], k = F / (D - v[2]); z += v[2]; return (v[0] * k).toFixed(1) + "," + (-v[1] * k).toFixed(1); });
        faces.push({ pts: pts.join(" "), z: z / idx.length, b: n[0] * L[0] + n[1] * L[1] + n[2] * L[2], mat: part.mat });
      });
    });
    faces.sort((p1, p2) => p1.z - p2.z);
    faces.forEach((fc, k) => {
      let poly = pool[k];
      if (!poly) poly = pool[k] = el("polygon", { "vector-effect": "non-scaling-stroke" }, layer);
      let fill, stroke = "#0D1012", sw = "1.1";
      if (fc.mat === "skin") fill = fc.b > 0.5 ? "#FAFBFB" : fc.b > 0.12 ? "url(#hk1)" : "url(#hk2)";
      else if (fc.mat === "cuff") { fill = fc.b > 0.25 ? "#FFFFFF" : "url(#hk1)"; stroke = "#9AA2A7"; sw = "0.6"; }
      else { fill = fc.b > 0.45 ? "#2A3136" : fc.b > 0.05 ? "url(#hs)" : "#0D1012"; stroke = "#0D1012"; sw = "0.6"; }
      poly.setAttribute("points", fc.pts);
      poly.setAttribute("fill", fill);
      poly.setAttribute("stroke", stroke);
      poly.setAttribute("stroke-width", sw);
      poly.removeAttribute("display");
    });
    for (let k = faces.length; k < pool.length; k++) pool[k].setAttribute("display", "none");
    /* the teal cufflink, only on a cuff that faces us */
    links.forEach((v, k) => {
      let c = layer.querySelectorAll(".link")[k];
      if (!c) c = el("circle", { class: "link", r: 7, fill: "#19B9CE", stroke: "#0D1012", "stroke-width": 1 }, layer);
      layer.appendChild(c);
      const s = F / (D - v[2]);
      c.setAttribute("cx", (v[0] * s).toFixed(1));
      c.setAttribute("cy", (-v[1] * s).toFixed(1));
      c.setAttribute("display", v[2] > 0.3 ? "" : "none");
    });
  }
  function render(r, vh) {
    if (!ready) return;
    let p = 0.5;
    if (r && !REDUCED) {
      if (r.bottom < -vh * 0.3 || r.top > vh * 1.3) return;
      p = clamp((vh - r.top) / (r.height + vh), 0, 1);
    } else p = 0.41; /* the firm grip, still */
    const key = (p * 600) | 0;
    if (key === lastKey) return;
    lastKey = key;
    draw(p);
  }
  lazy(host, build, "800px 0px");
  return { render, get ready() { return ready; } };
})();

/* ---------- Menu previews ---------- */
const dwPanes = $$("#dwPv .pane");
function dwShow(i) {
  dwPanes.forEach((p, k) => p.classList.toggle("on", k === i));
}
$$(".dw-list a").forEach((a) => {
  const i = +a.dataset.pv;
  a.addEventListener("pointerenter", () => dwShow(i));
  a.addEventListener("focus", () => dwShow(i));
});
dwShow(0);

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
/* the phones-only "Book a pilot" bar: shown once the hero has gone, hidden again near the sign-up form */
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
      im.srcset = "img/unit/" + base + "-s.webp 960w, img/unit/" + base + ".webp 1712w";
      im.src = "img/unit/" + base + "-s.webp";
      return im;
    };
  huRing = mk("hu-rg", "on-ring");
  bob.prepend(huRing);
  bob.prepend(mk("hu-dk", "on-dark"));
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
  ROOT.classList.toggle("travel", HU.travel);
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
    HU.sy - innerHeight / 2,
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
  heroLayout();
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
  const vh = innerHeight,
    wide = PIN.matches,
    sy = scrollY;
  computeStages(vh);
  const heroR = hero.getBoundingClientRect(),
    probR = probSec.getBoundingClientRect(),
    ur = UNIT && wide && !REDUCED ? unitSec.getBoundingClientRect() : null;
  const joinR = MBAR ? joinSec.getBoundingClientRect() : null;
  const teamR = TEAMART && TEAMART.ready ? teamArt.getBoundingClientRect() : null;
  const shakeR = SHAKE && SHAKE.ready ? shakeEl.getBoundingClientRect() : null;
  FEAT.render(vh); /* measures before anything below writes to the page, so no layout is forced mid-frame */
  nav.classList.toggle("solid", sy > 40);
  if (MBAR) {
    const on = MBAR_MQ.matches && heroR.bottom < 0 && joinR.top > vh * 0.6;
    if (on !== MBAR.on) {
      MBAR.on = on;
      MBAR.el.classList.toggle("show", on);
      MBAR.el.inert = !on || document.body.classList.contains("menu-open");
    }
  }
  renderHero(heroR, vh); /* keeps running past the hero, so the travelling unit always finishes fading out */
  if (probR.bottom > 0 && probR.top < vh) renderProblem(probR, vh);
  renderMonitor();
  if (teamR) TEAMART.render(teamR, vh);
  if (shakeR) SHAKE.render(shakeR, vh);
  if (UNIT) {
    if (ur) {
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
addEventListener("resize", () => {
  lastHero = -1;
  onScroll();
});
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
const LIMITS = Object.freeze({ name: 80, business: 120, city: 60, email: 120, phone: 24 });
const MODES = Object.freeze(["pilot", "wait", "investor"]);
const TYPES = Object.freeze(Array.from(form.querySelectorAll('input[name="type"]')).map((i) => i.value));
const INTERESTS = Object.freeze(Array.from(form.querySelectorAll('input[name="interest"]')).map((i) => i.value));
let MODE = "pilot",
  idx = 0,
  firstTouch = 0,
  advT = 0,
  byPointer = false;

/* Strip control, zero-width and bidirectional characters; fold look-alike Unicode forms (NFKC). */
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁯﻿]/g;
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
    if (c <= 32 || c >= 127) return false;
  }
  const at = e.indexOf("@");
  if (at < 1 || at !== e.lastIndexOf("@")) return false;
  const dom = e.slice(at + 1),
    dot = dom.lastIndexOf(".");
  return dot > 0 && dot < dom.length - 2 && dom.indexOf("..") === -1 && dom[0] !== "." && dom[0] !== "-";
}
function okPhone(p) {
  if (p.length < 7 || p.length > LIMITS.phone) return false;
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
    case "website":
      return clean($("#f-website").value, 200);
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
  $("#tkBizL").textContent = inv ? "Organisation" : "Clinic";
  $("#bizQ").textContent = inv ? "Which organisation are you with?" : "Which clinic are you with?";
  $("#contactTxt").textContent = CONTACT_TXT[MODE];
  $("#updatesRow").hidden = MODE === "wait"; /* joining the waitlist is itself a request for updates */
}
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
  nextB.textContent =
    idx === n - 1
      ? { pilot: "Request my pilot", wait: "Join the waitlist", investor: "Send to the founders" }[MODE]
      : "Next";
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
  MODE = m;
  const r = form.querySelector('input[name="mode"][value="' + m + '"]');
  if (r) r.checked = true;
  setTicket();
}
function presetMode(m) {
  const k = seq()[idx];
  setMode(m);
  show(Math.max(1, seq().indexOf(k)), false);
}
const CHECK = {
  mode: () => (val("mode") ? "" : "Pick one to continue."),
  name: () => (val("name").length >= 2 ? "" : "Please tell me your name."),
  business: () =>
    val("business").length >= 2 ? "" : MODE === "investor" ? "Which organisation is it?" : "Which clinic is it?",
  type: () => (val("type") ? "" : "Pick the closest match."),
  city: () => (val("city").length >= 2 ? "" : "Which city is it in?"),
  contact: () =>
    !okEmail(val("email"))
      ? "That email doesn't look right."
      : val("phone") && !okPhone(val("phone"))
        ? "That phone number doesn't look right."
        : "",
  interest: () => (val("interest") ? "" : "Pick one to continue."),
  consent: () => (val("consent") ? "" : "Please tick the first box so we can reply to you."),
};
function answerText(k) {
  return k === "mode"
    ? { pilot: "I run a clinic", wait: "Keep me posted", investor: "I'm an investor or partner" }[MODE]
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
  if (errLine.textContent) errLine.textContent = "";
});
/* anything that a spreadsheet would read as a formula is turned into plain text */
const cell = (s) => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);
function withTimeout(ms) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  return { signal: c.signal, done: () => clearTimeout(t) };
}
/* the founders' address, for messages that point people to email */
const MAIL = CONFIG.EMAIL_TARGET.indexOf("@") > 0 ? CONFIG.EMAIL_TARGET : "";
/* errors stay in one live region that is always rendered, so screen readers announce each new message */
function formError(msg) {
  errBox.textContent = msg;
  if (MAIL) {
    const a = document.createElement("a");
    a.className = "link";
    a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Evingo");
    a.textContent = MAIL;
    errBox.append(" ", a, ".");
  }
}
async function submit() {
  errBox.textContent = "";
  const recent = (() => {
    try {
      return Date.now() - (Number(localStorage.getItem("evingo-sent")) || 0) < 120000;
    } catch (e) {
      return false;
    }
  })();
  /* Bots: hidden field filled, or the whole conversation done in under 2.5 seconds. They get the thank-you screen and nothing is sent. */
  if (val("website") || performance.now() - firstTouch < 2500) {
    done();
    return;
  }
  /* a real person sending again within two minutes is told plainly that nothing new was sent */
  if (recent) {
    formError("You already sent this a moment ago, so we didn't send it again. To change anything, email us at");
    return;
  }
  nextB.disabled = true;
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
  b.append(F.fields.source, (location.hostname || "evingo") + " " + MODE);
  const g = withTimeout(15000),
    m = withTimeout(15000);
  /* The sheet copy is sent "no-cors", so the page can never see whether it arrived: it is a backup only, never proof of sending. */
  fetch("https://docs.google.com/forms/d/e/" + F.id + "/formResponse", {
    method: "POST",
    mode: "no-cors",
    body: b,
    signal: g.signal,
    referrerPolicy: "no-referrer",
    credentials: "omit",
  })
    .catch(() => {})
    .finally(g.done);
  let sent = false;
  try {
    const r = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(CONFIG.EMAIL_TARGET), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      signal: m.signal,
      referrerPolicy: "no-referrer",
      credentials: "omit",
      body: JSON.stringify({
        _subject: "Evingo: " + label + " from " + d.name,
        _template: "table",
        _captcha: "false",
        _replyto: d.email,
        Type: label,
        Name: d.name,
        Organisation: d.business,
        Email: d.email,
        Phone: d.phone || "Not given",
        "Clinic type": inv ? "Not asked" : d.type,
        City: inv ? "Not asked" : d.city,
        Interest: d.interest,
        "Contact about this request": "Yes",
        "Occasional updates": updates,
        Sent: new Date().toISOString(),
      }),
    });
    /* FormSubmit answers 200 with {"success":"false"} when it refuses a message, so both the status and the body must agree */
    const j = await r.json().catch(() => null);
    sent = r.ok && !!j && String(j.success) === "true";
  } catch (e) {
    sent = false;
  } finally {
    m.done();
  }
  nextB.disabled = false;
  if (sent) {
    try {
      localStorage.setItem("evingo-sent", String(Date.now()));
    } catch (e) {
      /* ignore */
    }
    done();
  } else formError("Your answers didn't reach us. Please try again in a moment, or email us at");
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
    pilot: "We'll email you to set up a quick call about a pilot at your clinic.",
    wait: "We'll email you with updates and early access as Evingo develops.",
    investor: "Siddharth and Gurangad will email you to set up a conversation.",
  }[MODE];
  s.focus({ preventScroll: true });
  s.scrollIntoView({ block: "nearest" });
}
/* The contact address is assembled at runtime so it isn't sitting in the page for scrapers. */
(function () {
  const a = $("#mailLink");
  if (a && MAIL) {
    a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Evingo");
    a.textContent = MAIL;
  }
})();
show(0, false);
setTicket();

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
    });
    call.style.setProperty("--n", n);
    call.className = "ogs-call" + (kind ? " " + kind : "");
  };
  const say = (t) => {
    live.textContent = t;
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
        say("Calls take the backup route. A backup Eva at our office answers and takes a full message.");
      });
      later(4100, () => {
        tA.classList.add("in");
        say(
          "We already know. After 3 minutes without a check-in, the Evingo team gets a text and an email, with no patient details.",
        );
      });
      later(4600, () => tB.classList.add("in"));
      later(6400, () => {
        at(2, "ring");
        say("If the backup can't answer either, your front desk rings for 20 seconds.");
      });
      later(8000, () => {
        at(3, "ring");
        say("Still no answer? The caller reaches your clinic's own voicemail, where your staff already look.");
      });
    } else {
      tA.classList.remove("in");
      tB.classList.remove("in");
      say("Plugging back in.");
      setBusy(true);
      later(1150, () => setBusy(false));
      powerOn(() => {
        at(0, "");
        say("The unit is back. Messages from the backup are synced to it, encrypted, and deleted from the backup.");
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

/* ---------- Buttons: a few pixels of pull toward the pointer, and the teal fill starts where the pointer comes in,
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
    b.addEventListener("pointermove", (e) => {
      const r = at(e),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5;
      b.style.translate = (x * 10).toFixed(1) + "px " + (y * 7).toFixed(1) + "px";
    });
    b.addEventListener("pointerleave", (e) => {
      at(e);
      b.style.translate = "";
    });
  });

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
    }
    heroLayout();
    onScroll();
  };
  if (mq.addEventListener) mq.addEventListener("change", apply);
})();
