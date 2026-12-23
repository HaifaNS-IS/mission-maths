/* Mission Maths — progression.js
   Les paliers, leurs statuts et les règles de passage (cahier des charges, section 3). Fonctions pures, sans accès à l'écran. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function") { if (!MM.Fraction) require("./fraction.js"); if (!MM.outils) require("./outils.js"); }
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
      if (c.remediation && b.examens != null) c.examens = b.examens;                  // de quel examen raté vient cette remédiation : sansRecul en a besoin
      if (Object.keys(c).length) o[id] = c;
    }
    return o;
  }
  /* Le contenu de la base et une écriture partie d'une copie plus ancienne : on ne garde de l'écriture que ce qui fait avancer (R1).
       statut : le plus avancé ; « fait » : l'union ; meilleur examen et nombre d'examens : le plus grand ; date de validation : la première ; un null n'efface rien.
       remédiation : celle du dernier examen raté ; la même des deux côtés : l'union de ce qui est fait ; plus aucune sur un palier validé.
     entier : l'écriture vient d'une file de la v0.8.2, qui envoyait TOUS les champs de TOUS les paliers ; rien n'y dit ce qui a vraiment changé. */
  const RANG = { verrouille: 0, en_cours: 1, valide: 2, a_consolider: 2 };
  function sansRecul(distant, chg, entier) {
    const o = {};
    for (const id of Object.keys(chg || {})) {
      const d = distant && distant[id], c = chg[id], r = {}; if (!c) continue;
      if (!d) { o[id] = c; continue; }
      const rd = RANG[d.statut] || 0, rc = RANG[c.statut] || 0;
      // « à consolider » et « validé » ont le même rang : l'un ne remplace l'autre que si l'écriture dit vraiment ce changement
      const st = c.statut && (rc > rd || (rc === rd && rc === 2 && !entier)) ? c.statut : d.statut;
      if (st !== d.statut) r.statut = st;
      const f = {}; for (const s of Object.keys(c.fait || {})) if (c.fait[s] && !(d.fait && d.fait[s])) f[s] = c.fait[s]; if (Object.keys(f).length) r.fait = f;
      for (const k of ["meilleurExamen", "examens"]) if (c[k] != null && (d[k] == null || c[k] > d[k])) r[k] = c[k];
      if (c.valideLe && (!d.valideLe || c.valideLe < d.valideLe)) r.valideLe = c.valideLe;
      if (c.parDiagnostic && rd < 2) r.parDiagnostic = true;
      if (c.echecsRevision != null && !entier && c.echecsRevision !== d.echecsRevision) r.echecsRevision = c.echecsRevision;
      const dr = d.remediation, cr = c.remediation;
      if (st === "valide") { if (dr) r.remediation = null; }
      else if (cr) {
        const plus = (c.examens || 0) - (d.examens || 0);
        if (plus < 0) { /* une étape d'une remédiation plus ancienne : depuis, un autre examen a été raté */ }
        else if (!dr || plus > 0) { if (JS(cr) !== JS(dr)) r.remediation = cr; }              // un examen raté de plus sur cet appareil : sa remédiation est la bonne, toute neuve (Q14)
        else if (JS(cr.codes) === JS(dr.codes)) { const u = Object.assign({}, dr.fait, cr.fait); if (JS(u) !== JS(dr.fait || {})) r.remediation = { codes: dr.codes, fait: u }; }
      }
      for (const k of Object.keys(c)) if (!(k in CHAMPS) && c[k] != null && (!entier || d[k] == null) && JS(c[k]) !== JS(d[k])) r[k] = c[k];
      if (Object.keys(r).length) o[id] = r;
    }
    return o;
  }
  const CHAMPS = { statut: 1, fait: 1, meilleurExamen: 1, examens: 1, valideLe: 1, parDiagnostic: 1, echecsRevision: 1, remediation: 1 };

  /* Toute écriture du document commun passe ici, à l'envoi (dans une transaction) comme à la réception (écritures encore en attente) : ce qu'il en reste
     quand on la compare à la base d'aujourd'hui, et non à la copie sur laquelle elle a été faite. null : elle n'apporte plus rien.
       paliers         sansRecul ; le palier actuel se recalcule, il ne se recopie pas
       fiches du mémo  l'union : une fiche apprise ailleurs n'est jamais perdue (R2)
       reprise         la plus récente (« maj ») ; une fin de série (null) a l'heure de son écriture (R6)
       réglages        prénom, date du contrôle, code parent : ce qu'un autre appareil a changé entre-temps reste ; op.avant dit ce que l'appareil voyait en écrivant
     La zone d'essai du parent suit les mêmes règles. op : une écriture de la file ; op.partiel absent : elle vient de la v0.8.2. */
  function accorder(distant, op) {
    const d = distant || {}, x = op.donnees || {}, r = {}, vide = v => v == null || v === "";
    const mettre = (chemin, v) => { let c = r; for (const k of chemin.slice(0, -1)) c = c[k] || (c[k] = {}); c[chemin[chemin.length - 1]] = v; };
    const lire = (o, chemin) => chemin.reduce((v, k) => v == null ? undefined : v[k], o);
    const paliers = z => { const ch = z.concat(["paliers"]), c = lire(x, ch); if (!c) return; const p = sansRecul(lire(d, ch), c, !op.partiel); if (Object.keys(p).length) mettre(ch, p); };
    const fiches = z => { const ch = z.concat(["fiches"]), c = lire(x, ch); if (!Array.isArray(c)) return; const la = lire(d, ch) || [], u = la.concat(c.filter((f, i) => !la.includes(f) && c.indexOf(f) === i)); if (u.length > la.length) mettre(ch, u); };
    const reprise = z => { const ch = z.concat(["reprise"]), c = lire(x, ch); if (c === undefined) return; const la = lire(d, ch), t = (c && c.maj) || x.majLe || 0; if ((la && (la.maj || 0) > t) || JS(la) === JS(c) || (!c && op.ferme && la && ![].concat(op.ferme).includes(signeReprise(la)))) return; mettre(ch, c); };
    paliers([]); fiches([]); reprise(["eleve"]); paliers(["essai"]); fiches(["essai"]); reprise(["essai"]);
    if (x.paliers || lire(x, ["eleve", "palierActuel"])) {
      const p = MM.outils.fusionner(JSON.parse(JSON.stringify(d.paliers || {})), r.paliers || {}), a = palierActuel(p); if (a !== lire(d, ["eleve", "palierActuel"])) mettre(["eleve", "palierActuel"], a);
    }
    const FAITS = { "eleve.reprise": 1, "eleve.palierActuel": 1, "essai.reprise": 1, "essai.paliers": 1, "essai.fiches": 1 };
    for (const k of Object.keys(x)) {
      if (["majLe", "paliers", "fiches"].includes(k)) continue;
      for (const [ch, v] of x[k] && typeof x[k] === "object" && !Array.isArray(x[k]) ? Object.keys(x[k]).map(c => [[k, c], x[k][c]]) : [[[k], x[k]]]) {
        const nom = ch.join("."), la = lire(d, ch); if (FAITS[nom] || v === undefined || JS(la) === JS(v)) continue;
        if (op.avant && nom in op.avant && !vide(la) && JS(la) !== JS(op.avant[nom])) continue;
        mettre(ch, v);
      }
    }
    if (!Object.keys(r).length) return null;
    r.majLe = Math.max(d.majLe || 0, x.majLe || 0); return r;
  }
  /* La série d'un point de reprise : une fin de série n'efface que la sienne, et la page de leçon d'où elle est partie (op.ferme : une signature, ou plusieurs ; U1). */
  const signeReprise = r => r ? [r.palier, r.section, r.exos && r.exos[0] ? r.exos[0].graine : ""].join("|") : null;
  /* Ce que l'appareil voit des réglages qu'il va changer (op.avant). */
  function avantReglages(etat, donnees) {
    const o = {}; let n = 0;
    for (const [z, k] of [["eleve", "nom"], ["controle", "date"], ["parent", "pinHash"]]) if (donnees[z] && donnees[z][k] !== undefined) { const v = etat && etat[z] ? etat[z][k] : null; o[z + "." + k] = v === undefined ? null : v; n++; }
    return n ? o : null;
  }

  MM.progression = { changements, sansRecul, accorder, signeReprise, avantReglages, PALIERS, BASES, LIBRES, estBase, estLibre, STATUTS, PARCOURS, NOMS_PARCOURS, SEUIL, etatInitial, reussi, pourcent, apresExamen, apresRevision, palierActuel, sectionSuivante };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
