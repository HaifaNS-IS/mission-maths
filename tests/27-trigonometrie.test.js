/* Lot 5a — P13 Trigonométrie (note d'architecture du lot 5, validée par Kevin le 21/12/2026 : D111 à D116).
   Oracle : la fiche de révision de la prof (exercices 7, 8, 9 et leur corrigé, photos du 26/11) et la fiche G7,
   écrits ici comme valeurs de référence, jamais produits par le moteur. */
const fs = require("fs"), path = require("path");
const { MM, test, egal, vrai } = require("./_harnais.js");
const TG = MM.trigono, Gn = MM.gen, D = MM.diag, L = MM.lecon, PA = MM.parcours, P = MM.progression;
const seul = (x, l) => TG.jouer(x, "complet", l), guide = (x, l) => TG.jouer(x, "guide", l);
const st = Q => Q.journal.map(j => j.statut + (j.code ? ":" + j.code : "")).join(" | ") + (Q.illisibles.length ? " [" + Q.illisibles.join(" / ") + "]" : "");
const sortes = Q => Q.acceptees.map(a => a.diag ? a.diag.detail.sorte : "").join("|");
const ex7 = () => TG.construire({ sorte: "valeurs", noms: ["B", "C", "A"], opp: 6, adj: 8, pyth: true });
const ex8 = () => TG.construire({ sorte: "cote", noms: ["D", "E", "F"], angle: 35, connu: "hyp", v: 15, cherche: "opp", suite: "cote" });
const ex9 = () => TG.construire({ sorte: "cote", noms: ["M", "L", "K"], angle: 35, connu: "opp", v: 7, cherche: "adj", suite: "aire" });
const cote = (connu, v, cherche, angle) => TG.construire({ sorte: "cote", noms: ["A", "B", "C"], angle, connu, v, cherche });
const angle = (cotes, autre) => TG.construire({ sorte: "angle", noms: ["A", "B", "C"], cotes, autre });
const saisies = (x, mode) => { const ids = new Set(TG.etapes(x, mode).map(e => e.id)); return x.corrige.filter(l => l.saisie != null && ids.has(l.id)).map(l => l.saisie); };

test("fiche de la prof, exercice 7 : AB = 10 ; sin B = 0,6 ; cos B = 0,8 ; tan B = 0,75", () => {
  const x = ex7();
  egal(st(seul(x, ["√(6² + 8²)", "10", "0,6", "0,8", "0,75"])), "juste | juste | juste | juste | juste");
  egal(st(seul(x, ["√100", "10", "6/10", "8/10", "6/8"])), "juste | juste | juste | juste | juste", "fractions, comme sur la copie");
  egal(st(seul(x, ["√(36+64)", "10", "3/5", "4/5", "3/4"])), "juste | juste | juste | juste | juste", "fractions simplifiées");
  vrai(/AC = 6/.test(x.enonce) && /BC = 8/.test(x.enonce), x.enonce); vrai(/rectangle en C/.test(x.consigne), x.consigne);
});
test("fiche de la prof, exercice 8 : EF ≈ 8,60 ; DE ≈ 12,29 (avec cos ou avec Pythagore)", () => {
  const x = ex8();
  egal(st(seul(x, ["15 × sin 35°", "8,60", "15 × cos 35°", "12,29"])), "juste | juste | juste | juste");
  egal(st(seul(x, ["15 × sin 35°", "8,6", "√(15² − 8,60²)", "12,29"])), "juste | juste | juste | juste", "Pythagore avec sa valeur arrondie");
  egal(st(seul(x, ["15 × cos 55°", "8,60", "8,6 ÷ tan 35°", "12,28"])), "juste | juste | juste | juste", "l'autre angle ; sa valeur arrondie : 12,28");
  vrai(/DF = 15/.test(x.enonce) && /∠D = 35°/.test(x.enonce), x.enonce); egal(x.reponseTexte, "EF ≈ 8,60 ; DE ≈ 12,29");
});
test("fiche de la prof, exercice 9 : LM ≈ 10,00 ; aire 35 (34,99 avec la valeur non arrondie)", () => {
  const x = ex9();
  egal(st(seul(x, ["7 ÷ tan 35°", "10,00", "7 × 10 ÷ 2", "35"])), "juste | juste | juste | juste");
  egal(st(seul(x, ["7/tan(35)", "10", "(7×7/tan35)/2", "34,99"])), "juste | juste | juste | juste");
  egal(st(seul(x, ["7/tan35", "10", "7*10/2", "34,99"])), "juste | juste | juste | juste", "les deux aires sont acceptées");
});
test("les 6 premiers exercices de la fiche G7 rejoués", () => {
  const cas = [[angle({ adj: 6, hyp: 10 }), "cos⁻¹(6/10)", "53,13"], [cote("hyp", 12, "opp", 35), "12×sin35", "6,88"], [cote("adj", 8, "opp", 40), "8 × tan 40", "6,71"],
    [cote("adj", 5, "hyp", 52), "5÷cos52", "8,12"], [angle({ opp: 7, adj: 9 }), "tan⁻¹(7/9)", "37,87"], [cote("opp", 4, "hyp", 28), "4/sin28", "8,52"]];
  for (const [x, c, r] of cas) egal(st(seul(x, [c, r])), "juste | juste", c);
});

