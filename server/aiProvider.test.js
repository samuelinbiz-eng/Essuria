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

test('createAIProvider route GPT OSS 120B vers Groq', async () => {
  let request;
  const provider = createAIProvider({
    fetchImpl: async (url, options) => {
      request = { url, options };
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            choices: [{ message: { content: 'Réponse Groq' } }],
            usage: { prompt_tokens: 10, output_tokens: 5 },
          };
        },
      };
    },
    env: { GROQ_API_KEY: 'groq-test-key' },
  });
  const result = await provider({ model: 'gpt-oss-120b', messages, maxOutput: 1000 });
  assert.equal(result.content, 'Réponse Groq');
  assert.equal(request.url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(request.options.headers.Authorization, 'Bearer groq-test-key');
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, 'openai/gpt-oss-120b');
});

test('createAIProvider exige GROQ_API_KEY pour GPT OSS 120B', async () => {
  const provider = createAIProvider({
    fetchImpl: async () => { throw new Error('fetch non attendu'); },
    env: { AI_API_KEY: 'test-key' },
  });
  await assert.rejects(provider({ model: 'gpt-oss-120b', messages, maxOutput: 1000 }), /GROQ_API_KEY non configurée/);
});

test('createAIProvider privilégie la clé Groq fournie pour la requête', async () => {
  let authorization;
  const provider = createAIProvider({
    fetchImpl: async (url, options) => {
      authorization = options.headers.Authorization;
      return {
        ok: true,
        status: 200,
        async json() {
          return { choices: [{ message: { content: 'ok' } }], usage: {} };
        },
      };
    },
    env: { GROQ_API_KEY: 'env-key' },
  });
  await provider({ model: 'gpt-oss-120b', messages, maxOutput: 1000, groqApiKey: 'request-key' });
  assert.equal(authorization, 'Bearer request-key');
});

test('createAIProvider transmet les outils et retourne les tool_calls', async () => {
  const tools = [{ type: 'function', function: { name: 'analyze_file' } }];
  let requestBody;
  const provider = createAIProvider({
    fetchImpl: async (url, options) => {
      requestBody = JSON.parse(options.body);
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            choices: [{
              message: {
                content: null,
                tool_calls: [{ id: 'call-1', type: 'function', function: { name: 'analyze_file', arguments: '{}' } }],
              },
            }],
            usage: { prompt_tokens: 2, output_tokens: 1 },
          };
        },
      };
    },
    env: { AI_API_KEY: 'test-key', AI_MODEL_MAP: JSON.stringify({ 'claude-haiku-5-5': 'gpt-test' }) },
  });
  const result = await provider({ model: 'claude-haiku-5-5', messages, maxOutput: 1000, tools });
  assert.deepEqual(requestBody.tools, tools);
  assert.equal(requestBody.tool_choice, 'auto');
  assert.equal(result.content, '');
  assert.equal(result.toolCalls.length, 1);
});

test('createAIProvider refuse une réponse sans contenu ni outil', async () => {
  const provider = createAIProvider({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return { choices: [{ message: { content: null } }], usage: {} };
      },
    }),
    env: { AI_API_KEY: 'test-key', AI_MODEL_MAP: JSON.stringify({ 'claude-haiku-5-5': 'gpt-test' }) },
  });
  await assert.rejects(provider({ model: 'claude-haiku-5-5', messages, maxOutput: 1000 }), /Réponse du fournisseur IA invalide/);
});
