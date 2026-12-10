import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeposeImages, Media } from './champs';
import { envoyerImage, preparerImage } from './images';
import { assetUrl } from '../utils/media';

// Les GIF partent tels quels : pas besoin de canvas, absent de jsdom.
const OCTETS_GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0]);
const gif = (nom = 'chat.gif') => new File([OCTETS_GIF], nom, { type: 'image/gif' });

function serveurQuiAccepte() {
  let n = 0;
  return jest.spyOn(global, 'fetch').mockImplementation((url, options) => {
    n += 1;
    const { nom } = JSON.parse(options.body);
    const src = `medias/${nom.replace(/\.gif$/, '')}-${n}.gif`;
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
  render(<DeposeImages onAjout={(src) => ajoutees.push(src)} />);

  deposer(screen.getByRole('button', { name: /glisse des images ici/i }), [gif('a.gif'), gif('b.gif')]);

  await waitFor(() => expect(ajoutees).toEqual(['medias/a-1.gif', 'medias/b-2.gif']));
  expect(screen.queryByText(/envoi…/)).not.toBeInTheDocument();
});

test('un fichier qui n’est pas une image est signalé, sans envoi', async () => {
  const fetchMock = jest.spyOn(global, 'fetch');
  render(<DeposeImages onAjout={() => {}} />);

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

test('un champ de son ne propose pas de choisir une image', () => {
  render(<Media type="audio" valeur="" onChange={() => {}} />);
  expect(screen.queryByRole('button', { name: /choisir/i })).not.toBeInTheDocument();
});
