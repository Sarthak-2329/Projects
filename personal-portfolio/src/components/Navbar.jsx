import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { personalData } from '../data/content';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState('');
  const menuButton = useRef(null);

  useEffect(() => {
    const sections = personalData.navLinks.map(({ href }) => document.querySelector(href));
    let frame = 0;

    function update() {
      const nearEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const section = nearEnd ? sections.at(-1) : sections.findLast(
        (item) => item.getBoundingClientRect().top <= Math.min(180, window.innerHeight * .25),
      );
      setActive(section ? '#' + section.id : '');
    }

    function scheduleUpdate() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        menuButton.current.focus();
      }
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  const links = personalData.navLinks.map(({ label, href }) => (
    <a key={href} href={href} className="nav-link"
      aria-current={active === href ? 'location' : undefined}
      onClick={() => {
        if (isOpen) document.querySelector(href).focus({ preventScroll: true });
        setIsOpen(false);
      }}>
      {label}
    </a>
  ));

  return (
    <header className="fixed inset-x-0 top-4 z-50 sm:top-6">
      <nav className="content-width relative grid grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr]" aria-label="Main navigation">
        <a href="#hero" className="glass-icon-button justify-self-start" aria-label="Sarthak Surale, home" onClick={() => setIsOpen(false)}>
          <svg aria-hidden="true" width="27" height="27" viewBox="0 0 32 32" fill="none">
            <path d="M18 6H9l-4 4 4 5h6l4 4-4 5H5" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round"/>
            <path d="M27 8h-8l-4 4 4 5h4l4 4-4 5h-8" className="text-accent-gold" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round"/>
          </svg>
        </a>
        <div className="glass-navbar hidden items-center gap-0.5 p-1.5 md:flex">{links}</div>
        <div className="flex items-center gap-2 justify-self-end">
          <a className="glass-button" href={personalData.resumeUrl} target="_blank" rel="noopener noreferrer">
            Resume <ArrowUpRight aria-hidden="true" size={16} />
          </a>
          <button ref={menuButton} type="button" className="glass-icon-button md:hidden"
            aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isOpen} aria-controls="mobile-nav" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X aria-hidden="true" size={19} /> : <Menu aria-hidden="true" size={19} />}
          </button>
        </div>
        <div id="mobile-nav" hidden={!isOpen} className="glass-navbar mobile-menu inset-x-0 top-full mt-3 space-y-1 p-2 md:hidden">
          {links}
        </div>
      </nav>
    </header>
  );
}
