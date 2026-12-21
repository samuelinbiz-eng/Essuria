const test = require('node:test');

const assert = require('node:assert/strict');

const { agentTools, executeToolCall, runAgent } = require('./agent');

const attachments = [{ name: 'notes.txt', type: 'text/plain', content: 'Contenu du fichier' }];

test('executeToolCall lit uniquement la pièce jointe demandée', () => {
  const result = executeToolCall({
    function: { name: 'analyze_file', arguments: JSON.stringify({ file_name: 'notes.txt' }) },
  }, attachments);
  assert.deepEqual(result, attachments[0]);
  assert.deepEqual(executeToolCall({ function: { name: 'unknown', arguments: '{}' } }, attachments), { error: 'Outil inconnu' });
  assert.deepEqual(executeToolCall({ function: { name: 'analyze_file', arguments: '{"file_name":"absent.txt"}' } }, attachments), { error: 'Pièce jointe introuvable : absent.txt' });
});

test('runAgent enchaîne l’appel d’outil puis produit une réponse', async () => {
  const calls = [];
  const result = await runAgent({
    callProvider: async (args) => {
      calls.push(args);
      if (calls.length === 1) {
        return {
          content: '',
          toolCalls: [{
            id: 'call-1',
            type: 'function',
            function: { name: 'analyze_file', arguments: JSON.stringify({ file_name: 'notes.txt' }) },
          }],
          usage: { inputTokens: 10, outputTokens: 2 },
        };
      }
      return { content: 'Voici le résumé.', toolCalls: [], usage: { inputTokens: 20, outputTokens: 5 } };
    },
    model: 'test-model',
    messages: [{ role: 'user', content: 'Analyse notes.txt' }],
    maxOutput: 100,
    attachments,
    tools: agentTools,
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].tools, agentTools);
  assert.equal(calls[1].messages.at(-1).role, 'tool');
  assert.equal(calls[1].messages.at(-1).tool_call_id, 'call-1');
  assert.match(calls[1].messages.at(-1).content, /Contenu du fichier/);
  assert.equal(result.content, 'Voici le résumé.');
  assert.deepEqual(result.usage, { inputTokens: 30, outputTokens: 7 });
});

test('runAgent ne fait pas d’appel d’outil sans outils disponibles', async () => {
  let calls = 0;
  const result = await runAgent({
    callProvider: async () => {
      calls += 1;
      return { content: 'Bonjour !', toolCalls: [], usage: { inputTokens: 1, outputTokens: 1 } };
    },
    model: 'test-model',
    messages: [{ role: 'user', content: 'Bonjour' }],
    maxOutput: 100,
  });
  assert.equal(calls, 1);
  assert.equal(result.content, 'Bonjour !');
});
