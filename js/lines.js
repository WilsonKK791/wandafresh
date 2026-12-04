// Détection des lignes de la main par analyse d'image classique (sans IA).
//
// 1. La paume est redressée dans un repère propre à la main, grâce aux points MediaPipe :
//    s = 0 à la base de l'index, 1 à la base de l'auriculaire ; t = 0 sur la rangée des
//    articulations, 1 au poignet. Les deux mains et toutes les orientations se ramènent au même repère.
// 2. Le contraste est normalisé localement (moyenne et écart-type glissants) pour gommer
//    l'éclairage et la couleur de peau.
// 3. Un filtre directionnel (12 orientations) répond aux sillons plus sombres que leurs bords : les plis.
// 4. Pour chaque ligne principale, une programmation dynamique cherche, dans sa zone anatomique,
//    le chemin continu qui suit le mieux les plis. On garde ensuite la partie réellement marquée.
// 5. La géométrie des chemins (longueur, pente, courbure, départ) donne les réponses chirologiques.

const NS = 240;                    // résolution du repère (colonnes)
const S0 = -0.42, S1 = 1.18;       // étendue en s (côté pouce négatif)
const T0 = 0, T1 = 1.04;           // étendue en t

function frame(P) {
  const o = P[5];
  const A = { x: P[17].x - o.x, y: P[17].y - o.y };
  const mid = { x: (P[5].x + P[17].x) / 2, y: (P[5].y + P[17].y) / 2 };
  const D = { x: P[0].x - mid.x, y: P[0].y - mid.y };
  const det = A.x * D.y - A.y * D.x;
  const toST = (p) => {
    const dx = p.x - o.x, dy = p.y - o.y;
    return { s: (dx * D.y - dy * D.x) / det, t: (A.x * dy - A.y * dx) / det };
  };
  const toXY = (s, t) => ({ x: o.x + s * A.x + t * D.x, y: o.y + s * A.y + t * D.y });
  return { A, D, toST, toXY, lenA: Math.hypot(A.x, A.y), lenD: Math.hypot(D.x, D.y) };
}

// Flou par boîte séparable (3 passes ≈ gaussienne)
function boxBlur(src, w, h, r) {
  let a = Float32Array.from(src), b = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      let acc = 0; const row = y * w;
      for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc / (2 * r + 1);
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1);
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

function pointInPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.t > p.t) !== (b.t > p.t) && p.s < ((b.s - a.s) * (p.t - a.t)) / (b.t - a.t) + a.s) inside = !inside;
  }
  return inside;
}
function distToPoly(p, poly) {
  let m = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    const vx = b.s - a.s, vt = b.t - a.t, L = vx * vx + vt * vt;
    const u = Math.max(0, Math.min(1, ((p.s - a.s) * vx + (p.t - a.t) * vt) / L));
    m = Math.min(m, Math.hypot(p.s - a.s - u * vx, p.t - a.t - u * vt));
  }
  return m;
}

// Échantillonne la paume redressée en niveaux de gris
function sample(img, F) {
  const cell = (F.lenA * (S1 - S0)) / NS;              // pixels source par cellule
  const NT = Math.round((F.lenD * (T1 - T0)) / cell);
  const k = Math.min(1, 1.4 / cell);                    // on réduit l'image si elle est très grande
  const W = Math.max(1, Math.round(img.naturalWidth * k)), H = Math.max(1, Math.round(img.naturalHeight * k));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, W, H);
  const data = cx.getImageData(0, 0, W, H).data;
  const g = new Float32Array(NS * NT), inImg = new Uint8Array(NS * NT);
  for (let r = 0; r < NT; r++) {
    const t = T0 + ((r + 0.5) / NT) * (T1 - T0);
    for (let c = 0; c < NS; c++) {
      const s = S0 + ((c + 0.5) / NS) * (S1 - S0);
      const p = F.toXY(s, t);
      const x = p.x * k - 0.5, y = p.y * k - 0.5;
      const x0 = Math.floor(x), y0 = Math.floor(y);
      if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) continue;
      inImg[r * NS + c] = 1;
      const fx = x - x0, fy = y - y0;
      const lum = (i) => 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
      const i00 = (y0 * W + x0) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4;
      g[r * NS + c] = (lum(i00) * (1 - fx) + lum(i10) * fx) * (1 - fy) + (lum(i01) * (1 - fx) + lum(i11) * fx) * fy;
    }
  }
  return { g, inImg, NT };
}

