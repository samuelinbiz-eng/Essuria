const { applyFileOperations, normalizeFileOperation, normalizeFilePath } = require('../fileOperationsUtils');

const agentTools = Object.freeze([
  {
    type: 'function',
    function: {
      name: 'list_files',
      description: 'Liste les fichiers disponibles dans la requête et ceux créés pendant l’agent.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyze_file',
      description: 'Lit le contenu d’un fichier fourni ou créé pendant la conversation.',
      parameters: {
        type: 'object',
        properties: { file_name: { type: 'string', description: 'Nom exact du fichier à lire.' } },
        required: ['file_name'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_file',
      description: 'Enregistre une opération de création de fichier texte pour le workspace local de l’utilisateur.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Chemin relatif du nouveau fichier.' },
          content: { type: 'string', description: 'Contenu texte complet du fichier.' },
          mime_or_kind: { type: 'string', description: 'Type ou catégorie du fichier.' },
          description: { type: 'string', description: 'Raison de la création.' },
        },
        required: ['path', 'content'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_file',
      description: 'Enregistre une modification ou un remplacement de fichier texte pour le workspace local de l’utilisateur.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Chemin relatif du fichier à modifier.' },
          content: { type: 'string', description: 'Nouveau contenu complet, si le fichier est remplacé.' },
          patches: {
            type: 'array',
            description: 'Remplacements ciblés à appliquer dans l’ordre.',
            items: {
              type: 'object',
              properties: {
                find: { type: 'string' },
                replace: { type: 'string' },
              },
              required: ['find', 'replace'],
              additionalProperties: false,
            },
          },
          mime_or_kind: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['path'],
        additionalProperties: false,
      },
    },
  },
]);

function createAgentState(attachments) {
  const files = (Array.isArray(attachments) ? attachments : []).map((attachment) => {
    const path = normalizeFilePath(attachment?.name);
    if (!path || typeof attachment.content !== 'string') return null;
    return {
      path,
      name: path.split('/').pop(),
      type: typeof attachment.type === 'string' ? attachment.type : 'text/plain',
      content: attachment.content,
    };
  }).filter(Boolean);
  return { files, operations: [] };
}

function findFile(files, fileName) {
  return files.find((file) => file.path === fileName || file.name === fileName);
}

function executeToolCall(toolCall, state) {
  const toolName = toolCall?.function?.name;
  if (!['list_files', 'analyze_file', 'create_file', 'update_file'].includes(toolName)) {
    return { error: 'Outil inconnu' };
  }
  if (!state || !Array.isArray(state.files) || !Array.isArray(state.operations)) {
    return { error: 'État de l’agent invalide' };
  }
  let args;
  try {
    args = JSON.parse(toolCall.function.arguments || '{}');
  } catch {
    return { error: 'Arguments JSON invalides' };
  }
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    return { error: 'Arguments JSON invalides' };
  }
  if (toolName === 'list_files') {
    return { files: state.files.map((file) => ({ path: file.path, name: file.name, type: file.type })) };
  }
  if (toolName === 'analyze_file') {
    const fileName = typeof args.file_name === 'string' ? args.file_name.trim() : '';
    const file = findFile(state.files, fileName);
    if (!file) return { error: `Fichier introuvable : ${fileName}` };
    return { name: file.name, type: file.type, content: file.content };
  }
  const path = normalizeFilePath(args.path || args.file_name);
  if (!path) return { error: 'Chemin de fichier invalide' };
  const operation = normalizeFileOperation({
    action: toolName === 'create_file' ? 'create' : 'update',
    path,
    content: args.content,
    patches: args.patches,
    mime_or_kind: args.mime_or_kind,
    description: args.description,
  });
  if (!operation) return { error: 'Opération de fichier invalide' };
  const result = applyFileOperations(state.files, [operation]);
  if (result.errors.length) return { error: result.errors.join(' ') };
  state.files = result.files;
  state.operations.push(operation);
  return {
    status: 'recorded',
    path: operation.path,
    message: 'Opération enregistrée pour le workspace local de l’utilisateur.',
  };
}

async function runAgent({ callProvider, model, messages, maxOutput, groqApiKey, attachments = [], tools, maxToolRounds = 8 }) {
  const conversation = [...messages];
  const state = createAgentState(attachments);
  const usage = { inputTokens: 0, outputTokens: 0 };
  for (let round = 0; round <= maxToolRounds; round += 1) {
    const result = await callProvider({
      model,
      messages: [...conversation],
      maxOutput,
      groqApiKey,
      tools,
    }) || {};
    usage.inputTokens += result.usage?.inputTokens || 0;
    usage.outputTokens += result.usage?.outputTokens || 0;
    const toolCalls = tools?.length && Array.isArray(result.toolCalls) ? result.toolCalls : [];
    if (toolCalls.length === 0) {
      return { content: result.content || '', usage, operations: state.operations };
    }
    if (round === maxToolRounds) break;
    const normalizedToolCalls = toolCalls.map((toolCall, index) => ({
      ...toolCall,
      id: toolCall.id || `call_${round}_${index}`,
    }));
    conversation.push({ role: 'assistant', content: result.content || '', tool_calls: normalizedToolCalls });
    for (const toolCall of normalizedToolCalls) {
      const toolResult = executeToolCall(toolCall, state);
      conversation.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult),
      });
    }
  }
  throw new Error('Nombre maximal d’appels d’outils atteint');
}

module.exports = { agentTools, createAgentState, executeToolCall, runAgent };
