import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { personalData } from '../data/content';

export default function Experience() {
  return (
    <section id="experience" tabIndex={-1} className="section-block" aria-label="Work Experience">
      <div className="content-width space-y-9 sm:space-y-12">
        {/* Section Header */}
        <div>
          <h2 className="section-title">Experience</h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base">
            Frontend architecture and web performance.
          </p>
        </div>

        {/* Timeline */}
        <div className="relative border-l border-border ml-3 sm:ml-4 pl-6 sm:pl-8 space-y-10">
          {personalData.experience.map((exp, idx) => (
            <div key={idx} className="relative">
              {/* Timeline dot */}
              <div
                className="absolute -left-[31px] sm:-left-[39px] top-1.5 w-3.5 h-3.5 rounded-full bg-accent-gold border-4 border-background"
                aria-hidden="true"
              />

              {/* Experience Card */}
              <div className="glass-panel p-5 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border pb-4">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-text-main">
                      {exp.role}{' '}
                      <span className="text-accent-gold">at {exp.company}</span>
                    </h3>
                    <div className="flex items-center gap-4 text-xs text-text-muted mt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-accent-gold" />
                        {exp.type}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-accent-gold bg-background px-3 py-1.5 rounded border border-border self-start sm:self-auto">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{exp.period}</span>
                  </div>
                </div>

                {/* Bullet Points */}
                <ul className="list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-text-secondary marker:text-accent-gold sm:text-base">
                  {exp.bullets.map((bullet, bIdx) => (
                    <li key={bIdx}>{bullet}</li>
                  ))}
                </ul>

                {/* Tech Chips */}
                {exp.technologies && (
                  <div className="pt-3 border-t border-border flex flex-wrap gap-2">
                    {exp.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="glass-pill text-xs text-text-secondary"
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
