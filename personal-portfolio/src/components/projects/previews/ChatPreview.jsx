import React from 'react';
import { CheckCheck, LockKeyhole, PenLine } from 'lucide-react';

const messages = [
  { body: 'Did the deployment finish?', time: '10:41' },
  { body: "Yes, it's live now.", time: '10:42', outgoing: true },
  { body: 'Looks good!', time: '10:43' },
];

export default function ChatPreview() {
  return (
    <div className="preview-stage chat-stage">
      <div className="conversation">
        <div className="chat-heading">
          <span className="chat-avatar" aria-hidden="true">AM</span>
          <div>Alex Morgan<small>Online</small></div>
          <LockKeyhole size={15} aria-label="Encrypted direct messages" />
        </div>
        <ul className="chat-messages">
          {messages.map(({ body, time, outgoing }) => (
            <li key={time} className={outgoing ? 'outgoing' : undefined}>
              <span className="sr-only">{outgoing ? 'You' : 'Alex Morgan'}</span>
              {body}
              <time>{time}</time>
              {outgoing && <CheckCheck size={14} aria-label="Read" />}
            </li>
          ))}
        </ul>
        <div className="chat-draft" aria-label="Composing a message">
          <PenLine size={13} aria-hidden="true" /> Thanks for checking<span aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
