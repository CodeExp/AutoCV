import { type Career, create, emptyCareer, type Item, type Target } from './career';

const items = (id: string, ...texts: string[]): Item[] => texts.map((text, index) => ({ id: `${id}-${index + 1}`, text }));

/** Typed on one line, hence the space after each comma. */
const words = (id: string, ...texts: string[]) =>
  items(id, ...texts.map((text, index) => (index ? ` ${text}` : text)));

/** Entirely fictional person, companies and contact details. */
export const sampleCareer: Career = {
  ...emptyCareer(),
  basics: {
    name: 'Camille Exemple',
    label: 'Développeuse web full-stack',
    email: 'camille@example.com',
    // Range reserved by Arcep for fiction.
    phone: '06 39 98 12 34',
    city: 'Nantes',
    url: 'camille.example.com',
    summary:
      "Développeuse web avec huit ans d'expérience dans la conception d'applications métier. J'aime simplifier les parcours complexes et transmettre ce que j'apprends à l'équipe.",
    drivingLicence: 'B',
    availability: 'préavis de trois mois',
    profiles: [{ id: 'profile-1', network: 'LinkedIn', url: 'linkedin.example.com/in/camille' }],
  },
  work: [
    {
      id: 'work-1', position: 'Développeuse full-stack senior', name: 'Atelier Boréal', location: 'Nantes',
      startDate: 'mars 2022', endDate: '',
      highlights: items('work-1',
        "Refonte de l'espace client en React, utilisé par 40 000 personnes",
        'Temps de chargement réduit de 4,2 s à 1,3 s',
        'Accompagnement de trois développeurs juniors'),
    },
    {
      id: 'work-2', position: 'Développeuse front-end', name: 'Coopérative Lumen & Fils', location: 'Rennes',
      startDate: 'sept. 2018', endDate: 'févr. 2022',
      highlights: items('work-2',
        "Création d'une bibliothèque de composants partagée par cinq équipes",
        "Mise en conformité de l'accessibilité du site public"),
    },
    {
      id: 'work-3', position: 'Intégratrice web', name: 'Studio Galet', location: 'Vannes',
      startDate: 'janv. 2017', endDate: 'août 2018',
      highlights: items('work-3', "Réalisation d'une vingtaine de sites vitrines"),
    },
  ],
  education: [
    {
      id: 'education-1', studyType: 'Master', area: 'Informatique', institution: 'Université fictive de Bretagne',
      location: 'Rennes', startDate: '2014', endDate: '2016',
      highlights: items('education-1', 'Spécialité génie logiciel, mention bien'),
    },
  ],
  skills: [
    { id: 'skill-1', name: 'Front-end', keywords: words('skill-1', 'React', 'TypeScript', 'CSS', 'accessibilité') },
    { id: 'skill-2', name: 'Back-end', keywords: words('skill-2', 'Node.js', 'PostgreSQL', 'API REST') },
    { id: 'skill-3', name: 'Méthodes', keywords: words('skill-3', 'tests automatisés', 'revue de code', 'agilité') },
  ],
  projects: [
    {
      id: 'project-1', name: 'Marées', summary: "Application libre qui affiche les horaires de marée sans connexion.",
      url: 'marees.example.com', image: '', startDate: '2023', endDate: '',
      keywords: words('project-1', 'React', 'PWA'),
    },
  ],
  volunteer: [
    {
      id: 'volunteer-1', position: 'Animatrice', organization: 'Atelier vélo du quartier',
      startDate: '2020', endDate: '', highlights: items('volunteer-1', 'Un samedi par mois, réparation et initiation'),
    },
  ],
  languages: [
    { id: 'language-1', language: 'Français', fluency: 'langue maternelle' },
    { id: 'language-2', language: 'Anglais', fluency: 'courant (C1)' },
  ],
  interests: words('interest', 'Voile', 'photographie argentique'),
};

export const sampleTarget: Target = {
  ...create.targets(),
  id: 'target-1',
  title: 'Développeuse front-end',
  company: 'Maison Exemple',
  description:
    "Nous cherchons une personne pour faire évoluer notre site en React et TypeScript. Vous veillez à l'accessibilité et vous aimez les tests automatisés.",
  label: 'Développeuse front-end React',
  hidden: ['work-3', 'skill-2', 'skill-3-1', 'volunteer-1', 'basics.drivingLicence'],
};
