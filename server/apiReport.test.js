const test = require('node:test');

const assert = require('node:assert/strict');

const { createReportHandler } = require('../api/report');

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

function createRequest(body, method = 'POST') {
  return {
    method,
    headers: { authorization: 'Bearer token' },
    url: '/api/report',
    body,
  };
}

function createDb(calls) {
  return {
    collection(name) {
      calls.collection = name;
      return {
        async add(document) {
          calls.document = document;
        },
      };
    },
  };
}

test('api/report enregistre un signal authentifié dans Firestore', async () => {
  const calls = {};
  const handler = createReportHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getDb: () => createDb(calls),
    now: () => new Date('2026-01-01T00:00:00.000Z'),
  });
  const res = createResponse();
  await handler(createRequest({
    prompt: 'Bonjour',
    response: 'Bonjour !',
    model: 'claude-haiku-5-5',
  }), res);
  assert.equal(res.statusCode, 201);
  assert.equal(calls.collection, 'reports');
  assert.equal(calls.document.userId, 'user-1');
  assert.equal(calls.document.prompt, 'Bonjour');
  assert.equal(calls.document.response, 'Bonjour !');
  assert.equal(calls.document.model, 'claude-haiku-5-5');
  assert.equal(calls.document.createdAt.toISOString(), '2026-01-01T00:00:00.000Z');
});

test('api/report refuse une réponse vide et une méthode incorrecte', async () => {
  const calls = {};
  const handler = createReportHandler({
    authenticateRequest: async () => ({ uid: 'user-1' }),
    getDb: () => createDb(calls),
  });
  const invalidResponse = createResponse();
  await handler(createRequest({ prompt: 'Bonjour', response: ' ' }), invalidResponse);
  assert.equal(invalidResponse.statusCode, 400);
  assert.equal(calls.document, undefined);
  const invalidMethod = createResponse();
  await handler(createRequest({}, 'GET'), invalidMethod);
  assert.equal(invalidMethod.statusCode, 405);
});

test('api/report exige une authentification valide', async () => {
  const calls = {};
  const handler = createReportHandler({
    authenticateRequest: async () => {
      const error = new Error('Authentification invalide');
      error.statusCode = 401;
      throw error;
    },
    getDb: () => createDb(calls),
  });
  const res = createResponse();
  await handler(createRequest({ prompt: 'Bonjour', response: 'Bonjour !' }), res);
  assert.equal(res.statusCode, 401);
  assert.equal(calls.document, undefined);
});
