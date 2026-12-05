import { Exercise, Lesson, SupportedLanguageId, Unit, UnitCategory } from '../../types';

export interface UnitThemeMeta {
  unitNum: number;
  title: string;
  description: string;
  badge: string;
  category: UnitCategory;
  categoryLabel: string;
  difficultyLevel: string;
  sectionNumber: number;
  color: string;
  requiredXp: number;
}

export interface ThemePack {
  unitNum: number;
  titleOverride?: string;
  descOverride?: string;
  badgeOverride?: string;
  /**
   * 3 core target-language phrases: [phrase (optionally with | for CJK tokens), French translation, grammar note]
   */
  sentences: [string, string, string][];
  /**
   * Authentic reading comprehension mini-text + 2 comprehension questions
   */
  reading: {
    title: string;
    passage: string;
    passageFr: string;
    q1: string;
    a1: string;
    d1: [string, string, string];
    q2: string;
    a2: string;
    d2: [string, string, string];
  };
  /**
   * 4 lexical pairs: [targetWord, frenchTranslation]
   */
  vocab: [string, string][];
  /**
   * 2 fill-in-the-blank challenges: [sentenceWith____, missingWord, [d1, d2, d3], frenchMeaning, explanation]
   */
  blanks: [string, string, [string, string, string], string, string][];
}

