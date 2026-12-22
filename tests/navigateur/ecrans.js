/* Tests de dimensionnement (D119, Kevin, 22/12/2026) : à lancer avant chaque livraison, sous Chrome puis sous le moteur Safari.
     node tests/navigateur/ecrans.js            MOTEUR=webkit node tests/navigateur/ecrans.js
   Sans base : l'app est servie en local, dans un état de départ où tout est ouvert.
   Pour chaque taille d'écran, il ouvre chaque série de chaque palier livré, chaque exercice, et chaque étape (en répondant juste),
   et vérifie, clavier maths ouvert :
     - le nom de l'étape, sa consigne et la case à remplir sont visibles ensemble, entre l'énoncé et le clavier ;
     - l'énoncé ne déborde pas sur la zone de travail ; rien ne déborde en largeur ;
     - un triangle reste lisible (hauteur et taille des lettres), un repère garde au moins 110 px ;
     - un énoncé avec un triangle n'est jamais coupé au milieu d'une donnée (« KL » seul sur une ligne) ;
     - les trois boutons du haut, les choix, la case et les touches tiennent en largeur ; pareil pour l'accueil déplié, chaque leçon et chaque méthode ;
     - chaque exercice est parcouru jusqu'à sa dernière étape (lot 5b : avant, P5 s'arrêtait après a, b, c, et la géométrie G1 à G6 à la 1re étape).
   358 × 581 : le téléphone de l'élève (Android, texte agrandi), mesuré sur sa capture du 22/12.
   Hors champ : le même téléphone avec le texte au maximum (316 × 514), trop petit pour toute l'app, algèbre comprise. */
const http = require("http"), fs = require("fs"), path = require("path");
const MOT = require("./_moteur.js");
const RACINE = path.join(__dirname, "..", "..");
const SHOTS = "/home/claude/shots/ecrans"; fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css" };
const TAILLES = [
  { nom: "petit iPhone (SE 1re génération)", w: 320, h: 568 },
  { nom: "téléphone de l'élève, texte agrandi", w: 358, h: 581 },
  { nom: "iPhone SE", w: 375, h: 667 },
  { nom: "Android moyen", w: 360, h: 740 },
  { nom: "iPhone 14", w: 390, h: 844 },
  { nom: "grand Android", w: 412, h: 915 },
  { nom: "PC", w: 1280, h: 800, pc: true }
];
const serveur = http.createServer((q, r) => {
  const f = path.join(RACINE, decodeURIComponent(q.url.split("?")[0]).replace(/^\/$/, "/index.html"));
  if (!f.startsWith(RACINE)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); });
});

