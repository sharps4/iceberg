// La fonction serverless vit hors de src/ : jest sait la charger, pas webpack.
const handler = require('../../api/media');

const { nomPropre, formatDe } = handler;

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('suite')]);
const CORPS = {
  motDePasse: 'bon-mot-de-passe',
  nom: 'Photo de Léo (2).PNG',
  donnees: PNG.toString('base64'),
  auteur: 'Clément'
};

function fausseReponse() {
  return {
    statut: null,
    corps: null,
    status(code) {
      this.statut = code;
      return this;
    },
    json(valeur) {
      this.corps = valeur;
      return this;
    },
    setHeader() {}
  };
}

/** Un faux GitHub : `existe` dit si le fichier est déjà là, `conflits` le nombre d'écritures refusées. */
function fauxGitHub({ existe = false, conflits = 0 } = {}) {
  const etat = { appels: [], ecritures: [], conflits };
  const repondre = (status, corps) => Promise.resolve({ status, text: () => Promise.resolve(JSON.stringify(corps)) });
  jest.spyOn(global, 'fetch').mockImplementation((url, options = {}) => {
    etat.appels.push({ url, options });
    if (options.method !== 'PUT') return existe ? repondre(200, { sha: 'x' }) : repondre(404, { message: 'Not Found' });
    if (etat.conflits > 0) {
      etat.conflits -= 1;
      return repondre(409, { message: 'conflit' });
    }
    etat.ecritures.push({ url, corps: JSON.parse(options.body) });
    return repondre(201, { commit: { sha: 'abcdef123', html_url: 'https://github.com/c' } });
  });
  return etat;
}

const ENV = process.env;

beforeEach(() => {
  process.env = { ...ENV, ADMIN_PASSWORD: 'bon-mot-de-passe', GITHUB_TOKEN: 'jeton', GITHUB_REPO: 'sharps4/iceberg' };
});

afterEach(() => {
  process.env = ENV;
  jest.restoreAllMocks();
});

test('dépose l’image dans public/medias sous un nom propre et unique', async () => {
  const github = fauxGitHub();
  const res = fausseReponse();

  await handler({ method: 'POST', body: CORPS }, res);

  expect(res.statut).toBe(200);
  expect(res.corps.src).toMatch(/^medias\/photo-de-leo-2-[0-9a-f]{8}\.png$/);
  const [ecriture] = github.ecritures;
  expect(ecriture.url).toBe(`https://api.github.com/repos/sharps4/iceberg/contents/public/${res.corps.src}`);
  expect(ecriture.corps.message).toBe(`média : ${res.corps.src.slice(7)} (Clément)`);
  expect(ecriture.corps.branch).toBe('main');
  expect(Buffer.from(ecriture.corps.content, 'base64').equals(PNG)).toBe(true);
});

test('la même image envoyée deux fois n’est écrite qu’une fois', async () => {
  const github = fauxGitHub({ existe: true });
  const res = fausseReponse();

  await handler({ method: 'POST', body: CORPS }, res);

  expect(res.statut).toBe(200);
  expect(res.corps).toMatchObject({ ok: true, deja: true });
  expect(github.ecritures).toHaveLength(0);
});

test('réessaie si quelqu’un écrit dans le dépôt au même moment', async () => {
  const github = fauxGitHub({ conflits: 1 });
  const res = fausseReponse();

  await handler({ method: 'POST', body: CORPS }, res);

  expect(res.statut).toBe(200);
  expect(github.ecritures).toHaveLength(1);
});

test('refuse un mauvais mot de passe sans toucher à GitHub', async () => {
  const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue();
  const res = fausseReponse();

  await handler({ method: 'POST', body: { ...CORPS, motDePasse: 'pas-le-bon' } }, res);

  expect(res.statut).toBe(401);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('refuse ce qui n’est pas une image, quel que soit son nom', async () => {
  const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue();
  const res = fausseReponse();
  const svg = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');

  await handler({ method: 'POST', body: { ...CORPS, nom: 'piege.png', donnees: svg } }, res);

  expect(res.statut).toBe(415);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('refuse une image trop lourde', async () => {
  const res = fausseReponse();
  await handler({ method: 'POST', body: { ...CORPS, donnees: 'A'.repeat(4.5 * 1024 * 1024) } }, res);
  expect(res.statut).toBe(413);
});

test('dépose un son sous son propre format', async () => {
  const github = fauxGitHub();
  const res = fausseReponse();
  const son = Buffer.from('ID3\u0004\0\0\0\0\0\0suite', 'latin1');

  await handler({ method: 'POST', body: { ...CORPS, nom: 'Cri de Nico.mp3', genre: 'audio', donnees: son.toString('base64') } }, res);

  expect(res.statut).toBe(200);
  expect(res.corps.src).toMatch(/^medias\/cri-de-nico-[0-9a-f]{8}\.mp3$/);
  expect(Buffer.from(github.ecritures[0].corps.content, 'base64').equals(son)).toBe(true);
});

test('refuse une image envoyée comme son, et un son envoyé comme image', async () => {
  const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue();
  const son = Buffer.from('OggS\0\0\0\0').toString('base64');

  const res1 = fausseReponse();
  await handler({ method: 'POST', body: { ...CORPS, genre: 'audio' } }, res1);
  const res2 = fausseReponse();
  await handler({ method: 'POST', body: { ...CORPS, donnees: son } }, res2);

  expect(res1.statut).toBe(415);
  expect(res1.corps.erreur).toMatch(/son/);
  expect(res2.statut).toBe(415);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('reconnaît les formats à leurs premiers octets', () => {
  expect(formatDe(PNG)).toBe('png');
  expect(formatDe(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpg');
  expect(formatDe(Buffer.from('GIF89a......'))).toBe('gif');
  expect(formatDe(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe('webp');
  expect(formatDe(Buffer.from('\0\0\0\x1cftypavif'))).toBe('avif');
  expect(formatDe(Buffer.from('ID3\u0004'))).toBe('mp3');
  expect(formatDe(Buffer.from([0xff, 0xfb, 0x90, 0x00]))).toBe('mp3');
  expect(formatDe(Buffer.from([0xff, 0xf1, 0x50, 0x80]))).toBeNull(); // AAC brut
  expect(formatDe(Buffer.from('\0\0\0\x20ftypM4A '))).toBe('m4a');
  expect(formatDe(Buffer.from('OggS\0\0'))).toBe('ogg');
  expect(formatDe(Buffer.from('RIFF\0\0\0\0WAVEfmt '))).toBe('wav');
  expect(formatDe(Buffer.from('fLaC\0\0'))).toBe('flac');
  expect(formatDe(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))).toBe('webm');
  expect(formatDe(Buffer.from('<html>'))).toBeNull();
});

test('nettoie les noms de fichiers', () => {
  expect(nomPropre('IMG_2024 été (1).HEIC')).toBe('img-2024-ete-1');
  expect(nomPropre('../../etc/passwd')).toBe('etc-passwd');
  expect(nomPropre('')).toBe('image');
  expect(nomPropre('🎉.png')).toBe('image');
  expect(nomPropre('🎉.mp3', 'son')).toBe('son');
});