export const UNIT_THEMES: UnitThemeMeta[] = [
  // SECTION 1: DÉBUTANT (A1) — Units 1..6
  {
    unitNum: 1,
    title: 'Premiers Pas & Salutations',
    description: 'Saluez avec naturel, présentez-vous et maîtrisez les formules de politesse essentielles.',
    badge: '👋',
    category: 'debutant',
    categoryLabel: 'Section 1 : Débutant (A1)',
    difficultyLevel: 'Niv. 0 - 1',
    sectionNumber: 1,
    color: 'emerald',
    requiredXp: 0,
  },
  {
    unitNum: 2,
    title: 'Au Café & Premières Commandes',
    description: 'Commandez un café, une pâtisserie, demandez l\'addition et échangez au comptoir.',
    badge: '☕',
    category: 'debutant',
    categoryLabel: 'Section 1 : Débutant (A1)',
    difficultyLevel: 'Niv. 1',
    sectionNumber: 1,
    color: 'emerald',
    requiredXp: 40,
  },
  {
    unitNum: 3,
    title: 'Transports, Ville & Orientation',
    description: 'Prenez le métro, trouvez votre quai, demandez votre chemin et suivez un itinéraire.',
    badge: '🚇',
    category: 'debutant',
    categoryLabel: 'Section 1 : Débutant (A1)',
    difficultyLevel: 'Niv. 1 - 2',
    sectionNumber: 1,
    color: 'emerald',
    requiredXp: 90,
  },
  {
    unitNum: 4,
    title: 'Famille, Amis & Proches',
    description: 'Présentez votre famille, décrivez vos proches et parlez de votre entourage.',
    badge: '👨‍👩‍👧',
    category: 'debutant',
    categoryLabel: 'Section 1 : Débutant (A1)',
    difficultyLevel: 'Niv. 2',
    sectionNumber: 1,
    color: 'emerald',
    requiredXp: 150,
  },
  {
    unitNum: 5,
    title: 'Jours, Saisons & Météo',
    description: 'Parlez du temps qu\'il fait, des jours de la semaine et de vos moments favoris.',
    badge: '☀️',
    category: 'debutant',
    categoryLabel: 'Section 1 : Débutant (A1)',
    difficultyLevel: 'Niv. 2 - 3',
    sectionNumber: 1,
    color: 'emerald',
    requiredXp: 220,
  },
  {
    unitNum: 6,
    title: 'Maison, Objets & Pièces',
    description: 'Décrivez votre logement, situez les objets du quotidien et invitez un ami chez vous.',
    badge: '🏠',
    category: 'debutant',
    categoryLabel: 'Section 1 : Débutant (A1)',
    difficultyLevel: 'Niv. 3 - 4',
    sectionNumber: 1,
    color: 'emerald',
    requiredXp: 300,
  },

  // SECTION 2: ÉLÉMENTAIRE (A2) — Units 7..12
  {
    unitNum: 7,
    title: 'Nombres, Prix & Marché',
    description: 'Comptez, demandez le prix d\'un article, négociez poliment et payez vos achats.',
    badge: '🏷️',
    category: 'elementaire',
    categoryLabel: 'Section 2 : Élémentaire (A2)',
    difficultyLevel: 'Niv. 5 - 6',
    sectionNumber: 2,
    color: 'sky',
    requiredXp: 400,
  },
  {
    unitNum: 8,
    title: 'Hôtel, Bagages & Aéroport',
    description: 'Enregistrez votre réservation, passez l\'embarquement et gérez les imprévus de voyage.',
    badge: '✈️',
    category: 'elementaire',
    categoryLabel: 'Section 2 : Élémentaire (A2)',
    difficultyLevel: 'Niv. 6 - 7',
    sectionNumber: 2,
    color: 'sky',
    requiredXp: 520,
  },
  {
    unitNum: 9,
    title: 'Routine Quotidienne & Horaires',
    description: 'Racontez votre journée type, dites l\'heure avec précision et organisez vos rendez-vous.',
    badge: '⏰',
    category: 'elementaire',
    categoryLabel: 'Section 2 : Élémentaire (A2)',
    difficultyLevel: 'Niv. 8',
    sectionNumber: 2,
    color: 'sky',
    requiredXp: 650,
  },
  {
    unitNum: 10,
    title: 'Shopping, Mode & Couleurs',
    description: 'Essayez des vêtements, demandez la bonne taille et comparez les matières.',
    badge: '🛍️',
    category: 'elementaire',
    categoryLabel: 'Section 2 : Élémentaire (A2)',
    difficultyLevel: 'Niv. 9 - 10',
    sectionNumber: 2,
    color: 'sky',
    requiredXp: 800,
  },
  {
    unitNum: 11,
    title: 'Cuisine, Marché Frais & Recettes',
    description: 'Parlez d\'ingrédients frais, de saveurs locales et expliquez une recette simple.',
    badge: '🍲',
    category: 'elementaire',
    categoryLabel: 'Section 2 : Élémentaire (A2)',
    difficultyLevel: 'Niv. 11 - 12',
    sectionNumber: 2,
    color: 'sky',
    requiredXp: 960,
  },
  {
    unitNum: 12,
    title: 'Invitation, Fêtes & Week-end',
    description: 'Invitez des amis, acceptez ou déclinez poliment et planifiez une sortie culturelle.',
    badge: '🎉',
    category: 'elementaire',
    categoryLabel: 'Section 2 : Élémentaire (A2)',
    difficultyLevel: 'Niv. 13 - 14',
    sectionNumber: 2,
    color: 'sky',
    requiredXp: 1150,
  },

  // SECTION 3: INTERMÉDIAIRE (B1) — Units 13..18
  {
    unitNum: 13,
    title: 'Émotions, Opinions & Accords',
    description: 'Exprimez votre point de vue, nuancez votre avis et réagissez avec tact.',
    badge: '💭',
    category: 'intermediaire',
    categoryLabel: 'Section 3 : Intermédiaire (B1)',
    difficultyLevel: 'Niv. 15 - 16',
    sectionNumber: 3,
    color: 'indigo',
    requiredXp: 1360,
  },
  {
    unitNum: 14,
    title: 'Loisirs, Cinéma & Sports',
    description: 'Discutez de vos passions, recommandez un film et racontez vos activités sportives.',
    badge: '⚽',
    category: 'intermediaire',
    categoryLabel: 'Section 3 : Intermédiaire (B1)',
    difficultyLevel: 'Niv. 17',
    sectionNumber: 3,
    color: 'indigo',
    requiredXp: 1600,
  },
  {
    unitNum: 15,
    title: 'Monde du Travail & Entretiens',
    description: 'Présentez votre parcours, menez une réunion et rédigez des messages professionnels.',
    badge: '💼',
    category: 'intermediaire',
    categoryLabel: 'Section 3 : Intermédiaire (B1)',
    difficultyLevel: 'Niv. 18 - 19',
    sectionNumber: 3,
    color: 'indigo',
    requiredXp: 1860,
  },
  {
    unitNum: 16,
    title: 'Santé, Médecin & Pharmacie',
    description: 'Décrivez vos symptômes avec précision, comprenez une ordonnance et prenez soin de vous.',
    badge: '🏥',
    category: 'intermediaire',
    categoryLabel: 'Section 3 : Intermédiaire (B1)',
    difficultyLevel: 'Niv. 20 - 21',
    sectionNumber: 3,
    color: 'indigo',
    requiredXp: 2150,
  },
  {
    unitNum: 17,
    title: 'Banque, Poste & Démarches',
    description: 'Ouvrez un compte, envoyez un colis et gérez vos démarches administratives courantes.',
    badge: '🏦',
    category: 'intermediaire',
    categoryLabel: 'Section 3 : Intermédiaire (B1)',
    difficultyLevel: 'Niv. 22',
    sectionNumber: 3,
    color: 'indigo',
    requiredXp: 2460,
  },
  {
    unitNum: 18,
    title: 'Souvenirs, Voyages & Récits au Passé',
    description: 'Racontez un voyage mémorable, comparez hier et aujourd\'hui et partagez vos anecdotes.',
    badge: '🧳',
    category: 'intermediaire',
    categoryLabel: 'Section 3 : Intermédiaire (B1)',
    difficultyLevel: 'Niv. 23 - 24',
    sectionNumber: 3,
    color: 'indigo',
    requiredXp: 2800,
  },

  // SECTION 4: AVANCÉ (B2) — Units 19..24
  {
    unitNum: 19,
    title: 'Arts, Musées & Patrimoine',
    description: 'Analysez une exposition, décrivez une œuvre et échangez sur l\'architecture.',
    badge: '🎨',
    category: 'avance',
    categoryLabel: 'Section 4 : Avancé (B2)',
    difficultyLevel: 'Niv. 25 - 26',
    sectionNumber: 4,
    color: 'amber',
    requiredXp: 3200,
  },
  {
    unitNum: 20,
    title: 'Numérique, Médias & Innovation',
    description: 'Débattez de technologie, d\'information en ligne et des transformations numériques.',
    badge: '📱',
    category: 'avance',
    categoryLabel: 'Section 4 : Avancé (B2)',
    difficultyLevel: 'Niv. 27 - 28',
    sectionNumber: 4,
    color: 'amber',
    requiredXp: 3650,
  },
  {
    unitNum: 21,
    title: 'Histoire, Légendes & Civilisations',
    description: 'Explorez les grands récits historiques et maîtrisez la chronologie complexe du passé.',
    badge: '📜',
    category: 'avance',
    categoryLabel: 'Section 4 : Avancé (B2)',
    difficultyLevel: 'Niv. 29 - 30',
    sectionNumber: 4,
    color: 'amber',
    requiredXp: 4150,
  },
  {
    unitNum: 22,
    title: 'Écologie, Climat & Biodiversité',
    description: 'Discutez de transition énergétique, d\'écosystèmes et de solutions durables.',
    badge: '🌿',
    category: 'avance',
    categoryLabel: 'Section 4 : Avancé (B2)',
    difficultyLevel: 'Niv. 31 - 32',
    sectionNumber: 4,
    color: 'amber',
    requiredXp: 4700,
  },
  {
    unitNum: 23,
    title: 'Économie, Entreprenariat & Projets',
    description: 'Présentez un modèle économique, analysez un marché et convainquez des partenaires.',
    badge: '📈',
    category: 'avance',
    categoryLabel: 'Section 4 : Avancé (B2)',
    difficultyLevel: 'Niv. 33',
    sectionNumber: 4,
    color: 'amber',
    requiredXp: 5300,
  },
  {
    unitNum: 24,
    title: 'Hypothèses, Regrets & Souhaits',
    description: 'Formulez des scénarios conditionnels, exprimez des regrets et imaginez l\'avenir.',
    badge: '🔮',
    category: 'avance',
    categoryLabel: 'Section 4 : Avancé (B2)',
    difficultyLevel: 'Niv. 34',
    sectionNumber: 4,
    color: 'amber',
    requiredXp: 5950,
  },

  // SECTION 5: EXPERT (C1) — Units 25..30
  {
    unitNum: 25,
    title: 'Expressions Idiomatiques & Argot',
    description: 'Comprenez les locutions imagées du quotidien et parlez avec la saveur des natifs.',
    badge: '🎭',
    category: 'expert',
    categoryLabel: 'Section 5 : Expert (C1)',
    difficultyLevel: 'Niv. 35 - 36',
    sectionNumber: 5,
    color: 'rose',
    requiredXp: 6700,
  },
  {
    unitNum: 26,
    title: 'Diplomatie, Médiation & Rhétorique',
    description: 'Argumentez avec élégance, désamorcez un désaccord et trouvez un compromis.',
    badge: '⚖️',
    category: 'expert',
    categoryLabel: 'Section 5 : Expert (C1)',
    difficultyLevel: 'Niv. 37 - 38',
    sectionNumber: 5,
    color: 'rose',
    requiredXp: 7500,
  },
  {
    unitNum: 27,
    title: 'Littérature, Romans & Critique',
    description: 'Lisez des extraits littéraires, décryptez le style d\'un auteur et enrichissez votre prose.',
    badge: '🖋️',
    category: 'expert',
    categoryLabel: 'Section 5 : Expert (C1)',
    difficultyLevel: 'Niv. 39 - 40',
    sectionNumber: 5,
    color: 'rose',
    requiredXp: 8400,
  },
  {
    unitNum: 28,
    title: 'Journalisme, Enquêtes & Droit',
    description: 'Analysez des articles de fond, citez des sources et distinguez les nuances juridiques.',
    badge: '📰',
    category: 'expert',
    categoryLabel: 'Section 5 : Expert (C1)',
    difficultyLevel: 'Niv. 41 - 42',
    sectionNumber: 5,
    color: 'rose',
    requiredXp: 9400,
  },
  {
    unitNum: 29,
    title: 'Sciences, Espace & Découvertes',
    description: 'Expliquez des phénomènes scientifiques, l\'astronomie et la recherche contemporaine.',
    badge: '🔭',
    category: 'expert',
    categoryLabel: 'Section 5 : Expert (C1)',
    difficultyLevel: 'Niv. 43',
    sectionNumber: 5,
    color: 'rose',
    requiredXp: 10500,
  },
  {
    unitNum: 30,
    title: 'Registres, Ironie & Subtilités',
    description: 'Passez du registre familier au registre soutenu et percevez le second degré.',
    badge: '🎯',
    category: 'expert',
    categoryLabel: 'Section 5 : Expert (C1)',
    difficultyLevel: 'Niv. 44',
    sectionNumber: 5,
    color: 'rose',
    requiredXp: 11700,
  },

  // SECTION 6: MAÎTRE (C2) — Units 31..36
  {
    unitNum: 31,
    title: 'Philosophie, Éthique & Pensée',
    description: 'Debattez d\'idées abstraites, de valeurs humaines et de philosophie contemporaine.',
    badge: '🏛️',
    category: 'maitre',
    categoryLabel: 'Section 6 : Maître (C2)',
    difficultyLevel: 'Niv. 45 - 49',
    sectionNumber: 6,
    color: 'amber',
    requiredXp: 13000,
  },
  {
    unitNum: 32,
    title: 'Poésie, Théâtre & Éloquence',
    description: 'Goûtez la musicalité des vers, les métaphores nobles et l\'art oratoire sur scène.',
    badge: '🎭',
    category: 'maitre',
    categoryLabel: 'Section 6 : Maître (C2)',
    difficultyLevel: 'Niv. 50 - 54',
    sectionNumber: 6,
    color: 'amber',
    requiredXp: 14500,
  },
  {
    unitNum: 33,
    title: 'Proverbes Ancestraux & Sagesse',
    description: 'Maîtrisez les adages populaires, maximes séculaires et le patrimoine culturel.',
    badge: '🦉',
    category: 'maitre',
    categoryLabel: 'Section 6 : Maître (C2)',
    difficultyLevel: 'Niv. 55 - 59',
    sectionNumber: 6,
    color: 'amber',
    requiredXp: 16200,
  },
  {
    unitNum: 34,
    title: 'Humour, Jeux de Mots & Esprit',
    description: 'Comprenez les calembours, la satire fine et répondez avec vivacité d\'esprit.',
    badge: '✨',
    category: 'maitre',
    categoryLabel: 'Section 6 : Maître (C2)',
    difficultyLevel: 'Niv. 60 - 64',
    sectionNumber: 6,
    color: 'amber',
    requiredXp: 18000,
  },
  {
    unitNum: 35,
    title: 'Conférences & Haute Négociation',
    description: 'Prenez la parole en public sans notes et improvisez face aux questions complexes.',
    badge: '🎙️',
    category: 'maitre',
    categoryLabel: 'Section 6 : Maître (C2)',
    difficultyLevel: 'Niv. 65 - 69',
    sectionNumber: 6,
    color: 'amber',
    requiredXp: 20000,
  },
  {
    unitNum: 36,
    title: 'Maîtrise Bilingue Universelle',
    description: 'L\'accomplissement ultime : synthèse littéraire, orale et culturelle sans frontières.',
    badge: '👑',
    category: 'maitre',
    categoryLabel: 'Section 6 : Maître (C2)',
    difficultyLevel: 'Niv. 70 - 75',
    sectionNumber: 6,
    color: 'amber',
    requiredXp: 22200,
  },
];

