const test = require('node:test');

const assert = require('node:assert/strict');

const authHandler = require('../api/auth');
const creditsHandler = require('../api/credits');
const checkHandler = require('../api/credits/check');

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

test('les routes Vercel exigent la bonne méthode et un jeton', async () => {
  const cases = [
    [authHandler, { method: 'POST', headers: {}, url: '/api/auth' }, 405],
    [creditsHandler, { method: 'POST', headers: {}, url: '/api/credits' }, 405],
    [checkHandler, { method: 'GET', headers: {}, url: '/api/credits/check' }, 405],
    [authHandler, { method: 'GET', headers: {}, url: '/api/auth' }, 401],
    [creditsHandler, { method: 'GET', headers: {}, url: '/api/credits' }, 401],
    [checkHandler, { method: 'POST', headers: {}, url: '/api/credits/check', body: {} }, 401],
  ];
  for (const [handler, req, expectedStatus] of cases) {
    const res = createResponse();
    await handler(req, res);
    assert.equal(res.statusCode, expectedStatus);
  }
});
