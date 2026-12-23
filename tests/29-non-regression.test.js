/* Non-régression (v0.8.3) : les défauts de l'audit QA du 22/12, un test par numéro Q. Chacun échouait en v0.8.2.
   Un numéro absent d'ici se joue dans la vraie page : tests/navigateur/robot.js (Q2, Q3, Q5, Q20, Q21, Q23, Q25 à Q28, Q33 à Q35, Q43 à Q47). */
const { MM, test, egal, vrai } = require("./_harnais.js");
const crypto = require("crypto");
const E = MM.expr, N = MM.nombres, T = MM.etapes, D = MM.diag, A = MM.aide, GEN = MM.gen, PA = MM.parcours, P = MM.progression, O = MM.outils, B = MM.base, S2 = MM.second, GEO = MM.geo, AF = MM.affine, TG = MM.trigono, CO = MM.copie, F = MM.F;
const exos = function* (gen, niveau, n) { for (let g = 1; g <= n; g++) { let e = null; try { e = GEN.creer(gen, niveau, g); } catch (x) { continue; } yield e; } };
const mots = p => p.split(/\s+/).filter(t => /[0-9A-Za-zÀ-ÿ]/.test(t)).length;
const phrases = t => String(t || "").split(/(?<=[.!?…])\s+/).filter(Boolean);
const moteurDe = e => ({ second: S2, geo: GEO, affine: AF, trigono: TG }[e.type]);
const depart = (e, s, exo) => e.geo ? GEO.lireDepart(e, s, exo) : exo.type === "second" ? (d => d == null ? null : E.arbre(d))(S2.departEtape(e, s)) : null;

/* ---------- la règle d'or : une même graine donne toujours le même exercice, sinon une reprise enregistrée changerait d'énoncé ---------- */
test("même générateur, même niveau, même graine → même énoncé et même figure qu'en v0.8.2 (les reprises enregistrées se rouvrent)", () => {
  const EMPREINTES = {"dev11":"8fd8f17e","dev12":"48347c25","dev13":"f512729a","red1":"9b7fa34e","red2":"2c5e3ac6","devred1":"cdd6ec4b","devred2":"3fb3b3fc","devred3":"f8dfa226","eq1par1":"0e3bb2b5","eq1par2":"ee78ac04","eq1par3":"148ccf2e","eqs1":"8f9077bb","eqs2":"8f3f781d","eqs3":"0f1df3e8","eqxx1":"cc705820","eqxx2":"b1782576","eq1ref3":"a06c8a72","rel1":"1208b71b","rel2":"1866a27d","rel3":"a0f18291","relmul1":"0c2c8c75","relmul2":"19ee89b0","relmul3":"5d3d1adb","prio1":"e50473e6","prio2":"23c0256c","prio3":"2fd80c4a","deg21":"f56bbbf6","deg22":"b61e972f","deg23":"6cbc408b","abc1":"2b8a3ca9","abc2":"b61e972f","delta1":"29f9e19d","delta2":"d80768ba","deg2d1":"f56bbbf6","deg2d2":"b61e972f","eq2ref1":"361bbf96","dist1":"bd3110fe","dist2":"54b846c2","mil1":"d212805c","mil2":"de2ee412","pente1":"1ccd0b77","pente2":"f01aec25","axes1":"fa6299d7","axes2":"98645b1f","comb1":"7001dc35","comb2":"3706f95a","pyth1":"eb85e532","pyth2":"644e7346","pyth3":"9bff9ab8","pseule1":"1ced0b66","pseule2":"ced5b9a8","mildist1":"c57470f3","mildist2":"54b846c2","hypo1":"4d21e44d","ptri1":"10316a56","ptri2":"8d77635e","ptri3":"93fa06fc","ptri4":"7438220e","georef1":"de7779f7","georef2":"14c2401c","georef3":"5156296b","georef4":"6f9c1739","georef5":"2eb6ae70","georef6":"5b75aca8","georef7":"e3f307e6","georef8":"8ceab8a7","georef9":"754eb44a","georef10":"1d46518c","georef11":"e7476551","georef12":"79fedc48","car1":"a55ac0e9","car2":"e9f7264e","car3":"365166be","rac1":"857b8b57","rac2":"7eacfb1d","rac3":"04140c16","rac4":"89230257","frac1":"1c0c42a8","frac2":"f2e600f7","frac3":"8524fc01","fdec1":"e0067a3e","fdec2":"0bfb5235","fdec3":"c6e9bdd3","baseref1":"a803fe6a","lire1":"ee80670c","lire2":"dd78f277","lire3":"fa9e18c9","placer1":"499103a9","placer2":"fc08356b","placer3":"ba768cf6","ligne1":"c4fa57ea","ligne2":"a4b6ee96","ligne3":"64d146db","ligne4":"86ff79cd","eqmb1":"afda2f81","tracer1":"093bb3f0","tracer2":"25a43918","affref1":"debdcd84","affref2":"2373ccf9","affref3":"eeb29ec6","affref4":"9b23d487","affref5":"9728ebb2","rapport1":"9f6a0555","rapport2":"5dd9163f","rapport3":"5ed434a5","rapport4":"d43202b4","cote1":"c816c378","cote2":"150ac987","cote3":"5c819bab","cote4":"f9c3eabe","angle1":"c8fa25ee","angle2":"2ace825b","angle3":"596a6a86"};
  for (const k of Object.keys(EMPREINTES)) {
    const m = /^(.+?)(\d+)$/.exec(k), gen = GEN.liste().filter(g => k.startsWith(g)).sort((a, b) => b.length - a.length)[0], niv = Number(k.slice(gen.length)), h = crypto.createHash("sha256");
    for (let i = 1; i <= 40; i++) { try { const e = GEN.creer(gen, niv, i); h.update([e.enonce, JSON.stringify(e.figure || 0)].join("|") + "\n"); } catch (x) { h.update("ERR\n"); } }
    egal(h.digest("hex").slice(0, 8), EMPREINTES[k], k);
  }
});

