import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeposeMedias, Media } from './champs';
import { envoyerImage, envoyerMedia, preparerImage, estDuGenre, titreDepuisNom } from './envoiMedias';
import { assetUrl } from '../utils/media';

// Les GIF partent tels quels : pas besoin de canvas, absent de jsdom.
const OCTETS_GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0]);
const gif = (nom = 'chat.gif') => new File([OCTETS_GIF], nom, { type: 'image/gif' });
const OCTETS_MP3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);
const mp3 = (nom = 'cri.mp3', type = 'audio/mpeg') => new File([OCTETS_MP3], nom, { type });

function serveurQuiAccepte() {
  let n = 0;
  return jest.spyOn(global, 'fetch').mockImplementation((url, options) => {
    n += 1;
    const { nom } = JSON.parse(options.body);
    const [, base, ext] = nom.match(/^(.*)\.([a-z0-9]+)$/i);
    const src = `medias/${base}-${n}.${ext}`;
    return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ ok: true, src })) });
  });
}

const deposer = (cible, fichiers) =>
  fireEvent.drop(cible, { dataTransfer: { files: fichiers, types: ['Files'], dropEffect: 'none' } });

beforeEach(() => {
  window.sessionStorage.clear();
  window.sessionStorage.setItem('iceberg:admin', '1');
  window.sessionStorage.setItem('iceberg:admin:secret', 'secret');
  window.localStorage.setItem('iceberg:prenom', 'Clément');
  URL.createObjectURL = jest.fn(() => 'blob:apercu');
});

afterEach(() => {
  jest.restoreAllMocks();
  delete URL.createObjectURL;
});

test('envoie l’image au serveur et montre tout de suite sa copie locale', async () => {
  const fetchMock = serveurQuiAccepte();

  const resultat = await envoyerImage(gif());

  expect(resultat).toEqual({ ok: true, src: 'medias/chat-1.gif' });
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe('/api/media');
  const corps = JSON.parse(options.body);
  expect(corps).toMatchObject({ motDePasse: 'secret', nom: 'chat.gif', auteur: 'Clément' });
  expect(Buffer.from(corps.donnees, 'base64')).toEqual(Buffer.from(OCTETS_GIF));
  // Le site ne sert pas encore le fichier : l'aperçu passe par la copie locale.
  expect(assetUrl('medias/chat-1.gif')).toBe('blob:apercu');
});

test('sans mot de passe dans l’onglet, demande de se reconnecter', async () => {
  window.sessionStorage.removeItem('iceberg:admin:secret');
  const fetchMock = jest.spyOn(global, 'fetch');

  expect(await envoyerImage(gif())).toEqual({ ok: false, message: expect.stringMatching(/reconnecte-toi/i) });
  expect(fetchMock).not.toHaveBeenCalled();
});

test('remonte l’erreur du serveur', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: false,
    status: 415,
    text: () => Promise.resolve(JSON.stringify({ erreur: 'Format non accepté.' }))
  });
  expect(await envoyerImage(gif())).toEqual({ ok: false, message: 'Format non accepté.' });
});

