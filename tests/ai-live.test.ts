import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  parseImageDataUrl, parseModelJson, classifySchema, MAX_IMAGE_BASE64_CHARS,
} from '@/lib/ai-live';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';

describe('parseImageDataUrl', () => {
  it('accepts a valid image data URL', () => {
    expect(parseImageDataUrl(PNG)).toEqual({ mediaType: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUg==' });
  });
  it('rejects non-images, non-strings, bad base64 and oversize payloads', () => {
    expect(parseImageDataUrl('data:text/html;base64,PGgxPg==')).toBeNull();
    expect(parseImageDataUrl('/images/pothole.jpg')).toBeNull();
    expect(parseImageDataUrl(undefined)).toBeNull();
    expect(parseImageDataUrl('data:image/png;base64,@@@')).toBeNull();
    expect(parseImageDataUrl(`data:image/jpeg;base64,${'A'.repeat(MAX_IMAGE_BASE64_CHARS + 1)}`)).toBeNull();
  });
});

describe('parseModelJson', () => {
  const good = '{"category":"drain","severity":"high","titleBn":"ড্রেন জ্যাম","titleEn":"Blocked drain"}';
  it('parses plain and fenced JSON', () => {
    expect(parseModelJson(good, classifySchema)?.category).toBe('drain');
    expect(parseModelJson('```json\n' + good + '\n```', classifySchema)?.severity).toBe('high');
  });
  it('ignores <think> blocks before the JSON', () => {
    expect(parseModelJson('<think>{not json}</think>' + good, classifySchema)?.category).toBe('drain');
  });
  it('returns null for invalid category, missing fields, garbage or empty', () => {
    expect(parseModelJson(good.replace('drain', 'spaceship'), classifySchema)).toBeNull();
    expect(parseModelJson('{"category":"road"}', classifySchema)).toBeNull();
    expect(parseModelJson('not json at all', classifySchema)).toBeNull();
    expect(parseModelJson(undefined, classifySchema)).toBeNull();
  });
});

describe('POST /api/ai (classify)', () => {
  const OLD = { ...process.env };
  afterEach(() => { process.env = { ...OLD }; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  const call = async (payload: Record<string, unknown>) => {
    const { POST } = await import('@/app/api/ai/route');
    const res = await POST(new Request('http://x/api/ai', {
      method: 'POST', body: JSON.stringify({ kind: 'classify', payload }),
    }));
    return res.json();
  };

  const GOOD = '{"category":"waste","severity":"medium","titleBn":"ময়লার স্তূপ","titleEn":"Garbage pile"}';
  const groqReply = (text: string) => ({ ok: true, json: async () => ({ choices: [{ message: { content: text } }] }) });
  const geminiReply = (text: string) => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

  it('uses the built-in assistant when no API key is set', async () => {
    delete process.env.GROQ_API_KEY; delete process.env.GEMINI_API_KEY;
    const fetchSpy = vi.fn(); vi.stubGlobal('fetch', fetchSpy);
    const out = await call({ description: 'রাস্তায় বড় গর্ত', image: PNG });
    expect(out.method).toBe('demo');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('sends the photo to Groq first and returns method=vision', async () => {
    process.env.GROQ_API_KEY = 'g'; process.env.GEMINI_API_KEY = 'm';
    const fetchSpy = vi.fn().mockResolvedValue(groqReply(GOOD));
    vi.stubGlobal('fetch', fetchSpy);
    const out = await call({ description: '', image: PNG });
    expect(out).toMatchObject({ category: 'waste', method: 'vision' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toContain('api.groq.com');
    const sent = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sent.messages.at(-1).content[1]).toMatchObject({ type: 'image_url' });
  });

  it('falls back to Gemini when Groq fails or answers invalidly', async () => {
    process.env.GROQ_API_KEY = 'g'; process.env.GEMINI_API_KEY = 'm';
    const fetchSpy = vi.fn()
      .mockResolvedValueOnce(groqReply('sorry, cannot help'))
      .mockResolvedValueOnce(geminiReply(GOOD));
    vi.stubGlobal('fetch', fetchSpy);
    const out = await call({ description: '', image: PNG });
    expect(out).toMatchObject({ category: 'waste', method: 'vision' });
    expect(fetchSpy.mock.calls[1][0]).toContain('generativelanguage.googleapis.com');
    expect(JSON.parse(fetchSpy.mock.calls[1][1].body).contents[0].parts[1].inline_data.mime_type).toBe('image/png');
  });

  it('falls back to the built-in assistant when every provider fails', async () => {
    process.env.GROQ_API_KEY = 'g'; process.env.GEMINI_API_KEY = 'm';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    expect((await call({ description: 'drain blocked', image: PNG })).method).toBe('demo');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    expect((await call({ description: 'drain blocked', image: PNG })).method).toBe('demo');
  });
});
