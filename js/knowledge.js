// Base de connaissances chirologique.
// Sources principales des interprétations traditionnelles :
//  - Cheiro (W. J. Warner), « Cheiro's Language of the Hand », 1894
//  - William G. Benham, « The Laws of Scientific Hand Reading », 1900
//  - Charlotte Wolff, « The Human Hand », 1942 (approche psychologique)
//  - Fred Gettings, « The Book of the Hand », 1965 (système des quatre éléments)
//  - Hasta Samudrika Shastra (tradition indienne) pour les monts et le pouce
// Ces interprétations sont symboliques : elles n'ont pas de validation scientifique.

export const SECTIONS = [
  { id: 'forme', title: 'Forme de la main', hint: 'Remplie automatiquement à partir de la photo ; corrigez si besoin.' },
  { id: 'lignes', title: 'Lignes principales', hint: 'Regardez la photo agrandie : les repères en pointillés montrent où chercher chaque ligne.' },
  { id: 'monts', title: 'Monts et texture', hint: 'Les monts sont les coussinets charnus de la paume. Pressez légèrement pour juger.' },
];

// Chaque question : id, section, label, topic (pour la comparaison), aide, options {id, label, text}
// `skipIf` : fonction (réponses) => booléen pour masquer la question.
export const QUESTIONS = [
  {
    id: 'palm', section: 'forme', measured: true, topic: 'la forme de la paume',
    label: 'Paume', help: 'Longueur (poignet → base du majeur) comparée à la largeur.',
    options: [
      { id: 'carree', label: 'Carrée', text: 'Une paume carrée signale le sens pratique, l’endurance et le goût du concret.' },
      { id: 'rect', label: 'Rectangulaire', text: 'Une paume allongée indique une nature plus mobile, émotive ou imaginative, moins attachée à la routine.' },
    ],
  },
  {
    id: 'fingers', section: 'forme', measured: true, topic: 'la longueur des doigts',
    label: 'Doigts', help: 'Longueur du majeur comparée à la longueur de la paume.',
    options: [
      { id: 'courts', label: 'Courts', text: 'Des doigts courts vont avec une pensée rapide et globale : on saisit l’ensemble avant le détail, on agit vite.' },
      { id: 'longs', label: 'Longs', text: 'Des doigts longs indiquent le goût du détail, de l’analyse et de la nuance ; on réfléchit avant d’agir.' },
    ],
  },
  {
    id: 'jupiter', section: 'forme', measured: true, topic: 'l’équilibre entre ambition et créativité',
    label: 'Index et annulaire', help: 'Doigts serrés et tendus : lequel monte le plus haut ?',
    options: [
      { id: 'index', label: 'Index plus long', text: 'Index (doigt de Jupiter) dominant : confiance, besoin de diriger, sens des responsabilités.' },
      { id: 'egaux', label: 'Égaux', text: 'Index et annulaire équilibrés : ambition et sensibilité artistique se tempèrent l’une l’autre.' },
      { id: 'annulaire', label: 'Annulaire plus long', text: 'Annulaire (doigt d’Apollon) dominant : créativité, goût du risque, besoin d’expression et de reconnaissance.' },
    ],
  },
  {
    id: 'mercure', section: 'forme', measured: true, topic: 'la communication',
    label: 'Auriculaire', help: 'Sa pointe atteint-elle le pli de la dernière phalange de l’annulaire ?',
    options: [
      { id: 'long', label: 'Dépasse le pli', text: 'Auriculaire (doigt de Mercure) long : aisance verbale, sens de la persuasion et des affaires.' },
      { id: 'moyen', label: 'Au niveau du pli', text: 'Auriculaire moyen : communication équilibrée, ni réservée ni envahissante.' },
      { id: 'court', label: 'Sous le pli', text: 'Auriculaire court : on s’exprime davantage par les actes que par les mots ; une certaine pudeur.' },
    ],
  },
  {
    id: 'thumb', section: 'forme', measured: true, topic: 'la volonté',
    label: 'Pouce', help: 'Longueur du pouce comparée à celle de l’index.',
    options: [
      { id: 'long', label: 'Long', text: 'Pouce long : volonté affirmée, capacité à mener un projet jusqu’au bout. Cheiro y voyait le signe du caractère dirigeant.' },
      { id: 'moyen', label: 'Moyen', text: 'Pouce moyen : volonté souple, qui s’affirme quand l’enjeu le justifie.' },
      { id: 'court', label: 'Court', text: 'Pouce court : on se laisse guider par le cœur et les circonstances plus que par un plan fixé d’avance.' },
    ],
  },
  {
    id: 'thumbFlex', section: 'forme', topic: 'l’adaptabilité',
    label: 'Souplesse du pouce', help: 'Poussez doucement la dernière phalange vers l’arrière.',
    options: [
      { id: 'souple', label: 'Se plie facilement', text: 'Pouce souple : générosité, adaptabilité, facilité à changer d’avis.' },
      { id: 'ferme', label: 'Reste droit', text: 'Pouce ferme : prudence, constance, convictions difficiles à ébranler.' },
    ],
  },
  {
    id: 'fusion', section: 'lignes', topic: 'l’union de la tête et du cœur',
    label: 'Ligne du cœur et ligne de tête', help: 'Sont-elles deux lignes séparées, ou un seul pli qui traverse la paume ?',
    options: [
      { id: 'distinctes', label: 'Deux lignes distinctes', text: '' },
      { id: 'simienne', label: 'Un seul pli (ligne simienne)', text: 'Ligne simienne : pensée et émotion fonctionnent d’un bloc. Intensité, concentration extrême, difficulté à faire les choses à moitié.' },
    ],
  },
  {
    id: 'heartEnd', section: 'lignes', topic: 'votre vie affective', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne du cœur — où finit-elle ?', help: 'La ligne la plus haute, qui part sous l’auriculaire.',
    options: [
      { id: 'jupiter', label: 'Sous l’index', text: 'Ligne du cœur finissant sous l’index : affection idéaliste et exigeante ; on cherche un amour à la hauteur de ses valeurs.' },
      { id: 'entre', label: 'Entre index et majeur', text: 'Ligne du cœur finissant entre index et majeur : équilibre entre la tête et le cœur, attachements stables et réalistes.' },
      { id: 'saturne', label: 'Sous le majeur', text: 'Ligne du cœur finissant sous le majeur : affection plus réservée et pragmatique ; on protège son indépendance.' },
      { id: 'droite', label: 'Traverse tout droit', text: 'Ligne du cœur traversant toute la paume : émotions fortes et entières, loyauté intense.' },
    ],
  },
  {
    id: 'heartShape', section: 'lignes', topic: 'l’expression des émotions', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne du cœur — forme',
    options: [
      { id: 'courbe', label: 'Courbe, montante', text: 'Ligne du cœur courbe : émotions exprimées ouvertement, chaleur, spontanéité.' },
      { id: 'droite', label: 'Plutôt droite', text: 'Ligne du cœur droite : émotions intériorisées, sentiment profond mais discret.' },
    ],
  },
  {
    id: 'headLen', section: 'lignes', topic: 'votre manière de penser', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne de tête — longueur', help: 'La ligne du milieu, qui part entre pouce et index.',
    options: [
      { id: 'courte', label: 'S’arrête sous le majeur', text: 'Ligne de tête courte : esprit direct et efficace, qui va droit au but.' },
      { id: 'moyenne', label: 'Jusque sous l’annulaire', text: 'Ligne de tête moyenne : pensée équilibrée entre réflexion et action.' },
      { id: 'longue', label: 'Jusqu’au bord de la main', text: 'Ligne de tête longue : esprit vaste, curieux, capable de tenir compte de beaucoup de paramètres.' },
    ],
  },
  {
    id: 'headSlope', section: 'lignes', topic: 'votre imagination', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne de tête — direction',
    options: [
      { id: 'droite', label: 'Droite', text: 'Ligne de tête droite : logique, réalisme, pensée concrète.' },
      { id: 'legere', label: 'Légèrement descendante', text: 'Ligne de tête légèrement inclinée : bon mélange de raison et d’imagination.' },
      { id: 'plongeante', label: 'Plonge vers le bas de la paume', text: 'Ligne de tête plongeant vers le mont de la Lune : imagination riche, intuition, tempérament créatif.' },
    ],
  },
  {
    id: 'headStart', section: 'lignes', topic: 'votre indépendance', skipIf: (a) => a.fusion === 'simienne',
    label: 'Ligne de tête — départ',
    options: [
      { id: 'liee', label: 'Collée à la ligne de vie', text: 'Ligne de tête liée à la ligne de vie au départ : prudence, attachement aux proches, décisions mûries.' },
      { id: 'separee', label: 'Séparée (petit écart)', text: 'Ligne de tête séparée de la ligne de vie : indépendance d’esprit précoce, audace, goût de décider seul.' },
    ],
  },
  {
    id: 'lifeArc', section: 'lignes', topic: 'votre énergie',
    label: 'Ligne de vie — courbe', help: 'Elle entoure la base du pouce.',
    options: [
      { id: 'large', label: 'Large, s’avance dans la paume', text: 'Ligne de vie ample : vitalité, enthousiasme, goût du mouvement et des autres.' },
      { id: 'serree', label: 'Serrée contre le pouce', text: 'Ligne de vie proche du pouce : énergie économisée, besoin de calme et de cercles restreints.' },
    ],
  },
  {
    id: 'lifeQuality', section: 'lignes', topic: 'votre stabilité',
    label: 'Ligne de vie — tracé',
    options: [
      { id: 'nette', label: 'Profonde et continue', text: 'Ligne de vie nette : constitution robuste et stabilité dans les habitudes.' },
      { id: 'fine', label: 'Fine', text: 'Ligne de vie fine : sensibilité au rythme de vie ; l’équilibre passe par le repos.' },
      { id: 'coupee', label: 'Interrompue ou doublée', text: 'Ligne de vie interrompue ou doublée : la tradition y lit des changements de cap (déménagement, réorientation), pas un danger.' },
    ],
  },
  {
    id: 'fate', section: 'lignes', topic: 'votre parcours',
    label: 'Ligne du destin', help: 'Verticale, au milieu de la paume, vers le majeur. Elle manque souvent.',
    options: [
      { id: 'absente', label: 'Absente', text: 'Pas de ligne du destin : on trace sa route sans plan imposé ; liberté et parcours non linéaire.' },
      { id: 'poignet', label: 'Part du poignet', text: 'Ligne du destin partant du poignet : sens du devoir précoce, vocation tôt affirmée.' },
      { id: 'vie', label: 'Part de la ligne de vie', text: 'Ligne du destin issue de la ligne de vie : réussite construite par l’effort personnel, souvent soutenue par la famille.' },
      { id: 'lune', label: 'Part du bord opposé au pouce', text: 'Ligne du destin issue du mont de la Lune : parcours lié aux autres, au public, aux rencontres.' },
      { id: 'tardive', label: 'Commence au milieu de la paume', text: 'Ligne du destin tardive : la direction de vie se précise avec la maturité.' },
    ],
  },
  {
    id: 'sun', section: 'lignes', topic: 'l’épanouissement',
    label: 'Ligne du soleil', help: 'Petite verticale sous l’annulaire.',
    options: [
      { id: 'absente', label: 'Absente', text: 'Pas de ligne du soleil : la satisfaction vient des actes plus que de la reconnaissance. C’est le cas le plus fréquent.' },
      { id: 'presente', label: 'Présente', text: 'Ligne du soleil visible : besoin de reconnaissance, rayonnement, plaisir dans l’expression créative.' },
    ],
  },
  {
    id: 'venus', section: 'monts', topic: 'la chaleur relationnelle',
    label: 'Mont de Vénus', help: 'Le coussinet à la base du pouce.',
    options: [
      { id: 'plat', label: 'Plat', text: 'Mont de Vénus plat : tempérament sobre, affection mesurée.' },
      { id: 'rempli', label: 'Bien rempli', text: 'Mont de Vénus rempli : chaleur, sensualité, goût de la vie et des plaisirs.' },
      { id: 'fort', label: 'Très proéminent', text: 'Mont de Vénus très développé : forte vitalité et passions intenses, à canaliser.' },
    ],
  },
  {
    id: 'lune', section: 'monts', topic: 'l’intuition',
    label: 'Mont de la Lune', help: 'Bas de la paume, côté opposé au pouce.',
    options: [
      { id: 'plat', label: 'Plat', text: 'Mont de la Lune plat : esprit concret, peu porté à la rêverie.' },
      { id: 'rempli', label: 'Rempli', text: 'Mont de la Lune rempli : imagination, intuition, sensibilité à l’art et aux voyages.' },
    ],
  },
  {
    id: 'jupiterMount', section: 'monts', topic: 'l’ambition',
    label: 'Mont de Jupiter', help: 'Sous l’index.',
    options: [
      { id: 'plat', label: 'Plat', text: 'Mont de Jupiter plat : peu d’attrait pour le pouvoir ; on préfère l’harmonie à la compétition.' },
      { id: 'rempli', label: 'Rempli', text: 'Mont de Jupiter développé : ambition, sens de l’honneur, aisance pour mener un groupe.' },
    ],
  },
  {
    id: 'lines', section: 'monts', topic: 'votre sensibilité nerveuse',
    label: 'Lignes secondaires', help: 'Hors des grandes lignes, voyez-vous beaucoup de petits traits ?',
    options: [
      { id: 'peu', label: 'Peu, paume nette', text: 'Paume peu marquée : nature directe, peu tourmentée.' },
      { id: 'beaucoup', label: 'Un réseau de lignes fines', text: 'Paume très lignée : sensibilité vive, réceptivité aux ambiances, tendance à ruminer.' },
    ],
  },
];

