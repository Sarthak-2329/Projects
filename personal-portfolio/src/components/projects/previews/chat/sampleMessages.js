export const sampleMessages = [
  { id: 1, sender: 'alex', content: 'Did the deployment finish?', createdAt: '10:41' },
  { id: 2, sender: 'you', content: "Yes, it's live now.", createdAt: '10:42',
    status: 'read', sentAt: '10:42', deliveredAt: '10:42', readAt: '10:42' },
  { id: 3, sender: 'alex', content: 'Looks good!', createdAt: '10:43' },
].map(message => ({ ...message, sample: true }));

export const exampleMessage = 'Can you check the latest deployment?';

const responses = [
  [/\b(check|verify|review)\b.*\b(deploy\w*|build|release)\b/, 'Just checked. Everything looks good!', 'Checked the build. All good!'],
  [/\b(deploy\w*|release|build)\b/, 'Yes, the latest build is live.', 'The deployment finished successfully.'],
  [/\b(online|there|around)\b/, 'Yes, I just got your message.', 'Online and catching up!'],
  [/\b(chat|demo|work|works|receipts?)\b/, 'This demo simulates message delivery, read receipts and presence updates.', 'Try switching Alex offline, sending a message and reconnecting.'],
  [/\b(thanks|thank you|thx)\b/, "You're welcome!", 'Anytime!'],
  [/\b(hello|hi|hey|hiya)\b|👋/, "Hey! How's it going?", 'Hi! How are you?'],
  [/\b(test|testing|ping)\b/, 'Message received!', 'Loud and clear.'],
];
const fallback = ['Got it, thanks!', 'Sounds good to me.', 'Thanks for the update!', 'Got your message.'];

export function replyFor(message, previous) {
  if (message.example) return 'Just checked. Everything looks good!';
  const match = responses.find(([pattern]) => pattern.test(message.content.toLowerCase()));
  if (match) return match[1] === previous ? match[2] : match[1];
  return fallback[(fallback.indexOf(previous) + 1) % fallback.length];
}
