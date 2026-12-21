function firstText(...values) {
  const value = values.find((item) => typeof item === 'string' && item.trim());
  return value ? value.trim() : '';
}

function normalizeAssistantContent(content) {
  if (typeof content !== 'string') return content;
  const trimmed = content.trim();
  const looksStructured = trimmed.includes('{') || trimmed.includes('[') || /^```(?:json)?/i.test(trimmed);
  if (!looksStructured) return content;
  const withoutFence = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const fencedBlocks = [...trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map((match) => match[1]);
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  const candidates = [...fencedBlocks, trimmed, withoutFence];
  if (start >= 0 && end > start) candidates.push(trimmed.slice(start, end + 1));
  let parsed;
  let parsedSuccessfully = false;
  for (const candidate of candidates) {
    try {
      parsed = JSON.parse(candidate);
      parsedSuccessfully = true;
      break;
    } catch {}
  }
  if (!parsedSuccessfully) return content;
  if (typeof parsed === 'string') return parsed;
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const text = firstText(
      parsed.analysis?.summary,
      typeof parsed.analysis === 'string' ? parsed.analysis : '',
      parsed.message,
      parsed.content,
      parsed.response,
      parsed.summary,
      parsed.reasoning?.goal,
    );
    if (text) return text;
    const operations = Array.isArray(parsed.operations)
      ? parsed.operations.map((operation) => firstText(operation?.description, operation?.path)).filter(Boolean).join('\n')
      : '';
    if (operations) return operations;
  }
  return 'Réponse structurée reçue, mais aucun texte lisible n’a été trouvé.';
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { normalizeAssistantContent };
}
