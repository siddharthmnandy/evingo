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

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ROOT = document.documentElement;
const REDUCED = ROOT.classList.contains("reduced");
/* sections only pin on windows wide and tall enough to show all of their content (matches style.css) */
const PIN = matchMedia("(min-width:980.02px) and (min-height:639.02px)");
/* empty stretch under each pinned section, in window heights (padding-bottom in style.css) */
const REST = .08;
const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
  Q.dpr = [1, 1.5, 1.75][TIER];
  Q.smooth = TIER === 2 && !REDUCED;
  ROOT.dataset.tier = TIER;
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
$("#yr").textContent = new Date().getFullYear();
if (!location.hash) scrollTo(0, 0);

/* ---------- Eva ---------- */
function evaSVG() {
  /* Eva's mark is the unit's light ring, with the chevron from the logo and two voice bars inside it */
  return '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="18" fill="#0D1012"/><circle cx="20" cy="20" r="18" fill="none" stroke="#19B9CE" stroke-width="4"/><path d="M13.5 14.5l5.5 5.5-5.5 5.5" fill="none" stroke="#19B9CE" stroke-width="3"/><rect class="vb" x="22.6" y="16" width="2.2" height="8" fill="#fff"/><rect class="vb" x="27" y="13.6" width="2.2" height="12.8" fill="#fff"/></svg>';
}
const evaIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("on", e.isIntersecting)));
$$("[data-eva]").forEach(el => { el.innerHTML = evaSVG(el.dataset.eva); evaIO.observe(el); });
let EVA_TALK = false;

/* ---------- Intro: the unit opens ----------
   A short film (img/unit/open.*, rendered from the same 3D model): the ring lights up in the dark, Eva answers, the box
   opens and each part is named as it lifts out, then it snaps shut. The last frame is the still in #inLit, which glides
   into its place in the hero and stays there. */
