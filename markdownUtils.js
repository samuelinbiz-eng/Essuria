(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.EssuriaMarkdown = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);

  const safeUrl = (value) => {
    const url = String(value);
    return /^(?:https?:\/\/|mailto:)/i.test(url) ? url : null;
  };

  const renderInline = (value) => {
    const tokens = [];
    const stash = (html) => {
      const token = `\uE000${tokens.length}\uE001`;
      tokens.push(html);
      return token;
    };
    let text = escapeHtml(value);
    text = text.replace(/`([^`\n]+)`/g, (match, code) => stash(`<code>${code}</code>`));
    text = text.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
      const safe = safeUrl(url);
      if (!safe) return match;
      return stash(`<a href="${safe}" target="_blank" rel="noopener noreferrer">${label}</a>`);
    });
    text = text
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
      .replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/_([^_\n]+)_/g, '<em>$1</em>');
    return text.replace(/\uE000(\d+)\uE001/g, (match, index) => tokens[Number(index)] ?? match);
  };

  const renderCodeBlock = (lines, language) => {
    const normalizedLanguage = String(language || '').trim().split(/\s+/)[0].replace(/[^a-zA-Z0-9_+-]/g, '');
    const className = normalizedLanguage ? ` class="language-${escapeHtml(normalizedLanguage)}"` : '';
    return `<pre><code${className}>${escapeHtml(lines.join('\n'))}</code></pre>`;
  };

  const isClosingFence = (line, marker) => marker === '```'
    ? /^\s*```\s*$/.test(line)
    : /^\s*~~~\s*$/.test(line);

  const splitTableRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());

  const isTableSeparator = (line) => {
    const cells = splitTableRow(line);
    return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
  };

  const renderTable = (headers, rows) => {
    const head = headers.map((cell) => `<th>${renderInline(cell)}</th>`).join('');
    const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join('')}</tr>`).join('');
    return `<div class="markdown-table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  };

  function renderMarkdown(value) {
    const lines = String(value ?? '').replace(/\r\n?/g, '\n').split('\n');
    const output = [];
    let paragraph = [];
    const flushParagraph = () => {
      if (!paragraph.length) return;
      output.push(`<p>${paragraph.map((line) => renderInline(line)).join('<br>')}</p>`);
      paragraph = [];
    };

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (!line.trim()) {
        flushParagraph();
        continue;
      }

      const fence = line.match(/^\s*(```|~~~)(.*)$/);
      if (fence) {
        flushParagraph();
        const marker = fence[1];
        const language = fence[2].trim();
        const code = [];
        index += 1;
        while (index < lines.length && !isClosingFence(lines[index], marker)) {
          code.push(lines[index]);
          index += 1;
        }
        output.push(renderCodeBlock(code, language));
        continue;
      }

      const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/);
      if (heading) {
        flushParagraph();
        const level = heading[1].length;
        output.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
        continue;
      }

      if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        flushParagraph();
        output.push('<hr>');
        continue;
      }

      if (line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
        flushParagraph();
        const headers = splitTableRow(line);
        index += 2;
        const rows = [];
        while (index < lines.length && lines[index].trim() && lines[index].includes('|')) {
          rows.push(splitTableRow(lines[index]));
          index += 1;
        }
        index -= 1;
        output.push(renderTable(headers, rows));
        continue;
      }

      const quote = line.match(/^\s*>\s?(.*)$/);
      if (quote) {
        flushParagraph();
        const quoted = [quote[1]];
        while (index + 1 < lines.length) {
          const nextQuote = lines[index + 1].match(/^\s*>\s?(.*)$/);
          if (!nextQuote) break;
          quoted.push(nextQuote[1]);
          index += 1;
        }
        output.push(`<blockquote><p>${quoted.map((item) => renderInline(item)).join('<br>')}</p></blockquote>`);
        continue;
      }

      const unorderedItem = line.match(/^\s*[-+*]\s+(.+)$/);
      const orderedItem = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (unorderedItem || orderedItem) {
        flushParagraph();
        const ordered = Boolean(orderedItem);
        const pattern = ordered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-+*]\s+(.+)$/;
        const items = [];
        let item = (ordered ? orderedItem : unorderedItem)[1];
        items.push(item);
        while (index + 1 < lines.length) {
          const nextItem = lines[index + 1].match(pattern);
          if (!nextItem) break;
          items.push(nextItem[1]);
          index += 1;
        }
        const tag = ordered ? 'ol' : 'ul';
        output.push(`<${tag}>${items.map((entry) => `<li>${renderInline(entry)}</li>`).join('')}</${tag}>`);
        continue;
      }

      paragraph.push(line);
    }

    flushParagraph();
    return output.join('\n');
  }

  return { escapeHtml, renderMarkdown };
});
