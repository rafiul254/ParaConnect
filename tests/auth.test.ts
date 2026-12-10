import { describe, it, expect } from 'vitest';
import { hashPassword } from '@/lib/auth';
import { signupSchema } from '@/lib/validators';

describe('hashPassword', () => {
  it('is a deterministic 64-char SHA-256 hex digest', async () => {
    const a = await hashPassword('secret1');
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashPassword('secret1')).toBe(a);
    expect(await hashPassword('secret2')).not.toBe(a);
  });
});

describe('signupSchema', () => {
  it('accepts valid input and rejects short names, bad emails and short passwords', () => {
    expect(signupSchema.safeParse({ name: 'Rafi', email: 'a@b.co', password: 'abcdef' }).success).toBe(true);
    expect(signupSchema.safeParse({ name: 'R', email: 'a@b.co', password: 'abcdef' }).success).toBe(false);
    expect(signupSchema.safeParse({ name: 'Rafi', email: 'nope', password: 'abcdef' }).success).toBe(false);
    expect(signupSchema.safeParse({ name: 'Rafi', email: 'a@b.co', password: 'abc' }).success).toBe(false);
  });
});
