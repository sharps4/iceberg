import fond3 from '../images/Capture_decran_2023-05-25_110636.png';
import fond4 from '../images/leo-ceo.png';
import fond5 from '../images/leplusbg.png';
import fond6 from '../images/RAZZOK_Yanis.png';
import fond7 from '../images/darkchrichri.jpg';
import fond8 from '../images/ah-oui.png';

/**
 * Les icebergs d'événement : des blocs qui dérivent derrière l'iceberg
 * principal, déjà bien plus bas. On y plonge en cliquant, on en remonte avec le
 * bouton retour.
 *
 * Un événement se déclare exactement comme le grand iceberg, avec en plus :
 *   id        identifiant court, sert à relier une entrée à son iceberg
 *   date      texte libre affiché sous le titre
 *   accent    couleur de l'événement (elle colore la plongée entière)
 *   from/to   dégradé de l'eau : commence déjà sombre, on est en profondeur
 *   image     visuel de l'événement
 *
 * Pour qu'une entrée du grand iceberg renvoie vers son événement, ajoute-lui
 * `event: '<id>'` dans src/data/iceberg.js. La carte affiche alors une pastille
 * iceberg, et sa fiche un bouton de plongée.
 *
 * ⚠ Les deux événements ci-dessous sont des EXEMPLES complets, à remplacer.
 */
export const evenements = [
  {
    id: 'lan-valo',
    title: 'LAN Valo',
    date: 'Mars 2024',
    caption: "Vingt-quatre heures. Personne n'en est ressorti indemne.",
    accent: '#4ce0b3',
    image: fond6,
    from: '#062a45',
    to: '#010509',
    layers: [
      {
        id: 'lan-surface',
        level: 1,
        depth: 2400,
        title: "Ce qu'on raconte",
        caption: 'La version officielle, celle des stories.',
        image: fond6,
        accent: '#4ce0b3',
        from: '#062a45',
        to: '#04203a',
        items: [
          { title: 'Le roster de dernière minute', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'La pizza à 3 h', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le score final', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'La photo de groupe', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." }
        ]
      },
      {
        id: 'lan-milieu',
        level: 4,
        depth: 5200,
        title: "Ce qui s'est passé",
        caption: 'La version des gens qui étaient encore réveillés.',
        image: fond5,
        accent: '#3fd0c6',
        from: '#04203a',
        to: '#021325',
        items: [
          { title: 'Le crash du serveur', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le mode spectateur', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'La rage-quit de 4 h 12', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le pari perdu', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: "L'onduleur débranché", explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." }
        ]
      },
      {
        id: 'lan-fond',
        level: 7,
        depth: 9100,
        title: 'Ce qui reste enterré',
        caption: 'Aucune capture. Aucun témoin fiable.',
        image: fond8,
        accent: '#7cf5c4',
        from: '#021325',
        to: '#010509',
        items: [
          { title: 'La conversation du parking', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le fichier supprimé', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'La revanche annoncée', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." }
        ]
      }
    ]
  },
  {
    id: 'hackathon-2024',
    title: 'Hackathon 2024',
    date: 'Novembre 2024',
    caption: '48 heures, un pitch, et beaucoup de café.',
    accent: '#ffb347',
    image: fond4,
    from: '#08243d',
    to: '#0a0604',
    layers: [
      {
        id: 'hack-pitch',
        level: 2,
        depth: 3100,
        title: 'Le pitch',
        caption: 'Tout paraissait encore faisable.',
        image: fond4,
        accent: '#ffb347',
        from: '#08243d',
        to: '#06192c',
        items: [
          { title: 'Le pitch de 90 secondes', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le nom de projet trouvé en 10 s', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le tableau blanc', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: "L'estimation de la charge", explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." }
        ]
      },
      {
        id: 'hack-nuit',
        level: 5,
        depth: 6400,
        title: 'La nuit blanche',
        caption: 'Le moment où le projet a changé trois fois de direction.',
        image: fond3,
        accent: '#ff9d4d',
        from: '#06192c',
        to: '#160d12',
        items: [
          { title: 'Le repo créé à 2 h du matin', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le café numéro 11', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le merge conflict de trop', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le pivot de 4 h', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'La branche jamais poussée', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." }
        ]
      },
      {
        id: 'hack-rendu',
        level: 7,
        depth: 9800,
        title: 'Le rendu',
        caption: 'On ne reparlera jamais de la démo.',
        image: fond7,
        accent: '#ff6b5e',
        from: '#160d12',
        to: '#0a0604',
        items: [
          { title: 'La démo qui ne compile pas', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le plan B en captures d’écran', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'La question du jury', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." },
          { title: 'Le prix consolation', explanation: "Exemple — remplace ce texte par ce qui s'est vraiment passé." }
        ]
      }
    ]
  }
];

/** Retrouve un iceberg d'événement par son id. */
export function findEvenement(id) {
  return evenements.find((evenement) => evenement.id === id) || null;
}
