/* Test de bout en bout dans Chrome, avec le vrai SDK Firebase et la base émulée (mêmes règles que le vrai projet).
   Lancer : node tests/avec-emulateur.js tests/navigateur/e2e.js
   Trois appareils : le téléphone du parent (crée l'espace famille), le téléphone de l'élève, le PC de l'élève. */
const http = require("http"), fs = require("fs"), path = require("path");
const MOT = require("./_moteur.js");          // Chrome par défaut, MOTEUR=webkit pour le moteur de Safari (D98)
const RACINE_APP = path.join(__dirname, "..", "..");
const SHOTS = "/home/claude/shots";
fs.mkdirSync(SHOTS, { recursive: true });
["outils", "base", "config"].forEach(f => require(path.join(RACINE_APP, "js", f + ".js")));
const MM = globalThis.MM;
const PROJET = MM.config.firebase.projectId, EMU = { auth: "127.0.0.1:9099", firestore: "127.0.0.1:8080" };
const SDK = path.join(RACINE_APP, "node_modules", "firebase");
const PRENOM = "Alex";                      // prénom fictif : aucune donnée personnelle dans le dépôt public

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8" };
const serveur = http.createServer((req, res) => {
  const f = path.join(RACINE_APP, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(RACINE_APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

/* ---------- lecture « administrateur » de la base émulée (passe outre les règles) ---------- */
let CLE = null;
function decoder(v) {
  if ("nullValue" in v) return null; if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue); if ("doubleValue" in v) return v.doubleValue; if ("stringValue" in v) return v.stringValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decoder);
  if ("mapValue" in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = decoder(x); return o; }
  return null;
}
const URL_BASE = `http://${EMU.firestore}/v1/projects/${PROJET}/databases/(default)/documents/`;
async function lireBase(chemin) {
  const r = await fetch(URL_BASE + `familles/${CLE}/` + chemin, { headers: { Authorization: "Bearer owner" } });
  if (r.status === 404) return null;
  return decoder({ mapValue: { fields: (await r.json()).fields || {} } });
}
async function compter(coll) {
  const r = await fetch(URL_BASE + `familles/${CLE}/` + coll + "?pageSize=1000", { headers: { Authorization: "Bearer owner" } });
  const j = await r.json(); return (j.documents || []).length;
}
async function familles() {
  const r = await fetch(URL_BASE + ":listCollectionIds", { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: "{}" });
  if (!(await r.json()).collectionIds) return 0;
  const d = await (await fetch(URL_BASE + "familles?showMissing=true&pageSize=1000", { headers: { Authorization: "Bearer owner" } })).json();
  return (d.documents || []).length;
}

const resultats = [];
let erreursPage = [];
const FILTRE = process.env.SEUL ? new RegExp(process.env.SEUL) : null;                  // SEUL="^R1|^Q9" : seulement ces vérifications, parmi celles à plusieurs appareils
async function verif(nom, fn) {
  if (FILTRE && !FILTRE.test(nom)) return;
  try { await fn(); resultats.push(["✓", nom]); }
  catch (e) { resultats.push(["✗", nom + " → " + (e && e.message ? e.message.split("\n")[0] : e)]); }
  if (process.env.MM_DETAIL) console.log(resultats[resultats.length - 1].join(" "));
}
const vrai = (v, m) => { if (!v) throw new Error(m || "faux"); };
const egal = (a, b, m) => { if (a !== b) throw new Error((m ? m + " : " : "") + JSON.stringify(a) + " au lieu de " + JSON.stringify(b)); };
const pause = ms => new Promise(r => setTimeout(r, ms));
async function attendre(fn, ms, quoi) { const fin = Date.now() + (ms || 8000); let v; while (Date.now() < fin) { v = await fn(); if (v) return v; await pause(150); } throw new Error("délai dépassé : " + (quoi || "condition")); }

const TELEPHONE = { viewport: { width: 380, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
async function appareil(navigateur, nom, opt) {
  const ctx = await navigateur.newContext(Object.assign({ locale: "fr-FR" }, opt || TELEPHONE));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  // le SDK Firebase, servi depuis le paquet npm de même version (fichiers identiques à ceux de gstatic)
  await ctx.route(/www\.gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)$/, (r) => {
    const f = path.join(SDK, r.request().url().split("/").pop());
    if (!fs.existsSync(f)) return r.abort();
    r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(f, "utf8") });
  });
  await ctx.addInitScript(`window.__emulateur = ${JSON.stringify(EMU)};`);
  // le moteur Safari de Playwright ne connaît pas ces permissions : le presse-papiers n'est relu que sous Chrome
  if (MOT.MOTEUR === "chromium") await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://127.0.0.1:" + serveur.address().port });
  const page = await ctx.newPage();
  page.on("pageerror", e => { if (!MOT.bruitReseau(e.message)) erreursPage.push(nom + " : " + e.message); });
  page.on("console", m => { const u = (m.location() && m.location().url) || ""; if (m.type() === "error" && !/fonts\.g|ERR_FAILED|ERR_INTERNET_DISCONNECTED|net::|Firestore|WebChannel|Could not reach/.test(m.text()) && !MOT.bruitConsole(m.text(), u) && !AFFLUENCE.test(u)) erreursPage.push(nom + " console : " + m.text() + (u ? " [" + u + "]" : "")); });
  return { ctx, page };
}
/* Deux appareils qui écrivent à la même seconde : la base refuse la 2e transaction (400 sur « :commit »), le SDK la relit et la rejoue. C'est le fonctionnement voulu ;
   une écriture vraiment refusée finit dans FILE.rejets(), vérifié à la fin. */
const AFFLUENCE = /\/documents:commit(\?|$)/;
const URL_APP = (hash) => "http://127.0.0.1:" + serveur.address().port + "/" + (hash || "");
const pastilleOK = page => page.waitForFunction(() => document.querySelector("#pastille") && /Synchronisé/.test(document.querySelector("#pastille").textContent), null, { timeout: 10000 });
async function ouvrir(page, hash) { await page.goto(URL_APP(hash), { waitUntil: "domcontentloaded" }); await pastilleOK(page); }

/* Tape une ligne avec le clavier maths de l'app (comme au doigt). */
async function taper(page, texte) {
  for (const ch of texte.replace(/\s/g, "")) {
    const k = ch === "-" ? "−" : ch === "." ? "," : ch;
    const b = page.locator(`#clavier button[data-k="${k}"]`);
    if (!(await b.count())) throw new Error("touche absente du clavier maths : " + ch);
    await b.tap();
  }
}
async function vider(page) { const n = (await page.inputValue("#champ")).length; for (let i = 0; i < n + 2; i++) await page.locator('#clavier button[data-k="del"]').tap(); }
async function valider(page) { await page.locator('#clavier button[data-k="ok"]').tap(); await pause(60); }
const ligne = async (page, t) => { await taper(page, t); await valider(page); };
const titreFb = page => page.evaluate(() => { const h = document.querySelector("#fb h3, #fb p"); return h ? h.textContent : ""; });
const attendus = page => page.evaluate(() => Q.etapes.slice(Q.k).map(e => e.attendu.replace(/−/g, "-")));
async function resoudreGuide(page) {
  for (let s = 0; s < 8; s++) {
    if (await page.evaluate(() => Q.fini)) return;
    const t = await page.evaluate(() => (Q.type === "equation" ? MM.expr.ecrireEquation(MM.etapes.prochaine(Q.prev, Q.etapes[Q.k].forme)) : Q.etapes[Q.k].attendu).replace(/−/g, "-"));
    await ligne(page, t);
  }
  throw new Error("exercice guidé non terminé");
}
async function boites(page) {
  return page.evaluate(() => {
    const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { haut: b.top, bas: b.bottom }; };
    return { enonce: r(".enonce"), champ: r("#champ"), clavier: r("#clavier"), hauteur: window.innerHeight };
  });
}
const visible = (b, h) => b && b.haut >= -1 && b.bas <= h + 1;
async function pasDeDefilementHorizontal(page) {
  return page.evaluate(() => [document.documentElement, document.body, document.querySelector("#app"), document.querySelector("#lignes")].filter(Boolean).every(e => e.scrollWidth <= e.clientWidth + 1));
}
/* ---------- lot 2 : ce que l'élève tape, calculé par le moteur de l'app (rien n'est écrit à la main) ---------- */
const BONNE = () => {
  const et = Q.etapes[Q.k], type = et.type || Q.exo.type;
  const t = type === "equation" ? MM.expr.ecrireEquation(MM.etapes.prochaine(Q.prev, et.forme)) : type === "expression" ? MM.expr.ecrireCote(MM.etapes.attenduExpr(Q.prev, et.forme)) : MM.nombres.prochaine(Q.prev, et.forme);
  return t.replace(/−/g, "-").replace(/÷/g, "/");
};
/* Une ligne fausse pour l'étape en cours : une erreur du catalogue si elle existe, sinon la bonne ligne décalée de 1. */
const MAUVAISE = (code) => {
  const et = Q.etapes[Q.k], type = et.type || Q.exo.type, D = MM.diag, T = MM.etapes, E = MM.expr, N = MM.nombres;
  let f = null;
  if (type === "equation") { const st = T.ORDRE.indexOf(et.forme); const c = D.candidats(Q.prev).filter(k => (k.stade === st || (et.forme === "regroupe" && k.stade === 2)) && (!code || k.code === code))[0]; if (c) f = E.ecrireEquation(c.stade === 2 ? T.reduire(c.eq) : c.eq); }
  else if (type === "expression") { const c = D.candidatsExpression(Q.prev).filter(k => k.stade === (et.forme === "developpe" ? 0 : 1) && (!code || k.code === code))[0]; if (c) f = E.ecrireCote(et.forme === "reduit" ? T.redCote(c.termes) : c.termes); }
  else if (et.forme === "nombre") { const c = N.candidats(Q.prev).filter(k => !code || k.code === code)[0]; if (c) f = c.valeur.texte(); }
  if (!f) {
    const b = type === "equation" ? E.ecrireEquation(T.prochaine(Q.prev, et.forme)) : type === "expression" ? E.ecrireCote(T.attenduExpr(Q.prev, et.forme)) : N.prochaine(Q.prev, et.forme);
    f = type === "nombre" && et.forme === "nombre" ? N.valeur(E.arbre(b)).plus(1).texte() : b + " + 1";
  }
  return f.replace(/−/g, "-").replace(/÷/g, "/");
};
const REPONSE_DIAG = (juste) => {
  const ex = Q.exo; let t;
  if (ex.type === "equation") t = "x=" + MM.F(ex.reponse).plus(juste ? 0 : 1).texte();
  else if (ex.type === "second") t = "x=" + MM.F(ex.diag.reponse).plus(juste ? 0 : 1).texte();
  else if (ex.type === "expression") t = ex.reponse + (juste ? "" : "+1");
  else t = MM.F(ex.reponse).plus(juste ? 0 : 1).texte();
  return t.replace(/−/g, "-");
};
/* Écrit une ligne d'un coup dans le champ (clavier physique), puis valide avec la touche OK du clavier maths. */
async function ecrire(page, t) { await page.fill("#champ", t); await valider(page); }
/* P5 : les trois cases a, b, c (valeurs lues dans l'état du moteur). */
const COEFS = () => ["a", "b", "c"].map(k => MM.F(Q.p5[k]).texte().replace(/−/g, "-"));
async function cases(page, vals) { const c = page.locator("input.trou"); for (let i = 0; i < vals.length; i++) await c.nth(i).fill(vals[i]); await valider(page); }
async function etapeJuste(page) {
  if (await page.evaluate(() => !!(Q.trous && Q.trous.coefs))) return cases(page, await page.evaluate(COEFS));
  await ecrire(page, await page.evaluate(BONNE));
}
async function etapeFausse(page, code) { await ecrire(page, await page.evaluate(MAUVAISE, code || null)); }
/* Résout l'exercice en cours, quel que soit le mode, en ne faisant que des lignes justes. */
async function resoudre(page) {
  for (let s = 0; s < 12; s++) {
    // une mini-pause (toutes les 8 questions) ou une fin de bloc peut s'intercaler : on la passe (lot 3 : le diagnostic a 2 questions de plus)
    if (await page.evaluate(() => vue === "pause")) { await page.locator("#app .btn").first().tap(); continue; }
    if (await page.evaluate(() => Q.fini)) return;
    const mode = await page.evaluate(() => Q.mode);
    if (mode === "seul") await ecrire(page, await page.evaluate(() => { const ex = Q.exo; return (ex.type === "equation" ? "x=" + MM.F(ex.reponse).texte() : ex.type === "expression" ? ex.reponse : ex.reponseTexte).replace(/−/g, "-"); }));
    else if (mode === "diag") await ecrire(page, await page.evaluate(REPONSE_DIAG, true));
    else await etapeJuste(page);
  }
  throw new Error("exercice non terminé : " + await page.evaluate(() => JSON.stringify({ mode: Q.mode, k: Q.k, fb: Q.fb })));
}
/* Joue toute une série : chaque exercice résolu juste, jusqu'au bilan (les pauses de bloc éventuelles sont passées). */
async function serie(page) {
  for (let i = 0; i < 30; i++) {
    if (!(await page.evaluate(() => vue === "exo" && !!Q))) {
      if (await page.evaluate(() => vue === "pause")) { await page.locator("#app .btn").first().tap(); continue; }
      return;
    }
    await resoudre(page); await page.tap("#suite"); await pause(40);
  }
}
async function tagsFait(page, palier) { return page.$$eval(`details[data-k='${palier}'] .etape .tag.fait`, t => t.length); }
async function ouvrirPalier(page, id) { if (!(await page.$eval(`details[data-k='${id}']`, d => d.open))) await page.locator(`details[data-k='${id}'] > summary`).tap(); }
async function suite(page) { await page.tap("#suite"); for (let i = 0; i < 3 && await page.evaluate(() => vue === "pause"); i++) await page.locator("#app .btn").first().tap(); }
async function petitsBoutons(page) {
  return page.evaluate(() => [...document.querySelectorAll("button, summary, input")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== "hidden"; })
    .filter(b => b.getBoundingClientRect().height < 43.5).map(b => (b.textContent || b.id || b.tagName).trim().slice(0, 30)));
}
const code = async (page, chiffres) => { for (const k of chiffres) await page.getByRole("button", { name: k, exact: true }).tap(); };

