/* Lot 5b — P12 Pythagore (note d'architecture du lot 5, sections 3 et 12).
   Oracle : la fiche « Théorème de Pythagore » de la prof (photo du 25/11, page 1 sur 3 : 6, 8, 10 et 5, 12, 13 ; « arrondir au centième si nécessaire »)
   et l'exercice 7 de sa fiche de révision (photo du 26/11), écrits ici comme valeurs de référence, jamais produits par le moteur. */
const fs = require("fs"), path = require("path");
const { MM, test, egal, vrai } = require("./_harnais.js");
const G = MM.geo, Gn = MM.gen, D = MM.diag, L = MM.lecon, PA = MM.parcours, P = MM.progression, F = MM.F;
const seul = (x, l) => G.jouer(x, "complet", l), guide = (x, l) => G.jouer(x, "guide", l);
const st = Q => Q.journal.map(j => j.statut + (j.code ? ":" + j.code : "")).join(" | ") + (Q.illisibles.length ? " [" + Q.illisibles.join(" / ") + "]" : "");
const sortes = Q => Q.acceptees.map(a => a.diag ? a.diag.detail.sorte + (a.diag.detail.cas ? "." + a.diag.detail.cas : "") : "").join("|");
/* noms : [un sommet, l'angle droit, l'autre sommet] ; adj = [1er, angle droit], opp = [angle droit, 3e]. */
const tri = (noms, cotes, cherche) => G.construire({ sorte: "triangle", noms, cotes, cherche });
const ABC = (adj, opp) => tri(["A", "B", "C"], { adj, opp }, "hyp");                 // rectangle en B : AB = adj, BC = opp, on cherche AC
const cote = (hyp, adj) => tri(["A", "B", "C"], { hyp, adj }, "opp");                // rectangle en B : AC = hyp, AB = adj, on cherche BC
const quelle = noms => G.construire({ sorte: "hypotenuse", noms });
const NIV = [["hypo", 1], ["ptri", 1], ["ptri", 2], ["ptri", 3], ["ptri", 4]];
/* Les bonnes lignes, dans l'ordre : le calcul posé, le nombre, puis la racine. */
function bonnes(x, mode) {
  return G.etapes(x, mode, G.etatInitial(x)).flatMap(e => e.type === "choix" ? [e.attendu] : e.sorte === "pyth" ? [G.departEtape(e, G.etatInitial(x), x), e.attendu] : [e.attendu]);
}

