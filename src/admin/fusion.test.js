// La fusion vit côté serveur, hors de src/ : jest sait la charger, pas webpack.
const { fusionner, egal, completerIdentifiants } = require('../../api/_fusion');

const entree = (id, title, extra = {}) => ({ id, title, explanation: '', ...extra });
const palier = (id, items, extra = {}) => ({ id, title: id, depth: 100, items, ...extra });
const iceberg = (layers, surface = { title: 'Surface', images: [{ src: 'a.png' }] }) => ({
  surface,
  layers
});
const titres = (contenu, i = 0) => contenu.layers[i].items.map((e) => e.title);

const BASE = iceberg([
  palier('logo', [entree('e1', 'Un'), entree('e2', 'Deux'), entree('e3', 'Trois')]),
  palier('fond', [entree('e9', 'Neuf')])
]);

test('sans publication entre-temps, le brouillon est publié tel quel', () => {
  const mien = iceberg([palier('logo', [entree('e1', 'Un modifié')]), BASE.layers[1]]);
  expect(fusionner(BASE, mien, BASE)).toEqual(mien);
});

test('deux personnes ajoutent chacune une entrée au même palier : les deux restent', () => {
  const actuel = iceberg([
    palier('logo', [...BASE.layers[0].items, entree('bob', 'Ajout de Bob')]),
    BASE.layers[1]
  ]);
  const mien = iceberg([
    palier('logo', [...BASE.layers[0].items, entree('alice', 'Ajout d’Alice')]),
    BASE.layers[1]
  ]);

  // Bob a publié le premier : son entrée reste devant.
  expect(titres(fusionner(BASE, mien, actuel))).toEqual([
    'Un',
    'Deux',
    'Trois',
    'Ajout de Bob',
    'Ajout d’Alice'
  ]);
});

test('des modifications sur des entrées différentes sont toutes gardées', () => {
  const actuel = iceberg([
    palier('logo', [entree('e1', 'Un'), entree('e2', 'Deux par Bob'), entree('e3', 'Trois')]),
    BASE.layers[1]
  ]);
  const mien = iceberg([
    palier('logo', [entree('e1', 'Un'), entree('e2', 'Deux'), entree('e3', 'Trois par Alice')]),
    BASE.layers[1]
  ]);

  expect(titres(fusionner(BASE, mien, actuel))).toEqual(['Un', 'Deux par Bob', 'Trois par Alice']);
});

test('deux champs différents de la même entrée : les deux restent', () => {
  const actuel = iceberg([
    palier('logo', [entree('e1', 'Un', { explanation: 'Texte de Bob' }), ...BASE.layers[0].items.slice(1)]),
    BASE.layers[1]
  ]);
  const mien = iceberg([
    palier('logo', [entree('e1', 'Titre d’Alice'), ...BASE.layers[0].items.slice(1)]),
    BASE.layers[1]
  ]);

  const resultat = fusionner(BASE, mien, actuel).layers[0].items[0];
  expect(resultat).toEqual({ id: 'e1', title: 'Titre d’Alice', explanation: 'Texte de Bob' });
});

test('le même champ modifié des deux côtés : la dernière publication gagne', () => {
  const actuel = iceberg([
    palier('logo', [entree('e1', 'Version de Bob'), ...BASE.layers[0].items.slice(1)]),
    BASE.layers[1]
  ]);
  const mien = iceberg([
    palier('logo', [entree('e1', 'Version d’Alice'), ...BASE.layers[0].items.slice(1)]),
    BASE.layers[1]
  ]);

  expect(titres(fusionner(BASE, mien, actuel))[0]).toBe('Version d’Alice');
});

test('une suppression d’un côté et une modification ailleurs sont gardées', () => {
  const actuel = iceberg([
    palier('logo', [entree('e1', 'Un'), entree('e2', 'Deux'), entree('e3', 'Trois par Bob')]),
    BASE.layers[1]
  ]);
  const mien = iceberg([palier('logo', [entree('e2', 'Deux'), entree('e3', 'Trois')]), BASE.layers[1]]);

  expect(titres(fusionner(BASE, mien, actuel))).toEqual(['Deux', 'Trois par Bob']);
});

test('une entrée supprimée par l’un et modifiée par l’autre est gardée', () => {
  const actuel = iceberg([palier('logo', BASE.layers[0].items.slice(1)), BASE.layers[1]]);
  const mien = iceberg([
    palier('logo', [entree('e1', 'Un corrigé'), ...BASE.layers[0].items.slice(1)]),
    BASE.layers[1]
  ]);

  expect(titres(fusionner(BASE, mien, actuel))).toEqual(['Un corrigé', 'Deux', 'Trois']);
});

