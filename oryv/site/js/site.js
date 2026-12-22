"use strict";

/* ==========================================================================
 * ORYV Studio — fonctions du site (indépendantes des animations).
 * Configuration, mentions, menu, paiement, estimateur, formulaire de devis.
 * Tout texte injecté passe par textContent ou des attributs contrôlés :
 * aucune donnée saisie ou lue dans l'URL n'est interprétée comme du HTML.
 * ======================================================================== */
(() => {
  const ORYV = window.ORYV_CONFIG || {};
  const TARIFS = window.ORYV_TARIFS || null;
  const clean = (value) => (typeof value === "string" ? value.trim() : "");
  const euros = (value) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value)} €`;
  const isHttpsUrl = (value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  };

  /* ---------- Année, mentions légales ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
  const siret = clean(ORYV.SIRET);
  const legalValues = {
    siret: siret ? `SIRET ${siret}` : "",
    "siret-brut": siret,
    adresse: clean(ORYV.ADRESSE),
    telephone: clean(ORYV.TELEPHONE),
    mediateur: clean(ORYV.MEDIATEUR),
  };
  Object.entries(legalValues).forEach(([key, value]) => {
    if (!value) return;
    document.querySelectorAll(`[data-${key}]`).forEach((el) => {
      el.textContent = value;
    });
  });
  document.querySelectorAll("[data-if-telephone]").forEach((el) => {
    el.hidden = !legalValues.telephone;
  });

  /* ---------- Espace client externe (HTTPS uniquement) ---------- */
  const clientUrl = clean(ORYV.ESPACE_CLIENT_URL);
  if (isHttpsUrl(clientUrl)) {
    document.querySelectorAll(".hdr__cta").forEach((cta) => {
      const link = document.createElement("a");
      link.className = "btn btn--ghost btn--sm hdr__client";
      link.href = clientUrl;
      link.rel = "noopener noreferrer";
      link.textContent = "Espace client";
      cta.before(link);
    });
  }

  /* ---------- Menu mobile ---------- */
  const burger = document.querySelector("[data-burger]");
  const menu = document.querySelector("[data-menu]");
  let menuOpen = false;
  const inertTargets = () => [document.querySelector(".skip"), document.querySelector("main"), document.querySelector(".foot")].filter(Boolean);
  const setMenu = (open, { restoreFocus = true } = {}) => {
    if (!burger || !menu || open === menuOpen) return;
    menuOpen = open;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    document.body.classList.toggle("menu-open", open);
    if (open) {
      const bounds = burger.getBoundingClientRect();
      menu.style.setProperty("--menu-x", `${bounds.left + bounds.width / 2}px`);
      menu.hidden = false;
      inertTargets().forEach((el) => el.setAttribute("inert", ""));
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
      window.setTimeout(() => menu.querySelector("a")?.focus({ preventScroll: true }), 350);
    } else {
      menu.classList.remove("is-open");
      inertTargets().forEach((el) => el.removeAttribute("inert"));
      window.setTimeout(() => {
        if (!menuOpen) menu.hidden = true;
      }, 850);
      if (restoreFocus) burger.focus({ preventScroll: true });
    }
  };
  if (burger && menu) {
    burger.addEventListener("click", () => setMenu(!menuOpen));
    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false, { restoreFocus: false });
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuOpen) setMenu(false);
    });
    window.addEventListener("resize", () => {
      // Le bouton Menu n'existe qu'en mode capsule ou sur petit écran : s'il disparaît, on referme.
      if (menuOpen && !burger.getClientRects().length) setMenu(false, { restoreFocus: false });
    });
    window.addEventListener("pagehide", () => setMenu(false, { restoreFocus: false }));
  }

  /* ---------- Démonstrations : format d'écran, menu du site d'exemple, messages ---------- */
  document.querySelectorAll("[data-demo]").forEach((demo) => {
    const screen = demo.querySelector(".demo__ecran");
    const message = demo.querySelector("[data-dit-ici]");
    let timer = 0;
    demo.querySelectorAll("input[name='format']").forEach((input) =>
      input.addEventListener("change", () => {
        demo.dataset.format = input.value;
        screen.scrollTop = 0;
      })
    );
    demo.addEventListener("click", (event) => {
      const button = event.target.closest("[data-vers], [data-dit]");
      if (!button) return;
      if (button.dataset.dit) {
        message.textContent = button.dataset.dit;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => { message.textContent = ""; }, 5000);
        return;
      }
      const target = demo.querySelector(`[data-ancre="${button.dataset.vers}"]`);
      const smooth = document.documentElement.classList.contains("no-motion") ? "auto" : "smooth";
      if (screen.scrollHeight > screen.clientHeight + 4) {
        const top = target.getBoundingClientRect().top - screen.getBoundingClientRect().top + screen.scrollTop;
        screen.scrollTo({ top, behavior: smooth });
      } else target.scrollIntoView({ block: "start", behavior: smooth });
    });
  });

  /* ---------- Explorateur de services : onglets accessibles ---------- */
  document.querySelectorAll("[data-tabs]").forEach((tabs) => {
    const list = [...tabs.querySelectorAll('[role="tab"]')];
    const panels = list.map((tab) => document.getElementById(tab.getAttribute("aria-controls") || ""));
    if (!list.length || panels.some((panel) => !panel)) return;
    const select = (index, { focus = false } = {}) => {
      list.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
        panels[i].classList.toggle("is-active", on);
      });
      if (focus) list[index].focus();
    };
    select(Math.max(0, list.findIndex((tab) => tab.getAttribute("aria-selected") === "true")));
    tabs.classList.add("is-tabs");
    const moves = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    const narrow = window.matchMedia("(max-width: 1080px)");
    list.forEach((tab, i) => {
      tab.addEventListener("click", () => {
        select(i);
        // Sur petit écran, le panneau est sous la liste : on l'amène à l'écran s'il est hors de vue.
        if (narrow.matches && panels[i].getBoundingClientRect().top > window.innerHeight * 0.7) {
          panels[i].scrollIntoView({ block: "start" });
        }
      });
      tab.addEventListener("keydown", (event) => {
        let next = -1;
        if (event.key in moves) next = (i + moves[event.key] + list.length) % list.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = list.length - 1;
        if (next < 0) return;
        event.preventDefault();
        select(next, { focus: true });
      });
    });
  });

  /* ---------- Comparatif avant / après ---------- */
  document.querySelectorAll("[data-compare]").forEach((comparison) => {
    const range = comparison.querySelector(".compare-range");
    if (!range) return;
    const update = () => {
      comparison.style.setProperty("--compare", `${range.value}%`);
      range.setAttribute("aria-valuetext", `${range.value} % de la version avant affichée`);
    };
    range.addEventListener("input", update);
    range.addEventListener("pointerdown", () => comparison.classList.add("is-dragging"));
    ["pointerup", "pointercancel", "blur"].forEach((name) =>
      range.addEventListener(name, () => comparison.classList.remove("is-dragging"))
    );
    update();
  });

  /* ---------- Sous-navigation et sommaire : section active ---------- */
  const trackActive = (links) => {
    if (!links.length || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`));
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    links
      .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
      .filter(Boolean)
      .forEach((section) => observer.observe(section));
  };
  trackActive([...document.querySelectorAll(".subnav a[href^='#']")]);
  trackActive([...document.querySelectorAll(".legal__toc a[href^='#']")]);

  /* ---------- Préchargement des pages internes au survol ---------- */
  const prefetched = new Set();
  const prefetch = (link) => {
    if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
    let target;
    try {
      target = new URL(link.href, window.location.href);
    } catch {
      return;
    }
    if (target.origin !== window.location.origin) return;
    if (target.pathname.split("/").pop()?.includes(".") && !target.pathname.endsWith(".html")) return;
    target.hash = "";
    if (`${target.pathname}${target.search}` === `${window.location.pathname}${window.location.search}`) return;
    if (prefetched.has(target.href)) return;
    prefetched.add(target.href);
    const hint = document.createElement("link");
    hint.rel = "prefetch";
    hint.as = "document";
    hint.href = target.href;
    document.head.appendChild(hint);
  };
  ["pointerover", "focusin", "touchstart"].forEach((name) => {
    document.addEventListener(name, (event) => prefetch(event.target.closest?.("a[href]")), { passive: true });
  });
  const warm = () => document.querySelectorAll(".hdr__links a[href], .hero__actions a[href]").forEach(prefetch);
  if ("requestIdleCallback" in window) window.requestIdleCallback(warm, { timeout: 2000 });
  else window.setTimeout(warm, 1200);

  /* ---------- Paiement : visible seulement si PAIEMENT_ACTIF, SIRET et lien Stripe valides ---------- */
  const paymentEnabled = ORYV.PAIEMENT_ACTIF === true && Boolean(siret);
  const stripeLink = (key) => {
    const url = clean(ORYV.LIENS_STRIPE?.[key]);
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" && parsed.hostname === "buy.stripe.com" ? parsed.href : "";
    } catch {
      return "";
    }
  };
  document.querySelectorAll("[data-pay]").forEach((slot) => {
    const url = paymentEnabled ? stripeLink(slot.dataset.pay) : "";
    if (!url) {
      slot.remove();
      return;
    }
    const link = document.createElement("a");
    link.className = "btn btn--ghost btn--sm pay-btn";
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = slot.dataset.payLabel || "Payer en ligne";
    const note = document.createElement("small");
    note.textContent = "Paiement sécurisé sur Stripe · aucune donnée bancaire sur ce site";
    slot.replaceChildren(link, note);
    slot.hidden = false;
  });
  document.querySelectorAll("[data-if-payment]").forEach((el) => {
    el.hidden = !paymentEnabled;
  });

  /* ---------- Estimateur (page Tarifs) ---------- */
  const estimator = document.querySelector("[data-estimator]");
  if (estimator && TARIFS) {
    const { PACKS, OPTIONS, EXTRA_PAGE_PRICE, MAX_EXTRA_PAGES } = TARIFS;
    const out = (name) => estimator.querySelector(`[data-out="${name}"]`);
    const pagesInput = estimator.querySelector("[data-pages]");
    const maintenanceInput = estimator.querySelector("[data-maintenance]");
    const cta = estimator.querySelector("[data-estimate-cta]");
    const totalBox = estimator.querySelector(".est__total");
    let previousPack = "";
    let previousTotal = null;
    estimator.addEventListener("submit", (event) => event.preventDefault());

    const update = () => {
      const packKey = estimator.querySelector("input[name='pack']:checked")?.value || "business";
      const pack = PACKS[packKey];
      let total = pack.price;
      const chosen = [];

      estimator.querySelectorAll("input[data-option]").forEach((input) => {
        const key = input.dataset.option;
        const included = pack.included.includes(key);
        input.closest(".est-opt")?.classList.toggle("is-included", included);
        if (included) input.checked = true;
        else if (previousPack && PACKS[previousPack].included.includes(key) && previousPack !== packKey) {
          input.checked = false; // l'option n'était cochée que parce qu'elle était incluse
        }
        input.disabled = included;
        if (input.checked && !included) {
          total += OPTIONS[key].price;
          chosen.push(key);
        }
      });
      previousPack = packKey;

      const extraPages = Math.min(Math.max(Number.parseInt(pagesInput?.value || "0", 10) || 0, 0), MAX_EXTRA_PAGES);
      if (pagesInput) pagesInput.value = String(extraPages);
      total += extraPages * EXTRA_PAGE_PRICE;

      const deposit = Math.round(total * 0.4);
      out("pack").textContent = `${pack.label.replace("Pack ", "")} · ${euros(pack.price)}`;
      out("options").textContent = euros(total - pack.price);
      out("total").textContent = euros(total);
      out("deposit").textContent = euros(deposit);
      out("balance").textContent = euros(total - deposit);
      out("monthly").textContent = maintenanceInput?.checked ? "+ maintenance 39 € / mois, sans engagement" : "";

      if (previousTotal !== null && previousTotal !== total && totalBox) {
        totalBox.classList.remove("is-bump");
        void totalBox.offsetWidth;
        totalBox.classList.add("is-bump");
      }
      previousTotal = total;

      const params = new URLSearchParams({ pack: packKey });
      if (chosen.length) params.set("options", chosen.join(","));
      if (extraPages) params.set("pages", String(extraPages));
      if (maintenanceInput?.checked) params.set("maintenance", "1");
      if (cta) cta.href = `/contact?${params.toString()}#devis`;
    };

    estimator.addEventListener("change", update);
    pagesInput?.addEventListener("input", update);
    estimator.querySelectorAll("[data-step]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!pagesInput) return;
        pagesInput.value = String((Number.parseInt(pagesInput.value, 10) || 0) + Number(button.dataset.step));
        update();
      });
    });
    update();

    document.querySelectorAll("[data-pick-pack]").forEach((link) => {
      link.addEventListener("click", () => {
        const radio = estimator.querySelector(`input[name='pack'][value='${link.dataset.pickPack}']`);
        if (radio) {
          radio.checked = true;
          radio.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    });
  }

  /* ---------- Formulaire de devis (Web3Forms : aucun serveur ORYV) ---------- */
  const quoteForm = document.querySelector("#devis-form");
  if (quoteForm) {
    const status = quoteForm.querySelector("[data-status]");
    const submit = quoteForm.querySelector("button[type='submit']");
    const accessKey = clean(ORYV.WEB3FORMS_ACCESS_KEY);
    const startedAt = Date.now();
    const OPTIONS = TARIFS?.OPTIONS || {};
    const MAX_EXTRA_PAGES = TARIFS?.MAX_EXTRA_PAGES || 20;

    /* Préremplissage depuis l'estimateur : uniquement des valeurs connues (liste blanche). */
    const query = new URLSearchParams(window.location.search);
    const packSelect = quoteForm.querySelector("#pack");
    const askedPack = query.get("pack");
    if (packSelect && askedPack && [...packSelect.options].some((option) => option.value === askedPack)) {
      packSelect.value = askedPack;
    }
    (query.get("options") || "").split(",").forEach((key) => {
      if (!Object.hasOwn(OPTIONS, key)) return;
      const box = [...quoteForm.querySelectorAll("input[name='options']")].find((input) => input.value === key);
      if (box) box.checked = true;
    });
    const askedPages = Number.parseInt(query.get("pages") || "0", 10);
    const pagesField = quoteForm.querySelector("#pages-supp");
    if (pagesField && askedPages > 0 && askedPages <= MAX_EXTRA_PAGES) pagesField.value = String(askedPages);
    const maintenanceBox = quoteForm.querySelector("#maintenance");
    if (maintenanceBox && query.get("maintenance") === "1") maintenanceBox.checked = true;

    const setStatus = (message, tone) => {
      if (!status) return;
      status.textContent = message;
      status.dataset.tone = tone;
    };
    if (!accessKey) quoteForm.querySelector("[data-form-fallback]")?.removeAttribute("hidden");

    /* Les précisions facultatives s'ouvrent seules quand l'estimateur en a rempli. */
    if (["options", "pages", "maintenance"].some((key) => query.get(key))) {
      quoteForm.querySelector("[data-plus]")?.setAttribute("open", "");
    }

    /* Erreurs écrites sous chaque champ, avec la marche à suivre. */
    const messages = {
      nom: () => "Indiquez votre nom.",
      email: (field) => (field.value.trim() ? "Cette adresse e-mail semble incomplète. Exemple : vous@exemple.fr" : "Indiquez votre adresse e-mail, pour recevoir la réponse."),
      pack: () => "Choisissez une ligne. Si vous hésitez : « Je ne sais pas encore ».",
      message: () => "Décrivez votre projet, même en une seule phrase.",
      "pages-supp": () => `Indiquez un nombre entre 0 et ${MAX_EXTRA_PAGES}.`,
    };
    const checkField = (field) => {
      const valid = field.checkValidity() && !(field.required && !field.value.trim());
      const id = `${field.id}-erreur`;
      let error = document.getElementById(id);
      if (valid) {
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
        error?.remove();
        return true;
      }
      if (!error) {
        error = document.createElement("p");
        error.className = "field__erreur";
        error.id = id;
        (field.closest(".select") || field).after(error);
      }
      error.textContent = messages[field.id](field);
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", id);
      return false;
    };
    const fields = Object.keys(messages).map((id) => quoteForm.querySelector(`#${id}`)).filter(Boolean);
    fields.forEach((field) => {
      const recheck = () => { if (field.hasAttribute("aria-invalid")) checkField(field); };
      field.addEventListener("input", recheck);
      field.addEventListener("change", recheck);
    });

    /* Confirmation : elle remplace le formulaire et prend le focus. */
    const showReceipt = (email, number) => {
      const receipt = document.createElement("div");
      receipt.className = "recu";
      const title = document.createElement("h2");
      title.tabIndex = -1;
      title.textContent = "Merci ! Votre demande est bien envoyée.";
      const next = document.createElement("p");
      const address = document.createElement("strong");
      address.textContent = email;
      next.append("Vous recevrez une réponse par e-mail à ", address, ".");
      const ref = document.createElement("p");
      const code = document.createElement("strong");
      code.textContent = number;
      ref.append("Numéro de votre demande : ", code, ". Un oubli ? Écrivez à contact@oryv-studio.tech en le rappelant.");
      const actions = document.createElement("div");
      actions.className = "actions";
      const link = document.createElement("a");
      link.className = "btn btn--ghost";
      link.href = "/projets";
      link.textContent = "Voir les projets";
      actions.append(link);
      receipt.append(title, next, ref, actions);
      quoteForm.replaceWith(receipt);
      title.focus({ preventScroll: true });
      receipt.scrollIntoView({ block: "start" });
    };

    quoteForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const invalid = fields.filter((field) => !checkField(field));
      if (invalid.length) {
        setStatus(invalid.length > 1 ? `Il manque ${invalid.length} informations, signalées en rouge.` : "Il manque une information, signalée en rouge.", "error");
        invalid[0].closest("details")?.setAttribute("open", "");
        invalid[0].focus();
        return;
      }
      const data = new FormData(quoteForm);
      if (data.get("botcheck")) return; // pot de miel rempli : robot
      if (Date.now() - startedAt < 3000) {
        setStatus("Merci de patienter quelques secondes avant d’envoyer.", "error");
        return;
      }
      if (!accessKey || !TARIFS) {
        setStatus("Le formulaire n’est pas encore activé : écrivez à contact@oryv-studio.tech.", "error");
        return;
      }

      const text = (name, max) => String(data.get(name) || "").replace(/[<>]/g, "").trim().slice(0, max);
      const options = data.getAll("options").filter((key) => Object.hasOwn(OPTIONS, key));

      /* Devis estimatif calculé ici, à partir de la grille tarifaire (pas des prix affichés). */
      const quote = TARIFS.buildQuote({
        pack: text("pack", 40),
        options,
        pages: text("pages-supp", 3),
        maintenance: Boolean(data.get("maintenance")),
      });
      const today = new Date();
      const stamp = today.toISOString().slice(0, 10).replace(/-/g, "");
      const suffix = [...crypto.getRandomValues(new Uint8Array(2))]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
      const quoteNumber = `D-${stamp}-${suffix}`;
      const lineText = (line) => `• ${line.label}${line.qty > 1 ? ` × ${line.qty}` : ""} : ${line.total ? euros(line.total) : "inclus"}`;
      const summary = [
        [
          ...quote.oneOff.map(lineText),
          ...quote.monthly.map((line) => `• ${line.label} : ${euros(line.total)} / mois (${line.detail.toLowerCase()})`),
        ].join("\n"),
        [
          quote.surMesure ? "Base du projet à chiffrer (refonte / sur mesure)." : "",
          quote.total ? `Total à la commande : ${euros(quote.total)} HT` : "",
          quote.creation ? `Acompte 40 % : ${euros(quote.deposit)} · Solde à la livraison : ${euros(quote.balance)}` : "",
          quote.monthlyTotal ? `Mensuel : ${euros(quote.monthlyTotal)} HT / mois` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      ]
        .filter(Boolean)
        .join("\n\n");
      const devisParams = new URLSearchParams({ n: quoteNumber, p: quote.packKey, d: today.toISOString().slice(0, 10) });
      if (quote.options.length) devisParams.set("o", quote.options.join(","));
      if (quote.pages) devisParams.set("x", String(quote.pages));
      if (data.get("maintenance")) devisParams.set("m", "1");
      devisParams.set("nom", text("nom", 120));
      if (text("entreprise", 160)) devisParams.set("ent", text("entreprise", 160));
      devisParams.set("mail", text("email", 200));
      if (text("telephone", 40)) devisParams.set("tel", text("telephone", 40));
      // Tout passe dans le fragment (#) : il n'est jamais envoyé au serveur ni journalisé.
      const devisUrl = `${window.location.origin}/devis#${devisParams.toString()}`;

      const payload = {
        access_key: accessKey,
        subject: `Demande de devis ORYV ${quoteNumber} — ${packSelect?.selectedOptions[0]?.textContent || "projet"}`,
        from_name: "Site ORYV Studio",
        replyto: text("email", 200),
        botcheck: "",
        "📄 OUVRIR LE DEVIS (PDF)": devisUrl,
        "Numéro du devis": quoteNumber,
        "Devis estimatif": summary,
        nom: text("nom", 120),
        email: text("email", 200),
        telephone: text("telephone", 40),
        entreprise: text("entreprise", 160),
        pack: (packSelect?.selectedOptions[0]?.textContent || text("pack", 60)).slice(0, 80),
        options: options.map((key) => OPTIONS[key].label).join(", ") || "Aucune",
        pages_supplementaires: text("pages-supp", 3) || "0",
        maintenance: data.get("maintenance") ? "Oui (39 €/mois)" : "Non",
        delai: text("delai", 60),
        message: text("message", 4000),
      };

      setStatus("Envoi de votre demande…", "pending");
      submit.disabled = true;
      submit.setAttribute("aria-busy", "true");
      try {
        const response = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) throw new Error("send_failed");
        showReceipt(text("email", 200), quoteNumber);
      } catch {
        /* Le message saisi n'est jamais perdu : il est recopié dans un e-mail prêt à partir. */
        setStatus("L’envoi n’a pas abouti. Vos réponses sont toujours là : réessayez, ou ", "error");
        const mail = document.createElement("a");
        mail.href = `mailto:contact@oryv-studio.tech?subject=${encodeURIComponent("Demande de devis")}&body=${encodeURIComponent(`${text("nom", 120)}\n${payload.pack}\n\n${text("message", 1500)}`)}`;
        mail.textContent = "envoyez-les par e-mail";
        status?.append(mail, ".");
      } finally {
        submit.disabled = false;
        submit.removeAttribute("aria-busy");
      }
    });
  }
})();
