import React from 'react';
import {
  Code,
  Server,
  Database,
  Wrench,
  Activity,
  Cpu,
  Search,
} from 'lucide-react';
import { personalData } from '../data/content';

const categoryIcons = {
  Languages: Code,
  'Web & Backend': Server,
  'AI & Retrieval': Search,
  Databases: Database,
  'Developer Tools': Wrench,
  'Testing & Monitoring': Activity,
  'Core Computer Science': Cpu,
};

export default function Skills() {
  return (
    <section id="skills" className="py-20 border-b border-border/60" aria-label="Technical Skills">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div>
          <div className="flex items-center gap-2 font-mono text-accent-mint text-sm mb-2">
            <span>## 03.</span>
            <span>technical toolchain & proficiencies</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-main">
            Technical Skills
          </h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base font-mono">
            // languages, frameworks, cloud tooling, and systems instrumentation
          </p>
        </div>

        {/* Grouped Chips Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {personalData.skillCategories.map((group) => {
            const Icon = categoryIcons[group.category] || Code;
            return (
              <div
                key={group.category}
                className="p-5 rounded-xl bg-surface border border-border hover:border-border-focus transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2.5 pb-3 border-b border-border/80">
                    <div className="p-2 rounded-lg bg-background border border-border text-accent-mint">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-mono text-sm font-semibold text-text-main tracking-tight">
                      {group.category}
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-4">
                    {group.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded text-xs font-mono bg-background text-text-main border border-border hover:border-accent-mint hover:text-accent-mint transition-colors duration-150 cursor-default"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 text-[11px] font-mono text-text-muted/60 text-right">
                  {group.skills.length} proficiencies
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