/* Tout ce qui suit s'exécute dans la page. */
function preparer() {
  S = completer(etatDefaut());
  for (const id of Object.keys(S.paliers)) { const p = S.paliers[id]; p.statut = "en_cours"; p.fait = {}; for (const s of PA.ordre(id)) if (s !== "examen") p.fait[s] = true; }
  S.paliers.P0.statut = "en_cours";
  FILE = { ajouter() {}, taille: () => 0, rejets: () => [] }; vidage = () => Promise.resolve();
  window.__toasts = []; const t0 = toast; toast = m => { window.__toasts.push(m); t0(m); };
}
function marcher() {
  const box = e => e ? e.getBoundingClientRect() : null, fautes = [], couverture = {};
  const mesurer = (ou) => {
    const z = $("#lignes"), a = $("#active"); if (!z || !a) return;
    const lab = a.querySelector(".etq"), ch = a.querySelector(".saisie, .choix, .trous, .placer"), kb = $("#clavier"), en = document.querySelector(".enonce");
    const bz = box(z), bl = box(lab), bc = box(ch), bas = kb ? box(kb).top : innerHeight, be = box(en), f = m => fautes.push(ou + " · étape " + (Q.etapes && Q.etapes[Q.k] ? Q.etapes[Q.k].id : "?") + " : " + m);
    if (lab && bl.top < bz.top - 1) f("le nom de l'étape est caché sous l'énoncé");
    if (ch && ch.classList.contains("placer")) { const v = ch.querySelector(".btn"); if (v && box(v).bottom > bas + 1) f("le bouton Valider du repère est caché"); }
    else if (ch && bc.bottom > bas + 0.5) f("la case est cachée par le clavier (" + Math.round(bc.bottom) + " > " + Math.round(bas) + ")");
    if (ch && lab && !ch.classList.contains("placer") && bc.bottom - bl.top > bz.height + 1) f("le nom de l'étape et la case ne tiennent pas ensemble");
    if (be && be.bottom > bz.top + 1) f("l'énoncé déborde sur la zone de travail");
    if (document.documentElement.scrollWidth > innerWidth + 1) f("défilement horizontal (" + document.documentElement.scrollWidth + " px)");
    for (const x of document.querySelectorAll("#barre .nav, .xtete > *, .enonce svg, #active .btn, #active .saisie, #active .trous, #clavier button")) { const b = box(x); if (b.width && (b.right > innerWidth + 0.5 || b.left < -0.5)) { f("« " + (x.textContent.trim().slice(0, 20) || x.tagName) + " » dépasse de l'écran (" + Math.round(b.right) + " > " + innerWidth + ")"); break; } }
    const tri = en && en.querySelector("svg.tri"), rep = en && en.querySelector("svg.repere, svg[data-repere]");
    if (tri) {
      if (box(tri).height < 79.5) f("triangle trop petit (" + Math.round(box(tri).height) + " px)");
      for (const t of tri.querySelectorAll("text")) if (t.textContent.trim() && box(t).height < 10.5) { f("lettres du triangle trop petites (" + box(t).height.toFixed(1) + " px)"); break; }
      for (const m of en.querySelectorAll(".mscroll .m")) if (box(m).height > 1.7 * parseFloat(getComputedStyle(m).fontSize)) { f("énoncé coupé : « " + m.textContent + " »"); break; }
    }
    const ms = en && en.querySelector(".mscroll"); if (ms && ms.scrollWidth > ms.clientWidth + 1) f("énoncé plus large que sa place : « " + ms.textContent + " »");
    const sv = ch && ch.classList.contains("placer") && ch.querySelector("svg"); if (sv && Math.abs(box(sv).width - box(sv).height) > 1) f("repère à toucher déformé");
    if (rep && box(rep).height < 109.5) f("repère trop petit (" + Math.round(box(rep).height) + " px)");
    // grand écran (plus de 700 px de haut) : la figure garde sa taille d'avant le 22/12 (repère 130 px au moins, triangle 116 px au moins)
    if (innerHeight > 700 && kb && rep && box(rep).height < 129.5) f("repère rétréci sur grand écran (" + Math.round(box(rep).height) + " px)");
    if (innerHeight > 700 && kb && tri && box(tri).height < 115.5) f("triangle rétréci sur grand écran (" + Math.round(box(tri).height) + " px)");
    couverture[ou.split(" · ")[0]] = (couverture[ou.split(" · ")[0]] || 0) + 1;
  };
  const bonneLigne = () => {
    const et = Q.etapes[Q.k], type = (et && et.type) || Q.exo.type;
    // P5, P6, P7, géométrie, bases : la ligne attendue est écrite avec ou sans le nom devant la case (« Δ = »)
    if (et && et.p5 && !et.trig) { const p = et.prefixe || ""; return (p && et.attendu.startsWith(p) ? et.attendu.slice(p.length) : et.attendu).replace(/−/g, "-"); }
    if (et && et.p5) return et.attendu.slice((et.prefixe || "").length).replace(/^.*[=≈] /, et.type === "calcul" || et.sorte === "calc" ? "" : "").replace(/−/g, "-");
    const t = type === "equation" ? MM.expr.ecrireEquation(MM.etapes.prochaine(Q.prev, et.forme)) : type === "expression" ? MM.expr.ecrireCote(MM.etapes.attenduExpr(Q.prev, et.forme)) : MM.nombres.prochaine(Q.prev, et.forme);
    return t.replace(/−/g, "-").replace(/÷/g, "/");
  };
  const repondre = () => {
    const et = Q.etapes[Q.k];
    if (Q.trous) { if (!Q.trous.coefs) return false; const v = ["a", "b", "c"].map(k => MM.F(Q.p5[k]).texte().replace(/−/g, "-")); document.querySelectorAll("input.trou").forEach((c, i) => { c.value = v[i]; }); lireTrous(); validerLigne(); return true; }
    if (!et) return false;
    if (et.type === "placer") { const m = /\(\s*([−-]?\d+)\s*[;,]\s*([−-]?\d+)\s*\)/.exec(et.attendu); if (!m) return false; Q.candidat = { x: Number(m[1].replace("−", "-")), y: Number(m[2].replace("−", "-")) }; validerLigne(); return true; }
    if (et.type === "choix") { choisir(et.attendu); return true; }
    const c = $("#champ"); if (!c) return false;
    c.value = Q.brouillon = bonneLigne(); validerLigne(); return true;
  };
  const ids = PA.LIVRES.concat(PA.BASES_LIVREES, Object.keys(PA.CONTENU).filter(k => /^G\d$/.test(k)));
  for (const id of ids) {
    const secs = id === "P0" ? ["diagnostic"] : PA.ordre(id).filter(s => !PA.estLecon(s) && PA.CONTENU[id] && (PA.CONTENU[id][s] || []).length);
    for (const s of secs) {
      S.eleve.reprise = null; lancer(id, s);      // sans le bilan de l'examen d'avant, jamais regardé ici (R5)
      if (vue !== "focus" && !Q) { fautes.push(id + " " + s + " : la série ne s'ouvre pas"); continue; }
      for (let i = 0; i < X.exos.length; i++) {
        X.i = i; Q = null; ouvrirExo(null);
        if (!Q) { fautes.push(id + " " + s + " exercice " + (i + 1) + " : ne s'ouvre pas"); continue; }
        for (let k = 0; k < 24 && !Q.fini; k++) {
          renderExo(); mesurer(id + " " + s + " · exercice " + (i + 1) + " (" + Q.exo.gen + Q.exo.niveau + ")");
          if (Q.mode === "diag" || Q.mode === "seul" || (Q.mode === "controle" && !Q.etapes.length)) break;
          const avant = Q.k + "|" + Q.acceptees.length;
          if (!repondre() || Q.k + "|" + Q.acceptees.length === avant) break;
        }
        if (!Q.fini && Q.etapes.length) fautes.push(id + " " + s + " · exercice " + (i + 1) + " (" + Q.exo.gen + Q.exo.niveau + ") : parcours arrêté à l'étape " + (Q.k + 1) + " sur " + Q.etapes.length);
      }
    }
  }
  if (window.__toasts.some(t => /indisponible/.test(t))) fautes.push("« Exercice indisponible » affiché");
  return { fautes, couverture };
}

