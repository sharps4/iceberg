import fond1 from '../images/screenlegendaire.png';
import fond2 from '../images/logo-lamanoche.jpg';
import fond3 from '../images/Capture_decran_2023-05-25_110636.png';
import fond4 from '../images/leo-ceo.png';
import fond5 from '../images/leplusbg.png';
import fond6 from '../images/RAZZOK_Yanis.png';
import fond7 from '../images/darkchrichri.jpg';
import fond8 from '../images/ah-oui.png';
// Image utilisée par l'entrée d'exemple du Logo-Tier — à retirer avec elle.
import exemple from '../images/screenlegendaire.png';

/**
 * Le sommet de l'iceberg : ce que tout le monde voit depuis la surface.
 */
export const surface = {
  id: 'surface',
  title: 'Iceberg de La Manu',
  tagline: "Ce que tout le monde voit n'est que la partie émergée.",

  // Le carrousel du haut. Il défile tout seul : ajoute autant d'images que tu
  // veux, l'ordre d'affichage est celui de la liste.
  // Deux écritures acceptées :
  //   monImage                              -> légende « pièce à conviction n°X »
  //   { src: monImage, caption: 'Ma légende' }
  // `src` accepte aussi 'medias/photo.jpg' (dossier public/) ou une URL complète.
  images: [
    { src: fond1, caption: 'pièce à conviction n°1' },
    { src: fond3, caption: 'pièce à conviction n°2' }
  ]
};

/**
 * Les paliers, du plus connu au plus enfoui.
 *  - `depth`    : profondeur affichée par le compteur (en mètres).
 *  - `accent`   : couleur bioluminescente du palier.
 *  - `from`/`to`: dégradé de l'eau. Le `to` d'un palier est toujours le `from`
 *                 du suivant pour que la descente reste continue.
 *
 * Chaque entrée d'un palier :
 *   {
 *     title: 'Le vélo',
 *     explanation: "Texte. Les liens [écrits comme ça](https://…) ou collés en
 *                   clair https://… deviennent cliquables tout seuls.",
 *     media: [                                            // facultatif
 *       { type: 'image', src: 'medias/velo.jpg', caption: 'Légende' },
 *       { type: 'audio', src: 'medias/cri.mp3', title: 'Le cri de Nico' }
 *     ],
 *     links: [{ label: 'Le thread', url: 'https://…' }]    // facultatif
 *   }
 *
 * `src` : soit un fichier déposé dans `public/medias/` (voir le README qui s'y
 * trouve), soit une URL complète, soit une image importée en haut de ce fichier.
 */
