import {
  slug,
  nouvelEvenement,
  nouveauPalier,
  nouvelleEntree,
  chainerDegrades,
  problemes,
  problemesIceberg,
  remarques
} from './modeles';
import { icebergParDefaut } from '../data/iceberg';

test('slug enlève accents, majuscules et ponctuation', () => {
  expect(slug("Soirée de fin d'année")).toBe('soiree-de-fin-d-annee');
  expect(slug('  LAN Valo !! ')).toBe('lan-valo');
  expect(slug('')).toBe('');
});

test('un nouvel événement ne reprend pas un identifiant déjà pris', () => {
  const a = nouvelEvenement([]);
  const b = nouvelEvenement([a]);
  const c = nouvelEvenement([a, b]);
  expect(new Set([a.id, b.id, c.id]).size).toBe(3);
});

test('un nouvel événement est valide dès sa création', () => {
  const neuf = nouvelEvenement([]);
  expect(problemes(neuf, [neuf])).toEqual([]);
});

test('problemes repère identifiant en double, titre vide et palier sans entrée', () => {
  const a = nouvelEvenement([]);
  const b = { ...nouvelEvenement([]), id: a.id, title: '  ' };
  b.layers = [{ ...nouveauPalier(0), items: [] }];

  const trouves = problemes(b, [a, b]).join(' | ');
  expect(trouves).toMatch(/déjà pris/i);
  expect(trouves).toMatch(/titre est vide/i);
  expect(trouves).toMatch(/au moins une entrée/i);
});

test('chainerDegrades fait se rejoindre les paliers', () => {
  const evenement = {
    ...nouvelEvenement([]),
    from: '#111111',
    to: '#999999',
    layers: [
      { ...nouveauPalier(0), from: '#aaaaaa', to: '#222222' },
      { ...nouveauPalier(1), from: '#bbbbbb', to: '#333333' }
    ]
  };

  const chaine = chainerDegrades(evenement);
  expect(chaine.layers[0].from).toBe('#111111');
  expect(chaine.layers[1].from).toBe(chaine.layers[0].to);
  expect(chaine.layers[1].to).toBe('#999999');
  expect(remarques(chaine).filter((m) => /dégradé saute/.test(m))).toEqual([]);
});

test('remarques signale une profondeur qui ne descend pas', () => {
  const evenement = {
    ...nouvelEvenement([]),
    layers: [
      { ...nouveauPalier(0), depth: 5000 },
      { ...nouveauPalier(1), depth: 3000 }
    ]
  };
  expect(remarques(evenement).join(' | ')).toMatch(/pas plus profond/i);
});

test("le grand iceberg livré avec le site est valide", () => {
  expect(problemesIceberg(icebergParDefaut)).toEqual([]);
});

test('problemesIceberg repère surface vide, carrousel vide et paliers en double', () => {
  const casse = {
    surface: { title: '  ', tagline: '', images: [] },
    layers: [
      { ...nouveauPalier(0), id: 'meme' },
      { ...nouveauPalier(1), id: 'meme' }
    ]
  };

  const trouves = problemesIceberg(casse).join(' | ');
  expect(trouves).toMatch(/titre de la surface/i);
  expect(trouves).toMatch(/au moins une image/i);
  expect(trouves).toMatch(/même identifiant/i);
});

test('chaque nouvelle entrée reçoit un identifiant unique', () => {
  const ids = new Set(Array.from({ length: 50 }, () => nouvelleEntree().id));
  expect(ids.size).toBe(50);
  [...ids].forEach((id) => expect(id).toMatch(/^entree-[0-9a-f]{8}$/));
});
