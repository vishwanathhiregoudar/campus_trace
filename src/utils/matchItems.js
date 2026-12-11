import { ITEM_STATUSES, ITEM_TYPES } from '../data/constants.js';

const STOPWORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'at',
  'be',
  'by',
  'for',
  'from',
  'has',
  'have',
  'in',
  'inside',
  'into',
  'is',
  'it',
  'its',
  'item',
  'left',
  'lost',
  'found',
  'my',
  'near',
  'next',
  'of',
  'on',
  'or',
  'the',
  'to',
  'was',
  'with',
]);

export function tokenizeKeywords(text) {
  if (!text) return [];
  const matches = String(text)
    .toLowerCase()
    .match(/[a-z0-9]+/g);
  if (!matches) return [];

  const unique = new Set();
  for (const token of matches) {
    if (token.length >= 2 && !STOPWORDS.has(token)) {
      unique.add(token);
    }
  }
  return Array.from(unique);
}

function daysBetweenDates(dateStrA, dateStrB) {
  if (!dateStrA || !dateStrB) return null;
  const timeA = new Date(dateStrA).getTime();
  const timeB = new Date(dateStrB).getTime();
  if (Number.isNaN(timeA) || Number.isNaN(timeB)) return null;
  return Math.round(Math.abs(timeA - timeB) / (1000 * 60 * 60 * 24));
}

export function scoreItemMatch(sourceItem, candidateItem) {
  if (!sourceItem || !candidateItem) return null;
  if (sourceItem.id === candidateItem.id) return null;

  const expectedOppositeType =
    sourceItem.type === ITEM_TYPES.LOST ? ITEM_TYPES.FOUND : ITEM_TYPES.LOST;
  if (candidateItem.type !== expectedOppositeType) return null;

  let score = 0;
  const reasons = [];

  // 1. Category match (max 35 pts)
  const sameCategory =
    (sourceItem.categoryId &&
      candidateItem.categoryId &&
      sourceItem.categoryId === candidateItem.categoryId) ||
    (sourceItem.category &&
      candidateItem.category &&
      sourceItem.category.toLowerCase() === candidateItem.category.toLowerCase());

  if (sameCategory) {
    score += 35;
    reasons.push('Same category');
  }

  // 2. Keyword overlap across title + description (max 35 pts)
  const sourceTokens = tokenizeKeywords(
    `${sourceItem.title || ''} ${sourceItem.description || ''}`
  );
  const candidateTokenSet = new Set(
    tokenizeKeywords(
      `${candidateItem.title || ''} ${candidateItem.description || ''}`
    )
  );
  const sharedKeywords = sourceTokens.filter((token) =>
    candidateTokenSet.has(token)
  );

  if (sharedKeywords.length > 0) {
    const unionSize = new Set([...sourceTokens, ...candidateTokenSet]).size || 1;
    const jaccard = sharedKeywords.length / unionSize;
    const keywordPoints = Math.min(
      35,
      Math.round(sharedKeywords.length * 9 + jaccard * 20)
    );
    score += keywordPoints;
    reasons.push(`Keywords: ${sharedKeywords.slice(0, 3).join(', ')}`);
  }

  // 3. Location proximity (max 15 pts)
  const sameBuilding =
    sourceItem.location &&
    candidateItem.location &&
    sourceItem.location.toLowerCase() === candidateItem.location.toLowerCase();

  if (sameBuilding) {
    score += 15;
    reasons.push('Same building');
  }

  // 4. Date proximity (max 15 pts)
  const diffDays = daysBetweenDates(
    sourceItem.dateOccurred,
    candidateItem.dateOccurred
  );
  if (diffDays !== null) {
    if (diffDays <= 1) {
      score += 15;
      reasons.push(diffDays === 0 ? 'Same day' : '1 day apart');
    } else if (diffDays <= 3) {
      score += 11;
      reasons.push(`${diffDays} days apart`);
    } else if (diffDays <= 7) {
      score += 7;
      reasons.push(`${diffDays} days apart`);
    } else if (diffDays <= 14) {
      score += 3;
      reasons.push(`${diffDays} days apart`);
    }
  }

  const clampedScore = Math.min(100, score);
  return {
    item: candidateItem,
    score: clampedScore,
    sharedKeywords,
    reasons,
  };
}

export function findPossibleMatches(
  sourceItem,
  allItems,
  { limit = 4, minScore = 30, openOnly = true } = {}
) {
  if (!sourceItem || !Array.isArray(allItems)) return [];

  return allItems
    .filter((candidate) =>
      openOnly ? candidate.status === ITEM_STATUSES.OPEN : true
    )
    .map((candidate) => scoreItemMatch(sourceItem, candidate))
    .filter((match) => match && match.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
