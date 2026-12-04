// Questions et options (partie publique). Les textes d'interprétation, payants,
// sont dans server/texts.js et ne sont envoyés qu'après paiement.
// Sources des interprétations :
//  - Cheiro (W. J. Warner), « Cheiro's Language of the Hand », 1894
//  - William G. Benham, « The Laws of Scientific Hand Reading », 1900
//  - Charlotte Wolff, « The Human Hand », 1942 (approche psychologique)
//  - Fred Gettings, « The Book of the Hand », 1965 (système des quatre éléments)
//  - Hasta Samudrika Shastra (tradition indienne) pour les monts et le pouce
// Ces interprétations sont symboliques : elles n'ont pas de validation scientifique.

// source : 'mesure' (points de la main), 'lignes' (détecteur de plis), 'vous' (à observer soi-même)

export const SECTIONS = [
  { id: 'forme', title: 'Forme de la main', hint: 'Mesurée sur la photo. Corrigez si la photo était prise de biais.' },
  { id: 'lignes', title: 'Lignes principales', hint: 'Détectées sur la photo et tracées en couleur. Comparez avec votre paume et corrigez au besoin.' },
  { id: 'monts', title: 'Monts et texture', hint: 'Facultatif : les monts sont les coussinets charnus de la paume. Pressez légèrement pour juger.' },
];

// Chaque question : id, section, source, label, topic (pour la comparaison), aide, options {id, label}
// `skipIf` : fonction (réponses) => booléen pour masquer la question.
export const QUESTIONS = [
  {
    id: 'palm', section: 'forme', source: 'mesure', topic: 'la forme de la paume',
    label: 'Paume', help: 'Longueur (poignet → base du majeur) comparée à la largeur.',
    options: [
      { id: 'carree', label: 'Carrée' },
      { id: 'rect', label: 'Rectangulaire' },
    ],
  },
  {
    id: 'fingers', section: 'forme', source: 'mesure', topic: 'la longueur des doigts',
    label: 'Doigts', help: 'Longueur du majeur comparée à la longueur de la paume.',
    options: [
      { id: 'courts', label: 'Courts' },
      { id: 'longs', label: 'Longs' },
    ],
  },
  {
    id: 'jupiter', section: 'forme', source: 'mesure', topic: 'l’équilibre entre ambition et créativité',
    label: 'Index et annulaire', help: 'Doigts serrés et tendus : lequel monte le plus haut ?',
    options: [
      { id: 'index', label: 'Index plus long' },
      { id: 'egaux', label: 'Égaux' },
      { id: 'annulaire', label: 'Annulaire plus long' },
    ],
  },
  {
    id: 'mercure', section: 'forme', source: 'mesure', topic: 'la communication',
    label: 'Auriculaire', help: 'Sa pointe atteint-elle le pli de la dernière phalange de l’annulaire ?',
    options: [
      { id: 'long', label: 'Dépasse le pli' },
      { id: 'moyen', label: 'Au niveau du pli' },
      { id: 'court', label: 'Sous le pli' },
    ],
  },
  {
    id: 'thumb', section: 'forme', source: 'mesure', topic: 'la volonté',
    label: 'Pouce', help: 'Longueur du pouce comparée à celle de l’index.',
    options: [
      { id: 'long', label: 'Long' },
      { id: 'moyen', label: 'Moyen' },
      { id: 'court', label: 'Court' },
    ],
  },
  {
    id: 'thumbFlex', source: 'vous', section: 'forme', topic: 'l’adaptabilité',
    label: 'Souplesse du pouce', help: 'Poussez doucement la dernière phalange vers l’arrière.',
    options: [
      { id: 'souple', label: 'Se plie facilement' },
      { id: 'ferme', label: 'Reste droit' },
    ],
  },
  {
    id: 'fusion', source: 'lignes', section: 'lignes', topic: 'l’union de la tête et du cœur',
    label: 'Ligne du cœur et ligne de tête', help: 'Sont-elles deux lignes séparées, ou un seul pli qui traverse la paume ?',
    options: [
      { id: 'distinctes', label: 'Deux lignes distinctes' },
      { id: 'simienne', label: 'Un seul pli (ligne simienne)' },
    ],
  },
  {
    id: 'heartEnd', source: 'lignes', section: 'lignes', topic: 'votre vie affective', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne du cœur — où finit-elle ?', help: 'La ligne la plus haute, qui part sous l’auriculaire.',
    options: [
      { id: 'jupiter', label: 'Sous l’index' },
      { id: 'entre', label: 'Entre index et majeur' },
      { id: 'saturne', label: 'Sous le majeur' },
      { id: 'droite', label: 'Traverse tout droit' },
    ],
  },
  {
    id: 'heartShape', source: 'lignes', section: 'lignes', topic: 'l’expression des émotions', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne du cœur — forme',
    options: [
      { id: 'courbe', label: 'Courbe, montante' },
      { id: 'droite', label: 'Plutôt droite' },
    ],
  },
  {
    id: 'headLen', source: 'lignes', section: 'lignes', topic: 'votre manière de penser', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne de tête — longueur', help: 'La ligne du milieu, qui part entre pouce et index.',
    options: [
      { id: 'courte', label: 'S’arrête sous le majeur' },
      { id: 'moyenne', label: 'Jusque sous l’annulaire' },
      { id: 'longue', label: 'Jusqu’au bord de la main' },
    ],
  },
  {
    id: 'headSlope', source: 'lignes', section: 'lignes', topic: 'votre imagination', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne de tête — direction',
    options: [
      { id: 'droite', label: 'Droite' },
      { id: 'legere', label: 'Légèrement descendante' },
      { id: 'plongeante', label: 'Plonge vers le bas de la paume' },
    ],
  },
  {
    id: 'headStart', source: 'lignes', section: 'lignes', topic: 'votre indépendance', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne de tête — départ',
    options: [
      { id: 'liee', label: 'Collée à la ligne de vie' },
      { id: 'separee', label: 'Séparée (petit écart)' },
    ],
  },
  {
    id: 'lifeArc', source: 'lignes', section: 'lignes', topic: 'votre énergie',
    label: 'Ligne de vie — courbe', help: 'Elle entoure la base du pouce.',
    options: [
      { id: 'large', label: 'Large, s’avance dans la paume' },
      { id: 'serree', label: 'Serrée contre le pouce' },
    ],
  },
  {
    id: 'lifeQuality', source: 'lignes', section: 'lignes', topic: 'votre stabilité',
    label: 'Ligne de vie — tracé',
    options: [
      { id: 'nette', label: 'Profonde et continue' },
      { id: 'fine', label: 'Fine' },
      { id: 'coupee', label: 'Interrompue ou doublée' },
    ],
  },
  {
    id: 'fate', source: 'lignes', section: 'lignes', topic: 'votre parcours',
    label: 'Ligne du destin', help: 'Verticale, au milieu de la paume, vers le majeur. Elle manque souvent.',
    options: [
      { id: 'absente', label: 'Absente' },
      { id: 'poignet', label: 'Part du poignet' },
      { id: 'vie', label: 'Part de la ligne de vie' },
      { id: 'lune', label: 'Part du bord opposé au pouce' },
      { id: 'tardive', label: 'Commence au milieu de la paume' },
    ],
  },
  {
    id: 'sun', source: 'lignes', section: 'lignes', topic: 'l’épanouissement',
    label: 'Ligne du soleil', help: 'Petite verticale sous l’annulaire.',
    options: [
      { id: 'absente', label: 'Absente' },
      { id: 'presente', label: 'Présente' },
    ],
  },
  {
    id: 'venus', source: 'vous', section: 'monts', topic: 'la chaleur relationnelle',
    label: 'Mont de Vénus', help: 'Le coussinet à la base du pouce.',
    options: [
      { id: 'plat', label: 'Plat' },
      { id: 'rempli', label: 'Bien rempli' },
      { id: 'fort', label: 'Très proéminent' },
    ],
  },
  {
    id: 'lune', source: 'vous', section: 'monts', topic: 'l’intuition',
    label: 'Mont de la Lune', help: 'Bas de la paume, côté opposé au pouce.',
    options: [
      { id: 'plat', label: 'Plat' },
      { id: 'rempli', label: 'Rempli' },
    ],
  },
  {
    id: 'jupiterMount', source: 'vous', section: 'monts', topic: 'l’ambition',
    label: 'Mont de Jupiter', help: 'Sous l’index.',
    options: [
      { id: 'plat', label: 'Plat' },
      { id: 'rempli', label: 'Rempli' },
    ],
  },
  {
    id: 'lines', source: 'lignes', section: 'monts', topic: 'votre sensibilité nerveuse',
    label: 'Lignes secondaires', help: 'Hors des grandes lignes, voyez-vous beaucoup de petits traits ?',
    options: [
      { id: 'peu', label: 'Peu, paume nette' },
      { id: 'beaucoup', label: 'Un réseau de lignes fines' },
    ],
  },
];

