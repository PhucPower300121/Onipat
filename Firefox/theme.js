try {
  document.documentElement.dataset.theme =
    localStorage.getItem("wo_theme") === "light" ? "light" : "dark";
} catch (_) {}
