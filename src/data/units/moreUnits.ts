import { Unit } from '../../types';

// French Units
export const FR_UNITS: Unit[] = [
  {
    id: 'fr-u1',
    unitNumber: 1,
    title: 'Les Fondations & Salutations',
    description: 'Les expressions clés du français moderne et les formules de politesse.',
    badge: '🥐',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : Salutations",
      summary: 'Les bases de la politesse à la française.',
      keyPhrases: [
        { phrase: 'Bonjour, enchanté de faire votre connaissance.', translation: 'Bonjour, ravi de vous rencontrer.', audioText: 'Bonjour, enchanté de faire votre connaissance.' },
        { phrase: 'S\'il vous plaît et merci beaucoup.', translation: 'Formules de politesse incontournables.', audioText: 'S\'il vous plaît et merci beaucoup.' },
      ],
      grammarNotes: ['Différence entre le tutoiement ("tu") et le vouvoiement de respect ("vous").'],
    },
    lessons: [
      {
        id: 'fr-l1',
        unitId: 'fr-u1',
        title: 'Bonjour & Premiers mots',
        description: 'Saluer avec élégance.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'fr-e1',
            type: 'multiple_choice',
            question: 'Quelle formule utilise-t-on pour saluer poliment le matin ?',
            translation: 'Bonjour',
            options: ['Bonjour', 'Bonne nuit', 'À plus tard', 'Adieu'],
            correctAnswer: 'Bonjour',
            promptAudioText: 'Bonjour',
          },
          {
            id: 'fr-e2',
            type: 'dictation_typed',
            question: 'Tapez la phrase entendue :',
            translation: 'Enchanté de vous rencontrer',
            correctAnswer: 'Enchanté de vous rencontrer',
            promptAudioText: 'Enchanté de vous rencontrer',
            acceptableVariations: ['enchante de vous rencontrer', 'enchanté de vous rencontrer'],
          },
        ],
      },
    ],
  },
  {
    id: 'fr-u2',
    unitNumber: 2,
    title: 'Boulangerie & Café Parisien',
    description: 'Commandez votre baguette, viennoiseries et café au comptoir.',
    badge: '🥖',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : À la boulangerie",
      summary: 'Les classiques de la gastronomie quotidienne en France.',
      keyPhrases: [
        { phrase: 'Une baguette tradition, s\'il vous plaît.', translation: 'Commander son pain frais.', audioText: 'Une baguette tradition, s\'il vous plaît.' },
        { phrase: 'Et avec ceci ? Ce sera tout, merci.', translation: 'Conclure la commande au comptoir.', audioText: 'Et avec ceci ? Ce sera tout, merci.' },
      ],
      grammarNotes: ['Le genre des noms : UN croissant (masculin), UNE tarte (féminin).'],
    },
    lessons: [
      {
        id: 'fr-l2',
        unitId: 'fr-u2',
        title: 'À la boulangerie',
        description: 'Commander pains et viennoiseries.',
        icon: 'Coffee',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'fr-e3',
            type: 'multiple_choice',
            question: 'Que répond-on quand le boulanger demande "Et avec ceci ?"',
            translation: 'Ce sera tout, merci',
            options: ['Ce sera tout, merci !', 'Je ne sais pas', 'Au revoir directement', 'Rien du tout jamais'],
            correctAnswer: 'Ce sera tout, merci !',
            promptAudioText: 'Ce sera tout, merci !',
          },
        ],
      },
    ],
  },
  {
    id: 'fr-u3',
    unitNumber: 3,
    title: 'Voyages & Transports en France',
    description: 'Métro parisien, gares TGV et visites des monuments.',
    badge: '🚆',
    color: 'cyan',
    requiredXp: 280,
    unlockCostGems: 60,
    guidebook: {
      title: "Guide de l'Unité 3 : Transports",
      summary: 'Prendre le métro et circuler sereinement.',
      keyPhrases: [
        { phrase: 'Où se trouve la station de métro la plus proche ?', translation: 'Demander le métro.', audioText: 'Où se trouve la station de métro la plus proche ?' },
      ],
      grammarNotes: ['L\'utilisation des articles contractés : à + le = au métro, de + le = du quai.'],
    },
    lessons: [
      {
        id: 'fr-l3',
        unitId: 'fr-u3',
        title: 'Le métro & les billets',
        description: 'Prendre la bonne ligne.',
        icon: 'Train',
        xpReward: 40,
        gemReward: 20,
        exercises: [
          {
            id: 'fr-e4',
            type: 'multiple_choice',
            question: 'Comment dit-on "Aller simple" en français ?',
            translation: 'Aller simple',
            options: ['Un aller simple', 'Un aller-retour', 'Un carnet', 'Une correspondance'],
            correctAnswer: 'Un aller simple',
            promptAudioText: 'Un aller simple',
          },
        ],
      },
    ],
  },
];

