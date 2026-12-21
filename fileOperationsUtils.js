(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.EssuriaFiles = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_OPERATIONS = 20;
  const MAX_CONTENT_LENGTH = 100000;
  const ACTIONS = new Set(['create', 'update', 'transform', 'delete']);

  function normalizeFilePath(value) {
    if (typeof value !== 'string') return null;
    const path = value.trim().replace(/\\/g, '/');
    if (!path || path.length > 200 || path.startsWith('/') || /[\0:]/.test(path)) return null;
    const segments = path.split('/');
    if (segments.some((segment) => !segment || segment === '.' || segment === '..')) return null;
    return path;
  }

  function inferType(path) {
    const extension = String(path || '').split('.').pop().toLowerCase();
    return {
      txt: 'text/plain',
      md: 'text/markdown',
      csv: 'text/csv',
      json: 'application/json',
      html: 'text/html',
      css: 'text/css',
      js: 'text/javascript',
      ts: 'text/typescript',
      svg: 'image/svg+xml',
      xml: 'application/xml',
    }[extension] || 'text/plain';
  }

  function parseJson(content) {
    const trimmed = String(content || '').trim();
    if (!trimmed) return null;
    const fencedBlocks = [...trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map((match) => match[1]);
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    const candidates = [...fencedBlocks, trimmed];
    if (start >= 0 && end > start) candidates.push(trimmed.slice(start, end + 1));
    for (const candidate of candidates) {
      try {
        const parsed = JSON.parse(candidate);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return null;
  }

  function normalizeOperation(operation) {
    if (!operation || typeof operation !== 'object') return null;
    const action = operation.action === 'modify' ? 'update' : operation.action;
    if (!ACTIONS.has(action)) return null;
    const path = normalizeFilePath(operation.path);
    if (!path) return null;
    const normalized = {
      action,
      path,
      description: typeof operation.description === 'string' ? operation.description.slice(0, 300) : '',
      mime_or_kind: typeof operation.mime_or_kind === 'string' ? operation.mime_or_kind.slice(0, 100) : '',
    };
    if (action === 'create' || action === 'transform') {
      if (typeof operation.content !== 'string' || operation.content.length > MAX_CONTENT_LENGTH) return null;
      normalized.content = operation.content;
      return normalized;
    }
    if (action === 'delete') return normalized;
    if (Array.isArray(operation.patches)) {
      if (operation.patches.length > 50) return null;
      const patches = operation.patches.map((patch) => {
        if (!patch || typeof patch.find !== 'string' || typeof patch.replace !== 'string' || !patch.find
          || patch.find.length > MAX_CONTENT_LENGTH || patch.replace.length > MAX_CONTENT_LENGTH) return null;
        return { find: patch.find, replace: patch.replace };
      });
      if (patches.some((patch) => !patch)) return null;
      normalized.patches = patches;
      return normalized;
    }
    if (typeof operation.content === 'string' && operation.content.length <= MAX_CONTENT_LENGTH) {
      normalized.content = operation.content;
      return normalized;
    }
    return null;
  }

  function parseFileOperations(content) {
    const parsed = parseJson(content);
    if (!parsed || !Array.isArray(parsed.operations)) return [];
    return parsed.operations.slice(0, MAX_OPERATIONS).map(normalizeOperation).filter(Boolean);
  }

  function applyFileOperations(files, operations) {
    const result = (Array.isArray(files) ? files : []).map((file) => {
      const path = normalizeFilePath(file?.path || file?.name);
      return path ? {
        path,
        name: path.split('/').pop(),
        content: typeof file.content === 'string' ? file.content : '',
        type: typeof file.type === 'string' ? file.type : inferType(path),
      } : null;
    }).filter(Boolean);
    const errors = [];

    for (const rawOperation of Array.isArray(operations) ? operations : []) {
      const operation = normalizeOperation(rawOperation);
      if (!operation) {
        errors.push('Opération de fichier invalide.');
        continue;
      }
      const index = result.findIndex((file) => file.path === operation.path);
      if (operation.action !== 'delete' && !isTextWorkspaceFile(operation)) {
        errors.push(`Le format de ${operation.path} n’est pas pris en charge pour la création ou la modification.`);
        continue;
      }
      if (operation.action === 'create') {
        if (index >= 0) {
          if (result[index].content !== operation.content) errors.push(`Le fichier ${operation.path} existe déjà.`);
          continue;
        }
        result.push({
          path: operation.path,
          name: operation.path.split('/').pop(),
          content: operation.content,
          type: inferType(operation.path),
        });
        continue;
      }
      if (operation.action === 'delete') {
        if (index >= 0) result.splice(index, 1);
        continue;
      }
      if (index < 0) {
        errors.push(`Fichier introuvable : ${operation.path}`);
        continue;
      }
      if (operation.action === 'transform' || typeof operation.content === 'string') {
        result[index].content = operation.content;
        continue;
      }
      let content = result[index].content;
      let valid = true;
      for (const patch of operation.patches || []) {
        const position = content.indexOf(patch.find);
        if (position >= 0) {
          content = `${content.slice(0, position)}${patch.replace}${content.slice(position + patch.find.length)}`;
        } else if (!patch.replace || !content.includes(patch.replace)) {
          errors.push(`Patch introuvable dans ${operation.path}.`);
          valid = false;
          break;
        }
      }
      if (valid) result[index].content = content;
    }
    return { files: result, errors };
  }

  function mergeFileOperations(...groups) {
    const seen = new Set();
    const merged = [];
    for (const group of groups) {
      for (const operation of Array.isArray(group) ? group : []) {
        const normalized = normalizeOperation(operation);
        if (!normalized) continue;
        const key = JSON.stringify({
          action: normalized.action,
          path: normalized.path,
          content: normalized.content ?? null,
          patches: normalized.patches ?? null,
        });
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(normalized);
        if (merged.length >= MAX_OPERATIONS) return merged;
      }
    }
    return merged;
  }

  function hasExplicitFileReference(value) {
    const text = String(value || '');
    const fileAction = /\b(?:crée|créer|modifie|modifier|génère|générer|transforme|supprime|efface|fabrique)(?=\s|$|[.,!?;:])/i.test(text);
    const sourceWord = /\b(?:code|python|javascript|typescript|java|php|ruby|sql)\b/i.test(text);
    return /(?:^|[\s(])(?:[\w.-]+\/)*[\w.-]+\.(?:txt|md|csv|json|py|js|ts|html|css|xml|svg|pdf)\b/i.test(text)
      || /\b(?:fichiers?|scripts?|documents?|code source|pdf|txt|csv|json|html|css|xml|svg)\b/i.test(text)
      || (fileAction && sourceWord);
  }

  function isTextWorkspaceFile(file) {
    const extension = String(file?.path || file?.name || '').split('.').pop().toLowerCase();
    return ['txt', 'md', 'csv', 'json', 'py', 'js', 'ts', 'html', 'css', 'xml', 'svg'].includes(extension);
  }

  return { applyFileOperations, hasExplicitFileReference, inferType, isTextWorkspaceFile, mergeFileOperations, normalizeFileOperation: normalizeOperation, normalizeFilePath, parseFileOperations };
});
