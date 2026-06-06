import { describe, it, expect, beforeEach } from 'vitest';

const utils = require('../utils');
const {
  loadJSON,
  saveJSON,
  blankUserData,
  loadUserData,
  saveUserData,
  STORE_DATA,
} = utils;

beforeEach(() => {
  localStorage.clear();
});

// ----------------------------------------------------------------
// loadJSON / saveJSON
// ----------------------------------------------------------------
describe('loadJSON', () => {
  it('returns fallback when key does not exist', () => {
    expect(loadJSON('nonexistent', { a: 1 })).toEqual({ a: 1 });
  });

  it('parses stored JSON correctly', () => {
    localStorage.setItem('test_key', JSON.stringify({ hello: 'world' }));
    expect(loadJSON('test_key', {})).toEqual({ hello: 'world' });
  });

  it('returns fallback for corrupted JSON', () => {
    localStorage.setItem('bad', '{broken json');
    expect(loadJSON('bad', 'default')).toBe('default');
  });

  it('returns fallback for null stored value', () => {
    expect(loadJSON('empty', [])).toEqual([]);
  });
});

describe('saveJSON', () => {
  it('stores a value that can be retrieved with loadJSON', () => {
    saveJSON('mykey', { x: 42 });
    expect(loadJSON('mykey', null)).toEqual({ x: 42 });
  });

  it('returns true on success', () => {
    expect(saveJSON('k', 'v')).toBe(true);
  });

  it('overwrites previous values', () => {
    saveJSON('k', 'first');
    saveJSON('k', 'second');
    expect(loadJSON('k', null)).toBe('second');
  });

  it('handles arrays', () => {
    saveJSON('arr', [1, 2, 3]);
    expect(loadJSON('arr', [])).toEqual([1, 2, 3]);
  });
});

// ----------------------------------------------------------------
// blankUserData
// ----------------------------------------------------------------
describe('blankUserData', () => {
  it('returns the expected default structure', () => {
    const data = blankUserData();
    expect(data).toEqual({
      posts: [],
      photos: [],
      friends: [],
      mood: null,
      theme: 'light',
      bio: '',
    });
  });

  it('returns a new object each call (not shared reference)', () => {
    const a = blankUserData();
    const b = blankUserData();
    expect(a).not.toBe(b);
    a.posts.push('x');
    expect(b.posts).toEqual([]);
  });
});

// ----------------------------------------------------------------
// loadUserData / saveUserData
// ----------------------------------------------------------------
describe('loadUserData', () => {
  it('returns blank data for a new user', () => {
    expect(loadUserData('newuser')).toEqual(blankUserData());
  });

  it('returns stored data for an existing user', () => {
    const custom = { ...blankUserData(), bio: 'Hi there' };
    saveUserData('alice', custom);
    expect(loadUserData('alice')).toEqual(custom);
  });
});

describe('saveUserData', () => {
  it('persists user data to localStorage keyed by STORE_DATA', () => {
    const data = { ...blankUserData(), mood: 'coffee' };
    saveUserData('bob', data);

    const raw = JSON.parse(localStorage.getItem(STORE_DATA));
    expect(raw['bob']).toEqual(data);
  });

  it('does not overwrite other users', () => {
    saveUserData('alice', { ...blankUserData(), bio: 'Alice' });
    saveUserData('bob', { ...blankUserData(), bio: 'Bob' });

    expect(loadUserData('alice').bio).toBe('Alice');
    expect(loadUserData('bob').bio).toBe('Bob');
  });
});