// Japanese Units
export const JA_UNITS: Unit[] = [
  {
    id: 'ja-u1',
    unitNumber: 1,
    title: 'Premiers Pas & Formules de Politesse',
    description: 'Saluer, remercier et comprendre l\'étiquette japonaise.',
    badge: '⛩️',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : 日本語の基礎",
      summary: 'Salutations indispensables et respect au quotidien au Japon.',
      keyPhrases: [
        { phrase: 'こんにちは (Konnichiwa)', translation: 'Bonjour (la journée)', audioText: 'こんにちは' },
        { phrase: 'ありがとうございます (Arigatou gozaimasu)', translation: 'Merci beaucoup (poli)', audioText: 'ありがとうございます' },
        { phrase: 'すみません (Sumimasen)', translation: 'Pardon / Excusez-moi', audioText: 'すみません' },
      ],
      grammarNotes: [
        'Le suffixe honorifique "desu" (です) marque la politesse en fin de phrase.',
        '"Sumimasen" s\'utilise pour s\'excuser, mais aussi pour appeler un serveur au restaurant.',
      ],
    },
    lessons: [
      {
        id: 'ja-l1',
        unitId: 'ja-u1',
        title: 'Saluer & Remercier',
        description: 'Les formules indispensables.',
        icon: 'Sun',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'ja-e1',
            type: 'multiple_choice',
            question: 'Comment salue-t-on poliment pendant la journée ?',
            translation: 'Bonjour (la journée)',
            options: ['こんにちは (Konnichiwa)', 'こんばんは (Konbanwa)', 'さようなら (Sayounara)', 'おやすみ (Oyasumi)'],
            correctAnswer: 'こんにちは (Konnichiwa)',
            promptAudioText: 'こんにちは',
          },
          {
            id: 'ja-e2',
            type: 'dictation_typed',
            question: 'Tapez la formule de remerciement entendue :',
            translation: 'Merci beaucoup',
            correctAnswer: 'ありがとうございます',
            promptAudioText: 'ありがとうございます',
            acceptableVariations: ['ありがとうございます', 'arigatou gozaimasu', 'arigato gozaimasu'],
          },
        ],
      },
    ],
  },
  {
    id: 'ja-u2',
    unitNumber: 2,
    title: 'Au Restaurant & Izakaya',
    description: 'Commandez des ramen, sushi et thé vert avec aisance.',
    badge: '🍜',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Commander au Japon",
      summary: 'Vocabulaire des izakayas et restaurants nippons.',
      keyPhrases: [
        { phrase: 'これをください (Kore o kudasai)', translation: 'Donnez-moi ceci s\'il vous plaît.', audioText: 'これをください' },
        { phrase: 'お会計をお願いします (Okaikei o onegaishimasu)', translation: 'L\'addition s\'il vous plaît.', audioText: 'お会計をお願いします' },
      ],
      grammarNotes: ['"Kudasai" (ください) s\'emploie pour demander poliment un objet.'],
    },
    lessons: [
      {
        id: 'ja-l2',
        unitId: 'ja-u2',
        title: 'Commander au menu',
        description: 'Pointez et demandez avec politesse.',
        icon: 'Utensils',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'ja-e3',
            type: 'multiple_choice',
            question: 'Comment dit-on "Ceci s\'il vous plaît" en montrant un plat ?',
            translation: 'Ceci s\'il vous plaît',
            options: ['これをください (Kore o kudasai)', 'いいえ (Iie)', 'どこですか (Doko desu ka)', 'はい (Hai)'],
            correctAnswer: 'これをください (Kore o kudasai)',
            promptAudioText: 'これをください',
          },
        ],
      },
    ],
  },
  {
    id: 'ja-u3',
    unitNumber: 3,
    title: 'Gares & Shinkansen',
    description: 'Prenez les transports ultra-ponctuels du Japon.',
    badge: '🚄',
    color: 'cyan',
    requiredXp: 280,
    unlockCostGems: 60,
    guidebook: {
      title: "Guide de l'Unité 3 : Transports nippons",
      summary: 'Le train à grande vitesse et le métro de Tokyo.',
      keyPhrases: [
        { phrase: '駅はどこですか (Eki wa doko desu ka)', translation: 'Où est la gare ?', audioText: '駅はどこですか' },
      ],
      grammarNotes: ['La particule interrogative "ka" (か) termine les questions sans point d\'interrogation nécessaire.'],
    },
    lessons: [
      {
        id: 'ja-l3',
        unitId: 'ja-u3',
        title: 'Trouver la gare',
        description: 'Demander son chemin.',
        icon: 'Train',
        xpReward: 40,
        gemReward: 20,
        exercises: [
          {
            id: 'ja-e4',
            type: 'multiple_choice',
            question: 'Que signifie "Eki wa doko desu ka" ?',
            translation: 'Où est la gare ?',
            options: ['Où est la gare ?', 'Quelle heure est-il ?', 'Combien ça coûte ?', 'C\'est délicieux'],
            correctAnswer: 'Où est la gare ?',
            promptAudioText: '駅はどこですか',
          },
        ],
      },
    ],
  },
];

