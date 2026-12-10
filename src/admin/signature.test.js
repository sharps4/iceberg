// La signature vit côté serveur, hors de src/ : jest sait la charger, pas webpack.
const { signerEntrees, aujourdhuiAParis } = require('../../api/_signature');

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

  const items = signerEntrees(contenu, base, 'Léo', DATE).layers[0].items;

  expect(items[0]).toEqual({ id: 'vieux', title: 'Déjà publiée' });
  expect(items[1]).toMatchObject({ addedBy: 'Léo', addedAt: DATE });
  expect(items[2]).toMatchObject({ addedBy: 'Léo', addedAt: '2026-12-01' });
  expect(items[3]).toMatchObject({ addedBy: 'Sam', addedAt: '2026-11-30' });
});

test('une entrée pas encore signée prend la signature quand on la remplit', () => {
  const publie = {
    layers: [
      {
        items: [
          { id: 'vide', title: '~7000€/an', explanation: 'Texte d’exemple' },
          { id: 'datee', title: '300 cv', explanation: 'Les SOIT DISANT 300 CV ', addedAt: '2026-12-10' },
          { id: 'signee', title: 'Signée', explanation: 'v1', addedBy: 'Sam', addedAt: '2026-11-30' },
          { id: 'intacte', title: 'Pas touchée', explanation: '' }
        ]
      }
    ]
  };
  const brouillon = {
    layers: [
      {
        items: [
          { id: 'vide', title: '~7000€/an', explanation: 'Le prix de l’école' },
          { id: 'datee', title: '300 cv', explanation: 'Les SOIT DISANT 300 CV', addedAt: '2026-12-10' },
          { id: 'signee', title: 'Signée', explanation: 'v2', addedBy: 'Sam', addedAt: '2026-11-30' },
          { explanation: '', title: 'Pas touchée', id: 'intacte' } // clés dans un autre ordre
        ]
      }
    ]
  };

  const [vide, datee, signee, intacte] = signerEntrees(brouillon, publie, 'Adrian', DATE).layers[0].items;

  expect(vide).toMatchObject({ addedBy: 'Adrian', addedAt: DATE });
  expect(datee).toMatchObject({ addedBy: 'Adrian', addedAt: '2026-12-10' });
  expect(signee).toMatchObject({ addedBy: 'Sam', addedAt: '2026-11-30' });
  expect(intacte).not.toHaveProperty('addedBy');
});

test('marche aussi pour les icebergs d’événement', () => {
  const avant = [{ id: 'lan', layers: [{ id: 'l', items: [{ id: 'a' }] }] }];
  const apres = [
    { id: 'lan', layers: [{ id: 'l', items: [{ id: 'a' }, { id: 'b' }] }] },
    { id: 'ski', layers: [{ id: 's', items: [{ id: 'c' }] }] }
  ];

  const signe = signerEntrees(apres, avant, 'Léo', DATE);
  expect(signe[0].layers[0].items[0]).toEqual({ id: 'a' });
  expect(signe[0].layers[0].items[1]).toMatchObject({ addedBy: 'Léo' });
  expect(signe[1].layers[0].items[0]).toMatchObject({ addedBy: 'Léo', addedAt: DATE });
});

test('sans version de départ ni prénom, rien n’est signé', () => {
  const contenu = { layers: [{ items: [{ id: 'x' }] }] };
  expect(signerEntrees(contenu, null, 'Léo')).toBe(contenu);
  expect(signerEntrees(contenu, base, '')).toBe(contenu);
});

test('la date est celle de Paris, pas celle du serveur en UTC', () => {
  expect(aujourdhuiAParis(new Date('2026-12-10T23:30:00Z'))).toBe('2026-12-11');
  expect(aujourdhuiAParis(new Date('2026-07-01T21:59:00Z'))).toBe('2026-07-01');
  expect(aujourdhuiAParis(new Date('2026-07-01T22:00:00Z'))).toBe('2026-07-02');
});
