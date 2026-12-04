// Détection de la main (MediaPipe Hand Landmarker, exécuté localement dans le navigateur)
// et mesures morphologiques dérivées des 21 points de repère.
// Points : 0 poignet ; pouce 1-4 ; index 5-8 ; majeur 9-12 ; annulaire 13-16 ; auriculaire 17-20.

let landmarkerPromise = null;

export function loadLandmarker(onStatus = () => {}) {
  if (landmarkerPromise) return landmarkerPromise;
  landmarkerPromise = (async () => {
    onStatus('Chargement du modèle de détection…');
    const base = new URL('../', import.meta.url);
    const { HandLandmarker } = await import(new URL('vendor/mediapipe/vision_bundle.mjs', base).href);
    const fileset = {
      wasmLoaderPath: new URL('vendor/mediapipe/vision_wasm_internal.js', base).href,
      wasmBinaryPath: new URL('vendor/mediapipe/vision_wasm_internal.wasm', base).href,
    };
    const lm = await HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: new URL('models/hand_landmarker.task', base).href, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numHands: 1,
      minHandDetectionConfidence: 0.4,
    });
    onStatus('');
    return lm;
  })();
  landmarkerPromise.catch(() => { landmarkerPromise = null; });
  return landmarkerPromise;
}

export async function detectHand(img, onStatus) {
  const lm = await loadLandmarker(onStatus);
  const res = lm.detect(img);
  if (!res.landmarks || !res.landmarks.length) return null;
  // Coordonnées en pixels pour respecter le rapport largeur/hauteur de l'image
  const w = img.naturalWidth, h = img.naturalHeight;
  return res.landmarks[0].map((p) => ({ x: p.x * w, y: p.y * h }));
}

const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const path = (P, ids) => ids.slice(1).reduce((s, id, i) => s + d(P[ids[i]], P[id]), 0);

export function measure(P) {
  const palmLen = d(P[0], P[9]);
  const palmWidth = d(P[5], P[17]);
  const index = path(P, [5, 6, 7, 8]);
  const middle = path(P, [9, 10, 11, 12]);
  const ring = path(P, [13, 14, 15, 16]);
  const thumb = path(P, [2, 3, 4]);
  // Axe de la main : du poignet vers la base du majeur
  const ax = { x: (P[9].x - P[0].x) / palmLen, y: (P[9].y - P[0].y) / palmLen };
  const proj = (p) => (p.x - P[0].x) * ax.x + (p.y - P[0].y) * ax.y;
  return {
    palmRatio: palmLen / palmWidth,
    fingerRatio: middle / palmLen,
    digitRatio: index / ring, // 2D:4D approché
    pinkyReach: (proj(P[20]) - proj(P[15])) / palmLen, // > 0 : l'auriculaire dépasse le pli de l'annulaire
    thumbRatio: thumb / index,
  };
}

// Seuils calibrés sur la géométrie des points MediaPipe (articulations, pas plis cutanés).
// Ce sont des suggestions : l'utilisateur peut toujours corriger.
export function suggest(m) {
  return {
    palm: m.palmRatio < 1.5 ? 'carree' : 'rect',
    fingers: m.fingerRatio < 1.0 ? 'courts' : 'longs',
    jupiter: m.digitRatio > 1.02 ? 'index' : m.digitRatio < 0.98 ? 'annulaire' : 'egaux',
    mercure: m.pinkyReach > 0.03 ? 'long' : m.pinkyReach < -0.03 ? 'court' : 'moyen',
    thumb: m.thumbRatio > 0.75 ? 'long' : m.thumbRatio < 0.62 ? 'court' : 'moyen',
  };
}

export function describeMetrics(m) {
  return {
    palm: `rapport longueur/largeur ${m.palmRatio.toFixed(2)}`,
    fingers: `majeur/paume ${m.fingerRatio.toFixed(2)}`,
    jupiter: `index/annulaire (2D:4D) ${m.digitRatio.toFixed(3)}`,
    mercure: `écart ${(m.pinkyReach * 100).toFixed(1)} % de la paume`,
    thumb: `pouce/index ${m.thumbRatio.toFixed(2)}`,
  };
}

// Zones de repérage approximatives des lignes, dans un repère lié à la paume :
// s = 0 à l'index, 1 à l'auriculaire ; t = 0 sur la rangée des articulations, 1 au poignet.
const GUIDES = [
  { key: 'cœur', color: '#d7263d', pts: [[1.08, 0.24], [0.7, 0.2], [0.35, 0.16], [0.05, 0.1]] },
  { key: 'tête', color: '#1b6ac9', pts: [[-0.08, 0.3], [0.3, 0.4], [0.65, 0.48], [0.98, 0.55]] },
  { key: 'vie', color: '#2a9d4b', pts: [[-0.08, 0.32], [0.05, 0.55], [0.12, 0.8], [0.2, 1.0]] },
  { key: 'destin', color: '#8a5a00', pts: [[0.42, 1.0], [0.4, 0.7], [0.38, 0.45], [0.3, 0.12]] },
];

export function guideCurves(P) {
  const o = P[5];
  const A = { x: P[17].x - P[5].x, y: P[17].y - P[5].y };
  const mid = { x: (P[5].x + P[17].x) / 2, y: (P[5].y + P[17].y) / 2 };
  const D = { x: P[0].x - mid.x, y: P[0].y - mid.y };
  const at = ([s, t]) => ({ x: o.x + s * A.x + t * D.x, y: o.y + s * A.y + t * D.y });
  return GUIDES.map((g) => ({ ...g, pts: g.pts.map(at) }));
}

export const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