// Italian Units
export const IT_UNITS: Unit[] = [
  {
    id: 'it-u1',
    unitNumber: 1,
    title: 'Benvenuti ! Salutations & Politesse',
    description: 'Saluez comme en Italie et maîtrisez les bases de la conversation.',
    badge: '🍕',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : Italien fondamental",
      summary: 'Les salutations et formules courantes.',
      keyPhrases: [
        { phrase: 'Buongiorno! Come stai?', translation: 'Bonjour ! Comment vas-tu ?', audioText: 'Buongiorno! Come stai?' },
        { phrase: 'Piacere di conoscerti.', translation: 'Enchanté de te rencontrer.', audioText: 'Piacere di conoscerti.' },
        { phrase: 'Grazie mille per tutto.', translation: 'Merci mille fois pour tout.', audioText: 'Grazie mille per tutto.' },
      ],
      grammarNotes: ['"Ciao" s\'utilise aussi bien pour dire bonjour qu\'au revoir entre amis.'],
    },
    lessons: [
      {
        id: 'it-l1',
        unitId: 'it-u1',
        title: 'Salutations italiennes',
        description: 'Ciao, Buongiorno & Piacere.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'it-e1',
            type: 'multiple_choice',
            question: 'Comment dit-on "Bonjour" le matin en italien ?',
            translation: 'Bonjour',
            options: ['Buongiorno', 'Buonasera', 'Buonanotte', 'Arrivederci'],
            correctAnswer: 'Buongiorno',
            promptAudioText: 'Buongiorno',
          },
          {
            id: 'it-e2',
            type: 'dictation_typed',
            question: 'Tapez la phrase entendue :',
            translation: 'Un café s\'il vous plaît',
            correctAnswer: 'Un caffè per favore',
            promptAudioText: 'Un caffè per favore',
            acceptableVariations: ['un caffe per favore', 'un caffè per favore'],
          },
        ],
      },
    ],
  },
  {
    id: 'it-u2',
    unitNumber: 2,
    title: 'Au Bar & Trattoria',
    description: 'Commandez votre espresso, pizza, pasta et dolce.',
    badge: '☕',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Cuisine italienne",
      summary: 'L\'art de la table en Italie.',
      keyPhrases: [
        { phrase: 'Il conto, per favore.', translation: 'L\'addition, s\'il vous plaît.', audioText: 'Il conto, per favore.' },
      ],
      grammarNotes: ['Le café se boit traditionnellement debout au comptoir ("al banco").'],
    },
    lessons: [
      {
        id: 'it-l2',
        unitId: 'it-u2',
        title: 'Commander au bar',
        description: 'Espresso et cornetto.',
        icon: 'Coffee',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'it-e3',
            type: 'multiple_choice',
            question: 'Comment demande-t-on l\'addition en Italie ?',
            translation: 'L\'addition, s\'il vous plaît',
            options: ['Il conto, per favore', 'Un altro caffè', 'Dove si trova', 'Grazie mille'],
            correctAnswer: 'Il conto, per favore',
            promptAudioText: 'Il conto, per favore',
          },
        ],
      },
    ],
  },
  {
    id: 'it-u3',
    unitNumber: 3,
    title: 'Voyages en Italie : Rome, Florence & Venise',
    description: 'Prenez le train Frecciarossa et trouvez votre chemin.',
    badge: '🏛️',
    color: 'cyan',
    requiredXp: 280,
    unlockCostGems: 60,
    guidebook: {
      title: "Guide de l'Unité 3 : Voyage & Découverte",
      summary: 'Gares et visites en Italie.',
      keyPhrases: [
        { phrase: 'Dov\'è la stazione?', translation: 'Où est la gare ?', audioText: 'Dov\'è la stazione?' },
      ],
      grammarNotes: ['L\'élision de "dove è" devient "dov\'è".'],
    },
    lessons: [
      {
        id: 'it-l3',
        unitId: 'it-u3',
        title: 'Prendre le train',
        description: 'Billets et quais de gare.',
        icon: 'Train',
        xpReward: 40,
        gemReward: 20,
        exercises: [
          {
            id: 'it-e4',
            type: 'multiple_choice',
            question: 'Que signifie "binario" dans une gare italienne ?',
            translation: 'Quai / Voie',
            options: ['Quai / Voie', 'Billet', 'Valise', 'Siège'],
            correctAnswer: 'Quai / Voie',
            promptAudioText: 'binario',
          },
        ],
      },
    ],
  },
];

