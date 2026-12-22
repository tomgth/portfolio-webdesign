"use strict";

/*
 * Grille tarifaire ORYV Studio (montants HT, TVA non applicable, art. 293 B du CGI)
 * et calcul du devis. Utilisé par l'estimateur, le formulaire de devis et la page devis.
 */
(() => {
  const PACKS = Object.freeze({
    starter: { label: "Pack Starter", detail: "Site vitrine d’une page", price: 390, included: [] },
    business: { label: "Pack Business", detail: "Site vitrine jusqu’à 5 pages", price: 890, included: [] },
    pro: {
      label: "Pack Pro",
      detail: "Site jusqu’à 10 pages",
      price: 1490,
      included: ["anglais", "actualites", "paiement"],
    },
  });
  const OPTIONS = Object.freeze({
    rdv: { label: "Prise de rendez-vous", price: 150 },
    devis: { label: "Formulaire de devis", price: 120 },
    paiement: { label: "Paiement en ligne Stripe", price: 200 },
    actualites: { label: "Actualités", price: 250 },
    avis: { label: "Bouton avis Google", price: 90 },
    galerie: { label: "Galerie photos", price: 90 },
    anglais: { label: "Version anglaise", price: 300 },
    redaction: { label: "Rédaction des textes", price: 150 },
  });
  const VISIBILITE = Object.freeze({
    "visibilite-essentiel": { label: "Offre Visibilité Essentiel", price: 290 },
    "visibilite-visibilite": { label: "Offre Visibilité", price: 590 },
    "visibilite-premium": { label: "Offre Visibilité Premium", price: 890 },
  });
  const EXTRA_PAGE_PRICE = 120;
  const MAX_EXTRA_PAGES = 20;
  const MAINTENANCE_PRICE = 39;
  const VISIBILITE_SETUP = 190;
  const DEPOSIT_RATE = 0.4;

  /*
   * sel = { pack, options: [], pages, maintenance }
   * Renvoie les lignes « à la commande » (oneOff), les lignes mensuelles (monthly),
   * les totaux, et surMesure = true si la base du projet reste à chiffrer.
   */
  const buildQuote = (sel) => {
    const packKey = String(sel.pack || "");
    const pack = PACKS[packKey];
    const visibilite = VISIBILITE[packKey];
    const options = [...new Set(sel.options || [])].filter((key) => Object.hasOwn(OPTIONS, key));
    const pages = Math.min(Math.max(Number.parseInt(sel.pages, 10) || 0, 0), MAX_EXTRA_PAGES);
    const oneOff = [];
    const monthly = [];
    let surMesure = false;
    let creation = 0;

    const add = (list, label, detail, qty, unit) => {
      list.push({ label, detail, qty, unit, total: qty * unit });
    };

    if (pack) {
      add(oneOff, pack.label, pack.detail, 1, pack.price);
    } else {
      surMesure = packKey === "refonte" || packKey === "conseil" || options.length > 0 || pages > 0;
    }
    if (pack || surMesure) {
      options.forEach((key) => {
        const included = Boolean(pack && pack.included.includes(key));
        add(oneOff, `Option : ${OPTIONS[key].label}`, included ? "Incluse dans le Pack Pro" : "", 1, included ? 0 : OPTIONS[key].price);
      });
      if (pack) {
        pack.included
          .filter((key) => !options.includes(key))
          .forEach((key) => add(oneOff, `Option : ${OPTIONS[key].label}`, "Incluse dans le Pack Pro", 1, 0));
      }
      if (pages) add(oneOff, "Page supplémentaire", "", pages, EXTRA_PAGE_PRICE);
      creation = oneOff.reduce((sum, line) => sum + line.total, 0);
    }
    if (visibilite) {
      add(oneOff, "Mise en place de l’offre de visibilité", "Facturée une seule fois", 1, VISIBILITE_SETUP);
      add(monthly, visibilite.label, "Engagement initial de 3 mois", 1, visibilite.price);
    }
    if (packKey === "maintenance" || sel.maintenance) {
      add(monthly, "Maintenance", "Sans engagement", 1, MAINTENANCE_PRICE);
    }

    const total = oneOff.reduce((sum, line) => sum + line.total, 0);
    const deposit = Math.round(creation * DEPOSIT_RATE);
    return {
      packKey,
      options,
      pages,
      oneOff,
      monthly,
      total,
      creation,
      deposit,
      balance: creation - deposit,
      setup: total - creation,
      monthlyTotal: monthly.reduce((sum, line) => sum + line.total, 0),
      hasVisibilite: Boolean(visibilite),
      surMesure,
    };
  };

  window.ORYV_TARIFS = Object.freeze({
    PACKS,
    OPTIONS,
    VISIBILITE,
    EXTRA_PAGE_PRICE,
    MAX_EXTRA_PAGES,
    MAINTENANCE_PRICE,
    VISIBILITE_SETUP,
    buildQuote,
  });
})();
