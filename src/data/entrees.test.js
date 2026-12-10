import {
  listerEntrees,
  trouverEntree,
  idDepuisAncre,
  lienVersEntree,
  entreeAuHasard
} from './entrees';

const iceberg = {
  layers: [
    { id: 'haut', items: [{ id: 'entree-a', title: 'A' }, { title: 'Sans id' }] },
    { id: 'bas', items: [{ id: 'entree-b', title: 'B' }] }
  ]
};
const evenements = [{ id: 'lan', layers: [{ id: 'l1', items: [{ id: 'entree-c', title: 'C' }] }] }];

test('liste les entrées du grand iceberg puis celles des événements', () => {
  const liste = listerEntrees(iceberg, evenements);
  expect(liste.map((e) => e.item.title)).toEqual(['A', 'Sans id', 'B', 'C']);
  expect(liste[3]).toMatchObject({ evenement: 'lan', layer: { id: 'l1' } });
  expect(liste[0].evenement).toBeNull();
});

test('retrouve une entrée par son id, où qu’elle soit', () => {
  expect(trouverEntree('entree-c', iceberg, evenements)).toMatchObject({
    item: { title: 'C' },
    evenement: 'lan'
  });
  expect(trouverEntree('entree-zzz', iceberg, evenements)).toBeNull();
  expect(trouverEntree(null, iceberg, evenements)).toBeNull();
});

test('lit uniquement les ancres d’entrée', () => {
  expect(idDepuisAncre('#entree-1a2b3c4d')).toBe('entree-1a2b3c4d');
  expect(idDepuisAncre('#admin')).toBeNull();
  expect(idDepuisAncre('#entree-1a2b"><script>')).toBeNull();
  expect(idDepuisAncre('')).toBeNull();
});

test('le lien partagé garde l’adresse de la page', () => {
  expect(lienVersEntree('entree-a')).toBe(`${window.location.origin}/#entree-a`);
});

test('le hasard évite l’entrée déjà ouverte et ignore celles sans id', () => {
  // aleatoire() = 0 → la première candidate ; 0.99 → la dernière.
  expect(entreeAuHasard(iceberg, evenements, null, () => 0).item.title).toBe('A');
  expect(entreeAuHasard(iceberg, evenements, 'entree-a', () => 0).item.title).toBe('B');
  expect(entreeAuHasard(iceberg, evenements, null, () => 0.99).item.title).toBe('C');

  const seule = { layers: [{ items: [{ id: 'entree-x', title: 'X' }] }] };
  expect(entreeAuHasard(seule, [], 'entree-x').item.title).toBe('X');
  expect(entreeAuHasard({ layers: [] }, [])).toBeNull();
});
