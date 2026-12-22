/* Mission Maths — copie.js
   La copie de l'élève sans aide (examen, jumeau, série seul), et sa relecture. Le même code sert à l'app et aux tests.
     pas          une ligne de plus sur la copie. P5 et après : le déroulé du moteur. P1 à P4 : ici (règle du 22/12, Q6 et Q7) :
                    une ligne juste mais pas finie est gratuite, l'étape continue ;
                    une ligne fausse perd l'étape en cours, et celles qu'elle saute (« x = 99 » à « Développe ») : elles n'ont pas été faites ;
                    les étapes qu'il fait ensuite sont jugées à partir de SA ligne, sauf si elle n'a plus de solution (« 0 = −28 »).
     rejouer      relit une copie terminée à partir de ses lignes enregistrées : les explications se recalculent, elles ne se stockent pas (Q1, Q23).
     entreeDe     ce qu'il avait tapé, retrouvé depuis la ligne enregistrée (« Δ = 81 » → « 81 »).
     etatRepris   l'état d'un exercice repris, sans les restes d'un autre exercice (Q10).
   Fonctions pures, sans accès à l'écran. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  if (typeof require === "function") { if (!MM.aide) require("./aide.js"); if (!MM.gen) require("./gen/algebre.js"); if (!MM.second) require("./second.js"); if (!MM.geo) require("./geo.js"); if (!MM.affine) require("./affine.js"); if (!MM.trigono) require("./trigono.js"); }
  const E = MM.expr, T = MM.etapes, D = MM.diag, N = MM.nombres;

  const moteurDe = exo => !exo ? null : exo.type === "second" ? MM.second : exo.type === "geo" ? MM.geo : exo.type === "affine" ? MM.affine : exo.type === "trigono" ? MM.trigono : null;
  const typeEtape = (exo, et) => (et && et.type) || exo.type;
  const ligneDe = (v, type) => type === "coefs" ? null : type === "equation" ? v.eq : type === "expression" ? v.termes : v.ast;
  /* Pour une erreur hors catalogue, le rapport parent garde le calcul exact : « Erreur de calcul : 3 × (−5) = −15, pas −12 ». */
  function precisionDe(diag, v) { if (v && v.precision) return v.precision; if (!diag || diag.nombre || diag.p5 || (diag.code && diag.code !== "CALC")) return null; const x = D.expliquer(diag); return x.resume ? x.titre + " : " + x.resume : null; }

  /* ---------- P1 à P4 : jugement d'une ligne, forme atteinte par une ligne ---------- */
  function jugerSimple(exo, et, prev, texte) {
    const type = typeEtape(exo, et);
    return type === "equation" ? T.jugerLigne(prev, texte, et.forme) : type === "expression" ? T.jugerExpression(prev, texte, et.forme) : N.juger(prev, texte, et.forme);
  }
  function atteinte(exo, e, ligne) {
    if (!ligne || e.p5 || e.depart) return false;
    const type = typeEtape(exo, e);
    return type === "equation" ? T.FORMES[e.forme](ligne) : type === "expression" ? T.FORMES_EXPR[e.forme](ligne) : N.FORMES[e.forme](ligne);
  }
  function pasSimple(Q, texte) {
    const et = Q.etapes[Q.k], type = typeEtape(Q.exo, et), v = jugerSimple(Q.exo, et, Q.prev, texte);
    if (v.statut === "illisible") return v;
    const faux = v.statut === "faux";
    Q.journal.push({ etape: et.id, saisie: v.ecrit, juste: !faux, statut: v.statut, code: v.code || null, precision: faux ? precisionDe(v.diag) : null });
    Q.acceptees.push({ etape: et.id, nom: et.nom, texte: v.ecrit, statut: v.statut, code: v.code || null, attendu: v.attendu || null, diag: faux ? v.diag : null, typeLigne: type, inter: v.statut === "incomplet" });
    Q.prev = ligneDe(v, type);
    if (v.statut === "incomplet") return v;
    let k = Q.k + 1;
    const sansX = faux && type === "equation" && Q.prev && !T.resoudre(Q.prev).x;      // les x ont disparu (« 0 = −28 ») : plus aucune ligne juste n'est possible, la copie s'arrête là, sans 2e erreur
    // les étapes que sa ligne a sautées : faites d'un coup si elle est juste ; perdues, sans être des erreurs de plus, si elle est fausse
    for (; k < Q.etapes.length && (sansX || atteinte(Q.exo, Q.etapes[k], Q.prev)); k++) {
      const e = Q.etapes[k]; Q.journal.push(faux ? { etape: e.id, juste: null, saute: true, perdue: true } : { etape: e.id, juste: true, saute: true });
      Q.acceptees.push({ etape: e.id, nom: e.nom, texte: null, saute: true, perdue: sansX ? "sansX" : faux });
    }
    Q.k = k; Q.fini = k >= Q.etapes.length;
    return v;
  }
  /* Une ligne de plus. Q : { exo, etapes, k, prev, journal, acceptees, fini, p5, modeP5 }. */
  function pas(Q, entree) {
    if (!Q.etapes[Q.k] || Q.fini) return null;
    const M = moteurDe(Q.exo);
    return M ? M.pas(Q, entree) : pasSimple(Q, entree);
  }
  function nouvelle(exo) {
    const M = moteurDe(exo);
    return M ? M.nouveau(exo, "complet") : { exo, etapes: exo.etapes, k: 0, prev: MM.gen.depart(exo), journal: [], acceptees: [], fini: false, p5: null };
  }
  /* 1 point par étape de SON chemin, si toutes ses lignes sont justes (D44, D54, D59). */
  const score = (exo, journal, etapes) => MM.second.score(journal, etapes);

  /* ---------- relire une copie ---------- */
  function entreeDe(et, saisie) {
    const t = String(saisie == null ? "" : saisie);
    if (et.id === "coefs") { const m = /^a = (.*) ; b = (.*) ; c = (.*)$/.exec(t); return m ? m.slice(1) : null; }
    const p = et.prefixe || "";
    for (const q of [p, p.replace(/=/, "≈"), p.replace(/≈/, "=")]) if (q && t.startsWith(q)) return t.slice(q.length);
    return t;
  }
  /* La copie rejouée ligne par ligne ; null si une ligne enregistrée ne se relit plus (ancienne version) : la page montre alors les lignes telles quelles. */
  function rejouer(exo, journal) {
    const Q = nouvelle(exo);
    for (const l of journal || []) {
      if (!l || l.saute || l.saisie == null) continue;
      if (Q.fini || !Q.etapes[Q.k]) return null;
      const x = entreeDe(Q.etapes[Q.k], l.saisie); if (x == null) return null;
      const v = pas(Q, x); if (!v || v.statut === "illisible") return null;
    }
    return Q;
  }
  /* Un exercice d'examen P1 à P4 noté par la v0.8.2, dans un examen repris (R12) : ses lignes sont relues avec la règle d'aujourd'hui, pour que la note et la copie disent la même chose.
     La v0.8.2 fermait l'exercice après une ligne juste de trop : si toutes ses lignes sont justes, il a tous ses points. Un point déjà compté n'est jamais repris. */
  function renoter(exo, r) {
    if (moteurDe(exo) || r.points == null) return r;
    const Q = rejouer(exo, r.lignes); if (!Q) return r;
    const s = score(exo, Q.journal, Q.etapes), points = !Q.fini && !Q.journal.some(l => l.juste === false) ? r.total : s.points;
    return points <= r.points || s.total !== r.total ? r : Object.assign({}, r, { points });
  }
  /* L'explication d'une ligne acceptée sans aide et comptée fausse ; jamais d'exception : au pire, le nom et le réflexe du catalogue. */
  function explication(a) {
    if (!a || a.statut !== "faux") return null;
    if (a.diag) { try { return MM.aide.expliquer(a.typeLigne, a.diag, 1); } catch (e) { /* un diagnostic relu d'un ancien enregistrement */ } }
    const c = a.code && D.CATALOGUE[a.code];
    return c ? { code: a.code, titre: c.nom, bon: "", ou: "", regle: D.reflexeDe(a.code, null), suite: "" } : { code: null, titre: "Cette ligne ne tient pas", bon: "", ou: "", regle: "Compare-la à la démarche modèle.", suite: "" };
  }

  /* ---------- « Reprendre » ---------- */
  /* Ce qui part dans la base : les lignes, sans leur diagnostic (des fractions, qui ne survivent pas au rangement : Q1). */
  const aRanger = acceptees => acceptees.map(a => { const o = Object.assign({}, a); delete o.diag; return o; });
  /* Un point de reprise écrit par la v0.8.2 a pu garder des valeurs de l'exercice d'avant : on ne garde que celles des étapes déjà passées. */
  function etatRepris(exo, repr) {
    const M = moteurDe(exo), s = M.etatInitial(exo), r = repr.p5 || {};
    for (const k of Object.keys(s)) if (k !== "v" && k !== "points" && r[k] !== undefined) s[k] = r[k];
    if (s.points && r.points) for (const n of Object.keys(s.points)) if (Array.isArray(r.points[n])) s.points[n] = r.points[n].slice();
    if (s.v) { const passees = new Set((repr.acceptees || []).filter(a => !a.inter).map(a => a.etape)); s.v = {}; if (passees.has("eq")) for (const k of ["m", "b"]) passees.add(k);      // l'équation écrite (P7) donne m et b d'un coup
      for (const k of Object.keys(r.v || {})) if (passees.has(k) || passees.has(k.replace(/T$/, ""))) s.v[k] = r.v[k]; }
    return s;
  }

  MM.copie = { moteurDe, typeEtape, ligneDe, precisionDe, jugerSimple, atteinte, pas, nouvelle, score, entreeDe, rejouer, renoter, explication, aRanger, etatRepris };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