// German Units
export const DE_UNITS: Unit[] = [
  {
    id: 'de-u1',
    unitNumber: 1,
    title: 'Guten Tag ! Premiers Échanges',
    description: 'Les salutations et les bases grammaticales allemandes.',
    badge: '🥨',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : Deutsch lernen",
      summary: 'Salutations et présentations en allemand.',
      keyPhrases: [
        { phrase: 'Guten Tag, wie geht es Ihnen?', translation: 'Bonjour, comment allez-vous ? (poli)', audioText: 'Guten Tag, wie geht es Ihnen?' },
        { phrase: 'Ich heiße Anna und komme aus Frankreich.', translation: 'Je m\'appelle Anna et je viens de France.', audioText: 'Ich heiße Anna und komme aus Frankreich.' },
      ],
      grammarNotes: ['Tous les noms communs prennent une majuscule en allemand : der Tag, der Kaffee.'],
    },
    lessons: [
      {
        id: 'de-l1',
        unitId: 'de-u1',
        title: 'Salutations & Prénom',
        description: 'Dire son nom et son origine.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'de-e1',
            type: 'multiple_choice',
            question: 'Que signifie "Guten Morgen" ?',
            translation: 'Bonjour (le matin)',
            options: ['Bonjour (le matin)', 'Bonsoir', 'Bonne nuit', 'Au revoir'],
            correctAnswer: 'Bonjour (le matin)',
            promptAudioText: 'Guten Morgen',
          },
          {
            id: 'de-e2',
            type: 'dictation_typed',
            question: 'Tapez la phrase entendue :',
            translation: 'Je m\'appelle Lukas',
            correctAnswer: 'Ich heiße Lukas',
            promptAudioText: 'Ich heiße Lukas',
            acceptableVariations: ['ich heisse lukas', 'ich heiße lukas', 'Ich heiße Lukas'],
          },
        ],
      },
    ],
  },
  {
    id: 'de-u2',
    unitNumber: 2,
    title: 'Au Café & Biergarten',
    description: 'Commandez café, bretzel et plats bavarois.',
    badge: '🍺',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Essen und Trinken",
      summary: 'Commandes au restaurant en Allemagne.',
      keyPhrases: [
        { phrase: 'Die Rechnung, bitte.', translation: 'L\'addition, s\'il vous plaît.', audioText: 'Die Rechnung, bitte.' },
      ],
      grammarNotes: ['"Bitte" signifie à la fois "s\'il vous plaît" et "de rien".'],
    },
    lessons: [
      {
        id: 'de-l2',
        unitId: 'de-u2',
        title: 'Commander une boisson',
        description: 'Biergarten et café.',
        icon: 'Coffee',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'de-e3',
            type: 'multiple_choice',
            question: 'Comment demande-t-on l\'addition en allemand ?',
            translation: 'L\'addition s\'il vous plaît',
            options: ['Die Rechnung, bitte', 'Guten Appetit', 'Kein Problem', 'Auf Wiedersehen'],
            correctAnswer: 'Die Rechnung, bitte',
            promptAudioText: 'Die Rechnung, bitte',
          },
        ],
      },
    ],
  },
  {
    id: 'de-u3',
    unitNumber: 3,
    title: 'Bahn & Reisen in Deutschland',
    description: 'Prenez l\'ICE et découvrez Berlin et Munich.',
    badge: '🚄',
    color: 'cyan',
    requiredXp: 280,
    unlockCostGems: 60,
    guidebook: {
      title: "Guide de l'Unité 3 : Transports",
      summary: 'Gares et itinéraires ferroviaires.',
      keyPhrases: [
        { phrase: 'Wo ist der Bahnhof?', translation: 'Où est la gare ?', audioText: 'Wo ist der Bahnhof?' },
      ],
      grammarNotes: ['"Der Bahnhof" est la gare centrale ("Hauptbahnhof" = Hbf).'],
    },
    lessons: [
      {
        id: 'de-l3',
        unitId: 'de-u3',
        title: 'À la gare centrale',
        description: 'Trouver son quai ("Gleis").',
        icon: 'Train',
        xpReward: 40,
        gemReward: 20,
        exercises: [
          {
            id: 'de-e4',
            type: 'multiple_choice',
            question: 'Que signifie "Gleis" sur un panneau de gare ?',
            translation: 'Voie / Quai',
            options: ['Voie / Quai', 'Billet', 'Sortie', 'Retard'],
            correctAnswer: 'Voie / Quai',
            promptAudioText: 'Gleis',
          },
        ],
      },
    ],
  },
];

