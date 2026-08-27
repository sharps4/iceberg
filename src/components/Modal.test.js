import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Modal from './Modal';

const layer = {
  id: 'test',
  title: 'Test-Tier',
  depth: 1500,
  accent: '#7fe3ff',
  image: 'portrait.png'
};

const entry = {
  layer,
  item: {
    title: 'Une entrée complète',
    explanation:
      "Du texte, un lien [nommé](https://exemple.fr/preuve) et une URL nue https://autre.fr",
    media: [
      { type: 'image', src: 'medias/preuve.png', caption: 'La preuve' },
      { type: 'audio', src: 'medias/cri.mp3', title: 'Le cri' }
    ],
    links: [{ label: 'Le thread', url: 'https://discord.example/thread' }]
  }
};

beforeAll(() => {
  // jsdom n'implémente pas la lecture audio.
  window.HTMLMediaElement.prototype.play = jest.fn().mockResolvedValue(undefined);
  window.HTMLMediaElement.prototype.pause = jest.fn();
});

test('rend les liens du texte, les liens en pastille, une image et un son', () => {
  render(<Modal entry={entry} onClose={() => {}} />);

  expect(screen.getByRole('link', { name: /nommé/i })).toHaveAttribute(
    'href',
    'https://exemple.fr/preuve'
  );
  expect(screen.getByRole('link', { name: /autre\.fr/i })).toHaveAttribute(
    'href',
    'https://autre.fr'
  );
  expect(screen.getByRole('link', { name: /le thread/i })).toHaveAttribute(
    'href',
    'https://discord.example/thread'
  );

  // Les liens sortants s'ouvrent dans un onglet neuf, sans fuite d'opener.
  screen.getAllByRole('link').forEach((link) => {
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  expect(screen.getByRole('button', { name: /agrandir/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /écouter : le cri/i })).toBeInTheDocument();
});

test("l'image s'ouvre en grand puis se referme sans fermer la fiche", async () => {
  const user = userEvent.setup();
  const onClose = jest.fn();
  render(<Modal entry={entry} onClose={onClose} />);

  await user.click(screen.getByRole('button', { name: /agrandir/i }));
  expect(screen.getByRole('dialog', { name: /la preuve/i })).toBeInTheDocument();

  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: /la preuve/i })).not.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
});

test('une entrée sans média ne rend ni image ni son', () => {
  render(
    <Modal entry={{ layer, item: { title: 'Nue', explanation: 'Rien de plus.' } }} onClose={() => {}} />
  );

  expect(screen.queryByRole('button', { name: /agrandir/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
