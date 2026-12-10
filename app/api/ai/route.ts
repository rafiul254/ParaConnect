import { NextResponse } from 'next/server';
import { classifyIssue, wasteGuide, assistantReply, weeklyDigest, buildComplaint } from '@/lib/ai-mock';
import {
  CLASSIFY_PROMPT, classifySchema, wasteSchema, replySchema, digestSchema, parseImageDataUrl,
} from '@/lib/ai-live';
import { askJson, configuredProviders } from '@/lib/ai-providers';

export const dynamic = 'force-dynamic';

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const hasProvider = () => configuredProviders().length > 0;

async function handle(kind: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  switch (kind) {
    case 'classify': {
      const description = str(payload.description);
      const image = parseImageDataUrl(payload.image) ?? undefined;
      if (hasProvider() && (image || description.trim())) {
        const prompt = `Optional resident description: ${description || '(none)'}`;
        const out = await askJson({ system: CLASSIFY_PROMPT, prompt, image }, classifySchema);
        if (out) return { ...out, method: image ? 'vision' : 'live' };
      }
      return { ...classifyIssue({ description, fileName: str(payload.fileName) || undefined }), method: 'demo' };
    }
    case 'waste': {
      const text = str(payload.text);
      if (hasProvider() && text.trim()) {
        const prompt = `Identify this household waste item for a Bangladeshi neighbourhood and reply with ONLY JSON {"type": string|null, "typeBn", "typeEn", "disposalBn", "disposalEn", "tipsBn", "tipsEn"}. Item: ${JSON.stringify(text)}`;
        const out = await askJson({ prompt }, wasteSchema);
        if (out) return { ...out, method: 'live' };
      }
      return { ...wasteGuide({ text }), method: 'demo' };
    }
    case 'assistant': {
      const message = str(payload.message);
      const lang = payload.lang === 'en' ? 'en' : 'bn';
      if (hasProvider() && message.trim()) {
        const prompt = `You are ParaBondhu, the helping assistant of ParaConnect, a Bangladeshi neighbourhood app (issues, waste, help board, safety alerts). Answer briefly in ${lang === 'bn' ? 'Bangla' : 'English'}. Reply with ONLY JSON {"reply": string}. Context: ${JSON.stringify(payload.context ?? {})}. Question: ${JSON.stringify(message)}`;
        const out = await askJson({ prompt }, replySchema);
        if (out) return { ...out, method: 'live' };
      }
      return { ...assistantReply({ message, lang, context: payload.context as never }), method: 'demo' };
    }
    case 'digest': {
      const lang = payload.lang === 'en' ? 'en' : 'bn';
      if (hasProvider()) {
        const prompt = `Write a short, friendly weekly neighbourhood digest in ${lang === 'bn' ? 'Bangla' : 'English'} from this data. Reply with ONLY JSON {"text": string}. Data: ${JSON.stringify(payload.input ?? {})}`;
        const out = await askJson({ prompt }, digestSchema);
        if (out) return { ...out, method: 'live' };
      }
      return { text: weeklyDigest(payload.input as never, lang), method: 'demo' };
    }
    case 'complaint':
      return { ...buildComplaint(payload as never), method: 'demo' };
    default:
      return { error: 'unknown kind' };
  }
}

export async function POST(req: Request) {
  let body: { kind?: string; payload?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 });
  }
  const out = await handle(body.kind ?? '', body.payload ?? {});
  return NextResponse.json(out, { status: 'error' in out ? 400 : 200 });
}

export async function GET() {
  const providers = configuredProviders();
  return NextResponse.json({ status: 'ok', mode: providers.length ? 'live' : 'demo', providers });
}
