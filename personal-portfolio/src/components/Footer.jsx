import React from 'react';
import { ArrowUp } from 'lucide-react';
import { personalData } from '../data/content';

export default function Footer() {
  return (
    <footer className="border-t border-border py-8 text-sm text-text-muted">
      <div className="content-width flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-text-main">{personalData.name}</p>
          <p className="mt-1">Built with React, Vite &amp; Tailwind CSS</p>
        </div>
        <a href="#hero" className="glass-button">
          Back to top <ArrowUp size={16} aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
