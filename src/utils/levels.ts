import { UnitCategory } from '../types';

export interface LevelInfo {
  level: number;
  title: string;
  category: UnitCategory;
  categoryName: string;
  categoryBadge: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  xpToNextLevel: number;
  isRecapLevel: boolean;
  recapTitle?: string;
  recapDescription?: string;
  recapRewardGems?: number;
  recapRewardXp?: number;
  unlockedRecapLevels: number[];
}

export interface UnitCategoryMetadata {
  id: UnitCategory;
  name: string;
  shortName: string;
  cefr: string;
  badge: string;
  levelRange: string;
  color: string;
  bgGradient: string;
  borderClass: string;
  textClass: string;
  description: string;
}

export const UNIT_CATEGORIES: UnitCategoryMetadata[] = [
  {
    id: 'debutant',
    name: 'Débutant',
    shortName: 'Débutant',
    cefr: 'A1',
    badge: '🌱',
    levelRange: 'Niveaux 0 – 4',
    color: 'emerald',
    bgGradient: 'from-emerald-950/40 to-slate-950',
    borderClass: 'border-emerald-500/30',
    textClass: 'text-emerald-400',
    description: 'Premiers mots, salutations, politesse, chiffres et phrases essentielles.',
  },
  {
    id: 'elementaire',
    name: 'Élémentaire',
    shortName: 'Élémentaire',
    cefr: 'A2',
    badge: '🧭',
    levelRange: 'Niveaux 5 – 14',
    color: 'sky',
    bgGradient: 'from-sky-950/40 to-slate-950',
    borderClass: 'border-sky-500/30',
    textClass: 'text-sky-400',
    description: 'Se déplacer en ville, commander, voyager, demander son chemin et horaires.',
  },
  {
    id: 'intermediaire',
    name: 'Intermédiaire',
    shortName: 'Intermédiaire',
    cefr: 'B1',
    badge: '⚡',
    levelRange: 'Niveaux 15 – 24',
    color: 'indigo',
    bgGradient: 'from-indigo-950/40 to-slate-950',
    borderClass: 'border-indigo-500/30',
    textClass: 'text-indigo-400',
    description: 'Exprimer ses sentiments, parler de travail, passions et conversations fluides.',
  },
  {
    id: 'avance',
    name: 'Avancé',
    shortName: 'Avancé',
    cefr: 'B2',
    badge: '🔥',
    levelRange: 'Niveaux 25 – 34',
    color: 'amber',
    bgGradient: 'from-amber-950/40 to-slate-950',
    borderClass: 'border-amber-500/30',
    textClass: 'text-amber-400',
    description: 'Débats de société, nuances culturelles, récits historiques et actualité.',
  },
  {
    id: 'expert',
    name: 'Expert',
    shortName: 'Expert',
    cefr: 'C1',
    badge: '👑',
    levelRange: 'Niveaux 35 – 44',
    color: 'rose',
    bgGradient: 'from-rose-950/40 to-slate-950',
    borderClass: 'border-rose-500/30',
    textClass: 'text-rose-400',
    description: 'Expressions idiomatiques pointues, rhétorique, argot authentique et subtilités.',
  },
  {
    id: 'maitre',
    name: 'Maître Suprême',
    shortName: 'Maître',
    cefr: 'C2',
    badge: '🌟',
    levelRange: 'Niveaux 45 – 75',
    color: 'yellow',
    bgGradient: 'from-yellow-950/40 to-slate-950',
    borderClass: 'border-yellow-500/40',
    textClass: 'text-yellow-300',
    description: 'Sommet absolu du bilinguisme, éloquence poétique et maîtrise universelle.',
  },
];

export interface LevelThreshold {
  level: number;
  minXp: number;
  title: string;
  category: UnitCategory;
  description: string;
  isRecapLevel: boolean;
  recapTitle?: string;
  recapDescription?: string;
  recapRewardGems?: number;
  recapRewardXp?: number;
}

