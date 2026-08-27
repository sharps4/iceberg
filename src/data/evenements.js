import donnees from './evenements.json';

/**
 * Les icebergs d'événement : des blocs qui dérivent derrière l'iceberg
 * principal, déjà bien plus bas. On y plonge en cliquant, on en remonte avec le
 * bouton retour.
 *
 * ⚠ Ce fichier ne fait que relayer `evenements.json`. Ne l'édite pas à la main :
 * passe par le panel d'administration (ajoute `#admin` à l'URL du site), puis
 * remplace `evenements.json` par le fichier qu'il te fait exporter.
 *
 * Forme d'un événement :
 *   id       identifiant court et unique (a-z, 0-9, tirets). Sert aussi à relier
 *            une entrée du grand iceberg via `event: '<id>'` dans iceberg.js.
 *   title    nom affiché
 *   date     texte libre sous le titre
 *   caption  la phrase d'accroche
 *   accent   couleur de l'événement, elle colore toute la plongée
 *   from/to  dégradé de l'eau : commence déjà sombre, on est en profondeur
 *   layers   les paliers, mêmes champs que ceux du grand iceberg
 *
 * Les images et les sons se référencent par un chemin (`medias/photo.jpg`, un
 * fichier posé dans `public/medias/`) ou par une URL complète.
 */
export const evenementsParDefaut = donnees;

export default evenementsParDefaut;