/* ---------- S1 ---------- */
test("Q1 : une copie sans aide, rangée en JSON puis relue, garde ses explications (tous les générateurs à étapes)", () => {
  let n = 0;
  for (const g of GEN.liste()) for (const niv of GEN.def(g).niveaux) for (const e of exos(g, niv, 2)) {
    const Q = CO.nouvelle(e);
    for (let k = 0; k < 30 && !Q.fini; k++) {
      const et = Q.etapes[Q.k], x = et.id === "coefs" ? ["7", "7", "77"] : et.type === "choix" ? et.choix.find(c => c !== et.attendu) : et.type === "point" || et.type === "placer" ? "(5 ; -5)" : et.type === "droite" ? "y = 8x + 77" : et.sorte === "axeX" || (!et.p5 && e.type === "equation") ? "x = 99" : !et.p5 && e.type === "expression" ? "99x + 98" : et.trig && et.sorte === "calc" ? "99 × sin 11°" : et.id === "nb" ? (et.attendu === "0" ? "2" : "0") : et.trig ? "99,99" : "97";
      const v = CO.pas(Q, x); if (!v || v.statut === "illisible") break;
    }
    const range = JSON.parse(JSON.stringify({ a: CO.aRanger(Q.acceptees), j: Q.journal }));
    vrai(range.a.every(a => !("diag" in a)), "un diagnostic part dans la base");
    const R = CO.rejouer(e, range.j); vrai(R, g + niv + " : copie illisible");
    egal(JSON.stringify(R.acceptees.map(a => CO.explication(a))), JSON.stringify(Q.acceptees.map(a => CO.explication(a))), g + niv); n++;
  }
  vrai(n > 200, n + " copies");
});
test("Q4 : la ligne montrée à la 5e erreur est toujours acceptée comme finie, à la 1re ligne et après une ligne intermédiaire (5 ÷ 2 ne l'était pas)", () => {
  let n = 0;
  for (const g of GEN.liste()) for (const niv of GEN.def(g).niveaux) for (const exo of exos(g, niv, 12)) {
    const M = moteurDe(exo); if (!M || M === AF || M === TG) continue;
    let s = M.etatInitial(exo);
    for (const e of M.etapes(exo, "guide", s)) {
      const dep = depart(e, s, exo), nu = e.id === "coefs" ? ["a", "b", "c"].map(k => S2.ecr(s[k])) : e.attendu.startsWith(e.prefixe || "") ? e.attendu.slice((e.prefixe || "").length) : e.attendu;
      if (e.type === "nombre" && e.id !== "nb") for (const [prev, premiere] of [[dep, true], [dep, false]]) for (const f of ["9999", "3 + 4", "−7"]) {
        if (!premiere && !(e.multi && N.FORMES.nombre(prev) === false)) continue;
        const v = M.juger(e, s, prev, premiere, f, exo); if (v.statut !== "faux") continue;
        const montre = v.final || (e.rendu ? v.attendu : A.fautes("nombre", prev, v.ast, e.forme).ecritModele), w = M.juger(e, s, prev, premiere, montre, exo);
        egal(w.statut, "juste", exo.id + " étape " + e.id + " : « " + montre + " »"); n++;
      }
      const v = M.juger(e, s, dep, true, nu, exo); if (v.statut !== "juste") break; s = M.apres(s, e, v);
    }
  }
  vrai(n > 1500, n + " lignes");
});
const jouerCopie = (gen, niv, g, lignes) => { const e = GEN.creer(gen, niv, g), Q = CO.nouvelle(e); for (const l of lignes) { vrai(!Q.fini, "fini avant « " + l + " »"); const v = CO.pas(Q, l); vrai(v && v.statut !== "illisible", l); } return { Q, s: CO.score(e, Q.journal, Q.etapes) }; };
test("Q6 : examen P1 à P4, une ligne juste de plus est gratuite (la balance écrite en entier) : 2 sur 2", () => {
  let r = jouerCopie("eqs", 3, 1, ["9x − 13 + 13 = −40 + 13", "9x = −27", "x = −3"]); egal(r.s.points + "/" + r.s.total, "2/2"); vrai(r.Q.fini);
  r = jouerCopie("eq1par", 1, 1, ["4x+32=2x+18", "2x+32=18", "2x=-14", "x=-7"]); egal(r.s.points, r.s.total);
  r = jouerCopie("rel", 3, 1, ["-4+14+10", "10+10", "20"]); egal(r.s.points, r.s.total);
});
test("Q7 : examen P1 à P4, tout faux = 0 %, tout juste = 100 %, une ligne fausse perd aussi les étapes qu'elle saute, et rien de plus", () => {
  for (const id of ["P1", "P2", "P3", "P4"]) {
    let pts = 0, tot = 0, pj = 0, tj = 0;
    PA.CONTENU[id].examen.forEach((sp, i) => {
      const e = GEN.creer(sp.gen, sp.niveau, 31 + i), faux = e.type === "equation" ? "x = 99" : e.type === "expression" ? "99x + 98" : "9999";
      const Q = CO.nouvelle(e); while (!Q.fini) CO.pas(Q, faux); let s = CO.score(e, Q.journal, Q.etapes); pts += s.points; tot += s.total; egal(Q.journal.filter(l => l.juste === false).length, 1, "une seule erreur comptée");
      const J = CO.nouvelle(e); while (!J.fini) CO.pas(J, J.etapes[J.k].attendu); s = CO.score(e, J.journal, J.etapes); pj += s.points; tj += s.total;
    });
    egal(pts, 0, id + " tout faux"); egal(pj, tj, id + " tout juste");
  }
  // une faute qui ne saute rien : une seule étape perdue, la suite jugée à partir de SA ligne
  const r = jouerCopie("eq1par", 1, 1, ["4x + 8 = 2x + 18", "2x = 10", "x = 5"]); egal(r.s.points + "/" + r.s.total, "2/3");
});
test("Q8 : pente −0,67 (pour −2/3), puis b = −1,33 (valeur exacte) ou −1,32 (pente arrondie) : les deux droites sont justes ; −1,5 ne l'est pas", () => {
  const exo = GEO.construire({ sorte: "droite", points: { E: [4, -4], F: [1, -2] } }), fin = l => GEO.jouer(exo, "complet", ["−0,67", l]);
  for (const l of ["y = −0,67x − 1,33", "y = −0,67x − 1,32", "y = −2/3x − 4/3"]) { const q = fin(l); vrai(q.fini && q.journal.every(j => j.juste), l + " : " + JSON.stringify(q.journal)); }
  for (const l of ["y = −0,67x − 1,5", "y = −0,67x + 1,33", "y = −0,6x − 1,33"]) egal(fin(l).journal[1].juste, false, l);
  egal(GEO.jouer(exo, "complet", ["−0,67"]).acceptees[0].texte, "m ≈ −0,67", "une valeur arrondie ne s'écrit pas avec =");
  const d = GEN.creer("dist", 2, 2), Q = CO.nouvelle(d); CO.pas(Q, Q.etapes[0].attendu.split(" = ").pop()); CO.pas(Q, Math.sqrt(Number(d.valeurs[Q.etapes[1].de])).toFixed(2)); vrai(/≈/.test(Q.acceptees[1].texte) && Q.fini, Q.acceptees[1].texte);
});
test("Q9 : deux appareils, seuls les champs changés partent ; une écriture en retard ne fait jamais reculer un palier", () => {
  const o = P.etatInitial(); for (const k of Object.keys(o)) o[k] = PA.completerPalier(o[k], k); o.P0.statut = "valide"; o.P1 = Object.assign(o.P1, { statut: "en_cours", fait: { lecon: true, guide: true, semi: true, seul: true } });
  const cl = x => JSON.parse(JSON.stringify(x)), tel = cl(o), pc = cl(o);
  const tel2 = cl(tel); tel2.P12.fait.lecon = true;                                                    // le téléphone, hors ligne : la leçon P12
  const chg = P.changements(tel, tel2); egal(JSON.stringify(chg), JSON.stringify({ P12: { fait: { lecon: true } } }));
  const base = PA.apresExamenPalier(pc, "P1", 100, 100, [], 5);                                          // le PC : l'examen P1 réussi
  O.fusionner(base, P.sansRecul(base, chg)); egal([base.P1.statut, base.P1.meilleurExamen, base.P2.statut, base.P12.fait.lecon].join(), "valide,100,en_cours,true");
  const rate = PA.apresExamenPalier(tel, "P1", 1, 10, [{ juste: false, code: "SIG-REL" }], 4);              // le téléphone, hors ligne : l'examen P1 raté
  O.fusionner(base, P.sansRecul(base, P.changements(tel, rate))); egal([base.P1.statut, base.P1.meilleurExamen, base.P1.remediation].join(), "valide,100,");
});
test("Q10 : le point de reprise remplace l'ancien d'un seul tenant, sur l'appareil comme dans la base ; une reprise mêlée de la v0.8.2 est nettoyée", () => {
  const vieux = { eleve: { reprise: { palier: "P6", p5: { v: { x: "-2", y: "-3" } }, trous: { coefs: true, jetons: [] } } } }, neuf = { eleve: { reprise: { palier: "P6", p5: { v: {} }, trous: { jetons: [1] } } } };
  egal(JSON.stringify(O.fusionner(JSON.parse(JSON.stringify(vieux)), neuf)), JSON.stringify(neuf)); egal(JSON.stringify(B.aplatir(neuf)), JSON.stringify([[["eleve", "reprise"], neuf.eleve.reprise]]));
  const e = GEN.creer("lire", 2, 9), s = CO.etatRepris(e, { p5: { v: { x: "-2", y: "-3" } }, acceptees: [] }); egal(JSON.stringify(s.v), "{}", "les coordonnées de l'exercice abandonné");
  egal(AF.etapes(e, "semi", s)[0].attendu, e.reponseTexte);
  const l = GEN.creer("eqmb", 1, 1), q = AF.jouer(l, "complet", ["y = 2x + 77"]); egal(JSON.stringify(CO.etatRepris(l, { p5: JSON.parse(JSON.stringify(q.p5)), acceptees: q.acceptees })), JSON.stringify(q.p5), "SES valeurs sont gardées");
});

