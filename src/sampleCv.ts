import type { Cv } from './cv';

/** Entirely fictional person, companies and contact details. */
export const sampleCv: Cv = {
  identity: {
    name: 'Camille Exemple',
    title: 'Développeuse web full-stack',
    email: 'camille@example.com',
    // Range reserved by Arcep for fiction.
    phone: '06 39 98 12 34',
    location: 'Nantes',
    website: 'camille.example.com',
    linkedin: 'linkedin.example.com/in/camille',
  },
  summary:
    "Développeuse web avec huit ans d'expérience dans la conception d'applications métier. J'aime simplifier les parcours complexes et transmettre ce que j'apprends à l'équipe.",
  experiences: [
    {
      id: 'exp-1',
      role: 'Développeuse full-stack senior',
      company: 'Atelier Boréal',
      location: 'Nantes',
      start: 'mars 2022',
      end: "aujourd'hui",
      details:
        "Refonte de l'espace client en React, utilisé par 40 000 personnes\nTemps de chargement réduit de 4,2 s à 1,3 s\nAccompagnement de trois développeurs juniors",
    },
    {
      id: 'exp-2',
      role: 'Développeuse front-end',
      company: 'Coopérative Lumen & Fils',
      location: 'Rennes',
      start: 'sept. 2018',
      end: 'févr. 2022',
      details:
        "Création d'une bibliothèque de composants partagée par cinq équipes\nMise en conformité de l'accessibilité du site public",
    },
    {
      id: 'exp-3',
      role: 'Intégratrice web',
      company: 'Studio Galet',
      location: 'Vannes',
      start: 'janv. 2017',
      end: 'août 2018',
      details: "Réalisation d'une vingtaine de sites vitrines",
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'Master informatique',
      school: 'Université fictive de Bretagne',
      location: 'Rennes',
      start: '2014',
      end: '2016',
      details: 'Spécialité génie logiciel, mention bien',
    },
  ],
  skills: [
    { id: 'skill-1', category: 'Front-end', items: 'React, TypeScript, CSS, accessibilité' },
    { id: 'skill-2', category: 'Back-end', items: 'Node.js, PostgreSQL, API REST' },
    { id: 'skill-3', category: 'Méthodes', items: 'tests automatisés, revue de code, agilité' },
  ],
  languages: [
    { id: 'lang-1', name: 'Français', level: 'langue maternelle' },
    { id: 'lang-2', name: 'Anglais', level: 'courant (C1)' },
  ],
  interests: 'Voile, photographie argentique, bénévolat dans un atelier vélo',
};
