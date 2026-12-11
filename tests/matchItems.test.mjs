import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findPossibleMatches,
  scoreItemMatch,
  tokenizeKeywords,
} from '../src/utils/matchItems.js';

test('tokenizeKeywords removes stopwords and duplicates', () => {
  const tokens = tokenizeKeywords('The Silver MacBook Pro near the Library!');
  assert.deepEqual(tokens, ['silver', 'macbook', 'pro', 'library']);
});

test('findPossibleMatches scores opposite-type items by category, keywords, location, and date', () => {
  const lostLaptop = {
    id: 'item-lost-1',
    type: 'lost',
    status: 'open',
    categoryId: 'cat-elec',
    category: 'Electronics',
    title: 'Silver MacBook Pro 14-inch in Charcoal Sleeve',
    description: 'Left in room 204 with robotics sticker',
    location: 'Science & Engineering Hall',
    dateOccurred: '2026-12-10',
  };

  const strongFoundMatch = {
    id: 'item-found-1',
    type: 'found',
    status: 'open',
    categoryId: 'cat-elec',
    category: 'Electronics',
    title: 'Silver MacBook Pro inside padded sleeve',
    description: 'Found in SE-204 with robotics sticker',
    location: 'Science & Engineering Hall',
    dateOccurred: '2026-12-10',
  };

  const weakFoundMatch = {
    id: 'item-found-2',
    type: 'found',
    status: 'open',
    categoryId: 'cat-books',
    category: 'Books & Notebooks',
    title: 'Calculus Textbook',
    description: 'Hardcover textbook left on bench',
    location: 'Main University Library',
    dateOccurred: '2026-11-15',
  };

  const sameTypeLost = {
    id: 'item-lost-2',
    type: 'lost',
    status: 'open',
    categoryId: 'cat-elec',
    category: 'Electronics',
    title: 'Silver MacBook Pro',
    description: 'Same type should not match',
    location: 'Science & Engineering Hall',
    dateOccurred: '2026-12-10',
  };

  const closedFoundMatch = {
    ...strongFoundMatch,
    id: 'item-found-closed',
    status: 'resolved',
  };

  assert.equal(scoreItemMatch(lostLaptop, sameTypeLost), null);

  const matches = findPossibleMatches(lostLaptop, [
    weakFoundMatch,
    sameTypeLost,
    closedFoundMatch,
    strongFoundMatch,
  ]);

  assert.equal(matches.length, 1);
  assert.equal(matches[0].item.id, 'item-found-1');
  assert.ok(matches[0].score >= 80);
  assert.ok(matches[0].reasons.includes('Same category'));
  assert.ok(matches[0].reasons.includes('Same building'));
  assert.ok(matches[0].reasons.includes('Same day'));
});
