import { readFileSync } from 'node:fs';

const passages = JSON.parse(readFileSync(new URL('../fixtures/documents.json', import.meta.url), 'utf8'));
const stopWords = new Set(['a', 'an', 'and', 'are', 'can', 'does', 'for', 'in', 'is',
  'it', 'of', 'on', 'should', 'the', 'to', 'what', 'when', 'which', 'who', 'how', 'much', 'must']);

function tokenize(text) {
  return (text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((term) => !stopWords.has(term));
}

const passageIndex = passages.map((passage) => ({
  passage,
  terms: new Set(tokenize(passage.section + ' ' + passage.text)),
}));

export function answerFromPassages(question) {
  const terms = [...new Set(tokenize(question))];
  const matches = passageIndex
    .map(({ passage, terms: indexed }) => ({
      passage,
      score: terms.filter((term) => indexed.has(term)).length,
    }))
    .filter(({ score }) => score >= Math.min(2, Math.max(1, terms.length)))
    .sort((left, right) => right.score - left.score);

  if (!matches.length) {
    return { answer: 'I could not find a supporting passage in the sample documents.', citations: [] };
  }

  const match = matches[0].passage;
  return { answer: match.text, citations: [match] };
}
