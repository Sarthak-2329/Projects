import test from 'node:test';
import assert from 'node:assert/strict';
import { rankPassages, retrieve, tokenize } from './retrievalEngine.js';
import { documentPages, passages, suggestions } from './sampleDocument.js';

const examples = [
  ['What is the refund window?', '30 days after purchase.', 2, 'refund-window'],
  ['How long does refund processing take?', '5–7 business days.', 2, 'refund-processing'],
  ['How long does standard shipping take?', '3–5 business days.', 3, 'standard-shipping'],
  ['How fast is express delivery?', '1–2 business days.', 3, 'express-shipping'],
  ['When is shipping free?', 'On orders above ₹1,000 for standard shipping.', 3, 'free-shipping'],
  ['What is the warranty period?', '12 months for electronic products.', 4, 'product-warranty'],
  ['Is water damage covered?', 'No, water damage is excluded.', 4, 'warranty-exclusions'],
  ['Can I cancel my order?', 'Within 24 hours, provided it has not been dispatched.', 5, 'cancel-order'],
  ['Can I pay using UPI?', 'Yes.', 6, 'payment-methods'],
  ['What are your support hours?', 'Monday through Friday, 9 AM to 6 PM.', 1, 'support-hours'],
];

for (const [question, answer, page, id] of examples) {
  test(question, () => {
    const result = retrieve(question);
    assert.equal(result.answer, answer);
    assert.deepEqual(result.evidence.map(p => [p.page, p.id]), [[page, id]]);
    assert.ok(documentPages[page - 1].passages.includes(result.evidence[0]));
  });
}

test('BM25 ranks the relevant qualifier and normalizes synonyms', () => {
  assert.deepEqual(tokenize('ExPrEsS DeLiVeRy?'), ['express', 'shipping']);
  assert.equal(rankPassages('express delivery')[0].passage.id, 'express-shipping');
  assert.equal(retrieve('How many days do I have to return an item?').answer, examples[0][1]);
  assert.equal(retrieve('REIMBURSEMENT PROCESSING time?').answer, examples[1][1]);
  assert.equal(retrieve('How long is the guarantee?').answer, examples[5][1]);
  assert.equal(retrieve('Does the warranty cover water damage?').answer, examples[6][1]);
  assert.equal(retrieve('When will my order arrive?').evidence.length, 2);
  assert.equal(retrieve('What payment options are supported?').evidence.length, 2);
});

test('qualifiers preserve the meaning of the answer', () => {
  assert.match(retrieve('When is support available?').answer, /9 AM and 6 PM/);
  assert.match(retrieve('Is accidental damage excluded?').answer, /^Accidental damage .* excluded/);
  assert.equal(retrieve('How long after purchase can I request a refund?').answer, examples[0][1]);
  assert.deepEqual(retrieve('How fast are standard and express delivery?')
    .evidence.map(p => p.id), ['standard-shipping', 'express-shipping']);
});

test('broad and multi-page requests retain all supporting evidence', () => {
  assert.equal(new Set(passages.map(p => p.id)).size, passages.length);
  for (const q of suggestions) assert.ok(retrieve(q).evidence.length, q);
  const result = retrieve('Refund window and express shipping time?');
  assert.deepEqual(result.evidence.map(p => p.page), [2, 3]);
  assert.ok(result.evidence.every(p => result.answer.includes(p.text)));
});

test('keyword overlap cannot by itself produce an answer or citation', () => {
  assert.ok(rankPassages('warranty price')[0].score > 0);
  for (const q of ['Who founded the company?', "What is the CEO’s name?",
    'Do you offer international shipping?', 'How many employees work here?',
    'What is the warranty price?', 'How much is express shipping?', 'Is express shipping free?',
    'What are the refund fees?', 'Shipping and warranty cost?', 'quantum physics', '??']) {
    const result = retrieve(q);
    assert.equal(result.answer, "I couldn't find that information in Policy.pdf.", q);
    assert.deepEqual(result.evidence, [], q);
  }
  assert.deepEqual(retrieve('  ').evidence, []);
});
