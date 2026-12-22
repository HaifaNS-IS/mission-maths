/* Robot élève — les parcours : la page est rechargée pour de vrai, l'état et la file d'attente vivent dans le stockage de l'appareil (Firebase coupé).
   Un par défaut de l'audit du 22/12 qui ne se voit qu'en enchaînant plusieurs écrans. Le robot de base ferme et rouvre l'exercice, mais dans la même page. */
const fs = require("fs"), path = require("path");
const CLE = "A".repeat(31) + "b";                                              // clé fictive
const vrai = (v, m) => { if (!v) throw new Error(m || "faux"); }, egal = (a, b, m) => { if (a !== b) throw new Error((m ? m + " : " : "") + JSON.stringify(a) + " au lieu de " + JSON.stringify(b)); };

/* Joue la série en cours jusqu'au bout. juste : tout juste ; faux : tout faux. */
const JOUER = mode => {
  let n = 0; while (vue === "exo" && n++ < 400) {
    if (Q.fini) { exoSuivant(); if (vue === "pause" && !(PAUSE && PAUSE.sorte === "fin" && X.i >= X.exos.length - 1)) quitterPause("suite"); continue; }
    const e = Q.etapes[Q.k]; let t;
    if (mode === "juste") t = ROBOT.seulLibre() ? ROBOT.lignesLibres()[Q.libres.length] : ROBOT.bonne(true) || "√8";
    else t = e.type === "choix" ? e.choix.find(c => c !== e.attendu) : e.type === "placer" ? [e.attendu.includes("6") ? 1 : 6, 5] : e.id === "coefs" ? ["7", "7", "77"] : (e.type || Q.exo.type) === "equation" ? "x = 99" : Q.exo.type === "expression" ? "99x" : e.id === "nb" ? (e.attendu === "0" ? "2" : "0") : e.type === "point" ? "(9 ; 8)" : e.type === "droite" ? "y = 8x + 77" : e.trig && e.sorte === "calc" ? "99 × sin 11°" : e.trig ? "99,99" : "97";
    ROBOT.jouer(t);
  } return vue;
};

