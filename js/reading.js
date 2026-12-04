// Composition de la lecture à partir des réponses des deux mains.
import { QUESTIONS, SECTIONS, ELEMENTS, elementOf } from './knowledge.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAMES = { left: 'main gauche', right: 'main droite' };

const visible = (a) => QUESTIONS.filter((q) => !(q.skipIf && q.skipIf(a)));
const opt = (q, id) => q.options.find((o) => o.id === id);

export function activeSide(dominant) { return dominant === 'gauche' ? 'left' : 'right'; }

function answered(a) { return visible(a).filter((q) => a[q.id]).length; }

export function progress(a) { const v = visible(a); return { done: answered(a), total: v.length }; }

function portrait(a) {
  const el = elementOf(a);
  const parts = [];
  if (el) parts.push(`<p class="lead"><strong>${ELEMENTS[el].name}.</strong> ${ELEMENTS[el].text}</p>`);
  const keys = a.fusion === 'simienne' ? ['fusion', 'lifeArc', 'fate'] : ['heartEnd', 'headSlope', 'lifeArc', 'fate'];
  const lines = keys.map((k) => { const q = QUESTIONS.find((x) => x.id === k); const o = a[k] && opt(q, a[k]); return o && o.text; }).filter(Boolean);
  if (lines.length) parts.push(`<p>${lines.map(esc).join(' ')}</p>`);
  return parts.join('') || '<p class="empty">Répondez aux questions pour obtenir un portrait.</p>';
}

function compare(passive, active, pSide, aSide) {
  const rows = [];
  const pe = elementOf(passive), ae = elementOf(active);
  if (pe && ae && pe !== ae) {
    rows.push(`<li><strong>Élément :</strong> ${esc(ELEMENTS[pe].name)} pour la ${NAMES[pSide]}, ${esc(ELEMENTS[ae].name)} pour la ${NAMES[aSide]}. Votre tempérament de fond a été modelé par l’expérience.</li>`);
  }
  for (const q of QUESTIONS) {
    const skip = (q.skipIf && (q.skipIf(passive) || q.skipIf(active)));
    if (skip || !passive[q.id] || !active[q.id] || passive[q.id] === active[q.id] || !opt(q, active[q.id]).text) continue;
    const from = opt(q, passive[q.id]), to = opt(q, active[q.id]);
    rows.push(`<li><strong>${esc(q.topic[0].toUpperCase() + q.topic.slice(1))} :</strong> « ${esc(from.label.toLowerCase())} » sur la ${NAMES[pSide]}, « ${esc(to.label.toLowerCase())} » sur la ${NAMES[aSide]}. ${esc(to.text)}</li>`);
  }
  if (!rows.length) return '<p>Vos deux mains concordent sur tous les points observés : la tradition y voit une personnalité qui a suivi sa pente naturelle, sans rupture.</p>';
  return `<p>La tradition (Cheiro, Benham) lit la main passive comme le potentiel de naissance et la main active comme ce que vous en avez fait. Voici ce qui a changé :</p><ul class="diff">${rows.join('')}</ul>`;
}

function detail(a, side, metrics) {
  const el = elementOf(a);
  const head = el ? `<p class="el"><span class="sym sym-${el}"></span>${esc(ELEMENTS[el].name)} <small>(${esc(ELEMENTS[el].rule)})</small></p>` : '';
  const body = SECTIONS.map((s) => {
    const items = visible(a).filter((q) => q.section === s.id && a[q.id] && opt(q, a[q.id]).text)
      .map((q) => `<li>${esc(opt(q, a[q.id]).text)}</li>`).join('');
    return items ? `<h4>${esc(s.title)}</h4><ul>${items}</ul>` : '';
  }).join('');
  const m = metrics ? `<p class="meta">Mesures photo : 2D:4D ${metrics.digitRatio.toFixed(3)} · paume ${metrics.palmRatio.toFixed(2)} · doigts ${metrics.fingerRatio.toFixed(2)}</p>` : '';
  return `<article class="hand-col"><h3>${NAMES[side][0].toUpperCase() + NAMES[side].slice(1)}</h3>${head}${body || '<p class="empty">Aucune réponse pour cette main.</p>'}${m}</article>`;
}

function science(state) {
  const r = ['left', 'right'].map((s) => state.metrics[s] && `${NAMES[s]} : <strong>${state.metrics[s].digitRatio.toFixed(3)}</strong>`).filter(Boolean);
  const ratio = r.length
    ? `<p>Votre rapport index/annulaire estimé : ${r.join(' · ')}. Les études publiées mesurent en moyenne environ 0,95 à 1,00 (un peu plus bas chez les hommes que chez les femmes). Notre estimation part des articulations et non des plis de la peau : elle est indicative.</p>`
    : '<p>Ajoutez une photo pour estimer votre rapport index/annulaire.</p>';
  return `${ratio}`;
}

export function renderReading(state) {
  const aSide = activeSide(state.dominant), pSide = aSide === 'left' ? 'right' : 'left';
  const A = state.answers[aSide], P = state.answers[pSide];
  return {
    portrait: portrait(A),
    compare: compare(P, A, pSide, aSide),
    detail: detail(state.answers.left, 'left', state.metrics.left) + detail(state.answers.right, 'right', state.metrics.right),
    science: science(state),
    activeName: NAMES[aSide], passiveName: NAMES[pSide],
  };
}

// Version texte brut pour le bouton « Copier »
export function readingText(state) {
  const tmp = document.createElement('div');
  const r = renderReading(state);
  tmp.innerHTML = `<h2>Portrait (${r.activeName})</h2>${r.portrait}<h2>Évolution entre vos deux mains</h2>${r.compare}<h2>Détail</h2>${r.detail}`;
  tmp.querySelectorAll('h2,h3,h4,p,li').forEach((n) => n.append('\n'));
  tmp.querySelectorAll('li').forEach((n) => n.prepend('• '));
  return tmp.textContent.replace(/\n{3,}/g, '\n\n').trim();
}
