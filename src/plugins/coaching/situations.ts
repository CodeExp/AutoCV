export interface Situation {
  id: string;
  title: string;
  scene: string;
  choices: { text: string; outcome: string; advised?: boolean }[];
  remember: string;
}

/** First weeks at work. Each reaction shows its consequence; none is punished. */
export const situations: Situation[] = [
  {
    id: 'consigne', title: 'La consigne floue',
    scene: "Deuxième jour. On vous dit : « Tu t'occupes du stock ? » puis la personne part en réunion. Vous ne savez pas ce qu'elle attend.",
    choices: [
      { text: "Je commence comme je le sens, je ne veux pas déranger.", outcome: "Deux heures plus tard, vous apprenez qu'il s'agissait seulement de le compter. Il faut tout remettre en place." },
      { text: "J'attends son retour sans rien faire.", outcome: "Personne ne vous en veut, mais la matinée est perdue et vous l'avez trouvée longue." },
      { text: 'Je demande à un collègue ce que « s\'occuper du stock » veut dire ici.', outcome: "Il vous montre en trois minutes. Vous avez aussi trouvé une personne à qui poser vos questions.", advised: true },
    ],
    remember: 'Reformuler évite la plupart des malentendus : « Si je comprends bien, je compte et je note les manques, c\'est ça ? »',
  },
  {
    id: 'erreur', title: 'Votre première erreur',
    scene: "Vous venez d'envoyer un document au mauvais client. Personne ne l'a encore remarqué.",
    choices: [
      { text: 'Je préviens tout de suite ma ou mon responsable, avec une solution à proposer.', outcome: "Ce n'est pas agréable, mais un message part dans les dix minutes et l'affaire s'arrête là. On sait que l'on peut compter sur vous.", advised: true },
      { text: "J'espère que cela passera inaperçu.", outcome: "Le client appelle le lendemain. L'erreur était petite, le silence l'a rendue plus grosse." },
      { text: 'Je règle seul le problème avec le client, sans en parler.', outcome: "Le client est rassuré, mais votre responsable l'apprend par lui et se demande ce qu'il ignore encore." },
    ],
    remember: 'Trois phrases suffisent : ce qui s\'est passé, ce que cela entraîne, ce que vous proposez.',
  },
  {
    id: 'retard', title: 'Le bus ne viendra pas',
    scene: "7 h 40, votre bus est annulé. Vous serez en retard d'au moins vingt minutes.",
    choices: [
      { text: "Je me dépêche et je m'excuserai en arrivant.", outcome: "Vos collègues ont commencé sans savoir s'il fallait vous remplacer." },
      { text: "J'appelle maintenant, avec une heure d'arrivée réaliste.", outcome: "L'équipe s'organise. À votre arrivée, on vous demande seulement si la route a été pénible.", advised: true },
      { text: "J'envoie un message à un collègue pour qu'il transmette.", outcome: "Il était déjà au travail, téléphone au vestiaire. Le message a été lu à midi." },
    ],
    remember: 'Dès le premier jour, notez le numéro à appeler en cas de retard ou d\'absence, et la façon de prévenir qui est attendue.',
  },
  {
    id: 'surcharge', title: 'Trop de choses à la fois',
    scene: 'Trois personnes vous ont chacune confié une tâche « urgente ». Vous ne pourrez pas toutes les finir ce soir.',
    choices: [
      { text: 'Je reste tard pour tout finir.', outcome: "Vous y arrivez, avec deux erreurs dues à la fatigue. Et demain, on vous croira capable d'en faire autant." },
      { text: 'Je fais la première et je verrai bien.', outcome: 'La troisième était la seule qui comptait vraiment pour ce soir.' },
      { text: 'Je liste les trois tâches et je demande laquelle passe en premier.', outcome: "La réponse tombe en une minute : une ce soir, une demain, et la dernière peut attendre lundi.", advised: true },
    ],
    remember: 'Demander un ordre de priorité, c\'est aider à décider. Ce n\'est pas avouer une faiblesse.',
  },
  {
    id: 'desaccord', title: 'Un désaccord avec un collègue',
    scene: "Un collègue refait systématiquement votre travail sans vous le dire. Cela vous blesse.",
    choices: [
      { text: "Je lui en parle à l'écart : « J'ai vu que tu avais repris mon travail. Qu'est-ce qui n'allait pas ? »", outcome: "Il suivait une règle que personne ne vous avait donnée. Il vous l'explique, et cesse de repasser derrière vous.", advised: true },
      { text: "J'en parle aux autres pendant la pause.", outcome: "Cela soulage sur le moment. Puis cela lui revient, déformé." },
      { text: 'Je ne dis rien.', outcome: 'Rien ne change, et vous venez travailler avec un peu moins d\'envie chaque semaine.' },
    ],
    remember: 'Partez du fait, dites son effet sur vous, puis posez une question. Si cela ne suffit pas, votre responsable peut aider.',
  },
  {
    id: 'critique', title: 'Une remarque sur votre travail',
    scene: "Votre responsable vous dit : « C'est trop lent. » Vous pensiez bien faire.",
    choices: [
      { text: "J'explique pourquoi ce n'est pas ma faute.", outcome: "Vous avez peut-être raison, mais la conversation porte maintenant sur vos raisons, plus sur la solution." },
      { text: "Je demande à quel moment je perds du temps, et quel rythme est attendu.", outcome: "Vous découvrez que vous vérifiez deux fois une étape déjà contrôlée ailleurs. Vous gagnez une demi-heure par jour.", advised: true },
      { text: 'Je dis « d\'accord » et je me tais.', outcome: "Vous accélérez au hasard, sans savoir ce qui était attendu." },
    ],
    remember: 'Une remarque floue devient utile dès que vous demandez un exemple. Vous pouvez aussi demander à en reparler plus tard.',
  },
  {
    id: 'soir', title: 'Le message de 21 heures',
    scene: "Un message professionnel arrive sur votre téléphone, un soir de repos. Rien n'indique une urgence.",
    choices: [
      { text: 'Je réponds aussitôt, pour montrer ma motivation.', outcome: "On vous remercie. La semaine suivante, trois messages arrivent le soir." },
      { text: "Je réponds le lendemain matin, et je demande comment l'équipe gère les urgences.", outcome: "On vous explique qu'en cas d'urgence, on appelle. Les messages du soir peuvent attendre.", advised: true },
      { text: 'Je réponds sèchement que je ne travaille pas.', outcome: "Vous avez le droit de vous reposer, mais la personne écrivait seulement pour ne pas oublier." },
    ],
    remember: "En France, le droit à la déconnexion protège vos temps de repos. Les règles précises dépendent de l'entreprise : demandez-les.",
  },
  {
    id: 'pause', title: 'La pause de midi',
    scene: "Premier midi. Un groupe part déjeuner. On ne vous a rien proposé, sans doute par oubli.",
    choices: [
      { text: 'Je demande : « Vous allez où ? Je peux me joindre à vous ? »', outcome: 'On vous fait une place, et vous apprenez trois prénoms et la machine à café à éviter.', advised: true },
      { text: "Je mange seul ou seule aujourd'hui, et je proposerai demain.", outcome: "C'est très bien aussi. Le premier jour fatigue, et demain vous aurez plus d'énergie.", advised: true },
      { text: "Je me dis que l'on ne veut pas de moi.", outcome: "Le lendemain, une collègue s'excuse : chacun croyait qu'un autre vous avait prévenu." },
    ],
    remember: 'Les liens se font souvent dans les petits moments, à votre rythme. Un « bonjour » à chaque personne est déjà beaucoup.',
  },
  {
    id: 'propos', title: 'Une « blague » qui n\'en est pas une',
    scene: "Un collègue fait régulièrement des remarques sur votre corps ou vos origines. Il ajoute : « C'est pour rire. »",
    choices: [
      { text: 'Je le supporte, je viens d\'arriver.', outcome: "Les remarques continuent. Ce n'est pas à vous de vous y habituer, et l'ancienneté n'y change rien." },
      { text: "Je note les dates, les mots et les témoins, et j'en parle à une personne de confiance.", outcome: "Vous n'êtes plus seul ou seule avec cela, et vos notes aideront si vous décidez de le signaler.", advised: true },
      { text: "Je lui dis clairement d'arrêter, si je me sens en sécurité pour le faire.", outcome: "Il sait maintenant que ce n'est pas drôle. Gardez tout de même une trace, au cas où il recommencerait.", advised: true },
    ],
    remember: "Vous n'y êtes pour rien. Responsable, ressources humaines, représentants du personnel, médecine du travail et inspection du travail peuvent vous aider. En France, le Défenseur des droits reçoit gratuitement les signalements de discrimination.",
  },
  {
    id: 'essai', title: "La période d'essai",
    scene: "Après un mois, vous ne savez pas si l'on est content de vous, et vous hésitez vous-même.",
    choices: [
      { text: "J'attends la fin de la période d'essai pour savoir.", outcome: "Vous passez des semaines à deviner, alors qu'il restait du temps pour ajuster." },
      { text: 'Je demande un point de quinze minutes : ce qui va, ce qui manque, et mes propres doutes.', outcome: "Deux points à corriger, trois compliments, et une tâche qui vous plaît davantage. Vous savez où vous en êtes.", advised: true },
      { text: "Je pars sans prévenir, ce n'est qu'un essai.", outcome: "L'équipe vous cherche. Vous pouviez partir, mais un délai était prévu pour prévenir." },
    ],
    remember: "La période d'essai sert aussi à vous. En France, vous pouvez y mettre fin en prévenant 48 heures avant, ou 24 heures si vous êtes là depuis moins de huit jours. Votre contrat ou votre convention collective peut le préciser.",
  },
];
