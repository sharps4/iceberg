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

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

const toutes = () => layers.flatMap((layer) => layer.items);
// Sans son : jsdom ne sait pas lire l'audio.
const sansMedia = () => toutes().find((i) => i.id && !i.media);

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

test('un lien #entree-… ouvre directement la fiche, et la fermer nettoie l’adresse', async () => {
  const user = userEvent.setup();
  const item = sansMedia();
  window.history.replaceState(null, '', `/#${item.id}`);

  render(<App />);

  expect(await screen.findByRole('dialog')).toHaveTextContent(item.title);
  expect(window.location.hash).toBe(`#${item.id}`);

  await user.click(screen.getByLabelText('Fermer'));
  expect(window.location.hash).toBe('');
}, 15000);

test('signale les entrées apparues depuis la dernière visite', async () => {
  const user = userEvent.setup();
  const nouvelle = sansMedia();
  const autres = toutes().filter((i) => i !== nouvelle);
  window.localStorage.setItem(
    'iceberg:deja-vu',
    JSON.stringify({
      entrees: [...autres, ...evenements.flatMap((e) => e.layers.flatMap((l) => l.items))].map(
        (i) => i.id
      ),
      evenements: evenements.map((e) => e.id)
    })
  );

  render(<App />);

  expect(screen.getAllByText('Nouveau')).toHaveLength(1);
  expect(screen.getByRole('status')).toHaveTextContent('1 nouveauté depuis ta dernière visite');

  await user.click(screen.getByRole('button', { name: 'Voir' }));
  expect(screen.getByRole('dialog')).toHaveTextContent(nouvelle.title);
  // Vue : le bandeau s'efface.
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
}, 15000);

test('Ctrl+K ouvre la recherche, Entrée ouvre la fiche trouvée', async () => {
  const user = userEvent.setup();
  const item = sansMedia();
  render(<App />);

  await user.keyboard('{Control>}k{/Control}');
  const champ = screen.getByRole('combobox', { name: /chercher une entrée/i });
  expect(champ).toHaveFocus();

  await user.type(champ, item.title);
  expect(screen.getAllByRole('option')[0]).toHaveTextContent(item.title);

  await user.keyboard('{Enter}');
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  expect(screen.getByRole('dialog')).toHaveTextContent(item.title);
}, 15000);

test('la loupe ouvre la recherche, Échap la referme', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole('button', { name: /rechercher une entrée/i }));
  expect(screen.getByRole('combobox')).toBeInTheDocument();

  await user.keyboard('{Escape}');
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
}, 15000);
