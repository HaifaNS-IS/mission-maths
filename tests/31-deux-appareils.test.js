/* Plusieurs appareils, une seule progression (contre-audit du 22/12 : R1, R2, R6 et leur famille). Tout ce qu'un appareil écrit part d'une copie qui a pu vieillir :
   P.accorder n'en garde que ce qui fait avancer. Le comportement réseau (transaction, vraie base) est testé dans tests/base/firestore.js et tests/navigateur/e2e.js. */
const { MM, test, egal, vrai } = require("./_harnais.js");
const fs = require("fs"), path = require("path");
const P = MM.progression, PA = MM.parcours, O = MM.outils, cl = x => JSON.parse(JSON.stringify(x)), JS = JSON.stringify;
const neuf = () => { const p = P.etatInitial(); for (const k of Object.keys(p)) p[k] = PA.completerPalier(p[k], k); p.P0.statut = "valide"; p.P1.statut = "en_cours"; return { majLe: 1, parent: { pinHash: "h0" }, controle: { date: null }, eleve: { nom: "Alex", palierActuel: "P1", reprise: null }, paliers: p, fiches: [], essai: { reprise: null, fiches: [], paliers: cl(p) } }; };
const op = (S, donnees, t, plus) => Object.assign({ partiel: true, donnees: Object.assign({ majLe: t }, donnees), avant: P.avantReglages(S, donnees) }, plus || {});
const appliquer = (base, o) => { const a = P.accorder(cl(base), cl(o)); if (a) O.fusionner(base, a); return base; };
const pret = () => { const b = neuf(); b.paliers.P1.fait = { lecon: true, guide: true, semi: true, seul: true }; return b; };