let introResolve; const INTRO = new Promise(r => { introResolve = r; });
(function () {
  const intro = $("#intro"); let done = false;
  /* The page comes in gently. Pieces that never overlap the unit settle first; the headline, which sits over the unit,
     rises in line by line (blur to sharp) only once the unit has landed, so nothing ever pops in front of it. */
  const EASE_IN = "cubic-bezier(.2,.7,.2,1)";
  const rise = (el, delay, dist, duration, blur) => { if (el) el.animate([{ opacity: 0, transform: "translateY(" + dist + "px)", filter: blur ? "blur(10px)" : "blur(0px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }], { duration, delay, easing: EASE_IN, fill: "backwards" }); };
  const settleRest = d0 => [$("#nav"), $(".hx-peek"), $(".hx-spec"), $(".hx-journey")].forEach((el, i) => rise(el, d0 + i * 110, i ? 24 : 0, 800));
  const revealHero = d0 => {
    rise($(".hx-kicker"), d0, 14, 800);
    $$("#h1 > span").forEach((s, i) => rise(s, d0 + 120 + i * 140, 34, 1100, true));
    rise($(".hero .lede"), d0 + 600, 20, 900); rise($(".hero .ctas"), d0 + 720, 20, 900);
  };
  /* (without the intro, the same reveal runs from style.css on the very first frame: html.no-intro) */
  const finish = () => {
    if (done) return; done = true;
    try { sessionStorage.setItem("evingo-intro", "1"); } catch (e) { /* ignore */ }
    document.body.classList.remove("locked"); if (intro) intro.remove(); const u = $("#heroUnit"); if (u) u.style.opacity = ""; gArmed = true; introResolve();
  };
  if (!intro || REDUCED || ROOT.classList.contains("no-intro") || !intro.animate) { finish(); return; }
  document.body.classList.add("locked");
  const fly = $("#inFly"), film = $("#inFilm"), litImg = $("#inLit"), bg = $("#inBg"), say = $("#inSay"), skipB = $("#introSkip"), list = $("#inList"), items = $$("li", list);
  const SOFT = "cubic-bezier(.45,.05,.35,1)", GLIDE = "cubic-bezier(.6,0,.15,1)", OUT = "cubic-bezier(.2,.7,.2,1)";
  const go = (el, kf, duration, delay, easing) => el.animate(kf, { duration, delay: delay || 0, easing: easing || SOFT, fill: "both" });
  /* seconds into the film: when each part starts to lift, when the list clears, when the closed unit takes over */
  const LIFTS = [1.18, 1.36, 1.52, 1.68, 1.84, 1.98, 2.12], CLEAR = 2.92, HANDOVER = 3.77;
  let leaving = false, rolling = false, timer = 0, guard = setTimeout(finish, 9000);
  items.forEach((li, i) => li.style.setProperty("--i", i));
  function roll() {
    if (leaving || done || timer) return;
    const t = film.currentTime;
    say.classList.toggle("on", t > .32 && t < .98);
    items.forEach((li, i) => li.classList.toggle("on", t >= LIFTS[i])); list.classList.toggle("off", t >= CLEAR);
    if (film.ended || t >= HANDOVER) { fly.style.opacity = "1"; leave(); return; }
    requestAnimationFrame(roll);
  }
  /* video compression shifts the background by a shade, so the backdrop takes its colour from the film itself */
  function matchBlack() { try { const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d"); x.drawImage(film, 60, 60, 8, 8, 0, 0, 1, 1); const p = x.getImageData(0, 0, 1, 1).data; if (p[3] === 255 && p[0] + p[1] + p[2] < 90) bg.style.background = "rgb(" + p[0] + "," + p[1] + "," + p[2] + ")"; } catch (e) { /* keep the page colour */ } }
  function play() { if (leaving || done || timer) return; rolling = true; if (!bg.style.background) matchBlack(); film.style.opacity = "1"; go(film, [{ opacity: 0 }, { opacity: 1 }], 380); roll(); }
  /* no video (blocked, slow or unsupported): the closed unit simply fades up, says hello and moves on */
  function plain() { if (leaving || done || timer) return; go(fly, [{ opacity: 0 }, { opacity: 1 }], 600); say.classList.add("on"); timer = setTimeout(leave, 1300); }
  function leave() {
    if (leaving || done) return; leaving = true; clearTimeout(timer); clearTimeout(guard); guard = setTimeout(finish, 3500);
    fly.style.opacity = "1"; list.classList.add("off"); say.classList.remove("on"); film.pause(); go(film, [{ opacity: 0 }], rolling ? 90 : 1);
    /* land exactly on the unit in the hero, then swap for it; it is laid out at its final size so it arrives sharp */
    /* the hero shows a tilted close-up of the lid: land on its untilted box, then tilt as it settles */
    const hu = $("#heroUnit"), endT = getComputedStyle(hu).transform; hu.style.transform = "none";
    const st = hu.getBoundingClientRect(), r = fly.getBoundingClientRect(), seen = st.width && st.top < innerHeight * .96; hu.style.transform = "";
    if (seen) { intro.appendChild(fly); fly.classList.add("landing"); fly.style.left = st.left + "px"; fly.style.top = st.top + "px"; fly.style.width = st.width + "px"; }
    go(bg, [{ opacity: 1 }, { opacity: 0 }], 850, 50);
    /* the film's black frame closes in to the hero's tile, so the unit is cropped exactly where the page will crop it */
    if (seen) { const top = $("#top"), hr = top.getBoundingClientRect(), rad = parseFloat(getComputedStyle(top).borderTopLeftRadius) || 0;
      go(intro, [{ clipPath: "inset(0px 0px 0px 0px round 0px)" }, { clipPath: "inset(" + Math.max(0, hr.top).toFixed(1) + "px " + (innerWidth - hr.right).toFixed(1) + "px " + Math.max(0, innerHeight - hr.bottom).toFixed(1) + "px " + hr.left.toFixed(1) + "px round " + rad + "px)" }], 1150, 0, GLIDE); }
    go(skipB, [{ opacity: 0 }], 250);
    const move = go(fly, seen ? [{ transform: "translate(" + (r.left - st.left).toFixed(2) + "px," + (r.top - st.top).toFixed(2) + "px) scale(" + (r.width / st.width).toFixed(5) + ")" }, { transform: endT && endT !== "none" ? endT : "none" }] : [{ transform: "none" }, { transform: "translateY(-24px) scale(.94)" }], 1150, 0, GLIDE);
    /* the page settles in underneath: the pieces clear of the unit while it lands, the headline once it has landed */
    settleRest(260); revealHero(seen ? 1080 : 420);
    if (seen) {
      /* the hero is painted underneath for two frames before the still goes, so nothing can flash */
      hu.style.opacity = ".001";
      const ready = Promise.race([Promise.all($$("img", hu).map(im => im.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2000))]);
      Promise.all([move.finished, ready]).then(() => { hu.style.opacity = ""; requestAnimationFrame(() => requestAnimationFrame(finish)); }, finish);
    }
    else go(fly, [{ opacity: 1 }, { opacity: 0 }], 520, 350).finished.then(finish, finish);
  }
  /* skipping never cuts: the film fades to the closed unit, which then glides in as usual */
  const skip = () => { if (leaving || done || timer) return; go(film, [{ opacity: 0 }], 220); go(fly, [{ opacity: 0 }, { opacity: 1 }], 220); list.classList.add("off"); timer = setTimeout(leave, 200); };
  $("#introSkip").addEventListener("click", skip); intro.addEventListener("click", skip);
  /* scrolling skips the intro but must not move the page underneath while the unit is landing */
  const onScrollTry = e => { if (e.cancelable) e.preventDefault(); skip(); }, TRY = ["wheel", "touchmove"];
  TRY.forEach(n => addEventListener(n, onScrollTry, { passive: false })); INTRO.then(() => TRY.forEach(n => removeEventListener(n, onScrollTry)));
  addEventListener("resize", () => { if (leaving) finish(); });
  const onKey = e => { if (done) { removeEventListener("keydown", onKey); return; } if ([" ", "PageDown", "PageUp", "End", "Home", "ArrowDown", "ArrowUp"].includes(e.key)) e.preventDefault(); skip(); };
  addEventListener("keydown", onKey);
  const gaveUp = new Promise(r => setTimeout(() => r(false), 3200));
  /* the sharp film for big or dense screens, a lighter one for phones; H.264 first because nearly every device decodes it in hardware */
  const NET = NAVI.connection || {}, slow = SAVE || /2g|3g/.test(NET.effectiveType || ""), need = $(".in-set").offsetWidth * Math.min(window.devicePixelRatio || 1, 2);
  const big = need > 900 && Math.min(screen.width, screen.height) > 500 && MEM > 2 && CORES > 2 && (NET.downlink || 10) >= 5, type = film.canPlayType('video/mp4; codecs="avc1.64002A"') ? "mp4" : "webm";
  if (slow) { Promise.race([litImg.decode(), new Promise((_, no) => setTimeout(no, 4000))]).then(plain, () => { if (!leaving && !timer) finish(); }); return; }
  const loaded = new Promise(r => { film.addEventListener("canplaythrough", () => r(true), { once: true }); film.addEventListener("error", () => r(false), { once: true });
    /* iPhones only fetch the start of a video until it is told to play */
    film.addEventListener("suspend", () => { if (film.readyState < 4 && !done && !leaving && !timer) film.play().then(() => r(true), () => r(false)); }, { once: true }); });
  film.preload = "auto"; film.muted = true; film.src = "img/unit/open" + (big ? "" : "-s") + "." + type; film.load();
  Promise.all([Promise.race([loaded, gaveUp]), litImg.decode().catch(() => {})]).then(([ok]) => { if (done || leaving || timer) return; if (!ok) { plain(); return; } matchBlack(); film.play().then(play, plain); });
})();

/* ---------- Smooth scroll on capable devices ---------- */
let lenis = null;
function lenisRaf(t) { if (lenis) lenis.raf(t); }
addEventListener("load", () => INTRO.then(() => { if (Q.smooth && window.Lenis) { lenis = new window.Lenis({ lerp: .09 }); addLoop(lenisRaf); } }));
TIER_CBS.push(() => { if (!Q.smooth && lenis) { delLoop(lenisRaf); lenis.destroy(); lenis = null; } });
function goTo(sel) { const el = $(sel); if (!el) return; const h = $("h1,h2", el) || el; h.tabIndex = -1; h.focus({ preventScroll: true }); toY(topOf(el) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)); }
/* where something sits in the page, ignoring any transform it has at the moment */
function topOf(el) { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; }
function toY(y) { if (lenis) lenis.scrollTo(y, { duration: 1.3 }); else scrollTo({ top: y, behavior: REDUCED ? "auto" : "smooth" }); }

/* ---------- Layered drawer menu ---------- */
const menuBtn = $("#menuBtn"), drawer = $("#drawer");
let menuT = 0;
function setMenu(open) {
  clearTimeout(menuT);
  if (open && drawer.hidden) { drawer.hidden = false; void drawer.offsetWidth; }
  if (!open) menuT = setTimeout(() => { if (!document.body.classList.contains("menu-open")) drawer.hidden = true; }, 800);
  document.body.classList.toggle("menu-open", open); menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.textContent = open ? "Close" : "Menu";
  drawer.setAttribute("aria-hidden", String(!open)); if (lenis) (open ? lenis.stop() : lenis.start());
  drawer.inert = !open; $("#main").inert = open; $(".foot").inert = open;
  if (open) menuT = setTimeout(() => { const a = $("a", drawer); if (a) a.focus({ preventScroll: true }); }, 400);
}
menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); } });
$$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
  const h = a.getAttribute("href"); if (!h || h.length < 2 || !/^#[a-z][\w-]*$/i.test(h)) return;
  e.preventDefault(); const was = document.body.classList.contains("menu-open"); setMenu(false);
  if (a.dataset.mode) presetMode(a.dataset.mode);
  setTimeout(() => goTo(h), was ? 450 : 0);
}));