/* Les pages hors exercice : l'accueil tout déplié, chaque leçon, chaque méthode. */
async function pages() {
  const fautes = [], voir = ou => {
    const a = $("#app"); plier(true);
    if (a.scrollWidth > a.clientWidth + 1) fautes.push(ou + " : défilement horizontal (" + a.scrollWidth + " > " + a.clientWidth + ")");
    for (const x of document.querySelectorAll("#barre .nav, #app button, #app svg, #app h1, #app h2, #app p")) { const b = x.getBoundingClientRect(); if (b.width && (b.right > innerWidth + 0.5 || b.left < -0.5)) { fautes.push(ou + " : « " + (x.textContent.trim().slice(0, 30) || x.tagName) + " » dépasse de l'écran"); break; } }
  };
  Q = null; X = null; aller("accueil"); voir("accueil"); let n = 1;
  for (const id of Object.keys(PA.CONTENU)) for (const l of PA.lecons(id)) { SEANCE = SEANCE || {}; SEANCE.leconNouvelle = null; await ouvrirLecon(id, l); if (vue !== "lecon") { fautes.push("leçon " + l + " : ne s'ouvre pas"); continue; } voir("leçon " + l); n++; }
  for (const g of PA.REVISION) { ouvrirMethode(g.id); voir("méthode " + g.id); n++; }
  aller("accueil"); return { fautes, n };
}

