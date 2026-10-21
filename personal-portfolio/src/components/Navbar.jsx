import React, { useState, useEffect } from 'react';
import { Menu, X, Terminal, Github, FileText } from 'lucide-react';
import { personalData } from '../data/content';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeMenu = () => setIsOpen(false);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'bg-background/90 backdrop-blur-md border-b border-border shadow-md'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between"
        aria-label="Main Navigation"
      >
        {/* Logo */}
        <a
          href="#"
          className="font-mono text-accent-mint font-semibold text-lg flex items-center gap-2 group transition-colors duration-150"
          aria-label="Sarthak Surale - Home"
        >
          <Terminal className="w-5 h-5 text-accent-mint transition-transform duration-150 group-hover:scale-110" />
          <span>{personalData.handle}</span>
        </a>

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-6">
          {personalData.navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-text-muted hover:text-accent-mint font-mono text-sm transition-colors duration-150"
            >
              <span className="text-accent-mint opacity-60 mr-1">//</span>
              {link.label.toLowerCase()}
            </a>
          ))}

          {/* Resume Quick Link */}
          <a
            href={personalData.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-medium text-accent-mint border border-accent-mint/30 hover:border-accent-mint hover:bg-accent-mint/10 transition-colors duration-150"
            aria-label="Open Resume PDF in a new tab"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>resume.pdf</span>
          </a>

          {/* GitHub Icon Link */}
          <a
            href={personalData.socialLinks.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-muted hover:text-accent-mint p-1.5 rounded-md hover:bg-surface border border-transparent hover:border-border transition-colors duration-150"
            aria-label="GitHub Profile (opens in new tab)"
          >
            <Github className="w-4 h-4" />
          </a>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden p-2 text-text-muted hover:text-accent-mint rounded-lg border border-border hover:border-accent-mint focus-visible:ring-2 focus-visible:ring-accent-mint transition-colors"
          aria-expanded={isOpen}
          aria-controls="mobile-nav"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile Nav Menu */}
      {isOpen && (
        <div
          id="mobile-nav"
          className="md:hidden bg-surface border-b border-border px-4 py-4 space-y-3"
        >
          {personalData.navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={closeMenu}
              className="block font-mono text-sm text-text-muted hover:text-accent-mint py-2 px-3 rounded hover:bg-background transition-colors"
            >
              <span className="text-accent-mint opacity-60 mr-2">&gt;</span>
              {link.label}
            </a>
          ))}
          <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
            <a
              href={personalData.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeMenu}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded text-xs font-mono font-medium text-accent-mint border border-accent-mint/40 hover:bg-accent-mint/10"
            >
              <FileText className="w-4 h-4" />
              <span>Resume PDF</span>
            </a>
            <a
              href={personalData.socialLinks.github}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeMenu}
              className="p-2 rounded text-text-muted hover:text-accent-mint border border-border hover:border-accent-mint"
              aria-label="GitHub Profile"
            >
              <Github className="w-5 h-5" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
