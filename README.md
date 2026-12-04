# Lecture des deux mains

Application web (100 % dans le navigateur, en français) qui lit les deux paumes :

1. **Photo de chaque main.** MediaPipe Hand Landmarker détecte 21 points de la main, localement, sans rien envoyer sur internet.
2. **Mesures morphologiques.** Rapport longueur/largeur de la paume, longueur des doigts, rapport index/annulaire (2D:4D), auriculaire, pouce. Ces mesures servent à préremplir la forme de la main, et l'utilisateur peut les corriger.
3. **Repérage guidé des lignes.** Des zones tracées sur la photo montrent où chercher les lignes du cœur, de tête, de vie et du destin. L'utilisateur décrit ce qu'il voit.
4. **Lecture.** Elle donne un portrait d'après la main active, compare la main passive (le potentiel) à la main active (ce qui a été construit), détaille chaque main, et précise ce que dit la science.

## Sources des interprétations

- Cheiro, *Language of the Hand* (1894)
- W. G. Benham, *The Laws of Scientific Hand Reading* (1900)
- Charlotte Wolff, *The Human Hand* (1942)
- Fred Gettings, *The Book of the Hand* (1965) : système des quatre éléments

La chiromancie n'a pas de validation scientifique, et l'application le dit clairement. Les seuls éléments étudiés scientifiquement (rapport 2D:4D, dermatoglyphes) sont présentés avec leurs limites. L'application ne tire aucune conclusion médicale.

## Lancer en local

```sh
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Il faut un serveur HTTP : les modules ES ne se chargent pas depuis `file://`.

## Structure

- `index.html`, `css/style.css` : interface
- `js/knowledge.js` : questions, options et interprétations
- `js/analysis.js` : détection MediaPipe, mesures, seuils, repères des lignes
- `js/reading.js` : composition de la lecture
- `js/app.js` : état, interface, photo
- `vendor/mediapipe/` : `@mediapipe/tasks-vision` 0.10.14 (Apache-2.0)
- `models/hand_landmarker.task` : modèle de main de Google MediaPipe (Apache-2.0)

Les seuils de `suggest()` dans `js/analysis.js` sont approximatifs : ils s'appuient sur les articulations, pas sur les plis de la peau.