function parcours(nav, { ouvrirPage }) {
  const L = [];
  /* Un appareil de l'élève, hors ligne. fn reçoit la page ; toute erreur JavaScript fait échouer le parcours. */
  const p = (nom, fn, opt) => L.push([nom, async () => {
    const P = await ouvrirPage(nav, 358, 581, Object.assign({ vraie: true, hash: "#eleve=" + CLE }, opt || {})), page = P.page;
    page.recharger = async () => { await page.waitForTimeout(60); await page.reload({ waitUntil: "load" }); await page.waitForTimeout(250); await page.outiller(); };
    page.tape = async t => { for (const ch of t.replace(/\s/g, "")) await page.locator(`#clavier button[data-k="${ch === "-" ? "−" : ch}"]`).tap(); await page.locator('#clavier button[data-k="ok"]').tap(); await page.waitForTimeout(60); };
    page.serie = (palier, section, mode, exos) => page.evaluate(([palier, section, mode, exos]) => { X = { palier, section, mode, exos, i: 0, resultats: [], lecon: null, fiche: null }; ouvrirExo(null); }, [palier, section, mode, exos]);
    page.tout = () => page.evaluate(() => { const o = clone(S.paliers); o.P0.statut = "valide"; for (const id of ["P1", "P5", "P6", "P12"]) { o[id].statut = "en_cours"; o[id].fait = { lecon: true, guide: true, semi: true, seul: true }; } ecrireApp({ paliers: o }); aller("accueil"); });
    page.texte = () => page.evaluate(() => (($("#focus").classList.contains("hidden") ? $("#app") : $("#focus")).innerText).replace(/\s+/g, " "));
    try { await fn(page); const rej = await page.evaluate(() => window.__rejets); egal(P.erreurs.concat(rej).join(" | "), "", "erreurs de la page"); } finally { await P.ctx.close(); }
  }]);

  /* Q1 */
  for (const [palier, sec, mode, gen, niveau, plus] of [["P12", "seul", "seul", "ptri", 3], ["P5", "seul", "seul", "deg2", 1], ["P13", "seul", "seul", "cote", 1], ["G3", "seul", "seul", "pente", 1], ["P7", "examen", "controle", "eqmb", 1], ["P1", "guide", "guide", "rel", 2, { jumeau: true }]])
    p(`Q1 : ${palier} ${plus ? "jumeau" : sec}, une faute, page fermée puis rouverte, « Reprendre », l'exercice se finit et montre son explication`, async page => {
      await page.tout(); await page.serie(palier, sec, mode, [Object.assign({ gen, niveau, graine: 3 }, plus || {}), { gen, niveau, graine: 4 }]);
      await page.evaluate(() => { const e = Q.etapes[Q.k]; ROBOT.jouer(e.id === "coefs" ? ["7", "7", "77"] : e.type === "droite" ? "y = 8x + 77" : e.type === "choix" ? e.choix.find(c => c !== e.attendu) : e.trig && e.sorte === "calc" ? "99 × sin 11°" : e.p5 ? "97" : "5 + 5"); });
      await page.recharger(); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80);
      await page.evaluate(() => { let g = 0; while (!Q.fini && g++ < 20) ROBOT.jouer(ROBOT.bonne(true) || "√8"); });
      vrai(await page.evaluate(() => Q.fini), "l'exercice ne se finit pas"); egal(await page.locator("#suite").count(), 1, "bouton « Exercice suivant »");
      if (sec !== "examen") vrai(await page.locator("#lignes .fb.faux h3").count(), "l'explication de la faute a disparu");
    });

  /* Q10 */
  p("Q10 : quitter « lire » au milieu, lancer une autre série, recharger, « Reprendre » : c'est bien le point affiché qui est attendu", async page => {
    await page.serie("P6", "guide", "guide", [{ gen: "lire", niveau: 2, graine: 5 }]); await page.evaluate(() => { ROBOT.jouer(ROBOT.bonne()); ROBOT.jouer(ROBOT.bonne()); retour(); });
    await page.serie("P6", "semi", "semi", [{ gen: "lire", niveau: 2, graine: 9 }]); await page.recharger(); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80);
    egal(await page.evaluate(() => Q.etapes[0].attendu), await page.evaluate(() => Q.exo.reponseTexte));
  });

  /* Q14 */
  p("Q14 : examen raté, remédiation faite, examen raté encore : la mini-leçon est à refaire, l'examen se referme", async page => {
    await page.tout(); const etat = () => page.evaluate(() => [Object.keys((S.paliers.P1.remediation || {}).fait || {}).length, PA.sectionSuivante("P1", S.paliers.P1), PA.examenOuvert(S.paliers.P1, "P1")].join());
    await page.evaluate(() => lancer("P1", "examen")); await page.evaluate(JOUER, "faux"); egal(await etat(), "0,remedLecon,false"); await page.recharger();
    await page.evaluate(() => { sectionSuivante(); commencerRemediation(); }); await page.evaluate(JOUER, "juste"); egal(await etat(), "2,examen,true"); await page.recharger();
    await page.evaluate(() => sectionSuivante()); await page.evaluate(JOUER, "faux"); egal(await etat(), "0,remedLecon,false"); await page.recharger(); egal(await etat(), "0,remedLecon,false", "après rechargement");
  });

  /* Q23 */
  p("Q23 : examen interrompu, page rechargée, repris, fini : chaque copie se déplie avec la faute, la ligne attendue et la démarche modèle", async page => {
    await page.tout(); await page.evaluate(() => { lancer("P12", "examen"); X.exos = X.exos.slice(0, 3); let g = 0; while (X.i < 1 && g++ < 60) { if (Q.fini) { exoSuivant(); continue; } const e = Q.etapes[Q.k]; ROBOT.jouer(e.type === "choix" ? e.choix.find(c => c !== e.attendu) : "97"); } });
    await page.recharger(); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); await page.evaluate(JOUER, "juste");
    if (await page.evaluate(() => vue === "pause")) await page.locator("#app .btn").first().tap();
    egal(await page.locator("#app details.copie").count(), 3, "copies"); egal(await page.locator("#app details.copie[open]").count(), 0, "repliées par défaut");
    await page.locator("#app details.copie > summary").first().tap(); await page.waitForTimeout(80); const t = await page.locator("#app details.copie").first().innerText();
    vrai(/✗/.test(t) && /ligne attendue/i.test(t) && /démarche modèle/i.test(t), t.slice(0, 200));
  });

  /* Q24 */
  p("Q24 : fin de la leçon P12, palier en cours P1 : le bouton nomme P12 et ouvre P12", async page => {
    await page.evaluate(() => { const o = clone(S.paliers); o.P0.statut = "valide"; o.P1.statut = "en_cours"; ecrireApp({ paliers: o }); }); await page.evaluate(() => lancer("P12", "lecon")); await page.waitForTimeout(150); await page.evaluate(() => aToi()); await page.evaluate(JOUER, "juste");
    const b = page.locator("#suivante"); vrai(/série guidée · P12/i.test(await b.textContent()), await b.textContent()); await b.tap(); await page.waitForTimeout(80); egal(await page.evaluate(() => vue + " " + X.palier + " " + X.section), "exo P12 guide");
  });

  /* Q25 */
  for (const deja of [false, true]) p("Q25 : P5, erreur DELTA-SQ, « Revoir B2 »" + (deja ? ", la leçon P5 déjà lue dans la séance" : "") + " : les 2 questions, puis retour à SON exercice", async page => {
    await page.tout(); await page.serie("P5", "guide", "guide", [{ gen: "delta", niveau: 1, graine: 1 }, { gen: "deg2", niveau: 1, graine: 2 }]); if (deja) await page.evaluate(() => { SEANCE.leconNouvelle = "P5"; });
    await page.evaluate(() => { ROBOT.jouer(Q.exo.erreurs["DELTA-SQ"][0].split(":")[1]); }); const avant = await page.evaluate(() => [Q.exo.enonce, Q.k, Q.essais].join("|"));
    await page.locator("#fb [data-lien-base='B2']").tap(); await page.waitForTimeout(200); egal(await page.evaluate(() => vue + " " + (LC && LC.palierId)), "lecon B2"); await page.evaluate(() => aToi()); await page.evaluate(JOUER, "juste"); egal(await page.evaluate(() => vue), "bilan");
    await page.recharger(); vrai(!(await page.evaluate(() => $("#bReprendre").disabled)), "« Reprendre » est grisé"); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); egal(await page.evaluate(() => [Q.exo.enonce, Q.k, Q.essais].join("|")), avant); vrai(await page.locator("#fb .fb.faux").count(), "l'explication a disparu (Q27)");
  });

  /* R10 : tous les boutons du bilan de B2, quand il vient de P5 */
  p("R10 : « Revoir B2 », les 2 questions, « Revoir la leçon » (deux fois), Retour : « Reprendre » ramène toujours à l'exercice de P5", async page => {
    await page.tout(); await page.serie("P5", "guide", "guide", [{ gen: "delta", niveau: 1, graine: 1 }, { gen: "deg2", niveau: 1, graine: 2 }]); await page.evaluate(() => { ROBOT.jouer(Q.exo.erreurs["DELTA-SQ"][0].split(":")[1]); }); const avant = await page.evaluate(() => Q.exo.enonce);
    await page.locator("#fb [data-lien-base='B2']").tap(); await page.waitForTimeout(200);
    for (let k = 0; k < 2; k++) { await page.evaluate(() => aToi()); await page.evaluate(JOUER, "juste"); egal(await page.evaluate(() => vue), "bilan"); vrai(/Revenir à mon exercice/.test(await page.texte()), "bouton de retour à l'exercice"); await page.getByRole("button", { name: "Revoir la leçon" }).tap(); await page.waitForTimeout(200); egal(await page.evaluate(() => vue + " " + LC.palierId + " " + S.eleve.reprise.palier), "lecon B2 P5"); }
    await page.recharger(); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); egal(await page.evaluate(() => vue === "exo" && Q.exo.enonce), avant);
  });

  /* Q26 */
  p("Q26 : le dernier exercice d'un examen finit la séance : la pause mène au bilan, avec la note", async page => {
    await page.tout(); await page.evaluate(() => { lancer("P1", "examen"); X.exos = X.exos.slice(0, 2); let g = 0; while (vue === "exo" && g++ < 60) { if (Q.fini) { if (X.i === 1) { SEANCE.dureeActive = 15.2 * 60000; SEANCE.blocsVus = 2; exoSuivant(); break; } exoSuivant(); if (vue === "pause") quitterPause("suite"); continue; } ROBOT.jouer(ROBOT.bonne(true)); } });
    egal(await page.evaluate(() => vue), "pause"); const b = page.locator("#app .btn"); for (const t of await b.allTextContents()) vrai(!/arrête là/.test(t), "un bouton quitte sans montrer la note : " + t); await b.first().tap(); await page.waitForTimeout(80); egal(await page.evaluate(() => vue + " " + document.querySelector("#app h1").textContent), "bilan Palier P1 validé !");
  });

  /* Q27 */
  for (const [nom, gen, niveau, palier, n] of [["après 2 erreurs", "eqs", 3, "P3", 2], ["après 4 erreurs (cases)", "eqs", 3, "P3", 4], ["après 5 erreurs (ligne à recopier)", "mil", 2, "G2", 5], ["au repère", "placer", 1, "P6", 1], ["après un indice", "deg2", 1, "P5", 0]])
    p("Q27 : page fermée " + nom + ", « Reprendre » : même message, même ligne fausse, mêmes cases", async page => {
      await page.serie(palier, "guide", "guide", [{ gen, niveau, graine: 2 }]); const photo = () => page.evaluate(() => JSON.stringify([ROBOT.texteFb().replace(/\s+/g, " ").trim(), Q.k, Q.essais, ($("#champ") || {}).value || "", [...document.querySelectorAll("input.trou")].map(c => c.value)]));
      await page.evaluate(n => { if (!n) return indice(); const f = ROBOT.fausses(Q.etapes[Q.k]); let faites = 0; for (let g = 0; faites < n && g < 60; g++) { const r = Q.trous && !Q.trous.coefs ? ROBOT.jouer([...document.querySelectorAll("input.trou")].map(c => c.dataset.sorte === "signe" ? "+" : "77")) : ROBOT.jouer(f[g % f.length].t); if (r === "faux") faites++; } }, n);
      const a = await photo(); vrai(JSON.parse(a)[0], "aucun message avant de fermer"); await page.recharger(); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); egal(await photo(), a);
    });

  /* Q2 : au doigt, après un message, ce qu'il tape se voit et s'écrit à la bonne place */
  p("Q2 : une erreur, puis il tape au clavier maths : la case est à l'écran à chaque touche", async page => {
    for (const [palier, gen, niveau, t] of [["P3", "eqs", 3, "9x=27"], ["P12", "ptri", 1, null], ["P5", "deg2", 1, null]]) {
      await page.serie(palier, "guide", "guide", [{ gen, niveau, graine: 1 }]); if (t) await page.tape(t); else await page.evaluate(() => { if (Q.etapes[Q.k].type === "choix") ROBOT.jouer(ROBOT.bonne()); const f = ROBOT.fausses(Q.etapes[Q.k]); for (const x of f) if (ROBOT.jouer(x.t) === "faux") break; });
      for (const k of ["1", "del", "2"]) { await page.locator(`#clavier button[data-k="${k}"]`).tap(); const v = await page.evaluate(() => { const c = document.querySelector("#champ") || document.querySelector("input.trou"), b = c.getBoundingClientRect(), z = $("#lignes").getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return b.top >= z.top - 1 && b.bottom <= $("#clavier").getBoundingClientRect().top + 1 && e === c; }); vrai(v, gen + " : la case n'est pas visible après la touche " + k); }
    }
  });

  /* R3 : le double appui, avec de vrais appuis au même endroit (page.touchscreen n'attend pas la fin du délai) */
  const centre = (page, sel, i) => page.evaluate(([s, i]) => { const r = [...document.querySelectorAll(s)][i || 0].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [sel, i]);
  const double = async (page, sel, i, ms) => { await page.waitForTimeout(520); const c = await centre(page, sel, i); await page.touchscreen.tap(...c); await page.waitForTimeout(ms); await page.touchscreen.tap(...c); await page.waitForTimeout(60); };
  for (const [palier, sec, mode, gen, niveau] of [["P13", "guide", "guide", "rapport", 1], ["P13", "examen", "controle", "rapport", 1], ["P13", "guide2", "guide", "cote", 1]])
    p(`R3 : ${palier} ${sec}, ${gen}, double appui sur chaque bouton de choix : une seule réponse à chaque fois, la question suivante attend`, async page => {
      let n = 0; for (const ms of [80, 350]) { await page.serie(palier, sec, mode, [{ gen, niveau, graine: 2 + n % 3 }, { gen, niveau, graine: 9 }]);
        for (let k = 0; k < 10 && !(await page.evaluate(() => Q.fini)); k++) { const i = await page.evaluate(() => { const e = Q.etapes[Q.k]; return e.type === "choix" ? e.choix.indexOf(e.attendu) : -1; }); if (i < 0) { await page.evaluate(() => ROBOT.jouer(ROBOT.bonne(true))); continue; } const j = await page.evaluate(() => Q.journal.length); await double(page, "#active .choix .btn", i, ms); egal(await page.evaluate(() => Q.journal.length), j + 1, "réponses pour un double appui (" + ms + " ms)"); n++; } } vrai(n >= 4, n + " choix joués");
    });
  p("R3 : double appui sur OK (juste, puis faux), « Exercice suivant », « Valider » du repère, le bilan : jamais deux effets ; mais une ligne tapée aussitôt après OK est prise", async page => {
    await page.tout(); await page.serie("P3", "guide", "guide", [{ gen: "eqs", niveau: 3, graine: 1 }, { gen: "eqs", niveau: 3, graine: 2 }]); const touches = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#clavier button")].map(b => { const r = b.getBoundingClientRect(); return [b.dataset.k, [r.left + r.width / 2, r.top + r.height / 2]]; }))), t = async s => { for (const c of s) await page.touchscreen.tap(...touches[c]); }, ok = () => page.touchscreen.tap(...touches.ok);
    await t("9x=27"); await ok(); await page.waitForTimeout(90); await ok(); await page.waitForTimeout(60); egal(await page.evaluate(() => Q.essais), 1, "erreurs comptées pour un double OK"); await page.waitForTimeout(480); await page.evaluate(() => { $("#champ").value = ""; });
    await t("9x=−27"); await ok(); await t("x=−3"); egal(await page.inputValue("#champ"), "x=−3", "tapé tout de suite après OK"); await ok(); await page.waitForTimeout(60); vrai(await page.evaluate(() => Q.fini), "2e ligne perdue");
    await double(page, "#suite", 0, 100); egal(await page.evaluate(() => X.i + " " + Q.journal.length + " «" + ($("#champ") || {}).value + "»"), "1 0 «»", "« Exercice suivant »");
    await page.serie("P7", "guide", "guide", [{ gen: "tracer", niveau: 1, graine: 2 }]); await page.waitForTimeout(500); await page.evaluate(() => { const b = ROBOT.bonne(true), s = document.querySelector("svg[data-repere]"), r = s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent("pointerdown", { clientX: r.left + (16 + (b[0] + 6) * 24) / 320 * r.width, clientY: r.top + (16 + (6 - b[1]) * 24) / 320 * r.height, bubbles: true })); }); await double(page, ".placer .btn", 0, 90); egal(await page.evaluate(() => Q.journal.length + " " + Q.k + " " + (Q.fb ? Q.fb.t : "")), "1 1 bon", "« Valider » du repère");
    await page.serie("P3", "guide", "guide", [{ gen: "eqs", niveau: 3, graine: 1 }]); await page.evaluate(() => { while (!Q.fini) ROBOT.jouer(ROBOT.bonne(true)); }); await double(page, "#suite", 0, 120); egal(await page.evaluate(() => vue), "bilan", "« Voir le bilan »");
  });
  p("R3 : sur PC, la touche Entrée gardée enfoncée ne valide qu'une fois", async page => {
    await page.serie("P3", "guide", "guide", [{ gen: "eqs", niveau: 3, graine: 1 }]); await page.locator("#champ").focus(); await page.keyboard.type("9x=27"); for (let i = 0; i < 6; i++) await page.keyboard.down("Enter"); await page.keyboard.up("Enter"); egal(await page.evaluate(() => Q.essais), 1);
    await page.keyboard.type("1"); await page.evaluate(() => { $("#champ").value = "9x=−27"; }); await page.keyboard.press("Enter"); egal(await page.evaluate(() => Q.k), 1, "Entrée après une correction");
  });

  p("zone d'essai du parent : une leçon, une série et un examen joués sur son appareil ne changent rien à la progression, au mémo ni à la reprise de l'élève", async page => {
    await page.evaluate(() => { FAM.role = "parent"; }); const photo = () => page.evaluate(() => JSON.stringify([S.paliers, S.fiches, S.eleve])); const a = await photo();
    for (const [id, s] of [["P1", "lecon"], ["P1", "guide"], ["P1", "semi"], ["P1", "seul"], ["P1", "examen"]]) { await page.evaluate(([id, s]) => { aller("accueil"); lancer(id, s); }, [id, s]); await page.waitForTimeout(150); if (s === "lecon") await page.evaluate(() => aToi()); await page.evaluate(JOUER, "juste"); if (await page.evaluate(() => vue === "pause")) await page.evaluate(() => quitterPause("bilan")); egal(await page.evaluate(() => vue), "bilan", id + " " + s); }
    egal(await photo(), a, "l'élève a bougé"); egal(await page.evaluate(() => [S.essai.paliers.P1.statut, S.essai.paliers.P1.meilleurExamen, S.essai.fiches.length].join()), "valide,100,1"); const ops = await page.evaluate(() => FILE.enAttente().filter(o => o.type === "update").flatMap(o => Object.keys(o.donnees)).filter(k => k !== "majLe" && k !== "essai").join()); egal(ops, "", "écritures hors de la zone d'essai"); vrai(await page.evaluate(() => FILE.enAttente().filter(o => /tentatives/.test(o.chemin)).every(o => o.donnees.parent === true)), "tentatives non marquées « parent »");
  });

  /* R4 */
  p("R4 : examen refait et raté sur un palier déjà validé : le score du jour, le palier reste validé avec son meilleur score, pas de remédiation", async page => {
    await page.tout(); await page.evaluate(() => { const o = clone(S.paliers); Object.assign(o.P1, { statut: "valide", meilleurExamen: 94, valideLe: 1, examens: 1 }); o.P2.statut = "en_cours"; ecrireApp({ paliers: o }); lancer("P1", "examen"); }); await page.evaluate(JOUER, "faux"); const t = await page.texte();
    vrai(/Examen : 0 %/.test(t) && /reste validé, avec ton meilleur score : 94 %/.test(t) && !/validé !|suivant est ouvert|Mini-leçon, 4/.test(t), t.slice(0, 260)); egal(await page.evaluate(() => [S.paliers.P1.statut, S.paliers.P1.meilleurExamen, S.paliers.P1.remediation, S.paliers.P2.statut].join()), "valide,94,,en_cours");
    await page.evaluate(() => { aller("accueil"); lancer("P1", "examen"); }); await page.evaluate(JOUER, "juste"); vrai(/Palier P1 validé !/.test(await page.texte()), "examen refait et réussi");
  });

  /* R5 */
  const FINIR = () => { X.exos = X.exos.slice(0, 2); let g = 0; while (g++ < 90) { if (Q.fini) { if (X.i === 1) break; exoSuivant(); if (vue === "pause") quitterPause("suite"); continue; } const e = Q.etapes[Q.k]; ROBOT.jouer(X.i === 0 && Q.mode === "controle" ? (e.type === "choix" ? e.choix.find(c => c !== e.attendu) : "9999") : ROBOT.bonne(true)); } };
  for (const quitter of ["Retour", "page rechargée"]) p("R5 : examen fini, quitté avant « Voir le bilan » (" + quitter + ") : « Reprendre » ou une autre section mène d'abord à la note et à la correction, une seule fois", async page => {
    await page.tout(); await page.evaluate(() => lancer("P1", "examen")); await page.evaluate(FINIR); if (quitter === "Retour") await page.locator("#bRetour").tap(); else await page.recharger(); egal(await page.evaluate(() => vue), "accueil");
    await page.evaluate(() => lancer("P12", "guide")); egal(await page.evaluate(() => vue), "bilan", "une autre section, avant la note"); await page.evaluate(() => { }); await page.recharger(); vrai(await page.evaluate(() => $("#bReprendre").disabled), "montré, plus rien à reprendre");
    await page.evaluate(() => { const o = clone(S.paliers); o.P1.remediation = null; o.P1.statut = "en_cours"; ecrireApp({ paliers: { P1: { statut: "en_cours", remediation: null } } }); aller("accueil"); lancer("P1", "examen"); }); await page.evaluate(FINIR); if (quitter === "Retour") await page.locator("#bRetour").tap(); else await page.recharger();
    await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); vrai(/Examen : \d+ %|validé !/.test(await page.locator("#app h1").textContent()), await page.texte()); egal(await page.locator("#app details.copie").count(), 2, "copies"); await page.locator("#app details.copie > summary").first().tap(); await page.waitForTimeout(80); vrai(/démarche modèle/i.test(await page.locator("#app details.copie").first().innerText()), "correction");
  });
  p("R5 : la même chose pour une série guidée et pour les 2 questions d'une leçon, et pendant la pause de fin", async page => {
    await page.tout(); for (const [id, sec, h] of [["P1", "guide", "Série terminée"], ["P12", "lecon", "Leçon terminée"]]) { await page.evaluate(([id, sec]) => { aller("accueil"); lancer(id, sec); }, [id, sec]); await page.waitForTimeout(200); if (sec === "lecon") await page.evaluate(() => aToi()); await page.evaluate(FINIR); await page.recharger(); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); egal(await page.locator("#app h1").textContent(), h); }
    await page.evaluate(() => { aller("accueil"); lancer("B2", "seul"); }); await page.evaluate(FINIR); await page.evaluate(() => { SEANCE.dureeActive = 15.2 * 60000; SEANCE.blocsVus = 2; exoSuivant(); }); egal(await page.evaluate(() => vue), "pause"); await page.recharger(); await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); egal(await page.locator("#app h1").textContent(), "Série terminée");
  });

  /* Données de la v0.8.2 : ce que l'app d'avant a écrit se rouvre, exercice par exercice */
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, "reprises-v0.8.2.json"), "utf8"));
  p("données de la v0.8.2 : " + fx.cas.length + " reprises enregistrées par l'ancienne version se rouvrent au même endroit et se finissent", async page => {
    const faux = await page.evaluate(cas => {
      const out = []; for (const c of cas) { const dire = m => out.push(c.nom + " : " + m); try {
        Q = null; X = null; S.eleve = Object.assign({}, S.eleve, { reprise: JSON.parse(JSON.stringify(c.reprise)) }); aller("accueil"); reprendre(); if (!Q) { dire("ne se rouvre pas"); continue; }
        if (Q.exo.enonce !== c.enonce) dire("autre énoncé"); if (Q.k !== c.k || (Q.etapes[Q.k] || {}).id !== (c.etape || undefined)) dire("autre étape : " + (Q.etapes[Q.k] || {}).id + " au lieu de " + c.etape); if (Q.acceptees.length !== c.acceptees || Q.essais !== c.essais) dire("lignes ou essais perdus"); if (!!Q.trous !== c.trous || !!Q.recopie !== c.recopie) dire("cases ou ligne à recopier perdues");
        let g = 0; while (!Q.fini && g++ < 60) { if (ROBOT.seulLibre()) { const l = ROBOT.lignesLibres(); ROBOT.jouer(l[l.length - 1]); } else ROBOT.jouer(Q.trous && !Q.trous.coefs ? [...document.querySelectorAll("input.trou")].map(z => z.dataset.sorte === "signe" ? "+" : "77") : ROBOT.bonne(Q.mode === "controle") || "√8"); } if (!Q.fini) dire("ne se finit pas (" + ROBOT.texteFb().slice(0, 80) + ")"); else if (Q.tentative && Q.tentative.points > Q.tentative.total) dire("compte impossible");
      } catch (e) { dire("plante, " + e.message); } } return out; }, fx.cas);
    egal(faux.join(" ; "), "");
  });
  p("R12 : examens P1 à P4 commencés en v0.8.2 (tout faux, une ligne juste de trop, une faute), finis ici : la note et la copie disent la même chose, et aucun point n'est repris", async page => {
    for (const x of fx.examens) { await page.evaluate(x => { S.paliers[x.palier].statut = "en_cours"; for (const s of PA.ordre(x.palier)) S.paliers[x.palier].fait[s] = true; S.eleve.reprise = JSON.parse(JSON.stringify(x.reprise)); aller("accueil"); reprendre(); }, x); await page.evaluate(JOUER, "juste"); if (await page.evaluate(() => vue === "pause")) await page.evaluate(() => quitterPause("bilan")); await page.evaluate(() => plier(true)); await page.waitForTimeout(120);
      const mal = await page.evaluate(x => { const out = []; let pts = 0; document.querySelectorAll("details.copie").forEach((d, i) => { const r = X.resultats[i], avant = x.reprise.resultats[i], ko = d.querySelectorAll(".contenu > .ligne.ko").length, nom = x.palier + " exercice " + (i + 1) + " (" + r.points + "/" + r.total + ")"; pts += r.points; if (!ko && r.points !== r.total) out.push(nom + " : tout en ✓, mais pas tous les points"); if (ko && r.points === r.total) out.push(nom + " : une ligne ✗, mais tous les points"); if (avant && r.points < avant.points) out.push(nom + " : un point repris"); if (!d.querySelector(".pill").textContent.startsWith(r.points + " sur " + r.total)) out.push(nom + " : pastille"); }); if (pts !== X.issue.pts) out.push("total " + X.issue.pts + " au lieu de " + pts); if (document.querySelectorAll("details.copie").length !== x.reprise.exos.length) out.push("copies manquantes"); return out; }, x); egal(mal.join(" ; "), ""); }
  });
  p("données de la v0.8.2 : l'appareil entier (progression, file d'attente, séance, reprise) se rouvre ; les statuts et les écritures en attente sont gardés", async page => {
    await page.evaluate(o => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, fx.appareil.stockage); await page.recharger();
    const s = await page.evaluate(() => [S.paliers.P1.statut, S.paliers.P1.meilleurExamen, S.paliers.P2.statut, S.paliers.P2.remediation.codes.join(), !!S.paliers.P12.fait.lecon, FILE.taille() > 0].join()); egal(s, "valide,90,en_cours,SIG-PAR,true,true");
    await page.locator("#bReprendre").tap(); await page.waitForTimeout(80); egal(await page.evaluate(() => Q.exo.enonce + " " + Q.k), fx.appareil.enonce + " " + fx.appareil.k); await page.evaluate(() => { let g = 0; while (!Q.fini && g++ < 20) ROBOT.jouer(ROBOT.bonne(true)); }); vrai(await page.evaluate(() => Q.fini && !!document.querySelector("#suite")), "ne se finit pas");
    for (const id of ["P1", "P2", "P12", "B2", "G3"]) { await page.evaluate(id => { aller("accueil"); plier(true); lancer(id, PA.sectionSuivante(id, S.paliers[id]) || "seul"); }, id); await page.waitForTimeout(120); vrai(await page.evaluate(() => ["exo", "lecon", "accueil"].includes(vue)), id + " ne s'ouvre pas"); }
  });
  return L;
}
module.exports = { parcours };
