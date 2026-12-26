import test from 'node:test';
import assert from 'node:assert/strict';
import { acknowledge, canSend, chatReducer, historyLimit, initialChat, nextWake } from './chatSimulation.js';
import { sampleMessages, replyFor } from './sampleMessages.js';

// Step to the next scheduled event without a browser or wall-clock delays.
function session() {
  let now = 0;
  let state = initialChat();
  function act(type, content) {
    state = chatReducer(state, { type, now, content });
  }
  function advance(ms) {
    const end = now + ms;
    for (let steps = 0; nextWake(state) <= end; steps++) {
      assert.ok(steps < 500, 'scheduler must eventually become idle');
      now = nextWake(state);
      act('tick');
    }
    now = end;
  }
  return {
    act, advance, send: text => act('send', text), toggle: () => act('presence'),
    get state() { return state; },
    get last() { return state.messages.at(-1); },
    get added() { return state.messages.slice(sampleMessages.length); },
  };
}

test('online lifecycle records each receipt before typing and replying', () => {
  const chat = session();
  chat.send('Hi');
  assert.equal(chat.last.status, 'sending');
  chat.advance(150);
  assert.equal(chat.last.status, 'sent');
  assert.equal(chat.last.sentAt, 150);
  chat.advance(340);
  assert.equal(chat.last.status, 'delivered');
  assert.equal(chat.last.deliveredAt, 490);
  chat.advance(560);
  assert.equal(chat.last.status, 'read');
  assert.equal(chat.last.readAt, 1050);
  assert.equal(chat.state.replyAt, 2150);
  chat.advance(1100);
  assert.equal(chat.last.content, "Hey! How's it going?");
  assert.equal(nextWake(chat.state), Infinity);
});

test('offline sends wait for reconnection and receive one ordered batch of receipts', () => {
  const chat = session();
  chat.toggle();
  for (const text of ['one', 'two', 'three']) {
    chat.send(text);
    chat.advance(50);
  }
  chat.advance(10000);
  assert.equal(nextWake(chat.state), Infinity);
  assert.deepEqual(chat.added.map(m => m.status), ['sent', 'sent', 'sent']);
  const ids = chat.added.map(m => m.id);
  chat.toggle();
  chat.advance(340);
  assert.ok(chat.added.every(m => m.status === 'delivered'));
  chat.advance(560);
  assert.ok(chat.added.every(m => m.status === 'read'));
  assert.deepEqual(chat.added.map(m => m.id), ids);
  chat.advance(5000);
  assert.equal(chat.added.length, 4);
  assert.equal(chat.last.sender, 'alex');
});

test('disconnect before delivery, before read and during typing pauses only remaining work', () => {
  const chat = session();
  chat.send('Are you online?');
  for (const [ms, status] of [[300, 'sent'], [340, 'delivered'], [560, 'read']]) {
    chat.advance(ms);
    chat.toggle();
    chat.advance(5000);
    assert.equal(chat.last.status, status);
    assert.equal(chat.state.replyAt, null);
    assert.equal(nextWake(chat.state), Infinity);
    chat.toggle();
  }
  chat.advance(2000);
  assert.equal(chat.last.content, 'Yes, I just got your message.');
  assert.equal(chat.added.length, 2);
});

test('duplicate, skipped and delayed acknowledgements leave the original receipt intact', () => {
  const chat = session();
  chat.send('ping');
  assert.equal(acknowledge(chat.last, 'delivered', 1), chat.last);
  chat.advance(1050);
  const read = chat.last;
  for (const status of ['sent', 'delivered', 'read']) assert.equal(acknowledge(read, status, 3000), read);
});

test('rapid sends cancel overlapping replies and retain stable order', () => {
  const chat = session();
  chat.send('Hi');
  chat.advance(1200);
  chat.send('testing');
  chat.send('Thanks');
  chat.advance(4000);
  assert.deepEqual(chat.added.map(m => m.content), ['Hi', 'testing', 'Thanks', "You're welcome!"]);
  assert.ok(chat.added.slice(0, 3).every(m => m.status === 'read'));
  assert.equal(new Set(chat.added.map(m => m.id)).size, 4);
});

test('reset clears all deadlines and ignores a late wake-up at each stage', () => {
  for (const ms of [0, 600, 900, 2900, 3600, 5000]) {
    const chat = session();
    chat.act('play');
    chat.advance(ms);
    chat.act('reset');
    chat.advance(15000);
    chat.act('tick');
    assert.deepEqual(chat.state, initialChat());
    assert.equal(nextWake(chat.state), Infinity);
  }
});

test('example keeps prior history and shows offline, pending, delivery, typing and reply', () => {
  const chat = session();
  chat.send('Hi');
  chat.advance(3000);
  chat.act('play');
  assert.equal(chat.state.onlineSince, null);
  chat.advance(700);
  assert.equal(chat.last.status, 'sent');
  chat.advance(2140);
  assert.equal(chat.last.status, 'delivered');
  chat.advance(560);
  assert.ok(chat.state.replyAt);
  chat.advance(1100);
  assert.equal(chat.state.example, null);
  assert.equal(chat.last.content, 'Just checked. Everything looks good!');
  assert.equal(chat.added.length, 4);
});

test('stop, manual presence and visitor send interrupt the example without stale actions', () => {
  const chat = session();
  chat.act('play');
  chat.act('stop');
  chat.advance(6000);
  assert.equal(chat.added.length, 0);
  chat.act('play');
  chat.advance(1000);
  chat.send('Hi');
  chat.advance(5000);
  assert.equal(chat.state.onlineSince, null);
  assert.equal(chat.last.status, 'sent');
  chat.toggle();
  chat.advance(5000);
  assert.equal(chat.last.content, "Hey! How's it going?");
  chat.act('play');
  chat.advance(3500);
  chat.toggle();
  chat.toggle();
  chat.advance(6000);
  assert.equal(chat.last.status, 'read');
  assert.equal(chat.state.example, null);
});

test('blank input is rejected and Unicode stays intact at 300 code points', () => {
  const chat = session();
  chat.send('');
  chat.send('   \n  ');
  assert.equal(chat.added.length, 0);
  const text = '<tag>नमस्ते';
  chat.send(text);
  assert.equal(chat.last.content, text);
  chat.send('🧡'.repeat(301));
  assert.equal(chat.last.content, '🧡'.repeat(300));
});

test('history limit protects pending messages and frees space after reconnect', () => {
  const chat = session();
  chat.toggle();
  for (let i = 0; i <= historyLimit; i++) chat.send(String(i));
  chat.advance(5000);
  assert.equal(chat.state.messages.length, historyLimit);
  assert.equal(chat.state.messages[0].content, '0');
  assert.equal(canSend(chat.state.messages), false);
  chat.toggle();
  chat.advance(5000);
  assert.equal(canSend(chat.state.messages), true);
  assert.equal(chat.state.messages.length, historyLimit);
  assert.equal(chat.last.sender, 'alex');
});

test('responses are contextual and vary for repeated questions', () => {
  for (const content of ['Did the deployment finish?', 'How does this chat work?', 'Hi', 'ok']) {
    const reply = replyFor({ content });
    assert.notEqual(reply, replyFor({ content }, reply));
  }
});
