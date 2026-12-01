export const NAV: [string, string][] = [
  ["INDEX", "r1"],
  ["IDENTITY", "r2"],
  ["STACK", "r3"],
  ["WORK", "r4"],
  ["AI", "r5"],
  ["SYSTEMS", "r6"],
  ["JOURNEY", "r7"],
  ["CONTACT", "r8"],
];

export const PROFILE_SKILLS: { category: string; skills: string }[] = [
  {
    category: "Frontend",
    skills: "HTML, CSS, JavaScript, TypeScript, React, Next.js, Tailwind CSS",
  },
  {
    category: "Backend",
    skills: "Node.js, Express.js, Python",
  },
  {
    category: "Databases",
    skills: "MongoDB, PostgreSQL",
  },
  {
    category: "Tools",
    skills: "Git, GitHub, VS Code, Vercel, Ollama",
  },
  {
    category: "Exploring",
    skills: "AI / LLM apps, automation, Linux, Kali Linux, networking, cybersecurity",
  },
];

export const LEGEND: string[] = [
  "L5 / INTERFACE",
  "L4 / INTELLIGENCE",
  "L3 / APPLICATION",
  "L2 / DATA & API",
  "L1 / SYSTEMS",
  "L0 / KERNEL",
];

export const INTERESTS: [string, string, boolean?][] = [
  ["Modern Web Architecture", "DESIGNING", true],
  ["AI & Local Models", "EXPLORING", true],
  ["Developer Tooling", "CRAFTING"],
  ["Linux & Kernel Internals", "STUDYING"],
  ["Interactive 3D WebGL", "EXPERIMENTING", true],
  ["Clean Minimal Systems", "REFINING"],
];

export interface FloorSpec {
  i: number;
  code: string;
  sub: string;
  accent: "sg" | "uv" | "neutral";
  items: string[];
}

export const FLOORS: FloorSpec[] = [
  {
    i: 5,
    code: "L5 / INTERFACE",
    sub: "SPATIAL UI & MOTION",
    accent: "neutral",
    items: [
      "React|19",
      "TypeScript|STRICT",
      "Three.js|WEBGL",
      "Tailwind|CSS",
      "Motion|60FPS",
    ],
  },
  {
    i: 4,
    code: "L4 / INTELLIGENCE",
    sub: "AI SYSTEMS & MODELS",
    accent: "uv",
    items: [
      "Local LLMs|OLLAMA",
      "RAG Pipelines|VECTOR",
      "Agents|TOOL USE",
      "Embeddings|SEMANTIC",
      "Prompt Ops|EVALS",
    ],
  },
  {
    i: 3,
    code: "L3 / APPLICATION",
    sub: "FULL STACK CORE",
    accent: "sg",
    items: [
      "Next.js|SSR",
      "Node.js|RUNTIME",
      "Python|FASTAPI",
      "REST & GraphQL|API",
      "Auth & Edge|STATE",
    ],
  },
  {
    i: 2,
    code: "L2 / DATA & API",
    sub: "STORAGE & STREAMS",
    accent: "neutral",
    items: [
      "PostgreSQL|RELATIONAL",
      "Redis|CACHE",
      "SQLite|EMBEDDED",
      "WebSockets|REALTIME",
      "Schemas|MIGRATIONS",
    ],
  },
  {
    i: 1,
    code: "L1 / SYSTEMS",
    sub: "INFRA & NETWORKING",
    accent: "neutral",
    items: [
      "Linux|DEBIAN / ARCH",
      "Docker|CONTAINERS",
      "Nginx|REVERSE PROXY",
      "Git|WORKFLOWS",
      "CI/CD|PIPELINES",
    ],
  },
  {
    i: 0,
    code: "L0 / KERNEL",
    sub: "FOUNDATIONS BELOW GRADE",
    accent: "neutral",
    items: [
      "TCP/IP|PACKETS",
      "POSIX|SYSCALLS",
      "Memory|PAGES",
      "Shell|BASH / ZSH",
      "Security|HARDENING",
    ],
  },
];

export interface SelectedWorkSpec {
  id: string;
  num: string;
  variant: "ai" | "spatial";
  eyebrow: string;
  titleLines: string[];
  description: string;
  footerLeft: string;
  footerRight: string;
  accent: "uv" | "sg";
  modes: [string, string, string];
  pipeline: string[];
  callouts: [string, string];
  telemetry: [string, string][];
  stackTags: string[];
  ctaLabel: string;
}

