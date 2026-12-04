"use strict";
/* ============================================================
   Evingo site script. No dependencies besides Lenis (smooth scroll).
   ============================================================ */

/* ---------- Settings ---------- */
const CONFIG = Object.freeze({
  /* Team photo: add the file to the repo (e.g. team.jpg) and put its name here. */
  TEAM_PHOTO: "",
  /* Signups are emailed through FormSubmit. After confirming the first email, replace
     EMAIL_TARGET with the random alias FormSubmit sends, to keep the address out of the code. */
  EMAIL_TARGET: ["siddharthmnandy", "gmail.com"].join("@"),
  GOOGLE_FORM: Object.freeze({
    id: "1FAIpQLSeXimiAcKZsenk4PeEplohexuXODkj95E4efXTi8zqCt4tkGw",
    fields: Object.freeze({ name: "entry.984918207", business: "entry.28966049", email: "entry.1706403641", type: "entry.1855342977", city: "entry.1812042633", phone: "entry.1834278070", interest: "entry.363827994", consent: "entry.994563933", source: "entry.434184316" })
  })
});
const LOGO = {"g":[["M948.2 1136.7L912.0 1100.5L912.0 933.0L912.0 765.6L948.2 729.3L984.5 693.0L1176.2 693.0L1368.0 693.0L1368.0 693.5L1368.0 694.0L1344.3 729.5L1320.7 765.0L1164.6 765.2L1008.5 765.5L1008.2 831.2L1008.0 897.0L1104.3 897.0L1200.5 897.0L1218.5 915.0L1236.5 933.0L1218.5 951.0L1200.5 969.0L1104.5 969.2L1008.5 969.5L1008.2 1035.2L1008.0 1101.0L1164.2 1101.2L1320.5 1101.5L1343.3 1135.5L1366.1 1169.5L1367.1 1171.2L1368.1 1173.0L1176.3 1173.0L984.5 1173.0L948.2 1136.7Z",false],["M1275.0 991.8L1275.0 990.5L1303.7 961.8L1332.5 933.0L1303.7 904.2L1275.0 875.5L1275.0 874.2L1275.0 873.0L1297.7 873.0L1320.4 873.0L1350.2 902.7L1380.0 932.5L1379.7 933.3L1379.5 934.0L1350.0 963.5L1320.5 993.0L1297.8 993.0L1275.0 993.0L1275.0 991.8Z",true]]};

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ROOT = document.documentElement;
const REDUCED = ROOT.classList.contains("reduced");
const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const debounce = (f, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(f, ms); }; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2500 }) : f => setTimeout(f, 200);
/* heavy pieces are built once: either when they come near the screen, or earlier in idle time after the intro */
const LAZY = [];
function lazy(el, fn, margin) {
  if (!el) return; let done = false;
  const run = () => { if (done) return; done = true; o.disconnect(); fn(); };
  const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) run(); }, { rootMargin: margin || "1200px 0px" }); o.observe(el);
  LAZY.push(run);
}

/* ---------- Quality tiers: 2 full, 1 lighter, 0 minimal. Lowered live if frames get slow. ---------- */
const NAVI = navigator, MEM = NAVI.deviceMemory || 8, CORES = NAVI.hardwareConcurrency || 8, SAVE = !!(NAVI.connection && NAVI.connection.saveData);
let TIER = (REDUCED || SAVE || MEM <= 2 || CORES <= 2) ? 0 : ((MEM <= 4 || CORES <= 4 || !FINE || innerWidth < 760) ? 1 : 2);
try { const q = new URLSearchParams(location.search).get("quality"); if (q === "low" || q === "mid" || q === "high") TIER = { low: 0, mid: 1, high: 2 }[q]; } catch (e) { /* ignore */ }
const Q = {}, TIER_CBS = [];
function applyTier() {
  Q.dpr = [1, 1.5, 1.75][TIER]; Q.fx = [.6, .8, 1][TIER]; Q.parts = [500, 1200, 2800][TIER]; Q.flow = [140, 300, 560][TIER];
  Q.boil = false; Q.kinetic = TIER === 2 && FINE && !REDUCED; Q.smooth = TIER === 2 && !REDUCED;
  ROOT.dataset.tier = TIER; ROOT.classList.toggle("boil", Q.boil);
}
applyTier();
function downgrade() { if (TIER === 0) return; TIER--; applyTier(); TIER_CBS.forEach(f => { try { f(); } catch (e) { /* keep going */ } }); }

/* ---------- One shared animation loop; effects join it only while visible ---------- */
const LOOPS = new Set(); let running = false, gLast = 0, gS = [], gArmed = false;
function tick(t) { if (document.hidden || !LOOPS.size) { running = false; gLast = 0; return; } LOOPS.forEach(f => f(t)); govern(t); requestAnimationFrame(tick); }
function addLoop(f) { LOOPS.add(f); if (!running) { running = true; gLast = 0; requestAnimationFrame(tick); } }
function delLoop(f) { LOOPS.delete(f); }
document.addEventListener("visibilitychange", () => { if (!document.hidden && LOOPS.size && !running) { running = true; gLast = 0; requestAnimationFrame(tick); } });
function govern(t) { if (!gArmed || !gLast) { gLast = t; return; } const dt = t - gLast; gLast = t; if (dt < 200) { gS.push(dt); if (gS.length >= 120) { gS.sort((a, b) => a - b); const med = gS[60]; gS = []; if (med > 22) downgrade(); } } }
function whenVisible(el, f, margin) { if (!el) return; new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? addLoop(f) : delLoop(f))), { rootMargin: margin || "120px" }).observe(el); }
const ptr = { x: -9999, y: -9999, on: false };
addEventListener("pointermove", e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; }, { passive: true });
document.addEventListener("pointerleave", () => { ptr.on = false; ptr.x = ptr.y = -9999; });
$("#yr").textContent = new Date().getFullYear();
if (!location.hash) scrollTo(0, 0);

/* ---------- Eva, hand-drawn; the line boil only runs on Evas that are on screen ---------- */
function evaSVG() {
  /* Eva's mark: the chevron from the logo beside two voice bars */
  return '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x=".5" y=".5" width="39" height="39" fill="#0E0F12" stroke="#01A3B8"/><path d="M12 12.5l7.5 7.5-7.5 7.5" fill="none" stroke="#01A3B8" stroke-width="3" stroke-linecap="square"/><rect class="vb" x="24" y="15" width="2.4" height="10" fill="#F2F3F5"/><rect class="vb" x="29" y="12" width="2.4" height="16" fill="#F2F3F5"/></svg>';
}
const evaIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("on", e.isIntersecting)));
$$("[data-eva]").forEach(el => { el.innerHTML = evaSVG(el.dataset.eva); evaIO.observe(el); });
let EVA_TALK = false;
(function () {
  const t = $("#boilT"); let s = 1;
  setInterval(() => {
    if (!Q.boil || document.hidden) return; const on = $$(".eva.on"); if (!on.length) return;
    s = s % 7 + 1; t.setAttribute("seed", s);
    on.forEach(e => $$(".mo", e).forEach(m => m.setAttribute("transform", EVA_TALK && Math.random() > .35 ? "" : "translate(100 126) scale(1 .35) translate(-100 -126)")));
  }, TIER >= 2 ? 125 : 250);
})();

