import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { layers } from './data/iceberg';
import { evenementsParDefaut as evenements } from './data/evenements';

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

test("plonge vers l'iceberg d'un événement puis en remonte", async () => {
  const user = userEvent.setup();
  render(<App />);

  const [evenement] = evenements;
  const titreDuGrand = /Iceberg\s*de La Manu/i;

  await user.click(
    screen.getByLabelText(new RegExp(`Plonger vers l'iceberg ${evenement.title}`, 'i'))
  );

  // La traversée dure deux demi-temps : on attend l'arrivée.
  expect(
    await screen.findByRole('heading', { level: 1, name: evenement.title }, { timeout: 5000 })
  ).toBeInTheDocument();
  expect(screen.queryByRole('heading', { level: 1, name: titreDuGrand })).not.toBeInTheDocument();

  // Les paliers affichés sont bien ceux de l'événement.
  evenement.layers.forEach((layer) => {
    expect(screen.getByRole('heading', { level: 2, name: layer.title })).toBeInTheDocument();
  });

  // Le bouton retour ignore les clics tant que la traversée n'est pas finie.
  await attendreLaFinDeLaTraversee();
  await user.click(screen.getByLabelText(/retour à l'iceberg principal/i));

  expect(
    await screen.findByRole('heading', { level: 1, name: titreDuGrand }, { timeout: 5000 })
  ).toBeInTheDocument();

  await attendreLaFinDeLaTraversee();
  expect(screen.queryByLabelText(/retour à l'iceberg principal/i)).not.toBeInTheDocument();
}, 25000);

function attendreLaFinDeLaTraversee() {
  return waitFor(
    () => expect(document.querySelector('.app')).toHaveAttribute('data-phase', 'idle'),
    { timeout: 5000 }
  );
}
