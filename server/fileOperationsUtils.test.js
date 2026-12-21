const test = require('node:test');
const assert = require('node:assert/strict');
const { applyFileOperations, hasExplicitFileReference, isTextWorkspaceFile, mergeFileOperations, normalizeFilePath, parseFileOperations } = require('../fileOperationsUtils.js');

test('parseFileOperations lit les opérations structurées et les blocs JSON', () => {
  const content = '```json\n{"operations":[{"action":"create","path":"src/app.js","content":"console.log(1)"},{"action":"modify","path":"src/app.js","patches":[{"find":"1","replace":"2"}]}]}\n```';
  const operations = parseFileOperations(content);
  assert.equal(operations.length, 2);
  assert.equal(operations[0].action, 'create');
  assert.equal(operations[1].action, 'update');
  assert.deepEqual(parseFileOperations('Bonjour'), []);
  const wrapped = parseFileOperations(`Voici le fichier demandé :\n${JSON.stringify({ operations: [{ action: 'create', path: 'note.txt', content: 'Bonjour' }] })}\nC’est fait.`);
  assert.equal(wrapped.length, 1);
  assert.equal(wrapped[0].path, 'note.txt');
});

test('normalizeFilePath refuse les chemins absolus et la traversée de dossiers', () => {
  assert.equal(normalizeFilePath('src/app.js'), 'src/app.js');
  assert.equal(normalizeFilePath('../secret.txt'), null);
  assert.equal(normalizeFilePath('/etc/passwd'), null);
  assert.equal(normalizeFilePath('C:\\secret.txt'), null);
  assert.equal(normalizeFilePath('src//app.js'), null);
});

test('applyFileOperations crée, modifie, transforme et supprime des fichiers locaux', () => {
  const created = applyFileOperations([], [{ action: 'create', path: 'note.txt', content: 'Bonjour' }]);
  assert.deepEqual(created.errors, []);
  assert.equal(created.files[0].content, 'Bonjour');
  const updated = applyFileOperations(created.files, [{ action: 'update', path: 'note.txt', patches: [{ find: 'Bonjour', replace: 'Salut' }] }]);
  assert.equal(updated.files[0].content, 'Salut');
  const transformed = applyFileOperations(updated.files, [{ action: 'transform', path: 'note.txt', content: 'Nouveau' }]);
  assert.equal(transformed.files[0].content, 'Nouveau');
  const deleted = applyFileOperations(transformed.files, [{ action: 'delete', path: 'note.txt' }]);
  assert.equal(deleted.files.length, 0);
});

test('applyFileOperations protège les fichiers existants et signale les patches absents', () => {
  const files = [{ path: 'note.txt', content: 'Bonjour' }];
  const existing = applyFileOperations(files, [{ action: 'create', path: 'note.txt', content: 'Remplacement' }]);
  assert.equal(existing.files[0].content, 'Bonjour');
  assert.match(existing.errors[0], /existe déjà/);
  const missing = applyFileOperations(files, [{ action: 'update', path: 'note.txt', patches: [{ find: 'Absent', replace: 'X' }] }]);
  assert.equal(missing.files[0].content, 'Bonjour');
  assert.match(missing.errors[0], /Patch introuvable/);
  const emptyReplacement = applyFileOperations(files, [{ action: 'update', path: 'note.txt', patches: [{ find: 'Absent', replace: '' }] }]);
  assert.match(emptyReplacement.errors[0], /Patch introuvable/);
  const repeated = applyFileOperations(files, [{ action: 'update', path: 'note.txt', patches: [{ find: 'Bonjour', replace: 'Salut' }] }]);
  const repeatedAgain = applyFileOperations(repeated.files, [{ action: 'update', path: 'note.txt', patches: [{ find: 'Bonjour', replace: 'Salut' }] }]);
  assert.deepEqual(repeatedAgain.errors, []);
  assert.equal(repeatedAgain.files[0].content, 'Salut');
});

test('hasExplicitFileReference distingue une salutation d’une demande de fichier', () => {
  assert.equal(hasExplicitFileReference('Salut robotique'), false);
  assert.equal(hasExplicitFileReference('Modifie notes.txt'), true);
  assert.equal(hasExplicitFileReference('Analyse le script Python'), true);
  assert.equal(hasExplicitFileReference('Crée un PDF'), true);
  assert.equal(hasExplicitFileReference('Génère du code Python'), true);
  assert.equal(hasExplicitFileReference('Crée un document Word'), true);
});

test('isTextWorkspaceFile exclut les PDF et les fichiers binaires', () => {
  assert.equal(isTextWorkspaceFile({ path: 'notes.txt' }), true);
  assert.equal(isTextWorkspaceFile({ path: 'script.py' }), true);
  assert.equal(isTextWorkspaceFile({ path: 'notes.pdf' }), false);
  assert.equal(isTextWorkspaceFile({ path: 'photo.png' }), false);
});

test('applyFileOperations refuse de fabriquer un faux fichier binaire', () => {
  const result = applyFileOperations([], [{ action: 'create', path: 'notes.pdf', content: '%PDF-factice' }]);
  assert.equal(result.files.length, 0);
  assert.match(result.errors[0], /format.*pas pris en charge/);
});

test('mergeFileOperations déduplique les opérations sans perdre la chaîne', () => {
  const create = { action: 'create', path: 'note.txt', content: 'Bonjour' };
  const update = { action: 'update', path: 'note.txt', patches: [{ find: 'Bonjour', replace: 'Salut' }] };
  const merged = mergeFileOperations([create], [create, update]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].action, 'create');
  assert.equal(merged[1].action, 'update');
});