test("sans aide, AB² = −8 (une faute de signe), puis « √8 », « 2,83 » ou « 3,16 » : une seule faute comptée, jamais deux", () => {
  let n = 0; for (const [g, k] of [["pente", 1], ["pente", 2], ["comb", 1], ["ptri", 2], ["dist", 1]]) for (const e of exos(g, k, 12)) for (const t of ["√8", "2,83", "√(−8)"]) {
    const Q = CO.nouvelle(e); while (!Q.fini && Q.etapes[Q.k].sorte !== "carres" && Q.etapes[Q.k].sorte !== "pyth") CO.pas(Q, Q.etapes[Q.k].attendu); if (Q.fini) continue;
    CO.pas(Q, "−8"); const v = CO.pas(Q, t); egal(v.statut, "juste", e.enonce + " : " + t); n++;
  }
  vrai(n > 100, n + " copies");
});

test("sans aide, chaque erreur du catalogue à chaque étape, puis juste à partir de SA ligne : l'exercice se finit toujours, et une seule ligne est fausse", () => {
  const suite = Q => { const et = Q.etapes[Q.k], ty = et.type || Q.exo.type; if (et.id === "coefs") return ["a", "b", "c"].map(k => S2.ecr(Q.p5[k])); if (moteurDe(Q.exo)) {      // un calcul en plusieurs lignes : « −5/2 » (faux) se termine par −2,5, SA valeur
    const d = Q.journal[Q.journal.length - 1]; if (d && d.etape === et.id && Q.prev && typeof Q.prev === "object") { const v = N.valeur(Q.prev); return v.decimal() ? S2.ecr(v) : N.centieme(v); } return et.attendu || "√8"; } return ty === "equation" ? E.ecrireEquation(T.prochaine(Q.prev, et.forme)) : ty === "expression" ? E.ecrireCote(T.attenduExpr(Q.prev, et.forme)) : N.prochaine(Q.prev, et.forme); };
  const fausses = (Q, exo) => { const et = Q.etapes[Q.k], ty = et.type || exo.type; if (moteurDe(exo)) return exo.fausses ? exo.fausses.filter(f => f.etape === et.id).map(f => f.saisie) : Object.values(exo.erreurs).flat().filter(x => String(x).startsWith(et.id + ":")).map(x => String(x).slice(et.id.length + 1)).filter(x => et.id !== "coefs"); return ty === "equation" ? D.candidats(Q.prev).map(c => E.ecrireEquation(c.eq)) : ty === "expression" ? D.candidatsExpression(Q.prev).map(c => E.ecrireCote(c.termes)) : N.candidats(Q.prev).map(c => c.valeur.texte()); };
  let n = 0, sansX = 0; for (const g of GEN.liste()) for (const niv of GEN.def(g).niveaux) for (const exo of exos(g, niv, 8)) for (let k = 0; k < exo.etapes.length + 3; k++) {
    const aller = () => { const Q = CO.nouvelle(exo); while (!Q.fini && Q.k < k) CO.pas(Q, suite(Q)); return Q; }, Q0 = aller(); if (Q0.fini) break;
    for (const f of [...new Set(fausses(Q0, exo))]) {
      const Q = aller(), v = CO.pas(Q, f), ou = g + niv + " g" + exo.graine + " « " + exo.enonce + " » étape " + Q0.etapes[k].id + ", « " + f + " »"; if (!v || v.statut !== "faux") continue; n++; if (Q.acceptees.some(a => a.perdue === "sansX")) sansX++;
      for (let i = 0; i < 25 && !Q.fini; i++) { const t = suite(Q), w = CO.pas(Q, t); vrai(w && w.statut !== "illisible" && w.statut !== "faux", ou + " : puis « " + t + " » → " + (w && w.statut) + " " + (w && (w.message || w.precision) || "")); }
      vrai(Q.fini, ou + " : l'exercice ne se finit pas"); const s = CO.score(exo, Q.journal, Q.etapes); vrai(s.points < s.total && s.points >= 0, ou + " : " + s.points + "/" + s.total);
    }
  }
  vrai(n > 3000 && sansX > 0, n + " copies, dont " + sansX + " sans x");
});

