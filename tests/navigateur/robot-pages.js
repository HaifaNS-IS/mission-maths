/* Robot élève — les pages fixes : accueil, leçons, mini-leçons, méthodes, bilans, pauses, espace parent, code, appairage.
   Chaque page est contrôlée telle quelle, puis tout déplié (robot-page.js : textes et mise en page), avec les contrôles propres à ces pages.
   pages(page, tout) : la liste [nom, fonction]. tout : les mini-leçons avec chaque code (une seule taille suffit, le contenu est le même). */
const CODES = ["CALC", "SIG-REL", "SOL-NB", "RAC-OUB", "ORD-INV", "RED-MIX", "HYPO", "DELTA-SQ", "DIV-INV", "AXE-INV", "TRIG-OP"];
const SERIES = [["P1", "guide", "faux"], ["P1", "examen", "faux"], ["P1", "examen", "juste"], ["P0", "diagnostic", "faux"], ["P0", "diagnostic", "juste"], ["P4", "examen", "faux"], ["P5", "examen", "faux"], ["P6", "examen", "faux"], ["P12", "semi", "faux"], ["P12", "examen", "faux"], ["P12", "examen", "juste"], ["P13", "examen", "faux"], ["P13", "seul", "faux"], ["P4", "seul", "faux"], ["B2", "examen", "juste"], ["P7", "guide", "faux"], ["G5", "seul", "faux"]];

