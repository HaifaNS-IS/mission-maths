/* Mission Maths — parcours.js
   Le contenu des paliers P0 à P5 (leçon, séries, examen, diagnostic) et les règles de passage du lot 2 :
     leçon → série guidée → semi-guidée → seule → examen (ouvert quand les 3 séries sont validées)
     examen raté → 1 ou 2 erreurs dominantes → mini-leçon ciblée → série de remédiation (4 exercices) → nouvel examen
     diagnostic P0 → paliers validés d'office, seulement à la suite (P1 exige 5/5).
   Fonctions pures : elles reçoivent l'état des paliers et en rendent un nouveau. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function") { if (!MM.progression) require("./progression.js"); if (!MM.gen) require("./gen/algebre.js"); if (!MM.second) require("./gen/second.js"); if (!MM.affine || !MM.gen.def("lire")) require("./gen/affine.js"); if (!MM.gen.def("car")) require("./gen/bases.js"); if (!MM.trigono || !MM.gen.def("cote")) require("./gen/trigono.js"); }
  const P = MM.progression;
  const s = (gen, niveau) => ({ gen, niveau });
  const serie = (...l) => l.map(([g, n]) => s(g, n));

  const CONTENU = {
    P0: { diagnostic: [
      Object.assign(s("rel", 2), { notion: "P1" }), Object.assign(s("rel", 3), { notion: "P1" }), Object.assign(s("relmul", 1), { notion: "P1" }),
      Object.assign(s("relmul", 2), { notion: "P1" }), Object.assign(s("prio", 2), { notion: "P1" }),
      Object.assign(s("dev1", 2), { notion: "P2" }), Object.assign(s("red", 2), { notion: "P2" }), Object.assign(s("devred", 2), { notion: "P2" }),
      Object.assign(s("eqs", 1), { notion: "P3" }), Object.assign(s("eqs", 3), { notion: "P3" }),
      Object.assign(s("eqxx", 1), { notion: "P4" }), Object.assign(s("eq1par", 2), { notion: "P4" }),
      Object.assign(s("deg2d", 1), { notion: "P5" }), Object.assign(s("deg2d", 2), { notion: "P5" })] },
    P1: { lecon: "LECO-N01-A",
      guide: serie(["rel", 1], ["rel", 2], ["relmul", 1], ["prio", 1], ["rel", 3], ["prio", 2]),
      semi: serie(["rel", 2], ["relmul", 2], ["prio", 2], ["rel", 3], ["relmul", 3], ["prio", 3]),
      seul: serie(["rel", 3], ["relmul", 2], ["prio", 2], ["prio", 3], ["relmul", 3], ["rel", 2]),
      examen: serie(["rel", 1], ["rel", 2], ["rel", 3], ["relmul", 1], ["relmul", 2], ["relmul", 3], ["prio", 1], ["prio", 2], ["prio", 3], ["rel", 3]) },
    P2: { lecon: "LECO-N02-A",
      guide: serie(["red", 1], ["dev1", 1], ["dev1", 2], ["devred", 1]),
      semi: serie(["red", 2], ["dev1", 2], ["devred", 2], ["devred", 2]),
      seul: serie(["red", 2], ["dev1", 3], ["devred", 2], ["devred", 3]),
      examen: serie(["red", 1], ["red", 2], ["dev1", 1], ["dev1", 2], ["dev1", 3], ["devred", 1], ["devred", 2], ["devred", 2], ["devred", 3], ["red", 2]) },
    P3: { lecon: "LECO-N03-A",
      guide: serie(["eqs", 1], ["eqs", 2], ["eqs", 3], ["eqs", 3]),
      semi: serie(["eqs", 1], ["eqs", 2], ["eqs", 3], ["eqs", 3]),
      seul: serie(["eqs", 2], ["eqs", 3], ["eqs", 3], ["eqs", 3]),
      examen: serie(["eqs", 1], ["eqs", 1], ["eqs", 1], ["eqs", 2], ["eqs", 2], ["eqs", 2], ["eqs", 3], ["eqs", 3], ["eqs", 3], ["eqs", 3]) },
    P4: { lecon: "LECO-N04-A",
      guide: serie(["eqxx", 1], ["eq1par", 1], ["eq1par", 2]),
      semi: serie(["eqxx", 2], ["eq1par", 2], ["eq1par", 3]),
      seul: serie(["eqxx", 1], ["eq1par", 2], ["eq1par", 3]),
      examen: serie(["eqxx", 1], ["eqxx", 2], ["eq1par", 1], ["eq1par", 2], ["eq1par", 2], ["eq1par", 2], ["eq1par", 3], ["eq1par", 3], ["eq1par", 3], ["eqxx", 1]) },
    /* Lot 3 : séries d'environ 5 minutes ; examen de 5 équations (D55), au format de l'ex. 2 du contrôle, avec un a ≠ 1 et un Δ ≤ 0 possible. */
    P5: { lecon: "LECO-N05-A",
      guide: serie(["abc", 1], ["delta", 1], ["deg2", 1]),
      semi: serie(["deg2", 1], ["deg2", 2], ["deg2", 3]),
      seul: serie(["deg2", 1], ["deg2", 3], ["deg2", 2]),
      examen: serie(["deg2", 1], ["deg2", 1], ["deg2", 2], ["deg2", 3], ["deg2", 1]) },
    /* Lot 4a : P6 et P7 complets ; examen P6 = 5 points à placer, 5 à lire (CDC) ; examen P7 = le tableau de l'ex. 3a
       (2 lignes y = mx + b, une constante, une forme inversée, la ligne vide). */
    P6: { lecon: "LECO-N06-A",
      guide: serie(["lire", 1], ["placer", 1], ["lire", 2], ["placer", 2], ["lire", 3], ["placer", 3]),
      semi: serie(["lire", 2], ["placer", 2], ["lire", 3], ["placer", 3]),
      seul: serie(["lire", 2], ["placer", 2], ["lire", 3], ["placer", 3], ["lire", 2], ["placer", 2]),
      examen: serie(["placer", 1], ["placer", 2], ["placer", 2], ["placer", 3], ["placer", 3], ["lire", 1], ["lire", 2], ["lire", 2], ["lire", 3], ["lire", 3]) },
    P7: { lecon: "LECO-N07-A",
      guide: serie(["ligne", 1], ["ligne", 2], ["ligne", 3], ["tracer", 1], ["eqmb", 1]),
      semi: serie(["ligne", 1], ["ligne", 4], ["tracer", 2], ["eqmb", 1]),
      seul: serie(["ligne", 2], ["ligne", 3], ["ligne", 4], ["eqmb", 1]),
      examen: serie(["ligne", 1], ["ligne", 1], ["ligne", 3], ["ligne", 2], ["eqmb", 1]) },
    /* Lot 4a (D83) : la leçon seule ; séries et examens au lot 4b (reprise de G1 à G5). */
    P8: { lecon: "LECO-N08-A" },
    P10: { lecon: "LECO-N10-A" },
    P11: { lecon: "LECO-N11-A" },
    /* Lot 5a (D112) : trois leçons courtes, chacune suivie de sa série guidée ; puis tout se mélange. Examen : 3 rapports, 5 côtés, 2 angles. */
    P13: { lecon: "LECO-N13-A", lecon2: "LECO-N13-B", lecon3: "LECO-N13-C",
      ordre: ["lecon", "guide", "lecon2", "guide2", "lecon3", "guide3", "semi", "seul", "examen"],
      guide: serie(["rapport", 1], ["rapport", 1], ["rapport", 3], ["rapport", 2], ["rapport", 3]),
      guide2: serie(["cote", 1], ["cote", 2], ["cote", 2], ["cote", 3], ["cote", 4]),
      guide3: serie(["angle", 1], ["angle", 2], ["angle", 2], ["angle", 3]),
      semi: serie(["rapport", 4], ["cote", 1], ["cote", 2], ["angle", 2], ["cote", 3]),
      seul: serie(["rapport", 4], ["cote", 2], ["cote", 3], ["angle", 3], ["cote", 4]),
      examen: serie(["rapport", 1], ["cote", 1], ["rapport", 3], ["cote", 2], ["angle", 1], ["rapport", 4], ["cote", 3], ["angle", 2], ["cote", 2], ["cote", 4]) },
    /* Lot 5b : Pythagore avec un triangle dessiné. Examen (note du lot 5, section 3) : 2 « quelle est l'hypoténuse ? », 4 hypoténuses, 4 côtés de l'angle droit. */
    P12: { lecon: "LECO-N12-A",
      guide: serie(["hypo", 1], ["ptri", 1], ["ptri", 2], ["ptri", 3], ["ptri", 4]),
      semi: serie(["hypo", 1], ["ptri", 2], ["ptri", 1], ["ptri", 4], ["ptri", 3]),
      seul: serie(["ptri", 1], ["ptri", 4], ["ptri", 2], ["ptri", 3], ["ptri", 4]),
      examen: serie(["hypo", 1], ["ptri", 1], ["ptri", 2], ["ptri", 3], ["ptri", 4], ["hypo", 1], ["ptri", 2], ["ptri", 1], ["ptri", 4], ["ptri", 3]) },
    /* Lot B (D102) : B2 carrés et racines, hors chaîne. Examen : 10 questions, 1 point chacune (note du lot B, section B). */
    B2: { lecon: "LECO-B02-A",
      guide: serie(["car", 1], ["car", 2], ["car", 2], ["car", 3], ["rac", 1], ["rac", 3]),
      semi: serie(["car", 2], ["car", 2], ["car", 3], ["rac", 1], ["rac", 2], ["rac", 4]),
      seul: serie(["car", 2], ["car", 3], ["car", 3], ["rac", 2], ["rac", 4], ["rac", 1]),
      examen: serie(["car", 1], ["car", 2], ["car", 3], ["rac", 1], ["car", 2], ["rac", 2], ["car", 3], ["rac", 4], ["car", 1], ["rac", 1]) },
    /* B1 fractions (D107 à D110) : simplifier, le signe, la pente, fraction → décimal, x = 1/4. Examen : 10 questions, 1 point chacune. */
    B1: { lecon: "LECO-B01-A",
      guide: serie(["frac", 1], ["frac", 1], ["frac", 2], ["frac", 3], ["fdec", 1], ["fdec", 3]),
      semi: serie(["frac", 1], ["frac", 2], ["frac", 3], ["fdec", 1], ["fdec", 2], ["fdec", 3]),
      seul: serie(["frac", 2], ["frac", 2], ["frac", 3], ["fdec", 2], ["fdec", 3], ["frac", 1]),
      examen: serie(["frac", 1], ["frac", 2], ["fdec", 1], ["frac", 3], ["frac", 1], ["fdec", 2], ["frac", 2], ["fdec", 3], ["frac", 3], ["fdec", 1]) }
  };
  /* Lot express (contrôle du 29/11, D69) : une révision G1 à G6 hors paliers, ouverte d'office, sans leçon ni examen.
     Chaque fiche : la méthode (formule + exercice de la prof corrigé), une série avec aide, une série sans aide (corrigé à la fin). */
  const REVISION = [
    { id: "G1", nom: "Distance entre deux points", fiche: 3, guide: serie(["dist", 1], ["dist", 2], ["dist", 2]), seul: serie(["dist", 1], ["dist", 2], ["dist", 2]) },
    { id: "G2", nom: "Milieu d'un segment", fiche: 9, guide: serie(["mil", 1], ["mil", 2], ["mil", 2]), seul: serie(["mil", 1], ["mil", 2], ["mil", 2]) },
    { id: "G3", nom: "Pente et équation d'une droite", fiche: 4, guide: serie(["pente", 1], ["pente", 2], ["pente", 2]), seul: serie(["pente", 1], ["pente", 2], ["pente", 2]) },
    { id: "G4", nom: "Intersections avec les axes", fiche: 8, guide: serie(["axes", 1], ["axes", 1], ["axes", 2]), seul: serie(["axes", 1], ["axes", 2], ["axes", 2]) },
    { id: "G5", nom: "Exercice combiné", fiche: 6, guide: serie(["comb", 1], ["comb", 2]), seul: serie(["comb", 1], ["comb", 2]) },
    { id: "G6", nom: "Pythagore", fiche: 11, guide: serie(["pyth", 1], ["pyth", 2], ["pyth", 3]), seul: serie(["pyth", 1], ["pyth", 2], ["pyth", 3]) },
    /* Ajout demandé par Kevin le 25/11 : la fiche trigo dans l'app (js/trigo.js), à lire et à faire sur papier, corrigé à déplier. */
    { id: "G7", nom: "Trigonométrie : sin, cos, tan", trigo: true }
  ];
  for (const g of REVISION) if (!g.trigo) CONTENU[g.id] = { guide: g.guide, seul: g.seul };
  const LIVRES = ["P0", "P1", "P2", "P3", "P4", "P5", "P6", "P7", "P12", "P13"];
  const LECONS_SEULES = ["P8", "P10", "P11"];
  /* Lot B : les bases livrées, toujours ouvertes (D102). */
  const BASES_LIVREES = ["B2", "B1"];
  const estBase = id => P.estBase(id), estLibre = id => P.estLibre(id);
  /* D104 (Kevin, 03/12) : sous une explication DELTA-SQ en P5, un lien « Revoir B2 ». Ailleurs, rien. */
  const lienBases = (palier, code) => palier === "P5" && code === "DELTA-SQ" && BASES_LIVREES.includes("B2") ? "B2" : null;
  /* D85 (Kevin, 25/11) : une leçon s'ouvre toujours, même palier fermé (lire ne valide rien). */
  const leconOuverte = id => !!(CONTENU[id] && CONTENU[id].lecon);
  /* D81-D82-D85 : séries de P1 à P7 ouvertes d'office jusqu'au contrôle du 29/11 inclus ; ensuite, la progression normale. */
  const OUVERT_JUSQUA = { P1: "2026-11-29", P2: "2026-11-29", P3: "2026-11-29", P4: "2026-11-29", P5: "2026-11-29", P6: "2026-11-29", P7: "2026-11-29" };
  const ouvertDoffice = (id, jour) => estLibre(id) || (!!OUVERT_JUSQUA[id] && String(jour) <= OUVERT_JUSQUA[id]);
  const SECTIONS = ["lecon", "guide", "semi", "seul", "examen"];
  /* L'ordre d'un palier : le même partout, sauf P13 (trois leçons, D112). */
  const ordre = id => (CONTENU[id] && CONTENU[id].ordre) || SECTIONS;
  const estLecon = s => /^lecon\d?$/.test(s || "");
  const lecons = id => ordre(id).filter(estLecon).map(s => CONTENU[id] && CONTENU[id][s]).filter(Boolean);
  const sectionDeLecon = (id, pack) => ordre(id).find(s => estLecon(s) && CONTENU[id] && CONTENU[id][s] === pack) || "lecon";
  /* Le nom d'une section, comme sur l'accueil : la révision G1 à G6 dit « Avec aide » et « Sans aide ». */
  const nomSection = (id, s) => /^G\d$/.test(id) ? { methode: "La méthode", guide: "Avec aide", seul: "Sans aide" }[s] || NOMS[s] : NOMS[s];
  const NOMS = { diagnostic: "Test diagnostic", lecon: "Leçon", lecon2: "Leçon 2", lecon3: "Leçon 3", guide: "Série guidée", guide2: "Série guidée 2", guide3: "Série guidée 3", semi: "Série semi-guidée", seul: "Série seul", examen: "Examen de palier",
    remedLecon: "Mini-leçon ciblée", remed: "Série de remédiation" };
  const PARADES = {
    "SIG-PAR": "Avant d'écrire, dis-toi : le moins se colle à chaque terme.",
    "DIST-PART": "Trace une flèche du nombre vers chaque terme de la parenthèse.",
    "RED-MIX": "Souligne les x d'une couleur, les nombres d'une autre.",
    "TRANS-SIG": "Pour faire partir un terme, fais l'opération inverse des deux côtés.",
    "DIV-INV": "Dernière ligne : on divise par le nombre collé au x.",
    "SIG-REL": "Entoure chaque signe avant de calculer.",
    "PRIO": "Repère les × et les ÷ : ils passent en premier.",
    "ABC-SIG": "Avant de remplir, entoure chaque nombre avec le signe juste devant.",
    "A-UN": "Devant un x² seul, écris le 1 caché au crayon.",
    "DELTA-SQ": "b négatif : des parenthèses avant le carré, et −b change de signe.",
    "SOL-NB": "Avant la suite, dis à voix haute le signe de Δ.",
    "RAC-SQ": "Racine : cherche le nombre qui, fois lui-même, redonne Δ.",
    "AXE-INV": "Dis-toi : axe des ordonnées, x = 0 ; axe des abscisses, y = 0.",
    "PENTE-ORD": "Choisis un point : il passe en premier, en haut et en bas.",
    "XY-INV": "Pose le doigt sur l'axe horizontal d'abord : c'est x.",
    "M-MX": "Entoure le nombre collé au x, puis écris-le sans le x.",
    "B-SIG": "Entoure le nombre seul avec le signe juste devant.",
    "ORD-INV": "Avant de lire m, réécris l'équation : le terme en x d'abord.",
    "M-ZERO": "Pas de x dans l'équation : la droite est plate.",
    "RAC-OUB": "La formule commence par √ : finis toujours par la racine.",
    "RAC-SOM": "Sous la racine d'abord : un seul nombre, puis sa racine.",
    "OPP-ADJ": "Avant de choisir, écris O, A et H sur les trois côtés.",
    "TRIG-OP": "Écris le rapport en entier : côté cherché en haut, ou en bas ?",
    "RADIANS": "Avant de commencer, tape sin 30 : il faut lire 0,5.",
    "AIRE-2": "Écris « ÷ 2 » dès que tu poses base × hauteur.",
    "HYPO": "Pose le doigt sur l'angle droit : l'hypoténuse est en face.",
    "CALC": "Pose chaque calcul au brouillon, un à la fois."
  };

  /* La parade d'un code dans un palier où la formule ne commence pas par √. */
  const FIN_PYTH = "Pythagore donne un carré : finis toujours par la racine.";
  const PARADES_PALIER = { P12: { "RAC-OUB": FIN_PYTH }, P13: { "RAC-OUB": FIN_PYTH }, P5: { "PRIO": "Mets tout le haut entre parenthèses avant de diviser." },
    B2: { "RAC-SQ": "Cherche le nombre qui, fois lui-même, redonne le nombre sous √.", "RAC-OUB": "Un √ dans l'énoncé : finis toujours par la racine.", "DELTA-SQ": "Un négatif au carré : des parenthèses, et le résultat est positif." } };
  const parade = (id, code) => (PARADES_PALIER[id] && PARADES_PALIER[id][code]) || PARADES[code] || (MM.diag.CATALOGUE[code] || {}).reflexe;

  /* ---------- état d'un palier (champs ajoutés au lot 2) ---------- */
  function completerPalier(p, id) {
    const o = Object.assign({ statut: id && estLibre(id) ? "en_cours" : "verrouille", meilleurExamen: null, valideLe: null, echecsRevision: 0, fait: {}, examens: 0, remediation: null, parDiagnostic: false }, p);
    if (!o.fait || typeof o.fait !== "object") o.fait = {};
    if (id && estLibre(id) && o.statut === "verrouille") o.statut = "en_cours";       // D102, D113 : une base ou un palier libre n'est jamais fermé
    return o;
  }
  const series = id => ordre(id).filter(s => /^(guide|semi|seul)/.test(s));
  const examenOuvert = (p, id) => series(id).every(s => !!(p.fait && p.fait[s])) && (!p.remediation || !!(p.remediation.fait && p.remediation.fait.remed));
  /* Les sections d'un palier, dans l'ordre, avec ce qui est fait et ce qui est ouvert. */
  function sections(id, p) {
    p = completerPalier(p, id);
    if (id === "P0") return [{ id: "diagnostic", fait: p.statut === "valide", ouvert: p.statut !== "valide" }];
    const out = ordre(id).filter(x => x !== "examen").map(x => ({ id: x, fait: !!p.fait[x], ouvert: true }));
    if (p.remediation) for (const x of ["remedLecon", "remed"]) out.push({ id: x, fait: !!(p.remediation.fait && p.remediation.fait[x]), ouvert: true, codes: p.remediation.codes });
    out.push({ id: "examen", fait: p.statut === "valide", ouvert: examenOuvert(p, id) });
    return out;
  }
  /* « Section suivante » dans un palier : le premier contenu pas fait et ouvert. null si le palier est validé. */
  function sectionSuivante(id, p) {
    p = completerPalier(p, id);
    if (p.statut === "valide" || p.statut === "verrouille") return null;
    const l = sections(id, p);
    const r = l.find(x => !x.fait && x.ouvert && x.id !== "examen");
    if (r) return r.id;
    return examenOuvert(p, id) ? "examen" : null;
  }

  /* Au bilan (Q24) : la suite du palier qu'il vient de travailler ; s'il est fini, la fiche de révision suivante (G), ou le palier en cours. → { palier, section } ou null. */
  function suiteApres(id, paliers, courant) {
    const resteG = g => ["guide", "seul"].find(s => !(paliers[g] && paliers[g].fait && paliers[g].fait[s]));
    if (/^G\d$/.test(id)) {
      const l = REVISION.filter(g => !g.trigo).map(g => g.id), g = resteG(id) ? id : l.slice(l.indexOf(id) + 1).find(resteG);
      if (g) return { palier: g, section: resteG(g) };
    } else { const s = CONTENU[id] && paliers[id] ? sectionSuivante(id, paliers[id]) : null; if (s) return { palier: id, section: s }; }
    const s = courant ? sectionSuivante(courant, paliers[courant]) : null;
    return s ? { palier: courant, section: s } : null;
  }

  /* ---------- examen ---------- */
  /* Les 1 ou 2 erreurs qui reviennent le plus (codes du catalogue). */
  function codesDominants(lignes) {
    const n = {};
    for (const l of lignes) if (l && l.juste === false && l.code) n[l.code] = (n[l.code] || 0) + 1;
    const ordre = (MM.diag && MM.diag.PRIORITE) || [];
    const tri = Object.keys(n).sort((a, b) => n[b] - n[a] || ordre.indexOf(a) - ordre.indexOf(b) || (a < b ? -1 : 1));
    return tri.slice(0, tri.length >= 2 && n[tri[1]] >= 2 ? 2 : 1);
  }
  /* Résultat d'un examen de palier : validation (80 %) ou remédiation. */
  function apresExamenPalier(paliers, id, points, total, lignes, maintenant) {
    let o = P.apresExamen(paliers, id, points, total, maintenant);
    o[id] = completerPalier(o[id], id);
    o[id].examens = (o[id].examens || 0) + 1;
    if (o[id].statut === "valide") o[id].remediation = null;
    else o[id].remediation = { codes: codesDominants(lignes), fait: {} };
    return o;
  }

  /* ---------- diagnostic P0 ---------- */
  /* resultats : [{ notion: "P1", juste: true }, …]. Un palier n'est validé que si tous ses précédents le sont. */
  function apresDiagnostic(paliers, resultats, maintenant) {
    const o = JSON.parse(JSON.stringify(paliers));
    o.P0 = completerPalier(o.P0); o.P0.statut = "valide"; o.P0.valideLe = o.P0.valideLe || maintenant;
    const bilan = {};
    for (const r of resultats) { const b = bilan[r.notion] || (bilan[r.notion] = { justes: 0, total: 0 }); b.total++; if (r.juste) b.justes++; }
    let suite = true;
    for (const id of ["P1", "P2", "P3", "P4", "P5"]) {
      o[id] = completerPalier(o[id]);
      if (o[id].statut === "valide") continue;
      const b = bilan[id], acquis = suite && b && b.total > 0 && b.justes === b.total;
      if (acquis) Object.assign(o[id], { statut: "valide", valideLe: maintenant, parDiagnostic: true });
      else { if (o[id].statut === "verrouille") o[id].statut = "en_cours"; suite = false; break; }
    }
    if (suite) { const p6 = o.P6 = completerPalier(o.P6); if (p6.statut === "verrouille") p6.statut = "en_cours"; }
    return { paliers: o, bilan };
  }

  /* ---------- remédiation : les exercices du palier où ce piège peut se produire ---------- */
  /* Le piège se produit sur au moins la moitié des 8 premiers tirages (lot 3 : au niveau 3 de P5, √Δ n'existe pas toujours). */
  function peutProduire(spec, code) {
    if (!code) return true;
    let n = 0;
    for (let g = 1; g <= 8; g++) { try { const e = MM.gen.creer(spec.gen, spec.niveau, g); if (e.erreurs[code] && e.erreurs[code].length) n++; } catch (x) { /* graine sans tirage */ } }
    return n >= 4;
  }
  /* Un exercice où il y a vraiment un calcul à faire : une « erreur de calcul » ne se travaille pas sur « quel côté est l'hypoténuse ? » (Q32). */
  function faitCalculer(spec) {
    try { const e = MM.gen.creer(spec.gen, spec.niveau, 1); return e.type !== "affine" && e.etapes.some(x => !["choix", "coefs"].includes(x.type)); } catch (x) { return false; }
  }
  const avecMoins = spec => { let n = 0; for (let g = 1; g <= 8; g++) { try { if (/−/.test(MM.gen.creer(spec.gen, spec.niveau, g).enonce)) n++; } catch (x) { /* graine sans tirage */ } } return n >= 4; };
  function specsRemediation(id, codes) {
    const c = CONTENU[id], vus = new Set(), base = [];
    for (const sp of c.examen.concat(c.guide)) { const k = sp.gen + sp.niveau; if (!vus.has(k)) { vus.add(k); base.push(sp); } }
    let ok = base.filter(sp => (codes || []).some(code => code && code !== "CALC" && peutProduire(sp, code)));
    if ((codes || []).includes("SIG-REL") && ok.some(avecMoins)) ok = ok.filter(avecMoins);          // un signe à surveiller : au moins un moins dans l'énoncé
    if (!ok.length) { const l = c.guide.filter(faitCalculer), l2 = new Set(l.map(sp => sp.gen + sp.niveau)).size > 1 ? l : base.filter(faitCalculer); ok = l2.length ? l2 : c.guide.slice(); }
    const out = [];
    for (let i = 0; out.length < 4; i++) out.push(s(ok[i % ok.length].gen, ok[i % ok.length].niveau));
    return out;
  }
  /* La mini-leçon ciblée, au format d'un pack de leçon (tout le reste est calculé par lecon.preparer). */
  function packRemediation(id, code) {
    const cat = MM.diag.CATALOGUE[code] || null;
    const specs = specsRemediation(id, [code]);
    const avecPiege = !!(cat && code !== "CALC");
    let reflexe = cat ? cat.reflexe : "Une étape à la fois, en vérifiant chaque ligne.";      // puis celui du piège trouvé : l'idée, le piège et la fiche disent la même chose (Q16, Q32)
    const pack = ex => ({ pack_id: "LECO-R00-A", palier: id, lecon: {
      id: "remed-" + (code || "aucun"), titre: cat ? "Mini-leçon : " + MM.outils.minuscule(cat.nom) : "Mini-leçon : reprendre pas à pas",
      duree_min: 3, idee: reflexe,
      exemple: ex, piege: avecPiege ? { code, parade: parade(id, code) } : null, a_toi: [],
      fiche: { id: "F-" + (code || "PAS"), texte: reflexe } } });
    let exemple = null;
    for (const sp of specs) {
      for (let g = 1; g <= 40 && !exemple; g++) {
        const ex = { gen: sp.gen, niveau: sp.niveau, graine: g };
        try { const l = MM.lecon.preparer(pack(ex)); if (!avecPiege && specs.length > 1 && l.exemple.lignes.length < 2 && sp !== specs[specs.length - 1]) break; exemple = ex; if (l.piege) reflexe = l.piege.explication.reflexe || reflexe; } catch (x) { /* piège absent sur cette graine */ }
      }
      if (exemple) break;
    }
    if (exemple) return pack(exemple);
    const sans = pack({ gen: specs[0].gen, niveau: specs[0].niveau, graine: 1 });       // code impossible ici : mini-leçon sans piège
    sans.lecon.piege = null;
    return sans;
  }

  MM.parcours = { suiteApres, nomSection, CONTENU, REVISION, LIVRES, LECONS_SEULES, BASES_LIVREES, estBase, estLibre, ordre, series, estLecon, lecons, sectionDeLecon, lienBases, OUVERT_JUSQUA, leconOuverte, ouvertDoffice, SECTIONS, NOMS, PARADES, completerPalier, sections, sectionSuivante, examenOuvert, codesDominants,
    apresExamenPalier, apresDiagnostic, specsRemediation, packRemediation };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