test("« Teste avec x = … » : jamais avec la solution de l'équation, le message la donnerait (D50)", () => {
  let n = 0; for (const [g, k] of [["eq1par", 1], ["eq1par", 2], ["eq1par", 3], ["eq2par", 1], ["eqxx", 1]]) for (const e of exos(g, k, 60)) { let prev = GEN.depart(e); for (const st of e.etapes) { if (st.depart || (st.type || e.type) !== "equation") break;
    for (const c of D.candidats(prev)) { const v = T.jugerLigne(prev, E.ecrireEquation(c.eq), st.forme); if (v.statut !== "faux" || !v.diag) continue; for (const w of [1, 2]) { const m = /Teste avec x = (−?\d+)/.exec(D.expliquer(v.diag, w).regle); if (m) { n++; vrai(!F(e.reponse).egal(F(m[1].replace("−", "-"))), e.enonce + " : " + m[0]); } } }
    prev = T.jugerLigne(prev, st.attendu, st.forme).eq; } }
  vrai(n > 100, n + " messages");
});

/* ---------- S2 ---------- */
test("Q11 : pour yM, la consigne parle de y₁ et y₂", () => { for (const e of exos("mil", 2, 5)) { const [x, y] = GEO.etapes(e, "guide"); vrai(/x₁ \+ x₂/.test(x.consigne) && /y₁ \+ y₂/.test(y.consigne) && !/x₁/.test(y.consigne), y.consigne); } });
test("Q12 : pente de B1, −0,875 arrondi au centième est accepté (−0,88), pas −0,86 ni −0,9", () => {
  const e = GEO.construire({ sorte: "bfrac", haut: "−3 − 4", bas: "6 − (−2)", forme: "pente" }), st = x => GEO.jouer(e, "complet", [x]);
  for (const x of ["−0,88", "−7/8", "−0,875"]) vrai(st(x).fini && st(x).journal[0].juste, x); for (const x of ["−0,86", "−0,9", "0,88"]) egal(st(x).journal[0].juste, false, x);
  const d = GEO.construire({ sorte: "bfrac", haut: 1, bas: 8, forme: "decimal" }); vrai(GEO.jouer(d, "complet", ["0,13"]).journal[0].juste, "1/8 ≈ 0,13 (B1 : exact ou au centième)");
});
test("Q13 : P5 sans aide, a = 3 : Δ faux mais carré parfait (361), puis x arrondis (4,17 et −2,17) ou en fraction (25/6) : une seule faute", () => {
  const e = S2.construire(3, -6, -24), j = r => S2.jouer(e, "complet", [["3", "−6", "−24"], "361", "2", "19"].concat(r));
  for (const r of [["4,17", "−2,17"], ["25/6", "−13/6"], ["−2,2", "4,2"]]) { const q = j(r); vrai(q.fini, r.join()); egal(q.journal.filter(l => !l.juste).length, 1, r.join()); }
  egal(j(["4,17", "4,17"]).journal[5].juste, false, "deux fois la même solution"); egal(j(["4,5", "−2,17"]).journal[4].juste, false);
  egal(S2.jouer(S2.construire(1, -8, 15), "complet", [["1", "-8", "15"], "4", "2", "2", "5,04"]).journal[4].juste, false, "sans erreur avant, la valeur exacte est demandée");
});
test("Q14 : un 2e examen raté repart d'une remédiation neuve (dans la fusion aussi)", () => {
  const o = P.etatInitial(); o.P1.statut = "en_cours"; o.P1.fait = { lecon: true, guide: true, semi: true, seul: true }; o.P1.remediation = { codes: ["PRIO"], fait: { remedLecon: true, remed: true } };
  const r = PA.apresExamenPalier(o, "P1", 1, 10, [{ juste: false, code: "SIG-REL" }], 4); O.fusionner(o, P.changements(o, r)); egal(JSON.stringify(o.P1.remediation), JSON.stringify({ codes: ["SIG-REL"], fait: {} })); egal(PA.examenOuvert(o.P1, "P1"), false); egal(PA.sectionSuivante("P1", o.P1), "remedLecon");
});
test("Q15 : 9x − 13 = −40 → « 9x = 27 » est une faute de signe dans −40 + 13, pas un x passé de côté ; un vrai passage à droite reste reconnu", () => {
  const d = (a, b) => T.jugerLigne(E.lireEquation(a), b, null); let v = d("9x − 13 = −40", "9x = 27"); egal(v.code, "SIG-REL"); const x = D.expliquer(v.diag); vrai(/−40 \+ 13/.test(x.ou) && !/9x/.test(x.ou), x.ou);
  egal(d("9x − 13 = −40", "9x = −53").code, "TRANS-SIG"); egal(d("2x + 5 = 6x − 7", "12 = 8x").code, "TRANS-SIG", "2x passé à droite sans changer de signe");
  egal(D.diagnostiquerReponse(GEN.creer("eqs", 3, 1).erreurs, F(3), E.lireEquation("9x − 13 = −40")).code, "SIG-REL", "réponse seule");
});
test("Q16 : la règle des signes d'un produit ne sert ni pour une somme, ni pour des parenthèses (compter les moins redonnait sa réponse fausse)", () => {
  const dit = (a, b, f) => { const v = N.juger(E.arbre(a), b, f || "nombre"); return [1, 2].map(k => N.expliquer(v.diag, k).regle).concat(A.pointer("nombre", E.arbre(a), E.arbre(b), "nombre", v.code, v.diag.detail).message).join(" | "); };
  for (const [a, b] of [["1 − 19", "18"], ["(7 + (−2)) ÷ 2", "−2,5"], ["(0 − 6) ÷ (1 − 0)", "6"]]) vrai(!/[Mm]oins par moins|[Cc]ompte les signes moins/.test(dit(a, b)), a + " : " + dit(a, b));
  vrai(/[Mm]oins par moins/.test(dit("−3 × (−4)", "−12")), "un produit garde sa règle");
  for (const id of ["P1", "P2", "P4"]) { const l = MM.lecon.preparer(PA.packRemediation(id, "SIG-REL")); vrai(!/[Mm]oins par moins/.test(l.idee + l.fiche.texte + l.piege.explication.regle), id + " : " + l.idee); }
});
test("Q17 : les indices de m et de b suivent l'équation et ne donnent jamais la valeur (D50)", () => {
  for (let niv = 1; niv <= 4; niv++) for (const e of exos("ligne", niv, 40)) for (const et of AF.etapes(e, "guide")) if (et.id === "m" || et.id === "b") {
    vrai(!/vaut 0|= 0|cache un 1/.test(et.indice), et.indice); if (e.forme === "mxb") vrai(!/[Pp]as de/.test(et.indice), e.enonce + " : " + et.indice);
  }
});
test("P13 : quand l'angle cherché vaut 30°, l'indice de la calculatrice ne teste pas sin 30 (ce serait la réponse)", () => { let n = 0; for (const k of [1, 2, 3]) for (const e of exos("angle", k, 200)) if (Math.abs(e.A - 30) < 0.01) for (const x of TG.etapes(e, "guide")) { n++; vrai(!/\b30\b/.test(x.indice || ""), x.indice); } vrai(n > 20, n + " indices"); });
/* Q18, Q31, Q32 : chaque palier × chaque code. */
test("Q18, Q31, Q32 : mini-leçons, palier × code : trois lignes différentes, un x dans la ligne piégée, des mots du palier, une phrase qui commence bien", () => {
  let n = 0;
  for (const id of Object.keys(PA.CONTENU).filter(k => PA.CONTENU[k].examen)) {
    const possibles = new Set(); for (const sp of PA.CONTENU[id].examen) for (const e of exos(sp.gen, sp.niveau, 8)) for (const c of Object.keys(e.erreurs)) if (e.erreurs[c].length) possibles.add(c);
    for (const code of [null].concat(Object.keys(D.CATALOGUE))) {
      const ou = id + " × " + code, l = MM.lecon.preparer(PA.packRemediation(id, code)), p = l.piege; n++;
      if (code && code !== "CALC" && possibles.has(code)) vrai(p, ou + " : pas de piège");
      vrai(!/undefined|NaN|null/.test(JSON.stringify([l.titre, l.idee, l.fiche, p ? [p.parade, p.faux, p.bon, p.explication.ou, p.explication.regle] : ""])), ou);
      if (p) { vrai(p.depart !== p.bon && p.faux !== p.bon && p.faux !== p.depart, ou + " : " + [p.depart, p.faux, p.bon].join(" / ")); if (/=/.test(p.depart) && /x/.test(p.depart) && ["P3", "P4"].includes(id)) vrai(/x/.test(p.faux), ou + " : " + p.faux); vrai(!/^[a-zà-ÿ]/.test(p.explication.ou), ou + " : « " + p.explication.ou + " »"); }
      if (["P12", "P13", "B2"].includes(id)) vrai(!/distance/.test(l.idee + l.fiche.texte), ou + " : " + l.idee); vrai(!/−5x \+ 6/.test(l.idee), l.idee);
      if (code === "CALC" && !["P6", "P7"].includes(id)) vrai(l.exemple.lignes.length >= 2, ou + " : un exemple sans calcul");
      vrai(!/δ/.test(l.titre), l.titre);
    }
  }
  vrai(n >= 300, n + " mini-leçons");
});
test("Q19 : sur l'axe des abscisses, le réflexe dit que y vaut 0", () => { const e = GEN.creer("axes", 1, 1), et = GEO.etapes(e, "guide")[1], p = GEO.lireDepart(et, GEO.etatInitial(e), e), v = GEO.juger(et, GEO.etatInitial(e), p, true, "x = " + GEO.ecr(et.b), e); egal(v.code, "AXE-INV"); const m = A.pointer("equation", p, v.eq, "solution", v.code, v.diag.detail).message; vrai(/abscisses/.test(m) && !/ordonnées/.test(m), m); });
test("R9 : « x = 0 » sur l'axe des abscisses, « y = 0 » sur l'axe des ordonnées : on s'est trompé d'axe, et rien d'autre", () => {
  let n = 0; for (const niv of [1, 2]) for (const e of exos("axes", niv, 40)) { const l = GEO.etapes(e, "guide"), s = GEO.etatInitial(e); for (const [i, t] of [[0, "0"], [0, "y = 0"], [1, "x = 0"]]) { const et = l[i], v = GEO.juger(et, s, GEO.lireDepart(et, s, e), true, t, e); if (v.statut === "juste") continue; egal(v.code, "AXE-INV", e.enonce + " : " + t); const x = GEO.expliquer(v.diag, 1).ou; vrai(i ? /abscisses, c'est y qui vaut 0/.test(x) : /ordonnées, c'est x qui vaut 0/.test(x), x); vrai(!v.precision || !/Erreur de calcul|Mélange/.test(v.precision), v.precision); n++; } }
  vrai(n > 200, n + " réponses");
});
test("R12 : un examen P3 commencé en v0.8.2 se relit avec la règle d'aujourd'hui : une copie toute juste a tous ses points, aucun point n'est repris ; une copie de la v0.8.3 garde sa note", () => {
  const e = GEN.creer("eqs", 3, 1), l = (etape, saisie, juste, statut) => ({ etape, saisie, juste, statut });
  egal(CO.renoter(e, { points: 0, total: 2, lignes: [l("regroupe", "9x − 13 + 13 = −40 + 13", false, "incomplet"), l("solution", "9x = −27", false, "incomplet")] }).points, 2, "fermé trop tôt par la v0.8.2");
  egal(CO.renoter(e, { points: 1, total: 2, lignes: [l("regroupe", "x = 99", false, "faux"), l("solution", "x = 99", true, "juste")] }).points, 1, "un point déjà compté n'est jamais repris"); egal(CO.renoter(e, { points: 0, total: 2, lignes: [l("regroupe", "x = 99", false, "faux")] }).points, 0);
  for (const [g, k] of [["eqs", 3], ["eq1par", 1], ["rel", 3], ["devred", 2], ["deg2", 1], ["ptri", 1]]) for (const x of exos(g, k, 6)) for (const faux of [null, 0, 1]) { const Q = CO.nouvelle(x); for (let i = 0; i < 20 && !Q.fini; i++) { const et = Q.etapes[Q.k]; if (CO.pas(Q, i === faux ? (x.type === "equation" ? "x = 99" : x.type === "expression" ? "99x" : "97") : et.id === "coefs" ? ["a", "b", "c"].map(z => S2.ecr(Q.p5[z])) : et.attendu || "√8").statut === "illisible") CO.pas(Q, et.attendu); } if (!Q.fini) continue; const s = CO.score(x, Q.journal, Q.etapes), r = { points: s.points, total: s.total, lignes: Q.journal }; egal(CO.renoter(x, r).points, s.points, x.enonce); }
});
test("Q22 : le nom du point est devant la case ; il écrit (x, y), et le nom reste accepté", () => { const e = GEN.creer("lire", 1, 1), et = AF.etapes(e, "guide").pop(); egal(et.prefixe, e.nom); vrai(et.voirPrefixe && !/son nom/.test(et.consigne), et.consigne); const [x, y] = e.pt; for (const t of [`(${x}, ${y})`, `(${x} ; ${y})`, `${e.nom}(${x}, ${y})`]) { const v = AF.juger(et, AF.etatInitial(), null, true, t, e); egal(v.statut, "juste", t); egal(v.ecrit, e.nom + `(${x}, ${y})`); } });
test("Q24 : la suite proposée au bilan est celle du palier travaillé, puis celle du palier en cours", () => {
  const o = P.etatInitial(); o.P0.statut = "valide"; o.P1.statut = "en_cours"; o.P12.statut = "en_cours"; o.P12.fait = { lecon: true }; const s = id => JSON.stringify(PA.suiteApres(id, o, "P1"));
  egal(s("P12"), JSON.stringify({ palier: "P12", section: "guide" })); egal(s("B1"), JSON.stringify({ palier: "B1", section: "lecon" })); egal(s("P1"), JSON.stringify({ palier: "P1", section: "lecon" }));
  o.G1 = { fait: { guide: true } }; egal(s("G1"), JSON.stringify({ palier: "G1", section: "seul" })); o.G1.fait.seul = true; egal(s("G1"), JSON.stringify({ palier: "G2", section: "guide" }));
  o.P12.statut = "valide"; egal(s("P12"), JSON.stringify({ palier: "P1", section: "lecon" }));
});
test("Q29 : B1 et B2, l'arrondi au centième est demandé par l'étape elle-même (l'énoncé est caché, clavier ouvert)", () => { for (const [g, n] of [["fdec", 2], ["rac", 2]]) for (const e of exos(g, n, 10)) { const et = GEO.etapes(e, "guide")[0]; vrai(/centième/.test(et.consigne) && !/exacte/.test(et.consigne), g + n + " : " + et.consigne); } });

