const agentTools = Object.freeze([
  {
    type: 'function',
    function: {
      name: 'analyze_file',
      description: 'Examine le contenu d’une pièce jointe déjà fournie par l’utilisateur.',
      parameters: {
        type: 'object',
        properties: {
          file_name: {
            type: 'string',
            description: 'Nom exact de la pièce jointe à analyser.',
          },
        },
        required: ['file_name'],
        additionalProperties: false,
      },
    },
  },
]);

function executeToolCall(toolCall, attachments) {
  if (toolCall?.function?.name !== 'analyze_file') {
    return { error: 'Outil inconnu' };
  }
  let args;
  try {
    args = JSON.parse(toolCall.function.arguments || '{}');
  } catch {
    return { error: 'Arguments JSON invalides' };
  }
  const fileName = typeof args?.file_name === 'string' ? args.file_name.trim() : '';
  if (!fileName) return { error: 'Nom de fichier manquant' };
  const attachment = attachments.find((item) => item.name === fileName);
  if (!attachment) return { error: `Pièce jointe introuvable : ${fileName}` };
  return {
    name: attachment.name,
    type: attachment.type,
    content: attachment.content,
  };
}

async function runAgent({ callProvider, model, messages, maxOutput, groqApiKey, attachments = [], tools }) {
  const conversation = [...messages];
  const usage = { inputTokens: 0, outputTokens: 0 };
  const maxToolRounds = 3;
  for (let round = 0; round <= maxToolRounds; round += 1) {
    const result = await callProvider({
      model,
      messages: conversation,
      maxOutput,
      groqApiKey,
      tools,
    });
    usage.inputTokens += result.usage?.inputTokens || 0;
    usage.outputTokens += result.usage?.outputTokens || 0;
    const toolCalls = tools?.length ? (result.toolCalls || []) : [];
    if (toolCalls.length === 0) return { content: result.content || '', usage };
    if (round === maxToolRounds) break;
    const normalizedToolCalls = toolCalls.map((toolCall, index) => ({
      ...toolCall,
      id: toolCall.id || `call_${round}_${index}`,
    }));
    conversation.push({ role: 'assistant', content: '', tool_calls: normalizedToolCalls });
    for (const toolCall of normalizedToolCalls) {
      const toolResult = executeToolCall(toolCall, attachments);
      conversation.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult),
      });
    }
  }
  throw new Error('Nombre maximal d’appels d’outils atteint');
}

module.exports = { agentTools, executeToolCall, runAgent };
