export type ThemeMode = 'dark' | 'light';
export type ViewMode = '3d' | '2d';
export type WingId = 'arrival' | 'north' | 'east' | 'south' | 'west' | 'rooftop';
export type CubeFace = 'north' | 'east' | 'south' | 'west';

export interface WingNavStop {
  id: WingId;
  label: string;
  chapter: 1 | 2 | 3;
  scrollTarget: number;
  featuredSuiteId?: string;
}

export interface ProjectScreen {
  src: string;
  label: string;
}

export interface ProjectSuite {
  id: string;
  tier: 'flagship' | 'lab';
  wing: CubeFace;
  wingLabel: string;
  /** 0..3 left-to-right column on the 4x4 cube face */
  bayCol: number;
  /** 0..3 bottom-to-top story on the 4x4 cube face */
  bayRow: number;
  title: string;
  category: string;
  problem: string;
  pipeline: string[];
  metrics: string[];
  stack: string[];
  liveUrl?: string;
  githubUrl: string;
  screens: ProjectScreen[];
}

export interface StagePhoto {
  src: string;
  title: string;
  caption: string;
  aspect: number;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  period: string;
  badge?: string;
  highlights: string[];
  certId?: string;
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  detail: string;
  image: string;
  verifyUrl?: string;
}

export interface SocialLink {
  label: string;
  handle: string;
  url: string;
}

export const PROFILE = {
  name: 'Tanmay Jain',
  role: 'Systems & AI Engineer',
  headline: 'Building deterministic, verifiable software from messy real-world inputs.',
  education: 'B.Tech CSE, MAIT (GGSIPU) · 2025–2029 · CGPA 9.16',
  internshipsSummary: '1M1B/IBM & Coding Blocks AI Intern',
  email: 'jainptanmay@gmail.com',
  canonicalUrl: 'https://tanmayjain-dev.vercel.app',
  resumePdf: '/assets/Tanmay_Jain_Resume.pdf',
  portraitStudio: '/assets/photos/portrait_studio.webp',
  flankLeft: {
    src: '/assets/photos/maitron_podium.webp',
    title: 'MAITRON 2026 Podium Pitch',
    caption: '5th Position across GGSIPU — Presenting DrainNet flood-readiness telemetry.',
    aspect: 0.75,
  } as StagePhoto,
  flankRight: {
    src: '/assets/photos/dev2hack_mic.webp',
    title: 'Dev2Hack 2026 @ Microsoft Sovereign Office',
    caption: 'Top 5 / 180+ Teams — Live systems briefing for Aegis Command.',
    aspect: 0.8,
  } as StagePhoto,
  additionalStagePhotos: [
    {
      src: '/assets/photos/maitron_team.webp',
      title: 'MAITRON 2026 — Team Proof',
      caption: '5th Position across GGSIPU colleges for DrainNet.',
      aspect: 1.33,
    },
    {
      src: '/assets/photos/dev2hack_award.webp',
      title: 'Dev2Hack 2026 — Award Ceremony',
      caption: 'Top 5 / 180+ Teams at Microsoft Sovereign Office.',
      aspect: 0.56,
    },
  ] as StagePhoto[],
};

export const WING_STOPS: WingNavStop[] = [
  { id: 'arrival', label: 'Arrival Plaza', chapter: 1, scrollTarget: 0.0 },
  {
    id: 'north',
    label: 'North Wing',
    chapter: 2,
    scrollTarget: 0.27,
    featuredSuiteId: 'aegis',
  },
  {
    id: 'east',
    label: 'East Wing',
    chapter: 2,
    scrollTarget: 0.43,
    featuredSuiteId: 'topos',
  },
  {
    id: 'south',
    label: 'South Wing',
    chapter: 2,
    scrollTarget: 0.58,
    featuredSuiteId: 'campusiq',
  },
  {
    id: 'west',
    label: 'West Wing',
    chapter: 2,
    scrollTarget: 0.72,
    featuredSuiteId: 'koshpramaan',
  },
  { id: 'rooftop', label: 'Rooftop Crown', chapter: 3, scrollTarget: 0.94 },
];

