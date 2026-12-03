/* Lot B — B1 Fractions (note d'architecture du lot B, section C, validée par Kevin le 03/12 ; D107 à D110).
   Oracle : valeurs de la note (12/16 = 3/4, 6/(−3) = −2, (−6)/(−3) = 2, (11 − 5)/(4 − 1) = 2, 1/4 = 0,25, 4/3 ≈ 1,33, 4x = 1 → x = 1/4),
   écrites ici comme valeurs de référence, jamais produites par le moteur. */
const fs = require("fs"), path = require("path");
const { MM, test, egal, vrai } = require("./_harnais.js");
const G = MM.geo, Gn = MM.gen, F = MM.F, D = MM.diag, L = MM.lecon, PA = MM.parcours, P = MM.progression;
const jouer = (exo, lignes) => G.jouer(exo, "complet", lignes);
const statuts = Q => Q.journal.map(j => j.statut + (j.code ? ":" + j.code : "")).join(" | ");
const frac = (haut, bas, forme) => G.construire({ sorte: "bfrac", haut, bas, forme: forme || "fraction" });
const equ = (a, c) => G.construire({ sorte: "bequ", a, c });
function lignesDuCorrige(exo) {
  const pre = {}; for (const e of exo.etapes) pre[e.id] = e.prefixe || "";
  return exo.corrige.filter(l => l.id !== "fin").map(l => {
    let t = pre[l.id] && l.ligne.startsWith(pre[l.id]) ? l.ligne.slice(pre[l.id].length) : l.ligne;
    return t.includes("≈") ? t.split("≈").pop().trim() : t;
  });
}

test("valeurs de référence de la note", () => {
  egal(statuts(jouer(frac(12, 16), ["3/4"])), "juste", "12/16");
  egal(statuts(jouer(frac(6, -3), ["−2"])), "juste", "6/(−3)");
  egal(statuts(jouer(frac(-6, -3), ["2"])), "juste", "(−6)/(−3)");
  egal(statuts(jouer(frac(-8, 12), ["−2/3"])), "juste", "−8/12");
  egal(statuts(jouer(G.construire({ sorte: "bfrac", haut: "11 − 5", bas: "4 − 1", forme: "pente" }), ["2"])), "juste", "pente");
  egal(statuts(jouer(frac(1, 4, "decimal"), ["0,25"])), "juste", "1/4");
  egal(statuts(jouer(frac(4, 3, "decimal"), ["1,33"])), "juste", "4/3");
  egal(statuts(jouer(equ(4, 1), ["1/4"])), "juste", "4x = 1");
  egal(statuts(jouer(equ(4, 1), ["0,25"])), "juste", "4x = 1 en décimal");
});

test("énoncés écrits comme sur la copie : la barre de fraction, pas ÷", () => {
  egal(frac(12, 16).enonce, "12/16");
  egal(frac(6, -3).enonce, "6/(−3)");
  egal(frac(-6, -3).enonce, "(−6)/(−3)");
  egal(G.construire({ sorte: "bfrac", haut: "11 − 5", bas: "4 − 1", forme: "pente" }).enonce, "(11 − 5)/(4 − 1)");
  egal(equ(4, 1).enonce, "4x = 1");
});

test("simplifier : une étape à la fois, jusqu'à la fraction irréductible ; le décimal ne suffit pas", () => {
  const x = frac(12, 16);
  egal(statuts(jouer(x, ["6/8", "3/4"])), "incomplet | juste");
  const q = jouer(x, ["0,75"]); egal(statuts(q), "incomplet"); vrai(!q.fini, "0,75 finit la simplification");
  const m1 = G.pas(G.nouveau(x, "complet"), "0,75").message; vrai(/fraction simplifiée/.test(m1 || ""), m1);
  egal(statuts(jouer(frac(18, 6), ["3"])), "juste", "18/6 = 3");
  egal(statuts(jouer(frac(-8, 12), ["2/(−3)", "−2/3"])), "incomplet | juste", "signe à mettre devant");
});

