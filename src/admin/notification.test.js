// Côté serveur, hors de src/ : jest sait le charger, pas webpack.
const { construireMessage, notifier } = require('../../api/_notification');

const SITE = 'https://iceberg.exemple';
const WEBHOOK = 'https://discord.com/api/webhooks/123456/abc-DEF_789';

const entree = (id, title, extra = {}) => ({ id, title, explanation: '', ...extra });
const iceberg = (items, extra = {}) => ({
  surface: { title: 'Surface', images: [] },
  layers: [{ id: 'logo', title: 'Logo-Tier', depth: 40, items, ...extra }]
});

const AVANT = iceberg([entree('e1', 'Un'), entree('e2', 'Deux'), entree('e3', 'Trois')]);

afterEach(() => jest.restoreAllMocks());

test('annonce les ajouts avec un lien direct, les modifications et les retraits', () => {
  const apres = iceberg([
    entree('e1', 'Un', { explanation: 'retouché' }),
    entree('e2', 'Deux'),
    entree('n1', 'GT3RS de Léo')
  ]);

  const message = construireMessage({ avant: AVANT, apres, auteur: 'Léo', site: SITE });

  expect(message.split('\n')).toEqual([
    `🧊 **Léo** a publié sur l'iceberg — <${SITE}>`,
    `➕ [GT3RS de Léo](<${SITE}/#n1>) · Logo-Tier`,
    `✏️ Modifiée : [Un](<${SITE}/#e1>)`,
    '🗑️ 1 entrée retirée'
  ]);
});

test('sans adresse de site ni prénom, le message reste lisible', () => {
  const apres = iceberg([...AVANT.layers[0].items, entree('n1', 'Nouvelle')]);
  expect(construireMessage({ avant: AVANT, apres })).toBe(
    "🧊 Nouvelle publication sur l'iceberg\n➕ **Nouvelle** · Logo-Tier"
  );
});

test('les événements : nouvel iceberg et chemin complet des entrées', () => {
  const avant = [{ id: 'lan', title: 'LAN Valo', layers: [{ title: 'Surface', items: [] }] }];
  const apres = [
    { id: 'lan', title: 'LAN Valo', layers: [{ title: 'Surface', items: [entree('x', 'La pizza')] }] },
    { id: 'ski', title: 'Ski 2026', layers: [] }
  ];

  const message = construireMessage({ avant, apres, auteur: 'Sam', site: SITE });
  expect(message).toContain("🆕 Nouvel iceberg d'événement : **Ski 2026**");
  expect(message).toContain(`➕ [La pizza](<${SITE}/#x>) · LAN Valo › Surface`);
});

test('seulement des retouches sur un palier', () => {
  const apres = iceberg(AVANT.layers[0].items, { caption: 'Nouvelle légende' });
  expect(construireMessage({ avant: AVANT, apres })).toContain('🔧 Retouches sur les paliers');
});

test('rien de changé : pas de message', () => {
  expect(construireMessage({ avant: AVANT, apres: AVANT })).toBeNull();
});

test('beaucoup d’ajouts : la liste est coupée proprement', () => {
  const ajouts = Array.from({ length: 12 }, (_, i) => entree(`n${i}`, `Ajout ${i}`));
  const message = construireMessage({ avant: AVANT, apres: iceberg([...AVANT.layers[0].items, ...ajouts]) });
  expect(message.match(/^➕ \*\*Ajout/gm)).toHaveLength(8);
  expect(message).toContain('➕ … et 4 autres entrées');
});

test('un titre piégé ne casse ni la mise en forme ni les liens', () => {
  const apres = iceberg([...AVANT.layers[0].items, entree('n1', 'Le [faux](lien) **gras** @everyone')]);
  const message = construireMessage({ avant: AVANT, apres, site: SITE });
  expect(message).toContain('[Le \\[faux\\](lien) \\*\\*gras\\*\\* @everyone](<https://iceberg.exemple/#n1>)');
});

describe('envoi', () => {
  const apres = iceberg([...AVANT.layers[0].items, entree('n1', 'Nouvelle')]);

  test('poste sur le webhook, sans mentionner personne', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ status: 204, text: () => Promise.resolve('') });

    const statut = await notifier({ webhook: WEBHOOK, avant: AVANT, apres, auteur: 'Léo', site: SITE });

    expect(statut).toBe('envoyee');
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(WEBHOOK);
    const corps = JSON.parse(options.body);
    expect(corps.content).toContain('Nouvelle');
    expect(corps.allowed_mentions).toEqual({ parse: [] });
  });

  test('ne fait rien sans webhook, ou avec une adresse qui n’est pas un webhook Discord', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    expect(await notifier({ webhook: undefined, avant: AVANT, apres })).toBe('inactive');
    expect(await notifier({ webhook: 'https://exemple.fr/hook', avant: AVANT, apres })).toBe('inactive');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('un Discord en panne renvoie « echec » sans lever d’erreur', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('réseau'));
    expect(await notifier({ webhook: WEBHOOK, avant: AVANT, apres })).toBe('echec');
  });
});
