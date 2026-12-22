/* Robot élève (audit QA du 22/12, permanent depuis la v0.8.3) : il joue dans la VRAIE page, sans base (état en mémoire).
     node tests/navigateur/robot.js                     tout, à 358 × 581 (téléphone de l'élève) et 390 × 844 : à lancer avant chaque livraison
     MOTEUR=webkit node tests/navigateur/robot.js       la même chose sous le moteur Safari
     node tests/navigateur/robot.js --complet           les 7 tailles, 2 graines de plus et le mode sombre (long : à découper avec --tailles et --graine)
   Trois passages :
     1. chaque couple générateur-niveau, dans chaque mode où il est livré : tout juste, chaque erreur du catalogue, l'échelle d'aide jusqu'à la ligne à recopier,
        saisies illisibles, écritures équivalentes, fermeture et « Reprendre » à chaque étape, tout faux, une seule faute, ligne juste de plus (robot-scenarios.js) ;
     2. les pages fixes : accueil, leçons, mini-leçons palier × code, méthodes, bilans, pauses, espace parent, code, appairage (robot-pages.js) ;
     3. les parcours avec vrai rechargement de la page (robot-parcours.js).
   À CHAQUE état affiché, robot-page.js contrôle les invariants : textes propres, réponses bien jugées, jamais la valeur avant la 5e erreur,
   case, consigne, message et touche OK visibles ensemble, rien de coupé, figures lisibles.
   Options : --graine 1  --graines 1  --tailles 358x581,390x844  --gen ptri,lire  --mode guide  --seulement couples|pages|parcours  --sansvariantes  --sombre  --infos  --json f.json
   Dernière ligne : « ROBOT n/n … ✓ » ; code retour 1 au moindre défaut. */
