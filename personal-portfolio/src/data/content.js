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
    "Computer Science student at IIIT Vadodara building distributed systems, AI-powered applications and real-time experiences.",
  location: "Gandhinagar, Gujarat, India",
  email: "sarthaksurale23@gmail.com",
  phone: "+91-9960257177",
  resumeUrl: "https://drive.google.com/file/d/1jc3LE8Xt25o1yUYA-LWFFLAqCVcczdOR/view?usp=drive_link",

  socialLinks: {
    github: "https://github.com/Sarthak-2329",
    linkedin: "https://www.linkedin.com/in/sarthak-surale-b1a739358/",
    leetcode: "https://leetcode.com/u/Sarthak_Surale",
    codechef: "https://www.codechef.com/users/sarthaksurale",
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
      profile: "leetcode",
    },
    {
      metric: "3-Star on CodeChef",
      context: "Reached a peak rating of 1615 across 10 contests.",
      badge: "CodeChef Peak Rating 1615",
      profile: "codechef",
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
      title: "RAG Document Q&A",
      category: "Applied AI & Search",
      tag: "// APPLIED AI & SEARCH",
      oneLiner: "Ask questions across documents and trace each answer back to the passages that support it.",
      problem: "Readers need to verify an answer without searching every uploaded file for the original passage.",
      overview:
        "Upload PDF, DOCX, TXT, or Markdown files and ask questions that return answers with citations to the source material.",
      bullets: [
        "FastAPI streams answers and page-level citations to a Next.js workspace over server-sent events.",
        "Reciprocal rank fusion combines Chroma vector matches with BM25 keyword results. An optional MiniLM reranker selects the most relevant passages.",
        "Background jobs report ingestion progress and use SHA-256 to detect duplicate uploads. Replacing or deleting a file updates both indexes.",
        "The service rewrites follow-up questions and handles retries, provider fallback and caching. Retrieval tests run with pytest in GitHub Actions.",
      ],
      evidence: "In synthetic retrieval tests, hybrid search raised complete evidence in the top five passages from 35/40 to 40/40 on the tuning set. MiniLM reranking improved the held-out result from 12/16 to 15/16.",
      techStack: ["Python", "FastAPI", "Next.js", "ChromaDB", "BM25", "MiniLM", "Docker Compose", "pytest", "GitHub Actions"],
      links: {
        github: "https://github.com/Sarthak-2329/Projects/tree/main/RAG_Document_parser",
        demo: null,
      },
    },
    {
      id: "hierarchical-tenant-configuration",
      title: "ConfigHub",
      category: "Multi-Tenant Systems",
      tag: "// MULTI-TENANT SYSTEMS",
      oneLiner: "Manage settings across tenant hierarchies with local overrides, inheritance and live updates.",
      overview: "ConfigHub lets teams trace where a setting comes from, preview who a change affects and publish a reviewed revision.",
      problem: "Changing a shared booking cutoff should update every inheriting environment while preserving local exceptions.",
      bullets: [
        "A typed resolver applies the closest override in the tenant hierarchy and falls back to the catalog default.",
        "The React console previews changes and flags competing edits. The Express API checks access before publishing a revision and its audit record together.",
        "PostgreSQL stores live values in normalized tables and history as JSONB snapshots. A restore creates a new revision.",
        "Scoped server-sent events notify the console and Node.js SDK of changes. The SDK uses conditional requests to refresh its view.",
      ],
      evidence: "In 12 local synthetic runs, 144 pairs of competing publishes each produced one commit and one expected conflict. A workspace lock serializes writes.",
      techStack: ["TypeScript", "React", "Node.js", "PostgreSQL", "Express", "SSE", "Docker Compose", "Caddy"],
      links: {
        github: "https://github.com/Sarthak-2329/ConfigHub",
        demo: null,
      },
    },
    {
      id: "scalable-chat",
      title: "Real-Time Chat",
      category: "Full-Stack & Distributed Systems",
      tag: "// FULL-STACK & SYSTEMS",
      oneLiner: "Send encrypted direct messages and track delivery and read receipts across multiple servers.",
      problem: "People connected to different servers need consistent message delivery, presence and read status.",
      overview: "The chat app supports private and group conversations with live presence, typing indicators and read receipts.",
      bullets: [
        "Direct messages use X25519 key exchange and AES-256-GCM for end-to-end encryption. The server stores the encrypted message body.",
        "Redis Pub/Sub connects Socket.io across Node.js instances. The app tracks sent, delivered and read states, and a compound MongoDB index supports cursor pagination.",
        "BullMQ workers deliver transactional email through Redis-backed jobs with automatic retries and exponential backoff.",
        "Docker Compose packages the services. GitHub Actions runs linting and tests on every push using Vitest, Supertest and in-memory MongoDB.",
        "Structured logs and Prometheus-format metrics expose runtime behavior.",
      ],
      evidence: "A local k6 test with active WebSocket sessions reached 58.37 HTTP requests per second with 0 errors in 1,840 requests. The test used one Node.js process and in-memory MongoDB.",
      techStack: [
        "React",
        "Node.js",
        "Socket.io",
        "Redis",
        "Express",
        "MongoDB",
        "BullMQ",
        "Docker",
        "Vitest",
        "k6",
        "Supertest",
        "GitHub Actions",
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
      oneLiner: "Explore mechanics and optics in a virtual reality lab with adjustable experimental controls.",
      problem: "Students need a way to repeat experiments and vary parameters when physical equipment is unavailable.",
      overview: "Students use VR controllers to adjust a virtual apparatus and see how the measurements change across eight experiment stations.",
      bullets: [
        "Pendulums, inclined planes and spring-mass systems have their own adjustable parameters and measurement displays.",
        "Sliders and buttons in the virtual scene update the simulation in real time through the XR Interaction Toolkit.",
        "Each experiment is a modular Unity prefab, so new stations can be added independently.",
        "The lab combines Unity physics with analytical calculations for experiments such as refraction and wave interference.",
      ],
      techStack: ["Unity", "C#", "OpenXR", "XR Interaction Toolkit", "PhysX", "Blender", "VR Interaction", "Physics Simulation"],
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
    { label: "Projects", href: "#projects" },
    { label: "About", href: "#about" },
    { label: "Experience", href: "#experience" },
    { label: "Skills", href: "#skills" },
    { label: "Achievements", href: "#achievements" },
    { label: "Contact", href: "#contact" },
  ],
};
