export const filename = 'Policy.pdf';

// Each passage carries its original text, the concepts it can substantiate and
// an optional compact rendering of the same facts for the miniature panel.
const pages = [
  ['General Information', [
    {
      id: 'support-access', terms: 'support standard purchase access',
      text: 'Standard purchases include access to customer support.',
    },
    {
      id: 'support-hours', terms: 'support hours time weekday',
      text: 'Support is available Monday through Friday between 9 AM and 6 PM.',
      summary: 'Monday through Friday, 9 AM to 6 PM.',
    },
  ]],
  ['Refund Policy', [
    {
      id: 'refund-window', terms: 'refund window time purchase',
      text: 'Customers may request a refund within 30 days of purchase.',
      summary: '30 days after purchase.',
    },
    {
      id: 'return-condition', terms: 'refund condition original',
      text: 'Items must be returned in their original condition.',
    },
    {
      id: 'refund-processing', terms: 'refund processing approved time',
      text: 'Approved refunds are processed within 5–7 business days.',
      summary: '5–7 business days.',
    },
  ]],
  ['Shipping Policy', [
    {
      id: 'standard-shipping', terms: 'shipping standard time',
      text: 'Standard shipping takes 3–5 business days.',
      summary: '3–5 business days.',
    },
    {
      id: 'express-shipping', terms: 'shipping express time',
      text: 'Express shipping takes 1–2 business days.',
      summary: '1–2 business days.',
    },
    {
      id: 'free-shipping', terms: 'shipping free standard minimum',
      text: 'Free standard shipping is available on orders above ₹1,000.',
      summary: 'On orders above ₹1,000 for standard shipping.',
    },
  ]],
  ['Warranty', [
    {
      id: 'product-warranty', terms: 'warranty time electronics defect manufacturing',
      text: 'All electronic products include a 12-month warranty covering manufacturing defects.',
      summary: '12 months for electronic products.',
    },
    {
      id: 'warranty-exclusions', terms: 'warranty damage water accidental exclude',
      text: 'Accidental damage and water damage are excluded from warranty coverage.',
    },
  ]],
  ['Order Cancellation', [
    {
      id: 'cancel-order', terms: 'cancel time hours window dispatched',
      text: 'Customers may cancel an order within 24 hours of placing it, provided the order has not already been dispatched.',
      summary: 'Within 24 hours, provided it has not been dispatched.',
    },
  ]],
  ['Payment Methods', [
    {
      id: 'payment-methods', terms: 'payment credit debit card upi banking',
      text: 'We accept credit cards, debit cards, UPI and net banking.',
    },
    {
      id: 'cash-delivery', terms: 'payment cash eligible',
      text: 'Cash on delivery is available for eligible orders.',
    },
  ]],
];

export const documentPages = pages.map(([heading, entries], index) => ({
  heading,
  page: index + 1,
  passages: entries.map(entry => ({ ...entry, page: index + 1, heading })),
}));

export const passages = documentPages.flatMap(page => page.passages);
export const initialQuestion = 'What is the refund window?';
export const exampleQuestion = 'How long does standard shipping take?';
export const suggestions = [
  'Refund window?', 'Refund processing time?', 'Shipping time?', 'When is shipping free?',
  'Warranty coverage?', 'Cancel an order?', 'Payment methods?', 'Support hours?',
];
