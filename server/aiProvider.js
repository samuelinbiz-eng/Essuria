function createAIProvider({ fetchImpl = globalThis.fetch, env = process.env } = {}) {
  return async function callAIProvider({ model, messages, maxOutput }) {
    const apiKey = env.AI_API_KEY;
    if (!apiKey) throw new Error('AI_API_KEY non configurée');
    let modelMap = {};
    if (env.AI_MODEL_MAP) {
      try {
        modelMap = JSON.parse(env.AI_MODEL_MAP);
      } catch {
        throw new Error('AI_MODEL_MAP invalide');
      }
    }
    const providerModel = modelMap[model];
    if (!providerModel) throw new Error(`Modèle non configuré : ${model}`);
    const baseUrl = (env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const response = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: providerModel,
        messages,
        max_tokens: maxOutput,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`Erreur du fournisseur IA (${response.status})`);
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string') throw new Error('Réponse du fournisseur IA invalide');
    return {
      content,
      usage: {
        inputTokens: data.usage?.prompt_tokens ?? 0,
        outputTokens: data.usage?.output_tokens ?? 0,
      },
    };
  };
}

module.exports = { callAIProvider: createAIProvider(), createAIProvider };
