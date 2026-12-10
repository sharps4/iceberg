import publier from './publier';

// La fonction serverless vit hors de src/ : jest sait la charger, pas webpack.
// eslint-disable-next-line import/no-webpack-loader-syntax
const handler = require('../../api/publier');
const { aujourdhuiAParis } = require('../../api/_signature');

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

  test('refuse une publication sans prénom, sans toucher à GitHub', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');

    for (const auteur of [undefined, '', '   ', 42]) {
      const res = fausseReponse();
      await handler(
        {
          method: 'POST',
          body: { motDePasse: 'bon-mot-de-passe', fichier: 'iceberg.json', contenu: CONTENU_ICEBERG, auteur }
        },
        res
      );
      expect(res.statut).toBe(400);
      expect(res.corps.erreur).toMatch(/prénom/);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('écrit le fichier et renvoie le commit', async () => {
    const appels = [];
    const enLigne = { surface: { title: 'Ancien', images: [] }, layers: [] };
    jest.spyOn(global, 'fetch').mockImplementation((url, options) => {
      appels.push({ url, options });
      const corps = options?.method === 'PUT'
        ? { commit: { sha: 'abcdef1234', html_url: 'https://github.com/commit' }, content: { sha: 'neuf' } }
        : { sha: 'ancien', content: base64(enLigne) };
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
          auteur: 'Léo',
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

  describe('plusieurs personnes dans la journée', () => {
    const entree = (id, title) => ({ id, title, explanation: '' });
    const iceberg = (items, tagline = 'Phrase') => ({
      surface: { title: 'Surface', tagline, images: [{ src: 'a.png' }] },
      layers: [{ id: 'logo', title: 'Logo', depth: 40, items }]
    });

    const BASE = iceberg([entree('e1', 'Un'), entree('e2', 'Deux')]);
    // Le brouillon d'Alice, commencé sur BASE : elle modifie « Deux » et ajoute une entrée.
    const BROUILLON = iceberg([entree('e1', 'Un'), entree('e2', 'Deux par Alice'), entree('a1', 'Ajout d’Alice')]);
    // Entre-temps, Bob a publié : nouvelle phrase d'accroche et une entrée en plus.
    const PUBLIE_PAR_BOB = iceberg([entree('e1', 'Un'), entree('e2', 'Deux'), entree('b1', 'Ajout de Bob')], 'Phrase de Bob');

    test('garde ce que les autres ont publié entre-temps', async () => {
      const github = fauxGitHub(PUBLIE_PAR_BOB);
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: BASE } }, res);

      expect(res.statut).toBe(200);
      expect(res.corps.fusion).toBe(true);
      const ecrit = github.ecritures[0];
      expect(ecrit.surface.tagline).toBe('Phrase de Bob');
      expect(ecrit.layers[0].items.map((e) => e.title)).toEqual([
        'Un',
        'Deux par Alice',
        'Ajout de Bob',
        'Ajout d’Alice'
      ]);
      // Le panel reçoit la version fusionnée pour l'afficher.
      expect(res.corps.contenu).toEqual(ecrit);
    });

    test('signe ce que le brouillon ajoute ou remplit, même envoyé sans signature', async () => {
      const github = fauxGitHub(PUBLIE_PAR_BOB);
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: BASE, auteur: 'Alice' } }, res);

      const [un, deux, deBob, dAlice] = github.ecritures[0].layers[0].items;
      const date = aujourdhuiAParis();
      expect(un).not.toHaveProperty('addedBy');
      expect(deux).toMatchObject({ title: 'Deux par Alice', addedBy: 'Alice', addedAt: date });
      expect(deBob).not.toHaveProperty('addedBy');
      expect(dAlice).toMatchObject({ title: 'Ajout d’Alice', addedBy: 'Alice', addedAt: date });
    });

    test('ne parle pas de fusion quand personne d’autre n’a publié', async () => {
      fauxGitHub(BASE);
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: BASE } }, res);

      expect(res.statut).toBe(200);
      expect(res.corps.fusion).toBe(false);
    });

    test('réessaie si quelqu’un publie pile au même moment', async () => {
      const github = fauxGitHub(BASE, { conflits: 1, apresConflit: PUBLIE_PAR_BOB });
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: BASE } }, res);

      expect(res.statut).toBe(200);
      expect(github.ecritures).toHaveLength(1);
      expect(github.ecritures[0].layers[0].items.map((e) => e.id)).toEqual(['e1', 'e2', 'b1', 'a1']);
    });

    test('abandonne proprement si GitHub refuse en boucle', async () => {
      fauxGitHub(BASE, { conflits: 10 });
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: BASE } }, res);

      expect(res.statut).toBe(409);
      expect(res.corps.erreur).toMatch(/réessaie/i);
    });

    test('ne crée pas de commit quand il n’y a rien de neuf', async () => {
      const github = fauxGitHub(PUBLIE_PAR_BOB);
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BASE, base: BASE } }, res);

      expect(res.statut).toBe(200);
      expect(res.corps.identique).toBe(true);
      expect(github.ecritures).toHaveLength(0);
    });

    test('donne un id aux entrées qui n’en ont pas', async () => {
      const github = fauxGitHub(BASE);
      const res = fausseReponse();
      const sansId = iceberg([entree('e1', 'Un'), entree('e2', 'Deux'), { title: 'Importée' }]);

      await handler({ method: 'POST', body: { ...CORPS, contenu: sansId, base: BASE } }, res);

      expect(github.ecritures[0].layers[0].items[2].id).toMatch(/^entree-/);
    });

    test('lit les gros fichiers par le blob', async () => {
      const github = fauxGitHub(PUBLIE_PAR_BOB, { sansContenu: true });
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: BASE } }, res);

      expect(res.statut).toBe(200);
      expect(github.ecritures[0].surface.tagline).toBe('Phrase de Bob');
    });

    test('prévient Discord avec le prénom et un lien vers chaque ajout', async () => {
      process.env.DISCORD_WEBHOOK_URL = 'https://discord.com/api/webhooks/1/jeton';
      const github = fauxGitHub(PUBLIE_PAR_BOB);
      const res = fausseReponse();

      await handler(
        {
          method: 'POST',
          headers: { host: 'iceberg.exemple', 'x-forwarded-proto': 'https' },
          body: { ...CORPS, contenu: BROUILLON, base: BASE, auteur: 'Alice' }
        },
        res
      );

      expect(res.corps.notification).toBe('envoyee');
      const { content } = github.notifications[0];
      expect(content).toMatch(/^🧊 \*\*Alice\*\* a publié/);
      // Seuls les changements d'Alice sont annoncés, pas ceux de Bob déjà publiés.
      expect(content).toContain('➕ [Ajout d’Alice](<https://iceberg.exemple/#a1>) · Logo');
      expect(content).toContain('✏️ Modifiée : [Deux par Alice](<https://iceberg.exemple/#e2>)');
      expect(content).not.toContain('Bob');
    });

    test('une notification ratée n’empêche pas la publication', async () => {
      process.env.DISCORD_WEBHOOK_URL = 'https://discord.com/api/webhooks/1/jeton';
      const github = fauxGitHub(BASE, { discordEnPanne: true });
      const res = fausseReponse();

      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: BASE } }, res);

      expect(res.statut).toBe(200);
      expect(res.corps.notification).toBe('echec');
      expect(github.ecritures).toHaveLength(1);
    });

    test('refuse une version de départ qui n’a pas la bonne forme', async () => {
      const res = fausseReponse();
      await handler({ method: 'POST', body: { ...CORPS, contenu: BROUILLON, base: [] } }, res);
      expect(res.statut).toBe(400);
    });
  });
});

