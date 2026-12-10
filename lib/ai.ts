// All AI calls go through the single server module /api/ai (never expose keys
// to the client). On any failure we fall back to the local demo mock so the
// app never breaks.

import { downscaleDataUrl } from './image';
import {
  classifyIssue, wasteGuide, assistantReply, weeklyDigest, buildComplaint,
  type AssistantContext, type DigestInput,
} from './ai-mock';

async function callAi(kind: string, payload: unknown): Promise<unknown> {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, payload }),
  });
  if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
  return res.json();
}

export type AiMethod = 'vision' | 'live' | 'demo';

export async function aiClassify(description: string, fileName?: string, photoDataUrl?: string | null) {
  try {
    const image = photoDataUrl ? await downscaleDataUrl(photoDataUrl) : undefined;
    return (await callAi('classify', { description, fileName, image })) as ReturnType<typeof classifyIssue> & { method: AiMethod };
  } catch {
    return { ...classifyIssue({ description, fileName }), method: 'demo' as AiMethod };
  }
}

export async function aiWasteGuide(text: string) {
  try {
    return (await callAi('waste', { text })) as ReturnType<typeof wasteGuide>;
  } catch {
    return wasteGuide({ text });
  }
}

export async function aiAssistant(message: string, lang: 'bn' | 'en', context: AssistantContext) {
  try {
    return (await callAi('assistant', { message, lang, context })) as ReturnType<typeof assistantReply>;
  } catch {
    return assistantReply({ message, lang, context });
  }
}

export async function aiDigest(input: DigestInput, lang: 'bn' | 'en') {
  try {
    return (await callAi('digest', { input, lang })) as { text: string };
  } catch {
    return { text: weeklyDigest(input, lang) };
  }
}

export { buildComplaint };
