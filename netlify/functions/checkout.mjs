// POST /api/checkout : crée une session de paiement Stripe Checkout pour la lecture complète.
// Variables d'environnement (à définir dans Netlify, jamais dans le code) :
//   STRIPE_SECRET_KEY  clé secrète Stripe (sk_test_… pour les essais, sk_live_… en production)
//   DEMO_MODE          "1" pour simuler le paiement sans Stripe (jamais en production)
import { decodeAnswers } from '../../js/codec.js';

// Prix de la lecture en centimes. Il doit correspondre au prix affiché dans index.html et cgv.html.
const PRICE_CENTS = 299;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405);
  const body = await req.json().catch(() => null);
  const decoded = decodeAnswers(body && body.code);
  if (!decoded) return json({ error: 'Analyse incomplète ou invalide.' }, 400);
  if (!body.consent) return json({ error: 'Merci d’accepter les conditions de vente.' }, 400);
  const filled = (a) => Object.keys(a).length;
  if (filled(decoded.answers.left) < 5 || filled(decoded.answers.right) < 5) {
    return json({ error: 'Analysez vos deux mains avant de commander.' }, 400);
  }

  const site = process.env.URL || new URL(req.url).origin;
  if (process.env.DEMO_MODE === '1') {
    return json({ url: `${site}/?session_id=demo_${encodeURIComponent(body.code)}#lecture`, demo: true });
  }
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return json({ error: 'Le paiement n’est pas encore configuré sur ce site.' }, 503);

  const params = new URLSearchParams({
    mode: 'payment',
    locale: 'fr',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][unit_amount]': String(PRICE_CENTS),
    'line_items[0][price_data][product_data][name]': 'Lecture complète des deux mains',
    'line_items[0][price_data][product_data][description]': 'Contenu numérique de divertissement, disponible immédiatement',
    success_url: `${site}/?session_id={CHECKOUT_SESSION_ID}#lecture`,
    cancel_url: `${site}/#apercu`,
    'metadata[a]': body.code,
    'metadata[cgv_acceptees]': new Date().toISOString(),
    'payment_intent_data[description]': 'Lecture des deux mains',
  });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.url) {
    console.error('Stripe checkout error', r.status, data.error && data.error.message);
    return json({ error: 'Le paiement est momentanément indisponible. Réessayez dans un instant.' }, 502);
  }
  return json({ url: data.url });
};

export const config = { path: '/api/checkout' };
