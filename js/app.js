import { QUESTIONS, SECTIONS, ELEMENTS, elementOf } from './questions.js';
import { detectHand, measure, suggest, describeMetrics } from './analysis.js';
import { detectLines } from './lines.js';
import { encodeAnswers } from './codec.js';

const $ = (s, root = document) => root.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'lecture-mains-v2';
const READ_KEY = 'lecture-mains-derniere';
const SIDES = ['left', 'right'];
const NAMES = { left: 'Main gauche', right: 'Main droite' };
const LINE_STYLE = {
  heart: ['ligne du cœur', '--l-heart', '#d7263d'], head: ['ligne de tête', '--l-head', '#1b6ac9'],
  life: ['ligne de vie', '--l-life', '#2a9d4b'], fate: ['ligne du destin', '--l-fate', '#c98a00'], sun: ['ligne du soleil', '--l-sun', '#a23bd1'],
};
const SOURCE_LABEL = { mesure: 'mesuré', lignes: 'détecté', vous: 'à observer' };

// ---- État (sans les photos, qui restent en mémoire) -------------------------
const state = (() => {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.answers) return s; } catch { /* stockage indisponible */ }
  return { dominant: 'droite', answers: { left: {}, right: {} }, auto: { left: {}, right: {} }, metrics: { left: null, right: null } };
})();
const photos = { left: null, right: null };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignoré */ } };
const activeSide = () => (state.dominant === 'gauche' ? 'left' : 'right');
const filled = (side) => Object.values(state.answers[side]).filter(Boolean).length;

// ---- Cartes des mains -------------------------------------------------------
const cards = {};
for (const side of SIDES) {
  const node = $('#handTpl').content.firstElementChild.cloneNode(true);
  node.id = `hand-${side}`;
  node.dataset.side = side;
  $('.hc-title', node).textContent = NAMES[side];
  if (side === 'left') $('.hand', node).setAttribute('transform', 'translate(400 0) scale(-1 1)');
  $('#handsGrid').append(node);
  cards[side] = node;
  for (const input of node.querySelectorAll('input[type=file]')) input.addEventListener('change', (e) => onFile(e, side));
  $('.quiz', node).addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    const a = state.answers[side];
    a[b.dataset.q] = a[b.dataset.q] === b.dataset.o ? undefined : b.dataset.o;
    delete state.auto[side][b.dataset.q];
    update();
  });
}

function renderCard(side) {
  const node = cards[side];
  const a = state.answers[side];
  const md = state.metrics[side] ? describeMetrics(state.metrics[side]) : {};
  $('.hc-role', node).textContent = side === activeSide() ? 'Main active : ce que vous avez construit' : 'Main passive : votre potentiel de naissance';
  const total = QUESTIONS.filter((q) => !(q.skipIf && q.skipIf(a))).length;
  $('summary', node).innerHTML = `Vérifier l’analyse <span class="count">${filled(side)}/${total}</span>`;
  $('.quiz', node).innerHTML = SECTIONS.map((s) => {
    const qs = QUESTIONS.filter((q) => q.section === s.id && !(q.skipIf && q.skipIf(a)));
    return `<div class="sec"><h3>${esc(s.title)}</h3><p class="sec-hint">${esc(s.hint)}</p>${qs.map((q) => {
      const badge = state.auto[side][q.id] ? `<span class="meas">${SOURCE_LABEL[q.source]}${md[q.id] ? ` : ${esc(md[q.id])}` : ''}</span>` : q.source === 'vous' ? `<span class="meas soft">${SOURCE_LABEL.vous}</span>` : '';
      return `<div class="q" role="group" aria-labelledby="ql-${side}-${q.id}">
        <div class="q-label" id="ql-${side}-${q.id}">${esc(q.label)}${badge}</div>
        ${q.help ? `<p class="q-help">${esc(q.help)}</p>` : ''}
        <div class="chips">${q.options.map((o) => `<button type="button" class="chip" data-q="${q.id}" data-o="${o.id}" aria-pressed="${a[q.id] === o.id}">${esc(o.label)}</button>`).join('')}</div>
      </div>`;
    }).join('')}</div>`;
  }).join('');
  renderStage(side);
}

// ---- Scène : carte illustrée ou photo annotée -------------------------------
function renderStage(side) {
  const node = cards[side], p = photos[side];
  const cv = $('canvas', node);
  cv.hidden = !p;
  $('.chart', node).style.display = p ? 'none' : '';
  $('.drop', node).hidden = !!p;
  const legend = $('.legend', node);
  legend.hidden = !(p && p.lines);
  if (p && p.lines) {
    legend.innerHTML = Object.entries(LINE_STYLE).filter(([k]) => p.lines.paths[k])
      .map(([key, [label]]) => `<li><span class="sw sw-${key}"></span>${label}</li>`).join('');
  }
  if (p) drawPhoto(cv, p);
}