test("saisie : au moins 30 écritures acceptées pour le même calcul", () => {
  const ok = (x, l) => l.forEach(t => egal(TG.jouer(x, "complet", [t]).journal.map(j => j.statut).join(), "juste", t));
  ok(cote("hyp", 15, "opp", 35), ["15 × sin 35°", "15×sin35", "15sin35", "15 sin 35°", "15*sin(35)", "15·sin(35°)", "sin 35° × 15", "sin(35)×15", "(15)(sin 35)", "15.0×sin35", "BC = 15 × sin 35°", "bc=15sin35", "15 × SIN 35",
    "15 × cos 55°", "15×sin(35)°"]);
  ok(cote("opp", 7, "adj", 35), ["7/tan35", "7 ÷ tan 35°", "7:tan(35)", "7÷(tan 35)", "(7)/(tan(35°))", "7 × tan 55°", "AB=7/tan35"]);
  ok(angle({ opp: 7, adj: 9 }), ["tan⁻¹(7÷9)", "tan⁻¹(7/9)", "tan-1(7/9)", "tan−1(7/9)", "tan^-1(7/9)", "arctan(7/9)", "atan(7:9)", "∠A = tan⁻¹(7/9)", "tan⁻¹ (7 / 9)"]);
  ok(angle({ opp: 6, hyp: 10 }), ["sin⁻¹(0,6)", "sin⁻¹ 0,6", "sin⁻¹(6/10)", "sin⁻¹(3/5)", "arcsin 0.6"]);
});
test("saisie : le résultat, 8,6 et 8,60, avec ≈, avec °, avec cm", () => {
  const r = t => TG.jouer(cote("hyp", 15, "opp", 35), "complet", ["15sin35", t]);
  for (const t of ["8,60", "8,6", "8.60", "≈ 8,60", "BC ≈ 8,60", "BC = 8,60", "8,60 cm"]) egal(st(r(t)), "juste | juste", t);
  for (const t of ["37,87", "37,87°", "∠A ≈ 37,87°"]) egal(st(TG.jouer(angle({ opp: 7, adj: 9 }), "complet", ["tan⁻¹(7/9)", t])), "juste | juste", t);
});
test("saisie : 15 lignes fausses ou illisibles jamais acceptées", () => {
  const x = cote("hyp", 15, "opp", 35);
  for (const t of ["15 × cos 35°", "15 ÷ sin 35°", "15 × tan 35°", "sin 35° ÷ 15", "15 + sin 35°", "15 × sin 53°", "51 × sin 35°", "15 × 35", "15 × sin⁻¹ 35", "15 × sin", "15 ×", "sin", "BC", "(15 × sin 35", "15 × sin 35° = 8,60", "8,60", "", "15 × six 35"]) {
    const q = seul(x, [t]); vrai(!q.journal.some(j => j.statut === "juste"), "accepté à tort : " + t);
  }
  for (const t of ["8,604", "8,5", "8,61", "−8,60", "86"]) vrai(!seul(x, ["15sin35", t]).journal.slice(1).some(j => j.statut === "juste"), "résultat accepté à tort : " + t);
});
test("le résultat seul, sans le calcul : demandé, jamais compté comme une erreur, sans dire s'il est juste", () => {
  const a = seul(cote("hyp", 15, "opp", 35), ["8,60"]), b = seul(cote("hyp", 15, "opp", 35), ["99"]);
  egal(a.journal.length, 0); egal(a.illisibles.join(), b.illisibles.join()); vrai(/calcul/.test(a.illisibles[0]), a.illisibles[0]);
  const c = seul(cote("hyp", 15, "opp", 35), ["15sin35", "8,604"]), d = seul(cote("hyp", 15, "opp", 35), ["15sin35", "9,604"]);
  egal(c.journal.length, 1); egal(c.illisibles.join(), d.illisibles.join()); vrai(/centième/.test(c.illisibles[0]), c.illisibles[0]);
});

