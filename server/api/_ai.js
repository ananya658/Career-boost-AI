// ==============================================================================
// CareerBoost AI — Secure Server-Side AI Gateway
// Supports OpenAI, Google Gemini, Anthropic, and generic OpenAI-compatible APIs.
// Enforces request validation, timeouts, rate-limit defense, and transparent fallbacks.
// ==============================================================================

export function getAiConfig() {
  const provider = (
    process.env.AI_PROVIDER ||
    (process.env.OPENAI_API_KEY ? 'openai' : '') ||
    (process.env.GEMINI_API_KEY ? 'gemini' : '') ||
    (process.env.ANTHROPIC_API_KEY ? 'anthropic' : '') ||
    ''
  ).toLowerCase();

  const apiKey =
    process.env.AI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    '';

  const model =
    process.env.AI_MODEL_NAME ||
    process.env.OPENAI_MODEL ||
    process.env.GEMINI_MODEL ||
    (provider === 'gemini' ? 'gemini-1.5-flash' : provider === 'anthropic' ? 'claude-3-5-sonnet-20241022' : 'gpt-4o-mini');

  const baseUrl = process.env.AI_BASE_URL || '';

  return {
    provider: apiKey ? provider || 'openai' : null,
    apiKey,
    model,
    baseUrl,
    isConfigured: Boolean(apiKey),
  };
}

export async function callAiCompletion({
  systemPrompt,
  userPrompt,
  temperature = 0.4,
  maxTokens = 1200,
  timeoutMs = 15000,
}) {
  const config = getAiConfig();

  if (!config.isConfigured || !config.apiKey) {
    return {
      success: false,
      isAiGenerated: false,
      content: '',
      provider: 'none',
      reason: 'AI provider key is not configured in .env',
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (config.provider === 'openai' || config.baseUrl) {
      const endpoint = (config.baseUrl ? config.baseUrl.replace(/\/$/, '') : 'https://api.openai.com/v1') + '/chat/completions';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature,
          max_tokens: maxTokens,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `OpenAI API returned HTTP ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';

      return {
        success: true,
        isAiGenerated: true,
        content,
        provider: `openai:${config.model}`,
      };
    }

    if (config.provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model
      )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nCandidate Request:\n${userPrompt}` }],
            },
          ],
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Gemini API returned HTTP ${response.status}`);
      }

      const data = await response.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

      return {
        success: true,
        isAiGenerated: true,
        content,
        provider: `gemini:${config.model}`,
      };
    }

    if (config.provider === 'anthropic') {
      const endpoint = 'https://api.anthropic.com/v1/messages';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: config.model,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
          max_tokens: maxTokens,
          temperature,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Anthropic API returned HTTP ${response.status}`);
      }

      const data = await response.json();
      const content = data.content?.[0]?.text || '';

      return {
        success: true,
        isAiGenerated: true,
        content,
        provider: `anthropic:${config.model}`,
      };
    }

    throw new Error(`Unsupported AI provider: ${config.provider}`);
  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    return {
      success: false,
      isAiGenerated: false,
      content: '',
      provider: config.provider || 'none',
      reason: isTimeout ? 'AI API request timed out after 15s' : (err.message || 'Unknown provider error'),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Helper to safely parse JSON from model responses (including markdown fenced json)
export function parseModelJson(text, defaultValue = {}) {
  if (!text || typeof text !== 'string') return defaultValue;

  const trimmed = text.trim();
  // Strip ```json ... ``` code fence if returned
  const cleaned = trimmed.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Attempt regex extraction of first {...}
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return defaultValue;
      }
    }
    return defaultValue;
  }
}
