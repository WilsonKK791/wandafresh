// Encodage compact des réponses (partagé entre le navigateur et le serveur).
// Format : « d|<main gauche>|<main droite> », un caractère par question (indice de l'option, « - » si vide).
import { QUESTIONS } from './questions.js';

export function encodeAnswers(dominant, answers) {
  const hand = (a = {}) => QUESTIONS.map((q) => {
    const i = q.options.findIndex((o) => o.id === a[q.id]);
    return i < 0 ? '-' : String(i);
  }).join('');
  return `${dominant === 'gauche' ? 'g' : 'd'}|${hand(answers.left)}|${hand(answers.right)}`;
}

export function decodeAnswers(code) {
  const m = /^([dg])\|([0-9-]+)\|([0-9-]+)$/.exec(String(code || ''));
  if (!m || m[2].length !== QUESTIONS.length || m[3].length !== QUESTIONS.length) return null;
  const hand = (str) => {
    const a = {};
    QUESTIONS.forEach((q, i) => {
      if (str[i] === '-') return;
      const o = q.options[Number(str[i])];
      if (o) a[q.id] = o.id;
    });
    return a;
  };
  return { dominant: m[1] === 'g' ? 'gauche' : 'droite', answers: { left: hand(m[2]), right: hand(m[3]) } };
}