test("codes : OPP-ADJ, TRIG-OP, RADIANS sur les exemples de la note", () => {
  const a = cote("hyp", 15, "opp", 35), b = cote("opp", 7, "adj", 35);
  egal(st(seul(a, ["15 × cos 35°"])), "faux:OPP-ADJ"); egal(st(seul(b, ["7 × tan 35°"])), "faux:TRIG-OP"); egal(st(seul(a, ["15 ÷ sin 35°"])), "faux:TRIG-OP");
  egal(st(seul(a, ["15 × sin 35", "−6,42"])), "juste | faux:RADIANS");
  egal(st(seul(a, ["15 × sin 35", "7,84"])), "juste | faux:RADIANS", "calculatrice en grades");
  egal(st(seul(angle({ opp: 6, hyp: 10 }), ["cos⁻¹(6/10)"])), "faux:OPP-ADJ");
  egal(st(seul(angle({ opp: 7, adj: 9 }), ["tan⁻¹(9/7)"])), "faux:OPP-ADJ");
  egal(st(seul(angle({ opp: 6, hyp: 10 }), ["sin⁻¹(6/10)", "0,64"])), "juste | faux:RADIANS");
  egal(st(seul(ex7(), ["√100", "10", "0,8", "0,6", "8/6"])), "juste | juste | faux:OPP-ADJ | faux:OPP-ADJ | faux:OPP-ADJ");
  egal(st(seul(ex9(), ["7/tan35", "10", "7 × 10"])), "juste | juste | faux:AIRE-2");
  egal(st(seul(ex7(), ["√(8² − 6²)"])), "faux:HYPO"); egal(st(seul(ex7(), ["6 + 8"])), "faux:RAC-SOM"); egal(st(seul(ex7(), ["6² + 8²"])), "faux:RAC-OUB");
});
test("sans code, localisés : fonction, arrondi trop tôt, arrondi faux, ⁻¹ oublié, parenthèses, rapport retourné", () => {
  const a = cote("hyp", 15, "opp", 35), n = (x, l, s) => { const q = seul(x, l); egal(q.journal[q.journal.length - 1].code, null, l.join()); egal(sortes(q).split("|").pop(), s, l.join()); };
  n(a, ["15 × tan 35°"], "fonction"); n(a, ["sin 35° ÷ 15"], "envers"); n(a, ["15 × 35"], "sansTrig"); n(a, ["15 × sin 53°"], "recopie"); n(a, ["15 × sin⁻¹ 35"], "moinsUn");
  n(a, ["15sin35", "8,55"], "tot"); n(a, ["15sin35", "8,61"], "arrondi"); n(a, ["15sin35", "8,5"], "arrondi"); n(a, ["15sin35", "12"], "calculette");
  n(angle({ opp: 7, adj: 9 }), ["tan(7/9)"], "sansMoinsUn"); n(angle({ opp: 7, adj: 9 }), ["7/9"], "rapportSeul"); n(angle({ opp: 7, adj: 9 }), ["tan⁻¹ 7 ÷ 9"], "parentheses");
  n(angle({ opp: 6, hyp: 10 }), ["sin⁻¹(10/6)"], "retourne"); n(ex7(), ["√100", "10", "10/6"], "retourneV"); n(ex7(), ["√100", "10", "6/8"], "bas");
  n(ex9(), ["7/tan35", "10", "7 + 10"], "aireAutre");
});
test("pas de double pénalité : un mauvais rapport, puis un calcul juste à partir de ce rapport", () => {
  egal(st(seul(cote("hyp", 15, "opp", 35), ["15 × cos 35°", "12,29"])), "faux:OPP-ADJ | juste");
  egal(st(seul(ex8(), ["15 × cos 35°", "12,29", "√(15² − 12,29²)", "8,60"])), "faux:OPP-ADJ | juste | juste | juste", "la suite part de SA valeur");
  egal(st(seul(ex9(), ["7 × tan 35°", "4,90", "7 × 4,90 ÷ 2", "17,15"])), "faux:TRIG-OP | juste | juste | juste", "aire avec SA longueur");
  egal(st(seul(angle({ opp: 6, hyp: 10 }, true), ["cos⁻¹(0,6)", "53,13", "36,87"])), "faux:OPP-ADJ | juste | juste", "l'autre angle, à partir du sien");
  egal(st(seul(angle({ opp: 6, hyp: 10 }, true), ["sin⁻¹(0,6)", "36,87", "143,13"])), "juste | juste | faux"); egal(sortes(seul(angle({ opp: 6, hyp: 10 }, true), ["sin⁻¹(0,6)", "36,87", "143,13"])), "||somme180");
});

