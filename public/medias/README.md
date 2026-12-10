# Médias

Toutes les images et tous les sons du site vivent ici : les portraits des
paliers, les photos du carrousel du haut, les pièces à conviction des fiches.
Le contenu de ce dossier est copié tel quel dans le build.

## Ajouter un média

Dans le panel d'administration (ajoute `#admin` à l'URL du site) :

- **Une image** : glisse-la sur la zone « Glisse des images ici » d'une entrée
  ou du carrousel, ou clique dessus pour la choisir sur l'appareil (la
  galerie, sur téléphone).
- **Un son** : pareil, sur la zone « Glisse des sons ici » d'une entrée. Son
  titre est prérempli d'après le nom du fichier : pense à le relire.
- Pour **remplacer** une image ou un son, glisse le nouveau fichier sur son
  champ, ou clique sur « Choisir » à côté.

Le fichier est déposé ici par le serveur (`api/media.js`), sous un nom du
genre `medias/photo-de-leo-3f2a9c1b.webp`. Les images sont d'abord réduites
à 1600 px de côté et compressées dans le navigateur ; les sons partent tels
quels (3 Mo au maximum, soit environ 3 minutes de mp3). Le fichier est en
ligne au déploiement suivant, environ une minute après ; l'aperçu, lui,
s'affiche tout de suite. Pense ensuite à publier l'entrée qui s'en sert.

À la main, sans le panel : dépose le fichier ici (compressé, voir plus bas),
puis colle son chemin court dans le champ voulu : `medias/ton-fichier.jpg`.
Un aperçu s'affiche sous le champ — image ou lecteur audio. S'il reste vide,
c'est que le chemin est faux.

Tu peux aussi coller une **URL complète** (`https://…`) si le fichier est
hébergé ailleurs.

## Écrire les chemins à la main

Si tu préfères éditer `src/data/iceberg.json` ou `src/data/evenements.json`
directement :

```json
{
  "title": "Le vélo",
  "explanation": "Le contexte, avec un lien [vers la preuve](https://exemple.fr) et une URL collée en clair : https://exemple.fr/autre",
  "media": [
    { "type": "image", "src": "medias/velo.jpg", "caption": "Le vélo, 3 min avant" },
    { "type": "audio", "src": "medias/cri.mp3", "title": "Le cri de Nico" }
  ],
  "links": [{ "label": "Le thread Discord", "url": "https://discord.com/..." }]
}
```

- Les liens dans `explanation` sont cliquables automatiquement, qu'ils soient
  écrits `[texte](https://…)` ou collés en clair. Seuls `http` et `https` sont
  acceptés.
- `media` accepte `type: "image"` (jpg, png, webp, gif) et `type: "audio"`
  (mp3, ogg, wav, m4a). L'ordre n'a pas d'importance : les images sont
  regroupées entre elles, les sons aussi.
- Les cartes affichent automatiquement une pastille image / son / lien.

## Formats et poids

Les fichiers déposés à la main sont servis tels quels : compresse-les avant.
Repère : image < 400 Ko (webp de préférence), son < 1 Mo (mp3 128 kbps).

`sonar.wav` est un fichier d'exemple. Tu peux le supprimer une fois que tu as
mis tes vrais sons — pense à retirer l'entrée qui l'utilise dans
`src/data/iceberg.json`.