test("fiche de la prof : AB = 6, BC = 8 → AC = 10 ; DE = 5, EF = 12 → DF = 13 ; fiche de révision, ex. 7 : AB = 10", () => {
  const a = ABC(6, 8), b = tri(["D", "E", "F"], { adj: 5, opp: 12 }, "hyp"), c = tri(["A", "C", "B"], { adj: 6, opp: 8 }, "hyp");
  egal(st(seul(a, ["6² + 8²", "36 + 64", "100", "10"])), "incomplet | incomplet | juste | juste", "comme sur sa copie");
  egal(st(seul(b, ["12² + 5²", "144 + 25", "169", "√169", "13"])), "incomplet | incomplet | juste | incomplet | juste", "l'ordre des carrés est libre, √169 est juste mais pas fini");
  egal(st(seul(c, ["100", "10"])), "juste | juste");
  egal(a.enonce, "AB = 6 ; BC = 8"); vrai(/ABC est rectangle en B/.test(a.consigne) && /Calcule AC/.test(a.consigne) && /centième si besoin/.test(a.consigne), a.consigne);
  egal(a.reponseTexte, "AC = 10"); egal(b.reponseTexte, "DF = 13"); egal(c.reponseTexte, "AB = 10");
});
test("un côté de l'angle droit : on soustrait (10 et 6 → 8 ; 13 et 5 → 12)", () => {
  const a = cote(10, 6), b = tri(["D", "E", "F"], { hyp: 13, opp: 5 }, "adj");
  egal(st(seul(a, ["10² − 6²", "100 − 36", "64", "8"])), "incomplet | incomplet | juste | juste"); egal(a.reponseTexte, "BC = 8"); egal(a.enonce, "AC = 10 ; AB = 6");
  egal(st(seul(b, ["169 − 25", "144", "12"])), "incomplet | juste | juste"); egal(b.reponseTexte, "DE = 12");
});
test("arrondi au centième si nécessaire : √41 est juste, pas fini ; 6,40 termine", () => {
  const a = ABC(4, 5), q = seul(a, ["41", "√41"]);
  egal(st(q), "juste | incomplet"); vrai(!q.fini, "√41 seul finit l'exercice"); egal(st(seul(a, ["41", "√41", "6,40"])), "juste | incomplet | juste");
  for (const t of ["6,40", "6,4", "6.40", "√41 ≈ 6,40", "√41 = 6,4", "AC ≈ 6,40", "AC = 6,40", "ac=6,4", "AC = √41 ≈ 6,40"]) { const r = seul(a, ["41", t]); egal(st(r), "juste | juste", t); vrai(r.fini, t); }
  for (const t of ["6,41", "6,5", "6", "7", "−6,40", "41", "20,5", "√40", "√40 ≈ 6,32"]) vrai(!seul(a, ["41", t]).journal.slice(1).some(j => j.juste), "accepté à tort : " + t);
  egal(a.reponseTexte, "AC = √41 ≈ 6,40"); egal(tri(["A", "B", "C"], { hyp: 9, adj: 4 }, "opp").reponseTexte, "BC = √65 ≈ 8,06");
});
test("le signe devant le résultat : « = » quand il tombe juste, « ≈ » quand il est arrondi, y compris avec SA valeur", () => {
  const pre = (x, l) => { const q = seul(x, l); return q.etapes[1].prefixe; };
  egal(pre(ABC(6, 8), ["100"]), "AC = "); egal(pre(ABC(4, 5), ["41"]), "AC ≈ "); egal(pre(ABC(6, 8), ["28"]), "AC ≈ ", "sa valeur 28 n'est pas un carré parfait"); egal(pre(ABC(4, 5), ["9"]), "AC = ");
  egal(seul(ABC(4, 5), ["41", "√41", "6,40"]).acceptees.slice(1).map(a => a.texte).join(" | "), "AC = √41 | AC ≈ 6,40");
});
test("saisie : au moins 30 écritures acceptées pour la ligne de Pythagore, 15 fausses ou illisibles refusées", () => {
  const ok = (x, l) => l.forEach(t => vrai(["juste", "incomplet"].includes(st(seul(x, [t]))), t + " → " + st(seul(x, [t]))));
  ok(ABC(6, 8), ["6² + 8²", "6²+8²", "8² + 6²", "6^2+8^2", "(6)²+(8)²", "6×6+8×8", "6*6+8*8", "36+64", "64 + 36", "36 + 8²", "6² + 64", "100", "100,0", "AC² = 6² + 8²", "ac²=36+64", "AC²=100", "AC^2 = 100", " 1 00 ".trim()]);
  ok(cote(10, 6), ["10² − 6²", "10²-6²", "10² – 6²", "10^2-6^2", "100-36", "100 − 36", "10×10−6×6", "(10)²−(6)²", "100 − 6²", "10² − 36", "64", "BC² = 10² − 6²", "BC²=64", "bc²=100-36", "−36 + 100", "−6² + 10²"]);
  for (const t of ["6 + 8", "6² − 8²", "8² − 6²", "6² × 8²", "(6 + 8)²", "2×6 + 2×8", "6² + 9²", "10", "14", "", "6² +", "√100", "AC", "abc", "6²+8²=x"]) vrai(!seul(ABC(6, 8), [t]).journal.some(j => j.juste || j.statut === "incomplet"), "accepté à tort : " + t);
});