test("guidé : nommer les côtés, choisir sin, cos ou tan, puis le calcul (boutons, puis saisie)", () => {
  const e = TG.etapes(cote("hyp", 15, "opp", 35), "guide");
  egal(e.map(x => x.type).join(), "choix,choix,choix,calcul,resultat");
  egal(e[0].choix.join(), "opposé,adjacent,hypoténuse"); egal(e[2].choix.join(), "sin,cos,tan");
  vrai(/sin 35° = BC ÷ 15/.test(e[3].consigne), e[3].consigne);
  egal(TG.etapes(cote("hyp", 15, "opp", 35), "semi").map(x => x.type).join(), "choix,calcul,resultat");
  egal(TG.etapes(cote("hyp", 15, "opp", 35), "complet").map(x => x.type).join(), "calcul,resultat");
  egal(st(guide(cote("hyp", 15, "opp", 35), ["hypoténuse", "opposé", "sin", "15sin35", "8,60"])), "juste | juste | juste | juste | juste");
  egal(st(guide(cote("hyp", 15, "opp", 35), ["opposé"])), "faux:HYPO"); egal(st(guide(cote("hyp", 15, "opp", 35), ["hypoténuse", "adjacent"])), "juste | faux:OPP-ADJ");
  egal(st(guide(cote("hyp", 15, "opp", 35), ["hypoténuse", "opposé", "cos"])), "juste | juste | faux:OPP-ADJ"); egal(sortes(guide(cote("hyp", 15, "opp", 35), ["hypoténuse", "opposé", "tan"])), "||fonction");
  const n = TG.construire({ sorte: "nommer", noms: ["D", "E", "F"] });
  egal(st(seul(n, ["DF", "EF", "DE"])), "juste | juste | juste"); egal(st(seul(n, ["DE", "DE", "EF"])), "faux:HYPO | faux:OPP-ADJ | faux:OPP-ADJ"); egal(st(seul(n, ["DF", "DF", "DF"])), "juste | faux:HYPO | faux:HYPO");
  egal(TG.etapes(TG.construire({ sorte: "choisir", noms: ["A", "B", "C"], angle: 40, connu: "adj", v: 8, cherche: "opp" }), "complet").map(x => x.attendu).join(), "tan");
});