/* ---------- Intro: the logo assembles from pixels, rings, then dissolves into the page ---------- */
let introResolve; const INTRO = new Promise(r => { introResolve = r; });
const FONTS_READY = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
(function () {
  const intro = $("#intro"); if (!intro) { introResolve(); return; }
  let seen = false; try { seen = sessionStorage.getItem("evingo-intro") === "1"; } catch (e) { /* private mode */ }
  let done = false, raf = 0;
  document.body.classList.add("locked");
  const finish = () => {
    if (done) return; done = true; cancelAnimationFrame(raf);
    try { sessionStorage.setItem("evingo-intro", "1"); } catch (e) { /* ignore */ }
    document.body.classList.remove("locked"); intro.remove(); gArmed = true; introResolve();
  };
  if (REDUCED) { FONTS_READY.then(finish); return; }
  const cv = $("#introCv"), ctx = cv.getContext("2d"), tEl = $("#introT"), pctEl = $("#introPct"), bar = $("#introBar"), state = $("#introState"), nameBox = $(".intro-name"), nameEl = $("#introName"), tagEl = $("#introTag");
  const SP = seen ? 1.9 : 1, T_PULSE = 1.0, T_OPEN = 1.95, T_END = 2.8;
  const INK = "#0E0F12", WHITE = "#F2F3F5", TEAL = "#01A3B8", AQUA = "#47C9D9";
  let W, H, D, cell, cells = [], tiles = [], cx, cy, tileS, maxD, EX0 = 0, EX1 = 0;
  function layout() {
    D = Math.min(window.devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    cv.width = W * D | 0; cv.height = H * D | 0; ctx.setTransform(D, 0, 0, D, 0, 0);
    const eh = Math.min(H * .4, W * .52), rows = W < 640 ? 24 : TIER === 0 ? 26 : 32, sc = eh / 480, ew = 456 * sc, cols = Math.round(rows * 456 / 480);
    cell = eh / rows; intro.style.setProperty("--eh", eh.toFixed(0) + "px");
    const ox = (W - ew) / 2, oy = H * .44 - eh / 2;
    const off = document.createElement("canvas"); off.width = cols; off.height = rows;
    const o = off.getContext("2d", { willReadFrequently: true });
    o.setTransform(cols / 456, 0, 0, rows / 480, -912 * cols / 456, -693 * rows / 480);
    o.fillStyle = "#f00"; o.fill(new Path2D(LOGO.g[0][0])); o.fillStyle = "#00f"; o.fill(new Path2D(LOGO.g[1][0]));
    const d = o.getImageData(0, 0, cols, rows).data; cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const k = (y * cols + x) * 4; if (d[k + 3] < 100) continue;
      const teal = d[k + 2] > d[k], tx = ox + x * cell, ty = oy + y * cell, a = Math.random() * Math.PI * 2, r = Math.max(W, H) * (.55 + Math.random() * .4);
      const col = teal ? null : "#F2F3F5";
      cells.push({ col, tx, ty, teal, sx: W / 2 + Math.cos(a) * r, sy: H / 2 + Math.sin(a) * r, dl: (y / rows) * .25 + Math.random() * .3 + (teal ? .2 : 0), bx: 0, by: 0 });
    }
    cx = ox + (1300 - 912) * sc; cy = oy + (933 - 693) * sc; EX0 = ox; EX1 = ox + ew;
    cells.forEach(c => { const dx = c.tx - cx, dy = c.ty - cy, l = Math.hypot(dx, dy) || 1, f = (.6 + Math.random()) * Math.max(W, H) * .9; c.bx = dx / l * f; c.by = dy / l * f; });
    tileS = W < 640 ? 34 : 52; tiles = []; maxD = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
    for (let y = 0; y < H; y += tileS) for (let x = 0; x < W; x += tileS) tiles.push({ x, y, t: Math.hypot(x + tileS / 2 - cx, y + tileS / 2 - cy) / maxD * .78 + Math.random() * .2 });
  }
  layout(); addEventListener("resize", () => { if (!done) layout(); });
  const easeOut = x => 1 - Math.pow(1 - x, 3), easeIn = x => x * x * x;
  let t0 = 0, skipAt = -1, named = false, answered = false, lastPct = -1;
  function ringAt(r, alpha) {
    if (r <= 0 || alpha <= 0) return;
    ctx.globalAlpha = alpha; ctx.fillStyle = TEAL;
    const n = Math.max(12, Math.round(2 * Math.PI * r / cell)), seen2 = new Set();
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, gx = Math.round((cx + Math.cos(a) * r) / cell), gy = Math.round((cy + Math.sin(a) * r) / cell), key = gx + "," + gy;
      if (seen2.has(key)) continue; seen2.add(key); ctx.fillRect(gx * cell - cell / 2 + 1, gy * cell - cell / 2 + 1, cell - 2, cell - 2);
    }
    ctx.globalAlpha = 1;
  }
  function frame(now) {
    if (!t0) t0 = now;
    let t = (now - t0) / 1000 * SP; if (skipAt >= 0) t = Math.max(t, T_OPEN + (now - skipAt) / 1000 * 1.4);
    ctx.clearRect(0, 0, W, H);
    const pct = Math.min(100, Math.round(t / T_OPEN * 100));
    if (pct !== lastPct) { lastPct = pct; pctEl.textContent = String(pct).padStart(3, "0") + "%"; bar.style.transform = "scaleX(" + (pct / 100) + ")"; }
    tEl.textContent = "00:0" + Math.min(9, Math.floor(t)) + "." + Math.floor((t % 1) * 10);
    if (!named && t > .7) { named = true; nameBox.classList.add("on"); scramble(nameEl, "EVINGO", 650); scramble(tagEl, "AI clinic reception", 800); }
    if (!answered && t > T_PULSE + .65) { answered = true; state.textContent = "Answered"; }
    const q = t < T_OPEN ? 0 : clamp((t - T_OPEN) / (T_END - T_OPEN), 0, 1);
    if (q > 0) {
      intro.classList.add("open");
      /* the page underneath is uncovered tile by tile, outward from the chevron */
      ctx.fillStyle = INK;
      for (const tl of tiles) { if (q < tl.t) ctx.fillRect(tl.x, tl.y, tileS, tileS); }
      ctx.fillStyle = TEAL;
      for (const tl of tiles) { if (q >= tl.t && q < tl.t + .07) ctx.fillRect(tl.x + 3, tl.y + 3, tileS - 6, tileS - 6); }
    } else { ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); }
    /* logo pixels */
    const blink = t > T_PULSE && t < T_OPEN && Math.floor((t - T_PULSE) / .16) % 2 === 0;
    const blast = q > 0 ? easeIn(clamp(q / .55, 0, 1)) : 0, fade = 1 - clamp(q / .5, 0, 1);
    if (fade > 0) {
      const s = cell * .84;
      ctx.globalAlpha = fade;
      /* heartbeat trace sweeping across at the chevron's height */
      if (t > .45) {
        const sw = clamp((t - .45) / 1.1, 0, 1) * W, per = Math.max(260, W * .26), gy0 = Math.round(cy / cell);
        ctx.fillStyle = TEAL;
        let prev = 0;
        for (let gx = 0; gx * cell < sw; gx++) {
          const x = gx * cell; if (x > EX0 - cell && x < EX1 + cell) { prev = 0; continue; }
          const u = ((x + per * .4) % per) / per;
          const h = u > .18 && u < .24 ? 1 : u > .42 && u < .46 ? 6 : u > .46 && u < .5 ? -3 : u > .66 && u < .74 ? 2 : 0;
          const lo = Math.min(prev, h), hi = Math.max(prev, h);
          for (let k = lo; k <= hi; k++) ctx.fillRect(x + 1, (gy0 - k) * cell + 1, cell - 2, cell - 2);
          prev = h;
        }
        if (sw < W) { ctx.fillStyle = WHITE; ctx.fillRect(sw - cell + 1, gy0 * cell + 1, cell - 2, cell - 2); }
      }
      for (const c of cells) {
        const k = easeOut(clamp((t - c.dl) / .6, 0, 1)); if (k <= 0) continue;
        const x = c.sx + (c.tx - c.sx) * k + c.bx * blast, y = c.sy + (c.ty - c.sy) * k + c.by * blast;
        ctx.fillStyle = c.teal ? (blink ? AQUA : TEAL) : (k < 1 ? WHITE : c.col);
        ctx.fillRect(x, y, s, s);
      }
      /* medical crosses in the corners */
      ctx.fillStyle = TEAL;
      const cs = Math.max(6, cell * .7), m = Math.min(W, H) * .07;
      [[m, H * .22], [W - m, H * .22], [m, H * .78], [W - m, H * .78]].forEach(([x, y]) => { ctx.fillRect(x - cs * 1.5, y - cs / 2, cs * 3, cs); ctx.fillRect(x - cs / 2, y - cs * 1.5, cs, cs * 3); });
      ctx.globalAlpha = 1;
      /* ringing: pixel rings ripple out of the chevron */
      for (const st of [T_PULSE + .2, T_PULSE + .62]) { const u = t - st; if (u > 0 && u < .9) ringAt(cell * 3 + u * Math.max(W, H) * .42, (1 - u / .9) * .9 * fade); }
    }
    if (q >= 1) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }
  FONTS_READY.then(() => { if (!done) raf = requestAnimationFrame(frame); });
  const skip = () => { if (skipAt < 0) skipAt = performance.now(); };
  $("#introSkip").addEventListener("click", skip); intro.addEventListener("click", skip);
  setTimeout(() => { if (!done) finish(); }, 9000);
})();

/* ---------- Smooth scroll on capable devices ---------- */
let lenis = null;
function lenisRaf(t) { if (lenis) lenis.raf(t); }
addEventListener("load", () => { if (Q.smooth && window.Lenis) { lenis = new window.Lenis({ lerp: .09 }); addLoop(lenisRaf); } });
TIER_CBS.push(() => { if (!Q.smooth && lenis) { delLoop(lenisRaf); lenis.destroy(); lenis = null; } });
function goTo(sel) { const el = $(sel); if (!el) return; if (lenis) lenis.scrollTo(el, { duration: 1.3 }); else el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); }

/* ---------- Layered drawer menu ---------- */
const menuBtn = $("#menuBtn"), drawer = $("#drawer");
let menuT = 0;
function setMenu(open) {
  clearTimeout(menuT);
  if (open && drawer.hidden) { drawer.hidden = false; void drawer.offsetWidth; }
  if (!open) menuT = setTimeout(() => { if (!document.body.classList.contains("menu-open")) drawer.hidden = true; }, 800);
  document.body.classList.toggle("menu-open", open); menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.textContent = open ? "Close" : "Menu";
  drawer.setAttribute("aria-hidden", String(!open)); if (lenis) (open ? lenis.stop() : lenis.start());
  if (open) setTimeout(() => { const a = $("a", drawer); if (a) a.focus({ preventScroll: true }); }, 400);
}
menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); } });
$$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
  const h = a.getAttribute("href"); if (!h || h.length < 2 || !/^#[a-z][\w-]*$/i.test(h)) return;
  e.preventDefault(); const was = document.body.classList.contains("menu-open"); setMenu(false);
  if (a.dataset.mode) presetMode(a.dataset.mode);
  setTimeout(() => goTo(h), was ? 450 : 0);
}));

/* ---------- Kinetic headings: letters swell in weight near the cursor; word widths are locked so nothing reflows ---------- */
const HEADS = [];
/* letters are only split where the scramble runs (full-quality desktops); elsewhere headings stay plain text */
(TIER === 2 && !REDUCED ? $$(".kin") : []).forEach(el => {
  el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  const H = { el, L: [], vis: false, dirty: true, base: 700, moving: false };
  (function walk(node) {
    Array.from(node.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(" ")); return; }
          const ws = document.createElement("span"); ws.className = "w"; ws.setAttribute("aria-hidden", "true");
          Array.from(w).forEach(c => { const s = document.createElement("span"); s.className = "ch"; s.textContent = c; ws.appendChild(s); H.L.push({ el: s, w: 0, x: 0, y: 0, set: false }); });
          f.appendChild(ws);
        });
        n.replaceWith(f);
      } else if (!(n.classList && n.classList.contains("nokin"))) walk(n);
    });
  })(el);
  HEADS.push(H);
});
function lockWidths() {
  HEADS.forEach(H => { H.base = parseInt(getComputedStyle(H.el).fontWeight, 10) || 700; H.L.forEach(L => { L.el.style.fontWeight = ""; L.el.style.transform = ""; L.set = false; L.w = 0; }); });
  const ws = $$(".kin .w"); ws.forEach(w => { w.style.width = ""; });
  const r = ws.map(w => w.getBoundingClientRect().width);
  ws.forEach((w, i) => { w.style.width = (r[i] + 1) + "px"; });
  HEADS.forEach(H => { H.dirty = true; H.L.forEach(L => { L.el.style.fontWeight = ""; }); });
}
FONTS_READY.then(lockWidths); addEventListener("resize", debounce(lockWidths, 200));
function kineticFrame() {
  let busy = false;
  for (const H of HEADS) {
    if (!H.vis) continue;
    let near = false;
    if (Q.kinetic && ptr.on) { const r = H.el.getBoundingClientRect(); near = ptr.x > r.left - 150 && ptr.x < r.right + 150 && ptr.y > r.top - 150 && ptr.y < r.bottom + 150; }
    if (!near && !H.moving) continue;
    if (near && H.dirty) { H.L.forEach(L => { const b = L.el.getBoundingClientRect(); L.x = b.left + b.width / 2; L.y = b.top + b.height / 2; }); H.dirty = false; }
    let moving = false;
    for (const L of H.L) {
      let f = 0;
      if (near) { const dx = ptr.x - L.x, dy = ptr.y - L.y, d = Math.sqrt(dx * dx + dy * dy); f = Math.max(0, 1 - d / 150); f = f * f * (3 - 2 * f); }
      L.w += (f - L.w) * .2;
      if (L.w < .01) { if (L.set) { L.el.style.fontWeight = ""; L.el.style.transform = ""; L.set = false; } continue; }
      moving = true; L.set = true;
      L.el.style.fontWeight = String(Math.round(H.base + L.w * 110));
      L.el.style.transform = "translateY(" + (-L.w * 4).toFixed(2) + "px)";
    }
    H.moving = moving; if (moving || near) busy = true;
  }
  if (!busy) delLoop(kineticFrame);
}
addEventListener("scroll", () => { for (const H of HEADS) H.dirty = true; }, { passive: true });

