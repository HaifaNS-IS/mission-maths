/* Contrôles en volume de l'audit QA du 22/12, repris ici : l'oracle est INDÉPENDANT du moteur (tests/navigateur/robot-page.js lit l'énoncé affiché et calcule avec Math).
   Plus de graines : VOLUME=10 node tests/lancer.js 30 */
const fs = require("fs"), path = require("path");
const { MM, test, vrai } = require("./_harnais.js");
const V = Number(process.env.VOLUME || 1);
/* Le lecteur indépendant du robot vit dans la page : ici, un décor vide lui suffit, le temps de le lire. */
const R = (() => {
  const decor = { window: globalThis, MM, E: MM.expr, T: MM.etapes, D: MM.diag, GEN: MM.gen, N: MM.nombres, A: MM.aide, PA: MM.parcours, S2: MM.second, GEO: MM.geo, AFF: MM.affine, TGO: MM.trigono, innerWidth: 0, innerHeight: 0, Q: null, X: null, $: () => null, document: { querySelector: () => null } };
  for (const k of Object.keys(decor)) if (!(k in globalThis)) globalThis[k] = decor[k];
  (0, eval)(fs.readFileSync(path.join(__dirname, "navigateur/robot-page.js"), "utf8")); return globalThis.ROBOT;
})();
const { gen: GEN, second: S2, geo: GEO, trigono: TG, expr: E, etapes: T, nombres: N, aide: A, parcours: PA } = MM;
const moteur = e => ({ second: S2, geo: GEO, affine: MM.affine, trigono: TG }[e.type]);
const couples = (() => { const m = new Map(); for (const id of Object.keys(PA.CONTENU)) for (const s of Object.keys(PA.CONTENU[id])) if (Array.isArray(PA.CONTENU[id][s]) && s !== "ordre") for (const x of PA.CONTENU[id][s]) if (x && x.gen) m.set(x.gen + x.niveau, [x.gen, x.niveau]); return [...m.values()]; })();
const exos = function* (gen, niv, a, b) { for (let g = a; g <= b; g++) { let e = null; try { e = GEN.creer(gen, niv, g); } catch (x) { continue; } yield e; } };
const depart = (M, st, s, e) => st.geo ? GEO.lireDepart(st, s, e) : e.type === "second" ? (z => z == null ? null : E.arbre(z))(S2.departEtape(st, s)) : null;
/* un nombre comme à la calculatrice, arrondi au centième si besoin */
const d2 = v => (Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 ? String(Math.round(v * 100) / 100) : v.toFixed(2)).replace(".", ",").replace("-", "−"), num = t => Number(t.replace(",", ".").replace("−", "-"));
const bilan = (fautes, n, min) => { vrai(!fautes.length, fautes.length + " fautes ; " + fautes.slice(0, 3).join(" ; ")); vrai(n >= min * V, n + " cas seulement"); };

