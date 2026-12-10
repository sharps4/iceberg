import { evenementsParDefaut } from './evenements';

const CLE = 'iceberg:evenements';

/** Le module lit le localStorage au chargement : il faut le réimporter à neuf. */
function chargerLeStore() {
  let store;
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require
    store = require('./evenementsStore');
  });
  return store;
}

beforeEach(() => {
  window.localStorage.clear();
  jest.resetModules();
});

test('sans stockage, on sert les événements livrés avec le site', () => {
  const store = chargerLeStore();
  expect(store.getEvenements()).toEqual(evenementsParDefaut);
  expect(store.aDesModificationsLocales()).toBe(false);
});

test('une modification est conservée, diffusée, puis annulable', () => {
  const store = chargerLeStore();
  const vus = [];
  const desabonner = store.subscribe(() => vus.push(store.getEvenements().length));

  const modifie = [...evenementsParDefaut, { id: 'neuf', title: 'Neuf', layers: [] }];
  expect(store.setEvenements(modifie)).toBeNull();

  expect(vus).toEqual([modifie.length]);
  expect(store.aDesModificationsLocales()).toBe(true);
  expect(JSON.parse(window.localStorage.getItem(CLE))).toEqual(modifie);
  expect(store.findEvenement('neuf')).toEqual({ id: 'neuf', title: 'Neuf', layers: [] });

  store.reinitialiser();
  expect(store.getEvenements()).toEqual(evenementsParDefaut);
  expect(window.localStorage.getItem(CLE)).toBeNull();

  desabonner();
});

test('revenir à l’identique efface le stockage plutôt que de le figer', () => {
  const store = chargerLeStore();
  store.setEvenements([...evenementsParDefaut, { id: 'x', title: 'X', layers: [] }]);
  expect(window.localStorage.getItem(CLE)).not.toBeNull();

  store.setEvenements(evenementsParDefaut);
  expect(window.localStorage.getItem(CLE)).toBeNull();
  expect(store.aDesModificationsLocales()).toBe(false);
});

test('un stockage corrompu ne casse pas le site', () => {
  window.localStorage.setItem(CLE, '{ ceci nest pas du json');
  const store = chargerLeStore();
  expect(store.getEvenements()).toEqual(evenementsParDefaut);
});

test('les événements enregistrés se relisent au chargement suivant', () => {
  const liste = [{ id: 'seul', title: 'Seul', layers: [] }];
  window.localStorage.setItem(CLE, JSON.stringify(liste));

  const store = chargerLeStore();
  expect(store.getEvenements()).toEqual(liste);
  expect(store.findEvenement('seul').title).toBe('Seul');
  expect(store.findEvenement('absent')).toBeNull();
});

test('le brouillon retient la version sur laquelle il a été commencé', () => {
  const store = chargerLeStore();
  expect(store.getBase()).toEqual(evenementsParDefaut);

  const modifie = [...evenementsParDefaut, { id: 'neuf', title: 'Neuf', layers: [] }];
  store.setEvenements(modifie);
  expect(JSON.parse(window.localStorage.getItem(`${CLE}:base`))).toEqual(evenementsParDefaut);

  // Rechargement de la page : le brouillon et sa base reviennent ensemble.
  const recharge = chargerLeStore();
  expect(recharge.getEvenements()).toEqual(modifie);
  expect(recharge.getBase()).toEqual(evenementsParDefaut);
});

test('après une publication, le panel montre la version en ligne et le brouillon disparaît', () => {
  const store = chargerLeStore();
  store.setEvenements([...evenementsParDefaut, { id: 'neuf', title: 'Neuf', layers: [] }]);

  // Le serveur renvoie la version fusionnée, avec ce que d'autres ont publié.
  const enLigne = [
    ...evenementsParDefaut,
    { id: 'autre', title: 'Publié par quelqu’un d’autre', layers: [] },
    { id: 'neuf', title: 'Neuf', layers: [] }
  ];
  store.apresPublication(enLigne);

  expect(store.getEvenements()).toEqual(enLigne);
  expect(store.getBase()).toEqual(enLigne);
  expect(store.aDesModificationsLocales()).toBe(false);
  expect(window.localStorage.getItem(CLE)).toBeNull();
  expect(window.localStorage.getItem(`${CLE}:base`)).toBeNull();

  // Une nouvelle modification part de cette version-là.
  const ensuite = [...enLigne, { id: 'encore', title: 'Encore', layers: [] }];
  store.setEvenements(ensuite);
  expect(JSON.parse(window.localStorage.getItem(`${CLE}:base`))).toEqual(enLigne);
});
