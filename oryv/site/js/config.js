"use strict";

/*
 * ============================================================
 *  CONFIGURATION ORYV STUDIO — le SEUL fichier à modifier.
 * ============================================================
 *
 *  Paiement en ligne (Stripe Payment Links) :
 *   1. Renseigner SIRET ci-dessous.
 *   2. Coller chaque lien Stripe (il commence par https://buy.stripe.com/).
 *   3. Passer PAIEMENT_ACTIF à true.
 *  Tant qu'une de ces conditions manque, AUCUN bouton de paiement n'est affiché.
 *  Aucune donnée bancaire ne transite par ce site : le paiement se fait chez Stripe.
 */
window.ORYV_CONFIG = Object.freeze({
  PAIEMENT_ACTIF: true,

  // Ex. "123 456 789 00012". Vide = « SIRET en cours d'attribution ».
  SIRET: "133 399 139 00012",

  // Adresse professionnelle (domiciliation conseillée). Vide = mention « en cours de domiciliation ».
  ADRESSE: "1 B rue des Planches, 35000 Rennes",

  // Téléphone professionnel (facultatif). Vide = non affiché.
  TELEPHONE: "",

  // Médiateur de la consommation : nom + site web. Vide = mention « en cours de désignation ».
  MEDIATEUR: "",

  // Clé publique Web3Forms (https://web3forms.com) : reçoit les demandes de devis par e-mail.
  WEB3FORMS_ACCESS_KEY: "c3ff9256-58e9-4208-afba-79347461d2bf",

  // Lien d'espace client géré par un service externe (ex. portail client Stripe). Vide = masqué.
  ESPACE_CLIENT_URL: "",

  // Liens Stripe Payment Links (https://buy.stripe.com/...). Vide = bouton masqué.
  LIENS_STRIPE: Object.freeze({
    starter_acompte: "https://buy.stripe.com/4gM14p3x70gGa8a16D33W00", // acompte 40 % du pack Starter (156 €)
    business_acompte: "https://buy.stripe.com/28E00ld7H3sSeoqbLh33W01", // acompte 40 % du pack Business (356 €)
    pro_acompte: "https://buy.stripe.com/bJe7sN0kVd3s0xAcPl33W02", // acompte 40 % du pack Pro (596 €)
    maintenance: "https://buy.stripe.com/6oU14p6JjaVk0xAbLh33W03", // abonnement 39 €/mois
    visibilite_essentiel: "https://buy.stripe.com/eVq28t4Bb8Ncdkm6qX33W04", // 290 €/mois + 190 € de mise en place
    visibilite_visibilite: "https://buy.stripe.com/3cI9AVaZzaVk0xAcPl33W05", // 590 €/mois + 190 € de mise en place
    visibilite_premium: "https://buy.stripe.com/00w00l7Nne7wfsu5mT33W06", // 890 €/mois + 190 € de mise en place
  }),
});