export const SELECTED_WORKS: SelectedWorkSpec[] = [
  {
    id: "ai-engineering",
    num: "01",
    variant: "ai",
    eyebrow: "AI ENGINEERING · 3D NEURAL RIG",
    titleLines: ["AI", "ENGINEERING"],
    description:
      "End-to-end LLM systems combining vector RAG pipelines, structured tool-calling agents, and hybrid cloud/local GGUF inference with deterministic schema guardrails.",
    footerLeft: "L4 INTELLIGENCE · RAG + AGENTS",
    footerRight: "GEMINI · OLLAMA",
    accent: "uv",
    modes: ["RAG PIPELINE", "TOOL AGENTS", "LOCAL GGUF"],
    pipeline: ["INGEST", "EMBED", "REASON", "STREAM"],
    callouts: ["VECTOR DB // 1536D", "AGENT LOOP // MCP"],
    telemetry: [
      ["42ms", "VECTOR LOOKUP"],
      ["HYBRID", "CLOUD + LOCAL"],
      ["TYPED", "TOOL SCHEMA"],
    ],
    stackTags: ["TypeScript", "Python", "Gemini API", "Ollama", "Embeddings"],
    ctaLabel: "ASK AI ARCHITECT",
  },
  {
    id: "spatial-webgl",
    num: "02",
    variant: "spatial",
    eyebrow: "3D SPATIAL WEB · SHADER ENGINE",
    titleLines: ["3D SPATIAL", "WEBGL ENGINE"],
    description:
      "Interactive 3D architectural environments built with Three.js WebGL2, procedural geometry, custom GLSL shaders, and scroll-choreographed camera rigs running at 60 FPS.",
    footerLeft: "L5 INTERFACE · WEBGL2 + GLSL",
    footerRight: "THREE.JS · 60 FPS",
    accent: "sg",
    modes: ["SOLID PBR", "WIREFRAME", "EXPLODED"],
    pipeline: ["MESH", "GLSL", "RIG", "COMPOSITE"],
    callouts: ["FRESNEL // SHADER", "SPLINE CAM // 60FPS"],
    telemetry: [
      ["60 FPS", "RENDER LOOP"],
      ["GLSL", "CUSTOM SHADER"],
      ["3D RIG", "ORBIT + TILT"],
    ],
    stackTags: ["Three.js", "WebGL2", "GLSL", "React 19", "Motion"],
    ctaLabel: "OPEN 3D FLOOR PLAN",
  },
];

export const AI_TOPICS: [string, string, boolean?][] = [
  ["Reasoning & Structured Inference", "CHAIN / VERIFICATION"],
  ["Tool-Calling Software Agents", "MCP / FUNCTION APIS", true],
  ["Vector Retrieval & Hybrid Search", "EMBEDDINGS / BM25"],
  ["Local Quantized Model Runtimes", "GGUF / LLAMA.CPP / LOCAL", true],
  ["Deterministic Evals & Guardrails", "BENCHMARKS / LATENCY"],
];

export const NODES: [string, string, string, boolean?][] = [
  ["10.0.1.01 // GATEWAY", "Edge Proxy", "nginx · tls 1.3 · rate-limit", true],
  ["10.0.1.02 // COMPUTE", "App Worker", "node · python · systemd"],
  ["10.0.1.03 // STORAGE", "Data Engine", "postgres · wal · snapshots"],
  ["10.0.1.04 // KERNEL", "Host OS", "linux 6.x · cgroups · nftables", true],
];

export const TERMINAL: [string, string][] = [
  ["$ uname -srm && uptime", "sg"],
  ["Linux 6.8.0-spatial x86_64 — up 42 days, load 0.18", "mu"],
  ["$ ss -tulpn | grep LISTEN", "sg"],
  ["tcp  LISTEN  0  511  127.0.0.1:3000  (node/vite)", ""],
  ["tcp  LISTEN  0  128  0.0.0.0:443     (nginx/tls1.3)", ""],
  ["$ systemctl status spatial-stack.service", "sg"],
  ["● active (running) — 6 floors mounted, zero packet loss", "uv"],
];

