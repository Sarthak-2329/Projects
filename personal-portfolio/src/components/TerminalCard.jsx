import React, { useState, useEffect } from 'react';
import { Terminal as TerminalIcon, RotateCcw } from 'lucide-react';
import { personalData } from '../data/content';

export default function TerminalCard() {
  const [displayedText, setDisplayedText] = useState({
    cmd1: '',
    cmd2: '',
    cmd3: '',
  });
  const [step, setStep] = useState(0);
  const [key, setKey] = useState(0);

  const cmd1Full = 'whoami';
  const cmd2Full = 'stack --list';
  const cmd3Full = 'status';

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayedText({
        cmd1: cmd1Full,
        cmd2: cmd2Full,
        cmd3: cmd3Full,
      });
      setStep(5);
      return;
    }

    let timeoutId;
    let charIndex = 0;

    // Reset for replay
    setDisplayedText({ cmd1: '', cmd2: '', cmd3: '' });
    setStep(0);

    const typeCmd1 = () => {
      if (charIndex <= cmd1Full.length) {
        setDisplayedText((prev) => ({ ...prev, cmd1: cmd1Full.slice(0, charIndex) }));
        charIndex++;
        timeoutId = setTimeout(typeCmd1, 40);
      } else {
        setStep(1); // show output 1
        timeoutId = setTimeout(startCmd2, 350);
      }
    };

    const startCmd2 = () => {
      charIndex = 0;
      typeCmd2();
    };

    const typeCmd2 = () => {
      if (charIndex <= cmd2Full.length) {
        setDisplayedText((prev) => ({ ...prev, cmd2: cmd2Full.slice(0, charIndex) }));
        charIndex++;
        timeoutId = setTimeout(typeCmd2, 40);
      } else {
        setStep(2); // show output 2
        timeoutId = setTimeout(startCmd3, 350);
      }
    };

    const startCmd3 = () => {
      charIndex = 0;
      typeCmd3();
    };

    const typeCmd3 = () => {
      if (charIndex <= cmd3Full.length) {
        setDisplayedText((prev) => ({ ...prev, cmd3: cmd3Full.slice(0, charIndex) }));
        charIndex++;
        timeoutId = setTimeout(typeCmd3, 40);
      } else {
        setStep(3); // show output 3
      }
    };

    timeoutId = setTimeout(typeCmd1, 250);

    return () => clearTimeout(timeoutId);
  }, [key]);

  const replay = () => setKey((k) => k + 1);

  return (
    <div className="w-full rounded-[12px] bg-surface border border-border shadow-2xl overflow-hidden font-mono text-xs sm:text-sm">
      {/* Terminal Titlebar */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0d131b] border-b border-border select-none">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E]/40" />
          <div className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]/40" />
          <div className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29]/40" />
          <span className="ml-2 text-text-muted text-xs flex items-center gap-1.5 opacity-80">
            <TerminalIcon className="w-3.5 h-3.5 text-accent-mint" />
            bash ~ sarthak@iiitv
          </span>
        </div>
        <button
          onClick={replay}
          className="text-text-muted hover:text-accent-mint transition-colors p-1 rounded hover:bg-surface"
          aria-label="Replay terminal animation"
          title="Replay animation"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Terminal Body */}
      <div className="p-4 sm:p-5 space-y-4 text-text-main min-h-[300px]">
        {/* Command 1: whoami */}
        <div>
          <div className="flex items-center gap-2 text-text-muted">
            <span className="text-accent-mint font-semibold">$</span>
            <span className="text-text-main">{displayedText.cmd1}</span>
            {step === 0 && (
              <span className="w-2 h-4 bg-accent-mint animate-cursor-blink inline-block" />
            )}
          </div>
          {step >= 1 && (
            <div className="mt-1 pl-4 text-accent-mint font-mono text-xs sm:text-sm leading-relaxed">
              &gt; {personalData.terminal.whoami}
            </div>
          )}
        </div>

        {/* Command 2: stack --list */}
        {step >= 1 && (
          <div>
            <div className="flex items-center gap-2 text-text-muted">
              <span className="text-accent-mint font-semibold">$</span>
              <span className="text-text-main">{displayedText.cmd2}</span>
              {step === 1 && (
                <span className="w-2 h-4 bg-accent-mint animate-cursor-blink inline-block" />
              )}
            </div>
            {step >= 2 && (
              <div className="mt-1.5 pl-4 space-y-1 text-text-muted text-xs sm:text-sm leading-relaxed">
                {personalData.terminal.stack.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="text-accent-blue font-bold">#</span>
                    <span className="text-text-main/90">{item}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Command 3: status */}
        {step >= 2 && (
          <div>
            <div className="flex items-center gap-2 text-text-muted">
              <span className="text-accent-mint font-semibold">$</span>
              <span className="text-text-main">{displayedText.cmd3}</span>
              {step === 2 && (
                <span className="w-2 h-4 bg-accent-mint animate-cursor-blink inline-block" />
              )}
            </div>
            {step >= 3 && (
              <div className="mt-1 pl-4 text-accent-blue flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-accent-mint animate-pulse" />
                <span>{personalData.terminal.status}</span>
              </div>
            )}
          </div>
        )}

        {/* Active blinking prompt line at bottom */}
        {step >= 3 && (
          <div className="flex items-center gap-2 text-text-muted pt-1">
            <span className="text-accent-mint font-semibold">$</span>
            <span className="w-2 h-4 bg-accent-mint animate-cursor-blink inline-block" />
          </div>
        )}
      </div>
    </div>
  );
}
