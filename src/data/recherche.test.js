import { normaliser, rechercher, derniersAjouts, decouper } from './recherche';

const iceberg = {
  layers: [
    {
      id: 'haut',
      title: 'Logo-Tier',
      items: [
        { id: 'a', title: '300 cv de Clémentine', explanation: 'Les soi-disant CV.' },
        { id: 'b', title: 'Les micro-ondes', explanation: 'Clémentine les a tous cassés.', addedAt: '2026-12-01' },
        { id: 'c', title: 'Départ Seb & Fred', explanation: '', links: [{ label: 'La vidéo', url: 'https://x' }] },
        { title: 'Sans id, introuvable', explanation: 'clementine' }
      ]
    }
  ]
};
const evenements = [
  {
    id: 'lan',
    title: 'LAN Valo',
    layers: [{ id: 's', title: 'Surface', items: [{ id: 'd', title: 'Le pitch', explanation: '', addedBy: 'Léo', addedAt: '2026-12-09' }] }]
  }
];

test('ignore les accents et les majuscules', () => {
  expect(normaliser('Élève ÇA Œuf')).toBe('eleve ca œuf');
});

test('les titres passent avant les descriptions', () => {
  const ids = rechercher('clementine', iceberg, evenements).map((r) => r.item.id);
  expect(ids).toEqual(['a', 'b']); // « a » par le titre, « b » par la description
});

test('tous les mots doivent être trouvés', () => {
  expect(rechercher('micro ondes', iceberg, evenements).map((r) => r.item.id)).toEqual(['b']);
  expect(rechercher('micro pizza', iceberg, evenements)).toEqual([]);
  expect(rechercher('   ', iceberg, evenements)).toEqual([]);
});

test('cherche aussi les auteurs, les liens et les icebergs d’événement', () => {
  expect(rechercher('leo', iceberg, evenements)[0]).toMatchObject({ item: { id: 'd' }, ou: 'LAN Valo › Surface' });
  expect(rechercher('video', iceberg, evenements)[0]).toMatchObject({ item: { id: 'c' }, ou: 'Logo-Tier' });
});

test('les derniers ajouts, du plus récent au plus ancien', () => {
  expect(derniersAjouts(iceberg, evenements).map((r) => r.item.id)).toEqual(['d', 'b']);
});

test('surligne les mots trouvés, accents compris', () => {
  expect(decouper('300 cv de Clémentine', 'clem cv')).toEqual([
    { texte: '300 ', trouve: false },
    { texte: 'cv', trouve: true },
    { texte: ' de ', trouve: false },
    { texte: 'Clém', trouve: true },
    { texte: 'entine', trouve: false }
  ]);
  expect(decouper('Titre', '')).toEqual([{ texte: 'Titre', trouve: false }]);
});
