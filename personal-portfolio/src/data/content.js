/**
 * PERSONAL PORTFOLIO CONTENT DATA
 * =================================
 * All bio, projects, links, skills, experience, and education are maintained
 * in this single file for easy updates and maintenance.
 */

export const personalData = {
  name: "Sarthak Surale",
  handle: "sarthak.dev",
  tagline: "// CSE @ IIIT Vadodara",
  headline: "Hi, I'm Sarthak Surale.",
  shortBio:
    "B.Tech Computer Science student at IIIT Vadodara building scalable distributed systems, real-time web applications, and interactive simulations. Passionate about software engineering, system design, and AI/ML.",
  location: "Gandhinagar, Gujarat, India",
  email: "sarthaksurale23@gmail.com",
  phone: "+91-9960257177",
  resumeUrl: "/resume.pdf", // Place your resume PDF in public/resume.pdf

  socialLinks: {
    github: "https://github.com/Sarthak-2329",
    linkedin: "https://www.linkedin.com/in/sarthak-surale-b1a739358/",
    leetcode: "https://leetcode.com/u/Sarthak_Surale",
  },

  // Terminal card interactive command outputs
  terminal: {
    whoami: "sarthak_surale // B.Tech CSE @ IIIT Vadodara (2023 - 2027)",
    stack: [
      "Languages: C++, C, Python, JavaScript, C#, SQL",
      "Backend: Node.js, Express, Socket.io, Redis, BullMQ",
      "Frontend: React.js, Tailwind CSS, HTML5, CSS3",
      "Database & Infra: MongoDB, MySQL, Docker Compose, Git",
    ],
    status: "Exploring distributed systems & looking for SWE / Full-Stack opportunities",
  },

  // Academic Information
  education: [
    {
      institution: "Indian Institute of Information Technology Vadodara",
      degree: "B.Tech in Computer Science and Engineering",
      period: "Aug 2023 – May 2027",
      score: "CPI: 9.06 / 10.0",
      location: "Gandhinagar, Gujarat, India",
      highlight: true,
      coursework: [
        "Data Structures & Algorithms",
        "Operating Systems",
        "Computer Networks",
        "DBMS",
        "Machine Learning",
        "Artificial Intelligence",
        "Computer Vision",
        "VR/Game Development",
      ],
    },
    {
      institution: "Lord Buddha Public School",
      degree: "Class XII (CBSE)",
      period: "June 2022 – May 2023",
      score: "91.6%",
      location: "Kota, Rajasthan",
      highlight: false,
    },
    {
      institution: "Sanjivani Academy",
      degree: "Class X (CBSE)",
      period: "June 2020 – Aug 2021",
      score: "96.0%",
      location: "Kopargaon, Maharashtra",
      highlight: false,
    },
  ],

  // Competitive Programming & Badges
  achievements: [
    {
      metric: "750+ Problems Solved",
      context: "Solved 750+ LeetCode problems (689 in C++), including 110+ Dynamic Programming and 50+ SQL problems.",
      badge: "LeetCode Rating 1685",
      link: "https://leetcode.com/u/Sarthak_Surale",
    },
    {
      metric: "Consistency Badges",
      context: "Earned LeetCode 50, 100, and 200 Days badges (2026) for sustained daily algorithmic problem-solving.",
      badge: "200 Days Streak",
      link: "https://leetcode.com/u/Sarthak_Surale",
    },
  ],

  // Professional Experience
  experience: [
    {
      company: "Grow With Adency",
      role: "Web Development Intern",
      period: "May 2026 – July 2026",
      type: "Remote",
      bullets: [
        "Engineered responsive frontend UI components and dynamic web applications using React.js, JavaScript (ES6+), and CSS3 across diverse mobile and desktop viewports.",
        "Optimized web page performance and Core Web Vitals by implementing WebP asset compression, lazy-loading, script deferral, and minification techniques.",
        "Developed custom frontend features and integrated dynamic content blocks within CMS platforms to support high-converting Meta Ads acquisition funnels.",
      ],
      technologies: ["React.js", "JavaScript (ES6+)", "CSS3", "Web Performance", "CMS"],
    },
  ],

  // Featured Projects (strictly the 2 active projects from resume)
  projects: [
    {
      id: "scalable-chat",
      title: "Scalable Real-Time Chat Application",
      category: "Full-Stack & Distributed Systems",
      tag: "// FULL-STACK & SYSTEMS",
      oneLiner:
        "End-to-end encrypted real-time messaging platform scaled across multiple Node.js instances with Redis Pub/Sub, BullMQ job queues, and Docker containerization.",
      bullets: [
        "Architected full-stack real-time messaging platform supporting DMs and group conversations with typing indicators, read receipts, and live presence tracking.",
        "Implemented end-to-end encryption for direct messages via X25519 key exchange and AES-256-GCM, ensuring the server persists only ciphertext and never plaintext or keys.",
        "Scaled Socket.io horizontally across Node.js instances using Redis Pub/Sub adapter, implementing compound MongoDB indexing for O(log N) cursor pagination.",
        "Designed asynchronous job pipeline with BullMQ & Redis for transactional emails with exponential backoff retries, and set up CI/CD with Vitest and Docker Compose.",
        "Validated system reliability with k6 load testing, achieving 58+ req/sec at 0% error rate under concurrent load with live WebSocket sessions.",
      ],
      techStack: [
        "React",
        "Node.js",
        "Express",
        "Socket.io",
        "MongoDB",
        "Redis",
        "BullMQ",
        "Docker",
        "Vitest",
        "k6",
      ],
      links: {
        github: "https://github.com/Sarthak-2329/Projects/tree/main/chat-application",
        demo: null, // Add live demo URL if deployed
      },
    },
    {
      id: "vr-physics-lab",
      title: "VR Physics Lab",
      category: "Virtual Reality & Simulation",
      tag: "// VR & SIMULATION",
      oneLiner:
        "Interactive virtual reality physics lab simulating mechanical systems with real-time parameter controls, UI sliders, and modular experiment prefabs.",
      bullets: [
        "Developed an interactive virtual reality-based physics laboratory to simulate experiments including pendulum motion, inclined plane mechanics, and spring-mass systems.",
        "Implemented real-time physics simulations with dynamic adjustable parameters using integrated UI controls such as sliders and buttons.",
        "Designed modular experiment prefabs to enable scalable, decoupled addition of new scientific simulation modules.",
      ],
      techStack: ["Unity", "C#", "VR Interaction", "Physics Simulation"],
      links: {
        github: "https://github.com/Sarthak-2329/UnityProject",
        demo: null, // Add demo video or WebGL build link if available
      },
    },
  ],

  // Skills categorized exactly as on resume
  skillCategories: [
    {
      category: "Languages",
      skills: ["C", "C++", "Python", "JavaScript", "C#", "SQL"],
    },
    {
      category: "Web & Backend",
      skills: ["React", "Node.js", "Express", "Socket.io", "BullMQ", "HTML5", "CSS3"],
    },
    {
      category: "Databases",
      skills: ["SQL (MySQL)", "MongoDB", "Redis"],
    },
    {
      category: "Developer Tools",
      skills: ["Git", "GitHub Actions", "Docker", "Docker Compose", "VS Code", "Unity"],
    },
    {
      category: "Testing & Monitoring",
      skills: ["Vitest", "Supertest", "k6", "Prometheus"],
    },
    {
      category: "Core Computer Science",
      skills: [
        "Data Structures & Algorithms",
        "OOP",
        "Computer Networks",
        "Operating Systems",
        "DBMS",
        "Concurrency & Multithreading",
      ],
    },
  ],

  navLinks: [
    { label: "About", href: "#about" },
    { label: "Projects", href: "#projects" },
    { label: "Skills", href: "#skills" },
    { label: "Experience", href: "#experience" },
    { label: "Contact", href: "#contact" },
  ],
};
