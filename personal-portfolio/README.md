# Sarthak Surale — Personal Portfolio

> High-performance, accessible, and responsive personal portfolio built with **React**, **Vite**, and **Tailwind CSS**, featuring a clean **"Terminal Dark"** aesthetic.

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (v9 or higher)

### Run locally
```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Build for production
npm run build

# 4. Preview production build locally
npm run preview
```

---

## 🎨 Theme & Design System: "Terminal Dark"

| Token | Color Code | Purpose |
|---|---|---|
| Background | `#0B0F14` | Page background |
| Surface / Cards | `#121923` | Terminal card, project cards, experience blocks |
| Border | `#1F2A37` | Component outlines and dividers |
| Border Focus / Outline | `#2B3848` | Interactive button borders and hover states |
| Text Main | `#E6EDF3` | Headings, primary body text (15.6:1 contrast) |
| Text Muted | `#9AA7B4` | Subtitles, labels, and secondary details |
| Primary Accent (Mint) | `#3DDC97` | Terminal prompt, highlights, active buttons |
| Mint Text Color | `#0B0F14` | High-contrast dark text on mint backgrounds |
| Secondary Accent (Blue) | `#7AA2F7` | Tech stack tags, links, and highlights |

- **Typography**:
  - Headings & Body: [Inter](https://fonts.google.com/specimen/Inter)
  - Terminal, Tags, & Code: [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono)

---

## 📝 How to Edit Content

All personal content, project details, skills, experiences, and social links are kept in a single file for effortless customization:

📁 **`src/data/content.js`**

### 1. Updating Projects
In `src/data/content.js`, locate the `projects` array:
```javascript
{
  id: "scalable-chat",
  title: "Scalable Real-Time Chat Application",
  category: "Full-Stack & Distributed Systems",
  tag: "// FULL-STACK & SYSTEMS",
  oneLiner: "End-to-end encrypted real-time messaging platform...",
  bullets: [
    "Architected full-stack real-time messaging platform...",
    "Implemented end-to-end encryption for direct messages..."
  ],
  techStack: ["React", "Node.js", "Express", "Socket.io", "MongoDB", "Redis"],
  links: {
    github: "https://github.com/Sarthak-2329/your-repo",
    demo: "https://your-demo-url.com" // or null if not deployed
  }
}
```

### 2. Updating Resume PDF
1. Place your latest resume PDF in the `public/` directory named `resume.pdf` (`public/resume.pdf`).
2. The portfolio will automatically serve and download this file via the navigation and contact buttons.

### 3. Updating Skills
Add, remove, or modify items in `skillCategories` inside `src/data/content.js`. The grid automatically adapts to the number of skills and categories.

### 4. Updating Experience & Academic Records
Modify the `experience` and `education` arrays in `src/data/content.js`.

---

## 🚢 Deployment

### Option A: Vercel (Recommended)
1. Push your repository to GitHub.
2. Sign in to [Vercel](https://vercel.com/) and click **"Add New Project"**.
3. Import your `personal-portfolio` repository.
4. Framework preset will automatically detect **Vite**.
5. Click **Deploy**.

> Note: The included [`vercel.json`](file:///home/sarthak-surale/Documents/Programming/Projects/personal-portfolio/vercel.json) preconfigures clean URLs, asset caching headers, and security headers.

### Option B: GitHub Pages
An automated GitHub Actions workflow is preconfigured at [`.github/workflows/deploy.yml`](file:///home/sarthak-surale/Documents/Programming/Projects/personal-portfolio/.github/workflows/deploy.yml).
1. Go to your repository on GitHub.
2. Navigate to **Settings** > **Pages**.
3. Under **Build and deployment** > **Source**, select **GitHub Actions**.
4. Every push to the `main` branch will automatically build and deploy your site.

---

## ♿ Accessibility & Performance

- **WCAG AA Compliance**: High-contrast ratios across all text and accents (Mint on Dark background: 11.8:1; Main text on Dark: 15.6:1).
- **Reduced Motion**: Respects `prefers-reduced-motion` to disable animations for users who prefer reduced motion.
- **Accessible Navigation**: Fully keyboard navigable with clear focus states (`focus-visible`) and semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`).
- **SEO & Social Sharing**: Complete Open Graph, Twitter Cards, meta descriptions, and robots.txt.

---

## 📄 License
MIT License. Feel free to use and adapt this portfolio template!
