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
    <section id="skills" tabIndex={-1} className="section-block" aria-label="Technical Skills">
      <div className="content-width space-y-9 sm:space-y-12">
        {/* Section Header */}
        <div>
          <h2 className="section-title">
            Technical Skills
          </h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base">
            Languages, frameworks, and tools across web development, retrieval, and systems engineering.
          </p>
        </div>

        {/* Grouped Chips Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {personalData.skillCategories.map((group) => {
            const Icon = categoryIcons[group.category] || Code;
            return (
              <div
                key={group.category}
                className="border-t border-border py-5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <div className="text-accent-gold">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-text-main tracking-tight">
                      {group.category}
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-4">
                    {group.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded text-xs bg-background text-text-main border border-border hover:border-accent-gold hover:text-accent-gold transition-colors duration-150 cursor-default"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
