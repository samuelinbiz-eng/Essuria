const test = require('node:test');

const assert = require('node:assert/strict');

const { normalizeAssistantContent } = require('../responseUtils');

test('normalizeAssistantContent extrait le résumé lisible du schéma Essuria', () => {
  const content = JSON.stringify({
    reasoning: { goal: 'Analyser la demande' },
    analysis: { summary: 'Voici la réponse lisible.' },
    operations: [],
  });
  assert.equal(normalizeAssistantContent(content), 'Voici la réponse lisible.');
});

test('normalizeAssistantContent convertit les blocs JSON et les descriptions d’opérations', () => {
  const content = '```json\n{"operations":[{"description":"Créer le fichier"},{"path":"test.js"}]}\n```';
  assert.equal(normalizeAssistantContent(content), 'Créer le fichier\ntest.js');
});

test('normalizeAssistantContent extrait un JSON entouré de texte sans l’afficher', () => {
  const content = `Voici le fichier demandé :\n${JSON.stringify({ analysis: { summary: 'Fichier créé' }, operations: [{ path: 'note.txt' }] })}\nC’est fait.`;
  assert.equal(normalizeAssistantContent(content), 'Fichier créé');
});

test('normalizeAssistantContent conserve le texte ordinaire et masque les JSON sans texte lisible', () => {
  assert.equal(normalizeAssistantContent('Bonjour'), 'Bonjour');
  const unknown = normalizeAssistantContent('{"foo":"bar"}');
  assert.equal(unknown, 'Réponse structurée reçue, mais aucun texte lisible n’a été trouvé.');
  assert.ok(!unknown.includes('foo'));
});
