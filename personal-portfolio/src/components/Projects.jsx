import React from 'react';
import { personalData } from '../data/content';
import ProjectCard from './ProjectCard';
import { ArrowUpRight } from 'lucide-react';

export default function Projects() {
  return (
    <section id="projects" tabIndex={-1} className="section-block" aria-label="Featured Projects">
      <div className="content-width space-y-9 sm:space-y-12">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="section-title">Projects</h2>
            <p className="mt-2 text-text-muted text-sm sm:text-base">
              Document search, multi-tenant systems, real-time messaging, and VR simulations.
            </p>
          </div>

          <a
            href={personalData.socialLinks.github}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-button self-start sm:self-end"
          >
            GitHub profile <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>

        {/* 2-Column Grid of Project Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          {personalData.projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
}
