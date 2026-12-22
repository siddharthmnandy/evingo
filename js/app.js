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

/* ---------- Intro: the unit opens ----------
   A short film (img/unit/open.*, rendered from the same 3D model): the ring lights up in the dark, Eva answers, the box
   opens and each part is named as it lifts out, then it snaps shut. The last frame is the still in #inLit, which glides
   into the hero frame and becomes the particle drawing. */
let introResolve; const INTRO = new Promise(r => { introResolve = r; });
let handoffResolve; const HANDOFF = new Promise(r => { handoffResolve = r; });
const FONTS_READY = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
const UNIT_FIG = .84; /* width of the unit in the particle frame, as a share of the frame's drawing size */
(function () {
  const intro = $("#intro"); let done = false;
  const finish = () => {
    if (done) return; done = true;
    try { sessionStorage.setItem("evingo-intro", "1"); } catch (e) { /* ignore */ }
    document.body.classList.remove("locked"); if (intro) intro.remove(); gArmed = true; handoffResolve(false); introResolve();
  };
  if (!intro || REDUCED || ROOT.classList.contains("no-intro") || !intro.animate) { finish(); return; }
  document.body.classList.add("locked");
  const fly = $("#inFly"), film = $("#inFilm"), litImg = $("#inLit"), bg = $("#inBg"), say = $("#inSay"), skipB = $("#introSkip"), list = $("#inList"), items = $$("li", list);
  const SOFT = "cubic-bezier(.45,.05,.35,1)", GLIDE = "cubic-bezier(.6,0,.15,1)", OUT = "cubic-bezier(.2,.7,.2,1)";
  const go = (el, kf, duration, delay, easing) => el.animate(kf, { duration, delay: delay || 0, easing: easing || SOFT, fill: "both" });
  /* seconds into the film: when each part starts to lift, when the list clears, when the closed unit takes over */
  const LIFTS = [1.18, 1.36, 1.52, 1.68, 1.84, 1.98, 2.12], CLEAR = 3.02, HANDOVER = 3.72;
  let leaving = false, rolling = false, timer = 0;
  items.forEach((li, i) => li.style.setProperty("--i", i));
  function roll() {
    if (leaving || done) return;
    const t = film.currentTime;
    say.classList.toggle("on", t > .32 && t < .98);
    items.forEach((li, i) => li.classList.toggle("on", t >= LIFTS[i])); list.classList.toggle("off", t >= CLEAR);
    if (film.ended || t >= HANDOVER) { fly.style.opacity = "1"; leave(); return; }
    requestAnimationFrame(roll);
  }
  /* video compression shifts the background by a shade, so the backdrop takes its colour from the film itself */
  function matchBlack() { try { const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d"); x.drawImage(film, 60, 60, 8, 8, 0, 0, 1, 1); const p = x.getImageData(0, 0, 1, 1).data; if (p[3] === 255 && p[0] + p[1] + p[2] < 90) bg.style.background = "rgb(" + p[0] + "," + p[1] + "," + p[2] + ")"; } catch (e) { /* keep the page colour */ } }
  function play() { if (leaving || done || timer) return; rolling = true; matchBlack(); film.style.opacity = "1"; go(film, [{ opacity: 0 }, { opacity: 1 }], 380); roll(); }
  /* no video (blocked, slow or unsupported): the closed unit simply fades up, says hello and moves on */
  function plain() { if (leaving || done || timer) return; go(fly, [{ opacity: 0 }, { opacity: 1 }], 600); say.classList.add("on"); timer = setTimeout(leave, 1300); }
  function leave() {
    if (leaving || done) return; leaving = true; clearTimeout(timer); $("#figName").textContent = "The Evingo unit";
    fly.style.opacity = "1"; list.classList.add("off"); say.classList.remove("on"); film.pause(); go(film, [{ opacity: 0 }], rolling ? 90 : 1);
    const st = $("#morph").parentElement.getBoundingClientRect(), r = fly.getBoundingClientRect();
    const seen = st.width && st.top < innerHeight * .92, k = Math.min(st.width, st.height) * .86 * UNIT_FIG / r.width;
    const dx = st.left + st.width / 2 - (r.left + r.width / 2), dy = st.top + st.height / 2 - (r.top + r.height / 2);
    go(bg, [{ opacity: 1 }, { opacity: 0 }], 850, 50);
    go(skipB, [{ opacity: 0 }], 250);
    const move = go(fly, [{ transform: "none" }, { transform: seen ? "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) scale(" + k.toFixed(4) + ")" : "translateY(-24px) scale(.94)" }], 1050, 0, GLIDE);
    /* the page settles in underneath, one piece after another */
    [$("#nav"), $(".hero .spec"), $("#h1"), $(".hero .lede"), $(".hero .ctas")].forEach((el, i) => { if (el) el.animate([{ opacity: 0, transform: "translateY(" + (i ? 26 : 0) + "px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 200 + i * 80, easing: OUT, fill: "backwards" }); });
    setTimeout(() => handoffResolve(true), seen ? 720 : 300); /* particles take over as it lands */
    go(fly, [{ opacity: 1 }, { opacity: 0 }], 520, seen ? 960 : 250).finished.then(finish, finish);
  }
  /* skipping never cuts: the film fades to the closed unit, which then glides in as usual */
  const skip = () => { if (leaving || done || timer) return; go(film, [{ opacity: 0 }], 220); go(fly, [{ opacity: 0 }, { opacity: 1 }], 220); list.classList.add("off"); timer = setTimeout(leave, 200); };
  $("#introSkip").addEventListener("click", skip); intro.addEventListener("click", skip);
  ["wheel", "touchmove", "keydown"].forEach(n => addEventListener(n, skip, { passive: true, once: true }));
  const gaveUp = new Promise(r => setTimeout(() => r(false), 3200));
  const type = film.canPlayType('video/webm; codecs="vp9"') ? "webm" : "mp4";
  const loaded = new Promise(r => { film.addEventListener("canplaythrough", () => r(true), { once: true }); film.addEventListener("error", () => r(false), { once: true }); });
  film.preload = "auto"; film.src = "img/unit/open." + type; film.load();
  Promise.all([Promise.race([loaded, gaveUp]), litImg.decode().catch(() => {})]).then(([ok]) => { if (done || leaving || timer) return; if (!ok) { plain(); return; } film.play().then(play, plain); });
  setTimeout(finish, 9000);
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
    x => { /* the same view of the unit as the intro render, traced from the 3D model */
      const U = {lid: [[632,408],[609,416],[581,422],[552,421],[524,415],[19,222],[7,214],[2,202],[8,193],[22,183],[418,9],[436,4],[456,1],[478,2],[498,5],[966,135],[984,144],[995,153],[998,163],[990,172]],low: [[626,635],[605,644],[579,650],[549,649],[524,642],[39,428],[25,419],[21,407],[26,395],[40,384],[422,188],[437,183],[458,181],[479,181],[498,186],[949,333],[967,341],[979,351],[980,362],[973,373]],ring: [[608,291],[594,298],[576,303],[558,306],[537,307],[517,306],[498,303],[479,299],[465,292],[456,285],[449,277],[446,267],[449,258],[456,250],[465,243],[479,237],[496,233],[514,229],[534,229],[553,229],[572,232],[588,237],[602,243],[614,250],[622,257],[623,267],[623,275],[618,284]],slots: [[[401,63],[388,68]],[[428,64],[400,77]],[[442,72],[423,81]],[[474,71],[430,93]],[[510,70],[432,107]],[[519,81],[464,107]],[[562,75],[460,126]],[[598,74],[461,141]],[[595,91],[506,135]],[[629,89],[512,149]],[[664,88],[517,165]],[[665,103],[560,160]],[[668,120],[602,155]],[[703,119],[609,170]],[[738,119],[616,186]],[[738,137],[661,179]],[[744,152],[702,176]],[[774,153],[716,188]],[[783,169],[752,187]],[[800,179],[781,190]],[[826,184],[801,200]],[[843,195],[832,202]]]}, w = S * UNIT_FIG, X0 = (S - w) / 2, Y0 = (S - w * .65) / 2;
      const path = (p, close) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](X0 + a / 1000 * w, Y0 + b / 1000 * w)); if (close) x.closePath(); };
      const cut = f => { x.globalCompositeOperation = "destination-out"; f(); x.globalCompositeOperation = "source-over"; };
      x.fillStyle = x.strokeStyle = INK; x.lineCap = "round"; x.lineJoin = "round";
      U.lid.forEach((p, i) => { const j = (i + 1) % U.lid.length; path([p, U.lid[j], U.low[j], U.low[i]], true); x.fill(); x.lineWidth = 1; x.stroke(); });
      cut(() => { path(U.lid, true); x.lineWidth = 9; x.stroke(); x.fill(); }); path(U.lid, true); x.fill();
      cut(() => { x.lineWidth = 5; U.slots.forEach(s => { path(s); x.stroke(); }); path(U.ring, true); x.lineWidth = 17; x.stroke(); });
      x.strokeStyle = TEAL; path(U.ring, true); x.lineWidth = 9; x.stroke(); },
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
  /* the intro hands its unit over: particles start in the unit's shape, on the spot */
  cv.style.opacity = "0";
  HANDOFF.then(fromIntro => {
    if (fromIntro) { if (!RAW[3]) RAW[3] = raw(RAWF[3]); if (!SH[3]) SH[3] = toSH(RAW[3]); cur = 3; t0 = 0; swirl = 0; ry = rx = 0; if (figName) figName.textContent = FIGS[3]; const s = Math.min(W, H) * .86; for (let i = 0; i < N; i++) { X[i] = W / 2 + SH[3][i * 4] * s; Y[i] = H / 2 + SH[3][i * 4 + 1] * s; VX[i] = VY[i] = 0; } }
    cv.style.opacity = ""; if (cv.animate && !REDUCED) cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-in-out" });
  });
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

/* ---------- The unit: a studio render of every part, stacked so scrolling lifts the box apart ----------
   Each file in img/unit/ is one part on a transparent background, all framed the same way (268 x 226 units).
   Drawn back to front; up and across are how far a part travels when the unit is fully open. */
const UNIT = (function () {
  const scene = $("#scene"); if (!scene) return null;
  const VW = 268, VH = 226, PARTS = [
    { id: "base", part: "base", up: 0, across: 0 },
    { id: "ssd", part: "ssd", up: 36, across: 38, tag: ["E", 76, 48] },
    { id: "ata", part: "ata", up: 52, across: -10, tag: ["F", 10, 51] },
    { id: "cpu", part: "cpu", up: 100, across: 0, tag: ["D", 88, 47] },
    { id: "cool", part: "cool", up: 140, across: 12, tag: ["C", 86, 38] },
    { id: "ring", part: "ring", up: 176, across: -52, tag: ["B", 35, 51] },
    { id: "front", part: "base", up: 0, across: 0, tag: ["G", 93, 85] },
    { id: "lid", part: "lid", up: 228, across: 0, tag: ["A", 77, 17] },
    { id: "screws", part: "lid", up: 242, across: 0 }
  ];
  /* the lid leaves first and every other part follows a beat later */
  const LAG = { ring: .1, cool: .19, cpu: .28, ssd: .36, ata: .45 };
  let ly = [], lastSep = 0;
  const api = { mob: false, set(sep) { lastSep = sep; scene.style.setProperty("--tag", clamp((sep - .55) / .3, 0, 1).toFixed(2)); ly.forEach((el, i) => { const p = PARTS[i], u = clamp((sep - (LAG[p.part] || 0)) / .55, 0, 1), k = 1 - Math.pow(1 - u, 3); el.style.transform = "translate3d(" + (p.across * k / VW * 100).toFixed(2) + "%," + (-p.up * k / VH * 100).toFixed(2) + "%,0)"; }); } };
  function focus(part) { scene.classList.toggle("focus", !!part); ly.forEach((el, i) => el.classList.toggle("hl", PARTS[i].part === part)); }
  function build() {
    scene.innerHTML = PARTS.map(p => '<div class="ly"><img src="img/unit/' + p.id + '.webp" alt="" width="1072" height="904" decoding="async" draggable="false">' + (p.tag ? '<i style="left:' + p.tag[1] + "%;top:" + p.tag[2] + '%">' + p.tag[0] + "</i>" : "") + "</div>").join("");
    ly = $$(".ly", scene);
    $$("#parts li").forEach(li => { li.addEventListener("pointerenter", () => focus(li.dataset.l)); li.addEventListener("pointerleave", () => focus("")); });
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
const secName = $("#secName"), scrollPct = $("#scrollPct"), rulerMark = $("#rulerMark"), stack = $(".stack");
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
    if (ur) { if (ur.bottom > 0 && ur.top < vh) { const ep = clamp(-ur.top / (ur.height - vh), 0, 1), sep = Math.sin(Math.min(ep * 1.3, 1) * Math.PI / 2); UNIT.set(sep); partsLi.forEach((c, i) => c.classList.toggle("on", sep > .1 + i * .085)); } }
    else if (!UNIT.mob) { UNIT.set(1); UNIT.mob = true; }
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
