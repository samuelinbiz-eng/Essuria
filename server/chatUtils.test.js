const test = require('node:test');

const assert = require('node:assert/strict');

const { normalizeChatInput, estimateInputTokens } = require('./chatUtils');

test('normalizeChatInput ajoute le contenu des fichiers au message', () => {
  const messages = normalizeChatInput({
    messages: [{ role: 'user', content: 'Analyse ce fichier' }],
    attachments: [{ name: 'notes.txt', type: 'text/plain', content: 'Contenu du fichier' }],
  });
  assert.equal(messages[0].content, 'Analyse ce fichier\n\n[Fichier : notes.txt]\nContenu du fichier');
  assert.equal(estimateInputTokens(messages), Math.ceil(JSON.stringify(messages).length / 3));
});

test('normalizeChatInput refuse un dernier message qui n’est pas utilisateur', () => {
  assert.throws(
    () => normalizeChatInput({ messages: [{ role: 'assistant', content: 'Réponse' }] }),
    /dernier message/,
  );
});

test('normalizeChatInput limite le nombre de fichiers', () => {
  const attachments = Array.from({ length: 6 }, (_, index) => ({
    name: `fichier-${index}.txt`,
    type: 'text/plain',
    content: 'texte',
  }));
  assert.throws(() => normalizeChatInput({ messages: [{ role: 'user', content: 'Test' }], attachments }), /Pièces jointes invalides/);
});
