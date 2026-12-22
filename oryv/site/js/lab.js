"use strict";

/* ==========================================================================
 * ORYV Studio — Lab : mesures réelles, faites dans le navigateur du visiteur.
 * Aucune donnée n'est envoyée nulle part.
 * ======================================================================== */
(() => {
  const setLive = (name, text, ok = true) => {
    const el = document.querySelector(`[data-lab-live="${name}"]`);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-ok", ok);
  };
  const setMetric = (name, value) => {
    const el = document.querySelector(`[data-metric="${name}"]`);
    if (el) el.textContent = value;
  };
  const kb = (bytes) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: bytes < 10240 ? 1 : 0 }).format(bytes / 1024)} Ko`;
  const ms = (value) => (value >= 1000 ? `${(value / 1000).toFixed(2).replace(".", ",")} s` : `${Math.round(value)} ms`);

  /* ---------- Sécurité : en-têtes réellement servis pour cette page ---------- */
  const list = document.querySelector("[data-lab-security]");
  if (list) {
    const mark = (key, ok, label) => {
      const item = list.querySelector(`[data-check="${key}"]`);
      if (!item) return;
      item.classList.toggle("is-ok", ok);
      item.classList.toggle("is-ko", !ok);
      item.querySelector("b").textContent = label || (ok ? "Actif" : "Absent");
    };
    mark("https", window.location.protocol === "https:", window.location.protocol === "https:" ? "Actif" : "Non (test local)");
    fetch(window.location.pathname, { method: "HEAD", cache: "no-store", credentials: "omit" })
      .then((response) => {
        let active = window.location.protocol === "https:" ? 1 : 0;
        ["content-security-policy", "strict-transport-security", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"].forEach((name) => {
          const ok = response.headers.has(name);
          if (ok) active += 1;
          mark(name, ok);
        });
        setLive("security", `${active} / 7 actives`, active >= 6);
      })
      .catch(() => setLive("security", "Vérification impossible", false));
  }

  /* ---------- Performance de la page ---------- */
  const measure = () => {
    const navigation = performance.getEntriesByType("navigation")[0];
    const resources = performance.getEntriesByType("resource");
    const paint = performance.getEntriesByType("paint").find((entry) => entry.name === "first-contentful-paint");
    if (paint) setMetric("fcp", ms(paint.startTime));
    if (navigation && navigation.loadEventEnd > 0) setMetric("load", ms(navigation.loadEventEnd - navigation.startTime));
    setMetric("requests", String(resources.length + 1));
    const entries = navigation ? [navigation, ...resources] : resources;
    const transferred = entries.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
    const decoded = entries.reduce((sum, entry) => sum + (entry.encodedBodySize || 0), 0);
    setMetric("weight", transferred > 1024 ? kb(transferred) : `${kb(decoded)} · en cache`);
    setLive("perf", "Mesuré", true);

    const thirdParty = resources.filter((entry) => {
      try {
        return new URL(entry.name).origin !== window.location.origin;
      } catch {
        return false;
      }
    }).length;
    setMetric("thirdparty", String(thirdParty));
    const cookies = document.cookie ? document.cookie.split(";").filter((c) => c.trim()).length : 0;
    setMetric("cookies", String(cookies));
    setLive("privacy", cookies === 0 && thirdParty === 0 ? "Rien à signaler" : "À vérifier", cookies === 0 && thirdParty === 0);
  };
  if (document.readyState === "complete") window.setTimeout(measure, 50);
  else window.addEventListener("load", () => window.setTimeout(measure, 50));

  /* ---------- Préférences d'accessibilité ---------- */
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const syncMotion = () => {
    setMetric("motion", motionQuery.matches ? "Oui, respecté" : "Non");
    setLive("a11y", "Détecté", true);
  };
  syncMotion();
  motionQuery.addEventListener?.("change", syncMotion);

  /* ---------- Démo responsive ---------- */
  const range = document.querySelector("[data-rsp-range]");
  const frame = document.querySelector("[data-rsp-frame]");
  const label = document.querySelector("[data-rsp-label]");
  if (range && frame) {
    const update = () => {
      frame.style.setProperty("--rsp-w", `${range.value}%`);
      if (label) label.textContent = `${range.value} %`;
    };
    range.addEventListener("input", update);
    update();
  }

  /* ---------- Onde au clic ---------- */
  document.querySelectorAll("[data-lab-ripple]").forEach((button) => {
    button.addEventListener("click", (event) => {
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${(event.clientX || rect.left + rect.width / 2) - rect.left - size / 2}px`;
      ripple.style.top = `${(event.clientY || rect.top + rect.height / 2) - rect.top - size / 2}px`;
      ripple.style.zIndex = "-1";
      button.append(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    });
  });
})();
