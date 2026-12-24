import React, { useState } from 'react';
import { Github, ExternalLink, ChevronDown, ChevronUp, Layers } from 'lucide-react';

export default function ProjectCard({ project }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article
      className="project-card glass-card flex min-w-0 flex-col justify-between p-6 sm:p-8"
      data-project={project.id}
      aria-labelledby={`project-${project.id}-title`}
    >
      <div className="space-y-4">
        {/* Category Tag & Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="project-category text-sm font-medium">
            {project.category}
          </span>
          <div className="flex items-center gap-2">
            {project.links.github && (
              <a
                href={project.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-icon-button"
                aria-label={`View ${project.title} on GitHub`}
              >
                <Github className="w-4 h-4" />
              </a>
            )}
            {project.links.demo && (
              <a
                href={project.links.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-icon-button"
                aria-label={`View live demo of ${project.title}`}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Project Title */}
        <h3
          id={`project-${project.id}-title`}
          className="text-xl sm:text-2xl font-bold text-text-main"
        >
          {project.title}
        </h3>

        {/* One-Liner Description */}
        <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
          {project.oneLiner}
        </p>

        {/* Technical Highlights / Bullets */}
        {project.bullets && project.bullets.length > 0 && (
          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="flex min-h-9 items-center gap-1.5 text-sm text-accent-gold hover:underline"
              aria-expanded={expanded}
              aria-controls={`project-${project.id}-bullets`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{expanded ? 'Hide technical details' : 'Show technical details'}</span>
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <ul
              hidden={!expanded}
              id={`project-${project.id}-bullets`}
              className="list-disc space-y-2 border-t border-border pl-5 pt-3 text-sm leading-relaxed text-text-secondary marker:text-accent-gold"
            >
              {project.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
            </ul>
          </div>
        )}
      </div>

      {/* Tech Stack Chips & Action Link */}
      <div className="mt-6 pt-5 border-t border-border space-y-4">
        {project.techStack.length > 0 && (
          <div className="flex flex-wrap gap-1.5 font-mono" aria-label="Technologies used">
            {project.techStack.map((tech) => (
              <span key={tech} className="glass-pill text-xs text-text-secondary">{tech}</span>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm">
          <a
            href={project.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-accent-gold hover:underline font-semibold"
          >
            <span>View source</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {project.links.demo ? (
            <a
              href={project.links.demo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-accent-gold hover:underline font-semibold"
            >
              <span>Live deployment</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