/* ---------- The phone test: ten calls ring one after another as you scroll ---------- */
const callCount = $("#callCount"), odo = $("#odo"), calls = $$("#calls li"), phoneShot = $("#phoneShot"), callsKey = $("#callsKey"), probSec = $("#problem");
const ANSWERED = new Set([1, 6]), SEG = .085, START = .06;
let lastLog = "";
/* the chip above the phone: who it's calling, for how long, and how it ended */
const phChip = $("#phChip"); let phTimer = 0;
function phoneChip(ringing, done) {
  if (!phChip) return; clearInterval(phTimer);
  const label = phChip.children[1], time = phChip.children[2], n = x => String(x).padStart(2, "0");
  if (ringing >= 0) { phChip.className = "ph-chip ring"; label.textContent = "Calling clinic " + n(ringing + 1); let s = 0; time.textContent = "0:00"; phTimer = setInterval(() => { s++; time.textContent = "0:" + n(s); }, 1000); return; }
  if (done >= 10) { phChip.className = "ph-chip miss"; label.textContent = "8 of 10 never picked up"; time.textContent = ""; return; }
  if (done > 0) { const ok = ANSWERED.has(done - 1); phChip.className = "ph-chip " + (ok ? "ok" : "miss"); label.textContent = "Clinic " + n(done) + (ok ? " answered" : " · no answer"); time.textContent = ""; return; }
  phChip.className = "ph-chip"; label.textContent = "Ready to dial"; time.textContent = "";
}
function renderProblem(r, vh) {
  const wide = PIN.matches;
  const p = wide ? clamp((vh * .35 - r.top) / (r.height - vh * (.75 + REST)), 0, 1) : clamp((vh * .75 - r.top) / (r.height * .8), 0, 1);
  const k = (p - START) / SEG, done = clamp(Math.floor(k + .3), 0, 10), cur = Math.floor(k);
  const ringing = cur >= 0 && cur < 10 && k - cur < .7 ? cur : -1;
  const key = done + "," + ringing + "," + (p > .97);
  if (key === lastLog) return; lastLog = key;
  phoneShot.className = "phone-shot " + (done >= 10 ? "missed" : done > 0 || ringing >= 0 ? "ring" : "idle");
  phoneShot.classList.toggle("calling", ringing >= 0); phoneShot.classList.toggle("ok", ringing < 0 && done > 0 && done < 10 && ANSWERED.has(done - 1));
  phoneChip(ringing, done);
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
}

