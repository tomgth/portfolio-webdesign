"use strict";

/* ==========================================================================
 * ORYV Studio — couche de mouvement (« Nocturne cuivre »).
 * Titres révélés, apparitions, capsule de navigation, cartes empilées,
 * bandeaux qui glissent au défilement, méthode à grand numéro, parallaxe,
 * boutons magnétiques, halo sur les grilles, bulle « Voir ».
 * Uniquement transform / opacity / clip-path, une seule boucle de défilement,
 * et rien d'animé si l'appareil demande moins d'animations.
 * ======================================================================== */
(() => {
  const root = document.documentElement;
  const reduced = root.classList.contains("no-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  root.classList.add("motion-ready");

  /* ---------- Libellés de boutons « qui roulent » ---------- */
  document.querySelectorAll(".btn__label").forEach((label) => {
    if (label.children.length) return;
    const text = label.textContent;
    const first = document.createElement("span");
    first.textContent = text;
    const second = document.createElement("span");
    second.textContent = text;
    second.setAttribute("aria-hidden", "true");
    label.replaceChildren(first, second);
  });

  /* ---------- Découpage des titres en mots ---------- */
  const splitWords = (element) => {
    let index = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const fragment = document.createDocumentFragment();
          child.textContent.split(/( +)/).forEach((part) => {
            if (!part) return;
            if (/^ +$/.test(part)) {
              fragment.append(document.createTextNode(" "));
              return;
            }
            const outer = document.createElement("span");
            outer.className = "w";
            const inner = document.createElement("span");
            inner.textContent = part;
            inner.style.setProperty("--i", String(index++));
            outer.append(inner);
            fragment.append(outer);
          });
          child.replaceWith(fragment);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
          walk(child);
        }
      });
    };
    walk(element);
  };
  if (!reduced) document.querySelectorAll("[data-split]").forEach(splitWords);

  /* ---------- Échelonnement des groupes ---------- */
  document.querySelectorAll("[data-reveal-group]").forEach((group) => {
    group.querySelectorAll("[data-reveal]").forEach((item, index) => {
      item.style.setProperty("--d", String(Math.min(index, 8) * 90));
    });
  });

  /* ---------- Apparitions au défilement ---------- */
  const revealTargets = document.querySelectorAll("[data-reveal], [data-split], [data-reveal-media]");
  if (reduced || !("IntersectionObserver" in window)) {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Compteurs (jamais sur des prix) ---------- */
  const formatNumber = (value) => new Intl.NumberFormat("fr-FR").format(value);
  if (!reduced && "IntersectionObserver" in window) {
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          countObserver.unobserve(entry.target);
          const el = entry.target;
          const target = Number(el.dataset.count);
          const start = performance.now();
          const duration = 1700;
          const tick = (now) => {
            const t = clamp((now - start) / duration, 0, 1);
            el.textContent = formatNumber(Math.round(target * (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))));
            if (t < 1) requestAnimationFrame(tick);
          };
          el.textContent = "0";
          requestAnimationFrame(tick);
          window.setTimeout(() => {
            el.textContent = formatNumber(target);
          }, duration + 400);
        });
      },
      { threshold: 0.6 }
    );
    document.querySelectorAll("[data-count]").forEach((el) => countObserver.observe(el));
  }

  /* ---------- Entrée du titre d'accueil ---------- */
  const startHero = () => root.classList.add("is-ready");
  requestAnimationFrame(startHero);
  window.setTimeout(startHero, 120);

  /* ---------- Horloge du pied de page (heure de Paris) ---------- */
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const clockFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
    const updateClock = () => {
      clock.textContent = clockFormat.format(new Date());
    };
    updateClock();
    window.setInterval(updateClock, 15000);
  }

  /* ---------- Préparation des effets liés au défilement ---------- */
  const nav = document.querySelector("[data-nav]");
  const navLabel = nav?.querySelector("[data-nav-label]");
  const navRing = nav?.querySelector(".hdr__ring");
  const labelled = [...document.querySelectorAll("main [data-label], footer[data-label]")];
  const initialLabel = navLabel?.textContent || "";
  let currentLabel = initialLabel;

  const scrubs = [...document.querySelectorAll("[data-scrub]")];
  if (!reduced) {
    scrubs.forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = "";
      words.forEach((word, i) => {
        const span = document.createElement("span");
        span.className = "sw";
        span.textContent = word;
        span.style.setProperty("--i", String(i));
        el.append(span, document.createTextNode(" "));
      });
      el.style.setProperty("--n", String(words.length));
      el.style.setProperty("--p", "0");
    });
  }
  const parallaxEls = reduced ? [] : [...document.querySelectorAll("[data-parallax]")];
  const drifts = reduced
    ? []
    : [...document.querySelectorAll("[data-drift]")].map((band) => ({ band, line: band.firstElementChild })).filter((d) => d.line);

  /* Cartes de projets qui s'empilent */
  const stackCards = [...document.querySelectorAll("[data-stack] .stack__card")];
  stackCards.forEach((card, index) => card.style.setProperty("--i", String(index)));
  let stackSticky = false;
  const setupStack = () => {
    stackSticky = !reduced && stackCards.length > 1 && getComputedStyle(stackCards[0]).position === "sticky";
    if (!stackSticky) {
      stackCards.forEach((card) => {
        card.style.removeProperty("--s");
        card.style.removeProperty("--dim");
      });
    }
  };

  /* Méthode : étape active et grand numéro */
  const methods = [...document.querySelectorAll("[data-method]")].map((section) => ({
    steps: [...section.querySelectorAll(".mstep")],
    num: section.querySelector("[data-method-num]"),
    active: -1,
  }));

  /* ---------- Boucle unique de défilement ---------- */
  let ticking = false;
  const onScrollFrame = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const vw = root.clientWidth;

    if (nav) {
      nav.classList.toggle("is-compact", y > 60);
      if (navRing) {
        const max = root.scrollHeight - vh;
        navRing.style.setProperty("--scroll", (max > 0 ? y / max : 0).toFixed(4));
      }
      if (navLabel && labelled.length) {
        let label = initialLabel;
        for (const section of labelled) {
          if (section.getBoundingClientRect().top <= vh * 0.32) label = section.dataset.label;
          else break;
        }
        if (label && label !== currentLabel) {
          currentLabel = label;
          navLabel.textContent = label;
        }
      }
    }

    scrubs.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -vh || rect.top > vh * 1.5) return;
      el.style.setProperty("--p", clamp((vh * 0.88 - rect.top) / (rect.height + vh * 0.4), 0, 1).toFixed(3));
    });

    parallaxEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      el.style.setProperty("--py", `${((rect.top + rect.height / 2 - vh / 2) * -0.07).toFixed(1)}px`);
    });

    drifts.forEach(({ band, line }) => {
      const rect = band.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      const p = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
      const range = Math.min(Math.max(line.scrollWidth - band.clientWidth, 0), vw * 0.6);
      line.style.setProperty("--dx", `${(-p * range).toFixed(1)}px`);
    });

    if (stackSticky) {
      stackCards.forEach((card, index) => {
        const next = stackCards[index + 1];
        if (!next) return;
        const top = card.getBoundingClientRect().top;
        if (top > vh) return;
        const height = card.offsetHeight;
        const p = clamp((top + height - next.getBoundingClientRect().top) / Math.max(height - 20, 1), 0, 1);
        card.style.setProperty("--s", (1 - p * 0.05).toFixed(4));
        card.style.setProperty("--dim", (p * 0.5).toFixed(3));
      });
    }

    methods.forEach((method) => {
      if (!method.steps.length) return;
      let active = 0;
      method.steps.forEach((step, index) => {
        if (step.getBoundingClientRect().top < vh * 0.42) active = index;
      });
      if (active === method.active) return;
      method.active = active;
      method.steps.forEach((step, index) => step.classList.toggle("is-active", index === active));
      if (method.num) {
        method.num.textContent = String(active + 1).padStart(2, "0");
        const big = method.num.parentElement;
        big.classList.remove("is-flip");
        void big.offsetWidth;
        big.classList.add("is-flip");
      }
    });
  };
  const requestScrollFrame = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScrollFrame);
    }
  };
  setupStack();
  window.addEventListener("scroll", requestScrollFrame, { passive: true });
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      setupStack();
      requestScrollFrame();
    }, 120);
  });
  window.addEventListener("load", requestScrollFrame);
  requestScrollFrame();
  /* Si l'onglet est en arrière-plan (rAF suspendu), on calcule quand même un premier état. */
  window.setTimeout(onScrollFrame, 300);

  if (reduced || !finePointer) return;

  /* ==================== Interactions au pointeur (souris uniquement) ==================== */

  /* Bulle « Voir » sur les visuels de projets */
  const cursor = document.querySelector("[data-cursor-el]");
  const cursorLabel = cursor?.querySelector(".cursor__label");
  if (cursor && cursorLabel) {
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    let active = false;
    const loop = () => {
      cx = lerp(cx, tx, 0.2);
      cy = lerp(cy, ty, 0.2);
      cursor.style.translate = `${cx.toFixed(1)}px ${cy.toFixed(1)}px`;
      raf = active || Math.abs(cx - tx) + Math.abs(cy - ty) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        tx = event.clientX;
        ty = event.clientY;
        const target = event.target.closest?.("[data-cursor]");
        if (target) {
          if (!active) {
            cx = tx;
            cy = ty;
          }
          cursorLabel.textContent = target.dataset.cursor;
          active = true;
          cursor.classList.add("is-active");
          if (!raf) raf = requestAnimationFrame(loop);
        } else if (active) {
          active = false;
          cursor.classList.remove("is-active");
        }
      },
      { passive: true }
    );
    document.documentElement.addEventListener("pointerleave", () => {
      active = false;
      cursor.classList.remove("is-active");
    });
  }

  /* Boutons magnétiques (discrets) */
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const strength = el.classList.contains("orb") ? 0.3 : 0.16;
    const frame = () => {
      x = lerp(x, tx, 0.18);
      y = lerp(y, ty, 0.18);
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      if (Math.abs(x - tx) + Math.abs(y - ty) > 0.05) raf = requestAnimationFrame(frame);
      else {
        raf = 0;
        if (tx === 0 && ty === 0) el.style.transform = "";
      }
    };
    el.addEventListener("pointermove", (event) => {
      const rect = el.getBoundingClientRect();
      tx = (event.clientX - rect.left - rect.width / 2) * strength;
      ty = (event.clientY - rect.top - rect.height / 2) * strength;
      if (!raf) raf = requestAnimationFrame(frame);
    });
    el.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    });
  });

  /* Halo doux qui suit la souris dans les grilles */
  document.querySelectorAll("[data-spotlight]").forEach((grid) => {
    let pending = false;
    let px = 0;
    let py = 0;
    const update = () => {
      pending = false;
      [...grid.children].forEach((card) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(px - rect.left).toFixed(0)}px`);
        card.style.setProperty("--my", `${(py - rect.top).toFixed(0)}px`);
      });
    };
    grid.addEventListener("pointermove", (event) => {
      px = event.clientX;
      py = event.clientY;
      if (!pending) {
        pending = true;
        requestAnimationFrame(update);
      }
    });
  });

  /* Légère inclinaison 3D de certains visuels */
  document.querySelectorAll(".about__frame, .xp__visual").forEach((media) => {
    media.style.transition = "transform .9s cubic-bezier(.16,1,.3,1), opacity 1s cubic-bezier(.16,1,.3,1), translate 1.2s cubic-bezier(.16,1,.3,1)";
    media.addEventListener("pointermove", (event) => {
      const rect = media.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      media.style.transform = `perspective(1400px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
    });
    media.addEventListener("pointerleave", () => {
      media.style.transform = "";
    });
  });

  /* Grand mot du pied de page éclairé par la souris */
  const footWord = document.querySelector("[data-foot-word] span");
  if (footWord) {
    footWord.parentElement.addEventListener("pointermove", (event) => {
      const rect = footWord.getBoundingClientRect();
      footWord.style.setProperty("--fx", `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
      footWord.style.setProperty("--fy", `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
    });
  }
})();