test("R1 : une file de la v0.8.2 (tous les paliers d'un coup) rejouée après l'examen réussi sur le PC : rien ne recule, champ par champ, et sa leçon P12 est gardée", () => {
  const base = pret(), vieux = cl(base); vieux.paliers.P12.fait.lecon = true;                              // le téléphone, hors ligne, en v0.8.2
  const o82 = { donnees: { majLe: 50, paliers: vieux.paliers, eleve: { palierActuel: "P1" } } };
  base.paliers = PA.apresExamenPalier(base.paliers, "P1", 17, 17, [], 30); base.paliers.P2.fait = { lecon: true, guide: true }; base.eleve.palierActuel = "P2";       // le PC
  const avant = cl(base); appliquer(base, o82);
  egal(JS(base.paliers.P1), JS(avant.paliers.P1)); egal(JS(base.paliers.P2), JS(avant.paliers.P2)); egal(base.eleve.palierActuel, "P2", "« Section suivante »"); egal(base.paliers.P12.fait.lecon, true);
  egal(P.accorder(cl(base), o82), null, "rejouée une 2e fois, elle n'apporte plus rien");
});
test("R1 : la vraie file écrite par la v0.8.2 (relevée sur l'appareil), sur une base qui a avancé", () => {
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, "navigateur/reprises-v0.8.2.json"), "utf8")).appareil.stockage, file = JSON.parse(fx[Object.keys(fx).find(k => /\.file$/.test(k))]);
  const ops = file.ops.filter(o => o.type === "update"); vrai(ops.some(o => o.donnees.paliers && Object.keys(o.donnees.paliers).length > 10), "la file de la v0.8.2 contient tous les paliers");
  const base = pret(); base.paliers = PA.apresExamenPalier(base.paliers, "P1", 17, 17, [], 30); Object.assign(base.paliers.P2, { statut: "valide", meilleurExamen: 95, valideLe: 40, fait: { lecon: true, guide: true, semi: true, seul: true } }); base.paliers.P3.statut = "en_cours"; base.paliers.P3.fait = { lecon: true };
  for (const o of ops) appliquer(base, o);
  egal([base.paliers.P1.statut, base.paliers.P1.meilleurExamen, base.paliers.P1.valideLe, base.paliers.P2.statut, base.paliers.P2.meilleurExamen, base.paliers.P2.valideLe, base.paliers.P2.remediation, base.paliers.P3.statut, base.paliers.P3.fait.lecon, base.eleve.palierActuel, base.paliers.P12.fait.lecon].join(), "valide,100,30,valide,95,40,,en_cours,true,P3,true");
});
test("R2 : les fiches du mémo s'ajoutent, à l'envoi comme à la réception, sans doublon ; la zone d'essai du parent aussi", () => {
  const base = neuf(); base.fiches = ["F1", "F-B2"]; appliquer(base, op(base, { fiches: ["F12"] }, 5)); egal(base.fiches.join(), "F1,F-B2,F12"); appliquer(base, op(base, { fiches: ["F12", "F1"] }, 6)); egal(base.fiches.join(), "F1,F-B2,F12");
  base.essai.fiches = ["E1"]; appliquer(base, op(base, { essai: { fiches: ["E2"] } }, 7)); egal(base.essai.fiches.join(), "E1,E2"); egal(base.fiches.length, 3);
});
test("R6 : le point de reprise le plus récent gagne ; une fin de série n'efface que la sienne, et seulement si rien de plus récent n'a commencé", () => {
  const r = (p, g, maj, i) => ({ palier: p, section: "guide", exos: [{ gen: "x", niveau: 1, graine: g }], i: i || 0, maj }), base = neuf(), jouer = (x, t, plus) => { appliquer(base, op(base, { eleve: { reprise: x } }, t, plus)); return base.eleve.reprise; };
  jouer(r("P1", 7, 100, 6), 100); egal(jouer(r("B2", 3, 60), 60).palier, "P1", "l'exercice laissé hors ligne une heure plus tôt n'écrase pas l'examen en cours"); egal(jouer(r("P1", 7, 120, 7), 120).i, 7);
  egal(jouer(null, 110).palier, "P1", "une fin de série plus ancienne"); egal(jouer(null, 130, { ferme: P.signeReprise(r("B2", 3, 1)) }).palier, "P1", "la fin d'une autre série"); egal(jouer(null, 130, { ferme: P.signeReprise(r("P1", 7, 1)) }), null);
});
test("U1 : une série finie hors ligne ferme aussi la page de leçon d'où elle est partie ; jamais l'exercice d'un autre appareil", () => {
  const lecon = { palier: "P1", section: "remedLecon", exos: [], maj: 100 }, serie = { palier: "P1", section: "remed", exos: [{ gen: "x", niveau: 1, graine: 4 }], maj: 110 }, ferme = [P.signeReprise(serie), P.signeReprise(lecon)];
  let base = neuf(); base.eleve.reprise = cl(lecon); appliquer(base, op(base, { eleve: { reprise: null } }, 130, { ferme })); egal(base.eleve.reprise, null, "la mini-leçon déjà faite restait « à reprendre »");
  base = neuf(); base.eleve.reprise = { palier: "P1", section: "examen", exos: [{ gen: "x", niveau: 1, graine: 9 }], maj: 120 }; appliquer(base, op(base, { eleve: { reprise: null } }, 130, { ferme })); egal(base.eleve.reprise.section, "examen");
});
test("réglages (prénom, date du contrôle, code parent) : une écriture en attente n'efface pas ce qu'un autre appareil a changé entre-temps ; sinon elle passe", () => {
  const S = neuf(), base = cl(S), o = op(S, { parent: { pinHash: "h1" } }, 5), n = op(S, { eleve: { nom: "Sam" } }, 5), d = op(S, { controle: { date: "2027-01-10" } }, 5);
  egal(JS([o.avant, n.avant, d.avant]), JS([{ "parent.pinHash": "h0" }, { "eleve.nom": "Alex" }, { "controle.date": null }]));
  const b1 = cl(base); [o, n, d].forEach(x => appliquer(b1, x)); egal([b1.parent.pinHash, b1.eleve.nom, b1.controle.date].join(), "h1,Sam,2027-01-10");
  const b2 = cl(base); b2.parent.pinHash = "h2"; b2.eleve.nom = "Noa"; b2.controle.date = "2027-02-02"; [o, n, d].forEach(x => appliquer(b2, x)); egal([b2.parent.pinHash, b2.eleve.nom, b2.controle.date].join(), "h2,Noa,2027-02-02");
  const e = op(b1, { controle: { date: null } }, 9); appliquer(b1, e); egal(b1.controle.date, null, "effacer la date reste possible");
  const b3 = cl(base); b3.eleve.nom = ""; appliquer(b3, op(Object.assign(neuf(), { eleve: { nom: "", palierActuel: "P1", reprise: null } }), { eleve: { nom: "Alex" } }, 3)); egal(b3.eleve.nom, "Alex", "prénom saisi à la création");
});
test("remédiation : un examen raté de plus repart à neuf ; la mini-leçon faite sur l'autre appareil n'est pas perdue ; rien ne reste sur un palier validé", () => {
  const rate = (p, c) => PA.apresExamenPalier(p, "P1", 1, 17, [{ juste: false, code: c }], 9), base = pret(), S0 = cl(base); const o1 = op(base, { paliers: P.changements(base.paliers, rate(base.paliers, "PRIO")) }, 5); appliquer(base, o1);
  const S1 = cl(base), fait = (S, s) => { const p = cl(S.paliers); p.P1.remediation.fait[s] = true; return op(S, { paliers: P.changements(S.paliers, p) }, 6); }; appliquer(base, fait(S1, "remedLecon")); appliquer(base, fait(S1, "remed")); egal(JS(base.paliers.P1.remediation), JS({ codes: ["PRIO"], fait: { remedLecon: true, remed: true } }), "chacun un morceau, l'union");
  const o2 = op(base, { paliers: P.changements(base.paliers, rate(base.paliers, "PRIO")) }, 8); appliquer(base, o2); egal(JS(base.paliers.P1.remediation.fait), "{}", "2e échec, même code (Q14)");
  appliquer(base, fait(S1, "remed")); egal(JS(base.paliers.P1.remediation.fait), "{}", "une étape de la remédiation d'avant, arrivée en retard ou rejouée");
  appliquer(base, op(S0, { paliers: P.changements(S0.paliers, PA.apresExamenPalier(S0.paliers, "P1", 17, 17, [], 7)) }, 7)); egal(base.paliers.P1.statut + " " + base.paliers.P1.remediation, "valide null");
});
test("au hasard, 400 histoires de 3 appareils (hors ligne, en retard, file v0.8.2) : rien de fait n'est perdu, rien ne recule, tous finissent pareils", () => {
  const RANG = { verrouille: 0, en_cours: 1, valide: 2, a_consolider: 2 }; let gestes = 0;
  for (let g = 1; g <= 400; g++) {
    const h = O.alea(g), base = pret(), app = [0, 1, 2].map(i => ({ S: cl(base), file: [], vieux: i === 2 && g % 2 === 0 })), but = { fait: new Set(), fiches: new Set(), rang: {}, exam: {} }, toutes = []; let t = 10;
    const recevoir = a => { const n = cl(base); for (const o of a.file) appliquer(n, o); a.S = n; }, envoyer = a => { while (a.file.length) appliquer(base, a.file.shift()); app.forEach(b => { if (b === a || h.suivant() < 0.5) recevoir(b); }); };
    for (let k = 0; k < 25; k++) { const a = h.choix(app), S = a.S, id = h.choix(["P1", "P2", "P12", "B2"]), p = cl(S.paliers); t++; gestes++; let d = null;
      if (h.suivant() < 0.3) { const f = "F" + h.entier(1, 9); but.fiches.add(f); if (!S.fiches.includes(f)) d = { fiches: S.fiches.concat([f]) }; }
      else if (h.suivant() < 0.5) { const s = h.choix(["lecon", "guide", "semi", "seul"]); if (p[id].statut !== "verrouille") { p[id].fait[s] = true; but.fait.add(id + "." + s); } }
      else if (p[id].statut !== "verrouille") { const n = h.entier(0, 10), q = PA.apresExamenPalier(p, id, n, 10, [{ juste: false, code: "CALC" }], t); Object.assign(p, q); but.exam[id] = Math.max(but.exam[id] || 0, n * 10); }
      for (const i of Object.keys(p)) but.rang[i] = Math.max(but.rang[i] || 0, RANG[p[i].statut]);
      if (!d) { const c = a.vieux ? p : P.changements(S.paliers, p); if (Object.keys(c).length) d = { paliers: c, eleve: { palierActuel: P.palierActuel(p) } }; }
      if (d) { const o = a.vieux ? { donnees: Object.assign({ majLe: t }, cl(d)) } : op(S, d, t); O.fusionner(S, cl(d)); a.file.push(cl(o)); toutes.push(cl(o)); } if (h.suivant() < 0.35) envoyer(a); }
    app.forEach(envoyer); app.forEach(recevoir);
    for (const f of but.fait) { const [i, s] = f.split("."); vrai(base.paliers[i].fait[s], "graine " + g + " : " + f + " perdu"); } for (const f of but.fiches) vrai(base.fiches.includes(f), "graine " + g + " : fiche " + f + " perdue"); for (const i of Object.keys(but.rang)) egal(RANG[base.paliers[i].statut], but.rang[i], "graine " + g + " : statut de " + i); for (const i of Object.keys(but.exam)) egal(base.paliers[i].meilleurExamen, but.exam[i], "graine " + g + " : meilleur examen de " + i);
    for (const i of Object.keys(base.paliers)) { const x = base.paliers[i]; vrai(!(x.statut === "valide" && x.remediation), "graine " + g + " : remédiation sur " + i + " validé"); vrai(!(x.statut === "valide" && !x.valideLe && i !== "P0"), "graine " + g + " : " + i + " validé sans date"); }
    const fin = JS(base); for (const o of toutes) if (o.partiel || h.suivant() < 0.5) appliquer(base, o); egal(JS(base), fin, "graine " + g + " : des écritures rejouées (deux onglets, réseau coupé au mauvais moment) changent la base");
    egal(base.eleve.palierActuel, P.palierActuel(base.paliers), "graine " + g); for (const a of app) egal(JS(a.S), JS(base), "graine " + g + " : un appareil diffère de la base");
  }
  vrai(gestes === 10000);
});

