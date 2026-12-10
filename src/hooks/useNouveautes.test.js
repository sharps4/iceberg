import { calculerNouveautes } from './useNouveautes';

const iceberg = {
  layers: [{ id: 'haut', items: [{ id: 'e1', title: 'Un' }, { id: 'e2', title: 'Deux' }] }]
};
const evenements = [
  { id: 'lan', layers: [{ id: 'l', items: [{ id: 'e3', title: 'Trois' }] }] },
  { id: 'ski', layers: [{ id: 's', items: [{ id: 'e4', title: 'Quatre' }] }] }
];

test('première visite : rien n’est nouveau, mais tout est retenu', () => {
  const r = calculerNouveautes(iceberg, evenements, null);
  expect(r.ordre).toEqual([]);
  expect(r.evenements.size).toBe(0);
  expect(r.memoire).toEqual({ entrees: ['e1', 'e2', 'e3', 'e4'], evenements: ['lan', 'ski'] });
});

test('visite suivante : les entrées et icebergs apparus entre-temps', () => {
  const memoire = { entrees: ['e1', 'e3'], evenements: ['lan'] };
  const r = calculerNouveautes(iceberg, evenements, memoire);

  expect(r.ordre).toEqual(['e2', 'e4']);
  expect([...r.entrees]).toEqual(['e2', 'e4']);
  expect([...r.evenements]).toEqual(['ski']);
  expect(r.parEvenement).toEqual({ ski: 1 });
});

test('une mémoire illisible compte comme une première visite', () => {
  expect(calculerNouveautes(iceberg, evenements, { nimporte: 'quoi' }).ordre).toEqual([]);
  expect(calculerNouveautes(iceberg, evenements, 'texte').ordre).toEqual([]);
});
