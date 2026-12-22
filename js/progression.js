/* Mission Maths — progression.js
   Les paliers, leurs statuts et les règles de passage (cahier des charges, section 3). Fonctions pures, sans accès à l'écran. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function" && !MM.Fraction) require("./fraction.js");
  const F = MM.F;

  const PALIERS = [
    { id: "P0", nom: "Diagnostic", resume: "Une question par notion, sans aide." },
    { id: "P1", nom: "Nombres relatifs", resume: "Règle des signes, priorités, soustraire un négatif." },
    { id: "P2", nom: "Calcul littéral", resume: "Termes semblables, réduire, distribuer." },
    { id: "P3", nom: "Équations simples", resume: "La balance : même opération des deux côtés." },
    { id: "P4", nom: "Équations complètes", resume: "x des deux côtés, parenthèses, fractions." },
    { id: "P5", nom: "Second degré", resume: "a, b, c, discriminant, deux solutions." },
    { id: "P6", nom: "Repère et points", resume: "Abscisse, ordonnée, placer et lire un point." },
    { id: "P7", nom: "Fonctions affines", resume: "y = mx + b, pente, sens de variation." },
    { id: "P8", nom: "Intersections et pente", resume: "Couper les axes, pente entre deux points." },
    { id: "P9", nom: "Deux droites et triangle", resume: "Intersection, hauteur, aire." },
    { id: "P10", nom: "Équation d'une droite", resume: "Avec la pente et un point, ou deux points." },
    { id: "P11", nom: "Milieu et distance", resume: "Milieu d'un segment, longueur, exercices combinés." },
    { id: "P12", nom: "Pythagore", resume: "Repérer l'hypoténuse, calculer un côté." },
    { id: "P13", nom: "Trigonométrie", resume: "sin, cos, tan : un côté ou un angle, en degrés." },
    { id: "FINAL", nom: "Examen blanc", resume: "5 exercices, 50 minutes, démarche exigée." }
  ];
  /* Lot B (D86, D102) : les paliers de bases, hors chaîne. Ils ne bloquent rien et rien ne les bloque : toujours « en cours » au départ.
     Valider l'un d'eux ne change ni le palier actuel ni le palier suivant de la chaîne. */
  const BASES = [
    { id: "B2", nom: "Carrés et racines", resume: "Le carré d'un négatif, Δ, la racine exacte ou au centième." },
    { id: "B1", nom: "Fractions", resume: "Simplifier, le signe d'une fraction, fraction et décimal." }
  ];
  const estBase = id => BASES.some(b => b.id === id);
  /* Lot 5 (D113, Kevin, 21/12) : P13, puis P12, des paliers de la chaîne ouverts d'office. Comme une base : le valider ne change ni le palier actuel, ni le suivant. */
  const LIBRES = ["P12", "P13"];
  const estLibre = id => estBase(id) || LIBRES.includes(id);
  const STATUTS = { verrouille: "Verrouillé", en_cours: "En cours", valide: "Validé", a_consolider: "À consolider" };
  const PARCOURS = ["lecon", "guide", "semi", "seul", "examen"];         // l'ordre d'un palier
  const NOMS_PARCOURS = { lecon: "Leçon", guide: "Série guidée", semi: "Série semi-guidée", seul: "Série seul", examen: "Examen de palier" };
  const SEUIL = { num: 80, den: 100 };                                    // 80 % pour passer

  const idx = id => PALIERS.findIndex(p => p.id === id);
  function etatInitial() {
    const o = {};
    PALIERS.forEach((p, i) => { o[p.id] = { statut: i === 0 ? "en_cours" : "verrouille", meilleurExamen: null, valideLe: null, echecsRevision: 0, fait: {} }; });
    BASES.forEach(b => { o[b.id] = { statut: "en_cours", meilleurExamen: null, valideLe: null, echecsRevision: 0, fait: {} }; });
    return o;
  }
  /* 80 % ou plus : calcul exact, pour que 79 % ne passe jamais par arrondi. */
  function reussi(points, total) {
    const t = F(String(total));
    if (t.signe() <= 0) return false;
    return F(String(points)).fois(SEUIL.den).cmp(t.fois(SEUIL.num)) >= 0;
  }
  const pourcent = (points, total) => Math.floor(F(String(points)).fois(100).sur(F(String(total))).approx() + 1e-9);

  /* Résultat d'un examen de palier : renvoie un nouvel état, sans modifier l'ancien. */
  function apresExamen(paliers, id, points, total, maintenant) {
    const o = JSON.parse(JSON.stringify(paliers));
    // une base est toujours ouverte, même absente d'une progression écrite avant le lot B
    if (estLibre(id) && (!o[id] || o[id].statut === "verrouille")) o[id] = Object.assign({ meilleurExamen: null, valideLe: null, echecsRevision: 0, fait: {} }, o[id], { statut: "en_cours" });
    const p = o[id];
    if (!p || p.statut === "verrouille") return o;                        // on ne valide pas un palier fermé
    const pct = pourcent(points, total);
    if (p.meilleurExamen == null || pct > p.meilleurExamen) p.meilleurExamen = pct;
    if (reussi(points, total)) {
      p.statut = "valide"; p.valideLe = p.valideLe || maintenant; p.echecsRevision = 0;
      const suivant = idx(id) >= 0 && !estLibre(id) ? PALIERS[idx(id) + 1] : null;     // une base ou un palier libre n'ouvre rien
      if (suivant && o[suivant.id].statut === "verrouille") o[suivant.id].statut = "en_cours";
    }
    return o;
  }
  /* Révision espacée : deux échecs de suite sur un palier validé le repassent « à consolider ». */
  function apresRevision(paliers, id, juste) {
    const o = JSON.parse(JSON.stringify(paliers)), p = o[id];
    if (!p || (p.statut !== "valide" && p.statut !== "a_consolider")) return o;
    p.echecsRevision = juste ? 0 : (p.echecsRevision || 0) + 1;
    if (p.statut === "valide" && p.echecsRevision >= 2) p.statut = "a_consolider";
    return o;
  }
  /* Le palier sur lequel l'élève travaille : le premier « en cours » ou « à consolider ». */
  function palierActuel(paliers) {
    const p = PALIERS.find(q => paliers[q.id] && (paliers[q.id].statut === "en_cours" || paliers[q.id].statut === "a_consolider"));
    return p ? p.id : PALIERS[PALIERS.length - 1].id;
  }
  /* « Section suivante » : le premier contenu pas encore fait du palier, dans l'ordre leçon → séries → examen. */
  function sectionSuivante(fait, disponibles) {
    const ordre = disponibles || PARCOURS;
    return ordre.find(s => !(fait && fait[s])) || null;
  }

  /* ---------- deux appareils (Q9) : seuls les champs qui changent partent dans la base ---------- */
  const JS = v => JSON.stringify(v === undefined ? null : v);
  /* Ce qui change entre deux états des paliers : { P12: { fait: { lecon: true } } }. Écrire l'état entier effaçait ce qu'un autre appareil venait de valider. */
  function changements(avant, apres) {
    const o = {};
    for (const id of Object.keys(apres)) {
      const a = (avant && avant[id]) || {}, b = apres[id], c = {};
      for (const k of Object.keys(b)) {
        if (k === "fait") { const f = {}; for (const s of Object.keys(b.fait || {})) if (JS((a.fait || {})[s]) !== JS(b.fait[s])) f[s] = b.fait[s]; if (Object.keys(f).length) c.fait = f; }
        else if (JS(a[k]) !== JS(b[k])) c[k] = b[k];
      }
      if (Object.keys(c).length) o[id] = c;
    }
    return o;
  }
  /* Une écriture restée en attente hors ligne ne fait jamais reculer un palier : validé reste validé, le meilleur examen reste le meilleur. */
  function sansRecul(distant, chg) {
    const o = {};
    for (const id of Object.keys(chg || {})) {
      const d = (distant && distant[id]) || {}, c = Object.assign({}, chg[id]);
      if (d.statut === "valide" && c.statut && c.statut !== "a_consolider") delete c.statut;
      if (d.statut === "valide" && c.remediation) delete c.remediation;
      for (const k of ["meilleurExamen", "examens"]) if (c[k] != null && d[k] != null && d[k] >= c[k]) delete c[k];
      if (d.valideLe && c.valideLe) delete c.valideLe;
      if (Object.keys(c).length) o[id] = c;
    }
    return o;
  }

  MM.progression = { changements, sansRecul, PALIERS, BASES, LIBRES, estBase, estLibre, STATUTS, PARCOURS, NOMS_PARCOURS, SEUIL, etatInitial, reussi, pourcent, apresExamen, apresRevision, palierActuel, sectionSuivante };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
