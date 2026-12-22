/* Runs before first paint: flags JS, reduced motion and framing, and stops the browser restoring an old scroll position behind the intro. */
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) d.classList.add("reduced");
  /* the intro plays once per visit, and never in front of a link to a section */
  try {
    if (location.hash || sessionStorage.getItem("evingo-intro") === "1") d.classList.add("no-intro");
  } catch (e) {
    /* private mode */
  }
  try {
    if (window.top !== window.self) d.classList.add("framed");
  } catch (e) {
    d.classList.add("framed");
  }
})();