const headIO = new IntersectionObserver(es => es.forEach(e => { const H = HEADS.find(h => h.el === e.target); if (H) { H.vis = e.isIntersecting; H.dirty = true; } }));
HEADS.forEach(H => headIO.observe(H.el));

/* ---------- Hero: particle morph ---------- */
(function () {
  const cv = $("#morph"); if (!cv) return;
  const figName = $("#figName"), FIGS = ["Ringing phone", "Eva's voice", "Heartbeat", "The Evingo unit", "Evingo"];
  const ctx = cv.getContext("2d"), stage = cv.parentElement, S = 420, INK = "#000", TEAL = "#00f";
  function raw(draw) {
    const c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d", { willReadFrequently: true }); draw(x);
    const d = x.getImageData(0, 0, S, S).data, pts = [];
    for (let y = 0; y < S; y += 3) for (let X = 0; X < S; X += 3) { const k = (y * S + X) * 4; if (d[k + 3] > 128) pts.push([X / S - .5, y / S - .5, d[k + 2] > d[k] + 60 ? 1 : 0]); }
    for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    return pts;
  }
  const RAWF = [
    x => { x.translate(210, 215); x.rotate(-.55); x.lineCap = "round"; x.strokeStyle = INK; x.lineWidth = 44; x.beginPath(); x.arc(0, 95, 128, Math.PI * 1.12, Math.PI * 1.88); x.stroke();
      x.fillStyle = INK; x.beginPath(); x.ellipse(-112, 58, 52, 32, -.95, 0, 7); x.fill(); x.beginPath(); x.ellipse(112, 58, 52, 32, .95, 0, 7); x.fill();
      x.rotate(.55); x.strokeStyle = TEAL; x.lineWidth = 12; [150, 185].forEach(r => { x.beginPath(); x.arc(0, 10, r, Math.PI * 1.32, Math.PI * 1.68); x.stroke(); }); },
    x => { const n = 23; for (let i = 0; i < n; i++) { const u = i / (n - 1), env = Math.sin(Math.PI * u), h = (30 + Math.abs(Math.sin(i * 1.7) + Math.sin(i * .6)) * 90) * env + 14; x.fillStyle = Math.abs(i - 11) < 3 ? TEAL : INK; x.fillRect(24 + i * 16, 210 - h / 2, 9, h); } },
    x => { x.lineJoin = "miter"; x.strokeStyle = INK; x.lineWidth = 14; x.beginPath(); x.moveTo(20, 230); [[110, 230], [110, 205], [140, 205], [140, 230], [175, 230], [175, 90], [205, 90], [205, 300], [235, 300], [235, 230], [290, 230], [290, 190], [330, 190], [330, 230], [400, 230]].forEach(([X, Y]) => x.lineTo(X, Y)); x.stroke();
      x.fillStyle = TEAL; x.fillRect(168, 72, 44, 26); },
    x => { x.fillStyle = INK; x.beginPath(); x.moveTo(210, 110); x.lineTo(350, 180); x.lineTo(210, 250); x.lineTo(70, 180); x.closePath(); x.fill();
      x.globalCompositeOperation = "destination-out"; x.beginPath(); x.moveTo(210, 124); x.lineTo(322, 180); x.lineTo(210, 236); x.lineTo(98, 180); x.closePath(); x.fill(); x.globalCompositeOperation = "source-over";
      x.fillStyle = TEAL; x.beginPath(); x.ellipse(210, 180, 34, 17, 0, 0, 7); x.fill(); x.fillStyle = INK;
      x.beginPath(); x.moveTo(70, 196); x.lineTo(210, 266); x.lineTo(210, 320); x.lineTo(70, 250); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(350, 196); x.lineTo(214, 266); x.lineTo(214, 320); x.lineTo(350, 250); x.closePath(); x.fill(); },
    x => { x.translate(105, 95); x.scale(.48, .48); x.translate(-912, -693); LOGO.g.forEach(([d, teal]) => { x.fillStyle = teal ? TEAL : INK; x.fill(new Path2D(d)); }); }
  ];
  const RAW = [raw(RAWF[0])];
  /* every shape becomes a thin 3D slab that slowly turns and tilts toward the cursor; particles are sorted into depth bands */
  let N = 0, SH = [], X, Y, VX, VY, C, PR, W = 0, H = 0, cur = 0, t0 = 0, ry = 0, rx = 0, swirl = 0;
  const toSH = pts => { const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const p = pts[i % pts.length]; a[i * 4] = p[0] + (Math.random() - .5) * .005; a[i * 4 + 1] = p[1] + (Math.random() - .5) * .005; a[i * 4 + 2] = p[2]; a[i * 4 + 3] = (Math.random() - .5) * (p[2] ? .05 : .11); } return a; };
  function build() { N = Q.parts; SH = RAW.map(p => (p ? toSH(p) : null)); X = new Float32Array(N); Y = new Float32Array(N); VX = new Float32Array(N); VY = new Float32Array(N); C = new Float32Array(N); PR = new Float32Array(N); for (let i = 0; i < N; i++) { X[i] = Math.random() * (W || 600); Y[i] = Math.random() * (H || 500); PR[i] = 1; } }
  function size() { const d = Q.dpr; W = stage.clientWidth; H = stage.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  size(); build();
  for (let k = 1; k < RAWF.length; k++) idle(() => { RAW[k] = raw(RAWF[k]); if (N) SH[k] = toSH(RAW[k]); });
  addEventListener("resize", debounce(size, 150)); TIER_CBS.push(() => { size(); build(); });
  cv.addEventListener("pointerdown", e => { const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; for (let i = 0; i < N; i++) { const dx = X[i] - mx, dy = Y[i] - my, d = Math.sqrt(dx * dx + dy * dy) + 1, f = Math.min(60, 2600 / d) * (.5 + Math.random()); VX[i] += dx / d * f; VY[i] += dy / d * f; } swirl = .6; });
  const pass = (col, test, sz) => { ctx.fillStyle = col; ctx.beginPath(); const h = sz / 2; for (let i = 0; i < N; i++) if (test(i)) ctx.rect(X[i] - h * PR[i], Y[i] - h * PR[i], sz * PR[i], sz * PR[i]); ctx.fill(); };
  const FAR = i => PR[i] < .975, NEAR = i => PR[i] > 1.025, MIDA = i => PR[i] >= .975 && PR[i] <= 1.025 && C[i] <= .5, MIDT = i => PR[i] >= .975 && PR[i] <= 1.025 && C[i] > .5;
  function frame(t) {
    if (!t0) t0 = t;
    if (!REDUCED && t - t0 > 3600) { t0 = t; const nx = (cur + 1) % RAWF.length; cur = SH[nx] ? nx : 0; if (figName) figName.textContent = FIGS[cur]; swirl = 1; }
    const r = cv.getBoundingClientRect(), mx = ptr.x - r.left, my = ptr.y - r.top, sc = Math.min(W, H) * .86, cx = W / 2, cy = H * .5, tg = SH[cur];
    const inside = ptr.on && mx > 0 && my > 0 && mx < W && my < H;
    ry += ((REDUCED ? 0 : Math.sin(t * .00042) * .62) + (inside ? (mx / W - .5) * .8 : 0) - ry) * .05;
    rx += ((inside ? (.5 - my / H) * .5 : Math.sin(t * .00031) * .12) - rx) * .05;
    const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx), F = 2.2, sw = swirl * .0032;
    swirl *= .975;
    const shake = cur === 0 && Math.sin(t * .004) > 0 ? Math.sin(t * .06) * 2.2 : 0;
    for (let i = 0; i < N; i++) {
      const j = i * 4, x = tg[j], y = tg[j + 1], z = tg[j + 3];
      const x1 = x * cY + z * sY, z1 = -x * sY + z * cY, y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX, pr = F / (F + z2);
      const tx = cx + x1 * sc * pr + shake, ty = cy + y1 * sc * pr;
      let vx = VX[i] + (tx - X[i]) * .022, vy = VY[i] + (ty - Y[i]) * .022;
      if (sw > .0001) { const dx = X[i] - cx, dy = Y[i] - cy; vx -= dy * sw; vy += dx * sw; }
      const dx = X[i] - mx, dy = Y[i] - my, dd = dx * dx + dy * dy;
      if (dd < 14400) { const d = Math.sqrt(dd) || 1, f = (1 - d / 120) * 3.2; vx += dx / d * f; vy += dy / d * f; }
      vx *= .86; vy *= .86; VX[i] = vx; VY[i] = vy; X[i] += vx; Y[i] += vy; C[i] += (tg[j + 2] - C[i]) * .06; PR[i] = pr;
    }
    ctx.clearRect(0, 0, W, H);
    pass("#2A5E66", FAR, 2.2);
    pass("#7FD8E3", MIDA, 2.8);
    pass("#01A3B8", MIDT, 3);
    pass("#F2F3F5", NEAR, 3.2);
    /* scan line sweeping the frame, like an imaging monitor */
    const sy = (t * .06) % (H + 40) - 20; ctx.fillStyle = "rgba(1,163,184,.35)"; ctx.fillRect(0, sy, W, 1);
  }
  whenVisible(stage, frame);
})();

