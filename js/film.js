/* Starts downloading the intro film as soon as its element exists, instead of waiting for js/app.js (which runs after
   the whole page has been read). The sharp film goes to big or dense screens, a lighter one to phones, and none at all
   with reduced motion, data saver or a slow connection, or when the intro won't play this visit.
   js/app.js picks up from here: it sees data-early on the video and reuses this download. */
(function () {
  var d = document.documentElement;
  if (!d.classList.contains("js") || d.classList.contains("no-intro") || d.classList.contains("reduced")) return;
  var film = document.getElementById("inFilm"),
    set = film && film.parentElement;
  if (!film || !set || !set.animate) return;
  var nav = navigator,
    net = nav.connection || {},
    mem = nav.deviceMemory || 8,
    cores = nav.hardwareConcurrency || 8;
  if (net.saveData || /2g|3g/.test(net.effectiveType || "")) return;
  var need = set.offsetWidth * Math.min(window.devicePixelRatio || 1, 2),
    big = need > 900 && Math.min(screen.width, screen.height) > 500 && mem > 2 && cores > 2 && (net.downlink || 10) >= 5,
    type = film.canPlayType('video/mp4; codecs="avc1.64002A"') ? "mp4" : "webm";
  film.muted = true;
  film.preload = "auto";
  /* v=2: re-encoded, about 60% smaller */
  film.src = "img/unit/open" + (big ? "" : "-s") + "." + type + "?v=2";
  film.setAttribute("data-early", "1");
  /* the close-ups that come first: a wide cut, a tall cut for phones, and a lighter wide one */
  var dark = document.getElementById("inDark");
  if (dark && type === "mp4") {
    dark.muted = true;
    dark.preload = "auto";
    dark.src = "img/unit/dark" + (innerHeight > innerWidth ? "-tall" : big ? "" : "-s") + ".mp4?v=36e46aec";
  }
})();
