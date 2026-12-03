// Runs before the page paints (and on the server-rendered login pages).
// It applies the saved colour theme to <html> so there is no flash of the
// wrong theme, and wires up any theme toggle button found in the page.
(function () {
  var STORAGE_KEY = "statusneo-theme";
  var root = document.documentElement;

  function readTheme() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        return saved;
      }
    } catch (_error) {
      // localStorage can be unavailable (private mode); fall through.
    }
    return "dark";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
  }

  applyTheme(readTheme());

  document.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-theme-toggle]") : null;
    if (!button) {
      return;
    }
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch (_error) {
      // Ignore storage failures, the theme still changes for this page.
    }
    window.dispatchEvent(new CustomEvent("statusneo-theme-change", { detail: next }));
  });
})();