function drawPhoto(cv, { img, points, lines }) {
  const box = cv.parentElement.getBoundingClientRect();
  if (!box.width) return;
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(box.width * dpr); cv.height = Math.round(box.height * dpr);
  const ctx = cv.getContext('2d');
  // cadrage : on zoome sur la main si elle a été détectée
  let x0 = 0, y0 = 0, w = img.naturalWidth, h = img.naturalHeight;
  if (points) {
    const xs = points.map((q) => q.x), ys = points.map((q) => q.y);
    const pad = 0.18 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    x0 = Math.max(0, Math.min(...xs) - pad); y0 = Math.max(0, Math.min(...ys) - pad);
    w = Math.min(img.naturalWidth, Math.max(...xs) + pad) - x0; h = Math.min(img.naturalHeight, Math.max(...ys) + pad) - y0;
  }
  const k = Math.min(cv.width / w, cv.height / h);
  const ox = (cv.width - w * k) / 2, oy = (cv.height - h * k) / 2;
  ctx.fillStyle = getComputedStyle(cv.parentElement).backgroundColor;
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(img, x0, y0, w, h, ox, oy, w * k, h * k);
  if (!lines) return;
  const T = (q) => [ox + (q.x - x0) * k, oy + (q.y - y0) * k];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [key, [, , color]] of Object.entries(LINE_STYLE)) {
    const pts = lines.paths[key];
    if (!pts || pts.length < 2) continue;
    for (const [width, style] of [[7, 'rgba(0,0,0,.45)'], [3.5, color]]) {
      ctx.strokeStyle = style; ctx.lineWidth = width * dpr; ctx.beginPath();
      pts.forEach((q, i) => { const [x, y] = T(q); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke();
    }
  }
}

const ro = new ResizeObserver(() => SIDES.forEach((s) => photos[s] && drawPhoto($('canvas', cards[s]), photos[s])));
SIDES.forEach((s) => ro.observe($('.stage', cards[s])));

// ---- Photo et analyse -------------------------------------------------------
async function onFile(e, side) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const status = $('.status', cards[side]);
  const say = (msg, err = false) => { status.textContent = msg; status.classList.toggle('err', err); };
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try { await img.decode(); } catch { say('Image illisible. Essayez une photo JPEG ou PNG.', true); return; }
  if (photos[side]) URL.revokeObjectURL(photos[side].img.src);
  photos[side] = { img, points: null, lines: null };
  renderStage(side);
  say('Analyse de la main…');
  try {
    const points = await detectHand(img, (m) => m && say(m));
    if (!points) { say('Aucune main détectée. Reprenez la photo : paume face à l’objectif, doigts tendus, poignet visible, bonne lumière.', true); return; }
    photos[side].points = points;
    const m = measure(points);
    say('Recherche des lignes…');
    await new Promise((r) => setTimeout(r, 30));
    const lines = detectLines(img, points);
    photos[side].lines = lines;
    state.metrics[side] = m;
    const found = { ...suggest(m), ...lines.answers };
    state.answers[side] = { ...Object.fromEntries(Object.entries(state.answers[side]).filter(([k]) => QUESTIONS.find((q) => q.id === k)?.source === 'vous')), ...found };
    state.auto[side] = Object.fromEntries(Object.keys(found).map((k) => [k, true]));
    const soft = lines.quality.contrast < 1.8;
    say(soft
      ? 'Analyse terminée. La photo est peu contrastée : vérifiez les lignes tracées et corrigez si besoin.'
      : 'Analyse terminée. Vérifiez que les lignes tracées correspondent à votre paume.');
    $('details', cards[side]).open = soft;
    update();
  } catch (err) {
    console.error(err);
    say('L’analyse automatique n’a pas pu démarrer sur ce navigateur. Vous pouvez remplir les observations à la main.', true);
    $('details', cards[side]).open = true;
  }
}

// ---- Aperçu gratuit ---------------------------------------------------------
function renderPreview() {
  const ready = SIDES.every((s) => filled(s) >= 5);
  const blocks = SIDES.map((s) => {
    const el = elementOf(state.answers[s]);
    if (!el) return `<div class="pv-hand"><h3>${NAMES[s]}</h3><p class="muted">En attente de la photo.</p></div>`;
    return `<div class="pv-hand"><h3>${NAMES[s]} <small>${s === activeSide() ? 'active' : 'passive'}</small></h3><p class="el"><span class="sym sym-${el}"></span>${esc(ELEMENTS[el].name)}</p><p>${esc(ELEMENTS[el].teaser)}</p></div>`;
  }).join('');
  let diff = 0;
  for (const q of QUESTIONS) { const l = state.answers.left[q.id], r = state.answers.right[q.id]; if (l && r && l !== r) diff++; }
  const lineCount = SIDES.reduce((n, s) => n + (photos[s]?.lines ? Object.values(photos[s].lines.paths).filter(Boolean).length : 0), 0);
  $('#preview').innerHTML = `<div class="pv-hands">${blocks}</div>${ready ? `<p class="pv-sum"><strong>${diff}</strong> différence${diff > 1 ? 's' : ''} entre vos deux mains${lineCount ? `, <strong>${lineCount}</strong> lignes repérées` : ''}. La lecture complète les interprète une à une.</p>` : ''}`;
  $('#payBtn').disabled = !ready || !$('#cgv').checked;
  $('#buyStatus').textContent = ready ? '' : 'Analysez vos deux mains pour débloquer la lecture.';
}