// Complete 75-level milestone ladder with recap checkpoints every 5 levels
export const LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 0, minXp: 0, title: 'Novice Initié', category: 'debutant', description: 'Premier pas dans l\'apprentissage, zéro prérequis requis.', isRecapLevel: false },
  { level: 1, minXp: 100, title: 'Premiers Mots', category: 'debutant', description: 'Salutations de base et formules de politesse essentielles.', isRecapLevel: false },
  { level: 2, minXp: 240, title: 'Curieux Linguiste', category: 'debutant', description: 'Commander au café et poser des questions simples.', isRecapLevel: false },
  { level: 3, minXp: 420, title: 'Apprenant Assidu', category: 'debutant', description: 'Nombres, prix au marché et membres de la famille.', isRecapLevel: false },
  { level: 4, minXp: 650, title: 'Explorateur de Mots', category: 'debutant', description: 'Se repérer dans la ville et prendre les transports en commun.', isRecapLevel: false },
  // LEVEL 5 - RECAP CHECKPOINT
  {
    level: 5,
    minXp: 950,
    title: 'Voyageur Curieux',
    category: 'elementaire',
    description: 'Réservations d\'hôtel, bagages et formalités de voyage.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 1 : Fondations A1',
    recapDescription: 'Récapitulation des 5 premiers niveaux : Salutations, chiffres, commandes et repères.',
    recapRewardGems: 35,
    recapRewardXp: 40,
  },
  { level: 6, minXp: 1300, title: 'Bavard Spontané', category: 'elementaire', description: 'Routine quotidienne, météo et horaires des magasins.', isRecapLevel: false },
  { level: 7, minXp: 1700, title: 'Pratiquant Régulier', category: 'elementaire', description: 'Shopping, vêtements et vie quotidienne.', isRecapLevel: false },
  { level: 8, minXp: 2150, title: 'Éclaireur Urbain', category: 'elementaire', description: 'Demander des conseils locaux et donner des indications précises.', isRecapLevel: false },
  { level: 9, minXp: 2650, title: 'Polyglotte en Herbe', category: 'elementaire', description: 'Loisirs, passions culturelles et activités sportives.', isRecapLevel: false },
  // LEVEL 10 - RECAP CHECKPOINT
  {
    level: 10,
    minXp: 3200,
    title: 'Orateur Inspiré',
    category: 'elementaire',
    description: 'Milieu professionnel, entretiens d\'embauche et présentations.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 2 : Autonomie Élémentaire A2',
    recapDescription: 'Récapitulation des niveaux 6 à 10 : Routine, travail, loisirs et échanges quotidiens.',
    recapRewardGems: 45,
    recapRewardXp: 50,
  },
  { level: 11, minXp: 3800, title: 'Styliste des Verbes', category: 'elementaire', description: 'Conversations téléphoniques et prise de rendez-vous.', isRecapLevel: false },
  { level: 12, minXp: 4450, title: 'Négociateur Avisé', category: 'elementaire', description: 'Résolution de problèmes et transactions courantes.', isRecapLevel: false },
  { level: 13, minXp: 5150, title: 'Plume Agile', category: 'elementaire', description: 'Arts, patrimoine et anecdotes culturelles.', isRecapLevel: false },
  { level: 14, minXp: 5900, title: 'Explorateur Émérite', category: 'elementaire', description: 'Récits au passé et projets d\'avenir.', isRecapLevel: false },
  // LEVEL 15 - RECAP CHECKPOINT
  {
    level: 15,
    minXp: 6700,
    title: 'Conversateur B1',
    category: 'intermediaire',
    description: 'Exprimer ses émotions, arguments et avis structurés.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 3 : Seuil Intermédiaire B1',
    recapDescription: 'Récapitulation des niveaux 11 à 15 : Passé, futur, narration et communication fluide.',
    recapRewardGems: 55,
    recapRewardXp: 60,
  },
  { level: 16, minXp: 7550, title: 'Avancé Fluide', category: 'intermediaire', description: 'Débats sociétaux, économie et actualités internationales.', isRecapLevel: false },
  { level: 17, minXp: 8450, title: 'Traducteur Spontané', category: 'intermediaire', description: 'Technologies, intelligence artificielle et modernité.', isRecapLevel: false },
  { level: 18, minXp: 9400, title: 'Rhéteur Brillant', category: 'intermediaire', description: 'Écologie, nature et découvertes scientifiques.', isRecapLevel: false },
  { level: 19, minXp: 10400, title: 'Analyste Biculturel', category: 'intermediaire', description: 'Traditions, proverbes et métaphores riches.', isRecapLevel: false },
  // LEVEL 20 - RECAP CHECKPOINT
  {
    level: 20,
    minXp: 11500,
    title: 'Maître des Nuances',
    category: 'intermediaire',
    description: 'Style académique, argumentation persuasive et diplomatie.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 4 : Aisance & Expression B1+',
    recapDescription: 'Récapitulation des niveaux 16 à 20 : Débats, société, registres et nuances fines.',
    recapRewardGems: 65,
    recapRewardXp: 70,
  },
  { level: 21, minXp: 12650, title: 'Plume Littéraire', category: 'intermediaire', description: 'Écriture créative, narration romanesque et poésie.', isRecapLevel: false },
  { level: 22, minXp: 13850, title: 'Linguiste Approfondi', category: 'intermediaire', description: 'Syntaxe avancée et connecteurs d\'éloquence.', isRecapLevel: false },
  { level: 23, minXp: 15150, title: 'Penseur Polyglotte', category: 'intermediaire', description: 'Pensée critique, analyse philosophique et médias.', isRecapLevel: false },
  { level: 24, minXp: 16500, title: 'Diplomate des Mots', category: 'intermediaire', description: 'Médiation, négociation feutrée et compromis.', isRecapLevel: false },
  // LEVEL 25 - RECAP CHECKPOINT
  {
    level: 25,
    minXp: 18000,
    title: 'Pilier Avancé B2',
    category: 'avance',
    description: 'Compréhension intégrale des discussions d\'experts et médias natifs.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 5 : Autonomie Avancée B2',
    recapDescription: 'Récapitulation des niveaux 21 à 25 : Expression sans effort et argumentation complexe.',
    recapRewardGems: 75,
    recapRewardXp: 80,
  },
  { level: 26, minXp: 19550, title: 'Expert des Registres', category: 'avance', description: 'Alterner avec brio entre registre familier et registre très soutenu.', isRecapLevel: false },
  { level: 27, minXp: 21150, title: 'Maître des Idiomes', category: 'avance', description: 'Humour natif, ironie, sous-entendus et calembours.', isRecapLevel: false },
  { level: 28, minXp: 22850, title: 'Analyste Stylistique', category: 'avance', description: 'Déconstruction de discours politiques et éditoriaux.', isRecapLevel: false },
  { level: 29, minXp: 24650, title: 'Oracle des Dialectes', category: 'avance', description: 'Accents régionaux, variantes phonétiques et argot moderne.', isRecapLevel: false },
  // LEVEL 30 - RECAP CHECKPOINT
  {
    level: 30,
    minXp: 26500,
    title: 'Virtuose de la Langue',
    category: 'avance',
    description: 'Aisance quasi-maternelle dans tous les contextes imprévus.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 6 : Maîtrise B2+',
    recapDescription: 'Récapitulation des niveaux 26 à 30 : Subtilités culturelles, humour et dialectes.',
    recapRewardGems: 85,
    recapRewardXp: 90,
  },
  { level: 31, minXp: 28500, title: 'Sémanticien Aiguisé', category: 'avance', description: 'Étymologie, histoire des mots et évolution contemporaine.', isRecapLevel: false },
  { level: 32, minXp: 30600, title: 'Orateur de Gala', category: 'avance', description: 'Prises de parole en public, conférences et tribunes.', isRecapLevel: false },
  { level: 33, minXp: 32800, title: 'Maître des Métaphores', category: 'avance', description: 'Images littéraires et tournures d\'esprit saisissantes.', isRecapLevel: false },
  { level: 34, minXp: 35100, title: 'Chroniqueur Érudit', category: 'avance', description: 'Essais, chroniques et critique d\'art pointue.', isRecapLevel: false },
  // LEVEL 35 - RECAP CHECKPOINT
  {
    level: 35,
    minXp: 37500,
    title: 'Expert Émérite C1',
    category: 'expert',
    description: 'Expression spontanée, flexible et efficace dans la vie académique.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 7 : Seuil Expert C1',
    recapDescription: 'Récapitulation des niveaux 31 à 35 : Éloquence rhétorique et rigueur conceptuelle.',
    recapRewardGems: 95,
    recapRewardXp: 100,
  },
  { level: 36, minXp: 40000, title: 'Polyglotte Élite', category: 'expert', description: 'Interprétation simultanée et reformulation instantanée.', isRecapLevel: false },
  { level: 37, minXp: 42600, title: 'Styliste Emblématique', category: 'expert', description: 'Prose fluide digne des grands auteurs de la langue cible.', isRecapLevel: false },
  { level: 38, minXp: 45300, title: 'Maître des Subtilités', category: 'expert', description: 'Micro-nuances sémantiques imperceptibles aux apprenants ordinaires.', isRecapLevel: false },
  { level: 39, minXp: 48100, title: 'Docteur ès Lettres', category: 'expert', description: 'Exégèse de textes anciens, tournures archaïques et poèmes.', isRecapLevel: false },
  // LEVEL 40 - RECAP CHECKPOINT
  {
    level: 40,
    minXp: 51000,
    title: 'Ambassadeur Mondial',
    category: 'expert',
    description: 'Représentation internationale, négociation de traités et diplomatie.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 8 : Érudit C1+',
    recapDescription: 'Récapitulation des niveaux 36 à 40 : Synthèse instantanée, étymologie et diplomatie.',
    recapRewardGems: 105,
    recapRewardXp: 110,
  },
  { level: 41, minXp: 54000, title: 'Stratège des Mots', category: 'expert', description: 'Art de la persuasion persuasive et dialectique infaillible.', isRecapLevel: false },
  { level: 42, minXp: 57200, title: 'Archiviste du Verbe', category: 'expert', description: 'Mémoire encyclopédique du patrimoine lexical.', isRecapLevel: false },
  { level: 43, minXp: 60500, title: 'Maître de Conférence', category: 'expert', description: 'Transmission du savoir et enseignement linguistique de haut vol.', isRecapLevel: false },
  { level: 44, minXp: 63900, title: 'Visionnaire Polyglotte', category: 'expert', description: 'Bilinguisme absolu sans l\'ombre d\'un accent étranger.', isRecapLevel: false },
  // LEVEL 45 - RECAP CHECKPOINT
  {
    level: 45,
    minXp: 67500,
    title: 'Maître Suprême C2',
    category: 'maitre',
    description: 'Sommet du Cadre Européen (C2) : Compréhension sans effort de tout ce qui est lu ou entendu.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 9 : Maîtrise Suprême C2',
    recapDescription: 'Récapitulation des niveaux 41 à 45 : Restitution spontanée, fluide et d\'une grande précision.',
    recapRewardGems: 115,
    recapRewardXp: 120,
  },
  { level: 46, minXp: 71200, title: 'Philosophe du Langage', category: 'maitre', description: 'Exploration des structures cognitives et métaphysiques de la langue.', isRecapLevel: false },
  { level: 47, minXp: 75000, title: 'Titan de l’Éloquence', category: 'maitre', description: 'Charisme oratoire qui captive les foules dans n\'importe quelle langue.', isRecapLevel: false },
  { level: 48, minXp: 78900, title: 'Légende Vivante Kigo', category: 'maitre', description: 'Un niveau d\'érudition linguistique admiré par les linguistes natifs.', isRecapLevel: false },
  { level: 49, minXp: 82900, title: 'Archonte du Multivers', category: 'maitre', description: 'Capacité surhumaine à penser, rêver et créer dans plusieurs langues simultanément.', isRecapLevel: false },
  // LEVEL 50 - RECAP CHECKPOINT
  {
    level: 50,
    minXp: 87000,
    title: 'Grand Maître Immortel Kigo',
    category: 'maitre',
    description: 'Le pinacle absolu de l\'apprentissage : Maîtrise parfaite et universelle de la langue.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 10 : Légende Éternelle Kigo (Niveau 50)',
    recapDescription: 'Le test suprême couronnant l\'ensemble des 50 niveaux d\'apprentissage !',
    recapRewardGems: 130,
    recapRewardXp: 140,
  },
  { level: 51, minXp: 91500, title: 'Alchimiste des Expressions', category: 'maitre', description: 'Transformation des idées complexes en formules percutantes.', isRecapLevel: false },
  { level: 52, minXp: 96200, title: 'Maître du Sous-Texte', category: 'maitre', description: 'Perception immédiate de l\'implicite et des nuances culturelles secrètes.', isRecapLevel: false },
  { level: 53, minXp: 101100, title: 'Érudit des Dialectes Rares', category: 'maitre', description: 'Connaissance des variantes régionales et archaïsmes précieux.', isRecapLevel: false },
  { level: 54, minXp: 106200, title: 'Transcendant Bilingue', category: 'maitre', description: 'Passage instantané et sans temps de latence entre deux langues.', isRecapLevel: false },
  // LEVEL 55 - RECAP CHECKPOINT
  {
    level: 55,
    minXp: 111500,
    title: 'Polyglotte Universel',
    category: 'maitre',
    description: 'Aisance totale sur les tournures idiomatiques rares et dialectes.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 11 : Polyglotte Universel (Niveau 55)',
    recapDescription: 'Récapitulation des niveaux 51 à 55 : Expressions rares, subtilités dialectales et fluidité instantanée.',
    recapRewardGems: 140,
    recapRewardXp: 150,
  },
  { level: 56, minXp: 117000, title: 'Oracle des Proverbes Anciens', category: 'maitre', description: 'Sagesse populaire ancestrale et maximes littéraires séculaires.', isRecapLevel: false },
  { level: 57, minXp: 122800, title: 'Poète des Tournures Nobles', category: 'maitre', description: 'Écriture poétique raffinée rivalisant avec les académiciens.', isRecapLevel: false },
  { level: 58, minXp: 128900, title: 'Négociateur Diplomatique C2+', category: 'maitre', description: 'Art des traités internationaux et dialogues feutrés de haute volée.', isRecapLevel: false },
  { level: 59, minXp: 135300, title: 'Virtuose de la Rhétorique', category: 'maitre', description: 'Maîtrise des figures de style, chiasmes et anaphores magistrales.', isRecapLevel: false },
  // LEVEL 60 - RECAP CHECKPOINT
  {
    level: 60,
    minXp: 142000,
    title: 'Oracle Linguistique Suprême',
    category: 'maitre',
    description: 'Compréhension et production de niveau natif émérite.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 12 : Oracle Linguistique Suprême (Niveau 60)',
    recapDescription: 'Récapitulation des niveaux 56 à 60 : Rhétorique d\'élite, haute diplomatie et prose raffinée.',
    recapRewardGems: 150,
    recapRewardXp: 165,
  },
  { level: 61, minXp: 149000, title: 'Maître des Métaphores Pures', category: 'maitre', description: 'Création d\'images poétiques universelles transcendant les cultures.', isRecapLevel: false },
  { level: 62, minXp: 156300, title: 'Penseur Multilingue', category: 'maitre', description: 'Formulation philosophique de concepts originaux en immersion native.', isRecapLevel: false },
  { level: 63, minXp: 163900, title: 'Archonte de l’Éloquence', category: 'maitre', description: 'Discours captivant n\'importe quel auditoire avec grâce et conviction.', isRecapLevel: false },
  { level: 64, minXp: 171800, title: 'Sage Immortel du Verbe', category: 'maitre', description: 'Mémoire infaillible de la syntaxe et de l\'étymologie des mots.', isRecapLevel: false },
  // LEVEL 65 - RECAP CHECKPOINT
  {
    level: 65,
    minXp: 180000,
    title: 'Maître Transcendant',
    category: 'maitre',
    description: 'Une aisance qui dépasse les compétences d\'un locuteur natif moyen.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 13 : Maître Transcendant (Niveau 65)',
    recapDescription: 'Récapitulation des niveaux 61 à 65 : Éloquence pure, pensée multilingue et perfection lexicale.',
    recapRewardGems: 165,
    recapRewardXp: 180,
  },
  { level: 66, minXp: 188500, title: 'Titan de la Synthèse Orale', category: 'maitre', description: 'Restitution instantanée de discours complexes sans la moindre hésitation.', isRecapLevel: false },
  { level: 67, minXp: 197300, title: 'Grand Maître des Idiolectes', category: 'maitre', description: 'Capacité à adopter n\'importe quel accent ou registre de langue à volonté.', isRecapLevel: false },
  { level: 68, minXp: 206400, title: 'Lumière des Langues Vivantes', category: 'maitre', description: 'Transmission lumineuse de l\'amour des mots et des civilisations.', isRecapLevel: false },
  { level: 69, minXp: 215800, title: 'Souverain du Multivers Polyglotte', category: 'maitre', description: 'Penser, rêver et philosopher avec un bilinguisme total et naturel.', isRecapLevel: false },
  // LEVEL 70 - RECAP CHECKPOINT
  {
    level: 70,
    minXp: 225500,
    title: 'Demi-Dieu des Dialectes',
    category: 'maitre',
    description: 'Une maîtrise encyclopédique de la culture, de l\'histoire et de la langue.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 14 : Demi-Dieu des Dialectes (Niveau 70)',
    recapDescription: 'Récapitulation des niveaux 66 à 70 : Maîtrise universelle des idiolectes et synthèse orale absolue.',
    recapRewardGems: 180,
    recapRewardXp: 200,
  },
  { level: 71, minXp: 235500, title: 'Génie Linguistique Absolu', category: 'maitre', description: 'Précision chirurgicale du vocabulaire et charme phonétique inégalé.', isRecapLevel: false },
  { level: 72, minXp: 245800, title: 'Créateur de Mondes Vocaux', category: 'maitre', description: 'Éloquence digne des plus grands orateurs et romanciers de l\'histoire.', isRecapLevel: false },
  { level: 73, minXp: 256400, title: 'Gardien du Patrimoine Mondial', category: 'maitre', description: 'Conservation vivante des subtilités stylistiques et littéraires.', isRecapLevel: false },
  { level: 74, minXp: 267300, title: 'Cosmocrate des Mots', category: 'maitre', description: 'Frontière ultime avant l\'accession au Panthéon Éternel de Kigo.', isRecapLevel: false },
  // LEVEL 75 - ULTIMATE APOTHEOSIS RECAP CHECKPOINT
  {
    level: 75,
    minXp: 278500,
    title: 'Panthéon Éternel Kigo (Niveau 75)',
    category: 'maitre',
    description: 'Le sommet absolu de la maîtrise linguistique universelle. Une légende vivante gravée dans le marbre de Kigo.',
    isRecapLevel: true,
    recapTitle: 'Grand Bilan Palier 15 : Panthéon Éternel Kigo (Niveau 75)',
    recapDescription: 'L\'épreuve suprême couronnant l\'ensemble des 75 niveaux d\'excellence polyglotte !',
    recapRewardGems: 220,
    recapRewardXp: 250,
  },
];