/* ---------- S3 ---------- */
test("Q30, Q38 : phrases : Δ reste Δ, « a, b et c », accords, « 4² = 4 × 4 », pas de « ≈ . », le rapport ne se répète pas", () => {
  egal(O.minuscule(D.CATALOGUE["SOL-NB"].nom), "nombre de solutions mal déduit de Δ"); egal(O.liste(["a", "b", "c"]), "a, b et c");
  const x = S2.construire(1, -11, 10), v = S2.juger(S2.etapes(x, "guide")[0], S2.etatInitial(x), null, true, ["7", "7", "77"]), t = S2.expliquer(v.diag, 1).ou; vrai(/les cases a, b et c ne correspondent pas/.test(t), t);
  const y = S2.construire(2, 4, -6), s = S2.etatInitial(y), e = S2.etapes(y, "semi", s)[0], w = S2.juger(e, s, depart(e, s, y), true, "56", y); vrai(/^4² = 4 × 4/.test(S2.expliquer(w.diag, 1).regle), S2.expliquer(w.diag, 1).regle);
  const f = GEN.creer("fdec", 2, 1), m = GEO.juger(GEO.etapes(f, "guide")[0], GEO.etatInitial(f), null, true, "abc", f).message; vrai(!/[≈=] ?\./.test(m), m);
  egal(CO.precisionDe(T.jugerExpression(E.lireExpression("3(x − 5)").termes, "3x + 1 − 15", "developpe").diag), "Un terme en trop : 1");
});
test("Q36 : une touche du clavier de l'app n'est jamais un « symbole inconnu » : le message dit quoi écrire", () => {
  for (const t of ["1 − 19 = −18", "√81", "4 ; 5", "a + 2", "y"]) { const m = N.lire(t).message; vrai(m && !/ne connais pas/.test(m), t + " : " + m); } for (const t of ["√x = 3", "x ; 2 = 3", "ax = 3"]) vrai(!/ne connais pas/.test(MM.saisie.lireEquation(t).message), t);
  const e = S2.construire(1, -11, 10), et = S2.etapes(e, "guide").find(z => z.id === "rac"); vrai(/√Δ/.test(S2.juger(et, S2.etatInitial(e), null, true, "√81").message));
  const x1 = S2.etapes(e, "guide").find(z => z.id === "x1"); vrai(/Remplace √Δ/.test(S2.juger(x1, S2.etatInitial(e), null, true, "(11 + √81) ÷ 2").message));
});
test("Q37 : les mots de l'exercice : ni « coordonnée » ni « distance » en Pythagore, ni « ligne d'avant » pour √81", () => {
  const dit = (exo, id, t) => { let s = GEO.etatInitial(exo); for (const e of GEO.etapes(exo, "guide", s)) { if (e.id === id) { const v = GEO.juger(e, s, GEO.lireDepart(e, s, exo), true, t, exo); return v.statut === "illisible" ? v.message : [1, 2].map(k => Object.values(GEO.expliquer(v.diag, k)).join(" ")).join(" "); } s = GEO.apres(s, e, GEO.juger(e, s, GEO.lireDepart(e, s, exo), true, e.attendu, exo)); } };
  for (const g of ["ptri", "pyth"]) { const e = GEN.creer(g, 1, 1); vrai(!/coordonnée|distance/.test(dit(e, "p2", "777")), dit(e, "p2", "777")); vrai(!/distance|La formule commence/.test(dit(e, "p", String(e.valeurs.p2)))); }
  const r = GEN.creer("rac", 1, 1); vrai(!/ligne d'avant/.test(dit(r, "r", "√54")), dit(r, "r", "√54")); vrai(!/longueur/.test(dit(r, "r", "")), dit(r, "r", "")); egal(GEO.etapes(r, "guide")[0].bravo, "racineB");
});
test("Q39 : les lignes de la démarche modèle sont acceptées dans la case : « x = −14/5 = −2,8 », « ≈ 9,85 », « sin R = 12 ÷ 15 = 0,8 »", () => {
  const v = T.jugerLigne(E.lireEquation("5x = −14"), "x = −14/5 = −2,8", "solution"); egal(v.statut, "juste"); egal(T.jugerLigne(E.lireEquation("5x = −14"), "x = −14/5 = −2,9", "solution").statut, "faux"); egal(MM.saisie.lireEquation("2x = 4 = 4").ok, false);
  const e = S2.construire(1, -11, 10), q = S2.jouer(e, "complet", [["1", "−11", "10"], "97", "2", "≈ 9,85"]); vrai(q.journal[3].juste, JSON.stringify(q.journal[3])); egal(S2.jouer(e, "complet", [["1", "−11", "10"], "97", "2"]).etapes[3].attendu, "≈ 9,85");
  let n = 0; for (const x of exos("rapport", 2, 20)) for (const l of x.corrige) { const et = TG.etapes(x, "guide").find(z => z.id === l.id), w = TG.juger(et, TG.etatInitial(), null, true, l.ligne, x); egal(w.statut, "juste", l.ligne); n++; } vrai(n >= 30);
});
test("Q40 : « les × et les ÷ » ne s'écrit plus quand la ligne n'en a pas (17² − 8²)", () => { let n = 0; for (const [g, k] of [["ptri", 2], ["dist", 2], ["rac", 3], ["rac", 4], ["pyth", 1], ["car", 3], ["relmul", 1]]) for (const e of exos(g, k, 15)) { let av = e.enonce; for (const l of e.corrige) { if (/[Ll]es × et les ÷/.test(l.pourquoi)) { vrai(/[×÷]/.test(av), e.enonce + " : " + av + " → " + l.ligne + " — " + l.pourquoi); } av = l.ligne; n++; } } vrai(n > 200); });
test("Q41 : multiplier ou diviser à l'envers : « plus grande que l'hypoténuse ? » seulement quand on cherche un côté avec sin ou cos", () => { let n = 0; for (const e of [...exos("cote", 1, 40), ...exos("cote", 2, 40)]) { const s = TG.etatInitial(), et = TG.etapes(e, "complet", s)[0], f = e.fausses.find(x => x.etape === "calc" && x.code === "TRIG-OP"), v = TG.juger(et, s, null, true, f.saisie, e), t = TG.expliquer(v.diag, 2).regle; if (e.cherche === "hyp" || e.fn.f === "tan") { vrai(!/plus grande que l'hypoténuse/.test(t), e.enonce + " : " + t); n++; } } vrai(n > 10); });
test("Q48 : 1/0 en trigonométrie n'est pas compté faux ; aucune consigne, aucun indice de 15 mots ou plus", () => {
  const e = GEN.creer("cote", 1, 3), et = TG.etapes(e, "complet")[0], v = TG.juger(et, TG.etatInitial(), null, true, "15 ÷ 0", e); egal(v.statut, "illisible"); vrai(/zéro/.test(v.message));
  for (const g of GEN.liste()) for (const niv of GEN.def(g).niveaux) for (const x of exos(g, niv, 6)) { const M = moteurDe(x), l = M ? ["guide", "semi", "complet"].flatMap(m => M.etapes(x, m)) : x.etapes; for (const t of l.flatMap(z => [z.consigne, z.indice]).concat(x.consigne)) for (const p of phrases(t)) vrai(mots(p) < 15, g + niv + " (" + mots(p) + " mots) : " + p); }
});
test("8x = 17 : 2,13 est refusé, et le message dit que la valeur exacte est attendue, pas « Erreur de calcul » (arbitrage 2)", () => {
  const v = T.jugerLigne(E.lireEquation("8x = 17"), "x = 2,13", "solution"), x = D.expliquer(v.diag); egal(v.statut, "faux"); vrai(/exacte/.test(x.titre + x.ou) && !/calcul/i.test(x.titre), x.titre); vrai(!/17\/8|2,125/.test(Object.values(x).filter(z => z !== x.resume).join(" ")), "la valeur est donnée");
  for (const t of ["x = 17/8", "x = 2,125"]) egal(T.jugerLigne(E.lireEquation("8x = 17"), t, "solution").statut, "juste", t); egal(T.jugerLigne(E.lireEquation("8x = 17"), "x = 2,5", "solution").statut, "faux");
});
test("U3 : un carré rendu négatif est une faute de signe, même pour 2² = −4 (et non « pas fois 2 ») ; 3² = 6 reste « pas fois 2 »", () => {
  let deux = 0; for (let g = 1; g <= 400; g++) {
    const x = MM.gen.creer("car", 1, g), n = Number(/\d+/.exec(x.enonce)[0]), q = MM.geo.jouer(x, "complet", [String(-n * n)]), a = q.acceptees[0]; if (n === 2) deux++;
    egal(a.code, "SIG-REL", x.enonce + " ← −" + n * n); for (const v of [1, 2]) { const e = MM.aide.expliquer(a.typeLigne, a.diag, v), t = [e.titre, e.bon, e.ou, e.regle, e.reflexe].join(" "); vrai(/signe/.test(t) && !/fois 2/.test(t) && !/ascenseur/.test(t), t); vrai(!new RegExp("(^|\\D)" + n * n + "(\\D|$)").test(t), "valeur juste donnée : " + t); }
    if (n > 2) egal(MM.geo.jouer(x, "complet", [String(2 * n)]).acceptees[0].code, "CALC", x.enonce + " ← " + 2 * n);
  }
  vrai(deux > 5, "2² jamais tiré");
});
