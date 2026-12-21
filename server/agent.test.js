const test = require('node:test');
const assert = require('node:assert/strict');
const { agentTools, createAgentState, executeToolCall, runAgent } = require('./agent');

const attachments = [{ name: 'notes.txt', type: 'text/plain', content: 'Bonjour' }];

function toolCall(name, args, id = 'call-1') {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(args) } };
}

test('les outils lit, créent et modifient partagent le même état', () => {
  const state = createAgentState(attachments);
  assert.equal(executeToolCall(toolCall('analyze_file', { file_name: 'notes.txt' }), state).content, 'Bonjour');
  assert.equal(executeToolCall(toolCall('create_file', { path: 'script.py', content: 'print(1)' }), state).status, 'recorded');
  assert.equal(executeToolCall(toolCall('update_file', { path: 'script.py', patches: [{ find: '1', replace: '2' }] }), state).status, 'recorded');
  assert.equal(state.files.find((file) => file.path === 'script.py').content, 'print(2)');
  assert.equal(state.operations.length, 2);
  assert.match(executeToolCall(toolCall('analyze_file', { file_name: 'absent.txt' }), state).error, /introuvable/);
});

test('runAgent enchaîne les appels et réinjecte chaque résultat dans la mémoire', async () => {
  const calls = [];
  const result = await runAgent({
    callProvider: async (args) => {
      calls.push(args);
      if (calls.length === 1) {
        return { content: '', toolCalls: [toolCall('analyze_file', { file_name: 'notes.txt' }, 'read')], usage: { inputTokens: 1, outputTokens: 1 } };
      }
      if (calls.length === 2) {
        return { content: '', toolCalls: [toolCall('create_file', { path: 'resume.txt', content: 'Contenu créé' }, 'create')], usage: { inputTokens: 2, outputTokens: 2 } };
      }
      if (calls.length === 3) {
        return { content: '', toolCalls: [toolCall('update_file', { path: 'resume.txt', patches: [{ find: 'créé', replace: 'modifié' }] }, 'update')], usage: { inputTokens: 3, outputTokens: 3 } };
      }
      return { content: 'C’est fait.', toolCalls: [], usage: { inputTokens: 4, outputTokens: 4 } };
    },
    model: 'test-model',
    messages: [{ role: 'user', content: 'Lis notes.txt, crée resume.txt puis modifie-le' }],
    maxOutput: 100,
    attachments,
    tools: agentTools,
  });
  assert.equal(calls.length, 4);
  assert.equal(calls[1].messages.at(-1).role, 'tool');
  assert.match(calls[1].messages.at(-1).content, /Bonjour/);
  assert.equal(calls[2].messages.at(-1).role, 'tool');
  assert.match(calls[2].messages.at(-1).content, /recorded/);
  assert.equal(calls[3].messages.at(-1).role, 'tool');
  assert.equal(result.content, 'C’est fait.');
  assert.equal(result.operations.length, 2);
  assert.equal(result.operations[0].path, 'resume.txt');
  assert.equal(result.operations[1].action, 'update');
  assert.deepEqual(result.usage, { inputTokens: 10, outputTokens: 10 });
});

test('runAgent ne fait qu’un appel lorsqu’aucun outil n’est disponible', async () => {
  let calls = 0;
  const result = await runAgent({
    callProvider: async () => {
      calls += 1;
      return { content: 'Bonjour', usage: { inputTokens: 1, outputTokens: 1 } };
    },
    model: 'test-model',
    messages: [{ role: 'user', content: 'Bonjour' }],
    maxOutput: 100,
  });
  assert.equal(calls, 1);
  assert.equal(result.content, 'Bonjour');
  assert.deepEqual(result.operations, []);
});

test('runAgent borne les boucles infinies', async () => {
  await assert.rejects(runAgent({
    callProvider: async () => ({ content: '', toolCalls: [toolCall('list_files', {})], usage: {} }),
    model: 'test-model',
    messages: [{ role: 'user', content: 'Liste les fichiers' }],
    maxOutput: 100,
    tools: agentTools,
    maxToolRounds: 1,
  }), /Nombre maximal/);
});