/* ---------- The phone test: ten calls ring one after another as you scroll ---------- */
const callCount = $("#callCount"), odo = $("#odo"), calls = $$("#calls li"), callsKey = $("#callsKey"), probSec = $("#problem"), sumStamp = $("#sumStamp");
const ANSWERED = new Set([1, 6]), SEG = .085, START = .06;
let lastLog = "";
function renderProblem(r, vh) {
  const wide = innerWidth > 980 && !ROOT.classList.contains("no-portal");
  /* on desktop the first screen of this section is spent flying through the E */
  const p = wide ? clamp((-r.top - vh) / (r.height - 2 * vh), 0, 1) : clamp((vh * .75 - r.top) / (r.height * .8), 0, 1);
  const k = (p - START) / SEG, done = clamp(Math.floor(k + .3), 0, 10), cur = Math.floor(k);
  const ringing = cur >= 0 && cur < 10 && k - cur < .7 ? cur : -1;
  const key = done + "," + ringing + "," + (p > .97);
  if (key === lastLog) return; lastLog = key;
  let missed = 0;
  calls.forEach((c, i) => {
    const st = c.lastChild;
    if (i === ringing) { c.className = "ring"; st.textContent = "Ringing"; }
    else if (i < done && (i !== ringing)) { const ok = ANSWERED.has(i); c.className = ok ? "ok" : "miss"; st.textContent = ok ? "Answered" : "No answer"; if (!ok) missed++; }
    else { c.className = ""; st.textContent = "Waiting"; }
  });
  odo.style.transform = "translateY(" + (-missed) + "em)";
  const placed = Math.min(10, Math.max(done, ringing + 1));
  callCount.textContent = "Calls placed " + String(placed).padStart(2, "0") + " of 10";
  callsKey.textContent = ringing >= 0 ? "Dialing clinic " + String(ringing + 1).padStart(2, "0") : placed >= 10 ? "Two answered, eight rang out or went to voicemail" : placed ? "Next call" : "Dialing clinic 01";
  sumStamp.classList.toggle("hit", p > .97 || (done >= 10 && ringing < 0));
}

/* ---------- The call monitor: three screens go live in turn as you scroll ---------- */
const callSec = $("#call"), mpanes = $$(".mpane"), monTrace = $("#monTrace"), monPct = $("#monPct"), monState = $("#monState");
let STAGE = [0, 0, 0], MONP = 0, lastMon = "";
function computeStages(vh) {
  if (innerWidth > 980 && innerHeight > 520) {
    const r = callSec.getBoundingClientRect(), P = clamp(-r.top / (r.height - vh) * 1.02, 0, 1);
    STAGE = [0, 1, 2].map(i => clamp(P * 3.15 - i * 1.05, 0, 1)); MONP = P; return;
  }
  STAGE = mpanes.map(p => { const r = p.getBoundingClientRect(); return clamp((vh * .85 - r.top) / (r.height * .9), 0, 1); });
  MONP = (STAGE[0] + STAGE[1] + STAGE[2]) / 3;
}
const stageP = i => STAGE[i];
function renderMonitor() {
  const key = STAGE.map(v => (v >= 1 ? 2 : v > 0 ? 1 : 0)).join("") + (MONP * 200 | 0);
  if (key === lastMon) return; lastMon = key;
  mpanes.forEach((p, i) => {
    const v = STAGE[i], st = v >= 1 ? "done" : v > 0 ? "live" : "";
    if (p.dataset.st !== st) { p.dataset.st = st; p.classList.toggle("live", st === "live"); p.classList.toggle("done", st === "done"); $(".chip", p).textContent = st === "done" ? "Done" : st === "live" ? "Live" : "Standby"; }
  });
  monTrace.style.clipPath = "inset(0 " + ((1 - MONP) * 100).toFixed(2) + "% 0 0)";
  monPct.textContent = String(Math.round(MONP * 100)).padStart(3, "0") + "%";
  const li = STAGE.findIndex(v => v > 0 && v < 1);
  monState.textContent = li >= 0 ? ["Answering", "Booking", "Writing the note"][li] : STAGE[2] >= 1 ? "Call complete" : "Standby";
}

/* Live captions */
const SCRIPT = [["Eva", "Good morning, thanks for calling the clinic. This is Eva, how can I help?"], ["Caller", "Hi, I'd like to book an appointment. I'm a new patient."], ["Eva", "Welcome! What's the visit for?"], ["Caller", "My lower back has been sore for about two weeks."], ["Eva", "Sorry to hear that. Do mornings or afternoons suit you better?"], ["Caller", "Mornings, if possible."], ["Eva", "Wednesday at 10:30 is open. Should I book it?"], ["Caller", "Perfect, yes please."], ["Eva", "You're booked. I've saved your details for the front desk. See you Wednesday!"]];
const TOTAL = SCRIPT.reduce((s, l) => s + l[1].length, 0);
const ccLines = $("#ccLines"), ccTime = $("#ccTime"), callcard = $("#callcard");
let ccLast = -1;
function renderCaptions(p) {
  const n = Math.floor(clamp(p * 1.12, 0, 1) * TOTAL); if (n === ccLast) return; ccLast = n;
  let left = n; const shown = []; let talking = false;
  for (const [who, txt] of SCRIPT) { if (left <= 0) break; const k = Math.min(left, txt.length); left -= k; shown.push([who, txt.slice(0, k)]); if (k < txt.length) talking = who === "Eva"; }
  const last3 = shown.slice(-3);
  ccLines.innerHTML = last3.map((l, i) => '<div class="cc-line' + (i === last3.length - 1 ? " now" : "") + '"><small>' + esc(l[0]) + '</small><p>' + esc(l[1]) + '</p></div>').join("");
  EVA_TALK = talking; callcard.classList.toggle("talking", talking && TIER > 0);
  const sec = Math.round(p * 46); ccTime.textContent = "On a call, 0:" + String(sec).padStart(2, "0");
}
(function () { const w = $(".cc-wave"); if (!w) return; for (let i = 0; i < 28; i++) { const b = document.createElement("i"); b.style.animationDelay = (-Math.random()).toFixed(2) + "s"; b.style.animationDuration = (.5 + Math.random() * .6).toFixed(2) + "s"; w.appendChild(b); } })();

/* Calendar: Eva scans the week and books a slot (redraws only when scroll changes it) */
(function () {
  const cv = $("#grid"); if (!cv) return;
  const ctx = cv.getContext("2d"), found = $("#found");
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"], times = ["8:00", "8:30", "9:00", "9:30", "10:00", "10:30", "11:00", "11:30", "1:00", "1:30"];
  const taken = new Set(["0-0", "0-1", "0-4", "0-5", "1-2", "1-3", "1-5", "1-6", "1-8", "2-0", "2-1", "2-3", "2-6", "2-7", "2-9", "3-0", "3-2", "3-3", "3-4", "3-5", "3-8", "4-1", "4-2", "4-5", "4-6", "4-7", "4-9", "0-7", "0-8", "1-9"]);
  const PICK = [2, 5]; let W = 0, H = 0, last = "";
  function size() { const d = Q.dpr, r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); last = ""; }
  addEventListener("resize", debounce(size, 150)); TIER_CBS.push(size);
  function frame() {
    if (!W) size();
    const p = stageP(1), key = ((p * 200) | 0) + "," + W + "," + H; if (key === last) return; last = key;
    const L = 52, T = 34, R = W - 4, B = H - 70, cw = (R - L) / 5, rh = (B - T) / times.length, gap = 4;
    ctx.clearRect(0, 0, W, H);
    ctx.font = '500 13px "Archivo", system-ui, sans-serif'; ctx.fillStyle = "#A3A8B1"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    days.forEach((d, i) => ctx.fillText(d, L + cw * (i + .5), T - 16));
    ctx.textAlign = "right"; times.forEach((t, j) => ctx.fillText(t, L - 10, T + rh * (j + .5)));
    const scan = Math.floor(clamp(p / .62, 0, 1) * 50), picked = p > .62;
    for (let i = 0; i < 5; i++) for (let j = 0; j < times.length; j++) {
      const x = L + cw * i + gap / 2, y = T + rh * j + gap / 2, w = cw - gap, h = rh - gap, idx = i * times.length + j, isPick = i === PICK[0] && j === PICK[1];
      if (isPick && picked) ctx.fillStyle = "#00798A";
      else if (taken.has(i + "-" + j)) ctx.fillStyle = "#454B55";
      else if (!picked && idx === scan % 50) ctx.fillStyle = "#7FD8E3";
      else ctx.fillStyle = "#23272E";
      ctx.fillRect(x, y, w, h);
    }
    if (picked) { ctx.strokeStyle = "#01A3B8"; ctx.lineWidth = 3; ctx.strokeRect(L + cw * PICK[0] + gap / 2 - 3, T + rh * PICK[1] + gap / 2 - 3, cw - gap + 6, rh - gap + 6); ctx.fillStyle = "#fff"; ctx.font = '600 13px "Archivo", system-ui, sans-serif'; ctx.textAlign = "center"; ctx.fillText("10:30", L + cw * (PICK[0] + .5), T + rh * (PICK[1] + .5)); }
    found.classList.toggle("on", picked);
  }
  whenVisible(cv, frame);
})();
const fills = $$(".intake .fill");