/* ---------- The call monitor: three screens go live in turn as you scroll ---------- */
const callSec = $("#call"), mpanes = $$(".mpane"), monTrace = $("#monTrace"), monState = $("#monState");
let STAGE = [0, 0, 0], MONP = 0, lastMon = "";
function computeStages(vh) {
  if (PIN.matches) {
    const r = callSec.getBoundingClientRect(), P = clamp(-r.top / (r.height - vh * (1 + REST)) * 1.02, 0, 1);
    STAGE = [0, 1, 2].map(i => clamp(P * 3.15 - i * 1.05, 0, 1)); MONP = P; return;
  }
  const R = mpanes.map(p => p.getBoundingClientRect());
  /* panes that share a row take turns from left to right */
  STAGE = R.map(r => { const row = R.filter(o => Math.abs(o.top - r.top) < 4); return clamp((vh * .85 - r.top) / (r.height * .9) * row.length - row.indexOf(r), 0, 1); });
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
  const li = STAGE.findIndex(v => v > 0 && v < 1);
  monState.parentElement.classList.toggle("live", li >= 0);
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
      if (isPick && picked) ctx.fillStyle = "#19B9CE";
      else if (taken.has(i + "-" + j)) ctx.fillStyle = "#3A4048";
      else if (!picked && idx === scan % 50) ctx.fillStyle = "#7FD8E3";
      else ctx.fillStyle = "#1C2025";
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill();
    }
    if (picked) { ctx.save(); ctx.strokeStyle = "#EEF1F2"; ctx.lineWidth = 3; ctx.beginPath(); const q = [L + cw * PICK[0] + gap / 2 - 3, T + rh * PICK[1] + gap / 2 - 3, cw - gap + 6, rh - gap + 6]; ctx.rect(q[0], q[1], q[2], q[3]); ctx.stroke(); ctx.restore(); ctx.fillStyle = "#071012"; ctx.font = '700 13px "Archivo", system-ui, sans-serif'; ctx.textAlign = "center"; ctx.fillText("10:30", L + cw * (PICK[0] + .5), T + rh * (PICK[1] + .5)); }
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
    scene.innerHTML = PARTS.map(p => '<div class="ly"><img src="img/unit/' + p.id + '-s.webp" srcset="img/unit/' + p.id + '-s.webp 900w, img/unit/' + p.id + '.webp 1800w" sizes="(max-width:640px) 60vw, (max-width:980px) 72vw, min(48vw,60vh)" alt="" width="1800" height="1518" decoding="async" draggable="false">' + (p.tag ? '<i style="left:' + p.tag[1] + "%;top:" + p.tag[2] + '%">' + p.tag[0] + "</i>" : "") + "</div>").join("");
    ly = $$(".ly", scene);
    /* every part appears together, never a half-loaded unit */
    const shown = () => { ly.forEach(el => { el.style.opacity = ""; }); }; ly.forEach(el => { el.style.opacity = "0"; });
    Promise.race([Promise.all($$("img", scene).map(im => im.decode().catch(() => {}))), new Promise(r => setTimeout(r, 6000))]).then(shown);
    $$("#parts li").forEach(li => { li.addEventListener("pointerenter", () => focus(li.dataset.l)); li.addEventListener("pointerleave", () => focus("")); });
    api.set(lastSep);
  }
  lazy(scene, build, "1500px 0px");
  return api;
})();
const partsLi = $$("#parts li");

/* ---------- What Eva handles: the list picks which mini-screen is shown ---------- */
const FEAT = (function () {
  const sec = $("#features"), shot = $("#featShot"), caps = $$(".capr"), screens = $$(".fs", shot), n = caps.length;
  let cur = -1;
  function pick(i) {
    if (i === cur) return; cur = i;
    caps.forEach((o, k) => o.classList.toggle("act", k === i)); screens.forEach((m, k) => m.classList.toggle("on", k === i));
  }
  const side = () => shot.offsetLeft > caps[0].offsetWidth / 2; /* the screen sits beside the list, not above it */
  const range = vh => sec.offsetHeight - vh * 1.04;
  caps.forEach((c, i) => $("button", c).addEventListener("click", () => {
    const vh = innerHeight; if (PIN.matches) toY(topOf(sec) + (i + .45) / n * range(vh)); else toY(topOf(c) - (side() ? vh * .3 : shot.offsetHeight + 102));
  }));
  const syncAria = () => caps.forEach((c, i) => $("button", c).setAttribute("aria-expanded", String(!PIN.matches || i === cur)));
  pick(0); syncAria(); let pinned = PIN.matches;
  return {
    render(vh) {
      if (PIN.matches !== pinned) { pinned = PIN.matches; syncAria(); }
      const r = sec.getBoundingClientRect(); if (r.bottom < -vh || r.top > vh * 1.5) return; const was = cur;
      if (PIN.matches) { const x = clamp(-r.top / range(vh), 0, .9999) * n, i = Math.floor(x); pick(i); caps.forEach((c, k) => c.style.setProperty("--g", k === i ? (x - i).toFixed(3) : "0")); }
      else { const b = shot.getBoundingClientRect().bottom, line = side() ? vh * .5 : b + (vh - b) * .34; let i = 0; caps.forEach((c, k) => { if (c.getBoundingClientRect().top < line) i = k; }); pick(i); }
      if (cur !== was) syncAria();
    }
  };
})();

/* ---------- Pilot steps (play once when visible) ---------- */
function once(el, fn, th) { if (!el) return; const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: th || .4 }); o.observe(el); }
once($("#steps"), () => { $("#steps").style.setProperty("--s", "1"); });

