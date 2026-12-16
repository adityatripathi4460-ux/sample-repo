/* Set the theme before first paint, so the page never flashes the wrong one. */
(function () {
  "use strict";
  var KEY = "shelfmark.theme";
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) { stored = null; }
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  var theme = stored === "light" || stored === "dark" ? stored : (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme);
})();