/**
 * Calculates user's level based on XP and returns all level metadata
 */
export function calculateLevelInfo(xp: number): LevelInfo {
  const currentXp = Math.max(0, xp || 0);

  // Find the highest threshold whose minXp <= currentXp
  let currentTierIndex = 0;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (currentXp >= LEVEL_THRESHOLDS[i].minXp) {
      currentTierIndex = i;
      break;
    }
  }

  const currentTier = LEVEL_THRESHOLDS[currentTierIndex];
  const nextTier = LEVEL_THRESHOLDS[currentTierIndex + 1];

  const currentLevelXp = currentTier.minXp;
  const nextLevelXp = nextTier ? nextTier.minXp : currentTier.minXp + 4000;
  const xpSpan = nextLevelXp - currentLevelXp;
  const xpIntoLevel = currentXp - currentLevelXp;

  const progressPercent = nextTier
    ? Math.min(100, Math.max(0, Math.round((xpIntoLevel / xpSpan) * 100)))
    : 100;

  const catMeta = UNIT_CATEGORIES.find((c) => c.id === currentTier.category) || UNIT_CATEGORIES[0];

  // Find all recap levels unlocked up to the current level
  const unlockedRecapLevels = LEVEL_THRESHOLDS.filter(
    (t) => t.isRecapLevel && t.level <= currentTier.level
  ).map((t) => t.level);

  return {
    level: currentTier.level,
    title: currentTier.title,
    category: currentTier.category,
    categoryName: `${catMeta.name} (${catMeta.cefr})`,
    categoryBadge: catMeta.badge,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
    xpToNextLevel: Math.max(0, nextLevelXp - currentXp),
    isRecapLevel: currentTier.isRecapLevel,
    recapTitle: currentTier.recapTitle,
    recapDescription: currentTier.recapDescription,
    recapRewardGems: currentTier.recapRewardGems,
    recapRewardXp: currentTier.recapRewardXp,
    unlockedRecapLevels,
  };
}

/**
 * Retrieves recap level threshold metadata for a given level
 */
export function getRecapLevelThreshold(level: number): LevelThreshold | undefined {
  return LEVEL_THRESHOLDS.find((t) => t.level === level && t.isRecapLevel);
}

/**
 * Returns all recap milestones (5, 10, 15, 20, 25, 30, 35, 40, 45, 50)
 */
export function getAllRecapLevels(): LevelThreshold[] {
  return LEVEL_THRESHOLDS.filter((t) => t.isRecapLevel);
}

export function getUnitCategory(unit: { category?: UnitCategory; unitNumber: number }): UnitCategory {
  if (unit.category) return unit.category;
  if (unit.unitNumber <= 4) return 'debutant';
  if (unit.unitNumber <= 14) return 'elementaire';
  if (unit.unitNumber <= 24) return 'intermediaire';
  if (unit.unitNumber <= 34) return 'avance';
  if (unit.unitNumber <= 44) return 'expert';
  return 'maitre';
}
