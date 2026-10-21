import React, { useState } from 'react';
import { Mail, Github, Linkedin, FileText, Copy, Check, ExternalLink, Code } from 'lucide-react';
import { personalData } from '../data/content';

export default function Contact() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(personalData.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section id="contact" className="py-20 border-b border-border/60" aria-label="Contact Information">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div>
          <div className="flex items-center gap-2 font-mono text-accent-mint text-sm mb-2">
            <span>## 05.</span>
            <span>initiate handshake</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-main flex items-center gap-3">
            <span>Get In Touch</span>
            <Mail className="w-6 h-6 text-accent-mint" />
          </h2>
          <p className="mt-2 text-text-muted text-sm sm:text-base font-mono">
            // open for software engineering internships, collaborative systems projects, and technical discussions
          </p>
        </div>

        {/* Contact Card */}
        <div className="rounded-xl bg-surface border border-border p-6 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-4">
            <h3 className="text-xl sm:text-2xl font-semibold text-text-main">
              Let's build reliable, performant software.
            </h3>
            <p className="text-text-muted text-sm sm:text-base leading-relaxed">
              Whether you are looking for an intern passionate about backend scalability, distributed systems, and modern full-stack development, or would like to talk about algorithmic problem-solving—my inbox is always open.
            </p>
          </div>

          {/* Email Box & Copy */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-4 rounded-lg bg-background border border-border max-w-xl">
            <div className="flex-1 flex items-center gap-3 font-mono text-sm text-text-main truncate">
              <Mail className="w-4 h-4 text-accent-mint shrink-0" />
              <span className="truncate">{personalData.email}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono bg-surface hover:bg-border text-text-main border border-border transition-colors"
                aria-label="Copy email address to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-accent-mint" />
                    <span className="text-accent-mint">Copied!</span>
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
                className="flex items-center gap-1.5 px-4 py-1.5 rounded text-xs font-mono font-semibold bg-accent-mint text-accent-mint-dark hover:bg-[#32c585] transition-colors"
              >
                <span>Send Mail</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Direct Links: GitHub, LinkedIn, LeetCode, Resume */}
          <div className="pt-4 border-t border-border/80 flex flex-wrap items-center gap-4">
            {/* Resume Button */}
            <a
              href={personalData.resumeUrl}
              download="Sarthak_Surale_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-transparent border border-accent-mint text-accent-mint hover:bg-accent-mint/10 font-mono text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent-mint"
              aria-label="Download Sarthak Surale's Resume PDF"
            >
              <FileText className="w-4 h-4" />
              <span>Download Resume</span>
            </a>

            {/* GitHub */}
            <a
              href={personalData.socialLinks.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-background border border-border hover:border-accent-mint hover:text-accent-mint text-text-main font-mono text-sm transition-colors"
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-background border border-border hover:border-accent-blue hover:text-accent-blue text-text-main font-mono text-sm transition-colors"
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-background border border-border hover:border-[#FFA116] hover:text-[#FFA116] text-text-main font-mono text-sm transition-colors"
              aria-label="Visit Sarthak Surale's LeetCode Profile"
            >
              <Code className="w-4 h-4" />
              <span>LeetCode (750+)</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