/* ---------- la file, deux onglets du même appareil ---------- */
const memoire = () => { let t = null; return { lire: () => t, ecrire: x => { t = x; } }; };
test("deux onglets ouverts sur le même appareil : chacun garde les écritures de l'autre ; une écriture envoyée ou remplacée ne revient pas", async () => {
  const st = memoire(), envoyees = [], envoi = o => { envoyees.push(o.id); return Promise.resolve(); }, non = () => Promise.reject({ code: "unavailable" }); let ligne = non;
  const A = MM.file.creerFile(st, o => ligne(o)), B = MM.file.creerFile(st, o => ligne(o)), ids = () => JSON.parse(st.lire()).ops.map(o => o.id).sort().join();
  A.ajouter({ id: "u1", type: "update", chemin: "x", donnees: {} }); B.ajouter({ id: "u2", type: "update", chemin: "x", donnees: {} }); egal(ids(), "u1,u2", "l'onglet B effaçait u1");
  A.ajouter({ id: "u3", cle: "reprise", type: "update", chemin: "x", donnees: {} }); A.ajouter({ id: "u4", cle: "reprise", type: "update", chemin: "x", donnees: {} }); egal(ids(), "u1,u2,u4", "remplacée");
  ligne = envoi; await A.vider(); egal(A.taille(), 0); egal(ids(), ""); egal(envoyees.sort().join(), "u1,u2,u4"); await B.vider(); egal(ids(), "", "rien ne revient"); B.ajouter({ id: "u5", type: "set", chemin: "y", donnees: {} }); egal(ids(), "u5");
  const C = MM.file.creerFile(st, o => ligne(o)); egal(C.taille(), 1, "page rechargée");
});