test("explications : jamais la valeur juste (D50), phrases courtes, deux formulations différentes", () => {
  const mots = p => (p.match(/[A-Za-zÀ-ÿ]{2,}/g) || []).length, phrases = t => String(t).split(/(?<=[.!?])\s+/).filter(Boolean);
  const cas = [[cote("hyp", 15, "opp", 35), ["15cos35"]], [cote("hyp", 15, "opp", 35), ["15/sin35"]], [cote("hyp", 15, "opp", 35), ["15tan35"]], [cote("hyp", 15, "opp", 35), ["sin35/15"]], [cote("hyp", 15, "opp", 35), ["15×35"]], [cote("hyp", 15, "opp", 35), ["15sin53"]],
    [cote("hyp", 15, "opp", 35), ["15×sin⁻¹35"]], [cote("hyp", 15, "opp", 35), ["15+sin35"]], [cote("hyp", 15, "opp", 35), ["15sin35", "−6,42"]], [cote("hyp", 15, "opp", 35), ["15sin35", "8,55"]], [cote("hyp", 15, "opp", 35), ["15sin35", "8,61"]], [cote("hyp", 15, "opp", 35), ["15sin35", "12"]],
    [cote("opp", 7, "adj", 35), ["7tan35"]], [angle({ opp: 6, hyp: 10 }), ["cos⁻¹0,6"]], [angle({ opp: 7, adj: 9 }), ["tan⁻¹(9/7)"]], [angle({ opp: 7, adj: 9 }), ["tan(7/9)"]], [angle({ opp: 7, adj: 9 }), ["7/9"]], [angle({ opp: 7, adj: 9 }), ["tan⁻¹7÷9"]], [angle({ opp: 6, hyp: 10 }), ["sin⁻¹(10/6)"]],
    [ex7(), ["√(8²−6²)"]], [ex7(), ["6+8"]], [ex7(), ["6²+8²"]], [ex7(), ["√100", "10", "0,8"]], [ex7(), ["√100", "10", "10/6"]], [ex7(), ["√100", "10", "6/8"]], [ex9(), ["7/tan35", "10", "7×10"]], [ex9(), ["7/tan35", "10", "7+10"]], [angle({ opp: 6, hyp: 10 }, true), ["sin⁻¹0,6", "36,87", "143,13"]], [angle({ opp: 6, hyp: 10 }, true), ["sin⁻¹0,6", "36,87", "50"]]];
  for (const [x, l] of cas) {
    const q = seul(x, l), a = q.acceptees[q.acceptees.length - 1]; egal(a.statut, "faux", l.join());
    const bon = a.attendu.split(/[=≈]\s*/).pop().replace("°", "").trim(), textes = [];
    for (const v of [1, 2]) {
      const e = MM.aide.expliquer(a.typeLigne, a.diag, v), t = [e.titre, e.bon, e.ou, e.regle, e.reflexe].join(" "); textes.push(e.regle);
      vrai(e.bon && e.ou && e.regle, "vide : " + l); vrai(!t.includes(bon), "valeur juste « " + bon + " » donnée pour " + l + " : " + t);
      for (const p of [e.bon, e.ou, e.regle].flatMap(phrases)) vrai(mots(p) < 15, "phrase trop longue : " + p);
    }
    vrai(textes[0] !== textes[1], "même formulation deux fois : " + textes[0]);
  }
});