function cleanSentence(raw: string): string {
  return raw.replace(/\|/g, '');
}

function tokenizeSentence(raw: string): string[] {
  if (raw.includes('|')) {
    return raw.split('|').map((s) => s.trim()).filter(Boolean);
  }
  const bySpace = raw.split(/\s+/).filter(Boolean);
  if (bySpace.length >= 2) return bySpace;

  // Fallback smart chunking for unspaced scripts (ja/zh) if no pipe provided
  const clean = raw.replace(/[。、？！]/g, '');
  if (clean.length <= 2) return [raw];
  const chunks: string[] = [];
  for (let i = 0; i < clean.length; i += 2) {
    chunks.push(clean.slice(i, i + 2));
  }
  return chunks;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function stripPunct(text: string): string {
  return text
    .toLowerCase()
    .replace(/[¿?¡!.,;:«»"'’。、？！「」؟،]/g, '')
    .trim();
}

function makePackExercises(
  langId: SupportedLanguageId,
  unitId: string,
  pack: ThemePack,
  allPacks: ThemePack[]
): {
  l1Extra: Exercise[];
  l2Exercises: Exercise[];
  l3Exercises: Exercise[];
  l4Exercises: Exercise[];
  l5Exercises: Exercise[];
} {
  const s0 = cleanSentence(pack.sentences[0][0]);
  const s0Fr = pack.sentences[0][1];
  const s0Note = pack.sentences[0][2];

  const s1 = cleanSentence(pack.sentences[1][0]);
  const s1Fr = pack.sentences[1][1];
  const s1Note = pack.sentences[1][2];

  const s2 = cleanSentence(pack.sentences[2][0]);
  const s2Fr = pack.sentences[2][1];
  const s2Note = pack.sentences[2][2];

  const prevPack = allPacks[(pack.unitNum - 2 + allPacks.length) % allPacks.length] || pack;
  const nextPack = allPacks[pack.unitNum % allPacks.length] || pack;

  const s0Tokens = tokenizeSentence(pack.sentences[0][0]);
  const s1Tokens = tokenizeSentence(pack.sentences[1][0]);
  const s2Tokens = tokenizeSentence(pack.sentences[2][0]);

  const distractorWords = [pack.vocab[0]?.[0], pack.vocab[1]?.[0]].filter(Boolean);

  const b0 = pack.blanks[0];
  const b1 = pack.blanks[1];

  const readingQ1Options = seededShuffle(
    [pack.reading.a1, ...pack.reading.d1],
    `${unitId}-rq1`
  );
  const readingQ2Options = seededShuffle(
    [pack.reading.a2, ...pack.reading.d2],
    `${unitId}-rq2`
  );

  const isBeginnerUnit = pack.unitNum <= 6;
  const isNonLatinScript = ['ja', 'zh', 'ar', 'ru', 'ko'].includes(langId);
  const easyWord0 = pack.vocab[0]?.[0] || s0;
  const easyWord0Fr = pack.vocab[0]?.[1] || s0Fr;
  const easyWord1 = pack.vocab[1]?.[0] || s1;
  const easyWord1Fr = pack.vocab[1]?.[1] || s1Fr;

  // Lesson 1: Lecture & Vocabulaire (6 exercises)
  const l1Extra: Exercise[] = isBeginnerUnit
    ? [
        {
          id: `${unitId}-x-mp1`,
          type: 'match_pairs',
          question: 'Associez chaque mot facile à sa traduction :',
          pairs: pack.vocab.map(([left, right]) => ({ left, right })),
          correctAnswer: pack.vocab.map(([left]) => left).join(' / '),
          explanation: 'Mémorisez d’abord ces mots simples du quotidien.',
        },
        {
          id: `${unitId}-x-mc-v`,
          type: 'multiple_choice',
          question: `Que veut dire « ${pack.vocab[2]?.[0] || easyWord0} » ?`,
          translation: pack.vocab[2]?.[1] || easyWord0Fr,
          options: seededShuffle(
            [
              pack.vocab[2]?.[1] || easyWord0Fr,
              pack.vocab[0]?.[1] || s0Fr,
              pack.vocab[1]?.[1] || s1Fr,
              pack.vocab[3]?.[1] || s2Fr,
            ],
            `${unitId}-mcv`
          ),
          correctAnswer: pack.vocab[2]?.[1] || easyWord0Fr,
          promptAudioText: pack.vocab[2]?.[0] || easyWord0,
        },
        {
          id: `${unitId}-x-lp1`,
          type: 'listen_pick',
          question: 'Écoutez la phrase simple et choisissez son sens :',
          options: seededShuffle(
            [
              s0Fr,
              s1Fr,
              cleanSentence(prevPack.sentences[0][1]),
              cleanSentence(nextPack.sentences[1][1]),
            ],
            `${unitId}-lp1`
          ),
          correctAnswer: s0Fr,
          promptAudioText: s0,
          translation: s0Fr,
          linguisticNote: s0Note,
        },
        {
          id: `${unitId}-x-r1`,
          type: 'multiple_choice',
          readingTitle: pack.reading.title,
          readingPassage: pack.reading.passage,
          question: pack.reading.q1,
          translation: pack.reading.passageFr,
          options: readingQ1Options,
          correctAnswer: pack.reading.a1,
          promptAudioText: pack.reading.passage,
          explanation: `Lecture simple « ${pack.reading.title} ».`,
        },
        {
          id: `${unitId}-x-r2`,
          type: 'multiple_choice',
          readingTitle: pack.reading.title,
          readingPassage: pack.reading.passage,
          question: pack.reading.q2,
          translation: pack.reading.passageFr,
          options: readingQ2Options,
          correctAnswer: pack.reading.a2,
          promptAudioText: pack.reading.passage,
          explanation: `Compréhension de mots simples.`,
        },
        {
          id: `${unitId}-x-voc1`,
          type: 'dictation_vocal',
          question: 'Répétez cette phrase simple à voix haute :',
          translation: s0Fr,
          promptAudioText: s0,
          correctAnswer: s0,
          acceptableVariations: [stripPunct(s0)],
          linguisticNote: s0Note,
        },
      ]
    : [
        {
          id: `${unitId}-x-r1`,
          type: 'multiple_choice',
          readingTitle: pack.reading.title,
          readingPassage: pack.reading.passage,
          question: pack.reading.q1,
          translation: pack.reading.passageFr,
          options: readingQ1Options,
          correctAnswer: pack.reading.a1,
          promptAudioText: pack.reading.passage,
          explanation: `Compréhension du texte « ${pack.reading.title} ».`,
        },
        {
          id: `${unitId}-x-r2`,
          type: 'multiple_choice',
          readingTitle: pack.reading.title,
          readingPassage: pack.reading.passage,
          question: pack.reading.q2,
          translation: pack.reading.passageFr,
          options: readingQ2Options,
          correctAnswer: pack.reading.a2,
          promptAudioText: pack.reading.passage,
          explanation: `Détail clé issu de la lecture.`,
        },
        {
          id: `${unitId}-x-mp1`,
          type: 'match_pairs',
          question: 'Associez chaque mot ou expression à sa traduction française :',
          pairs: pack.vocab.map(([left, right]) => ({ left, right })),
          correctAnswer: pack.vocab.map(([left]) => left).join(' / '),
          explanation: 'Consolidation directe du vocabulaire clé de l’unité.',
        },
        {
          id: `${unitId}-x-lp1`,
          type: 'listen_pick',
          question: 'Écoutez la phrase et sélectionnez son sens exact :',
          options: seededShuffle(
            [
              s0Fr,
              s1Fr,
              cleanSentence(prevPack.sentences[0][1]),
              cleanSentence(nextPack.sentences[1][1]),
            ],
            `${unitId}-lp1`
          ),
          correctAnswer: s0Fr,
          promptAudioText: s0,
          translation: s0Fr,
          linguisticNote: s0Note,
        },
        {
          id: `${unitId}-x-mc-v`,
          type: 'multiple_choice',
          question: `Que signifie « ${pack.vocab[2][0]} » ?`,
          translation: pack.vocab[2][1],
          options: seededShuffle(
            [
              pack.vocab[2][1],
              pack.vocab[0][1],
              pack.vocab[1][1],
              pack.vocab[3][1],
            ],
            `${unitId}-mcv`
          ),
          correctAnswer: pack.vocab[2][1],
          promptAudioText: pack.vocab[2][0],
        },
        {
          id: `${unitId}-x-voc1`,
          type: 'dictation_vocal',
          question: 'Test vocal : écoutez puis prononcez cette phrase à voix haute',
          translation: s0Fr,
          promptAudioText: s0,
          correctAnswer: s0,
          acceptableVariations: [stripPunct(s0)],
          linguisticNote: s0Note,
        },
      ];

  // Lesson 2: Atelier Dictée & Écoute (6 exercises)
  const l2Exercises: Exercise[] = isBeginnerUnit
    ? [
        {
          id: `${unitId}-l2-lp`,
          type: 'listen_pick',
          question: 'Écoutez et choisissez la phrase simple entendue :',
          options: seededShuffle(
            [
              s1,
              s0,
              s2,
              cleanSentence(prevPack.sentences[1][0]),
            ],
            `${unitId}-l2lp`
          ),
          correctAnswer: s1,
          promptAudioText: s1,
          translation: s1Fr,
          linguisticNote: s1Note,
        },
        {
          id: `${unitId}-l2-dw1`,
          type: 'dictation_words',
          question: 'Placez les mots dans l’ordre entendu :',
          translation: s0Fr,
          options: seededShuffle([...s0Tokens, distractorWords[0]].filter(Boolean), `${unitId}-dw1`),
          correctAnswer: s0Tokens,
          promptAudioText: s0,
          acceptableVariations: [s0, s0Tokens.join(' '), stripPunct(s0)],
          linguisticNote: s0Note,
        },
        isNonLatinScript
          ? {
              id: `${unitId}-l2-dt1`,
              type: 'multiple_choice',
              question: `Quel mot signifie « ${easyWord1Fr} » ?`,
              translation: easyWord1Fr,
              options: seededShuffle(
                pack.vocab.map(([w]) => w),
                `${unitId}-dt1-mc`
              ),
              correctAnswer: easyWord1,
              promptAudioText: easyWord1,
            }
          : {
              id: `${unitId}-l2-dt1`,
              type: 'dictation_typed',
              question: 'Écrivez ce mot facile entendu :',
              translation: easyWord0Fr,
              promptAudioText: easyWord0,
              correctAnswer: easyWord0,
              acceptableVariations: [stripPunct(easyWord0)],
              contextHint: `Mot simple : « ${easyWord0Fr} »`,
            },
        {
          id: `${unitId}-l2-dw2`,
          type: 'dictation_words',
          question: 'Assemblez cette phrase simple entendue :',
          translation: s2Fr,
          options: seededShuffle([...s2Tokens, distractorWords[1]].filter(Boolean), `${unitId}-dw2`),
          correctAnswer: s2Tokens,
          promptAudioText: s2,
          acceptableVariations: [s2, s2Tokens.join(' '), stripPunct(s2)],
          linguisticNote: s2Note,
        },
        isNonLatinScript
          ? {
              id: `${unitId}-l2-dt2`,
              type: 'multiple_choice',
              question: `Que veut dire « ${easyWord0} » ?`,
              translation: easyWord0Fr,
              options: seededShuffle(
                pack.vocab.map(([, fr]) => fr),
                `${unitId}-dt2-mc`
              ),
              correctAnswer: easyWord0Fr,
              promptAudioText: easyWord0,
            }
          : {
              id: `${unitId}-l2-dt2`,
              type: 'dictation_typed',
              question: 'Écrivez cette phrase très simple :',
              translation: s0Fr,
              promptAudioText: s0,
              correctAnswer: s0,
              acceptableVariations: [stripPunct(s0)],
              contextHint: `Sens : « ${s0Fr} »`,
            },
        {
          id: `${unitId}-l2-voc`,
          type: 'dictation_vocal',
          question: 'Répétez cette phrase simple à voix haute :',
          translation: s1Fr,
          promptAudioText: s1,
          correctAnswer: s1,
          acceptableVariations: [stripPunct(s1)],
          linguisticNote: s1Note,
        },
      ]
    : [
        {
          id: `${unitId}-l2-lp`,
          type: 'listen_pick',
          question: 'Écoutez attentivement et identifiez la phrase entendue :',
          options: seededShuffle(
            [
              s1,
              s0,
              s2,
              cleanSentence(prevPack.sentences[1][0]),
            ],
            `${unitId}-l2lp`
          ),
          correctAnswer: s1,
          promptAudioText: s1,
          translation: s1Fr,
          linguisticNote: s1Note,
        },
        {
          id: `${unitId}-l2-dw1`,
          type: 'dictation_words',
          question: 'Dictée par mots : reconstituez exactement la phrase entendue',
          translation: s0Fr,
          options: seededShuffle([...s0Tokens, distractorWords[0]].filter(Boolean), `${unitId}-dw1`),
          correctAnswer: s0Tokens,
          promptAudioText: s0,
          acceptableVariations: [s0, s0Tokens.join(' '), stripPunct(s0)],
          linguisticNote: s0Note,
        },
        {
          id: `${unitId}-l2-dt1`,
          type: 'dictation_typed',
          question: 'Dictée au clavier : écrivez ce que vous entendez',
          translation: s1Fr,
          promptAudioText: s1,
          correctAnswer: s1,
          acceptableVariations: [stripPunct(s1)],
          contextHint: 'Faites attention aux accents et à l’orthographe exacte.',
        },
        {
          id: `${unitId}-l2-dw2`,
          type: 'dictation_words',
          question: 'Dictée par mots : assemblez la phrase entendue',
          translation: s2Fr,
          options: seededShuffle([...s2Tokens, distractorWords[1]].filter(Boolean), `${unitId}-dw2`),
          correctAnswer: s2Tokens,
          promptAudioText: s2,
          acceptableVariations: [s2, s2Tokens.join(' '), stripPunct(s2)],
          linguisticNote: s2Note,
        },
        {
          id: `${unitId}-l2-dt2`,
          type: 'dictation_typed',
          question: 'Dictée de précision : saisissez cette expression clé',
          translation: s0Fr,
          promptAudioText: s0,
          correctAnswer: s0,
          acceptableVariations: [stripPunct(s0)],
        },
        {
          id: `${unitId}-l2-voc`,
          type: 'dictation_vocal',
          question: 'Test vocal : répétez la phrase avec le bon rythme',
          translation: s1Fr,
          promptAudioText: s1,
          correctAnswer: s1,
          acceptableVariations: [stripPunct(s1)],
          linguisticNote: s1Note,
        },
      ];

  // Lesson 3: Grammaire, Lecture & Construction (6 exercises)
  const l3Exercises: Exercise[] = [
    {
      id: `${unitId}-l3-fb1`,
      type: 'fill_blank',
      question: `Complétez la phrase : « ${b0[0]} »`,
      translation: b0[3],
      options: seededShuffle([b0[1], ...b0[2]], `${unitId}-fb1`),
      correctAnswer: b0[1],
      promptAudioText: b0[0].replace('____', b0[1]),
      explanation: b0[4],
    },
    {
      id: `${unitId}-l3-wo1`,
      type: 'word_order',
      question: `Construisez en ${langId.toUpperCase()} : « ${s1Fr} »`,
      translation: s1Fr,
      options: seededShuffle(s1Tokens, `${unitId}-wo1`),
      correctAnswer: s1Tokens,
      promptAudioText: s1,
      acceptableVariations: [s1, s1Tokens.join(' '), stripPunct(s1)],
      linguisticNote: s1Note,
    },
    {
      id: `${unitId}-l3-fb2`,
      type: 'fill_blank',
      question: `Choisissez l’élément manquant : « ${b1[0]} »`,
      translation: b1[3],
      options: seededShuffle([b1[1], ...b1[2]], `${unitId}-fb2`),
      correctAnswer: b1[1],
      promptAudioText: b1[0].replace('____', b1[1]),
      explanation: b1[4],
    },
    {
      id: `${unitId}-l3-wo2`,
      type: 'word_order',
      question: `Assemblez la phrase : « ${s2Fr} »`,
      translation: s2Fr,
      options: seededShuffle(s2Tokens, `${unitId}-wo2`),
      correctAnswer: s2Tokens,
      promptAudioText: s2,
      acceptableVariations: [s2, s2Tokens.join(' '), stripPunct(s2)],
      linguisticNote: s2Note,
    },
    {
      id: `${unitId}-l3-r3`,
      type: 'multiple_choice',
      readingTitle: pack.reading.title,
      readingPassage: pack.reading.passage,
      question: 'Quel résumé correspond le mieux à ce passage ?',
      options: seededShuffle(
        [
          pack.reading.passageFr,
          prevPack.reading.passageFr,
          nextPack.reading.passageFr,
          `${s2Fr} (hors contexte)`,
        ],
        `${unitId}-r3`
      ),
      correctAnswer: pack.reading.passageFr,
      promptAudioText: pack.reading.passage,
      explanation: 'Lecture globale : saisissez l’idée principale avant les détails.',
    },
    {
      id: `${unitId}-l3-mp2`,
      type: 'match_pairs',
      question: 'Associez ces phrases et mots clés à leur sens :',
      pairs: [
        { left: s0, right: s0Fr },
        { left: s1, right: s1Fr },
        { left: pack.vocab[3][0], right: pack.vocab[3][1] },
        { left: pack.vocab[0][0], right: pack.vocab[0][1] },
      ],
      correctAnswer: `${s0} / ${s1}`,
    },
  ];

  // Lesson 4: Défi Oral & Expression (6 exercises)
  const l4Exercises: Exercise[] = [
    {
      id: `${unitId}-l4-voc1`,
      type: 'dictation_vocal',
      question: 'Test vocal 1 : prononcez distinctement la phrase modèle',
      translation: s0Fr,
      promptAudioText: s0,
      correctAnswer: s0,
      acceptableVariations: [stripPunct(s0)],
      linguisticNote: s0Note,
    },
    {
      id: `${unitId}-l4-voc2`,
      type: 'dictation_vocal',
      question: 'Test vocal 2 : articulez cette tournure naturelle',
      translation: s2Fr,
      promptAudioText: s2,
      correctAnswer: s2,
      acceptableVariations: [stripPunct(s2)],
      linguisticNote: s2Note,
    },
    {
      id: `${unitId}-l4-lp`,
      type: 'listen_pick',
      question: 'Écoutez la lecture audio du texte et choisissez le sujet principal :',
      options: seededShuffle(
        [
          pack.reading.title,
          prevPack.reading.title,
          nextPack.reading.title,
          'Bulletin météorologique maritime',
        ],
        `${unitId}-l4lp`
      ),
      correctAnswer: pack.reading.title,
      promptAudioText: pack.reading.passage,
      translation: pack.reading.passageFr,
    },
    isBeginnerUnit && isNonLatinScript
      ? {
          id: `${unitId}-l4-dt`,
          type: 'multiple_choice',
          question: `Quel mot signifie « ${pack.vocab[3]?.[1] || easyWord1Fr} » ?`,
          translation: pack.vocab[3]?.[1] || easyWord1Fr,
          options: seededShuffle(
            pack.vocab.map(([w]) => w),
            `${unitId}-l4dt-mc`
          ),
          correctAnswer: pack.vocab[3]?.[0] || easyWord1,
          promptAudioText: pack.vocab[3]?.[0] || easyWord1,
        }
      : isBeginnerUnit
        ? {
            id: `${unitId}-l4-dt`,
            type: 'dictation_typed',
            question: 'Écrivez ce mot facile entendu :',
            translation: easyWord1Fr,
            promptAudioText: easyWord1,
            correctAnswer: easyWord1,
            acceptableVariations: [stripPunct(easyWord1)],
            contextHint: `Mot simple : « ${easyWord1Fr} »`,
          }
        : {
            id: `${unitId}-l4-dt`,
            type: 'dictation_typed',
            question: 'Dictée avancée : écrivez la phrase complète entendue',
            translation: s2Fr,
            promptAudioText: s2,
            correctAnswer: s2,
            acceptableVariations: [stripPunct(s2)],
          },
    {
      id: `${unitId}-l4-wo`,
      type: 'word_order',
      question: `Traduisez sans aide audio préalable : « ${s0Fr} »`,
      translation: s0Fr,
      options: seededShuffle(s0Tokens, `${unitId}-l4wo`),
      correctAnswer: s0Tokens,
      promptAudioText: s0,
      acceptableVariations: [s0, s0Tokens.join(' '), stripPunct(s0)],
    },
    {
      id: `${unitId}-l4-voc3`,
      type: 'dictation_vocal',
      question: 'Test vocal 3 : validez votre intonation sur cette phrase complète',
      translation: s1Fr,
      promptAudioText: s1,
      correctAnswer: s1,
      acceptableVariations: [stripPunct(s1)],
    },
  ];

  // Lesson 5: Grand Défi Bilan de l'Unité (Chest · 7 exercises)
  const l5Exercises: Exercise[] = [
    {
      id: `${unitId}-l5-r`,
      type: 'multiple_choice',
      readingTitle: pack.reading.title,
      readingPassage: pack.reading.passage,
      question: pack.reading.q1,
      options: readingQ1Options,
      correctAnswer: pack.reading.a1,
      promptAudioText: pack.reading.passage,
      translation: pack.reading.passageFr,
    },
    {
      id: `${unitId}-l5-fb`,
      type: 'fill_blank',
      question: `Défi grammaire : complétez « ${b0[0]} »`,
      translation: b0[3],
      options: seededShuffle([b0[1], ...b0[2]], `${unitId}-l5fb`),
      correctAnswer: b0[1],
      promptAudioText: b0[0].replace('____', b0[1]),
      explanation: b0[4],
    },
    {
      id: `${unitId}-l5-dw`,
      type: 'dictation_words',
      question: 'Défi dictée par mots : reconstituez la phrase entendue',
      translation: s1Fr,
      options: seededShuffle([...s1Tokens, distractorWords[0]].filter(Boolean), `${unitId}-l5dw`),
      correctAnswer: s1Tokens,
      promptAudioText: s1,
      acceptableVariations: [s1, s1Tokens.join(' '), stripPunct(s1)],
    },
    isBeginnerUnit && isNonLatinScript
      ? {
          id: `${unitId}-l5-dt`,
          type: 'listen_pick',
          question: 'Écoutez et choisissez la phrase simple entendue :',
          options: seededShuffle(
            [s2, s0, s1, cleanSentence(prevPack.sentences[0][0])],
            `${unitId}-l5dt-lp`
          ),
          correctAnswer: s2,
          promptAudioText: s2,
          translation: s2Fr,
        }
      : isBeginnerUnit
        ? {
            id: `${unitId}-l5-dt`,
            type: 'dictation_typed',
            question: 'Écrivez cette phrase très simple entendue :',
            translation: s1Fr,
            promptAudioText: s1,
            correctAnswer: s1,
            acceptableVariations: [stripPunct(s1)],
            contextHint: `Sens : « ${s1Fr} »`,
          }
        : {
            id: `${unitId}-l5-dt`,
            type: 'dictation_typed',
            question: 'Défi dictée au clavier : transcrivez fidèlement le modèle',
            translation: s2Fr,
            promptAudioText: s2,
            correctAnswer: s2,
            acceptableVariations: [stripPunct(s2)],
          },
    {
      id: `${unitId}-l5-mp`,
      type: 'match_pairs',
      question: 'Défi paires : reliez chaque mot clé à son équivalent français',
      pairs: pack.vocab.map(([left, right]) => ({ left, right })),
      correctAnswer: pack.vocab.map(([left]) => left).join(' / '),
    },
    {
      id: `${unitId}-l5-wo`,
      type: 'word_order',
      question: `Défi syntaxe : formulez « ${s0Fr} »`,
      translation: s0Fr,
      options: seededShuffle(s0Tokens, `${unitId}-l5wo`),
      correctAnswer: s0Tokens,
      promptAudioText: s0,
      acceptableVariations: [s0, s0Tokens.join(' '), stripPunct(s0)],
    },
    {
      id: `${unitId}-l5-voc`,
      type: 'dictation_vocal',
      question: 'Défi vocal final : prononcez la phrase bilan à haute voix',
      translation: s2Fr,
      promptAudioText: s2,
      correctAnswer: s2,
      acceptableVariations: [stripPunct(s2)],
      linguisticNote: s2Note,
    },
  ];

  return { l1Extra, l2Exercises, l3Exercises, l4Exercises, l5Exercises };
}

export function buildExpandedUnitsForLanguage(
  langId: SupportedLanguageId,
  existingRawUnits: Unit[],
  packs: ThemePack[]
): Unit[] {
  const packMap = new Map<number, ThemePack>();
  packs.forEach((p) => packMap.set(p.unitNum, p));

  return UNIT_THEMES.map((meta, idx) => {
    const existing = existingRawUnits[idx];
    const pack = packMap.get(meta.unitNum) || packs[idx % packs.length];
    const unitId = existing?.id || `${langId}-u${meta.unitNum}`;

    const { l1Extra, l2Exercises, l3Exercises, l4Exercises, l5Exercises } = makePackExercises(
      langId,
      unitId,
      pack,
      packs
    );

    const existingLessons: Lesson[] = existing?.lessons || [];
    const firstExistingLesson = existingLessons[0];
    const secondExistingLesson = existingLessons[1];

    // Lesson 1 keeps original ID (e.g. es-l1, en-l1, fr-l1) if it existed, enriched with reading + pairs + vocal!
    const lesson1: Lesson = firstExistingLesson
      ? {
          ...firstExistingLesson,
          unitId,
          title: firstExistingLesson.title.includes('Lecture')
            ? firstExistingLesson.title
            : `${firstExistingLesson.title} & Lecture`,
          xpReward: 14,
          gemReward: firstExistingLesson.gemReward || 10,
          exercises: [
            ...firstExistingLesson.exercises,
            ...l1Extra.slice(0, Math.max(4, 7 - firstExistingLesson.exercises.length)),
          ],
        }
      : {
          id: `${unitId}-l1`,
          unitId,
          title: 'Lecture & Vocabulaire',
          description: `Texte « ${pack.reading.title} », lexique et compréhension.`,
          icon: 'BookOpen',
          xpReward: 14,
          gemReward: 10,
          exercises: l1Extra,
        };

    // Lesson 2 keeps secondExistingLesson ID if one existed (e.g. es-l2 on es-u1)
    const lesson2: Lesson = secondExistingLesson
      ? {
          ...secondExistingLesson,
          unitId,
          title: `${secondExistingLesson.title} & Dictée`,
          xpReward: 16,
          gemReward: secondExistingLesson.gemReward || 12,
          exercises: [...secondExistingLesson.exercises, ...l2Exercises.slice(0, 4)],
        }
      : {
          id: `${unitId}-l2`,
          unitId,
          title: 'Atelier Dictée & Écoute',
          description: 'Écoute active, dictée par mots et dictée au clavier.',
          icon: 'Headphones',
          xpReward: 16,
          gemReward: 12,
          exercises: l2Exercises,
        };

    const lesson3: Lesson = {
      id: `${unitId}-l3`,
      unitId,
      title: 'Grammaire & Construction',
      description: 'Textes à trous, syntaxe guidée et analyse de lecture.',
      icon: 'Layers',
      xpReward: 16,
      gemReward: 12,
      exercises: l3Exercises,
    };

    const lesson4: Lesson = {
      id: `${unitId}-l4`,
      unitId,
      title: 'Défi Oral & Test Vocal',
      description: 'Prononciation guidée, compréhension audio et restitution.',
      icon: 'Mic',
      xpReward: 18,
      gemReward: 14,
      exercises: l4Exercises,
    };

    const lesson5: Lesson = {
      id: `${unitId}-l5`,
      unitId,
      title: 'Grand Défi de l’Unité',
      description: 'Synthèse complète : lecture, dictée, paires, grammaire et oral.',
      icon: 'Sparkles',
      xpReward: 22,
      gemReward: 18,
      isChest: true,
      exercises: l5Exercises,
    };

    const unitTitle = existing?.title || pack.titleOverride || meta.title;
    const generatedGuidebook = {
      title: `Mémo Unité ${meta.unitNum} : ${unitTitle}`,
      summary: `${pack.reading.title} — ${pack.reading.passageFr}`,
      keyPhrases: pack.sentences.map(([phrase, translation]) => {
        const clean = cleanSentence(phrase);
        return { phrase: clean, translation, audioText: clean };
      }),
      grammarNotes: [
        pack.sentences[0][2],
        pack.sentences[1][2],
        pack.blanks[0][4],
      ].filter(Boolean),
    };

    return {
      id: unitId,
      unitNumber: meta.unitNum,
      title: unitTitle,
      description: pack.descOverride || existing?.description || meta.description,
      badge: existing?.badge || pack.badgeOverride || meta.badge,
      color: meta.color,
      category: meta.category,
      categoryLabel: meta.categoryLabel,
      difficultyLevel: meta.difficultyLevel,
      sectionNumber: meta.sectionNumber,
      requiredXp: meta.requiredXp,
      unlockCostGems: 0,
      guidebook: existing?.guidebook
        ? {
            ...existing.guidebook,
            keyPhrases:
              existing.guidebook.keyPhrases.length >= 3
                ? existing.guidebook.keyPhrases
                : generatedGuidebook.keyPhrases,
            grammarNotes:
              existing.guidebook.grammarNotes.length >= 2
                ? existing.guidebook.grammarNotes
                : generatedGuidebook.grammarNotes,
          }
        : generatedGuidebook,
      lessons: [lesson1, lesson2, lesson3, lesson4, lesson5],
    };
  });
}
