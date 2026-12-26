import React, { useState } from 'react';
import { personalData } from '../../data/content';
import ProjectCard from './ProjectCard';
import ProjectDetailsModal from './ProjectDetailsModal';
import { featuredProjects } from '../macropad/macropadConfig';
import { ArrowUpRight } from 'lucide-react';
import './projects.css';

export default function ProjectShowcase() {
  const [selected, setSelected] = useState(null);
  return (
    <section id="projects" tabIndex={-1} className="section-block" aria-label="Featured Projects">
      <div className="content-width space-y-9 sm:space-y-12">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="section-title">Featured Projects</h2>
            <p className="mt-3 text-text-muted text-sm sm:text-base">
              Explore the systems I've built, from distributed infrastructure to interactive simulations.
            </p>
          </div>

          <a
            href={personalData.socialLinks.github}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-button shrink-0 self-start sm:self-end"
          >
            GitHub profile <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:gap-7">
          {featuredProjects.map((project, index) => (
            <ProjectCard key={project.id} project={project} number={index + 1} onDetails={setSelected} />
          ))}
        </div>
      </div>
      <ProjectDetailsModal project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
