// GET /api/reading?session_id=… : renvoie la lecture complète si le paiement Stripe est confirmé.
// Les réponses lues sont celles enregistrées dans la session au moment du paiement.
import { decodeAnswers } from '../../js/codec.js';
import { composeReading } from '../../server/compose.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' },
});

export default async (req) => {
  const id = new URL(req.url).searchParams.get('session_id') || '';

  if (id.startsWith('demo_')) {
    if (process.env.DEMO_MODE !== '1') return json({ error: 'Lecture introuvable.' }, 404);
    const decoded = decodeAnswers(decodeURIComponent(id.slice(5)));
    if (!decoded) return json({ error: 'Lecture introuvable.' }, 404);
    return json({ ...composeReading(decoded), demo: true });
  }

  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id)) return json({ error: 'Lecture introuvable.' }, 404);
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return json({ error: 'Le paiement n’est pas configuré sur ce site.' }, 503);

  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${key}` } });
  if (r.status === 404) return json({ error: 'Lecture introuvable.' }, 404);
  const session = await r.json().catch(() => null);
  if (!r.ok || !session) return json({ error: 'Vérification du paiement impossible pour le moment. Réessayez.' }, 502);
  if (session.payment_status !== 'paid') return json({ error: 'Paiement non confirmé.', status: session.payment_status }, 402);

  const decoded = decodeAnswers(session.metadata && session.metadata.a);
  if (!decoded) return json({ error: 'Données de lecture manquantes. Contactez-nous avec votre reçu.' }, 500);
  return json(composeReading(decoded));
};

export const config = { path: '/api/reading' };