export const layers = [
  {
    id: 'logo',
    level: 1,
    depth: 40,
    title: 'Logo-Tier',
    caption: "On en parle encore au réveil.",
    image: fond2,
    accent: '#7fe3ff',
    from: '#2f9dc4',
    to: '#1c7ba6',
    items: [
      {
        // ---- ENTRÉE D'EXEMPLE : montre image + son + liens. À remplacer. ----
        title: '300 cv de clémentine',
        explanation:
          "Le crash du jeu vidéo de 1983 causé en partie par E.T. sur Atari. " +
          "Un lien s'écrit [comme ceci](https://fr.wikipedia.org/wiki/Krach_du_jeu_vidéo_de_1983), " +
          "et une URL collée en clair devient cliquable aussi : https://www.atari.com",
        media: [
          { type: 'image', src: exemple, caption: "Légende de l'image" },
          { type: 'audio', src: 'medias/sonar.wav', title: 'Ping sonar (son de démo)' }
        ],
        links: [{ label: 'Un lien en pastille', url: 'https://fr.wikipedia.org' }]
      },
      { title: '~7000€/an', explanation: "La fermeture soudaine de Telltale Games en 2018." },
      { title: "B2 et Christophe bloqué dans l'ascenseur", explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Léo hackathon', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'GT3RS de Léo', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Les micro-ondes', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Axel secouriste', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Départ Seb & Fred', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Changement de direction', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Greenoco', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Civ6', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Interdiction trottoir', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Samy', explanation: "15 ans de développement pour un échec retentissant." },
    ]
  },
  {
    id: 'nico',
    level: 2,
    depth: 180,
    title: 'Nico-Tier',
    caption: "La lumière commence à manquer.",
    image: fond3,
    accent: '#6fd7f0',
    from: '#1c7ba6',
    to: '#125d8c',
    items: [
      { title: 'Morning lives foireux', explanation: "Ghost Recon Frontline a été annulé après sa bêta en raison des retours très négatifs des joueurs." },
      { title: 'PNJs', explanation: "Microsoft rachète Activision-Blizzard, Sony rachète Bungie, et de nombreuses acquisitions dans l'industrie." },
      { title: 'Push github de Théophile', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Clash Léo/PA', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'N**** Deluxe', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: '@nicolombien', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Nouveaux B1', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Les ligaments', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Codeurs en Seine', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      // `event` relie l'entrée à son iceberg dans src/data/evenements.js.
      { title: 'LAN Valo', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination.", event: 'lan-valo' },
      { title: 'Le vélo', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Notes PIC', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Chier à la gueule', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Prime Danemark', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Marraine Seafrigo', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." }
    ]
  },
  {
    id: 'leo',
    level: 3,
    depth: 620,
    title: 'Léo-Tier',
    caption: "Zone crépusculaire.",
    image: fond4,
    accent: '#5ec8e8',
    from: '#125d8c',
    to: '#0c4370',
    items: [
      { title: 'Fil rouge BlindUp', explanation: "Le départ controversé de Hideo Kojima de Konami en 2015." },
      { title: 'La Manu Esport/Stream', explanation: "Le lancement catastrophique de Cyberpunk 2077 et ses conséquences." },
      { title: 'Clash Adrian/PA', explanation: "Le développement sans fin de Star Citizen et ses 400M$ de budget." },
      { title: 'Backdoor pc', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Date trottoir', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Les mails', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Spectra', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Koumbaya malo', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Hydratation de fonction', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Bouliste', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Contrat Porsche', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Kahoot frauduleux', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Hackaton 2024', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination.", event: 'hackathon-2024' }
    ]
  },
  {
    id: 'pa',
    level: 4,
    depth: 1500,
    title: 'PA-Tier',
    caption: "Plus aucun rayon de soleil.",
    image: fond5,
    accent: '#7ab6ff',
    from: '#0c4370',
    to: '#082d52',
    items: [
      { title: 'Clash Clément/Yanis', explanation: "Le crash du jeu vidéo de 1983 causé en partie par E.T. sur Atari." },
      { title: 'Liste Fusée', explanation: "La fermeture soudaine de Telltale Games en 2018." },
      { title: 'Diarrhée', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'La cave de Christophe', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Le costard', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Fan fictions', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: '-2300€', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'DBCOM', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Analyste KCORP', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Le ruiné du casino', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: '9/11 simulator', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Nico/Chloé/Clémentine', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Daronne de clément / Femme de christophe', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." }
    ]
  },
  {
    id: 'yanis',
    level: 5,
    depth: 3800,
    title: 'Yanis-Tier',
    caption: "Plaine abyssale.",
    image: fond6,
    accent: '#9d8cff',
    from: '#082d52',
    to: '#051a33',
    items: [
      { title: 'Le SDF multi-quartier', explanation: "Le crash du jeu vidéo de 1983 causé en partie par E.T. sur Atari." },
      { title: 'Yacine Diabi', explanation: "La fermeture soudaine de Telltale Games en 2018." },
      { title: 'Seb trash Nico', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Bismillah', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Thomas-096', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Maths à La Manu', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Reels', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'CAF', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Princesse', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Roster Valorant', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'La mère de Matt et Edouard Philippe', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Meilleur élément de LaManu', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Fléchettes', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
    ]
  },
  {
    id: 'christophe',
    level: 6,
    depth: 7200,
    title: 'Christophe-Tier',
    caption: "Fosse. Personne ne descend ici.",
    image: fond7,
    accent: '#c56cff',
    from: '#051a33',
    to: '#030d1c',
    items: [
      { title: 'Clash Adrian/PA', explanation: "Le crash du jeu vidéo de 1983 causé en partie par E.T. sur Atari." },
      { title: 'Léo veut pécho la dirlo', explanation: "La fermeture soudaine de Telltale Games en 2018." },
      { title: 'Harcèlement', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Le père de Yanis', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Linkedin Chloé', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Nico Halloween', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Nièce de Poutine', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Antoine', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Sponso Bumbl', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Léo', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Soirée Démon', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
    ]
  },
  {
    id: 'darknico',
    level: 7,
    depth: 10994,
    title: 'DarkNico-Tier',
    caption: "Le fond. On ne remonte pas.",
    image: fond8,
    accent: '#ff4d6d',
    from: '#030d1c',
    to: '#01050c',
    items: [
      { title: 'Salvator x PerchanceAI', explanation: "Le crash du jeu vidéo de 1983 causé en partie par E.T. sur Atari." },
      { title: 'Takehiko', explanation: "La fermeture soudaine de Telltale Games en 2018." },
      { title: 'Théophile', explanation: "15 ans de développement pour un échec retentissant." },
      { title: 'Python sur papier', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: "L'odeur", explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Etoile noire', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Cours de collage', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: "L'accent", explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Calixte', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'A bat les j****', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Isis', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Le specimen', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Passage dans le bureau', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
      { title: 'Nathan LA PORTE', explanation: "Activision-Blizzard fait face à des accusations de harcèlement et de discrimination." },
    ]
  }
];
