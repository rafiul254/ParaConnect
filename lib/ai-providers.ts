import { parseModelJson, type ParsedImage } from './ai-live';
import type { z } from 'zod';

export type AiProvider = 'groq' | 'gemini';

const TIMEOUT_MS = 12_000;

const MODELS = {
  groq: () => process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
  gemini: () => process.env.GEMINI_MODEL || 'gemini-3.8-flash',
};

interface Request {
  system?: string;
  prompt: string;
  image?: ParsedImage;
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
    return res.ok ? await res.json() : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

async function askGroq({ system, prompt, image }: Request): Promise<string | undefined> {
  const content: unknown[] = [{ type: 'text', text: prompt }];
  if (image) content.push({ type: 'image_url', image_url: { url: `data:${image.mediaType};base64,${image.data}` } });
  const data = (await postJson(
      'https://api.groq.com/openai/v1/chat/completions',
      { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      {
        model: MODELS.groq(),
        temperature: 0.2,
        max_tokens: 800,
        messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content }],
      },
  )) as { choices?: { message?: { content?: string } }[] } | undefined;
  return data?.choices?.[0]?.message?.content;
}

async function askGemini({ system, prompt, image }: Request): Promise<string | undefined> {
  const parts: unknown[] = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: image.mediaType, data: image.data } });
  const data = (await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODELS.gemini()}:generateContent`,
      { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
      {
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: [{ role: 'user', parts }],
        // Gemini 3.x thinks by default (and rejects temperature): keep thinking low so the answer is not cut off
        generationConfig: { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: 'low' } },
      },
  )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] } | undefined;
  return data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
}

const PROVIDERS: { name: AiProvider; enabled: () => boolean; ask: (r: Request) => Promise<string | undefined> }[] = [
  { name: 'groq', enabled: () => Boolean(process.env.GROQ_API_KEY), ask: askGroq },
  { name: 'gemini', enabled: () => Boolean(process.env.GEMINI_API_KEY), ask: askGemini },
];

export const configuredProviders = (): AiProvider[] => PROVIDERS.filter((p) => p.enabled()).map((p) => p.name);

/** Tries Groq, then Gemini; the first reply that passes the schema wins. Null means "use the built-in fallback". */
export async function askJson<T>(request: Request, schema: z.ZodType<T>): Promise<T | null> {
  for (const provider of PROVIDERS) {
    if (!provider.enabled()) continue;
    const parsed = parseModelJson(await provider.ask(request), schema);
    if (parsed) return parsed;
  }
  return null;
}
