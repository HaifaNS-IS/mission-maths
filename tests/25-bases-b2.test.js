/* Lot B — B2 Carrés et racines (note d'architecture du 03/12, validée par Kevin : D102 à D105).
   Oracle : les valeurs de la note et de l'ex. 2 du contrôle, écrites ici comme valeurs de référence, jamais produites par le moteur.
   Codes : DELTA-SQ (carré d'un négatif, −b), RAC-SQ, RAC-OUB, RAC-SOM (ajouté le 03/12) ; CALC (carré pris pour « fois 2 »). */
const fs = require("fs"), path = require("path");
const { MM, test, egal, vrai } = require("./_harnais.js");
const G = MM.geo, Gn = MM.gen, F = MM.F, D = MM.diag, L = MM.lecon, PA = MM.parcours, P = MM.progression;
const jouer = (exo, lignes) => G.jouer(exo, "complet", lignes);
const statuts = Q => Q.journal.map(j => j.statut + (j.code ? ":" + j.code : "")).join(" | ");
const carre = expr => G.construire({ sorte: "bcalc", expr });
const delta = (a, b, c) => G.construire({ sorte: "delta", a, b, c });
const rac = (R, o) => G.construire(Object.assign({ sorte: "brac", R }, o || {}));
const somme = (a, b, guide) => G.construire({ sorte: guide ? "bsomme" : "brac", R: a * a + b * b, somme: [a, b] });

/* Ce que l'élève taperait en recopiant le corrigé (la partie après le nom, la valeur finale d'une racine). */
function lignesDuCorrige(exo) {
  const pre = {}; for (const e of exo.etapes) pre[e.id] = e.prefixe || "";
  return exo.corrige.filter(l => l.id !== "fin").map(l => {
    let t = pre[l.id] && l.ligne.startsWith(pre[l.id]) ? l.ligne.slice(pre[l.id].length) : l.ligne;
    const e = exo.etapes.find(x => x.id === l.id);
    if (e.sorte === "racine") t = t.includes("≈") ? t.split("≈").pop().trim() : t.split("=").pop().trim();
    return t;
  });
}

test("catalogue : RAC-SOM ajouté le 03/12 (D103), actif, rangé dans les priorités", () => {
  const c = D.CATALOGUE["RAC-SOM"];
  vrai(c && c.actif, "RAC-SOM actif");
  egal(c.ajout, "2026-12-03");
  vrai(c.exemple.includes("3 + 4") && c.reflexe, "exemple et réflexe");
  vrai(D.PRIORITE.includes("RAC-SOM"), "priorité");
  for (const k of ["DELTA-SQ", "RAC-SQ", "RAC-OUB"]) vrai(D.CATALOGUE[k].actif, k);
});

test("valeurs de référence de la note : carrés, −b, racines", () => {
  const cas = [["(−7)²", "49"], ["−7²", "−49"], ["−(−13)", "13"], ["7²", "49"], ["15²", "225"]];
  for (const [e, r] of cas) { const x = carre(e); vrai(x, e); egal(statuts(jouer(x, [r])), "juste", e); }
  egal(statuts(jouer(rac(49), ["7"])), "juste");
  egal(statuts(jouer(somme(3, 4), ["5"])), "juste", "√(3² + 4²)");
  egal(statuts(jouer(somme(6, 8), ["10"])), "juste", "√(6² + 8²)");
  egal(statuts(jouer(rac(41, { arrondi: true }), ["6,40"])), "juste", "√41 ≈ 6,40");
  for (const r of ["6,4", "√41 ≈ 6,40"]) egal(statuts(jouer(rac(41, { arrondi: true }), [r])), "juste", r);
});

test("ex. 2 du contrôle : le Δ de x² − 13x + 30 = 0 vaut 49, ligne à ligne ou d'un coup", () => {
  const x = delta(1, -13, 30);
  vrai(x && x.enonce.includes("−13"), "énoncé");
  egal(statuts(jouer(x, ["49"])), "juste");
  const q = jouer(x, ["(−13)² − 4 × 1 × 30", "169 − 120", "49"]);
  egal(statuts(q), "incomplet | incomplet | juste"); vrai(q.fini);
  vrai(x.corrige.some(l => l.ligne === "Δ = (−13)² − 4 × 1 × 30"), "corrigé : " + x.corrige.map(l => l.ligne).join(" | "));
  vrai(!x.corrige.some(l => /−13²/.test(l.ligne)), "−13² sans parenthèses dans le corrigé");
});

