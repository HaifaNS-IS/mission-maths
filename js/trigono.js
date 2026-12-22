/* Mission Maths — trigono.js
   Lot 5a : P13 Trigonométrie, au format de la fiche de révision de la prof (exercices 7 à 9).
     nommer   les 3 côtés, vus d'un angle                                  choisir  sin, cos ou tan selon les données
     valeurs  sin, cos et tan d'un angle (ex. 7 : l'hypoténuse d'abord)    cote     un côté, puis un 2e côté (ex. 8) ou l'aire (ex. 9)
     angle    un angle avec sin⁻¹, cos⁻¹ ou tan⁻¹, puis l'autre angle
   Même interface que MM.affine et MM.geo : la page déroule les étapes de la même façon (et.p5, et.trig).
   Il écrit la ligne de calcul (15 × sin 35°), puis le résultat au centième, comme sur sa copie.
   Règle centrale : chaque étape est jugée à partir des valeurs DE L'ÉLÈVE (pas de double pénalité).
   Rien n'est écrit à la main : chaque bonne valeur et chaque réponse fausse est calculée ici, en degrés. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function") { if (!MM.second) require("./second.js"); if (!MM.triangle) require("./triangle.js"); }
  const MOINS = "−", RAD = Math.PI / 180;
  const UNITES = { deg: RAD, rad: 1, gon: Math.PI / 200 };                        // les 3 modes d'une calculatrice
  const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan }, INV = { sin: Math.asin, cos: Math.acos, tan: Math.atan };
  const ROLES = { adj: "adjacent", opp: "opposé", hyp: "hypoténuse" }, FORM = { sin: ["opp", "hyp"], cos: ["adj", "hyp"], tan: ["opp", "adj"] };
  const troque = r => r === "opp" ? "adj" : r === "adj" ? "opp" : r;
  /* La fonction qui relie deux côtés : { f, haut, bas }. */
  function fonction(a, b) { const f = Object.keys(FORM).find(k => FORM[k].includes(a) && FORM[k].includes(b)); return { f, haut: FORM[f][0], bas: FORM[f][1] }; }

  /* ---------- nombres : arrondi et écriture à la française ---------- */
  const arr = (x, d) => { const p = Math.pow(10, d), s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * p + 1e-7) / p; };
  const r2 = x => arr(x, 2);
  const fr = t => String(t).replace("-", MOINS).replace(".", ",");
  const exact = x => Math.abs(x - r2(x)) < 1e-9;
  const cent = x => exact(x) ? fr(r2(x)) : fr(r2(x).toFixed(2));                   // 10 ; 0,6 ; 8,60
  const proche = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
  /* n est-il x arrondi au centième ? Quand x tombe pile entre deux (29,225), les deux arrondis sont acceptés. */
  const arrondiDe = (n, x) => Number.isFinite(x) && (Math.abs(n - r2(x)) < 1e-9 || Math.abs(n - x) <= 0.005 + 1e-7 && Math.abs(Math.abs(n - x) - 0.005) < 1e-7);

  /* ---------- lecture d'un calcul : nombres, + − × ÷, ², √, parenthèses, sin, cos, tan, sin⁻¹… ---------- */
  const num = (v, t) => ({ t: "num", v, txt: t });
  const sansGrp = n => { while (n && n.t === "grp") n = n.a; return n; };
  const norme = t => String(t == null ? "" : t).toLowerCase().replace(/\s+/g, "").replace(/[–−-]/g, "-").replace(/[*·]/g, "×").replace(/[/:]/g, "÷").replace(/⁻¹/g, "^-1").replace(/\^2/g, "²").replace(/[º˚]/g, "°")
    .replace(/\(-1\)(?=\()/g, "^-1").replace(/\^\^/g, "^").replace(/arc(sin|cos|tan)/g, "$1^-1").replace(/a(sin|cos|tan)/g, "$1^-1").replace(/(sin|cos|tan)-1(?=\()/g, "$1^-1");
  const SEULEMENT = "Ici, écris seulement des nombres, ×, ÷, et sin, cos ou tan.";
  function jetons(t) {
    const out = [];
    while (t) {
      let m;
      if ((m = /^(sin|cos|tan)(\^-1)?/.exec(t))) out.push({ k: "fn", f: m[1], inv: !!m[2] });
      else if ((m = /^\d+([.,]\d+)?/.exec(t))) out.push({ k: "num", v: Number(m[0].replace(",", ".")), txt: m[0].replace(".", ",") });
      else if ((m = /^[()+\-×÷°²√]/.exec(t))) out.push({ k: m[0] });
      else throw new Error(SEULEMENT);
      t = t.slice(m[0].length);
    }
    return out;
  }
  function lire(texte) {
    try {
      const J = jetons(norme(texte)); let i = 0;
      if (!J.length) return { ok: false, message: "Écris ta ligne avant de valider." };
      const k = () => J[i] && J[i].k, pris = c => { if (k() !== c) throw new Error(c === ")" ? "Ferme la parenthèse." : "Je n'arrive pas à lire cette ligne."); i++; };
      const debutAtome = c => c === "num" || c === "(" || c === "fn" || c === "√";
      const atome = () => {
        const j = J[i];
        if (!j) throw new Error("Il manque la fin de ta ligne.");
        i++;
        let n;
        if (j.k === "num") n = num(j.v, j.txt);
        else if (j.k === "(") { n = { t: "grp", a: somme() }; pris(")"); }
        else if (j.k === "√") n = { t: "rac", a: atome() };
        else if (j.k === "fn") { if (!debutAtome(k())) throw new Error("Après " + j.f + (j.inv ? "⁻¹" : "") + ", écris " + (j.inv ? "le rapport entre parenthèses." : "l'angle.")); n = { t: "fn", f: j.f, inv: j.inv, a: atome() }; }
        else throw new Error("Je n'arrive pas à lire cette ligne.");
        while (k() === "°") i++;
        while (k() === "²") { i++; n = { t: "car", a: n }; }
        return n;
      };
      const signe = () => { if (k() === "-") { i++; return { t: "neg", a: signe() }; } return atome(); };
      const produit = () => { let n = signe(); for (;;) { if (k() === "×" || k() === "÷") { const o = J[i++].k; n = { t: o === "×" ? "mul" : "div", a: n, b: signe() }; } else if (debutAtome(k())) n = { t: "mul", a: n, b: atome() }; else return n; } };
      const somme = () => { let n = produit(); while (k() === "+" || k() === "-") { const o = J[i++].k; n = { t: o === "+" ? "add" : "sub", a: n, b: produit() }; } return n; };
      const ast = somme();
      if (i < J.length) throw new Error(k() === ")" ? "Une parenthèse est fermée sans être ouverte." : "Je n'arrive pas à lire cette ligne.");
      if (noeuds(ast).some(n => n.t === "div" && evaluer(n.b) === 0)) throw new Error("On ne divise jamais par zéro.");          // comme partout ailleurs : lu, pas compté faux (Q48)
      return { ok: true, ast };
    } catch (e) { return { ok: false, message: e.message }; }
  }
  /* La valeur, dans un mode de calculatrice (deg, rad, gon). tot : arrondir trop tôt, à tot décimales, ce que sort sin, cos, tan (ou le rapport avant ⁻¹). */
  function evaluer(n, unite, tot) {
    const u = UNITES[unite || "deg"], v = m => evaluer(m, unite, tot), a = x => tot == null ? x : arr(x, tot);
    switch (n.t) {
      case "num": return n.v; case "grp": return v(n.a); case "neg": return -v(n.a); case "car": return v(n.a) * v(n.a); case "rac": return Math.sqrt(v(n.a));
      case "add": return v(n.a) + v(n.b); case "sub": return v(n.a) - v(n.b); case "mul": return v(n.a) * v(n.b); case "div": return v(n.a) / v(n.b);
      case "fn": return n.inv ? INV[n.f](a(v(n.a))) / u : a(FN[n.f](v(n.a) * u));
    }
    return NaN;
  }
  function ecrire(n) {
    const par = (m, si) => si.includes(m.t) ? "(" + ecrire(m) + ")" : ecrire(m);
    switch (n.t) {
      case "num": return n.txt || fr(n.v); case "grp": return "(" + ecrire(n.a) + ")"; case "neg": return MOINS + ecrire(n.a); case "car": return par(n.a, ["neg", "mul", "div", "add", "sub", "fn"]) + "²";
      case "rac": return "√" + ecrire(n.a);
      case "add": return ecrire(n.a) + " + " + ecrire(n.b); case "sub": return ecrire(n.a) + " " + MOINS + " " + ecrire(n.b);
      case "mul": return ecrire(n.a) + " × " + ecrire(n.b); case "div": return ecrire(n.a) + " ÷ " + ecrire(n.b);
      case "fn": { const s = sansGrp(n.a); if (!n.inv) return n.f + " " + (s.t === "num" ? ecrire(s) + "°" : ecrire(n.a)); return n.f + "⁻¹" + (n.a.t === "grp" ? ecrire(n.a) : "(" + ecrire(n.a) + ")"); }
    }
    return "";
  }
  const noeuds = n => !n ? [] : [n].concat(noeuds(n.a), n.b ? noeuds(n.b) : []);
  const estNombre = n => { n = sansGrp(n); return n.t === "num" || (n.t === "neg" && sansGrp(n.a).t === "num"); };
  /* Le nom recopié devant (« EF = », « ∠A ≈ », « sin B = ») est retiré, comme un = ou un ≈ seul en tête. */
  function sansNom(e, texte) {
    let t = String(texte == null ? "" : texte).replace(/\s+/g, "").replace(/<|angle/gi, "∠");
    const nom = String(e.prefixe || "").replace(/[\s=≈]/g, "").toLowerCase();
    for (const n of [nom, nom.replace("∠", "")]) if (n && t.toLowerCase().startsWith(n) && /^[=≈]/.test(t.slice(n.length))) { t = t.slice(n.length); break; }
    return t.replace(/^[=≈]+/, "");
  }

  /* ---------- le chemin : les étapes d'un exercice, selon le mode ---------- */
  const NOMF = f => ROLES[FORM[f][0]] + " ÷ " + ROLES[FORM[f][1]];
  const INDICES = {
    role: "Pose le doigt sur l'angle : l'opposé est en face, l'adjacent le touche. L'hypoténuse est en face de l'angle droit.",
    fn: "Nomme tes deux côtés. Puis cherche la formule qui contient ces deux-là, et eux seuls.",
    calc: "Écris le rapport : côté cherché en haut, on multiplie ; en bas, on divise.",
    angle: "Le rapport de deux côtés donne sin, cos ou tan. La touche ⁻¹ remonte à l'angle.",
    res: "Calculatrice en degrés : sin 30 doit donner 0,5. Garde 2 chiffres après la virgule.",
    pyth: "Pythagore : hypoténuse² = côté² + côté². Finis par la racine.", second: "Repars de l'énoncé avec un autre rapport, ou Pythagore.",
    aire: "La base et la hauteur sont les deux côtés de l'angle droit.", autre: "Les trois angles font 180°. L'angle droit en prend déjà 90.",
    valeur: "Écris la formule, puis remplace chaque côté par sa longueur."
  };
  const etape = o => Object.assign({ p5: true, trig: true, simple: true, prefixe: "" }, o, { voirPrefixe: !!o.prefixe });
  const C = (exo, r) => exo.cotes[r];                                              // le nom d'un côté : C(exo, "opp") = "BC"
  const tiers = (a, b) => ["adj", "opp", "hyp"].find(r => r !== a && r !== b);
  function etapes(exo, mode, etat) {
    const s = etat || etatInitial(), X = exo.noms[0], out = [], aj = o => { const e = etape(o); out.push(e); };
    const roles = (a, b, na, nb) => { [[a, na, "r1"], [b, nb, "r2"]].forEach(([r, n, id]) => aj({ id, sorte: "role", type: "choix", role: r, choix: [ROLES.opp, ROLES.adj, ROLES.hyp], nom: n + " : " + C(exo, r), consigne: "Vu de l'angle " + X + ", " + C(exo, r) + " est…", indice: INDICES.role })); };
    const choix = () => aj({ id: "fn", sorte: "fonction", type: "choix", choix: ["sin", "cos", "tan"], nom: "sin, cos ou tan ?", consigne: "Lequel relie ces deux côtés ?", indice: INDICES.fn });
    if (exo.modele === "nommer") for (const r of ["hyp", "opp", "adj"]) aj({ id: r, sorte: "nom", type: "choix", role: r, choix: ["adj", "opp", "hyp"].map(q => C(exo, q)).sort(), nom: r === "hyp" ? "L'hypoténuse" : r === "opp" ? "Le côté opposé à l'angle " + X : "Le côté adjacent à l'angle " + X, consigne: "Touche le nom du côté.", indice: INDICES.role });
    if (exo.modele === "choisir") { if (mode === "guide") exo.cherche === "angle" ? roles(exo.k1, exo.k2, "Le 1er côté", "Le 2e côté") : roles(exo.connu, exo.cherche, "Tu connais", "Tu cherches"); choix(); }
    if (exo.modele === "valeurs") {
      if (exo.pyth) { const n = C(exo, "hyp"); aj({ id: "hyc", sorte: "calc", but: "hyp", type: "calcul", nom: "Calcule " + n, prefixe: n + " = ", consigne: "Avec Pythagore : écris le calcul.", indice: INDICES.pyth }); aj({ id: "hy", sorte: "res", de: "hyc", but: "hyp", type: "resultat", nom: "Le résultat", prefixe: n + " = ", consigne: "Le résultat du calcul.", indice: INDICES.pyth }); }
      for (const f of ["sin", "cos", "tan"]) aj({ id: f, sorte: "valeur", f, type: "valeurTrig", nom: f + " " + X, prefixe: f + " " + X + " = ", consigne: "Fraction, ou décimal au centième.", indice: INDICES.valeur });
    }
    if (exo.modele === "cote") {
      const n = C(exo, exo.cherche), F0 = fonction(exo.connu, exo.cherche);
      if (mode === "guide") roles(exo.connu, exo.cherche, "Tu connais", "Tu cherches");
      if (mode !== "complet") choix();
      aj({ id: "calc", sorte: "calc", but: "cote", type: "calcul", nom: "Calcule " + n, prefixe: n + " = ", indice: INDICES.calc,
        consigne: mode === "guide" ? rapportTexte(exo, F0) + ". Isole " + n + ", écris le calcul." : "Écris le calcul, avec sin, cos ou tan." });
      aj({ id: "res", sorte: "res", de: "calc", but: "cote", type: "resultat", nom: "Le résultat", prefixe: n + (exact(exo.x1) ? " = " : " ≈ "), consigne: "À la calculatrice, arrondi au centième.", indice: INDICES.res });
      if (exo.suite === "cote") { const d = C(exo, exo.tiers); aj({ id: "calc2", sorte: "calc", but: "cote2", type: "calcul", nom: "Calcule " + d, prefixe: d + " = ", consigne: "Avec l'angle ou avec Pythagore, au choix.", indice: INDICES.second }); aj({ id: "res2", sorte: "res", de: "calc2", but: "cote2", type: "resultat", nom: "Le résultat", prefixe: d + " ≈ ", consigne: "À la calculatrice, arrondi au centième.", indice: INDICES.res }); }
      if (exo.suite === "aire") { aj({ id: "calc2", sorte: "calc", but: "aire", type: "calcul", nom: "Calcule l'aire", prefixe: "Aire = ", consigne: "Écris le calcul de l'aire du triangle.", indice: INDICES.aire }); aj({ id: "res2", sorte: "res", de: "calc2", but: "aire", type: "resultat", nom: "Le résultat", prefixe: "Aire ≈ ", consigne: "Arrondi au centième si besoin.", indice: INDICES.aire }); }
    }
    if (exo.modele === "angle") {
      if (mode === "guide") roles(exo.k1, exo.k2, "Le 1er côté", "Le 2e côté");
      if (mode !== "complet") choix();
      aj({ id: "calc", sorte: "calc", but: "angle", type: "calcul", nom: "Calcule l'angle " + X, prefixe: "∠" + X + " = ", indice: INDICES.angle, consigne: mode === "guide" ? rapportTexte(exo, exo.fn) + ". Remonte à l'angle avec ⁻¹." : "Écris le calcul, avec sin⁻¹, cos⁻¹ ou tan⁻¹." });
      aj({ id: "res", sorte: "res", de: "calc", but: "angle", type: "resultat", nom: "Le résultat", prefixe: "∠" + X + (exact(exo.A) ? " = " : " ≈ "), consigne: "En degrés, arrondi au centième.", indice: Math.abs(exo.A - 30) < 0.01 ? INDICES.res.replace("sin 30 doit donner 0,5", "tan 45 doit donner 1") : INDICES.res });      // l'angle cherché vaut 30° : ce test donnerait la réponse
      if (exo.autre) aj({ id: "autre", sorte: "autre", type: "resultat", nom: "L'angle " + exo.noms[2], prefixe: "∠" + exo.noms[2] + " ≈ ", consigne: "Déduis-le de l'angle " + X + ", au centième.", indice: INDICES.autre });
    }
    for (const e of out) e.attendu = attenduTexte(e, s, exo);
    return out;
  }
  /* « sin 35° = EF ÷ 15 », « tan A = 7 ÷ 9 » */
  function rapportTexte(exo, F0) {
    const val = r => exo.val[r] != null ? fr(exo.val[r]) : C(exo, r);
    return F0.f + " " + (exo.angle != null ? exo.angle + "°" : exo.noms[0]) + " = " + val(F0.haut) + " ÷ " + val(F0.bas);
  }

  /* ---------- l'état : SES valeurs (clé d'étape → nombre ; « err » si sa calculatrice ne peut rien afficher) ---------- */
  const clone = o => JSON.parse(JSON.stringify(o));
  function etatInitial() { return { v: {} }; }
  const sa = (s, id) => s && s.v && s.v[id] != null ? s.v[id] : null;
  const lireDepart = () => null;
  const nbr = v => typeof v === "number" ? v : NaN;
  const via = (exo, de, vers, x) => { const F0 = fonction(de, vers), t = FN[F0.f](exo.angle * RAD); return F0.haut === vers ? x * t : x / t; };       // un côté à partir d'un autre et de l'angle
  const pythagore = (a, va, b, vb) => a === "hyp" ? Math.sqrt(va * va - vb * vb) : b === "hyp" ? Math.sqrt(vb * vb - va * va) : Math.hypot(va, vb);
  const sonY = (s, exo) => sa(s, "res") != null ? nbr(sa(s, "res")) : r2(exo.x1);   // le 1er côté, comme il l'a écrit
  /* Les valeurs justes d'une étape de calcul : la vraie, et celles qui partent de SES valeurs arrondies. */
  function justes(e, s, exo) {
    if (e.but === "hyp") return [exo.h];
    if (e.but === "cote") return [exo.x1];
    if (e.but === "angle") return [exo.A];
    const y = sonY(s, exo), v = exo.v;
    if (e.but === "cote2") return [exo.x2, via(exo, exo.cherche, exo.tiers, y), pythagore(exo.connu, v, exo.cherche, y)];
    return [v * y / 2, v * nbr(sa(s, "calc") != null ? sa(s, "calc") : exo.x1) / 2, v * exo.x1 / 2];
  }
  function refsResultat(e, s, exo) { return [sa(s, e.de) != null ? nbr(sa(s, e.de)) : NaN].concat(justes(e, s, exo)); }

  /* La ligne modèle d'une étape de calcul (à partir de SES valeurs pour la suite). */
  function ligneCalcul(e, s, exo) {
    if (e.but === "hyp") return "√(" + fr(exo.val.opp) + "² + " + fr(exo.val.adj) + "²)";
    if (e.but === "angle") return exo.fn.f + "⁻¹(" + fr(exo.val[exo.fn.haut]) + " ÷ " + fr(exo.val[exo.fn.bas]) + ")";
    if (e.but === "aire") return fr(exo.v) + " × " + cent2(sonY(s, exo), exo.x1) + " ÷ 2";
    return ligneCote(exo, exo.connu, e.but === "cote2" ? exo.tiers : exo.cherche, exo.v);
  }
  const cent2 = (y, vraie) => exact(vraie) ? fr(y) : fr(y.toFixed(2));               // 10,00 : il garde les deux chiffres
  function ligneCote(exo, de, vers, v, sansTroc) { const F0 = fonction(de, vers); return fr(v) + (F0.haut === vers ? " × " : " ÷ ") + F0.f + " " + exo.angle + "°"; }
  function attenduTexte(e, s, exo) {
    if (e.sorte === "nom") return C(exo, e.role);
    if (e.sorte === "role") return ROLES[e.role];
    if (e.sorte === "fonction") return exo.fn.f;
    if (e.sorte === "calc") return e.prefixe + ligneCalcul(e, s, exo);
    if (e.sorte === "res") { const l = sa(s, e.de), x = typeof l === "number" ? l : justes(e, s, exo)[0]; return e.prefixe + cent(x) + (e.but === "angle" ? "°" : ""); }
    if (e.sorte === "autre") return e.prefixe + cent(90 - (sa(s, "res") != null ? nbr(sa(s, "res")) : r2(exo.A))) + "°";
    if (e.sorte === "valeur") { const x = rapportDe(exo, s, e.f); return e.prefixe.replace(" = ", exact(x) ? " = " : " ≈ ") + cent(x); }
    return "";
  }
  /* sin, cos ou tan à partir des côtés, avec SON hypoténuse si elle vient d'être calculée. */
  function cotesConnus(exo, s) { return { opp: exo.o, adj: exo.a, hyp: exo.pyth && sa(s, "hy") != null && nbr(sa(s, "hy")) > 0 ? nbr(sa(s, "hy")) : exo.h }; }
  const rapportDe = (exo, s, f) => { const c = cotesConnus(exo, s); return c[FORM[f][0]] / c[FORM[f][1]]; };

  /* ---------- jugement d'une étape ---------- */
  const illisible = message => ({ statut: "illisible", message });
  function verdict(e, statut, o) {
    const v = Object.assign({ statut, code: null, diag: null, fin: true }, o);
    v.saisie = v.ecrit = (e.prefixe || "") + (o.ecrit || "");
    v.ast = v.ecrit;
    const CAT = MM.diag.CATALOGUE;
    if (statut === "faux" && v.precision && v.code && CAT[v.code]) v.precision = CAT[v.code].nom + " : " + v.precision;
    return v;
  }
  const faux = (e, o, code, sorte, plus) => verdict(e, "faux", Object.assign(o, { code: code || null, diag: { trig: true, code: code || null, detail: Object.assign({ trig: true, sorte }, plus) }, precision: o.attendu + " attendu, pas " + (e.prefixe || "") + o.ecrit }));
  function juger(e, s, prev, premiere, entree, exo) {
    if (e.type === "choix") return jugerChoix(e, s, entree, exo);
    if (e.sorte === "calc") return jugerCalcul(e, s, entree, exo);
    if (e.sorte === "valeur") return jugerValeur(e, s, entree, exo);
    return jugerResultat(e, s, entree, exo);
  }
  const plat = t => String(t == null ? "" : t).trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function jugerChoix(e, s, texte, exo) {
    const mot = e.choix.find(c => plat(c) === plat(texte));
    if (!mot) return illisible("Choisis une des réponses.");
    const o = { ecrit: mot, valeur: mot, attendu: attenduTexte(e, s, exo) };
    if (mot === o.attendu) return verdict(e, "juste", o);
    if (e.sorte === "fonction") {
      const bon = exo.fn.f;
      return bon !== "tan" && mot !== "tan" ? faux(e, o, "OPP-ADJ", "fnTroque") : faux(e, o, null, "fonction", { hyp: mot !== "tan" });
    }
    const dit = e.sorte === "role" ? Object.keys(ROLES).find(r => ROLES[r] === mot) : Object.keys(exo.cotes).find(r => exo.cotes[r] === mot);
    return dit === "hyp" || e.role === "hyp" ? faux(e, o, "HYPO", dit === "hyp" ? "hypTrop" : "hypManquee", { nomme: e.sorte === "nom" }) : faux(e, o, "OPP-ADJ", "troque");
  }

  /* La ligne de calcul : juste si elle vaut un des calculs justes, quelle que soit son écriture. */
  function jugerCalcul(e, s, texte, exo) {
    const t = sansNom(e, texte);
    if (/[=≈]/.test(t)) return illisible("Une ligne à la fois : d'abord le calcul, le résultat juste après.");
    const l = lire(t);
    if (!l.ok) return illisible(l.message);
    if (estNombre(l.ast)) return illisible(e.but === "aire" || e.but === "hyp" ? "Écris d'abord le calcul. Le résultat vient juste après." : "Écris d'abord le calcul, avec sin, cos ou tan. Le résultat vient juste après.");
    const v = evaluer(l.ast), o = { ecrit: ecrire(l.ast), valeur: Number.isFinite(v) ? v : "err", attendu: attenduTexte(e, s, exo) };
    if (justes(e, s, exo).some(x => proche(v, x))) return verdict(e, "juste", o);
    const k = candidatsCalcul(e, s, exo).find(c => proche(v, c.v));
    if (k) return faux(e, o, k.code, k.sorte, k.plus);
    const d = parLaForme(e, exo, l.ast, v);
    return faux(e, o, d.code, d.sorte, d.plus);
  }
  /* Les calculs faux qu'une erreur type produit (valeurs calculées). */
  function candidatsCalcul(e, s, exo) {
    const out = [], aj = (code, v, sorte, ligne, plus) => { if (Number.isFinite(v)) out.push({ code, v, sorte, ligne, plus }); };
    if (e.but === "hyp") { const { opp: a, adj: b } = exo.val; aj("HYPO", Math.sqrt(Math.abs(a * a - b * b)), "hypMoins", "√(" + fr(Math.max(a, b)) + "² − " + fr(Math.min(a, b)) + "²)"); aj("RAC-SOM", a + b, "racSom", fr(a) + " + " + fr(b)); aj("RAC-OUB", a * a + b * b, "racOub", fr(a) + "² + " + fr(b) + "²"); }
    if (e.but === "cote" || e.but === "cote2") {
      const k = exo.connu, c = e.but === "cote" ? exo.cherche : exo.tiers, F0 = fonction(k, c), haut = F0.haut === c, th = exo.angle * RAD, op = haut ? " ÷ " : " × ";
      const ligne = (f, o) => fr(exo.v) + o + f + " " + exo.angle + "°";
      aj("TRIG-OP", haut ? exo.v / FN[F0.f](th) : exo.v * FN[F0.f](th), "trigOp", ligne(F0.f, op), { f: F0.f, cherche: c });
      if (F0.f !== "tan") aj("OPP-ADJ", via(exo, troque(k), troque(c), exo.v), "calcTroque", ligne(F0.f === "sin" ? "cos" : "sin", haut ? " × " : " ÷ "));
      aj(null, FN[F0.f](th) / exo.v, "envers", F0.f + " " + exo.angle + "° ÷ " + fr(exo.v));
      if (e.but === "cote2") { const y = sonY(s, exo); if (k === "hyp") { aj("HYPO", Math.hypot(exo.v, y), "hypPlus", "√(" + fr(exo.v) + "² + " + fr(y) + "²)"); aj("RAC-OUB", exo.v * exo.v - y * y, "racOub", fr(exo.v) + "² − " + fr(y) + "²"); } }
    }
    if (e.but === "angle") aj("OPP-ADJ", 90 - exo.A, "angleTroque", (exo.fn.f === "sin" ? "cos" : exo.fn.f === "cos" ? "sin" : "tan") + "⁻¹(" + (exo.fn.f === "tan" ? fr(exo.val.adj) + " ÷ " + fr(exo.val.opp) : fr(exo.val[exo.fn.haut]) + " ÷ " + fr(exo.val.hyp)) + ")");
    if (e.but === "aire") { const y = sonY(s, exo); aj("AIRE-2", exo.v * y, "aire2", fr(exo.v) + " × " + cent2(y, exo.x1)); aj("AIRE-2", exo.v * exo.x1, "aire2"); }
    return out;
  }
  /* Sinon, on lit la forme de sa ligne : la fonction choisie, les nombres recopiés, les parenthèses. */
  function parLaForme(e, exo, ast, v) {
    const N = noeuds(ast), fns = N.filter(n => n.t === "fn"), nombres = N.filter(n => n.t === "num").map(n => n.v), d = (sorte, code, plus) => ({ sorte, code: code || null, plus });
    if (e.but === "hyp") return d("pythAutre");
    if (e.but === "aire") return d("aireAutre");
    if (e.but === "angle") {
      const { haut, bas, f } = exo.fn, h = exo.val[haut], b = exo.val[bas];
      if (!fns.length) return d(proche(v, h / b) || proche(v, b / h) ? "rapportSeul" : "sansTrigA");
      if (fns.some(n => !n.inv)) return d("sansMoinsUn");
      if (ast.t === "div" && ast.a.t === "fn") return d("parentheses");
      if (!Number.isFinite(v)) return d("retourne");
      if (fns[0].f !== f) return f !== "tan" && fns[0].f !== "tan" ? d("angleTroque", "OPP-ADJ") : d("fonction", null, { hyp: fns[0].f !== "tan" });
      return d(nombres.every(n => n === h || n === b) ? "operationA" : "recopie");
    }
    if (e.but === "cote2" && !fns.length) return d(N.some(n => n.t === "car" || n.t === "rac") ? "pythAutre" : "sansTrig");
    const F0 = fonction(exo.connu, e.but === "cote" ? exo.cherche : exo.tiers);
    if (!fns.length) return d("sansTrig");
    if (fns.some(n => n.inv)) return d("moinsUn");
    if (fns[0].f !== F0.f) return F0.f !== "tan" && fns[0].f !== "tan" ? d("calcTroque", "OPP-ADJ") : d("fonction", null, { hyp: fns[0].f !== "tan" });
    return d(nombres.every(n => n === exo.v || n === exo.angle) ? "operation" : "recopie");
  }

  /* Le résultat : un seul nombre, au centième, à partir de SA ligne de calcul. */
  function lireNombre(e, texte) {
    const t = sansNom(e, texte).replace(/cm²?$/i, "").replace(/°$/, "");
    const l = lire(t);
    if (!l.ok) return { ok: false, message: l.message === SEULEMENT ? "Écris le résultat : un seul nombre." : l.message };
    if (!estNombre(l.ast)) return { ok: false, message: "Écris le résultat : un seul nombre." };
    return { ok: true, n: evaluer(l.ast), dec: (/[.,](\d+)/.exec(t) || ["", ""])[1].length, ecrit: ecrire(sansGrp(l.ast)) };
  }
  function jugerResultat(e, s, texte, exo) {
    const m = sansNom(e, texte).split(/[=≈]/);                                        // « 90° − 34,85° = 55,15° », comme dans la démarche modèle (Q39) : le calcul est vrai, on lit son résultat
    if (m.length === 2) { const c = lire(m[0]), r = lireNombre(e, m[1]); if (c.ok && r.ok && Math.abs(evaluer(c.ast) - r.n) < 0.0051) texte = m[1]; }
    const l = lireNombre(e, texte);
    if (!l.ok) return illisible(l.message);
    // le même message que le nombre soit bon ou non : il ne dit rien de la réponse
    if (l.dec > 2) return illisible("Arrondis au centième : garde 2 chiffres après la virgule.");
    const deg = e.but === "angle" || e.sorte === "autre" ? "°" : "", o = { ecrit: l.ecrit + deg, valeur: l.n, attendu: attenduTexte(e, s, exo) };
    if (e.sorte === "autre") {
      const a = sa(s, "res") != null ? nbr(sa(s, "res")) : r2(exo.A);
      if (arrondiDe(l.n, 90 - a) || arrondiDe(l.n, 90 - exo.A)) return verdict(e, "juste", o);
      return faux(e, o, null, arrondiDe(l.n, 180 - a) ? "somme180" : arrondiDe(l.n, a) ? "memeAngle" : "autreAutre");
    }
    if (refsResultat(e, s, exo).some(x => arrondiDe(l.n, x))) return verdict(e, "juste", o);
    if (sa(s, e.de) === "err") return verdict(e, "juste", o);                        // après une ligne impossible, rien à calculer : pas de 2e pénalité
    const x = sa(s, e.de) != null ? nbr(sa(s, e.de)) : justes(e, s, exo)[0], src = sa(s, e.de + "T") ? lire(sa(s, e.de + "T")) : null, a = src && src.ok ? src.ast : null;
    const colle = v => Number.isFinite(v) && l.dec > 0 && Math.abs(l.n - arr(v, l.dec)) < 1e-9;
    const trig = a && noeuds(a).some(n => n.t === "fn");
    if (trig && ["rad", "gon"].some(u => colle(evaluer(a, u)))) return faux(e, o, "RADIANS", "radians", { angle: e.but === "angle" });
    if (trig && [1, 2].some(d => { const v = evaluer(a, "deg", d); return Number.isFinite(v) && arrondiDe(l.n, v); })) return faux(e, o, null, "tot");
    if (Math.abs(l.n - x) <= 0.11 || l.n === Math.round(x)) return faux(e, o, null, "arrondi");
    return faux(e, o, null, "calculette", { trig });
  }

  /* sin B = 6/10 : une fraction (simplifiée ou non) ou un décimal. */
  function jugerValeur(e, s, texte, exo) {
    // « sin R = 12 ÷ 15 = 0,8 », comme dans la démarche modèle (Q39) : chaque écriture est jugée, une seule fausse suffit
    const morceaux = sansNom(e, texte).split(/[=≈]/);
    if (morceaux.length === 2 && morceaux.every(m => m.trim())) {
      const vs = morceaux.map(m => jugerValeur(e, s, m, exo));
      return vs.find(v => v.statut === "illisible") || vs.find(v => v.statut === "faux") || vs[0];
    }
    const l = lire(sansNom(e, texte));
    if (!l.ok) return illisible(l.message === SEULEMENT ? "Écris une fraction ou un nombre décimal." : l.message);
    const n = sansGrp(l.ast), frac = n.t === "div" && estNombre(n.a) && estNombre(n.b);
    if (!frac && !estNombre(n)) return illisible("Écris une fraction ou un nombre décimal.");
    const v = evaluer(n), dec = frac ? 0 : ((n.txt || (n.a && n.a.txt) || "").split(",")[1] || "").length, c = cotesConnus(exo, s), x = rapportDe(exo, s, e.f), vrai = exo[FORM[e.f][0] === "opp" ? "o" : "a"] / (e.f === "tan" ? exo.a : exo.h);
    const vaut = y => proche(v, y) || (!frac && dec >= 2 && Math.abs(v - arr(y, dec)) < 1e-9), o = { ecrit: frac ? ecrire(n).replace(" ÷ ", "/") : ecrire(n), valeur: Number.isFinite(v) ? v : "err", attendu: attenduTexte(e, s, exo) };
    if (vaut(x) || vaut(vrai)) return verdict(e, "juste", o);
    const [h, b] = FORM[e.f], vaut1 = y => vaut(y) || (!frac && dec === 1 && Math.abs(v - arr(y, 1)) < 1e-9);
    if (vaut1(c[troque(h)] / c[troque(b)])) return faux(e, o, "OPP-ADJ", "valTroque", { f: e.f });
    if (!frac && Math.abs(v - x) <= 0.05) return faux(e, o, null, "arrondiV");
    if (vaut1(1 / x)) return faux(e, o, null, "retourneV", { f: e.f });
    for (const p of ["opp", "adj", "hyp"]) for (const q of ["opp", "adj", "hyp"]) if (p !== q && vaut1(c[p] / c[q])) return faux(e, o, null, "bas", { f: e.f });
    return faux(e, o, null, "valeurAutre", { f: e.f });
  }

  /* ---------- après une étape : SES valeurs deviennent l'état ; puis le déroulé, le même pour l'app et les tests ---------- */
  function apres(s, e, v) {
    const o = clone(s); o.v = o.v || {};
    if (e.sorte === "calc") { o.v[e.id] = v.valeur; o.v[e.id + "T"] = String(v.ecrit).slice((e.prefixe || "").length); }
    if (e.sorte === "res") o.v[e.id] = v.valeur;
    return o;
  }
  function entrer(Q) { Q.prev = null; }
  const premiereLigne = (Q, e) => !Q.acceptees.some(a => a.etape === e.id);
  function terminer(Q, e, v) {
    Q.p5 = apres(Q.p5, e, v); Q.etapes = etapes(Q.exo, Q.modeP5, Q.p5); Q.k = Q.etapes.findIndex(x => x.id === e.id) + 1; entrer(Q); Q.fini = Q.k >= Q.etapes.length;
  }
  function pas(Q, entree) {
    const e = Q.etapes[Q.k]; if (!e || Q.fini) return null;
    const v = juger(e, Q.p5, Q.prev, premiereLigne(Q, e), entree, Q.exo);
    if (v.statut === "illisible") return v;
    Q.journal.push({ etape: e.id, saisie: v.saisie, juste: v.statut !== "faux", statut: v.statut, code: v.code || null, precision: v.statut === "faux" ? v.precision || null : null });
    Q.acceptees.push({ etape: e.id, nom: e.nom, texte: v.ecrit, statut: v.statut, code: v.code || null, attendu: v.attendu || null, diag: v.statut === "faux" ? v.diag : null, typeLigne: e.type });
    terminer(Q, e, v);
    return v;
  }
  function nouveau(exo, mode) { const p5 = etatInitial(); return { exo, modeP5: mode, p5, etapes: etapes(exo, mode, p5), k: 0, prev: null, journal: [], acceptees: [], fini: false }; }
  function jouer(exo, mode, entrees) {
    const Q = nouveau(exo, mode); Q.illisibles = [];
    for (const x of entrees) { if (Q.fini) break; const v = pas(Q, x); if (v && v.statut === "illisible") Q.illisibles.push(v.message); }
    return Q;
  }
  const score = (journal, liste) => MM.second.score(journal, liste);

  /* ---------- les réponses fausses de l'exercice : chacune se rejoue (mode, lignes d'avant, sa ligne, le code attendu) ---------- */
  function lesFausses(exo) {
    const out = [], s0 = etatInitial();
    for (const mode of ["complet", "guide"]) {
      const l = etapes(exo, mode, s0); let s = etatInitial(); const avant = [];
      for (const e of l) {
        const aj = (code, saisie) => { if (code && !out.some(f => f.etape === e.id && f.saisie === saisie)) out.push({ mode, avant: avant.slice(), etape: e.id, saisie, code }); };
        if (e.type === "choix") for (const c of e.choix) { const v = jugerChoix(e, s, c, exo); if (v.statut === "faux") aj(v.code, c); }
        else if (e.sorte === "calc") for (const k of candidatsCalcul(e, s, exo)) { if (k.code && k.ligne) aj(k.code, k.ligne); }
        else if (e.sorte === "res" && ["cote", "cote2", "angle"].includes(e.but)) { const r = evaluer(lire(sa(s, e.de + "T")).ast, "rad"); if (Number.isFinite(r) && Math.abs(r) < 1e4) aj("RADIANS", fr(r2(r).toFixed(2))); }
        else if (e.sorte === "valeur") { const c = cotesConnus(exo, s), [h, b] = FORM[e.f]; aj("OPP-ADJ", fr(c[troque(h)]) + "/" + fr(c[troque(b)])); }
        const bonne = attenduTexte(e, s, exo).slice(e.type === "choix" || e.sorte === "valeur" ? 0 : (e.prefixe || "").length), v = juger(e, s, null, true, bonne, exo);
        if (v.statut !== "juste") return null;
        avant.push(bonne); s = apres(s, e, v);
      }
    }
    return out;
  }
  /* Diagnostic sûr : chaque réponse fausse, rejouée, ressort avec son code ; et deux calculs faux ne se ressemblent pas (à 0,1 près). */
  function sansAmbiguite(exo, fausses) {
    for (const f of fausses) { const q = jouer(exo, f.mode, f.avant.concat([f.saisie])), j = q.journal[q.journal.length - 1]; if (!j || j.etape !== f.etape || j.statut !== "faux" || j.code !== f.code) return false; }
    const e = etapes(exo, "complet", etatInitial()).find(x => x.id === "calc"); if (!e) return true;
    const vs = [justes(e, etatInitial(), exo)[0]].concat(candidatsCalcul(e, etatInitial(), exo).map(k => k.v));
    return vs.every((x, i) => vs.every((y, j) => j <= i || Math.abs(x - y) >= 0.1));
  }

  /* ---------- le corrigé : la démarche modèle (saisie = ce qu'il taperait) ---------- */
  function pourquoiRole(exo, r) {
    const [X, R] = exo.noms, n = C(exo, r);
    return r === "hyp" ? n + " est en face de l'angle droit " + R + "." : r === "opp" ? n + " est en face de l'angle " + X + "." : n + " touche l'angle " + X + ", et ce n'est pas l'hypoténuse.";
  }
  function corrige(exo) {
    const out = [], s = { v: {} }, L = (id, nom, ligne, pourquoi, saisie) => out.push({ id, nom, ligne, pourquoi, saisie: saisie === undefined ? null : saisie });
    for (const e of etapes(exo, "guide", etatInitial())) {
      const att = attenduTexte(e, s, exo), nu = att.slice((e.prefixe || "").length);
      if (e.sorte === "nom") L(e.id, ROLES[e.role], ROLES[e.role] + " : " + att, pourquoiRole(exo, e.role), att);
      else if (e.sorte === "role") L(e.id, "Le côté " + C(exo, e.role), C(exo, e.role) + " : " + att, pourquoiRole(exo, e.role), att);
      else if (e.sorte === "fonction") L("fn", "Le rapport", rapportTexte(exo, exo.fn), "On a l'" + ROLES[exo.fn.haut] + " et l'" + ROLES[exo.fn.bas] + " : c'est " + exo.fn.f + ".", att);
      else if (e.sorte === "calc") {
        const F0 = e.but === "cote" ? fonction(exo.connu, exo.cherche) : e.but === "cote2" ? fonction(exo.connu, exo.tiers) : null, c = e.but === "cote" ? exo.cherche : exo.tiers;
        L(e.id, e.nom, att, e.but === "hyp" ? "Pythagore : l'hypoténuse au carré est la somme des deux autres carrés." : e.but === "angle" ? "Le chemin retour : " + exo.fn.f + "⁻¹ donne l'angle à partir du rapport." : e.but === "aire" ? "Les deux côtés de l'angle droit sont la base et la hauteur."
          : (e.but === "cote2" ? C(exo, c) + " est " + (c === "hyp" ? "l'hypoténuse" : "le côté " + ROLES[c]) + " : c'est " + F0.f + ". " : "") + (F0.haut === c ? C(exo, c) + " est en haut de la fraction : on multiplie." : C(exo, c) + " est en bas de la fraction : on divise."), nu);
      } else if (e.sorte === "res") L(e.id, e.nom, att, e.but === "hyp" ? "On calcule sous la racine d'abord." : e.but === "aire" ? "On calcule." : "À la calculatrice, en degrés, arrondi au centième.", nu);
      else if (e.sorte === "autre") L(e.id, e.nom, "∠" + exo.noms[2] + " = 90° " + MOINS + " " + cent(r2(exo.A)) + "° = " + nu, "Dans un triangle rectangle, les deux angles aigus font 90° à eux deux.", nu);
      else if (e.sorte === "valeur") { const c = cotesConnus(exo, s), [h, b] = FORM[e.f], x = c[h] / c[b]; L(e.id, e.nom, e.prefixe + fr(c[h]) + " ÷ " + fr(c[b]) + (exact(x) ? " = " : " ≈ ") + cent(x), e.f + " = " + NOMF(e.f) + ".", fr(c[h]) + "/" + fr(c[b])); }
      const v = juger(e, s, null, true, e.sorte === "valeur" ? att.replace(/^.*[=≈] /, "") : e.type === "choix" ? att : nu, exo);
      if (v.statut === "juste") Object.assign(s, apres(s, e, v));
    }
    return out;
  }
  function reponseTexte(exo) {
    if (exo.modele === "nommer") return ["hyp", "opp", "adj"].map(r => ROLES[r] + " : " + C(exo, r)).join(" ; ");
    if (exo.modele === "choisir") return exo.fn.f;
    return exo.corrige.filter(l => ["res", "res2", "hy", "sin", "cos", "tan", "autre"].includes(l.id)).map(l => l.ligne.replace(/^(.+?) [=≈] .* ([=≈] [^=≈]+)$/, "$1 $2")).join(" ; ");
  }

  /* ---------- un exercice, à partir d'un modèle ----------
     noms : [X l'angle étudié, R l'angle droit, Y] ; angle (en degrés) ; connu, cherche : "opp" | "adj" | "hyp" ; v : la longueur connue.
     { sorte: "nommer" } · { sorte: "choisir", connu, v, cherche, angle } ou { sorte: "choisir", cherche: "angle", cotes } · { sorte: "valeurs", opp, adj, pyth }
     { sorte: "cote", angle, connu, v, cherche, suite: "cote" | "aire" } · { sorte: "angle", cotes: { opp: 7, adj: 9 }, autre }
     dessin : { tour, miroir }. null si l'exercice est hors bornes ou si son diagnostic est ambigu. */
  function construire(m) {
    const noms = m.noms, [X, R, Y] = noms, tri = noms.slice().sort().join(""), nomC = (a, b) => [a, b].sort().join("");
    const exo = { type: "trigono", modele: m.sorte, noms, cotes: { adj: nomC(X, R), opp: nomC(R, Y), hyp: nomC(X, Y) }, val: {} };
    const rect = "Le triangle " + tri + " est rectangle en " + R + ". ", D = m.dessin || {}, donnee = r => exo.cotes[r] + " = " + fr(exo.val[r]), lab = {};
    let theta = m.angle || 38, angleTxt = "";
    if (m.angle != null) { if (!(m.angle > 0 && m.angle < 90)) return null; exo.angle = m.angle; angleTxt = m.angle + "°"; }
    if (m.sorte === "nommer") { exo.consigne = rect + "Nomme ses trois côtés."; exo.enonce = "Triangle " + tri + ", vu de l'angle " + X; theta = m.theta || 38; }
    else if (m.sorte === "valeurs") {
      Object.assign(exo, { o: m.opp, a: m.adj, h: Math.hypot(m.opp, m.adj), pyth: !!m.pyth, fn: fonction("opp", "hyp") });
      Object.assign(exo.val, { opp: m.opp, adj: m.adj }); if (!m.pyth) exo.val.hyp = r2(exo.h);
      if (m.opp === m.adj || (!m.pyth && !exact(exo.h))) return null;
      theta = Math.atan2(m.opp, m.adj) / RAD; for (const r of Object.keys(exo.val)) lab[r] = fr(exo.val[r]); if (m.pyth) lab.hyp = "?";
      const V = "sin " + X + ", cos " + X + " et tan " + X + ".";
      exo.consigne = rect + "Calcule " + (m.pyth ? exo.cotes.hyp + ", puis " : "") + V; exo.enonce = Object.keys(exo.val).map(donnee).join(" ; ");
    } else if (m.sorte === "angle" || (m.sorte === "choisir" && m.cherche === "angle")) {
      const [k1, k2] = Object.keys(m.cotes); Object.assign(exo.val, m.cotes); exo.fn = fonction(k1, k2); exo.k1 = k1; exo.k2 = k2; exo.cherche = "angle";
      const q = exo.val[exo.fn.haut] / exo.val[exo.fn.bas]; if (exo.fn.f !== "tan" && q >= 1) return null;
      exo.A = INV[exo.fn.f](q) / RAD; exo.autre = !!m.autre; theta = exo.A; if (Math.abs(exo.A - 45) < 1) return null;
      lab[k1] = fr(exo.val[k1]); lab[k2] = fr(exo.val[k2]); angleTxt = "?";
      exo.enonce = donnee(k1) + " ; " + donnee(k2);
      exo.consigne = rect + (m.sorte === "choisir" ? "Pour calculer l'angle " + X + ", tu prends sin, cos ou tan ?" : "Calcule l'angle " + X + (m.autre ? ", puis l'angle " + Y : "") + ". Arrondis au centième.");
    } else if (m.sorte === "cote" || m.sorte === "choisir") {
      if (m.angle == null || m.connu === m.cherche) return null;
      Object.assign(exo, { connu: m.connu, cherche: m.cherche, v: m.v, fn: fonction(m.connu, m.cherche), tiers: tiers(m.connu, m.cherche), suite: m.suite || null });
      exo.val[m.connu] = m.v; exo.x1 = via(exo, m.connu, m.cherche, m.v); exo.x2 = via(exo, m.connu, exo.tiers, m.v);
      if (m.suite === "aire" && (m.connu === "hyp" || m.cherche === "hyp")) return null;
      if (Math.max(exo.x1, exo.x2) > 100 || Math.min(exo.x1, exo.x2) < 0.5) return null;
      lab[m.connu] = fr(m.v); lab[m.cherche] = "?";
      exo.enonce = donnee(m.connu) + " ; ∠" + X + " = " + m.angle + "°";
      exo.consigne = rect + (m.sorte === "choisir" ? "Pour calculer " + exo.cotes[m.cherche] + ", tu prends sin, cos ou tan ?" : "Calcule " + exo.cotes[m.cherche] + (m.suite === "cote" ? ", puis " + exo.cotes[exo.tiers] : m.suite === "aire" ? ", puis l'aire du triangle" : "") + ". Arrondis au centième.");
    } else return null;
    if (m.sorte !== "nommer") { exo.formules = "sin = opp ÷ hyp · cos = adj ÷ hyp · tan = opp ÷ adj"; exo.formulesAide = true; }          // affichées avec aide seulement (D115)
    exo.enonceRapport = m.sorte === "nommer" ? exo.enonce : tri + " rectangle en " + R + " : " + exo.enonce;
    exo.figure = { tri: true, noms, theta, tour: D.tour || 0, miroir: !!D.miroir, cotes: lab, angle: angleTxt };
    exo.etapes = etapes(exo, "guide", etatInitial());
    const f = lesFausses(exo); if (!f || !sansAmbiguite(exo, f)) return null;
    exo.fausses = f; exo.erreurs = {};
    for (const x of f) { const l = exo.erreurs[x.code] || (exo.erreurs[x.code] = []), cle = x.etape + ":" + x.saisie; if (!l.includes(cle)) l.push(cle); }
    if (MM.diag.collisions(exo.erreurs).length) return null;
    exo.corrige = corrige(exo); exo.reponseTexte = reponseTexte(exo); exo.reponse = exo.reponseTexte;
    return exo;
  }

  /* ---------- le piège d'une leçon (lecon.preparer) : la ligne piégée, calculée sur l'exemple ---------- */
  function piege(exo, code, parade) {
    const CAT = MM.diag.CATALOGUE, nom = CAT[code] ? CAT[code].nom : code, c = exo.cotes;
    const fin = (depart, fauxL, bon, sorte, plus) => ({ code, nom, type: "trigono", depart, faux: fauxL, bon, explication: expliquer({ trig: true, code, detail: Object.assign({ trig: true, sorte }, plus) }), parade });
    const l = etapes(exo, "complet", etatInitial()), s = etatInitial();
    if (code === "OPP-ADJ" && ["nommer", "choisir", "valeurs"].includes(exo.modele)) return fin("Vu de l'angle " + exo.noms[0], "opposé : " + c.adj + " ; adjacent : " + c.opp, "opposé : " + c.opp + " ; adjacent : " + c.adj, "troque");
    if (code === "HYPO" && exo.modele === "nommer") return fin("L'angle droit est en " + exo.noms[1], "hypoténuse : " + c.adj, "hypoténuse : " + c.hyp, "hypManquee", { nomme: true });
    if (code === "HYPO" && exo.pyth) { const e = l[0], k = candidatsCalcul(e, s, exo).find(x => x.code === "HYPO"); return fin(exo.enonce, e.prefixe + k.ligne, e.attendu, "hypMoins"); }
    if ((code === "RAC-SOM" || code === "RAC-OUB") && exo.pyth) { const e = l[0], k = candidatsCalcul(e, s, exo).find(x => x.code === code); return k ? fin(exo.enonce, e.prefixe + k.ligne, e.attendu, k.sorte) : null; }
    const e1 = l.find(e => e.id === "calc"); if (!e1) return null;
    const depart = rapportTexte(exo, exo.fn);
    if (code === "TRIG-OP" || code === "OPP-ADJ") { const k = candidatsCalcul(e1, s, exo).find(x => x.code === code); return k ? fin(code === "TRIG-OP" ? depart : exo.enonce, e1.prefixe + k.ligne, e1.attendu, k.sorte, k.plus) : null; }
    if (code === "RADIANS") { const r = evaluer(lire(ligneCalcul(e1, s, exo)).ast, "rad"), e2 = l.find(e => e.id === "res"); return Number.isFinite(r) ? fin(e1.attendu, e2.prefixe + fr(r2(r).toFixed(2)), e2.attendu, "radians", { angle: e2.but === "angle" }) : null; }
    if (code === "AIRE-2" && exo.suite === "aire") { const e2 = l.find(e => e.id === "calc2"), k = candidatsCalcul(e2, s, exo)[0]; return fin(exo.enonce, e2.prefixe + k.ligne, e2.attendu, "aire2"); }
    return null;
  }

  /* ---------- l'explication du prof : ce qui est juste, l'endroit exact, la règle ; jamais la valeur juste (D50) ---------- */
  function expliquer(d, variante) {
    const CAT = MM.diag.CATALOGUE, x = (d && d.detail) || {}, code = (d && d.code) || null, v2 = variante === 2, nom = CAT[code] ? CAT[code].nom : "";
    const fin = (titre, bon, ou, regle) => ({ code, titre: code ? nom : titre, bon, ou, regle, suite: "", reflexe: MM.diag.reflexeDe(code, x), variante: v2 ? 2 : 1 });
    const deux = (a, b) => v2 ? b : a;
    switch (x.sorte) {
      case "troque": return fin("", "Ce n'est pas l'hypoténuse, bien vu.", "Mais l'opposé et l'adjacent sont échangés.", deux("Pose le doigt sur l'angle étudié : l'opposé est en face, l'adjacent le touche.", "Un côté qui touche l'angle ne peut pas être en face de lui."));
      case "hypTrop": return fin("", "Tu as bien regardé la figure.", x.nomme ? "Mais ce côté-là, c'est l'hypoténuse." : "Mais ce côté n'est pas l'hypoténuse.", deux("L'hypoténuse est en face de l'angle droit : c'est le plus long côté.", "Pose le doigt sur l'angle droit : le côté en face est l'hypoténuse."));
      case "hypManquee": return fin("", "Tu as bien regardé la figure.", x.nomme ? "Mais l'hypoténuse ne touche jamais l'angle droit." : "Mais ce côté est en face de l'angle droit.", deux("Pose le doigt sur l'angle droit : le côté en face est l'hypoténuse.", "L'hypoténuse est toujours le plus long des trois côtés."));
      case "fnTroque": return fin("", "Tu as bien vu qu'il y a l'hypoténuse.", "Mais l'autre côté n'est pas celui de cette formule.", deux("Regarde s'il est en face de l'angle, ou s'il le touche.", "sin prend le côté d'en face ; cos prend le côté qui touche l'angle."));
      case "fonction": return fin("La mauvaise formule", "Tu as bien pensé à la trigonométrie.", x.hyp ? "Mais cette formule utilise l'hypoténuse : elle n'est pas dans tes données." : "Mais tan n'utilise jamais l'hypoténuse, et elle est dans tes données.", deux("Prends la formule qui contient tes deux côtés, et eux seuls.", "Nomme d'abord les deux côtés, puis relis les trois formules."));
      case "calcTroque": return fin("", "Tu as bien vu qu'il y a l'hypoténuse.", "Mais tu as pris la formule de l'autre côté : opposé et adjacent sont échangés.", deux("Pose le doigt sur l'angle : ce côté est-il en face ?", "sin prend le côté d'en face ; cos prend le côté qui touche l'angle."));
      case "angleTroque": return fin("", "Tu as bien pris les deux longueurs, et la touche ⁻¹.", "Mais l'opposé et l'adjacent sont échangés : tu calcules l'autre angle.", deux("Pose le doigt sur l'angle demandé : l'opposé est en face.", "Renomme les deux côtés, vus de l'angle demandé."));
      case "valTroque": return fin("", "Tu as la bonne sorte de rapport.", "Mais l'opposé et l'adjacent sont échangés.", deux("Pose le doigt sur l'angle : l'opposé est en face, l'adjacent le touche.", "Nomme les trois côtés avant d'écrire la fraction."));
      // la 2e façon de voir dépend du côté cherché : comparer « à l'hypoténuse » n'aide pas quand on la cherche, ni avec tan (Q41)
      case "trigOp": return fin("", "Tu as choisi la bonne formule.", "Mais l'opération est inversée quand tu isoles le côté.", deux("Écris le rapport : côté cherché en haut, on multiplie ; en bas, on divise.",
        x.cherche === "hyp" ? "Compare à la figure : l'hypoténuse doit être le plus long côté." : x.f === "tan" ? "Compare à la figure : ton côté est-il le plus long des deux ?" : "Compare à la figure : ta réponse est-elle plus grande que l'hypoténuse ?"));
      case "envers": return fin("La division est à l'envers", "Tu as choisi la bonne formule.", "Mais la longueur et le rapport sont dans le mauvais ordre.", deux("Écris le rapport, puis isole le côté cherché.", "Une longueur ne peut pas être aussi petite : regarde la figure."));
      case "sansTrig": return fin("Il manque sin, cos ou tan", "Tu as bien pris les nombres de l'énoncé.", "Mais un angle ne se multiplie pas à une longueur.", deux("C'est sin, cos ou tan de l'angle qui relie deux côtés.", "Choisis d'abord la formule, puis remplace l'angle dedans."));
      case "moinsUn": return fin("La touche ⁻¹ en trop", "Tu as pensé à la bonne famille de calcul.", "Mais ⁻¹ sert à trouver un angle, et ici tu le connais.", deux("Angle connu : sin, cos ou tan, sans ⁻¹.", "Le ⁻¹ fait le chemin retour : du rapport vers l'angle."));
      case "sansMoinsUn": return fin("Il manque ⁻¹", "Tu as pris les deux longueurs.", "Mais sin, cos et tan attendent un angle, et ici tu le cherches.", deux("Pour remonter du rapport à l'angle, prends la touche ⁻¹.", "À la calculatrice : SHIFT, puis sin, cos ou tan."));
      case "sansTrigA": return fin("Il manque sin⁻¹, cos⁻¹ ou tan⁻¹", "Tu as pris des longueurs de l'énoncé.", "Mais ce calcul ne donne pas un angle.", deux("Écris le rapport des deux côtés, puis remonte à l'angle avec ⁻¹.", "Choisis la formule d'abord : elle contient tes deux côtés."));
      case "rapportSeul": return fin("Le rapport n'est pas l'angle", "Tu as les deux bonnes longueurs.", "Mais leur quotient est un rapport, pas encore un angle.", deux("Il reste une étape : la touche ⁻¹ de la bonne formule.", "Un rapport n'a pas d'unité ; un angle est en degrés."));
      case "parentheses": return fin("Les parenthèses", "Tu as choisi la touche ⁻¹.", "Mais sans parenthèses, elle ne prend que le premier nombre.", deux("Mets toute la division entre parenthèses.", "La calculatrice lit de gauche à droite : enferme le rapport."));
      case "retourne": return fin("Le rapport est retourné", "Tu as les deux bonnes longueurs.", "Mais ta calculatrice affiche une erreur : ce rapport dépasse 1.", deux("L'hypoténuse va toujours en bas de la fraction.", "L'hypoténuse est le plus long côté : elle divise, elle n'est pas divisée."));
      case "operation": case "operationA": return fin("L'opération ne va pas", "Tu as les bons nombres.", "Mais ils ne sont pas reliés par la bonne opération.", deux("Écris le rapport : un côté ÷ un autre. Puis isole ce que tu cherches.", "En trigonométrie, on multiplie ou on divise, on n'additionne pas."));
      case "recopie": return fin("Un nombre mal recopié", "Tu as choisi la bonne formule.", "Mais un des nombres n'est pas dans l'énoncé.", deux("Relis la longueur et l'angle sur la figure.", "Compare chaque nombre de ta ligne avec l'énoncé."));
      case "radians": return fin("", "Ta ligne de calcul est posée.", "Mais ta calculatrice n'est pas en degrés.", deux("Passe-la en mode DEG, puis refais le calcul.", x.angle ? "Un angle aigu aussi petit, ou aussi grand, ne va pas avec la figure." : "Regarde la figure : cette longueur est-elle possible ?"));
      case "tot": return fin("Arrondi trop tôt", "Ta ligne de calcul est posée.", "Mais tu as arrondi au milieu du calcul.", deux("Tape tout le calcul d'un coup, et arrondis seulement à la fin.", "Garde tous les chiffres dans la calculatrice jusqu'au dernier résultat."));
      case "arrondi": return fin("L'arrondi au centième", "Ton calcul est bon.", "Mais l'arrondi ne l'est pas.", deux("Garde 2 chiffres après la virgule, et regarde le 3e.", "3e chiffre de 0 à 4 : on garde. De 5 à 9 : on ajoute 1 au 2e."));
      case "calculette": return fin("La calculatrice", "Ta ligne de calcul est posée.", "Mais ce n'est pas ce que ta calculatrice doit afficher.", deux(x.trig ? "Vérifie qu'elle est en degrés, puis retape ta ligne." : "Retape ta ligne, sans rien oublier.", "Retape la ligne exactement comme tu l'as écrite, parenthèses comprises."));
      case "hypMoins": return fin("", "Tu as bien pensé à Pythagore.", "Mais tu cherches l'hypoténuse : on ne soustrait pas.", deux("L'hypoténuse au carré est la somme des deux autres carrés.", "L'hypoténuse est le plus long côté : le calcul doit l'agrandir."));
      case "hypPlus": return fin("", "Tu as bien pensé à Pythagore.", "Mais tu connais déjà l'hypoténuse : ici, on soustrait.", deux("Côté² = hypoténuse² − autre côté².", "Un côté de l'angle droit est plus court que l'hypoténuse."));
      case "racSom": return fin("", "Tu as pris les deux bonnes longueurs.", "Mais on ne les additionne pas directement.", deux("Les carrés d'abord, puis la somme, puis la racine.", "Le chemin direct est plus court que les deux côtés mis bout à bout."));
      case "racOub": return fin("", "Tes carrés sont posés.", "Mais ce calcul donne le carré de la longueur.", deux("Finis par la racine carrée.", "Pour revenir du carré à la longueur, il reste une touche : √."));
      case "pythAutre": return fin("Pythagore ne tient pas", "Tu as bien pensé à Pythagore.", "Mais l'égalité n'est pas posée avec les bons côtés.", deux("Écris hypoténuse² = côté² + côté², puis remplace.", "Repère l'hypoténuse d'abord : elle est seule de son côté du signe =."));
      case "aire2": return fin("", "Tu as pris la base et la hauteur.", "Mais ce produit est l'aire du rectangle entier.", deux("Un triangle rectangle, c'est la moitié du rectangle.", "Il reste une division à faire."));
      case "aireAutre": return fin("L'aire du triangle", "Tu as bien vu qu'il faut deux longueurs.", "Mais ce calcul n'est pas l'aire du triangle.", deux("Aire = base × hauteur ÷ 2, avec les deux côtés de l'angle droit.", "Les deux côtés de l'angle droit, multipliés, puis la moitié."));
      case "somme180": return fin("Et l'angle droit ?", "Tu as pensé à la somme des angles.", "Mais tu as oublié l'angle droit.", deux("Les trois angles font 180°, et l'angle droit en prend 90.", "Il reste 90° à partager entre les deux angles aigus."));
      case "memeAngle": return fin("Le même angle", "Tu as repris l'angle calculé.", "Mais on demande l'autre angle aigu.", deux("Les deux angles aigus font 90° à eux deux.", "Enlève l'angle connu de ce qu'il reste après l'angle droit."));
      case "autreAutre": return fin("L'autre angle", "Tu cherches le bon angle.", "Mais la soustraction ne tient pas.", deux("Les deux angles aigus font 90° à eux deux.", "Vérifie : tes trois angles, additionnés, doivent donner 180°."));
      case "retourneV": return fin("Le rapport est retourné", "Tu as les deux bons côtés.", "Mais la fraction est à l'envers.", deux("Relis la formule : quel côté est en haut ?", "L'hypoténuse n'est jamais en haut de la fraction."));
      case "bas": return fin("Un côté de trop, un autre oublié", "Tu as écrit un rapport de deux côtés.", "Mais ce ne sont pas les deux côtés de " + (x.f || "cette formule") + ".", deux("Relis la formule, puis nomme les côtés un par un.", "sin et cos ont l'hypoténuse en bas ; tan ne l'utilise pas."));
      case "arrondiV": return fin("L'arrondi au centième", "Tu as le bon rapport.", "Mais l'arrondi ne va pas.", deux("Garde la fraction, ou 2 chiffres après la virgule.", "Refais la division à la calculatrice, puis regarde le 3e chiffre."));
      case "valeurAutre": return fin("Le rapport ne tient pas", "Tu es sur la bonne étape.", "Mais ce nombre n'est pas un rapport de deux côtés du triangle.", deux("Écris la formule, puis remplace chaque côté par sa longueur.", "Écris la fraction d'abord ; le décimal vient ensuite."));
      default: return fin("Cette ligne ne tient pas", "Tu es sur la bonne étape.", "Mais ce n'est pas la bonne réponse.", deux("Reprends la formule, puis remplace un nombre à la fois.", "Nomme les côtés, choisis la formule, puis calcule."));
    }
  }

  MM.trigono = { ROLES, FORM, fonction, etatInitial, etapes, attenduTexte, lireDepart, lire, evaluer, ecrire, juger, apres, entrer, terminer, pas, nouveau, jouer, score, premiereLigne, corrige, construire, expliquer, piege, cent };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
