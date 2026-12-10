import { enregistrerPrenom, lirePrenom, aujourdhui } from './auteur';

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
