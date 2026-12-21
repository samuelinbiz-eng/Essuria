const test = require('node:test');

const assert = require('node:assert/strict');

const { createChatHandler } = require('../api/chat');

function createResponse() {
  return {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(body) {
      this.body = body;
    },
  };
}

function createRequest(body) {
  return {
    method: 'POST',
    headers: { authorization: 'Bearer token' },
    url: '/api/chat',
    body,
  };
}

function createCounter(calls) {
  return {
    async reserve(args) {
      calls.reserve.push(args);
      return { userId: args.userId, reserved: 1000, rate: 1, windowStart: 0, weekStart: 0 };
    },
    async settle(reservation, details) {
      calls.settle.push({ reservation, details });
      return 0;
    },
    async remaining(userId, plan) {
      calls.remaining.push({ userId, plan });
      return { window: 100, week: 1000, windowResetsAt: 'date' };
    },
  };
}

test('api/chat réserve puis règle les crédits après la réponse IA', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  let providerMessages;
  let providerTools;
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => createCounter(calls),
    callAIProvider: async ({ messages, tools }) => {
      providerMessages = messages;
      providerTools = tools;
      return { content: JSON.stringify({ analysis: { summary: 'Bonjour !' } }), usage: { inputTokens: 10, outputTokens: 5 } };
    },
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    messages: [{ role: 'user', content: 'Bonjour' }],
  }), res);
  assert.equal(res.statusCode, 200);
  const payload = JSON.parse(res.body);
  assert.equal(payload.message, 'Bonjour !');
  assert.equal(payload.remaining.window, 100);
  assert.equal(calls.reserve.length, 1);
  assert.equal(calls.reserve[0].userId, 'user-1');
  assert.ok(calls.reserve[0].inputTokens > 0);
  assert.deepEqual(providerMessages.map((message) => message.role), ['system', 'user']);
  assert.match(providerMessages[0].content, /assistant IA qui comprend la demande/);
  assert.doesNotMatch(providerMessages[0].content, /analyze_file/);
  assert.doesNotMatch(providerMessages[0].content, /Interdiction d'invention/);
  assert.equal(providerTools, undefined);
  assert.equal(calls.settle.length, 1);
  assert.deepEqual(calls.settle[0].details, { inputTokens: 10, outputTokens: 5 });
});

test('api/chat rembourse toute la réservation si le fournisseur échoue', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => createCounter(calls),
    callAIProvider: async () => { throw new Error('provider down'); },
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    messages: [{ role: 'user', content: 'Bonjour' }],
  }), res);
  assert.equal(res.statusCode, 503);
  assert.equal(calls.settle.length, 1);
  assert.equal(calls.settle[0].details.inputTokens, undefined);
  assert.equal(calls.settle[0].details.outputTokens, undefined);
  assert.ok(Number.isFinite(calls.settle[0].details.now));
});

test('api/chat refuse une requête sans authentification', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  const handler = createChatHandler({
    authenticateRequest: async () => {
      const error = new Error('Jeton Bearer manquant');
      error.statusCode = 401;
      throw error;
    },
    getCreditCounter: () => createCounter(calls),
    callAIProvider: async () => { throw new Error('provider non attendu'); },
  });
  const res = createResponse();
  await handler(createRequest({ messages: [{ role: 'user', content: 'Bonjour' }] }), res);
  assert.equal(res.statusCode, 401);
  assert.equal(calls.reserve.length, 0);
});

test('api/chat refuse un corps JSON null sans exception', async () => {
  let authCalls = 0;
  const handler = createChatHandler({
    authenticateRequest: async () => {
      authCalls += 1;
      return { uid: 'user-1' };
    },
    getCreditCounter: () => { throw new Error('counter non attendu'); },
    callAIProvider: async () => { throw new Error('provider non attendu'); },
  });
  const res = createResponse();
  await handler(createRequest('null'), res);
  assert.equal(res.statusCode, 400);
  assert.deepEqual(JSON.parse(res.body), { error: 'Corps JSON invalide' });
  assert.equal(authCalls, 0);
});

test('api/chat retourne une erreur de quota avec la date de renouvellement', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  const counter = createCounter(calls);
  counter.reserve = async () => {
    const error = new Error('Quota épuisé');
    error.code = 'WINDOW_QUOTA_EXCEEDED';
    error.resetAt = '2026-01-01T00:00:00.000Z';
    throw error;
  };
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => counter,
    callAIProvider: async () => { throw new Error('provider non attendu'); },
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    messages: [{ role: 'user', content: 'Bonjour' }],
  }), res);
  assert.equal(res.statusCode, 429);
  assert.equal(JSON.parse(res.body).resetAt, '2026-01-01T00:00:00.000Z');
});

test('api/chat bloque la formule gratuite après la fin de l’essai', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  const counter = createCounter(calls);
  counter.reserve = async () => {
    const error = new Error('Essai gratuit terminé : choisis une formule payante');
    error.code = 'TRIAL_EXPIRED';
    error.trialEndsAt = '2026-01-01T00:00:00.000Z';
    throw error;
  };
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => counter,
    callAIProvider: async () => { throw new Error('provider non attendu'); },
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    messages: [{ role: 'user', content: 'Bonjour' }],
  }), res);
  assert.equal(res.statusCode, 403);
  assert.equal(JSON.parse(res.body).trialEndsAt, '2026-01-01T00:00:00.000Z');
});

