import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminPanel from './AdminPanel';

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.sessionStorage.setItem('iceberg:admin', '1'); // déjà connecté
});

test('demande le prénom avant d’ouvrir le panel', async () => {
  const user = userEvent.setup();
  render(<AdminPanel onFermer={() => {}} />);

  expect(screen.getByRole('heading', { name: 'Qui es-tu ?' })).toBeInTheDocument();
  const continuer = screen.getByRole('button', { name: 'Continuer' });
  expect(continuer).toBeDisabled();

  await user.type(screen.getByLabelText('Ton prénom'), '   ');
  expect(continuer).toBeDisabled();

  await user.type(screen.getByLabelText('Ton prénom'), 'Léo');
  await user.click(continuer);

  expect(screen.getByRole('heading', { name: /panel d'administration/i })).toBeInTheDocument();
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
