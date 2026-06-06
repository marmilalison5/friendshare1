import { describe, it, expect } from 'vitest';

const { randomSalt, hashPassword } = require('../utils');

// ----------------------------------------------------------------
// randomSalt
// ----------------------------------------------------------------
describe('randomSalt', () => {
  it('returns a 32-character hex string', () => {
    const salt = randomSalt();
    expect(salt).toMatch(/^[0-9a-f]{32}$/);
  });

  it('generates unique salts', () => {
    const salts = new Set(Array.from({ length: 20 }, () => randomSalt()));
    expect(salts.size).toBe(20);
  });
});

// ----------------------------------------------------------------
// hashPassword
// ----------------------------------------------------------------
describe('hashPassword', () => {
  it('returns a 64-character hex string (SHA-256)', async () => {
    const hash = await hashPassword('password', 'salt123');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('produces the same hash for the same input', async () => {
    const a = await hashPassword('mypass', 'mysalt');
    const b = await hashPassword('mypass', 'mysalt');
    expect(a).toBe(b);
  });

  it('produces different hashes for different passwords', async () => {
    const a = await hashPassword('pass1', 'salt');
    const b = await hashPassword('pass2', 'salt');
    expect(a).not.toBe(b);
  });

  it('produces different hashes for different salts', async () => {
    const a = await hashPassword('pass', 'salt1');
    const b = await hashPassword('pass', 'salt2');
    expect(a).not.toBe(b);
  });

  it('handles empty password', async () => {
    const hash = await hashPassword('', 'salt');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('handles unicode characters', async () => {
    const hash = await hashPassword('pässwörd', 'sält');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
