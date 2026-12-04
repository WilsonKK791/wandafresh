# Lecture des deux mains

Site web mobile (installable sur téléphone) qui analyse les deux paumes et vend une lecture complète à 2,99 €.

- **Analyse 100 % sur le téléphone.** MediaPipe repère 21 points de la main (modèle embarqué, hors ligne). Un algorithme d'analyse d'image classique (`js/lines.js`, sans IA) détecte ensuite les lignes : il redresse la paume, renforce les plis, puis trace chaque ligne par programmation dynamique dans sa zone. Les photos ne quittent jamais l'appareil.
- **Vérification par le client.** Les lignes détectées sont tracées sur la photo. Chaque observation peut être corrigée d'une touche.
- **Aperçu gratuit, puis paiement Stripe.** Le texte complet de la lecture est sur le serveur (`server/`) et n'est envoyé qu'une fois le paiement vérifié auprès de Stripe.

## Mettre en ligne sur Netlify

1. Créez un compte sur netlify.com, puis « Add new site » → « Import from GitHub » → ce dépôt. Aucune commande de build n'est nécessaire : `netlify.toml` contient déjà la configuration.
2. Créez un compte Stripe. Dans Stripe → Développeurs → Clés API, copiez la **clé secrète de test** (`sk_test_…`).
3. Dans Netlify → Site configuration → Environment variables, ajoutez `STRIPE_SECRET_KEY` = votre clé. Ne la mettez jamais dans le code ni dans un chat.
4. Testez avec la carte de test Stripe `4242 4242 4242 4242`, n'importe quelle date future et n'importe quel CVC.
5. Pour vendre pour de vrai : activez votre compte Stripe (identité, statut, IBAN), remplacez la clé par la clé `sk_live_…`, puis complétez les zones surlignées des pages légales.

Variable facultative :
- `DEMO_MODE=1` : simule le paiement. À utiliser **uniquement en local**, jamais sur le site en ligne, sinon la lecture devient gratuite.

## Moyens de paiement

Stripe Checkout affiche automatiquement les moyens de paiement activés dans votre tableau de bord Stripe (Paramètres → Moyens de paiement). Activez-y **PayPal**, **Apple Pay** et **Google Pay** : le code n'a pas à changer.

Pour changer le prix, modifiez `PRICE_CENTS` dans `netlify/functions/checkout.mjs`, ainsi que le prix affiché dans `index.html` et `cgv.html`.

## Avant de vendre : à compléter

- `mentions-legales.html`, `cgv.html`, `confidentialite.html` : identité, SIRET, adresse, e-mail, régime de TVA, médiateur de la consommation (adhésion obligatoire pour vendre aux particuliers).
- La lecture est présentée comme un **divertissement**, et doit le rester dans toute votre communication : la présenter comme une prédiction ou une science exposerait à des poursuites pour pratique commerciale trompeuse.

## Lancer en local

```sh
DEMO_MODE=1 node scripts/dev-server.mjs
# puis ouvrir http://localhost:8888
```

## Structure

- `index.html`, `css/style.css`, `js/app.js` : interface et parcours client
- `js/analysis.js` : détection de la main (MediaPipe), mesures de la forme
- `js/lines.js` : détection des lignes par analyse d'image classique
- `js/questions.js` : observations possibles (partie publique)
- `js/codec.js` : encodage compact des observations, partagé entre le navigateur et le serveur
- `server/texts.js`, `server/compose.js` : textes d'interprétation et composition de la lecture (contenu payant)
- `netlify/functions/checkout.mjs` : création de la session de paiement Stripe
- `netlify/functions/reading.mjs` : vérification du paiement et remise de la lecture
- `sw.js`, `manifest.webmanifest`, `icons/` : installation sur téléphone et fonctionnement hors ligne
- `vendor/mediapipe/`, `models/` : `@mediapipe/tasks-vision` 0.10.14 et modèle de main de Google (licence Apache 2.0)

## Limites connues

- La détection des lignes est fiable sur une photo nette, prise de face avec une lumière latérale. Sur une photo floue, à contre-jour ou de biais, elle peut confondre deux lignes : c'est pour cela que le client vérifie.
- Les seuils de forme (`suggest()` dans `js/analysis.js`) et de lignes (`js/lines.js`) ont été réglés sur un petit nombre de photos. Il faudra les affiner avec de vraies photos de clients (avec leur accord).