/* A real team photo replaces the workbench render once CONFIG.TEAM_PHOTO is set */
if (CONFIG.TEAM_PHOTO) { const t = $("#teamShot"), was = t.src; t.onerror = () => { t.onerror = null; t.src = was; }; t.src = CONFIG.TEAM_PHOTO; t.alt = "Siddharth Nandy and Gurangad Singh, the founders of Evingo"; }

/* ---------- Reveal: things are uncovered in one hard wipe as they arrive ---------- */
const FOCUS = $$(".kin, .pl p, .sheet, .mon-state, .unit .copy p, .caps, .pt, .track h3, .track li, .why li, .backed > div, .steps li, .faq details, .team-copy p, .join .lede, .ticket, .chat, .foot .big, .foot .mark");
if (!REDUCED) FOCUS.forEach(el => { const sibs = Array.from(el.parentElement.children).filter(c => c.tagName === el.tagName); el.style.setProperty("--d", Math.min(sibs.indexOf(el), 6) * 90 + "ms"); el.classList.add("focus-in"); });
const focusIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; focusIO.unobserve(e.target); e.target.classList.add("sharp"); setTimeout(() => e.target.classList.remove("focus-in", "sharp"), 2200); }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
INTRO.then(() => { FOCUS.forEach(el => focusIO.observe(el)); });
INTRO.then(() => { let i = 0; const next = () => { if (i < LAZY.length) { LAZY[i++](); idle(next); } }; setTimeout(() => idle(next), 600); });

/* ---------- Menu previews ---------- */
const dwPanes = $$("#dwPv .pane");
function dwShow(i) { dwPanes.forEach((p, k) => p.classList.toggle("on", k === i)); }
$$(".dw-list a").forEach(a => { const i = +a.dataset.pv; a.addEventListener("pointerenter", () => dwShow(i)); a.addEventListener("focus", () => dwShow(i)); });
dwShow(0);

/* ---------- From one section to the next: the plate you're on is unscrewed and lifts away, and the layer below is lit ---------- */
/* ---------- Between sections: every section is a tile on the frame. A voice waveform runs along each seam,
   and on a mouse or trackpad the next tile rises into place as it arrives. ---------- */
const TILES = [];
(function () {
  const all = $$("main > section, .foot");
  const seamIO = REDUCED ? null : new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("on", e.isIntersecting)), { rootMargin: "-18% 0px -18% 0px" });
  all.forEach((s, i) => {
    if (!i) return;
    const seam = document.createElement("div"); seam.className = "seam"; seam.setAttribute("aria-hidden", "true");
    let h = ""; for (let b = 0; b < 72; b++) { const d = Math.abs(b - 35.5) / 36, a = (1 - d * .8) * (.3 + .7 * Math.abs(Math.sin(b * 1.7 + i * 2.3))); h += '<i style="--h:' + Math.max(.12, a).toFixed(2) + ';--d:' + Math.round(d * 36) + '"></i>'; }
    seam.innerHTML = h; s.before(seam); if (seamIO) seamIO.observe(seam);
  });
})();
function drawTiles(vh, tops) {
  const on = FINE && PIN.matches;
  tops.forEach((top, i) => {
    const T = TILES[i], p = on ? clamp((vh - top) / (vh * .62), 0, 1) : 1, k = Math.round(p * 400); if (k === T.last) return; T.last = k;
    const e = p * p * (3 - 2 * p);
    T.s.style.transform = p >= 1 ? "" : "translate3d(0," + ((1 - e) * 90).toFixed(1) + "px,0) scale(" + (.94 + .06 * e).toFixed(4) + ")";
  });
}

/* ---------- Scroll-driven bits: read everything first, then write ---------- */
const nav = $("#nav"), unitSec = $("#unit"), hero = $("#top"), heroUnit = $("#heroUnit"), heroLit = $("#heroLit");
let sPend = false, lastHero = -1;
/* The hero unit floats free, and it has somewhere to go. On a big screen it is lifted out of the page (fixed) at exactly
   the spot the layout gives it. Scrolling carries it, in one eased arc, into the landing spot in the black "Meet the box"
   section below: it straightens, grows or shrinks to fit the spot, and its studio lights go down until only the ring
   glows. Once there it simply travels with that section, like part of the page. */