/* ---------- The unit: realistic exploded drawing, generated as isometric SVG when you get close ---------- */
const UNIT = (function () {
  const scene = $("#scene"); if (!scene) return null;
  let ly = [], lastSep = 0; const RAISE = [0, 26, 58, 96, 150], HMM = 218;
  const api = { mob: false, set(sep) { lastSep = sep; ly.forEach(l => { const i = +l.dataset.i; l.style.transform = "translate3d(0," + (-RAISE[i] * sep / HMM * 100).toFixed(2) + "%,0)"; }); } };
  function build() {
    const C = .866, S = .5, f2 = n => (+n).toFixed(2);
    const P = (x, y, z) => f2((x - y) * C) + "," + f2((x + y) * S - z);
    const poly = (pts, fill, st) => '<polygon points="' + pts.map(p => P(p[0], p[1], p[2])).join(" ") + '" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width=".35" stroke-linejoin="round"' : "") + "/>";
    const box = (x, y, z, w, d, h, c, st) => poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], c[1], st) + poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], c[2], st) + poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], c[0], st);
    const topM = (x, y, z) => "matrix(" + C + "," + S + "," + (-C) + "," + S + "," + f2((x - y) * C) + "," + f2((x + y) * S - z) + ")";
    const yM = (x, Y, z) => "matrix(" + C + "," + S + ",0,-1," + f2((x - Y) * C) + "," + f2((x + Y) * S - z) + ")";
    const xM = (X, y, z) => "matrix(" + (-C) + "," + S + ",0,-1," + f2((X - y) * C) + "," + f2((X + y) * S - z) + ")";
    const GR = ["#C9D0D4", "#7E888E", "#5F686E"], LID = ["#DDE2E5", "#8E979C", "#6E777C"], PCB = ["#145A51", "#0A322D", "#0E4139"], BLK = ["#1F2126", "#0E0F12", "#16181C"], MET = ["#DCE0E5", "#9AA0A7", "#BCC1C8"], PLA = ["#EEEAE2", "#B9B4AA", "#D2CDC3"], HS = ["#363A42", "#1A1C21", "#25282E"], CAP = ["#2B2F36", "#121418", "#1C1F24"], BR = ["#D9B45A", "#8E7230", "#B3913F"];
    const VB = "-134 -60 268 218", svg = (inner, i) => '<svg class="ly" data-i="' + i + '" viewBox="' + VB + '" aria-hidden="true" focusable="false">' + inner + "</svg>";
    let base = poly([[0, 0, 0], [150, 0, 0], [150, 150, 0], [0, 150, 0]], "#0B0C0E") + poly([[3, 3, 3], [147, 3, 3], [147, 147, 3], [3, 147, 3]], "#1A1C21") + poly([[3, 3, 3], [3, 147, 3], [3, 147, 42], [3, 3, 42]], "#2C3037") + poly([[3, 3, 3], [147, 3, 3], [147, 3, 42], [3, 3, 42]], "#262930");
    [[12, 12], [138, 12], [12, 138], [138, 138], [30, 18], [122, 18], [30, 92], [122, 92]].forEach(([x, y]) => { base += box(x - 2.5, y - 2.5, 3, 5, 5, 6, BR); });
    base += '<g transform="' + topM(0, 0, 42) + '"><path fill-rule="evenodd" d="M0 0H150V150H0Z M3 3V147H147V3Z" fill="' + GR[0] + '"/></g>';
    let front = poly([[150, 0, 0], [150, 150, 0], [150, 150, 42], [150, 0, 42]], GR[1]) + poly([[0, 150, 0], [150, 150, 0], [150, 150, 42], [0, 150, 42]], GR[2]);
    front += '<g transform="' + yM(0, 150, 0) + '"><rect x="18" y="9" width="10" height="4" rx="2" fill="#07080A"/><rect x="38" y="7" width="17" height="14" fill="#07080A"/><rect x="40" y="9" width="13" height="9" fill="#2A2D34"/><rect x="62" y="8" width="12" height="10" fill="#07080A"/><rect x="78" y="8" width="12" height="10" fill="#07080A"/><circle cx="104" cy="12" r="1.1" fill="#07080A"/><circle cx="138" cy="34" r="1.3" fill="#7FD8E3"/></g>';
    front += '<g transform="' + xM(150, 0, 0) + '">' + Array.from({ length: 10 }, (_, i) => '<rect x="' + (20 + i * 11) + '" y="26" width="6" height="2" rx="1" fill="#101114"/>').join("") + "</g>";
    let ata = "", z4 = 9; const zt = z4 + 1.6;
    ata += box(18, 88, z4, 112, 58, 1.6, PCB, "#05201c") + box(40, 104, zt, 13, 13, 1.4, BLK) + box(58, 104, zt, 9, 7, 1.2, BLK) + box(88, 98, zt, 12, 10, 7, BLK) + box(104, 98, zt, 12, 10, 7, BLK) + box(74, 118, zt, 8, 6, 3, CAP);
    [[28, 100], [32, 100], [28, 106], [96, 114], [100, 114], [110, 114], [114, 120]].forEach(([x, y]) => { ata += box(x, y, zt, 2.4, 2.4, 3.4, CAP); });
    ata += box(18, 138, zt, 10, 8, 3.5, MET) + box(38, 126, zt, 17, 20, 13, MET) + box(62, 130, zt, 12, 16, 10, PLA) + box(78, 130, zt, 12, 16, 10, PLA);
    ata += '<g transform="' + yM(38, 146, zt) + '"><rect x="3" y="2" width="11" height="8" fill="#1a1c21"/></g><g transform="' + yM(62, 146, zt) + '"><rect x="2.5" y="2" width="7" height="6" fill="#2a2d34"/></g><g transform="' + yM(78, 146, zt) + '"><rect x="2.5" y="2" width="7" height="6" fill="#2a2d34"/></g>';
    let ssd = "", z3 = 7;
    ssd += box(40, 44, z3, 80, 22, .8, ["#10201E", "#060d0c", "#0b1715"]) + box(40, 44, z3 + .8, 4, 22, .2, BR) + box(48, 48, z3 + .8, 9, 9, 1.1, BLK) + box(62, 47, z3 + .8, 14, 13, 1.2, BLK) + box(80, 47, z3 + .8, 14, 13, 1.2, BLK) + box(98, 49, z3 + .8, 9, 9, 1.1, BLK) + box(60, 45.5, z3 + 2.1, 52, 19, .05, ["#F2F3F5", "#C9CDD3", "#DFE4E6"]);
    let cpu = "", z2 = 12; const zc = z2 + 1.6;
    cpu += box(22, 8, z2, 100, 79, 1.6, PCB, "#05201c") + box(26, 74, zc, 52, 6, 8.5, BLK);
    cpu += box(108, 12, zc, 14, 15, 15, MET) + box(108, 32, zc, 14, 16, 13, MET) + box(108, 52, zc, 14, 15, 15, MET) + box(112, 70, zc, 10, 9, 6, BLK);
    cpu += '<g transform="' + xM(122, 12, zc) + '"><rect x="2" y="3" width="11" height="3" fill="#005E6B"/><rect x="2" y="9" width="11" height="3" fill="#005E6B"/></g><g transform="' + xM(122, 52, zc) + '"><rect x="2" y="3" width="11" height="3" fill="#005E6B"/><rect x="2" y="9" width="11" height="3" fill="#005E6B"/></g>';
    cpu += box(34, 18, zc, 70, 45, 1.2, ["#0E3A34", "#062320", "#0A2E29"]);
    const zh = zc + 1.2; cpu += box(38, 20, zh, 62, 41, 3, HS); for (let i = 0; i < 10; i++) cpu += box(39 + i * 6.4, 20, zh + 3, 1.3, 41, 15, HS);
    const zf = zh + 18; cpu += box(49, 20.5, zf, 40, 40, 7, ["#16181C", "#0B0C0E", "#111316"]);
    let blades = ""; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; blades += '<path d="M0 0 C' + f2(Math.cos(a) * 8) + " " + f2(Math.sin(a) * 8) + " " + f2(Math.cos(a + .6) * 16) + " " + f2(Math.sin(a + .6) * 16) + " " + f2(Math.cos(a + .9) * 17) + " " + f2(Math.sin(a + .9) * 17) + '" stroke="#2E3138" stroke-width="3" fill="none" stroke-linecap="round"/>'; }
    cpu += '<g transform="' + topM(49, 20.5, zf + 7) + '"><circle cx="20" cy="20" r="18" fill="#07080A"/><g transform="translate(20 20)">' + blades + '<circle r="6" fill="#1D2025"/></g></g>';
    let lid = "", z1 = 42;
    lid += box(0, 0, z1, 150, 150, 4, LID);
    let vents = ""; for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) vents += '<rect x="' + (46 + c * 20) + '" y="' + (22 + r * 6) + '" width="16" height="2.4" rx="1.2" fill="#15171B"/>';
    let screws = ""; [[8, 8], [142, 8], [8, 142], [142, 142]].forEach(([x, y]) => { screws += '<circle cx="' + x + '" cy="' + y + '" r="2.8" fill="#2A2D34"/><circle cx="' + x + '" cy="' + y + '" r="1.4" fill="#16181C"/>'; });
    lid += '<g transform="' + topM(0, 0, z1 + 4) + '">' + vents + screws + '<circle cx="112" cy="112" r="14" fill="none" stroke="#01A3B8" stroke-width="3.4"/><circle cx="112" cy="112" r="10" fill="#2E3239"/></g>';
    scene.innerHTML = svg(base, 0) + svg(ssd, 1) + svg(ata, 2) + svg(cpu, 3) + svg(front, 0) + svg(lid, 4);
    ly = $$("svg.ly", scene);
    $$("#parts li").forEach(li => { const i = li.dataset.l, hit = $$('svg.ly[data-i="' + i + '"]', scene); li.addEventListener("pointerenter", () => hit.forEach(h => h.classList.add("hl"))); li.addEventListener("pointerleave", () => hit.forEach(h => h.classList.remove("hl"))); });
    api.set(lastSep);
  }
  lazy(scene, build, "1500px 0px");
  return api;
})();
const partsLi = $$("#parts li");

/* Flow field: call data streaming into the box */
(function () {
  const sec = $("#unit"), cv = $("#flow"); if (!cv) return;
  const ctx = cv.getContext("2d"); let W, H, N, PX, PY, PL, PH;
  function spawn(i) { const e = Math.random() * 4 | 0; PX[i] = e === 0 ? 0 : e === 1 ? W : Math.random() * W; PY[i] = e === 2 ? 0 : e === 3 ? H : Math.random() * H; if (e < 2) PY[i] = Math.random() * H; PL[i] = 0; }
  function size() { const d = Q.fx; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d | 0; cv.height = H * d | 0; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = "#0E0F12"; ctx.fillRect(0, 0, W, H);
    N = Q.flow; PX = new Float32Array(N); PY = new Float32Array(N); PL = new Float32Array(N); PH = new Float32Array(N); for (let i = 0; i < N; i++) { PX[i] = Math.random() * W; PY[i] = Math.random() * H; PH[i] = Math.random(); } }
  lazy(sec, () => { size(); addEventListener("resize", debounce(size, 150)); TIER_CBS.push(size); if (TIER === 0) { for (let k = 0; k < 90; k++) frame(k * 16); } else whenVisible(sec, frame, "0px"); });
  function frame(t) {
    const r = sec.getBoundingClientRect(), ep = innerWidth > 980 ? clamp(-r.top / (r.height - innerHeight), 0, 1) : .6;
    ctx.fillStyle = "rgba(14,15,18,.12)"; ctx.fillRect(0, 0, W, H);
    const cx = W * .5, cy = H * (innerWidth > 980 ? .52 : .6), pull = .25 + ep * .75, tt = t * .00012, b0 = new Path2D(), b1 = new Path2D(), b2 = new Path2D();
    for (let i = 0; i < N; i++) {
      const x = PX[i], y = PY[i], a = Math.sin(x * .0042 + tt * 3) * Math.cos(y * .0037 - tt * 2) * Math.PI * 2 + Math.sin((x + y) * .001 + tt) * 1.5;
      const dx = cx - x, dy = cy - y, d = Math.sqrt(dx * dx + dy * dy) + .01;
      const vx = lerp(Math.cos(a), dx / d, pull * .7) - dy / d * .35 * pull, vy = lerp(Math.sin(a), dy / d, pull * .7) + dx / d * .35 * pull, sp = 1.3 + PH[i] * 1.6, nx = x + vx * sp, ny = y + vy * sp;
      (PH[i] > .85 ? b2 : PH[i] > .45 ? b1 : b0).moveTo(x, y); (PH[i] > .85 ? b2 : PH[i] > .45 ? b1 : b0).lineTo(nx, ny);
      PX[i] = nx; PY[i] = ny; PL[i]++; if (d < 38 || PL[i] > 900 || nx < -20 || nx > W + 20 || ny < -20 || ny > H + 20) spawn(i);
    }
    ctx.lineWidth = 1.1; ctx.strokeStyle = "#1F3A40"; ctx.stroke(b0); ctx.strokeStyle = "#2C7F8B"; ctx.stroke(b1); ctx.strokeStyle = "#01A3B8"; ctx.stroke(b2);
  }
})();