test('un déplacement d’un côté et un ajout de l’autre sont gardés', () => {
  const actuel = iceberg([
    palier('logo', [...BASE.layers[0].items, entree('bob', 'Ajout de Bob')]),
    BASE.layers[1]
  ]);
  const [un, deux, trois] = BASE.layers[0].items;
  const mien = iceberg([palier('logo', [trois, un, deux]), BASE.layers[1]]);

  expect(titres(fusionner(BASE, mien, actuel))).toEqual(['Trois', 'Un', 'Deux', 'Ajout de Bob']);
});

test('une entrée ajoutée puis remontée au milieu garde sa place', () => {
  const [un, deux, trois] = BASE.layers[0].items;
  const actuel = iceberg([palier('logo', [un, entree('bob', 'Ajout de Bob'), deux, trois]), BASE.layers[1]]);
  const mien = iceberg([palier('logo', [un, deux, entree('e3', 'Trois par Alice')]), BASE.layers[1]]);

  expect(titres(fusionner(BASE, mien, actuel))).toEqual(['Un', 'Ajout de Bob', 'Deux', 'Trois par Alice']);
});

test('un palier ajouté par chacun : les deux restent', () => {
  const actuel = iceberg([...BASE.layers, palier('bob', [entree('b1', 'B')])]);
  const mien = iceberg([...BASE.layers, palier('alice', [entree('a1', 'A')])]);

  expect(fusionner(BASE, mien, actuel).layers.map((p) => p.id)).toEqual([
    'logo',
    'fond',
    'bob',
    'alice'
  ]);
});

test('la surface et les paliers se fusionnent indépendamment', () => {
  const actuel = { ...BASE, surface: { ...BASE.surface, tagline: 'Phrase de Bob' } };
  const mien = iceberg([BASE.layers[0], palier('fond', [entree('e9', 'Neuf par Alice')])]);

  const resultat = fusionner(BASE, mien, actuel);
  expect(resultat.surface.tagline).toBe('Phrase de Bob');
  expect(titres(resultat, 1)).toEqual(['Neuf par Alice']);
});

test('événements : deux « nouvel-evenement » différents sont gardés tous les deux', () => {
  const base = [{ id: 'lan', title: 'LAN', layers: [] }];
  const actuel = [...base, { id: 'nouvel-evenement', title: 'Celui de Bob', layers: [] }];
  const mien = [...base, { id: 'nouvel-evenement', title: 'Celui d’Alice', layers: [] }];

  expect(fusionner(base, mien, actuel)).toEqual([
    { id: 'lan', title: 'LAN', layers: [] },
    { id: 'nouvel-evenement', title: 'Celui de Bob', layers: [] },
    { id: 'nouvel-evenement-2', title: 'Celui d’Alice', layers: [] }
  ]);
});

test('rien de modifié dans le brouillon : la version en ligne reste intacte', () => {
  const actuel = iceberg([palier('logo', [entree('e1', 'Changé par Bob')]), BASE.layers[1]]);
  expect(fusionner(BASE, BASE, actuel)).toEqual(actuel);
});

test('les listes sans id (carrousel, médias) se remplacent d’un bloc', () => {
  const actuel = { ...BASE, surface: { ...BASE.surface, images: [{ src: 'bob.png' }] } };
  const mien = { ...BASE, surface: { ...BASE.surface, images: [{ src: 'alice.png' }] } };

  expect(fusionner(BASE, mien, actuel).surface.images).toEqual([{ src: 'alice.png' }]);
});

test('egal ignore l’ordre des clés', () => {
  expect(egal({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 })).toBe(true);
  expect(egal({ a: 1 }, { a: 2 })).toBe(false);
  expect(egal([1, 2], [2, 1])).toBe(false);
});

test('completerIdentifiants donne un id aux entrées qui n’en ont pas, sans toucher aux autres', () => {
  const contenu = iceberg([
    palier('logo', [entree('e1', 'Un'), { title: 'Sans id' }, entree('e1', 'Doublon')])
  ]);
  const complete = completerIdentifiants(contenu);
  const [a, b, c] = complete.layers[0].items;

  expect(a).toEqual(entree('e1', 'Un'));
  expect(b.id).toMatch(/^entree-[0-9a-f]{8}$/);
  expect(Object.keys(b)[0]).toBe('id');
  expect(c.id).not.toBe('e1');
  expect(c.title).toBe('Doublon');
  // L'original n'est pas modifié.
  expect(contenu.layers[0].items[1]).toEqual({ title: 'Sans id' });

  const evenements = completerIdentifiants([{ id: 'lan', layers: [palier('p', [{ title: 'X' }])] }]);
  expect(evenements[0].layers[0].items[0].id).toMatch(/^entree-/);
});
