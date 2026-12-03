/* Mission Maths — gen/bases.js
   Lot B (D102 à D105) : générateurs de la base B2, carrés et racines. Ils ne tirent que des nombres :
   l'exercice est construit, calculé et vérifié par MM.geo.construire (même déroulé que la révision G1 à G6).
     car   carré          1 : n² (n de 2 à 15)    2 : (−n)², −n² et −(−n), mêlés    3 : Δ = b² − 4ac, b négatif (ex. 2 du contrôle)
     rac   racine         1 : √ d'un carré parfait    2 : √ d'un non-carré, arrondi au centième (D105)
                          3 : √(a² + b²) pas à pas (carrés, somme, racine)    4 : √(a² + b²) d'un coup (RAC-SOM, D103)
   Bornes : carrés jusqu'à 15² = 225 (note du lot B, section E). */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function") { if (!MM.geo) require("../geo.js"); if (!MM.gen) require("./algebre.js"); }
  const GEO = MM.geo, GEN = MM.gen, M = MM.expr.MOINS;
  const fait = m => GEO.construire(m);
  const TRIPLETS = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [9, 12], [12, 9]];         // a² + b² ≤ 225
  const parfait = n => Number.isInteger(Math.sqrt(n));

  GEN.definir("car", { palier: "B2", niveaux: [1, 2, 3], tirer(niveau, rnd) {
    if (niveau === 1) return fait({ sorte: "bcalc", expr: rnd.entier(2, 15) + "²" });
    if (niveau === 2) {
      const r = rnd.suivant(), n = rnd.entier(2, 15);
      if (r < 0.4) return fait({ sorte: "bcalc", expr: "(" + M + n + ")²" });
      if (r < 0.8) return fait({ sorte: "bcalc", expr: M + n + "²" });
      return fait({ sorte: "bcalc", expr: M + "(" + M + rnd.entier(2, 30) + ")" });
    }
    const b = -rnd.entier(2, 15), a = rnd.choix([1, 1, 1, 2, 3, -1, -2]), c = rnd.nonNul(-12, 12);
    if (Math.abs(4 * a * c) > 200 || Math.abs(b * b - 4 * a * c) > 225) return null;
    return fait({ sorte: "delta", a, b, c });
  } });

  GEN.definir("rac", { palier: "B2", niveaux: [1, 2, 3, 4], tirer(niveau, rnd) {
    if (niveau === 1) { const r = rnd.entier(2, 15); return fait({ sorte: "brac", R: r * r }); }
    if (niveau === 2) { const R = rnd.entier(2, 99); if (parfait(R)) return null; return fait({ sorte: "brac", R, arrondi: true }); }
    if (niveau === 3) {
      const [a, b] = rnd.suivant() < 0.5 ? rnd.choix(TRIPLETS.slice(0, 6)) : [rnd.entier(1, 9), rnd.entier(1, 9)];
      if (a === b && a <= 2) return null;
      return fait({ sorte: "bsomme", somme: [a, b] });
    }
    const [a, b] = rnd.choix(TRIPLETS);
    return fait({ sorte: "brac", R: a * a + b * b, somme: [a, b] });
  } });

  /* B1 Fractions (D107 à D110).
     frac  1 : simplifier une fraction positive (12/16)    2 : avec un négatif (6/(−3), (−6)/(−3), (−8)/12)    3 : la pente (11 − 5)/(4 − 1)
     fdec  1 : fraction → décimal exact (1/4 = 0,25)       2 : non exact, au centième (4/3 ≈ 1,33)          3 : 4x = 1 → x = 1/4 (DIV-INV) */
  const pgcd = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
  const irred = (rnd, qmin, qmax) => { const q = rnd.entier(qmin, qmax), p = rnd.entier(1, 2 * q); return pgcd(p, q) === 1 ? [p, q] : null; };
  GEN.definir("frac", { palier: "B1", niveaux: [1, 2, 3], tirer(niveau, rnd) {
    if (niveau === 3) {                                                                  // pente entre deux points : (y₂ − y₁)/(x₂ − x₁)
      const x1 = rnd.entier(-6, 6), x2 = rnd.entier(-6, 6), y1 = rnd.entier(-9, 12), y2 = rnd.entier(-9, 12);
      if (x1 === x2 || y1 === y2) return null;
      const t = v => v < 0 ? "(" + M + (-v) + ")" : String(v);
      return fait({ sorte: "bfrac", haut: y2 + " " + M + " " + t(y1), bas: x2 + " " + M + " " + t(x1), forme: "pente" });
    }
    const pq = irred(rnd, 2, 9); if (!pq) return null;
    const k = rnd.entier(2, 9), [p, q] = pq;
    if (p * k > 100 || q * k > 100) return null;
    if (niveau === 1) return fait({ sorte: "bfrac", haut: p * k, bas: q * k });
    const r = rnd.suivant();
    return fait({ sorte: "bfrac", haut: r < 0.67 ? -p * k : p * k, bas: r < 0.34 || r >= 0.67 ? -q * k : q * k });
  } });
  GEN.definir("fdec", { palier: "B1", niveaux: [1, 2, 3], tirer(niveau, rnd) {
    if (niveau === 1) {
      const q = rnd.choix([2, 4, 5, 8, 10, 20, 25]), p = rnd.entier(1, 3 * q);
      if (pgcd(p, q) !== 1 || p > 100) return null;
      return fait({ sorte: "bfrac", haut: p, bas: q, forme: "decimal" });
    }
    if (niveau === 2) {
      const q = rnd.choix([3, 6, 7, 9, 11, 12]), p = rnd.entier(1, 3 * q);
      if (pgcd(p, q) !== 1) return null;
      return fait({ sorte: "bfrac", haut: p, bas: q, forme: "decimal" });
    }
    const a = rnd.entier(2, 12) * (rnd.suivant() < 0.25 ? -1 : 1), c = rnd.nonNul(-20, 20);
    if (c % a === 0) return null;                                                        // x fractionnaire, comme x = 1/4 au contrôle
    return fait({ sorte: "bequ", a, c });
  } });

  /* L'ex. 2 du contrôle (x² − 13x + 30 = 0) : son Δ, valeurs exactes (rejeu des tests). */
  GEN.definir("baseref", { palier: "T", niveaux: [1], tirer: () => fait({ sorte: "delta", a: 1, b: -13, c: 30 }) });

  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
