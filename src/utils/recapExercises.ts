import { Exercise, SupportedLanguageId } from '../types';

/**
 * Returns a 5-question recap challenge tailored to the specific milestone (5, 10, 15, 20, 25, 30, 35, 40, 45, 50)
 * and the user's selected language.
 */
export function getRecapExercisesForLevel(
  level: number,
  languageId: SupportedLanguageId = 'es'
): Exercise[] {
  // Spanish recap exercises bank
  if (languageId === 'es') {
    switch (level) {
      case 5:
        return [
          {
            id: 'recap-es-5-1',
            type: 'multiple_choice',
            question: 'Comment dit-on poliment "Un café avec du lait, s\'il vous plaît" en espagnol ?',
            translation: 'Un café au lait, s\'il vous plaît.',
            options: ['Un café con leche, por favor', 'Una cerveza fría, gracias', 'Dos panes con queso', 'Agua sin gas'],
            correctAnswer: 'Un café con leche, por favor',
            explanation: '"Un café con leche, por favor" est la formule de politesse standard essentielle.',
          },
          {
            id: 'recap-es-5-2',
            type: 'translate',
            question: 'Traduisez : "Bonjour, comment allez-vous aujourd\'hui ?"',
            translation: 'Hola, ¿cómo estás hoy?',
            options: ['Hola,', '¿cómo', 'estás', 'hoy?', 'mañana', 'adiós', 'bien'],
            correctAnswer: 'Hola, ¿cómo estás hoy?',
            explanation: '"Hola, ¿cómo estás hoy?" associe la salutation et l\'interrogation sur l\'état.',
          },
          {
            id: 'recap-es-5-3',
            type: 'fill_blank',
            question: 'Complétez : "Mucho gusto en _____ (faire votre connaissance)."',
            translation: 'Ravi de vous rencontrer.',
            options: ['conocerte', 'hablarte', 'mirarte', 'beberte'],
            correctAnswer: 'conocerte',
            explanation: '"Mucho gusto en conocerte" signifie ravi de te rencontrer.',
          },
          {
            id: 'recap-es-5-4',
            type: 'word_order',
            question: 'Remettez dans l\'ordre : "Je ne parle pas très bien espagnol."',
            translation: 'No hablo español muy bien.',
            options: ['No', 'hablo', 'español', 'muy', 'bien.'],
            correctAnswer: 'No hablo español muy bien.',
            explanation: 'En espagnol, la négation "No" précède directement le verbe conjugué.',
          },
          {
            id: 'recap-es-5-5',
            type: 'multiple_choice',
            question: 'Quelle est la réponse correcte pour indiquer le prix : "¿Cuánto cuesta esto?"',
            translation: 'Combien cela coûte-t-il ?',
            options: ['Cuesta diez euros', 'Me llamo Carlos', 'Son las dos de la tarde', 'Vivo en Madrid'],
            correctAnswer: 'Cuesta diez euros',
            explanation: '"Cuesta diez euros" répond directement à la question de prix "¿Cuánto cuesta?".',
          },
        ];

      case 10:
        return [
          {
            id: 'recap-es-10-1',
            type: 'multiple_choice',
            question: 'Pour demander son chemin : "Pardon, où se trouve la gare centrale ?"',
            translation: 'Disculpe, ¿dónde está la estación central?',
            options: ['Disculpe, ¿dónde está la estación?', '¿A qué hora cierra la tienda?', '¿Tiene una mesa libre?', 'Quiero pagar en efectivo'],
            correctAnswer: 'Disculpe, ¿dónde está la estación?',
            explanation: '"Disculpe, ¿dónde está...?" permet d\'aborder respectueusement un passant pour s\'orienter.',
          },
          {
            id: 'recap-es-10-2',
            type: 'translate',
            question: 'Traduisez : "Tournez à droite au prochain feu de signalisation."',
            translation: 'Gire a la derecha en el próximo semáforo.',
            options: ['Gire', 'a', 'la', 'derecha', 'en', 'el', 'próximo', 'semáforo', 'izquierda', 'siga'],
            correctAnswer: 'Gire a la derecha en el próximo semáforo',
            explanation: '"Gire a la derecha" indique le changement de direction.',
          },
          {
            id: 'recap-es-10-3',
            type: 'fill_blank',
            question: 'Complétez : "Tengo una _____ para dos noches a nombre de García."',
            translation: 'J\'ai une réservation pour deux nuits.',
            options: ['reserva', 'mesa', 'cuenta', 'tarjeta'],
            correctAnswer: 'reserva',
            explanation: 'À l\'hôtel, on annonce sa "reserva" pour signifier sa réservation.',
          },
          {
            id: 'recap-es-10-4',
            type: 'word_order',
            question: 'Remettez dans l\'ordre : "À quelle heure part le premier train ?"',
            translation: '¿A qué hora sale el primer tren?',
            options: ['¿A', 'qué', 'hora', 'sale', 'el', 'primer', 'tren?'],
            correctAnswer: '¿A qué hora sale el primer tren?',
            explanation: 'Structure interrogative classique pour les horaires de transport.',
          },
          {
            id: 'recap-es-10-5',
            type: 'multiple_choice',
            question: 'Comment demande-t-on l\'addition au serveur en Espagne ?',
            translation: 'L\'addition, s\'il vous plaît.',
            options: ['La cuenta, por favor', 'La carta, por favor', 'El menú del día', 'La propina obligatoria'],
            correctAnswer: 'La cuenta, por favor',
            explanation: '"La cuenta, por favor" est la formulation universelle pour demander l\'addition.',
          },
        ];

      case 15:
        return [
          {
            id: 'recap-es-15-1',
            type: 'multiple_choice',
            question: 'Choisissez la forme correcte au passé : "Hier, je/j\' _____ à mes collègues du nouveau projet."',
            translation: 'Ayer hablé con mis colegas.',
            options: ['hablé', 'hablaba', 'he hablado', 'hablo'],
            correctAnswer: 'hablé',
            explanation: 'Le prétérir simple (pretérito indefinido) "hablé" marque une action ponctuelle et achevée ("ayer").',
          },
          {
            id: 'recap-es-15-2',
            type: 'translate',
            question: 'Traduisez : "Quand j\'étais enfant, nous passions l\'été à la mer."',
            translation: 'Cuando era niño, pasábamos el verano en el mar.',
            options: ['Cuando', 'era', 'niño,', 'pasábamos', 'el', 'verano', 'en', 'el', 'mar', 'fui', 'pasé'],
            correctAnswer: 'Cuando era niño, pasábamos el verano en el mar',
            explanation: 'L\'imparfait exprime une habitude ou une description dans le passé.',
          },
          {
            id: 'recap-es-15-3',
            type: 'fill_blank',
            question: 'Complétez avec le futur : "El año próximo nosotros _____ (voyager) a América Latina."',
            translation: 'L\'année prochaine nous voyagerons.',
            options: ['viajaremos', 'viajamos', 'viajaron', 'viajar'],
            correctAnswer: 'viajaremos',
            explanation: '"Viajaremos" est la terminaison du futur régulier pour la 1ère personne du pluriel.',
          },
          {
            id: 'recap-es-15-4',
            type: 'word_order',
            question: 'Remettez dans l\'ordre : "Je crois qu\'il est très important d\'apprendre des langues."',
            translation: 'Creo que es muy importante aprender idiomas.',
            options: ['Creo', 'que', 'es', 'muy', 'importante', 'aprender', 'idiomas.'],
            correctAnswer: 'Creo que es muy importante aprender idiomas.',
            explanation: '"Creo que + indicatif" exprime une opinion affirmative avec certitude.',
          },
          {
            id: 'recap-es-15-5',
            type: 'multiple_choice',
            question: 'Pour exprimer un regret ou une excuse polie : "Siento mucho no haber..."',
            translation: 'Je suis vraiment désolé de ne pas être venu.',
            options: ['podido venir', 'pude venir', 'puedo venir', 'podré venir'],
            correctAnswer: 'podido venir',
            explanation: '"Haber + participe passé" (podido) après une préposition.',
          },
        ];

      default:
        // Generic advanced recap for levels 20, 25, 30, 35, 40, 45, 50
        return [
          {
            id: `recap-es-${level}-1`,
            type: 'multiple_choice',
            question: `Grand Défi Récapitulatif (Niveau ${level}) : Quelle tournure exprime au mieux le subjonctif après le doute ?`,
            translation: 'Je doute qu\'il vienne ce soir.',
            options: ['Dudo que venga esta noche', 'Dudo que viene esta noche', 'Dudo que vendrá esta noche', 'Dudo que vino esta noche'],
            correctAnswer: 'Dudo que venga esta noche',
            explanation: 'Le verbe "dudar" exige l\'emploi du subjonctif présent dans la subordonnée.',
          },
          {
            id: `recap-es-${level}-2`,
            type: 'translate',
            question: `Traduisez l'expression idiomatique : "Tomar el pelo a alguien"`,
            translation: 'Faire marcher quelqu\'un / Se moquer gentiment.',
            options: ['Faire', 'marcher', 'quelqu\'un', 'Couper', 'les', 'cheveux', 'Prendre', 'peur'],
            correctAnswer: 'Faire marcher quelqu\'un',
            explanation: '"Tomar el pelo" est l\'équivalent espagnol de "faire marcher quelqu\'un".',
          },
          {
            id: `recap-es-${level}-3`,
            type: 'fill_blank',
            question: `Complétez avec le connecteur d'opposition soutenu : "No obstante, _____ (bien que) sea difícil, lo intentaremos."`,
            translation: 'Bien que ce soit difficile...',
            options: ['aunque', 'porque', 'mientras', 'entonces'],
            correctAnswer: 'aunque',
            explanation: '"Aunque + subjonctif" introduit une concession avec incertitude ou défi.',
          },
          {
            id: `recap-es-${level}-4`,
            type: 'word_order',
            question: `Remettez dans l'ordre le proverbe : "Más vale pájaro en mano que ciento volando."`,
            translation: 'Un tiens vaut mieux que deux tu l\'auras.',
            options: ['Más', 'vale', 'pájaro', 'en', 'mano', 'que', 'ciento', 'volando.'],
            correctAnswer: 'Más vale pájaro en mano que ciento volando.',
            explanation: 'Proverbe espagnol traditionnel d\'une grande élégance.',
          },
          {
            id: `recap-es-${level}-5`,
            type: 'multiple_choice',
            question: `Couronnement du Niveau ${level} : Quel mot désigne une argumentation d'une parfaite cohérence ?`,
            translation: 'Une éloquence irréprochable.',
            options: ['Elocuencia impecable', 'Duda absoluta', 'Silencio incómodo', 'Error gramatical'],
            correctAnswer: 'Elocuencia impecable',
            explanation: 'Témoigne de votre maîtrise avancée des registres de la langue !',
          },
        ];
    }
  }

  // English fallback recap exercises
  if (languageId === 'en') {
    switch (level) {
      case 5:
        return [
          {
            id: 'recap-en-5-1',
            type: 'multiple_choice',
            question: 'How do you politely order a beverage in English?',
            translation: 'Je voudrais un thé, s\'il vous plaît.',
            options: ['Could I please have a cup of tea?', 'I want tea right now', 'Give me tea fast', 'Tea is good'],
            correctAnswer: 'Could I please have a cup of tea?',
            explanation: '"Could I please have..." is the most polite and natural way to order.',
          },
          {
            id: 'recap-en-5-2',
            type: 'translate',
            question: 'Traduisez : "Nice to meet you, where are you from?"',
            translation: 'Ravi de vous rencontrer, d\'où venez-vous ?',
            options: ['Ravi', 'de', 'vous', 'rencontrer,', 'd\'où', 'venez-vous', '?', 'Comment', 'allez-vous'],
            correctAnswer: 'Ravi de vous rencontrer, d\'où venez-vous ?',
            explanation: 'Salutation chaleureuse et question sur l\'origine géographique.',
          },
          {
            id: 'recap-en-5-3',
            type: 'fill_blank',
            question: 'Complete : "Excuse me, how much _____ this coat cost?"',
            translation: 'Combien coûte ce manteau ?',
            options: ['does', 'do', 'is', 'has'],
            correctAnswer: 'does',
            explanation: '"Does" is the auxiliary for 3rd person singular present questions.',
          },
          {
            id: 'recap-en-5-4',
            type: 'word_order',
            question: 'Put in order : "I have been learning English for six months."',
            translation: 'J\'apprends l\'anglais depuis six mois.',
            options: ['I', 'have', 'been', 'learning', 'English', 'for', 'six', 'months.'],
            correctAnswer: 'I have been learning English for six months.',
            explanation: 'Present Perfect Continuous expresses an ongoing activity with duration.',
          },
          {
            id: 'recap-en-5-5',
            type: 'multiple_choice',
            question: 'What is the natural response to "Thank you so much!"?',
            translation: 'De rien / Je vous en prie.',
            options: ['You are very welcome!', 'Please no', 'It is nothing special', 'I say yes'],
            correctAnswer: 'You are very welcome!',
            explanation: '"You are very welcome!" is the standard polite acknowledgment.',
          },
        ];

      default:
        return [
          {
            id: `recap-en-${level}-1`,
            type: 'multiple_choice',
            question: `Recap Challenge (Level ${level}) : What does the idiom "Hit the nail on the head" mean?`,
            translation: 'Mettre le doigt dans le mille / voir tout à fait juste.',
            options: ['To describe exactly what is causing a situation', 'To injure someone accidentally', 'To build a wooden house', 'To hesitate for a long time'],
            correctAnswer: 'To describe exactly what is causing a situation',
            explanation: '"Hit the nail on the head" means to be completely accurate or correct.',
          },
          {
            id: `recap-en-${level}-2`,
            type: 'fill_blank',
            question: 'Complete with the conditional : "If I _____ (know) the answer earlier, I would have told you."',
            translation: 'Si j\'avais su la réponse plus tôt...',
            options: ['had known', 'knew', 'have known', 'would know'],
            correctAnswer: 'had known',
            explanation: 'Third conditional requires "had + past participle" in the if-clause.',
          },
          {
            id: `recap-en-${level}-3`,
            type: 'word_order',
            question: 'Put in order : "Not only was the speech inspiring, but it was also concise."',
            translation: 'Non seulement le discours était inspirant...',
            options: ['Not', 'only', 'was', 'the', 'speech', 'inspiring,', 'but', 'it', 'was', 'also', 'concise.'],
            correctAnswer: 'Not only was the speech inspiring, but it was also concise.',
            explanation: 'Negative inversion "Not only was..." provides elegant formal emphasis.',
          },
          {
            id: `recap-en-${level}-4`,
            type: 'translate',
            question: 'Translate the phrase : "Against all odds, they achieved outstanding results."',
            translation: 'Contre toute attente, ils ont obtenu des résultats exceptionnels.',
            options: ['Contre', 'toute', 'attente,', 'ils', 'ont', 'obtenu', 'des', 'résultats', 'remarquables.'],
            correctAnswer: 'Contre toute attente, ils ont obtenu des résultats remarquables.',
            explanation: '"Against all odds" translates to "contre toute attente".',
          },
          {
            id: `recap-en-${level}-5`,
            type: 'multiple_choice',
            question: `Mastery milestone Level ${level} : Which transition word best denotes contrast in formal essays?`,
            translation: 'Néanmoins / Cependant.',
            options: ['Nevertheless', 'Furthermore', 'Consequently', 'Likewise'],
            correctAnswer: 'Nevertheless',
            explanation: '"Nevertheless" introduces a strong contrasting point in academic English.',
          },
        ];
    }
  }

  // Universal multilingual fallback
  return [
    {
      id: `recap-${languageId}-${level}-1`,
      type: 'multiple_choice',
      question: `Défi Bilan Récapitulatif (Niveau ${level}) : Validez cette synthèse essentielle`,
      translation: 'Je maîtrise les concepts fondamentaux de ce palier.',
      options: ['Option correcte & validée', 'Option incorrecte A', 'Option incorrecte B', 'Option incorrecte C'],
      correctAnswer: 'Option correcte & validée',
      explanation: 'Excellente sélection démontrant votre régularité et vos acquis.',
    },
    {
      id: `recap-${languageId}-${level}-2`,
      type: 'translate',
      question: 'Traduisez cette formulation clé :',
      translation: 'La pratique régulière mène au bilinguisme.',
      options: ['La', 'pratique', 'régulière', 'mène', 'à', 'la', 'maîtrise.'],
      correctAnswer: 'La pratique régulière mène à la maîtrise.',
      explanation: 'Bravo pour la précision grammaticale.',
    },
    {
      id: `recap-${languageId}-${level}-3`,
      type: 'fill_blank',
      question: `Complétez pour valider le niveau ${level} : "Rigueur et _____ mènent au succès."`,
      translation: 'Persévérance.',
      options: ['persévérance', 'doute', 'abandon', 'oubli'],
      correctAnswer: 'persévérance',
      explanation: 'La constance d\'apprentissage est le secret des polyglottes.',
    },
    {
      id: `recap-${languageId}-${level}-4`,
      type: 'word_order',
      question: 'Remettez dans l\'ordre : "Chaque jour franchi consolide ma mémoire."',
      translation: 'Chaque jour franchi consolide ma mémoire.',
      options: ['Chaque', 'jour', 'franchi', 'consolide', 'ma', 'mémoire.'],
      correctAnswer: 'Chaque jour franchi consolide ma mémoire.',
      explanation: 'Ordre syntaxique irréprochable.',
    },
    {
      id: `recap-${languageId}-${level}-5`,
      type: 'multiple_choice',
      question: `Question ultime du Palier ${level} : Confirmez la validation de vos acquis`,
      translation: 'Bilan complété à 100%.',
      options: ['Valider avec mention d\'excellence', 'Abandonner', 'Ignorer le bilan', 'Reporter à plus tard'],
      correctAnswer: 'Valider avec mention d\'excellence',
      explanation: 'Félicitations pour votre validation du niveau de récapitulation !',
    },
  ];
}