export const PROJECT_SUITES: ProjectSuite[] = [
  // ===================== 5 FLAGSHIP SUITES =====================
  {
    id: 'aegis',
    tier: 'flagship',
    wing: 'north',
    wingLabel: 'North Wing',
    bayCol: 1,
    bayRow: 2,
    title: 'Aegis Command',
    category: 'Tactical Computer Vision & SIGINT Fusion',
    problem:
      'Multi-sensor UAV/CCTV streams and unstructured SIGINT reports overwhelm operators when fused without deterministic grounding or low-latency telemetry.',
    pipeline: [
      'UAV / CCTV Ingest',
      'YOLOv8 Detection',
      'FAISS SIGINT Index',
      'Grounded LLM Brief',
      'Deterministic Fallback',
    ],
    metrics: [
      '#14 / 6,000+ Global — HackerRank Infinity Hacks 2026',
      'Top 5 / 180+ Teams — Dev2Hack 2026 @ Microsoft',
      '69/69 Vitest · <100ms WebSocket Telemetry',
    ],
    stack: ['Next.js 15', 'FastAPI', 'YOLOv8', 'FAISS', 'WebSockets', 'Llama 3.1'],
    liveUrl: 'https://aegis-command-ui.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/Aegis-Command',
    screens: [
      { src: '/assets/screens/aegis/aegis_01_dark.webp', label: 'Command Console (Dark)' },
      { src: '/assets/screens/aegis/aegis_02_light.webp', label: 'Daylight Tactical View' },
      { src: '/assets/screens/aegis/aegis_03_optics.webp', label: 'Optics & YOLOv8 Feed' },
      { src: '/assets/screens/aegis/aegis_04_drill.webp', label: 'Incident Drill Protocol' },
    ],
  },
  {
    id: 'brinelock',
    tier: 'flagship',
    wing: 'north',
    wingLabel: 'North Wing',
    bayCol: 2,
    bayRow: 2,
    title: 'BrineLock',
    category: 'Runtime Security & Rollback Gateway for AI Agents',
    problem:
      'Autonomous coding and tool-calling agents can silently leak .env secrets or corrupt local filesystems and databases without capability gates or instant rollback.',
    pipeline: [
      'Agent Tool Call',
      'Ed25519 O-Cap Gate (<0.4ms)',
      '.env Secret Isolation',
      'SQLite CoW Shadow Dry-Run',
      '1-Click Sparse Merkle Undo',
    ],
    metrics: [
      '98/98 Automated Tests Passing',
      '10/10 BrineLock-Bench Exploits Neutralized',
      '<0.4ms Policy Gate Latency',
    ],
    stack: ['Python', 'FastAPI', 'SQLite CoW', 'Ed25519 O-Caps', 'MCP', 'Three.js'],
    liveUrl: 'https://brinelock.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/BrineLock',
    screens: [
      { src: '/assets/screens/brinelock/brinelock_01.webp', label: 'Security Tunnel Overview' },
      { src: '/assets/screens/brinelock/brinelock_02.webp', label: 'Policy-Check Intercept' },
      { src: '/assets/screens/brinelock/brinelock_03.webp', label: '4-Layer Defense Stack' },
      { src: '/assets/screens/brinelock/brinelock_04.webp', label: 'Python SDK & MCP Integration' },
      { src: '/assets/screens/brinelock/brinelock_05.webp', label: 'BrineLock-Bench 10/10 Proof' },
    ],
  },
  {
    id: 'topos',
    tier: 'flagship',
    wing: 'east',
    wingLabel: 'East Wing',
    bayCol: 1,
    bayRow: 2,
    title: 'Topos AI',
    category: 'Sovereign Industrial P&ID Engineering Workbench',
    problem:
      'Brownfield Piping & Instrumentation Diagrams (P&IDs) are trapped in static CAD sheets where ungrounded vision models fabricate dangerous pipe and valve connections.',
    pipeline: [
      'Visual Evidence',
      'Geometry Extraction',
      'NetworkX Topology Graph',
      'Governed Local LLM',
      '0.90 Confidence Quarantine Gate',
    ],
    metrics: [
      'SIH 2026 Industrial Workbench',
      '17 Verification Contract Suites',
      '0.90 Confidence Quarantine Gate',
    ],
    stack: ['Next.js 16', 'React 19', 'Three.js', 'React Flow', 'FastAPI', 'NetworkX', 'Ollama'],
    liveUrl: 'https://topos-ai.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/Topos_AI',
    screens: [
      { src: '/assets/screens/topos/topos_01_vellum.webp', label: 'Vellum Engineering Landing' },
      { src: '/assets/screens/topos/topos_02_blueprint.webp', label: 'P&ID Blueprint Transformation' },
      { src: '/assets/screens/topos/topos_03_workbench.webp', label: 'Topology Workbench Cockpit' },
    ],
  },
  {
    id: 'campusiq',
    tier: 'flagship',
    wing: 'south',
    wingLabel: 'South Wing',
    bayCol: 1,
    bayRow: 2,
    title: 'CampusIQ',
    category: 'GGSIPU Student Academic OS',
    problem:
      'University circulars, past-year question papers, attendance thresholds, and ExamWeb SGPA projections are fragmented across incompatible portals for GGSIPU students.',
    pipeline: [
      'GGSIPU & MAIT Notice Ingestion',
      'PyMuPDF Study Vault Indexer',
      'Safe-Bunk Attendance Solver',
      'ExamWeb SGPA Simulator',
      'Google OAuth Desk',
    ],
    metrics: [
      '776+ Notes & PYQs · 142 Clean Papers',
      '13+ GGSIPU Colleges Supported',
      'Autonomous Multi-Source Circular Radar',
    ],
    stack: ['Python', 'REST API', 'PyMuPDF', 'Tailwind CSS', 'Google OAuth'],
    liveUrl: 'https://campusiq-ggsipu.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/CampusIQ',
    screens: [
      { src: '/assets/screens/campusiq/campusiq_live_hero.webp', label: 'Live Student Portal Hero' },
      { src: '/assets/screens/campusiq/campusiq_01.webp', label: 'Academic Workspace' },
      { src: '/assets/screens/campusiq/campusiq_02.webp', label: 'Live Bunk Calculator' },
      { src: '/assets/screens/campusiq/campusiq_03.webp', label: '776+ Study Vault' },
      { src: '/assets/screens/campusiq/campusiq_04.webp', label: 'Live Notice Radar' },
      { src: '/assets/screens/campusiq/campusiq_05.webp', label: 'Academic Command Desk' },
    ],
  },
  {
    id: 'koshpramaan',
    tier: 'flagship',
    wing: 'west',
    wingLabel: 'West Wing',
    bayCol: 1,
    bayRow: 2,
    title: 'KoshPramaan',
    category: 'AICTE Security Deposit & Living FDR Verification Portal',
    problem:
      'Static scanned Fixed Deposit Receipts (FDRs) can be forged or silently liquidated after submission; institutions need living cryptographic proof with role segregation.',
    pipeline: [
      'Maker FDR Claim',
      'HTTP 403 Segregation Gate',
      'Checker Review Desk',
      'CBS Bank Attestation',
      'SHA-256 Tamper-Evident Ledger',
    ],
    metrics: [
      'SIH 2026 College Finalist',
      '10 RBAC Scopes · 97 Pytest Suites',
      'SHA-256 Tamper-Evident Ledger & 90-Day Decay Score',
    ],
    stack: ['React 18', 'TypeScript', 'Vite', 'TanStack Query', 'FastAPI', 'SQLAlchemy'],
    liveUrl: 'https://koshpramaan.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/KoshPramaan',
    screens: [
      { src: '/assets/screens/koshpramaan/kosh_01_light.webp', label: 'Verification Portal (Light)' },
      { src: '/assets/screens/koshpramaan/kosh_02_dark.webp', label: 'Audit Ledger Console (Dark)' },
    ],
  },

  // ===================== 9 ENGINEERING LAB SYSTEMS =====================
  {
    id: 'vendorshield',
    tier: 'lab',
    wing: 'north',
    wingLabel: 'North Wing',
    bayCol: 0,
    bayRow: 1,
    title: 'VendorShield AI',
    category: 'Automated Vendor Compliance & GSTIN Verification',
    problem:
      'Procurement teams manually verify vendor GSTIN checksums and web presence across scattered registries.',
    pipeline: ['Modulo-36 GSTIN Checksum', 'TinyFish Web Agents', 'Risk Scoring', '75+ Automated Tests'],
    metrics: ['HackIIITD ESYA \'26 National Finalist', 'Modulo-36 GSTIN Checksums · 75+ Tests'],
    stack: ['TypeScript', 'Python', 'TinyFish Agents', 'FastAPI'],
    liveUrl: 'https://vendorshield-ai.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/VendorShield',
    screens: [
      { src: '/assets/screens/lab/vendorshield_light.webp', label: 'Compliance Dashboard (Light)' },
      { src: '/assets/screens/lab/vendorshield_dark.webp', label: 'Risk Audit Console (Dark)' },
    ],
  },
  {
    id: 'drainnet',
    tier: 'lab',
    wing: 'north',
    wingLabel: 'North Wing',
    bayCol: 3,
    bayRow: 1,
    title: 'DrainNet',
    category: 'Urban Flood Readiness & Ward 14 Live Drain Telemetry',
    problem:
      'Civic drainage choke points lack real-time pre-monsoon readiness scoring and geospatial triage.',
    pipeline: ['Ward 14 Sensor Mapping', 'PMRS Readiness Index', 'Live Drain Map'],
    metrics: ['MAITRON 5th Position across GGSIPU', 'Ward 14 Live Drain Map + PMRS'],
    stack: ['React', 'TypeScript', 'Leaflet', 'Tailwind CSS'],
    liveUrl: 'https://drainnet.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev',
    screens: [{ src: '/assets/screens/lab/drainnet_live.webp', label: 'Ward 14 Live Drain Map' }],
  },
  {
    id: 'satquery',
    tier: 'lab',
    wing: 'east',
    wingLabel: 'East Wing',
    bayCol: 2,
    bayRow: 1,
    title: 'SatQuery AI',
    category: 'ISRO SIH26167 SAR + Optical Remote Sensing Engine',
    problem:
      'Cross-modal SAR and optical satellite imagery queries require fast CPU inference without heavy GPU clusters.',
    pipeline: ['SAR + Optical Pairing', 'Feature Extraction', '<300ms CPU Query Engine'],
    metrics: ['ISRO SIH26167 SAR + Optical', '<300ms CPU Remote Sensing'],
    stack: ['React', 'TypeScript', 'Python', 'Remote Sensing'],
    liveUrl: 'https://satquery-engine.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev',
    screens: [
      { src: '/assets/screens/lab/satquery_dark.webp', label: 'SAR + Optical Workspace (Dark)' },
      { src: '/assets/screens/lab/satquery_light.webp', label: 'Spectral Analysis (Light)' },
    ],
  },
  {
    id: 'agora',
    tier: 'lab',
    wing: 'east',
    wingLabel: 'East Wing',
    bayCol: 0,
    bayRow: 2,
    title: 'Agora AI',
    category: 'Serverless Gemini 3.5 Dialectic & Fallacy Detection',
    problem:
      'Structured debate practice lacks real-time logical fallacy detection and dialectical scoring.',
    pipeline: ['Topic Setup', 'Serverless Gemini 3.5', 'Fallacy Telemetry', 'Live Sparring'],
    metrics: ['Serverless Gemini 3.5 Debate', 'Real-Time Fallacy Detection'],
    stack: ['Next.js', 'TypeScript', 'Gemini API', 'Tailwind CSS'],
    liveUrl: 'https://agora-dialectic.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev',
    screens: [
      { src: '/assets/screens/lab/agora_setup.webp', label: 'Debate Configuration' },
      { src: '/assets/screens/lab/agora_debate_live.webp', label: 'Live Dialectic Sparring' },
      { src: '/assets/screens/lab/agora_ink_dark.webp', label: 'Ink Dark Transcript View' },
    ],
  },
  {
    id: 'arxiv-intel',
    tier: 'lab',
    wing: 'east',
    wingLabel: 'East Wing',
    bayCol: 3,
    bayRow: 1,
    title: 'ArXiv Paper Intelligence System',
    category: '15,000-Paper FAISS Semantic Search & NLP RAG',
    problem:
      'Re-embedding large research corpora on startup causes ~30 minute cold boots during literature discovery.',
    pipeline: ['15,000 ArXiv Corpus', 'Serialized FAISS Index', 'BART + KeyBERT', '<3s Cold Boot'],
    metrics: ['15,000 Papers Indexed', 'FAISS Cold Boot Cut from ~30 min to <3s'],
    stack: ['Python', 'FAISS', 'BART', 'KeyBERT', 'Sentence-Transformers'],
    githubUrl: 'https://github.com/TanmayJain-dev/ArXiv-Paper-Intelligence-System',
    screens: [],
  },
  {
    id: 'calcmethods',
    tier: 'lab',
    wing: 'south',
    wingLabel: 'South Wing',
    bayCol: 2,
    bayRow: 1,
    title: 'CalcMethods Visual',
    category: '60fps Numerical Methods Canvas + KaTeX Engine',
    problem:
      'Iterative numerical root-finding and interpolation algorithms are difficult to grasp from static textbook tables.',
    pipeline: ['Interactive Formula Input', '60fps Geometric Canvas', 'KaTeX Step Derivation'],
    metrics: ['60fps Numerical Canvas + KaTeX', 'Interactive Stepwise Exam Engine'],
    stack: ['React', 'TypeScript', 'HTML5 Canvas', 'KaTeX'],
    liveUrl: 'https://calcmethods.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev',
    screens: [
      { src: '/assets/screens/lab/calcmethods_light.webp', label: 'Numerical Canvas (Light)' },
      { src: '/assets/screens/lab/calcmethods_dark.webp', label: 'Convergence Plot (Dark)' },
    ],
  },
  {
    id: 'ecosort',
    tier: 'lab',
    wing: 'south',
    wingLabel: 'South Wing',
    bayCol: 0,
    bayRow: 1,
    title: 'EcoSort AI',
    category: '1M1B & IBM SkillsBuild UN SDG Waste Engine',
    problem:
      'Municipal waste classification requires accurate RAG guidance that still deploys reliably inside 512MB RAM limits.',
    pipeline: ['Waste Input', 'Lightweight RAG Retrieval', 'UN SDG Guidance'],
    metrics: ['1M1B & IBM SkillsBuild UN SDG Engine', 'Optimized for 512MB RAM Deployment'],
    stack: ['Python', 'RAG', 'React', 'Tailwind CSS'],
    liveUrl: 'https://ecosort-engine.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev',
    screens: [{ src: '/assets/screens/lab/ecosort_live.webp', label: 'UN SDG Waste Categorization' }],
  },
  {
    id: 'equiwatch',
    tier: 'lab',
    wing: 'west',
    wingLabel: 'West Wing',
    bayCol: 2,
    bayRow: 1,
    title: 'EquiWatch',
    category: 'Blinder-Oaxaca Workplace Equity Audit',
    problem:
      'Raw pay-gap averages hide structural vs. unexplained compensation disparities across cohorts.',
    pipeline: ['Cohort Ingest', 'Blinder-Oaxaca Decomposition', 'Statistical Audit Surface'],
    metrics: ['Blinder-Oaxaca Equity Audit', 'Dual-Theme Statistical Decision Support'],
    stack: ['React', 'TypeScript', 'Statistical Modeling', 'Tailwind CSS'],
    liveUrl: 'https://equiwatch.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev',
    screens: [
      { src: '/assets/screens/lab/equiwatch_light.webp', label: 'Equity Audit Overview (Light)' },
      { src: '/assets/screens/lab/equiwatch_dark.webp', label: 'Decomposition Telemetry (Dark)' },
    ],
  },
  {
    id: 'case-closed',
    tier: 'lab',
    wing: 'west',
    wingLabel: 'West Wing',
    bayCol: 0,
    bayRow: 1,
    title: 'Case Closed',
    category: 'C++17 OOP Deterministic Mystery Engine',
    problem:
      'Interactive forensic simulations require strict state-machine invariants and clean memory-safe C++17 architecture.',
    pipeline: ['C++17 Class Hierarchy', 'Evidence Graph', 'Deterministic State Engine'],
    metrics: ['Standard C++17 OOP Architecture', 'Zero-Dependency Deterministic Engine'],
    stack: ['C++17', 'OOP', 'State Machines', 'CLI'],
    githubUrl: 'https://github.com/TanmayJain-dev/case-closed',
    screens: [],
  },
];