// Portuguese Units (pt)
export const PT_UNITS: Unit[] = [
  {
    id: 'pt-u1',
    unitNumber: 1,
    title: 'Olá ! Salutations & Politesse',
    description: 'Découvrez le portugais du Brésil et du Portugal.',
    badge: '🇧🇷',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : Português básico",
      summary: 'Salutations et expressions indispensables.',
      keyPhrases: [
        { phrase: 'Olá! Tudo bem?', translation: 'Salut ! Tout va bien ?', audioText: 'Olá! Tudo bem?' },
        { phrase: 'Muito prazer em conhecê-lo.', translation: 'Enchanté de faire votre connaissance.', audioText: 'Muito prazer em conhecê-lo.' },
        { phrase: 'Por favor e obrigado.', translation: 'S\'il vous plaît et merci (masculin).', audioText: 'Por favor e obrigado.' },
      ],
      grammarNotes: [
        'Un homme dit "Obrigado", une femme dit "Obrigada".',
        '"Tudo bem?" est la question la plus populaire au Brésil pour prendre des nouvelles.',
      ],
    },
    lessons: [
      {
        id: 'pt-l1',
        unitId: 'pt-u1',
        title: 'Premières salutations',
        description: 'Olá & Tudo bem.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'pt-e1',
            type: 'multiple_choice',
            question: 'Comment dit-on "Bonjour" le matin en portugais ?',
            translation: 'Bonjour',
            options: ['Bom dia', 'Boa noite', 'Tchau', 'Até logo'],
            correctAnswer: 'Bom dia',
            promptAudioText: 'Bom dia',
          },
          {
            id: 'pt-e2',
            type: 'dictation_typed',
            question: 'Tapez la phrase entendue :',
            translation: 'Salut ! Tout va bien ?',
            correctAnswer: 'Olá! Tudo bem?',
            promptAudioText: 'Olá! Tudo bem?',
            acceptableVariations: ['ola tudo bem', 'Olá tudo bem', 'Ola! Tudo bem?'],
          },
        ],
      },
    ],
  },
  {
    id: 'pt-u2',
    unitNumber: 2,
    title: 'Cafés, Pasteis & Plats Typiques',
    description: 'Commandez un café ("pingado" ou "bica") et des douceurs.',
    badge: '☕',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Gastronomie",
      summary: 'Commander au bar ou au restaurant.',
      keyPhrases: [
        { phrase: 'A conta, por favor.', translation: 'L\'addition, s\'il vous plaît.', audioText: 'A conta, por favor.' },
      ],
      grammarNotes: ['"A conta" = l\'addition.'],
    },
    lessons: [
      {
        id: 'pt-l2',
        unitId: 'pt-u2',
        title: 'Commander au comptoir',
        description: 'Café et encas.',
        icon: 'Coffee',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'pt-e3',
            type: 'multiple_choice',
            question: 'Comment demande-t-on l\'addition en portugais ?',
            translation: 'L\'addition, s\'il vous plaît',
            options: ['A conta, por favor', 'Muito obrigado', 'Até amanhã', 'Com licença'],
            correctAnswer: 'A conta, por favor',
            promptAudioText: 'A conta, por favor',
          },
        ],
      },
    ],
  },
];

