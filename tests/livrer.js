/* La livraison, en une commande. Un seul rouge, et rien ne part.
     node tests/livrer.js              toutes les suites, sous Chrome et sous le moteur Safari
     node tests/livrer.js --seulement "moteur,base"      un morceau (une machine lente, une session courte) : le début du nom des suites ; ne vaut jamais livraison
     node tests/livrer.js --envoyer    les mêmes, puis envoi, attente de la publication et recette du site publié
   Les suites se lancent toutes, même après un rouge : on voit tout d'un coup. Le dossier doit être enregistré (git) avant l'envoi :
   ce qui part est exactement ce qui a été testé. */
const { spawnSync } = require("child_process"), fs = require("fs"), path = require("path");
const R = path.join(__dirname, ".."), SITE = "https://haifans-is.github.io/mission-maths/", ENVOYER = process.argv.includes("--envoyer"), iS = process.argv.indexOf("--seulement"), SEUL = iS > 0 ? String(process.argv[iS + 1] || "").split(",").map(x => x.trim()).filter(Boolean) : null;
if (SEUL && ENVOYER) { console.log("--envoyer lance toutes les suites : sans --seulement"); process.exit(1); }
const git = (...a) => spawnSync("git", a, { cwd: R, encoding: "utf8" }).stdout.trim();
const bilan = []; let rouge = 0;
function suite(nom, args, env) {
  if (SEUL && !SEUL.some(x => nom.startsWith(x))) return;
  const t = Date.now(), r = spawnSync("node", args.map(a => a.startsWith("tests/") ? path.join(R, a) : a), { cwd: R, encoding: "utf8", maxBuffer: 1 << 28, env: Object.assign({}, process.env, env || {}) });
  const s = ((r.stdout || "") + (r.stderr || "")).trim().split("\n"), total = s.filter(l => /^(TOTAL|FIRESTORE|NAVIGATEUR|ÉCRANS|ROBOT|RÉEL)/.test(l)).pop() || "aucun résultat";
  const ok = r.status === 0 && / ✓$/.test(total.trim());                      // un code 0 sans ligne de résultat verte n'est pas un succès
  if (!ok) { rouge++; for (const l of s.filter(l => /^✗|ROUGE|ARRÊT|^ {4}/.test(l)).slice(0, 25)) console.log("      " + l.trim().slice(0, 260)); }
  bilan.push((ok ? "✓ " : "✗ ") + nom + " : " + total.trim()); console.log(bilan[bilan.length - 1] + "  (" + Math.round((Date.now() - t) / 1000) + " s)");
}
/* La version est la même partout : sinon le téléphone garde d'anciens fichiers en mémoire. */
function versions() {
  const h = fs.readFileSync(path.join(R, "index.html"), "utf8"), v = /APP_VERSION = "([\d.]+)"/.exec(h)[1], autres = [...h.matchAll(/\?v=([\d.]+)"/g)].map(m => m[1]).filter(x => x !== v), p = JSON.parse(fs.readFileSync(path.join(R, "package.json"), "utf8")).version;
  const ok = !autres.length && p === v; if (!ok) rouge++;
  console.log((ok ? "✓ " : "✗ ") + "version " + v + (ok ? " partout" : " : " + autres.length + " fichiers et package.json " + p + " en désaccord")); return v;
}
const v = versions(), M = [["Chrome", "chromium"], ["moteur Safari", "webkit"]];
suite("moteur", ["tests/lancer.js"]);
suite("base", ["tests/avec-emulateur.js", "tests/base/firestore.js"]);
for (const [n, m] of M) suite("parcours, " + n, ["tests/avec-emulateur.js", "tests/navigateur/e2e.js"], { MOTEUR: m });
for (const [n, m] of M) suite("écrans, " + n, ["tests/navigateur/ecrans.js"], { MOTEUR: m });
for (const [n, m] of M) suite("robot élève, " + n, ["tests/navigateur/robot.js"], { MOTEUR: m });
if (rouge) { console.log("\nLIVRAISON BLOQUÉE : " + rouge + " rouge(s)"); process.exit(1); }
if (SEUL) { console.log("\nMORCEAU VERT ✓ : " + bilan.length + " suite" + (bilan.length > 1 ? "s" : "") + " sur 8. La livraison demande les 8."); process.exit(bilan.length ? 0 : 1); }
if (!ENVOYER) { console.log("\nLIVRAISON POSSIBLE ✓"); process.exit(0); }

if (git("status", "--porcelain", "--untracked-files=no")) { console.log("\nLIVRAISON BLOQUÉE : des changements ne sont pas enregistrés"); process.exit(1); }
const e = spawnSync("git", ["push", "origin", "main"], { cwd: R, encoding: "utf8" }); if (e.status) { console.log("\nENVOI REFUSÉ\n" + e.stderr); process.exit(1); }
(async () => {
  let enLigne = ""; for (let i = 0; i < 40 && enLigne !== v; i++) { await new Promise(r => setTimeout(r, i ? 12000 : 0)); enLigne = (/APP_VERSION = "([\d.]+)"/.exec(await fetch(SITE + "?t=" + Date.now()).then(r => r.text()).catch(() => "")) || [])[1]; }
  if (enLigne !== v) { console.log("\nLe site publie encore " + enLigne); process.exit(1); }
  for (const [n, m] of M) suite("site publié, " + n, ["tests/navigateur/reel.js", SITE], { MOTEUR: m, NODE_USE_ENV_PROXY: "1" });
  console.log(rouge ? "\nEN LIGNE MAIS ROUGE : à corriger ou à retirer tout de suite" : "\nEN LIGNE v" + v + " ✓"); process.exit(rouge ? 1 : 0);
})();
