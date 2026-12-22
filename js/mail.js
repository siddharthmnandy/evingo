/* Fills in the contact address at runtime so it isn't sitting in the page source for scrapers. */
(function () {
  var a = ["siddharthmnandy", "gmail.com"].join("@");
  var els = document.querySelectorAll("[data-mail]");
  for (var i = 0; i < els.length; i++) {
    els[i].href = "mailto:" + a + "?subject=" + encodeURIComponent(els[i].getAttribute("data-mail") || "Evingo");
    els[i].textContent = a;
  }
})();