/* une ligne « a = b ≈ c » : chaque morceau numérique vaut le précédent (≈ : au centième) */
function ligneVraie(l) {
  const m = l.split(/([=≈])/).map(x => x.trim()); let prev = null;
  for (let i = 0; i < m.length; i += 2) { let v; try { v = R.ev(m[i]); } catch (e) { v = null; } if (v != null && prev != null && isFinite(prev) && isFinite(v) && (m[i - 1] === "=" ? Math.abs(v - prev) > 1e-9 * Math.max(1, Math.abs(prev)) : Math.abs(v - prev) > 0.0050001 || Math.abs(v - prev) < 1e-12)) return false; if (v != null) prev = v; }
  return true;
}
test("les " + couples.length + " couples livrés : chaque égalité du corrigé est vraie, chaque réponse calculée à part (Math) est acceptée, chaque ligne montrée ou complétée aussi", () => {
  const f = []; let n = 0;
  for (const [gen, niv] of couples) for (const e of exos(gen, niv, 101, 100 + 10 * V)) {
    const ou = gen + niv + " g" + e.graine, M = moteur(e); for (const l of e.corrige) { n++; if (!ligneVraie(l.ligne)) f.push(ou + " corrigé « " + l.ligne + " »"); }
    if (!M) {
      let prev = GEN.depart(e); const eq = e.type === "equation", ex = e.type === "expression";
      for (const st of e.etapes) { const jug = t => eq ? T.jugerLigne(prev, t, st.forme) : ex ? T.jugerExpression(prev, t, st.forme) : N.juger(prev, t, st.forme), av = eq ? E.ecrireEquation(prev) : ex ? E.ecrireCote(prev) : N.ecrire(prev), t = st.attendu, v = jug(t); n++;
        if (v.statut !== "juste") { f.push(ou + " attendu « " + t + " » " + v.statut); break; } if (!(eq ? R.pres(R.racineEq(av), R.racineEq(t)) : ex ? [0, 1, -2.5].every(x => R.pres(R.ev(av, x), R.ev(t, x))) : R.pres(R.ev(av), R.ev(t)))) f.push(ou + " « " + av + " » → « " + t + " » : faux");
        for (const w of eq ? ["x = 99", "99x + 7 = 3", t + " + 1"] : ex ? ["99x", "5", t + " + 1"] : ["9999", t + " + 1", "3 + 4"]) { const cur = eq ? E.lireEquation(w) : ex ? E.lireExpression(w).termes : E.arbre(w), m = A.fautes(e.type, prev, cur, st.forme).ecritModele, tr = A.aTrous(e.type, prev, cur, st.forme), as = A.assembler(tr.jetons, tr.jetons.filter(j => j.trou != null).map(j => j.attendu)); n += 2; if (jug(m).statut !== "juste") f.push(ou + " à recopier « " + m + " »"); if (jug(as.texte).statut !== "juste") f.push(ou + " cases « " + as.texte + " »"); }
        prev = eq ? v.eq : ex ? v.termes : v.ast; }
      continue;
    }
    for (const mode of ["guide", "semi", "complet"]) { let s = M.etatInitial(e), l = M.etapes(e, mode, s); for (let k = 0; k < l.length; k++) { const st = l[k]; Object.assign(globalThis, { Q: { exo: e, etapes: l, k } });
      if (e.modele !== "lire") { const o = R.oracle(st, e), b = o && o.v != null ? R.bonneOracle(st, o) : null; if (b != null) { n++; const w = M.juger(st, s, depart(M, st, s, e), true, st.type === "placer" ? "(" + b[0] + " ; " + b[1] + ")" : b, e); if (w.statut !== "juste") f.push(ou + " " + st.id + " : « " + b + " » → " + w.statut); } }
      const v = M.juger(st, s, depart(M, st, s, e), true, st.id === "coefs" ? ["a", "b", "c"].map(z => MM.F(s[z]).texte()) : st.attendu, e); if (v.statut !== "juste") { f.push(ou + " " + st.id + " attendu « " + st.attendu + " » " + v.statut); break; } s = M.apres(s, st, v); l = M.etapes(e, mode, s); } }
  }
  bilan(f, n, 10000);
});
test("aucune valeur fausse n'est acceptée : ± 0,01, ± 0,1, signe, double, moitié, inverse, carré, sin pour cos… à chaque étape chiffrée", () => {
  const f = []; let n = 0; const d = (v, k) => v.toFixed(k).replace(".", ",").replace("-", "−");
  for (const [gen, niv] of couples) for (const e of exos(gen, niv, 301, 300 + 8 * V)) { const M = moteur(e); if (!M || e.modele === "lire") continue; let s = M.etatInitial(e), l = M.etapes(e, "complet", s);
    for (let k = 0; k < l.length; k++) { const st = l[k]; Object.assign(globalThis, { Q: { exo: e, etapes: l, k } }); const o = R.oracle(st, e), v = o.v, J = t => M.juger(st, s, depart(M, st, s, e), true, t, e).statut, non = t => { n++; if (J(t) === "juste") f.push(gen + niv + " " + st.id + " « " + e.enonce + " » : « " + t + " » accepté (" + v + ")"); };
      if (typeof v === "number" && o.sorte !== "calcul") for (const w of [v + .01, v - .01, v + .02, -v, v + 1, v - 1, v * 2, v / 2, 1 / v, v + .1, v - .1, v * v, 0]) for (const nd of [0, 1, 2]) { const t = d(w, nd), x = num(t); if (!isFinite(x) || Math.abs(x - v) <= .0100001) continue;      // au centième près : l'arrondi, ou le même calcul refait avec SES arrondis
        if (/^x[12]$/.test(st.id)) { const z = R.abc(e.enonce), r = Math.sqrt(z.d); if ([(-z.b + r) / (2 * z.a), (-z.b - r) / (2 * z.a)].some(q => Math.abs(q - x) < 1e-9)) continue; } if (Math.abs(x - v) < (st.but === "aire" ? .2 : st.but === "cote2" ? .03 : 0)) continue; non(o.sorte === "solution" ? "x = " + t : t); }
      if (o.sorte === "calcul") for (const [a, b] of [["sin", "cos"], ["cos", "sin"], ["tan", "sin"], ["× ", "÷ "], ["÷ ", "× "]]) { const t0 = st.attendu.slice(st.prefixe.length); if (!t0.includes(a)) continue; const t = t0.replace(a, b), x = R.ev(t); if (isFinite(x) && Math.abs(x - v) > (st.but === "aire" ? .2 : 1e-6)) non(t); }
      if (o.sorte === "droite") for (const [m, b] of [[v.m, v.b + 1], [-v.m, v.b], [v.m, -v.b], [v.m + 1, v.b], [v.b, v.m], [v.m, v.b + .1]]) if (Math.abs(m - v.m) > 1e-9 || Math.abs(b - v.b) > 1e-9) non("y = " + d(m, 2) + "x " + (b < 0 ? "− " : "+ ") + d(Math.abs(b), 2));
      const w = M.juger(st, s, depart(M, st, s, e), true, st.id === "coefs" ? v.map(x => d(x, 0)) : st.attendu, e); if (w.statut !== "juste") break; s = M.apres(s, st, w); l = M.etapes(e, "complet", s); } }
  bilan(f, n, 15000);
});
test("à la calculatrice, en arrondissant au centième à chaque étape (permis) : rien n'est compté faux, en géométrie comme en trigonométrie", () => {
  const f = []; let n = 0; const lin = (m, b) => "y = " + m + "x " + (b[0] === "−" ? "− " + b.slice(1) : "+ " + b);
  for (const [gen, niv] of [["pente", 2], ["comb", 2], ["comb", 1], ["dist", 2], ["mil", 2], ["pyth", 3], ["ptri", 3], ["ptri", 4], ["rac", 2], ["rac", 3], ["frac", 3], ["fdec", 2], ["fdec", 3], ["axes", 2]]) for (const e of exos(gen, niv, 1, 60 * V)) for (const exact of [true, false]) {
    const Q = GEO.nouveau(e, "complet"); let m = null; n++; for (let i = 0; i < 40 && !Q.fini; i++) { const s = Q.etapes[Q.k], o = R.oracle(s, e); let t; if (o.sorte === "droite") { const P = /([A-Z])\(([−-]?\d+), ([−-]?\d+)\)/.exec(e.enonce); t = lin(m, d2(exact ? o.v.b : R.ev(P[3]) - num(m) * R.ev(P[2]))); } else { t = d2(o.v); if (o.sorte === "pente") m = t; if (o.sorte === "solution") t = "x = " + t; } const v = GEO.pas(Q, t); if (!v || v.statut !== "juste") { f.push(gen + niv + " « " + e.enonce + " » " + s.id + " : « " + t + " » → " + (v && v.statut)); break; } } }
  for (const [gen, niv] of [["cote", 1], ["cote", 2], ["cote", 3], ["cote", 4], ["angle", 1], ["angle", 2], ["angle", 3], ["rapport", 4], ["rapport", 2]]) for (const e of exos(gen, niv, 1, 60 * V)) for (const mode of ["exact", "arrondi", "pythagore"]) {
    const Q = TG.nouveau(e, "complet"); Object.assign(globalThis, { Q: { exo: e, etapes: Q.etapes, k: 0 } }); n++; let y = null, hy = null; for (let i = 0; i < 20 && !Q.fini; i++) { const s = Q.etapes[Q.k], o = R.oracle(s, e); let t;
      if (o.sorte === "calcul") { t = s.attendu.slice(s.prefixe.length); if (s.but === "aire") t = String(e.v) + " × " + (mode === "exact" ? d2(e.x1) : y) + " ÷ 2"; if (s.but === "cote2" && mode === "pythagore" && e.connu === "hyp") t = "√(" + e.v + "² − " + y + "²)"; }
      else if (o.sorte === "arrondi") { let v = o.v; if (mode !== "exact" && y != null) { if (s.but === "aire") v = e.v * num(y) / 2; if (s.but === "cote2" && mode === "pythagore" && e.connu === "hyp") v = Math.sqrt(e.v ** 2 - num(y) ** 2); if (s.id === "autre") v = 90 - num(y); } t = d2(v); if (s.but === "cote" || s.but === "angle") y = t; if (s.but === "hyp") hy = t; }
      else t = o.sorte === "rapport" ? (mode === "arrondi" ? d2(o.v) : d2(o.h) + "/" + (s.f !== "tan" && hy ? hy : d2(o.b))) : o.v;
      const v = TG.pas(Q, t); if (!v || v.statut !== "juste") { f.push(gen + niv + " « " + e.enonce + " » " + s.id + " (" + mode + ") : « " + t + " » → " + (v && v.statut)); break; } } }
  bilan(f, n, 3000);
});
test("P5 : une seule faute (signe de a, b ou c, b et c échangés, signe dans Δ), puis tout juste à la calculatrice : une seule ligne fausse", () => {
  const f = []; let n = 0; const c = v => Number.isInteger(v) ? String(v) : (Math.round(v * 100) / 100).toFixed(2).replace(/0$/, "").replace(".", ",").replace(/^-/, "−");
  for (const niv of [1, 2, 3]) for (const e of exos("deg2", niv, 1, 60 * V)) { const k = R.abc(e.enonce), suite = (a, b, d) => { const nb = d > 0 ? 2 : d === 0 ? 1 : 0, r = Math.sqrt(d); return [String(d), String(nb)].concat(nb === 2 ? [c(r), c((-b + r) / (2 * a)), c((-b - r) / (2 * a))] : nb === 1 ? [c(-b / (2 * a))] : []); };
    const copies = [[k.a, -k.b, k.c], [k.a, k.b, -k.c], [-k.a, k.b, k.c], [k.a, k.c, k.b]].filter(([a, b, q]) => !(a === k.a && b === k.b && q === k.c)).map(([a, b, q]) => [[a, b, q].map(String), ...suite(a, b, b * b - 4 * a * q)]).concat([[[k.a, k.b, k.c].map(String), ...suite(k.a, k.b, k.b * k.b + 4 * k.a * k.c)]]);
    for (const rep of copies) { n++; const q = S2.jouer(e, "complet", rep), fx = q.journal.filter(l => !l.juste); if (fx.length !== 1 || !q.fini || q.illisibles.length) f.push(e.enonce + " " + JSON.stringify(rep) + " → " + fx.map(x => x.etape).join("+") + (q.fini ? "" : " pas fini") + " " + q.illisibles.join()); } }
  bilan(f, n, 800);
});
