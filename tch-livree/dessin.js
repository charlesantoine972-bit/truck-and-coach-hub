'use strict';
// Dessin des triangles UV : zones remplies d'un voile léger, arêtes en trait plein (style des templates communautaires).

/** Triangle dessinable : coordonnées finies et proches de la texture (un UV aberrant ferait boucler le tracé). */
const dessinable = T => T.every(([u, v]) => Number.isFinite(u) && Number.isFinite(v) && u >= -1 && u <= 2 && v >= -1 && v <= 2);

/** Toile carrée transparente. */
function toile(taille) { return { taille, px: Buffer.alloc(taille * taille * 4) }; }

/** Voile très léger sur l'intérieur des triangles (là où rien n'est encore dessiné). */
function remplir(t, triangles, [r, g, b, a]) {
  const W = t.taille, px = t.px;
  for (const T of triangles) {
    if (!dessinable(T)) continue;
    // Balayage ligne par ligne : sur chaque ligne de pixels, l'intervalle couvert par le triangle.
    const P = T.map(([u, v]) => [u * W, v * W]).sort((m, n) => m[1] - n[1]);
    const y0 = Math.max(0, Math.ceil(P[0][1] - 0.5)), y1 = Math.min(W - 1, Math.floor(P[2][1] - 0.5));
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      // Grand côté (P0 → P2) et côté court du demi-triangle où tombe la ligne.
      const xa0 = P[0][0] + (P[2][0] - P[0][0]) * (py - P[0][1]) / (P[2][1] - P[0][1]);
      const [c0, c1] = py < P[1][1] ? [P[0], P[1]] : [P[1], P[2]];
      const xa1 = c1[1] === c0[1] ? c1[0] : c0[0] + (c1[0] - c0[0]) * (py - c0[1]) / (c1[1] - c0[1]);
      const xa = Math.min(xa0, xa1), xb = Math.max(xa0, xa1);
      const x0 = Math.max(0, Math.ceil(xa - 0.5)), x1 = Math.min(W - 1, Math.floor(xb - 0.5));
      for (let x = x0, i = (y * W + x0) * 4; x <= x1; x++, i += 4) {
        if (px[i + 3] === 0) { px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a; }
      }
    }
  }
}

/** Arêtes des triangles, 1 pixel. */
function tracer(t, triangles, [r, g, b, a]) {
  const W = t.taille, px = t.px;
  for (const T of triangles) {
    if (!dessinable(T)) continue;
    for (let e = 0; e < 3; e++) {
      const [u0, v0] = T[e], [u1, v1] = T[(e + 1) % 3];
      const n = Math.ceil(Math.max(Math.abs(u1 - u0), Math.abs(v1 - v0)) * W) + 1;
      for (let s = 0; s <= n; s++) {
        const x = Math.floor((u0 + (u1 - u0) * s / n) * W), y = Math.floor((v0 + (v1 - v0) * s / n) * W);
        if (x < 0 || y < 0 || x >= W || y >= W) continue;
        const i = (y * W + x) * 4;
        px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
      }
    }
  }
}

module.exports = { toile, remplir, tracer };
