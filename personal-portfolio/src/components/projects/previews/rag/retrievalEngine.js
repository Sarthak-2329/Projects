import { passages } from './sampleDocument.js';

const groups = {
  refund: 'refunds return returns returned returning reimbursement reimbursements reimburse moneyback',
  shipping: 'ship ships shipped shipment delivery deliver delivered arrive arrives arrival',
  warranty: 'warranties guarantee guarantees coverage covers covered cover covering',
  cancel: 'cancellation cancellations cancelling canceling cancelled canceled',
  payment: 'pay payments paying paid',
  support: 'assistance help',
  processing: 'process processes processed',
  time: 'long duration period days day months month fast quickly soon speed timeframe timeline times',
  window: 'deadline limit late',
  standard: 'regular normal ordinary',
  express: 'expedited priority',
  condition: 'conditions state requirements',
  electronics: 'electronic',
  defect: 'defects',
  exclude: 'exclusions excluded exclusion',
  dispatched: 'dispatch',
  hours: 'opening',
  weekday: 'weekdays',
  card: 'cards',
  cash: 'cod',
  purchase: 'purchases',
};
const synonyms = new Map(Object.entries(groups).flatMap(([canonical, words]) =>
  words.split(' ').map(word => [word, canonical])));
const stop = new Set(('a an the what when how which is are can could would do does did i we my your you they ' +
  'to on at by for from after within before of in it this that be have has will get getting take takes many ' +
  'me tell about please policy policies customers customer item items order orders product products ' +
  'offer offered available include includes request requesting options methods types using use accepted ' +
  'accept supported provide provided placing business already there and or').split(' '));

export function tokenize(text) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/\bcash on delivery\b/g, 'cash')
    .replace(/\bnet banking\b/g, 'banking')
    .replace(/\bmoney back\b/g, 'moneyback')
    .replace(/\bhow much time\b/g, 'time')
    .replace(/\bhow much (?:do i need to )?spend\b/g, 'minimum')
    .replace(/\b(?:working|business) hours\b/g, 'hours')
    .match(/[\p{L}\p{N}]+/gu)?.filter(word => !stop.has(word)).map(word => synonyms.get(word) ?? word) ?? [];
}

// BM25 over the original passage, heading and searchable metadata. Build the
// small index once. Query words that aren't in the corpus confer no score.
const index = passages.map(passage => {
  const tokens = tokenize([passage.heading, passage.text, passage.terms].join(' '));
  const counts = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return { passage, counts, length: tokens.length };
});
const averageLength = index.reduce((sum, row) => sum + row.length, 0) / index.length;
const frequencies = new Map();
for (const row of index) {
  for (const term of row.counts.keys()) frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
}

const minimumScore = 0.9;
export function rankPassages(query) {
  const terms = new Set(tokenize(query));
  const k1 = 1.2;
  const b = 0.75;
  return index.map(({ passage, counts, length }) => {
    let score = 0;
    for (const term of terms) {
      const tf = counts.get(term);
      if (!tf) continue;
      const df = frequencies.get(term);
      const idf = Math.log(1 + (index.length - df + 0.5) / (df + 0.5));
      score += idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * length / averageLength));
    }
    return { passage, score };
  }).sort((a, b) => b.score - a.score);
}

const anchors = new Set('refund shipping warranty cancel payment support water accidental defect upi credit debit cash banking'.split(' '));

function evidenceFor(query) {
  const terms = new Set(tokenize(query));
  if (![...terms].some(term => anchors.has(term))) return [];

  // A high score for "warranty" cannot establish a price. Every specific
  // qualifier must be supported by the same passage, not just by its heading.
  const candidates = rankPassages(query).filter(({ passage, score }) => {
    const supported = new Set(passage.terms.split(' '));
    return score >= minimumScore && [...terms].every(term => supported.has(term));
  }).map(row => row.passage);

  // Broad questions about delivery, coverage or payment have complementary
  // answers. Keep both passages instead of silently choosing one service.
  if (terms.has('shipping') && [...terms].every(t => t === 'shipping' || t === 'time')) {
    return candidates.filter(p => p.terms.includes('time'));
  }
  if (terms.size === 1 && (terms.has('payment') || terms.has('warranty') || terms.has('support'))) {
    return candidates;
  }
  if (terms.has('refund') && [...terms].every(t => t === 'refund' || t === 'time')) {
    return candidates.filter(p => p.terms.includes('window'));
  }
  return candidates.slice(0, 1);
}

function formatAnswer(passage, terms, multiple) {
  if (multiple) return passage.text;
  if (passage.id === 'payment-methods' && terms.has('upi') && terms.size <= 2) return 'Yes.';
  if (passage.id === 'warranty-exclusions' && !terms.has('exclude')) {
    if (terms.has('water') && !terms.has('accidental')) return 'No, water damage is excluded.';
    if (terms.has('accidental') && !terms.has('water')) return 'No, accidental damage is excluded.';
  }
  if (passage.id === 'product-warranty' && !terms.has('time')) return passage.text;
  return passage.summary ?? passage.text;
}

export function retrieve(question) {
  const query = question.trim();
  if (!query) return { answer: 'Enter a question about Policy.pdf.', evidence: [] };
  const missing = { answer: "I couldn't find that information in Policy.pdf.", evidence: [] };
  let matches = evidenceFor(query);
  if (!matches.length) {
    // Split compound requests only when each part can stand on its own.
    const parts = query
      .replace(/\b(standard|express) (and|or) (standard|express) (shipping|delivery)\b/i, '$1 $4 $2 $3 $4')
      .split(/\s+(?:and|or)\s+|[?;]+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) return missing;
    const sets = parts.map(evidenceFor);
    if (sets.some(set => !set.length)) return missing;
    matches = sets.flat();
  }
  const evidence = passages.filter(p => matches.includes(p));
  const terms = new Set(tokenize(query));
  return {
    answer: evidence.map(p => formatAnswer(p, terms, evidence.length > 1)).join(' '),
    evidence,
  };
}
