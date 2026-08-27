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

  const [layer] = layers;
  const [item] = layer.items;

  await user.click(screen.getByRole('button', { name: new RegExp(item.title, 'i') }));

  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveTextContent(item.explanation);

  await user.click(screen.getByRole('button', { name: /fermer/i }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