// Mandarin Chinese Units (zh)
export const ZH_UNITS: Unit[] = [
  {
    id: 'zh-u1',
    unitNumber: 1,
    title: '你好 ! Salutations & Tons en Chinois',
    description: 'Apprenez les bases du mandarin, le pinyin et les salutations.',
    badge: '🇨🇳',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : 中文基础",
      summary: 'Les salutations et les règles de politesse en Chine.',
      keyPhrases: [
        { phrase: '你好 (Nǐ hǎo)', translation: 'Bonjour (familier / standard)', audioText: '你好' },
        { phrase: '谢谢 (Xièxie)', translation: 'Merci', audioText: '谢谢' },
        { phrase: '再见 (Zàijiàn)', translation: 'Au revoir', audioText: '再见' },
      ],
      grammarNotes: [
        'Le mandarin comporte 4 tons phonétiques + 1 ton neutre qui changent le sens des mots.',
        '"Nǐ hǎo" (你好) se compose de "nǐ" (tu) et "hǎo" (bon).',
      ],
    },
    lessons: [
      {
        id: 'zh-l1',
        unitId: 'zh-u1',
        title: 'Dire bonjour & merci',
        description: 'Nǐ hǎo & Xièxie.',
        icon: 'Sun',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'zh-e1',
            type: 'multiple_choice',
            question: 'Comment dit-on "Bonjour" en mandarin ?',
            translation: 'Bonjour',
            options: ['你好 (Nǐ hǎo)', '谢谢 (Xièxie)', '对不起 (Duìbuqǐ)', '再见 (Zàijiàn)'],
            correctAnswer: '你好 (Nǐ hǎo)',
            promptAudioText: '你好',
          },
          {
            id: 'zh-e2',
            type: 'dictation_typed',
            question: 'Tapez la formule entendue (caractères ou pinyin) :',
            translation: 'Merci',
            correctAnswer: '谢谢',
            promptAudioText: '谢谢',
            acceptableVariations: ['xiexie', 'xièxie', '谢谢'],
          },
        ],
      },
    ],
  },
  {
    id: 'zh-u2',
    unitNumber: 2,
    title: 'Thé & Saveurs Asiatiques',
    description: 'Commandez du thé, des baozi et des nouilles.',
    badge: '🍵',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Commander en Chine",
      summary: 'Vocabulaire culinaire et thé.',
      keyPhrases: [
        { phrase: '买单 (Mǎidān)', translation: 'L\'addition s\'il vous plaît.', audioText: '买单' },
      ],
      grammarNotes: ['"Mǎidān" est l\'expression usuelle pour demander l\'addition.'],
    },
    lessons: [
      {
        id: 'zh-l2',
        unitId: 'zh-u2',
        title: 'Commander à table',
        description: 'Formules au restaurant.',
        icon: 'Utensils',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'zh-e3',
            type: 'multiple_choice',
            question: 'Comment demande-t-on l\'addition en Chine ?',
            translation: 'L\'addition',
            options: ['买单 (Mǎidān)', '你好 (Nǐ hǎo)', '不行 (Bùxíng)', '不知道 (Bù zhīdào)'],
            correctAnswer: '买单 (Mǎidān)',
            promptAudioText: '买单',
          },
        ],
      },
    ],
  },
];

// Arabic Units (ar)
export const AR_UNITS: Unit[] = [
  {
    id: 'ar-u1',
    unitNumber: 1,
    title: 'مرحبا ! Bienvenue en Arabe',
    description: 'Les salutations élégantes et l\'hospitalité arabe.',
    badge: '🌙',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : اللغة العربية",
      summary: 'Salutations de base et formules de bienvenue.',
      keyPhrases: [
        { phrase: 'مرحبا (Marhaban)', translation: 'Bienvenue / Bonjour', audioText: 'مرحبا' },
        { phrase: 'شكرا جزيلا (Shukran jazilan)', translation: 'Merci beaucoup', audioText: 'شكرا جزيلا' },
        { phrase: 'مع السلامة (Ma\'a salama)', translation: 'Au revoir (en paix)', audioText: 'مع السلامة' },
      ],
      grammarNotes: ['L\'arabe s\'écrit de droite à gauche avec un alphabet cursif riche.'],
    },
    lessons: [
      {
        id: 'ar-l1',
        unitId: 'ar-u1',
        title: 'Premières salutations',
        description: 'Marhaban & Shukran.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'ar-e1',
            type: 'multiple_choice',
            question: 'Que signifie la formule de salutation "مرحبا" (Marhaban) ?',
            translation: 'Bonjour / Bienvenue',
            options: ['Bonjour / Bienvenue', 'Au revoir', 'S\'il vous plaît', 'Pardon'],
            correctAnswer: 'Bonjour / Bienvenue',
            promptAudioText: 'مرحبا',
          },
        ],
      },
    ],
  },
  {
    id: 'ar-u2',
    unitNumber: 2,
    title: 'Café & Hospitalité',
    description: 'Le café à la cardamome et les spécialités orientales.',
    badge: '☕',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Hospitalité",
      summary: 'L\'art de recevoir et de commander.',
      keyPhrases: [
        { phrase: 'قهوة من فضلك (Qahwa min fadlik)', translation: 'Un café s\'il vous plaît', audioText: 'قهوة من فضلك' },
      ],
      grammarNotes: ['"Min fadlik" signifie "s\'il vous plaît".'],
    },
    lessons: [
      {
        id: 'ar-l2',
        unitId: 'ar-u2',
        title: 'Commander une boisson',
        description: 'Café et thé à la menthe.',
        icon: 'Coffee',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'ar-e2',
            type: 'multiple_choice',
            question: 'Comment dit-on "Merci" en arabe ?',
            translation: 'Merci',
            options: ['شكرا (Shukran)', 'مرحبا (Marhaban)', 'نعم (Na\'am)', 'لا (La)'],
            correctAnswer: 'شكرا (Shukran)',
            promptAudioText: 'شكرا',
          },
        ],
      },
    ],
  },
];