const http = require("http"), fs = require("fs"), path = require("path");
const RACINE = process.env.APP ? path.resolve(process.env.APP) : path.join(__dirname, "..", "..");         // APP=… : rejouer sur une autre version, pour prouver qu'un contrôle échouait avant
const MOT = require("./_moteur.js");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : true; };
const TOUTES = "320x568,358x581,375x667,360x740,390x844,412x915,1280x800";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8" };
const serveur = http.createServer((q, r) => { const f = path.join(RACINE, decodeURIComponent(q.url.split("?")[0]).replace(/^\/$/, "/index.html")); if (!f.startsWith(RACINE)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); });
const BRUIT = /ERR_FAILED|Failed to load resource|access control/;                                             // polices et Firebase coupés exprès
function packs() { const o = {}; for (const f of fs.readdirSync(path.join(RACINE, "lecons"))) { if (!/^LECO/.test(f)) continue; const p = JSON.parse(fs.readFileSync(path.join(RACINE, "lecons", f), "utf8")); o[p.pack_id] = { palier: p.palier, a: p.lecon.a_toi, section: /-B\.json$/.test(f) ? "lecon2" : /-C\.json$/.test(f) ? "lecon3" : "lecon" }; } return o; }
const script = f => ({ content: fs.readFileSync(path.join(__dirname, f), "utf8") });
/* Une page de l'app. opt.vraie : sans l'état préparé (les parcours gardent leur stockage et rechargent la page). */
async function ouvrirPage(nav, w, h, opt) {
  opt = opt || {}; const pc = w >= 1000;
  const ctx = await nav.newContext(Object.assign({ viewport: { width: w, height: h }, colorScheme: opt.sombre ? "dark" : "light", locale: "fr-FR", serviceWorkers: "block" }, pc ? {} : { isMobile: MOT.MOTEUR === "chromium", hasTouch: true, deviceScaleFactor: opt.dpr || 1 }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|gstatic\.com|googleapis\.com/, r => r.abort());
  const page = await ctx.newPage(), erreurs = [];
  page.on("pageerror", e => { if (!MOT.bruitReseau(e.message)) erreurs.push("erreur JavaScript : " + e.message); });
  page.on("console", m => { if (m.type() === "error" && !BRUIT.test(m.text()) && !MOT.bruitConsole(m.text(), (m.location() && m.location().url) || "")) erreurs.push("console : " + m.text().slice(0, 200)); });
  const url = `http://127.0.0.1:${serveur.address().port}/index.html`;
  page.outiller = async () => { await page.evaluate(p => { window.__packs = p; window.__rejets = []; addEventListener("unhandledrejection", e => window.__rejets.push(String(e.reason && e.reason.message || e.reason))); }, packs()); await page.addScriptTag(script("robot-page.js")); await page.addScriptTag(script("robot-scenarios.js")); };
  await page.goto(url + (opt.hash || ""), { waitUntil: "load" }); await page.waitForTimeout(300); await page.outiller();
  if (!opt.vraie) await page.evaluate(() => SCEN.preparer());
  if (pc) await page.evaluate(() => { clavierPC = true; });
  return { ctx, page, erreurs };
}
module.exports = { serveur, ouvrirPage, MOT, RACINE, script };
if (require.main !== module) return;

(async () => {
  await new Promise(r => serveur.listen(0, "127.0.0.1", r));
  const t0 = Date.now(), complet = !!arg("complet", false), g0 = Number(arg("graine", 1)), ng = Number(arg("graines", complet ? 3 : 1)), tailles = String(arg("tailles", complet ? TOUTES : "358x581,390x844")).split(","), gen = arg("gen", null), mode = arg("mode", null), limite = Number(arg("secondes", 0)) * 1000;
  const seul = arg("seulement", gen || mode ? "couples" : null), faire = n => !seul || String(seul).split(",").includes(n), sombre = !!arg("sombre", false);
  const nav = await MOT.lancer(), tout = { defauts: {}, infos: {}, compte: {}, textes: {}, erreurs: [], restants: [] }; let controles = 0, rates = 0;
  const fusion = (a, b, plus) => { for (const [k, v] of b) { const c = k + (plus || ""); if (a[c]) a[c].n += v.n; else a[c] = v; } };
  const recolter = async (P, T, avant) => { const r = await P.page.evaluate(() => { const o = { d: [...ROBOT.defauts], i: [...ROBOT.infos], c: Object.assign({}, ROBOT.compte), t: [...ROBOT.textes], rej: window.__rejets.splice(0) }; ROBOT.defauts.clear(); ROBOT.infos.clear(); ROBOT.textes.clear(); for (const k of Object.keys(ROBOT.compte)) delete ROBOT.compte[k]; return o; });
    fusion(tout.defauts, r.d, "|" + T); fusion(tout.infos, r.i); fusion(tout.textes, r.t); for (const k of Object.keys(r.c)) tout.compte[k] = (tout.compte[k] || 0) + r.c[k];
    const er = P.erreurs.splice(0).concat(r.rej.map(x => "promesse rejetée : " + x)); for (const e of er) tout.erreurs.push(avant + " @" + T + " : " + e); return r.d.length + er.length; };
  /* Une taille : les couples, puis les pages fixes. Deux tailles tournent de front (un seul navigateur, deux pages : la machine a deux cœurs). */
  async function uneTaille(T, sb) {
    const [w, h] = T.split("x").map(Number), P = await ouvrirPage(nav, w, h, { sombre: sb }), nom = T + (sb ? " sombre" : "");
    await P.page.evaluate(r => { ROBOT.mesurerActif = true; ROBOT.recolterActif = r; }, !!arg("json", null));
    if (faire("couples")) {
      const cs = (await P.page.evaluate(() => SCEN.couples())).filter(c => (!gen || String(gen).split(",").includes(c.gen)) && (!mode || c.mode === mode)).slice(Number(arg("depuis", 0)));
      for (let g = g0; g < g0 + ng; g++) for (const c of cs) {
        const ou = c.gen + c.niveau + " " + c.mode + " g" + g; controles++;
        if (limite && Date.now() - t0 > limite) { tout.restants.push(nom + " " + ou); rates++; continue; }
        let mal = 0; try { await P.page.evaluate(([c, o]) => SCEN.lancerCouple(c, o), [Object.assign({ graine: g }, c), { variantes: !arg("sansvariantes", false), trous: Number(arg("trous", 6)) }]); } catch (e) { mal = 1; tout.erreurs.push(ou + " @" + nom + " : " + e.message.split("\n")[0]); }
        if (await recolter(P, nom, ou) + mal) rates++;
      }
    }
    if (faire("pages")) for (const [ou, fn] of require("./robot-pages.js").pages(P.page, T === tailles[0])) { controles++; let mal = 0; try { await fn(); } catch (e) { mal = 1; tout.erreurs.push(ou + " @" + nom + " : " + e.message.split("\n")[0]); } if (await recolter(P, nom, ou) + mal) rates++; }
    await P.ctx.close();
  }
  const lesParcours = async () => { for (const [ou, fn] of require("./robot-parcours.js").parcours(nav, { ouvrirPage })) { controles++; try { await fn(); } catch (e) { rates++; tout.erreurs.push("parcours « " + ou + " » : " + e.message.split("\n")[0]); } } };
  const file = tailles.map(T => () => uneTaille(T, sombre)); if (complet) file.push(() => uneTaille("358x581", true)); if (faire("parcours")) file.push(lesParcours);
  await Promise.all([0, 1].map(async () => { while (file.length) await file.shift()(); }));
  await nav.close(); serveur.close();
  if (arg("json", null)) fs.writeFileSync(arg("json"), JSON.stringify(tout, null, 1));

  const D = Object.values(tout.defauts).sort((a, b) => a.inv < b.inv ? -1 : a.inv > b.inv ? 1 : b.n - a.n), c = tout.compte;
  console.log(`${MOT.NOM} · ${tailles.join(" ")}${complet ? " · complet" : ""} · ${c.exercices || 0} exercices, ${c.saisies || 0} saisies, ${c.etats || 0} états contrôlés, ${c.mesures || 0} mesurés, ${c.reprises || 0} reprises, ${c.recopies || 0} lignes recopiées, ${c.variantes || 0} écritures équivalentes`);
  // regroupés par message (nombres remplacés) : un même défaut sur 20 générateurs fait une ligne
  const regrouper = L => { const m = new Map(); for (const d of L) { const k = d.inv + "|" + d.msg.replace(/«[^»]*»/g, "«»").replace(/[−-]?\d+([.,]\d+)?/g, "N").slice(0, 110), g = m.get(k) || { d, n: 0, ou: new Set() }; g.n += d.n; g.ou.add((d.gen || d.ecran || "") + (d.niveau || "") + (d.mode ? "/" + d.mode : "")); m.set(k, g); } return [...m.values()]; };
  const montrer = (signe, L, max) => { for (const g of L.slice(0, max)) console.log(`${signe} ${g.d.inv} ×${g.n} [${g.d.comportement || ""}] g${g.d.graine || ""} ${g.d.taille || ""} : ${g.d.msg}\n      chez : ${[...g.ou].slice(0, 14).join(" ")}${g.ou.size > 14 ? " … (" + g.ou.size + ")" : ""}`); if (L.length > max) console.log("… et " + (L.length - max) + " autres groupes"); };
  montrer("✗", regrouper(D), Number(arg("max", 60))); if (arg("infos", false)) montrer("·", regrouper(Object.values(tout.infos)), 40);
  for (const e of [...new Set(tout.erreurs)].slice(0, 30)) console.log("✗ I10 " + e);
  if (tout.restants.length) console.log("✗ " + tout.restants.length + " couples NON joués (délai --secondes)");
  const ko = rates || D.length || tout.erreurs.length;
  console.log(`ROBOT ${controles - rates}/${controles} contrôles, ${D.length} défaut${D.length > 1 ? "s" : ""}, ${Math.round((Date.now() - t0) / 1000)} s ${ko ? "✗" : "✓"}`);
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error("ARRÊT " + (e && e.stack || e)); process.exit(2); });