const huLit = $(".hu-lt"), huRing = $(".hu-rg"), huPar = $(".hu-par"), meetSlot = $("#meetSlot");
const HU = { travel: false, cx: 0, cy: 0, w: 0, h: 0, left: 0, top: 0, sx: 0, sy: 0, sw: 0, end: 1 };
function heroLayout() {
  heroUnit.classList.remove("fixed");
  heroUnit.style.left = heroUnit.style.top = heroUnit.style.width = heroUnit.style.transform = heroUnit.style.visibility = "";
  huLit.style.opacity = huRing.style.opacity = ""; /* back to the studio-lit unit until scrolling says otherwise */
  HU.travel = !REDUCED && PIN.matches && !!meetSlot; ROOT.classList.toggle("travel", HU.travel); lastHero = -1; if (!HU.travel) return;
  heroUnit.style.transform = "none"; const r = heroUnit.getBoundingClientRect(); heroUnit.style.transform = "";
  const sY = scrollY, sl = meetSlot.getBoundingClientRect(), slTop = topOf(meetSlot);
  Object.assign(HU, { left: r.left, top: r.top + sY, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + sY + r.height / 2,
    sx: sl.left + sl.width / 2, sy: slTop + meetSlot.offsetHeight / 2, sw: sl.width });
  HU.end = Math.max(1, HU.sy - innerHeight / 2); /* the scroll at which the landing spot sits in the middle of the window */
  heroUnit.classList.add("fixed"); heroUnit.style.left = HU.left + "px"; heroUnit.style.top = HU.top + "px"; heroUnit.style.width = HU.w + "px";
}
function renderHero(r, vh) {
  const sy = scrollY, p = clamp(sy / (hero.offsetHeight || vh), 0, 1), t = clamp(sy / (HU.travel ? HU.end : vh), 0, 1);
  const k = Math.round(sy); if (k === lastHero) return; lastHero = k;
  hero.style.setProperty("--hp", p.toFixed(3));
  if (!HU.travel) return;
  const e = t * t * t * (t * (t * 6 - 15) + 10); /* smootherstep: leaves gently, arrives gently */
  const dx = (HU.sx - HU.cx) * e, dy = (HU.sy - HU.cy) * e - sy, sc = 1 + (HU.sw / HU.w - 1) * e, rot = -7 * (1 - e), light = clamp((t - .3) / .5, 0, 1);
  heroUnit.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) translate(50%,50%) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ") translate(-50%,-50%)";
  heroUnit.style.visibility = HU.sy - sy < -vh * .7 ? "hidden" : ""; /* well past the landing spot: nothing to draw */
  huLit.style.opacity = (1 - light).toFixed(3); huRing.style.opacity = light.toFixed(3);
}
heroLayout();
addEventListener("resize", () => { heroLayout(); onScroll(); });
/* a little life: the unit leans toward the pointer */
if (FINE && !REDUCED) addEventListener("pointermove", e => { if (scrollY > innerHeight) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; huPar.style.transform = "translate3d(" + (x * 18).toFixed(1) + "px," + (y * 12).toFixed(1) + "px,0) rotate(" + (x * 2).toFixed(2) + "deg)"; }, { passive: true });
/* the float (and the notes) start once the page has arrived: after the intro, or after the first-frame reveal */
INTRO.then(() => setTimeout(() => hero.classList.add("alive"), ROOT.classList.contains("no-intro") && !REDUCED ? 1150 : 0));
function onScroll() {
  sPend = false;
  const vh = innerHeight, wide = PIN.matches, sy = scrollY;
  drawTiles(vh, TILES.map(T => topOf(T.s) - sy));
  computeStages(vh);
  const heroR = hero.getBoundingClientRect(), probR = probSec.getBoundingClientRect(), p0 = stageP(0), p3 = stageP(2), ur = UNIT && wide && !REDUCED ? unitSec.getBoundingClientRect() : null;
  nav.classList.toggle("solid", sy > 40);
  renderHero(heroR, vh); /* keeps running past the hero, so the travelling unit always finishes fading out */
  FEAT.render(vh);
  if (probR.bottom > 0 && probR.top < vh) renderProblem(probR, vh);
  renderMonitor();
  renderCaptions(p0);
  fills.forEach(f => f.classList.toggle("on", p3 >= parseFloat(f.dataset.at)));
  if (UNIT) {
    if (ur) { UNIT.mob = false; if (ur.bottom > 0 && ur.top < vh) { const ep = clamp(-ur.top / (ur.height - vh * (1 + REST)), 0, 1), sep = Math.sin(Math.min(ep * 1.3, 1) * Math.PI / 2); UNIT.set(sep); partsLi.forEach((c, i) => c.classList.toggle("on", sep > .1 + i * .085)); } }
    else if (!UNIT.mob) { UNIT.set(1); UNIT.mob = true; partsLi.forEach(c => c.classList.add("on")); }
  }
}
addEventListener("scroll", () => { if (!sPend) { sPend = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", () => { lastHero = -1; onScroll(); }); onScroll();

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
let MODE = "pilot", idx = 0, firstTouch = 0, advT = 0, byPointer = false;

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
  if (focus) { const s = stepEl(k), f = $("input:not([type=radio]),input[type=radio]:checked", s) || $("input", s); if (f) setTimeout(() => { f.focus({ preventScroll: true }); s.scrollIntoView({ block: "nearest" }); }, 60); }
}
function setMode(m) { if (MODES.indexOf(m) === -1) return; MODE = m; const r = form.querySelector('input[name="mode"][value="' + m + '"]'); if (r) r.checked = true; setTicket(); }
function presetMode(m) { const k = seq()[idx]; setMode(m); show(Math.max(1, seq().indexOf(k)), false); }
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
  clearTimeout(advT);
  const k = seq()[idx], s = stepEl(k), e = CHECK[k](); if (!firstTouch) firstTouch = performance.now();
  const bad = !e ? null : k === "contact" ? $(okEmail(val("email")) ? "#f-phone" : "#f-email") : $("input", s);
  $$("input", s).forEach(i => { if (i.type !== "radio") i.setAttribute("aria-invalid", String(i === bad)); if (i === bad) i.setAttribute("aria-describedby", "stepErr"); else i.removeAttribute("aria-describedby"); });
  errLine.textContent = e; if (e) { bad.focus(); return; }
  if (k === "mode") setMode(val("mode"));
  if (idx === seq().length - 1) { submit(); return; }
  logPair(k); show(idx + 1, true);
}
form.addEventListener("submit", ev => { ev.preventDefault(); next(); });
backB.addEventListener("click", () => { show(idx - 1, true); for (let j = 0; j < 2 && logEl.lastChild; j++) logEl.removeChild(logEl.lastChild); });
/* a tap moves on by itself; with a keyboard you can arrow through the choices and press Enter or Next */
form.addEventListener("pointerdown", () => { byPointer = true; }); form.addEventListener("keydown", () => { byPointer = false; });
form.addEventListener("change", e => { if (e.target.type === "radio") { if (e.target.name === "mode") setMode(e.target.value); setTicket(); clearTimeout(advT); if (byPointer) advT = setTimeout(next, 260); } });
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
  s.focus({ preventScroll: true }); s.scrollIntoView({ block: "nearest" });
}
/* The contact address is assembled at runtime so it isn't sitting in the page for scrapers. */
(function () { const a = $("#mailLink"); if (!a) return; const addr = CONFIG.EMAIL_TARGET.indexOf("@") > 0 ? CONFIG.EMAIL_TARGET : ""; if (addr) { a.href = "mailto:" + addr + "?subject=" + encodeURIComponent("Evingo"); a.textContent = addr; } })();
show(0, false); setTicket();

