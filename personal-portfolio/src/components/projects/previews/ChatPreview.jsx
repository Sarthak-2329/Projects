import React, { useState } from 'react';
import { Activity, ArrowLeft, LockKeyhole, Play, RotateCcw, Square, X } from 'lucide-react';
import useChatSimulation from './chat/useChatSimulation';
import { canSend } from './chat/chatSimulation';
import Messages from './chat/Messages';
import MessageComposer from './chat/MessageComposer';
import MessageFlow from './chat/MessageFlow';
import './chat/chat.css';

function ChatHeader({ view, setView, online, presence, act }) {
  const info = view === 'info';
  return (
    <div className="chat-heading">
      <button type="button" role="switch" aria-checked={online}
        aria-label="Alex Morgan online" title={online ? 'Switch Alex offline' : 'Switch Alex online'}
        className="chat-presence" onClick={() => act('presence')}>
        <span className="chat-avatar" aria-hidden="true">AM</span>
        <span>Alex Morgan<small>{presence}</small></span>
      </button>
      <button type="button" className="chat-flow-toggle" aria-expanded={view === 'flow'}
        aria-label={view === 'flow' ? 'Back to conversation' : 'Message flow'}
        title={view === 'flow' ? 'Back to conversation' : 'Message flow'}
        onClick={() => setView(view === 'flow' ? 'chat' : 'flow')}>
        {view === 'flow' ? <><ArrowLeft size={15} aria-hidden="true" />Back</>
          : <><Activity size={15} aria-hidden="true" /><span>Message flow</span></>}
      </button>
      <button type="button" className="chat-lock" aria-expanded={info}
        aria-label={info ? 'Close encryption information' : 'About message encryption'}
        title="About message encryption" onClick={() => setView(info ? 'chat' : 'info')}>
        {info ? <X size={16} aria-hidden="true" /> : <LockKeyhole size={15} aria-hidden="true" />}
      </button>
    </div>
  );
}

export default function ChatPreview() {
  const { state, act } = useChatSimulation();
  const { messages, onlineSince, example, replyAt } = state;
  const [view, setView] = useState('chat');
  const [session, setSession] = useState(0);
  const online = onlineSince !== null;
  const typing = replyAt !== null;
  const full = !canSend(messages);
  const outgoing = messages.findLast(m => m.sender === 'you');
  const pending = !online && messages.some(m => m.status === 'sent');
  const presence = typing ? 'Typing…' : online ? 'Online' : pending ? 'Offline · Pending' : 'Offline';
  const latest = messages.at(-1);
  const receipt = latest.sender === 'you' ? 'Message ' + latest.status : '';

  function reset() {
    act('reset');
    setView('chat');
    setSession(value => value + 1);
  }

  return (
    <div className="preview-stage chat-stage" onKeyDown={event => {
      if (event.key === 'Escape') setView('chat');
    }}>
      <div className="chat-toolbar">
        <span>Local demo</span>
        <button type="button" className="chat-run" disabled={full && !example}
          onClick={() => {
            if (view === 'info') setView('chat');
            act(example ? 'stop' : 'play');
          }}>
          {example ? <Square size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
          {example ? 'Stop example' : 'Run example'}
        </button>
        <button type="button" className="glass-icon-button chat-reset"
          aria-label="Reset chat demo" title="Reset chat and clear messages" onClick={reset}>
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="conversation" data-typing={typing || undefined}>
        <ChatHeader {...{ view, setView, online, presence, act }} />
        <div className="chat-body" key={session} style={{ visibility: view === 'chat' ? 'visible' : 'hidden' }}>
          <Messages messages={messages} typing={typing} />
          {full && <p className="chat-full" role="alert">Queue full. Switch Alex online to resume.</p>}
          <MessageComposer act={act} full={full} />
        </div>
        {view === 'flow' && <MessageFlow message={outgoing} online={online} />}
        {view === 'info' && (
          <div className="chat-info" role="note">
            <strong>Direct message encryption</strong>
            <p>The original app supports end-to-end encrypted direct messages. This local demo keeps
              messages in memory without encrypting or sending them.</p>
          </div>
        )}
      </div>
      <span role="status" className="sr-only" aria-atomic="true">
        {typing ? 'Alex is typing.' : presence + '.'} {receipt}
      </span>
      <span role="status" className="sr-only" aria-atomic="true">
        {latest.sender === 'alex' && !latest.sample && 'Alex Morgan says ' + latest.content}
      </span>
    </div>
  );
}