test('api/chat transmet la clé Groq sans l’ajouter aux réservations', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  let providerArgs;
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => createCounter(calls),
    callAIProvider: async (args) => {
      providerArgs = args;
      return { content: 'ok', usage: { inputTokens: 1, outputTokens: 1 } };
    },
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'gpt-oss-120b',
    messages: [{ role: 'user', content: 'Bonjour' }],
    groqApiKey: 'request-key',
  }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(providerArgs.groqApiKey, 'request-key');
  assert.equal(calls.reserve[0].groqApiKey, undefined);
});

test('api/chat autorise le Groq invité avec une clé sans crédits', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  let providerArgs;
  let authCalls = 0;
  const handler = createChatHandler({
    authenticateRequest: async () => {
      authCalls += 1;
      throw new Error('auth non attendue');
    },
    getCreditCounter: () => { throw new Error('counter non attendu'); },
    callAIProvider: async (args) => {
      providerArgs = args;
      return { content: 'ok', usage: { inputTokens: 1, outputTokens: 1 } };
    },
  });
  const req = createRequest({
    plan: 'premium',
    model: 'gpt-oss-120b',
    messages: [{ role: 'user', content: 'Bonjour' }],
    groqApiKey: 'guest-key',
  });
  delete req.headers.authorization;
  const res = createResponse();
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(authCalls, 0);
  assert.equal(providerArgs.groqApiKey, 'guest-key');
  assert.equal(providerArgs.maxOutput, 1000);
  assert.equal(calls.reserve.length, 0);
  assert.equal(JSON.parse(res.body).remaining, null);
});

test('api/chat refuse le Groq invité sans clé et les autres modèles sans compte', async () => {
  let providerCalls = 0;
  const handler = createChatHandler({
    authenticateRequest: async () => {
      const error = new Error('Jeton Bearer manquant');
      error.statusCode = 401;
      throw error;
    },
    getCreditCounter: () => { throw new Error('counter non attendu'); },
    callAIProvider: async () => {
      providerCalls += 1;
      return { content: 'ok', usage: {} };
    },
  });
  const bodies = [
    {
      plan: 'gratuit',
      model: 'gpt-oss-120b',
      messages: [{ role: 'user', content: 'Bonjour' }],
    },
    {
      plan: 'gratuit',
      model: 'claude-haiku-5-5',
      messages: [{ role: 'user', content: 'Bonjour' }],
      groqApiKey: 'guest-key',
    },
  ];
  for (const body of bodies) {
    const req = createRequest(body);
    delete req.headers.authorization;
    const res = createResponse();
    await handler(req, res);
    assert.equal(res.statusCode, 401);
  }
  assert.equal(providerCalls, 0);
});

test('api/chat transmet une pièce jointe avec les outils de l’agent', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  let providerCalls = 0;
  let providerMessages;
  let providerTools;
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => createCounter(calls),
    callAIProvider: async ({ messages, tools }) => {
      providerCalls += 1;
      providerMessages = messages;
      providerTools = tools;
      return { content: 'Résumé du fichier', usage: { inputTokens: 1, outputTokens: 1 } };
    },
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    messages: [{ role: 'user', content: 'Analyse ce fichier' }],
    attachments: [{ name: 'notes.txt', type: 'text/plain', content: 'Contenu du fichier' }],
  }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(providerCalls, 1);
  assert.equal(providerTools.length, 4);
  assert.match(providerMessages[0].content, /Mémoire et enchaînement/);
  assert.match(providerMessages.at(-1).content, /Contenu du fichier/);
  assert.equal(JSON.parse(res.body).message, 'Résumé du fichier');
});

test('api/chat retourne uniquement les opérations de fichiers valides', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => createCounter(calls),
    callAIProvider: async () => ({
      content: JSON.stringify({
        analysis: { summary: 'Fichier créé' },
        operations: [
          { action: 'create', path: 'src/app.js', content: 'console.log(1);' },
          { action: 'update', path: '../secret.txt', patches: [{ find: 'a', replace: 'b' }] },
        ],
      }),
      usage: { inputTokens: 1, outputTokens: 1 },
    }),
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    messages: [{ role: 'user', content: 'Crée le fichier' }],
  }), res);
  const payload = JSON.parse(res.body);
  assert.equal(res.statusCode, 200);
  assert.equal(payload.message, 'Fichier créé');
  assert.equal(payload.fileOperations.length, 1);
  assert.equal(payload.fileOperations[0].path, 'src/app.js');
});

test('api/chat retourne les opérations enregistrées pendant la boucle d’agent', async () => {
  const calls = { reserve: [], settle: [], remaining: [] };
  let providerCalls = 0;
  const handler = createChatHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getCreditCounter: () => createCounter(calls),
    callAIProvider: async () => {
      providerCalls += 1;
      if (providerCalls === 1) {
        return {
          content: '',
          toolCalls: [{
            id: 'create-1',
            type: 'function',
            function: { name: 'create_file', arguments: JSON.stringify({ path: 'note.txt', content: 'Bonjour' }) },
          }],
          usage: { inputTokens: 1, outputTokens: 1 },
        };
      }
      return { content: 'Fichier créé', toolCalls: [], usage: { inputTokens: 1, outputTokens: 1 } };
    },
  });
  const res = createResponse();
  await handler(createRequest({
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    messages: [{ role: 'user', content: 'Crée un fichier texte' }],
  }), res);
  const payload = JSON.parse(res.body);
  assert.equal(res.statusCode, 200);
  assert.equal(providerCalls, 2);
  assert.equal(payload.fileOperations.length, 1);
  assert.equal(payload.fileOperations[0].path, 'note.txt');
  assert.equal(calls.settle[0].details.inputTokens, 2);
});
