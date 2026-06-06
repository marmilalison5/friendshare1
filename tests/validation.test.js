import { describe, it, expect } from 'vitest';

const {
  validateUsername,
  validateEmail,
  validatePassword,
  validatePasswordMatch,
} = require('../utils');

// ----------------------------------------------------------------
// validateUsername
// ----------------------------------------------------------------
describe('validateUsername', () => {
  it('returns null for a valid username', () => {
    expect(validateUsername('alice')).toBeNull();
    expect(validateUsername('Bob_42')).toBeNull();
    expect(validateUsername('usr')).toBeNull(); // min length 3
    expect(validateUsername('a'.repeat(20))).toBeNull(); // max length 20
  });

  it('rejects usernames shorter than 3 characters', () => {
    expect(validateUsername('ab')).toMatch(/3–20 characters/);
    expect(validateUsername('')).toMatch(/3–20 characters/);
  });

  it('rejects usernames longer than 20 characters', () => {
    expect(validateUsername('a'.repeat(21))).toMatch(/3–20 characters/);
  });

  it('rejects usernames with invalid characters', () => {
    expect(validateUsername('hello world')).toMatch(/letters, numbers, and underscores/);
    expect(validateUsername('user@name')).toMatch(/letters, numbers, and underscores/);
    expect(validateUsername('user-name')).toMatch(/letters, numbers, and underscores/);
    expect(validateUsername('naïve')).toMatch(/letters, numbers, and underscores/);
  });
});

// ----------------------------------------------------------------
// validateEmail
// ----------------------------------------------------------------
describe('validateEmail', () => {
  it('returns null for valid emails', () => {
    expect(validateEmail('user@example.com')).toBeNull();
    expect(validateEmail('a@b.c')).toBeNull();
    expect(validateEmail('test+tag@gmail.com')).toBeNull();
  });

  it('rejects emails without @', () => {
    expect(validateEmail('userexample.com')).toMatch(/valid email/);
  });

  it('rejects emails without domain', () => {
    expect(validateEmail('user@')).toMatch(/valid email/);
  });

  it('rejects emails without TLD', () => {
    expect(validateEmail('user@example')).toMatch(/valid email/);
  });

  it('rejects empty string', () => {
    expect(validateEmail('')).toMatch(/valid email/);
  });

  it('rejects emails with spaces', () => {
    expect(validateEmail('user @example.com')).toMatch(/valid email/);
  });
});

// ----------------------------------------------------------------
// validatePassword
// ----------------------------------------------------------------
describe('validatePassword', () => {
  it('returns null for passwords >= 6 chars', () => {
    expect(validatePassword('abcdef')).toBeNull();
    expect(validatePassword('a'.repeat(100))).toBeNull();
  });

  it('rejects passwords shorter than 6 chars', () => {
    expect(validatePassword('abc')).toMatch(/at least 6/);
    expect(validatePassword('')).toMatch(/at least 6/);
    expect(validatePassword('12345')).toMatch(/at least 6/);
  });
});

// ----------------------------------------------------------------
// validatePasswordMatch
// ----------------------------------------------------------------
describe('validatePasswordMatch', () => {
  it('returns null when passwords match', () => {
    expect(validatePasswordMatch('secret', 'secret')).toBeNull();
  });

  it('returns error when passwords differ', () => {
    expect(validatePasswordMatch('secret', 'Secret')).toMatch(/do not match/);
    expect(validatePasswordMatch('abc', 'xyz')).toMatch(/do not match/);
  });
});
