# Médias

Dépose ici les images et les sons à afficher dans les fiches de l'iceberg.
Tout ce qui est dans ce dossier est copié tel quel dans le build.

Ensuite, dans `src/data/iceberg.js`, référence le fichier par son chemin court :

```js
{
  title: 'Le vélo',
  explanation:
    "Le contexte, avec un lien [vers la preuve](https://exemple.fr/thread) " +
    "et une URL collée en clair : https://exemple.fr/autre",
  media: [
    { type: 'image', src: 'medias/velo.jpg', caption: 'Le vélo, 3 minutes avant' },
    { type: 'audio', src: 'medias/cri.mp3', title: 'Le cri de Nico' }
  ],
  links: [
    { label: 'Le thread Discord', url: 'https://discord.com/...' }
  ]
}
```

- `explanation` : les liens écrits `[texte](https://…)` ou collés en clair sont
  cliquables automatiquement. Seuls `http` et `https` sont acceptés.
- `media` : `type: 'image'` (jpg, png, webp, gif) ou `type: 'audio'`
  (mp3, ogg, wav, m4a). L'ordre n'a pas d'importance, les images sont groupées
  et les sons aussi.
- `links` : liens supplémentaires affichés en pastilles sous la fiche.
- `src` accepte aussi une URL complète (`https://…`) si le fichier est hébergé
  ailleurs.

Les cartes affichent automatiquement une pastille image / son / lien quand
l'entrée contient quelque chose.

## Formats et poids

Les fichiers sont servis tels quels : compresse-les avant de les déposer.
Repère : image < 400 Ko (webp de préférence), son < 1 Mo (mp3 128 kbps).

`sonar.wav` est un fichier d'exemple, tu peux le supprimer une fois que tu as
mis tes vrais sons (pense à retirer l'entrée qui l'utilise dans
`src/data/iceberg.js`).
