import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import AboutEducation from './components/AboutEducation';
import ProjectShowcase from './components/projects/ProjectShowcase';
import Skills from './components/Skills';
import Experience from './components/Experience';
import CompetitiveProgramming from './components/CompetitiveProgramming';
import Contact from './components/Contact';
import Footer from './components/Footer';

export default function App() {
  return (
    <div className="site-shell min-h-screen text-text-main flex flex-col">
      {/* Accessibility: Skip to Main Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 z-[100] px-4 py-2 bg-accent-gold text-background font-bold rounded shadow-lg"
      >
        Skip to main content
      </a>

      {/* Navigation */}
      <Navbar />

      {/* Main Content Sections */}
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Hero />
        <ProjectShowcase />
        <AboutEducation />
        <Experience />
        <Skills />
        <CompetitiveProgramming />
        <Contact />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
