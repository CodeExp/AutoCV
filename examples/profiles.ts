import type { Resume } from '../src/resume';
import { defaultSettings, newProjectDetails, type ProjectDetails, type SiteSettings } from '../src/site/settings';

/** Entirely fictional people, companies and contact details, one for each theme. */
export interface Example { resume: Resume; settings: SiteSettings }

let count = 0;
const own = () => ({ custom: { autocv: { id: `example-${(count += 1)}` } } });
const doc = (content: Omit<Resume, '$schema' | 'meta'>): Resume =>
  ({ $schema: '', meta: { version: 'v1.11.0', language: 'fr' }, ...content });
const job = (startDate: string, endDate: string, position: string, name: string, location: string, highlights: string[]) =>
  ({ ...own(), startDate, ...(endDate && { endDate }), position, name, location, highlights });
const skill = (name: string, ...keywords: string[]) => ({ ...own(), name, keywords });
const project = (name: string, startDate: string, summary: string, keywords: string[], details: Partial<ProjectDetails>) =>
  ({ entry: { ...own(), name, startDate, endDate: startDate, summary, keywords }, details });
const settings = (themeId: string, patch: Partial<SiteSettings>, projects: ReturnType<typeof project>[] = []): SiteSettings => ({
  ...defaultSettings(), themeId, ...patch,
  projects: Object.fromEntries(projects.map(({ entry, details }) =>
    [entry.custom.autocv.id, { ...newProjectDetails(), ...details }])),
});

const posters = [
  project('Festival des Marées', '2025-05', "Affiche et signalétique d'un festival de musique en bord de mer.", ['Affiche', 'Signalétique'], {
    type: 'Affiche', client: 'Association Les Marées', featured: true,
    body: "Le festival voulait être reconnu de loin, sur un quai, en plein soleil. J'ai réduit l'image à trois vagues et une couleur.\n\n**Résultat** : 1 200 affiches posées dans onze communes, et une signalétique réutilisée l'année suivante.",
  }),
  project('Boulangerie Levain', '2024-11', 'Identité complète, du logo aux sacs à pain.', ['Logo', 'Emballage'], {
    type: 'Identité', client: 'Boulangerie Levain', featured: true, body: "Une marque dessinée d'après la grigne, l'entaille que fait la lame sur le pain.",
  }),
  project('Revue Tangente', '2024-03', "Maquette d'une revue de géographie de 96 pages.", ['Édition', 'Typographie'], {
    type: 'Édition', client: 'Éditions du Méridien', featured: true, body: 'Une grille à sept colonnes, assez souple pour les cartes comme pour les entretiens.',
  }),
  project('Saison du Petit Théâtre', '2023-09', 'Dix affiches pour dix spectacles.', ['Affiche', 'Illustration'], { type: 'Affiche', client: 'Le Petit Théâtre' }),
];
const games = [
  project('Archipel', '2025-10', "Jeu d'exploration où la carte se dessine à mesure que l'on navigue.", ['Godot', 'Génération procédurale'], {
    type: 'Jeu', featured: true, body: "Chaque île est générée, mais les courants sont écrits à la main : c'est eux qui racontent l'histoire.\n\nJ'ai conçu le jeu, programmé la génération des îles et mené douze séances de test.",
  }),
  project('Lanterne', '2024-06', "Jeu de réflexion sur l'ombre et la lumière.", ['Unity', 'C#'], { type: 'Jeu', featured: true, body: 'Quarante niveaux réalisés en équipe de trois.' }),
  project('Atlas des sons', '2023-04', 'Site qui associe une carte à des enregistrements de terrain.', ['TypeScript', 'Web Audio'], { type: 'Site web', featured: true }),
  project('Dé à coudre', '2022-01', 'Simulateur de dés pour parties à distance.', ['TypeScript'], { type: 'Site web' }),
];
const articles = [
  project('Les marais après le sel', '2025-04', "Enquête en quatre volets sur la reconversion d'un marais salant.", ['Enquête'], { type: 'Article', client: 'La Gazette fictive', featured: true }),
  project('Voix du port', '2024-10', 'Série de six épisodes avec celles et ceux qui travaillent la nuit.', ['Son', 'Portraits'], { type: 'Podcast', featured: true }),
  project('Guide du jargon administratif', '2023-02', 'Cinquante termes expliqués en une phrase.', ['Vulgarisation'], { type: 'Livre', client: 'Éditions du Méridien', featured: true }),
];

