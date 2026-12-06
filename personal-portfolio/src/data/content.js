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
    "B.Tech Computer Science and Engineering student at IIIT Vadodara building real-time web applications, document question-answering tools, and interactive simulations.",
  location: "Gandhinagar, Gujarat, India",
  email: "sarthaksurale23@gmail.com",
  phone: "+91-9960257177",
  resumeUrl: "https://drive.google.com/file/d/1jc3LE8Xt25o1yUYA-LWFFLAqCVcczdOR/view?usp=drive_link",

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
      "Backend: Node.js, Express, FastAPI, Socket.io, BullMQ",
      "Frontend: React, Next.js, HTML, CSS",
      "Data & Retrieval: MongoDB, MySQL, Redis, ChromaDB, BM25",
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
      metric: "800+ LeetCode Problems",
      context: "Solved 735 problems in C++. The overall total includes 110+ dynamic programming and 50+ SQL problems. Earned the 356 Days badge.",
      badge: "LeetCode Rating 1768",
      link: "https://leetcode.com/u/Sarthak_Surale",
    },
    {
      metric: "3-Star on CodeChef",
      context: "Reached a peak rating of 1615 across 10 contests.",
      badge: "CodeChef Peak Rating 1615",
      link: "https://www.codechef.com/users/sarthaksurale",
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

  // Featured Projects
  projects: [
    {
      id: "rag-document-parser",
      title: "RAG Document Q&A with Citations",
      category: "Applied AI & Search",
      tag: "// APPLIED AI & SEARCH",
      oneLiner:
        "Upload PDF, DOCX, TXT, or Markdown files and ask questions that return answers with citations to the source material.",
      bullets: [
        "Built a Next.js workspace and FastAPI backend that streams answers with page-level citations over server-sent events.",
        "Combined Chroma vector search and BM25 using reciprocal rank fusion, with optional MiniLM reranking.",
        "In synthetic benchmarks, hybrid search improved complete evidence in the top five from 35/40 to 40/40. Reranking improved the held-out result from 12/16 to 15/16.",
        "Added SHA-256 deduplication, background ingestion with progress tracking, and document replacement and deletion across both search indexes.",
        "Implemented follow-up query rewriting and an LLM provider layer with retries, fallback, and caching. Used pytest and GitHub Actions to catch retrieval regressions.",
      ],
      techStack: ["Python", "FastAPI", "Next.js", "ChromaDB", "BM25", "MiniLM", "Docker Compose"],
      links: {
        github: "https://github.com/Sarthak-2329/Projects/tree/main/RAG_Document_parser",
        demo: null,
      },
    },
    {
      id: "hierarchical-tenant-configuration",
      title: "Hierarchical Tenant Configuration with Live Propagation",
      category: "Multi-Tenant Systems",
      tag: "// MULTI-TENANT SYSTEMS",
      oneLiner:
        "A configuration system for tenant hierarchies that propagates settings changes live.",
      techStack: [],
      links: {
        github: "https://github.com/Sarthak-2329/Hierarchical_Tenant_Configuration_with_Live_Propagation",
        demo: null,
      },
    },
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
        "Scaled Socket.io across Node.js instances using Redis Pub/Sub, tracked sent, delivered, and read states, and used a compound MongoDB index for cursor pagination.",
        "Moved transactional email delivery into BullMQ and Redis background jobs with automatic retries and exponential backoff.",
        "Automated linting and tests on every push with GitHub Actions, Vitest, Supertest, and in-memory MongoDB, and packaged the stack with Docker Compose.",
        "Added structured logging and Prometheus-format metrics. Measured 58+ requests per second with a 0% error rate in k6 tests under concurrent load with active WebSocket sessions.",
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

  // Technical Skills
  skillCategories: [
    {
      category: "Languages",
      skills: ["C", "C++", "Python", "JavaScript", "C#", "SQL"],
    },
    {
      category: "Web & Backend",
      skills: ["HTML", "CSS", "React", "Next.js", "Node.js", "Express", "FastAPI", "Socket.io", "BullMQ"],
    },
    {
      category: "AI & Retrieval",
      skills: ["RAG", "Hybrid Search (BM25)", "Embeddings", "Vector Databases", "Reranking", "LLM APIs"],
    },
    {
      category: "Databases",
      skills: ["SQL (MySQL)", "MongoDB", "Redis", "ChromaDB"],
    },
    {
      category: "Developer Tools",
      skills: ["Git", "GitHub Actions", "Docker", "Docker Compose", "VS Code", "Unity"],
    },
    {
      category: "Testing & Monitoring",
      skills: ["Vitest", "Supertest", "pytest", "k6", "Prometheus"],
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
