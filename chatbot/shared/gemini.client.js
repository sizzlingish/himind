import { GoogleGenAI, Type } from '@google/genai';

let client;
let cachedApiKey;

export const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY?.trim());
export { Type as GeminiType };

/**
 * Calls Gemini and returns parsed JSON. Uses structured responseSchema when provided.
 * Throws on timeout or invalid JSON so callers fall back safely.
 */
export async function generateJSON({
  systemInstruction,
  prompt,
  responseSchema,
  timeoutMs = 10000,
}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

  if (!client || cachedApiKey !== apiKey) {
    client = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }

  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Gemini request timed out')), timeoutMs);
  });

  const config = {
    systemInstruction,
    responseMimeType: 'application/json',
    temperature: 0,
    ...(responseSchema ? { responseSchema } : {}),
  };

  try {
    const response = await Promise.race([
      client.models.generateContent({
        model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
        contents: prompt,
        config,
      }),
      timeout,
    ]);
    const raw = String(response.text ?? '').replace(/^```json\s*|```\s*$/g, '').trim();
    return JSON.parse(raw);
  } finally {
    clearTimeout(timer);
  }
}
