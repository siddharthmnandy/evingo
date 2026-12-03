/* Runs before first paint: flags JS, reduced motion and framing, and stops the browser restoring an old scroll position behind the intro. */
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) d.classList.add("reduced");
  try { if (window.top !== window.self) d.classList.add("framed"); } catch (e) { d.classList.add("framed"); }
})();