test("HYPO : l'hypoténuse mal repérée (bouton), un moins pour l'hypoténuse, un plus pour un côté", () => {
  const a = ABC(6, 8), b = cote(10, 6);
  egal(st(seul(quelle(["D", "E", "F"]), ["DF"])), "juste"); for (const t of ["DE", "EF"]) egal(st(seul(quelle(["D", "E", "F"]), [t])), "faux:HYPO", t);
  egal(st(guide(a, ["AB"])), "faux:HYPO"); egal(st(guide(b, ["BC"])), "faux:HYPO"); egal(st(guide(b, ["AC", "64", "8"])), "juste | juste | juste");
  egal(st(seul(a, ["8² − 6²"])), "faux:HYPO"); egal(st(seul(a, ["6² − 8²"])), "faux:HYPO"); egal(st(seul(a, ["28"])), "faux:HYPO"); egal(st(seul(b, ["10² + 6²"])), "faux:HYPO"); egal(st(seul(b, ["136"])), "faux:HYPO");
});
test("RAC-OUB, RAC-SOM, CALC, et les fautes sans code (carré oublié, moitié, ordre, arrondi)", () => {
  const a = ABC(6, 8), b = cote(10, 6), c = ABC(4, 5);
  egal(st(seul(a, ["100", "100"])), "juste | faux:RAC-OUB"); egal(st(seul(c, ["41", "41"])), "juste | faux:RAC-OUB");
  egal(st(seul(a, ["100", "14"])), "juste | faux:RAC-SOM"); egal(st(seul(a, ["100", "6 + 8"])), "juste | faux:RAC-SOM"); egal(st(seul(b, ["64", "4"])), "juste | faux:RAC-SOM", "√(10² − 6²) = 10 − 6");
  egal(st(seul(a, ["12 + 16"])), "faux:HYPO", "28 : HYPO l'emporte sur « fois 2 »"); egal(st(seul(c, ["18"])), "faux:CALC", "4 × 2 + 5 × 2"); egal(st(seul(a, ["6² + 8²", "36 + 54"])), "incomplet | faux:CALC");
  const n = (x, l, s) => { const q = seul(x, l); egal(q.journal[q.journal.length - 1].code, null, l.join()); egal(sortes(q).split("|").pop(), s, l.join()); };
  n(a, ["6 + 8"], "sansCarreP"); n(b, ["10 − 6"], "sansCarreP"); n(b, ["6² − 10²"], "ordreHyp"); n(a, ["100", "50"], "rac.moitie"); n(c, ["41", "6,41"], "rac.arrondi"); n(c, ["41", "6,403"], "rac.arrondi");
});
test("pas de double pénalité : la racine est jugée à partir de SA ligne ; un carré négatif ne coûte qu'une fois", () => {
  egal(st(seul(ABC(6, 8), ["28", "5,29"])), "faux:HYPO | juste"); egal(st(seul(cote(10, 6), ["136", "√136", "11,66"])), "faux:HYPO | incomplet | juste");
  egal(st(guide(ABC(6, 8), ["AB", "100", "10"])), "faux:HYPO | juste | juste"); egal(st(seul(cote(10, 6), ["−64", "8"])), "faux | juste");
});
test("étapes : guidé = l'hypoténuse (boutons), Pythagore, la racine ; semi et seul = les deux lignes de la copie", () => {
  const x = cote(10, 6), e = G.etapes(x, "guide", G.etatInitial(x));
  egal(e.map(y => y.sorte).join(), "hypo,pyth,racine"); egal(e[0].choix.join(), "AB,AC,BC"); egal(e[0].type, "choix"); egal(e[1].prefixe, "BC² = ");
  for (const m of ["semi", "complet"]) egal(G.etapes(x, m, G.etatInitial(x)).map(y => y.sorte).join(), "pyth,racine", m);
  for (const m of ["guide", "semi", "complet"]) egal(G.etapes(quelle(["D", "E", "F"]), m).map(y => y.sorte).join(), "hypo", m);
  vrai(x.formulesAide && /Hypoténuse² = côté² \+ côté²/.test(x.formules), "formule affichée avec aide, cachée sans aide"); vrai(!quelle(["D", "E", "F"]).formules, "la question « quelle est l'hypoténuse ? » n'affiche pas de formule");
  for (const y of e) vrai(y.nom && y.consigne && y.indice, y.sorte);
});

