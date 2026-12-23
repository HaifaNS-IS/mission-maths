/* Mission Maths — geo.js
   Lot express du 29/11 : géométrie analytique et Pythagore, au format des fiches de la prof.
     G1 distance   AB² = (x₂ − x₁)² + (y₂ − y₁)², puis AB = √… (valeur exacte ou arrondie au centième)
     G2 milieu     xM = (x₁ + x₂) ÷ 2, puis yM
     G3 droite     m = (y₂ − y₁) ÷ (x₂ − x₁), puis y − y₁ = m(x − x₁) jusqu'à y = mx + b
     G4 axes       x = 0 → y ; y = 0 → l'équation en x
     G5 combiné    triangle isocèle ou segment : longueurs, milieu, médiane, équation
     G6 Pythagore  hypoténuse² = côté² + côté² (ou côté² = hypoténuse² − côté²), puis √
   Lot B (D102 à D105) : la base B2, carrés et racines, sur le même déroulé.
     calcul        un calcul avec des carrés, écrit tel quel : (−7)², −7², −(−13), Δ = (−13)² − 4 × 1 × 30, 3² + 4²
     racine        bases : √49, √41 arrondi au centième (D105), √(3² + 4²) d'un coup (RAC-SOM, D103)
   Lot B, B1 (D107 à D110) : la sorte « calcul » (champ « rendu ») sait aussi finir sur une fraction simplifiée, un décimal, une pente ou une solution x.
     forme fraction  12/16 → 3/4 (le décimal ne suffit pas)    forme decimal  1/4 → 0,25 ; 4/3 ≈ 1,33
     forme pente     (11 − 5)/(4 − 1) → 2, ou 4/3, ou 1,33       forme solution 4x = 1 → x = 1/4 ou 0,25 (DIV-INV)
   Lot 5b, P12 (note du lot 5, section 12) : Pythagore avec un triangle dessiné. Deux modèles : « hypotenuse » (quel côté ?) et « triangle » (calculer un côté).
     hypo          l'hypoténuse, à toucher parmi les 3 côtés (guidé seulement dans « triangle »)
     racine        champ « tri » : √41 est juste mais pas fini, l'arrondi au centième termine ; « = » ou « ≈ » selon SA valeur
   Même interface que MM.second (P5) : la page déroule les étapes de la même façon (et.p5).
   Règle centrale : chaque étape est jugée à partir des valeurs DE L'ÉLÈVE (pas de double pénalité).
   Rien n'est écrit à la main : chaque bonne valeur et chaque réponse fausse est calculée. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function") { if (!MM.second) require("./second.js"); if (!MM.triangle) require("./triangle.js"); }
  const E = MM.expr, N = MM.nombres, T = MM.etapes, F = MM.F, MOINS = E.MOINS, S2 = MM.second;
  const ecr = S2.ecr;
  const par = v => F(v).signe() < 0 ? "(" + ecr(v) + ")" : ecr(v);
  const CENT = F("0.005");
  const proche = (v, x, tol) => F(v).moins(F(x)).abs().cmp(tol || CENT) <= 0;
  const auCentieme = N.auCentieme, estFraction = N.estFraction, fractionFinie = N.fractionFinie;      // 4/3 est fini, 2/4 reste à simplifier
  const decimalExact = v => auCentieme(v) || !!F(v).decimal();
  /* Une valeur en fraction, comme sur la copie : 3/4, −2/3, 2 (et non 0,75). */
  const fracTxt = v => { v = F(v); return v.estEntier() ? ecr(v) : (v.signe() < 0 ? MOINS : "") + v.abs().texte(); };
  const pgcd = (a, b) => { a = Math.round(a); b = Math.round(b); while (b) [a, b] = [b, a % b]; return a; };
  /* Un coefficient devant x ou devant une parenthèse : 2, −2, 0,5, (4/3). */
  const coef = v => { v = F(v); return v.estEntier() || v.decimal() ? ecr(v) : "(" + ecr(v) + ")"; };
  /* « mx + b » : 0,5x + 0,5 ; −x ; (4/3)x ; 12 */
  function affine(m, b) {
    m = F(m); b = F(b);
    let t = m.estNul() ? "" : m.egal(1) ? "x" : m.egal(-1) ? MOINS + "x" : coef(m) + "x";
    if (b.estNul()) return t || "0";
    if (!t) return ecr(b);
    return t + (b.signe() < 0 ? " " + MOINS + " " + ecr(b.abs()) : " + " + ecr(b));
  }
  const point = (nom, p) => nom + "(" + (p.every(v => F(v).estEntier()) ? ecr(p[0]) + ", " + ecr(p[1]) : ecr(p[0]) + " ; " + ecr(p[1])) + ")";

  /* ---------- les sortes d'étapes ---------- */
  const SORTES = {
    carres: { type: "nombre", forme: "nombre", multi: true, consigne: "Remplace dans (x₂ − x₁)² + (y₂ − y₁)², puis calcule.",
      indice: "Un écart négatif se met entre parenthèses avant le carré : son carré est positif." },
    pyth: { type: "nombre", forme: "nombre", multi: true, consigne: "Écris l'égalité de Pythagore avec tes nombres, puis calcule.",
      indice: "L'hypoténuse est en face de l'angle droit : c'est le côté le plus long." },
    racine: { type: "racine", simple: true, consigne: "Prends la racine carrée : valeur exacte (√…) ou arrondie au centième.",
      indice: "Si le nombre est un carré parfait (25, 100…), donne le nombre entier." },
    milieu: { type: "nombre", forme: "nombre", multi: true, consigne: "Remplace dans (x₁ + x₂) ÷ 2, puis calcule.",            // pour yM : (y₁ + y₂) ÷ 2, voir etape()
      indice: "Le milieu, c'est la moyenne : on additionne, puis on divise par 2." },
    pente: { type: "nombre", forme: "nombre", multi: true, consigne: "Remplace dans (y₂ − y₁) ÷ (x₂ − x₁), puis calcule.",
      indice: "Le même point en premier, en haut et en bas." },
    droite: { type: "droite", simple: true, consigne: "Écris y − y₁ = m(x − x₁) avec tes nombres, puis isole y : y = mx + b.",
      indice: "Remplace x₁, y₁ et m. Développe, puis fais passer le nombre de l'autre côté." },
    axeY: { type: "nombre", forme: "nombre", multi: true, consigne: "Sur l'axe des ordonnées, x = 0 : remplace x par 0.",
      indice: "m × 0 vaut 0." },
    axeX: { type: "equation", forme: "solution", consigne: "Sur l'axe des abscisses, y = 0 : résous l'équation.",
      indice: "Fais passer le nombre de l'autre côté, puis divise par le nombre devant x." },
    hypo: { type: "choix", simple: true, consigne: "Touche le nom du côté.",
      indice: "Pose le doigt sur l'angle droit : l'hypoténuse est en face. Elle ne le touche jamais." },
    calcul: { type: "nombre", forme: "nombre", multi: true, consigne: "Calcule : les carrés d'abord, puis les produits, puis le reste.",
      indice: "Un négatif au carré s'écrit entre parenthèses : son carré est positif." }
  };
  const etape = spec => Object.assign({ p5: true, geo: true, voirPrefixe: !!spec.prefixe }, SORTES[spec.sorte], spec.sorte === "milieu" && spec.axe === "y" ? { consigne: "Remplace dans (y₁ + y₂) ÷ 2, puis calcule." } : null, spec);

  /* ---------- l'état : SES valeurs (clés exactes) et les points (le milieu M devient le sien) ---------- */
  const clone = o => JSON.parse(JSON.stringify(o));
  function etatInitial(exo) { return { points: clone(exo.points), v: {} }; }
  const pt = (s, nom) => s.points[nom].map(F);
  // la base ne garde pas une table vide : après « Reprendre », s.v peut manquer (recette du 25/11)
  const valeurDe = (s, exo, id) => s.v && s.v[id] != null ? F(s.v[id]) : exo ? F(exo.valeurs[id]) : null;

  /* ---------- le chemin : toutes les étapes du plan (pas de chemin qui change, sauf les valeurs) ---------- */
  function etapes(exo, mode, etat) {
    etat = etat || etatInitial(exo);
    return exo.plan.filter(sp => mode === "guide" || !sp.guideSeul).map(sp => {
      const e = etape(sp);
      if (e.sorte === "racine" && e.tri) { const R = valeurDe(etat, exo, e.de); e.prefixe = e.cote + (R && R.signe() > 0 && !R.racine() ? " ≈ " : " = "); }      // P12 : selon SA valeur
      e.attendu = attenduTexte(e, etat, exo); return e; });
  }
  /* « AC ≈ 6,40 », mais « AC = √41 » : la valeur exacte s'écrit avec un signe égal. */
  const prefixeDe = (e, ecrit) => e.tri && /^√/.test(ecrit) ? e.prefixe.replace("≈", "=") : e.prefixe || "";
  /* Une valeur arrondie ne s'écrit jamais avec un signe égal : « m ≈ −0,67 ». */
  const environ = p => String(p || "").replace(/ = $/, " ≈ ");
  /* La valeur attendue d'une étape de calcul (Fraction), à partir de son état. */
  function attenduValeur(e, s, exo) {
    if (e.sorte === "carres") { const p = pt(s, e.P), q = pt(s, e.Q), dx = q[0].moins(p[0]), dy = q[1].moins(p[1]); return dx.fois(dx).plus(dy.fois(dy)); }
    if (e.sorte === "pyth") { const a = F(e.a), b = F(e.b); return e.hyp ? a.fois(a).plus(b.fois(b)) : a.fois(a).moins(b.fois(b)); }
    if (e.sorte === "racine") { const R = valeurDe(s, exo, e.de); return R && R.signe() >= 0 ? R.racine() : null; }
    if (e.sorte === "milieu") { const i = e.axe === "x" ? 0 : 1; return pt(s, e.P)[i].plus(pt(s, e.Q)[i]).sur(2); }
    if (e.sorte === "pente") { const p = pt(s, e.P), q = pt(s, e.Q); return q[1].moins(p[1]).sur(q[0].moins(p[0])); }
    if (e.sorte === "axeY") return F(e.b);
    if (e.sorte === "axeX") return F(e.b).oppose().sur(F(e.m));
    if (e.sorte === "calcul") return N.valeur(E.arbre(e.expr));
    return null;
  }
  const penteDe = (e, s, exo) => valeurDe(s, exo, e.de);
  function droiteAttendue(e, s, exo) {              // y = m x + b, avec SA pente et le point P
    const m = penteDe(e, s, exo), p = pt(s, e.P);
    return { m, b: p[1].moins(m.fois(p[0])) };
  }
  /* Les autres écritures justes de la droite (Q8) : avec SA pente et le 2e point ; et la vraie droite, quand SA pente est le bon arrondi (−0,67 pour −2/3) :
     il calcule b avec la valeur exacte (−1,33) ou avec sa pente arrondie (−1,32), les deux se valent. */
  function droitesAcceptees(e, s, exo, att) {
    const sp = exo.plan.find(p => p.id === e.de), out = []; if (!sp) return out;
    const p = pt(s, sp.P), q = pt(s, sp.Q), vraie = q[1].moins(p[1]).sur(q[0].moins(p[0]));
    if (vraie.egal(att.m)) return out;
    out.push(coefsDe(att.m, q[1].moins(att.m.fois(q[0]))));
    if (!auCentieme(vraie) && proche(att.m, vraie)) out.push(coefsDe(vraie, p[1].moins(vraie.fois(p[0]))));
    return out;
  }
  function attenduTexte(e, s, exo) {
    if (e.sorte === "droite") { const d = droiteAttendue(e, s, exo); return "y = " + affine(d.m, d.b); }
    if (e.sorte === "hypo") return e.cote;
    if (e.sorte === "racine") { const R = valeurDe(s, exo, e.de); return e.arrondi && R && R.signe() > 0 && !R.racine() ? centiemeTexte(arrondi(R)) : racineTexte(R); }      // arrondi demandé (B2, P12) : la ligne attendue est l'arrondi
    if (e.sorte === "axeX") { const v = attenduValeur(e, s, exo); return "x = " + ecr(v); }
    const v = attenduValeur(e, s, exo);
    return v == null ? "" : e.rendu ? renduTexte(e, v) : ecr(v);
  }
  /* B1 (corrigé au lot 5b) : la valeur dans la forme demandée, celle que l'app accepte. « Simplifie 8/16 » : 1/2, et non 0,5 ; « en décimal » : 0,5, ou 1,33 pour 4/3. */
  const renduTexte = (e, v) => e.rendu !== "decimal" ? fracTxt(v) : decimalExact(v) ? ecr(v) : centiemeTexte(N.centieme(v));
  /* La ligne qui termine une étape de calcul, celle qu'il recopie à la 5e erreur : toujours acceptée telle quelle (Q4 : « 5 ÷ 2 » ne l'était pas). */
  const finTexte = (e, v) => e.rendu ? renduTexte(e, v) : ecr(v);
  /* √25 = 5 ; √41 ≈ 6,4 → « √41 » (valeur exacte) ; l'arrondi au centième est aussi accepté. */
  function arrondi(R) { R = F(R); const x = Math.round(Math.sqrt(R.approx()) * 100) / 100; return F(x.toFixed(2)); }
  function racineTexte(R) { if (R == null || F(R).signe() < 0) return ""; const r = F(R).racine(); return r ? ecr(r) : "√" + ecr(R); }
  const centiemeTexte = v => { const t = ecr(v); return /,\d$/.test(t) ? t + "0" : /,/.test(t) ? t : t + ",00"; };

  /* La ligne de départ d'une étape : la formule, remplacée avec SES valeurs. */
  function departEtape(e, s, exo) {
    if (e.sorte === "carres") {
      const p = pt(s, e.P), q = pt(s, e.Q);
      return "(" + ecr(q[0]) + " " + MOINS + " " + par(p[0]) + ")² + (" + ecr(q[1]) + " " + MOINS + " " + par(p[1]) + ")²";
    }
    if (e.sorte === "pyth") return ecr(e.a) + "² " + (e.hyp ? "+" : MOINS) + " " + ecr(e.b) + "²";
    if (e.sorte === "milieu") { const i = e.axe === "x" ? 0 : 1; return "(" + ecr(pt(s, e.P)[i]) + " + " + par(pt(s, e.Q)[i]) + ") ÷ 2"; }
    if (e.sorte === "pente") { const p = pt(s, e.P), q = pt(s, e.Q); return "(" + ecr(q[1]) + " " + MOINS + " " + par(p[1]) + ") ÷ (" + ecr(q[0]) + " " + MOINS + " " + par(p[0]) + ")"; }
    if (e.sorte === "axeY") { const b = F(e.b); return ecr(e.m) + " × 0 " + (b.signe() < 0 ? MOINS + " " + ecr(b.abs()) : "+ " + ecr(b)); }
    if (e.sorte === "axeX") return "0 = " + affine(e.m, e.b);
    if (e.sorte === "droite") { const m = penteDe(e, s, exo), p = pt(s, e.P); return "y " + MOINS + " " + par(p[1]) + " = " + coef(m) + "(x " + MOINS + " " + par(p[0]) + ")"; }
    if (e.sorte === "calcul") return e.expr;
    return null;
  }
  /* La ligne de départ, lue comme la page la lit (nombre, équation, ou texte pour la droite). */
  function lireDepart(e, s, exo) {
    const d = departEtape(e, s, exo);
    if (d == null) return null;
    return e.type === "equation" ? E.lireEquation(d) : e.type === "droite" || e.type === "racine" ? d : E.arbre(d);
  }

  /* ---------- erreurs types, à la première ligne d'une étape de calcul (calculées) ---------- */
  function candidats(e, s, exo) {
    // une même valeur fausse ne garde que sa première lecture (6 et 8 : 8² − 6² = 2 × 6 + 2 × 8 = 28, HYPO l'emporte)
    const out = [], aj = (code, valeur, detail) => { if (valeur && !out.some(k => k.valeur.egal(F(valeur)))) out.push({ code, valeur: F(valeur), detail: Object.assign({ geo: true }, detail) }); };
    const bon = attenduValeur(e, s, exo);
    if (e.sorte === "carres") {
      const p = pt(s, e.P), q = pt(s, e.Q), dx = q[0].moins(p[0]), dy = q[1].moins(p[1]), sx = q[0].plus(p[0]), sy = q[1].plus(p[1]);
      // « 4 − (−2) » écrit « 4 − 2 » : le moins d'un nombre négatif perdu, sur un écart ou sur les deux
      const ex = p[0].signe() < 0 ? [dx, sx] : [dx], ey = p[1].signe() < 0 ? [dy, sy] : [dy];
      for (const a of ex) for (const b of ey) if (a !== dx || b !== dy) aj(null, a.fois(a).plus(b.fois(b)), { sorte: "moinsMoins" });
      aj(null, dx.plus(dy), { sorte: "sansCarre" });
      aj(null, sx.fois(sx).plus(sy.fois(sy)), { sorte: "somme" });
      if (dx.signe() < 0 || dy.signe() < 0) aj("SIG-REL", dx.fois(dx).fois(dx.signe() < 0 ? -1 : 1).plus(dy.fois(dy).fois(dy.signe() < 0 ? -1 : 1)), { sorte: "carre-neg" });
      aj("CALC", dx.fois(2).plus(dy.fois(2)), { sorte: "carre2" });
    } else if (e.sorte === "pyth") {
      const a = F(e.a), b = F(e.b);
      aj("HYPO", e.hyp ? a.fois(a).moins(b.fois(b)).abs() : a.fois(a).plus(b.fois(b)), { sorte: "hypo", hyp: !!e.hyp });
      if (e.tri && e.hyp) aj("HYPO", a.fois(a).moins(b.fois(b)).abs().oppose(), { sorte: "hypo", hyp: true });       // 6² − 8², dans l'autre ordre
      if (!e.hyp) aj(null, b.fois(b).moins(a.fois(a)), { sorte: "ordreHyp" });
      aj(null, e.hyp ? a.plus(b) : a.moins(b), { sorte: "sansCarreP" });
      aj("CALC", e.hyp ? a.fois(2).plus(b.fois(2)) : a.fois(2).moins(b.fois(2)), { sorte: "carre2" });
    } else if (e.sorte === "milieu") {
      const i = e.axe === "x" ? 0 : 1, a = pt(s, e.P)[i], b = pt(s, e.Q)[i];
      aj(null, a.plus(b), { sorte: "sansDeux" });
      aj(null, b.moins(a).sur(2), { sorte: "diff" });
      aj(null, a.moins(b).sur(2), { sorte: "diff" });
    } else if (e.sorte === "pente") {
      const p = pt(s, e.P), q = pt(s, e.Q), dy = q[1].moins(p[1]), dx = q[0].moins(p[0]);
      if (!dy.estNul()) aj(null, dx.sur(dy), { sorte: "inverse" });
      aj("PENTE-ORD", dy.oppose().sur(dx), { sorte: "ordre" });
      const sx = q[0].plus(p[0]), sy = q[1].plus(p[1]);
      if (p[1].signe() < 0 && !sx.estNul()) aj(null, sy.sur(dx), { sorte: "moinsMoins" });
      if (p[0].signe() < 0 && !sx.estNul()) aj(null, dy.sur(sx), { sorte: "moinsMoins" });
    } else if (e.sorte === "axeY") {
      if (!F(e.m).estNul()) aj("AXE-INV", F(e.b).oppose().sur(F(e.m)), { sorte: "axeInv", axe: "y" });
      aj(null, F(e.m).plus(F(e.b)), { sorte: "remplace0" });
    } else if (e.sorte === "calcul") {
      // B2 : le carré d'un négatif rendu négatif, −7² lu (−7)², −(−13) lu −13 (DELTA-SQ) ; le carré pris pour « fois 2 » (CALC)
      const n0 = E.arbre(e.expr), v0 = N.valeur(n0), P = N.plats(n0);
      P.forEach((p, i) => {
        if (p.n.t !== "pow" || p.n.n !== 2) return;
        const base = N.valeur(p.n.a), c = N.valeurTerme(p), carre = N.ecrire(p.n);
        if (base.signe() < 0) aj("DELTA-SQ", v0.moins(c).moins(c), { sorte: "carreNeg", carre });
        else if (i === 0 && n0.t === "neg" && P.length === 1) aj("DELTA-SQ", v0.oppose(), { sorte: "moinsCarre", carre });
        else if (n0.t === "pow") aj("SIG-REL", v0.oppose(), { sorte: "signeCarre" });       // 9² = −81 ; avant « fois 2 » : pour 2², −4 est un signe perdu (U3)
        for (const f of [base.abs().fois(2), base.abs().fois(2).oppose()]) aj("CALC", v0.moins(c).plus(f.fois(p.s)), { sorte: "carre2", carre, base: base.cle() });
      });
      if (n0.t === "neg" && P.length === 1 && P[0].sorte === "nombre" && P[0].op === MOINS + MOINS) aj("DELTA-SQ", v0.oppose(), { sorte: "moinsb" });
      if (e.frac) {                                                                   // B1 : haut / bas
        const h = F(e.frac[0]), b = F(e.frac[1]), v = h.sur(b);
        if (e.rendu === "solution") {                                                 // a x = c → x = c / a
          if (!b.estNul()) aj("DIV-INV", h.sur(b), { sorte: "divInv" });               // frac = [a, c] : 4x = 1 → x = 4
          aj(null, b.moins(h), { sorte: "soustrait" });                                // 4x = 1 → x = 1 − 4
        } else {
          if (!h.estNul()) aj(null, b.sur(h), { sorte: "inverseF" });
          const g = pgcd(Math.abs(h.approx()), Math.abs(b.approx()));
          for (let d = 2; d <= g; d++) if (g % d === 0) { aj(null, h.sur(d).sur(b), { sorte: "unCote" }); aj(null, h.sur(b.sur(d)), { sorte: "unCote" }); }
          if (e.rendu === "decimal" && h.signe() > 0 && b.signe() > 0) aj(null, F(ecr(h) + "." + ecr(b)), { sorte: "virgule" });
        }
        // le signe d'une fraction (6/(−3) lu 2) : SIG-REL, donné par le moteur des nombres (D107)
      }
      if (P.length >= 2 && P.every(p => p.n.t === "pow")) aj(null, P.reduce((t, p) => t.plus(N.valeur(p.n.a).fois(p.s)), F(0)), { sorte: "sansCarreB" });
    }
    return out.filter(k => !(bon && k.valeur.egal(bon)));
  }

  /* ---------- jugement d'une étape ---------- */
  const illisible = message => ({ statut: "illisible", message });
  const SUITE = { nombre: "C'est juste. Continue jusqu'à un seul nombre.", droite: "C'est juste. Continue jusqu'à y = mx + b.", equation: "C'est juste. Continue jusqu'à x = …" };
  function verdict(e, statut, o) {
    const v = Object.assign({ statut, code: null, diag: null, fin: true }, o, { nu: o.ecrit || "", saisie: (o.approche ? environ(prefixeDe(e, o.ecrit || "")) : prefixeDe(e, o.ecrit || "")) + (o.ecrit || "") });
    v.ecrit = v.saisie;                                                             // la ligne s'affiche avec son nom : « AB² = 16 + 9 »
    if (statut === "incomplet" && !v.message) v.message = SUITE[e.type] || SUITE.nombre;
    const CAT = MM.diag.CATALOGUE;
    if (statut === "faux" && v.precision && v.code && CAT[v.code]) v.precision = CAT[v.code].nom + " : " + v.precision;
    return v;
  }
  function juger(e, s, prev, premiere, entree, exo) {
    if (e.sorte === "droite") return jugerDroite(e, s, prev, premiere, entree, exo);
    if (e.sorte === "axeX") return jugerAxeX(e, s, prev, entree);
    if (e.sorte === "hypo") return jugerHypo(e, entree);
    const t = sansPrefixe(e, entree);
    if (e.sorte === "racine") return jugerRacine(e, s, t, exo);
    if (/[a-zA-Zα-ωΔ]/.test(t)) return illisible("Ici, écris seulement des nombres et des opérations" + (e.prefixe ? " : le calcul de " + e.prefixe.replace(/\s*[=≈]\s*$/, "") + "." : "."));
    const v = jugerCalcul(e, s, prev, premiere, t, exo);
    // axe des ordonnées, « y = 0 » : même confusion d'axes que « x = 0 » sur l'autre (R9), et non une erreur de calcul
    if (e.sorte === "axeY" && v.statut === "faux" && v.valeur != null && F(v.valeur).estNul()) return verdict(e, "faux", { ecrit: v.ecrit, ast: v.ast, valeur: v.valeur, attendu: v.attendu, fin: v.fin, code: "AXE-INV", diag: { geo: true, code: "AXE-INV", detail: { geo: true, sorte: "axeInv", axe: "y" } }, precision: "y = " + ecr(F(e.b)) + " attendu, pas y = 0" });
    return v;
  }
  /* Recopie du nom écrit devant le champ (« AB² = », « d = », « xM = », « m = », « y = ») : il est accepté et retiré (recette du 25/11). */
  const norme = t => String(t == null ? "" : t).replace(/\s+/g, "").replace(/_/g, "").replace(/\^2/g, "²");
  function sansPrefixe(e, texte) {
    const t = norme(texte), nom = norme(e.prefixe || "").replace(/[=≈]$/, "");
    const noms = [nom].concat(e.sorte === "racine" ? ["d"] : e.sorte === "carres" ? ["d²"] : []).filter(Boolean);
    for (const n of noms) if (t.toLowerCase().startsWith(n.toLowerCase()) && /^[=≈]/.test(t.slice(n.length))) return t.slice(n.length + 1);
    return String(texte == null ? "" : texte).replace(/^\s*[=≈]\s*/, "");                      // « ≈ 6,40 », le signe recopié avec la réponse
  }
  /* P12 : l'hypoténuse, touchée parmi les trois côtés. */
  function jugerHypo(e, texte) {
    const mot = e.choix.find(c => c.toLowerCase() === String(texte == null ? "" : texte).trim().toLowerCase());
    if (!mot) return illisible("Touche un des trois côtés.");
    const o = { ecrit: mot, valeur: mot, ast: mot, attendu: e.cote };
    return mot === e.cote ? verdict(e, "juste", o) : verdict(e, "faux", Object.assign(o, { code: "HYPO", diag: { geo: true, code: "HYPO", detail: { geo: true, sorte: "hypoChoix" } }, precision: e.cote + " attendu, pas " + mot }));
  }
  const precisionNombre = (e, bon, faux) => (e.prefixe || "") + (bon != null ? e.rendu ? renduTexte(e, bon) : ecr(bon) : "?") + " attendu, pas " + ecr(faux);

  /* Les lignes de calcul (carrés, Pythagore, milieu, pente, x = 0). La 1re vaut la formule remplacée ; les suivantes, sa ligne d'avant. */
  function jugerCalcul(e, s, prev, premiere, texte, exo) {
    const lu = N.lire(texte);
    if (!lu.ok) return illisible(lu.message);
    const cur = lu.ast, v = lu.valeur, ecrit = S2.ecrireLigne(cur);
    const finiF = N.FORMES.nombre(cur) || fractionFinie(cur);                          // un nombre, ou une fraction irréductible
    const fini = e.rendu ? finiF : N.FORMES.nombre(cur) || (e.sorte === "pente" && fractionFinie(cur));
    const o = { ecrit, valeur: v.cle(), ast: cur, fin: fini };
    const arrondiOk = e.sorte === "pente" || e.rendu === "pente" || e.rendu === "decimal" || e.rendu === "solution";
    // arrondi au centième permis dès que la valeur ne tient pas en 2 décimales : 4/3 → 1,33, et −0,875 → −0,88 (Q12)
    const pente = (x) => arrondiOk && fini && !v.egal(x) && !auCentieme(x) && auCentieme(v) && proche(v, x);
    // B1 (D108) : la forme demandée. Une valeur juste dans une autre forme reste « à terminer », avec un message clair.
    const forme = (x) => {
      if (!e.rendu || !v.egal(x)) return null;
      const dec = N.FORMES.nombre(cur) && !v.estEntier();
      if (e.rendu === "fraction" && dec) return verdict(e, "incomplet", Object.assign(o, { fin: false, message: "C'est juste en décimal. Ici, écris la fraction simplifiée." }));
      if (e.rendu === "decimal" && !v.estEntier() && !N.FORMES.nombre(cur)) return verdict(e, "incomplet", Object.assign(o, { fin: false, message: decimalExact(x) ? "C'est juste. Maintenant, écris-le en nombre décimal." : "C'est juste. Maintenant, en décimal : à la calculatrice, arrondi au centième." }));
      if (!finiF) return verdict(e, "incomplet", Object.assign(o, { fin: false, message: estFraction(cur) ? "C'est juste. Termine : simplifie, et mets le signe moins devant la fraction." : SUITE.nombre }));
      return verdict(e, "juste", o);
    };
    if (!premiere && prev) {
      const v0 = N.valeur(prev);
      o.attendu = o.final = finTexte(e, v0);
      const f0 = forme(v0); if (f0) return f0;
      if (v.egal(v0) || pente(v0)) return verdict(e, fini ? "juste" : "incomplet", Object.assign(o, { approche: pente(v0) }));
      const d = carre(prev, cur, e) || N.diagnostiquer(prev, cur), etapeSuivante = N.FORMES.nombre(cur) || e.rendu ? null : N.prochaine(prev, N.formeAtteinte(cur) || "nombre");
      return verdict(e, "faux", Object.assign(o, { code: d.code || null, diag: d, attendu: etapeSuivante || o.attendu, precision: precisionNombre(e, v0, v) }));
    }
    const bon = attenduValeur(e, s, exo);
    o.attendu = o.final = finTexte(e, bon);
    const f1 = forme(bon); if (f1) return f1;
    if (v.egal(bon) || pente(bon)) return verdict(e, fini ? "juste" : "incomplet", Object.assign(o, { approche: pente(bon) }));
    // B1 : 4/3 arrondi de travers (1,3 ; 1,34 ; 1,333)
    if (arrondiOk && e.rendu && N.FORMES.nombre(cur) && !auCentieme(bon) && proche(v, bon, F("0.05"))) return verdict(e, "faux", Object.assign(o, { diag: { geo: true, code: null, detail: { geo: true, sorte: "arrondiF" } }, precision: precisionNombre(e, bon, v) }));
    // pente 4/3 arrondie de travers (1,3 ; 1,34) : c'est l'arrondi qui coince, pas le calcul
    if (e.sorte === "pente" && fini && !auCentieme(bon) && proche(v, bon, F("0.05"))) return verdict(e, "faux", Object.assign(o, { diag: { geo: true, code: null, detail: { geo: true, sorte: "arrondiM" } }, precision: precisionNombre(e, bon, v) }));
    // ordre : les codes de géométrie, puis ceux du moteur des nombres (signe, priorités, calcul), puis les sortes sans code
    // une erreur de géométrie reconnue (pente à l'envers, ÷ 2 oublié…) est plus précise qu'une « erreur de calcul »
    const ks = candidats(e, s, exo).filter(k => v.egal(k.valeur)), k = ks.find(x => x.code) || ks[0];
    let d = k ? { geo: true, code: k.code, detail: k.detail } : null;
    const n = !d && prev ? carre(prev, cur, e) || N.diagnostiquer(prev, cur) : null;
    if (n && n.code) d = n;
    if (!d && n && n.detail && n.detail.sorte !== "inconnu" && n.detail.sorte !== "compte") d = n;
    if (!d) d = { geo: true, code: null, detail: { geo: true, sorte: "remplace", etape: e.sorte } };
    return verdict(e, "faux", Object.assign(o, { code: d.code || null, diag: d, precision: precisionNombre(e, bon, v) }));
  }
  /* Sur une ligne d'avant qui contient un carré : un carré d'un négatif rendu négatif (SIG-REL ; DELTA-SQ en B2), ou « fois 2 » (CALC). */
  function carre(prev, cur, e) {
    const P = N.plats(prev), v0 = N.valeur(prev), v = N.valeur(cur);
    for (const p of P) {
      if (p.n.t !== "pow" || p.n.n !== 2) continue;
      const base = N.valeur(p.n.a), c = N.valeurTerme(p), sansLui = v0.moins(c);
      if (base.signe() < 0 && v.egal(v0.moins(c).moins(c))) return e && e.sorte === "calcul" ? { geo: true, code: "DELTA-SQ", detail: { geo: true, sorte: "carreNeg", carre: N.ecrire(p.n) } }
        : { geo: true, code: "SIG-REL", detail: { geo: true, sorte: "carre-neg", carre: N.ecrire(p.n) } };
      for (const f of [base.fois(2), base.fois(2).oppose()]) if (v.egal(sansLui.plus(f.fois(p.s)))) return { geo: true, code: "CALC", detail: { geo: true, sorte: "carre2", carre: N.ecrire(p.n), base: base.cle() } };
    }
    return null;
  }

  /* d = √R : « √41 » (exact), « 6,4 » ou « 6,40 » (au centième), « 5 » si R est un carré parfait. « √25 » : juste, à terminer. */
  function jugerRacine(e, s, texte, exo) {
    const t = String(texte == null ? "" : texte).replace(/\s+/g, "");
    if (!t) return illisible(e.bases ? "Écris la racine : un nombre." : "Écris la longueur : √… ou un nombre.");
    // « √41 ≈ 6,40 » ou « √25 = 5 », comme dans le corrigé : chaque morceau est jugé ; juste seulement si les deux le sont
    const deux = /^(√[^=≈]+)([=≈])([^=≈]+)$/.exec(t);
    if (deux) {
      const a = jugerRacine(e, s, deux[1], exo), b = jugerRacine(e, s, deux[3], exo);
      if (a.statut === "illisible") return a;
      if (b.statut === "illisible") return b;
      const ecrit = a.nu + " " + deux[2] + " " + b.nu, tout = prefixeDe(e, ecrit) + ecrit;
      const pire = a.statut === "faux" ? a : b.statut === "faux" ? b : null;
      if (pire) return Object.assign({}, pire, { ecrit: tout, saisie: tout, ast: ecrit });
      return verdict(e, "juste", { ecrit, ast: ecrit, valeur: b.valeur, attendu: a.attendu, fin: true });
    }
    const R = valeurDe(s, exo, e.de), r = R && R.signe() >= 0 ? R.racine() : null;
    const o = { attendu: attenduTexte(e, s, exo), fin: true };
    if (/^√/.test(t)) {
      const lu = N.lire(t.slice(1));
      if (!lu.ok) return illisible(lu.message);
      const ecrit = "√" + (N.FORMES.nombre(lu.ast) ? ecr(lu.valeur) : "(" + N.ecrire(lu.ast) + ")");
      Object.assign(o, { ecrit, ast: ecrit, valeur: "√" + lu.valeur.cle() });
      if (R && R.signe() < 0) return verdict(e, "juste", o);                          // son carré est négatif : aucune racine n'existe, « √8 » n'est pas une 2e faute (comme « 2,83 »)
      if (R && lu.valeur.egal(R)) {
        if (r) return verdict(e, "incomplet", Object.assign(o, { fin: false, message: "C'est juste. " + ecr(R) + " est un carré parfait : termine le calcul." }));
        // D105 (B2), D122 (P12) : la racine d'un non-carré se termine par l'arrondi au centième, à la calculatrice
        if (e.arrondi) return verdict(e, "incomplet", Object.assign(o, { fin: false, message: "C'est juste. Maintenant, à la calculatrice : la valeur arrondie au centième." }));
        return verdict(e, "juste", o);
      }
      const d = { geo: true, code: null, detail: { geo: true, sorte: "sousRacine", R: R ? R.cle() : null, enonce: !exo.plan.some(p => p.id === e.de) } };
      return verdict(e, "faux", Object.assign(o, { diag: d, precision: prefixeDe(e, "√") + "√" + (R ? ecr(R) : "?") + " attendu, pas " + ecrit }));
    }
    if (t.includes("√")) return illisible("Mets √ au début : √41, par exemple.");
    const lu = N.lire(t);
    if (!lu.ok) return illisible(lu.message);
    const v = lu.valeur, ecrit = e.tri && /^\d+[.,]\d+$/.test(t) ? t.replace(".", ",") : S2.ecrireLigne(lu.ast);      // P12 : « 6,40 » reste « 6,40 »
    Object.assign(o, { ecrit, ast: ecrit, valeur: v.cle() });
    const som = e.somme ? F(e.somme[0]).plus(F(e.somme[1])) : null;
    // D103 : « 3 + 4 » ou « 7 » pour √(3² + 4²) : la racine coupée en morceaux
    if (som && v.egal(som) && (!R || !som.egal(R.racine() || F(-1)))) return verdict(e, "faux", Object.assign(o, { code: "RAC-SOM", diag: { geo: true, code: "RAC-SOM", detail: { geo: true, sorte: "racSom", bases: true } }, precision: "√" + (R ? ecr(R) : "?") + (R && R.racine() ? " = " + ecr(R.racine()) : "") + ", pas " + ecrit }));
    if (!N.FORMES.nombre(lu.ast)) return illisible("Écris un seul nombre, ou √ suivi du nombre.");
    if (!R || R.signe() < 0) return verdict(e, "juste", o);                         // après une erreur, rien à prendre : on ne pénalise pas deux fois
    const juste = r ? v.egal(r) : auCentieme(v) && v.signe() > 0 && v.moins(CENT).fois(v.moins(CENT)).cmp(R) <= 0 && v.plus(CENT).fois(v.plus(CENT)).cmp(R) >= 0;
    if (juste) return verdict(e, "juste", Object.assign(o, { approche: !r }));       // « AB ≈ 3,16 » : une racine arrondie ne s'écrit pas avec =
    let code = null, cas = "autre";
    if (v.egal(R)) { code = "RAC-OUB"; cas = "oubli"; }
    else if (e.bases && v.egal(R.fois(R))) { code = "RAC-SQ"; cas = "carre"; }        // B2 : √49 = 2401, le carré au lieu de la racine
    else if (v.egal(R.sur(2))) cas = "moitie";
    else if (r && v.egal(r.oppose())) cas = "signe";
    else if (!r && v.signe() > 0 && proche(v, F(Math.sqrt(R.approx()).toFixed(6)), F("0.05"))) cas = "arrondi";
    else if (v.signe() > 0) { code = "CALC"; cas = "essai"; }
    const detail = { geo: true, sorte: "rac", cas, R: R.cle(), saisi: v.cle(), carre: v.fois(v).cle(), bases: !!e.bases, tri: !!e.tri, pyth: exo.modele === "pythagore" };
    return verdict(e, "faux", Object.assign(o, { code, diag: { geo: true, code, detail }, precision: "√" + ecr(R) + (r ? " = " + ecr(r) : " ≈ " + centiemeTexte(arrondi(R))) + ", pas " + ecr(v) }));
  }

  /* ---------- la droite : une égalité en x et y, lue par ses coefficients ----------
     On remplace x et y par des nombres : la ligne vaut A·x + B·y + C (gauche − droite). Deux lignes sont la même droite
     si leurs coefficients sont proportionnels. La forme finale est y = mx + b (y seul à gauche, ni y ni parenthèse à droite). */
  const PERMIS = /^[0-9xy=+\-−–×*÷/:().,²^ ]*$/;
  function lireDroite(texte) {
    const t = String(texte == null ? "" : texte).replace(/\s+/g, " ").trim();
    if (!t) return { erreur: "Écris l'équation de la droite." };
    const c = t.split("=");
    if (c.length !== 2 || !c[0].trim() || !c[1].trim()) return { erreur: "Écris une égalité avec un seul signe =, par exemple y = …" };
    const mauvais = [...t].find(ch => !PERMIS.test(ch));
    if (mauvais && /[a-zA-Z₁₂]/.test(mauvais)) return { erreur: "Dans l'équation, garde seulement x et y : remplace m, x₁ et y₁." };
    if (mauvais) return { erreur: "√;²°abc()".includes(mauvais) ? "« " + mauvais + " » ne sert pas dans cette ligne : écris y = mx + b." : "Je ne connais pas le symbole « " + mauvais + " »." };
    const val = (cote, x, y) => { const l = N.lire(cote.replace(/x/g, "(" + x + ")").replace(/y/g, "(" + y + ")")); if (!l.ok) throw new Error(l.message); return l.valeur; };
    const f = (x, y) => val(c[0], x, y).moins(val(c[1], x, y));
    let A, B, C;
    try {
      C = f(0, 0); A = f(1, 0).moins(C); B = f(0, 1).moins(C);
      for (const [x, y] of [[2, 3], [-1, 2], [3, -2], [5, 7]]) if (!f(x, y).egal(A.fois(x).plus(B.fois(y)).plus(C))) return { erreur: null, pasDroite: true, ecrit: ecrireDroite(c) };
    } catch (err) { return { erreur: String(err.message || err) || "Je n'arrive pas à lire cette ligne." }; }
    const g = c[0].replace(/\s/g, ""), d = c[1];
    const finale = g === "y" && !/[y(]/.test(d.replace(/\(\s*[−–-]?[\d,./ ]+\)/g, "1")) && !B.estNul();   // (−4/3)x reste une forme finale
    return { A, B, C, finale, ecrit: ecrireDroite(c) };
  }
  const ecrireDroite = c => c.map(x => x.trim().replace(/-/g, MOINS).replace(/\*/g, "×").replace(/\s*([+−×÷=])\s*/g, " $1 ").replace(/^ − /, MOINS).replace(/\( − /g, "(" + MOINS).replace(/\s+/g, " ").trim()).join(" = ");
  const coefsDe = (m, b) => ({ A: F(m), B: F(-1), C: F(b) });                       // m x − y + b = 0
  const memeDroite = (u, w) => !(u.A.estNul() && u.B.estNul()) && u.A.fois(w.B).egal(u.B.fois(w.A)) && u.A.fois(w.C).egal(u.C.fois(w.A)) && u.B.fois(w.C).egal(u.C.fois(w.B));
  const reduite = u => u.B.estNul() ? null : { m: u.A.sur(u.B).oppose(), b: u.C.sur(u.B).oppose() };
  const presque = (u, w) => { const a = reduite(u), b = reduite(w); return !!(a && b && proche(a.m, b.m, F("0.01")) && proche(a.b, b.b, F("0.01"))); };
  const passePar = (u, p) => u.A.fois(p[0]).plus(u.B.fois(p[1])).plus(u.C).estNul();
  function jugerDroite(e, s, prev, premiere, texte, exo) {
    const lu = lireDroite(texte);
    if (lu.erreur) return illisible(lu.erreur);
    const att = droiteAttendue(e, s, exo), w = coefsDe(att.m, att.b), autres = droitesAcceptees(e, s, exo, att), o = { ecrit: lu.ecrit, ast: lu.ecrit, attendu: "y = " + affine(att.m, att.b), fin: !!lu.finale };
    const approche = autres.length > 0 || !auCentieme(att.m) || !auCentieme(att.b);     // pente 4/3 : y = 1,33x accepté (arrondi au centième)
    if (lu.pasDroite) return verdict(e, "faux", Object.assign(o, { diag: { geo: true, code: null, detail: { geo: true, sorte: "pasDroite" } }, precision: o.attendu + " attendu, pas " + lu.ecrit }));
    const u = { A: lu.A, B: lu.B, C: lu.C };
    const ref = !premiere && prev ? lireDroite(prev) : null, base = ref && !ref.erreur && !ref.pasDroite ? { A: ref.A, B: ref.B, C: ref.C } : w;
    if (memeDroite(u, base) || (approche && presque(u, base)) || (ref && memeDroite(u, w)) || autres.some(x => memeDroite(u, x) || (approche && presque(u, x)))) return verdict(e, lu.finale ? "juste" : "incomplet", o);
    // ce qui ne va pas : la pente, le point (souvent un signe), ou la ligne d'avant mal transformée
    const p = pt(s, e.P), r = reduite(u);
    let sorte = "remplaceDroite";
    let code = null;
    if (ref && base !== w) {
      sorte = r && reduite(base) && r.m.egal(reduite(base).m) ? "constante" : "ligne";
      // sa ligne d'avant était la bonne droite : l'erreur de développement ou de changement de côté se reconnaît à son nombre seul
      if (sorte === "constante" && memeDroite(base, w) && r.m.egal(att.m)) {
        const [x1, y1] = p, m = att.m, bonB = y1.moins(m.fois(x1)), K = [];
        if (!x1.estNul() && !m.egal(1)) K.push({ code: "DIST-PART", b: y1.moins(x1), sorte: "distPart" });
        if (!x1.estNul()) K.push({ code: "SIG-PAR", b: y1.plus(m.fois(x1)), sorte: "sigPar" });
        if (!y1.estNul()) K.push({ code: "TRANS-SIG", b: m.fois(x1).oppose().moins(y1), sorte: "transSig" });
        const ok = K.filter(k => !k.b.egal(bonB) && k.b.egal(r.b));
        if (ok.length && ok.every(k => k.code === ok[0].code)) { code = ok[0].code; sorte = ok[0].sorte; }
      }
    }
    else if (passePar(u, p) && r && !r.m.egal(att.m)) sorte = "pente";
    else if (r && r.m.egal(att.m) && [[-1, -1], [-1, 1], [1, -1]].some(([a, b]) => passePar(u, [p[0].fois(a), p[1].fois(b)]))) sorte = "signePoint";
    else if (r && r.m.egal(att.m)) sorte = "point";
    return verdict(e, "faux", Object.assign(o, { code, diag: { geo: true, code, detail: { geo: true, sorte } }, precision: o.attendu + " attendu, pas " + lu.ecrit }));
  }

  /* y = 0 : une équation en x, jugée par le moteur des équations (P3, P4) ; x = b (l'ordonnée à l'origine) est AXE-INV. */
  function jugerAxeX(e, s, prev, texte) {
    const r = T.jugerLigne(prev, texte, "solution");
    if (r.statut === "illisible") return illisible(r.message);
    const o = { ecrit: r.ecrit, eq: r.eq, ast: r.eq, attendu: r.attendu || null, fin: r.statut !== "incomplet", aSimplifier: r.aSimplifier, message: r.statut === "incomplet" ? SUITE.equation : undefined };
    if (r.statut !== "faux") return verdict(e, r.statut, o);
    const sol = T.FORMES.solution(r.eq) ? MM.saisie.lireSolution(texte) : null;
    // « x = 0 » aussi (R9) : c'est vrai sur l'autre axe
    if (sol && sol.ok && (sol.valeur.egal(F(e.b)) || sol.valeur.estNul())) return verdict(e, "faux", Object.assign(o, { code: "AXE-INV", diag: { geo: true, code: "AXE-INV", detail: { geo: true, sorte: "axeInv", axe: "x" } }, precision: "x = " + ecr(F(e.b).oppose().sur(F(e.m))) + " attendu, pas x = " + ecr(sol.valeur) }));
    return verdict(e, "faux", Object.assign(o, { code: r.code || null, diag: r.diag, precision: r.attendu ? r.attendu + " attendu, pas " + r.ecrit : null }));
  }

  /* ---------- après une étape finie : SES valeurs deviennent l'état ---------- */
  function apres(s, e, v) {
    const o = clone(s); o.v = o.v || {};
    if (["carres", "pyth", "milieu", "pente", "axeY", "calcul"].includes(e.sorte) && v.valeur != null) o.v[e.id] = F(v.valeur).cle();
    if (e.sorte === "milieu" && e.sortie) o.points[e.sortie][e.axe === "x" ? 0 : 1] = F(v.valeur).cle();
    return o;
  }

  /* ---------- déroulé sans aide (série sans aide, jumeau) : le même code sert à l'app et aux tests ---------- */
  function entrer(Q) { const e = Q.etapes[Q.k]; if (!e) return; Q.prev = lireDepart(e, Q.p5, Q.exo); }
  const premiereLigne = (Q, e) => !Q.acceptees.some(a => a.etape === e.id);
  function terminer(Q, e, v) {
    Q.p5 = apres(Q.p5, e, v);
    Q.etapes = etapes(Q.exo, Q.modeP5, Q.p5);
    Q.k = Q.etapes.findIndex(x => x.id === e.id) + 1;
    entrer(Q);
    Q.fini = Q.k >= Q.etapes.length;
  }
  function pas(Q, entree) {
    const e = Q.etapes[Q.k]; if (!e || Q.fini) return null;
    const v = juger(e, Q.p5, Q.prev, premiereLigne(Q, e), entree, Q.exo);
    if (v.statut === "illisible") return v;
    Q.journal.push({ etape: e.id, saisie: v.saisie, juste: v.statut !== "faux", statut: v.statut, code: v.code || null, precision: v.statut === "faux" ? v.precision || null : null });
    Q.acceptees.push({ etape: e.id, nom: e.nom, texte: v.ecrit, statut: v.statut, code: v.code || null, attendu: v.attendu || null, diag: v.statut === "faux" ? v.diag : null, typeLigne: e.type, inter: !v.fin });
    if (!v.fin) { Q.prev = v.eq || v.ast; return v; }
    terminer(Q, e, v);
    return v;
  }
  function nouveau(exo, mode) {
    const p5 = etatInitial(exo), Q = { exo, modeP5: mode, p5, etapes: etapes(exo, mode, p5), k: 0, prev: null, journal: [], acceptees: [], fini: false };
    entrer(Q);
    return Q;
  }
  function jouer(exo, mode, entrees) {
    const Q = nouveau(exo, mode);
    Q.illisibles = [];
    for (const x of entrees) { if (Q.fini) break; const v = pas(Q, x); if (v && v.statut === "illisible") Q.illisibles.push(v.message); }
    return Q;
  }
  const score = S2.score;

  /* ---------- table des réponses fausses (D53 : clés « étape:valeur ») ---------- */
  function reponsesFausses(exo) {
    const t = {}, s = etatInitial(exo);
    const aj = (code, cle) => { const l = t[code] || (t[code] = []); if (!l.includes(cle)) l.push(cle); };
    for (const e of etapes(exo, "guide", s)) {
      if (e.sorte === "hypo") { for (const c of e.choix) if (c !== e.cote) aj("HYPO", e.id + ":" + c); continue; }
      if (e.sorte === "racine") {
        const R = valeurDe(s, exo, e.de); aj("RAC-OUB", e.id + ":" + R.cle());
        if (e.bases) aj("RAC-SQ", e.id + ":" + R.fois(R).cle());
        if (e.somme) aj("RAC-SOM", e.id + ":" + F(e.somme[0]).plus(F(e.somme[1])).cle());
        continue;
      }
      if (e.type !== "nombre") continue;
      const pris = new Set(), bon = attenduValeur(e, s, exo);
      for (const k of candidats(e, s, exo)) { if (k.code) aj(k.code, e.id + ":" + k.valeur.cle()); if (k.code || e.tri) pris.add(k.valeur.cle()); }
      // les erreurs du moteur des nombres sur la formule remplacée, sauf celles qu'un code de géométrie nomme déjà
      for (const k of N.candidats(E.arbre(departEtape(e, s, exo)))) if (!pris.has(k.valeur.cle()) && !k.valeur.egal(bon)) aj(k.code, e.id + ":" + k.valeur.cle());
    }
    return t;
  }

  /* ---------- le corrigé : la démarche modèle, ligne par ligne ---------- */
  function corrige(exo) {
    const s = etatInitial(exo), out = [];
    const ligne = (id, nom, l, pourquoi) => out.push({ id, nom, ligne: l, pourquoi });
    for (const e of etapes(exo, "guide", s)) {
      const pre = prefixeDe(e, e.sorte === "racine" ? "√" : "");
      if (e.sorte === "hypo") { ligne(e.id, e.nom, "Hypoténuse : " + e.cote, e.cote + " est en face de l'angle droit " + exo.droit + "."); continue; }
      if (e.sorte === "pyth" && e.tri) {                                                   // P12 : l'égalité en lettres (a² + b² = c² sur la fiche de la prof), puis les nombres
        ligne(e.id, e.nom, exo.egalite, "Pythagore : côté² + côté² = hypoténuse².");
        ligne(e.id, e.nom, pre + departEtape(e, s, exo), e.hyp ? "On remplace chaque côté par sa longueur." : "On isole " + pre.replace(" = ", "") + " : l'autre carré passe de l'autre côté, en moins.");
      }
      if (e.type === "nombre") {
        const dep = departEtape(e, s, exo), bon = attenduValeur(e, s, exo);
        if (!e.tri && !(e.sorte === "calcul" && (pre === dep + " = " || pre === e.affiche + " = " || pre === e.affiche + " ≈ "))) ligne(e.id, e.nom, pre + (e.affiche && e.rendu === "solution" ? e.affiche : dep), e.rendu ? e.pourquoi : POURQUOI[e.sorte]);       // « (−7)² = (−7)² » ne s'écrit pas
        if (e.rendu === "decimal") {                                                   // B1 : 1/4 = 0,25 ; 4/3 ≈ 1,33
          const ex = decimalExact(bon);
          ligne(e.id, e.nom, pre + renduTexte(e, bon), ex ? "On divise le haut par le bas." : "À la calculatrice : " + ecr(F(bon.approx().toFixed(4))) + "…, puis on garde 2 chiffres après la virgule.");
          continue;
        }
        if (e.rendu === "solution") {                                                 // B1 : x = 4/6 = 2/3 (= 0,25 quand c'est un décimal exact)
          if (e.affiche !== fracTxt(bon)) ligne(e.id, e.nom, pre + fracTxt(bon), "On simplifie la fraction.");
          if (!bon.estEntier() && decimalExact(bon)) ligne(e.id, e.nom, pre + ecr(bon), "En décimal, si tu préfères.");
          continue;
        }
        if (e.frac && e.rendu !== "solution") {                                       // B1 : 12/16 = (12 ÷ 4)/(16 ÷ 4)
          const h = F(e.frac[0]), b = F(e.frac[1]), g = h.estEntier() && b.estEntier() ? pgcd(Math.abs(h.approx()), Math.abs(b.approx())) : 1;
          if (g > 1 && !b.abs().egal(g)) ligne(e.id, e.nom, pre + "(" + ecr(h) + " ÷ " + g + ")/(" + ecr(b) + " ÷ " + g + ")", "On divise le haut et le bas par " + g + ".");
        }
        const ch = N.chaine(E.arbre(dep));
        const fin = e.rendu ? fracTxt : ecr;
        ch.forEach((l, i) => { const der = i === ch.length - 1; ligne(e.id, e.nom, pre + (der ? fin(bon) : S2.ecrireLigne(E.arbre(l.ligne))), der ? "On termine le calcul." : l.pourquoi); });
        if (!ch.length || !F(N.lire(ch[ch.length - 1].ligne).valeur).egal(bon)) ligne(e.id, e.nom, pre + fin(bon), "On termine le calcul.");
      } else if (e.sorte === "racine" && e.bases) {
        const R = valeurDe(s, exo, e.de), r = R.racine();
        if (e.somme && e.direct) {                                 // √(3² + 4²) d'un coup : sous la racine d'abord
          const sous = e.somme.map(x => ecr(F(x)) + "²").join(" + "), ch = N.chaine(E.arbre(sous));
          ch.forEach(l => { if (!F(N.lire(l.ligne).valeur).egal(R) || /[+−×÷]/.test(l.ligne)) ligne(e.id, e.nom, pre + "√(" + S2.ecrireLigne(E.arbre(l.ligne)) + ")", "Sous la racine, on calcule d'abord : " + l.pourquoi.charAt(0).toLowerCase() + l.pourquoi.slice(1)); });
          ligne(e.id, e.nom, pre + "√" + ecr(R), "Sous la racine, il ne reste qu'un nombre.");
        }
        if (r) ligne(e.id, e.nom, pre + ecr(r), ecr(r) + " × " + ecr(r) + " = " + ecr(R) + ".");
        else ligne(e.id, e.nom, pre + (e.arrondi ? "" : "√" + ecr(R) + " ≈ ") + centiemeTexte(arrondi(R)), "À la calculatrice : " + ecr(F(Math.sqrt(R.approx()).toFixed(4))) + "…, puis on garde 2 chiffres après la virgule.");
      } else if (e.sorte === "racine") {
        const R = valeurDe(s, exo, e.de), r = R.racine();
        ligne(e.id, e.nom, pre + "√" + ecr(R) + (r ? " = " + ecr(r) : " ≈ " + centiemeTexte(arrondi(R))), r ? ecr(r) + " × " + ecr(r) + " = " + ecr(R) + "." : "Valeur exacte √" + ecr(R) + ", ou arrondie au centième.");
      } else if (e.sorte === "axeX") {
        const dep = departEtape(e, s, exo);
        ligne(e.id, e.nom, dep, "Sur l'axe des abscisses, y = 0.");
        // « x = 5/2 = 2,5 » : sur la copie, une seule égalité par ligne, en décimal comme la consigne le demande
        for (const l of T.corrige(E.lireEquation(dep))) { const c = l.ligne.split(" = "); ligne(e.id, e.nom, c.length > 2 ? c[0] + " = " + c[c.length - 1] : l.ligne, l.pourquoi); }
      } else if (e.sorte === "droite") {
        const d = droiteAttendue(e, s, exo), p = pt(s, e.P);
        ligne(e.id, e.nom, departEtape(e, s, exo), "On remplace m, x₁ et y₁ dans y − y₁ = m(x − x₁).");
        const g = p[1].estNul() ? "y" : "y " + (p[1].signe() < 0 ? "+ " + ecr(p[1].abs()) : MOINS + " " + ecr(p[1]));
        if (!p[0].estNul()) ligne(e.id, e.nom, g + " = " + affine(d.m, d.m.fois(p[0]).oppose()), "On développe : m multiplie x et x₁.");
        const fin = "y = " + affine(d.m, d.b);
        if (out[out.length - 1].ligne !== fin) ligne(e.id, e.nom, fin, p[1].estNul() ? "y est seul : c'est l'équation réduite." : "Le nombre passe de l'autre côté en changeant de signe.");
      }
      if (e.sorte !== "droite" && e.sorte !== "axeX" && e.sorte !== "hypo") Object.assign(s, apres(s, e, { valeur: e.sorte === "racine" ? null : attenduValeur(e, s, exo).cle() }));
    }
    for (const c of exo.conclusions || []) ligne("fin", "Conclusion", c.ligne, c.pourquoi);
    return out;
  }
  const POURQUOI = { calcul: "On remplace a, b et c, avec des parenthèses autour des négatifs.", carres: "On remplace dans (x₂ − x₁)² + (y₂ − y₁)².", pyth: "Pythagore : le carré de l'hypoténuse est la somme des carrés des deux autres côtés.",
    milieu: "Le milieu : on additionne, puis on divise par 2.", pente: "La pente : l'écart des y divisé par l'écart des x.", axeY: "Sur l'axe des ordonnées, x = 0." };

  /* ---------- un exercice, à partir d'un modèle ----------
     modele : { sorte: "distance"|"milieu"|"droite"|"axes"|"isocele"|"segment"|"pythagore", ... } ; null si hors bornes ou ambigu (D53). */
  const F2 = p => p.map(v => F(v).cle());
  function construire(modele) {
    const m = modele, plan = [], conclusions = [];
    let points = {}, consigne, enonce, formules, valeurs = {}, plus = null;
    const nom = (a, b) => a + b;
    const dist = (a, b, id) => { plan.push({ id: id + "2", sorte: "carres", P: a, Q: b, nom: "Calcule " + nom(a, b) + "²", prefixe: nom(a, b) + "² = " }, { id, sorte: "racine", de: id + "2", nom: "Calcule " + nom(a, b), prefixe: nom(a, b) + " = " }); };
    const mil = (a, b, M) => { plan.push({ id: "x" + M, sorte: "milieu", axe: "x", P: a, Q: b, sortie: M, nom: "Calcule x" + M, prefixe: "x" + M + " = " }, { id: "y" + M, sorte: "milieu", axe: "y", P: a, Q: b, sortie: M, nom: "Calcule y" + M, prefixe: "y" + M + " = " }); };
    const dro = (a, b) => { plan.push({ id: "m" + a + b, sorte: "pente", P: a, Q: b, nom: "Calcule la pente de (" + a + b + ")", prefixe: "m = " }, { id: "eq" + a + b, sorte: "droite", P: a, de: "m" + a + b, nom: "Équation de (" + a + b + ")", prefixe: "" }); };
    const pts = l => l.map(k => point(k, points[k])).join(" et ");
    if (["distance", "milieu", "droite", "ldroite", "isocele", "segment", "pente", "mildist"].includes(m.sorte)) {
      for (const [k, p] of Object.entries(m.points)) points[k] = F2(p);
      for (const p of Object.values(points)) if (p.some(v => F(v).abs().cmp(12) > 0)) return null;
    }
    const [A, B] = Object.keys(points);
    if (m.sorte === "distance") {
      if (points[A].every((v, i) => F(v).egal(F(points[B][i])))) return null;
      dist(A, B, A + B); consigne = "Calcule la distance " + A + B + ". Laisse la valeur exacte (√…) ou arrondis au centième."; enonce = pts([A, B]);
      formules = "d = √((x₂ − x₁)² + (y₂ − y₁)²)";
    } else if (m.sorte === "milieu") {
      mil(A, B, "M"); points.M = F2(points[A].map((v, i) => F(v).plus(F(points[B][i])).sur(2)));
      consigne = "Calcule les coordonnées du milieu M de [" + A + B + "]."; enonce = pts([A, B]); formules = "xM = (x₁ + x₂) ÷ 2 · yM = (y₁ + y₂) ÷ 2";
    } else if (m.sorte === "pente") {                                                 // lot 4a, P8 (D95) : la pente seule
      if (F(points[A][0]).egal(F(points[B][0]))) return null;
      plan.push({ id: "m" + A + B, sorte: "pente", P: A, Q: B, nom: "Calcule la pente de (" + A + B + ")", prefixe: "m = " });
      consigne = "Calcule la pente de la droite (" + A + B + ")."; enonce = pts([A, B]); formules = "m = (y₂ − y₁) ÷ (x₂ − x₁)";
    } else if (m.sorte === "mildist") {                                               // lot 4a, P11 (D95) : milieu, puis longueur
      if (points[A].every((v, i) => F(v).egal(F(points[B][i])))) return null;
      mil(A, B, "M"); points.M = F2(points[A].map((v, i) => F(v).plus(F(points[B][i])).sur(2))); dist(A, B, A + B);
      consigne = "Segment [" + A + B + "]. 1) Calcule les coordonnées de son milieu M. 2) Calcule la longueur " + A + B + "."; enonce = pts([A, B]);
      formules = "milieu : (x₁ + x₂) ÷ 2 · d = √((x₂ − x₁)² + (y₂ − y₁)²)";
    } else if (m.sorte === "droite") {
      if (F(points[A][0]).egal(F(points[B][0]))) return null;
      dro(A, B); consigne = "Calcule la pente de (" + A + B + "), puis son équation."; enonce = pts([A, B]); formules = "m = (y₂ − y₁) ÷ (x₂ − x₁) · y − y₁ = m(x − x₁)";
    } else if (m.sorte === "ldroite") {                                                // partie B, ex. 1 : longueur, pente, équation
      if (F(points[A][0]).egal(F(points[B][0]))) return null;
      dist(A, B, A + B); dro(A, B);
      consigne = "Segment [" + A + B + "]. 1) Calcule sa longueur. 2) Calcule la pente de (" + A + B + "), puis son équation."; enonce = pts([A, B]);
      formules = "d = √((x₂ − x₁)² + (y₂ − y₁)²) · m = (y₂ − y₁) ÷ (x₂ − x₁) · y − y₁ = m(x − x₁)";
    } else if (m.sorte === "axes") {
      const pm = F(m.m), b = F(m.b);
      if (pm.estNul() || b.estNul()) return null;
      plan.push({ id: "axeY", sorte: "axeY", m: pm.cle(), b: b.cle(), nom: "Axe des ordonnées (x = 0)", prefixe: "y = " },
        { id: "axeX", sorte: "axeX", m: pm.cle(), b: b.cle(), nom: "Axe des abscisses (y = 0)", prefixe: "" });
      consigne = "Trouve les points où la droite coupe les deux axes."; enonce = "y = " + affine(pm, b); formules = "Axe des ordonnées : x = 0 · axe des abscisses : y = 0";
      const x0 = b.oppose().sur(pm);
      conclusions.push({ ligne: point("A", [F(0), b]) + " et " + point("B", [x0, F(0)]), pourquoi: "La droite coupe l'axe des ordonnées en A et l'axe des abscisses en B." });
    } else if (m.sorte === "isocele") {
      const [, , C] = Object.keys(points);
      dist(A, C, A + C); dist(B, C, B + C); mil(A, B, "M"); points.M = F2(points[A].map((v, i) => F(v).plus(F(points[B][i])).sur(2)));
      dist(C, "M", C + "M"); dro(A, C);
      consigne = "Triangle " + A + B + C + ". 1) Calcule " + A + C + " et " + B + C + " : montre qu'il est isocèle. 2) M est le milieu de [" + A + B + "] : calcule ses coordonnées, puis la médiane " + C + "M. 3) Écris l'équation de (" + A + C + ").";
      enonce = pts([A, B, C]); formules = "d = √((x₂ − x₁)² + (y₂ − y₁)²) · milieu : (x₁ + x₂) ÷ 2 · m = (y₂ − y₁) ÷ (x₂ − x₁)";
    } else if (m.sorte === "segment") {
      mil(A, B, "M"); points.M = F2(points[A].map((v, i) => F(v).plus(F(points[B][i])).sur(2)));
      dist(A, B, A + B); dist(A, "M", A + "M"); dro(A, B);
      consigne = "Segment [" + A + B + "]. 1) Calcule les coordonnées de son milieu M. 2) Calcule " + A + B + " et " + A + "M. 3) Écris l'équation de (" + A + B + ").";
      enonce = pts([A, B]); formules = "milieu : (x₁ + x₂) ÷ 2 · d = √((x₂ − x₁)² + (y₂ − y₁)²) · m = (y₂ − y₁) ÷ (x₂ − x₁)";
    } else if (m.sorte === "pythagore") {                                             // G6 : une longueur, pas une distance (Q37)
      const [h, a, b] = m.noms || ["AC", "AB", "BC"], angle = m.angle || "B", tri = "Triangle " + [...new Set((h + a + b).split(""))].sort().join("") + " rectangle en " + angle + " : ";
      if (m.hyp) { plan.push({ id: "p2", sorte: "pyth", hyp: true, a: F(m.a).cle(), b: F(m.b).cle(), nom: "Pythagore", prefixe: h + "² = " }, { id: "p", sorte: "racine", de: "p2", nom: "Calcule " + h, prefixe: h + " = ", bravo: "cote" });
        consigne = "Le triangle est rectangle en " + angle + ". Calcule " + h + " (au centième si besoin)."; enonce = tri + a + " = " + ecr(m.a) + " ; " + b + " = " + ecr(m.b); }
      else { if (F(m.a).cmp(F(m.b)) <= 0) return null;
        plan.push({ id: "p2", sorte: "pyth", hyp: false, a: F(m.a).cle(), b: F(m.b).cle(), nom: "Pythagore", prefixe: b + "² = " }, { id: "p", sorte: "racine", de: "p2", nom: "Calcule " + b, prefixe: b + " = ", bravo: "cote" });
        consigne = "Le triangle est rectangle en " + angle + ". Calcule " + b + " (au centième si besoin)."; enonce = tri + h + " = " + ecr(m.a) + " ; " + a + " = " + ecr(m.b); }
      formules = "Hypoténuse² = côté² + côté²";
    } else if (m.sorte === "bcalc") {                                                 // B2 : un carré, −7², −(−13)
      let n0; try { n0 = E.arbre(m.expr); } catch (err) { return null; }
      const expr = N.ecrire(n0);
      plan.push({ id: "c", sorte: "calcul", expr, bases: true, nom: "Calcule", prefixe: expr + " = " });
      consigne = "Calcule."; enonce = expr; formules = "n² = n × n · (−n)² = (−n) × (−n)";
    } else if (m.sorte === "delta") {                                                 // B2 : Δ = b² − 4ac, b négatif (ex. 2 du contrôle)
      const a = F(m.a), b = F(m.b), c = F(m.c);
      if (a.estNul()) return null;
      const expr = "(" + ecr(b) + ")² " + MOINS + " 4 × " + par(a) + " × " + par(c);
      plan.push({ id: "c", sorte: "calcul", expr: N.ecrire(E.arbre(b.signe() < 0 ? expr : expr.replace("(" + ecr(b) + ")²", ecr(b) + "²"))), bases: true, nom: "Calcule Δ", prefixe: "Δ = " });
      consigne = "Calcule Δ = b² − 4ac."; enonce = "a = " + ecr(a) + " ; b = " + ecr(b) + " ; c = " + ecr(c); formules = "Δ = b² − 4ac · b négatif : (−b)² avec des parenthèses";
    } else if (m.sorte === "brac") {                                                  // B2 : √49 ; √41 arrondi (D105) ; √(3² + 4²) d'un coup (D103)
      const R = F(m.R);
      if (R.signe() <= 0) return null;
      valeurs.R = R.cle();
      const sous = m.somme ? "√(" + m.somme.map(x => ecr(F(x)) + "²").join(" + ") + ")" : "√" + ecr(R);
      if (m.somme && !F(m.somme[0]).fois(F(m.somme[0])).plus(F(m.somme[1]).fois(F(m.somme[1]))).egal(R)) return null;
      const arrondi = !!m.arrondi && !R.racine();
      plan.push({ id: "r", sorte: "racine", de: "R", bases: true, arrondi, somme: m.somme || null, direct: !!m.somme, nom: "Calcule la racine", prefixe: sous + (arrondi ? " ≈ " : " = "), bravo: "racineB",
        // l'énoncé est caché quand le clavier est ouvert : l'arrondi se demande ici (Q29)
        consigne: arrondi ? "À la calculatrice : arrondis au centième." : m.somme ? "Calcule d'abord sous la racine, puis prends la racine." : "Quel nombre positif, fois lui-même, donne " + ecr(R) + " ?",
        indice: arrondi ? "Touche √, puis le nombre. Garde 2 chiffres après la virgule." : m.somme ? "Les carrés, puis l'addition, puis la racine. Dans cet ordre." : "Essaie un nombre entier : fois lui-même, donne-t-il le nombre sous √ ?" });
      consigne = arrondi ? "À la calculatrice : donne la racine arrondie au centième." : m.somme ? "Calcule. Sous la racine d'abord." : "Calcule la racine carrée.";
      enonce = sous; formules = "√n : le nombre positif qui, fois lui-même, donne n";
    } else if (m.sorte === "bfrac") {                                                 // B1 : simplifier, le signe, la pente, fraction → décimal
      let h, b, aff, expr;
      try { h = N.valeur(E.arbre(String(m.haut))); b = N.valeur(E.arbre(String(m.bas))); } catch (err) { return null; }
      if (b.estNul()) return null;
      const cote = t => { const x = String(t); return /[+−-]/.test(x.replace(/^−?\d+$/, "")) || /^[−-]/.test(x) ? "(" + x.replace(/-/g, MOINS) + ")" : x; };
      aff = cote(m.haut) + "/" + cote(m.bas); expr = N.ecrire(E.arbre(cote(m.haut) + " ÷ " + cote(m.bas)));
      const v = h.sur(b), forme = m.forme || "fraction", approche = forme === "decimal" && !decimalExact(v);
      const simple = typeof m.haut === "number" && typeof m.bas === "number";
      plan.push({ id: "c", sorte: "calcul", expr, affiche: aff, rendu: forme, frac: simple ? [h.cle(), b.cle()] : null, bases: true,
        nom: forme === "decimal" ? "En décimal" : forme === "pente" ? "Calcule la pente" : "Simplifie", prefixe: aff + (approche ? " ≈ " : " = "),
        consigne: forme === "decimal" ? (approche ? "Écris en décimal, arrondi au centième (calculatrice)." : "Écris en nombre décimal.") : forme === "pente" ? "Le haut, le bas, puis simplifie (ou arrondis au centième)." : "Simplifie la fraction jusqu'au bout.",
        indice: forme === "decimal" ? "La barre veut dire « divisé par » : haut ÷ bas." + (approche ? " Garde 2 chiffres après la virgule." : "") : forme === "pente" ? "Calcule le haut, puis le bas, chacun avec son signe. Divise ensuite." : h.signe() < 0 || b.signe() < 0 ? "Divise le haut et le bas par le même nombre. Puis règle le signe." : "Divise le haut et le bas par le même nombre.",
        pourquoi: "On part de la fraction." });
      consigne = forme === "decimal" ? (approche ? "Écris en décimal, arrondi au centième (calculatrice)." : "Écris en nombre décimal.") : forme === "pente" ? "Calcule la pente et simplifie (fraction, ou arrondi au centième)." : "Simplifie la fraction jusqu'au bout.";
      enonce = aff; formules = "a/b = a ÷ b · même diviseur en haut et en bas";
    } else if (m.sorte === "bequ") {                                                  // B1 : a x = c → x = c/a (DIV-INV)
      const a = F(m.a), c = F(m.c);
      if (a.estNul() || a.egal(1)) return null;
      const aff = c.signe() < 0 || a.signe() < 0 ? par(c) + "/" + par(a) : ecr(c) + "/" + ecr(a);
      plan.push({ id: "c", sorte: "calcul", expr: N.ecrire(E.arbre(par(c) + " ÷ " + par(a))), affiche: aff, rendu: "solution", frac: [a.cle(), c.cle()], bases: true,
        nom: "Trouve x", prefixe: "x = ", consigne: "Divise par le nombre devant x, puis simplifie (fraction ou décimal).", indice: "Le nombre collé au x le multiplie : on divise les deux côtés par lui.",
        pourquoi: "On divise les deux côtés par " + ecr(a) + "." });
      consigne = "Résous : trouve x, en fraction simplifiée ou en décimal."; enonce = coef(a) + "x = " + ecr(c); formules = "ax = c → x = c/a";
    } else if (m.sorte === "bsomme") {                                                // B2 : les carrés, la somme, puis la racine
      const [a, b] = m.somme.map(F), R = a.fois(a).plus(b.fois(b)), sous = ecr(a) + "² + " + ecr(b) + "²";
      plan.push({ id: "s", sorte: "calcul", expr: sous, bases: true, nom: "Calcule sous la racine", prefixe: sous + " = " },
        { id: "r", sorte: "racine", de: "s", bases: true, somme: m.somme, nom: "Prends la racine", prefixe: "√(" + sous + ") = ", bravo: "racineB", consigne: "Valeur exacte (√…), ou arrondie au centième." });
      consigne = "Calcule √(" + sous + ") : sous la racine d'abord, puis la racine (exacte, ou au centième)."; enonce = "√(" + sous + ")"; formules = "√(a² + b²) : on calcule a² + b², puis la racine";
    } else if (m.sorte === "hypotenuse" || m.sorte === "triangle") {                   // P12 : un triangle rectangle dessiné ; noms = [X, R l'angle droit, Y]
      const [X, R, Y] = m.noms, nomC = (a, b) => [a, b].sort().join(""), C = { adj: nomC(X, R), opp: nomC(R, Y), hyp: nomC(X, Y) }, abc = m.noms.slice().sort().join(""), D = m.dessin || {}, lab = {};
      const calcul = m.sorte === "triangle", choix = Object.values(C).sort();
      plan.push({ id: "h", sorte: "hypo", choix, cote: C.hyp, nom: "L'hypoténuse", guideSeul: calcul });
      plus = { droit: R, egalite: [C.adj, C.opp].sort().map(c => c + "²").join(" + ") + " = " + C.hyp + "²" };
      let theta = m.theta || 38;
      if (calcul) {
        const c = m.cotes || {}, k = m.cherche, connus = Object.keys(C).filter(r => r !== k), but = C[k];
        if (!C[k] || connus.some(r => c[r] == null || F(c[r]).signe() <= 0)) return null;
        const hyp = k === "hyp", ordre = hyp ? connus.sort((p, q) => C[p] < C[q] ? -1 : 1) : ["hyp", connus.find(r => r !== "hyp")], [a, b] = ordre.map(r => F(c[r]));      // l'hypoténuse d'abord quand elle est donnée
        if (hyp ? a.egal(b) : a.cmp(b) <= 0) return null;
        plan.push({ id: "p2", sorte: "pyth", tri: true, hyp, a: a.cle(), b: b.cle(), nom: "Pythagore", prefixe: but + "² = " },
          { id: "p", sorte: "racine", tri: true, de: "p2", arrondi: true, cote: but, somme: [a.cle(), hyp ? b.cle() : b.oppose().cle()], nom: "Calcule " + but, prefixe: but + " = ", bravo: "cote",
            consigne: "Prends la racine carrée, au centième si besoin.", indice: "À la calculatrice : √, puis ton nombre. Garde 2 chiffres après la virgule." });
        consigne = "Le triangle " + abc + " est rectangle en " + R + ". Calcule " + but + ", au centième si besoin.";
        enonce = ordre.map(r => C[r] + " = " + ecr(c[r])).join(" ; "); formules = "Hypoténuse² = côté² + côté²";
        Object.assign(plus, { formulesAide: true, enonceRapport: abc + " rectangle en " + R + " : " + enonce });          // formule affichée avec aide seulement (D123, comme en P13)
        for (const r of ordre) lab[r] = ecr(c[r]); lab[k] = "?";
        const n = r => F(c[r]).approx(), vrai = { adj: k === "adj" ? Math.sqrt(n("hyp") ** 2 - n("opp") ** 2) : n("adj"), opp: k === "opp" ? Math.sqrt(n("hyp") ** 2 - n("adj") ** 2) : n("opp") };
        theta = Math.atan2(vrai.opp, vrai.adj) * 180 / Math.PI;
      } else { consigne = "Quel côté est l'hypoténuse ?"; enonce = "Triangle " + abc + " rectangle en " + R; }
      // D.hyp : l'hypoténuse posée à plat (0 ou 180) ou debout (90 ou 270), l'orientation la plus piégeuse
      plus.figure = { tri: true, noms: m.noms, theta, tour: D.hyp != null ? D.hyp + (D.miroir ? -1 : 1) * MM.triangle.ouverture(theta) : D.tour || 0, miroir: !!D.miroir, cotes: lab, angle: "", arc: false };
    } else return null;
    const exo = Object.assign({ type: "geo", modele: m.sorte, consigne, enonce, formules, points, plan, conclusions, valeurs }, plus);
    // les valeurs justes de chaque étape, dans l'ordre (le corrigé et les étapes sans état les lisent)
    let s = etatInitial(exo);
    try {
      for (const sp of plan) {
        const e = etape(sp);
        if (e.type === "nombre") { const v = attenduValeur(e, s, exo); if (v == null) return null; valeurs[e.id] = v.cle(); s = apres(s, e, { valeur: v.cle() }); }
      }
    } catch (err) { return null; }                                                 // une pente verticale (division par 0)
    // une pente verticale ou une distance nulle n'a pas de sens ici
    if (plan.some(p => p.sorte === "racine" && F(valeurs[p.de]).estNul())) return null;
    if (m.sorte === "isocele") {
      const C = Object.keys(m.points)[2], ac = F(valeurs[A + C + "2"]), bc = F(valeurs[B + C + "2"]);
      if (!ac.egal(bc)) return null;
      conclusions.push({ ligne: A + C + " = " + B + C + " = " + racineTexte(ac) + " : le triangle " + A + B + C + " est isocèle en " + C + ".", pourquoi: "Deux côtés de même longueur." });
    }
    exo.etapes = etapes(exo, "guide", etatInitial(exo));
    exo.erreurs = reponsesFausses(exo);
    if (MM.diag.collisions(exo.erreurs).length) return null;                     // diagnostic ambigu à une étape : on retire
    exo.corrige = corrige(exo);
    exo.reponseTexte = reponseTexte(exo);
    exo.reponse = exo.reponseTexte;
    return exo;
  }
  function reponseTexte(exo) {
    const s = etatInitial(exo), t = [];
    if (exo.modele === "hypotenuse") return "hypoténuse : " + exo.plan[0].cote;
    for (const e of etapes(exo, "guide", s)) {
      if (e.sorte === "hypo") continue;
      if (e.sorte === "calcul") {
        const v = F(exo.valeurs[e.id]);
        if (e.rendu === "decimal") t.push(e.prefixe + renduTexte(e, v));
        else if (!exo.plan.some(p => p.sorte === "racine")) t.push(e.prefixe + (e.rendu ? fracTxt(v) : ecr(v)));
        continue;
      }
      if (e.sorte === "racine" && e.bases) { const R = F(exo.valeurs[e.de]), r = R.racine(); t.push(e.prefixe + (r ? ecr(r) : (e.prefixe.endsWith("≈ ") ? "" : "√" + ecr(R) + " ≈ ") + centiemeTexte(arrondi(R)))); continue; }
      if (e.sorte === "racine") { const R = F(exo.valeurs[e.de]), r = R.racine(); t.push(prefixeDe(e, "√") + (r ? ecr(r) : "√" + ecr(R) + " ≈ " + centiemeTexte(arrondi(R)))); }
      else if (e.sorte === "milieu" && e.axe === "y") t.push(point(e.sortie, exo.points[e.sortie].map(F)));
      else if (e.sorte === "pente") t.push("m = " + ecr(exo.valeurs[e.id]));
      else if (e.sorte === "droite" || e.sorte === "axeX" || e.sorte === "axeY") { if (e.sorte === "droite") t.push(attenduTexte(e, s, exo)); }
    }
    if (exo.modele === "axes") t.push(exo.conclusions[0].ligne);
    return t.join(" ; ");
  }

  /* ---------- l'explication du prof : ce qui est juste, l'endroit exact, la règle ; jamais la valeur juste (D50) ---------- */
  function expliquer(d, variante) {
    const CAT = MM.diag.CATALOGUE, x = (d && d.detail) || {}, code = (d && d.code) || null, v2 = variante === 2;
    const fin = (titre, bon, ou, regle, suite) => ({ code, titre, bon, ou, regle, suite: suite || "", reflexe: MM.diag.reflexeDe(code, x), variante: v2 ? 2 : 1 });
    const nom = c => (CAT[c] && CAT[c].nom) || "Erreur";
    switch (x.sorte) {
      case "moinsMoins": return fin("Le moins d'un négatif", "Tu as bien posé la formule.", "Mais une coordonnée négative a perdu son signe dans la soustraction.",
        v2 ? "Mets la coordonnée négative entre parenthèses. Deux moins qui se suivent font un plus." : "Soustraire un nombre négatif, c'est ajouter son opposé.");
      case "ordreHyp": return fin("L'ordre de la soustraction", "Tu as bien choisi de soustraire.", "Mais on part du carré de l'hypoténuse, le plus grand.", v2 ? "Un carré de longueur n'est jamais négatif : le plus grand carré vient en premier." : "Côté² = hypoténuse² − autre côté².");
      case "arrondiM": return fin("Arrondi au centième", "Ta pente est presque juste.", "Mais l'arrondi au centième garde 2 chiffres après la virgule.", v2 ? "Ou garde la fraction exacte, sans arrondir." : "Fais la division à la calculatrice, puis arrondis au centième.");
      case "distPart": return fin(nom("DIST-PART"), "Ta ligne d'avant était juste.", "Mais en développant, m doit multiplier les deux termes de la parenthèse.", v2 ? "Trace une flèche de m vers x, puis une autre vers x₁." : "m(x − x₁) = m × x − m × x₁.");
      case "sigPar": return fin(nom("SIG-PAR"), "Ta ligne d'avant était juste.", "Mais en développant, le signe de m × x₁ s'est perdu.", v2 ? "Un moins dans la parenthèse garde son moins après la multiplication." : "m(x − x₁) = mx − m × x₁ : le moins reste.");
      case "transSig": return fin(nom("TRANS-SIG"), "Ta ligne d'avant était juste.", "Mais y₁ a changé de côté sans changer de signe.", v2 ? "Pour isoler y, fais l'opération inverse des deux côtés." : "Un nombre qui change de côté change de signe.");
      case "sansCarre": return fin("Le carré a disparu", "Tu as les bons écarts.", "Mais chaque écart doit être mis au carré.", v2 ? "Dans la formule, chaque parenthèse porte un ² : l'écart fois lui-même." : "(x₂ − x₁)² : l'écart, puis son carré. Pareil pour les y.");
      case "somme": return fin("Une somme au lieu d'un écart", "Tu as bien pris les coordonnées.", "Mais dans la formule, c'est x₂ − x₁, pas x₂ + x₁.", v2 ? "La distance mesure un écart : on soustrait." : "Dans chaque parenthèse : la coordonnée du 2e point moins celle du 1er.");
      case "carre-neg": return fin(nom("SIG-REL"), "Tu as bien remplacé.", "Mais " + (x.carre ? x.carre + " est un carré : il" : "un carré") + " n'est jamais négatif.", v2 ? "Un nombre fois lui-même : deux signes pareils, donc un résultat positif." : "Moins par moins donne plus.");
      case "carreNeg": return fin(nom("DELTA-SQ"), "Tu as les bons nombres.", "Mais " + (x.carre ? x.carre + " est un carré : il" : "un carré") + " n'est jamais négatif.",
        v2 ? "Un négatif fois lui-même : moins par moins, ça donne plus." : "La parenthèse dit : tout le nombre, signe compris, est mis au carré.");
      case "moinsCarre": return fin(nom("DELTA-SQ"), "Tu as bien fait le carré.", "Mais sans parenthèses, le carré ne touche que le nombre, pas le moins.",
        v2 ? "Lis-le « moins le carré de » : le carré d'abord, le moins ensuite." : "Le moins reste devant : seul le nombre est mis au carré.");
      case "moinsb": return fin(nom("DELTA-SQ"), "Tu as bien vu le moins devant.", "Mais −b, c'est l'opposé de b : deux moins de suite font un plus.",
        v2 ? "Pense à l'ascenseur : descendre de moins, c'est monter." : "L'opposé d'un négatif est positif.");
      case "racSom": return fin(nom("RAC-SOM"), "Tu as bien vu les deux nombres.", "Mais la racine ne se coupe pas en morceaux.",
        v2 ? "Mets ton nombre au carré : il doit redonner ce qui est sous la racine." : "Calcule tout ce qui est sous la racine, puis prends la racine du résultat.");
      case "signeFrac": return fin(nom("SIG-REL"), "Tu as bien simplifié les nombres.", "Mais le signe s'est perdu : la règle des signes vaut aussi pour la division.",
        v2 ? "Pense à l'ascenseur : moins par moins, on remonte." : "Moins divisé par moins donne plus ; un seul moins donne moins.");
      case "unCote": return fin("Simplification d'un seul côté", "Tu as bien trouvé un diviseur commun.", "Mais on divise le haut ET le bas, par le même nombre.",
        v2 ? "Une fraction, c'est une part de gâteau : coupe pareil en haut et en bas." : "Divise le haut et le bas par le même nombre.");
      case "inverseF": return fin("Fraction retournée", "Tu as les bons nombres.", "Mais tu as retourné la fraction : le haut doit rester en haut.",
        v2 ? "Le nombre du haut est divisé par celui du bas, jamais l'inverse." : "Haut divisé par bas, dans cet ordre.");
      case "virgule": return fin("La barre n'est pas une virgule", "Tu as bien gardé les deux nombres.", "Mais la barre de fraction veut dire « divisé par », pas « virgule ».",
        v2 ? "Pose la division, ou fais-la à la calculatrice." : "Divise le haut par le bas.");
      case "arrondiF": return fin("Arrondi au centième", "Ta division est presque juste.", "Mais l'arrondi au centième garde 2 chiffres après la virgule.",
        v2 ? "Regarde le 3e chiffre : 5 ou plus, on monte le 2e." : "Fais la division à la calculatrice, puis garde 2 chiffres après la virgule.");
      case "divInv": return fin(nom("DIV-INV"), "Tu as bien vu qu'il fallait diviser.", "Mais tu as divisé dans le mauvais sens.",
        v2 ? "La balance : on divise les deux côtés par le nombre collé au x." : "On divise par le nombre collé au x.");
      case "soustrait": return fin("Soustraction au lieu de division", "Tu as bien voulu isoler x.", "Mais le nombre devant x le multiplie : on ne l'enlève pas, on divise.",
        v2 ? "Collé au x, un nombre veut dire « fois » : l'inverse de « fois », c'est « divisé »." : "Divise les deux côtés par le nombre devant x.");
      case "sansCarreB": return fin("Le carré a disparu", "Tu as les bons nombres.", "Mais chaque nombre doit d'abord être mis au carré.", v2 ? "Le petit ² veut dire : ce nombre fois lui-même." : "Les carrés d'abord, puis l'addition.");
      case "signeCarre": return fin(nom("SIG-REL"), "Ton nombre est bon, sans le signe.", "Mais ton signe est à l'envers.", v2 ? "Au carré : deux fois le même signe, donc le résultat est positif." : "Un nombre positif, fois lui-même, reste positif.");
      case "carre2": return fin(nom("CALC"), "Tu es sur la bonne étape.", "Mais le carré, c'est un nombre fois lui-même, pas fois 2.", v2 ? "Au carré : deux fois le même nombre, multipliés entre eux." : "4² = 4 × 4, pas 4 × 2.");
      case "hypoChoix": return fin(nom("HYPO"), "Tu as bien regardé la figure.", "Mais ce côté touche l'angle droit : ce n'est pas l'hypoténuse.", v2 ? "C'est toujours le plus long des trois côtés." : "Pose le doigt sur l'angle droit : l'hypoténuse est en face.");
      case "hypo": return fin(nom("HYPO"), "Tu as bien mis les côtés au carré.", x.hyp ? "Mais pour l'hypoténuse, on additionne les deux carrés." : "Mais ce côté n'est pas l'hypoténuse : on soustrait.",
        v2 ? "Repère l'angle droit : l'hypoténuse est en face, c'est le plus long côté." : x.hyp ? "Hypoténuse² = côté² + côté²." : "Pour un petit côté : côté² = hypoténuse² − autre côté².");
      case "sansCarreP": return fin("Le carré a disparu", "Tu as les bons côtés.", "Mais Pythagore porte sur les carrés des côtés.", v2 ? "Chaque longueur s'écrit avec un ² dans l'égalité." : "Mets chaque longueur au carré avant d'additionner ou de soustraire.");
      case "sansDeux": return fin("La division a disparu", "Ton addition est juste.", "Mais le milieu, c'est la moyenne : il reste à diviser par 2.", v2 ? "Le milieu est à mi-chemin : la moitié de la somme." : "Relis la formule jusqu'au bout : ÷ 2.");
      case "diff": return fin("Une différence au lieu d'une somme", "Tu as bien pris les coordonnées.", "Mais pour le milieu, on additionne les deux coordonnées.", v2 ? "La moyenne de deux nombres : leur somme, divisée par 2." : "(x₁ + x₂) ÷ 2 : un plus, pas un moins.");
      case "inverse": return fin("Pente à l'envers", "Tu as les bons écarts.", "Mais la pente, c'est l'écart des y divisé par l'écart des x.", v2 ? "On avance de 1 : la pente dit de combien on monte. Les y en haut." : "En haut les y, en bas les x.");
      case "ordre": return fin(nom("PENTE-ORD"), "Tu as les bons nombres.", "Mais le premier point n'est pas le même en haut et en bas.", v2 ? "En haut y₂ − y₁, en bas x₂ − x₁ : le même point 2 en premier." : "Même point en premier, en haut et en bas.");
      case "axeInv": return fin(nom("AXE-INV"), "Tu es sur la bonne droite.", x.axe === "y" ? "Mais sur l'axe des ordonnées, c'est x qui vaut 0." : "Mais sur l'axe des abscisses, c'est y qui vaut 0 : il faut résoudre l'équation.",
        v2 ? "Sur l'axe vertical, x vaut toujours 0. Sur l'axe horizontal, y vaut toujours 0." : x.axe === "y" ? "Remplace x par 0, puis calcule y." : "Remplace y par 0, puis trouve x.");
      case "remplace0": return fin("Le remplacement ne tient pas", "Tu es sur la bonne étape.", "Mais x vaut 0 : m × 0, ce n'est pas m.", v2 ? "Tout nombre fois 0 donne 0." : "Remplace x par 0, puis calcule.");
      case "remplace": {                                                              // les mots de l'étape : pas de « coordonnée » en Pythagore, ni de formule dans un calcul (Q37)
        if (x.etape === "calcul") return fin("Ce n'est pas le bon résultat", "Tu es sur la bonne étape.", "Mais ta ligne ne vaut pas le calcul de départ.", v2 ? "Refais-le au brouillon, un nombre à la fois." : "Reprends le calcul, une opération à la fois.");
        const quoi = x.etape === "pyth" ? "une longueur" : x.etape === "axeY" ? "un nombre" : "une coordonnée";
        return fin("Le remplacement ne tient pas", "Tu es sur la bonne étape.", x.etape === "pyth" ? "Mais ta ligne ne suit pas l'égalité de Pythagore avec ces longueurs." : "Mais ta ligne ne suit pas la formule avec ces nombres.", v2 ? "Écris la formule, puis remplace " + quoi + " à la fois." : "Remplace chaque lettre par son nombre, sans rien changer d'autre."); }
      case "rac": {
        const v = F(x.saisi), R = F(x.R), teste = F(x.carre).fois(F(x.carre)).egal(R) ? ecr(v) + " × " + ecr(v) + " ne fait pas " + ecr(R) + "." : ecr(v) + " × " + ecr(v) + " = " + ecr(F(x.carre)) + ", pas " + ecr(R) + ".";      // 2 pour √16 : « 2 × 2 = 4 » donnerait la réponse
        const regle = v2 ? "Teste ton nombre : fois lui-même, il doit redonner le nombre sous la racine." : "La racine, c'est le chemin retour du carré.";
        if (x.bases && x.cas === "oubli") return fin(nom("RAC-OUB"), "Tu as le bon nombre sous la racine.", "Mais il reste à prendre sa racine.", v2 ? regle : "La racine, c'est le chemin retour du carré.");
        if ((x.tri || x.pyth) && x.cas === "oubli") return fin(nom("RAC-OUB"), "Ce nombre est le carré de la longueur.", "Mais la longueur, c'est sa racine : il manque √.", v2 ? "À la calculatrice : √, puis ce nombre." : "Pythagore donne un carré : finis toujours par la racine.");
        if (x.cas === "carre") return fin(nom("RAC-SQ"), "Tu es sur la bonne étape.", "Mais tu as mis le nombre au carré, au lieu de prendre sa racine.", v2 ? "Ta réponse doit être plus petite que le nombre sous la racine." : regle);
        if (x.bases && x.cas === "signe") return fin("Racine carrée", "Ton nombre est bon, sans le signe.", "Mais une racine carrée n'est jamais négative.", regle);
        if (x.cas === "oubli") return fin(nom("RAC-OUB"), "Ta somme de carrés est juste.", "Mais la longueur, c'est sa racine carrée : il manque √.", v2 ? "Le carré de la longueur vaut ce nombre ; la longueur, c'est sa racine." : "La formule commence par √ : elle porte sur tout le calcul.");
        if (x.cas === "moitie") return fin("Racine carrée", "Tu es sur la bonne étape.", "Mais la racine carrée n'est pas la moitié.", v2 ? "Teste : " + teste : regle);
        if (x.cas === "signe") return fin("Racine carrée", "Ton nombre est bon, sans le signe.", "Mais une longueur n'est jamais négative.", regle);
        if (x.cas === "arrondi") return fin("Arrondi au centième", "Tu es tout près.", "Mais l'arrondi au centième garde 2 chiffres après la virgule.", v2 ? "Regarde le 3e chiffre après la virgule : 5 ou plus, on arrondit au-dessus." : "Calcule à la calculatrice, puis garde 2 chiffres après la virgule, bien arrondis.");
        if (x.cas === "essai") return fin(nom("CALC"), "Tu cherches le bon nombre.", "Mais " + teste, v2 ? regle : "Essaie un nombre plus " + (F(x.carre).cmp(R) > 0 ? "petit." : "grand."));
        return fin("Racine carrée", "Tu es sur la bonne étape.", "Mais ce nombre, fois lui-même, ne redonne pas le nombre sous la racine.", regle);
      }
      case "sousRacine": if (x.enonce) return fin("Le nombre sous la racine", "Tu as bien pensé à la racine.", "Mais ce n'est pas le nombre de l'énoncé.", v2 ? "Le nombre sous √ ne change pas : on cherche sa racine." : "Recopie sous √ le nombre de l'énoncé, puis prends sa racine.");
        return fin("Le nombre sous la racine", "Tu as bien pensé à la racine.", "Mais sous la racine, il faut le résultat de ta ligne d'avant.", v2 ? "Relis ta dernière ligne : c'est ce nombre qui va sous √." : "Recopie sous √ le nombre que tu viens de calculer.");
      case "pasDroite": return fin("Ce n'est pas une droite", "Tu as écrit une égalité.", "Mais une droite s'écrit sans x² ni x × y.", v2 ? "Pars de y − y₁ = m(x − x₁) : x et y n'y sont qu'une fois." : "Recopie la formule y − y₁ = m(x − x₁), puis remplace.");
      case "pente": return fin("La pente ne tient pas", "Ta droite passe bien par le point.", "Mais le nombre devant (x − x₁) doit être ta pente m.", v2 ? "Dans y − y₁ = m(x − x₁), m est la pente que tu viens de calculer." : "Remplace m par la pente de l'étape d'avant.");
      case "signePoint": return fin("Un signe dans le point", "Ta pente est la bonne.", "Mais ta droite rate le point : regarde les signes de y₁ et x₁.",
        v2 ? "Si y₁ est négatif, y − (−4) devient y + 4." : "Écris y − (y₁) et x − (x₁) avec des parenthèses, puis enlève-les.");
      case "point": return fin("Le point ne tient pas", "Ta pente est la bonne.", "Mais ta droite ne passe pas par le point de départ.", v2 ? "Remplace x et y par les coordonnées du point : l'égalité doit tenir." : "Remplace x₁ et y₁ par les coordonnées d'un des deux points.");
      case "constante": return fin("Le nombre seul ne tient pas", "Ta pente est restée la même.", "Mais le nombre seul a changé en route.", v2 ? "Un nombre qui change de côté change de signe ; m multiplie aussi x₁." : "Regarde comment tu as développé m(x − x₁), puis fait passer y₁ de l'autre côté.");
      case "ligne": return fin("La ligne ne tient plus", "Ta ligne d'avant était juste.", "Mais celle-ci n'est plus la même droite.", v2 ? "Développe d'abord, puis fais passer un seul terme à la fois." : "Une seule transformation par ligne : développer, puis changer de côté.");
      case "remplaceDroite": return fin("Le remplacement ne tient pas", "Tu es sur la bonne étape.", "Mais ta ligne ne suit pas y − y₁ = m(x − x₁) avec tes nombres.", v2 ? "Écris la formule, puis remplace une lettre à la fois." : "Remplace m par ta pente, x₁ et y₁ par les coordonnées du point.");
      default: return N.expliquer(d, variante);
    }
  }

  /* ---------- le piège d'une leçon (lot 4a : P8, P10, P11) : la ligne piégée, calculée sur l'exemple ---------- */
  function piege(exo, code, parade) {
    const CAT = MM.diag.CATALOGUE, s = etatInitial(exo), es = etapes(exo, "guide", s), nomCode = c => CAT[c] ? CAT[c].nom : c;
    const fin = (depart, faux, bon, detail) => ({ code, nom: nomCode(code), type: "geo", depart, faux, bon, explication: expliquer({ geo: true, code, detail: Object.assign({ geo: true }, detail) }), parade });
    const pt0 = (x, y) => "(" + ecr(x) + ", " + ecr(y) + ")";
    if (code === "AXE-INV") {
      const e = es.find(x => x.sorte === "axeY"); if (!e) return null;
      const m = F(e.m), b = F(e.b), x0 = b.oppose().sur(m);
      return fin("y = " + affine(m, b), x0.estEntier() ? pt0(x0, 0) : "(" + ecr(x0) + " ; 0)", pt0(0, b), { sorte: "axeInv", axe: "y" });
    }
    if (code === "SIG-PAR") {
      const e = es.find(x => x.sorte === "droite"); if (!e) return null;
      const st = clone(s); st.v = {}; st.v[e.de] = exo.valeurs[e.de];
      const m = F(exo.valeurs[e.de]), p = pt(st, e.P);
      if (p[0].estNul() || m.estNul()) return null;
      const g = "y " + (p[1].signe() < 0 ? "+ " + ecr(p[1].abs()) : MOINS + " " + ecr(p[1]));
      if (p[1].estNul()) return null;
      return fin(departEtape(e, st, exo), g + " = " + affine(m, m.fois(p[0])), g + " = " + affine(m, m.fois(p[0]).oppose()), { sorte: "sigPar" });
    }
    if (code === "SIG-REL" && es.some(x => x.frac)) {                                 // B1 : le signe d'une fraction, avec au moins un nombre négatif
      const e = es.find(x => x.sorte === "calcul" && x.frac), bon = N.valeur(E.arbre(e.expr));
      if (bon.estNul() || !e.frac.some(v => F(v).signe() < 0)) return null;
      return fin(e.affiche, e.prefixe + fracTxt(bon.oppose()), e.prefixe + fracTxt(bon), { sorte: "signeFrac" });
    }
    if (code === "SIG-REL" || code === "PRIO") {                                      // B2, P12 : le signe d'un terme, ou le × après le − (la ligne piégée est la ligne d'après)
      const e = es.find(x => x.sorte === "calcul" || x.sorte === "pyth"); if (!e) return null;
      const n0 = E.arbre(departEtape(e, s, exo)), P = N.plats(n0), v0 = N.valeur(n0), k = N.candidats(n0).filter(c => c.code === code && c.detail.sorte !== "resultat").pop();
      if (P.length < 2 || !k) return null;
      let faux;
      if (code === "PRIO") {
        const fs = []; let b = n0.b; while (b && b.t === "mul") { fs.unshift(N.ecrire(b.b, false)); b = b.a; }
        if (!fs.length) return null;
        faux = "(" + ecr(N.valeur(n0.a)) + (n0.t === "sub" ? " " + MOINS + " " : " + ") + N.ecrire(b, false) + ") × " + fs.join(" × ");
      } else {
        const vals = P.map(N.valeurTerme), i = vals.findIndex(v => v0.moins(v).moins(v).egal(k.valeur)); if (i < 0) return null;
        faux = N.ecrireListe(vals.map((v, j) => j === i ? v.oppose() : v));
      }
      return { code, nom: nomCode(code), type: "geo", depart: e.prefixe + departEtape(e, s, exo), faux: e.prefixe + faux, bon: e.prefixe + N.prochaine(n0, "produit"), explication: N.expliquer({ code, detail: k.detail }, 1), parade };
    }
    if (code === "DIV-INV") {                                                         // B1 : 7x = 16 → x = 7/16
      const e = es.find(x => x.rendu === "solution"); if (!e) return null;
      const [a, c] = e.frac.map(F); return fin(exo.enonce, "x = " + fracTxt(a.sur(c)), "x = " + fracTxt(c.sur(a)), { sorte: "divInv" });
    }
    if (code === "RAC-SQ") {                                                          // B2 : √81 = 81²
      const e = es.find(x => x.sorte === "racine" && x.bases), R = e && valeurDe(s, exo, e.de), r = R && R.racine(); if (!r || e.somme) return null;
      return fin("√" + ecr(R), "√" + ecr(R) + " = " + ecr(R.fois(R)), "√" + ecr(R) + " = " + ecr(r), { sorte: "rac", cas: "carre", bases: true, R: R.cle(), saisi: R.fois(R).cle(), carre: R.fois(R).fois(R.fois(R)).cle() });
    }
    if (code === "DELTA-SQ") {                                                         // B2 : le carré d'un négatif écrit sans parenthèses
      const e = es.find(x => x.sorte === "calcul"); if (!e) return null;
      const n0 = E.arbre(e.expr), k = candidats(e, s, exo).find(c => c.code === "DELTA-SQ" && c.detail.sorte === "carreNeg");
      if (!k) return null;
      const faux = e.expr.replace(/\((−\d+)\)²/, "$1²"), suite = N.chaine(n0)[0];
      return fin(e.prefixe === e.expr + " = " ? e.expr : e.prefixe + e.expr, e.prefixe + faux + " = " + ecr(k.valeur), e.prefixe + (suite ? suite.ligne : ecr(N.valeur(n0))), { sorte: "carreNeg", carre: k.detail.carre });
    }
    if (code === "HYPO") {                                                              // P12 : le mauvais côté, ou un plus à la place du moins
      const p = es.find(x => x.sorte === "pyth"), h = es.find(x => x.sorte === "hypo");
      if (p) { const a = F(p.a), b = F(p.b), [g, q] = a.cmp(b) < 0 ? [b, a] : [a, b]; return fin(exo.enonce, p.prefixe + (p.hyp ? ecr(g) + "² " + MOINS + " " + ecr(q) + "²" : ecr(a) + "² + " + ecr(b) + "²"), p.prefixe + departEtape(p, s, exo), { sorte: "hypo", hyp: !!p.hyp }); }
      return h ? fin("L'angle droit est en " + exo.droit, "hypoténuse : " + h.choix.find(c => c !== h.cote), "hypoténuse : " + h.cote, { sorte: "hypoChoix" }) : null;
    }
    if (code === "RAC-SOM" && es.some(x => x.bases && x.somme)) {                        // B2 : √(5² + 12²) = 5 + 12
      const e = es.find(x => x.bases && x.somme), R = valeurDe(s, exo, e.de) || F(exo.valeurs[e.de]), [a, b] = e.somme.map(F), sous = "√(" + ecr(a) + "² + " + ecr(b) + "²)";
      return fin(sous, sous + " = " + ecr(a) + " + " + ecr(b) + " = " + ecr(a.plus(b)), sous + " = √" + ecr(R) + (R.racine() ? " = " + ecr(R.racine()) : " ≈ " + centiemeTexte(arrondi(R))), { sorte: "racSom", bases: true });
    }
    if (code === "RAC-SOM") {                                                           // P12 : √(6² + 8²) = 6 + 8
      const e = es.find(x => x.sorte === "racine" && x.tri); if (!e) return null;
      const R = F(exo.valeurs[e.de]), [a, b] = e.somme.map(F), p = es.find(x => x.id === e.de), pre = prefixeDe(e, "√");
      return fin(p.prefixe + departEtape(p, s, exo), pre + ecr(a) + (b.signe() < 0 ? " " + MOINS + " " : " + ") + ecr(b.abs()) + " = " + ecr(a.plus(b)), pre + "√" + ecr(R) + (R.racine() ? " = " + ecr(R.racine()) : " ≈ " + centiemeTexte(arrondi(R))), { sorte: "racSom" });
    }
    if (code === "RAC-OUB") {
      const e = es.find(x => x.sorte === "racine"); if (!e) return null;
      const R = F(exo.valeurs[e.de]), carre = es.find(x => x.id === e.de), pre = prefixeDe(e, "√");
      return fin(carre.prefixe + ecr(R), pre + ecr(R), pre + racineTexte(R), { sorte: "rac", cas: "oubli", R: R.cle(), saisi: R.cle(), carre: R.fois(R).cle(), tri: !!e.tri, bases: !!e.bases, pyth: exo.modele === "pythagore" });
    }
    return null;
  }

  MM.geo = { SORTES, etape, etatInitial, etapes, attenduValeur, attenduTexte, departEtape, lireDepart, candidats, juger, apres, lireDroite,
    entrer, terminer, pas, nouveau, jouer, score, premiereLigne, reponsesFausses, corrige, construire, expliquer, ecr, affine, racineTexte, piege };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
