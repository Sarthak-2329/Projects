import React from 'react';
import { personalData } from '../data/content';
import ProjectCard from './ProjectCard';
import { FolderGit2 } from 'lucide-react';

export default function Projects() {
  return (
    <section id="projects" className="py-20 border-b border-border/60" aria-label="Featured Projects">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-accent-mint text-sm mb-2">
              <span>## 02.</span>
              <span>featured engineering projects</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-main flex items-center gap-3">
              <span>Projects</span>
              <FolderGit2 className="w-6 h-6 text-accent-mint" />
            </h2>
            <p className="mt-2 text-text-muted text-sm sm:text-base font-mono">
              // scalable systems, distributed communication protocols, and interactive 3D simulations
            </p>
          </div>

          <a
            href={personalData.socialLinks.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-accent-mint hover:underline flex items-center gap-1 self-start sm:self-end"
          >
            <span>view github profile &gt;&gt;</span>
          </a>
        </div>

        {/* 2-Column Grid of Project Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          {personalData.projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
}
