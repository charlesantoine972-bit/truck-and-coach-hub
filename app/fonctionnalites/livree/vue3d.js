/* Atelier livrée : vue 3D du véhicule (WebGL2, sans bibliothèque).
   Lit le format « TCH3 » écrit par tch-livree (voir enregistrer3d dans tch-livree/gabarits.js) :
   en-tête « TCH3 », version 1 ou 2, nombre de groupes ; par groupe (drapeaux, sommets, indices ; en version 2 aussi la texture
   du jeu, numéro dans le catalogue ou 0xFFFFFFFF, et sa teinte 0xRRGGBB) ;
   puis par groupe : positions f32×3, normales f32×3, UV f32×2, indices u16 (complétés à 4 octets).
   Drapeaux : 1 = peint (reçoit la texture de livrée), 2 = accessoire qui partage la peinture, 4 = verre, 8 = découpé selon
   la transparence de sa texture (décalques) ;
   les 24 bits hauts, s'ils ne sont pas nuls, donnent la couleur simple de la pièce (rouge, vert, bleu), lue dans son matériau. */

/* Vue de départ (lacet 2.4 dans livreeCreerVue) : l'avant du véhicule, de trois quarts ; l'avant des modèles SCS regarde vers +z */
const LIV3D_PEINT = 1, LIV3D_ACCESSOIRE = 2, LIV3D_VERRE = 4, LIV3D_DECOUPE = 8;

/* Format « TCH3 » → {groupes, centre, rayon} ; lève une erreur si le fichier est incohérent */
function livreeLireTch3d(buf){
  const dv = new DataView(buf), u = (o) => dv.getUint32(o, true);
  const version = buf.byteLength >= 12 ? u(4) : 0, tete = version === 2 ? 20 : 12;
  if (buf.byteLength < 12 || String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'TCH3' || (version !== 1 && version !== 2)) throw new Error('format');
  const n = u(8);
  if (n > 100000 || 12 + tete * n > buf.byteLength) throw new Error('format');
  const groupes = [];
  let o = 12 + tete * n;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < n; k++) {
    const h = 12 + tete * k, drapeaux = u(h), s = u(h + 4), ni = u(h + 8);
    const tex = version === 2 && u(h + 12) !== 0xffffffff ? u(h + 12) : -1, rgb = version === 2 ? u(h + 16) : 0xffffff;
    if (o + 32 * s + 2 * ni > buf.byteLength) throw new Error('format');
    const pos = new Float32Array(buf, o, 3 * s); o += 12 * s;
    const nor = new Float32Array(buf, o, 3 * s); o += 12 * s;
    const uv = new Float32Array(buf, o, 2 * s); o += 8 * s;
    const idx = new Uint16Array(buf, o, ni); o = (o + 2 * ni + 3) & ~3;
    for (let i = 0; i < ni; i++) if (idx[i] >= s) throw new Error('format');
    if (!(drapeaux & LIV3D_ACCESSOIRE)) for (let j = 0; j < 3 * s; j++) { const c = j % 3; if (pos[j] < min[c]) min[c] = pos[j]; if (pos[j] > max[c]) max[c] = pos[j]; }
    groupes.push({ drapeaux, pos, nor, uv, idx, tex, teinte: [(rgb >>> 16) / 255, ((rgb >>> 8) & 255) / 255, (rgb & 255) / 255] });
  }
  if (!(min[0] <= max[0])) throw new Error('vide');
  const centre = [0, 1, 2].map(c => (min[c] + max[c]) / 2);
  const rayon = Math.max(0.1, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2);
  return { groupes, centre, rayon };
}

/* Texture du jeu écrite par tch-livree (voir texture3d dans tch-livree/textures.js) : « TCH3 », version 4, code du format
   (1 BC1, 3 BC3, 7 BC7, 32 RVBA), largeur, hauteur, nombre de mipmaps, puis chaque mipmap (taille u32, octets, complétés à 4).
   → {format, l, h, mips: [Uint8Array]} ; lève une erreur si le fichier est incohérent. */