/* Dans la page : la page telle quelle, puis « Tout déplier » (qui doit déplier) et « Tout replier » (qui doit replier). */
function CONTROLER(nom) {
  const Rb = ROBOT, f = (i, m) => Rb.defaut(i, m), a = $("#app"); Rb.C = { ecran: nom }; Rb.controler("page"); if (a.classList.contains("hidden")) return;
  const boutons = [...a.querySelectorAll("button")], trouve = t => boutons.find(b => b.textContent.trim() === t), det = () => [...a.querySelectorAll("details")];
  const dep = trouve("Tout déplier"), rep = trouve("Tout replier");
  if (dep) {                       // Q43 : un bouton sans effet n'a rien à faire là
    if (!det().length) f("I6", "« Tout déplier » n'a rien à déplier"); dep.click(); if (det().some(d => !d.open)) f("I8", "« Tout déplier » laisse des panneaux fermés"); if (!rep) f("I6", "« Tout déplier » sans « Tout replier »");
    else { rep.click(); if (det().some(d => d.open)) f("I8", "« Tout replier » laisse des panneaux ouverts"); }
  }
  const pleines = () => [...a.querySelectorAll("details.copie .contenu")].every(c => c.innerHTML);                // le contenu d'une copie d'examen se construit à l'ouverture
  det().forEach(d => { d.open = true; }); return new Promise(r => { const t = Date.now(), v = () => pleines() || Date.now() - t > 3000 ? setTimeout(r, 20) : setTimeout(v, 10); v(); }).then(() => {
    Rb.controler("déplié");
    for (const x of a.querySelectorAll("button, summary, h1, h2, p, svg, table, input")) { const b = x.getBoundingClientRect(); if (b.width && (b.right > innerWidth + 0.5 || b.left < -0.5) && !x.closest(".tablewrap, .mscroll")) { f("I7", "dépasse de l'écran : « " + (x.textContent.trim().slice(0, 40) || x.tagName) + " »"); break; } }
    for (const m of a.querySelectorAll(".mscroll")) if (m.scrollWidth > m.clientWidth + 1) f("I7", "ligne de maths coupée à droite : « " + m.textContent.trim().slice(0, 90) + " »");
    // Q47 : une phrase ne se coupe jamais au bord ; les textes gardent un contraste d'au moins 4,5
    for (const e of a.querySelectorAll("p, li, .sub, .note, .formule, .cote-adj, .cote-opp, .cote-hyp, .tag, .pill")) { if (!e.getBoundingClientRect().height) continue; if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== "visible" && getComputedStyle(e).display !== "inline") f("I7", "phrase coupée : « " + e.textContent.trim().slice(0, 60) + " »"); const c = CONTRASTE(e); if (c < 4.45) f("I7", "contraste " + c.toFixed(1) + " (4,5 attendu) : ." + (e.className || e.tagName) + " « " + e.textContent.trim().slice(0, 30) + " »"); }
    // Q46 : aucune date de contrôle passée ; Q28 : la ligne piégée est barrée d'un bout à l'autre
    const t = a.innerText; if (/29\/11|après le contrôle/.test(t)) f("I6", "texte périmé : « " + /.{0,40}(29\/11|après le contrôle).{0,40}/.exec(t)[0] + " »");
    for (const m of a.querySelectorAll(".mscroll.fauxligne .m")) { const s = getComputedStyle(m, "::after"), w = parseFloat(s.width); if (s.content === "none" || !(w >= m.getBoundingClientRect().width * .8)) f("I7", "la ligne piégée n'est pas barrée : « " + m.textContent + " »"); }
    // Q31, Q32 : une leçon a ses blocs numérotés sans trou, et une phrase qui commence bien sous « Le piège classique »
    if (vue === "lecon") { const n = [...a.querySelectorAll(".bloc h2 .num, .bloc .num")].map(x => Number(x.textContent)).filter(Boolean); if (n.some((v, i) => v !== i + 1)) f("I9", "blocs numérotés " + n.join(", ")); for (const p of a.querySelectorAll(".bloc.piege p")) if (/^[a-zà-ÿ]{2,}/.test(p.textContent.trim())) f("I6", "phrase qui commence par une minuscule : « " + p.textContent.trim().slice(0, 80) + " »"); }
    // Q30 : Δ ne devient jamais δ
    if (/δ/.test(t)) f("I6", "Δ écrit en minuscule : δ");
  });
}
function CONTRASTE_SOURCE() {
  const rgb = s => (s.match(/[\d.]+/g) || []).map(Number), lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  window.CONTRASTE = e => { const c = rgb(getComputedStyle(e).color); let p = e, fond = [255, 255, 255]; const voiles = []; while (p) { const b = rgb(getComputedStyle(p).backgroundColor); if (b.length && (b[3] == null || b[3] > 0)) { if (b[3] == null || b[3] >= 1) { fond = b.slice(0, 3); break; } voiles.push(b); } p = p.parentElement; } for (const v of voiles.reverse()) fond = fond.map((x, i) => x * (1 - v[3]) + v[i] * v[3]); let op = 1; for (let q = e; q; q = q.parentElement) op *= Number(getComputedStyle(q).opacity); if (op < .99) return 99; const l1 = lum(c.slice(0, 3)), l2 = lum(fond); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
}
/* Joue une série entière ; « faux » : un exercice sur deux avec une faute. Vérifie ce que le bilan annonce. */
function JOUER([id, sec, mode]) {
  for (const k of Object.keys(S.paliers)) { S.paliers[k].statut = "en_cours"; S.paliers[k].remediation = null; for (const s of PA.ordre(k)) S.paliers[k].fait[s] = true; } SEANCE = null; activite(); lancer(id, sec); let g = 0;
  while (vue === "exo" && g++ < 300) {
    if (Q.fini) { exoSuivant(); if (vue === "pause") quitterPause("suite"); continue; } const e = Q.etapes[Q.k];
    if (ROBOT.seulLibre()) { const l = ROBOT.lignesLibres(); ROBOT.jouer(mode === "faux" && X.i % 2 ? (Q.type === "equation" ? "x = 98" : Q.type === "expression" ? "98x" : "98") : l[Q.libres.length] || l[l.length - 1]); continue; }
    if (mode !== "juste" && X.i % 2 === 0 && !Q.trous) { const f = ROBOT.fausses(e); if (f.length && Q.essais < 2 && !(Q.mode === "controle" && Q.journal.some(l => l.juste === false))) { ROBOT.jouer(f[0].t); continue; } }
    ROBOT.jouer(ROBOT.bonne(Q.mode === "controle") || "√8");                                  // après un carré négatif, plus rien n'est attendu : toute racine passe
  }
  const f = (i, m) => ROBOT.defaut(i, m); ROBOT.C = { ecran: "bilan " + id + " " + sec }; if (vue !== "bilan") return f("I3", "la série ne finit pas (" + vue + ") : " + Q.exo.gen + Q.exo.niveau + " graine " + Q.exo.graine + ", " + JSON.stringify(Q.journal.slice(0, 3)));
  if (sec === "examen") {          // Q23 : un exercice, une copie dépliable ; I5 : le titre dit le compte des copies
    const c = document.querySelectorAll("#app details.copie"); if (c.length !== X.exos.length) f("I8", "examen de " + X.exos.length + " exercices, " + c.length + " copies à déplier");
    const pts = X.resultats.reduce((s, r) => s + r.points, 0), tot = X.resultats.reduce((s, r) => s + r.total, 0); if (pts !== X.issue.pts || tot !== X.issue.tot) f("I5", "le bilan dit " + X.issue.pts + "/" + X.issue.tot + ", les copies " + pts + "/" + tot); if (mode === "juste" && X.issue.pct !== 100) f("I5", "examen tout juste : " + X.issue.pct + " %");
  }
  // le texte du bilan : le compte des exercices « sans erreur ni aide » est celui des lignes enregistrées
  const ann = /(\d+) exercices? sur (\d+) sans erreur ni aide/.exec($("#app").innerText), propres = X.resultats.filter(r => !r.nbErreurs && !(r.niveaux || []).some(n => n > 0) && r.resultatJuste).length; if (ann && (Number(ann[1]) !== propres || Number(ann[2]) !== X.resultats.length)) f("I5", "le bilan annonce « " + ann[0] + " », il y en a " + propres); if (/Tout juste du premier coup/.test($("#app").innerText) && propres !== X.resultats.length) f("I5", "« Tout juste du premier coup », mais " + propres + " sur " + X.resultats.length);
  if (sec !== "examen" && sec !== "diagnostic") document.querySelectorAll("#app .resultat").forEach((d, i) => { const r = X.resultats[i], t = d.querySelector(".note").textContent.trim(), aide = (r.niveaux || []).some(n => n > 0), dit = r.total != null ? r.points + " sur " + r.total : !r.nbErreurs && !aide && r.resultatJuste ? "Sans erreur" : r.nbErreurs ? r.nbErreurs + " erreur" : "Avec une aide"; if (!t.startsWith(dit)) f("I5", "bilan, exercice " + (i + 1) + " : « " + t.slice(0, 40) + " » au lieu de « " + dit + " »"); });
  const s = $("#suivante"); if (s && !s.textContent.includes(PA.suiteApres(id, prog(), palierCourant()).palier)) f("I8", "« Section suivante » ne nomme pas son palier");
}
function COPIES() { ROBOT.C = { ecran: "copies d'examen" }; for (const d of document.querySelectorAll("#app details.copie")) { const t = d.innerText, r = X.resultats[Number(d.dataset.i)]; if (!/Démarche modèle/i.test(t)) ROBOT.defaut("I8", "copie d'examen sans démarche modèle"); if (r.points < r.total && !d.querySelector(".fb.faux h3")) ROBOT.defaut("I8", "copie d'examen sans explication de la faute (" + r.enonce + ")"); if (r.points < r.total && !/ligne attendue/i.test(t)) ROBOT.defaut("I8", "copie d'examen sans la ligne attendue (" + r.enonce + ")"); } }

function pages(page, tout) {
  const L = [], voir = (nom, fn, arg, apres) => L.push([nom, async () => { await page.evaluate(fn, arg); await page.evaluate(CONTROLER, nom); if (apres) await page.evaluate(apres); }]);
  L.push(["préparation", async () => {
    await page.evaluate(CONTRASTE_SOURCE);
    await page.evaluate(() => { const ops = window.__tout = [], a = FILE.ajouter; FILE.ajouter = o => { ops.push(JSON.parse(JSON.stringify(o))); a(o); }; FILE.enAttente = () => ops; FAM = { cle: "A".repeat(32), role: "eleve" }; });
  }]);
  voir("accueil", () => { Q = null; X = null; ouverts.clear(); aller("accueil"); });
  voir("accueil au départ", () => { S = completer(etatDefaut()); dernierCourant = null; ouverts.clear(); aller("accueil"); });
  voir("accueil avec contrôle et remédiation", () => {
    S = completer(etatDefaut()); const o = S.paliers; o.P0.statut = "valide"; Object.assign(o.P1, { statut: "valide", parDiagnostic: true }); Object.assign(o.P2, { statut: "valide", meilleurExamen: 92 }); Object.assign(o.P3, { statut: "a_consolider" });
    Object.assign(o.P5, { statut: "en_cours", fait: { lecon: true, guide: true, semi: true, seul: true }, meilleurExamen: 40, examens: 2, remediation: { codes: ["SOL-NB", "DELTA-SQ"], fait: {} } }); Object.assign(o.P12, { fait: { lecon: true }, remediation: { codes: [], fait: { remedLecon: true } } });
    S.controle.date = new Date(Date.now() + 86400000 * 1.2).toISOString().slice(0, 10); ouverts.clear(); aller("accueil");
  });
  L.push(["les leçons", async () => { const l = await page.evaluate(() => Object.keys(PA.CONTENU).flatMap(id => PA.lecons(id).map(x => [id, x]))); if (l.length < 16) throw new Error(l.length + " leçons seulement"); for (const [id, x] of l) { await page.evaluate(async ([id, x]) => { SEANCE.leconNouvelle = null; await ouvrirLecon(id, x); if (vue !== "lecon") ROBOT.defaut("I9", "la leçon " + id + " " + x + " ne s'ouvre pas"); }, [id, x]); await page.evaluate(CONTROLER, "leçon " + id + " " + x); } }]);
  for (const id of ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P12", "P13", "B1", "B2"]) L.push(["mini-leçons " + id, async () => { for (const code of tout ? [null].concat(CODES) : [null, "SIG-REL"]) { await page.evaluate(([id, code]) => { S.paliers[id].statut = "en_cours"; S.paliers[id].remediation = { codes: code ? [code] : [], fait: {} }; ouvrirRemediation(id); }, [id, code]); await page.evaluate(CONTROLER, "mini-leçon " + id + " " + code); } }]);
  for (const g of ["G1", "G2", "G3", "G4", "G5", "G6", "G7"]) voir("méthode " + g, g => { ouvrirMethode(g); document.querySelectorAll(".corrige").forEach(c => c.classList.add("vu")); }, g);
  for (const s of SERIES) voir("bilan " + s.join(" "), JOUER, s, s[1] === "examen" ? COPIES : null);
  for (const p of [{ sorte: "mini" }, { sorte: "bloc", blocs: 1, objectif: 3 }, { sorte: "bloc", blocs: 2, objectif: 3 }, { sorte: "fin", blocs: 3, objectif: 3 }, { sorte: "fin", blocs: 4, objectif: 4 }]) voir("pause " + p.sorte + (p.blocs || ""), p => { PAUSE = p; SEANCE.dureeActive = (p.blocs || 1) * 300000; aller("pause"); }, p);
  voir("parent", async () => { parentOK = true; PAUSE = null; aller("parent"); await chargerRapport(); });
  voir("parent sans aucune séance", async () => { const o = window.__tout.splice(0), s = SEANCE; parentOK = true; SEANCE = null; await chargerRapport(); window.__tout.push(...o); SEANCE = s; });
  voir("code parent", () => { parentOK = false; ouvrirParent(); }); voir("code parent faux", () => { for (const k of [1, 2, 3, 4]) pinTouche(k); });
  voir("nouveau code", () => { changerCode(); }); voir("codes différents", () => { for (const k of [1, 2, 3, 4, 1, 2, 3, 5]) pinTouche(k); });
  // Q47 : 40 triangles par sorte, en grand puis réduits (clavier ouvert) : aucun nom, longueur ou degré ne touche un trait ni l'arc
  L.push(["figures : les étiquettes des triangles", () => page.evaluate(() => { for (const [gen, niveau, palier, section] of [["cote", 1, "P13", "guide2"], ["cote", 4, "P13", "guide2"], ["angle", 1, "P13", "guide3"], ["rapport", 2, "P13", "guide"], ["ptri", 1, "P12", "guide"]]) {
    ROBOT.ouvrir({ gen, niveau, palier, section, mode: "guide", graine: 1 }); const en = document.querySelector(".enonce"), z = en.querySelector(".figure"), dep = en.className; ROBOT.C = { gen, niveau, palier, comp: "figures" };
    for (let g = 1; g <= 40; g++) { let e; try { e = GEN.creer(gen, niveau, g); } catch (x) { continue; } if (!e.figure || !e.figure.tri) continue; ROBOT.C.graine = g; for (const c of ["enonce acote", "enonce compact acote"]) { en.className = c; z.innerHTML = MM.triangle.svg(e.figure); ROBOT.etiquettesLibres(z.querySelector("svg"), m => ROBOT.defaut("I7", (c.includes("compact") ? "réduit : " : "grand : ") + m)); } }
    en.className = dep; } aller("accueil"); })]);
  voir("appairage", () => { FAM = null; aller("appairage"); }); voir("appairage sans prénom", () => { creerFamille(); });
  return L;
}
module.exports = { pages };
