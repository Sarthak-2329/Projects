import React from 'react';
import { GraduationCap } from 'lucide-react';
import { personalData } from '../data/content';

export default function AboutEducation() {
  return (
    <section id="about" tabIndex={-1} className="section-block" aria-labelledby="about-heading">
      <div className="content-width space-y-9 sm:space-y-12">
        <h2 id="about-heading" className="section-title">About &amp; Education</h2>
        <div className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
          <div className="divide-y divide-border">
            {personalData.education.map((item) => (
              <article key={item.institution} className="flex flex-col justify-between gap-3 py-5 first:pt-0 last:pb-0 sm:flex-row">
                <div className="space-y-1">
                  <h3 className="flex items-start gap-2 text-lg font-semibold">
                    <GraduationCap size={20} aria-hidden="true"
                      className={`mt-1 shrink-0 ${item.highlight ? 'text-accent-gold' : 'text-text-muted'}`} />
                    {item.institution}
                  </h3>
                  <p className="text-sm text-accent-gold">{item.degree}</p>
                  <p className="text-sm text-text-muted">{item.location}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-sm sm:flex-col sm:items-end">
                  <span className="text-text-muted">{item.period}</span>
                  <span className="glass-pill text-xs font-semibold">{item.score}</span>
                </div>
              </article>
            ))}
          </div>
          <div>
            <h3 className="text-lg font-semibold">Core competencies</h3>
            <p className="mt-2 leading-relaxed text-text-secondary">
              Strong grasp of asymptotic complexity analysis, memory layouts in C++, concurrent execution models, and relational query optimization.
            </p>
            <h3 className="mb-3 mt-6 text-lg font-semibold">Relevant coursework</h3>
            <div className="flex flex-wrap gap-2">
              {personalData.education.flatMap((item) => item.coursework ?? []).map((course) => (
                <span key={course} className="glass-pill text-xs text-text-secondary">{course}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
