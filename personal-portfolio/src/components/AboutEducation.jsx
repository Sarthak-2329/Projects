import React from 'react';
import { GraduationCap, Award, ExternalLink, Code2, CheckCircle2 } from 'lucide-react';
import { personalData } from '../data/content';

export default function AboutEducation() {
  return (
    <section id="about" className="py-20 border-b border-border/60" aria-label="About and Education">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div>
          <div className="flex items-center gap-2 font-mono text-accent-mint text-sm mb-2">
            <span>## 01.</span>
            <span>academic foundation & problem solving</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-main">
            Education &amp; Core CS
          </h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base font-mono">
            // rigorous computer science training, high academic standing, and daily algorithmic discipline
          </p>
        </div>

        {/* Education & Achievements Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main University Card */}
          <div className="lg:col-span-7 space-y-6">
            {personalData.education.map((item, idx) => (
              <div
                key={idx}
                className={`p-6 rounded-xl bg-surface border transition-all duration-200 ${
                  item.highlight
                    ? 'border-accent-mint/40 hover:border-accent-mint shadow-sm'
                    : 'border-border hover:border-border-focus'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <GraduationCap
                        className={`w-5 h-5 ${
                          item.highlight ? 'text-accent-mint' : 'text-text-muted'
                        }`}
                      />
                      <h3 className="text-lg font-semibold text-text-main font-sans">
                        {item.institution}
                      </h3>
                    </div>
                    <p className="text-sm font-medium text-accent-blue font-mono">
                      {item.degree}
                    </p>
                    <p className="text-xs text-text-muted">{item.location}</p>
                  </div>
                  <div className="flex flex-col sm:items-end gap-1 text-xs font-mono">
                    <span className="text-text-muted">{item.period}</span>
                    <span className="px-2.5 py-1 rounded bg-background border border-border text-accent-mint font-semibold">
                      {item.score}
                    </span>
                  </div>
                </div>

                {item.coursework && (
                  <div className="mt-4 pt-4 border-t border-border/80">
                    <p className="text-xs font-mono text-text-muted mb-2">
                      // relevant coursework:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.coursework.map((course, cIdx) => (
                        <span
                          key={cIdx}
                          className="px-2 py-0.5 rounded text-xs font-mono bg-background text-text-muted border border-border"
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
            <div className="p-6 rounded-xl bg-surface border border-border hover:border-accent-blue/50 transition-all duration-200">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-accent-mint" />
                  <h3 className="font-semibold text-text-main font-mono text-sm">
                    algorithmic problem solving
                  </h3>
                </div>
                <a
                  href={personalData.socialLinks.leetcode}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-accent-blue hover:text-accent-mint flex items-center gap-1"
                  aria-label="View Sarthak Surale's LeetCode Profile"
                >
                  <span>leetcode</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="mt-4 space-y-4">
                {personalData.achievements.map((ach, aIdx) => (
                  <div
                    key={aIdx}
                    className="p-3.5 rounded-lg bg-background border border-border space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-accent-mint flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-accent-mint" />
                        {ach.metric}
                      </span>
                      <a href={ach.link} target="_blank" rel="noopener noreferrer" className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface border border-border text-accent-blue hover:underline">
                        {ach.badge}
                      </a>
                    </div>
                    <p className="text-xs text-text-muted leading-relaxed font-sans">
                      {ach.context}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 p-3 rounded-lg bg-[#0d131b] border border-border/80 font-mono text-xs space-y-1.5 text-text-muted">
                <div className="flex items-center gap-2 text-text-main">
                  <Code2 className="w-4 h-4 text-accent-mint" />
                  <span className="font-semibold">Core Competencies:</span>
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
