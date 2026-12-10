import donnees from './iceberg.json';

/**
 * Le grand iceberg : la surface, puis les paliers du plus connu au plus enfoui.
 *
 * ⚠ Ce fichier ne fait que relayer `iceberg.json`. Ne l'édite pas à la main :
 * passe par le panel d'administration (ajoute `#admin` à l'URL du site), puis
 * remplace `iceberg.json` par le fichier qu'il te fait exporter.
 *
 * `surface` :
 *   title    le grand titre
 *   tagline  la phrase sous le titre
 *   images   le carrousel du haut, qui défile tout seul
 *
 * Un palier :
 *   id       identifiant court, sert d'ancre (#palier-<id>) et à la jauge
 *   level    numéro affiché (1 à 7), règle aussi l'obscurité des cartes
 *   depth    profondeur affichée par le compteur, en mètres
 *   accent   couleur bioluminescente du palier
 *   from/to  dégradé de l'eau. Le `to` d'un palier est toujours le `from` du
 *            suivant, pour que la descente reste continue.
 *   image    photo du hublot (facultative : sinon le numéro s'affiche)
 *   items    les entrées
 *
 * Une entrée :
 *   id       identifiant (« entree-1a2b3c4d ») : invisible, il sert aux liens
 *            directs (#entree-…), aux nouveautés et à la fusion des
 *            publications. Le panel le crée tout seul.
 *   title, explanation, puis au choix `media` (images et sons), `links`, et
 *   `event` pour renvoyer vers un iceberg d'événement.
 *   addedBy  qui l'a ajoutée (« Léo ») — facultatif
 *   addedAt  quand (« 2026-03-12 ») — facultatif
 *
 * Les images et les sons se référencent par un chemin (`medias/photo.jpg`, un
 * fichier posé dans `public/medias/`) ou par une URL complète.
 */
export const icebergParDefaut = donnees;

export const surface = donnees.surface;
export const layers = donnees.layers;

export default icebergParDefaut;