export const PILLARS: [string, string, string, boolean?][] = [
  [
    "01 / LINUX",
    "Boot to Userland",
    "Understanding init systems, process namespaces, file descriptors, and how services survive load.",
    true,
  ],
  [
    "02 / NETWORKING",
    "Packets in Motion",
    "Tracing DNS, TLS handshakes, TCP congestion windows, and reverse proxy routing end to end.",
  ],
  [
    "03 / SECURITY",
    "Least Privilege",
    "Firewall posture, encrypted secrets, input boundaries, and keeping surfaces small by design.",
    true,
  ],
];

export const MILESTONES: [string, string, string, boolean?][] = [
  [
    "01",
    "First Markup & Curiosity",
    "Started by tearing apart layouts in HTML & CSS, fascinated by how pixels respond to code.",
  ],
  [
    "02",
    "Full Stack Systems",
    "Moved into TypeScript, React, APIs, and databases — connecting interfaces to real persistence.",
    true,
  ],
  [
    "03",
    "Below the Screen",
    "Learned Linux servers, Git internals, containers, and networking to own the whole stack.",
  ],
  [
    "04",
    "AI & 3D Spatial Web",
    "Now combining intelligent local/cloud models with interactive Three.js 3D experiences.",
    true,
  ],
];

export const CONTACTS: [string, string, string, boolean?][] = [
  ["EMAIL", "almarzanffxy@gmail.com", "almarzanffxy@gmail.com", true],
  ["GITHUB", "https://github.com/mdalmarzan", "https://github.com/mdalmarzan", true],
  ["facebook", "https://www.facebook.com/almarzanffxy", "https://www.facebook.com/almarzanffxy", true],
  ["TWITTER", "https://x.com/md_al_marzan", "https://x.com/md_al_marzan", true],
  ["LINKEDIN", "https://linkedin.com/in/almarzan", "https://linkedin.com/in/almarzan", true],
  ["WEBSITE", "Al Marzan", "https://almarzan.onrender.com/", true],
];

export type IntegrationCategory = "ALL" | "AI & MODELS" | "APIS & DATA" | "INFRA & WEBGL";

export interface IntegrationSpec {
  id: number;
  name: string;
  category: Exclude<IntegrationCategory, "ALL">;
  protocol: string;
  summary: string;
  accent: "sg" | "uv";
}

export const INTEGRATION_CATEGORIES: IntegrationCategory[] = [
  "ALL",
  "AI & MODELS",
  "APIS & DATA",
  "INFRA & WEBGL",
];

export const INTEGRATIONS: IntegrationSpec[] = [
  {
    id: 0,
    name: "Gemini & Ollama",
    category: "AI & MODELS",
    protocol: "JSON SCHEMA · STREAMING",
    summary: "Routing structured prompts and tool calls across cloud frontier models and local GGUF runtimes.",
    accent: "uv",
  },
  {
    id: 1,
    name: "Three.js & WebGL2",
    category: "INFRA & WEBGL",
    protocol: "PBR · INSTANCING · SHADERS",
    summary: "Procedural 3D geometry, studio environment lighting, and scroll-choreographed camera splines.",
    accent: "sg",
  },
  {
    id: 2,
    name: "PostgreSQL & Redis",
    category: "APIS & DATA",
    protocol: "RELATIONAL · SUB-MS CACHE",
    summary: "Transactional persistence paired with low-latency pub/sub streams and snapshot backups.",
    accent: "sg",
  },
  {
    id: 3,
    name: "REST, GraphQL & WS",
    category: "APIS & DATA",
    protocol: "TYPED CONTRACTS · REALTIME",
    summary: "End-to-end typed transport layers connecting interactive frontends to deterministic backends.",
    accent: "uv",
  },
  {
    id: 4,
    name: "GitHub Actions & Git",
    category: "INFRA & WEBGL",
    protocol: "CI/CD · RELEASE HOOKS",
    summary: "Automated build verification, lint gates, and clean branching workflows across environments.",
    accent: "sg",
  },
  {
    id: 5,
    name: "Docker & Nginx",
    category: "INFRA & WEBGL",
    protocol: "CONTAINERS · TLS 1.3",
    summary: "Reproducible container builds behind hardened reverse proxies and automated edge routing.",
    accent: "uv",
  },
];

export const AI_QUICK_PROMPTS: string[] = [
  "How does Al Marzan wire AI models into the 6-layer stack?",
  "Explain how Gemini & Ollama hybrid routing works here.",
  "How are the 3D WebGL stack and scroll particles engineered?",
];