test("fraction → décimal : la fraction seule ne suffit pas ; l'arrondi au centième pour 4/3", () => {
  const q = jouer(frac(1, 4, "decimal"), ["1/4"]); egal(statuts(q), "incomplet"); vrai(!q.fini);
  const m2 = G.pas(G.nouveau(frac(1, 4, "decimal"), "complet"), "1/4").message; vrai(/décimal/.test(m2 || ""), m2);
  for (const r of ["1,3", "1,34", "1"]) egal(jouer(frac(4, 3, "decimal"), [r]).journal[0].statut, "faux", r);
  egal(statuts(jouer(frac(4, 3, "decimal"), ["1,333"])), "faux", "trois chiffres : l'arrondi au centième est demandé");
});

test("pente : fraction irréductible ou arrondi au centième, comme sur les fiches de la prof", () => {
  const x = G.construire({ sorte: "bfrac", haut: "9 − 5", bas: "4 − 1", forme: "pente" });
  egal(statuts(jouer(x, ["4/3"])), "juste"); egal(statuts(jouer(x, ["1,33"])), "juste");
  egal(statuts(jouer(x, ["4 ÷ 3"])), "juste", "4 ÷ 3 est la fraction 4/3");
  egal(statuts(jouer(x, ["8/6", "4/3"])), "incomplet | juste");
});

test("erreurs : SIG-REL (signe d'une fraction), DIV-INV (4x = 1 → 4), sans code localisées", () => {
  egal(statuts(jouer(frac(6, -3), ["2"])), "faux:SIG-REL");
  egal(statuts(jouer(frac(-6, -3), ["−2"])), "faux:SIG-REL");
  egal(statuts(jouer(equ(4, 1), ["4"])), "faux:DIV-INV");
  const loc = (x, l, sorte) => { const a = jouer(x, [l]).acceptees[0]; egal(a.statut + ":" + (a.code || "") + ":" + a.diag.detail.sorte, "faux::" + sorte, l); };
  loc(frac(12, 16), "3/16", "unCote");
  loc(frac(12, 16), "12/4", "unCote");
  loc(frac(12, 16), "4/3", "inverseF");
  loc(frac(1, 4, "decimal"), "1,4", "virgule");
  loc(frac(1, 4, "decimal"), "4", "inverseF");
  loc(frac(4, 3, "decimal"), "1,3", "arrondiF");
  loc(equ(4, 1), "−3", "soustrait");
});

test("explications : jamais la valeur juste (D50), réflexe présent", () => {
  const cas = [[frac(6, -3), ["2"], "−2"], [frac(12, 16), ["3/16"], "3/4"], [frac(12, 16), ["4/3"], "3/4"], [frac(1, 4, "decimal"), ["1,4"], "0,25"], [frac(4, 3, "decimal"), ["1,3"], "1,33"], [equ(4, 1), ["4"], "1/4"], [equ(4, 1), ["−3"], "1/4"]];
  for (const [x, l, bon] of cas) {
    const a = jouer(x, l).acceptees[0], diag = a.diag;
    const t = diag.geo ? G.expliquer(diag, 1) : MM.aide.expliquer(diag, x, 1);
    const txt = [t.titre, t.bon, t.ou, t.regle].join(" ");
    vrai(t.ou && t.regle, "explication vide : " + l);
    vrai(!txt.includes(bon), "valeur juste donnée pour " + l + " : " + txt);
  }
});