/* ---------- Capability rows with a floating preview ---------- */
(function () {
  const caps = $$(".capr"), fl = $("#floater"), panes = $$(".pane", fl), list = $("#caps"); if (!list) return;
  let fx = 0, fy = 0, tx = 0, ty = 0, on = false;
  caps.forEach(c => { const b = $("button", c);
    b.addEventListener("click", () => { const open = !c.classList.contains("act"); caps.forEach(o => { o.classList.remove("act"); $("button", o).setAttribute("aria-expanded", "false"); }); if (open) { c.classList.add("act"); b.setAttribute("aria-expanded", "true"); } });
    if (FINE) c.addEventListener("pointerenter", () => panes.forEach((p, i) => p.classList.toggle("on", String(i) === c.dataset.pane))); });
  if (!FINE) return;
  function loop() { fx = lerp(fx, tx, .16); fy = lerp(fy, ty, .16); fl.style.transform = "translate3d(" + (fx + 40) + "px," + (fy - 110) + "px,0) rotate(" + clamp((tx - fx) * .06, -8, 8) + "deg)"; }
  const off = () => { on = false; fl.classList.remove("on"); panes.forEach(p => p.classList.remove("on")); delLoop(loop); };
  list.addEventListener("pointerenter", e => { on = true; fx = tx = e.clientX; fy = ty = e.clientY; fl.classList.add("on"); addLoop(loop); });
  list.addEventListener("pointerleave", off);
  list.addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; });
  addEventListener("scroll", () => { if (!on) return; const r = list.getBoundingClientRect(); if (ty < r.top || ty > r.bottom) off(); }, { passive: true });
})();

/* ---------- Progress track, pilot steps and the $750 count (play once when visible) ---------- */
function once(el, fn, th) { if (!el) return; const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: th || .4 }); o.observe(el); }
once($("#track"), () => { $("#track ol").style.setProperty("--fill", "41%"); });
once($("#steps"), () => { $("#steps").style.setProperty("--s", "1"); });
once($("#cnt"), () => { const el = $("#cnt"), t0 = performance.now(); (function s(t) { const k = clamp((t - t0) / 1400, 0, 1); el.textContent = String(Math.round(ease(k) * 750)); if (k < 1) requestAnimationFrame(s); })(t0); }, .6);

/* ---------- Team picture: a two-tone version that turns to full colour, tile by tile ---------- */
(function () {
  const cv = $("#tiles"); if (!cv) return;
  const ctx = cv.getContext("2d");
  const ILLU = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#E4E6EA"/><circle cx="880" cy="300" r="250" fill="#00798A"/><g fill="#0E0F12"><rect x="0" y="560" width="1200" height="240"/><rect x="80" y="380" width="60" height="180"/><rect x="150" y="320" width="80" height="240"/><rect x="240" y="410" width="50" height="150"/><rect x="1010" y="350" width="70" height="210"/><rect x="1090" y="420" width="60" height="140"/></g><g transform="translate(560 220)"><rect width="420" height="270" rx="10" fill="#17191E"/><rect x="22" y="22" width="376" height="226" rx="6" fill="#0E0F12"/><rect x="70" y="125" width="14" height="20" fill="#7FD8E3"/><rect x="92" y="113" width="14" height="44" fill="#7FD8E3"/><rect x="114" y="100" width="14" height="70" fill="#7FD8E3"/><rect x="136" y="83" width="14" height="104" fill="#7FD8E3"/><rect x="158" y="105" width="14" height="60" fill="#7FD8E3"/><rect x="180" y="70" width="14" height="130" fill="#7FD8E3"/><rect x="202" y="91" width="14" height="88" fill="#7FD8E3"/><rect x="224" y="115" width="14" height="40" fill="#7FD8E3"/><rect x="246" y="79" width="14" height="112" fill="#7FD8E3"/><rect x="268" y="102" width="14" height="66" fill="#7FD8E3"/><rect x="290" y="120" width="14" height="30" fill="#7FD8E3"/><rect x="312" y="89" width="14" height="92" fill="#7FD8E3"/><rect x="334" y="109" width="14" height="52" fill="#7FD8E3"/><rect x="356" y="123" width="14" height="24" fill="#7FD8E3"/><rect x="190" y="270" width="40" height="60" fill="#17191E"/><rect x="130" y="326" width="160" height="16" fill="#17191E"/></g><g transform="translate(300 470)"><path d="M0 40 L140 -20 L280 40 L140 100 Z" fill="#2A2D35"/><path d="M0 40 L140 100 L140 150 L0 90 Z" fill="#0E0F12"/><path d="M280 40 L140 100 L140 150 L280 90 Z" fill="#17191E"/><ellipse cx="140" cy="40" rx="34" ry="16" fill="none" stroke="#7FD8E3" stroke-width="6"/></g></svg>';
  let W, H, img = null, duo = null; const cols = 12, rows = 8, T = new Float32Array(96); let auto = 0, dirty = true;
  const cover = (w, h) => { const ir = img.width / img.height, r = w / h; return ir > r ? [(img.width - img.height * r) / 2, 0, img.height * r, img.height] : [0, (img.height - img.width / r) / 2, img.width, img.width / r]; };
  function makeDuo() { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true }), cr = cover(W, H); x.drawImage(img, cr[0], cr[1], cr[2], cr[3], 0, 0, W, H);
    const id = x.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; d[i] = lerp(14, 127, l); d[i + 1] = lerp(15, 216, l); d[i + 2] = lerp(18, 227, l); } x.putImageData(id, 0, 0); duo = c; }
  function size() { if (!img) return; W = cv.clientWidth; H = cv.clientHeight; cv.width = W; cv.height = H; makeDuo(); T.fill(0); dirty = true; }
  function load(src, fb) { const im = new Image(); im.onload = () => { img = im; size(); }; im.onerror = () => { if (fb) load(fb); }; im.src = src; }
  const illu = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(ILLU);
  lazy(cv, () => load(CONFIG.TEAM_PHOTO || illu, CONFIG.TEAM_PHOTO ? illu : null)); addEventListener("resize", debounce(size, 150));
  function frame() {
    if (!duo) return;
    const r = cv.getBoundingClientRect(), mx = ptr.x - r.left, my = ptr.y - r.top, tw = W / cols, th = H / rows; let any = false;
    const reveal = (x, y) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (Math.hypot((i + .5) * tw - x, (j + .5) * th - y) < tw * 1.3) T[j * cols + i] = 1; };
    if (FINE) { if (mx > 0 && my > 0 && mx < W && my < H) reveal(mx, my); } else if (TIER > 0) { auto += .02; reveal((Math.sin(auto) * .4 + .5) * W, (Math.cos(auto * 1.3) * .35 + .5) * H); }
    for (let k = 0; k < T.length; k++) if (T[k] > .01) any = true;
    if (!any && !dirty) return; dirty = any;
    ctx.drawImage(duo, 0, 0);
    const cr = cover(W, H);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; if (T[k] <= .01) { T[k] = 0; continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, T[k] * 1.4); ctx.beginPath(); ctx.rect(i * tw, j * th, tw, th); ctx.clip(); ctx.drawImage(img, cr[0], cr[1], cr[2], cr[3], 0, 0, W, H); ctx.restore(); T[k] *= .985; }
  }
  whenVisible(cv, frame);
})();


/* ---------- Text scramble: headings decode as they arrive, links and buttons re-scramble on hover ---------- */
const GLYPHS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789#%&*+=/";
const rg = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
const SCR = new Map(), SCR_OK = !REDUCED && TIER > 0, HEAD_SCR = !REDUCED && TIER === 2;
function scramble(el, to, dur) {
  if (!SCR_OK) { el.textContent = to; return; }
  SCR.set(el, { to, t0: performance.now(), dur: dur || 480 }); addLoop(scrFrame);
}
function scrFrame(t) {
  SCR.forEach((s, el) => {
    const k = clamp((t - s.t0) / s.dur, 0, 1), n = Math.floor(k * s.to.length);
    let out = s.to.slice(0, n);
    for (let i = n; i < s.to.length; i++) out += s.to[i] === " " ? " " : rg();
    el.textContent = out; if (k >= 1) SCR.delete(el);
  });
  if (!SCR.size) delLoop(scrFrame);
}
$$("[data-scr]").forEach(el => {
  const host = el.closest("a,button") || el, txt = el.textContent;
  const go = () => { if (el.classList.contains("btn") && !el.style.minWidth) el.style.minWidth = el.getBoundingClientRect().width + "px"; scramble(el, txt, 420); };
  host.addEventListener("pointerenter", go); host.addEventListener("focus", go);
});
const HSCR = new Set();
function headFrame(t) {
  HSCR.forEach(H => {
    const n = H.L.length, k = clamp((t - H.st) / (260 + n * 16), 0, 1), d = Math.floor(k * (n + 8));
    for (let i = 0; i < n; i++) { const L = H.L[i], want = i < d - 8 || i >= d ? L.c : rg(); if (L.el.textContent !== want) L.el.textContent = want; }
    if (k >= 1) { H.L.forEach(L => { L.el.textContent = L.c; }); HSCR.delete(H); }
  });
  if (!HSCR.size) delLoop(headFrame);
}
const headIO2 = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; headIO2.unobserve(e.target);
  const H = HEADS.find(h => h.el === e.target); if (!H) return;
  H.L.forEach(L => { if (L.c == null) L.c = L.el.textContent; }); H.st = performance.now(); HSCR.add(H); addLoop(headFrame);
}), { threshold: .4 });
if (HEAD_SCR) INTRO.then(() => HEADS.forEach(H => { if (H.el.tagName === "H2") headIO2.observe(H.el); }));

