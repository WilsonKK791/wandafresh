import { QUESTIONS, SECTIONS, SAMPLE } from './knowledge.js';
import { detectHand, measure, suggest, describeMetrics, guideCurves, BONES } from './analysis.js';
import { renderReading, readingText, progress, activeSide } from './reading.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'lecture-mains-v1';
const SIDES = ['left', 'right'];
const LINE_DOT = { heartEnd: '--l-heart', heartShape: '--l-heart', headLen: '--l-head', headSlope: '--l-head', headStart: '--l-head', lifeArc: '--l-life', lifeQuality: '--l-life', fate: '--l-fate' };

// ---- État -----------------------------------------------------------------
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.answers) return { tab: 'right', metrics: { left: null, right: null }, ...s };
  } catch { /* stockage indisponible */ }
  return { dominant: 'droite', tab: 'right', sample: true, answers: structuredClone(SAMPLE), metrics: { left: null, right: null } };
}
const state = load();
const photos = { left: null, right: null }; // { img, points } — en mémoire seulement

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignoré */ }
}

// ---- Questionnaire --------------------------------------------------------
function renderQuiz() {
  const a = state.answers[state.tab];
  const m = state.metrics[state.tab];
  const md = m ? describeMetrics(m) : {};
  $('#quiz').innerHTML = SECTIONS.map((s) => {
    const qs = QUESTIONS.filter((q) => q.section === s.id && !(q.skipIf && q.skipIf(a)));
    return `<div class="sec"><h3>${esc(s.title)}</h3><p class="sec-hint">${esc(s.hint)}</p>${qs.map((q) => `
      <div class="q" role="group" aria-labelledby="ql-${q.id}">
        <div class="q-label" id="ql-${q.id}">${LINE_DOT[q.id] ? `<span class="dot" style="background:var(${LINE_DOT[q.id]})"></span>` : ''}${esc(q.label)}${md[q.id] ? `<span class="meas">mesuré : ${esc(md[q.id])}</span>` : ''}</div>
        ${q.help ? `<p class="q-help">${esc(q.help)}</p>` : ''}
        <div class="chips">${q.options.map((o) => `<button class="chip" data-q="${q.id}" data-o="${o.id}" aria-pressed="${a[q.id] === o.id}">${esc(o.label)}</button>`).join('')}</div>
      </div>`).join('')}</div>`;
  }).join('');
  $('#sampleNote').hidden = !state.sample;
}

$('#quiz').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  const a = state.answers[state.tab];
  a[b.dataset.q] = a[b.dataset.q] === b.dataset.o ? undefined : b.dataset.o;
  state.sample = false;
  update();
});

// ---- Rendu général --------------------------------------------------------
function renderTabs() {
  const act = activeSide(state.dominant);
  for (const s of SIDES) {
    const t = $(`#tab-${s}`);
    t.setAttribute('aria-selected', s === state.tab);
    t.tabIndex = s === state.tab ? 0 : -1;
    t.querySelector('.role').textContent = s === act ? 'active : ce que vous avez construit' : 'passive : votre potentiel de naissance';
    const p = progress(state.answers[s]);
    t.querySelector('.pct').textContent = `${p.done}/${p.total}`;
  }
  $(`#dom-${state.dominant === 'gauche' ? 'l' : 'r'}`).checked = true;
}

function renderReadingBand() {
  const r = renderReading(state);
  $('#portrait').innerHTML = r.portrait;
  $('#compare').innerHTML = r.compare;
  $('#detail').innerHTML = r.detail;
  $('#science').innerHTML = r.science;
  $('#activeLbl').textContent = `d’après votre ${r.activeName}`;
}

function update() {
  save();
  renderTabs();
  renderQuiz();
  renderStage();
  renderReadingBand();
}

// ---- Scène : carte illustrée ou photo annotée ------------------------------
const LABEL_POS = [...document.querySelectorAll('#chart .labels text')].map((t) => +t.getAttribute('x'));

function renderChart() {
  // La carte dessine une main droite vue côté paume (pouce à droite) ; on la retourne pour la gauche.
  const mirror = state.tab === 'left';
  $('#hand').setAttribute('transform', mirror ? 'translate(400 0) scale(-1 1)' : '');
  document.querySelectorAll('#chart .labels text').forEach((t, i) => {
    const x = LABEL_POS[i];
    t.setAttribute('x', mirror ? 400 - x : x);
    t.setAttribute('text-anchor', mirror ? 'end' : 'start');
  });
}

function renderStage() {
  const p = photos[state.tab];
  $('#canvas').hidden = !p;
  $('#chart').style.display = p ? 'none' : '';
  $('#stageNote').textContent = p ? '' : `Carte de référence (${state.tab === 'left' ? 'main gauche' : 'main droite'}). Ajoutez une photo pour voir vos propres repères.`;
  if (p) drawPhoto(p); else renderChart();
}

function smooth(ctx, pts) {
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    ctx.bezierCurveTo(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6, p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6, p2.x, p2.y);
  }
}

