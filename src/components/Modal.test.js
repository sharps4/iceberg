import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Modal from './Modal';
import { entryFlags } from '../utils/media';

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

describe('partage, hasard et auteur', () => {
  const fiche = {
    layer,
    item: {
      id: 'entree-abc12345',
      title: 'Une entrée signée',
      explanation: 'Rien de plus.',
      addedBy: 'Léo',
      addedAt: '2026-03-12'
    }
  };

  test('copie le lien direct vers la fiche', async () => {
    const user = userEvent.setup(); // fournit un presse-papiers de test
    render(<Modal entry={fiche} onClose={() => {}} />);

    await user.click(screen.getByRole('button', { name: /copier le lien/i }));

    expect(await navigator.clipboard.readText()).toBe(
      `${window.location.origin}/#entree-abc12345`
    );
    expect(screen.getByRole('button', { name: /lien copié/i })).toBeInTheDocument();
  });

  test('« Une autre au hasard » demande une nouvelle fiche', async () => {
    const user = userEvent.setup();
    const onHasard = jest.fn();
    render(<Modal entry={fiche} onClose={() => {}} onHasard={onHasard} />);

    await user.click(screen.getByRole('button', { name: /une autre au hasard/i }));
    expect(onHasard).toHaveBeenCalledTimes(1);
  });

  test('affiche qui a ajouté la fiche et quand', () => {
    render(<Modal entry={fiche} onClose={() => {}} />);
    expect(screen.getByText(/ajouté par/i)).toHaveTextContent('Ajouté par Léo le 12 mars 2026');
  });

  test('sans id ni auteur, ni bouton de partage ni ligne d’auteur', () => {
    render(<Modal entry={entry} onClose={() => {}} />);
    expect(screen.queryByRole('button', { name: /copier le lien/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/ajouté/i)).not.toBeInTheDocument();
  });
});

test('une image ou un son laissés vides dans le panel ne s’affichent pas', () => {
  const item = {
    title: 'Le specimen',
    explanation: '',
    media: [
      { type: 'image', src: '', caption: '' },
      { type: 'audio', src: '  ', title: '' }
    ]
  };
  render(<Modal entry={{ layer, item }} onClose={() => {}} />);

  expect(screen.queryByRole('button', { name: /agrandir/i })).not.toBeInTheDocument();
  expect(document.querySelector('.preuves, .sounds')).toBeNull();
  expect(entryFlags(item)).toMatchObject({ hasImage: false, hasAudio: false });
});

test('garde les retours à la ligne du texte, sans ceux du début et de la fin', () => {
  const item = { title: 'Codeurs en Seine', explanation: '\n"Fortement recommandé"\nBillet de train pas pris en charge\n\n' };
  render(<Modal entry={{ layer, item }} onClose={() => {}} />);

  const texte = document.querySelector('.modal__text');
  expect(texte.textContent).toBe('"Fortement recommandé"\nBillet de train pas pris en charge');
});