test("DELTA-SQ : le carré d'un négatif et −b, dans les deux sens", () => {
  egal(statuts(jouer(carre("(−7)²"), ["−49"])), "faux:DELTA-SQ");
  egal(statuts(jouer(carre("−7²"), ["49"])), "faux:DELTA-SQ");
  egal(statuts(jouer(carre("−(−13)"), ["−13"])), "faux:DELTA-SQ");
  egal(statuts(jouer(delta(1, -13, 30), ["−13² − 4 × 1 × 30"])), "faux:DELTA-SQ");
  egal(statuts(jouer(delta(1, -13, 30), ["−289"])), "faux:DELTA-SQ");
  // ligne d'après : le carré devient négatif en route
  egal(statuts(jouer(delta(1, -13, 30), ["(−13)² − 120", "−169 − 120"])), "incomplet | faux:DELTA-SQ");
});

test("RAC-SQ, RAC-OUB, RAC-SOM, CALC : chaque erreur donne son code", () => {
  egal(statuts(jouer(rac(49), ["2401"])), "faux:RAC-SQ");
  egal(statuts(jouer(rac(49), ["49"])), "faux:RAC-OUB");
  egal(statuts(jouer(somme(3, 4), ["7"])), "faux:RAC-SOM");
  egal(statuts(jouer(somme(3, 4), ["25"])), "faux:RAC-OUB");
  egal(statuts(jouer(carre("7²"), ["14"])), "faux:CALC");
  // sans code, localisés : la moitié, une racine négative
  egal(statuts(jouer(rac(36), ["18"])), "faux");
  egal(statuts(jouer(rac(36), ["−6"])), "faux");
});

test("explications : la bonne erreur, jamais la valeur juste (D50) ; vocabulaire des bases, pas de « longueur »", () => {
  const cas = [[carre("(−7)²"), ["−49"], "49"], [carre("−7²"), ["49"], "−49"], [carre("−(−13)"), ["−13"], "13"], [rac(49), ["2401"], "7"], [rac(49), ["49"], "7"], [somme(3, 4), ["7"], "5"], [rac(36), ["−6"], "6"]];
  for (const [x, l, bon] of cas) {
    const Q = jouer(x, l), a = Q.acceptees[0], e = G.expliquer(a.diag, 1), e2 = G.expliquer(a.diag, 2);
    for (const t of [e, e2]) {
      const txt = [t.titre, t.bon, t.ou, t.regle].join(" ");
      vrai(t.ou && t.regle, "explication vide : " + l);
      vrai(!new RegExp("(^|[^0-9,√²])" + bon.replace("−", "−") + "([^0-9,²]|$)").test(txt), "valeur juste donnée pour " + l + " : " + txt);
      vrai(!/longueur/.test(txt), "« longueur » hors géométrie : " + txt);
    }
    if (a.code) egal(e.code, a.code);
  }
});

test("pas de double pénalité : somme fausse, puis sa racine juste à partir de sa ligne", () => {
  const x = somme(3, 4, true);
  egal(x.etapes.length, 2);
  egal(statuts(jouer(x, ["9 + 15", "24", "√24"])), "faux:CALC | juste | juste");            // 16 écrit 15 : une erreur de calcul
  egal(statuts(jouer(x, ["25", "5"])), "juste | juste");
  egal(statuts(jouer(x, ["25", "√25", "5"])), "juste | incomplet | juste");
});

