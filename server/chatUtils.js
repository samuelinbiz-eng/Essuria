function normalizeAttachments(attachments) {
  if (attachments === undefined) return [];
  if (!Array.isArray(attachments) || attachments.length > 5) {
    throw new Error('Pièces jointes invalides');
  }
  return attachments.map((attachment) => {
    if (!attachment || typeof attachment.name !== 'string' || typeof attachment.type !== 'string' || typeof attachment.content !== 'string') {
      throw new Error('Pièce jointe invalide');
    }
    if (!attachment.name.trim() || attachment.content.length > 50000) {
      throw new Error('Pièce jointe invalide');
    }
    return {
      name: attachment.name.slice(0, 200),
      type: attachment.type.slice(0, 100),
      content: attachment.content,
    };
  });
}

function normalizeChatInput({ messages, attachments = [] }) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error('Messages invalides');
  }
  const normalizedMessages = messages.map((message) => {
    if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') {
      throw new Error('Message invalide');
    }
    return { role: message.role, content: message.content };
  });
  if (normalizedMessages[normalizedMessages.length - 1].role !== 'user') {
    throw new Error('Le dernier message doit être un message utilisateur');
  }
  const normalizedAttachments = normalizeAttachments(attachments);
  if (normalizedAttachments.length > 0) {
    const lastMessage = normalizedMessages[normalizedMessages.length - 1];
    const fileBlocks = normalizedAttachments
      .map((attachment) => `[Fichier : ${attachment.name}]\n${attachment.content}`)
      .join('\n\n');
    lastMessage.content = `${lastMessage.content}\n\n${fileBlocks}`.trim();
  }
  return normalizedMessages;
}

function estimateInputTokens(messages) {
  return Math.ceil(JSON.stringify(messages).length / 3);
}

module.exports = { normalizeChatInput, estimateInputTokens };