async function plusieursAppareils(nav) {
  /* ================= deux appareils de l'élève (Q9, R1, R2, R6) : une famille vierge à chaque fois ================= */
  let nFamille = 0;
  const deux = (nom, fn) => verif(nom, async () => {
    const garde = CLE; CLE = "Q" + (++nFamille) + "a1B2c3D4".repeat(4).slice(2); const tel = await appareil(nav, "téléphone " + nFamille), ord = await appareil(nav, "PC " + nFamille), pt = tel.page, pk = ord.page;
    try {
      await ouvrir(pt, "#eleve=" + CLE); await ouvrir(pk, "#eleve=" + CLE);
      await pt.evaluate(() => { const o = clone(prog()); o.P0.statut = "valide"; Object.assign(o.P1, { statut: "en_cours", fait: { lecon: true, guide: true, semi: true, seul: true } }); ecrirePaliers(o); });
      await attendre(() => pk.evaluate(() => prog().P1.statut === "en_cours"), 8000, "départ sur le PC"); await attendre(() => pt.evaluate(() => FILE.taille() === 0), 8000, "départ parti");
      const retour = async () => { await tel.ctx.setOffline(false); await attendre(() => pt.evaluate(() => { vidage(); return FILE.taille() === 0; }), 20000, "file du téléphone vidée"); await pause(700); };
      const partout = async (lu, dit) => { for (const [n, p] of [["téléphone", pt], ["PC", pk]]) await attendre(async () => lu(await p.evaluate(() => clone(S))) === dit, 8000, n + " : " + lu(await p.evaluate(() => clone(S))) + " au lieu de " + dit); egal(lu(await lireBase("suivi/app")), dit, "base"); };
      await fn({ tel, ord, pt, pk, retour, partout, vide: p => attendre(() => p.evaluate(() => FILE.taille() === 0), 8000, "écritures parties") });
    } finally { CLE = garde; await tel.ctx.close(); await ord.ctx.close(); }
  });
  const EXAMEN = ([pts, code]) => ecrirePaliers(PA.apresExamenPalier(prog(), "P1", pts, 10, pts < 8 ? [{ juste: false, code }] : [], 9));
  await deux("Q9 : téléphone hors ligne (une leçon finie, puis un examen raté), PC qui valide le même palier : au retour du réseau, rien ne recule, des deux côtés et dans la base", async ({ tel, pt, pk, retour, partout }) => {
    await tel.ctx.setOffline(true); await pt.evaluate(() => marquerFait("P12", "lecon", null)); await pt.evaluate(EXAMEN, [2, "SIG-REL"]); await pk.evaluate(EXAMEN, [9]);
    await attendre(async () => ((await lireBase("suivi/app")).paliers.P1 || {}).statut === "valide", 8000, "P1 validé par le PC"); await retour();
    await partout(o => [o.paliers.P1.statut, o.paliers.P1.meilleurExamen, JSON.stringify(o.paliers.P1.remediation || null), o.paliers.P2.statut, !!o.paliers.P12.fait.lecon].join(" "), "valide 90 null en_cours true");
  });
  await deux("R1 : le téléphone rapporte une file écrite par la v0.8.2 (tous les paliers), le PC a réussi l'examen et avancé : examen, date et palier suivant gardés", async ({ tel, pt, pk, retour, partout, vide }) => {
    await tel.ctx.setOffline(true);
    await pt.evaluate(() => { const o = clone(S.paliers); o.P12.fait.lecon = true; FILE.ajouter({ id: O.uid("u"), cle: null, type: "update", chemin: RACINE, donnees: { majLe: Date.now(), paliers: o, eleve: { palierActuel: P.palierActuel(o) } } }); FILE.ajouter({ id: O.uid("u"), cle: null, type: "update", chemin: RACINE, donnees: { majLe: Date.now(), fiches: ["F-LECO-N12-A"] } }); });      // mot pour mot ce que la v0.8.2 rangeait
    await pk.evaluate(EXAMEN, [10]); await pk.evaluate(() => { marquerFait("P2", "lecon", "F-P2"); marquerFait("P2", "guide", null); }); await vide(pk); await retour();
    await partout(o => [o.paliers.P1.statut, o.paliers.P1.meilleurExamen, o.paliers.P1.valideLe, o.paliers.P2.statut, Object.keys(o.paliers.P2.fait).filter(k => o.paliers.P2.fait[k]).sort().join("+"), !!o.paliers.P12.fait.lecon, o.eleve.palierActuel, o.fiches.slice().sort().join("+")].join(" "), "valide 100 9 en_cours guide+lecon true P2 F-LECO-N12-A+F-P2");
  });
  await deux("R2, R6 : téléphone hors ligne (une leçon, un exercice B2 commencé), PC en plein examen : au retour, toutes les fiches, et « Reprendre » mène à l'examen", async ({ tel, pt, pk, retour, partout, vide }) => {
    await tel.ctx.setOffline(true); await pt.evaluate(() => { marquerFait("P12", "lecon", "F12"); lancer("B2", "guide"); retour(); }); await pause(30);
    await pk.evaluate(() => { marquerFait("P13", "lecon", "F13"); marquerFait("B2", "lecon", "FB2"); lancer("P1", "examen"); retour(); }); await vide(pk); await retour();
    await partout(o => [o.fiches.slice().sort().join("+"), o.eleve.reprise.palier, o.eleve.reprise.section].join(" "), "F12+F13+FB2 P1 examen");
  });
  await deux("R13 : PC, examen P1 raté et mini-leçon lue ; téléphone hors ligne, le même examen réussi : P1 validé, sans remédiation qui traîne", async ({ tel, pt, pk, retour, partout, vide }) => {
    await tel.ctx.setOffline(true); await pt.evaluate(EXAMEN, [10]); await pk.evaluate(EXAMEN, [3, "PRIO"]); await pk.evaluate(() => marquerFait("P1", "remedLecon", "F-PRIO")); await vide(pk); await retour();
    await partout(o => [o.paliers.P1.statut, o.paliers.P1.meilleurExamen, JSON.stringify(o.paliers.P1.remediation || null), o.paliers.P2.statut, o.eleve.palierActuel].join(" "), "valide 100 null en_cours P2");
  });
  await deux("U1 : mini-leçon ouverte en ligne, sa série finie hors ligne : au retour du réseau, plus rien à reprendre", async ({ tel, pt, retour, partout, vide }) => {
    await pt.evaluate(() => { const o = clone(S.paliers); o.P1.remediation = { codes: ["SIG-REL"], fait: {} }; o.P1.examens = 1; ecrirePaliers(o); ouvrirRemediation("P1"); }); await vide(pt); await partout(o => o.eleve.reprise && o.eleve.reprise.section, "remedLecon");
    await tel.ctx.setOffline(true); await pt.evaluate(() => { commencerRemediation(); X.i = X.exos.length - 1; fermerReprise(); aller("accueil"); }); await retour(); await partout(o => o.eleve.reprise || null, null);
  });
  await deux("les deux appareils en ligne écrivent en même temps (leçons, fiches, réglages) : rien ne se perd", async ({ pt, pk, partout, vide }) => {
    await Promise.all([pt.evaluate(() => { marquerFait("P12", "lecon", "A1"); marquerFait("P12", "guide", "A2"); marquerFait("B1", "lecon", "A3"); }), pk.evaluate(() => { marquerFait("P13", "lecon", "B1"); marquerFait("P12", "semi", "B2"); marquerFait("B2", "lecon", "B3"); ecrireApp({ eleve: { nom: "Noa" } }); })]); await vide(pt); await vide(pk);
    await partout(o => [o.fiches.slice().sort().join("+"), ["P12.lecon", "P12.guide", "P12.semi", "P13.lecon", "B1.lecon", "B2.lecon"].every(k => o.paliers[k.split(".")[0]].fait[k.split(".")[1]]), o.eleve.nom].join(" "), "A1+A2+A3+B1+B2+B3 true Noa");
  });
  await verif("deux appareils ouvrent la même famille toute neuve, l'un perd le réseau avant de la voir créée : son retour ne remet pas la progression à zéro", async () => {
    const garde = CLE; CLE = "Z" + "a1B2c3D4".repeat(4).slice(1); const un = await appareil(nav, "1er"), pu = un.page; let der = null;
    try {
      await ouvrir(pu, "#eleve=" + CLE); await pu.evaluate(() => { docExiste = false; });      // il croit encore que le document n'existe pas
      der = await appareil(nav, "2e"); const pd = der.page; await ouvrir(pd, "#eleve=" + CLE); await pd.evaluate(() => marquerFait("P12", "lecon", "F12")); await attendre(async () => ((await lireBase("suivi/app")).paliers.P12.fait || {}).lecon, 8000, "leçon du 2e");
      await pu.evaluate(() => { docExiste = false; S.paliers.P12.fait = {}; S.fiches = []; ecrireApp({ eleve: { nom: "Alex" } }); }); await attendre(async () => (await lireBase("suivi/app")).eleve.nom === "Alex", 8000, "écriture du 1er");
      const d = await lireBase("suivi/app"); egal([!!d.paliers.P12.fait.lecon, d.fiches.join()].join(), "true,F12");
    } finally { CLE = garde; await un.ctx.close(); if (der) await der.ctx.close(); }
  });
}

