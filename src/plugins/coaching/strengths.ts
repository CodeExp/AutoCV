export interface Strength {
  id: string;
  name: string;
  meaning: string;
  /** Helps remember a moment that proves it. */
  prompt: string;
}

export const strengthLevels = ['À développer', 'En progrès', 'Solide'] as const;

export const strengths: Strength[] = [
  { id: 'ecoute', name: 'Écoute', meaning: 'Laisser parler, reformuler, tenir compte de ce qui est dit.', prompt: "Quand quelqu'un vous a-t-il dit « merci de m'avoir écouté » ?" },
  { id: 'equipe', name: "Esprit d'équipe", meaning: "Partager l'information et donner un coup de main sans qu'on le demande.", prompt: 'Quel résultat n\'auriez-vous pas obtenu sans les autres ?' },
  { id: 'autonomie', name: 'Autonomie', meaning: 'Avancer sans surveillance, et savoir quand demander.', prompt: 'Quand vous a-t-on confié quelque chose sans repasser derrière vous ?' },
  { id: 'organisation', name: 'Organisation', meaning: 'Choisir un ordre, tenir les délais, prévoir la suite.', prompt: 'Quelle journée très chargée avez-vous réussi à tenir, et comment ?' },
  { id: 'rigueur', name: 'Rigueur', meaning: 'Vérifier, respecter une règle ou une mesure, finir proprement.', prompt: "Quelle erreur avez-vous repérée avant qu'elle ne coûte cher ?" },
  { id: 'adaptation', name: 'Adaptation', meaning: 'Changer de méthode quand la situation change.', prompt: 'Quel imprévu vous a obligé à tout revoir le jour même ?' },
  { id: 'initiative', name: 'Initiative', meaning: 'Proposer et essayer sans attendre la consigne.', prompt: "Quelle idée venue de vous a été adoptée ?" },
  { id: 'calme', name: 'Calme sous pression', meaning: 'Garder ses moyens face à un conflit, une urgence ou une foule.', prompt: 'Quelle situation tendue avez-vous apaisée ?' },
  { id: 'perseverance', name: 'Persévérance', meaning: 'Continuer quand le premier essai ne marche pas.', prompt: "Qu'avez-vous fini alors que vous aviez envie d'arrêter ?" },
  { id: 'service', name: 'Sens du service', meaning: 'Comprendre un besoin et y répondre avec soin.', prompt: 'Quelle personne est repartie contente grâce à vous ?' },
  { id: 'curiosite', name: 'Curiosité', meaning: "Chercher à comprendre, apprendre sans y être obligé.", prompt: "Qu'avez-vous appris par vous-même récemment ?" },
  { id: 'fiabilite', name: 'Fiabilité', meaning: "Être à l'heure, tenir parole, prévenir quand ce n'est pas possible.", prompt: 'Sur quoi vos proches ou vos collègues savent-ils pouvoir compter ?' },
];