test("arrondi au centième (D105) : √41 seul ne suffit pas, l'arrondi est demandé", () => {
  const x = rac(41, { arrondi: true });
  const q = jouer(x, ["√41"]);
  egal(statuts(q), "incomplet"); vrai(!q.fini, "√41 seul finit l'exercice");
  egal(statuts(jouer(x, ["√41", "6,40"])), "incomplet | juste");
  for (const r of ["6,41", "6,3", "6"]) vrai(jouer(x, [r]).journal[0].statut === "faux", r);
  egal(statuts(jouer(x, ["41"])), "faux:RAC-OUB");
});

test("saisie : écritures acceptées et refusées", () => {
  for (const r of ["49", " 49 ", "49,0"]) egal(statuts(jouer(carre("(−7)²"), [r])), "juste", r);
  for (const r of ["(−7)×(−7)", "(−7) × (−7)"]) egal(statuts(jouer(carre("(−7)²"), [r])).split(" | ")[0], "incomplet", r);
  for (const r of ["7", "√49", "√(49)"]) { const s = statuts(jouer(rac(49), [r])); vrai(s === "juste" || s === "incomplet", r + " → " + s); }
  for (const r of ["5", "√25", "√(9 + 16)", "√(3² + 4²)"]) { const s = statuts(jouer(somme(3, 4), [r])); vrai(s === "juste" || s === "incomplet", r + " → " + s); }
  for (const r of ["x", "a²"]) egal(G.jouer(carre("(−7)²"), "complet", [r]).illisibles.length, 1, r);
});

const NIVEAUX = { car: [1, 2, 3], rac: [1, 2, 3, 4] };
test("générateurs B2 : 500 tirages par niveau, réponse réinjectée, bornes, aucune collision, promesse de chaque niveau", () => {
  for (const [gen, nivs] of Object.entries(NIVEAUX)) for (const n of nivs) {
    const vus = new Set();
    for (let g = 1; g <= 500; g++) {
      const x = Gn.creer(gen, n, g), k = gen + n + " graine " + g;
      egal(x.palier, "B2", k); vus.add(x.enonce);
      const Q = jouer(x, lignesDuCorrige(x));
      vrai(Q.fini && Q.journal.every(j => j.juste), k + " : corrigé rejoué faux : " + statuts(Q));
      const sc = G.score(Q.journal, Q.etapes); egal(sc.points, sc.total, k);
      egal(D.collisions(x.erreurs).length, 0, k + " : collision");
      const nbs = (x.enonce + " " + x.corrige.map(l => l.ligne).join(" ")).match(/\d+(,\d+)?/g).map(t => Number(t.replace(",", ".")));
      vrai(nbs.every(v => v <= 225), k + " : borne dépassée " + x.enonce);
      if (gen === "car" && n === 2) vrai(/−/.test(x.enonce), k + " : pas de négatif");
      if (gen === "car" && n === 3) vrai(x.modele === "delta" && /b = −/.test(x.enonce) && x.erreurs["DELTA-SQ"], k + " : b négatif et DELTA-SQ possible");
      if (gen === "rac" && n === 1) vrai(F(x.valeurs.R).racine(), k + " : carré parfait");
      if (gen === "rac" && n === 2) vrai(!F(x.valeurs.R).racine() && x.etapes[0].arrondi, k + " : non-carré, arrondi demandé");
      if (gen === "rac" && n === 3) egal(x.etapes.length, 2, k);
      if (gen === "rac" && n === 4) vrai(x.erreurs["RAC-SOM"] && x.etapes.length === 1, k + " : RAC-SOM possible");
    }
    vrai(vus.size >= (gen === "rac" && n === 4 ? 6 : 10), gen + n + " : trop peu d'énoncés différents (" + vus.size + ")");
  }
});
test("générateurs B2 : niveau 2 de car mêle (−n)², −n² et −(−n)", () => {
  const formes = new Set();
  for (let g = 1; g <= 200; g++) { const e = Gn.creer("car", 2, g).enonce; formes.add(/^\(−\d+\)²$/.test(e) ? "pc" : /^−\d+²$/.test(e) ? "mc" : /^−\(−\d+\)$/.test(e) ? "mb" : "?" + e); }
  egal([...formes].sort().join(), "mb,mc,pc");
});

