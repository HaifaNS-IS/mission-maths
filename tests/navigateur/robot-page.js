/* Robot élève — partie qui tourne DANS la page (injectée par robot.js). N'utilise le moteur de l'app que pour savoir quelle étape est affichée ;
   les réponses attendues sont recalculées ici par un petit lecteur indépendant (Math). */
window.ROBOT = (() => {
  "use strict";
  const defauts = new Map(), compte = {}, textes = new Map(), infos = new Map();
  let C = {}, trace = [];
  const cpt = (k, n) => { compte[k] = (compte[k] || 0) + (n || 1); };
  const gabarit = t => String(t).replace(/[−-]?\d+(?:[.,]\d+)?/g, "N");
  function note(map, inv, msg, plus) {
    const cle = inv + "|" + (C.gen || C.ecran || "") + (C.niveau || "") + "|" + (C.mode || "") + "|" + gabarit(msg).slice(0, 160);
    const d = map.get(cle);
    if (d) { d.n++; return; }
    map.set(cle, Object.assign({ inv, msg: String(msg).slice(0, 600), n: 1, ecran: C.ecran, gen: C.gen, niveau: C.niveau, graine: C.graine, mode: C.mode, section: C.section, palier: C.palier, comportement: C.comp, etape: Q && Q.etapes && Q.etapes[Q.k] ? Q.etapes[Q.k].id : null, trace: trace.slice(-9), taille: innerWidth + "x" + innerHeight }, plus || {}));
  }
  const defaut = (inv, msg, plus) => note(defauts, inv, msg, plus);
  const info = (inv, msg, plus) => note(infos, inv, msg, plus);

  /* ---------- lecteur de calcul indépendant ---------- */
  function ev(txt, x) {
    let s = String(txt).replace(/\s+/g, "").replace(/[−–]/g, "-").replace(/[×·*]/g, "*").replace(/[÷:]/g, "/").replace(/,/g, ".").replace(/\^2/g, "²"), i = 0;
    const R = Math.PI / 180, est = c => s.startsWith(c, i), pris = c => { if (!est(c)) throw new Error("lecture « " + txt + " » à " + i); i += c.length; };
    const debut = () => /[0-9(x√]/.test(s[i] || "") || /^(sin|cos|tan)/.test(s.slice(i));
    function atome() {
      let v, m = /^\d+(\.\d+)?/.exec(s.slice(i)), f = /^(sin|cos|tan)(⁻¹)?/.exec(s.slice(i));
      if (m) { v = Number(m[0]); i += m[0].length; } else if (est("(")) { i++; v = somme(); pris(")"); } else if (est("x")) { i++; if (x == null) throw new Error("x"); v = x; } else if (est("√")) { i++; v = Math.sqrt(atome()); }
      else if (f) { i += f[0].length; const a = atome(); v = f[2] ? Math["a" + f[1]](a) / R : Math[f[1]](a * R); } else throw new Error("lecture « " + txt + " » à " + i);
      while (est("°")) i++; while (est("²")) { i++; v = v * v; } return v;
    }
    const signe = () => { if (est("-")) { i++; return -signe(); } if (est("+")) { i++; return signe(); } return atome(); };
    const prod = () => { let v = signe(); for (;;) { if (est("*")) { i++; v *= signe(); } else if (est("/")) { i++; v /= signe(); } else if (debut()) v *= atome(); else return v; } };
    const somme = () => { let v = prod(); for (;;) { if (est("+")) { i++; v += prod(); } else if (est("-")) { i++; v -= prod(); } else return v; } };
    const v = somme(); if (i < s.length) throw new Error("lecture « " + txt + " » à " + i); return v;
  }
  const pres = (a, b, t) => Math.abs(a - b) <= (t || 1e-7) * Math.max(1, Math.abs(b));
  const coupe = t => String(t).split("=");
  const ecartEq = (t, x) => { const [g, d] = coupe(t); return ev(g, x) - ev(d, x); };
  const racineEq = t => { const c = ecartEq(t, 0), a = ecartEq(t, 1) - c; return a === 0 ? null : -c / a; };
  const droite = t => { const [g, d] = coupe(t); if (g.trim() !== "y") throw new Error("droite"); const b = ev(d, 0); return { m: ev(d, 1) - b, b }; };
  /* écriture à la française */
  const pgcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const dec = (v, n) => { let t = v.toFixed(n == null ? 8 : n); if (n == null && t.includes(".")) t = t.replace(/0+$/, "").replace(/\.$/, ""); if (Number(t) === 0) t = t.replace("-", ""); return t.replace(".", ","); };
  const exactCourt = v => pres(v, Number(v.toFixed(6)), 1e-11);
  function frac(v) { for (let q = 1; q <= 400; q++) { const p = Math.round(v * q); if (pres(p / q, v, 1e-10)) return [p, q]; } return null; }
  const ecr = v => exactCourt(v) ? dec(v) : (() => { const f = frac(v); return f ? (f[1] === 1 ? String(f[0]) : f[0] + "/" + f[1]) : dec(v, 2); })();

  /* ---------- l'oracle : la bonne réponse de l'étape, à partir de l'énoncé seul (et de SES valeurs quand elles sont imposées) ---------- */
  const pointsDe = t => { const o = {}; for (const m of String(t).matchAll(/([A-Z])\(([−-]?\d+)\s*[,;]\s*([−-]?\d+)\)/g)) o[m[1]] = [ev(m[2]), ev(m[3])]; return o; };
  const cotesDe = t => { const o = {}; for (const m of String(t).matchAll(/([A-Z]{2}) = (\d+(?:,\d+)?)/g)) o[m[1]] = ev(m[2]); return o; };
  function abc(en) { const f = x => ecartEq(en, x), c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2; return { a, b, c, d: b * b - 4 * a * c }; }
  /* → { sorte: "nombre"|"mot"|"point"|"droite"|"solution"|"calcul"|"coefs", v } ou null */
  function oracle(e, exo) {
    exo = exo || Q.exo; const en = exo.enonce, id = e.id;
    if (exo.type === "second") {
      const k = abc(en);
      if (id === "coefs") return { sorte: "coefs", v: [k.a, k.b, k.c] };
      const n = k.d > 0 ? 2 : k.d === 0 ? 1 : 0, r = Math.sqrt(k.d);
      return { sorte: "nombre", v: { delta: k.d, nb: n, rac: r, x1: (-k.b + r) / (2 * k.a), x2: (-k.b - r) / (2 * k.a), x0: -k.b / (2 * k.a) }[id] };
    }
    if (exo.type === "affine") {
      const P = pointsDe(en);
      if (exo.modele === "lire") { const c = document.querySelector(".enonce svg .pt circle"); const x = Math.round((Number(c.getAttribute("cx")) - 16) / 24 - 6), y = Math.round(6 - (Number(c.getAttribute("cy")) - 16) / 24); const nom = /de ([A-Z])\./.exec(en)[1]; return id === "x" ? { sorte: "nombre", v: x } : id === "y" ? { sorte: "nombre", v: y } : { sorte: "point", v: [x, y], nom }; }
      if (exo.modele === "placer") return { sorte: "point", v: Object.values(P)[0] };
      let m, b; if (/^m = /.test(en)) { const l = /^m = (.+) et b = (.+)$/.exec(en); m = ev(l[1]); b = ev(l[2]); } else ({ m, b } = droite(en));
      if (id === "m") return { sorte: "nombre", v: m }; if (id === "b") return { sorte: "nombre", v: b };
      if (id === "oy" || id === "t1") return { sorte: "point", v: [0, b] };
      if (id === "t2") return { sorte: "point", v: Math.abs(b + m) <= 6 ? [1, b + m] : [-1, b - m] };
      if (id === "var") return { sorte: "mot", v: m > 0 ? "croissante" : m < 0 ? "décroissante" : "constante" };
      return { sorte: "droite", v: { m, b } };
    }
    if (exo.type === "geo") {
      const P = pointsDe(en);
      if (exo.modele === "axes") { const l = droite(en); return id === "axeY" ? { sorte: "nombre", v: l.b } : { sorte: "solution", v: -l.b / l.m }; }
      if (Object.keys(P).length >= 2) {
        const n = Object.keys(P); P.M = [(P[n[0]][0] + P[n[1]][0]) / 2, (P[n[0]][1] + P[n[1]][1]) / 2];
        let m; if ((m = /^([xy])M$/.exec(id))) return { sorte: "nombre", v: P.M[m[1] === "x" ? 0 : 1] };
        if ((m = /^m([A-Z])([A-Z])$/.exec(id))) return { sorte: "pente", v: (P[m[2]][1] - P[m[1]][1]) / (P[m[2]][0] - P[m[1]][0]) };
        if ((m = /^eq([A-Z])([A-Z])$/.exec(id))) { const k = (P[m[2]][1] - P[m[1]][1]) / (P[m[2]][0] - P[m[1]][0]); return { sorte: "droite", v: { m: k, b: P[m[1]][1] - k * P[m[1]][0] } }; }
        if ((m = /^([A-Z])([A-Z])(2?)$/.exec(id))) { const d = (P[m[2]][0] - P[m[1]][0]) ** 2 + (P[m[2]][1] - P[m[1]][1]) ** 2; return m[3] ? { sorte: "nombre", v: d } : { sorte: "racine", R: d, v: Math.sqrt(d) }; }
      }
      if (["pythagore", "hypotenuse", "triangle"].includes(exo.modele)) {
        const droit = /rectangle en ([A-Z])/.exec(exo.consigne + " " + en)[1], tri = /(?:riangle) ([A-Z]{3})/.exec(en + " " + exo.consigne), hyp = tri ? [...tri[1]].filter(c => c !== droit).sort().join("") : null;
        if (id === "h") return { sorte: "mot", v: hyp };
        const c = cotesDe(en), but = /Calcule ([A-Z]{2})/.exec(exo.consigne)[1], vals = Object.entries(c), H = hyp || [...new Set(Object.keys(c).concat(but).join(""))].filter(z => z !== droit).sort().join("");
        const v2 = [...but].sort().join("") === H ? vals.reduce((t, [, v]) => t + v * v, 0) : Math.abs(vals[0][1] ** 2 - vals[1][1] ** 2);
        return id === "p2" ? { sorte: "nombre", v: v2 } : { sorte: "racine", R: v2, v: Math.sqrt(v2), cent: exo.modele === "triangle" };
      }
      if (exo.modele === "delta") { const l = /a = (.+) ; b = (.+) ; c = (.+)$/.exec(en), a = ev(l[1]), b = ev(l[2]), c = ev(l[3]); return { sorte: "nombre", v: b * b - 4 * a * c }; }
      if (exo.modele === "bequ") return { sorte: "fraction", v: racineEq(en), forme: "solution" };
      if (exo.modele === "bfrac") { const v = ev(en); return { sorte: "fraction", v, forme: /décimal/.test(exo.consigne) ? "decimal" : /pente/.test(exo.consigne) ? "pente" : "fraction" }; }
      if (exo.modele === "bsomme" && id === "s") return { sorte: "nombre", v: ev(en.replace(/^√/, "")) };
      if (exo.modele === "bsomme" || exo.modele === "brac") { const R = ev(en.replace(/^√/, "")); return { sorte: "racine", R, v: Math.sqrt(R), cent: /arrondie/.test(exo.consigne) }; }
      if (exo.modele === "bcalc") return { sorte: "nombre", v: ev(en) };
      return null;
    }
    if (exo.type === "trigono") {
      const droit = /rectangle en ([A-Z])/.exec(exo.consigne)[1], tri = /triangle ([A-Z]{3})/.exec(exo.consigne)[1], c = cotesDe(en), ang = /∠([A-Z]) = (\d+)°/.exec(en);
      const X = ang ? ang[1] : (/l'angle ([A-Z])/.exec(en) || /l'angle ([A-Z])/.exec(exo.consigne) || /sin ([A-Z])/.exec(exo.consigne) || /∠([A-Z])/.exec(Q.etapes.map(z => z.nom).join(" ")) || [])[1];
      if (!X) return null;
      const Y = [...tri].find(z => z !== droit && z !== X), nm = (a, b) => [a, b].sort().join(""), N3 = { adj: nm(X, droit), opp: nm(droit, Y), hyp: nm(X, Y) }, R0 = { adj: "adjacent", opp: "opposé", hyp: "hypoténuse" }, role = n => Object.keys(N3).find(k => N3[k] === n), rd = Math.PI / 180;
      if (["hyp", "opp", "adj"].includes(id)) return { sorte: "mot", v: N3[id] };
      if (id === "r1" || id === "r2") return { sorte: "mot", v: R0[role(/ : ([A-Z]{2})$/.exec(e.nom)[1])] };
      const K = Object.keys(c).map(role);
      const cible = /(?:Calcule|calculer) ([A-Z]{2})/.exec(exo.consigne), but = cible ? role(cible[1]) : null;
      const lie = (p, q) => p === "hyp" || q === "hyp" ? ([p, q].includes("opp") ? "sin" : "cos") : "tan";
      if (id === "fn") return { sorte: "mot", v: but ? lie(K[0], but) : lie(K[0], K[1]) };
      const L = {}; for (const [n, v] of Object.entries(c)) L[role(n)] = v;
      let A = ang ? Number(ang[2]) : null;
      if (A == null && K.length >= 2) { A = L.opp && L.adj ? Math.atan(L.opp / L.adj) / rd : L.opp && L.hyp ? Math.asin(L.opp / L.hyp) / rd : Math.acos(L.adj / L.hyp) / rd; }
      if (A != null) { const t = A * rd; if (L.hyp == null) L.hyp = L.opp ? L.opp / Math.sin(t) : L.adj / Math.cos(t); if (L.opp == null) L.opp = L.hyp * Math.sin(t); if (L.adj == null) L.adj = L.hyp * Math.cos(t); }
      const f3 = { sin: L.opp / L.hyp, cos: L.adj / L.hyp, tan: L.opp / L.adj };
      if (f3[id] != null) return { sorte: "rapport", v: f3[id], h: id === "cos" ? L.adj : L.opp, b: id === "tan" ? L.adj : L.hyp };
      const but2 = ["adj", "opp", "hyp"].find(k => k !== but && k !== K[0]);
      const val = { hyc: L.hyp, hy: L.hyp, calc: exo.modele === "angle" ? A : L[but], res: exo.modele === "angle" ? A : L[but], calc2: /aire/.test(exo.consigne) ? L.opp * L.adj / 2 : L[but2], res2: /aire/.test(exo.consigne) ? L.opp * L.adj / 2 : L[but2], autre: 90 - A }[id];
      return { sorte: /^(calc|hyc)/.test(id) ? "calcul" : "arrondi", v: val, angle: exo.modele === "angle" };
    }
    return null;
  }

  /* ---------- l'écran ---------- */
  const box = e => e ? e.getBoundingClientRect() : null;
  const typeEt = () => { const e = Q.etapes[Q.k]; return e ? e.type || Q.exo.type : Q.exo.type; };
  const etapeC = () => Q.etapes[Q.k];
  const texteFb = () => { const f = $("#fb"); return f ? f.innerText || f.textContent : ""; };
  const texteRecopie = () => { const m = document.querySelector("#fb .fb.recopie .mscroll"); return m ? m.textContent : null; };
  let mesurerActif = false, recolterActif = false;
  function dessous(el) { const b = box(el), t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), b.top + b.height / 2); return !!t && (t === el || el.contains(t)); }

  /* I6 : textes. I7 : mise en page. Appelé à CHAQUE état affiché. */
  function controler(quoi) {
    cpt("etats"); cpt("etat:" + quoi);
    const racine = $("#focus").classList.contains("hidden") ? $("#app") : $("#focus");
    const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const t = n.nodeValue; if (!t.trim()) continue;
      if (/undefined|\bNaN\b|\bnull\b|\[object|Infinity|\bfalse\b|\btrue\b/.test(t)) defaut("I6", "texte technique : « " + t.trim().slice(0, 120) + " »");
      if (/<\/?[a-z]+[^>]*>|&(amp|lt|gt|nbsp|quot);/.test(t)) defaut("I6", "balise visible : « " + t.trim().slice(0, 120) + " »");
      if (/\S {2,}\S/.test(t.replace(/\n\s*/g, " ")) && !(n.parentElement.closest(".trous"))) defaut("I6", "double espace : « " + t.trim().slice(0, 120) + " »");
    }
    for (const e of racine.querySelectorAll("h1,h2,h3,p,small,.btn,.etq,.mscroll,.note,.pill,.tag,li")) if (!e.textContent.trim() && !e.querySelector("svg,input")) defaut("I6", "élément vide : " + e.tagName + "." + e.className);
    // récolte des textes, pour les relire (--json) : elle coûte cher, et ne contrôle rien
    if (recolterActif) for (const e of racine.querySelectorAll("h1,h2,h3,p,small,.btn,.linkbtn,.etq,.cons,.titre,.note,.sub,.pill,.tag,summary,li,.formules,label")) {
      if (e.querySelector("p,h3,.btn,li,h2")) continue;
      const t = (e.matches(".etq") && e.querySelector("small") ? [e.firstChild.nodeValue || ""] : [e.textContent]).join("").replace(/\s+/g, " ").trim(); if (!t) continue;
      const g = gabarit(t).replace(/\b[A-Z]{2}\b/g, "XX"); const v = textes.get(g); if (v) v.n++; else textes.set(g, { n: 1, ex: t, ou: (C.gen || C.ecran || "") + (C.niveau || "") + " " + (C.mode || "") + " " + quoi, el: e.tagName.toLowerCase() + (e.className ? "." + String(e.className).split(" ")[0] : ""), parent: e.closest(".fb") ? "fb" : "" });
    }
    messages(racine);
    if (mesurerActif) mesurer(quoi);
  }
  /* Les messages à l'élève : phrases de moins de 15 mots (Q48), pas de « symbole inconnu » pour une touche du clavier (Q36), mots de maths écrits comme il faut (Q30, Q38). */
  const nbMots = p => (p.match(/[A-Za-zÀ-ÿ]{2,}/g) || []).length;      // les nombres et les signes d'une formule ne comptent pas comme des mots
  function messages(racine) {
    for (const e of racine.querySelectorAll(".fb p, .fb h3, .etq small, .etq, .cons")) {
      const t = e.textContent.replace(/\s+/g, " ").trim(); if (!t) continue;
      for (const p of t.split(/(?<=[.!?…]) /)) if (nbMots(p) >= 15) defaut("I6", "phrase de 15 mots ou plus : « " + p + " »");
      const s = /ne connais pas le symbole « (.+?) »/.exec(t); if (s && ($("#clavier") && [...document.querySelectorAll("#clavier button")].some(b => (b.dataset.k || "").trim() === s[1]))) defaut("I4", "la touche « " + s[1] + " » existe, mais l'app dit ne pas la connaître");
      if (/δ|[≈=] \.(\s|$)| et [a-c] et |\((\d+)\) × \(\1\)/.test(t)) defaut("I6", "phrase abîmée : « " + t.slice(0, 140) + " »");
      if (e.matches(".fb p") && /^Mais (?![a-z](?![a-zà-ÿ'’]))/.test(t)) defaut("I6", "phrase qui commence par « Mais » sans rien avant : « " + t.slice(0, 90) + " »");      // R8
      if (e.matches(".fb p") && /^[a-zà-ÿ]{2,}/.test(t) && !/^(sin|cos|tan)\b/.test(t)) defaut("I6", "phrase qui commence par une minuscule : « " + t.slice(0, 90) + " »");
    }
    if (!Q || $("#focus").classList.contains("hidden")) return;
    if (!Q.fini && etapeC() && /^verifie/.test(etapeC().id) && /calcule : −?[\d,]+\.?$/.test(etapeC().consigne)) defaut("I4", "« Vérifie » demande de calculer un côté qui n'a pas de x : « " + etapeC().consigne + " »");      // Q42
    if (Q.trous && !Q.fini) {      // Q44 : une case seule garde le début de la ligne (« MP² = »), et le message ne parle pas d'une ligne gardée
      const e = etapeC(), z = document.querySelector("#trous"), seule = Q.trous.jetons.every(j => j.trou != null || !String(j.fixe).trim());
      if (e.p5 && e.voirPrefixe && e.prefixe && z && !z.textContent.includes(e.prefixe.trim())) defaut("I7", "les cases n'ont plus le début de la ligne « " + e.prefixe + " »");
      if (seule && /reste de ta ligne/.test(texteFb())) defaut("I4", "« Le reste de ta ligne est gardé », mais il ne reste rien");
    }
    if (Q.fini) {                  // Q45 : la copie ne se montre qu'une fois, et les lignes marquées sont au-dessus du texte qui en parle
      const vues = [...document.querySelectorAll("#lignes .ligne.fait")].length, dues = Math.max(Q.acceptees.length, Q.verdict && Q.verdict.lignes ? Q.verdict.lignes.length : 0, Q.libres.length) + 1;
      if (vues > dues) defaut("I6", "ses lignes sont montrées deux fois (" + vues + " pour " + dues + ")");
      const p = [...document.querySelectorAll("#lignes p, #lignes h3")].find(x => /lignes marquées/.test(x.textContent)), m = document.querySelector("#lignes .ligne.ko, #lignes .fb.faux"); if (p && (!m || !(m.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING))) defaut("I6", "« Regarde les lignes marquées » : elles ne sont pas au-dessus");
    }
  }
  const barres = new Set();
  function mesurer(quoi) {
    cpt("mesures");
    const f = (m, p) => defaut("I7", "[" + quoi + "] " + m, p), W = innerWidth, H = innerHeight;
    if (document.documentElement.scrollWidth > W + 1) f("défilement horizontal de la page (" + document.documentElement.scrollWidth + ")");
    const foc = !$("#focus").classList.contains("hidden"), cont = foc ? $("#lignes") : $("#app");
    if (cont && cont.scrollWidth > cont.clientWidth + 1) f("défilement horizontal de " + (foc ? "#lignes" : "#app") + " (" + cont.scrollWidth + " > " + cont.clientWidth + ")");
    const cibles = [...document.querySelectorAll("#barre button, #focus button, #focus summary, #app button, #app summary, #app input, #focus input")].filter(e => { const b = box(e); return b.width > 0 && b.height > 0; });
    for (const e of cibles) { const b = box(e), nom = (e.textContent.trim() || e.getAttribute("aria-label") || e.tagName).slice(0, 28);
      if (b.height < 43.5 || b.width < 43.5) f("cible trop petite « " + nom + " » (" + Math.round(b.width) + " × " + Math.round(b.height) + ")");
      if (b.right > W + 0.5 || b.left < -0.5) f("« " + nom + " » dépasse de l'écran");
      if (e.scrollWidth > e.clientWidth + 2 && e.tagName === "BUTTON" && getComputedStyle(e).overflowX !== "visible") f("texte coupé dans « " + nom + " »"); }
    // une fois par sorte d'écran (exercice, état, énoncé grand ou réduit) : ce test est le plus lent, et la barre ne bouge pas d'une ligne à l'autre
    const ecran = [C.gen, C.niveau, C.ecran, quoi, (document.querySelector(".enonce") || {}).className].join("|"); if (!barres.has(ecran)) { barres.add(ecran); for (const b of document.querySelectorAll("#barre button")) if (!dessous(b)) f("bouton du haut recouvert : " + b.textContent.trim()); }
    if (!foc) return;
    // Q33 : le numéro de l'exercice reste entier, même quand le titre est coupé (l'en-tête entier peut se ranger pendant un message sur un très petit écran)
    const nu = document.querySelector(".xtete .numero"); if (!nu || !/^\d+ sur \d+$/.test(nu.textContent.trim())) f("numéro de l'exercice absent"); else if (box(nu).width && (nu.scrollWidth > nu.clientWidth + 1 || box(nu).right > W + 0.5 || !dessous(nu))) f("numéro de l'exercice coupé ou recouvert");
    // Q35 : a, b, c, x, m sont des lettres de maths : jamais mises en capitales par la feuille de style
    for (const e of document.querySelectorAll("#lignes .etq, .enonce *")) if (getComputedStyle(e).textTransform === "uppercase") { f("lettres de maths en capitales : « " + e.textContent.trim().slice(0, 40) + " »"); break; }
    // Q34 : une formule plus large que sa place doit passer à la ligne, pas se cacher à droite
    for (const m of document.querySelectorAll(".enonce .formules")) if (box(m).height && m.scrollWidth > m.clientWidth + 2 && getComputedStyle(m).overflowX !== "visible") f("formule coupée à droite : « " + m.textContent.trim().slice(0, 60) + " »");
    const ti = document.querySelector(".xtete .titre"); if (ti && ti.scrollWidth > ti.clientWidth + 1) info("I7", "titre coupé par « … » : « " + ti.textContent + " » (" + ti.clientWidth + " px pour " + ti.scrollWidth + ")");
    for (const m of document.querySelectorAll("#lignes .mscroll, .enonce .mscroll")) if (m.scrollWidth > m.clientWidth + 1) defaut("I7", "[" + quoi + "] ligne plus large que l'écran (à faire défiler) : « " + m.textContent + " »", { large: m.scrollWidth, place: m.clientWidth });
    if (Q && Q.fini) { // R11 : sans défiler, il voit le bouton en entier et sa première ligne marquée
      const s = $("#suite"), zb = box($("#lignes")), ko = document.querySelector("#lignes .ligne.ko"); if (!s) return f("pas de bouton suite"); if (!dessous(s)) f("bouton « suite » pas cliquable"); if (box(s).bottom > zb.bottom + 0.5 || box(s).top < zb.top) f("bouton « suite » rogné"); if (ko && (box(ko).top < zb.top - 1 || box(ko).bottom > box(s).top + 1)) f("la première ligne marquée est hors écran"); return; }
    const z = $("#lignes"), a = $("#active"), kb = $("#clavier"); if (!a) return f("aucune étape active");
    const bz = box(z), bas = kb ? box(kb).top : H, ok = kb && kb.querySelector(".ok");
    if (ok && (!dessous(ok) || box(ok).bottom > H + 0.5)) f("touche OK cachée");
    if (kb && box(kb).bottom > H + 1) f("clavier coupé en bas");
    const en = document.querySelector(".enonce"); if (box(en).bottom > bz.top + 1) f("l'énoncé déborde sur la zone de travail");
    const lab = a.querySelector(".etq"), ch = a.querySelector(".saisie input, .trous, .choix, .placer .btn"), petit = lab.querySelector("small");
    const etatVue = () => ({ nom: box(lab).top >= bz.top - 1 && box(lab).bottom <= bas + 1, champ: box(ch).top >= bz.top - 1 && box(ch).bottom <= bas + 1 });
    const v0 = etatVue(), fb = $("#fb").firstElementChild;
    if (!fb) { if (!v0.nom) f("nom de l'étape ou consigne pas visible"); if (!v0.champ) f("case (ou boutons) pas visible"); }
    else {
      const bf = box(fb), vis = Math.max(0, Math.min(bf.bottom, bas) - Math.max(bf.top, bz.top)) / bf.height, place = bas - bz.top;
      if (!v0.champ) (mesurer.sansChamp = mesurer.sansChamp || {})[quoi] = ((mesurer.sansChamp || {})[quoi] || 0) + 1;
      if (vis < 0.99) (mesurer.fbCoupe = mesurer.fbCoupe || {})[quoi] = ((mesurer.fbCoupe || {})[quoi] || 0) + 1;
      // tout le message + la case tiennent-ils ensemble ? (l'élève lit le message et tape)
      const total = bf.bottom - box(ch).top; mesurer.pire = Math.max(mesurer.pire || 0, total - place);
      if (!v0.champ) defaut("I7", "[" + quoi + "] après le message, la case (ou les boutons) n'est plus visible (zone " + Math.round(place) + " px, message " + Math.round(bf.height) + " px)", { visible: Math.round(vis * 100) + " %" });
      if (vis < 0.5) (/^(erreur|recopie|mal-)/.test(quoi) ? defaut : info)("I7", "[" + quoi + "] le message est surtout caché sous le clavier : visible à " + Math.round(vis * 100) + " %", { zone: Math.round(place), message: Math.round(bf.height) });
      const lr = fb.querySelector(".modele .mscroll");
      if (lr) { const b = box(lr); if (b.top < bz.top - 1 || b.bottom > bas + 1) f("la ligne à recopier n'est pas à l'écran avec la case (il faut défiler)"); if (b.bottom - box(ch).top > place) f("la ligne à recopier et la case ne tiennent pas ensemble à l'écran (" + Math.round(b.bottom - box(ch).top) + " px pour " + Math.round(place) + ")"); }
      // il tape une touche : la case revient-elle ?
      const c = champActif && champActif();
      if (kb && c && !v0.champ) { const sauve = c.value, st = z.scrollTop; touche("1"); const v1 = etatVue(); c.value = sauve; if (c.id === "champ") Q.brouillon = sauve; else lireTrous(); if (!v1.champ) f("il tape à l'aveugle : après le message, la case reste cachée pendant la frappe", { zone: Math.round(place), message: Math.round(bf.height) }); z.scrollTop = st; }
      // en faisant défiler, atteint-on tout le message ?
      // et pendant qu'il lit la fin, la case (ou les boutons) reste collée en haut
      const st = z.scrollTop, co = a.querySelector(".colle"); z.scrollTop = 1e6; if (box(fb).bottom > bas + 1) f("bas du message inatteignable"); if (kb && Q.fb.t !== "bon" && vis < 0.99 && co.offsetHeight <= place * .6 && !etatVue().champ) f("en lisant la fin du message, la case disparaît"); z.scrollTop = st;
    }
    // P12 et P13 sans aide (série seul, examen, jumeau) : pas de formule à l'écran (D115, D123)
    if (Q.mode === "controle" && /^P1[23]$/.test(C.palier) && [...document.querySelectorAll(".formules")].some(x => box(x).height)) f("formules visibles sans aide");
    const tri = en.querySelector("svg.tri"), rep = en.querySelector("svg.repere");
    if (tri) { if (box(tri).height < 79.5) f("triangle trop petit (" + Math.round(box(tri).height) + ")"); for (const t of tri.querySelectorAll("text")) if (t.textContent.trim() && box(t).height < 10.5) { f("lettres du triangle trop petites (" + box(t).height.toFixed(1) + ")"); break; } }
    if (tri) etiquettesLibres(tri, f);
    // Q21 : le repère est la question. Des nombres d'au moins 8 px et des carreaux d'au moins 12 px, au pire (320 px de large, avec un message) ; avant : 5 et 9
    const repere = rep || document.querySelector("#active svg.repere"); if (repere) { const t = repere.querySelector(".grad text"), u = box(repere).width / 320 * 24, h = t ? parseFloat(getComputedStyle(t).fontSize) * u / 24 : 99;      // la taille du texte, et non sa boîte : le moteur Safari arrondit les boîtes au pixel
      if (h < 7.9) f("nombres du repère illisibles (" + h.toFixed(1) + " px)"); if (u < 12) f("carreaux du repère trop petits (" + u.toFixed(1) + " px)"); }
    // R7 : le repère à toucher est entier, message ou pas : le point à placer peut être sur son bord
    const aT = a.querySelector("svg[data-repere]"); if (aT && (box(aT).top < bz.top - 1 || box(aT).bottom > bas + 1)) f("le repère à toucher est coupé (" + Math.round(Math.max(bz.top - box(aT).top, box(aT).bottom - bas)) + " px)");
    consigneUtile(f);
  }
  /* Q5, Q29 : clavier ouvert, la consigne de l'énoncé se range. Ce qu'elle a d'indispensable doit être redit par l'étape. */
  function consigneUtile(f) {
    const c = document.querySelector(".enonce .cons"); if (!c || box(c).height) return;
    const vu = ($("#active").innerText + " " + document.querySelector(".enonce").innerText).toLowerCase(), e = etapeC(), dit = c.textContent.toLowerCase();
    for (const m of ["la plus grande", "la plus petite"]) if (dit.includes(m) && !vu.includes(m)) f("consigne utile cachée : « " + m + " solution »");
    // une fraction exacte est acceptée aussi (12/20 ≈ …) : rien à dire. En P5, un √Δ non entier vient toujours d'une faute à lui : en parler, sans aide, la dénoncerait avant la fin.
    if (e && /≈/.test(String(e.attendu)) && !/\//.test(e.attendu) && Q.exo.type !== "second" && e.type !== "choix" && !/centième|arrond|2 chiffres/.test(vu)) f("l'arrondi est demandé, mais ce n'est écrit nulle part à l'écran (étape " + e.id + ")");
    if (/simplifi/.test(dit) && Q.exo.type === "geo" && /^B1$/.test(C.palier) && !/simplif|décimal|centième/.test(vu)) f("consigne utile cachée : simplifier");
  }
  /* Q47 : aucun nom, aucune longueur, aucun degré ne touche un trait du triangle ni l'arc. L'encre d'un texte occupe environ 72 % de sa taille, au-dessus de la ligne de base. */
  const dessins = new Set();
  function etiquettesLibres(tri, f) {
    const cle = tri.outerHTML + parseFloat(getComputedStyle(tri.querySelector("text")).fontSize); if (dessins.has(cle)) return; dessins.add(cle); cpt("triangles-mesures");
    for (const p of tri.querySelectorAll("path")) { const L = p.getTotalLength(), pts = []; for (let i = 0; i <= 240; i++) pts.push(p.getPointAtLength(L * i / 240));
      for (const t of tri.querySelectorAll("text")) { const b = t.getBBox(), y = Number(t.getAttribute("y")), fs = parseFloat(getComputedStyle(t).fontSize); if (!t.textContent.trim()) continue; if (pts.some(q => q.x > b.x + 1 && q.x < b.x + b.width - 1 && q.y > y - fs * .72 && q.y < y)) f("« " + t.textContent + " » touche " + (p.getAttribute("class") === "arc" ? "l'arc" : "un trait") + " du triangle"); } }
  }

  /* ---------- actions de l'élève ---------- */
  function fermerRouvrir(quoi) {
    const ph = () => ({ k: Q.k, etape: (etapeC() || {}).id, acc: Q.acceptees.map(a => a.nom + ":" + a.texte).join("|"), essais: Q.essais, indice: Q.indice, libres: Q.libres.join("|"), recopie: Q.recopie, prev: Q.prev ? ecrireLigne(typeEtape(etapeC()), Q.prev) : null, attendu: etapeC() ? etapeC().attendu : null,
      trous: Q.trous ? Q.trous.jetons.map(j => j.fixe != null ? j.fixe : "□").join("") + "/" + (Q.trous.fautes || []).join() + "/" + (Q.trous.valeurs || []).join() : null, p5: JSON.stringify(Q.p5), fb: texteFb().replace(/\s+/g, " ").trim(), journal: Q.journal.length, i: X.i, n: X.exos.length });
    const a = ph(); cpt("reprises");
    try { Q = null; X = null; aller("accueil"); reprendre(); } catch (e) { defaut("I8", "« Reprendre » plante : " + e.message, { quoi }); return false; }
    if (!Q) { defaut("I8", "« Reprendre » ne rouvre pas l'exercice", { quoi }); return false; }
    const b = ph();
    for (const k of ["k", "etape", "acc", "essais", "indice", "libres", "recopie", "prev", "attendu", "trous", "journal", "i", "n"]) if (a[k] !== b[k]) defaut("I8", "après « Reprendre », " + k + " a changé : « " + a[k] + " » → « " + b[k] + " »", { quoi });
    if (a.p5 !== b.p5) defaut("I8", "ses valeurs (p5) ont changé après « Reprendre »", { a: a.p5, b: b.p5 });
    // Q27 : une explication, un indice, une ligne à recopier reviennent mot pour mot. Un bravo (« Signes bien lus ») ou un message de saisie non comptée peut disparaître : il ne sert plus.
    if (a.fb !== b.fb) (/^(erreur|indice|recopie|mal-)/.test(quoi) ? defaut : info)("I8", "[" + quoi + "] message perdu ou changé après « Reprendre » : « " + a.fb.slice(0, 90) + " » → « " + b.fb.slice(0, 90) + " »");
    controler("reprise:" + quoi); return true;
  }
  /* Tape une réponse comme l'élève : champ, cases, bouton de choix ou toucher du repère. Rend l'état obtenu. */
  function jouer(t) {
    const e = etapeC(); trace.push((e ? e.id : "?") + " ← " + (Array.isArray(t) ? t.join(" | ") : t));
    const n0 = Q.journal.length, l0 = Q.libres.length;
    if (Q.trous) { const cs = [...document.querySelectorAll("input.trou")]; const l = Array.isArray(t) ? t : [t]; cs.forEach((c, i) => { c.value = l[i] == null ? "" : l[i]; c.dispatchEvent(new Event("input", { bubbles: true })); }); validerLigne(); }
    else if (e && e.type === "placer" && Q.mode !== "seul") {
      const svg = document.querySelector("svg[data-repere]"), b = box(svg), [x, y] = t, px = b.left + (16 + (x + 6) * 24) / 320 * b.width, py = b.top + (16 + (6 - y) * 24) / 320 * b.height;
      const vraiL = svg.clientLeft; svg.dispatchEvent(new PointerEvent("pointerdown", { clientX: px + vraiL * 0, clientY: py, bubbles: true, cancelable: true }));
      if (!Q.candidat || Q.candidat.x !== x || Q.candidat.y !== y) defaut("I7", "toucher (" + x + " ; " + y + ") place " + JSON.stringify(Q.candidat), { cote: b.width });
      document.querySelector(".placer .btn").click();
    }
    else if (e && e.type === "choix") { const bt = [...document.querySelectorAll("#active .choix .btn")].find(z => z.textContent === t); if (!bt) { defaut("I3", "bouton « " + t + " » absent des choix"); return "erreur"; } bt.click(); }
    else { const c = $("#champ"); if (!c) { defaut("I3", "aucun champ pour répondre"); return "erreur"; } c.value = t; c.dispatchEvent(new Event("input", { bubbles: true })); validerLigne(); }
    cpt("saisies");
    if (Q.fini) return "fini";
    const f = Q.fb && Q.fb.t, j = Q.journal[Q.journal.length - 1];
    if (Q.libres.length > l0) return "ligne";
    if (Q.journal.length === n0) return f === "lecture" ? "lecture" : f === "info" ? "info" : "rien";
    return j.juste === false ? "faux" : j.incomplet || j.statut === "incomplet" ? "incomplet" : "juste";
  }

  /* ---------- la bonne ligne de l'étape en cours, écrite comme l'élève ---------- */
  function bonneOracle(e, o) {
    if (o.sorte === "coefs") return o.v.map(ecr);
    if (o.sorte === "mot") return o.v;
    if (o.sorte === "point") return e.type === "placer" ? o.v : (o.nom || "") + "(" + ecr(o.v[0]) + " ; " + ecr(o.v[1]) + ")";
    if (o.sorte === "droite") return "y = " + (o.v.m === 0 ? "" : (o.v.m === 1 ? "x" : o.v.m === -1 ? "-x" : (exactCourt(o.v.m) ? ecr(o.v.m) : "(" + ecr(o.v.m) + ")") + "x")) + (o.v.b === 0 && o.v.m !== 0 ? "" : o.v.m === 0 ? ecr(o.v.b) : o.v.b < 0 ? " - " + ecr(-o.v.b) : " + " + ecr(o.v.b));
    if (o.sorte === "solution") return "x = " + ecr(o.v);
    if (o.sorte === "racine") return Number.isInteger(o.v) ? String(o.v) : dec(o.v, 2);
    if (o.sorte === "fraction") { const f = frac(o.v); return o.forme === "decimal" ? (exactCourt(o.v) ? dec(o.v) : dec(o.v, 2)) : f[1] === 1 ? String(f[0]) : f[0] + "/" + f[1]; }
    if (o.sorte === "arrondi") return pres(o.v, Number(o.v.toFixed(2)), 1e-10) ? dec(Number(o.v.toFixed(2))) : dec(o.v, 2);
    if (o.sorte === "rapport") return exactCourt(o.v) ? dec(o.v) : ecr(o.h) + "/" + ecr(o.b);
    if (o.sorte === "calcul") return null;
    return ecr(o.v);
  }
  /* la ligne du moteur, pour les étapes de forme (développer, réduire…) et les lignes de calcul de trigo */
  function bonneMoteur(e) {
    const t = e.type || Q.exo.type;
    if (e.trig && e.sorte === "calc") return e.attendu.slice(e.prefixe.length);
    if (t === "equation") return E.ecrireEquation(T.prochaine(Q.prev, e.forme));
    if (t === "expression") return E.ecrireCote(T.attenduExpr(Q.prev, e.forme));
    if (e.p5) return e.attendu.slice(e.attendu.startsWith(e.prefixe || "") ? (e.prefixe || "").length : 0);
    return N.prochaine(Q.prev, e.forme);
  }
  /* Réponse juste à partir de SON état (après une erreur) : ce que l'app attend ; sinon l'oracle. */
  function bonne(deviee) {
    const e = etapeC(); if (!e) return null;
    if (deviee) { if (e.id === "coefs") { return ["a", "b", "c"].map(k => MM.F(Q.p5[k]).texte()); } if (e.type === "placer") { const m = /\(\s*([−-]?\d+)\s*[;,]\s*([−-]?\d+)\s*\)/.exec(e.attendu); return [ev(m[1]), ev(m[2])]; } if (e.type === "choix" || e.type === "point") return e.attendu; return bonneMoteur(e); }
    let o = null; try { o = oracle(e); } catch (x) { info("robot", "oracle : " + x.message); }
    if (o) { const t = bonneOracle(e, o); if (t != null) return t; }
    return e.type === "choix" || e.type === "point" ? e.attendu : bonneMoteur(e);
  }

  /* I2 : une ligne acceptée est-elle vraiment juste ? Jugée par le lecteur indépendant. */
  function verifierJuste(avantTexte, saisie, e) {
    const type = e.type || Q.exo.type;
    try {
      if (type === "equation" && avantTexte) { const r0 = racineEq(avantTexte), r1 = racineEq(saisie); if (r0 == null || r1 == null || !pres(r0, r1)) defaut("I2", "ligne acceptée mais fausse : « " + avantTexte + " » puis « " + saisie + " »"); }
      else if (type === "expression" && avantTexte) { for (const x of [0, 1, 2.5, -3]) if (!pres(ev(avantTexte, x), ev(saisie, x))) { defaut("I2", "expression acceptée mais fausse : « " + avantTexte + " » puis « " + saisie + " »"); break; } }
      else if (type === "nombre" && avantTexte && !e.p5) { if (!pres(ev(avantTexte), ev(saisie))) defaut("I2", "calcul accepté mais faux : « " + avantTexte + " » puis « " + saisie + " »"); }
    } catch (x) { info("robot", "vérification : " + x.message + " / " + saisie); }
  }

  /* ---------- les lignes fausses à essayer à l'étape en cours ---------- */
  function fausses(e, rnd) {
    const out = [], vu = new Set(), aj = (t, code) => { if (typeof t === "string") t = t.replace(/(^|[^\d,])[-−]0(?![\d,])/g, "$10"); const k = JSON.stringify(t); if (t != null && t !== e.attendu && (e.prefixe || "") + t !== e.attendu && !vu.has(k)) { vu.add(k); out.push({ t, code: code || null }); } };
    const exo = Q.exo, type = e.type || exo.type, err = exo.erreurs || {};
    if (e.id === "coefs") {
      const b = oracle(e).v; for (const [code, l] of Object.entries(err)) for (const k of l) { const m = /^coefs\.([abc]):(.+)$/.exec(k); if (m) { const c = b.map(ecr); c["abc".indexOf(m[1])] = MM.F(m[2]).texte(); aj(c, code); } }
      if (b[1] !== b[2]) aj([ecr(b[0]), ecr(b[2]), ecr(b[1])]); aj([ecr(b[0]) + "x²", ecr(b[1]), ecr(b[2])]); aj([ecr(b[0]), ecr(b[1]) + "x", ecr(b[2])]); aj(["7", "7", "77"]); aj(b.map(v => ecr(-v)), "ABC-SIG"); return out;
    }
    if (e.type === "choix") { for (const c of e.choix) if (c !== oracle(e).v) { const code = Object.keys(err).find(k => err[k].includes(e.id + ":" + c)); aj(c, code); } return out; }
    if (e.type === "placer") { const [x, y] = oracle(e).v, d = p => p.every(v => Math.abs(v) <= 6); for (const [p, code] of [[[y, x], "XY-INV"], [[-x, y]], [[x, -y]], [[-x, -y]], [[x === 6 ? 5 : x + 1, y]], [[-6, 6]], [[5, -3]]]) { if (!d(p) || (p[0] === x && p[1] === y)) continue; if (e.id === "t2") { const l = droite(exo.enonce); if (Math.abs(l.m * p[0] + l.b - p[1]) < 1e-9) continue; } aj(p.map(v => v || 0), e.id === "t2" ? null : code); } return out; }
    if (e.p5) {
      for (const [code, l] of Object.entries(err)) for (const k of l) { if (!k.startsWith(e.id + ":")) continue; const v = k.slice(e.id.length + 1); let t = v, m;
        if (e.type === "point") { m = /^\((.+);(.+)\)$/.exec(v); t = "(" + m[1] + " ; " + m[2] + ")"; } else if (e.id === "eq") { m = /^(.+)x\+(.+)$/.exec(v); t = "y = " + m[1] + "x " + (m[2][0] === "-" ? "- " + m[2].slice(1) : "+ " + m[2]); } aj(t.replace(/-/g, "−"), code); }
      const o = oracle(e);
      if (e.type === "point") { const [x, y] = o.v; aj("(" + ecr(x + 1) + " ; " + ecr(y) + ")"); aj("(" + ecr(x) + " ; " + ecr(-y) + ")"); aj("(9 ; 9)"); }
      else if (e.type === "droite") { const { m, b } = o.v, d = (p, q) => "y = " + (exactCourt(p) ? ecr(p) : "(" + ecr(p) + ")") + "x " + (q < 0 ? "- " + ecr(-q) : "+ " + ecr(q)); aj(d(m, b + 1)); aj(d(-m, b)); aj(d(m + 1, b)); aj(d(m, -b)); aj(d(b || 3, m)); aj("y = 77"); if (e.id !== "eq0" && e.id !== "eq") { aj("y - 1 = 5(x - 9)"); } }
      else if (e.sorte === "axeX") { const l = droite(exo.enonce); aj("x = " + ecr(l.b), "AXE-INV"); aj("x = " + ecr(-o.v)); aj("x = " + ecr(l.m)); aj("0 = " + ecr(-l.m) + "x + " + ecr(l.b)); aj("x = " + ecr(-l.m / l.b), "DIV-INV"); }
      else if (e.sorte === "calc") { const x = String(e.attendu.slice(e.prefixe.length)); aj(x.replace("sin", "cos").replace(/^(.*)$/, x.includes("sin") ? "$1" : x.replace("cos", "sin").replace("tan", "sin"))); if (/ × /.test(x)) aj(x.replace(" × ", " ÷ ")); aj(x.replace(/\d+/, m => String(Number(m) + 1))); aj(x.replace(/(sin|cos|tan)(⁻¹)?/, "")); aj("12 + 35"); }
      else if (o && typeof o.v === "number" && isFinite(o.v)) {
        const v = o.v; for (const w of [v + 1, -v, v * 2, v / 2, v * 10, v + 10, v - 0.1, 9999]) if (!pres(w, v)) aj(o.sorte === "arrondi" || o.sorte === "racine" ? dec(w, Number.isInteger(w) ? 0 : 2) : ecr(w));
        if (o.sorte === "racine") { aj(ecr(o.R), "RAC-OUB"); aj("√" + ecr(o.R + 1)); }
        if (e.multi) { const d = MM.geo && e.geo ? GEO.departEtape(e, Q.p5, exo) : S2.departEtape(e, Q.p5); if (d) { aj(d + " + 1"); const s = d.replace(/\d+/, m => String(Number(m) + 1)); aj(s); } }
      }
      // écarte ce qui vaut quand même la bonne réponse (point (0 ; 0), « 5 × 0 − 20 », « y = −2x + 0 »…)
      return out.filter(k => { try { if (e.type === "point") { const [x, y] = o.v, m = /\((.+?) ?; ?(.+)\)/.exec(k.t); return !(pres(ev(m[1]), x) && pres(ev(m[2]), y)); } if (e.type === "droite") { const l = droite(k.t); return !(pres(l.m, o.v.m) && pres(l.b, o.v.b)); } if (/^x[12]$/.test(e.id)) { const z = abc(exo.enonce), r = Math.sqrt(z.d); if (pres(ev(k.t), (-z.b + r) / (2 * z.a)) || pres(ev(k.t), (-z.b - r) / (2 * z.a))) return false; } if (typeof o.v === "number" && !["calcul"].includes(o.sorte)) return !pres(ev(String(k.t).replace(/^x = /, "")), o.v); } catch (z) { } return true; });
    }
    const f = e.forme || "nombre";
    if (type === "equation") {
      const st = T.ORDRE.indexOf(f); for (const c of D.candidats(Q.prev)) if (c.stade === st || (f === "solution" && c.stade === 3)) aj(E.ecrireEquation(f === "regroupe" ? T.reduire(c.eq) : c.eq), c.code);
      const b = E.ecrireEquation(T.prochaine(Q.prev, f)); aj(b + " + 1"); aj(b.replace(/(\d+)(?!.*\d)/, m => String(Number(m) + 3))); aj(b.replace(/^−?/, z => z ? "" : "−")); aj("x = 99"); aj("3x + 7 = 50");
    } else if (type === "expression") {
      for (const c of D.candidatsExpression(Q.prev)) if (c.stade === (f === "developpe" ? 0 : 1)) aj(E.ecrireCote(f === "reduit" ? T.redCote(c.termes) : c.termes), c.code);
      const b = E.ecrireCote(T.attenduExpr(Q.prev, f)); aj(b + " + 1"); aj(b.replace(/(\d+)(?!.*\d)/, m => String(Number(m) + 3))); aj("99x"); aj("5"); aj(b.replace(/ [+−] [^+−]*$/, ""));
    } else {
      const v0 = N.valeur(Q.prev); if (f === "nombre") for (const c of N.candidats(Q.prev)) aj(c.valeur.texte(), c.code);
      const b = N.prochaine(Q.prev, f); if (f === "nombre") { for (const d of [1, -1, 10]) aj(v0.plus(d).texte()); aj("9999"); } else { aj(b + " + 1"); aj(b.replace(/(\d+)(?!.*\d)/, m => String(Number(m) + 3))); aj(b.replace(/^−?/, z => z ? "" : "−")); aj(v0.plus(1).texte()); aj(b.replace(/ [+−] \d+$/, "")); }
    }
    // écarte ce qui serait juste (jugé par le lecteur indépendant)
    const av = type === "equation" ? E.ecrireEquation(Q.prev) : type === "expression" ? E.ecrireCote(Q.prev) : N.ecrire(Q.prev);
    return out.filter(k => { try { if (type === "equation") { const a = racineEq(av), b = racineEq(k.t); return a == null || b == null || !pres(a, b); } if (type === "expression") return [0, 1, 2.5, -3].some(x => !pres(ev(av, x), ev(k.t, x))); return !pres(ev(av), ev(k.t)); } catch (z) { return true; } });
  }

  /* I4 : le message ne donne pas la valeur juste (D50). */
  function pasDeReponse(e, saisie, quoi) {
    if (Q.recopie || !Q.fb || Q.fb.t === "recopie") return;
    let o = null; try { o = e.p5 ? oracle(e) : null; } catch (z) { }
    // « un carré, c'est un nombre fois lui-même, pas fois 2 : 4² = 4 × 4, pas 4 × 2 » : ce 2 est dans la règle, quel que soit l'exercice ; il ne donne pas une réponse qui vaudrait 2 par hasard
    // un nombre déjà écrit sur sa copie, ou donné avant l'étape en semi-guidé (√Δ = 4, puis « (12 − 4) ÷ 2 ne fait pas 5 », alors que x₁ = 4) n'apprend rien non plus
    // de même, le 4 de b² − 4ac (« D'abord 4 × 1 × 24 ») et le 2 de 2a sont dans la formule ; un message qui donnerait la réponse dirait « = 4 », et reste vu
    const t = texteFb().replace(/pas fois 2\b|, pas \S+ × 2\b|\b[42](?= × |ac?\b)/g, ""), av = (Q.prev ? ecrireLigne(typeEtape(e), Q.prev) : "") + " " + Q.acceptees.map(a => a.texte).join(" ") + " " + (Q.p5 ? ["a", "b", "c", "delta", "rac"].map(k => Q.p5[k] == null ? "" : N.ecrire(E.arbre(MM.F(Q.p5[k]).texte()))).join(" ") : "") + " " + Q.exo.enonce + " " + (Array.isArray(saisie) ? saisie.join(" ") : saisie) + " " + e.consigne;
    let but = null;
    if (o && ["nombre", "pente", "racine", "fraction", "arrondi", "rapport"].includes(o.sorte)) but = bonneOracle(e, o);
    else if (!e.p5 && e.forme === "nombre" && Q.exo.type === "nombre") but = N.valeur(Q.prev).texte();
    else if (!e.p5 && e.forme === "solution") { but = racineEq(E.ecrireEquation(Q.prev)); but = but == null ? null : ecr(but); }
    if (but == null || String(but).replace(/[−-]/, "").length < 1) return;
    but = String(but).replace(/-/g, "−"); const nb = s => (s.match(/−?\d+(?:,\d+)?(?:\/\d+)?/g) || []);
    if (nb(t).includes(but) && !nb(av.replace(/-/g, "−").replace(/− (?=\d)/g, "−")).includes(but) && !(["1", "2", "3"].includes(but) && !/vaut|cache|= /.test(t))) defaut("I4", "[" + quoi + "] le message contient la bonne valeur " + but + " : « " + t.replace(/\s+/g, " ").slice(0, 260) + " »");
  }

  /* ---------- un exercice, un comportement ---------- */
  function ouvrir(c) {
    C = c; trace = [];
    X = { palier: c.palier, section: c.section, mode: MODE_SECTION[c.section], exos: [Object.assign({ gen: c.gen, niveau: c.niveau, graine: c.graine, notion: null }, c.jumeau ? { jumeau: true } : {}), { gen: c.gen, niveau: c.niveau, graine: c.graine + 1000, notion: null }], i: 0, resultats: [], lecon: null, fiche: null };
    if (c.salir) ecrireApp({ eleve: { reprise: c.salir } });
    ouvrirExo(null); cpt("exercices");
    if (vue !== "exo") { defaut("I3", "l'exercice ne s'ouvre pas : " + ($("#toast").textContent)); return false; }
    controler("ouverture"); return true;
  }
  const tentatives = () => window.__ops.filter(o => /tentatives/.test(o.chemin)).map(o => o.donnees);
  function finir(attendu) {
    controler("fini");
    if (!$("#suite")) defaut("I3", "exercice fini sans bouton pour continuer");
    const t = tentatives().pop();
    if (attendu.nbErreurs != null && t.nbErreurs !== attendu.nbErreurs) defaut("I5", "nombre d'erreurs enregistré : " + t.nbErreurs + ", erreurs faites : " + attendu.nbErreurs);
    if (attendu.points != null && t.points !== attendu.points) defaut("I5", "points : " + t.points + " sur " + t.total + ", attendu " + attendu.points + (attendu.quoi ? " (" + attendu.quoi + ")" : ""));
    if (attendu.plein && t.points != null && t.points !== t.total) defaut("I5", "tout juste mais " + t.points + " sur " + t.total);
    if (attendu.plein && !t.juste) defaut("I5", "tout juste mais exercice noté « pas juste »");
    if (attendu.nul && t.points !== 0) defaut("I5", "tout faux mais " + t.points + " sur " + t.total);
    return t;
  }
  const seulLibre = () => Q.mode === "seul" || Q.mode === "diag";
  /* lignes d'une démarche libre, écrites comme au corrigé */
  function lignesLibres() { return Q.mode === "diag" ? [Q.exo.type === "second" ? "x = " + ecr((() => { const k = abc(Q.exo.enonce), r = Math.sqrt(k.d), s = [(-k.b + r) / (2 * k.a), (-k.b - r) / (2 * k.a)]; return /plus grande/.test(Q.exo.consigne) ? Math.max(...s) : Math.min(...s); })()) : Q.exo.type === "equation" ? "x = " + ecr(racineEq(Q.exo.enonce)) : Q.exo.type === "nombre" ? ecr(ev(Q.exo.enonce)) : Q.exo.reponse] : Q.exo.corrige.map(l => l.ligne.replace(/^(x = [^=]+) = .*$/, "$1")); }

  /* fait avancer toute la suite de façon juste ; rend false si bloqué */
  function toutJuste(deviee, max) {
    for (let g = 0; g < (max || 40) && !Q.fini; g++) {
      if (seulLibre()) { const l = Q.exo.corrige.map(x => x.ligne), t = lignesLibres()[Q.libres.length] || lignesLibres().slice(-1)[0]; const r = jouer(t); controler("juste"); if (r === "lecture" || r === "rien") { defaut("I1", "ligne du corrigé illisible en mode seul : « " + t + " » → " + texteFb().slice(0, 100)); return false; } continue; }
      const e = etapeC(), av = Q.prev && !e.p5 ? ecrireLigne(typeEtape(e), Q.prev) : null, t = Q.trous && !Q.trous.coefs ? null : bonne(deviee);
      if (t == null) { defaut("I3", "robot : pas de bonne réponse à l'étape " + e.id); return false; }
      const r = jouer(t);
      if (r === "faux") { defaut("I2", "réponse juste comptée fausse à l'étape " + e.id + " : « " + (Array.isArray(t) ? t.join(" ; ") : t) + " » (énoncé « " + Q.exo.enonce + " », attendu par l'app « " + e.attendu + " »)"); return false; }
      if (r === "lecture" || r === "rien" || r === "info") { defaut("I3", "réponse juste refusée (" + r + ") à l'étape " + e.id + " : « " + t + " » → " + texteFb().replace(/\s+/g, " ").slice(0, 140)); return false; }
      verifierJuste(av, t, e); controler("juste");
      if (Q.k === 0 && g > 20) break;
    }
    if (!Q.fini) { defaut("I3", "exercice jamais fini en répondant juste (étape " + (Q.k + 1) + ")"); return false; }
    return true;
  }
  /* avance jusqu'à l'étape k en répondant juste */
  function jusqua(k) { for (let g = 0; g < 40 && !Q.fini && Q.k < k; g++) { const r = jouer(bonne()); if (r !== "juste" && r !== "incomplet") return false; } return !Q.fini && Q.k === k; }

  /* Les cases à trous, remplies juste : le jeton « attendu » recalculé pour cette ligne. */
  function remplirTrous(et, prevT, curT) {
    const type = et.type || Q.exo.type; let cur; try { cur = lireLigne(type, curT); } catch (x) { return null; }
    const t = A.aTrous(type, Q.prev, cur, et.multi ? null : et.forme); return t.jetons.filter(j => j.trou != null).map(j => j.attendu);
  }

  /* L'échelle d'aide à une étape : 5 lignes fausses (les mêmes, ou variées), puis la ligne montrée, recopiée telle quelle. */
  function echelle(k, liste, opt) {
    const e = etapeC(), id = e.id; let nb = 0; const vusFb = [];
    for (let n = 1; n <= 5; n++) {
      const f = liste[(n - 1) % liste.length], enTrous = Q.trous && !Q.trous.coefs;
      const avantT = Q.prev && !e.trig && !e.aff ? ecrireLigne(typeEtape(e), Q.prev) : null;
      let r;
      if (enTrous) { // 4e aide affichée : il se trompe encore dans les cases
        const cs = [...document.querySelectorAll("input.trou")]; const faux1 = e.id === "nb" ? (e.attendu === "2" ? "1" : "2") : "77"; r = jouer(cs.map(c => c.dataset.sorte === "signe" ? "+" : faux1));
        if (r === "lecture") { controler("trous-illisible"); r = jouer(cs.map(c => c.dataset.sorte === "signe" ? "−" : "78")); }
      } else r = jouer(f.t);
      if (r === "lecture") { if (n === 1) return { rejouer: true, illisible: true, message: texteFb() }; controler("illisible"); continue; }
      if (r !== "faux") { // la ligne « fausse » a été acceptée : est-elle vraiment fausse ?
        if (n === 1) return { accepte: true, r, t: f.t };
        if (enTrous) { cpt("trous-justes-par-hasard"); return { nb, juste: true }; }
        return { accepte: true, r, t: f.t, nb }; }
      nb++; const ma = A.marche(n), j = Q.journal[Q.journal.length - 1];
      cpt("marche" + ma + ":" + (Q.fb ? Q.fb.t : "?"));
      if (j.marche !== ma) defaut("I3", "marche d'aide " + j.marche + " à l'erreur " + n + ", attendu " + ma);
      if (n === 1 && f.code && j.code !== f.code) info("I4", "code " + j.code + " au lieu de " + f.code + " pour « " + f.t + " »");
      if (Q.fb && Q.fb.t === "faux") { const x = texteFb().replace(/\s+/g, " ").trim(); if (n === 2 && x.replace("Autre façon de voir. ", "") === vusFb[vusFb.length - 1]) defaut("I4", "la 2e explication est la même que la 1re : « " + x.slice(0, 160) + " »"); vusFb.push(x); }
      controler("erreur" + n + ":" + (Q.fb ? Q.fb.t : "?")); pasDeReponse(e, f.t, "erreur " + n);
      if (opt.reprise) { if (!fermerRouvrir("erreur" + n)) return { bloque: true }; }
      if (Q.trous && !Q.trous.coefs && opt.trousJustes) {
        const rep = remplirTrous(e, avantT, f.t); if (rep) { const r2 = jouer(rep); if (r2 !== "juste" && r2 !== "incomplet" && r2 !== "fini") { defaut("I1", "cases remplies juste mais refusées (" + r2 + ") : " + JSON.stringify(rep) + " dans « " + (trace.slice(-2)[0]) + " » → " + texteFb().replace(/\s+/g, " ").slice(0, 160)); } else { cpt("trous-justes"); controler("trous-justes"); return { nb, juste: true }; } } }
      if (Q.recopie) {
        const montre = e.id === "coefs" ? Q.recopie : texteRecopie(); if (!montre) { defaut("I3", "ligne à recopier annoncée mais pas affichée"); return { bloque: true }; }
        if (opt.reprise && !fermerRouvrir("recopie")) return { bloque: true };
        // d'abord une mauvaise copie : l'app doit le dire sans bloquer
        if (opt.malCopier) { const r3 = jouer(f.t); if (r3 === "faux") nb++; controler("mal-recopiee"); }
        let t = montre; if (e.id === "coefs") t = /a = (.+) ; b = (.+) ; c = (.+)/.exec(montre).slice(1); else if (e.type === "placer") { const m = /\(\s*([−-]?\d+)\s*[;,]\s*([−-]?\d+)\s*\)/.exec(montre); t = [ev(m[1]), ev(m[2])]; }
        else if (opt.sansPrefixe && e.prefixe && montre.startsWith(e.prefixe)) t = montre.slice(e.prefixe.length);
        if (typeof t === "string" && e.type !== "choix" && $("#clavier")) { const touches = [...document.querySelectorAll("#clavier button")].map(b => b.dataset.k).join(""), nu = e.voirPrefixe && e.prefixe && t.replace(/[=≈]/, "").startsWith(e.prefixe.replace(/[=≈]/, "").trimEnd().replace(/\s+$/, "")) ? t.slice(e.prefixe.length) : t, manque = [...new Set(nu.replace(/\s/g, "").replace(/÷/g, "/"))].filter(c => !touches.includes(c) && !/[A-C]/.test(c)); if (manque.length) defaut("I1", "ligne à recopier intapable sur le clavier du téléphone (il manque « " + manque.join(" ") + " ») : « " + montre + " »"); }
        const k0 = Q.k, r2 = jouer(t); cpt("recopies");
        if (!(r2 === "fini" || r2 === "juste" || (r2 === "incomplet" && !Q.recopie))) { defaut("I1", "la ligne à recopier est refusée (" + r2 + ") : « " + montre + " »" + (e.voirPrefixe ? " derrière « " + e.prefixe.trim() + " »" : "") + " → " + texteFb().replace(/\s+/g, " ").slice(0, 170), { etapeId: id }); return { nb, refusee: true }; }
        controler("recopiee");
        if (!Q.fini && Q.k === k0) cpt("recopiee-incomplete");
        return { nb, recopiee: true };
      }
    }
    if (!Q.recopie) defaut("I3", "après 5 erreurs, pas de ligne à recopier (étape " + id + ")");
    return { nb };
  }

  const ILLISIBLES = ["", "   ", "+", "((", "3 +", "abc", "x =", "=", "2,", "5x5", "1 = 2 = 3", "?", "√", "()", "3//4", "1/0"];
  /* Saisie vide ou illisible : un message, pas une erreur, et il peut continuer. */
  function illisibles() {
    const e = etapeC();
    if (e && (e.type === "choix")) return;
    if (e && e.type === "placer") { document.querySelector(".placer .btn").click(); controler("illisible"); if (Q.fb == null || Q.fb.t !== "lecture") defaut("I3", "Valider sans point : pas de message"); return; }
    for (const t of ILLISIBLES) {
      const n = Q.journal.length, es = Q.essais, k = Q.k, a = Q.acceptees.length, l = Q.libres.length; let r;
      try { r = jouer(Q.trous ? [t, t, t] : t); } catch (x) { defaut("I10", "saisie « " + t + " » : plante, " + x.message); continue; }
      if (Q.fini) { defaut("I2", "la saisie illisible « " + t + " » a terminé l'exercice"); return "fini"; }
      if (Q.journal.length !== n || Q.essais !== es || Q.k !== k || Q.acceptees.length !== a || Q.libres.length !== l) { defaut("I2", "saisie illisible « " + t + " » comptée (" + r + ") : " + texteFb().replace(/\s+/g, " ").slice(0, 120)); return "compte"; }
      else if (!texteFb().trim()) defaut("I3", "saisie « " + t + " » : aucun message");
      controler("illisible");
    }
  }

  /* Écritures équivalentes d'une même bonne réponse. */
  function variantes(e, o) {
    const out = [], v = o && o.v, M = s => s.replace(/-/g, "−"), aj = (...l) => l.forEach(t => { if (t != null) out.push(t); });
    if (!o) { const type = e.type || Q.exo.type, b = bonneMoteur(e); aj(b, b.replace(/\s/g, ""), b.replace(/−/g, "-"), b.replace(/−/g, "–"), b.replace(/×/g, "*").replace(/÷/g, "/"), "  " + b + " ");
      const per = c => { const t = c.trim().replace(/ − /g, " +−").replace(/ \+ (?!−)/g, " +").split(/ \+/); return t.reverse().map((z, i) => i ? (z[0] === "−" ? " − " + z.slice(1) : " + " + z) : z).join(""); };
      if (type === "equation") { const [g, d] = b.split(" = "); aj(d + " = " + g, per(g) + " = " + per(d)); if (e.forme === "solution") { const x = racineEq(b); aj("x=" + ecr(x), "x = " + ecr(x) + "", ecr(x) + " = x"); const f = frac(x); if (f && f[1] > 1) { aj("x = " + f[0] + "/" + f[1], "x = " + dec(x)); if (f[0] < 0) aj("x = −" + -f[0] + "/" + f[1], "x = −(" + -f[0] + "/" + f[1] + ")", "x = " + -f[0] + "/(−" + f[1] + ")"); } } }
      else if (type === "expression") aj(per(b));
      else if (e.forme !== "nombre") aj(per(b)); return out; }
    if (o.sorte === "coefs") { aj(v.map(ecr), v.map(z => M(ecr(z))), v.map(z => z > 0 ? "+" + ecr(z) : ecr(z)), v.map((z, i) => "abc"[i] + "=" + ecr(z)), v.map(z => " " + ecr(z) + " ")); return out; }
    if (o.sorte === "point") { if (e.type === "placer") return [v]; const [x, y] = v.map(ecr), n = o.nom || ""; aj(`(${x} ; ${y})`, `(${x};${y})`, `(${x},${y})`, `(${x}, ${y})`, `${x};${y}`, `${x} , ${y}`, M(`(${x} ; ${y})`)); if (n) aj(`${n}(${x} ; ${y})`, `${n} (${x},${y})`, `${n.toLowerCase()}(${x};${y})`, `${n}=(${x};${y})`); return out; }
    if (o.sorte === "droite") { const { m, b } = v, ms = m === 1 ? "x" : m === -1 ? "-x" : m === 0 ? "" : exactCourt(m) ? ecr(m) + "x" : "(" + ecr(m) + ")x", bs = b === 0 ? "" : ecr(Math.abs(b)), s = b < 0 ? "-" : "+", f = "y=" + ms + (bs ? (ms || b < 0 ? s : "") + bs : ms ? "" : "0"); aj(f, M(f), f.replace(/([+-])/g, " $1 ").replace("=", " = "), "Y" + f.slice(1));
      if (m !== 0 && bs && e.id !== "eq0") aj("y=" + (b < 0 ? "-" : "") + bs + (m > 0 || ms[0] === "(" ? "+" : "") + ms); if (e.id !== "eq0") aj(f.slice(2) + "=y"); if (Math.abs(m) === 1) aj(f.replace("x", "1x")); if (m === 0) aj("y=0x" + s + bs); if (e.id !== "eq0" && m !== 0) { const fr = frac(m); if (fr && fr[1] > 1) { aj("y=" + fr[0] + "/" + fr[1] + "x" + (bs ? s + bs : ""), "y=" + fr[0] + "x/" + fr[1] + (bs ? s + bs : "")); } aj("y=" + (exactCourt(m) ? ecr(m) : "(" + ecr(m) + ")") + "×x" + (bs ? s + bs : "")); } return out; }
    if (o.sorte === "solution") { const x = ecr(v); aj("x=" + x, x + "=x", M("x = " + x)); const f = frac(v); if (f && f[1] > 1) { aj("x=" + f[0] + "/" + f[1], "x=" + dec(v)); } aj(x); return out; }
    if (o.sorte === "mot") return [v];
    if (o.sorte === "calcul") { const b = e.attendu.slice(e.prefixe.length); aj(b, e.attendu, b.replace(/\s/g, ""), b.replace(/°/g, ""), b.replace(/(sin|cos|tan) (\d+)°/, "$1($2)"), b.replace(/(sin|cos|tan) (\d+)°/, "$1($2°)"), b.replace(/×/g, "*").replace(/÷/g, "/"), b.replace(/^(\d+) × ((?:sin|cos|tan) \d+°)$/, "$2 × $1"), b.replace(/^(\d+) × ((?:sin|cos|tan) \d+°)$/, "$1$2"), b.toUpperCase()); return [...new Set(out)]; }
    // nombres
    const base = bonneOracle(e, o), pre = (e.prefixe || "").trim();
    aj(base, M(base), " " + base + " ", base.replace(",", "."), "+" + base.replace(/^\+/, "")); if (/^-/.test(base)) { out.pop(); aj("(" + base + ")", "−(" + base.slice(1) + ")"); } else aj("(" + base + ")");
    if (pre) aj(pre + " " + base, pre.replace(/\s/g, "") + base, pre.replace("≈", "=") + base, pre.replace(" =", " ≈") + base);
    if (/^-?\d+$/.test(base)) aj(base + ",0", base + ",00"); else if (/,\d$/.test(base)) aj(base + "0"); else if (/,\d0$/.test(base)) aj(base.slice(0, -1));
    const f = frac(v); if (f && f[1] > 1 && o.sorte !== "racine") { aj(f[0] + "/" + f[1], f[0] + "÷" + f[1]); if (f[0] < 0) aj("−" + -f[0] + "/" + f[1], -f[0] + "/(−" + f[1] + ")", "−(" + -f[0] + "/" + f[1] + ")"); aj(f[0] * 2 + "/" + f[1] * 2); if (exactCourt(v)) aj(dec(v)); else if (o.sorte === "pente" || (o.sorte === "fraction" && o.forme !== "fraction")) aj(dec(v, 2)); }
    if (o.sorte === "racine") { aj("√" + ecr(o.R), "√(" + ecr(o.R) + ")", "√" + ecr(o.R) + (Number.isInteger(o.v) ? " = " : " ≈ ") + base, "√" + ecr(o.R) + " = " + base); if (!Number.isInteger(o.v)) aj("≈ " + base, "≈" + base); }
    if (o.sorte === "arrondi" && o.angle) aj(base + "°", base + " °"); if (o.sorte === "arrondi" && !o.angle && e.id !== "autre") aj(base + " cm"); if (o.sorte === "rapport") aj(dec(v, 2), dec(v, 3), ecr(o.h) + "/" + ecr(o.b), ecr(o.h) + ":" + ecr(o.b), "(" + ecr(o.h) + ")/(" + ecr(o.b) + ")");
    return [...new Set(out)];
  }

  return { etiquettesLibres, defauts, infos, compte, textes, oracle, ev, controler, jouer, bonne, toutJuste, jusqua, echelle, illisibles, variantes, fausses, fermerRouvrir, ouvrir, finir, seulLibre, lignesLibres, bonneOracle, bonneMoteur, etapeC, texteFb, texteRecopie, tentatives, defaut, info, cpt, ecrRobot: ecr, dec, racineEq, pres, frac, abc,
    get C() { return C; }, set C(v) { C = v; }, get trace() { return trace; }, set trace(v) { trace = v; }, set mesurerActif(v) { mesurerActif = v; }, set recolterActif(v) { recolterActif = v; }, mesurer };
})();
