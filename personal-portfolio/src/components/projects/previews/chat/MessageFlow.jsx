import React from 'react';
import { Laptop, RadioTower, Server, Smartphone } from 'lucide-react';
import { Receipt } from './Messages';

const nodes = [
  [Laptop, 'Sender'], [Server, 'Server A'], [RadioTower, 'Redis Pub/Sub'],
  [Server, 'Server B'], [Smartphone, 'Recipient'],
];

export default function MessageFlow({ message, online }) {
  const { status, id } = message;
  const pending = !online && status === 'sent';
  const reached = status === 'sending' ? 0 : status === 'sent' ? 1 : 4;
  return (
    <div className="chat-flow">
      <div>Cross-server example
        <strong><Receipt status={status} />{pending ? 'Pending' : status}</strong>
      </div>
      <ol aria-label="Illustrative delivery path">
        {nodes.map(([Icon, label], index) => (
          <li key={label} data-reached={index <= reached || undefined}>
            {index > 0 && (
              <svg aria-hidden="true" viewBox="0 0 100 4" preserveAspectRatio="none">
                <path d="M0 2H100" />
                {!message.sample && ((status === 'sent' && index === 1) || (status === 'delivered' && index > 1)) &&
                  <path key={id} className="chat-pulse" d="M0 2H100"
                    style={{ animationDelay: Math.max(0, index - 2) * 110 + 'ms' }} />}
              </svg>
            )}
            <span><Icon size={15} aria-hidden="true" /></span>
            {label}
          </li>
        ))}
      </ol>
      <p>{pending ? 'Delivery pending. The backend stores the message until Alex reconnects.'
        : 'Redis relays events between servers. The backend stores messages.'}</p>
    </div>
  );
}
