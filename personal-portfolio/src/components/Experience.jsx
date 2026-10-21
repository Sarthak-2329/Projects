import React from 'react';
import { Briefcase, Calendar, MapPin } from 'lucide-react';
import { personalData } from '../data/content';

export default function Experience() {
  return (
    <section id="experience" className="py-20 border-b border-border/60" aria-label="Work Experience">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div>
          <div className="flex items-center gap-2 font-mono text-accent-mint text-sm mb-2">
            <span>## 04.</span>
            <span>professional experience & industry practice</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-main flex items-center gap-3">
            <span>Experience</span>
            <Briefcase className="w-6 h-6 text-accent-mint" />
          </h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base font-mono">
            // practical engineering, frontend architecture & performance optimization
          </p>
        </div>

        {/* Timeline */}
        <div className="relative border-l border-border ml-3 sm:ml-4 pl-6 sm:pl-8 space-y-10">
          {personalData.experience.map((exp, idx) => (
            <div key={idx} className="relative group">
              {/* Timeline dot */}
              <div
                className="absolute -left-[31px] sm:-left-[39px] top-1.5 w-3.5 h-3.5 rounded-full bg-accent-mint border-4 border-background group-hover:scale-125 transition-transform duration-150"
                aria-hidden="true"
              />

              {/* Experience Card */}
              <div className="p-6 sm:p-7 rounded-xl bg-surface border border-border group-hover:border-accent-mint/60 transition-all duration-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/70 pb-4">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-text-main">
                      {exp.role}{' '}
                      <span className="text-accent-mint">@ {exp.company}</span>
                    </h3>
                    <div className="flex items-center gap-4 text-xs font-mono text-text-muted mt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-accent-blue" />
                        {exp.type}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-mono text-accent-blue bg-background px-3 py-1.5 rounded border border-border self-start sm:self-auto">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{exp.period}</span>
                  </div>
                </div>

                {/* Bullet Points */}
                <ul className="space-y-2.5 text-sm sm:text-base text-text-muted">
                  {exp.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5">
                      <span className="text-accent-mint font-mono text-sm mt-0.5 shrink-0">
                        &gt;
                      </span>
                      <span className="leading-relaxed">{bullet}</span>
                    </li>
                  ))}
                </ul>

                {/* Tech Chips */}
                {exp.technologies && (
                  <div className="pt-3 border-t border-border/60 flex flex-wrap gap-2">
                    {exp.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-0.5 rounded text-xs font-mono bg-background text-text-muted border border-border"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
