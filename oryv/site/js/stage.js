"use strict";

/* ==========================================================================
 * ORYV Studio — mise en scène du PC et du smartphone (accueil).
 * Scène en 3D CSS : entrée (le capot s'ouvre, l'écran s'allume, le téléphone
 * arrive), flottement, parallaxe à la souris et au défilement, et une démo
 * animée synchronisée entre les deux écrans.
 * Uniquement des transformations : léger pour le processeur graphique.
 * ======================================================================== */
(() => {
  const stage = document.querySelector("[data-stage]");
  if (!stage) return;
  const root = document.documentElement;
  const hero = stage.closest("[data-hero]") || stage;
  const reduced = root.classList.contains("no-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ---------- Repères de la démo, mesurés dans la mise en page réelle ---------- */
  const ui = stage.querySelector(".ui");
  const viewport = stage.querySelector(".ui__viewport");
  const cta = stage.querySelector("[data-ui-cta]");
  const form = stage.querySelector("[data-ui-form]");
  const offsetWithin = (element, ancestor) => {
    let x = 0;
    let y = 0;
    let node = element;
    while (node && node !== ancestor) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x, y };
  };
  const measure = () => {
    if (!ui || !viewport || !cta || !form) return;
    const target = offsetWithin(cta, ui);
    ui.style.setProperty("--cx", `${Math.round(target.x + cta.offsetWidth * 0.55)}px`);
    ui.style.setProperty("--cy", `${Math.round(target.y + cta.offsetHeight * 0.55)}px`);
    const formTop = offsetWithin(form, viewport).y;
    const room = viewport.clientHeight - form.offsetHeight;
    ui.style.setProperty("--scroll-to", `${-Math.max(0, Math.round(formTop - room / 2))}px`);
  };

  /* ---------- Entrée ---------- */
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    measure();
    stage.classList.add("is-in");
    if (!reduced) window.setTimeout(() => stage.classList.add("is-live"), 2700);
  };
  if (reduced) {
    start();
  } else {
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 700))]).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(start));
    });
    window.setTimeout(start, 1600); // si l'onglet est en arrière-plan
  }
  window.addEventListener("load", measure);
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(measure, 150);
  });

  if (reduced) return;

  /* ---------- Pause hors écran ---------- */
  let visible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      stage.classList.toggle("is-paused", !visible);
      if (visible) wake();
    }).observe(hero);
  }

  /* ---------- Parallaxe : souris et défilement ---------- */
  let tx = 0;
  let ty = 0;
  let mx = 0;
  let my = 0;
  let sp = 0;
  let raf = 0;
  const frame = () => {
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    hero.style.setProperty("--mx", mx.toFixed(4));
    hero.style.setProperty("--my", my.toFixed(4));
    hero.style.setProperty("--sp", sp.toFixed(4));
    raf = visible && (Math.abs(tx - mx) > 0.001 || Math.abs(ty - my) > 0.001) ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  if (finePointer) {
    window.addEventListener(
      "pointermove",
      (event) => {
        tx = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
        ty = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
        if (visible) wake();
      },
      { passive: true }
    );
  }
  window.addEventListener(
    "scroll",
    () => {
      sp = clamp(window.scrollY / Math.max(hero.offsetHeight, 1), 0, 1);
      if (visible) {
        hero.style.setProperty("--sp", sp.toFixed(4));
      }
    },
    { passive: true }
  );
})();
