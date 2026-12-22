import { Vitrine, METIERS } from '../commun/minis.js';
import { BORDS } from './bords.js';
const DOUX = matchMedia('(prefers-reduced-motion: reduce)'), PETIT = matchMedia('(max-width: 900px)');
const G = 760; // graisse de l'enseigne
const $ = s => document.querySelector(s);

/* ---------- L'enseigne : chaque lettre s'élargit ou se resserre pour que la ligne tombe toujours juste ---------- */
class Enseigne {
  constructor(el) {
    this.el = el; this.plaque = document.createElement('span'); this.plaque.className = 'plaque'; this.plaque.setAttribute('aria-hidden', 'true');
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.plaque.append(this.svg);
    this.curseur = document.createElement('i'); this.curseur.className = 'curseur'; this.curseur.hidden = true; this.plaque.append(this.curseur);
    el.append(this.plaque); el.classList.add('pret');
    this.jauge = document.createElement('div'); this.jauge.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;white-space:pre;line-height:1;font:' + G + ' 1000px Anybody;text-transform:none;letter-spacing:0'; const boite = document.createElement('div'); boite.setAttribute('aria-hidden', 'true'); boite.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;contain:strict'; boite.append(this.jauge); document.body.append(boite);
    this.av = new Map(); this.lettres = []; this.pointeur = null; this.taille = 0; this.hauteur = 0; this.boucle = this.boucle.bind(this);
    const c = document.createElement('canvas').getContext('2d'); c.font = G + ' 1000px Anybody';
    this.capitale = c.measureText('H').actualBoundingBoxAscent / 1000; this.accent = c.measureText('É').actualBoundingBoxAscent / 1000 - this.capitale;
    const j = document.createElement('span'); j.textContent = 'H'; this.jauge.append(j);
    const m = c.measureText('H'); this.ligneDeBase = (m.fontBoundingBoxAscent + (1000 - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2) / 1000;
    new ResizeObserver(() => this.ecrire(this.texte, true)).observe(el.parentElement);
    el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || DOUX.matches) return; const r = this.plaque.getBoundingClientRect(); this.pointeur = { x: e.clientX - r.left, y: e.clientY - r.top }; this.lancer(); });
    el.addEventListener('pointerleave', () => { this.pointeur = null; this.lancer(); });
  }
  // Largeur réelle de chaque lettre (et de chaque paire : crénage) aux largeurs 50, 100 et 150 de la police
  mesurer(suites) {
    const neuves = suites.filter(s => !this.av.has(s)); if (!neuves.length) return;
    this.jauge.textContent = ''; const cases = [];
    for (const s of neuves) for (const w of [50, 100, 150]) { const e = document.createElement('span'); e.textContent = s; e.style.cssText = `display:inline-block;font-variation-settings:"wdth" ${w},"wght" ${G}`; this.jauge.append(e); cases.push(e); }
    const l = cases.map(e => e.getBoundingClientRect().width / 1000);
    neuves.forEach((s, i) => this.av.set(s, l.slice(i * 3, i * 3 + 3)));
  }
  largeur(s, w) { const [a, b, c] = this.av.get(s); return w < 100 ? a + (b - a) * (w - 50) / 50 : b + (c - b) * (w - 100) / 50; }
  pas(ligne, i, w) { // avance de la lettre i, crénage compris
    let a = this.largeur(ligne[i], w);
    if (i < ligne.length - 1 && ligne[i] !== ' ' && ligne[i + 1] !== ' ') a += (this.largeur(ligne[i] + ligne[i + 1], w) - this.largeur(ligne[i], w) - this.largeur(ligne[i + 1], w)) + .012;
    return a;
  }
  bord(c, cote, w) { const b = BORDS[c]; if (!b) return 0; const [x, y, z] = b.map(v => v[cote]); return w < 100 ? x + (y - x) * (w - 50) / 50 : y + (z - y) * (w - 100) / 50; }
  total(ligne, w) { let t = 0; for (let i = 0; i < ligne.length; i++) t += this.pas(ligne, i, typeof w === 'number' ? w : w[i]);
    const p = typeof w === 'number' ? w : w[0], d = typeof w === 'number' ? w : w[w.length - 1]; return t - this.bord(ligne[0], 0, p) - this.bord(ligne[ligne.length - 1], 1, d); }
  // Choix du nombre de lignes : on garde la composition qui donne les plus grandes lettres dans la hauteur permise
  composer(texte) {
    const mots = texte.toLocaleUpperCase('fr').split(/\s+/).filter(Boolean), L = this.L, H = this.H; let mieux = null;
    const essais = [];
    const couper = (reste, faites, n) => { if (n === 1) { essais.push([...faites, reste.join(' ')]); return; } for (let i = 1; i <= reste.length - n + 1; i++) couper(reste.slice(i), [...faites, reste.slice(0, i).join(' ')], n - 1); };
    for (let n = 1; n <= Math.min(this.maxLignes, mots.length); n++) couper(mots, [], n);
    const suites = new Set(); for (const e of essais) for (const l of e) for (let i = 0; i < l.length; i++) { suites.add(l[i]); if (i < l.length - 1) suites.add(l[i] + l[i + 1]); }
    this.mesurer([...suites]);
    for (const e of essais) {
      const serre = Math.max(...e.map(l => this.total(l, 50))), large = Math.min(...e.map(l => this.total(l, 150)));
      const parHauteur = H / this.pile(e, 1); let t = Math.min(L / serre, parHauteur);
      const vide = Math.max(0, L / t - large) * .6; // pénalité si une ligne ne peut pas s'étirer assez
      const note = t * this.capitale * Math.sqrt(e.length) * (1 - Math.min(.7, vide)) * (t * serre > L * .985 ? .9 : 1);
      if (!mieux || note > mieux.note) mieux = { note, lignes: e, t };
    }
    return mieux;
  }
  pile(lignes, t) { return lignes.reduce((h, l, i) => h + this.capitale + (/[ÀÂÄÉÈÊËÎÏÔÖÙÛÜŸÑ]/.test(l) ? this.accent + (i ? .075 : .03) : i ? .12 : 0), 0) * t; }
  ecrire(texte, brut) {
    this.texte = texte || 'votre activité'; const boite = this.el.parentElement.clientWidth; if (!boite) return;
    const mobile = PETIT.matches; this.L = boite; this.maxLignes = mobile ? 3 : 2; this.H = mobile ? Math.min(Math.max(innerHeight * .29, 170), boite * .82) : Math.min(innerHeight * .235, boite * .17);
    const { lignes, t } = this.composer(this.texte); this.but = { t, h: this.pile(lignes, t) + (mobile ? 30 : 34) };
    // On garde les lettres communes au début pour que le mot se transforme au lieu de sauter
    const vieilles = this.lettres, neuves = []; let y = 0, k = 0;
    lignes.forEach((l, n) => {
      y += (/[ÀÂÄÉÈÊËÎÏÔÖÙÛÜŸÑ]/.test(l) ? this.accent + (n ? .075 : .03) : n ? .12 : 0) + this.capitale;
      for (let i = 0; i < l.length; i++) {
        let o = vieilles[k]; if (!o || o.c !== l[i] || o.pris) { const v = vieilles.slice(k).find(q => q.c === l[i] && !q.pris); o = v || null; }
        if (o) o.pris = true; else { const e = document.createElement('span'); e.className = 'l'; e.textContent = l[i]; this.plaque.insertBefore(e, this.curseur); o = { c: l[i], e, w: 50, v: 0, x: 0, y, neuf: true, pris: true }; }
        o.ligne = n; o.i = i; o.by = y; neuves.push(o); k++;
      }
    });
    for (const o of vieilles) if (!o.pris) o.e.remove(); for (const o of neuves) o.pris = false;
    this.lettres = neuves; this.lignes = lignes; this.rangs = lignes.map((_, n) => neuves.filter(o => o.ligne === n));
    this.dessinerCotes();
    if (brut || DOUX.matches || !this.taille) { this.taille = this.but.t; this.hauteur = this.but.h; for (const o of neuves) { o.y = o.by; o.w = -1; } this.image(true); }
    this.lancer();
  }
  dessinerCotes() {
    const NS = 'http://www.w3.org/2000/svg'; this.svg.textContent = ''; const der = this.rangs[this.rangs.length - 1]; this.traits = []; this.nombres = [];
    this.regle = this.svg.appendChild(document.createElementNS(NS, 'line'));
    for (let i = 0; i <= der.length; i++) this.traits.push(this.svg.appendChild(document.createElementNS(NS, 'line')));
    for (let i = 0; i < der.length; i++) { const t = document.createElementNS(NS, 'text'); t.setAttribute('text-anchor', 'middle'); this.nombres.push(this.svg.appendChild(t)); }
  }
  // Pour chaque ligne : largeurs voulues (souris comprise), puis correction exacte pour que la somme tombe sur la largeur disponible
  resoudre(rang, ligne, t, brut) {
    const cible = this.L / t; let x; const forces = rang.map(() => 0);
    if (this.pointeur && Math.abs(this.pointeur.y - (rang[0].y - this.capitale / 2) * t) < this.capitale * t * .9) rang.forEach((o, i) => { const d = (this.pointeur.x - (o.x + (o.l || 0) / 2)) / (this.L * .085); forces[i] = 62 * Math.exp(-d * d); });
    const vers = decal => rang.map((o, i) => Math.max(50, Math.min(150, decal + forces[i])));
    const egal = f => { let a = -60, b = 210; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; this.total(ligne, f(m)) > cible ? b = m : a = m; } return a; };
    const but = vers(egal(vers));
    rang.forEach((o, i) => { if (brut || o.w < 0) { o.w = but[i]; o.v = 0; } else { o.v = (o.v + (but[i] - o.w) * .16) * .66; o.w += o.v; } });
    const libre = m => rang.map(o => Math.max(50, Math.min(150, o.w + m))); const m = egal(libre); const w = libre(m);
    const reste = Math.max(0, cible - this.total(ligne, w)) / Math.max(1, rang.length - 1);
    let bouge = 0; x = -this.bord(ligne[0], 0, w[0]); rang.forEach((o, i) => { o.a = w[i]; const p = this.pas(ligne, i, w[i]); o.x = x * t; o.l = p * t; x += p + reste; bouge += Math.abs(but[i] - o.w) + Math.abs(o.v); });
    return bouge;
  }
  image(brut) {
    const f = brut ? 1 : .2; this.taille += (this.but.t - this.taille) * f; this.hauteur += (this.but.h - this.hauteur) * f; const t = this.taille; let bouge = Math.abs(this.but.t - t) + Math.abs(this.but.h - this.hauteur);
    this.rangs.forEach((r, n) => { bouge += this.resoudre(r, this.lignes[n], t, brut); });
    this.plaque.style.height = this.hauteur + 'px'; this.plaque.style.fontSize = t + 'px';
    for (const o of this.lettres) { o.y += (o.by - o.y) * f; bouge += Math.abs(o.by - o.y) * 50; o.e.style.fontVariationSettings = `"wdth" ${o.a.toFixed(2)},"wght" ${G}`; o.e.style.transform = `translate(${o.x.toFixed(2)}px,${((o.y - this.ligneDeBase) * t).toFixed(2)}px)`; }
    const der = this.rangs[this.rangs.length - 1], y = Math.round(der[0].y * t + 14); const ligne = (e, x1, y1, x2, y2) => { e.setAttribute('x1', x1); e.setAttribute('y1', y1); e.setAttribute('x2', x2); e.setAttribute('y2', y2); };
    ligne(this.regle, 0, y, this.L, y);
    this.traits.forEach((e, i) => { const x = Math.max(.5, Math.round(i < der.length ? der[i].x : this.L)), bout = i === 0 || i === der.length; ligne(e, Math.min(x, this.L - .5), y - (bout ? 6 : 4), Math.min(x, this.L - .5), y + (bout ? 6 : 4)); });
    this.nombres.forEach((e, i) => { const o = der[i]; e.setAttribute('x', o.x + o.l / 2); e.setAttribute('y', y + 18); e.textContent = /[ QÇ]/.test(o.c) || o.l < 18 ? '' : Math.round(o.l); });
    const d = this.lettres[this.lettres.length - 1]; if (d) { this.curseur.style.transform = `translate(${Math.min(d.x + d.l + t * .02, this.L - t * .05)}px,${(d.y - this.capitale) * t}px)`; this.curseur.style.height = this.capitale * t + 'px'; }
    return bouge;
  }
  // Une vague parcourt le mot : c'est la signature, visible aussi sur téléphone où il n'y a pas de survol
  vague(duree = 1100) {
    if (DOUX.matches) return; const d = performance.now(); clearInterval(this.v);
    this.v = setInterval(() => { const p = (performance.now() - d) / duree; if (p >= 1) { clearInterval(this.v); this.pointeur = null; } else { const n = Math.min(this.rangs.length - 1, Math.floor(p * this.rangs.length)), q = p * this.rangs.length - n; this.pointeur = { x: this.L * (q * 1.2 - .1), y: (this.rangs[n][0].y - this.capitale / 2) * this.taille }; } this.lancer(); }, 16);
  }
  lancer() { if (DOUX.matches) { this.image(true); return; } if (!this.raf) this.raf = requestAnimationFrame(this.boucle); }
  boucle() { this.raf = 0; if (this.image(false) > .25) this.lancer(); }
}

