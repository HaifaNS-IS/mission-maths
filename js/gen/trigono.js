/* Mission Maths — gen/trigono.js
   Lot 5a : générateurs de P13. Ils ne tirent que des nombres, des noms et une orientation : l'exercice est construit, calculé et vérifié par MM.trigono.construire.
     rapport  1 : nommer les 3 côtés    2 : sin, cos, tan (3 côtés donnés)    3 : choisir sin, cos ou tan    4 : l'ex. 7 de la prof (hypoténuse d'abord)
     cote     1 : on multiplie (ex. 8)  2 : on divise (ex. 9)                 3 : puis un 2e côté (ex. 8)    4 : puis l'aire (ex. 9)
     angle    1 : rapport simple (0,6)  2 : rapport non exact                 3 : puis l'autre angle
   Orientations variées : sinon il apprend la position, pas la notion. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function") { if (!MM.trigono) require("../trigono.js"); if (!MM.gen) require("./algebre.js"); }
  const TG = MM.trigono, GEN = MM.gen;
  const TRIPLES = [["A", "B", "C"], ["D", "E", "F"], ["K", "L", "M"], ["M", "N", "P"], ["R", "S", "T"]], TOURS = [0, 90, 180, 270, 28, 152, 208, 332];
  const TRIPLETS = [[3, 4], [6, 8], [5, 12], [8, 15], [9, 12], [7, 24], [12, 16], [20, 21]];
  function base(rnd) { const l = rnd.choix(TRIPLES).slice(); for (let i = 2; i > 0; i--) { const j = rnd.entier(0, i); [l[i], l[j]] = [l[j], l[i]]; } return { noms: l, dessin: { tour: rnd.choix(TOURS), miroir: rnd.suivant() < 0.5 } }; }
  const angle = rnd => { let a; do a = rnd.entier(20, 70); while (a > 42 && a < 48); return a; };
  const fait = (rnd, m) => TG.construire(Object.assign(base(rnd), m));
  const paire = rnd => { const [a, b] = rnd.choix(TRIPLETS); return rnd.suivant() < 0.5 ? [a, b] : [b, a]; };
  /* Deux côtés pour trouver un angle entre 18° et 72° ; simple : le rapport tombe juste au centième. */
  function deuxCotes(rnd, simple) {
    const f = rnd.choix(["sin", "cos", "tan"]), [h, b] = TG.FORM[f], x = rnd.entier(3, 15), y = rnd.entier(3, 20);
    if (x === y || (f !== "tan" && x >= y)) return null;
    const q = x / y, a = (f === "tan" ? Math.atan(q) : f === "sin" ? Math.asin(q) : Math.acos(q)) * 180 / Math.PI, juste = Math.abs(q * 100 - Math.round(q * 100)) < 1e-9;
    if (a < 18 || a > 72 || Math.abs(a - 45) < 2 || juste !== simple) return null;
    return rnd.suivant() < 0.5 ? { [h]: x, [b]: y } : { [b]: y, [h]: x };
  }
  const HAUT = [["hyp", "opp"], ["hyp", "adj"], ["adj", "opp"]], BAS = [["opp", "hyp"], ["adj", "hyp"], ["opp", "adj"]];
  const unCote = (rnd, l) => { const [connu, cherche] = rnd.choix(l); return { connu, cherche, v: rnd.entier(3, 20), angle: angle(rnd) }; };

  GEN.definir("rapport", { palier: "P13", niveaux: [1, 2, 3, 4], tirer(niveau, rnd) {
    if (niveau === 1) return fait(rnd, { sorte: "nommer", theta: angle(rnd) });
    if (niveau === 3) { if (rnd.suivant() < 0.65) return fait(rnd, Object.assign({ sorte: "choisir" }, unCote(rnd, HAUT.concat(BAS)))); const c = deuxCotes(rnd, rnd.suivant() < 0.4); return c && fait(rnd, { sorte: "choisir", cherche: "angle", cotes: c }); }
    const [opp, adj] = paire(rnd);
    return fait(rnd, { sorte: "valeurs", opp, adj, pyth: niveau === 4 });
  } });
  GEN.definir("cote", { palier: "P13", niveaux: [1, 2, 3, 4], tirer(niveau, rnd) {
    if (niveau < 3) return fait(rnd, Object.assign({ sorte: "cote" }, unCote(rnd, niveau === 1 ? HAUT : BAS)));
    if (niveau === 3) return fait(rnd, Object.assign({ sorte: "cote", suite: "cote" }, unCote(rnd, HAUT.slice(0, 2))));
    return fait(rnd, Object.assign({ sorte: "cote", suite: "aire" }, unCote(rnd, [["opp", "adj"], ["adj", "opp"]])));
  } });
  GEN.definir("angle", { palier: "P13", niveaux: [1, 2, 3], tirer(niveau, rnd) {
    const c = deuxCotes(rnd, niveau === 1 || (niveau === 3 && rnd.suivant() < 0.4));
    return c && fait(rnd, { sorte: "angle", cotes: c, autre: niveau === 3 });
  } });

  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