const NIVEAUX = { frac: [1, 2, 3], fdec: [1, 2, 3] };
test("générateurs B1 : 500 tirages par niveau, corrigé rejoué juste, bornes, aucune collision, promesse de chaque niveau", () => {
  for (const [gen, nivs] of Object.entries(NIVEAUX)) for (const n of nivs) {
    const vus = new Set();
    for (let g = 1; g <= 500; g++) {
      const x = Gn.creer(gen, n, g), k = gen + n + " graine " + g;
      egal(x.palier, "B1", k); vus.add(x.enonce);
      const Q = jouer(x, lignesDuCorrige(x));
      vrai(Q.fini && Q.journal.every(j => j.juste), k + " : corrigé rejoué faux : " + statuts(Q) + " ← " + lignesDuCorrige(x).join(" / "));
      egal(D.collisions(x.erreurs).length, 0, k + " : collision");
      const nbs = x.enonce.match(/\d+(,\d+)?/g).map(t => Number(t.replace(",", ".")));
      vrai(nbs.every(v => v <= 100), k + " : borne " + x.enonce);
      const e = x.etapes[0];
      if (gen === "frac" && n === 1) vrai(!/−/.test(x.enonce) && e.rendu === "fraction", k);
      if (gen === "frac" && n === 2) vrai(/−/.test(x.enonce), k + " : pas de négatif");
      if (gen === "frac" && n === 3) vrai(e.rendu === "pente" && /\(.+\)\/\(.+\)/.test(x.enonce), k + " : " + x.enonce);
      if (gen === "fdec" && n === 1) vrai(e.rendu === "decimal" && !!F(x.valeurs.c).decimal(), k + " : décimal exact");
      if (gen === "fdec" && n === 2) vrai(e.rendu === "decimal" && !F(x.valeurs.c).decimal(), k + " : non exact");
      if (gen === "fdec" && n === 3) vrai(x.modele === "bequ" && x.erreurs["DIV-INV"] && !F(x.valeurs.c).estEntier(), k + " : x fractionnaire, DIV-INV possible");
    }
    vrai(vus.size >= 15, gen + n + " : trop peu d'énoncés différents (" + vus.size + ")");
  }
});

const lirePack = id => JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", id + ".json"), "utf8"));
test("leçon B1 : pack accepté, piège SIG-REL calculé (le signe d'une fraction), 2 questions À toi", () => {
  const pack = lirePack("LECO-B01-A");
  egal(L.valider(pack).join(" ; "), "");
  egal(pack.palier, "B1");
  const l = L.preparer(pack);
  egal(l.piege.code, "SIG-REL");
  vrai(l.piege.faux !== l.piege.bon, l.piege.faux + " / " + l.piege.bon);
  egal(l.aToi.length, 2);
  vrai(!/"(reponse|lignes|corrige|faux|bon)"/.test(JSON.stringify(pack.lecon)), "champ calculé écrit à la main");
  const idx = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", "index.json"), "utf8"));
  const m = idx.lecons.find(x => x.pack_id === "LECO-B01-A"); vrai(m && m.palier === "B1", "index");
});

test("B1 dans le parcours : leçon, 3 séries, examen de 10, hors chaîne et toujours ouvert", () => {
  const c = PA.CONTENU.B1;
  egal(c.lecon, "LECO-B01-A");
  for (const s of ["guide", "semi", "seul"]) { vrai(c[s].length >= 5, s); for (const sp of c[s]) Gn.creer(sp.gen, sp.niveau, 1); }
  egal(c.examen.map(s => s.gen + s.niveau).sort().join(), "fdec1,fdec1,fdec2,fdec3,frac1,frac1,frac2,frac2,frac3,frac3");
  for (const sp of c.examen) egal(G.etapes(Gn.creer(sp.gen, sp.niveau, 3), "complet").length, 1, sp.gen + sp.niveau);
  egal(PA.BASES_LIVREES.join(), "B2,B1");
  const o = P.etatInitial(); o.P2.statut = "en_cours"; delete o.B1;
  const ok = PA.apresExamenPalier(o, "B1", 8, 10, [], 1);
  egal(ok.B1.statut, "valide"); egal(P.palierActuel(ok), P.palierActuel(o));
  egal(PA.lienBases("P4", "DIV-INV"), null, "pas de lien vers B1 sans accord");
});
