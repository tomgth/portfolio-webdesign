// Les quatre sites d'exemple. Aucun client inventé : le nom affiché est celui que tape le visiteur, sinon « Votre restaurant », « Votre atelier »…
export const METIERS = {
  restaurant:  { libelle: 'Restaurant',  defaut: 'Votre restaurant' },
  artisan:     { libelle: 'Artisan',     defaut: 'Votre atelier' },
  commerce:    { libelle: 'Commerce',    defaut: 'Votre boutique' },
  independant: { libelle: 'Indépendant', defaut: 'Votre cabinet' },
};
export const photo = (n, b) => (globalThis.__IMG && globalThis.__IMG[n]) || `${b}img/${n}.webp`;
const img = (n, b) => `<img src="${photo(n, b)}" alt="" width="1536" height="1024">`;
const GABARITS = {
  restaurant: b => `${img('restaurant', b)}<ul class="nav"><li>La carte</li><li>Le lieu</li><li class="masque-mobile">Nous trouver</li><li>Réserver</li></ul><p class="nom" data-nom></p><div class="bas"><span class="btn">Réserver une table</span><span class="masque-mobile">Midi et soir, du mardi au samedi</span></div>`,
  artisan: b => `<div class="photo">${img('artisan', b)}</div><ul class="nav"><li>Menuiserie</li><li>Réalisations</li><li>L’atelier</li><li>Contact</li></ul><p class="nom" data-nom></p><div class="bas"><p>Escaliers, cuisines et agencements faits à l’atelier.</p><span class="btn">Demander un devis</span></div>`,
  commerce: b => `${img('commerce', b)}<ul class="nav"><li>Bouquets</li><li>Plantes</li><li class="masque-mobile">La boutique</li><li>Panier</li></ul><p class="nom" data-nom></p><div class="bas"><span class="btn">Commander un bouquet</span></div>`,
  independant: b => `${img('independant', b)}<ul class="nav"><li>Maisons</li><li>Rénovations</li><li>Le cabinet</li></ul><p class="nom" data-nom></p><div class="bas"><span class="btn">Prendre rendez-vous</span></div>`,
};
// Réduit le corps du texte jusqu'à ce que le nom tienne dans sa largeur et dans la hauteur prévue (max-height), sur 2 lignes au plus (3 en portrait).
function ajuster(el) {
  el.style.fontSize = '';
  const base = parseFloat(getComputedStyle(el).fontSize), max = (parseFloat(getComputedStyle(el).maxHeight) || Infinity) + 1, lignes = el.closest('.mini').clientHeight > el.closest('.mini').clientWidth ? 3 : 2;
  const tient = t => { el.style.fontSize = t + 'px'; const lh = parseFloat(getComputedStyle(el).lineHeight); return el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= Math.min(lh * lignes * 1.12, max); };
  if (tient(base)) return;
  let bas = base * .2, haut = base;
  for (let i = 0; i < 9; i++) { const m = (bas + haut) / 2; tient(m) ? bas = m : haut = m; }
  el.style.fontSize = bas + 'px';
}
export class Vitrine {
  constructor(racine, base = '../commun/') {
    this.racine = racine; this.metier = null; this.nom = '';
    racine.innerHTML = Object.keys(METIERS).map(k => `<div class="m m-${k}" data-metier="${k}">${GABARITS[k](base)}</div>`).join('');
    new ResizeObserver(() => this.rendre()).observe(racine);
    document.fonts.addEventListener('loadingdone', () => this.rendre()); // les polices des exemples ne se chargent qu'à l'affichage
  }
  montrer(metier) {
    if (metier === this.metier) return;
    for (const x of this.racine.children) x.classList.toggle('sortant', x.dataset.metier === this.metier);
    this.metier = metier; this.rendre();
    clearTimeout(this.fin); this.fin = setTimeout(() => { for (const x of this.racine.children) x.classList.remove('sortant'); }, 950);
  }
  nommer(nom) { this.nom = nom; this.rendre(); }
  rendre() {
    if (!this.metier) return;
    const nom = this.nom || METIERS[this.metier].defaut;
    this.racine.setAttribute('aria-label', `Exemple de site pour la catégorie « ${METIERS[this.metier].libelle} », au nom de ${nom}`);
    for (const m of this.racine.children) {
      const actif = m.dataset.metier === this.metier; m.classList.toggle('actif', actif);
      if (actif) for (const n of m.querySelectorAll('[data-nom]')) { if (n.textContent !== nom) n.textContent = nom; ajuster(n); }
    }
  }
}
