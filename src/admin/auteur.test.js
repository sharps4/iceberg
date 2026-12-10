import { signerAjouts, enregistrerPrenom, lirePrenom, aujourdhui } from './auteur';

const DATE = '2026-12-10';

const base = {
  surface: {},
  layers: [{ id: 'p', items: [{ id: 'vieux', title: 'Déjà publiée' }] }]
};

test('signe les entrées ajoutées, pas celles déjà publiées', () => {
  const contenu = {
    surface: {},
    layers: [
      {
        id: 'p',
        items: [
          { id: 'vieux', title: 'Déjà publiée' },
          { id: 'neuf', title: 'Ajoutée' },
          { id: 'date', title: 'Avec sa date', addedAt: '2026-12-01' },
          { id: 'signee', title: 'Déjà signée', addedBy: 'Sam', addedAt: '2026-11-30' }
        ]
      }
    ]
  };

  const items = signerAjouts(contenu, base, 'Léo', DATE).layers[0].items;

  expect(items[0]).toEqual({ id: 'vieux', title: 'Déjà publiée' });
  expect(items[1]).toMatchObject({ addedBy: 'Léo', addedAt: DATE });
  expect(items[2]).toMatchObject({ addedBy: 'Léo', addedAt: '2026-12-01' });
  expect(items[3]).toMatchObject({ addedBy: 'Sam', addedAt: '2026-11-30' });
});

test('marche aussi pour les icebergs d’événement', () => {
  const avant = [{ id: 'lan', layers: [{ id: 'l', items: [{ id: 'a' }] }] }];
  const apres = [
    { id: 'lan', layers: [{ id: 'l', items: [{ id: 'a' }, { id: 'b' }] }] },
    { id: 'ski', layers: [{ id: 's', items: [{ id: 'c' }] }] }
  ];

  const signe = signerAjouts(apres, avant, 'Léo', DATE);
  expect(signe[0].layers[0].items[0]).toEqual({ id: 'a' });
  expect(signe[0].layers[0].items[1]).toMatchObject({ addedBy: 'Léo' });
  expect(signe[1].layers[0].items[0]).toMatchObject({ addedBy: 'Léo', addedAt: DATE });
});

test('sans version de départ ni prénom, rien n’est signé', () => {
  const contenu = { layers: [{ items: [{ id: 'x' }] }] };
  expect(signerAjouts(contenu, null, 'Léo')).toBe(contenu);
  expect(signerAjouts(contenu, base, '')).toBe(contenu);
});

test('le prénom est nettoyé et jamais enregistré vide', () => {
  window.localStorage.clear();
  expect(enregistrerPrenom('  Léo   Martin ')).toBe('Léo Martin');
  expect(lirePrenom()).toBe('Léo Martin');
  enregistrerPrenom('   ');
  expect(lirePrenom()).toBe('');
});

test('la date du jour est en heure locale', () => {
  expect(aujourdhui(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
});