/* ---------- Stamps slam down, cards drop onto the page, glitches run only while visible ---------- */
const dropIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; dropIO.unobserve(e.target); const el = e.target;
  if (!el.classList.contains("stamp")) { el.classList.add("hit"); return; }
  setTimeout(() => {
    el.classList.add("hit"); if (REDUCED) return;
    const p = el.parentElement;
    setTimeout(() => { p.classList.remove("shake"); void p.offsetWidth; p.classList.add("shake"); setTimeout(() => p.classList.remove("shake"), 320); }, 240);
  }, 200);
}), { threshold: .6 });
INTRO.then(() => $$("[data-stamp], .card, .ekg, #steps").forEach(el => dropIO.observe(el)));
INTRO.then(() => { let i = 0; const next = () => { if (i < LAZY.length) { LAZY[i++](); idle(next); } }; setTimeout(() => idle(next), 600); });
/* draw the portal once ahead of time so its canvas is ready before anyone scrolls to it */
INTRO.then(() => setTimeout(() => idle(() => { if (!ROOT.classList.contains("no-portal") && scrollY < innerHeight * .5) { renderPortal({ top: 0 }, innerHeight); lastPS = ""; onScroll(); } }), 300));
const glIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("gl-on", e.isIntersecting && !REDUCED && TIER > 0)));
$$(".glitch").forEach(el => glIO.observe(el));

/* ---------- Menu previews ---------- */
const dwPanes = $$("#dwPv .pane");
function dwShow(i) { dwPanes.forEach((p, k) => p.classList.toggle("on", k === i)); }
$$(".dw-list a").forEach(a => { const i = +a.dataset.pv; a.addEventListener("pointerenter", () => dwShow(i)); a.addEventListener("focus", () => dwShow(i)); });
dwShow(0);

/* ---------- Live readouts: Regina time, scroll position, current section ---------- */
const clockA = $("#clock"), clockB = $("#heroClock"), clockC = $("#dwClock"), secName = $("#secName"), scrollPct = $("#scrollPct"), rulerMark = $("#rulerMark"), stack = $(".stack");
const CLOCK = (() => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Regina", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }); } catch (e) { return null; } })();
function tickClock() { if (document.hidden || !CLOCK) return; const t = CLOCK.format(new Date()); clockA.textContent = "Regina " + t; clockB.textContent = "Regina " + t; clockC.textContent = t.slice(0, 5); }
tickClock(); setInterval(tickClock, 1000);
let lastPct = "", lastName = "";


/* ---------- The E portal: the logo grows until you fly through it into the call log ----------
   Drawn on a screen-sized canvas, so the cost is the same at any zoom level (no giant layers to repaint). */
const portal = $("#portal"), pCv = $("#portalCv"), pCtx = pCv.getContext("2d"), pIn = $(".portal-in"), pCap = $(".portal-cap");
const EPATH = new Path2D(LOGO.g[0][0]), CPATH = new Path2D(LOGO.g[1][0]);
let lastPS = "", pW = 0, pH = 0, pD = 1;
function portalSetup() {
  const ok = innerWidth > 980 && innerHeight > 560 && !REDUCED;
  ROOT.classList.toggle("no-portal", !ok);
  pD = Math.min(window.devicePixelRatio || 1, TIER > 1 ? 1.5 : 1); pW = innerWidth; pH = innerHeight;
  pCv.width = pW * pD | 0; pCv.height = pH * pD | 0; lastPS = "";
}
portalSetup(); addEventListener("resize", debounce(() => { portalSetup(); onScroll(); }, 150));
function renderPortal(r, vh) {
  const p = clamp(-r.top / vh, 0, 1), key = (p * 600 | 0) + "";
  if (key === lastPS) return p; lastPS = key;
  pIn.style.visibility = p >= 1 ? "hidden" : "visible";
  pCap.style.opacity = (1 - clamp(p * 5, 0, 1)).toFixed(2);
  if (p >= 1) return p;
  const k = Math.min(pW, pH) / 1000, s = Math.exp(Math.log(80) * Math.pow(p, 1.7));
  const ox = pW / 2 + (960 - 1140) * k, oy = pH / 2 + (940 - 933) * k;
  const a = k * s, ex = ox + s * (pW / 2 - 1140 * k - ox), ey = oy + s * (pH / 2 - 933 * k - oy);
  const ctx = pCtx;
  ctx.setTransform(pD, 0, 0, pD, 0, 0); ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, pW, pH); ctx.fillStyle = "#0E0F12"; ctx.fillRect(0, 0, pW, pH);
  ctx.setTransform(pD * a, 0, 0, pD * a, pD * ex, pD * ey);
  ctx.globalCompositeOperation = "destination-out"; ctx.fill(EPATH);
  ctx.globalCompositeOperation = "source-over"; ctx.lineWidth = 4 / a; ctx.strokeStyle = "#01A3B8"; ctx.stroke(EPATH);
  ctx.fillStyle = "#01A3B8"; ctx.fill(CPATH);
  pCv.style.opacity = (1 - clamp((p - .8) / .16, 0, 1)).toFixed(3);
  return p;
}

/* ---------- Pixel seams: blocks of the next section's colour build up as its edge arrives ---------- */
const SEAMS = [];
if (!REDUCED && TIER > 0) {
  const blocks = $$("main > section").concat($$(".foot"));
  for (let i = 0; i < blocks.length - 1; i++) {
    const a = blocks[i], b = blocks[i + 1];
    if (a.id === "top") continue;
    const cb = getComputedStyle(b).backgroundColor; if (getComputedStyle(a).backgroundColor === cb) continue;
    const cv = document.createElement("canvas"); cv.className = "seam"; cv.setAttribute("aria-hidden", "true"); a.appendChild(cv);
    SEAMS.push({ a, cv, ctx: cv.getContext("2d", { willReadFrequently: true }), col: cb, cells: [], B: 40, last: -1 });
  }
}
function seamSize() {
  SEAMS.forEach(S => {
    const B = innerWidth <= 640 ? 22 : innerWidth <= 1100 ? 32 : 40, W = S.cv.clientWidth, H = S.cv.clientHeight;
    S.cv.width = W; S.cv.height = H; S.B = B; S.last = -1;
    const cols = Math.ceil(W / B), rows = Math.ceil(H / B); S.cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const fromBottom = (rows - 1 - r) / rows;
      S.cells.push({ x: c * B, y: H - (rows - r) * B, t: fromBottom * .62 + Math.random() * .36, acc: Math.random() < .08 });
    }
  });
}
seamSize(); addEventListener("resize", debounce(seamSize, 200));
function drawSeam(S, q) {
  const qi = Math.round(q * 60); if (qi === S.last) return; S.last = qi;
  const ctx = S.ctx, B = S.B; ctx.clearRect(0, 0, S.cv.width, S.cv.height);
  ctx.fillStyle = "#01A3B8"; for (const c of S.cells) if (c.acc && q > c.t - .14 && q <= c.t) ctx.fillRect(c.x, c.y, B, B);
  ctx.fillStyle = S.col; for (const c of S.cells) if (q > c.t) ctx.fillRect(c.x, c.y, B, B);
}