const NIVEAUX = { rapport: [1, 2, 3, 4], cote: [1, 2, 3, 4], angle: [1, 2, 3] };
/* Contrôle indépendant du moteur : on repart de l'énoncé écrit, et on refait le calcul avec Math. */
function oracle(x, k) {
  const d = {}; for (const m of x.enonce.matchAll(/(∠?[A-Z]+) = ([\d,]+)/g)) d[m[1]] = Number(m[2].replace(",", "."));
  const [X, R, Y] = x.noms, N = { adj: [X, R].sort().join(""), opp: [R, Y].sort().join(""), hyp: [X, Y].sort().join("") }, r = Math.PI / 180;
  let a = d["∠" + X] != null ? d["∠" + X] * r : null, { [N.adj]: p, [N.opp]: o, [N.hyp]: h } = d;
  if (a == null) a = o && h ? Math.asin(o / h) : p && h ? Math.acos(p / h) : Math.atan2(o, p);
  if (h == null) h = o != null ? o / Math.sin(a) : p / Math.cos(a);
  const v = { [N.hyp]: h, [N.opp]: h * Math.sin(a), [N.adj]: h * Math.cos(a), ["∠" + X]: a / r, ["∠" + Y]: 90 - a / r, Aire: h * h * Math.sin(a) * Math.cos(a) / 2, ["sin " + X]: Math.sin(a), ["cos " + X]: Math.cos(a), ["tan " + X]: Math.tan(a) };
  for (const part of x.reponseTexte.split(" ; ")) {
    const m = /^(.+?) [=≈] ([−\d,]+)°?$/.exec(part); if (!m) continue;
    vrai(v[m[1]] != null, k + " : réponse inconnue " + part);
    vrai(Math.abs(Number(m[2].replace(",", ".")) - v[m[1]]) <= (m[1] === "Aire" ? 0.12 : 0.0051), k + " : " + part + " mais l'oracle donne " + v[m[1]]);
  }
  return Object.keys(d).length;
}
test("générateurs : 500 tirages par niveau, corrigé rejoué juste dans les 3 modes, oracle indépendant, bornes, aucune collision", () => {
  for (const [gen, nivs] of Object.entries(NIVEAUX)) for (const n of nivs) {
    const vus = new Set();
    for (let g = 1; g <= 500; g++) {
      const x = Gn.creer(gen, n, g), k = gen + n + " graine " + g;
      egal(x.palier, "P13", k); vus.add(x.consigne + x.enonce);
      for (const mode of ["guide", "semi", "complet"]) { const l = saisies(x, mode), Q = TG.jouer(x, mode, l); vrai(Q.fini && Q.journal.every(j => j.juste), k + " " + mode + " : " + st(Q) + " ← " + l.join(" / ")); }
      egal(D.collisions(x.erreurs).length, 0, k + " : collision");
      for (const t of x.enonce.match(/\d+(,\d+)?/g) || []) vrai(Number(t.replace(",", ".")) <= 100, k + " : borne " + x.enonce);
      oracle(x, k); vrai(x.figure && x.figure.tri, k + " : pas de figure");
      if (gen === "cote" && n === 1) vrai(/ × /.test(x.etapes.find(e => e.id === "calc").attendu), k); if (gen === "cote" && n === 2) vrai(/ ÷ /.test(x.etapes.find(e => e.id === "calc").attendu), k);
      if (gen === "cote") for (const c of ["TRIG-OP", "RADIANS"]) vrai(x.erreurs[c], k + " : " + c + " impossible");
    }
    vrai(vus.size >= (gen === "rapport" && n === 1 ? 12 : 60), gen + n + " : trop peu d'énoncés différents (" + vus.size + ")");
  }
});
test("chaque code du tableau des erreurs, rejoué, ressort avec ce code", () => {
  for (const [gen, nivs] of Object.entries(NIVEAUX)) for (const n of nivs) for (let g = 1; g <= 60; g++) {
    const x = Gn.creer(gen, n, g), k = gen + n + " graine " + g;
    for (const f of x.fausses) {
      const q = TG.jouer(x, f.mode, f.avant.concat([f.saisie])), j = q.journal[q.journal.length - 1];
      egal(j.statut + ":" + j.code, "faux:" + f.code, k + " ← " + f.saisie); egal(j.etape, f.etape, k);
    }
  }
});
test("deux orientations au moins : le triangle change de sens, les étiquettes restent dans le cadre", () => {
  const tours = new Set();
  for (let g = 1; g <= 200; g++) { const x = Gn.creer("cote", 1, g), s = MM.triangle.svg(x.figure); tours.add(x.figure.tour + (x.figure.miroir ? "m" : ""));
    const vb = /viewBox="0 0 (\d+) (\d+)"/.exec(s).slice(1).map(Number);
    for (const m of s.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"/g)) vrai(+m[1] >= 4 && +m[1] <= vb[0] - 4 && +m[2] >= 10 && +m[2] <= vb[1] - 2, "étiquette hors cadre, graine " + g + " : " + m[0]);
    vrai(!/undefined|NaN/.test(s), "dessin abîmé, graine " + g); }
  vrai(tours.size >= 6, "orientations : " + [...tours].join());
});
test("dessin : la mesure de l'angle ne touche jamais le carré de l'angle droit", () => {
  for (let g = 1; g <= 400; g++) { const x = Gn.creer("cote", 1 + g % 4, g), s = MM.triangle.svg(x.figure), [, R] = MM.triangle.sommets(x.figure);
    const m = /<text x="([\d.-]+)" y="([\d.-]+)" text-anchor="middle" class="angle"/.exec(s), dx = Math.max(0, Math.abs(+m[1] - R[0]) - 13), dy = Math.max(0, Math.abs(+m[2] - 5 - R[1]) - 6);
    vrai(Math.hypot(dx, dy) > 9, "graine " + g + " : étiquette trop près de l'angle droit (" + Math.hypot(dx, dy).toFixed(1) + ")");
    const [X, , Y] = MM.triangle.sommets(x.figure), c = [+m[1], +m[2] - 5];
    for (const P of [R, Y]) { const n = Math.hypot(P[0] - X[0], P[1] - X[1]), nx = -(P[1] - X[1]) / n, ny = (P[0] - X[0]) / n, d = Math.abs((c[0] - X[0]) * nx + (c[1] - X[1]) * ny); vrai(d >= Math.abs(nx) * 12 + Math.abs(ny) * 5, "graine " + g + " : l'étiquette touche un côté (" + d.toFixed(1) + ")"); } }
});
test("la figure montre toutes les données de l'énoncé, les 3 sommets, et un « ? » sur ce qu'on cherche", () => {
  for (let g = 1; g <= 200; g++) for (const [gen, n] of [["cote", 1], ["cote", 2], ["cote", 4], ["angle", 2], ["rapport", 2], ["rapport", 4]]) {
    const x = Gn.creer(gen, n, g), t = [...MM.triangle.svg(x.figure).matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1]), k = gen + n + " graine " + g;
    for (const m of x.enonce.matchAll(/= (\d+°?)/g)) vrai(t.includes(m[1]), k + " : " + m[1] + " absent du dessin"); for (const s of x.noms) vrai(t.includes(s), k + " : sommet " + s);
    egal(t.filter(v => v === "?").length, gen === "rapport" && n === 2 ? 0 : 1, k); }
});
test("la figure ne montre que l'énoncé et un « ? », jamais une réponse", () => {
  for (let g = 1; g <= 200; g++) for (const [gen, n] of [["cote", 1], ["cote", 3], ["angle", 2], ["angle", 3], ["rapport", 4]]) {
    const x = Gn.creer(gen, n, g), t = [...MM.triangle.svg(x.figure).matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1]).filter(v => /\d/.test(v));
    for (const v of t) vrai(x.enonce.includes(v), gen + n + " graine " + g + " : " + v + " n'est pas dans l'énoncé");
  }
});