$('#cgv').addEventListener('change', renderPreview);
$('#buy').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#payBtn'), st = $('#buyStatus');
  btn.disabled = true; st.classList.remove('err'); st.textContent = 'Redirection vers le paiement sécurisé…';
  try {
    const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: encodeAnswers(state.dominant, state.answers), consent: true }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.url) throw new Error(d.error || 'Paiement indisponible pour le moment.');
    location.href = d.url;
  } catch (err) {
    st.textContent = err.message; st.classList.add('err'); btn.disabled = false;
  }
});

// ---- Lecture payée ------------------------------------------------------------
function showReading(r) {
  $('#lecture').hidden = false;
  $('#portrait').innerHTML = r.portrait;
  $('#compare').innerHTML = r.compare;
  $('#detail').innerHTML = r.detail;
  $('#activeLbl').textContent = `d’après votre ${r.activeName}`;
  $('#demoNote').hidden = !r.demo;
  const ratios = SIDES.filter((s) => state.metrics[s]).map((s) => `${NAMES[s].toLowerCase()} ${state.metrics[s].digitRatio.toFixed(3)}`);
  $('#metaLine').textContent = ratios.length ? `Rapport index/annulaire mesuré : ${ratios.join(' · ')}.` : '';
}

async function loadReading() {
  const params = new URLSearchParams(location.search);
  const sid = params.get('session_id');
  if (!sid) {
    try { const saved = JSON.parse(localStorage.getItem(READ_KEY)); if (saved && saved.reading) showReading(saved.reading); } catch { /* ignoré */ }
    return;
  }
  $('#lecture').hidden = false;
  $('#portrait').innerHTML = '<p>Vérification du paiement…</p>';
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await fetch(`/api/reading?session_id=${encodeURIComponent(sid)}`).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r && r.ok) {
      showReading(d);
      try { localStorage.setItem(READ_KEY, JSON.stringify({ sid, reading: d })); } catch { /* ignoré */ }
      history.replaceState(null, '', location.pathname + '#lecture');
      $('#lecture').scrollIntoView();
      return;
    }
    if (r && r.status !== 402) { $('#portrait').innerHTML = `<p>${esc(d.error || 'Lecture indisponible.')}</p>`; return; }
    await new Promise((res) => setTimeout(res, 1500)); // paiement en cours de confirmation
  }
  $('#portrait').innerHTML = '<p>Le paiement n’est pas encore confirmé. Rechargez la page dans un instant ; vous ne serez pas débité deux fois.</p>';
}

$('#copyReading').addEventListener('click', async (e) => {
  const b = e.currentTarget, root = $('#lecture').cloneNode(true);
  root.querySelectorAll('.read-tools,#demoNote').forEach((n) => n.remove());
  root.querySelectorAll('h2,h3,h4,p,li').forEach((n) => n.append('\n'));
  root.querySelectorAll('li').forEach((n) => n.prepend('• '));
  try { await navigator.clipboard.writeText(root.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()); b.textContent = 'Copié'; }
  catch { b.textContent = 'Copie impossible'; }
  setTimeout(() => { b.textContent = 'Copier le texte'; }, 1800);
});
$('#printReading').addEventListener('click', () => window.print());

// ---- Général ------------------------------------------------------------------
$('#dom').addEventListener('change', (e) => { state.dominant = e.target.value; update(); });
$(`#dom-${state.dominant === 'gauche' ? 'l' : 'r'}`).checked = true;

function update() {
  save();
  SIDES.forEach(renderCard);
  renderPreview();
  const ratios = SIDES.filter((s) => state.metrics[s]).map((s) => `${NAMES[s].toLowerCase()} : <strong>${state.metrics[s].digitRatio.toFixed(3)}</strong>`);
  $('#sciRatio').innerHTML = ratios.length ? `Votre rapport index/annulaire estimé : ${ratios.join(' · ')}. Moyenne publiée : environ 0,95 à 1,00. Mesure indicative (articulations, et non plis de la peau).` : '';
}

update();
loadReading();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