(async () => {
  await new Promise(r => serveur.listen(0, "127.0.0.1", r));
  const nav = await MOT.lancer(); console.log("Moteur : " + MOT.NOM);
  let ko = 0, mesures = 0;
  for (const T of TAILLES) {
    const ctx = await nav.newContext(T.pc ? { viewport: { width: T.w, height: T.h } } : { viewport: { width: T.w, height: T.h }, isMobile: MOT.MOTEUR === "chromium", hasTouch: true, deviceScaleFactor: 3 });
    const page = await ctx.newPage(), erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
    await page.goto(`http://127.0.0.1:${serveur.address().port}/index.html`, { waitUntil: "load" }); await page.waitForTimeout(600);
    await page.evaluate(preparer);
    if (T.pc) await page.evaluate(() => { clavierPC = true; });          // sur PC, le clavier maths affiché : le cas le plus serré
    const r = await page.evaluate(marcher);
    const n = Object.values(r.couverture).reduce((a, b) => a + b, 0); mesures += n;
    const h = await page.evaluate(pages); mesures += h.n;
    const fautes = [...new Set(r.fautes)].concat(h.fautes, erreurs.map(e => "erreur JavaScript : " + e));
    console.log((fautes.length ? "✗ " : "✓ ") + T.w + " × " + T.h + " (" + T.nom + ") : " + n + " écrans mesurés, " + Object.keys(r.couverture).length + " séries, " + h.n + " pages");
    for (const f of fautes.slice(0, 12)) console.log("    " + f);
    if (fautes.length > 12) console.log("    … et " + (fautes.length - 12) + " autres");
    ko += fautes.length ? 1 : 0;
    // quelques écrans gardés pour les regarder
    for (const [p, s, k] of [["P12", "guide", 0], ["P12", "semi", 0], ["P13", "guide2", 3], ["P13", "semi", 2], ["P7", "guide", 1], ["P5", "guide", 1], ["P6", "guide", 0]]) {
      await page.evaluate(([p, s, k]) => { lancer(p, s); X.i = p === "P12" ? 4 : 0; Q = null; ouvrirExo(null); for (let j = 0; j < k && !Q.fini; j++) { const et = Q.etapes[Q.k]; if (Q.trous && Q.trous.coefs) { const v = ["a", "b", "c"].map(c => MM.F(Q.p5[c]).texte().replace(/−/g, "-")); document.querySelectorAll("input.trou").forEach((c, i) => { c.value = v[i]; }); lireTrous(); validerLigne(); } else if (et.type === "choix") choisir(et.attendu); else if (et.geo) { $("#champ").value = Q.brouillon = et.attendu.replace(/−/g, "-"); validerLigne(); } else if (et.p5) { $("#champ").value = Q.brouillon = et.attendu.slice((et.prefixe || "").length).replace(/^.*[=≈] /, "").replace(/−/g, "-"); validerLigne(); } } renderExo(); }, [p, s, k]);
      await page.screenshot({ path: `${SHOTS}/${MOT.MOTEUR}-${T.w}x${T.h}-${p}-${s}.png` });
    }
    await ctx.close();
  }
  await nav.close(); serveur.close();
  console.log("\nÉCRANS " + (TAILLES.length - ko) + "/" + TAILLES.length + " tailles (" + mesures + " écrans mesurés)" + (ko ? " ✗" : " ✓"));
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error("ARRÊT", e && e.message ? e.message.split("\n").slice(0, 4).join(" / ") : e); process.exit(2); });
