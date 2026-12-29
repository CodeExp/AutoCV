const fr = {
  home: 'Accueil', career: 'Parcours', projects: 'Projets', contact: 'Contact', legal: 'Mentions légales',
  menu: 'Menu principal', skip: 'Aller au contenu', about: 'À propos', services: 'Ce que je propose',
  recent: 'Dernières expériences', allCareer: 'Voir tout le parcours', selected: 'Projets choisis',
  allProjects: 'Voir tous les projets', skills: 'Compétences', work: 'Expérience', volunteer: 'Engagement',
  education: 'Formation', certificates: 'Certifications', awards: 'Distinctions', publications: 'Publications', more: 'En plus', languages: 'Langues', interests: "Centres d'intérêt",
  pdf: 'Télécharger le CV (PDF)', present: "aujourd'hui", filter: 'Afficher', all: 'Tous',
  visit: 'Voir le projet en ligne', clientName: 'Client', period: 'Période',
  previous: 'Projet précédent', next: 'Projet suivant', backToProjects: 'Tous les projets',
  email: 'E-mail', phone: 'Téléphone', place: 'Lieu', elsewhere: 'Ailleurs en ligne',
  formName: 'Votre nom', formEmail: 'Votre e-mail', formMessage: 'Votre message', formSend: 'Envoyer le message',
  notFound: 'Page introuvable', notFoundText: "Cette page n'existe pas ou a changé d'adresse.",
  backHome: "Revenir à l'accueil",
  recruiter: {
    cta: 'Me contacter', closing: 'Mon profil correspond à votre recherche ?',
    contact: 'Un poste, une question ? Écrivez-moi.',
  },
  client: {
    cta: 'Parler de votre projet', closing: 'Vous avez un projet en tête ?',
    contact: 'Décrivez votre projet en quelques lignes, je vous réponds.',
  },
};

const en: typeof fr = {
  home: 'Home', career: 'Career', projects: 'Projects', contact: 'Contact', legal: 'Legal notice',
  menu: 'Main menu', skip: 'Skip to content', about: 'About', services: 'What I offer',
  recent: 'Recent experience', allCareer: 'See the full career', selected: 'Selected projects',
  allProjects: 'See all projects', skills: 'Skills', work: 'Experience', volunteer: 'Volunteering',
  education: 'Education', certificates: 'Certificates', awards: 'Awards', publications: 'Publications', more: 'More', languages: 'Languages', interests: 'Interests',
  pdf: 'Download the CV (PDF)', present: 'today', filter: 'Show', all: 'All',
  visit: 'See the project online', clientName: 'Client', period: 'Period',
  previous: 'Previous project', next: 'Next project', backToProjects: 'All projects',
  email: 'Email', phone: 'Phone', place: 'Location', elsewhere: 'Elsewhere online',
  formName: 'Your name', formEmail: 'Your email', formMessage: 'Your message', formSend: 'Send the message',
  notFound: 'Page not found', notFoundText: 'This page does not exist or has moved.',
  backHome: 'Back to the home page',
  recruiter: {
    cta: 'Contact me', closing: 'Does my profile match what you need?',
    contact: 'A position, a question? Write to me.',
  },
  client: {
    cta: 'Discuss your project', closing: 'Do you have a project in mind?',
    contact: 'Describe your project in a few lines and I will answer.',
  },
};

export type Labels = typeof fr;
export const labelsFor = (language: string): Labels => (language.startsWith('en') ? en : fr);
