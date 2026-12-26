import React from 'react';
import { ArrowUpRight, Github } from 'lucide-react';
import { projectAccent, projectAnchor } from '../macropad/macropadConfig';
import ProjectPreview from './ProjectPreview';
import ProjectTechnologies from './ProjectTechnologies';

export default function ProjectCard({ project, number, onDetails }) {
  const anchor = projectAnchor(project.id);
  return (
    <article id={anchor} className="project-card glass-card" tabIndex={-1}
      data-project={project.id} aria-labelledby={anchor + '-title'}
      style={{ '--project-accent': projectAccent(project.id) }}>
      <header className="project-heading">
        <span aria-hidden="true" className="font-mono">{String(number).padStart(2, '0')}</span>
        <h3 id={anchor + '-title'}>{project.title}</h3>
        <a className="glass-icon-button" href={project.links.github} target="_blank"
          rel="noopener noreferrer" aria-label={`View ${project.title} on GitHub`}>
          <Github size={18} aria-hidden="true" />
        </a>
      </header>
      <ProjectPreview project={project} />
      <p className="project-summary">{project.oneLiner}</p>
      <ProjectTechnologies items={project.techStack.slice(0, 4)} />
      <button className="project-details" type="button" aria-haspopup="dialog"
        onClick={() => onDetails(project)} aria-label={`Technical details for ${project.title}`}>
        Technical details <ArrowUpRight size={17} aria-hidden="true" />
      </button>
    </article>
  );
}
