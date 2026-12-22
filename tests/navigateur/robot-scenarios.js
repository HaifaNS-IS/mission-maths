/* Robot élève — les scénarios (dans la page, après robot-page.js). */
window.SCEN = (() => {
  "use strict";
  const Rb = window.ROBOT, { jouer, controler, defaut, info, cpt } = Rb;
  function preparer() {
    S = completer(etatDefaut());
    for (const id of Object.keys(S.paliers)) { const p = S.paliers[id]; p.statut = "en_cours"; p.fait = {}; for (const s of PA.ordre(id)) if (s !== "examen") p.fait[s] = true; }
    S.paliers.P0.statut = "en_cours"; vue = "accueil";
    window.__ops = []; FILE = { ajouter(o) { window.__ops.push(JSON.parse(JSON.stringify(o))); if (window.__ops.length > 400) window.__ops.splice(0, 200); }, taille: () => 0, rejets: () => [], enAttente: () => [] }; vidage = () => Promise.resolve();
    window.__toasts = []; const t0 = toast; toast = m => { window.__toasts.push(m); t0(m); };
    const st = document.createElement("style"); st.textContent = ".pop{animation:none!important}"; document.head.appendChild(st);          // l'animation réduit de 4 % les tailles mesurées
    SEANCE = null; activite(); render();
  }
  /* Tous les couples générateur-niveau livrés, avec chaque mode où ils apparaissent. */
  function couples() {
    const m = new Map(), aj = (palier, section, sp, plus) => { const mode = plus && plus.jumeau ? "jumeau" : MODE_SECTION[section], verif = palier === "P4" && mode === "guide" && section !== "lecon"; const k = sp.gen + sp.niveau + "|" + mode + (verif ? "+v" : "") + (section === "seul" ? "|seul" : ""); if (!m.has(k)) m.set(k, Object.assign({ palier, section, gen: sp.gen, niveau: sp.niveau, mode }, plus)); };
    for (const id of Object.keys(PA.CONTENU)) for (const s of Object.keys(PA.CONTENU[id])) { if (!Array.isArray(PA.CONTENU[id][s]) || s === "ordre") continue; for (const sp of PA.CONTENU[id][s]) { aj(id, s, sp); if (["guide", "semi"].includes(MODE_SECTION[s])) aj(id, s, sp, { jumeau: true }); } }
    for (const [id, l] of Object.entries(window.__packs || {})) for (const sp of l.a) { aj(l.palier, l.section, sp); aj(l.palier, l.section, sp, { jumeau: true }); }
    for (const id of Object.keys(PA.CONTENU)) if (PA.CONTENU[id].examen) for (const code of [null].concat(Object.keys(D.CATALOGUE))) for (const sp of PA.specsRemediation(id, [code])) { aj(id, "remed", sp); aj(id, "remed", sp, { jumeau: true }); }
    return [...m.values()];
  }
  const sur = (nom, fn) => { Rb.C = Object.assign({}, Rb.C, { comp: nom }); cpt("scenario:" + nom); try { return fn(); } catch (e) { defaut("I10", "plante pendant « " + nom + " » : " + e.message + " @ " + String(e.stack).split("\n").slice(1, 3).join(" ").replace(/https?:\/\/[^ )]*\//g, "")); } };
  const ouv = (c, nom, plus) => { const o = Object.assign({}, c, { comp: nom }, plus); return Rb.ouvrir(o); };
  const nbEtapes = () => Q.etapes.length;

  function guide(c, o) {
    let n = 0;
    sur("tout juste", () => { if (!ouv(c, "tout juste")) return; n = nbEtapes(); if (Rb.toutJuste()) Rb.finir({ nbErreurs: 0, plein: true }); });
    sur("tout juste, reprise à chaque étape", () => { if (!ouv(c, "reprise")) return; for (let g = 0; g < 40 && !Q.fini; g++) { if (!Rb.fermerRouvrir("avant étape")) return; const r = jouer(Rb.bonne()); if (r === "faux" || r === "lecture" || r === "rien" || r === "info") { defaut("I8", "après « Reprendre », la bonne réponse est refusée (" + r + ") étape " + (Rb.etapeC() || {}).id + " : " + Rb.texteFb().replace(/\s+/g, " ").slice(0, 120)); return; } } if (Q.fini) Rb.finir({ nbErreurs: 0, plein: true }); });
    for (let k = 0; k < n; k++) {
      let liste = [];
      sur("chaque erreur", () => {
        if (!ouv(c, "chaque erreur") || !Rb.jusqua(k)) return; const e = Rb.etapeC(); liste = Rb.fausses(e);
        cpt("erreurs-essayees", liste.length);
        // chaque erreur une fois, dans un état neuf (même étape, compteur remis à zéro)
        const photo = { k: Q.k, prev: Q.prev, acc: Q.acceptees.length, j: Q.journal.length };
        for (const f of liste) {
          Object.assign(Q, { essais: 0, trous: e.id === "coefs" ? casesCoefs() : null, recopie: null, codePrec: null, fb: null, brouillon: "", candidat: null }); renderExo();
          const r = jouer(f.t);
          if (r === "faux") { const j = Q.journal[Q.journal.length - 1]; if (f.code && j.code !== f.code) info("I4", "« " + f.t + " » : code " + j.code + ", attendu " + f.code); controler("erreur1:" + (Q.fb ? Q.fb.t : "?")); pas4(e, f.t); cpt("code:" + (j.code || "aucun")); f.vu = "faux";
            // la même erreur une 2e fois : l'autre façon de voir
            const t1 = Rb.texteFb().replace(/\s+/g, " "); jouer(f.t); const t2 = Rb.texteFb().replace(/\s+/g, " "); controler("erreur2:" + (Q.fb ? Q.fb.t : "?")); if (t1.trim() === t2.replace("Autre façon de voir. ", "").trim()) info("I4", "2e explication identique à la 1re : « " + t1.slice(0, 170) + " »"); }
          else if (r === "lecture") { f.vu = "lecture"; info("lecture", "« " + f.t + " » non comptée : " + Rb.texteFb().replace(/\s+/g, " ").slice(0, 110)); controler("illisible"); }
          else if (r === "rien" || r === "info") f.vu = r;
          else { defaut("I2", "réponse fausse acceptée (" + r + ") à l'étape " + e.id + " : « " + f.t + " » (énoncé « " + Q.exo.enonce + " »)"); f.vu = "acceptee"; ouv(c, "chaque erreur"); if (!Rb.jusqua(k)) return; }
        }
      });
      const ok = liste.filter(f => f.vu === "faux"); if (!ok.length) { info("robot", "aucune erreur utilisable à l'étape " + k); continue; }
      const suite = (nom, l, opt) => sur(nom, () => {
        if (!ouv(c, nom) || !Rb.jusqua(k)) return; const x = Rb.echelle(k, l, opt || {});
        if (!x || x.bloque || x.refusee) return; if (x.accepte) { info("I2", "acceptée au " + (x.nb + 1) + "e essai (" + x.r + ") : " + x.t); }
        if (!Q.fini && !Rb.toutJuste()) return; if (Q.fini) { Rb.finir({ nbErreurs: x.accepte ? null : x.nb }); if (x.recopiee && !(X.exos[1] && X.exos[1].jumeau)) defaut("I3", "pas d'exercice jumeau après une ligne recopiée"); }
      });
      suite("5 fois la même erreur", [ok[0]], { malCopier: true });
      suite("5 fois, avec reprises", [ok[ok.length - 1]], { reprise: true, sansPrefixe: true });
      suite("5 erreurs variées", ok.slice(0, 5));
      for (const f of ok.slice(0, o.trous || 6)) suite("cases remplies juste", [f], { trousJustes: true });
      sur("indice, puis juste", () => { if (!ouv(c, "indice") || !Rb.jusqua(k)) return; const b = [...document.querySelectorAll("#active .linkbtn")].find(z => /indice/i.test(z.textContent)); if (!b) { defaut("I3", "pas de bouton « Un indice » à l'étape " + Rb.etapeC().id); return; } b.click(); controler("indice"); Rb.fermerRouvrir("indice"); const r = jouer(Rb.bonne()); if (!["juste", "incomplet", "fini"].includes(r)) defaut("I3", "après l'indice, bonne réponse refusée : " + r); });
      sur("saisies illisibles", () => { if (!ouv(c, "saisies illisibles") || !Rb.jusqua(k)) return; if (Rb.illisibles()) return; const r = jouer(Rb.bonne()); if (!["juste", "incomplet", "fini"].includes(r)) defaut("I3", "après des saisies illisibles, bonne réponse refusée : " + r); });
      sur("ligne intermédiaire", () => {
        if (!ouv(c, "ligne intermédiaire") || !Rb.jusqua(k)) return; const e = Rb.etapeC(); let d = null;
        if (e.p5 && e.multi) d = e.geo ? GEO.departEtape(e, Q.p5, Q.exo) : S2.departEtape(e, Q.p5);
        else if (!e.p5 && (e.type || Q.exo.type) === "equation" && e.forme === "reduit") d = null;
        if (!d) return; const r = jouer(d); if (r !== "incomplet" && r !== "juste" && r !== "fini" && r !== "info") { defaut("I2", "la formule remplacée est refusée (" + r + ") : « " + d + " » → " + Rb.texteFb().replace(/\s+/g, " ").slice(0, 140)); return; }
        controler("intermediaire"); if (Q.fini) return; Rb.fermerRouvrir("ligne intermédiaire");
        // une erreur sur la 2e ligne, à partir de sa ligne : toute l'échelle
        if (r === "incomplet") { const e2 = Rb.etapeC(), l2 = [{ t: "9999" }, { t: "−7" }, { t: "3 + 4" }, { t: "12" }]; const x = Rb.echelle(k, l2, { reprise: true }); if (!x || x.bloque || x.refusee || x.accepte) { if (x && x.accepte) info("robot", "2e ligne au hasard acceptée : " + x.t); return; } }
        if (!Q.fini && Rb.toutJuste()) Rb.finir({});
      });
      if (o.variantes !== false) sur("écritures équivalentes", () => {
        if (!ouv(c, "écritures équivalentes") || !Rb.jusqua(k)) return; const e = Rb.etapeC(); let or = null; try { or = e.p5 ? Rb.oracle(e) : null; } catch (z) { } if (e.type === "choix" || e.type === "placer") return;
        for (const t of Rb.variantes(e, or)) { let v; try { v = juger(e, t); } catch (x) { defaut("I10", "plante sur « " + t + " » : " + x.message); continue; } cpt("variantes"); cpt("variante:" + v.statut);
          if (v.statut === "faux") defaut("I2", "écriture équivalente comptée fausse à l'étape " + e.id + " : « " + (Array.isArray(t) ? t.join(" | ") : t) + " » (attendu « " + e.attendu + " », énoncé « " + Q.exo.enonce + " »)");
          else if (v.statut === "illisible") info("variante refusée", e.id + " : « " + (Array.isArray(t) ? t.join(" | ") : t) + " » → " + v.message); }
      });
    }
  }
  const pas4 = (e, t) => { const f = Rb.texteFb(); /* I4 est contrôlé par echelle() et ici */ Rb.pas4 && Rb.pas4(e, t, f); };

  function controle(c) {
    let n = 0;
    sur("tout juste", () => { if (!ouv(c, "tout juste")) return; n = nbEtapes(); if (Rb.toutJuste()) Rb.finir({ nbErreurs: 0, plein: true }); });
    sur("tout juste, reprise à chaque étape", () => { if (!ouv(c, "reprise")) return; for (let g = 0; g < 40 && !Q.fini; g++) { if (!Rb.fermerRouvrir("avant étape")) return; const r = jouer(Rb.bonne()); if (["faux", "lecture", "rien", "info"].includes(r)) { defaut("I8", "après « Reprendre », la bonne réponse est refusée (" + r + ")"); return; } } if (Q.fini) Rb.finir({ nbErreurs: 0, plein: true }); });
    const fausseIci = () => { // une réponse fausse à partir de SON état
      const e = Rb.etapeC(); if (e.type === "choix") return e.choix.find(z => z !== e.attendu && !(e.id === "var" && z === Rb.oracle(e).v));
      if (e.id === "coefs") return ["7", "7", "77"]; if (e.id === "nb") return e.attendu === "0" ? "2" : "0";
      if (e.type === "placer") { const b = Rb.bonne(true), v = Rb.oracle(e).v; for (const p of [[5, -5], [-5, 4], [3, -6], [-6, -1]]) if (!(p[0] === b[0] && p[1] === b[1]) && !(p[0] === v[0] && p[1] === v[1])) { if (e.id === "t2") { const l = Q.exo.droite; if (l.m * p[0] + l.b === p[1]) continue; const t1 = Q.p5.v && Q.p5.v.t1; if (t1) { const dx = p[0] - Number(t1[0]), dy = p[1] - Number(t1[1]); if (dy === l.m * dx || (dx === 0 && dy === 0)) continue; } } return p; } }
      if (e.type === "point") return "(9 ; 8)"; if (e.type === "droite") return "y = 8x + 77"; if (e.sorte === "axeX") return "x = 99"; if (e.trig && e.sorte === "calc") return "99 × sin 11°"; if (e.type === "equation" || (!e.p5 && Q.exo.type === "equation")) return "x = 99"; if (!e.p5 && Q.exo.type === "expression") return "99x + 98"; if (!e.p5) return "9999"; return e.sorte === "res" || e.sorte === "autre" ? "99,99" : /97/.test(e.attendu) ? "83" : "97"; };      // 4² + 9² = 97 : là, 97 serait juste
    sur("tout faux", () => { if (!ouv(c, "tout faux")) return; for (let g = 0; g < 40 && !Q.fini; g++) { const e = Rb.etapeC(), r = jouer(fausseIci()); controler("faux"); if (r === "lecture" || r === "rien") { info("robot", "fausse illisible " + e.id + " " + Rb.trace.slice(-1)); return; } } if (Q.fini) { const t = Rb.finir({ nul: true }); verdict(c, t); } });
    sur("tout faux, reprises", () => { if (!ouv(c, "tout faux, reprises")) return; for (let g = 0; g < 40 && !Q.fini; g++) { const r = jouer(fausseIci()); if (r === "lecture" || r === "rien") return; if (!Q.fini && !Rb.fermerRouvrir("après une faute")) return; } if (Q.fini) Rb.finir({ nul: true }); });
    for (let j = 0; j < n; j++) sur("une seule faute", () => {
      if (!ouv(c, "une seule faute") || !Rb.jusqua(j)) return; const e = Rb.etapeC(), r = jouer(fausseIci()); if (r !== "faux" && r !== "fini") { info("robot", "une seule faute : " + r); return; }
      for (let g = 0; g < 40 && !Q.fini; g++) { const b = Rb.bonne(true) || "√8";      // son carré est négatif : l'app n'attend plus rien de précis, une racine quelconque ne doit pas coûter un 2e point
         const e2 = Rb.etapeC(), r2 = jouer(b); controler("juste"); if (r2 === "faux" || r2 === "lecture" || r2 === "rien") { defaut(r2 === "faux" ? "I5" : "I1", "après une faute à l'étape " + e.id + ", la réponse que l'app attend est " + (r2 === "faux" ? "comptée fausse" : "refusée (" + Rb.texteFb().replace(/\s+/g, " ").slice(0, 80) + ")") + " à l'étape " + e2.id + " : « " + b + " »"); return; } }
      // P1 à P4 (arbitrage 1 du 22/12) : ses lignes fausses (« x = 99 », « 9999 ») sautent toutes les étapes d'après, qui sont perdues aussi : il lui reste les j étapes d'avant.
      // P5 et la suite : chaque étape se fait à partir de SA valeur, une faute coûte un point et un seul.
      const simple = !["second", "geo", "affine", "trigono"].includes(Q.exo.type);
      if (Q.fini) { const t = Rb.finir({ nbErreurs: 1 }), du = simple ? j : t.total - 1; if (t.points != null && t.points !== du) defaut("I5", "une seule faute (étape " + e.id + ") : " + t.points + " sur " + t.total + ", attendu " + du); verdict(c, t); }
    });
    // une ligne juste de plus (l'équilibre écrit en entier : « 9x − 13 + 5 = −40 + 5 »), comme en guidé : elle ne doit pas coûter de point
    if (!["second", "geo", "affine", "trigono"].includes(GEN.creer(c.gen, c.niveau, c.graine).type)) for (let j = 0; j < n; j++) sur("ligne juste de plus, sans aide", () => {
      if (!ouv(c, "ligne juste de plus, sans aide") || !Rb.jusqua(j)) return; const type = Q.exo.type, av = ecrireLigne(type, Q.prev), t = type === "equation" ? av.replace(" = ", " + 5 = ") + " + 5" : av + " + 5 − 5"; jouer(t); controler("ligne de plus");
      if (!Q.fini && !Rb.toutJuste()) return; const te = Rb.tentatives().pop(); if (te.points !== te.total) defaut("I5", "toutes ses lignes sont justes, mais une ligne de plus (« " + t + " ») lui coûte " + (te.total - te.points) + " point(s) : " + te.points + " sur " + te.total);
    });
    sur("saisies illisibles", () => { if (!ouv(c, "saisies illisibles")) return; for (let g = 0; g < 12 && !Q.fini; g++) { if (Rb.illisibles()) return; const r = jouer(Rb.bonne()); if (["faux", "lecture", "rien"].includes(r)) { defaut("I3", "après des saisies illisibles, bonne réponse refusée"); return; } } });
    sur("ligne du corrigé", () => corrige(c));
  }
  /* Les lignes « attendues » du corrigé final, retapées telles quelles au même endroit : acceptées ? */
  function verdict(c, t) {
    const lignes = [...document.querySelectorAll("#lignes .modele .etq")].filter(e => /attendue/.test(e.textContent)).map(e => e.parentElement.querySelector(".mscroll").textContent);
    cpt("lignes-attendues-montrees", lignes.length);
    const att = Q.acceptees.filter(a => a.statut === "faux" && a.attendu), sac = { X, Q, trace: Rb.trace.slice() }, faits = Q.acceptees.slice();
    for (const a of att) {
      if (/^(hyp|opp|adj|r1|r2|fn|h|var)$/.test(a.etape)) continue;
      // rejoue son chemin jusqu'à cette étape, puis tape la ligne attendue
      ouvrirExo(null); let ok = true;
      for (const p of faits) { if (p === a) break; if (p.saute) continue; const e = Rb.etapeC(); const s = e.id === "coefs" ? /a = (.+) ; b = (.+) ; c = (.+)/.exec(p.texte).slice(1) : e.type === "placer" ? /\((.+?)[;,](.+)\)/.exec(p.texte).slice(1).map(z => Rb.ev(z)) : p.texte; const r = jouer(s); if (["lecture", "rien"].includes(r)) { ok = false; defaut("I1", "sa propre ligne, telle que l'app la réécrit, n'est pas relue : « " + p.texte + " » étape " + p.etape + " → " + Rb.texteFb().slice(0, 90)); break; } }
      if (!ok || Q.fini) continue; const e = Rb.etapeC(); if (!e || e.id !== a.etape) continue;
      const s = e.id === "coefs" ? /a = (.+) ; b = (.+) ; c = (.+)/.exec(a.attendu).slice(1) : e.type === "placer" ? /\((.+?)[;,](.+)\)/.exec(a.attendu).slice(1).map(z => Rb.ev(z)) : a.attendu;
      const r = jouer(s); cpt("lignes-attendues-retapees"); const j = Q.journal[Q.journal.length - 1];
      if (r === "lecture" || r === "rien" || r === "faux" || (r === "fini" && j.juste === false)) defaut("I1", "« La ligne attendue » du corrigé est refusée (" + r + ") à l'étape " + e.id + " : « " + a.attendu + " » → " + Rb.texteFb().replace(/\s+/g, " ").slice(0, 120), { propres: faits.map(z => z.texte).join(" | ") });
      else if (r === "incomplet") defaut("I1", "« La ligne attendue » n'est pas finie pour l'app, étape " + e.id + " : « " + a.attendu + " »");
    }
    Rb.trace = sac.trace;
  }
  /* La démarche modèle « à recopier », tapée ligne par ligne. */
  function corrige(c) {
    if (!ouv(c, "ligne du corrigé")) return; const parId = new Map(); for (const l of Q.exo.corrige) { if (!parId.has(l.id)) parId.set(l.id, []); parId.get(l.id).push(l.ligne); }
    for (let g = 0; g < 60 && !Q.fini; g++) {
      const e = Rb.etapeC(), l = parId.get(e.id); if (e.type === "choix" || e.type === "placer" || e.id === "coefs" || !l || !l.length) { const r = jouer(Rb.bonne()); if (["faux", "lecture", "rien"].includes(r)) return; continue; }
      const t = l.shift(), n = Q.k, r = jouer(t), j = Q.journal[Q.journal.length - 1]; cpt("lignes-corrige");
      if (r === "faux" || (r === "fini" && j && j.juste === false)) { defaut("I1", "ligne de la démarche modèle comptée fausse, étape " + e.id + " : « " + t + " »"); return; }
      if (r === "lecture") { info("I1", "ligne de la démarche modèle non lisible dans la case, étape " + e.id + " : « " + t + " » → " + Rb.texteFb().replace(/\s+/g, " ").slice(0, 110)); if (!l.length) { const r2 = jouer(Rb.bonne()); if (["faux", "lecture", "rien"].includes(r2)) return; } }
    }
  }
  function seul(c) {
    sur("démarche du corrigé", () => { if (!ouv(c, "démarche du corrigé")) return; const l = Q.exo.corrige.map(x => x.ligne); let k = 0; for (; k < l.length && !Q.fini; k++) { const r = jouer(l[k]); controler("juste"); if (r === "lecture" || r === "rien") { defaut("I1", "la démarche modèle « à recopier » est refusée en série seul : « " + l[k] + " » → " + Rb.texteFb().replace(/\s+/g, " ").slice(0, 100)); jouer(l[k].replace(/^(x = [^=]+) = .*$/, "$1")); } } if (Q.fini) Rb.finir({ nbErreurs: 0, plein: true }); else defaut("I3", "démarche du corrigé tapée en entier, exercice pas fini"); });
    sur("résultat seul", () => { if (!ouv(c, "résultat seul")) return; const l = Rb.lignesLibres(); jouer(l[l.length - 1]); if (Q.fini) Rb.finir({ nbErreurs: 0, plein: true }); else defaut("I3", "résultat final seul : pas fini"); });
    const L = () => Q.exo.corrige.map(x => x.ligne.replace(/^(x = [^=]+) = .*$/, "$1"));
    sur("une ligne fausse, puis juste à partir d'elle", () => {
      for (let j = 0; j < 4; j++) { if (!ouv(c, "une ligne fausse")) return; const l = L(); if (j >= l.length - 1) return; for (let i = 0; i < j; i++) jouer(l[i]); if (Q.fini) return; const f = l[j] + " + 1"; let r = jouer(f); if (r !== "rien" && r !== "lecture" && !Q.fini) { /* suite juste à partir de sa ligne */ for (let g = 0; g < 8 && !Q.fini; g++) { const prev = Q.libres[Q.libres.length - 1], ty = Q.type, p = lireLigne(ty, prev); let t; if (ty === "equation") t = E.ecrireEquation(T.prochaine(p)); else if (ty === "expression") t = E.ecrireCote(T.redCote(p)); else t = N.valeur(p).texte(); if (g === 1) Rb.fermerRouvrir("démarche libre"); jouer(t); } }
        if (Q.fini) { controler("fini"); const t = Rb.finir({ nbErreurs: 1 }); if (t.resultatJuste) info("I5", "une ligne fausse mais résultat juste : " + JSON.stringify(Rb.trace)); attendueSeul(); } } });
    sur("résultat faux", () => { if (!ouv(c, "résultat faux")) return; const ty = Q.type; for (const [code, vals] of Object.entries(Q.exo.erreurs)) for (const v of vals.slice(0, 3)) { ouvrirExo(null); const s = ty === "equation" ? "x = " + MM.F(v).texte() : ty === "nombre" ? MM.F(v).texte() : v; const r = jouer(s); if (Q.fini) { Rb.finir({ nbErreurs: 1 }); attendueSeul(); } else { info("robot", "seul, résultat faux pas fini : " + s + " " + r); } } });
    sur("effacer et reprendre", () => { if (!ouv(c, "effacer")) return; const l = L(); if (l.length < 2) return; jouer(l[0]); if (Q.fini) return; Rb.fermerRouvrir("série seul"); const b = [...document.querySelectorAll("#active .linkbtn")].find(z => /Effacer/.test(z.textContent)); if (!b) { defaut("I3", "pas de bouton « Effacer ma dernière ligne »"); return; } b.click(); controler("effacée"); if (Q.libres.length !== 0) defaut("I3", "« Effacer ma dernière ligne » ne l'efface pas"); });
    sur("saisies illisibles", () => { if (!ouv(c, "saisies illisibles")) return; Rb.illisibles(); });
  }
  function attendueSeul() { for (const l of Q.verdict.lignes) if (l.statut === "faux" && l.attendu) { const t = l.attendu; let ok; try { const v = Q.type === "equation" ? MM.saisie.lireEquation(t) : Q.type === "expression" ? MM.saisie.lireExpression(t) : N.lire(t); ok = v.ok; } catch (e) { ok = false; } cpt("lignes-attendues-seul"); if (!ok) defaut("I1", "« La ligne attendue » illisible en série seul : « " + t + " »"); } }
  function diag(c) {
    sur("diagnostic juste", () => { if (!ouv(c, "diagnostic juste")) return; Rb.fermerRouvrir("diagnostic"); const l = Rb.lignesLibres(); jouer(l[0]); if (Q.fini) { const t = Rb.finir({ nbErreurs: 0 }); if (!t.resultatJuste) defaut("I2", "diagnostic : bonne réponse « " + l[0] + " » comptée fausse (énoncé « " + Q.exo.enonce + " »)"); } else defaut("I3", "diagnostic : bonne réponse refusée « " + l[0] + " » → " + Rb.texteFb().slice(0, 100)); });
    sur("diagnostic faux", () => { if (!ouv(c, "diagnostic faux")) return; const l = Rb.lignesLibres()[0]; const f = Q.type === "expression" ? l + " + 1" : Q.type === "nombre" ? String(Rb.ev(l) + 1) : "x = " + (Rb.ev(l.split("=")[1]) + 1); jouer(f); if (Q.fini) { const t = Rb.finir({ nbErreurs: 1 }); if (t.resultatJuste) defaut("I2", "diagnostic : réponse fausse comptée juste « " + f + " »"); } else info("robot", "diag faux pas fini"); });
    sur("saisies illisibles", () => { if (!ouv(c, "saisies illisibles")) return; Rb.illisibles(); });
  }
  function lancerCouple(c, o) { const seulLibre = c.section === "seul" && !["second", "geo", "affine", "trigono"].includes((() => { try { return GEN.creer(c.gen, c.niveau, c.graine).type; } catch (e) { return "?"; } })());
    Rb.C = c; cpt("couple:" + c.gen + c.niveau + ":" + c.mode + (c.section === "seul" ? ":seul" : ""));
    if (c.mode === "diag") diag(c); else if (seulLibre && !c.jumeau) seul(c); else if (c.jumeau || c.mode === "controle" || c.mode === "seul") controle(c); else guide(c, o || {}); }
  return { preparer, couples, lancerCouple };
})();