/* ---------- Scroll-driven bits: read everything first, then write ---------- */
const nav = $("#nav"), themed = $$("[data-theme]"), unitSec = $("#unit"), footBig = $("#footBig"), foot = $(".foot");
let sPend = false, lastFoot = -1;
function onScroll() {
  sPend = false;
  const vh = innerHeight, wide = innerWidth > 980, maxY = document.documentElement.scrollHeight - vh, sy = scrollY;
  const tr = themed.map(s => s.getBoundingClientRect());
  computeStages(vh);
  const probR = probSec.getBoundingClientRect(), p0 = stageP(0), p3 = stageP(2), ur = UNIT && wide ? unitSec.getBoundingClientRect() : null, fr = foot.getBoundingClientRect();
  const por = portal.getBoundingClientRect(), seamR = SEAMS.map(S => S.a.getBoundingClientRect());
  let dark = false;
  tr.forEach((r, i) => { if (r.top <= 40 && r.bottom > 40) dark = themed[i].dataset.theme !== "light"; });
  let pp = 0; if (!ROOT.classList.contains("no-portal") && por.bottom > 0 && por.top < vh) pp = renderPortal(por, vh);
  if (pp > 0 && pp < 1 && por.top < 0) dark = true;
  SEAMS.forEach((S, i) => { const b = seamR[i].bottom; if (b > -50 && b < vh + 400) drawSeam(S, clamp((vh - b) / (vh * .42), 0, 1)); });
  nav.classList.toggle("on-dark", dark); nav.classList.toggle("solid", sy > 40);
  const pct = maxY > 0 ? clamp(sy / maxY, 0, 1) : 0, pctS = String(Math.round(pct * 100)).padStart(3, "0");
  if (pctS !== lastPct) { lastPct = pctS; scrollPct.textContent = pctS + "%"; rulerMark.style.transform = "translate3d(0," + (pct * (vh - 4)).toFixed(1) + "px,0)"; }
  let nm = ""; tr.forEach((r, i) => { if (r.top <= vh * .5 && r.bottom > vh * .5) nm = themed[i].dataset.name || nm; });
  if (nm && nm !== lastName) { lastName = nm; scramble(secName, nm, 380); }
  if (stack && tr[0].bottom > 0 && !REDUCED && TIER > 0) stack.style.transform = "translate3d(0," + (sy * .35).toFixed(1) + "px,0)";
  if (probR.bottom > 0 && probR.top < vh) renderProblem(probR, vh);
  renderMonitor();
  renderCaptions(p0);
  fills.forEach(f => f.classList.toggle("on", p3 >= parseFloat(f.dataset.at)));
  if (UNIT) {
    if (ur) { if (ur.bottom > 0 && ur.top < vh) { const ep = clamp(-ur.top / (ur.height - vh), 0, 1), sep = Math.sin(Math.min(ep * 1.3, 1) * Math.PI / 2); UNIT.set(sep); partsLi.forEach((c, i) => c.classList.toggle("on", ep > .08 + i * .13)); } }
    else if (!UNIT.mob) { UNIT.set(.85); UNIT.mob = true; }
  }
}
addEventListener("scroll", () => { if (!sPend) { sPend = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", onScroll); onScroll();

/* ============================================================
   Sign-up: a short conversation with Eva.
   Every answer is cleaned, length-limited and checked without backtracking regexes.
   Submissions go to the Google Sheet and are emailed to the founders.
   ============================================================ */
const form = $("#form"), steps = $$(".step", form), logEl = $("#log"), nextB = $("#next"), backB = $("#back"), errLine = $("#stepErr"), errBox = $("#formError"), ticket = $("#ticket");
const ORDER = Object.freeze({ pilot: ["mode", "name", "business", "type", "city", "contact", "consent"], wait: ["mode", "name", "business", "type", "city", "contact", "interest", "consent"], investor: ["mode", "name", "business", "contact", "consent"] });
const LIMITS = Object.freeze({ name: 80, business: 120, city: 60, email: 120, phone: 24 });
const MODES = Object.freeze(["pilot", "wait", "investor"]);
const TYPES = Object.freeze(Array.from(form.querySelectorAll('input[name="type"]')).map(i => i.value));
const INTERESTS = Object.freeze(Array.from(form.querySelectorAll('input[name="interest"]')).map(i => i.value));
let MODE = "pilot", idx = 0, firstTouch = 0;

/* Strip control, zero-width and bidirectional characters; fold look-alike Unicode forms (NFKC). */
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁯﻿]/g;
function clean(v, max) { return String(v == null ? "" : v).normalize("NFKC").replace(INVISIBLE, "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max); }
function okEmail(e) {
  if (e.length < 6 || e.length > LIMITS.email) return false;
  for (let i = 0; i < e.length; i++) { const c = e.charCodeAt(i); if (c <= 32 || c >= 127) return false; }
  const at = e.indexOf("@"); if (at < 1 || at !== e.lastIndexOf("@")) return false;
  const dom = e.slice(at + 1), dot = dom.lastIndexOf(".");
  return dot > 0 && dot < dom.length - 2 && dom.indexOf("..") === -1 && dom[0] !== "." && dom[0] !== "-";
}
function okPhone(p) { if (p.length < 7 || p.length > LIMITS.phone) return false; let digits = 0; for (const ch of p) { if (ch >= "0" && ch <= "9") digits++; else if ("+()-. ".indexOf(ch) === -1) return false; } return digits >= 7 && digits <= 15; }
const pick = (n, allowed) => { const el = form.querySelector('input[name="' + n + '"]:checked'); const v = el ? el.value : ""; return allowed.indexOf(v) === -1 ? "" : v; };
function val(k) {
  switch (k) {
    case "mode": return pick("mode", MODES);
    case "type": return pick("type", TYPES);
    case "interest": return pick("interest", INTERESTS);
    case "consent": return $("#f-consent").checked ? "yes" : "";
    case "email": return clean($("#f-email").value, LIMITS.email).toLowerCase();
    case "website": return clean($("#f-website").value, 200);
    default: { const el = $("#f-" + k); return el ? clean(el.value, LIMITS[k] || 120) : ""; }
  }
}
const seq = () => ORDER[MODE], stepEl = k => steps.find(s => s.dataset.step === k);
function setTicket() {
  [["name", "name"], ["business", "business"], ["type", "type"], ["city", "city"], ["email", "email"]].forEach(([k, n]) => { const row = $('.tr[data-k="' + k + '"]', ticket), v = val(n); row.classList.toggle("set", !!v); $("b", row).textContent = v || "Not yet"; });
  const inv = MODE === "investor";
  $("#tkType").textContent = { pilot: "Pilot request", wait: "Waitlist", investor: "Investor or partner" }[MODE];
  $("#tkTitle").textContent = val("business") || (inv ? "New contact" : "New clinic");
  $("#tkBizL").textContent = inv ? "Organisation" : "Clinic";
  $("#bizQ").textContent = inv ? "Which organisation are you with?" : "Which clinic are you with?";
}
function show(i, focus) {
  idx = clamp(i, 0, seq().length - 1); const k = seq()[idx], n = seq().length;
  steps.forEach(s => { s.hidden = s.dataset.step !== k; }); errLine.textContent = "";
  $("#stepTxt").textContent = "Question " + (idx + 1) + " of " + n;
  $("#progBar").style.transform = "scaleX(" + (idx / (n - 1)).toFixed(3) + ")"; backB.disabled = idx === 0;
  nextB.textContent = idx === n - 1 ? { pilot: "Request my pilot", wait: "Join the waitlist", investor: "Send to the founders" }[MODE] : "Next";
  EVA_TALK = true; clearTimeout(show.t); show.t = setTimeout(() => { EVA_TALK = false; }, 900);
  if (focus) { const s = stepEl(k), f = $("input:not([type=radio]),input[type=radio]:checked", s) || $("input", s); if (f) setTimeout(() => f.focus({ preventScroll: true }), 60); }
}
function setMode(m) { if (MODES.indexOf(m) === -1) return; MODE = m; const r = form.querySelector('input[name="mode"][value="' + m + '"]'); if (r) r.checked = true; setTicket(); }
function presetMode(m) { setMode(m); if (idx === 0) show(1, false); }
const CHECK = {
  mode: () => (val("mode") ? "" : "Pick one to continue."),
  name: () => (val("name").length >= 2 ? "" : "Please tell me your name."),
  business: () => (val("business").length >= 2 ? "" : (MODE === "investor" ? "Which organisation is it?" : "Which clinic is it?")),
  type: () => (val("type") ? "" : "Pick the closest match."),
  city: () => (val("city").length >= 2 ? "" : "Which city is it in?"),
  contact: () => (!okEmail(val("email")) ? "That email doesn't look right." : (val("phone") && !okPhone(val("phone")) ? "That phone number doesn't look right." : "")),
  interest: () => (val("interest") ? "" : "Pick one to continue."),
  consent: () => (val("consent") ? "" : "Please tick the box so we can email you.")
};
function answerText(k) { return k === "mode" ? { pilot: "I run a clinic", wait: "Keep me posted", investor: "I'm an investor or partner" }[MODE] : k === "contact" ? val("email") : k === "consent" ? "Yes" : val(k); }
function logPair(k) { const q = $("legend", stepEl(k)).textContent; logEl.insertAdjacentHTML("beforeend", "<p>" + esc(q) + '</p><p class="a">' + esc(answerText(k)) + "</p>"); while (logEl.children.length > 4) logEl.removeChild(logEl.firstChild); }
function next() {
  const k = seq()[idx], e = CHECK[k](); if (!firstTouch) firstTouch = performance.now();
  $$("input.line", stepEl(k)).forEach(i => i.setAttribute("aria-invalid", e ? "true" : "false")); errLine.textContent = e; if (e) return;
  if (k === "mode") setMode(val("mode"));
  if (idx === seq().length - 1) { submit(); return; }
  logPair(k); show(idx + 1, true);
}
form.addEventListener("submit", ev => { ev.preventDefault(); next(); });
backB.addEventListener("click", () => { show(idx - 1, true); for (let j = 0; j < 2 && logEl.lastChild; j++) logEl.removeChild(logEl.lastChild); });
form.addEventListener("change", e => { if (e.target.type === "radio") { if (e.target.name === "mode") setMode(e.target.value); setTicket(); setTimeout(next, 260); } });
form.addEventListener("input", () => { if (!firstTouch) firstTouch = performance.now(); setTicket(); if (errLine.textContent) errLine.textContent = ""; });
const cell = s => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);
function withTimeout(ms) { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return { signal: c.signal, done: () => clearTimeout(t) }; }
async function submit() {
  errBox.classList.remove("show");
  const recent = (() => { try { return Date.now() - (Number(localStorage.getItem("evingo-sent")) || 0) < 120000; } catch (e) { return false; } })();
  /* Bots: hidden field filled, or the whole conversation done in under 2.5 seconds. Repeat sends within two minutes are ignored. */
  if (val("website") || recent || performance.now() - firstTouch < 2500) { done(); return; }
  nextB.disabled = true;
  const inv = MODE === "investor";
  const d = { name: val("name"), business: val("business"), email: val("email"), phone: val("phone"), type: inv ? "Other appointment-based business" : val("type"), city: inv ? "n/a" : val("city"), interest: MODE === "pilot" ? "Wants to be a pilot business" : inv ? "Keep me updated" : val("interest") };
  const label = { pilot: "Pilot request", wait: "Waitlist signup", investor: "Investor or partner" }[MODE];
  const F = CONFIG.GOOGLE_FORM, b = new URLSearchParams();
  b.append(F.fields.name, cell(d.name)); b.append(F.fields.business, cell(d.business)); b.append(F.fields.email, d.email); b.append(F.fields.type, d.type);
  b.append(F.fields.city, cell(d.city)); b.append(F.fields.phone, cell(d.phone)); b.append(F.fields.interest, d.interest); b.append(F.fields.consent, "Yes"); b.append(F.fields.source, (location.hostname || "evingo") + " " + MODE);
  const g = withTimeout(15000), m = withTimeout(15000);
  const toSheet = fetch("https://docs.google.com/forms/d/e/" + F.id + "/formResponse", { method: "POST", mode: "no-cors", body: b, signal: g.signal, referrerPolicy: "no-referrer", credentials: "omit" }).finally(g.done);
  const toEmail = fetch("https://formsubmit.co/ajax/" + encodeURIComponent(CONFIG.EMAIL_TARGET), {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, signal: m.signal, referrerPolicy: "no-referrer", credentials: "omit",
    body: JSON.stringify({ _subject: "Evingo: " + label + " from " + d.name, _template: "table", _captcha: "false", _replyto: d.email, Type: label, Name: d.name, Organisation: d.business, Email: d.email, Phone: d.phone || "Not given", "Clinic type": inv ? "Not asked" : d.type, City: inv ? "Not asked" : d.city, Interest: d.interest, Sent: new Date().toISOString() })
  }).finally(m.done);
  const res = await Promise.allSettled([toSheet, toEmail]);
  nextB.disabled = false;
  if (res.some(r => r.status === "fulfilled")) { try { localStorage.setItem("evingo-sent", String(Date.now())); } catch (e) { /* ignore */ } done(); }
  else { errBox.textContent = "Something went wrong sending that. Check your connection and try again."; errBox.classList.add("show"); }
}
function done() {
  form.hidden = true; const s = $("#success"); s.hidden = false; ticket.classList.add("is-sent");
  $("#sTitle").textContent = { pilot: "Thanks, we'll be in touch soon", wait: "You're on the waitlist", investor: "Thanks, the founders will reach out" }[MODE];
  $("#sText").textContent = { pilot: "We'll email you to set up a quick call about a pilot at your clinic.", wait: "We'll email you with updates and early access as Evingo develops.", investor: "Siddharth and Gurangad will email you to set up a conversation." }[MODE];
  s.focus({ preventScroll: true });
}
/* The contact address is assembled at runtime so it isn't sitting in the page for scrapers. */
(function () { const a = $("#mailLink"); if (!a) return; const addr = CONFIG.EMAIL_TARGET.indexOf("@") > 0 ? CONFIG.EMAIL_TARGET : ""; if (addr) { a.href = "mailto:" + addr + "?subject=" + encodeURIComponent("Evingo"); a.textContent = addr; } })();
show(0, false); setTicket();
