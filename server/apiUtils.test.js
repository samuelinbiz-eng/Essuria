const test = require('node:test');

const assert = require('node:assert/strict');

const { httpError, sendJson, getQueryParam, parseJsonBody } = require('./apiUtils');

test('sendJson écrit une réponse JSON', () => {
  const res = {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(body) {
      this.body = body;
    },
  };
  sendJson(res, 200, { ok: true });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, '{"ok":true}');
  assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8');
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('getQueryParam lit les paramètres de l’URL', () => {
  const req = { url: '/api/credits?plan=pro' };
  assert.equal(getQueryParam(req, 'plan'), 'pro');
  assert.equal(getQueryParam(req, 'missing'), null);
});

test('parseJsonBody accepte les objets et les chaînes JSON', async () => {
  assert.deepEqual(await parseJsonBody({ body: { plan: 'pro' } }), { plan: 'pro' });
  assert.deepEqual(await parseJsonBody({ body: '{"plan":"gratuit"}' }), { plan: 'gratuit' });
});

test('httpError conserve le code HTTP', () => {
  const error = httpError(401, 'Non autorisé');
  assert.equal(error.statusCode, 401);
  assert.equal(error.message, 'Non autorisé');
});