// Filtre de plis : centre plus sombre que deux bandes parallèles
function ridge(N, mask, NT) {
  const R = new Float32Array(NS * NT);
  const H = 6, d = 3, K = 12;
  const dirs = [];
  for (let k = 0; k < K; k++) {
    const a = (Math.PI * k) / K, ux = Math.cos(a), uy = Math.sin(a);
    const pts = [];
    for (let j = -H; j <= H; j++) pts.push([Math.round(j * ux), Math.round(j * uy), Math.round(j * ux - d * uy), Math.round(j * uy + d * ux), Math.round(j * ux + d * uy), Math.round(j * uy - d * ux)]);
    dirs.push(pts);
  }
  const at = (r, c) => (r < 0 || c < 0 || r >= NT || c >= NS ? 0 : N[r * NS + c]);
  for (let r = 0; r < NT; r++) {
    for (let c = 0; c < NS; c++) {
      if (!mask[r * NS + c]) continue;
      let best = 0;
      for (const pts of dirs) {
        let center = 0, side1 = 0, side2 = 0;
        for (const [cx, cy, ax, ay, bx, by] of pts) { center += at(r + cy, c + cx); side1 += at(r + ay, c + ax); side2 += at(r + by, c + bx); }
        // les deux côtés doivent être plus clairs : on prend le plus faible des deux contrastes
        const v = Math.min(side1, side2) - center;
        if (v > best) best = v;
      }
      R[r * NS + c] = best;
    }
  }
  return R;
}

// Programmation dynamique : meilleur chemin continu le long d'un axe
// steps : indices successifs le long de la ligne ; band(i) -> [lo, hi] en position transverse ; val(step, pos)
function bestPath(steps, band, val, maxJump = 2, lambda = 0.35) {
  let prev = null, prevLo = 0;
  const back = [];
  for (let i = 0; i < steps.length; i++) {
    const [lo, hi0] = band(steps[i]);
    const hi = Math.max(lo, hi0);
    const cur = new Float32Array(Math.max(1, hi - lo + 1)).fill(-Infinity);
    const arg = new Int16Array(cur.length);
    for (let p = lo; p <= hi; p++) {
      const v = val(steps[i], p);
      if (!prev) { cur[p - lo] = v; continue; }
      let best = -Infinity, bi = 0;
      for (let dp = -maxJump; dp <= maxJump; dp++) {
        const q = p + dp - prevLo;
        if (q < 0 || q >= prev.length) continue;
        const sc = prev[q] - lambda * Math.abs(dp);
        if (sc > best) { best = sc; bi = p + dp; }
      }
      cur[p - lo] = best + v; arg[p - lo] = bi;
    }
    back.push({ lo, arg }); prev = cur; prevLo = lo;
  }
  let p = prevLo + prev.indexOf(Math.max(...prev));
  const path = new Array(steps.length);
  for (let i = steps.length - 1; i >= 0; i--) { path[i] = p; if (i > 0) p = back[i].arg[p - back[i].lo]; }
  return path;
}

// Segments réellement marqués le long d'un chemin
function strongRun(vals, tau, maxGap) {
  const sm = vals.map((_, i) => { let a = 0, n = 0; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < vals.length) { a += vals[j]; n++; } return a / n; });
  let best = null, start = -1, lastStrong = -1;
  for (let i = 0; i <= sm.length; i++) {
    const strong = i < sm.length && sm[i] > tau;
    if (strong) { if (start < 0 || i - lastStrong > maxGap) { start = i; } lastStrong = i; }
    if (start >= 0 && (i === sm.length || (!strong && i - lastStrong > maxGap))) {
      if (!best || lastStrong - start > best[1] - best[0]) best = [start, lastStrong];
      if (i < sm.length) start = -1;
    }
  }
  const frac = sm.filter((v) => v > tau).length / sm.length;
  return { run: best, frac, mean: sm.reduce((a, b) => a + b, 0) / sm.length, sm };
}