/* ---------- Mise en route ---------- */
await Promise.all([G + ' 100px Anybody', '560 60px Anybody', '500 12px Schibsted'].map(f => document.fonts.load(f, 'AÉ')));
const enseigne = new Enseigne($('[data-enseigne]')), vitrine = new Vitrine($('[data-vitrine]')), champ = $('#nom'), choix = $('.metiers');
let touche = false;
for (const [k, m] of Object.entries(METIERS)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = m.libelle; b.dataset.metier = k; choix.append(b); }
function metier(k) { for (const b of choix.children) b.setAttribute('aria-pressed', b.dataset.metier === k); vitrine.montrer(k); if (!champ.value.trim()) enseigne.ecrire(touche ? METIERS[k].defaut : 'votre activité'); }
choix.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { touche = true; metier(b.dataset.metier); } });
champ.addEventListener('input', () => { touche = true; const n = champ.value.trim(); enseigne.ecrire(n || METIERS[vitrine.metier].defaut); vitrine.nommer(n); });
champ.addEventListener('focus', () => { enseigne.curseur.hidden = false; }); champ.addEventListener('blur', () => { enseigne.curseur.hidden = true; });
$('[data-enseigne]').addEventListener('click', () => champ.focus());
metier('restaurant'); enseigne.ecrire('votre activité', true);
setTimeout(() => enseigne.vague(), 350);
// Défilé d'ouverture : trois métiers, une seule fois, arrêté au premier geste du visiteur
const defile = DOUX.matches ? [] : [['artisan', 1700], ['commerce', 2900], ['restaurant', 4100]].map(([k, t], i, a) => setTimeout(() => { if (!touche) { vitrine.montrer(k); for (const b of choix.children) b.setAttribute('aria-pressed', b.dataset.metier === k); enseigne.ecrire(i === a.length - 1 ? 'votre activité' : METIERS[k].defaut); } }, t));
for (const g of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(g, () => { touche = true; }, { once: true, passive: true });
window.__maquette = { enseigne, vitrine, metier, champ, arreter: () => { touche = true; defile.forEach(clearTimeout); } };
