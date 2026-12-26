import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { personalData } from '../data/content';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState('');
  const menuButton = useRef(null);
  const desktopLinks = useRef(null);

  useLayoutEffect(() => {
    const sections = personalData.navLinks.map(({ href }) => document.querySelector(href));
    const supportsScrollEnd = 'onscrollend' in document;
    let frame = 0;
    let scrollTimer;

    function currentSection() {
      const nearEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      return nearEnd ? sections.at(-1) : sections.findLast(
        (item) => item.getBoundingClientRect().top <= Math.max(110, Math.min(210, window.innerHeight * .3)),
      );
    }

    function update() {
      const section = currentSection();
      setActive(section ? '#' + section.id : '');
    }

    // Native anchors own history entries. Only replace the current URL once
    // scrolling settles, so intermediate sections never hijack a smooth jump.
    function syncHash() {
      const section = currentSection();
      const target = document.getElementById(location.hash.slice(1));
      if (target?.matches('[data-project]') && section?.contains(target)) {
        const rect = target.getBoundingClientRect();
        if (rect.top < innerHeight && rect.bottom > 96) return;
      }
      if (!section && ['', '#hero', '#main-content'].includes(location.hash)) return;
      const hash = section ? '#' + section.id : '#hero';
      if (location.hash !== hash) history.replaceState(history.state, '', hash);
    }

    function scheduleUpdate(event) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
      clearTimeout(scrollTimer);
      // A slow frame during a macropad jump can outlast a debounce timer.
      // A pending resize must not overwrite a newer project destination either.
      if (!supportsScrollEnd || event.type === 'resize') {
        const hash = location.hash;
        scrollTimer = setTimeout(() => {
          if (location.hash === hash) syncHash();
        }, 250);
      }
    }

    // The browser can attempt fragment navigation before React mounts.
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    document.addEventListener('scrollend', syncHash);
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(scrollTimer);
      window.removeEventListener('scroll', scheduleUpdate);
      document.removeEventListener('scrollend', syncHash);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  useLayoutEffect(() => {
    const group = desktopLinks.current;
    const link = group.querySelector('[aria-current]');
    if (!link) return;
    function placePill() {
      group.style.setProperty('--pill-left', link.offsetLeft + 'px');
      group.style.setProperty('--pill-width', link.offsetWidth + 'px');
    }
    placePill();
    const observer = new ResizeObserver(placePill);
    observer.observe(group);
    return () => observer.disconnect();
  }, [active]);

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
    <header className="site-header fixed inset-x-0 top-4 z-50 sm:top-6" data-scrolled={active ? '' : undefined}>
      <nav className="content-width relative grid grid-cols-[1fr_auto] items-center lg:grid-cols-[1fr_auto_1fr]" aria-label="Main navigation">
        <a href="#hero" className="glass-icon-button justify-self-start" aria-label="Sarthak Surale, home" onClick={() => setIsOpen(false)}>
          <img src="/monogram.svg" width="29" height="29" alt="" />
        </a>
        <div ref={desktopLinks} className="glass-navbar hidden items-center gap-0.5 p-1.5 lg:flex">
          <span aria-hidden="true" className={`nav-pill ${active ? 'opacity-100' : 'opacity-0'}`} />
          {links}
        </div>
        <div className="flex items-center gap-2 justify-self-end">
          <a className="glass-button" href={personalData.resumeUrl} target="_blank" rel="noopener noreferrer">
            Resume <ArrowUpRight aria-hidden="true" size={16} />
          </a>
          <button ref={menuButton} type="button" className="glass-icon-button lg:hidden"
            aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isOpen} aria-controls="mobile-nav" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X aria-hidden="true" size={19} /> : <Menu aria-hidden="true" size={19} />}
          </button>
        </div>
        <div id="mobile-nav" hidden={!isOpen} className="glass-navbar mobile-menu inset-x-0 top-full mt-3 space-y-1 p-2 lg:hidden">
          {links}
        </div>
      </nav>
    </header>
  );
}
