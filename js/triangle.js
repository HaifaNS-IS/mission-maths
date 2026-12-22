/* Mission Maths — triangle.js
   Lot 5a : un triangle rectangle dessiné dans tous les sens (P13 ; P12 depuis le lot 5b). La fiche G7 garde son propre dessin.
   X l'angle étudié, R l'angle droit, Y le 3e sommet : adjacent = [XR], opposé = [RY], hypoténuse = [XY].
   fig : { tri: true, noms: [X, R, Y], theta (angle en X, en degrés), tour (rotation), miroir, cotes: { adj, opp, hyp } (textes), angle (texte) ; arc: false en P12 (aucun angle étudié) }
   Fonction pure : elle rend du texte SVG, sans accès à l'écran. Les couleurs viennent des variables CSS de la page. */
(function (G) {
  "use strict";
  const MM = G.MM || (G.MM = {});
  const L = 250, H = 164, MX = 34, MY = 26, RAD = Math.PI / 180;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const r1 = v => Math.round(v * 10) / 10;

  const ouverture = theta => Math.min(58, Math.max(32, theta || 38));                // l'angle dessiné : ni trop pointu, ni trop plat
  function sommets(fig) {
    const t = ouverture(fig.theta) * RAD, a = Math.cos(t), b = Math.sin(t), m = fig.miroir ? -1 : 1, w = (fig.tour || 0) * RAD;
    const p = [[0, 0], [a, 0], [a, -b]].map(([x, y]) => [m * x, y]).map(([x, y]) => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)]);
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), l = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const k = Math.min((L - 2 * MX) / l, (H - 2 * MY) / h), dx = (L - k * l) / 2, dy = (H - k * h) / 2;
    return p.map(([x, y]) => [dx + (x - x0) * k, dy + (y - y0) * k]);
  }
  const vers = (p, q, d) => { const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) / n * d, p[1] + (q[1] - p[1]) / n * d]; };

  function svg(fig) {
    const [X, R, Y] = sommets(fig), g = [(X[0] + R[0] + Y[0]) / 3, (X[1] + R[1] + Y[1]) / 3], out = [];
    const c = fig.cotes || {}, [nx, nr, ny] = fig.noms;
    out.push(`<svg class="tri" viewBox="0 0 ${L} ${H}" role="img" aria-label="Triangle ${esc(fig.noms.slice().sort().join(""))} rectangle en ${esc(nr)}${fig.arc === false ? "" : ", vu de l'angle " + esc(nx)}" xmlns="http://www.w3.org/2000/svg">`);
    out.push(`<path class="cotes" d="M${X.map(r1).join(" ")}L${R.map(r1).join(" ")}L${Y.map(r1).join(" ")}Z"/>`);
    const adj = Math.hypot(R[0] - X[0], R[1] - X[1]), k = Math.min(1, adj / 88), q = Math.min(12, Math.min(adj, Math.hypot(R[0] - Y[0], R[1] - Y[1])) / 6), r = 24 * k;   // côté adjacent court : tout se resserre près de l'angle
    const u = vers(R, X, q), v = vers(R, Y, q);                                   // le petit carré de l'angle droit
    out.push(`<path class="droit" d="M${u.map(r1).join(" ")}L${r1(u[0] + v[0] - R[0])} ${r1(u[1] + v[1] - R[1])}L${v.map(r1).join(" ")}"/>`);
    const a = vers(X, R, r), b = vers(X, Y, r), sens = (R[0] - X[0]) * (Y[1] - X[1]) - (R[1] - X[1]) * (Y[0] - X[0]) > 0 ? 1 : 0;
    if (fig.arc !== false) out.push(`<path class="arc" d="M${a.map(r1).join(" ")}A${r1(r)} ${r1(r)} 0 0 ${sens} ${b.map(r1).join(" ")}"/>`);
    const txt = (x, y, t, ancre, cls) => out.push(`<text x="${r1(x)}" y="${r1(y)}" text-anchor="${ancre}"${cls ? ` class="${cls}"` : ""}>${esc(t)}</text>`);
    /* Une étiquette au milieu d'un côté, repoussée vers l'extérieur du triangle. */
    const cote = (p, q, t) => {
      if (t == null || t === "") return;
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      let e = [-(q[1] - p[1]) / n, (q[0] - p[0]) / n];
      if (e[0] * (g[0] - m[0]) + e[1] * (g[1] - m[1]) > 0) e = [-e[0], -e[1]];
      txt(m[0] + e[0] * 9, m[1] + e[1] * 13 + 5, t, e[0] > 0.35 ? "start" : e[0] < -0.35 ? "end" : "middle", t === "?" ? "q" : "");
    };
    cote(X, R, c.adj); cote(R, Y, c.opp); cote(X, Y, c.hyp);
    if (fig.angle) {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = Math.hypot(m[0] - X[0], m[1] - X[1]) || 1, bx = Math.abs(m[0] - X[0]) / n, by = Math.abs(m[1] - X[1]) / n, demi = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 / n;
      const bi = vers(X, m, Math.max(r + 7 + 12 * k, (by * (fig.angle === "?" ? 6 : 13) + bx * 6 + 4) / demi));       // assez loin du sommet pour tenir entre les deux côtés
      txt(bi[0], bi[1] + 5, fig.angle, "middle", fig.angle === "?" ? "q" : "angle"); }
    for (const [p, n] of [[X, nx], [R, nr], [Y, ny]]) { const o = vers(p, [2 * p[0] - g[0], 2 * p[1] - g[1]], 14); txt(o[0], o[1] + 5, n, "middle", "s"); }
    out.push("</svg>");
    return out.join("");
  }

  MM.triangle = { svg, sommets, ouverture, L, H };
  if (typeof module !== "undefined" && module.exports) module.exports = MM;
})(typeof globalThis !== "undefined" ? globalThis : this);