// Russian Units (ru)
export const RU_UNITS: Unit[] = [
  {
    id: 'ru-u1',
    unitNumber: 1,
    title: 'Привет ! L\'Alphabet Cyrillique & Salutations',
    description: 'Initiez-vous au cyrillique et aux salutations russes.',
    badge: '🇷🇺',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : Русский язык",
      summary: 'Salutations et politesse courante.',
      keyPhrases: [
        { phrase: 'Здравствуйте (Zdravstvuyte)', translation: 'Bonjour (formel / poli)', audioText: 'Здравствуйте' },
        { phrase: 'Привет (Privet)', translation: 'Salut (familier)', audioText: 'Привет' },
        { phrase: 'Спасибо (Spasibo)', translation: 'Merci', audioText: 'Спасибо' },
      ],
      grammarNotes: ['"Zdravstvuyte" dérive du mot signifiant "santé".'],
    },
    lessons: [
      {
        id: 'ru-l1',
        unitId: 'ru-u1',
        title: 'Salutations russes',
        description: 'Privet & Spasibo.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'ru-e1',
            type: 'multiple_choice',
            question: 'Comment salue-t-on des amis en russe ?',
            translation: 'Salut !',
            options: ['Привет (Privet)', 'Пока (Poka)', 'Нет (Net)', 'Да (Da)'],
            correctAnswer: 'Привет (Privet)',
            promptAudioText: 'Привет',
          },
        ],
      },
    ],
  },
  {
    id: 'ru-u2',
    unitNumber: 2,
    title: 'Cafés & Restaurants en Russie',
    description: 'Commandez bortsch, pirojki et thé au samovar.',
    badge: '🍵',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Cuisine russe",
      summary: 'Les plats traditionnels et l\'addition.',
      keyPhrases: [
        { phrase: 'Счёт, пожалуйста (Schyot, pozhaluysta)', translation: 'L\'addition, s\'il vous plaît.', audioText: 'Счёт, пожалуйста' },
      ],
      grammarNotes: ['"Pozhaluysta" s\'emploie pour "s\'il vous plaît" et "de rien".'],
    },
    lessons: [
      {
        id: 'ru-l2',
        unitId: 'ru-u2',
        title: 'Commander au café',
        description: 'Demander l\'addition.',
        icon: 'Coffee',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'ru-e2',
            type: 'multiple_choice',
            question: 'Comment demande-t-on l\'addition en russe ?',
            translation: 'L\'addition s\'il vous plaît',
            options: ['Счёт, пожалуйста', 'Привет', 'Хорошо', 'До свидания'],
            correctAnswer: 'Счёт, пожалуйста',
            promptAudioText: 'Счёт, пожалуйста',
          },
        ],
      },
    ],
  },
];

// Korean Units (ko)
export const KO_UNITS: Unit[] = [
  {
    id: 'ko-u1',
    unitNumber: 1,
    title: '안녕하세요 ! Hangeul & Salutations Coréennes',
    description: 'Découvrez l\'alphabet scientifique Hangeul et saluez avec respect.',
    badge: '🇰🇷',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : 한국어 기초",
      summary: 'Salutations et niveaux de politesse en Corée.',
      keyPhrases: [
        { phrase: '안녕하세요 (Annyeonghaseyo)', translation: 'Bonjour (poli standard)', audioText: '안녕하세요' },
        { phrase: '감사합니다 (Gamsahamnida)', translation: 'Merci beaucoup (formel)', audioText: '감사합니다' },
        { phrase: '반갑습니다 (Bangapseumnida)', translation: 'Enchanté de faire votre connaissance', audioText: '반갑습니다' },
      ],
      grammarNotes: ['La terminaison -요 (-yo) indique la politesse usuelle.'],
    },
    lessons: [
      {
        id: 'ko-l1',
        unitId: 'ko-u1',
        title: 'Saluer avec respect',
        description: 'Annyeonghaseyo & Gamsahamnida.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'ko-e1',
            type: 'multiple_choice',
            question: 'Comment dit-on "Bonjour" poliment en coréen ?',
            translation: 'Bonjour',
            options: ['안녕하세요 (Annyeonghaseyo)', '감사합니다 (Gamsahamnida)', '네 (Ne)', '아니요 (Aniyo)'],
            correctAnswer: '안녕하세요 (Annyeonghaseyo)',
            promptAudioText: '안녕하세요',
          },
        ],
      },
    ],
  },
  {
    id: 'ko-u2',
    unitNumber: 2,
    title: 'K-Food & Barbecue Coréen',
    description: 'Commandez bibimbap, kimbap et tteokbokki à Séoul.',
    badge: '🥘',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : K-Food",
      summary: 'Commander dans un restaurant coréen.',
      keyPhrases: [
        { phrase: '계산해 주세요 (Gyesan-hae juseyo)', translation: 'L\'addition s\'il vous plaît.', audioText: '계산해 주세요' },
      ],
      grammarNotes: ['"Juseyo" (주세요) signifie "s\'il vous plaît donnez-moi".'],
    },
    lessons: [
      {
        id: 'ko-l2',
        unitId: 'ko-u2',
        title: 'Commander son plat',
        description: 'Formules au restaurant.',
        icon: 'Utensils',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'ko-e2',
            type: 'multiple_choice',
            question: 'Comment dit-on "Merci beaucoup" en coréen ?',
            translation: 'Merci beaucoup',
            options: ['감사합니다 (Gamsahamnida)', '안녕 (Annyeong)', '미안해요 (Mianhaeyo)', '좋아요 (Joayo)'],
            correctAnswer: '감사합니다 (Gamsahamnida)',
            promptAudioText: '감사합니다',
          },
        ],
      },
    ],
  },
];

