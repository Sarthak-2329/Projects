import React, { useLayoutEffect, useRef } from 'react';
import { ArrowUpRight, Github, X } from 'lucide-react';
import { projectAccent } from '../macropad/macropadConfig';
import ProjectTechnologies from './ProjectTechnologies';

export default function ProjectDetailsModal({ project, onClose }) {
  const dialog = useRef(null);
  const closeButton = useRef(null);
  const repository = useRef(null);

  useLayoutEffect(() => {
    if (!project) return;
    dialog.current.showModal();
    closeButton.current.focus({ preventScroll: true });
  }, [project]);

  // Native modal dialogs make the background inert and restore focus on close.
  // Also wrap Tab at the edges so it never moves into browser chrome.
  function wrapFocus(event) {
    if (event.key !== 'Tab') return;
    const first = closeButton.current;
    const last = repository.current;
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  return (
    <dialog className="project-modal" ref={dialog} aria-labelledby="project-dialog-title"
      style={project ? { '--project-accent': projectAccent(project.id) } : undefined}
      onKeyDown={wrapFocus} onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close(); }}>
      {project && (
        <div className="project-modal-content">
          <header className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm">{project.category}</p>
              <h3 id="project-dialog-title" className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                {project.title}
              </h3>
            </div>
            <button type="button" ref={closeButton} className="glass-icon-button"
              aria-label="Close technical details" onClick={() => dialog.current.close()}>
              <X size={19} aria-hidden="true" />
            </button>
          </header>
          <div className="project-modal-body" role="region" aria-label="Technical details" tabIndex={0}>
            <p>{project.overview}</p>
            <h4>Problem</h4>
            <p>{project.problem}</p>
            <h4>Architecture and implementation</h4>
            <ul className="project-features">
              {project.bullets.map((point) => <li key={point}>{point}</li>)}
            </ul>
            {project.evidence && <><h4>Test results</h4><p>{project.evidence}</p></>}
            <h4>Technology stack</h4>
            <ProjectTechnologies items={project.techStack} />
          </div>
          <footer>
            <a ref={repository} href={project.links.github} className="glass-button"
              target="_blank" rel="noopener noreferrer">
              <Github size={16} aria-hidden="true" /> GitHub repository <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </footer>
        </div>
      )}
    </dialog>
  );
}
