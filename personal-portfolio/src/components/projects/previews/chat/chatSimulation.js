import { exampleMessage, replyFor, sampleMessages } from './sampleMessages.js';

export const characterLimit = 300;
export const historyLimit = 60;
export const limitText = value => Array.from(value).slice(0, characterLimit).join('');

export function initialChat() {
  return {
    messages: sampleMessages, nextId: sampleMessages.length + 1,
    onlineSince: 0, example: null, replyTo: null, replyAt: null,
  };
}

export function canSend(messages) {
  return messages.length < historyLimit || messages.some(m => m.sender === 'alex' || m.status === 'read');
}

function append(state, message) {
  const messages = [...state.messages];
  if (messages.length >= historyLimit) {
    // Retain every message that still needs a receipt.
    const index = messages.findIndex(m => m.sender === 'alex' || m.status === 'read');
    if (index < 0) return state;
    messages.splice(index, 1);
  }
  messages.push({ ...message, id: state.nextId });
  return { ...state, messages, nextId: state.nextId + 1 };
}

function send(state, content, now, example = false) {
  const next = append(state, {
    sender: 'you', content, createdAt: now, status: 'sending',
    sentAt: null, deliveredAt: null, readAt: null, example,
  });
  // The most recent question in a burst gets one reply, after all receipts.
  return { ...next, replyTo: state.nextId, replyAt: null };
}

const transitions = {
  sending: { next: 'sent', field: 'sentAt' },
  sent: { next: 'delivered', field: 'deliveredAt' },
  delivered: { next: 'read', field: 'readAt' },
};

export function acknowledge(message, status, now) {
  const step = transitions[message.status];
  if (!step || step.next !== status) return message;
  return { ...message, status, [step.field]: now };
}

function receiptDue(message, onlineSince) {
  if (message.status === 'sending') return message.createdAt + 150;
  if (onlineSince === null) return Infinity;
  if (message.status === 'sent') return Math.max(onlineSince, message.sentAt) + 340;
  if (message.status === 'delivered') return Math.max(onlineSince, message.deliveredAt) + 560;
  return Infinity;
}

// One wake-up for the earliest outstanding event. Re-evaluate against current
// presence at dispatch time, even if the tab or a previous timer was suspended.
export function nextWake(state) {
  return Math.min(
    state.example?.sendAt ?? state.example?.reconnectAt ?? Infinity,
    state.replyAt ?? Infinity,
    ...state.messages.map(message => receiptDue(message, state.onlineSince)),
  );
}

function scheduleReply(state, now) {
  const latest = state.messages.at(-1);
  if (state.onlineSince === null || latest.id !== state.replyTo || latest.status !== 'read') return state;
  return { ...state, replyAt: now + 1100 };
}

function setPresence(state, online, now) {
  if (online === (state.onlineSince !== null)) return state;
  return scheduleReply({ ...state, onlineSince: online ? now : null, replyAt: null }, now);
}

function interrupt(state) {
  if (!state.example) return state;
  const sentExample = state.example.sendAt === null;
  return { ...state, example: null, replyTo: sentExample ? null : state.replyTo, replyAt: null };
}

function tick(state, now) {
  if (now < nextWake(state)) return state;
  const { example } = state;
  if (example?.sendAt != null && now >= example.sendAt) {
    return send({ ...state, example: { ...example, sendAt: null, reconnectAt: now + 1950 } },
      exampleMessage, now, true);
  }
  if (example?.reconnectAt != null && now >= example.reconnectAt) {
    return setPresence({ ...state, example: { ...example, reconnectAt: null } }, true, now);
  }
  if (state.replyAt !== null && now >= state.replyAt) {
    const previous = state.messages.findLast(m => m.sender === 'alex');
    const content = replyFor(state.messages.at(-1), previous?.content);
    return append({ ...state, example: null, replyTo: null, replyAt: null },
      { sender: 'alex', content, createdAt: now });
  }
  const messages = state.messages.map(message => receiptDue(message, state.onlineSince) <= now
    ? acknowledge(message, transitions[message.status].next, now) : message);
  return scheduleReply({ ...state, messages }, now);
}

export function chatReducer(state, { type, now, content }) {
  switch (type) {
    case 'reset': return initialChat();
    case 'tick': return tick(state, now);
    case 'presence': return setPresence(interrupt(state), state.onlineSince === null, now);
    case 'send': {
      const text = limitText(content).trim();
      if (!text || !canSend(state.messages)) return state;
      return send(interrupt(state), text, now);
    }
    case 'play': {
      if (state.example || !canSend(state.messages)) return state;
      const example = { sendAt: now + 550, wasOnline: state.onlineSince !== null };
      return setPresence({ ...state, example }, false, now);
    }
    case 'stop': return state.example ? setPresence(interrupt(state), state.example.wasOnline, now) : state;
    default: return state;
  }
}