const lirePack = id => JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", id + ".json"), "utf8"));
test("trois leçons : packs acceptés, pièges OPP-ADJ, TRIG-OP, RADIANS calculés, dans l'index", () => {
  const idx = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", "index.json"), "utf8"));
  [["LECO-N13-A", "OPP-ADJ"], ["LECO-N13-B", "TRIG-OP"], ["LECO-N13-C", "RADIANS"]].forEach(([id, code]) => {
    const pack = lirePack(id); egal(L.valider(pack).join(" ; "), "", id); egal(pack.palier, "P13");
    const l = L.preparer(pack); egal(l.piege.code, code); vrai(l.piege.faux !== l.piege.bon); vrai(l.exemple.figure && l.exemple.figure.tri, "figure"); egal(l.aToi.length, 2);
    vrai(!/"(reponse|lignes|corrige|faux|bon)"/.test(JSON.stringify(pack.lecon)), "champ calculé écrit à la main");
    vrai(idx.lecons.some(x => x.pack_id === id && x.palier === "P13"), "index " + id);
  });
});
test("catalogue : les 3 codes validés le 21/12 et AIRE-2 sont actifs, avec une parade", () => {
  for (const c of ["OPP-ADJ", "TRIG-OP", "RADIANS", "AIRE-2"]) { vrai(D.CATALOGUE[c] && D.CATALOGUE[c].actif, c); vrai(D.PRIORITE.includes(c), c + " sans priorité"); vrai(PA.PARADES[c], c + " sans parade"); }
});
test("P13 dans le parcours : leçon puis série, trois fois, semi, seul, examen de 10 questions", () => {
  egal(PA.sections("P13", {}).map(s => s.id).join(), "lecon,guide,lecon2,guide2,lecon3,guide3,semi,seul,examen");
  const c = PA.CONTENU.P13; for (const s of ["guide", "guide2", "guide3", "semi", "seul", "examen"]) for (const sp of c[s]) Gn.creer(sp.gen, sp.niveau, 1);
  egal(c.examen.length, 10); const n = g => c.examen.filter(s => s.gen === g).length; egal([n("rapport"), n("cote"), n("angle")].join(), "3,5,2"); vrai(c.examen.some(s => s.gen === "cote" && s.niveau === 3) && c.examen.some(s => s.gen === "cote" && s.niveau === 4), "ex. 8 et ex. 9 de la prof à l'examen");
  const fait = {}; for (const s of ["lecon", "guide", "lecon2", "guide2", "lecon3", "guide3", "semi"]) { egal(PA.sectionSuivante("P13", { fait }), s); fait[s] = true; vrai(!PA.examenOuvert({ fait }, "P13"), "examen ouvert après " + s); }
  fait.seul = true; vrai(PA.examenOuvert({ fait }, "P13")); egal(PA.sectionSuivante("P13", { fait }), "examen");
  vrai(!PA.examenOuvert({ fait: { guide: true, semi: true, seul: true } }, "P13"), "les 3 séries guidées sont exigées"); vrai(PA.examenOuvert({ fait: { guide: true, semi: true, seul: true } }, "P2"), "les autres paliers ne changent pas");
});
test("P13 ouvert d'office, hors chaîne : le palier actuel ne change pas, le valider n'ouvre rien", () => {
  const o = P.etatInitial(); o.P0.statut = "valide"; o.P1.statut = "valide"; o.P2.statut = "en_cours";
  egal(PA.completerPalier(o.P13, "P13").statut, "en_cours"); vrai(PA.ouvertDoffice("P13", "2027-01-15")); vrai(!PA.ouvertDoffice("P8", "2027-01-15"));
  const ok = PA.apresExamenPalier(o, "P13", 20, 25, [], 1); egal(ok.P13.statut, "valide"); egal(P.palierActuel(ok), "P2"); egal(ok.FINAL.statut, "verrouille");
  const non = PA.apresExamenPalier(o, "P13", 19, 25, [{ juste: false, code: "OPP-ADJ" }], 1); egal(non.P13.statut, "en_cours"); egal(non.P13.remediation.codes.join(), "OPP-ADJ");
});
test("remédiation : une mini-leçon et 4 exercices pour chaque code possible en P13", () => {
  for (const code of ["OPP-ADJ", "TRIG-OP", "RADIANS", "AIRE-2", "HYPO"]) {
    const specs = PA.specsRemediation("P13", [code]); egal(specs.length, 4, code);
    const l = L.preparer(PA.packRemediation("P13", code)); vrai(l.piege && l.piege.code === code, code + " : pas de piège");
  }
});
test("l'algèbre et la fiche G7 ne changent pas : js/trigo.js donne toujours les mêmes résultats", () => {
  egal(MM.trigo.fiche().map(r => r.resultat).slice(1, 4).join(), "BC ≈ 6,88,BC ≈ 6,71,AC ≈ 8,12");
});
