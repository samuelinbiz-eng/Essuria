const test = require('node:test');
const assert = require('node:assert/strict');
const { renderMarkdown } = require('../markdownUtils.js');

test('renders common Markdown blocks and inline styles', () => {
  const html = renderMarkdown('# Titre\n\n**Gras** et *italique* avec `code`.\n\n- un\n- deux\n\n[site](https://example.com)');
  assert.match(html, /<h1>Titre<\/h1>/);
  assert.match(html, /<strong>Gras<\/strong>/);
  assert.match(html, /<em>italique<\/em>/);
  assert.match(html, /<code>code<\/code>/);
  assert.match(html, /<ul><li>un<\/li><li>deux<\/li><\/ul>/);
  assert.match(html, /<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer">site<\/a>/);
});

test('escapes HTML and rejects unsafe links', () => {
  const html = renderMarkdown('<img src=x onerror=alert(1)> [clic](javascript:alert(1))');
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('href="javascript:'));
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /\[clic\]\(javascript:alert\(1\)\)/);
});

test('renders fenced code, quotes, tables and horizontal rules safely', () => {
  const html = renderMarkdown('```js\nconst value = "<tag>";\n```\n\n> citation\n\nA | B\n--- | ---\n1 | 2\n\n---');
  assert.match(html, /<pre><code class="language-js">const value = &quot;&lt;tag&gt;&quot;;<\/code><\/pre>/);
  assert.match(html, /<blockquote><p>citation<\/p><\/blockquote>/);
  assert.match(html, /<table><thead><tr><th>A<\/th><th>B<\/th><\/tr><\/thead>/);
  assert.match(html, /<td>1<\/td><td>2<\/td>/);
  assert.match(html, /<hr>/);
});

test('handles empty input and multiline paragraphs', () => {
  assert.equal(renderMarkdown(''), '');
  assert.equal(renderMarkdown(null), '');
  assert.equal(renderMarkdown('première\ndeuxième'), '<p>première<br>deuxième</p>');
});