const CORPS = { motDePasse: 'bon-mot-de-passe', fichier: 'iceberg.json', auteur: 'Testeur' };

function base64(valeur) {
  return Buffer.from(`${JSON.stringify(valeur, null, 2)}\n`).toString('base64');
}

/**
 * Un faux GitHub qui garde le fichier en mémoire. `conflits` : nombre
 * d'écritures refusées (409) avant d'accepter ; `apresConflit` : ce que
 * quelqu'un d'autre a publié pendant ce temps.
 */
function fauxGitHub(
  depart,
  { conflits = 0, apresConflit = null, sansContenu = false, discordEnPanne = false } = {}
) {
  const etat = { contenu: depart, version: 1, ecritures: [], conflits, notifications: [] };
  const repondre = (status, corps) =>
    Promise.resolve({ status, text: () => Promise.resolve(JSON.stringify(corps)) });

  jest.spyOn(global, 'fetch').mockImplementation((url, options) => {
    const sha = `sha-${etat.version}`;
    if (url.startsWith('https://discord.com/')) {
      if (discordEnPanne) return Promise.reject(new Error('Discord en panne'));
      etat.notifications.push(JSON.parse(options.body));
      return repondre(204, {});
    }
    if (url.includes('/git/blobs/')) return repondre(200, { content: base64(etat.contenu) });
    if (options?.method !== 'PUT') {
      return repondre(200, { sha, content: sansContenu ? '' : base64(etat.contenu) });
    }

    const envoye = JSON.parse(options.body);
    if (etat.conflits > 0 || envoye.sha !== sha) {
      etat.conflits -= 1;
      if (apresConflit) {
        etat.contenu = apresConflit;
        etat.version += 1;
      }
      return repondre(409, { message: 'sha mismatch' });
    }
    etat.contenu = JSON.parse(Buffer.from(envoye.content, 'base64').toString('utf8'));
    etat.version += 1;
    etat.ecritures.push(etat.contenu);
    return repondre(200, { commit: { sha: `commit${etat.version}`, html_url: 'https://github.com/c' } });
  });

  return etat;
}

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
