import React, { memo, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, Check, CheckCheck, Clock3 } from 'lucide-react';

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const statuses = { sending: 'Sending', sent: 'Sent', delivered: 'Delivered', read: 'Read' };

export function Receipt({ status }) {
  const Icon = status === 'sending' ? Clock3 : status === 'sent' ? Check : CheckCheck;
  return (
    <span className="chat-receipt" data-status={status} role="img"
      aria-label={statuses[status]} title={statuses[status]}>
      <Icon size={15} aria-hidden="true" />
    </span>
  );
}

const MessageBubble = memo(function MessageBubble({ message }) {
  const { sender, content, createdAt, status } = message;
  const outgoing = sender === 'you';
  return (
    <li className={outgoing ? 'outgoing' : undefined}>
      <span className="sr-only">{outgoing ? 'You' : 'Alex Morgan'}</span>
      <span className="chat-text" dir="auto">{content}</span>
      <time>{typeof createdAt === 'string' ? createdAt : clock.format(createdAt)}</time>
      {outgoing && <Receipt status={status} />}
    </li>
  );
});

export default function Messages({ messages, typing }) {
  const list = useRef(null);
  const following = useRef(true);
  const latest = messages.at(-1);
  const [unseen, setUnseen] = useState(false);

  function scrollToEnd() {
    list.current.scrollTop = list.current.scrollHeight;
    following.current = true;
    setUnseen(false);
  }

  useLayoutEffect(() => {
    if (following.current) scrollToEnd();
    else if (latest.sender === 'alex' && !typing) setUnseen(true);
  }, [latest.id, typing]);

  function trackScroll() {
    const { scrollTop, clientHeight, scrollHeight } = list.current;
    following.current = scrollHeight - clientHeight - scrollTop <= 18;
    if (following.current) setUnseen(false);
  }

  return (
    <div className="chat-thread">
      <ul className="chat-messages" aria-label="Conversation with simulated contact Alex Morgan"
        tabIndex={0} ref={list} onScroll={trackScroll}>
        {messages.map(message => <MessageBubble key={message.id} message={message} />)}
        {typing && <li className="chat-typing" aria-hidden="true"><i /><i /><i /></li>}
      </ul>
      {unseen && <button type="button" className="chat-new" onClick={scrollToEnd}>
        <ArrowDown size={14} aria-hidden="true" /> New message
      </button>}
    </div>
  );
}
