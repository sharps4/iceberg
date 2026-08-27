import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { layers } from './data/iceberg';

beforeAll(() => {
  window.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
});

test('affiche le titre et tous les paliers', () => {
  render(<App />);

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Iceberg\s*de La Manu/i);

  layers.forEach((layer) => {
    expect(screen.getByRole('heading', { level: 2, name: layer.title })).toBeInTheDocument();
  });
});

test("ouvre la fiche d'une entrée puis la referme", async () => {
  const user = userEvent.setup();
  render(<App />);

  // Une entrée en texte brut : son explication s'affiche telle quelle, sans
  // liens ni médias qui transformeraient le rendu.
  const plain = (entry) => !entry.media && !/https?:\/\//.test(entry.explanation);
  const layer = layers.find((l) => l.items.some(plain));
  const item = layer.items.find(plain);

  // getByText plutôt que getByRole : calculer le nom accessible des ~90 cartes
  // est lent au point de faire expirer le test.
  await user.click(screen.getAllByText(item.title)[0]);

  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveTextContent(item.explanation);

  await user.click(screen.getByLabelText('Fermer'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
}, 15000);
