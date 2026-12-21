const GROQ_MODEL_ID = 'gpt-oss-120b';
const GROQ_PROVIDER_MODEL = 'openai/gpt-oss-120b';
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

function createAIProvider({ fetchImpl = globalThis.fetch, env = process.env } = {}) {
  return async function callAIProvider({ model, messages, maxOutput, groqApiKey, tools }) {
    const isGroqModel = model === GROQ_MODEL_ID;
    const apiKey = isGroqModel ? (groqApiKey || env.GROQ_API_KEY) : env.AI_API_KEY;
    if (!apiKey) {
      throw new Error(isGroqModel ? 'GROQ_API_KEY non configurée' : 'AI_API_KEY non configurée');
    }
    let modelMap = {};
    if (env.AI_MODEL_MAP) {
      try {
        modelMap = JSON.parse(env.AI_MODEL_MAP);
      } catch {
        throw new Error('AI_MODEL_MAP invalide');
      }
    }
    const providerModel = isGroqModel
      ? (modelMap[model] || GROQ_PROVIDER_MODEL)
      : modelMap[model];
    if (!providerModel) throw new Error(`Modèle non configuré : ${model}`);
    const baseUrl = (isGroqModel
      ? env.GROQ_BASE_URL || GROQ_BASE_URL
      : env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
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
        ...(tools?.length ? { tools, tool_choice: 'auto' } : {}),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`Erreur du fournisseur IA (${response.status})`);
    const message = data.choices?.[0]?.message;
    const content = message?.content;
    const toolCalls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];
    if (typeof content !== 'string' && toolCalls.length === 0) {
      throw new Error('Réponse du fournisseur IA invalide');
    }
    return {
      content: typeof content === 'string' ? content : '',
      toolCalls,
      usage: {
        inputTokens: data.usage?.prompt_tokens ?? 0,
        outputTokens: data.usage?.output_tokens ?? 0,
      },
    };
  };
}

module.exports = { callAIProvider: createAIProvider(), createAIProvider, GROQ_MODEL_ID };