// Dutch Units (nl)
export const NL_UNITS: Unit[] = [
  {
    id: 'nl-u1',
    unitNumber: 1,
    title: 'Hallo ! Premiers Pas en Néerlandais',
    description: 'Saluez comme aux Pays-Bas et en Flandre.',
    badge: '🇳🇱',
    color: 'emerald',
    requiredXp: 0,
    unlockCostGems: 0,
    guidebook: {
      title: "Guide de l'Unité 1 : Nederlands leren",
      summary: 'Salutations et politesse quotidienne.',
      keyPhrases: [
        { phrase: 'Hallo! Hoe gaat het?', translation: 'Salut ! Comment ça va ?', audioText: 'Hallo! Hoe gaat het?' },
        { phrase: 'Dank je wel!', translation: 'Merci beaucoup !', audioText: 'Dank je wel!' },
        { phrase: 'Tot ziens!', translation: 'Au revoir !', audioText: 'Tot ziens!' },
      ],
      grammarNotes: ['"Dank je wel" est familier, "Dank u wel" est poli.'],
    },
    lessons: [
      {
        id: 'nl-l1',
        unitId: 'nl-u1',
        title: 'Saluer en néerlandais',
        description: 'Hallo & Dank je wel.',
        icon: 'Smile',
        xpReward: 25,
        gemReward: 10,
        exercises: [
          {
            id: 'nl-e1',
            type: 'multiple_choice',
            question: 'Comment dit-on "Merci beaucoup" en néerlandais ?',
            translation: 'Merci beaucoup',
            options: ['Dank je wel!', 'Goedemorgen', 'Alstublieft', 'Tot ziens'],
            correctAnswer: 'Dank je wel!',
            promptAudioText: 'Dank je wel!',
          },
        ],
      },
    ],
  },
  {
    id: 'nl-u2',
    unitNumber: 2,
    title: 'À Vélo & Au Café à Amsterdam',
    description: 'Commandez stroopwafels, gouda et café.',
    badge: '🚲',
    color: 'amber',
    requiredXp: 120,
    unlockCostGems: 40,
    guidebook: {
      title: "Guide de l'Unité 2 : Vie quotidienne",
      summary: 'Cafés et déplacements à vélo.',
      keyPhrases: [
        { phrase: 'Mag ik de rekening, alstublieft?', translation: 'Puis-je avoir l\'addition s\'il vous plaît ?', audioText: 'Mag ik de rekening, alstublieft?' },
      ],
      grammarNotes: ['"Alstublieft" s\'emploie pour "s\'il vous plaît".'],
    },
    lessons: [
      {
        id: 'nl-l2',
        unitId: 'nl-u2',
        title: 'Commander au café',
        description: 'L\'addition et les boissons.',
        icon: 'Coffee',
        xpReward: 35,
        gemReward: 15,
        exercises: [
          {
            id: 'nl-e2',
            type: 'multiple_choice',
            question: 'Comment demande-t-on l\'addition en néerlandais ?',
            translation: 'L\'addition s\'il vous plaît',
            options: ['De rekening, alstublieft', 'Hallo', 'Goedemiddag', 'Graag gedaan'],
            correctAnswer: 'De rekening, alstublieft',
            promptAudioText: 'De rekening, alstublieft',
          },
        ],
      },
    ],
  },
];
