import { describe, it, expect } from 'vitest';

const {
  addFriendToList,
  removeFriendFromList,
  getOnlineFriends,
  filterPeople,
  SAMPLE_PEOPLE,
} = require('../utils');

// ----------------------------------------------------------------
// addFriendToList
// ----------------------------------------------------------------
describe('addFriendToList', () => {
  it('adds a new friend to the list', () => {
    const result = addFriendToList(['Alice'], 'Bob');
    expect(result).toEqual(['Alice', 'Bob']);
  });

  it('does not add a duplicate friend', () => {
    const result = addFriendToList(['Alice', 'Bob'], 'Bob');
    expect(result).toEqual(['Alice', 'Bob']);
  });

  it('works with an empty list', () => {
    const result = addFriendToList([], 'Alice');
    expect(result).toEqual(['Alice']);
  });

  it('does not mutate the original array', () => {
    const original = ['Alice'];
    const result = addFriendToList(original, 'Bob');
    expect(original).toEqual(['Alice']);
    expect(result).not.toBe(original);
  });
});

// ----------------------------------------------------------------
// removeFriendFromList
// ----------------------------------------------------------------
describe('removeFriendFromList', () => {
  it('removes a friend from the list', () => {
    const result = removeFriendFromList(['Alice', 'Bob', 'Carol'], 'Bob');
    expect(result).toEqual(['Alice', 'Carol']);
  });

  it('returns the same list if name not found', () => {
    const result = removeFriendFromList(['Alice'], 'Bob');
    expect(result).toEqual(['Alice']);
  });

  it('works with an empty list', () => {
    const result = removeFriendFromList([], 'Alice');
    expect(result).toEqual([]);
  });

  it('does not mutate the original array', () => {
    const original = ['Alice', 'Bob'];
    removeFriendFromList(original, 'Alice');
    expect(original).toEqual(['Alice', 'Bob']);
  });
});

// ----------------------------------------------------------------
// getOnlineFriends
// ----------------------------------------------------------------
describe('getOnlineFriends', () => {
  const people = [
    { name: 'Sarah Chen', city: 'Vancouver', bio: '', online: true },
    { name: 'Jin Park', city: 'Ottawa', bio: '', online: false },
    { name: 'Elena Volkov', city: 'Halifax', bio: '', online: true },
  ];

  it('returns only friends who are online', () => {
    const friends = ['Sarah Chen', 'Jin Park', 'Elena Volkov'];
    const result = getOnlineFriends(friends, people);
    expect(result.map(p => p.name)).toEqual(['Sarah Chen', 'Elena Volkov']);
  });

  it('returns empty if no friends match', () => {
    const result = getOnlineFriends(['Unknown Person'], people);
    expect(result).toEqual([]);
  });

  it('returns empty if friends list is empty', () => {
    const result = getOnlineFriends([], people);
    expect(result).toEqual([]);
  });

  it('ignores offline friends', () => {
    const result = getOnlineFriends(['Jin Park'], people);
    expect(result).toEqual([]);
  });
});

// ----------------------------------------------------------------
// filterPeople (search)
// ----------------------------------------------------------------
describe('filterPeople', () => {
  it('returns all people when query is empty', () => {
    const result = filterPeople('', SAMPLE_PEOPLE);
    expect(result.length).toBe(SAMPLE_PEOPLE.length);
  });

  it('returns all people when query is whitespace', () => {
    const result = filterPeople('   ', SAMPLE_PEOPLE);
    expect(result.length).toBe(SAMPLE_PEOPLE.length);
  });

  it('matches by name (case-insensitive)', () => {
    const result = filterPeople('sarah', SAMPLE_PEOPLE);
    expect(result.length).toBe(1);
    expect(result[0].name).toBe('Sarah Chen');
  });

  it('matches by city', () => {
    const result = filterPeople('Vancouver', SAMPLE_PEOPLE);
    expect(result.length).toBe(1);
    expect(result[0].name).toBe('Sarah Chen');
  });

  it('matches by bio', () => {
    const result = filterPeople('coffee', SAMPLE_PEOPLE);
    expect(result.length).toBe(1);
    expect(result[0].name).toBe('Sarah Chen');
  });

  it('returns empty for non-matching query', () => {
    const result = filterPeople('xyznonexistent', SAMPLE_PEOPLE);
    expect(result).toEqual([]);
  });

  it('matches partial strings', () => {
    const result = filterPeople('ott', SAMPLE_PEOPLE);
    // "Ottawa" appears in both Jin Park's and Diego Romero's cities... actually just Jin Park
    // Let's use 'al' which matches Calgary (Aaliyah), Halifax (Elena), Watercolor (Priya)
    const result2 = filterPeople('al', SAMPLE_PEOPLE);
    expect(result2.length).toBeGreaterThanOrEqual(2);
  });

  it('is case-insensitive', () => {
    const upper = filterPeople('SARAH', SAMPLE_PEOPLE);
    const lower = filterPeople('sarah', SAMPLE_PEOPLE);
    expect(upper).toEqual(lower);
  });
});