/* ---------- Where your voice goes: the stops light up one after another ---------- */
(function () { const vp = $("#vp"); if (!vp || REDUCED) return; vp.classList.add("pre"); once(vp, () => vp.classList.add("go"), .25); })();

/* ---------- Pull the plug. The unit starts unplugged; as the section comes into view the plug seats into DC IN and
   the unit powers on. Pulling it powers the unit off and the call takes the backup route stop by stop while the alerts
   arrive; plugging it back in powers it up and syncs the messages. ---------- */
(function () {
  const btn = $("#plugBtn"), stage = $("#ogStage"), stops = $$("#ogRoute li"), call = $("#ogCall"), live = $("#ogLive"), state = $("#ogState em"), txt = $(".pl-txt");
  const tA = $("#toastA"), tB = $("#toastB"), tC = $("#toastC");
  if (!btn || !stage) return;
  const plug = $(".ogs-plug"), unit = $(".ogs-unit"), port = $("#ogPort");
  let timers = [], pulled = false, first = true;
  const later = (ms, f) => timers.push(setTimeout(f, REDUCED ? 0 : ms));
  const at = (n, kind) => { stops.forEach((s, k) => { s.classList.toggle("now", k === n); s.classList.toggle("down", pulled && k === 0); }); call.style.setProperty("--n", n); call.className = "ogs-call" + (kind ? " " + kind : ""); };
  const say = t => { live.textContent = t; };
  const setState = on => { state.textContent = on ? "Online" : "Offline"; if (port) port.textContent = on ? "65 W adapter · battery backup" : "DC IN · unplugged"; };
  /* The plug has weight. Out, it resists, strains, then pops free and recoils; in, it accelerates, seats hard a little past
     home, and the unit takes the knock. The camera leans in toward the port while it happens. One keyframed motion each. */
  const OUT = "translate(-22%,22%)";
  /* the DC cable hangs from the plug to the brick: redrawn from the plug's real position on every frame it moves */
  const wires = $(".ogs-wires"), plEnd = $("#plEnd"), cable = $("#ogCable"), cableHi = $("#ogCableHi"), IN = { x: -16, y: 52.5 };
  const wire = () => {
    if (!wires || !plEnd) return;
    const wr = wires.getBoundingClientRect(), pr = plEnd.getBoundingClientRect(); if (!wr.width) return;
    const k = 180 / wr.width, x = (pr.left + pr.width / 2 - wr.left) * k - 80, y = (pr.top + pr.height / 2 - wr.top) * k;
    const sag = 7 + Math.max(0, 10 - Math.hypot(x - IN.x, y - IN.y)) * .6; /* closer ends, more slack */
    const d = dy => "M" + IN.x + " " + (IN.y + dy) + " C " + (IN.x + 4) + " " + (IN.y + sag + dy) + ", " + (x - 3).toFixed(2) + " " + (y + sag * .8 + dy).toFixed(2) + ", " + x.toFixed(2) + " " + (y + dy).toFixed(2);
    cable.setAttribute("d", d(0)); cableHi.setAttribute("d", d(-.35));
  };
  let tracking = 0;
  const track = anims => { tracking++; const tick = () => { wire(); if (tracking) requestAnimationFrame(tick); }; requestAnimationFrame(tick); Promise.all(anims.filter(Boolean).map(a => a.finished.catch(() => {}))).then(() => { setTimeout(() => { tracking = Math.max(0, tracking - 1); wire(); }, 30); }); };
  addEventListener("resize", wire); requestAnimationFrame(wire);
  const move = (el, frames, ms) => (REDUCED || !el.animate ? null : el.animate(frames, { duration: ms, easing: "linear", fill: "none" }));
  const pullOut = () => {
    move(plug, [
      { transform: "none", easing: "cubic-bezier(.4,0,.9,.6)" }, { transform: "translate(-1.6%,1.6%) rotate(-1.2deg)", offset: .18, easing: "ease-in-out" },
      { transform: "translate(-.8%,.8%) rotate(.6deg)", offset: .27 }, { transform: "translate(-2.8%,2.8%) rotate(-1.8deg)", offset: .37 },
      { transform: "translate(-2%,2%) rotate(.9deg)", offset: .45 }, { transform: "translate(-3.4%,3.4%) rotate(-2.2deg)", offset: .53, easing: "cubic-bezier(.15,.85,.3,1)" },
      { transform: "translate(-30%,30%) rotate(4deg)", offset: .62, easing: "cubic-bezier(.3,0,.3,1)" }, { transform: "translate(-19%,19%) rotate(-2deg)", offset: .74, easing: "ease-in-out" },
      { transform: "translate(-24%,24%) rotate(1deg)", offset: .86, easing: "ease-in-out" }, { transform: "translate(-21.5%,21.5%) rotate(-.4deg)", offset: .94, easing: "ease-out" },
      { transform: OUT }], 1400);
    const zoomOut = move(unit, [
      { transform: "none", easing: "cubic-bezier(.4,0,.2,1)" }, { transform: "scale(1.1)", offset: .53, easing: "cubic-bezier(.2,.9,.3,1)" },
      { transform: "scale(1.075) translate(.7%,-.5%)", offset: .62, easing: "ease-in-out" }, { transform: "scale(1.08) translate(-.3%,.2%)", offset: .7, easing: "cubic-bezier(.4,0,.2,1)" },
      { transform: "none" }], 1400);
    track([zoomOut, plug.getAnimations()[0]]);
    stage.classList.remove("plugged");
    later(840, () => { stage.classList.remove("boot"); stage.classList.add("off", "freed"); setState(false); });
  };
  const powerOn = done => {
    move(plug, [
      { transform: OUT, easing: "cubic-bezier(.55,0,.95,.45)" }, { transform: "translate(1.8%,-1.8%)", offset: .56, easing: "cubic-bezier(.2,.8,.3,1)" },
      { transform: "translate(-.9%,.9%)", offset: .67, easing: "ease-in-out" }, { transform: "translate(.45%,-.45%)", offset: .79, easing: "ease-in-out" },
      { transform: "translate(-.15%,.15%)", offset: .9, easing: "ease-out" }, { transform: "none" }], 1150);
    const zoomIn = move(unit, [
      { transform: "none", easing: "cubic-bezier(.4,0,.6,1)" }, { transform: "scale(1.08)", offset: .5, easing: "cubic-bezier(.2,.9,.3,1)" },
      { transform: "scale(1.1) translate(1.1%,-.8%)", offset: .57, easing: "ease-out" }, { transform: "scale(1.07) translate(-.4%,.3%)", offset: .68, easing: "cubic-bezier(.4,0,.2,1)" },
      { transform: "none" }], 1150);
    track([zoomIn, plug.getAnimations()[0]]);
    stage.classList.add("plugged"); later(640, () => stage.classList.remove("freed")); /* the barrel disappears into the port on impact */
    later(660, () => { stage.classList.remove("off"); stage.classList.add("boot"); setState(true); later(1100, () => stage.classList.remove("boot")); if (done) done(); });
  };
  stage.classList.add("off", "freed"); setState(false); btn.disabled = true; at(0, "dead");
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting || !first) return; o.disconnect(); first = false;
    INTRO.then(() => { say("Plugging in."); powerOn(() => { btn.disabled = false; at(0, ""); say("Everything's normal. Eva answers on the unit inside the clinic."); }); });
  }, { threshold: .35 }).observe(stage);
  btn.addEventListener("click", () => {
    timers.forEach(clearTimeout); timers = []; pulled = !pulled;
    btn.setAttribute("aria-pressed", String(pulled)); txt.textContent = pulled ? "Plug it back in" : "Pull the plug";
    if (pulled) {
      tC.classList.remove("in"); btn.disabled = true; pullOut(); later(1400, () => { btn.disabled = false; });
      later(840, () => { at(0, "dead"); say("The unit goes quiet. It normally checks in with us every minute."); });
      later(2300, () => { at(1, "ring"); say("Calls take the backup route. A backup Eva at our office answers and takes a full message."); });
      later(4100, () => { tA.classList.add("in"); say("We already know. After 3 minutes without a check-in, the Evingo team gets a text and an email, with no patient details."); });
      later(4600, () => tB.classList.add("in"));
      later(6400, () => { at(2, "ring"); say("If the backup can't answer either, your front desk rings for 20 seconds."); });
      later(8000, () => { at(3, "ring"); say("Still no answer? The caller reaches your clinic's own voicemail, where your staff already look."); });
    } else {
      tA.classList.remove("in"); tB.classList.remove("in"); say("Plugging back in."); btn.disabled = true; later(1150, () => { btn.disabled = false; });
      powerOn(() => { at(0, ""); say("The unit is back. Messages from the backup are synced to it, encrypted, and deleted from the backup."); later(250, () => tC.classList.add("in")); later(5200, () => tC.classList.remove("in")); });
    }
  });
})();