export const examples: Example[] = [
  {
    resume: doc({
      basics: {
        name: 'Camille Exemple', label: 'Responsable logistique', email: 'camille@example.com', location: { city: 'Nantes' },
        summary: "Dix ans d'entrepôt, dont quatre à la tête d'une équipe de 25 personnes. Je mesure d'abord, je simplifie ensuite, et je garde du temps pour le terrain.",
        profiles: [{ network: 'LinkedIn', url: 'https://linkedin.example.com/in/camille' }],
        custom: { autocv: { availability: 'Disponible en mars 2027' } },
      },
      work: [
        job('2022-03', '', 'Responsable logistique', 'Transports Boréal', 'Nantes', ["Équipe de 25 personnes sur deux quais, en horaires décalés", 'Erreurs de préparation divisées par trois en dix-huit mois', "Passage à un nouveau logiciel d'entrepôt sans arrêt d'activité"]),
        job('2018-09', '2022-02', "Cheffe d'équipe réception", 'Coopérative Lumen', 'Rennes', ['Accueil et formation de 40 intérimaires par an', "Réorganisation du stockage : 20 % de place gagnée"]),
        job('2015-01', '2018-08', 'Préparatrice de commandes', 'Maison Galet', 'Vannes', ['Référente sécurité du site']),
      ],
      education: [{ ...own(), studyType: 'BTS', area: 'Gestion des transports et logistique', institution: 'Lycée fictif de Bretagne', location: { city: 'Vannes' }, startDate: '2012', endDate: '2014' }],
      certificates: [{ ...own(), name: 'CACES R489, catégories 1, 3 et 5', issuer: 'Centre de formation Exemple', date: '2024-05' }],
      skills: [skill('Entrepôt', 'Gestion de stock', 'Préparation de commandes', 'Inventaire tournant'), skill('Outils', 'SAP', 'Excel', 'Reflex WMS'), skill('Équipe', 'Planning', 'Formation', 'Sécurité')],
      languages: [{ ...own(), language: 'Français', fluency: 'langue maternelle' }, { ...own(), language: 'Anglais', fluency: 'courant (C1)' }],
      interests: [{ ...own(), name: 'Voile' }, { ...own(), name: 'Bénévolat dans un atelier vélo' }],
    }),
    settings: settings('quai', { tagline: 'Des quais qui tournent rond, des équipes qui restent.' }),
  },
  {
    resume: doc({
      basics: { name: 'Lou Modèle', label: 'Graphiste', email: 'lou@example.com', url: 'https://lou.example.com', location: { city: 'Marseille' }, summary: 'Je dessine des affiches, des identités et des livres pour des gens qui ont quelque chose à dire.' },
      projects: posters.map(({ entry }) => entry),
      work: [job('2020-01', '', 'Graphiste', 'Studio Modèle', 'Marseille', ['Une quinzaine de commandes par an, surtout culturelles']), job('2016-09', '2019-12', 'Graphiste', 'Agence Point Virgule', 'Lyon', ['Identités de marque pour des PME'])],
      skills: [skill('Création', 'Affiche', 'Identité', 'Édition', 'Lettrage'), skill('Outils', 'InDesign', 'Illustrator', 'Glyphs')],
    }),
    settings: settings('affiche', {
      audience: 'client', tagline: 'Des images qui se lisent de l’autre côté de la rue.',
      services: [
        { id: 'a', title: 'Affiche', description: "Une idée, trois pistes, une affiche prête à imprimer. Comptez deux semaines." },
        { id: 'b', title: 'Identité', description: 'Logo, couleurs, caractères et guide de quelques pages que votre équipe utilisera vraiment.' },
        { id: 'c', title: 'Édition', description: "Maquette et mise en page de livres, revues et catalogues, jusqu'au suivi d'impression." },
      ],
      legal: 'Site édité par Lou Modèle, personne fictive.\n\nHébergement : Hébergeur Exemple, 1 rue Imaginaire, 00000 Ville.',
    }, posters),
  },
  {
    resume: doc({
      basics: { name: 'Sacha Spécimen', label: 'Journaliste', email: 'sacha@example.com', location: { city: 'La Rochelle' }, summary: "J'écris sur le littoral, le travail et les mots de l'administration. Mes textes partent du terrain et finissent par une phrase que l'on peut répéter à table.", custom: { autocv: { availability: 'Piges et contrats longs' } } },
      projects: articles.map(({ entry }) => entry),
      work: [job('2021-02', '', 'Journaliste', 'La Gazette fictive', 'La Rochelle', ['Rubrique littoral, deux enquêtes longues par an', 'Lancement de la lettre du dimanche, 9 000 abonnés']), job('2017-09', '2021-01', 'Rédaction web', 'Média Exemple', 'Bordeaux', ["Réécriture de 300 fiches d'aide aux démarches"])],
      education: [{ ...own(), studyType: 'Master', area: 'Journalisme', institution: 'École fictive de journalisme', endDate: '2017' }],
      awards: [{ ...own(), title: "Prix de l'enquête régionale", awarder: 'Club fictif de la presse', date: '2025' }],
      skills: [skill('Écriture', 'Enquête', 'Portrait', 'Vulgarisation'), skill('Production', 'Montage son', 'WordPress')],
    }),
    settings: settings('gazette', { tagline: 'Des enquêtes au long cours, au ras de l’eau.', about: "J'ai grandi dans une famille d'ostréiculteurs. J'y ai appris à poser des questions courtes et à attendre la réponse.\n\nAujourd'hui, je cherche des rédactions qui laissent le temps de retourner deux fois au même endroit." }, articles),
  },
  {
    resume: doc({
      basics: { name: 'Dominique Témoin', label: 'Accompagnement de la petite enfance', email: 'dominique@example.com', location: { city: 'Rennes' }, summary: "Douze ans auprès des tout-petits et de leurs parents. J'installe des lieux calmes où chaque enfant avance à son pas.", custom: { autocv: { availability: 'Temps partiel possible' } } },
      work: [job('2019-09', '', 'Éducation de jeunes enfants', 'Crèche des Tilleuls', 'Rennes', ['Section de 14 enfants de deux à trois ans', "Création d'un café des parents mensuel"]), job('2014-09', '2019-07', 'Auxiliaire de puériculture', 'Halte-garderie Pomme', 'Saint-Malo', ['Accueil de six enfants en situation de handicap'])],
      volunteer: [{ ...own(), position: 'Heure du conte', organization: 'Bibliothèque du quartier', startDate: '2021', highlights: ['Une séance par mois, avec des livres en trois langues'] }],
      education: [{ ...own(), studyType: "Diplôme d'État", area: "de l'éducation de jeunes enfants", institution: 'Institut fictif de travail social', endDate: '2019' }],
      skills: [skill('Accompagnement', 'Motricité libre', 'Langue des signes', 'Soutien à la parentalité'), skill('Équipe', 'Tutorat de stagiaires', 'Projet pédagogique')],
      interests: [{ ...own(), name: 'Potager' }, { ...own(), name: 'Marionnettes' }],
    }),
    settings: settings('jardin', {
      audience: 'client', tagline: 'Prendre le temps de grandir.',
      services: [
        { id: 'a', title: 'Ateliers en crèche', description: "Éveil sensoriel et motricité libre, par groupes de six." },
        { id: 'b', title: 'Rencontres de parents', description: 'Sommeil, repas, colères : une heure et demie pour parler sans jugement.' },
        { id: 'c', title: "Formation d'équipe", description: 'Une journée sur place, avec vos situations réelles.' },
      ],
    }),
  },
  {
    resume: doc({
      basics: { name: 'Noa Prototype', label: 'Conception et développement de jeux', email: 'noa@example.com', location: { city: 'Montpellier' }, summary: "Je conçois des jeux courts où l'on apprend en se perdant un peu. Je programme, je teste, et je coupe la moitié.", profiles: [{ network: 'GitHub', url: 'https://github.example.com/noa' }] },
      projects: games.map(({ entry }) => entry),
      work: [job('2023-01', '', 'Développement de jeux', 'Studio Hypothèse', 'Montpellier', ['Génération procédurale et outils de niveau', 'Séances de test avec des joueurs débutants']), job('2019-09', '2022-12', 'Développement web', 'Atelier Pixel', 'Toulouse', ['Expériences interactives pour des musées'])],
      skills: [skill('Moteurs', 'Godot', 'Unity'), skill('Langages', 'C#', 'TypeScript', 'GDScript'), skill('Conception', 'Prototypage', 'Tests joueurs')],
    }),
    settings: settings('nocturne', { tagline: 'Des mondes petits, mais que l’on n’oublie pas.' }, games),
  },
];
