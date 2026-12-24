import React from 'react';
import { ArrowDownRight, Github } from 'lucide-react';
import { personalData } from '../data/content';
import TerminalCard from './TerminalCard';

export default function Hero() {
  return (
    <section id="hero" className="hero" aria-labelledby="hero-name">
      <div className="content-width grid items-center gap-12 lg:grid-cols-[1.3fr_1fr] xl:gap-20">
        <div className="min-w-0">
          <div className="glass-pill mb-7 text-xs font-medium text-text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-jade" aria-hidden="true" />
            Open to work
          </div>
          <h1 id="hero-name" className="hero-name">{personalData.name}</h1>
          <p className="hero-role mt-2 font-display text-accent-gold">Software Engineer</p>
          <p className="mt-7 max-w-lg text-base leading-relaxed text-text-secondary sm:text-lg">{personalData.shortBio}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#projects" className="glass-button glass-button-primary">
              View Work <ArrowDownRight size={17} aria-hidden="true" />
            </a>
            <a href={personalData.socialLinks.github} target="_blank" rel="noopener noreferrer" className="glass-button">
              <Github size={17} aria-hidden="true" /> GitHub
            </a>
          </div>
        </div>
        <div className="min-w-0"><TerminalCard /></div>
      </div>
    </section>
  );
}