const lirePack = id => JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", id + ".json"), "utf8"));
test("leçon B2 : pack accepté, piège DELTA-SQ calculé sur l'exemple (le Δ), 2 questions À toi", () => {
  const pack = lirePack("LECO-B02-A");
  egal(L.valider(pack).join(" ; "), "");
  egal(pack.palier, "B2");
  const l = L.preparer(pack);
  egal(l.piege.code, "DELTA-SQ");
  vrai(l.piege.faux !== l.piege.bon && /−\d+²/.test(l.piege.faux) && /\(−\d+\)²|\d+ /.test(l.piege.bon), "piège : " + l.piege.faux + " / " + l.piege.bon);
  vrai(l.exemple.lignes.length >= 3, "exemple trop court");
  egal(l.aToi.length, 2);
  vrai(!/"(reponse|lignes|corrige|faux|bon)"/.test(JSON.stringify(pack.lecon)), "champ calculé écrit à la main");
  const idx = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", "index.json"), "utf8"));
  const m = idx.lecons.find(x => x.pack_id === "LECO-B02-A"); vrai(m && m.palier === "B2" && m.fichier === "lecons/LECO-B02-A.json", "index");
});

test("B2 dans le parcours : leçon, 3 séries, examen de 10 (2 carrés, 2 négatifs, 2 Δ, 2 racines, 1 arrondi, 1 somme)", () => {
  const c = PA.CONTENU.B2;
  egal(c.lecon, "LECO-B02-A");
  for (const s of ["guide", "semi", "seul"]) { vrai(c[s].length >= 5, s); for (const sp of c[s]) Gn.creer(sp.gen, sp.niveau, 1); }
  egal(c.examen.map(s => s.gen + s.niveau).sort().join(), "car1,car1,car2,car2,car3,car3,rac1,rac1,rac2,rac4");
  for (const sp of c.examen) egal(G.etapes(Gn.creer(sp.gen, sp.niveau, 3), "complet").length, 1, sp.gen + sp.niveau + " : 1 point par question");
});

test("D102 : B2 hors chaîne, toujours ouvert ; le valider ne touche ni P0, ni P2, ni le palier actuel", () => {
  egal(P.BASES.map(b => b.id).join(), "B2,B1");
  vrai(P.PALIERS.every(p => !/^B/.test(p.id)), "B dans la chaîne");
  vrai(PA.estBase("B2") && PA.estBase("B1") && !PA.estBase("P2"), "estBase");
  vrai(PA.ouvertDoffice("B2", "2027-06-30"), "B2 ouvert d'office");
  const o = P.etatInitial();
  o.P0.statut = "valide"; o.P1.statut = "valide"; o.P2.statut = "en_cours";
  delete o.B2;                                                                    // une base écrite avant le lot B n'a pas de B2
  vrai(PA.sections("B2", o.B2).filter(s => s.id !== "examen").every(s => s.ouvert), "sections ouvertes");
  const ok = PA.apresExamenPalier(o, "B2", 8, 10, [], 1);
  egal(ok.B2.statut, "valide"); egal(ok.B2.meilleurExamen, 80);
  egal(JSON.stringify([ok.P0, ok.P1, ok.P2, ok.P3]), JSON.stringify([o.P0, o.P1, o.P2, o.P3]), "chaîne modifiée");
  egal(P.palierActuel(ok), "P2");
  const ko = PA.apresExamenPalier(o, "B2", 79, 100, [{ juste: false, code: "DELTA-SQ" }], 1);
  vrai(ko.B2.statut !== "valide", "79 % valide B2");
  egal(ko.B2.remediation.codes.join(), "DELTA-SQ");
  egal(PA.specsRemediation("B2", ["DELTA-SQ"]).length, 4);
  egal(P.palierActuel(ko), "P2");
});

test("D104 : lien « Revoir B2 » sous une explication DELTA-SQ, en P5 seulement", () => {
  egal(PA.lienBases("P5", "DELTA-SQ"), "B2");
  for (const [p, c] of [["P5", "ABC-SIG"], ["P4", "DELTA-SQ"], ["B2", "DELTA-SQ"], ["P5", null]]) egal(PA.lienBases(p, c), null, p + " " + c);
});
