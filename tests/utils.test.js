import { describe, it, expect, vi } from 'vitest';

const utils = require('../utils');
const {
  escapeHTML,
  relativeTime,
  getInitials,
  generatePlaceholderAvatar,
} = utils;

// ----------------------------------------------------------------
// escapeHTML
// ----------------------------------------------------------------
describe('escapeHTML', () => {
  it('escapes ampersands', () => {
    expect(escapeHTML('Tom & Jerry')).toBe('Tom &amp; Jerry');
  });

  it('escapes angle brackets', () => {
    expect(escapeHTML('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );
  });

  it('escapes double quotes', () => {
    expect(escapeHTML('say "hello"')).toBe('say &quot;hello&quot;');
  });

  it('escapes single quotes', () => {
    expect(escapeHTML("it's")).toBe('it&#39;s');
  });

  it('handles null / undefined gracefully', () => {
    expect(escapeHTML(null)).toBe('');
    expect(escapeHTML(undefined)).toBe('');
  });

  it('converts non-string values to string', () => {
    expect(escapeHTML(42)).toBe('42');
    expect(escapeHTML(true)).toBe('true');
  });

  it('returns empty string for empty input', () => {
    expect(escapeHTML('')).toBe('');
  });

  it('leaves safe strings untouched', () => {
    expect(escapeHTML('Hello World')).toBe('Hello World');
  });

  it('escapes all special chars in one string', () => {
    expect(escapeHTML(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;');
  });
});

// ----------------------------------------------------------------
// relativeTime
// ----------------------------------------------------------------
describe('relativeTime', () => {
  it('returns "Just now" for timestamps less than a minute ago', () => {
    expect(relativeTime(Date.now())).toBe('Just now');
    expect(relativeTime(Date.now() - 30_000)).toBe('Just now');
  });

  it('returns minutes ago for < 1 hour', () => {
    const fiveMinAgo = Date.now() - 5 * 60_000;
    expect(relativeTime(fiveMinAgo)).toBe('5m ago');
  });

  it('returns hours ago for < 24 hours', () => {
    const threeHoursAgo = Date.now() - 3 * 60 * 60_000;
    expect(relativeTime(threeHoursAgo)).toBe('3h ago');
  });

  it('returns days ago for < 7 days', () => {
    const twoDaysAgo = Date.now() - 2 * 24 * 60 * 60_000;
    expect(relativeTime(twoDaysAgo)).toBe('2d ago');
  });

  it('returns a locale date string for >= 7 days', () => {
    const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60_000;
    const result = relativeTime(tenDaysAgo);
    // Should be a formatted date, not "Xd ago"
    expect(result).not.toMatch(/d ago/);
    expect(result.length).toBeGreaterThan(0);
  });

  it('returns "1m ago" at exactly 60 seconds', () => {
    expect(relativeTime(Date.now() - 60_000)).toBe('1m ago');
  });

  it('returns "1h ago" at exactly 60 minutes', () => {
    expect(relativeTime(Date.now() - 60 * 60_000)).toBe('1h ago');
  });
});

// ----------------------------------------------------------------
// getInitials
// ----------------------------------------------------------------
describe('getInitials', () => {
  it('returns first two initials uppercased', () => {
    expect(getInitials('Sarah Chen')).toBe('SC');
  });

  it('handles single word names', () => {
    expect(getInitials('Madonna')).toBe('M');
  });

  it('caps at two characters for long names', () => {
    expect(getInitials('John Jacob Jingleheimer Schmidt')).toBe('JJ');
  });

  it('handles extra whitespace', () => {
    expect(getInitials('  Alice   Bob  ')).toBe('AB');
  });
});

// ----------------------------------------------------------------
// generatePlaceholderAvatar
// ----------------------------------------------------------------
describe('generatePlaceholderAvatar', () => {
  it('returns a base64-encoded SVG data URI', () => {
    const result = generatePlaceholderAvatar();
    expect(result).toMatch(/^data:image\/svg\+xml;base64,/);
  });

  it('returns the same value on repeated calls (deterministic)', () => {
    expect(generatePlaceholderAvatar()).toBe(generatePlaceholderAvatar());
  });
});
