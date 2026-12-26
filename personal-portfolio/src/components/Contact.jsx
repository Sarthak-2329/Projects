import React, { useState } from 'react';
import { Mail, Github, Linkedin, FileText, Copy, Check, ExternalLink, Code, ChefHat } from 'lucide-react';
import { personalData } from '../data/content';

export default function Contact() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personalData.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="contact" tabIndex={-1} className="section-block" aria-label="Contact Information">
      <div className="content-width space-y-9 sm:space-y-12">
        {/* Section Header */}
        <div>
          <h2 className="section-title">Get in touch</h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base">
            Open to software engineering internships, systems projects, and technical discussions.
          </p>
        </div>

        {/* Contact Card */}
        <div className="glass-panel p-5 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-4">
            <h3 className="text-xl sm:text-2xl font-semibold text-text-main">
              Let's build reliable, performant software.
            </h3>
            <p className="text-text-muted text-sm sm:text-base leading-relaxed">
              Whether you are looking for an intern passionate about backend scalability, distributed systems, and modern full-stack development, or would like to talk about algorithmic problem-solving—my inbox is always open.
            </p>
          </div>

          {/* Email Box & Copy */}
          <div className="flex flex-wrap items-center gap-3 py-3">
            <div className="basis-full flex items-center gap-3 text-sm text-text-main sm:basis-auto">
              <Mail className="w-4 h-4 text-accent-gold shrink-0" />
              <span className="min-w-0 break-all">{personalData.email}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="glass-button"
                aria-label="Copy email address to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-accent-gold" />
                    <span className="text-accent-gold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-text-muted" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <a
                href={`mailto:${personalData.email}`}
                className="glass-button glass-button-primary"
              >
                <span>Send Mail</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Resume and social profiles */}
          <div className="pt-4 border-t border-border flex flex-wrap items-center gap-4">
            {/* Resume Button */}
            <a
              href={personalData.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-button"
              aria-label="Open Sarthak Surale's Resume in a new tab"
            >
              <FileText className="w-4 h-4" />
              <span>Resume</span>
            </a>

            {/* GitHub */}
            <a
              href={personalData.socialLinks.github}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-button"
              aria-label="Visit Sarthak Surale's GitHub Profile"
            >
              <Github className="w-4 h-4" />
              <span>GitHub</span>
            </a>

            {/* LinkedIn */}
            <a
              href={personalData.socialLinks.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-button"
              aria-label="Visit Sarthak Surale's LinkedIn Profile"
            >
              <Linkedin className="w-4 h-4" />
              <span>LinkedIn</span>
            </a>

            {/* LeetCode */}
            <a
              href={personalData.socialLinks.leetcode}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-button"
              aria-label="Visit Sarthak Surale's LeetCode Profile"
            >
              <Code className="w-4 h-4" />
              <span>LeetCode</span>
            </a>
            <a
              href={personalData.socialLinks.codechef}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-button"
              aria-label="Visit Sarthak Surale's CodeChef Profile"
            >
              <ChefHat size={16} aria-hidden="true" />
              CodeChef
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
