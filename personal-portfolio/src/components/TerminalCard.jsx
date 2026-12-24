import React, { useEffect, useState } from 'react';
import { RotateCcw, Terminal } from 'lucide-react';
import { personalData } from '../data/content';

const commands = ['whoami', 'stack --list', 'status'];

export default function TerminalCard() {
  const [replay, setReplay] = useState(0);
  const [position, setPosition] = useState({ row: 0, characters: 0 });
  const { whoami, stack, status } = personalData.terminal;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPosition({ row: commands.length, characters: 0 });
      return;
    }

    let row = 0;
    let characters = 0;
    let timer;

    function advance() {
      if (characters === commands[row].length) {
        row += 1;
        characters = 0;
        setPosition({ row, characters });
        if (row < commands.length) timer = setTimeout(advance, 350);
      } else {
        characters += 1;
        setPosition({ row, characters });
        timer = setTimeout(advance, 40);
      }
    }

    setPosition({ row, characters });
    timer = setTimeout(advance, 250);
    return () => clearTimeout(timer);
  }, [replay]);

  const output = [
    <p className="text-accent-gold">{whoami}</p>,
    <ul className="space-y-1">{stack.map((item) => <li key={item}>{item}</li>)}</ul>,
    <p>{status}</p>,
  ];

  return (
    <aside className="glass-panel overflow-hidden" aria-label="Engineering profile">
      <div className="flex items-center justify-between border-b border-border bg-elevated px-5 py-3">
        <span className="flex items-center gap-2 text-sm font-medium text-text-secondary">
          <Terminal size={16} className="text-accent-gold" aria-hidden="true" />
          Engineering profile
        </span>
        <button type="button" onClick={() => setReplay((value) => value + 1)} className="glass-icon-button"
          aria-label="Replay terminal animation" title="Replay animation">
          <RotateCcw size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-4 px-5 py-6 font-mono text-xs leading-relaxed sm:px-7 sm:text-sm">
        {commands.map((command, index) => {
          const complete = position.row > index;
          return (
            <div key={command} style={{ visibility: position.row < index ? 'hidden' : undefined }}>
              <div className="flex min-h-5 items-center gap-2">
                <span className="text-accent-gold" aria-hidden="true">$</span>
                <span aria-label={command}>{complete ? command : command.slice(0, position.characters)}</span>
                {position.row === index && <span className="h-3.5 w-px bg-accent-gold" aria-hidden="true" />}
              </div>
              <div className="mt-1 pl-4 text-text-secondary" style={{ visibility: complete ? undefined : 'hidden' }}>
                {output[index]}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
