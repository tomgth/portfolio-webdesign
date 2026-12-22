import { Vitrine, METIERS, photo } from '../commun/minis.js';
const $ = s => document.querySelector(s), une = $('.une'), vitrine = new Vitrine($('[data-vitrine]')), reflet = $('.reflet'), groupe = $('.metiers');

// L'heure est celle du visiteur ; aucune donnée n'est envoyée ni gardée.
function heure() {
  const d = new Date(), h = d.getHours(), t = `${h} h ${String(d.getMinutes()).padStart(2, '0')}`, nuit = h >= 20 || h < 6;
  $('[data-heure]').innerHTML = `Il est <b>${t}</b>. ` + (nuit ? 'Votre site reste allumé toute la nuit.' : 'Pendant que vous travaillez, votre site répond.');
}
heure(); setInterval(heure, 20000);

for (const [k, m] of Object.entries(METIERS)) {
  const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="metier" value="${k}"><i aria-hidden="true"></i><span>${m.libelle}</span>`; groupe.append(l);
}
function allumer(k) {
  const m = METIERS[k];
  groupe.querySelector(`[value=${k}]`).checked = true;
  reflet.innerHTML = `<img src="${photo(k, '../commun/')}" alt="">`; vitrine.montrer(k); $('[data-bandeau]').textContent = m.defaut;
  const premiere = une.classList.contains('eteinte');
  une.classList.remove('allume', 'change', 'eteinte'); void une.offsetWidth; une.classList.add(premiere ? 'allume' : 'change');
}
groupe.addEventListener('change', e => allumer(e.target.value));
une.classList.add('eteinte');
// À l'arrivée : la rue est éteinte, la vitrine s'allume, puis montre trois métiers une seule fois (arrêt au premier geste)
let touche = matchMedia('(prefers-reduced-motion: reduce)').matches; const attentes = [];
document.fonts.ready.then(() => { setTimeout(() => allumer('restaurant'), 500); for (const [k, t] of [['artisan', 2300], ['commerce', 3500], ['restaurant', 4700]]) attentes.push(setTimeout(() => { if (!touche) allumer(k); }, t)); });
for (const g of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(g, () => { touche = true; }, { once: true, passive: true });
window.__maquette = { vitrine, allumer, arreter: () => { touche = true; attentes.forEach(clearTimeout); } };