function drawPhoto({ img, points }) {
  const cv = $('#canvas');
  const box = cv.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(box.width * dpr);
  cv.height = Math.round(box.height * dpr);
  const ctx = cv.getContext('2d');
  const k = Math.min(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
  const ox = (cv.width - img.naturalWidth * k) / 2, oy = (cv.height - img.naturalHeight * k) / 2;
  ctx.fillStyle = getComputedStyle(cv.parentElement).backgroundColor;
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(img, ox, oy, img.naturalWidth * k, img.naturalHeight * k);
  if (!points || !$('#guides').checked) return;
  const T = (p) => ({ x: ox + p.x * k, y: oy + p.y * k });
  ctx.lineCap = 'round';
  // squelette discret
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 1.2 * dpr;
  ctx.beginPath();
  for (const [a, b] of BONES) { const A = T(points[a]), B = T(points[b]); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); }
  ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const p of points) { const q = T(p); ctx.beginPath(); ctx.arc(q.x, q.y, 2.4 * dpr, 0, 7); ctx.fill(); }
  // zones où chercher chaque ligne (repères approximatifs, pas une détection des plis)
  const names = { 'cœur': 'ligne du cœur', 'tête': 'ligne de tête', 'vie': 'ligne de vie', 'destin': 'ligne du destin' };
  ctx.font = `700 ${14 * dpr}px Figtree, sans-serif`;
  for (const g of guideCurves(points)) {
    const pts = g.pts.map(T);
    ctx.setLineDash([7 * dpr, 6 * dpr]);
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 5 * dpr;
    ctx.beginPath(); smooth(ctx, pts); ctx.stroke();
    ctx.strokeStyle = g.color; ctx.lineWidth = 3 * dpr;
    ctx.beginPath(); smooth(ctx, pts); ctx.stroke();
    ctx.setLineDash([]);
    const end = g.key === 'vie' || g.key === 'destin' ? pts[pts.length - 1] : pts[0];
    const lbl = names[g.key];
    const w = ctx.measureText(lbl).width + 18 * dpr;
    const x = Math.min(Math.max(end.x - w / 2, 4 * dpr), cv.width - w - 4 * dpr);
    const y = Math.min(Math.max(end.y + (g.key === 'cœur' ? -14 : 24) * dpr, 18 * dpr), cv.height - 8 * dpr);
    ctx.fillStyle = 'rgba(20,10,6,.78)';
    ctx.fillRect(x - 5 * dpr, y - 15 * dpr, w + 10 * dpr, 21 * dpr);
    ctx.fillStyle = g.color;
    ctx.fillRect(x, y - 9 * dpr, 10 * dpr, 10 * dpr);
    ctx.fillStyle = '#fff';
    ctx.fillText(lbl, x + 16 * dpr, y);
  }
}

const ro = new ResizeObserver(() => { if (photos[state.tab]) drawPhoto(photos[state.tab]); });
ro.observe($('#stage'));

// ---- Photo ----------------------------------------------------------------
function setStatus(msg, err = false) {
  const s = $('#status');
  s.textContent = msg;
  s.classList.toggle('err', err);
}

async function onFile(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const side = state.tab;
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try { await img.decode(); } catch { setStatus('Image illisible. Essayez un fichier JPEG ou PNG.', true); return; }
  if (photos[side]) URL.revokeObjectURL(photos[side].img.src);
  photos[side] = { img, points: null };
  renderStage();
  setStatus('Analyse de la main…');
  try {
    const points = await detectHand(img, (m) => m && setStatus(m));
    if (!points) {
      setStatus('Aucune main détectée. Reprenez la photo paume bien visible, doigts tendus, sur un fond uni.', true);
      return;
    }
    photos[side].points = points;
    const m = measure(points);
    state.metrics[side] = m;
    if (state.sample) { state.answers = { left: {}, right: {} }; state.sample = false; }
    Object.assign(state.answers[side], suggest(m));
    setStatus('Main détectée. Forme et doigts remplis d’après les mesures ; vérifiez puis observez les lignes.');
    update();
  } catch (err) {
    console.error(err);
    setStatus('La détection automatique n’a pas pu démarrer sur ce navigateur. Répondez simplement aux questions de forme à la main.', true);
  }
}
$('#camera').addEventListener('change', onFile);
$('#upload').addEventListener('change', onFile);
$('#guides').addEventListener('change', renderStage);

// ---- Commandes ------------------------------------------------------------
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
  state.tab = b.dataset.side; setStatus(''); update();
}));
$('.tabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  state.tab = state.tab === 'left' ? 'right' : 'left';
  update(); $(`#tab-${state.tab}`).focus();
});
$('#dom').addEventListener('change', (e) => { state.dominant = e.target.value; update(); });
$('#copyOther').addEventListener('click', () => {
  const other = state.tab === 'left' ? 'right' : 'left';
  state.answers[state.tab] = { ...state.answers[other], ...pickMeasured(state.tab) };
  state.sample = false; update();
});
function pickMeasured(side) {
  return state.metrics[side] ? suggest(state.metrics[side]) : {};
}
$('#clearHand').addEventListener('click', () => {
  state.answers[state.tab] = pickMeasured(state.tab); state.sample = false; update();
});
$('#clearAll').addEventListener('click', () => {
  state.answers = { left: pickMeasured('left'), right: pickMeasured('right') }; state.sample = false; update();
});
$('#copyReading').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(readingText(state)); b.textContent = 'Copié'; }
  catch { b.textContent = 'Copie impossible'; }
  setTimeout(() => { b.textContent = 'Copier le texte'; }, 1800);
});

update();
