import React from 'react';
import { ArrowDown, Github, GraduationCap, Award } from 'lucide-react';
import { personalData } from '../data/content';
import TerminalCard from './TerminalCard';

export default function Hero() {
  const primaryEdu = personalData.education[0];

  return (
    <section
      id="hero"
      className="pt-28 pb-16 md:pt-36 md:pb-24 border-b border-border/60"
      aria-label="Introduction and Overview"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Intro */}
          <div className="lg:col-span-7 space-y-6">
            {/* Mint mono tagline */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-mint/10 border border-accent-mint/30 text-accent-mint font-mono text-xs sm:text-sm">
              <span className="w-2 h-2 rounded-full bg-accent-mint animate-pulse" />
              <span>{personalData.tagline}</span>
            </div>

            {/* H1 Heading */}
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-text-main leading-[1.1]">
              Hi, I'm{' '}
              <span className="text-accent-mint relative inline-block">
                {personalData.name}.
              </span>
            </h1>

            {/* Academic pill */}
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-mono text-text-muted">
              <span className="flex items-center gap-1.5 text-accent-blue bg-surface px-2.5 py-1 rounded border border-border">
                <GraduationCap className="w-4 h-4 text-accent-blue" />
                {primaryEdu.degree}
              </span>
              <span className="text-accent-mint font-semibold bg-surface px-2.5 py-1 rounded border border-border">
                {primaryEdu.score}
              </span>
            </div>

            {/* One-line / Short Bio */}
            <p className="text-base sm:text-lg text-text-muted max-w-2xl leading-relaxed">
              {personalData.shortBio}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#projects"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-accent-mint text-accent-mint-dark font-mono font-semibold text-sm hover:bg-[#32c585] transition-all duration-150 shadow-glow-mint focus-visible:ring-2 focus-visible:ring-accent-mint focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span>View projects</span>
                <ArrowDown className="w-4 h-4" />
              </a>

              <a
                href={personalData.socialLinks.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-transparent border border-[#2B3848] text-text-main hover:border-accent-mint hover:text-accent-mint font-mono text-sm transition-all duration-150 focus-visible:ring-2 focus-visible:ring-accent-mint"
                aria-label="View Sarthak Surale's GitHub Profile"
              >
                <Github className="w-4 h-4" />
                <span>GitHub</span>
              </a>
            </div>
          </div>

          {/* Right Column: Terminal Card */}
          <div className="lg:col-span-5">
            <TerminalCard />
          </div>
        </div>
      </div>
    </section>
  );
}
