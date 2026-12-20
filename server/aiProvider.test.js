const test = require('node:test');

const assert = require('node:assert/strict');

const { createAIProvider } = require('./aiProvider');

const messages = [{ role: 'user', content: 'Bonjour' }];

test('createAIProvider appelle un endpoint compatible OpenAI', async () => {
  let request;
  const fetchImpl = async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          choices: [{ message: { content: 'Réponse du modèle' } }],
          usage: { prompt_tokens: 10, output_tokens: 5 },
        };
      },
    };
  };
  const provider = createAIProvider({
    fetchImpl,
    env: {
      AI_API_KEY: 'test-key',
      AI_BASE_URL: 'https://example.test/v1/',
      AI_MODEL_MAP: JSON.stringify({ 'claude-haiku-5-5': 'gpt-test' }),
    },
  });
  const result = await provider({ model: 'claude-haiku-5-5', messages, maxOutput: 1000 });
  assert.equal(result.content, 'Réponse du modèle');
  assert.deepEqual(result.usage, { inputTokens: 10, outputTokens: 5 });
  assert.equal(request.url, 'https://example.test/v1/chat/completions');
  assert.equal(request.options.headers.Authorization, 'Bearer test-key');
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, 'gpt-test');
  assert.equal(body.max_tokens, 1000);
});

test('createAIProvider refuse une erreur du fournisseur', async () => {
  const provider = createAIProvider({
    fetchImpl: async () => ({ ok: false, status: 500, async json() { return {}; } }),
    env: { AI_API_KEY: 'test-key', AI_MODEL_MAP: JSON.stringify({ 'claude-haiku-5-5': 'gpt-test' }) },
  });
  await assert.rejects(provider({ model: 'claude-haiku-5-5', messages, maxOutput: 1000 }), /Erreur du fournisseur IA/);
});

test('createAIProvider exige une correspondance de modèle', async () => {
  const provider = createAIProvider({
    fetchImpl: async () => { throw new Error('fetch non attendu'); },
    env: { AI_API_KEY: 'test-key', AI_MODEL_MAP: '{}' },
  });
  await assert.rejects(provider({ model: 'claude-haiku-5-5', messages, maxOutput: 1000 }), /Modèle non configuré/);
});
