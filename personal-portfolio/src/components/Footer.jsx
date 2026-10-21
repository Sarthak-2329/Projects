import React from 'react';
import { ArrowUp, Terminal } from 'lucide-react';
import { personalData } from '../data/content';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="py-12 bg-background border-t border-border text-xs font-mono text-text-muted" aria-label="Site Footer">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-accent-mint" />
          <span>
            {personalData.handle} // built with React, Vite &amp; Tailwind CSS
          </span>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent-mint animate-pulse" />
            <span className="text-text-muted">all systems nominal</span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center gap-1 hover:text-accent-mint transition-colors p-1 rounded hover:bg-surface border border-transparent hover:border-border"
            aria-label="Scroll back to top of page"
          >
            <span>top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
