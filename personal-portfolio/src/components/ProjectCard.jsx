import React, { useState } from 'react';
import { Github, ExternalLink, ChevronDown, ChevronUp, Layers } from 'lucide-react';

export default function ProjectCard({ project }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article
      className="group relative flex flex-col justify-between rounded-xl bg-surface border border-border p-6 sm:p-7 transition-all duration-300 hover:border-accent-mint hover:shadow-glow-mint focus-within:border-accent-mint"
      aria-labelledby={`project-${project.id}-title`}
    >
      <div className="space-y-4">
        {/* Category Tag & Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-accent-mint tracking-wider font-semibold">
            {project.tag}
          </span>
          <div className="flex items-center gap-2">
            {project.links.github && (
              <a
                href={project.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-md text-text-muted hover:text-accent-mint hover:bg-background border border-border hover:border-accent-mint transition-colors"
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
                className="p-1.5 rounded-md text-text-muted hover:text-accent-mint hover:bg-background border border-border hover:border-accent-mint transition-colors"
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
          className="text-xl sm:text-2xl font-bold text-text-main group-hover:text-accent-mint transition-colors duration-150"
        >
          {project.title}
        </h3>

        {/* One-Liner Description */}
        <p className="text-sm sm:text-base text-text-muted leading-relaxed">
          {project.oneLiner}
        </p>

        {/* Technical Highlights / Bullets */}
        {project.bullets && project.bullets.length > 0 && (
          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1.5 text-xs font-mono text-accent-blue hover:text-accent-mint transition-colors"
              aria-expanded={expanded}
              aria-controls={`project-${project.id}-bullets`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{expanded ? 'Hide technical details' : 'Show architectural details & metrics'}</span>
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {expanded && (
              <ul
                id={`project-${project.id}-bullets`}
                className="space-y-2 pt-2 border-t border-border/60 text-xs sm:text-sm text-text-muted font-sans"
              >
                {project.bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-accent-mint mt-1 shrink-0 font-mono">▸</span>
                    <span className="leading-relaxed">{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Tech Stack Chips & Action Link */}
      <div className="mt-6 pt-5 border-t border-border/80 space-y-4">
        <div className="flex flex-wrap gap-1.5" aria-label="Technologies used">
          {project.techStack.map((tech) => (
            <span
              key={tech}
              className="px-2.5 py-1 rounded text-xs font-mono bg-background text-accent-blue border border-border font-medium hover:border-accent-blue/60 transition-colors"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1 text-xs font-mono">
          <a
            href={project.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-accent-mint hover:underline font-semibold"
          >
            <span>inspect source</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {project.links.demo ? (
            <a
              href={project.links.demo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-accent-blue hover:underline font-semibold"
            >
              <span>live deployment</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="text-text-muted/60 text-[11px]">
              // production architecture
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
