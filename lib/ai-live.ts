import { z } from 'zod';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
type ImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

/** Max base64 payload we forward to the model (~3 MB of image bytes). */
export const MAX_IMAGE_BASE64_CHARS = 4_000_000;

export interface ParsedImage { mediaType: ImageType; data: string }

export function parseImageDataUrl(input: unknown): ParsedImage | null {
  if (typeof input !== 'string') return null;
  const m = /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(input.trim());
  if (!m) return null;
  const mediaType = m[1].toLowerCase() as ImageType;
  if (!ALLOWED_IMAGE_TYPES.includes(mediaType)) return null;
  if (m[2].length === 0 || m[2].length > MAX_IMAGE_BASE64_CHARS) return null;
  return { mediaType, data: m[2] };
}

export const classifySchema = z.object({
  category: z.enum(['road', 'drain', 'streetlight', 'waste', 'water', 'electricity', 'mosquito', 'other']),
  severity: z.enum(['low', 'medium', 'high']),
  titleBn: z.string().min(2).max(120),
  titleEn: z.string().min(2).max(120),
});

export const wasteSchema = z.object({
  type: z.string().nullable(),
  typeBn: z.string(), typeEn: z.string(),
  disposalBn: z.string(), disposalEn: z.string(),
  tipsBn: z.string(), tipsEn: z.string(),
});
export const replySchema = z.object({ reply: z.string().min(1) });
export const digestSchema = z.object({ text: z.string().min(1) });

export const CLASSIFY_PROMPT =
  'You help residents of a Bangladeshi neighbourhood (para) report civic problems. ' +
  'Look at the photo (and the optional description) and respond with ONLY a JSON object, no markdown: ' +
  '{"category": one of road|drain|streetlight|waste|water|electricity|mosquito|other, ' +
  '"severity": one of low|medium|high (high = immediate danger or health risk), ' +
  '"titleBn": short Bangla title, "titleEn": short English title}.';

export function parseModelJson<T>(text: string | undefined, schema: z.ZodType<T>): T | null {
  const reply = text?.replace(/<think>[\s\S]*?<\/think>/g, '');
  if (!reply) return null;
  const start = reply.indexOf('{');
  const end = reply.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(reply.slice(start, end + 1)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
