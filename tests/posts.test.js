import { describe, it, expect, vi, beforeEach } from 'vitest';

const { createPost, toggleLike } = require('../utils');

// ----------------------------------------------------------------
// createPost
// ----------------------------------------------------------------
describe('createPost', () => {
  it('creates a post with the given body text', () => {
    const post = createPost('Hello world');
    expect(post.body).toBe('Hello world');
  });

  it('assigns an id starting with "p_"', () => {
    const post = createPost('test');
    expect(post.id).toMatch(/^p_\d+$/);
  });

  it('initialises likes to 0 and liked to false', () => {
    const post = createPost('test');
    expect(post.likes).toBe(0);
    expect(post.liked).toBe(false);
  });

  it('sets a timestamp close to now', () => {
    const before = Date.now();
    const post = createPost('test');
    const after = Date.now();
    expect(post.ts).toBeGreaterThanOrEqual(before);
    expect(post.ts).toBeLessThanOrEqual(after);
  });

  it('creates unique ids for posts created at different times', async () => {
    const post1 = createPost('first');
    // Tiny delay to ensure different timestamps
    await new Promise(r => setTimeout(r, 5));
    const post2 = createPost('second');
    expect(post1.id).not.toBe(post2.id);
  });
});

// ----------------------------------------------------------------
// toggleLike
// ----------------------------------------------------------------
describe('toggleLike', () => {
  it('likes an unliked post (liked: false → true, likes +1)', () => {
    const post = { id: '1', body: 'hi', ts: 1, likes: 0, liked: false };
    const result = toggleLike(post);
    expect(result.liked).toBe(true);
    expect(result.likes).toBe(1);
  });

  it('unlikes a liked post (liked: true → false, likes -1)', () => {
    const post = { id: '1', body: 'hi', ts: 1, likes: 3, liked: true };
    const result = toggleLike(post);
    expect(result.liked).toBe(false);
    expect(result.likes).toBe(2);
  });

  it('never lets likes go below 0', () => {
    const post = { id: '1', body: 'hi', ts: 1, likes: 0, liked: true };
    const result = toggleLike(post);
    expect(result.liked).toBe(false);
    expect(result.likes).toBe(0);
  });

  it('does not mutate the original post object', () => {
    const post = { id: '1', body: 'hi', ts: 1, likes: 5, liked: false };
    const result = toggleLike(post);
    expect(post.liked).toBe(false);
    expect(post.likes).toBe(5);
    expect(result).not.toBe(post);
  });

  it('handles undefined likes gracefully (treats as 0)', () => {
    const post = { id: '1', body: 'hi', ts: 1, liked: false };
    const result = toggleLike(post);
    expect(result.liked).toBe(true);
    expect(result.likes).toBe(1);
  });
});