// Système des quatre éléments (Fred Gettings, 1965)
export const ELEMENTS = {
  terre: {
    name: 'Main de Terre', rule: 'paume carrée, doigts courts',
    teaser: 'Fiable, concrète, endurante. On aime ce qui se touche et se construit, on se méfie des promesses abstraites. Force tranquille, parfois de l’entêtement.',
  },
  air: {
    name: 'Main d’Air', rule: 'paume carrée, doigts longs',
    teaser: 'Intellectuelle et communicative. Curiosité, goût des idées et des échanges ; la raison sert de boussole, au risque de mettre les émotions à distance.',
  },
  feu: {
    name: 'Main de Feu', rule: 'paume rectangulaire, doigts courts',
    teaser: 'Énergique et instinctive. Enthousiasme, initiative, besoin d’action et de défi ; l’impatience est le revers de cet élan.',
  },
  eau: {
    name: 'Main d’Eau', rule: 'paume rectangulaire, doigts longs',
    teaser: 'Sensible et intuitive. Empathie, imagination, perception fine des autres ; demande un environnement serein pour s’épanouir.',
  },
};

export function elementOf(a) {
  if (!a.palm || !a.fingers) return null;
  if (a.palm === 'carree') return a.fingers === 'courts' ? 'terre' : 'air';
  return a.fingers === 'courts' ? 'feu' : 'eau';
}