test('refuse les SVG et les GIF trop lourds avant tout envoi', async () => {
  await expect(preparerImage(new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' }))).rejects.toThrow(/SVG/);
  const lourd = new File([new Uint8Array(4 * 1024 * 1024)], 'gros.gif', { type: 'image/gif' });
  await expect(preparerImage(lourd)).rejects.toThrow(/trop lourd/);
});

test('glisser plusieurs images dans la zone les ajoute une à une', async () => {
  serveurQuiAccepte();
  const ajoutees = [];
  render(<DeposeMedias onAjout={(src) => ajoutees.push(src)} />);

  deposer(screen.getByRole('button', { name: /glisse des images ici/i }), [gif('a.gif'), gif('b.gif')]);

  await waitFor(() => expect(ajoutees).toEqual(['medias/a-1.gif', 'medias/b-2.gif']));
  expect(screen.queryByText(/envoi…/)).not.toBeInTheDocument();
});

test('un fichier qui n’est pas une image est signalé, sans envoi', async () => {
  const fetchMock = jest.spyOn(global, 'fetch');
  render(<DeposeMedias onAjout={() => {}} />);

  deposer(screen.getByRole('button', { name: /glisse des images ici/i }), [
    new File(['x'], 'notes.txt', { type: 'text/plain' })
  ]);

  expect(await screen.findByText('Ce n’est pas une image.')).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('« Choisir » remplace l’image d’un champ par celle prise sur l’appareil', async () => {
  serveurQuiAccepte();
  const user = userEvent.setup();
  const onChange = jest.fn();
  const { container } = render(<Media type="image" valeur="medias/vieille.png" onChange={onChange} />);

  expect(screen.getByRole('button', { name: /choisir/i })).toBeInTheDocument();
  await user.upload(container.querySelector('input[type="file"]'), gif('nouvelle.gif'));

  await waitFor(() => expect(onChange).toHaveBeenCalledWith('medias/nouvelle-1.gif'));
});

test('envoie un son tel quel, en disant au serveur que c’est un son', async () => {
  const fetchMock = serveurQuiAccepte();

  expect(await envoyerMedia(mp3(), 'audio')).toEqual({ ok: true, src: 'medias/cri-1.mp3' });
  const corps = JSON.parse(fetchMock.mock.calls[0][1].body);
  expect(corps.genre).toBe('audio');
  expect(Buffer.from(corps.donnees, 'base64')).toEqual(Buffer.from(OCTETS_MP3));
});

test('refuse un son trop lourd avant tout envoi', async () => {
  const fetchMock = jest.spyOn(global, 'fetch');
  const lourd = new File([new Uint8Array(3.5 * 1024 * 1024)], 'long.wav', { type: 'audio/wav' });

  const resultat = await envoyerMedia(lourd, 'audio');

  expect(resultat).toEqual({ ok: false, message: expect.stringMatching(/son trop lourd.*mp3/i) });
  expect(fetchMock).not.toHaveBeenCalled();
});

test('reconnaît un son même sans type, à son extension', () => {
  expect(estDuGenre(mp3('memo.opus', ''), 'audio')).toBe(true);
  expect(estDuGenre(mp3('cri.mp3'), 'audio')).toBe(true);
  expect(estDuGenre(gif(), 'audio')).toBe(false);
  expect(estDuGenre(mp3('cri.mp3'), 'image')).toBe(false);
});

test('glisser des sons dans leur zone les ajoute avec un titre tiré du nom', async () => {
  serveurQuiAccepte();
  const ajouts = [];
  render(<DeposeMedias genre="audio" onAjout={(src, fichier) => ajouts.push([src, titreDepuisNom(fichier.name)])} />);

  deposer(screen.getByRole('button', { name: /glisse des sons ici/i }), [mp3('cri_de-nico.mp3'), gif('a.gif')]);

  await waitFor(() => expect(ajouts).toEqual([['medias/cri_de-nico-1.mp3', 'Cri de nico']]));
  expect(screen.getByText('Ce n’est pas un son.')).toBeInTheDocument();
});

test('« Choisir » remplace aussi le son d’un champ', async () => {
  serveurQuiAccepte();
  const user = userEvent.setup();
  const onChange = jest.fn();
  const { container } = render(<Media type="audio" valeur="" onChange={onChange} />);

  const choix = container.querySelector('input[type="file"]');
  expect(choix).toHaveAttribute('accept', expect.stringContaining('audio/*'));
  await user.upload(choix, mp3('nouveau.mp3'));

  await waitFor(() => expect(onChange).toHaveBeenCalledWith('medias/nouveau-1.mp3'));
});

test('un titre de son se déduit proprement du nom du fichier', () => {
  expect(titreDepuisNom('cri_de-nico.mp3')).toBe('Cri de nico');
  expect(titreDepuisNom('Enregistrement  12.m4a')).toBe('Enregistrement 12');
  expect(titreDepuisNom('')).toBe('');
});
