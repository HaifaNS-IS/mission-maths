/* Mission Maths — file.js
   File d'attente hors ligne. Chaque écriture est d'abord rangée dans le stockage de l'appareil, puis envoyée.
   Au retour du réseau, la file est rejouée dans l'ordre. Les écritures sont rejouables sans doublon (identifiants fixes).
   Deux onglets ouverts sur le même appareil partagent le même stockage : chacun relit la file avant de la ranger, pour ne pas effacer ce que l'autre attend d'envoyer. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});

  const REFUS = ["invalid_argument", "transform_error"];       // la base refuse : réessayer tel quel ne sert à rien
  const ESSAIS_MAX = 3, REJETS_MAX = 30;

  /* stockage : { lire() → texte|null, ecrire(texte) } ; envoyer(op) → Promise (rejette { code }) */
  function creerFile(stockage, envoyer) {
    let ops = [], rejets = [], enVol = null, cours = null;
    const finis = new Set();                                                       // envoyées, remplacées ou refusées ici : l'autre onglet peut encore les avoir rangées
    function relire() {
      let o = null; try { const brut = stockage.lire(); o = brut ? JSON.parse(brut) : null; } catch (e) { /* illisible : la mémoire fait foi */ }
      const neuves = ((o && Array.isArray(o.ops) && o.ops) || []).filter(x => x && x.id && !finis.has(x.id) && !ops.some(y => y.id === x.id));
      if (neuves.length) ops = ops.concat(neuves).map((x, i) => [x, i]).sort((a, b) => (a[0].t || 0) - (b[0].t || 0) || a[1] - b[1]).map(x => x[0]);
      for (const x of (o && Array.isArray(o.rejets) && o.rejets) || []) if (x && !finis.has("rejet:" + x.id) && !rejets.some(y => y.id === x.id)) rejets.push(x);
    }
    relire();
    const sauver = () => { relire(); try { stockage.ecrire(JSON.stringify({ ops, rejets })); } catch (e) { /* stockage plein ou absent : la file reste en mémoire */ } };

    /* op : { id, type: "set"|"update", chemin, donnees, cle? }. Deux écritures de même clé encore en attente : la dernière remplace. */
    function ajouter(op) {
      if (!op.id) throw new Error("écriture sans identifiant");
      const i = op.cle ? ops.findIndex(o => o.cle === op.cle && o.id !== enVol) : -1, neuve = Object.assign({ t: Date.now() }, op, { essais: 0 });
      if (i >= 0) { if (ops[i].id !== op.id) finis.add(ops[i].id); ops[i] = neuve; }
      else if (!ops.some(o => o.id === op.id)) ops.push(neuve);
      sauver();
    }
    /* Envoie tout ce qui attend. Résout { ok, restant, raison }. Ne lance jamais. */
    function vider() {
      if (cours) return cours;
      cours = (async () => {
        let raison = null;
        while (ops.length) {
          const op = ops[0];
          enVol = op.id;
          try { await envoyer(op); }
          catch (e) {
            enVol = null;
            const code = (e && e.code) || "reseau";
            if (REFUS.includes(code)) {
              op.essais = (op.essais || 0) + 1;
              if (op.essais >= ESSAIS_MAX) { finis.add(op.id); rejets.push(Object.assign(ops.shift(), { refus: code })); rejets = rejets.slice(-REJETS_MAX); sauver(); raison = "refus"; continue; }
            }
            sauver();
            return { ok: false, restant: ops.length, raison: code };
          }
          enVol = null;
          finis.add(op.id); const k = ops.findIndex(o => o.id === op.id);
          if (k >= 0) ops.splice(k, 1);
          sauver();
        }
        return { ok: !raison, restant: 0, raison };
      })();
      const fin = () => { cours = null; };
      cours.then(fin, fin);
      return cours;
    }
    return {
      ajouter, vider,
      taille: () => ops.length,
      enAttente: () => ops.slice(),
      rejets: () => rejets.slice(),
      /* Remet les écritures refusées dans la file (après correction du partage, par exemple). */
      reprendreRejets() { for (const r of rejets) { finis.delete(r.id); finis.add("rejet:" + r.id); delete r.refus; r.essais = 0; ops.push(r); } rejets = []; sauver(); }
    };
  }

  MM.file = { creerFile, REFUS };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
