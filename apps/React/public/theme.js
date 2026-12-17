// Aplica el tema antes del primer pintado (archivo externo: la CSP no admite scripts en línea).
try {
  var t = localStorage.getItem("atlas-theme");
  document.documentElement.dataset.theme = t === "dark" || t === "light" ? t : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
} catch (e) {}
