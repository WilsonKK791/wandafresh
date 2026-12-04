// Composition de la lecture complète (côté serveur uniquement).
import { QUESTIONS, SECTIONS, ELEMENTS, elementOf } from '../js/questions.js';
import { OPTION_TEXTS, ELEMENT_TEXTS, ELEMENT_ADVICE } from './texts.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAMES = { left: 'main gauche', right: 'main droite' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const visible = (a) => QUESTIONS.filter((q) => !(q.skipIf && q.skipIf(a)));
const opt = (q, id) => q.options.find((o) => o.id === id);
const text = (q, a) => a[q.id] && OPTION_TEXTS[`${q.id}.${a[q.id]}`];

function portrait(a) {
  const el = elementOf(a);
  const out = [];
  if (el) out.push(`<p class="lead"><strong>${esc(ELEMENTS[el].name)}.</strong> ${esc(ELEMENT_TEXTS[el])}</p>`);
  const keys = a.fusion === 'simienne' ? ['fusion', 'thumb', 'lifeArc', 'fate'] : ['thumb', 'heartEnd', 'headSlope', 'lifeArc', 'fate'];
  const lines = keys.map((k) => text(QUESTIONS.find((q) => q.id === k), a)).filter(Boolean);
  if (lines.length) out.push(`<p>${lines.map(esc).join(' ')}</p>`);
  if (el) out.push(`<p><strong>Piste de réflexion.</strong> ${esc(ELEMENT_ADVICE[el])}</p>`);
  return out.join('') || '<p>Trop peu d’observations pour composer un portrait.</p>';
}

function compare(passive, active, pSide, aSide) {
  const rows = [];
  const pe = elementOf(passive), ae = elementOf(active);
  if (pe && ae && pe !== ae) {
    rows.push(`<li><strong>Élément :</strong> ${esc(ELEMENTS[pe].name)} pour la ${NAMES[pSide]}, ${esc(ELEMENTS[ae].name)} pour la ${NAMES[aSide]}. Votre tempérament de fond a été modelé par l’expérience.</li>`);
  }
  for (const q of QUESTIONS) {
    if (q.skipIf && (q.skipIf(passive) || q.skipIf(active))) continue;
    if (!passive[q.id] || !active[q.id] || passive[q.id] === active[q.id] || !text(q, active)) continue;
    rows.push(`<li><strong>${esc(cap(q.topic))} :</strong> « ${esc(opt(q, passive[q.id]).label.toLowerCase())} » sur la ${NAMES[pSide]}, « ${esc(opt(q, active[q.id]).label.toLowerCase())} » sur la ${NAMES[aSide]}. ${esc(text(q, active))}</li>`);
  }
  if (!rows.length) return '<p>Vos deux mains concordent sur tous les points observés : la tradition y voit une personnalité qui a suivi sa pente naturelle, sans rupture.</p>';
  return `<p>La tradition (Cheiro, Benham) lit la main passive comme le potentiel de naissance et la main active comme ce que vous en avez fait. Voici ce qui a changé :</p><ul class="diff">${rows.join('')}</ul>`;
}

function detail(a, side) {
  const el = elementOf(a);
  const head = el ? `<p class="el"><span class="sym sym-${el}"></span>${esc(ELEMENTS[el].name)} <small>(${esc(ELEMENTS[el].rule)})</small></p>` : '';
  const body = SECTIONS.map((s) => {
    const items = visible(a).filter((q) => q.section === s.id && text(q, a)).map((q) => `<li>${esc(text(q, a))}</li>`).join('');
    return items ? `<h4>${esc(s.title)}</h4><ul>${items}</ul>` : '';
  }).join('');
  return `<article class="hand-col"><h3>${cap(NAMES[side])}</h3>${head}${body || '<p class="empty">Aucune observation pour cette main.</p>'}</article>`;
}

export function composeReading({ dominant, answers }) {
  const aSide = dominant === 'gauche' ? 'left' : 'right', pSide = aSide === 'left' ? 'right' : 'left';
  return {
    activeName: NAMES[aSide],
    portrait: portrait(answers[aSide]),
    compare: compare(answers[pSide], answers[aSide], pSide, aSide),
    detail: detail(answers.left, 'left') + detail(answers.right, 'right'),
  };
}