export function detectLines(img, P) {
  const F = frame(P);
  const { g, inImg, NT } = sample(img, F);
  const colS = (c) => S0 + ((c + 0.5) / NS) * (S1 - S0);
  const rowT = (r) => T0 + ((r + 0.5) / NT) * (T1 - T0);
  const sToC = (s) => Math.max(0, Math.min(NS - 1, Math.round(((s - S0) / (S1 - S0)) * NS - 0.5)));
  const tToR = (t) => Math.max(0, Math.min(NT - 1, Math.round(((t - T0) / (T1 - T0)) * NT - 0.5)));

  // Masque de la paume (polygone des points de repère, rétréci pour éviter les bords de la main)
  const st = [0, 1, 2, 5, 9, 13, 17].map((i) => F.toST(P[i]));
  const w0 = st[0];
  const poly = [
    w0, st[1],
    { s: st[2].s * 0.6 + st[3].s * 0.4, t: st[2].t * 0.6 + st[3].t * 0.4 }, // le pouce s'écarte : on resserre
    { s: st[3].s, t: st[3].t - 0.04 }, { s: st[4].s, t: st[4].t - 0.06 }, { s: st[5].s, t: st[5].t - 0.06 },
    { s: st[6].s + 0.1, t: st[6].t - 0.02 }, { s: st[6].s + 0.12, t: 0.5 }, { s: (st[6].s + w0.s) / 2 + 0.1, t: (0.5 + w0.t) / 2 + 0.1 },
  ];
  const mask = new Uint8Array(NS * NT);
  for (let r = 0; r < NT; r++) for (let c = 0; c < NS; c++) {
    const p = { s: colS(c), t: rowT(r) };
    if (inImg[r * NS + c] && p.t > 0.0 && pointInPoly(p, poly) && distToPoly(p, poly) > 0.035) mask[r * NS + c] = 1;
  }

  // Normalisation locale du contraste
  const mean = boxBlur(g, NS, NT, 9);
  const dev = new Float32Array(g.length);
  for (let i = 0; i < g.length; i++) dev[i] = (g[i] - mean[i]) ** 2;
  const sd = boxBlur(dev, NS, NT, 9);
  const N0 = new Float32Array(g.length);
  for (let i = 0; i < g.length; i++) N0[i] = (g[i] - mean[i]) / (Math.sqrt(sd[i]) + 4);
  const N = boxBlur(N0, NS, NT, 1);

  const R = ridge(N, mask, NT);
  const inside = []; for (let i = 0; i < R.length; i++) if (mask[i]) inside.push(R[i]);
  inside.sort((a, b) => a - b);
  const p95 = inside[Math.floor(inside.length * 0.95)] || 1;
  for (let i = 0; i < R.length; i++) R[i] = Math.min(1.5, R[i] / p95);
  const at = (r, c) => R[r * NS + c];
  const TAU = 0.42, GAP = 8;

  const range = (a, b) => { const out = []; const st = a <= b ? 1 : -1; for (let i = a; st > 0 ? i <= b : i >= b; i += st) out.push(i); return out; };
  const result = { paths: {}, answers: {}, quality: {} };
  const toPts = (pairs) => pairs.map(([s, t]) => F.toXY(s, t));

  // ---- Ligne du cœur : de l'auriculaire (s≈1) vers l'index (s≈0), haut de la paume
  const hCols = range(sToC(1.1), sToC(-0.08));
  const heartRows = bestPath(hCols, () => [tToR(0.0), tToR(0.36)], (c, r) => at(r, c) - 0.25 * rowT(r), 1);
  const heartVals = hCols.map((c, i) => at(heartRows[i], c));
  const heart = strongRun(heartVals, TAU, GAP);
  // La ligne du cœur s'arrête quand elle rejoint la base des doigts
  let heartToFingers = false;
  if (heart.run) {
    for (let i = heart.run[0]; i <= heart.run[1]; i++) if (rowT(heartRows[i]) < 0.035) { heart.run[1] = Math.max(heart.run[0], i); heartToFingers = true; break; }
  }

  // ---- Ligne de tête : sous la ligne du cœur, du côté du pouce vers le bord opposé
  const heartT = new Map(hCols.map((c, i) => [c, rowT(heartRows[i])]));
  const headCols = range(sToC(-0.06), sToC(1.1));
  const headRows = bestPath(headCols, (c) => [tToR(Math.max(0.18, (heartT.get(c) ?? 0.2) + 0.07)), tToR(0.82)], (c, r) => at(r, c), 1);
  const headVals = headCols.map((c, i) => at(headRows[i], c));
  const head = strongRun(headVals, TAU, GAP);

  // ---- Ligne de vie : autour du pouce, de la jonction pouce-index vers le poignet
  const lifeRows = range(tToR(0.15), tToR(1.0));
  const lifeExp = (t) => 0.02 + 0.32 * Math.sin(Math.PI * Math.min(1, (t - 0.15) / 1.1));
  const lifeCols = bestPath(lifeRows, () => [sToC(-0.32), sToC(0.68)], (r, c) => at(r, c) - 0.9 * Math.abs(colS(c) - lifeExp(rowT(r))));
  const lifeVals = lifeRows.map((r, i) => at(r, lifeCols[i]));
  const life = strongRun(lifeVals, TAU, GAP);

  // ---- Ligne du destin : verticale au centre, du poignet vers le majeur
  const lifeS = new Map(lifeRows.map((r, i) => [r, colS(lifeCols[i])]));
  const fateRows = range(tToR(1.0), tToR(0.12));
  const fateCols = bestPath(fateRows, (r) => [sToC(Math.max(0.18, (lifeS.get(r) ?? 0) + 0.1)), sToC(0.8)], (r, c) => at(r, c), 1);
  const fateVals = fateRows.map((r, i) => at(r, fateCols[i]));
  const fate = strongRun(fateVals, TAU + 0.05, 5);

  // ---- Ligne du soleil : verticale sous l'annulaire
  const sunRows = range(tToR(0.75), tToR(0.1));
  const sunCols = bestPath(sunRows, (r) => [sToC(Math.max(0.55, (lifeS.get(r) ?? 0) + 0.1)), sToC(0.9)], (r, c) => at(r, c), 1);
  const sun = strongRun(sunRows.map((r, i) => at(r, sunCols[i])), TAU + 0.05, 4);

  const seg = (run, n) => (run ? [run[0], run[1]] : [0, -1]);
  const lenOf = (run) => (run ? run[1] - run[0] + 1 : 0);

  // Chemins (parties marquées) en coordonnées image, pour l'affichage
  const mk = (cols, rows, run, horizontal) => {
    if (!run) return null;
    const pts = [];
    for (let i = run[0]; i <= run[1]; i += 2) pts.push([colS(cols[i]), rowT(rows[i])]);
    return toPts(pts);
  };
  result.paths.heart = mk(hCols, heartRows, heart.run, true);
  result.paths.head = mk(headCols, headRows, head.run, true);
  result.paths.life = mk(lifeCols, lifeRows, life.run, false);
  const fateOK = fate.run && lenOf(fate.run) > fateRows.length * 0.28;
  result.paths.fate = fateOK ? mk(fateCols, fateRows, fate.run, false) : null;
  const sunOK = sun.run && lenOf(sun.run) > sunRows.length * 0.35;
  result.paths.sun = sunOK ? mk(sunCols, sunRows, sun.run, false) : null;

  // ---- Interprétation géométrique
  const a = result.answers;
  const phys = (ds, dt) => Math.atan2(dt * F.lenD, ds * F.lenA) * 180 / Math.PI;

  // Ligne simienne : un seul pli fort qui traverse, et pas de ligne de tête distincte
  const heartSpan = heart.run ? colS(hCols[heart.run[0]]) - colS(hCols[heart.run[1]]) : 0;
  const simian = heart.run && heartSpan > 0.95 && head.frac < 0.2 && rowT(heartRows[heart.run[1]]) > 0.22;
  a.fusion = simian ? 'simienne' : 'distinctes';

  if (heart.run) {
    const endS = colS(hCols[heart.run[1]]);
    const endT = rowT(heartRows[heart.run[1]]);
    const startT = rowT(heartRows[heart.run[0]]);
    const rise = startT - endT; // positif si la ligne monte vers les doigts
    a.heartEnd = !heartToFingers && endS < -0.02 && rise < 0.05 ? 'droite' : endS < 0.1 ? 'jupiter' : endS < 0.24 ? 'entre' : 'saturne';
    a.heartShape = rise > 0.06 || heartToFingers ? 'courbe' : 'droite';
  }
  if (head.run) {
    const s0 = colS(headCols[head.run[0]]), s1 = colS(headCols[head.run[1]]);
    const t0 = rowT(headRows[head.run[0]]), t1 = rowT(headRows[head.run[1]]);
    a.headLen = s1 < 0.5 ? 'courte' : s1 < 0.88 ? 'moyenne' : 'longue';
    const ang = phys(s1 - s0, t1 - t0);
    a.headSlope = ang < 10 ? 'droite' : ang < 24 ? 'legere' : 'plongeante';
    // Départ : la ligne de vie passe-t-elle tout près du début de la ligne de tête ?
    if (life.run) {
      const lr = lifeRows.findIndex((r) => rowT(r) >= t0);
      const ls = lr >= 0 ? colS(lifeCols[lr]) : null;
      a.headStart = ls !== null && Math.abs(ls - s0) < 0.12 && s0 < 0.12 ? 'liee' : 'separee';
    }
  }
  if (life.run) {
    const maxS = Math.max(...lifeCols.slice(life.run[0], life.run[1] + 1).map(colS));
    a.lifeArc = maxS > 0.3 ? 'large' : 'serree';
    a.lifeQuality = life.frac > 0.72 && life.mean > 0.62 ? 'nette' : lenOf(life.run) < lifeRows.length * 0.55 ? 'coupee' : 'fine';
  }
  if (!fateOK) a.fate = 'absente';
  else {
    const startT = rowT(fateRows[fate.run[0]]), startS = colS(fateCols[fate.run[0]]);
    const ls = lifeS.get(fateRows[fate.run[0]]);
    a.fate = startT < 0.62 ? 'tardive' : ls !== undefined && Math.abs(startS - ls) < 0.1 ? 'vie' : startS > 0.52 ? 'lune' : 'poignet';
  }
  a.sun = sunOK ? 'presente' : 'absente';

  // Densité des lignes secondaires : plis forts hors des lignes principales
  let strong = 0, total = 0;
  for (let r = 0; r < NT; r++) for (let c = 0; c < NS; c++) if (mask[r * NS + c]) { total++; if (R[r * NS + c] > 0.6) strong++; }
  a.lines = strong / total > 0.075 ? 'beaucoup' : 'peu';

  // Qualité : contraste global des plis (photo floue ⇒ faible)
  result.quality = { heart: heart.frac, head: head.frac, life: life.frac, fate: fate.frac, contrast: p95 };
  result.debug = { R, NT, NS, mask, S0, S1, T0, T1,
    full: { heart: hCols.map((c, i) => [c, heartRows[i]]), head: headCols.map((c, i) => [c, headRows[i]]), life: lifeRows.map((r, i) => [lifeCols[i], r]), fate: fateRows.map((r, i) => [fateCols[i], r]), sun: sunRows.map((r, i) => [sunCols[i], r]) } };
  return result;
}