test("explications : jamais la valeur juste (D50), phrases courtes, deux formulations différentes", () => {
  const mots = p => (p.match(/[A-Za-zÀ-ÿ]{2,}/g) || []).length, phrases = t => String(t).split(/(?<=[.!?])\s+/).filter(Boolean);
  const cas = [[quelle(["D", "E", "F"]), ["DE"]], [ABC(6, 8), ["28"]], [cote(10, 6), ["136"]], [ABC(6, 8), ["6+8"]], [cote(13, 5), ["13−5"]], [cote(10, 6), ["−64"]], [ABC(4, 5), ["18"]], [ABC(6, 8), ["6²+9²"]],
    [ABC(5, 12), ["169", "169"]], [cote(13, 5), ["144", "144"]], [ABC(6, 8), ["100", "14"]], [cote(10, 6), ["64", "4"]], [ABC(6, 8), ["100", "50"]], [ABC(4, 5), ["41", "6,41"]], [ABC(4, 5), ["41", "√40"]], [ABC(6, 8), ["100", "−10"]]];
  for (const [x, l] of cas) {
    const q = seul(x, l), a = q.acceptees[q.acceptees.length - 1]; egal(a.statut, "faux", l.join());
    const textes = [], bon = new RegExp("(^|[^\\d,])" + a.attendu.replace("√", "") + "([^\\d,]|$)");
    for (const v of [1, 2]) {
      const e = MM.aide.expliquer(a.typeLigne, a.diag, v), t = [e.titre, e.bon, e.ou, e.regle, e.reflexe].join(" "); textes.push(e.regle);
      vrai(e.titre && e.bon && e.ou && e.regle, "vide : " + l);
      if (a.diag.detail.cas !== "signe") vrai(!bon.test(t.replace(/, pas \d+/, "")) , "valeur juste « " + a.attendu + " » donnée pour " + l + " : " + t);
      for (const p of [e.bon, e.ou, e.regle].flatMap(phrases)) vrai(mots(p) < 15, "phrase trop longue : " + p);
      vrai(!/somme de carrés est juste|c'est la distance/.test(t), "mot d'un autre chapitre : " + t);
    }
    if (a.diag.detail.cas !== "signe") vrai(textes[0] !== textes[1], "même formulation deux fois : " + textes[0]);
  }
});

/* Contrôle indépendant du moteur : on repart de l'énoncé écrit, et on refait le calcul avec Math. */
function oracle(x, k) {
  const d = {}; for (const m of x.enonce.matchAll(/([A-Z]{2}) = ([\d,]+)/g)) d[m[1]] = Number(m[2].replace(",", "."));
  const R = /rectangle en ([A-Z])/.exec(x.consigne + " " + x.enonce)[1], sommets = /(?:triangle|Triangle) ([A-Z]{3})/.exec(x.consigne + " " + x.enonce)[1].split(""), h = sommets.filter(s => s !== R).sort().join("");
  if (!Object.keys(d).length) { egal(x.reponseTexte, "hypoténuse : " + h, k); return; }
  const [, c, r] = /^([A-Z]{2}) = (?:√\d+ ≈ )?([\d,]+)$/.exec(x.reponseTexte) || []; vrai(c && !(c in d), k + " : réponse " + x.reponseTexte);
  const v = c === h ? Math.hypot(...Object.values(d)) : Math.sqrt(d[h] ** 2 - Object.entries(d).find(([n]) => n !== h)[1] ** 2);
  egal(r, Number.isInteger(Math.round(v * 1e9) / 1e9) ? String(Math.round(v)) : v.toFixed(2).replace(".", ","), k + " : " + x.enonce);
  return { entier: Math.abs(v - Math.round(v)) < 1e-9, hyp: c === h };
}
test("générateurs : 500 tirages par niveau, corrigé rejoué juste dans les 3 modes, oracle indépendant, bornes, aucune collision", () => {
  for (const [gen, n] of NIV) {
    const vus = new Set();
    for (let g = 1; g <= 500; g++) {
      const x = Gn.creer(gen, n, g), k = gen + n + " graine " + g; egal(x.palier, "P12", k); vus.add(x.consigne + x.enonce);
      for (const mode of ["guide", "semi", "complet"]) { const l = bonnes(x, mode), Q = G.jouer(x, mode, l); vrai(Q.fini && Q.journal.every(j => j.juste || j.statut === "incomplet") && !Q.illisibles.length, k + " " + mode + " : " + st(Q) + " ← " + l.join(" / ")); egal(G.score(Q.journal.map(j => Object.assign({}, j, { juste: j.statut !== "faux" })), Q.etapes).points, Q.etapes.length, k); }
      egal(D.collisions(x.erreurs).length, 0, k + " : collision"); vrai(x.erreurs.HYPO && x.erreurs.HYPO.length, k + " : HYPO impossible");
      for (const t of x.enonce.match(/\d+/g) || []) vrai(Number(t) <= 100, k + " : borne " + x.enonce);
      const o = oracle(x, k); vrai(x.figure && x.figure.tri, k + " : pas de figure");
      if (gen === "ptri") { egal(o.hyp, n === 1 || n === 3, k + " : ce qu'on cherche"); egal(o.entier, n <= 2, k + " : entier ou arrondi"); vrai(x.erreurs["RAC-OUB"] && x.erreurs["RAC-SOM"], k + " : codes de la racine"); }
    }
    vrai(vus.size >= (gen === "hypo" ? 12 : 60), gen + n + " : trop peu d'énoncés différents (" + vus.size + ")");
  }
});
test("chaque code du tableau des erreurs, rejoué à son étape, ressort avec ce code", () => {
  for (const [gen, n] of NIV) for (let g = 1; g <= 80; g++) {
    const x = Gn.creer(gen, n, g), l = G.etapes(x, "guide", G.etatInitial(x));
    for (const [code, cles] of Object.entries(x.erreurs)) for (const cle of cles) {
      const [id, v] = cle.split(":"), i = l.findIndex(e => e.id === id), k = gen + n + " graine " + g + " " + code + " ← " + cle; vrai(i >= 0, k);
      const q = guide(x, l.slice(0, i).map(e => e.attendu).concat([l[i].type === "choix" ? v : F(v).texte()])), j = q.journal[q.journal.length - 1];
      egal(j.etape + ":" + j.statut + ":" + j.code, id + ":faux:" + code, k + " " + x.enonce);
    }
  }
});
test("le corrigé : l'hypoténuse nommée, l'égalité en lettres comme la prof, puis les nombres", () => {
  const l = cote(10, 6).corrige.map(p => p.ligne), h = ABC(4, 5).corrige.map(p => p.ligne);
  egal(l.join(" | "), "Hypoténuse : AC | AB² + BC² = AC² | BC² = 10² − 6² | BC² = 100 − 36 | BC² = 64 | BC = √64 = 8");
  egal(h.join(" | "), "Hypoténuse : AC | AB² + BC² = AC² | AC² = 4² + 5² | AC² = 16 + 25 | AC² = 41 | AC = √41 ≈ 6,40");
  for (const p of cote(10, 6).corrige) vrai(p.pourquoi, p.ligne);
  egal(quelle(["D", "E", "F"]).corrige.map(p => p.ligne).join(), "Hypoténuse : DF");
});

/* ---------- le dessin ---------- */
const textes = s => [...s.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => ({ x: +m[1], y: +m[2], a: m[3], t: m[4] }));
test("toutes les orientations : l'angle droit va dans les 4 coins et en haut, l'hypoténuse est parfois à plat", () => {
  const coins = new Set(); let plate = 0, debout = 0;
  for (let g = 1; g <= 300; g++) {
    const x = Gn.creer("ptri", 1 + g % 4, g), [X, R, Y] = MM.triangle.sommets(x.figure), cx = (X[0] + Y[0]) / 2, cy = (X[1] + Y[1]) / 2;
    coins.add((R[1] < cy ? "haut" : "bas") + (R[0] < cx ? "gauche" : "droite")); if (Math.abs(X[1] - Y[1]) < 2) plate++; if (Math.abs(X[0] - Y[0]) < 2) debout++;
  }
  egal(coins.size, 4, [...coins].join()); vrai(plate >= 20, "hypoténuse à plat : " + plate); vrai(plate + debout <= 150, "trop souvent à plat ou debout : " + (plate + debout));
});
test("le dessin est juste : le plus grand côté dessiné est l'hypoténuse, le plus long des deux autres aussi est respecté", () => {
  for (const [gen, n] of NIV.slice(1)) for (let g = 1; g <= 200; g++) {
    const x = Gn.creer(gen, n, g), k = gen + n + " graine " + g, [X, R, Y] = MM.triangle.sommets(x.figure), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), a = d(X, R), o = d(R, Y);
    vrai(Math.abs((X[0] - R[0]) * (Y[0] - R[0]) + (X[1] - R[1]) * (Y[1] - R[1])) < 1e-6 * a * o + 1e-6, k + " : pas d'angle droit");
    const v = {}; for (const m of (x.enonce + " ; " + x.reponseTexte.replace(/√\d+ ≈ /, "")).matchAll(/([A-Z]{2}) = ([\d,]+)/g)) v[m[1]] = Number(m[2].replace(",", "."));
    const [nx, nr, ny] = x.figure.noms, va = v[[nx, nr].sort().join("")], vo = v[[nr, ny].sort().join("")]; vrai(va && vo, k);
    if (Math.abs(va - vo) > 1) egal(a > o, va > vo, k + " : proportions du dessin");
  }
});
test("la figure : les données et un « ? » sur ce qu'on cherche, jamais la réponse ; pas d'arc d'angle ; « quelle est l'hypoténuse ? » sans aucun nombre", () => {
  for (const [gen, n] of NIV) for (let g = 1; g <= 200; g++) {
    const x = Gn.creer(gen, n, g), s = MM.triangle.svg(x.figure), t = textes(s).map(q => q.t), k = gen + n + " graine " + g;
    vrai(!/class="arc"/.test(s) && /class="droit"/.test(s), k + " : arc d'angle, ou angle droit absent"); vrai(!/vu de l'angle/.test(s), k + " : texte de P13");
    egal(t.filter(v => /\d/.test(v)).sort().join(), (x.enonce.match(/\d+/g) || []).sort().join(), k); egal(t.filter(v => v === "?").length, gen === "hypo" ? 0 : 1, k); for (const q of x.figure.noms) vrai(t.includes(q), k + " : sommet " + q);
  }
});
test("les étiquettes restent dans le cadre, ne se touchent pas et ne touchent aucun côté", () => {
  for (const [gen, n] of NIV) for (let g = 1; g <= 300; g++) {
    const x = Gn.creer(gen, n, g), s = MM.triangle.svg(x.figure), k = gen + n + " graine " + g, S = MM.triangle.sommets(x.figure);
    vrai(!/undefined|NaN/.test(s), k + " : dessin abîmé");
    // boîte de chaque étiquette, à la taille des petits écrans (lettres de 19, « ? » de 22 dans un cadre de 250 × 164)
    const B = textes(s).map(q => { const l = q.t.length * 10.5 + 1, x0 = q.a === "start" ? q.x : q.a === "end" ? q.x - l : q.x - l / 2; return { t: q.t, x0, x1: x0 + l, y0: q.y - 14, y1: q.y + 1 }; });
    for (const b of B) vrai(b.x0 >= 0 && b.x1 <= 250 && b.y0 >= 0 && b.y1 <= 164, k + " : « " + b.t + " » hors cadre " + JSON.stringify(b));
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) vrai(!(B[i].x0 < B[j].x1 && B[j].x0 < B[i].x1 && B[i].y0 < B[j].y1 && B[j].y0 < B[i].y1), k + " : « " + B[i].t + " » touche « " + B[j].t + " »");
    for (const b of B) for (const [p, q] of [[S[0], S[1]], [S[1], S[2]], [S[0], S[2]]]) for (let u = 0; u <= 60; u++) { const px = p[0] + (q[0] - p[0]) * u / 60, py = p[1] + (q[1] - p[1]) * u / 60; vrai(!(px > b.x0 + 1 && px < b.x1 - 1 && py > b.y0 + 1 && py < b.y1 - 1), k + " : « " + b.t + " » touche un côté"); }
  }
});

