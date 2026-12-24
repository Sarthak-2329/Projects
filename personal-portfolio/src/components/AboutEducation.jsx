import React from 'react';
import { GraduationCap, Award, ExternalLink, Code2, CheckCircle2 } from 'lucide-react';
import { personalData } from '../data/content';

export default function AboutEducation() {
  return (
    <section id="about" tabIndex={-1} className="section-block" aria-label="About and Education">
      <div className="content-width space-y-9 sm:space-y-12">
        {/* Section Header */}
        <div>
          <h2 className="section-title">
            Education &amp; Core CS
          </h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base">
            Academic background, coursework, and competitive programming.
          </p>
        </div>

        {/* Education & Achievements Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main University Card */}
          <div className="lg:col-span-7 space-y-6">
            {personalData.education.map((item, idx) => (
              <div
                key={idx}
                className="border-t border-border py-5 first:border-t-0 first:pt-0"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <GraduationCap
                        className={`w-5 h-5 ${
                          item.highlight ? 'text-accent-gold' : 'text-text-muted'
                        }`}
                      />
                      <h3 className="text-lg font-semibold text-text-main font-sans">
                        {item.institution}
                      </h3>
                    </div>
                    <p className="text-sm font-medium text-accent-gold">
                      {item.degree}
                    </p>
                    <p className="text-xs text-text-muted">{item.location}</p>
                  </div>
                  <div className="flex flex-col sm:items-end gap-1 text-xs sm:shrink-0">
                    <span className="text-text-muted">{item.period}</span>
                    <span className="glass-pill self-start sm:self-end text-accent-gold font-semibold">
                      {item.score}
                    </span>
                  </div>
                </div>

                {item.coursework && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-text-muted mb-2">
                      Relevant coursework
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.coursework.map((course, cIdx) => (
                        <span
                          key={cIdx}
                          className="glass-pill text-xs text-text-secondary"
                        >
                          {course}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Right Column: Achievements & LeetCode */}
          <div className="lg:col-span-5 space-y-6">
            <div className="glass-panel p-5 sm:p-7">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-accent-gold" />
                  <h3 className="font-semibold text-text-main text-sm">
                    Competitive programming
                  </h3>
                </div>
                <a
                  href={personalData.socialLinks.leetcode}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-accent-gold hover:text-accent-gold flex items-center gap-1"
                  aria-label="View Sarthak Surale's LeetCode Profile"
                >
                  <span>LeetCode</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="mt-4 space-y-4">
                {personalData.achievements.map((ach, aIdx) => (
                  <div
                    key={aIdx}
                    className="border-b border-border pb-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-accent-gold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-accent-gold" />
                        {ach.metric}
                      </span>
                      <a href={ach.link} target="_blank" rel="noopener noreferrer" className="text-[11px] px-2 py-0.5 rounded bg-surface border border-border text-accent-gold hover:underline">
                        {ach.badge}
                      </a>
                    </div>
                    <p className="text-xs text-text-muted leading-relaxed font-sans">
                      {ach.context}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 text-sm space-y-1.5 text-text-muted">
                <div className="flex items-center gap-2 text-text-main">
                  <Code2 className="w-4 h-4 text-accent-gold" />
                  <span className="font-semibold">Core competencies</span>
                </div>
                <p className="text-xs text-text-muted leading-normal">
                  Strong grasp of asymptotic complexity analysis, memory layouts in C++, concurrent execution models, and relational query optimization.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
