"use strict";

/*
 * Page devis imprimable. Les données arrivent dans le fragment de l'URL (#…),
 * qui n'est jamais envoyé au serveur. Tout est relu en liste blanche
 * et injecté avec textContent : rien n'est interprété comme du HTML.
 */
(() => {
  window.addEventListener("hashchange", () => window.location.reload());
  const CONFIG = window.ORYV_CONFIG || {};
  const TARIFS = window.ORYV_TARIFS;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const get = (key, max) => String(params.get(key) || "").replace(/[<>]/g, "").trim().slice(0, max);
  const $ = (name) => document.querySelector(`[data-f="${name}"]`);
  const set = (name, value) => {
    const el = $(name);
    if (el) el.textContent = value;
  };
  const euros = (value) =>
    `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} €`;
  const frDate = (date) =>
    new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric" }).format(date);

  const numero = get("n", 24);
  const packKey = get("p", 40);
  if (!/^D-\d{8}-[0-9A-F]{4}$/.test(numero) || !TARIFS) {
    document.querySelector("[data-empty]").hidden = false;
    document.querySelector("[data-toolbar]").hidden = true;
    return;
  }

  const quote = TARIFS.buildQuote({
    pack: packKey,
    options: get("o", 200).split(","),
    pages: get("x", 3),
    maintenance: get("m", 1) === "1",
  });

  /* En-tête prestataire. */
  const siret = String(CONFIG.SIRET || "").trim();
  set("siret", siret || "en cours d’attribution");
  set("siret-foot", siret || "en cours d’attribution");
  set("adresse", String(CONFIG.ADRESSE || "").trim());
  const tel = String(CONFIG.TELEPHONE || "").trim();
  set("telephone-line", tel ? ` · ${tel}` : "");

  /* Numéro et dates : le devis est daté du jour où il est ouvert. */
  const today = new Date();
  const until = new Date(today);
  until.setDate(until.getDate() + 30);
  set("numero", numero);
  set("date", frDate(today));
  set("validite", frDate(until));
  document.title = `Devis ${numero} — ORYV Studio`;

  /* Client. */
  set("client-nom", get("nom", 120));
  set("client-entreprise", get("ent", 160));
  set("client-contact", [get("mail", 200), get("tel", 40)].filter(Boolean).join(" · "));
  document.querySelectorAll(".dv-edit").forEach((el) => {
    el.classList.toggle("is-empty", !el.textContent.trim());
    el.addEventListener("input", () => el.classList.toggle("is-empty", !el.textContent.trim()));
  });

  /* Lignes de prestations. */
  const cell = (row, text, className) => {
    const td = document.createElement("td");
    td.textContent = text;
    if (className) td.className = className;
    row.append(td);
    return td;
  };
  const body = document.querySelector("[data-lines]");
  let customPrice = 0;

  if (quote.surMesure) {
    $("sur-mesure").hidden = false;
    const row = document.createElement("tr");
    const label = cell(row, "", "dv-label");
    const title = document.createElement("strong");
    title.className = "dv-edit";
    title.contentEditable = "plaintext-only";
    title.textContent = packKey === "refonte" ? "Refonte du site existant" : "Création du site sur mesure";
    label.append(title);
    cell(row, "1", "dv-num");
    const price = cell(row, "", "dv-num");
    const input = document.createElement("span");
    input.className = "dv-edit dv-inline is-empty";
    input.contentEditable = "plaintext-only";
    input.dataset.placeholder = "Prix HT";
    price.append(input);
    const lineTotal = cell(row, "—", "dv-num");
    input.addEventListener("input", () => {
      input.classList.toggle("is-empty", !input.textContent.trim());
      const value = Number.parseFloat(input.textContent.replace(/\s/g, "").replace(",", ".").replace("€", ""));
      customPrice = Number.isFinite(value) && value > 0 ? value : 0;
      lineTotal.textContent = customPrice ? euros(customPrice) : "—";
      updateTotals();
    });
    body.append(row);
  }

  quote.oneOff.forEach((line) => {
    const row = document.createElement("tr");
    const label = cell(row, "", "dv-label");
    const title = document.createElement("strong");
    title.textContent = line.label;
    label.append(title);
    if (line.detail) {
      const detail = document.createElement("small");
      detail.textContent = line.detail;
      label.append(detail);
    }
    cell(row, String(line.qty), "dv-num");
    cell(row, line.unit ? euros(line.unit) : "Inclus", "dv-num");
    cell(row, line.total ? euros(line.total) : "Inclus", "dv-num");
    body.append(row);
  });

  if (!body.children.length) {
    const row = document.createElement("tr");
    cell(row, "Aucune prestation ponctuelle.", "dv-label").colSpan = 4;
    body.append(row);
  }

  /* Abonnements. */
  if (quote.monthly.length) {
    $("monthly-block").hidden = false;
    const monthly = document.querySelector("[data-monthly]");
    quote.monthly.forEach((line) => {
      const row = document.createElement("tr");
      cell(row, line.label, "dv-label");
      cell(row, line.detail);
      cell(row, euros(line.total), "dv-num");
      monthly.append(row);
    });
  }

  /* Totaux et conditions de paiement. */
  function updateTotals() {
    const creation = quote.creation + customPrice;
    const total = quote.total + customPrice;
    const deposit = Math.round(creation * 0.4 * 100) / 100;
    set("total", euros(total));
    set("net", euros(total));
    const acompte = $("cond-acompte");
    if (creation) {
      acompte.hidden = false;
      acompte.textContent = `Création du site : acompte de 40 % à la commande (${euros(deposit)}), solde de 60 % à la livraison (${euros(creation - deposit)}).`;
    } else if (quote.surMesure) {
      acompte.hidden = false;
      acompte.textContent = "Création du site : acompte de 40 % à la commande, solde de 60 % à la livraison.";
    } else {
      acompte.hidden = true;
    }
  }
  if (quote.hasVisibilite) {
    const visibilite = $("cond-visibilite");
    visibilite.hidden = false;
    visibilite.textContent = `Offre de visibilité : mise en place (${euros(TARIFS.VISIBILITE_SETUP)}) réglée à la commande, puis abonnement mensuel avec un engagement initial de 3 mois.`;
  }
  updateTotals();

  document.querySelector("[data-sheet]").hidden = false;
  document.querySelector("[data-print]").addEventListener("click", () => window.print());
})();