function livreeLireTexture(buf){
  const dv = new DataView(buf), u = (o) => dv.getUint32(o, true);
  if (buf.byteLength < 24 || String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'TCH3' || u(4) !== 4) throw new Error('format');
  const t = { format: u(8), l: u(12), h: u(16), mips: [] }, n = u(20);
  if (!t.l || !t.h || t.l > 8192 || t.h > 8192 || n > 16) throw new Error('format');
  let o = 24;
  for (let i = 0; i < n; i++) {
    if (o + 4 > buf.byteLength) throw new Error('format');
    const k = u(o); o += 4;
    if (o + k > buf.byteLength) throw new Error('format');
    t.mips.push(new Uint8Array(buf, o, k)); o = (o + k + 3) & ~3;
  }
  return t;
}

const LIV3D_VS = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUv;
uniform mat4 uMvp;
out vec3 vPos; out vec3 vNor; out vec2 vUv;
void main(){ vPos = aPos; vNor = aNor; vUv = aUv; gl_Position = uMvp * vec4(aPos, 1.0); }`;
const LIV3D_FS = `#version 300 es
precision highp float;
in vec3 vPos; in vec3 vNor; in vec2 vUv;
uniform sampler2D uTex; uniform sampler2D uBase; uniform int uMode; uniform vec3 uOeil; uniform vec4 uCouleur; uniform bool uDecoupe;
out vec4 sortie;
void main(){
  vec3 n = length(vNor) > 0.5 ? normalize(vNor) : normalize(cross(dFdx(vPos), dFdy(vPos)));
  vec3 l = normalize(uOeil - vPos);
  float e = 0.38 + 0.62 * abs(dot(n, l));
  vec4 c = uCouleur;
  if (uMode == 1) { vec4 t = texture(uTex, vUv); c = vec4(mix(vec3(0.93), t.rgb, t.a), 1.0); }
  if (uMode == 2) { vec4 t = texture(uBase, vUv); if (uDecoupe && t.a < 0.5) discard; c = vec4(t.rgb * uCouleur.rgb, 1.0); }
  sortie = vec4(c.rgb * e, c.a);
}`;

/* Petites matrices 4×4 (colonnes d'abord, comme WebGL) */
function liv3dPerspective(fov, asp, pres, loin){
  const f = 1 / Math.tan(fov / 2), d = 1 / (pres - loin);
  return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (loin + pres) * d, -1, 0, 0, 2 * loin * pres * d, 0];
}
function liv3dRegard(oeil, cible){
  const sous = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const vect = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = norm(sous(oeil, cible)), x = norm(vect([0, 1, 0], z)), y = vect(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pt(x, oeil), -pt(y, oeil), -pt(z, oeil), 1];
}
function liv3dProduit(a, b){
  const r = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) r[4 * c + l] += a[4 * k + l] * b[4 * c + k];
  return r;
}

/* Vue 3D sur un <canvas> : null si WebGL2 manque. Couleurs des pièces non peintes lues dans les tokens du thème. */
function livreeCreerVue(canvas){
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
  if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram(), vs = shader(gl.VERTEX_SHADER, LIV3D_VS), fs = shader(gl.FRAGMENT_SHADER, LIV3D_FS);
  gl.attachShader(prog, vs); gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Atelier livrée, vue 3D :', gl.getProgramInfoLog(prog)); return null; }
  const loc = (n) => gl.getUniformLocation(prog, n);
  const U = { mvp: loc('uMvp'), tex: loc('uTex'), base: loc('uBase'), mode: loc('uMode'), oeil: loc('uOeil'), couleur: loc('uCouleur'), decoupe: loc('uDecoupe') };
  // Textures du jeu : envoyées telles quelles (BC1, BC3, BC7) si la carte graphique les accepte, sinon couleur simple
  const S3TC = gl.getExtension('WEBGL_compressed_texture_s3tc'), BPTC = gl.getExtension('EXT_texture_compression_bptc');
  const FORMAT_GL = { 1: S3TC && S3TC.COMPRESSED_RGBA_S3TC_DXT1_EXT, 3: S3TC && S3TC.COMPRESSED_RGBA_S3TC_DXT5_EXT, 7: BPTC && BPTC.COMPRESSED_RGBA_BPTC_UNORM_EXT };
  let bases = new Map();
  const A = { pos: gl.getAttribLocation(prog, 'aPos'), nor: gl.getAttribLocation(prog, 'aNor'), uv: gl.getAttribLocation(prog, 'aUv') };
  const tex = gl.createTexture();
  const etat = { modele: null, vaos: [], lacet: 2.4, tangage: 0.28, distance: 1, accessoires: false, texture: false, demande: 0 };

  function liberer(){
    etat.vaos.forEach(v => { gl.deleteVertexArray(v.vao); v.tampons.forEach(t => gl.deleteBuffer(t)); });
    etat.vaos = [];
    bases.forEach(t => gl.deleteTexture(t)); bases = new Map();
  }
  /* Texture du jeu (livreeLireTexture) → texture WebGL, ou null si son format n'est pas accepté */
  function base(t){
    const fmt = t.format === 32 ? null : FORMAT_GL[t.format];
    if (t.format !== 32 && !fmt) return null;
    while (gl.getError() !== gl.NO_ERROR) { /* erreurs plus anciennes : sans rapport avec cette texture */ }
    const x = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    t.mips.forEach((m, i) => {
      const l = Math.max(1, t.l >> i), h = Math.max(1, t.h >> i);
      if (fmt) gl.compressedTexImage2D(gl.TEXTURE_2D, i, fmt, l, h, 0, m);
      else gl.texImage2D(gl.TEXTURE_2D, i, gl.RGBA, l, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, m);
    });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, t.mips.length - 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE0);
    return gl.getError() === gl.NO_ERROR ? x : (gl.deleteTexture(x), null);
  }
  function tampon(cible, donnees){ const t = gl.createBuffer(); gl.bindBuffer(cible, t); gl.bufferData(cible, donnees, gl.STATIC_DRAW); return t; }
  function dessiner(){
    etat.demande = 0;
    const l = canvas.clientWidth, h = canvas.clientHeight, r = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(l * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(l * r); canvas.height = Math.round(h * r); }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const m = etat.modele;
    if (!m || !l || !h) return;
    const d = etat.distance * m.rayon * 2.6, c = m.centre;
    const oeil = [c[0] + d * Math.cos(etat.tangage) * Math.sin(etat.lacet), c[1] + d * Math.sin(etat.tangage), c[2] + d * Math.cos(etat.tangage) * Math.cos(etat.lacet)];
    const mvp = liv3dProduit(liv3dPerspective(0.7, l / h, Math.max(0.01, d - 2 * m.rayon), d + 2 * m.rayon), liv3dRegard(oeil, c));
    gl.useProgram(prog);
    gl.uniformMatrix4fv(U.mvp, false, mvp);
    gl.uniform3fv(U.oeil, oeil);
    gl.uniform1i(U.tex, 0); gl.uniform1i(U.base, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.enable(gl.DEPTH_TEST);
    const css = getComputedStyle(canvas);
    const teinte = (nom, defaut) => { const v = css.getPropertyValue(nom).trim().match(/^#([0-9a-f]{6})$/i); return v ? [0, 2, 4].map(i => parseInt(v[1].slice(i, i + 2), 16) / 255) : defaut; };
    const piece = teinte('--livree-3d-piece', [0.36, 0.39, 0.43]), verre = teinte('--livree-3d-verre', [0.12, 0.16, 0.2]);
    // Opaques d'abord, puis le verre (transparent, sans écrire la profondeur)
    for (const passe of [0, 1]) {
      // Alpha du canevas : additionné, pas mélangé, sinon chaque vitre rendait le canevas transparent et le fond clair de la
      // page passait au travers (vitres blanches, remarque de Charles du 10 décembre)
      if (passe) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
      for (const v of etat.vaos) {
        const f = v.drapeaux;
        if ((f & LIV3D_ACCESSOIRE) && !etat.accessoires) continue;
        if (!!(f & LIV3D_VERRE) !== !!passe) continue;
        const peint = f & LIV3D_PEINT, tb = !peint && !(f & LIV3D_VERRE) ? bases.get(v.tex) : null;
        gl.uniform1i(U.mode, peint && etat.texture ? 1 : tb ? 2 : 0);
        gl.uniform1i(U.decoupe, !!(f & LIV3D_DECOUPE));
        if (tb) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tb); gl.activeTexture(gl.TEXTURE0); }
        const rgb = f >>> 8, propre = rgb ? [(rgb >>> 16) / 255, ((rgb >>> 8) & 255) / 255, (rgb & 255) / 255, 1] : null;
        // Verre : teinte sombre et peu couvrante (à 0,55 le pare-brise paraissait embué, remarque de Charles du 10 décembre)
        gl.uniform4fv(U.couleur, f & LIV3D_VERRE ? [...verre, 0.3] : peint ? [0.8, 0.81, 0.83, 1] : tb ? [...v.teinte, 1] : propre || [...piece, 1]);
        gl.bindVertexArray(v.vao);
        gl.drawElements(gl.TRIANGLES, v.n, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindVertexArray(null);
  }
  const redessiner = () => { if (!etat.demande) etat.demande = requestAnimationFrame(dessiner); };
  const suivi = new ResizeObserver(redessiner);
  suivi.observe(canvas);

  return {
    /* Modèle lu par livreeLireTch3d */
    charger(modele){
      liberer();
      etat.modele = modele;
      for (const g of modele.groupes) {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const tampons = [[A.pos, g.pos, 3], [A.nor, g.nor, 3], [A.uv, g.uv, 2]].map(([a, d, k]) => {
          const t = tampon(gl.ARRAY_BUFFER, d);
          gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, 0, 0);
          return t;
        });
        tampons.push(tampon(gl.ELEMENT_ARRAY_BUFFER, g.idx));
        etat.vaos.push({ vao, tampons, n: g.idx.length, drapeaux: g.drapeaux, tex: g.tex === undefined ? -1 : g.tex, teinte: g.teinte || [1, 1, 1] });
      }
      gl.bindVertexArray(null);
      // Textures du jeu du modèle (numéro → texture lue), envoyées une fois
      if (modele.textures) for (const [i, t] of modele.textures) { const x = base(t); if (x) bases.set(i, x); }
      this.recentrer();
    },
    /* Texture des pièces peintes : une image (template ou livrée importée), ou null pour un gris uni */
    texture(image){
      etat.texture = !!image;
      if (image) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      }
      redessiner();
    },
    tailleMax: () => gl.getParameter(gl.MAX_TEXTURE_SIZE),
    accessoires(oui){ etat.accessoires = !!oui; redessiner(); },
    aDesAccessoires: () => etat.vaos.some(v => v.drapeaux & LIV3D_ACCESSOIRE),
    tourner(dl, dt){ etat.lacet += dl; etat.tangage = Math.max(-1.45, Math.min(1.45, etat.tangage + dt)); redessiner(); },
    zoomer(f){ etat.distance = Math.max(0.25, Math.min(4, etat.distance * f)); redessiner(); },
    recentrer(){ etat.lacet = 2.4; etat.tangage = 0.28; etat.distance = 1; redessiner(); },
    redessiner,
    vider(){ liberer(); etat.modele = null; redessiner(); },
  };
}
