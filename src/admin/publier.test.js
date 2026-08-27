import publier from './publier';

// La fonction serverless vit hors de src/ : jest sait la charger, pas webpack.
// eslint-disable-next-line import/no-webpack-loader-syntax
const handler = require('../../api/publier');

const CONTENU_EVENEMENTS = [{ id: 'x', title: 'X', layers: [] }];
const CONTENU_ICEBERG = { surface: { title: 'T', images: [] }, layers: [] };

function fausseReponse() {
  const res = {
    statut: null,
    corps: null,
    entetes: {},
    status(code) {
      this.statut = code;
      return this;
    },
    json(valeur) {
      this.corps = valeur;
      return this;
    },
    setHeader(nom, valeur) {
      this.entetes[nom] = valeur;
    }
  };
  return res;
}

const ENV = process.env;

beforeEach(() => {
  process.env = {
    ...ENV,
    ADMIN_PASSWORD: 'bon-mot-de-passe',
    GITHUB_TOKEN: 'jeton',
    GITHUB_REPO: 'sharps4/iceberg'
  };
});

afterEach(() => {
  process.env = ENV;
  jest.restoreAllMocks();
});

describe('la fonction serverless', () => {
  test('refuse tout sauf POST', async () => {
    const res = fausseReponse();
    await handler({ method: 'GET' }, res);
    expect(res.statut).toBe(405);
  });

  test('refuse un mauvais mot de passe sans toucher à GitHub', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue();
    const res = fausseReponse();

    await handler(
      {
        method: 'POST',
        body: {
          motDePasse: 'pas-le-bon',
          fichier: 'evenements.json',
          contenu: CONTENU_EVENEMENTS
        }
      },
      res
    );

    expect(res.statut).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('dit clairement quand les variables Vercel manquent', async () => {
    delete process.env.GITHUB_TOKEN;
    const res = fausseReponse();

    await handler({ method: 'POST', body: {} }, res);

    expect(res.statut).toBe(503);
    expect(res.corps.erreur).toMatch(/GITHUB_TOKEN/);
  });

  test("n'écrit que les deux fichiers de contenu", async () => {
    const res = fausseReponse();

    await handler(
      {
        method: 'POST',
        body: {
          motDePasse: 'bon-mot-de-passe',
          fichier: '../../package.json',
          contenu: CONTENU_EVENEMENTS
        }
      },
      res
    );

    expect(res.statut).toBe(400);
    expect(res.corps.erreur).toMatch(/non autorisé/i);
  });

  test('refuse un contenu qui n’a pas la forme du fichier visé', async () => {
    const res = fausseReponse();

    await handler(
      {
        method: 'POST',
        body: {
          motDePasse: 'bon-mot-de-passe',
          fichier: 'iceberg.json',
          contenu: CONTENU_EVENEMENTS // une liste, alors qu'on attend un objet
        }
      },
      res
    );

    expect(res.statut).toBe(400);
  });

  test('écrit le fichier et renvoie le commit', async () => {
    const appels = [];
    jest.spyOn(global, 'fetch').mockImplementation((url, options) => {
      appels.push({ url, options });
      const corps = options?.method === 'PUT'
        ? { commit: { sha: 'abcdef1234', html_url: 'https://github.com/commit' }, content: { sha: 'neuf' } }
        : { sha: 'ancien' };
      return Promise.resolve({ status: 200, text: () => Promise.resolve(JSON.stringify(corps)) });
    });

    const res = fausseReponse();
    await handler(
      {
        method: 'POST',
        body: {
          motDePasse: 'bon-mot-de-passe',
          fichier: 'iceberg.json',
          contenu: CONTENU_ICEBERG,
          message: 'mon message'
        }
      },
      res
    );

    expect(res.statut).toBe(200);
    expect(res.corps.commit.sha).toBe('abcdef1');

    const ecriture = appels.find((a) => a.options?.method === 'PUT');
    const envoye = JSON.parse(ecriture.options.body);
    expect(ecriture.url).toContain('src/data/iceberg.json');
    expect(envoye.message).toBe('mon message');
    expect(envoye.sha).toBe('ancien');
    // Le fichier écrit doit être identique à celui du bouton « Exporter ».
    expect(Buffer.from(envoye.content, 'base64').toString('utf8')).toBe(
      `${JSON.stringify(CONTENU_ICEBERG, null, 2)}\n`
    );
  });
});

describe('le client', () => {
  test('explique le cas du serveur de développement, qui répond du HTML', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve('<!doctype html><html></html>')
    });

    const resultat = await publier({ fichier: 'iceberg.json', contenu: {}, motDePasse: 'x' });
    expect(resultat.ok).toBe(false);
    expect(resultat.message).toMatch(/site déployé/i);
  });

  test('remonte le message d’erreur du serveur', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve(JSON.stringify({ erreur: 'Mot de passe refusé par le serveur.' }))
    });

    const resultat = await publier({ fichier: 'iceberg.json', contenu: {}, motDePasse: 'x' });
    expect(resultat.ok).toBe(false);
    expect(resultat.message).toMatch(/refusé/i);
  });
});
