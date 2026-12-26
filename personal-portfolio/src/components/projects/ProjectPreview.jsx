import React from 'react';
import ConfigHubPreview from './previews/ConfigHubPreview';
import RagPreview from './previews/RagPreview';
import ChatPreview from './previews/ChatPreview';
import PhysicsPreview from './previews/PhysicsPreview';
import './previews/previews.css';

const previews = {
  'hierarchical-tenant-configuration': ConfigHubPreview,
  'rag-document-parser': RagPreview,
  'scalable-chat': ChatPreview,
  'vr-physics-lab': PhysicsPreview,
};

export default function ProjectPreview({ project }) {
  const Preview = previews[project.id];
  if (!Preview) return null;
  return (
    <figure className="project-preview" aria-label={project.title + ' illustrative preview'}>
      <Preview />
    </figure>
  );
}