// Système des quatre éléments (Fred Gettings, 1965)
export const ELEMENTS = {
  terre: {
    name: 'Main de Terre', rule: 'paume carrée, doigts courts',
    text: 'Fiable, concrète, endurante. On aime ce qui se touche et se construit, on se méfie des promesses abstraites. Force tranquille, parfois de l’entêtement.',
  },
  air: {
    name: 'Main d’Air', rule: 'paume carrée, doigts longs',
    text: 'Intellectuelle et communicative. Curiosité, goût des idées et des échanges ; la raison sert de boussole, au risque de mettre les émotions à distance.',
  },
  feu: {
    name: 'Main de Feu', rule: 'paume rectangulaire, doigts courts',
    text: 'Énergique et instinctive. Enthousiasme, initiative, besoin d’action et de défi ; l’impatience est le revers de cet élan.',
  },
  eau: {
    name: 'Main d’Eau', rule: 'paume rectangulaire, doigts longs',
    text: 'Sensible et intuitive. Empathie, imagination, perception fine des autres ; demande un environnement serein pour s’épanouir.',
  },
};

export function elementOf(a) {
  if (!a.palm || !a.fingers) return null;
  if (a.palm === 'carree') return a.fingers === 'courts' ? 'terre' : 'air';
  return a.fingers === 'courts' ? 'feu' : 'eau';
}

// Réponses d'exemple (affichées au premier lancement, signalées comme telles)
export const SAMPLE = {
  left: {
    palm: 'rect', fingers: 'longs', jupiter: 'annulaire', mercure: 'moyen', thumb: 'moyen', thumbFlex: 'souple',
    fusion: 'distinctes', heartEnd: 'entre', heartShape: 'courbe', headLen: 'longue', headSlope: 'plongeante',
    headStart: 'liee', lifeArc: 'large', lifeQuality: 'nette', fate: 'lune', sun: 'absente',
    venus: 'rempli', lune: 'rempli', jupiterMount: 'plat', lines: 'beaucoup',
  },
  right: {
    palm: 'rect', fingers: 'longs', jupiter: 'annulaire', mercure: 'long', thumb: 'long', thumbFlex: 'ferme',
    fusion: 'distinctes', heartEnd: 'entre', heartShape: 'courbe', headLen: 'longue', headSlope: 'legere',
    headStart: 'separee', lifeArc: 'large', lifeQuality: 'coupee', fate: 'tardive', sun: 'presente',
    venus: 'rempli', lune: 'rempli', jupiterMount: 'rempli', lines: 'peu',
  },
};