(async () => {
  await new Promise(r => serveur.listen(0, "127.0.0.1", r));
  const nav = await MOT.lancer(); console.log("Moteur : " + MOT.NOM);
  if (FILTRE) { await plusieursAppareils(nav); await nav.close(); serveur.close(); for (const r of resultats) console.log(r[0] + " " + r[1]); process.exit(resultats.some(r => r[0] === "✗") ? 1 : 0); }

  /* ================= v0.6.1 : écran blanc sur iPhone (26/11) ================= */
  await verif("polices Google sans réponse : la page s'affiche quand même, barre du haut comprise, en moins de 5 s", async () => {
    const ctx = await nav.newContext(Object.assign({ locale: "fr-FR" }, TELEPHONE));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, () => { /* jamais de réponse, comme un réseau qui filtre ou qui pend */ });
    await ctx.route(/www\.gstatic\.com\/firebasejs/, r => r.abort());
    const p = await ctx.newPage();
    try {
      await p.goto(URL_APP(), { waitUntil: "commit" });
      await p.waitForSelector("text=Cet appareil n'est pas encore relié", { timeout: 5000 });
      vrai(await p.evaluate(() => document.querySelector("#barre").getBoundingClientRect().height >= 44), "barre du haut absente");
      egal(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), "rgb(238, 242, 248)", "styles de l'app pas appliqués");
    } finally { await ctx.close(); }
  });

  /* ================= téléphone du parent : création de l'espace famille ================= */
  const parent = await appareil(nav, "parent"); const pp = parent.page;
  await pp.goto(URL_APP(), { waitUntil: "domcontentloaded" });
  await verif("appareil sans lien : écran d'appairage, barre du haut inactive, panneau parent replié", async () => {
    await pp.waitForSelector("text=Cet appareil n'est pas encore relié");
    vrai(await pp.isDisabled("#bRetour")); vrai(await pp.isDisabled("#bReprendre")); vrai(await pp.isDisabled("#bSuivant"));
    egal(await pp.$eval("details[data-k='creer']", d => d.open), false);
    vrai(await pasDeDefilementHorizontal(pp)); egal((await petitsBoutons(pp)).join(" | "), "");
  });
  await verif("création sans prénom : refusée avec un message, rien créé", async () => {
    await pp.locator("details[data-k='creer'] summary").tap();
    await pp.getByRole("button", { name: "Créer l'espace famille" }).tap();
    vrai(/Écris d'abord le prénom/.test(await pp.textContent("#app"))); egal(await pp.evaluate(() => localStorage.getItem("mm.famille")), null);
  });
  await verif("création : mauvais code parent refusé, Retour ramène à l'appairage", async () => {
    await pp.fill("#prenom", PRENOM); await pp.getByRole("button", { name: "Créer l'espace famille" }).tap();
    await code(pp, "1234"); vrai(/Code incorrect/.test(await pp.textContent("#app")));
    egal(await pp.evaluate(() => localStorage.getItem("mm.famille")), null);
    vrai(!(await pp.isDisabled("#bRetour"))); await pp.tap("#bRetour");
    await pp.waitForSelector("text=Cet appareil n'est pas encore relié");
  });
  let lienEleve = null;
  await verif("création avec le code 1986 : clé de 32 caractères, lien parent dans l'adresse, espace parent ouvert sur les liens", async () => {
    await pp.locator("details[data-k='creer'] summary").tap().catch(() => {});
    if (!(await pp.isVisible("#prenom"))) await pp.locator("details[data-k='creer'] summary").tap();
    await pp.fill("#prenom", PRENOM); await pp.getByRole("button", { name: "Créer l'espace famille" }).tap();
    await code(pp, "1986");
    await pp.waitForSelector("text=Liens et synchronisation");
    const f = await pp.evaluate(() => JSON.parse(localStorage.getItem("mm.famille")));
    vrai(MM.base.cleValide(f.cle), "clé invalide : " + f.cle); egal(f.role, "parent"); CLE = f.cle;
    egal(new URL(pp.url()).hash, "#parent=" + CLE);
    egal(await pp.$eval("details[data-k='liens']", d => d.open), true);
    lienEleve = await pp.inputValue("#lienEleve");
    egal(lienEleve, URL_APP("#eleve=" + CLE)); egal(await pp.inputValue("#lienParent"), URL_APP("#parent=" + CLE));
  });
  await verif("espace famille créé dans la base : prénom rangé dans la base, code parent par défaut, pastille Synchronisé", async () => {
    await pastilleOK(pp);
    const app = await attendre(async () => { const d = await lireBase("suivi/app"); return d && d.eleve && d.eleve.nom === PRENOM && d; }, 8000, "document avec le prénom");
    egal(app.schema, 1); egal(app.parent.pinHash, MM.outils.sha256("mission-maths:1986"));
  });
  await verif("« Copier le lien élève » : le lien est dans le presse-papiers, message de confirmation", async () => {
    await pp.getByRole("button", { name: "Copier le lien élève" }).tap();
    await attendre(async () => /Lien copié/.test(await pp.textContent("#toast")), 3000, "message « Lien copié »");
    if (MOT.MOTEUR === "chromium") egal(await pp.evaluate(() => navigator.clipboard.readText()), lienEleve);
  });
  await verif("espace parent à 380 px avec les liens : pas de défilement horizontal, cibles d'au moins 44 px", async () => {
    vrai(await pasDeDefilementHorizontal(pp), "défilement horizontal"); egal((await petitsBoutons(pp)).join(" | "), "");
  });
  await pp.screenshot({ path: SHOTS + "/0-liens-parent.png" });

  /* ================= téléphone de l'élève ================= */
  const eleve = await appareil(nav, "élève"); const pe = eleve.page;
  await ouvrir(pe, "#eleve=" + CLE);
  await verif("lien élève : « Salut " + PRENOM + " » (prénom lu dans la base), pastille Synchronisé, appareil élève", async () => {
    await attendre(async () => (await pe.textContent("h1")) === "Salut " + PRENOM, 5000, "prénom affiché");
    vrai(!/Appareil parent/.test(await pe.textContent("#app")));
    egal(JSON.stringify(await pe.evaluate(() => JSON.parse(localStorage.getItem("mm.famille")))), JSON.stringify({ cle: CLE, role: "eleve" }));
  });
  await verif("accueil : révision du 29/11 (7 fiches), bases (B2, B1), 15 paliers + mémo repliés, seul le palier en cours (P0) ouvert", async () => {
    const etat = await pe.$$eval("#app details.panel", ds => ds.map(d => [d.dataset.k, d.open]));
    egal(etat.length, 27); egal(etat.slice(8, 11).map(([k]) => k).join(), "bases,B2,B1"); egal(etat.slice(0, 8).map(([k]) => k).join(), "rev,G1,G2,G3,G4,G5,G6,G7"); egal(etat.filter(([, o]) => o).map(([k]) => k).join(), "P0");
  });
  await verif("Tout déplier puis Tout replier", async () => {
    await pe.getByRole("button", { name: "Tout déplier" }).tap(); egal(await pe.$$eval("#app details.panel", ds => ds.filter(d => d.open).length), 27);
    await pe.getByRole("button", { name: "Tout replier" }).tap(); egal(await pe.$$eval("#app details.panel", ds => ds.filter(d => d.open).length), 0);
    await pe.getByRole("button", { name: "Tout déplier" }).tap();
  });
  await verif("380 px : pas de défilement horizontal, cibles d'au moins 44 px", async () => {
    vrai(await pasDeDefilementHorizontal(pe), "défilement horizontal");
    egal((await petitsBoutons(pe)).join(" | "), "");
  });
  await pe.screenshot({ path: SHOTS + "/1-accueil.png" });
  await pe.getByRole("button", { name: "Tout replier" }).tap();
  await verif("barre du haut : Retour inactif à l'accueil, Reprendre inactif sans reprise", async () => {
    vrai(await pe.isDisabled("#bRetour")); vrai(await pe.isDisabled("#bReprendre")); vrai(!(await pe.isDisabled("#bSuivant")));
  });

  /* ================= P0 : test diagnostic ================= */
  await pe.tap("#bSuivant");
  await verif("Section suivante ouvre le diagnostic : 14 questions sans aide (2 sur P5), une seule réponse demandée", async () => {
    egal(await pe.evaluate(() => [X.section, X.exos.length, Q.mode].join()), "diagnostic,14,diag");
    vrai(!(await pe.isVisible("text=Un indice"))); vrai(/Ta réponse/.test(await pe.textContent("label.etq")));
    vrai(await pe.isVisible("#clavier")); egal(await pe.getAttribute("#champ", "inputmode"), "none");
  });
  await verif("diagnostic : réponses au clavier maths, aucune correction montrée, mini-pause proposée après 8 questions", async () => {
    let miniPause = false;
    for (let i = 0; i < 14; i++) {
      const juste = i !== 6;                                                 // une faute en P2 (réduire)
      if (i >= 12) vrai(/plus (grande|petite) solution/.test(await pe.textContent(".enonce")), "question P5 : " + await pe.textContent(".enonce"));
      const t = await pe.evaluate(REPONSE_DIAG, juste);
      if (i === 0) { await taper(pe, t); await valider(pe); } else await ecrire(pe, t);
      vrai(/Réponse enregistrée/.test(await pe.textContent("#lignes")), "question " + (i + 1) + " : pas enregistrée");
      vrai(!(await pe.isVisible(".fb.faux")) && !(await pe.isVisible("text=Démarche modèle")), "correction montrée pendant le diagnostic");
      await pe.tap("#suite");
      if (await pe.evaluate(() => vue === "pause")) { egal(await pe.textContent("h1"), "Mini-pause"); egal(i, 7); miniPause = true; await pe.getByRole("button", { name: "Je reprends" }).tap(); }
    }
    vrai(miniPause, "pas de mini-pause après 8 questions");
    egal(await pe.textContent("h1"), "Test diagnostic terminé");
    const t = await pe.textContent("#app");
    vrai(/Tu commences au palier P2/.test(t), t); vrai(/P1 : 5\/5/.test(t) && /P2 : 2\/3/.test(t), t);
  });
  await verif("diagnostic dans la base : P0 et P1 validés (P1 par le diagnostic), il commence à P2, P3 reste fermé", async () => {
    const app = await attendre(async () => { const d = await lireBase("suivi/app"); return d && d.paliers.P1.statut === "valide" && d; }, 8000, "P1 validé");
    egal(["P0", "P1", "P2", "P3"].map(k => app.paliers[k].statut).join(), "valide,valide,en_cours,verrouille"); vrai(app.paliers.P1.parDiagnostic); egal(app.eleve.palierActuel, "P2");
  });

  /* ================= P2 : leçon, échelle d'aide complète, jumeau ================= */
  await verif("une seule nouvelle notion par séance : si une autre leçon a été ouverte, Section suivante refuse", async () => {
    await pe.evaluate(() => { SEANCE.leconNouvelle = "P1"; });
    await pe.tap("#bSuivant");
    await attendre(async () => /Une seule nouvelle notion/.test(await pe.textContent("#toast")), 3000, "message");
    vrai(await pe.evaluate(() => vue !== "lecon"), "leçon ouverte quand même");
    await pe.evaluate(() => { SEANCE.leconNouvelle = null; });
  });
  await pe.tap("#bSuivant");
  await verif("leçon P2 : idée, exemple replié, piège SIG-PAR en rouge, pas de défilement horizontal", async () => {
    egal(await pe.textContent("h1"), "Développer, puis réduire");
    egal(await pe.$$eval("details.pas", ds => ds.filter(d => d.open).length), 0); vrai((await pe.$$("details.pas")).length >= 2);
    vrai(await pe.isVisible(".bloc.piege")); vrai(/moins touche aussi le terme/.test(await pe.textContent(".bloc.piege")));
    vrai(await pasDeDefilementHorizontal(pe), "défilement horizontal dans la leçon");
  });
  await pe.screenshot({ path: SHOTS + "/2-lecon.png" });
  await pe.getByRole("button", { name: "Faire les 2 questions" }).tap();
  let fauxSP = null, bonneLigne = null;
  await verif("échelle, erreur 1 : explication ciblée SIG-PAR, ligne attendue jamais montrée", async () => {
    egal(await pe.evaluate(() => Q.exo.gen), "dev1");
    fauxSP = await pe.evaluate(MAUVAISE, "SIG-PAR"); bonneLigne = await pe.evaluate(BONNE);
    await taper(pe, fauxSP); await valider(pe);
    egal(await titreFb(pe), "Signe moins non distribué");
    vrai(!/Autre façon/.test(await pe.textContent("#fb"))); vrai(!(await pe.isVisible("text=La ligne attendue")));
  });
  await verif("échelle, erreur 2 (la même) : formulée autrement, avec un test chiffré", async () => {
    await vider(pe); await ecrire(pe, fauxSP);
    const t = await pe.textContent("#fb"); vrai(/Autre façon de voir/.test(t), t); vrai(/Teste avec x = /.test(t), t);
  });
  await verif("échelle, erreur 3 : sa ligne réaffichée, le terme fautif entouré, sans la réponse", async () => {
    await ecrire(pe, fauxSP);
    vrai((await pe.$$("#fb mark.pointe")).length >= 1, "aucun terme entouré"); egal(await titreFb(pe), "Regarde où ça coince");
    vrai(!(await pe.textContent("#fb")).replace(/\s/g, "").includes(bonneLigne.replace(/-/g, "−").replace(/\s/g, "")), "la bonne ligne est dans l'indice");
  });
  await verif("échelle, erreur 4 : ligne à trous ; à 380 × 600, énoncé, cases et clavier visibles ensemble", async () => {
    await ecrire(pe, fauxSP);
    vrai((await pe.$$("input.trou")).length >= 1, "pas de case"); egal(await pe.evaluate(() => Q.trous.jetons.some(j => "attendu" in j || "saisi" in j)), false, "la réponse est gardée dans la page");
    await pe.setViewportSize({ width: 380, height: 600 }); await pause(150);
    const b = await pe.evaluate(() => { const r = s => { const e = document.querySelector(s); const x = e.getBoundingClientRect(); return { haut: x.top, bas: x.bottom }; }; return { enonce: r(".enonce"), champ: r("#trous"), clavier: r("#clavier"), hauteur: window.innerHeight }; });
    vrai(visible(b.enonce, b.hauteur) && visible(b.champ, b.hauteur) && visible(b.clavier, b.hauteur), JSON.stringify(b));
    await pe.setViewportSize({ width: 380, height: 800 });
  });
  await pe.screenshot({ path: SHOTS + "/3-trous.png" });
  await verif("échelle, erreur 5 (cases mal remplies) : la ligne est montrée, à recopier lui-même, plus d'indice", async () => {
    const valeurs = await pe.evaluate((f) => { const et = Q.etapes[Q.k]; return MM.aide.aTrous("expression", Q.prev, MM.expr.lireExpression(f).termes, et.forme).jetons.filter(j => j.trou != null).map(j => j.saisi.replace(/−/g, "-")); }, fauxSP);
    for (let i = 0; i < valeurs.length; i++) { await pe.tap(`input.trou[data-i="${i}"]`); await taper(pe, valeurs[i]); }
    await valider(pe);
    vrai(await pe.isVisible(".fb.recopie"), "ligne pas montrée"); egal(await titreFb(pe), "Voici la ligne");
    vrai(await pe.isVisible("#champ")); vrai(!(await pe.isVisible("text=Un indice")));
  });
  await verif("il recopie la ligne : acceptée « recopiée » (niveau 4), un exercice jumeau est ajouté à la suite", async () => {
    await vider(pe); await ecrire(pe, bonneLigne);
    vrai(await pe.evaluate(() => Q.fini)); vrai(/jumeau/.test(await pe.textContent("#lignes")));
    egal(await pe.evaluate(() => Q.journal.filter(l => l.juste).map(l => l.niveau).join()), "4");
    egal(await pe.evaluate(() => X.exos.length + ":" + !!X.exos[1].jumeau), "3:true");
  });
  await pe.tap("#suite");
  await verif("exercice jumeau : mêmes structure, autres nombres, sans indice ni correction pendant, démarche modèle à la fin", async () => {
    vrai(/Exercice jumeau/.test(await pe.textContent(".xtete")));
    egal(await pe.evaluate(() => Q.mode + ":" + Q.exo.gen), "controle:dev1");
    vrai(!(await pe.isVisible("text=Un indice")));
    await etapeFausse(pe);
    vrai(await pe.evaluate(() => Q.fini)); vrai(/Jumeau : 0 étape/.test(await pe.textContent("#lignes")));
    vrai(await pe.isVisible("text=Démarche modèle à recopier")); vrai(await pe.isVisible(".ligne.fait.ko"));
  });
  await pe.tap("#suite");
  await verif("« À toi » 2 juste → Leçon terminée, fiche au mémo", async () => {
    await resoudre(pe); await suite(pe); egal(await pe.textContent("h1"), "Leçon terminée");
  });
  await verif("base : ligne recopiée au niveau 4, jumeau enregistré à part, leçon P2 cochée, fiche F-SIG-PAR gagnée", async () => {
    // deux écritures séparées (palier, puis fiche) : on attend que les deux soient arrivées, sans relâcher le délai
    const app = await attendre(async () => { const d = await lireBase("suivi/app"); return d && d.paliers.P2.fait.lecon && (d.fiches || []).length && d; }, 8000, "leçon cochée et fiche arrivée");
    egal(app.fiches.join(), "F-SIG-PAR");
    const ts = await attendre(async () => { const r = await fetch(URL_BASE + `familles/${CLE}/suivi/app/tentatives?pageSize=1000`, { headers: { Authorization: "Bearer owner" } }); const j = await r.json(); const l = (j.documents || []).map(d => decoder({ mapValue: { fields: d.fields } })); return l.length >= 15 && l; }, 8000, "tentatives");
    vrai(ts.some(t => t.aideMax === 4 && t.lignes.some(l => l.niveau === 4) && t.lignes.filter(l => l.marche).map(l => l.marche).join() === "1,1,2,3,4"), "ligne recopiée absente");
    vrai(ts.some(t => t.jumeau && t.mode === "controle" && t.points === 0), "jumeau absent");
  });

  /* ================= P2 : série guidée, fin de bloc, reprise après fermeture ================= */
  await pe.getByRole("button", { name: /Section suivante : série guidée/ }).tap();
  await verif("série guidée : la barre du bloc est visible ; fin de bloc (5 min) → écran de pause entre deux exercices", async () => {
    vrai(await pe.isVisible(".bloc-barre"));
    await resoudre(pe);
    await pe.evaluate(() => { SEANCE.dureeActive = BLOC + 1000; });
    await pe.tap("#suite");
    egal(await pe.textContent("h1"), "Bloc 1 terminé"); await pe.getByRole("button", { name: "Continuer" }).tap();
    egal(await pe.evaluate(() => vue + ":" + X.i), "exo:1");
  });
  await verif("guidé : 2 exercices de plus, jusqu'à « développer puis réduire »", async () => {
    for (let i = 0; i < 2; i++) { await resoudre(pe); await suite(pe); }
    egal(await pe.evaluate(() => Q.exo.gen + ":" + Q.etapes.map(e => e.id).join()), "devred:developpe,reduit");
    await etapeJuste(pe); vrai(/Réduis/.test(await pe.textContent("label.etq")));
  });
  await pause(1500);                                   // le point de reprise part dans la base
  await pe.reload({ waitUntil: "domcontentloaded" }); await pastilleOK(pe);
  await verif("après fermeture : Reprendre ramène au même exercice, à l'étape Réduis, la ligne déjà faite affichée", async () => {
    vrai(!(await pe.isDisabled("#bReprendre"))); await pe.tap("#bReprendre");
    egal(await pe.evaluate(() => Q.exo.gen + ":" + X.i), "devred:3"); vrai(/Réduis/.test(await pe.textContent("label.etq")), "pas à l'étape Réduis");
    egal(await pe.$$eval(".ligne.fait", ls => ls.length), 1);
    await resoudre(pe); await suite(pe); egal(await pe.textContent("h1"), "Série terminée");
  });

  /* ================= semi-guidé, petit écran ================= */
  await pe.getByRole("button", { name: /Section suivante/ }).first().tap();
  for (const [w, h] of [[380, 600], [360, 520]]) {
    await pe.setViewportSize({ width: w, height: h }); await pause(150);
    await verif(`petit écran ${w} × ${h} : énoncé, champ et clavier visibles ensemble`, async () => {
      const b = await boites(pe); vrai(visible(b.enonce, b.hauteur) && visible(b.champ, b.hauteur) && visible(b.clavier, b.hauteur), JSON.stringify(b));
      vrai(await pasDeDefilementHorizontal(pe), "défilement horizontal");
    });
  }
  await pe.setViewportSize({ width: 380, height: 800 });
  await verif("semi-guidé : seule la dernière étape est demandée ; série jouée jusqu'au bilan", async () => {
    egal(await pe.evaluate(() => Q.etapes.length), 1);
    await serie(pe); egal(await pe.textContent("h1"), "Série terminée");
  });

  /* ================= seul, réseau coupé ================= */
  await pause(1500);
  const avantHL = await compter("suivi/app/tentatives");
  await eleve.ctx.setOffline(true);
  await pe.getByRole("button", { name: /Section suivante/ }).first().tap();
  await verif("mode seul : une ligne fausse → signalée ✗ avec son explication et la ligne attendue, à la fin seulement", async () => {
    egal(await pe.evaluate(() => Q.mode), "seul");
    const f = await pe.evaluate(() => { const ex = Q.exo, c = MM.diag.candidatsExpression(Q.depart).find(k => k.code === "SIG-REL"); return MM.expr.ecrireCote(MM.etapes.redCote(c.termes)).replace(/−/g, "-"); });
    await ecrire(pe, f);
    egal(await pe.$$eval(".ligne.fait .coche", cs => cs.map(c => c.textContent).join("")), "✗");
    vrai(/Une seule erreur, à la ligne 1/.test(await pe.textContent("#lignes"))); vrai(await pe.isVisible("text=La ligne attendue"));
  });
  await verif("réseau coupé : rien n'est parti, la pastille le dit, le travail est rangé sur l'appareil", async () => {
    await suite(pe); const pt = await pe.evaluate(() => pastille()); vrai(/en attente/.test(pt), pt);
    vrai(await pe.evaluate(k => JSON.parse(localStorage.getItem("mm." + k.slice(0, 8) + ".file")).ops.length > 0, CLE), "file vide sur l'appareil");
  });
  await eleve.ctx.setOffline(false);
  await pe.evaluate(() => window.dispatchEvent(new Event("online")));
  await verif("retour du réseau : la tentative faite hors ligne arrive dans la base, la file se vide", async () => {
    await attendre(async () => (await compter("suivi/app/tentatives")) === avantHL + 1, 15000, "tentative dans la base");
    await attendre(() => pe.evaluate(() => FILE.taille() === 0), 10000, "file vide");
    await attendre(async () => /Synchronisé/.test(await pe.evaluate(() => pastille())), 10000, "pastille Synchronisé");
  });
  await verif("série seule finie : leçon, guidé, semi et seul cochés dans la base ; l'examen s'ouvre", async () => {
    await serie(pe); egal(await pe.textContent("h1"), "Série terminée");
    const app = await attendre(async () => { const d = await lireBase("suivi/app"); return d && ["lecon", "guide", "semi", "seul"].every(s => d.paliers.P2.fait[s]) && d; }, 8000, "4 étapes cochées");
    vrai(!app.paliers.P2.remediation);
  });

  /* ================= examen de P2 : raté, remédiation, réussi ================= */
  await pe.getByRole("button", { name: /Section suivante : examen/ }).tap();
  await verif("examen : 10 exercices, étapes nommées, aucune correction pendant ; 3 étapes fausses (signe moins)", async () => {
    egal(await pe.evaluate(() => X.exos.length + ":" + Q.mode), "10:controle");
    for (let i = 0; i < 5; i++) {
      const faux = i === 3 || i === 4;
      for (let s = 0; s < 4 && !(await pe.evaluate(() => Q.fini)); s++) { if (faux && s === 0) await etapeFausse(pe, "SIG-PAR"); else await etapeJuste(pe); vrai(!(await pe.isVisible(".fb.faux")), "correction montrée pendant l'examen"); }
      vrai(/Exercice enregistré/.test(await pe.textContent("#lignes"))); await pe.tap("#suite");
      if (await pe.evaluate(() => vue === "pause")) await pe.locator("#app .btn").first().tap();
    }
  });
  await pause(1500);
  await pe.reload({ waitUntil: "domcontentloaded" }); await pastilleOK(pe);
  await verif("examen interrompu puis repris (D44) : Reprendre ramène au 6e exercice, les 5 premiers gardés", async () => {
    await pe.tap("#bReprendre");
    egal(await pe.evaluate(() => X.section + ":" + X.i + ":" + X.resultats.length), "examen:5:5");
    for (let i = 5; i < 10; i++) {
      for (let s = 0; s < 4 && !(await pe.evaluate(() => Q.fini)); s++) { if (i === 6 && s === 0) await etapeFausse(pe, "SIG-PAR"); else await etapeJuste(pe); }
      await pe.tap("#suite");
      if (await pe.evaluate(() => vue === "pause")) await pe.locator("#app .btn").first().tap();
    }
  });
  await verif("examen sous 80 % : palier pas validé, erreur dominante nommée, remédiation annoncée", async () => {
    const h = await pe.textContent("h1"); vrai(/^Examen : \d+ %$/.test(h), h);
    const t = await pe.textContent("#app"); vrai(/il faut 80 %/.test(t) && /signe moins non distribué/.test(t), t);
    const app = await attendre(async () => { const d = await lireBase("suivi/app"); return d && d.paliers.P2.examens === 1 && d; }, 8000, "examen enregistré");
    egal(app.paliers.P2.statut, "en_cours"); vrai(app.paliers.P2.remediation.codes.includes("SIG-PAR")); vrai(app.paliers.P2.meilleurExamen < 80);
  });
  await pe.getByRole("button", { name: "Accueil" }).tap();
  await verif("accueil : mini-leçon et série de remédiation ajoutées, examen refermé", async () => {
    const t = await pe.textContent("details[data-k='P2']");
    vrai(/Mini-leçon ciblée/.test(t) && /Série de remédiation/.test(t) && /Fermé : fais d'abord la remédiation/.test(t), t);
  });
  await pe.tap("#bSuivant");
  await verif("mini-leçon ciblée sur le signe moins, avec son piège ; puis 4 exercices de remédiation", async () => {
    vrai(/^Mini-leçon : signe moins/.test(await pe.textContent("h1")), await pe.textContent("h1")); vrai(await pe.isVisible(".bloc.piege"));
    await pe.getByRole("button", { name: "Commencer la série" }).tap();
    egal(await pe.evaluate(() => X.section + ":" + X.exos.length + ":" + Q.mode), "remed:4:guide");
  });
  await verif("fin de séance (3 blocs) : « Séance terminée », Encore un bloc → la série continue", async () => {
    await resoudre(pe);
    await pe.evaluate(() => { SEANCE.dureeActive = 3 * BLOC + 1000; SEANCE.blocsVus = 2; });
    await pe.tap("#suite");
    egal(await pe.textContent("h1"), "Séance terminée"); vrai(await pe.isVisible("text=J'arrête là"));
    await pe.getByRole("button", { name: "Encore un bloc" }).tap();
    egal(await pe.evaluate(() => vue + ":" + X.i + ":" + SEANCE.objectif), "exo:1:4");
    await serie(pe); egal(await pe.textContent("h1"), "Série terminée");
  });
  await verif("nouvel examen, sans faute : palier P2 validé, P3 ouvert, remédiation effacée", async () => {
    await pe.getByRole("button", { name: /Section suivante : examen/ }).tap();
    await serie(pe);
    egal(await pe.textContent("h1"), "Palier P2 validé !");
    const app = await attendre(async () => { const d = await lireBase("suivi/app"); return d && d.paliers.P2.statut === "valide" && d; }, 8000, "P2 validé");
    egal(app.paliers.P3.statut, "en_cours"); egal(app.paliers.P2.remediation, null); egal(app.paliers.P2.examens, 2); egal(app.paliers.P2.meilleurExamen, 100);
  });
  await pe.screenshot({ path: SHOTS + "/4-examen.png" });

  /* ---------- l'élève ne peut pas ouvrir l'espace parent sans le code ---------- */
  await pe.getByRole("button", { name: "Accueil" }).tap();
  await pe.getByRole("button", { name: "Espace parent" }).tap();
  await verif("élève : un mauvais code n'ouvre pas le rapport", async () => {
    await code(pe, "1234");
    vrai(/Code incorrect/.test(await pe.textContent("#app"))); vrai(!(await pe.isVisible("text=Séances")));
  });
  await pe.tap("#bRetour");

  /* ================= PC de l'élève : même lien, même progression ================= */
  const pc = await appareil(nav, "PC élève", { viewport: { width: 1280, height: 800 } });
  await ouvrir(pc.page, "#eleve=" + CLE);
  await verif("PC de l'élève, même lien : même prénom, P1 et P2 validés, P3 en cours et ouvert", async () => {
    await attendre(async () => (await pc.page.textContent("h1")) === "Salut " + PRENOM, 5000, "prénom");
    await attendre(async () => /Validé/.test(await pc.page.textContent("details[data-k='P2'] summary")) && /Validé/.test(await pc.page.textContent("details[data-k='P1'] summary")), 5000, "P1 et P2 validés");
    egal(await pc.page.$eval("details[data-k='P3']", d => d.open), true);
  });

  /* ================= retour au téléphone du parent : le rapport ================= */
  await pp.tap("#bRetour");
  await verif("appareil parent : accueil marqué « Appareil parent », P0 à P5 ouverts pour l'essai", async () => {
    vrai(/Appareil parent/.test(await pp.textContent("#app")));
    vrai(!/S'ouvre quand le palier/.test(await pp.textContent("details[data-k='P4']")));
    vrai(!/S'ouvre quand le palier/.test(await pp.textContent("details[data-k='P5']")) && !/Bientôt/.test(await pp.textContent("details[data-k='P5'] summary")));
  });
  await pp.getByRole("button", { name: "Espace parent" }).tap();
  await code(pp, "1986");
  await pp.waitForFunction(() => /Séances/.test(document.querySelector("#app").textContent) && !/Lecture du suivi/.test(document.querySelector("#app").textContent), null, { timeout: 8000 });
  await verif("parent, autre appareil : la séance de l'élève apparaît, avec tous ses exercices", async () => {
    await attendre(() => pp.evaluate(() => !!(RAPPORT && RAPPORT.frais && document.querySelector(".synth"))), 8000, "rapport lu depuis la base");
    const t = await pp.textContent(".synth");
    vrai(/aujourd'hui/.test(t), t); vrai(/P3 · Équations simples/.test(t), "palier actuel : " + t);
    const n = await compter("suivi/app/tentatives"); vrai(n >= 45, "trop peu de tentatives : " + n);
    egal(await pp.evaluate(() => RAPPORT.tentatives.length), n);
  });
  await verif("parent : SIG-PAR en tête des erreurs, nom en clair", async () => {
    await pp.getByRole("button", { name: "Tout déplier" }).tap();
    const top = await pp.$$eval("details[data-k='erreurs'] td", tds => tds.map(t => t.textContent).join(" | "));
    vrai(/Signe moins non distribué/.test(top) && /SIG-PAR/.test(top), "erreurs : " + JSON.stringify(top));
  });
  await verif("parent : paliers — P1 validé par le diagnostic, P2 validé en 2 examens", async () => {
    const t = await pp.textContent("details[data-k='paliers']");
    vrai(/Validé \(par le diagnostic\)/.test(t), t); vrai(/2 examens/.test(t) && /100 %/.test(t), t);
  });
  await verif("parent (D39) : détail des lignes avec le niveau d'aide en clair, « recopiée » en orange, jumeau et examen nommés", async () => {
    await pp.locator("details.seance summary").first().tap();
    const d = await pp.textContent("details.seance");
    vrai(/✗ Signe moins non distribué/.test(d), "ligne fausse absente"); vrai(/juste seul/.test(d)); vrai(/Jumeau/.test(d) && /Examen de palier/.test(d), "jumeau ou examen non nommés");
    const o = await pp.$$eval("details.seance li.orange", ls => ls.map(l => [l.textContent, getComputedStyle(l).color]));
    vrai(o.length >= 1 && /recopiée/.test(o[0][0]), "ligne recopiée absente"); vrai(o[0][1] !== "rgb(0, 0, 0)", "pas en orange");
    vrai(!/ligne donnée/.test(d), "ancien libellé « ligne donnée »");
  });
  await pp.screenshot({ path: SHOTS + "/5-parent.png", fullPage: false });
  await verif("parent : date du contrôle réglée → compte à rebours chez l'élève, en direct", async () => {
    const d = new Date(Date.now() + 12 * 86400000); const iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    await pp.fill("#dctl", iso); await pp.getByRole("button", { name: "Enregistrer" }).nth(1).tap();
    await attendre(async () => /dans 12 jours/.test(await pe.textContent("#app")), 8000, "compte à rebours chez l'élève");
  });
  await verif("parent : changement du prénom → affiché chez l'élève", async () => {
    await pp.fill("#nom", PRENOM + "-Test"); await pp.getByRole("button", { name: "Enregistrer" }).first().tap();
    await attendre(async () => (await pe.textContent("h1")) === "Salut " + PRENOM + "-Test", 8000, "nouveau prénom");
    await pp.fill("#nom", PRENOM); await pp.getByRole("button", { name: "Enregistrer" }).first().tap();
    await attendre(async () => (await pe.textContent("h1")) === "Salut " + PRENOM, 8000, "prénom rétabli");
  });
  await verif("parent : quitter l'espace parent le referme (code redemandé)", async () => {
    await pp.tap("#bRetour"); await pp.getByRole("button", { name: "Espace parent" }).tap();
    vrai(await pp.isVisible(".pinpad"));
  });
  await verif("essai sur l'appareil parent : P4 guidé avec l'étape « Vérifie » ; la progression de l'élève ne bouge pas", async () => {
    await pp.tap("#bRetour");
    const avant = await lireBase("suivi/app"), cle = d => JSON.stringify({ r: d.eleve.reprise, p: d.paliers });
    await ouvrirPalier(pp, "P4"); await pp.locator("details[data-k='P4'] .etape", { hasText: "Série guidée" }).tap();
    egal(await pp.evaluate(() => Q.etapes.slice(-2).map(e => e.nom).join()), "Vérifie à gauche,Vérifie à droite");
    for (let s = 0; s < 8 && !(await pp.evaluate(() => /^verifie/.test(Q.etapes[Q.k].id))); s++) await etapeJuste(pp);
    vrai(/Avec x = /.test(await pp.textContent("label.etq")), "consigne : " + await pp.textContent("label.etq"));
    await etapeFausse(pp); vrai(await pp.isVisible(".fb.faux"), "erreur de vérification non signalée : " + await pp.evaluate(() => JSON.stringify(Q.fb)));
    await etapeJuste(pp); await etapeJuste(pp);
    vrai(await pp.evaluate(() => Q.fini), "pas fini : " + await pp.evaluate(() => JSON.stringify({ k: Q.k, fb: Q.fb, et: Q.etapes.map(e => e.id) })));
    vrai(/deux côtés sont égaux|deux côtés valent/.test(await pp.textContent("#lignes")), await pp.textContent("#lignes"));
    const apres = await attendre(async () => { const d = await lireBase("suivi/app"); return d.essai && d.essai.reprise && d.essai.reprise.section === "guide" && d; }, 8000, "reprise d'essai");
    egal(cle(apres), cle(avant));
    await pp.tap("#bRetour").catch(() => {});
  });

  /* ================= lot 3 : P5 (second degré), dans la zone d'essai du parent ================= */
  await verif("P5 : une famille créée avant le lot 3 voit P5 ouvert dans sa zone d'essai ; la progression de l'élève ne change pas", async () => {
    egal(await pp.evaluate(() => completer({ essai: { paliers: { P5: { statut: "verrouille" } } } }).essai.paliers.P5.statut), "en_cours");
    egal(await pp.evaluate(() => completer({ paliers: { P5: { statut: "verrouille" } } }).paliers.P5.statut), "verrouille");
  });
  await verif("P5 guidé, a, b, c : trois cases au clavier maths, formules sous l'énoncé, a = 0 expliqué (A-UN) sans donner la réponse", async () => {
    await pp.tap("#bRetour").catch(() => {});
    await ouvrirPalier(pp, "P5"); await pp.locator("details[data-k='P5'] .etape", { hasText: "Série guidée" }).tap();
    egal(await pp.evaluate(() => Q.exo.gen + ":" + Q.etapes.map(e => e.id).join()), "abc:coefs");
    egal(await pp.locator("input.trou").count(), 3);
    vrai(/Δ = b² − 4ac/.test(await pp.textContent(".enonce")), "formules absentes"); vrai(await pp.isVisible("#clavier"));
    await pp.locator("input.trou").nth(0).tap(); await taper(pp, "0");
    egal(await pp.inputValue("input.trou >> nth=0"), "0");
    const bc = await pp.evaluate(COEFS);
    await pp.locator("input.trou").nth(1).fill(bc[1]); await pp.locator("input.trou").nth(2).fill(bc[2]); await valider(pp);
    egal(await titreFb(pp), "Nombre caché devant x², lu comme 0");
    await pp.screenshot({ path: SHOTS + "/7-p5-abc.png" });
    vrai(!/=\s*1(?!\d)/.test(await pp.textContent("#fb")), "la réponse est donnée : " + await pp.textContent("#fb"));
    vrai(await pasDeDefilementHorizontal(pp)); egal((await petitsBoutons(pp)).join(" | "), "");
    await etapeJuste(pp); vrai(await pp.evaluate(() => Q.fini), "a, b, c pas acceptés");
  });
  await verif("P5 guidé, Δ : −b² sans parenthèses → DELTA-SQ ; puis Δ en 3 lignes au clavier maths (², ×, parenthèses) ; énoncé et champ visibles", async () => {
    await suite(pp);
    egal(await pp.evaluate(() => Q.exo.gen + ":" + Q.etapes.map(e => e.id).join()), "delta:delta");
    const dep = await pp.evaluate(() => MM.second.departEtape(Q.etapes[Q.k], Q.p5).replace(/−/g, "-"));
    vrai(/^\(-\d+\)²/.test(dep), "le niveau 1 du calcul de Δ a un b négatif : " + dep);
    await ecrire(pp, dep.replace(/^\((-\d+)\)²/, "$1²")); egal(await titreFb(pp), "(−b)² ou −b mal calculé");
    await pp.screenshot({ path: SHOTS + "/7-p5-delta-faux.png" });
    await vider(pp); await taper(pp, dep); await valider(pp);
    vrai(/en cours/.test(await pp.textContent("#lignes")), "le remplacement n'est pas gardé comme ligne en cours");
    const b = await boites(pp); vrai(visible(b.enonce, b.hauteur) && visible(b.champ, b.hauteur) && b.champ.bas <= b.clavier.haut + 1, "énoncé ou champ caché : " + JSON.stringify(b));
    await ecrire(pp, await pp.evaluate(() => MM.nombres.prochaine(Q.prev, "produit").replace(/−/g, "-")));
    await etapeJuste(pp);
    vrai(await pp.evaluate(() => Q.fini), "Δ pas accepté");
    egal(await pp.evaluate(() => Q.journal.filter(l => l.juste).length), 3);
  });
  await pp.screenshot({ path: SHOTS + "/7-p5-delta.png" });
  await verif("P5 guidé, équation entière : « Reprendre » au milieu du calcul de Δ ramène à sa ligne, puis √Δ, x₁, x₂", async () => {
    await suite(pp);
    egal(await pp.evaluate(() => Q.etapes.map(e => e.id).join()), "coefs,delta,nb,rac,x1,x2");
    await etapeJuste(pp);
    await ecrire(pp, await pp.evaluate(() => MM.second.departEtape(Q.etapes[Q.k], Q.p5).replace(/−/g, "-")));
    const avant = await pp.evaluate(() => [Q.etapes[Q.k].id, Q.acceptees.length, MM.nombres.ecrire(Q.prev)].join(" | "));
    await pause(300);
    await pp.reload({ waitUntil: "domcontentloaded" }); await pastilleOK(pp);
    vrai(!(await pp.isDisabled("#bReprendre"))); await pp.tap("#bReprendre");
    egal(await pp.evaluate(() => [Q.etapes[Q.k].id, Q.acceptees.length, MM.nombres.ecrire(Q.prev)].join(" | ")), avant);
    vrai(/en cours/.test(await pp.textContent("#lignes")));
    for (let s = 0; s < 10 && !(await pp.evaluate(() => Q.fini)); s++) await etapeJuste(pp);
    vrai(await pp.evaluate(() => Q.fini), "équation pas finie");
    egal(await pp.evaluate(() => Q.acceptees.filter(a => !a.inter).map(a => a.etape).join()), "coefs,delta,nb,rac,x1,x2");
    await suite(pp); egal(await pp.textContent("h1"), "Série terminée");
  });
  await verif("P5, série seul (D56) : étapes sans aide ; Δ faux (−13²) puis juste à partir de sa ligne → 0 solution ; corrigé à la fin, 2 étapes sur 3", async () => {
    await pp.getByRole("button", { name: "Accueil" }).tap();
    await ouvrirPalier(pp, "P5"); await pp.locator("details[data-k='P5'] .etape", { hasText: "Série seul" }).tap();
    await pp.evaluate(() => { X.exos[0] = { gen: "eq2ref", niveau: 1, graine: 0 }; ouvrirExo(null); });      // l'exercice 2 du contrôle, valeurs exactes
    egal(await pp.evaluate(() => [Q.mode, Q.exo.enonce].join()), "controle,x² − 13x + 30 = 0");
    vrai(!(await pp.isVisible("text=Un indice")));
    await etapeJuste(pp);
    for (const l of ["-13²-4×1×30", "-169-120", "-289", "0"]) { await taper(pp, l); await valider(pp); vrai(!(await pp.isVisible(".fb.faux")) || await pp.evaluate(() => Q.fini), "correction montrée avant la fin"); }
    vrai(await pp.evaluate(() => Q.fini), "l'exercice doit s'arrêter : son Δ est négatif");
    const t = await pp.textContent("#lignes");
    vrai(/2 étapes justes sur 3/.test(t), t); vrai(/\(−b\)² ou −b mal calculé/.test(t), "erreur non expliquée"); vrai(/Démarche modèle/.test(t), "corrigé absent");
    egal(await pp.evaluate(() => Q.tentative.points + "/" + Q.tentative.total + " " + Q.tentative.codeErreur), "2/3 DELTA-SQ");
    await pp.screenshot({ path: SHOTS + "/8-p5-seul.png", fullPage: true });
    await pp.tap("#bRetour").catch(() => {});
  });
  /* ================= lot express : révision du 29/11 (G1 à G6), exercices des fiches de la prof ================= */
  const fiche = async (page, sec, n) => { await page.evaluate(([s, k]) => { lancer("G1", s); X.exos[0] = { gen: "georef", niveau: k, graine: 0 }; ouvrirExo(null); }, [sec, n]); };
  await verif("révision 29/11 : panneau G1 à G6 ouvert d'office, la méthode montre la formule et l'exercice de la fiche corrigé", async () => {
    await pp.tap("#bRetour").catch(() => {});
    await ouvrirPalier(pp, "rev"); await ouvrirPalier(pp, "G1");
    egal(await pp.locator("details[data-k='rev'] details.panel").count(), 7);
    await pp.locator("details[data-k='G1'] .etape", { hasText: "La méthode" }).tap();
    const t = await pp.textContent("#app");
    vrai(/√\(\(x₂ − x₁\)² \+ \(y₂ − y₁\)²\)/.test(t) && /E\(−3, −1\)/.test(t) && /√41 ≈ 6,40/.test(t), t.slice(0, 400));
    await pp.screenshot({ path: SHOTS + "/9-g1-methode.png", fullPage: true });
    vrai(await pasDeDefilementHorizontal(pp));
  });
  await verif("G1 avec aide : E(−3, −1), F(2, 3) au clavier maths (parenthèses, ², √) ; « EF = 41 » → racine oubliée, sans donner la valeur", async () => {
    await fiche(pp, "guide", 3);
    egal(await pp.evaluate(() => Q.etapes.map(e => e.id).join()), "EF2,EF");
    vrai(await pp.evaluate(() => { const b = document.querySelector('#clavier button[data-k="x"]'), f = document.querySelector('#clavier button[data-k="×"]'); return b.classList.contains("lettre") && getComputedStyle(b).fontStyle === "italic" && getComputedStyle(f).fontStyle !== "italic"; }), "x et × se ressemblent");
    egal(await pp.textContent(".saisie .pre"), "EF² =");
    await ligne(pp, "(2-(-3))²+(3-(-1))²"); vrai(/en cours/.test(await pp.textContent("#lignes")));
    await ligne(pp, "41");
    await ligne(pp, "41"); egal(await titreFb(pp), "Racine oubliée");
    vrai(!/6,4|√41/.test(await pp.textContent("#fb")), "valeur juste donnée : " + await pp.textContent("#fb"));
    await vider(pp); await ligne(pp, "√41");
    vrai(await pp.evaluate(() => Q.fini), "√41 pas accepté");
    const b = await boites(pp); vrai(visible(b.enonce, b.hauteur), JSON.stringify(b));
  });
  await verif("G1 avec aide : « Reprendre » au milieu de AB² ramène à sa ligne ; le nom recopié (AB =) est accepté", async () => {
    await suite(pp).catch(() => {});
    await fiche(pp, "guide", 1);
    await ligne(pp, "(5-1)²+(5-2)²");
    const avant = await pp.evaluate(() => [Q.etapes[Q.k].id, Q.acceptees.length, MM.nombres.ecrire(Q.prev)].join(" | "));
    await pause(300);
    await pp.reload({ waitUntil: "domcontentloaded" }); await pastilleOK(pp);
    await pp.tap("#bReprendre");
    egal(await pp.evaluate(() => [Q.etapes[Q.k].id, Q.acceptees.length, MM.nombres.ecrire(Q.prev)].join(" | ")), avant);
    await ligne(pp, "25"); await pp.fill("#champ", "AB = 5"); await valider(pp);
    vrai(await pp.evaluate(() => Q.fini), "AB = 5 refusé");
  });
  await verif("G3 avec aide (partie B, ex. 1) : pente puis droite tapée avec la touche y ; 5 erreurs sur la droite → ligne à recopier (D74)", async () => {
    await suite(pp).catch(() => {});
    await fiche(pp, "guide", 4);
    for (const l of ["(5-1)²+(3-1)²", "20", "√20", "(3-1)/(5-1)", "0,5"]) await ligne(pp, l);
    egal(await pp.evaluate(() => Q.etapes[Q.k].id), "eqAB");
    await ligne(pp, "y-1=0,5(x-1)"); vrai(/en cours/.test(await pp.textContent("#lignes")));
    await pp.screenshot({ path: SHOTS + "/9-g3-droite.png" });
    for (let i = 0; i < 4; i++) { await vider(pp); await ligne(pp, "y=0,5x+2"); vrai(await pp.isVisible(".fb.faux"), "erreur " + (i + 1) + " sans explication"); }
    vrai(/Indice/.test(await pp.textContent("#fb")), "marche 3 sans indice");
    await vider(pp); await ligne(pp, "y=0,5x+2");
    egal(await pp.evaluate(() => Q.recopie), "y = 0,5x + 0,5");
    await vider(pp); await ligne(pp, "y=0,5x+0,5");
    vrai(await pp.evaluate(() => Q.fini && Q.jumeau), "droite recopiée sans jumeau");
  });
  await verif("G5 sans aide (triangle isocèle de la prof) : aucune correction en route, AC = 25 marqué à la fin avec le corrigé", async () => {
    await fiche(pp, "seul", 6);
    egal(await pp.evaluate(() => Q.mode + " " + Q.etapes.length), "controle 10");
    for (const l of ["(3-0)²+(4-0)²", "25", "25"]) { await ligne(pp, l); vrai(!(await pp.isVisible(".fb.faux")), "correction montrée en route"); }
    for (const l of ["25", "5", "3", "0", "16", "4", "4/3", "y=4/3x"]) await ligne(pp, l);
    vrai(await pp.evaluate(() => Q.fini), "exercice pas fini");
    const t = await pp.textContent("#lignes");
    vrai(/9 étapes justes sur 10/.test(t), t.slice(0, 300)); vrai(/Racine oubliée/.test(t)); vrai(/Démarche modèle/.test(t) && /isocèle en C/.test(t));
    egal(await pp.evaluate(() => Q.tentative.codeErreur + " " + Q.tentative.palier), "RAC-OUB G1");
    await pp.screenshot({ path: SHOTS + "/9-g5-seul.png", fullPage: true });
    await pp.tap("#bRetour").catch(() => {});
  });
  await verif("G7 trigo : méthode dessinée, 7 exercices avec figure, corrigé caché même après « Tout déplier », puis montré à la demande", async () => {
    await pp.evaluate(() => aller("accueil"));
    await ouvrirPalier(pp, "rev"); await ouvrirPalier(pp, "G7");
    await pp.locator("details[data-k='G7'] .etape", { hasText: "La fiche corrigée" }).tap();
    egal(await pp.textContent("h1"), "Trigonométrie");
    egal(await pp.locator("svg.fig").count(), 8);
    egal(await pp.locator("details.pas").count(), 7);
    await pp.getByRole("button", { name: "Tout déplier" }).tap();
    vrai(!(await pp.isVisible("#corr1")), "corrigé visible sans le demander");
    vrai(!/6,88/.test(await pp.evaluate(() => [...document.querySelectorAll("#app details.pas")].map(d => d.innerText).join(" "))), "réponse visible avant le corrigé");
    await pp.locator("details[data-k='t1'] button", { hasText: "Voir le corrigé" }).tap();
    vrai(await pp.isVisible("#corr1")); vrai(/BC = 12 × sin 35° ≈ 6,88/.test(await pp.textContent("#corr1")), await pp.textContent("#corr1"));
    vrai(/sin 30 : elle doit afficher 0,5/.test(await pp.textContent("#app")), "test de la calculatrice absent");
    vrai(await pasDeDefilementHorizontal(pp)); egal((await petitsBoutons(pp)).join(" | "), "");
    await pp.screenshot({ path: SHOTS + "/9-g7-trigo.png", fullPage: true });
    await pp.tap("#bRetour"); egal(await pp.evaluate(() => vue), "accueil");
  });
  /* ================= lot 4a : repère, P6, P7, leçons de géométrie ================= */
  const exoP = async (page, palier, sec, gen, niveau, graine) => { await page.evaluate(([p, s, g, n, k]) => { lancer(p, s); X.exos[0] = { gen: g, niveau: n, graine: k }; ouvrirExo(null); }, [palier, sec, gen, niveau, graine]); };
  /* Toucher le nœud (x, y) du repère actif, comme au doigt. */
  const toucher = async (page, x, y) => {
    const b = await page.locator("svg[data-repere]").boundingBox();
    const f = v => (16 + (v + 6) * 24) / 320;
    await MOT.libre(page); await page.touchscreen.tap(b.x + f(x) * b.width, b.y + (1 - f(y)) * b.height);
    await pause(60);
  };
  await verif("D85 : chez l'élève, la leçon P8 s'ouvre alors que P8 est fermé ; une 2e leçon nouvelle dans la même séance attend (règle gardée)", async () => {
    await pe.evaluate(() => { SEANCE.leconNouvelle = null; aller("accueil"); });       // une séance qui commence
    await ouvrirPalier(pe, "P8");
    const t = await pe.textContent("details[data-k='P8']");
    vrai(/leçon seule/i.test(t) && !/après le contrôle|29\/11/.test(t) && /G4/.test(t), t);              // Q46 : le contrôle est passé, plus de texte daté
    await pe.locator("details[data-k='P8'] .etape", { hasText: "Leçon" }).tap();
    await attendre(() => pe.evaluate(() => vue === "lecon"), 5000, "leçon P8");
    egal(await pe.textContent("h1"), "Où la droite coupe les axes");
    vrai(/\(0, 9\)/.test(await pe.textContent(".bloc.piege")), "piège AXE-INV : la bonne ligne (0, 9)");
    vrai(await pasDeDefilementHorizontal(pe));
    await pe.tap("#bRetour");
    await ouvrirPalier(pe, "P10");
    await pe.locator("details[data-k='P10'] .etape", { hasText: "Leçon" }).tap(); await pause(300);
    egal(await pe.evaluate(() => vue), "accueil", "une 2e notion nouvelle dans la même séance");
  });
  await verif("leçon P6 : le repère de l'exemple dessiné avec le point, le piège XY-INV calculé, puis « À toi »", async () => {
    await pp.evaluate(() => aller("accueil"));
    await pp.evaluate(() => lancer("P6", "lecon"));
    await attendre(() => pp.evaluate(() => vue === "lecon"), 5000, "leçon P6");
    egal(await pp.locator("svg.repere").count(), 1);
    vrai(/M\(−1, 3\)/.test(await pp.textContent(".bloc.piege")) && /M\(3, −1\)/.test(await pp.textContent(".bloc.piege")), await pp.textContent(".bloc.piege"));
    await pp.screenshot({ path: SHOTS + "/10-lecon-p6.png", fullPage: true });
    vrai(await pasDeDefilementHorizontal(pp)); egal((await petitsBoutons(pp)).join(" | "), "");
  });
  await verif("P6 guidé, lire : le point dessiné dans l'énoncé ; x, puis y, puis M(3, −1) au clavier maths ; énoncé et champ visibles", async () => {
    await exoP(pp, "P6", "guide", "lire", 2, 15);
    egal(await pp.evaluate(() => Q.etapes.map(e => e.id).join()), "x,y,pt");
    egal(await pp.locator(".enonce svg.repere").count(), 1);
    egal(await pp.textContent(".saisie .pre"), "x =");
    await ligne(pp, "-1"); egal(await titreFb(pp), "Coordonnées inversées");
    vrai(!/\b3\b/.test(await pp.textContent("#fb")), "valeur juste donnée");
    await vider(pp); await ligne(pp, "3");
    const b = await boites(pp); vrai(visible(b.enonce, b.hauteur) && visible(b.champ, b.hauteur), JSON.stringify(b));
    const fig = await pp.evaluate(() => { const r = document.querySelector(".enonce svg.repere").getBoundingClientRect(); return { haut: r.top, bas: r.bottom }; });
    vrai(b.champ.bas <= b.clavier.haut + 1 && b.champ.haut >= b.enonce.bas - 1, "champ caché par le clavier ou sous l'énoncé : " + JSON.stringify(b));
    vrai(fig.bas <= b.enonce.bas + 1 && fig.bas - fig.haut >= 120, "figure trop petite ou coupée : " + JSON.stringify(fig));
    await pp.screenshot({ path: SHOTS + "/10-p6-lire-clavier.png" });
    await pp.setViewportSize({ width: 375, height: 667 }); await pp.evaluate(() => renderExo()); await pause(150);       // petit téléphone (iPhone SE)
    const p = await boites(pp);
    vrai(p.champ.bas <= p.clavier.haut + 1 && p.champ.haut >= p.enonce.bas - 1, "375 × 667 : champ caché : " + JSON.stringify(p));
    await pp.screenshot({ path: SHOTS + "/10-p6-lire-petit.png" });
    await pp.setViewportSize({ width: 380, height: 800 }); await pp.evaluate(() => renderExo());
    await ligne(pp, "-1"); await ligne(pp, "(3;-1)");
    vrai(await pp.evaluate(() => Q.fini), "point refusé");
    await pp.screenshot({ path: SHOTS + "/10-p6-lire.png" });
  });
  await verif("P6, placer au toucher (D90) : pas de clavier ; le point suit le doigt, sans ses coordonnées ; inversé → XY-INV ; puis juste", async () => {
    await suite(pp).catch(() => {});
    await exoP(pp, "P6", "guide", "placer", 2, 4);
    egal(await pp.evaluate(() => Q.exo.enonce), "A(−3, −2)");
    egal(await pp.locator("#clavier").count(), 0);
    await toucher(pp, -2, -3);
    egal(await pp.evaluate(() => Q.candidat.x + "," + Q.candidat.y), "-2,-3");
    await pp.screenshot({ path: SHOTS + "/10-p6-placer-encours.png" });
    vrai(!/\(−2|−2, −3/.test(await pp.textContent("svg[data-repere]")), "coordonnées affichées");
    await pp.getByRole("button", { name: "Valider" }).tap(); await pause(60);
    egal(await titreFb(pp), "Coordonnées inversées");
    await toucher(pp, -3, -2); await pp.getByRole("button", { name: "Valider" }).tap(); await pause(60);
    vrai(await pp.evaluate(() => Q.fini), "point bien placé refusé");
    vrai(await pasDeDefilementHorizontal(pp));
    await pp.screenshot({ path: SHOTS + "/10-p6-placer.png", fullPage: true });
  });
  await verif("P7 guidé, y = 6 − 5x : réécrire, puis m = 6 → ORD-INV sans la valeur ; « Reprendre » au milieu ; puis les 3 boutons du sens", async () => {
    await suite(pp).catch(() => {});
    await exoP(pp, "P7", "guide", "affref", 4, 0);
    egal(await pp.evaluate(() => Q.etapes.map(e => e.id).join()), "eq0,m,b,oy,var");
    await ligne(pp, "y=-5x+6");
    await ligne(pp, "6"); egal(await titreFb(pp), "Forme inversée mal lue");
    vrai(!/−5/.test(await pp.textContent("#fb")), "valeur juste donnée : " + await pp.textContent("#fb"));
    await vider(pp); await ligne(pp, "-5");
    const avant = await pp.evaluate(() => [Q.etapes[Q.k].id, Q.acceptees.length].join(" | "));
    await pause(300);
    await pp.reload({ waitUntil: "domcontentloaded" }); await pastilleOK(pp);
    await pp.tap("#bReprendre");
    egal(await pp.evaluate(() => [Q.etapes[Q.k].id, Q.acceptees.length].join(" | ")), avant);
    await ligne(pp, "6"); await ligne(pp, "(0,6)");
    egal(await pp.locator("#clavier").count(), 0);
    egal(await pp.locator(".choix .btn").count(), 3);
    await pp.screenshot({ path: SHOTS + "/10-p7-choix.png" });
    egal((await petitsBoutons(pp)).join(" | "), "");
    await pp.getByRole("button", { name: "croissante", exact: true }).tap(); await pause(60);
    egal(await titreFb(pp), "Le sens de variation");
    vrai(!/décroissante/.test(await pp.textContent("#fb")), "le mot juste est donné");
    await pp.getByRole("button", { name: "décroissante", exact: true }).tap(); await pause(60);
    vrai(await pp.evaluate(() => Q.fini), "exercice pas fini");
    await pp.screenshot({ path: SHOTS + "/10-p7-ligne.png", fullPage: true });
  });
  await verif("P7, tracer depuis m et b : deux points au toucher ; le 2e jugé à partir du 1er ; repère corrigé avec la droite", async () => {
    await suite(pp).catch(() => {});
    await exoP(pp, "P7", "guide", "tracer", 1, 2);
    const [m, b] = await pp.evaluate(() => [Q.exo.droite.m, Q.exo.droite.b]);
    await toucher(pp, 0, b); await pp.getByRole("button", { name: "Valider" }).tap(); await pause(60);
    egal(await pp.evaluate(() => Q.etapes[Q.k].id), "t2");
    egal(await pp.locator("svg[data-repere] .pt.sien").count(), 1, "le 1er point reste dessiné");
    await toucher(pp, 1, b + m); await pp.getByRole("button", { name: "Valider" }).tap(); await pause(60);
    vrai(await pp.evaluate(() => Q.fini), "2e point refusé");
    vrai(await pp.evaluate(() => !!document.querySelector("#lignes svg.repere .droite")), "repère corrigé sans la droite");
  });
  await verif("P7 sans aide (série seul) : la ligne vide (m = −1, b = 7), (7, 0) → XY-INV marqué à la fin, 2 étapes sur 3", async () => {
    await suite(pp).catch(() => {});
    await exoP(pp, "P7", "seul", "affref", 5, 0);
    egal(await pp.evaluate(() => Q.mode), "controle");
    await ligne(pp, "y=-x+7"); await ligne(pp, "(7,0)");
    vrai(!(await pp.isVisible(".fb.faux")), "correction montrée en route");
    await pp.getByRole("button", { name: "décroissante", exact: true }).tap(); await pause(60);
    const t = await pp.textContent("#lignes");
    vrai(/2 étapes justes sur 3/.test(t) && /Coordonnées inversées/.test(t), t.slice(0, 300));
    egal(await pp.evaluate(() => Q.tentative.codeErreur + " " + Q.tentative.palier), "XY-INV P7");
    await pp.tap("#bRetour").catch(() => {});
  });
  await verif("D81-D82-D85 : P1 à P7 ouverts d'office chez l'élève jusqu'au 29/11 inclus, même verrouillé ; P8 reste fermé", async () => {
    const avant = await pe.evaluate(() => jourLocal() <= "2026-11-29");
    for (const k of ["P1", "P2", "P3", "P4", "P5", "P6", "P7"]) egal(await pe.evaluate(id => ouvertDoffice(id), k), avant, k);
    egal(await pe.evaluate(() => ouvertDoffice("P8")), false);
    await pe.evaluate(() => { const o = clone(prog()); o.P5 = PA.completerPalier(Object.assign({}, o.P5, { statut: "verrouille" })); ecrirePaliers(o); aller("accueil"); });
    await ouvrirPalier(pe, "P5");
    const t = await pe.textContent("details[data-k='P5']");
    if (avant) { vrai(/Ouvert pour le contrôle du 29\/11/.test(t) && !/Fermé/i.test(await pe.textContent("details[data-k='P5'] > summary")), t); egal(await pe.locator("details[data-k='P5'] .etape").count() > 0, true);
      await pe.locator("details[data-k='P5'] .etape", { hasText: "Série guidée" }).tap(); egal(await pe.evaluate(() => vue + " " + X.palier), "exo P5"); await pe.tap("#bRetour"); }
    else vrai(/Les séries s'ouvrent quand le palier d'avant est validé/.test(t), t);      // après le 29/11 : la leçon reste ouverte (D85), pas les séries
  });
  /* ================= lot B : base B2, carrés et racines (D102 à D105) ================= */
  /* La dernière ligne du corrigé de l'étape en cours, sans le nom : ce que l'élève taperait (calculé par le moteur). */
  const FIN_ETAPE = () => { const e = Q.etapes[Q.k], l = Q.exo.corrige.filter(x => x.id === e.id).pop().ligne, t = l.startsWith(e.prefixe) ? l.slice(e.prefixe.length) : l;
    return (e.sorte === "racine" ? t.split(/[=≈]/).pop().trim() : t).replace(/−/g, "-"); };
  await verif("D102 : chez l'élève, panneau « Bases » ouvert, B2 et B1 en cours sans rien bloquer ; P3 reste le palier actuel", async () => {
    await pe.evaluate(() => { SEANCE.leconNouvelle = null; aller("accueil"); });
    const avant = await pe.evaluate(() => P.palierActuel(prog()));
    await ouvrirPalier(pe, "bases");
    const t = await pe.textContent("details[data-k='bases']");
    vrai(/Carrés et racines/.test(t) && /Fractions/.test(t) && !/Bientôt/.test(t), t.slice(0, 300));
    await ouvrirPalier(pe, "B2");
    vrai(/En cours/.test(await pe.textContent("details[data-k='B2'] > summary")), "B2 pas en cours");
    vrai(/En cours/.test(await pe.textContent("details[data-k='B1'] > summary")), "B1 pas en cours");
    egal(await pe.locator("details[data-k='B2'] .etape").count(), 5);
    egal(await pe.evaluate(() => P.palierActuel(prog())), avant);
    vrai(await pasDeDefilementHorizontal(pe)); egal((await petitsBoutons(pe)).join(" | "), "");
    await pe.screenshot({ path: SHOTS + "/11-bases-accueil.png", fullPage: true });
  });
  await verif("leçon B2 : l'exemple est un Δ avec b négatif, le piège −b² sans parenthèses, la fiche va au Mémo", async () => {
    await pe.locator("details[data-k='B2'] .etape", { hasText: "Leçon" }).tap();
    await attendre(() => pe.evaluate(() => vue === "lecon"), 5000, "leçon B2");
    egal(await pe.textContent("h1"), "Carrés et racines");
    const piege = await pe.textContent(".bloc.piege");
    vrai(/Δ = −11² − 4 × 1 × 10/.test(piege) && /Δ = 121 − 40/.test(piege), piege);
    vrai(await pasDeDefilementHorizontal(pe));
    await pe.screenshot({ path: SHOTS + "/11-lecon-b2.png", fullPage: true });
  });
  await verif("B2 guidé, Δ : −11² tapé → DELTA-SQ sans la valeur juste ; puis 3 lignes au clavier maths ; énoncé et champ visibles", async () => {
    await exoP(pe, "B2", "guide", "car", 3, 34);
    egal(await pe.evaluate(() => Q.exo.enonce + " | " + Q.etapes.map(e => e.id).join()), "a = 1 ; b = −11 ; c = 10 | c");
    egal(await pe.textContent(".saisie .pre"), "Δ =");
    await ligne(pe, "-11²-4×1×10"); egal(await titreFb(pe), "(−b)² ou −b mal calculé");
    vrai(!/121|81/.test(await pe.textContent("#fb")), "valeur juste donnée : " + await pe.textContent("#fb"));
    egal(await pe.locator("#fb [data-lien-base]").count(), 0, "lien « Revoir B2 » hors P5");
    await vider(pe); await ligne(pe, "(-11)²-4×1×10");
    vrai(/en cours/.test(await pe.textContent("#lignes")), "ligne en cours");
    const b = await boites(pe); vrai(visible(b.enonce, b.hauteur) && visible(b.champ, b.hauteur) && b.champ.bas <= b.clavier.haut + 1, JSON.stringify(b));
    await ligne(pe, "121-40"); await ligne(pe, "81");
    vrai(await pe.evaluate(() => Q.fini), "Δ pas accepté");
    await pe.screenshot({ path: SHOTS + "/11-b2-delta.png" });
  });
  await verif("B2, racine d'un non-carré (D105) : √41 seul → l'arrondi est demandé ; 6,40 accepté", async () => {
    await suite(pe).catch(() => {});
    await exoP(pe, "B2", "semi", "rac", 2, 7);
    const R = await pe.evaluate(() => Q.exo.valeurs.R);
    await ligne(pe, "√" + R);
    vrai(/arrondie au centième/.test(await pe.textContent("#fb")), await pe.textContent("#fb"));
    vrai(!(await pe.evaluate(() => Q.fini)), "√R seul finit l'exercice");
    await ligne(pe, (Math.round(Math.sqrt(Number(R)) * 100) / 100).toFixed(2).replace(".", ","));
    vrai(await pe.evaluate(() => Q.fini), "arrondi refusé");
  });
  await verif("B2, √(a² + b²) d'un coup : a + b → racine coupée en morceaux (RAC-SOM, D103), sans la valeur juste", async () => {
    await suite(pe).catch(() => {});
    await exoP(pe, "B2", "semi", "rac", 4, 3);
    const [a, b2] = await pe.evaluate(() => Q.exo.etapes[0].somme);
    await ligne(pe, a + "+" + b2); egal(await titreFb(pe), "Racine coupée en morceaux");
    const r = Math.sqrt(a * a + b2 * b2);
    vrai(!new RegExp("(^|[^0-9])" + r + "([^0-9]|$)").test(await pe.textContent("#fb")), "valeur juste donnée : " + await pe.textContent("#fb"));
    await vider(pe); await ligne(pe, String(r));
    vrai(await pe.evaluate(() => Q.fini), "racine juste refusée");
  });
  await verif("examen B2 : 10 questions, 1 point chacune ; 10/10 → B2 validé, la chaîne et le palier actuel ne bougent pas", async () => {
    await suite(pe).catch(() => {});
    const avant = await pe.evaluate(() => [P.palierActuel(prog()), JSON.stringify(prog().P3), S.eleve.palierActuel].join(" | "));
    await pe.evaluate(() => { const o = clone(prog()); o.B2 = PA.completerPalier(o.B2, "B2"); Object.assign(o.B2.fait, { lecon: true, guide: true, semi: true, seul: true }); ecrirePaliers(o); aller("accueil"); });
    await pe.evaluate(() => lancer("B2", "examen"));
    egal(await pe.evaluate(() => X.exos.length + " " + Q.mode), "10 controle");
    for (let i = 0; i < 10; i++) {
      for (let k = 0; k < 4 && !(await pe.evaluate(() => Q.fini)); k++) await ligne(pe, await pe.evaluate(FIN_ETAPE));
      vrai(await pe.evaluate(() => Q.fini), "question " + (i + 1) + " pas finie");
      await suite(pe);
    }
    egal(await pe.textContent("h1"), "Palier B2 validé !");
    vrai(/La base B2 est acquise/.test(await pe.textContent("#app")), "bilan");
    const b2 = await attendre(async () => { const d = await lireBase("suivi/app"); return d && d.paliers && d.paliers.B2 && d.paliers.B2.statut === "valide" ? d.paliers.B2 : null; }, 8000, "B2 validé dans la base");
    egal(b2.meilleurExamen, 100);
    egal(await pe.evaluate(() => [P.palierActuel(prog()), JSON.stringify(prog().P3), S.eleve.palierActuel].join(" | ")), avant);
    await pe.screenshot({ path: SHOTS + "/11-b2-examen.png" });
  });
  /* ---------- B1 Fractions (v0.7.1) ---------- */
  await verif("leçon B1 : l'exemple simplifie (−9)/(−12), le piège perd le signe", async () => {
    await pe.evaluate(() => { SEANCE.leconNouvelle = null; aller("accueil"); });
    await ouvrirPalier(pe, "bases"); await ouvrirPalier(pe, "B1");
    await pe.locator("details[data-k='B1'] .etape", { hasText: "Leçon" }).tap();
    await attendre(() => pe.evaluate(() => vue === "lecon"), 5000, "leçon B1");
    egal(await pe.textContent("h1"), "Fractions");
    const piege = await pe.textContent(".bloc.piege");
    vrai(/\(−9\)\/\(−12\) = −3\/4/.test(piege) && /\(−9\)\/\(−12\) = 3\/4/.test(piege), piege);
    vrai(await pasDeDefilementHorizontal(pe));
    await pe.screenshot({ path: SHOTS + "/12-lecon-b1.png", fullPage: true });
  });
  await verif("B1 guidé, simplifier : le décimal est refusé, une étape intermédiaire acceptée, la fraction irréductible finit", async () => {
    await exoP(pe, "B1", "guide", "frac", 1, 3);
    const [h, b] = await pe.evaluate(() => Q.etapes[0].frac.map(Number));
    await ligne(pe, String(h / b).replace(".", ","));
    vrai(/fraction simplifiée/.test(await pe.textContent("#fb")), await pe.textContent("#fb"));
    vrai(!(await pe.evaluate(() => Q.fini)), "le décimal finit l'exercice");
    await ligne(pe, await pe.evaluate(FIN_ETAPE));
    vrai(await pe.evaluate(() => Q.fini), "fraction simplifiée refusée");
    const bx = await boites(pe); vrai(visible(bx.enonce, bx.hauteur), JSON.stringify(bx));
    await pe.screenshot({ path: SHOTS + "/12-b1-simplifier.png" });
  });
  await verif("B1, x fractionnaire : a/c tapé → « Division inversée » (DIV-INV) sans la valeur juste ; puis la bonne fraction", async () => {
    await suite(pe).catch(() => {});
    await exoP(pe, "B1", "semi", "fdec", 3, 2);
    const [a, c] = await pe.evaluate(() => Q.etapes[0].frac.map(Number));
    await ligne(pe, (a < 0 ? "(" + a + ")" : String(a)) + "/" + (c < 0 ? "(" + c + ")" : String(c)));
    egal(await titreFb(pe), "Division inversée");
    const juste = await pe.evaluate(() => MM.geo.ecr(Q.exo.valeurs.c));
    vrai(!(await pe.textContent("#fb")).includes(juste), "valeur juste donnée : " + await pe.textContent("#fb"));
    await vider(pe); await ligne(pe, await pe.evaluate(FIN_ETAPE));
    vrai(await pe.evaluate(() => Q.fini), "bonne réponse refusée");
  });
  await verif("examen B1 : 10/10 → B1 validé ; le palier actuel ne bouge pas", async () => {
    await suite(pe).catch(() => {});
    const avant = await pe.evaluate(() => P.palierActuel(prog()));
    await pe.evaluate(() => { const o = clone(prog()); o.B1 = PA.completerPalier(o.B1, "B1"); Object.assign(o.B1.fait, { lecon: true, guide: true, semi: true, seul: true }); ecrirePaliers(o); aller("accueil"); });
    await pe.evaluate(() => lancer("B1", "examen"));
    egal(await pe.evaluate(() => X.exos.length), 10);
    for (let i = 0; i < 10; i++) {
      for (let k = 0; k < 4 && !(await pe.evaluate(() => Q.fini)); k++) await ligne(pe, await pe.evaluate(FIN_ETAPE));
      vrai(await pe.evaluate(() => Q.fini), "question " + (i + 1) + " pas finie : " + await pe.evaluate(() => Q.exo.enonce));
      await suite(pe);
    }
    egal(await pe.textContent("h1"), "Palier B1 validé !");
    const b1 = await attendre(async () => { const d = await lireBase("suivi/app"); return d && d.paliers && d.paliers.B1 && d.paliers.B1.statut === "valide" ? d.paliers.B1 : null; }, 8000, "B1 validé dans la base");
    egal(b1.meilleurExamen, 100);
    egal(await pe.evaluate(() => P.palierActuel(prog())), avant);
  });
  /* ================= lot 5a : P13 trigonométrie (D112 à D116) ================= */
  /* Tape une ligne de trigonométrie au clavier maths : « sin », « cos », « tan » et « ⁻¹ » sont des touches entières. */
  const taperTrigo = async (page, t) => { for (const m of t.replace(/\s/g, "").match(/sin|cos|tan|⁻¹|./g)) { const k = { sin: "sin ", cos: "cos ", tan: "tan " }[m] || (m === "-" ? "−" : m === "÷" ? "/" : m); const b = page.locator(`#clavier button[data-k="${k}"]`); if (!(await b.count())) throw new Error("touche absente : " + m); await b.tap(); } };
  const ligneTrigo = async (page, t) => { await taperTrigo(page, t); await valider(page); };
  const toucheChoix = async (page, mot) => { await page.locator(".choix button", { hasText: new RegExp("^" + mot + "$") }).tap(); await pause(60); };
  /* La bonne réponse de l'étape en cours, calculée par le moteur ; un bouton ou une ligne tapée. */
  const etapeTrigo = async page => { const [type, t] = await page.evaluate(() => { const e = Q.etapes[Q.k]; return [e.type, e.type === "choix" ? e.attendu : e.attendu.slice(e.prefixe.length).replace(/^.*[=≈] /, "")]; }); type === "choix" ? await toucheChoix(page, t) : await ligneTrigo(page, t); };
  await verif("P13 chez l'élève : ouvert d'office sans changer le palier actuel ; 9 sections, leçon puis série trois fois ; examen fermé", async () => {
    await pe.evaluate(() => { SEANCE.leconNouvelle = null; aller("accueil"); });
    const avant = await pe.evaluate(() => P.palierActuel(prog()));
    await ouvrirPalier(pe, "P13");
    const t = await pe.textContent("details[data-k='P13']");
    vrai(/En cours/.test(await pe.textContent("details[data-k='P13'] > summary")), t.slice(0, 200)); egal(await pe.locator("details[data-k='P13'] .etape").count(), 9);
    vrai(/Fermé : finis les 5 séries/.test(t) && /Calculer un angle/.test(t) && !/Bientôt/.test(t), t); egal(await pe.evaluate(() => P.palierActuel(prog())), avant);
    vrai(await pasDeDefilementHorizontal(pe)); egal((await petitsBoutons(pe)).join(" | "), "");
    await pe.screenshot({ path: SHOTS + "/13-p13-accueil.png", fullPage: true });
  });
  await verif("leçon 13-1 : le triangle est dessiné, le piège échange opposé et adjacent ; la leçon 13-2 attend la séance suivante", async () => {
    await pe.locator("details[data-k='P13'] .etape").nth(0).tap();
    await attendre(() => pe.evaluate(() => vue === "lecon"), 5000, "leçon 13-1");
    egal(await pe.textContent("h1"), "Nommer les côtés, choisir sin, cos ou tan"); egal(await pe.locator("svg.tri").count(), 1);
    vrai(/opposé : /.test(await pe.textContent(".bloc.piege"))); vrai(await pasDeDefilementHorizontal(pe));
    await pe.screenshot({ path: SHOTS + "/13-lecon-1.png", fullPage: true });
    await pe.getByRole("button", { name: "Faire les 2 questions" }).tap();
    for (let i = 0; i < 2; i++) { for (let k = 0; k < 5 && !(await pe.evaluate(() => Q.fini)); k++) await etapeTrigo(pe); await suite(pe); }
    egal(await pe.textContent("h1"), "Leçon terminée"); vrai(await pe.evaluate(() => !!prog().P13.fait.lecon && !prog().P13.fait.lecon2), "leçon 1 pas cochée");
    await pe.evaluate(() => lancer("P13", "lecon2")); await pause(300); egal(await pe.evaluate(() => vue), "bilan", "la 2e notion s'ouvre dans la même séance");
    await pe.evaluate(() => { SEANCE.leconNouvelle = null; lancer("P13", "lecon2"); }); await attendre(() => pe.evaluate(() => vue === "lecon"), 5000, "leçon 13-2");
    egal(await pe.textContent("h1"), "Calculer un côté"); await pe.screenshot({ path: SHOTS + "/13-lecon-2.png", fullPage: true });
  });
  const vus = async (page, nom) => { const b = await page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { haut: q.top, bas: q.bottom }; }; return { tri: r(".enonce svg.tri"), enonce: r(".enonce"), etq: r("#active .etq"), champ: r("#champ"), clavier: r("#clavier"), hauteur: innerHeight }; });
    vrai(b.tri && b.tri.bas - b.tri.haut >= 80 && visible(b.enonce, b.hauteur) && b.etq.haut >= b.enonce.bas - 1 && b.champ.haut >= b.enonce.bas - 1 && b.champ.bas <= b.clavier.haut + 1 && b.clavier.bas <= b.hauteur + 1, nom + " " + JSON.stringify(b)); };
  await verif("P13 guidé, un côté : boutons, puis « 15 × sin 35 » au clavier ; triangle, énoncé, nom de l'étape et champ visibles ensemble (380 × 800, 375 × 667, 358 × 581)", async () => {
    await exoP(pe, "P13", "guide2", "cote", 1, 3);
    for (let k = 0; k < 3; k++) await etapeTrigo(pe);
    egal(await pe.evaluate(() => Q.etapes[Q.k].id), "calc"); vrai(/sin 30|cos|tan|sin/.test(await pe.textContent("#clavier")) && !(await pe.locator('#clavier button[data-k="x"]').count()), "rangée sin, cos, tan absente");
    await vus(pe, "grand"); await pe.screenshot({ path: SHOTS + "/13-cote-clavier.png" });
    await pe.setViewportSize({ width: 375, height: 667 }); await pause(150); await vus(pe, "petit"); await pe.screenshot({ path: SHOTS + "/13-cote-petit.png" });
    await pe.setViewportSize({ width: 358, height: 581 }); await pause(150); await vus(pe, "téléphone de l'élève"); await pe.screenshot({ path: SHOTS + "/13-cote-eleve.png" });
    await pe.setViewportSize(TELEPHONE.viewport); await pause(100);
    const f = await pe.evaluate(() => Q.exo.fausses.find(x => x.etape === "calc" && x.code === "TRIG-OP").saisie);
    await ligneTrigo(pe, f); egal(await titreFb(pe), "Multiplier au lieu de diviser, ou l'inverse");
    const bonne = await pe.evaluate(() => MM.trigono.cent(Q.exo.x1)); vrai(!(await pe.textContent("#fb")).includes(bonne), "valeur juste donnée");
    await vider(pe); await taperTrigo(pe, "sin"); await pe.locator('#clavier button[data-k="del"]').tap(); egal(await pe.inputValue("#champ"), "", "« sin » s'efface d'un coup");
    await etapeTrigo(pe); egal(await pe.evaluate(() => Q.etapes[Q.k].id), "res");
    const rad = await pe.evaluate(() => Q.exo.fausses.find(x => x.etape === "res" && x.code === "RADIANS").saisie);
    await ligneTrigo(pe, rad); egal(await titreFb(pe), "Calculatrice pas en degrés"); await vider(pe);
    // « Reprendre » : même étape, même ligne de calcul gardée
    const avant = await pe.evaluate(() => [Q.exo.enonce, Q.k, Q.acceptees.length].join("|")); await pe.tap("#bRetour"); await pe.evaluate(() => aller("accueil")); await pe.tap("#bReprendre");
    egal(await pe.evaluate(() => [Q.exo.enonce, Q.k, Q.acceptees.length].join("|")), avant);
    egal(await titreFb(pe), "Calculatrice pas en degrés", "Q27 : l'explication revient avec l'exercice"); egal(await pe.inputValue("#champ"), rad, "Q27 : et sa ligne fausse aussi"); await vider(pe);
    await etapeTrigo(pe); vrai(await pe.evaluate(() => Q.fini), "résultat refusé");
    await pe.screenshot({ path: SHOTS + "/13-cote-fini.png" });
  });
  await verif("P13 guidé, un angle : ⁻¹ se colle à tan ; les formules sont affichées avec aide, cachées sans aide", async () => {
    await exoP(pe, "P13", "guide3", "angle", 2, 5); vrai(/sin = opp/.test(await pe.textContent(".enonce")), "formules absentes avec aide");
    for (let k = 0; k < 3; k++) await etapeTrigo(pe);
    await taperTrigo(pe, "tan⁻¹("); egal(await pe.inputValue("#champ"), "tan⁻¹("); await vider(pe);
    for (let k = 0; k < 3 && !(await pe.evaluate(() => Q.fini)); k++) await etapeTrigo(pe); vrai(await pe.evaluate(() => Q.fini));
    await exoP(pe, "P13", "seul", "angle", 2, 5); vrai(!/sin = opp/.test(await pe.textContent(".enonce")), "formules visibles sans aide"); egal(await pe.evaluate(() => Q.mode + Q.etapes.length), "controle2");
  });
  await verif("examen P13 : 10 questions, tout juste → P13 validé, FINAL reste fermé, le palier actuel ne bouge pas", async () => {
    const avant = await pe.evaluate(() => P.palierActuel(prog()));
    await pe.evaluate(() => { const o = clone(prog()); o.P13 = PA.completerPalier(o.P13, "P13"); for (const s of PA.ordre("P13")) if (s !== "examen") o.P13.fait[s] = true; ecrirePaliers(o); aller("accueil"); lancer("P13", "examen"); });
    egal(await pe.evaluate(() => X.exos.length + " " + Q.mode), "10 controle");
    for (let i = 0; i < 10; i++) { for (let k = 0; k < 6 && !(await pe.evaluate(() => Q.fini)); k++) await etapeTrigo(pe); vrai(await pe.evaluate(() => Q.fini), "question " + (i + 1) + " : " + await pe.evaluate(() => Q.exo.enonce)); if (i === 6) await pe.screenshot({ path: SHOTS + "/13-examen.png" }); await suite(pe); }
    egal(await pe.textContent("h1"), "Palier P13 validé !"); vrai(/Le palier P13 est acquis/.test(await pe.textContent("#app")));
    const d = await attendre(async () => { const x = await lireBase("suivi/app"); return x && x.paliers && x.paliers.P13 && x.paliers.P13.statut === "valide" ? x.paliers : null; }, 8000, "P13 validé dans la base");
    egal(d.P13.meilleurExamen, 100); egal(d.FINAL ? d.FINAL.statut : "verrouille", "verrouille"); egal(await pe.evaluate(() => P.palierActuel(prog())), avant);
  });
  await verif("PC de l'élève : « 7/tan(35) » et « sin-1(6/10) » au clavier physique ; le triangle suit", async () => {
    const p = pc.page; await p.evaluate(() => { lancer("P13", "seul"); X.exos[0] = { gen: "cote", niveau: 2, graine: 4 }; ouvrirExo(null); });
    const t = await p.evaluate(() => Q.etapes[0].attendu.slice(Q.etapes[0].prefixe.length).replace(" ÷ ", "/").replace(/(sin|cos|tan) (\d+)°/, "$1($2)"));
    await p.fill("#champ", t); await p.press("#champ", "Enter"); await pause(80); egal(await p.evaluate(() => Q.journal[0].statut), "juste", t); egal(await p.locator(".enonce svg.tri").count(), 1);
    await p.evaluate(() => aller("accueil"));
  });
  /* ================= lot 5b : P12 Pythagore ================= */
  /* La bonne réponse de l'étape en cours : un bouton, ou la ligne tapée au clavier maths (le nombre, puis la racine). */
  const etapePyth = async page => { const [type, t] = await page.evaluate(() => { const e = Q.etapes[Q.k]; return [e.type, e.attendu]; }); type === "choix" ? await toucheChoix(page, t) : await ligne(page, t); };
  await verif("P12 chez l'élève : ouvert d'office sans changer le palier actuel ; leçon, 3 séries, examen fermé", async () => {
    await pe.evaluate(() => { SEANCE.leconNouvelle = null; aller("accueil"); });
    const avant = await pe.evaluate(() => P.palierActuel(prog())); await ouvrirPalier(pe, "P12");
    const t = await pe.textContent("details[data-k='P12']");
    vrai(/En cours/.test(await pe.textContent("details[data-k='P12'] > summary")), t.slice(0, 200)); egal(await pe.locator("details[data-k='P12'] .etape").count(), 5);
    vrai(/Fermé : finis les 3 séries/.test(t) && /repérer l'hypoténuse/.test(t) && !/Bientôt/.test(t), t); egal(await pe.evaluate(() => P.palierActuel(prog())), avant);
    vrai(await pasDeDefilementHorizontal(pe)); egal((await petitsBoutons(pe)).join(" | "), "");
  });
  await verif("leçon P12 : le triangle est dessiné, le piège additionne au lieu de soustraire, 2 questions, fiche dans le mémo", async () => {
    await pe.locator("details[data-k='P12'] .etape").nth(0).tap(); await attendre(() => pe.evaluate(() => vue === "lecon"), 5000, "leçon P12");
    egal(await pe.textContent("h1"), "Pythagore"); egal(await pe.locator("#app svg.tri").count(), 1); egal(await pe.locator("#app svg.tri .arc").count(), 0, "arc d'angle dessiné");
    const p = await pe.textContent(".bloc.piege"); vrai(/² \+ \d+²/.test(p) && /² − \d+²/.test(p), p); vrai(await pasDeDefilementHorizontal(pe));
    await pe.getByRole("button", { name: "Tout déplier" }).tap(); await pe.screenshot({ path: SHOTS + "/14-lecon-p12.png", fullPage: true });
    await pe.getByRole("button", { name: "Faire les 2 questions" }).tap();
    for (let i = 0; i < 2; i++) { for (let k = 0; k < 4 && !(await pe.evaluate(() => Q.fini)); k++) await etapePyth(pe); vrai(await pe.evaluate(() => Q.fini), "question " + (i + 1)); await suite(pe); }
    egal(await pe.textContent("h1"), "Leçon terminée"); vrai(await pe.evaluate(() => !!prog().P12.fait.lecon), "leçon pas cochée");
    await pe.evaluate(() => aller("accueil")); vrai(/on additionne les carrés/.test(await pe.textContent("details[data-k='memo']")), "fiche absente du mémo");
  });
  await verif("P12 guidé, un côté : mauvais bouton puis un plus → « Hypoténuse mal repérée », sans la valeur juste ; puis c² − a², le nombre, la racine ; tout visible à 3 tailles", async () => {
    await exoP(pe, "P12", "guide", "ptri", 2, 3); vrai(/Hypoténuse² = côté²/.test(await pe.textContent(".enonce")), "formule absente avec aide");
    const x = await pe.evaluate(() => { const [h, p] = Q.etapes; return { bon: h.cote, faux: h.choix.find(c => c !== h.cote), a: p.a, b: p.b, carre: p.attendu, r: Q.exo.reponseTexte.split(" = ").pop() }; });
    await toucheChoix(pe, x.faux); egal(await titreFb(pe), "Hypoténuse mal repérée"); vrai(!(await pe.textContent("#fb")).includes(x.bon), "l'hypoténuse est donnée"); await toucheChoix(pe, x.bon);
    egal(await pe.evaluate(() => Q.etapes[Q.k].sorte), "pyth"); vrai(await pe.locator('#clavier button[data-k="√"]').count(), "touche √ absente");
    await vus(pe, "grand"); await pe.screenshot({ path: SHOTS + "/14-pyth-clavier.png" });
    await pe.setViewportSize({ width: 375, height: 667 }); await pause(150); await vus(pe, "petit"); await pe.setViewportSize({ width: 358, height: 581 }); await pause(150); await vus(pe, "téléphone de l'élève"); await pe.screenshot({ path: SHOTS + "/14-pyth-eleve.png" }); await pe.setViewportSize(TELEPHONE.viewport); await pause(100);
    await ligne(pe, x.a + "²+" + x.b + "²"); egal(await titreFb(pe), "Hypoténuse mal repérée"); vrai(!new RegExp("(^|\\D)" + x.carre + "(\\D|$)").test(await pe.textContent("#fb")), "valeur juste donnée"); await vider(pe);
    await ligne(pe, x.a + "²-" + x.b + "²"); vrai(/Continue/.test(await pe.textContent("#fb")), await pe.textContent("#fb"));
    // « Reprendre » : même exercice, même étape, sa ligne gardée
    const ou = () => pe.evaluate(() => [Q.exo.enonce, Q.k, Q.acceptees.length].join("|")), avant = await ou(); await pe.tap("#bRetour"); await pe.evaluate(() => aller("accueil")); await pe.tap("#bReprendre"); egal(await ou(), avant);
    await ligne(pe, x.carre); egal(await pe.evaluate(() => Q.etapes[Q.k].sorte), "racine"); await ligne(pe, x.carre); egal(await titreFb(pe), "Racine oubliée"); await vider(pe);
    await ligne(pe, x.r); vrai(await pe.evaluate(() => Q.fini), "racine refusée"); await pe.screenshot({ path: SHOTS + "/14-pyth-fini.png" });
  });
  await verif("P12, longueur non entière : √ exacte → l'arrondi est demandé, sans faute comptée ; le centième termine ; le signe ≈ s'affiche", async () => {
    await exoP(pe, "P12", "semi", "ptri", 3, 5); const x = await pe.evaluate(() => ({ carre: Q.etapes[0].attendu, r: Q.exo.reponseTexte.split("≈ ").pop() })); await ligne(pe, x.carre);
    vrai(/≈/.test(await pe.textContent("#active .pre")), await pe.textContent("#active")); await ligne(pe, "√" + x.carre); vrai(/arrondie au centième/.test(await pe.textContent("#fb")), await pe.textContent("#fb")); vrai(!(await pe.evaluate(() => Q.fini)), "√ seule finit l'exercice");
    await ligne(pe, x.r); vrai(await pe.evaluate(() => Q.fini && Q.journal.every(l => l.juste !== false)), "arrondi refusé, ou faute comptée");
    await exoP(pe, "P12", "seul", "ptri", 4, 5); vrai(!/Hypoténuse²/.test(await pe.textContent(".enonce")), "formule visible sans aide"); egal(await pe.evaluate(() => Q.mode + Q.etapes.length), "controle2");
  });
  await verif("examen P12 : 10 questions, tout juste → P12 validé dans la base, FINAL reste fermé, le palier actuel ne bouge pas", async () => {
    const avant = await pe.evaluate(() => P.palierActuel(prog()));
    await pe.evaluate(() => { const o = clone(prog()); o.P12 = PA.completerPalier(o.P12, "P12"); for (const s of PA.ordre("P12")) if (s !== "examen") o.P12.fait[s] = true; ecrirePaliers(o); aller("accueil"); lancer("P12", "examen"); });
    egal(await pe.evaluate(() => X.exos.length + " " + Q.mode), "10 controle");
    for (let i = 0; i < 10; i++) { for (let k = 0; k < 4 && !(await pe.evaluate(() => Q.fini)); k++) await etapePyth(pe); vrai(await pe.evaluate(() => Q.fini), "question " + (i + 1) + " : " + await pe.evaluate(() => Q.exo.enonce)); if (i === 3) await pe.screenshot({ path: SHOTS + "/14-examen.png" }); await suite(pe); }
    egal(await pe.textContent("h1"), "Palier P12 validé !");
    const d = await attendre(async () => { const x = await lireBase("suivi/app"); return x && x.paliers && x.paliers.P12 && x.paliers.P12.statut === "valide" ? x.paliers : null; }, 8000, "P12 validé dans la base");
    egal(d.P12.meilleurExamen, 100); egal(d.FINAL ? d.FINAL.statut : "verrouille", "verrouille"); egal(await pe.evaluate(() => P.palierActuel(prog())), avant);
  });
  await verif("PC de l'élève : « 4^2+5^2 » puis « AC = √41 ≈ 6,40 » au clavier physique, comme sur sa copie", async () => {
    const p = pc.page; await p.evaluate(() => { lancer("P12", "seul"); X.exos[0] = { gen: "ptri", niveau: 3, graine: 7 }; ouvrirExo(null); });
    const x = await p.evaluate(() => ({ a: Q.etapes[0].a, b: Q.etapes[0].b, r: Q.exo.reponseTexte })), entre = async t => { await p.fill("#champ", t); await p.press("#champ", "Enter"); await pause(80); };
    await entre(x.a + "^2+" + x.b + "^2"); await entre(String(x.a * x.a + x.b * x.b)); await entre(x.r); vrai(await p.evaluate(() => Q.fini && Q.journal.every(j => j.statut !== "faux")), x.r + " → " + await p.evaluate(() => JSON.stringify(Q.journal)));
    egal(await p.locator(".enonce svg.tri").count(), 1); await p.evaluate(() => aller("accueil"));
  });
  await verif("U2 : le petit message du bas ne couvre jamais le clavier maths, ni celui d'avant l'exercice, ni celui qui arrive pendant", async () => {
    await pe.evaluate(() => { aller("accueil"); toast("Une seule nouvelle notion par séance. Celle-ci t'attend à la prochaine."); }); vrai(await pe.locator("#toast").isVisible(), "message absent à l'accueil");
    await exoP(pe, "B2", "guide", "car", 1, 3); vrai(!(await pe.locator("#toast").isVisible()), "le message d'avant reste sur l'exercice");
    await pe.evaluate(() => toast("La base a atteint sa limite du jour. Ton travail est gardé ici.")); vrai(await pe.locator("#toast").isVisible());
    egal(await pe.evaluate(() => { const t = $("#toast").getBoundingClientRect(); return [...document.querySelectorAll("#clavier button")].filter(b => { const r = b.getBoundingClientRect(); return r.top < t.bottom && r.bottom > t.top && r.left < t.right && r.right > t.left; }).length; }), 0, "touches couvertes");
    await pe.evaluate(() => { $("#toast").classList.add("hidden"); aller("accueil"); });
  });
  await verif("B1 : à la 5e erreur, la ligne à recopier est dans la forme demandée, et l'app l'accepte (4/3 → 1,33, et non 4 ÷ 3)", async () => {
    for (const [g, n, forme] of [["fdec", 2, /^−?\d+,\d\d$/], ["frac", 1, /^\d+(\/\d+)?$/]]) {
      await exoP(pe, "B1", "guide", g, n, 4); for (let k = 0; k < 3; k++) { await vider(pe); await ligne(pe, String(91 + k)); }
      for (let k = 0; k < 2; k++) { await pe.evaluate(() => { const c = [...document.querySelectorAll("input.trou")]; if (c.length) c.forEach(x => { x.value = "97"; }); else document.querySelector("#champ").value = "97"; validerLigne(); }); await pause(60); }
      const r = await pe.evaluate(() => Q.recopie); vrai(r && forme.test(r), g + " : " + r); await ligne(pe, r); vrai(await pe.evaluate(() => Q.fini), "ligne recopiée refusée : " + r);
    }
    await pe.evaluate(() => aller("accueil"));
  });
  await verif("D104 : en P5, sous l'explication DELTA-SQ, « Revoir B2 » ouvre la leçon B2 ; « Reprendre » ramène à l'exercice de P5", async () => {
    await pp.evaluate(() => aller("accueil"));
    await exoP(pp, "P5", "guide", "eq2ref", 1, 0);
    await etapeJuste(pp);
    egal(await pp.evaluate(() => Q.etapes[Q.k].id), "delta");
    await ligne(pp, "-13²-4×1×30"); egal(await titreFb(pp), "(−b)² ou −b mal calculé");
    const lien = pp.locator("#fb [data-lien-base='B2']");
    egal(await lien.count(), 1);
    vrai(/Revoir B2/.test(await lien.textContent()), await lien.textContent());
    await pp.screenshot({ path: SHOTS + "/11-p5-lien-b2.png" });
    const avant = await pp.evaluate(() => [X.palier, Q.etapes[Q.k].id, Q.journal.length].join(" | "));
    await lien.tap();
    await attendre(() => pp.evaluate(() => vue === "lecon"), 5000, "leçon B2 depuis P5");
    egal(await pp.textContent("h1"), "Carrés et racines");
    await pp.tap("#bRetour");
    await attendre(() => pp.evaluate(() => vue === "accueil"), 5000, "accueil");
    await pp.tap("#bReprendre");
    egal(await pp.evaluate(() => [X.palier, Q.etapes[Q.k].id, Q.journal.length].join(" | ")), avant);
    await pp.tap("#bRetour").catch(() => {});
  });
  await verif("parent : les bases B2 et B1 dans le tableau des paliers, validées à 100 %", async () => {
    await pp.evaluate(() => aller("accueil"));
    await pp.getByRole("button", { name: "Espace parent" }).tap();
    if (await pp.evaluate(() => vue === "pin")) await code(pp, "1986");
    const ligneB2 = await attendre(() => pp.evaluate(() => { const tr = [...document.querySelectorAll("tr")].find(t => /B2 · Carrés et racines/.test(t.textContent)); return tr ? tr.textContent : null; }), 8000, "ligne B2");
    vrai(/Validé/.test(ligneB2) && /100 %/.test(ligneB2), ligneB2);
    const ligneB1 = await pp.evaluate(() => { const tr = [...document.querySelectorAll("tr")].find(t => /B1 · Fractions/.test(t.textContent)); return tr ? tr.textContent : ""; });
    vrai(/Validé/.test(ligneB1) && /100 %/.test(ligneB1), ligneB1);
    const ligneP13 = await pp.evaluate(() => { const tr = [...document.querySelectorAll("tr")].find(t => /P13 · Trigonométrie/.test(t.textContent)); return tr ? tr.textContent : ""; });
    vrai(/Validé/.test(ligneP13) && /100 %/.test(ligneP13), ligneP13);
    const ligneP12 = await pp.evaluate(() => { const tr = [...document.querySelectorAll("tr")].find(t => /P12 · Pythagore/.test(t.textContent)); return tr ? tr.textContent : ""; });
    vrai(/Validé/.test(ligneP12) && /100 %/.test(ligneP12), ligneP12);
    await pp.evaluate(() => aller("accueil"));
  });
  await plusieursAppareils(nav);

  /* ================= clé oubliée, lien abîmé, refus de la base ================= */
  await verif("clé oubliée sur le téléphone de l'élève : écran d'appairage, puis lien rouvert → rien de perdu", async () => {
    await pe.evaluate(() => localStorage.clear());
    await pe.goto(URL_APP(), { waitUntil: "domcontentloaded" }); await pe.waitForSelector("text=Cet appareil n'est pas encore relié");
    await ouvrir(pe, "#eleve=" + CLE);
    await attendre(async () => /Validé/.test(await pe.textContent("details[data-k='P2'] summary")), 8000, "P2 validé");
    egal(await pe.textContent("h1"), "Salut " + PRENOM);
  });
  await verif("lien coupé (clé de 31 caractères) : écran d'appairage, aucune famille créée dans la base", async () => {
    const autre = await appareil(nav, "lien coupé"), n = await familles();
    await autre.page.goto(URL_APP("#eleve=" + CLE.slice(0, 31)), { waitUntil: "domcontentloaded" });
    await autre.page.waitForSelector("text=Cet appareil n'est pas encore relié"); await pause(800);
    egal(await familles(), n); egal(await autre.page.evaluate(() => localStorage.getItem("mm.famille")), null);
    await autre.ctx.close();
  });
  await verif("refus de la base : l'écriture reste sur l'appareil, pastille « Accès refusé », puis elle part quand l'accès revient", async () => {
    await pe.evaluate(() => { window.__docVrai = DB.doc; DB.doc = c => Object.assign({}, window.__docVrai(c), { set: () => Promise.reject({ code: "permission_denied" }), update: () => Promise.reject({ code: "permission_denied" }), transformer: () => Promise.reject({ code: "permission_denied" }) }); });
    await pe.evaluate(() => ecrireApp({ controle: { date: "2030-01-01" } }));
    await attendre(async () => /Accès refusé/.test(await pe.textContent("#pastille")), 5000, "pastille Accès refusé");
    await pe.evaluate(async () => { for (let i = 0; i < 4; i++) await vidage(); });        // plusieurs relances pendant le refus (la file en fait une toutes les 30 s)
    vrai(await pe.evaluate(() => FILE.taille() > 0 && FILE.rejets().length === 0), "écriture jetée au lieu d'attendre");
    vrai(/renvoyer ton lien/.test(await pe.textContent("#app")), "message à l'élève absent de l'accueil");
    await pe.evaluate(() => { DB.doc = window.__docVrai; return vidage(); });
    await attendre(async () => ((await lireBase("suivi/app")).controle || {}).date === "2030-01-01", 8000, "écriture partie");
    await pastilleOK(pe);
  });

  /* ---------- mode sombre ---------- */
  await pe.emulateMedia({ colorScheme: "dark" });
  await verif("mode sombre : fond et texte suivent le thème", async () => {
    const c = await pe.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color]);
    egal(c[0], "rgb(16, 22, 42)"); egal(c[1], "rgb(233, 237, 248)");
  });
  await pe.screenshot({ path: SHOTS + "/6-sombre.png" });

  await verif("aucune écriture refusée ni restée en attente sur les trois appareils", async () => { for (const [n, p] of [["parent", pp], ["élève", pe], ["PC", pc.page]]) { await attendre(() => p.evaluate(() => { vidage(); return FILE.taille() === 0; }), 15000, n + " : file vide"); egal(await p.evaluate(() => FILE.rejets().length), 0, n); } });
  await verif("aucune erreur JavaScript sur les appareils", async () => { egal(erreursPage.join(" | "), ""); });

  await nav.close(); serveur.close();
  const ko = resultats.filter(r => r[0] === "✗");
  for (const r of resultats) console.log(r[0] + " " + r[1]);
  console.log("\nNAVIGATEUR " + (resultats.length - ko.length) + "/" + resultats.length + (ko.length ? " ✗" : " ✓"));
  process.exit(ko.length ? 1 : 0);
})().catch(e => { for (const r of resultats) console.log(r[0] + " " + r[1]); if (erreursPage.length) console.log("ARRÊT erreurs de page : " + erreursPage.join(" | ")); console.error("ARRÊT", e && e.message ? e.message.split("\n").slice(0, 6).join(" / ") : e); process.exit(2); });
