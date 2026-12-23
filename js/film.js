/* Starts downloading the intro film as soon as its element exists, instead of waiting for js/app.js (which runs after
   the whole page has been read). None at all with reduced motion, data saver or a slow connection, or when the intro won't play this visit.
   js/app.js picks up from here: it sees data-early on the video and reuses this download. */
(function () {
  var d = document.documentElement;
  if (!d.classList.contains("js") || d.classList.contains("no-intro") || d.classList.contains("reduced")) return;
  var film = document.getElementById("inFilm");
  if (!film || !film.animate) return;
  var nav = navigator,
    net = nav.connection || {},
    mem = nav.deviceMemory || 8,
    cores = nav.hardwareConcurrency || 8;
  if (net.saveData || /2g|3g/.test(net.effectiveType || "")) return;
  if (!film.canPlayType('video/mp4; codecs="avc1.640028"')) return;
  var need = innerWidth * Math.min(window.devicePixelRatio || 1, 2),
    big = need > 1300 && mem > 2 && cores > 2 && (net.downlink || 10) >= 1;
  film.muted = true;
  film.preload = "auto";
  /* a tall cut for phones held upright, a wide one for everything else (lighter for small or slower machines) */
  film.src = "img/unit/intro" + (innerHeight > innerWidth ? "-tall" : big ? "" : "-s") + ".mp4?v=5db3e751";
  film.setAttribute("data-early", "1");
})();