/* ---------- What's inside: the parts of the unit take turns in the hero's small tile ---------- */
(function () {
  const shots = $$(".pk-shots img"), names = $$(".pk-names li"); if (!shots.length) return;
  let i = 0; const show = () => { shots.forEach((m, k) => m.classList.toggle("on", k === i)); names.forEach((n, k) => n.classList.toggle("on", k === i)); };
  show(); if (REDUCED) return;
  INTRO.then(() => setInterval(() => { i = (i + 1) % shots.length; show(); }, 2600));
})();

/* ---------- Buttons: a few pixels of pull toward the pointer, and the teal fill starts where the pointer comes in,
   follows it across the button, and drains out where it leaves (style.css draws the fill) ---------- */
if (FINE && !REDUCED) $$(".btn, .menu-btn, .plug2").forEach(b => {
  const at = e => { const r = b.getBoundingClientRect(); b.style.setProperty("--mx", (e.clientX - r.left).toFixed(1) + "px"); b.style.setProperty("--my", (e.clientY - r.top).toFixed(1) + "px"); return r; };
  b.addEventListener("pointerenter", at);
  b.addEventListener("pointermove", e => { const r = at(e), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; b.style.translate = (x * 10).toFixed(1) + "px " + (y * 7).toFixed(1) + "px"; });
  b.addEventListener("pointerleave", e => { at(e); b.style.translate = ""; });
});