/* ---------- leçon, parcours, accès ---------- */
test("la leçon P12 : pack accepté, piège HYPO calculé, triangle dessiné, 2 questions, dans l'index", () => {
  const pack = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", "LECO-N12-A.json"), "utf8")), idx = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lecons", "index.json"), "utf8"));
  egal(L.valider(pack).join(" ; "), ""); egal(pack.palier, "P12"); vrai(idx.lecons.some(x => x.pack_id === "LECO-N12-A" && x.palier === "P12"), "index");
  const l = L.preparer(pack); egal(l.piege.code, "HYPO"); vrai(/²/.test(l.piege.faux) && /\+/.test(l.piege.faux) && /−/.test(l.piege.bon), l.piege.faux + " / " + l.piege.bon); vrai(/angle droit/.test(l.idee), l.idee);
  vrai(l.exemple.figure && l.exemple.figure.tri, "figure"); egal(l.aToi.map(q => q.gen + q.niveau).join(), "hypo1,ptri1"); vrai(!/"(reponse|lignes|corrige|faux|bon)"/.test(JSON.stringify(pack.lecon)), "champ calculé écrit à la main");
});
test("P12 dans le parcours : leçon, 3 séries, examen de 10 (2 « quelle est l'hypoténuse ? », 4 hypoténuses, 4 côtés de l'angle droit)", () => {
  egal(PA.sections("P12", {}).map(s => s.id).join(), "lecon,guide,semi,seul,examen"); vrai(PA.LIVRES.includes("P12"));
  const c = PA.CONTENU.P12, n = (g, l) => c.examen.filter(s => s.gen === g && l.includes(s.niveau)).length;
  for (const s of ["guide", "semi", "seul", "examen"]) for (const sp of c[s]) egal(Gn.creer(sp.gen, sp.niveau, 1).palier, "P12");
  egal(c.examen.length, 10); egal([n("hypo", [1]), n("ptri", [1, 3]), n("ptri", [2, 4])].join(), "2,4,4"); egal([n("ptri", [1, 2]), n("ptri", [3, 4])].join(), "4,4", "autant d'entiers que d'arrondis");
  for (const s of ["guide", "semi", "seul"]) vrai([1, 2, 3, 4].every(k => c[s].some(sp => sp.gen === "ptri" && sp.niveau === k)), s + " : les 4 sortes de calcul");
});
test("P12 ouvert d'office, hors chaîne (D113) : le palier actuel ne change pas, le valider n'ouvre rien ; 80 % passe, 79 % non", () => {
  const o = P.etatInitial(); o.P0.statut = "valide"; o.P1.statut = "valide"; o.P2.statut = "en_cours";
  egal(PA.completerPalier(o.P12, "P12").statut, "en_cours"); vrai(PA.ouvertDoffice("P12", "2027-01-15")); vrai(PA.leconOuverte("P12"));
  const ok = PA.apresExamenPalier(o, "P12", 80, 100, [], 1); egal(ok.P12.statut, "valide"); egal(P.palierActuel(ok), "P2"); egal(ok.FINAL.statut, "verrouille"); egal(ok.P13.statut, o.P13.statut, "P13 ne bouge pas");
  const non = PA.apresExamenPalier(o, "P12", 79, 100, [{ juste: false, code: "HYPO" }], 1); egal(non.P12.statut, "en_cours"); egal(non.P12.remediation.codes.join(), "HYPO");
  const vieux = {}; for (const id of Object.keys(o)) if (id !== "P12") vieux[id] = o[id]; egal(PA.apresExamenPalier(vieux, "P12", 80, 100, [], 1).P12.statut, "valide", "progression écrite avant P12");
});
test("remédiation : une mini-leçon avec son piège et 4 exercices pour HYPO, RAC-OUB et RAC-SOM ; CALC sans piège", () => {
  for (const code of ["HYPO", "RAC-OUB", "RAC-SOM"]) {
    const specs = PA.specsRemediation("P12", [code]); egal(specs.length, 4, code); if (code !== "HYPO") vrai(specs.every(s => s.gen === "ptri"), code + " : exercice où le piège est impossible");
    const l = L.preparer(PA.packRemediation("P12", code)); vrai(l.piege && l.piege.code === code && l.piege.faux !== l.piege.bon, code + " : pas de piège"); vrai(l.exemple.figure && l.exemple.figure.tri, code + " : pas de figure");
  }
  egal(L.preparer(PA.packRemediation("P12", "CALC")).piege, null);
});
test("bases B1 et B2 : la ligne attendue est dans la forme demandée, l'app l'accepte telle quelle (défaut trouvé par le test d'écrans, 22/12)", () => {
  for (const [gen, n] of [["frac", 1], ["frac", 2], ["frac", 3], ["fdec", 1], ["fdec", 2], ["fdec", 3], ["rac", 1], ["rac", 2], ["rac", 4], ["car", 1], ["car", 2], ["car", 3]]) for (let g = 1; g <= 100; g++) {
    const x = Gn.creer(gen, n, g), k = gen + n + " graine " + g + " : " + x.enonce, e = G.etapes(x, "guide", G.etatInitial(x))[0];
    egal(st(seul(x, [e.attendu])), "juste", k + " ← " + e.attendu); const q = seul(x, ["97"]), a = q.acceptees[0]; if (a.statut === "faux") egal(st(seul(x, [a.attendu])), "juste", k + " ← attendu affiché " + a.attendu);
  }
  const t = (g, n, s) => G.etapes(Gn.creer(g, n, s), "guide")[0].attendu; vrai(/^[−\d]+\/\d+$|^−?\d+$/.test(t("frac", 1, 1)), t("frac", 1, 1)); vrai(/^\d+,\d\d$/.test(t("fdec", 2, 1)), t("fdec", 2, 1));
});
test("G6 ne change pas : mêmes énoncés, √ exacte acceptée, pas de figure, pas de bouton", () => {
  for (let g = 1; g <= 50; g++) { const x = Gn.creer("pyth", 1 + g % 3, g); egal(x.palier, "G6"); vrai(!x.figure && !x.formulesAide && x.formules === "Hypoténuse² = côté² + côté²"); egal(G.etapes(x, "guide").map(e => e.sorte).join(), "pyth,racine"); }
  const x = G.construire({ sorte: "pythagore", hyp: true, a: 4, b: 5, noms: ["AC", "AB", "BC"], angle: "B" }); egal(st(seul(x, ["41", "√41"])), "juste | juste");
});