export const FLAGSHIP_SUITES = PROJECT_SUITES.filter((p) => p.tier === 'flagship');
export const LAB_SUITES = PROJECT_SUITES.filter((p) => p.tier === 'lab');

export const EXPERIENCES: ExperienceItem[] = [
  {
    role: 'AI Engineer Intern',
    organization: 'Coding Blocks School of Technology',
    period: 'Jun 2026 – Jul 2026',
    badge: 'Gen AI Certified',
    highlights: [
      'Built customer churn prediction pipeline (Random Forest + K-Means: 0.75 recall, 0.8354 ROC-AUC).',
      'Engineered 15,000-paper ArXiv NLP RAG pipeline; serialized FAISS index cut cold boot from ~30 min to <3s.',
    ],
    certId: 'cbsot-intern',
  },
  {
    role: 'AI for Sustainability Virtual Intern',
    organization: '1M1B & IBM SkillsBuild',
    period: 'May 2026 – Jun 2026',
    highlights: [
      'Engineered and deployed EcoSort AI (RAG + UN SDG waste categorization), resolving 512MB RAM build and runtime limits.',
    ],
    certId: 'ibm-1m1b',
  },
];

export const CERTIFICATES: CertificateItem[] = [
  {
    id: 'cbsot-intern',
    title: 'AI Engineer Intern',
    issuer: 'Coding Blocks School of Technology',
    date: 'Jun–Jul 2026',
    detail: 'Verified internship completion (Tanmay Jain) — ML Churn Pipeline & 15,000-Paper FAISS RAG.',
    image: '/assets/certs/cert_cbsot_intern.webp',
  },
  {
    id: 'hackiiitd',
    title: 'HackIIITD 2026 (ESYA) National Finalist',
    issuer: 'IIIT Delhi',
    date: 'Oct 2026',
    detail: 'National Finalist (Top 180 / 2,000+ participants) — VendorShield AI.',
    image: '/assets/certs/cert_hackiiitd.webp',
  },
  {
    id: 'ibm-1m1b',
    title: 'AI for Sustainability Virtual Intern',
    issuer: '1M1B & IBM SkillsBuild',
    date: 'May–Jun 2026',
    detail: 'EcoSort AI — RAG + UN SDG waste categorization engine.',
    image: '/assets/certs/cert_ibm_1m1b.webp',
  },
  {
    id: 'infinity-hacks',
    title: 'HackerRank Infinity Hacks 2026',
    issuer: 'HackerRank — Team Aegis AI',
    date: '2026',
    detail: '#14 / 6,000+ Global Participants (Top 50 Finalist, Team Lead).',
    image: '/assets/certs/cert_infinity_hacks.webp',
  },
  {
    id: 'iitb-cpp',
    title: 'BodhiCoder C++ Programming',
    issuer: 'IIT Bombay CSE & Tower Research Capital',
    date: 'Jun 2026',
    detail: 'Problem Solving Through C++ Programming.',
    image: '/assets/certs/cert_iitb_cpp.webp',
  },
  {
    id: 'cs50x',
    title: 'Harvard CS50x',
    issuer: 'Harvard University',
    date: '2026',
    detail: 'Introduction to Computer Science — Verified Certificate.',
    image: '/assets/certs/cert_cs50x.webp',
    verifyUrl: 'https://cs50.harvard.edu/certificates/c2b398be-2304-49f3-916f-ad1c96716c93',
  },
];

export const SOCIAL_LINKS: SocialLink[] = [
  { label: 'Email', handle: 'jainptanmay@gmail.com', url: 'mailto:jainptanmay@gmail.com' },
  { label: 'GitHub', handle: 'github.com/TanmayJain-dev', url: 'https://github.com/TanmayJain-dev' },
  { label: 'LinkedIn', handle: 'in/tanmay-jain-dev', url: 'https://www.linkedin.com/in/tanmay-jain-dev/' },
  { label: 'LeetCode', handle: 'u/Cyber-DiGit', url: 'https://leetcode.com/u/Cyber-DiGit/' },
  { label: 'GeeksforGeeks', handle: 'user/jainptuw2v', url: 'https://www.geeksforgeeks.org/user/jainptuw2v/' },
];

export function getSuiteById(id: string | null): ProjectSuite | undefined {
  if (!id) return undefined;
  return PROJECT_SUITES.find((s) => s.id === id);
}
