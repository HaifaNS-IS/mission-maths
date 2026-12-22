/* Moteur des tests navigateur. Par défaut Chrome ; MOTEUR=webkit pour le moteur de Safari, celui de l'iPhone de l'élève (D98).
   Installer le moteur Safari une fois par machine : node /opt/npm-tools/node_modules/playwright/cli.js install webkit */
const PW = require("/opt/npm-tools/node_modules/playwright");
const MOTEUR = process.env.MOTEUR === "webkit" ? "webkit" : "chromium";
const NOM = MOTEUR === "webkit" ? "moteur Safari (WebKit)" : "Chrome";
async function lancer(proxy) {
  const nav = await (MOTEUR === "webkit" ? PW.webkit.launch(proxy ? { proxy } : {}) : PW.chromium.launch(Object.assign({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] }, proxy ? { proxy } : {})));
  const contexte = nav.newContext.bind(nav); nav.newContext = async o => { const c = await contexte(o), page = c.newPage.bind(c); c.newPage = async () => patient(await page()); return c; };
  return nav;
}
/* Un élève ne répond pas 60 ms après l'arrivée d'une question : l'app ignore les boutons pendant 450 ms après une validation (R3, double appui).
   Les gestes des tests attendent donc la fin de ce délai, sauf une touche du clavier maths juste après OK, que l'app n'arrête pas. page.touchscreen et page.mouse n'attendent pas : ils servent à faire de vrais doubles appuis. */
const libre = (page, touche) => page.waitForFunction(t => typeof verrou === "undefined" || performance.now() > verrou || (t && verrouClavier), !!touche, { timeout: 5000 }).catch(() => { /* page fermée ou en chargement */ });
let patiente = false;
function patient(page) {
  const P = Object.getPrototypeOf(page.locator("body"));
  if (!patiente) { patiente = true; for (const g of ["tap", "click"]) { const f = P[g]; P[g] = async function (o) { const s = String(this); await libre(this.page(), /#clavier button/.test(s) && !/data-k="ok"/.test(s)); return f.call(this, o); }; } }
  for (const g of ["tap", "click"]) { const f = page[g].bind(page); page[g] = async (s, o) => { await libre(page); return f(s, o); }; }
  return page;
}
/* Le moteur Safari signale comme erreur de page chaque requête réseau coupée (« due to access control checks »).
   Pendant les coupures voulues du test, celles de Firebase ne sont pas des erreurs de l'app : on les écarte, et seulement elles. */
const bruitReseau = msg => MOTEUR === "webkit" && /due to access control checks/.test(msg) && /(googleapis\.com|127\.0\.0\.1:(8080|9099)|localhost:(8080|9099))\//.test(msg);
/* Le moteur Safari écrit « Failed to load resource » sans l'adresse dans le texte : on regarde l'adresse de la ressource.
   Seules les polices (bloquées exprès par le test) et le réseau Firebase coupé exprès sont écartés,
   dont cleardot.gif : la sonde de connexion du SDK Firestore. */
const bruitConsole = (msg, url) => MOTEUR === "webkit" && /^Failed to load resource/.test(msg) && /fonts\.(googleapis|gstatic)\.com|(googleapis\.com|127\.0\.0\.1:(8080|9099)|localhost:(8080|9099))\/|^https:\/\/www\.google\.com\/images\/cleardot\.gif/.test(url || "");
module.exports = { MOTEUR, NOM, lancer, libre, bruitReseau, bruitConsole };
