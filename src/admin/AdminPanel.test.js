import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminPanel from './AdminPanel';

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.sessionStorage.setItem('iceberg:admin', '1'); // déjà connecté
});

test('sans prénom, le panel s’ouvre et le champ en haut à droite l’attend', async () => {
  const user = userEvent.setup();
  render(<AdminPanel onFermer={() => {}} />);

  expect(screen.getByRole('heading', { name: /panel d'administration/i })).toBeInTheDocument();
  const champ = screen.getByRole('textbox', { name: /ton prénom/i });
  expect(champ).toHaveValue('');
  expect(champ).toHaveFocus();

  await user.type(champ, 'Léo');
  expect(window.localStorage.getItem('iceberg:prenom')).toBe('Léo');
});

test('le prénom de l’en-tête ne peut pas rester vide', async () => {
  const user = userEvent.setup();
  window.localStorage.setItem('iceberg:prenom', 'Léo');
  render(<AdminPanel onFermer={() => {}} />);

  const champ = screen.getByRole('textbox', { name: /ton prénom/i });
  expect(champ).toHaveValue('Léo');

  await user.clear(champ);
  expect(window.localStorage.getItem('iceberg:prenom')).toBe('Léo');
  await user.tab(); // on quitte le champ vide : l'ancien prénom revient
  expect(champ).toHaveValue('Léo');

  await user.clear(champ);
  await user.type(champ, 'Sam');
  expect(window.localStorage.getItem('iceberg:prenom')).toBe('Sam');
});
