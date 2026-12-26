import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { personalData } from '../data/content';

const platforms = { leetcode: 'LeetCode', codechef: 'CodeChef' };

export default function CompetitiveProgramming() {
  return (
    <section id="achievements" tabIndex={-1} className="section-block" aria-labelledby="achievements-heading">
      <div className="content-width space-y-9 sm:space-y-12">
        <h2 id="achievements-heading" className="section-title">Competitive Programming</h2>
        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          {personalData.achievements.map(({ profile, metric, badge, context }) => (
            <article key={profile} className="space-y-3 border-t border-border pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <a href={personalData.socialLinks[profile]} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-medium text-accent-gold hover:underline">
                  {platforms[profile]} <ArrowUpRight size={16} aria-hidden="true" />
                </a>
                <a href={personalData.socialLinks[profile]} target="_blank" rel="noopener noreferrer"
                  className="glass-pill text-xs text-text-secondary hover:text-accent-gold">{badge}</a>
              </div>
              <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{metric}</h3>
              <p className="max-w-lg text-sm leading-relaxed text-text-secondary sm:text-base">{context}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
