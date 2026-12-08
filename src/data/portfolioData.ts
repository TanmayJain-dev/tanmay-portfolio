export type Vec3Tuple = [number, number, number];

export type StationKind = 'hub' | 'project' | 'rotunda';

export interface StationMeta {
  index: number;
  code: string;
  shortLabel: string;
  title: string;
  kind: StationKind;
  t: number;
  monumentPos: Vec3Tuple;
  cameraPos: Vec3Tuple;
  lookAtPos: Vec3Tuple;
  projectId?: string;
}

export interface ProjectScreen {
  src: string;
  label: string;
}

export interface FlagshipProject {
  id: string;
  stationIndex: number;
  code: string;
  title: string;
  category: string;
  description: string;
  metrics: string[];
  pipeline: string[];
  stack: string[];
  liveUrl?: string;
  githubUrl: string;
  reelGif: string;
  screens: ProjectScreen[];
}

export interface StageProofPhoto {
  src: string;
  title: string;
  caption: string;
  aspect: number;
  flankSide?: 'left' | 'right';
}

export interface ExperienceItem {
  role: string;
  organization: string;
  period: string;
  badge?: string;
  highlights: string[];
  proofImage?: string;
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

export type ArchiveCategory = 'AI / ML' | 'Systems' | 'Web & Viz';

export interface ArchiveProject {
  id: string;
  title: string;
  tag: ArchiveCategory;
  summary: string;
  url: string;
  urlLabel: 'Live Demo' | 'GitHub';
  screens?: string[];
}

export interface SocialLink {
  label: string;
  handle: string;
  url: string;
}

export const HUB_IDENTITY = {
  name: 'TANMAY JAIN',
  subtitle:
    'Systems & AI Engineer — Turning messy real-world inputs into deterministic, verifiable software.',
  telemetry: 'B.Tech CSE, MAIT (GGSIPU) · 2025–2029 · CGPA 9.16 / 10.0',
  portraitCutout: '/assets/photos/portrait_cutout.png',
  portraitStudio: '/assets/photos/portrait_studio.png',
  flankLeft: {
    src: '/assets/photos/maitron_podium.jpg',
    title: 'MAITRON 2026 Podium Pitch',
    caption: '5th Place across GGSIPU — Presenting DrainNet live telemetry architecture',
    aspect: 0.75,
    flankSide: 'left' as const,
  },
  flankRight: {
    src: '/assets/photos/dev2hack_mic.jpg',
    title: 'Dev2Hack 2026 @ Microsoft Sovereign Office',
    caption: 'Top 5 / 180+ Teams — Live defense briefing for Aegis Command',
    aspect: 0.8,
    flankSide: 'right' as const,
  },
  additionalProof: [
    {
      src: '/assets/photos/maitron_team.jpg',
      title: 'MAITRON 2026 — Team Proof',
      caption: '5th Position across GGSIPU colleges for DrainNet flood-readiness system',
      aspect: 1.33,
    },
    {
      src: '/assets/photos/dev2hack_award.jpg',
      title: 'Dev2Hack 2026 — Award Ceremony',
      caption: 'Top 5 / 180+ Teams @ Microsoft Sovereign Office',
      aspect: 0.56,
    },
  ] as StageProofPhoto[],
};

export const STATIONS: StationMeta[] = [
  {
    index: 0,
    code: '00',
    shortLabel: '00 HUB',
    title: 'ORIGIN HUB',
    kind: 'hub',
    t: 0 / 6,
    monumentPos: [0, 0.5, 0],
    cameraPos: [0, 0.5, 8.2],
    lookAtPos: [-0.6, 0.3, 0],
  },
  {
    index: 1,
    code: '01',
    shortLabel: '01 AEGIS',
    title: 'AEGIS COMMAND',
    kind: 'project',
    t: 1 / 6,
    monumentPos: [-15, 3.6, -18],
    cameraPos: [-12.5, 3.6, -9.2],
    lookAtPos: [-15.8, 3.6, -18],
    projectId: 'aegis',
  },
  {
    index: 2,
    code: '02',
    shortLabel: '02 BRINELOCK',
    title: 'BRINELOCK',
    kind: 'project',
    t: 2 / 6,
    monumentPos: [16, -2.5, -33],
    cameraPos: [13.5, -2.5, -24.2],
    lookAtPos: [15.2, -2.5, -33],
    projectId: 'brinelock',
  },
  {
    index: 3,
    code: '03',
    shortLabel: '03 TOPOS',
    title: 'TOPOS AI',
    kind: 'project',
    t: 3 / 6,
    monumentPos: [-16, -3.5, -49],
    cameraPos: [-13.5, -3.5, -40.2],
    lookAtPos: [-16.8, -3.5, -49],
    projectId: 'topos',
  },
  {
    index: 4,
    code: '04',
    shortLabel: '04 CAMPUSIQ',
    title: 'CAMPUSIQ',
    kind: 'project',
    t: 4 / 6,
    monumentPos: [15, 3.8, -64],
    cameraPos: [12.5, 3.8, -55.2],
    lookAtPos: [14.2, 3.8, -64],
    projectId: 'campusiq',
  },
  {
    index: 5,
    code: '05',
    shortLabel: '05 KOSHPRAAMAN',
    title: 'KOSHPRAAMAN',
    kind: 'project',
    t: 5 / 6,
    monumentPos: [0, 2.2, -80],
    cameraPos: [-1.5, 2.2, -70.5],
    lookAtPos: [-0.6, 2.2, -80],
    projectId: 'koshpramaan',
  },
  {
    index: 6,
    code: '06',
    shortLabel: '06 CERTS & ARCHIVE',
    title: 'CERTS, HONORS & ARCHIVE',
    kind: 'rotunda',
    t: 6 / 6,
    monumentPos: [0, -1.5, -28],
    cameraPos: [-1.5, -1.5, -18.5],
    lookAtPos: [-0.6, -1.5, -28],
  },
];

export const FLAGSHIP_PROJECTS: FlagshipProject[] = [
  {
    id: 'aegis',
    stationIndex: 1,
    code: '01',
    title: 'AEGIS COMMAND',
    category: 'Tactical Computer Vision & SIGINT Fusion',
    description:
      'Real-time multi-sensor intelligence surface fusing UAV/CCTV video streams, YOLOv8 object detection, FAISS semantic SIGINT retrieval, and grounded LLM operator briefs with resilient deterministic fallback.',
    metrics: [
      '#14 / 6,000+ Global Participants (Top 50 Finalist, Team Lead) — HackerRank Infinity Hacks 2026',
      '5th Position Winner (Top 5 / 180+ Teams) — Dev2Hack 2026 @ Microsoft Sovereign Office',
      '<100ms WebSocket Telemetry · 1,250+ Indexed SIGINT Reports',
      '5-fold CV Person AP50 82.8% ± 5.2%',
    ],
    pipeline: [
      'UAV / CCTV Ingest',
      'YOLOv8 Detection',
      'FAISS SIGINT Retrieval',
      'Grounded Llama 3.1 Brief',
      'Deterministic Fallback',
    ],
    stack: ['Next.js 15', 'FastAPI', 'YOLOv8', 'FAISS', 'WebSockets', 'Llama 3.1'],
    liveUrl: 'https://aegis-command-ui.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/Aegis-Command',
    reelGif: '/assets/reels/aegis_reel.gif',
    screens: [
      { src: '/assets/screens/aegis/aegis_01.png', label: 'UAV FLIR 4K Overview' },
      { src: '/assets/screens/aegis/aegis_02.png', label: 'Tactical Map + SIGINT Search' },
      { src: '/assets/screens/aegis/aegis_03.png', label: 'Live Operations Stream' },
      { src: '/assets/screens/aegis/aegis_04.png', label: 'Incident Action Protocol' },
      { src: '/assets/screens/aegis/aegis_05.png', label: 'YOLOv8 Multi-Frame Contact Sheet' },
    ],
  },
  {
    id: 'brinelock',
    stationIndex: 2,
    code: '02',
    title: 'BRINELOCK',
    category: 'Runtime Security & Rollback Gateway for AI Agents',
    description:
      'Zero-config security shim and shadow dry-run firewall sitting between autonomous AI agents (Cursor, Claude Code, LangGraph, custom tool loops) and filesystems/databases—enforcing Ed25519 capability tokens, isolating .env secrets, and providing 1-click Sparse Merkle Tree undo.',
    metrics: [
      '98 / 98 Automated Tests Passing',
      '100% BrineLock-Bench Neutralized (10 / 10 Exploit Scenarios Intercepted)',
      '< 0.4ms Policy-Check Gate Latency',
    ],
    pipeline: [
      'Agent Tool Call',
      'Ed25519 O-Cap Gate (<0.4ms)',
      '.env Secret Isolation',
      'SQLite CoW Shadow Dry-Run',
      '1-Click Sparse Merkle Undo',
    ],
    stack: ['Python', 'FastAPI', 'SQLite CoW Overlays', 'Ed25519 O-Caps', 'MCP', 'Three.js'],
    liveUrl: 'https://brinelock.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/BrineLock',
    reelGif: '/assets/reels/brinelock_reel.gif',
    screens: [
      { src: '/assets/screens/brinelock/brinelock_01.png', label: '3D Tunnel Hero' },
      { src: '/assets/screens/brinelock/brinelock_02.png', label: 'Phase 02 Policy Check' },
      { src: '/assets/screens/brinelock/brinelock_03.png', label: '4-Layer Defense Architecture' },
      { src: '/assets/screens/brinelock/brinelock_04.png', label: 'Python SDK & MCP Quickstart' },
      { src: '/assets/screens/brinelock/brinelock_05.png', label: '10/10 Exploits Intercepted <0.4ms' },
    ],
  },
  {
    id: 'topos',
    stationIndex: 3,
    code: '03',
    title: 'TOPOS AI',
    category: 'Sovereign Industrial P&ID Engineering Workbench',
    description:
      'Air-gapped, local-first industrial intelligence platform that converts brownfield Piping & Instrumentation Diagrams (P&IDs) into deterministic NetworkX topology graphs. Strictly enforces the Truth Hierarchy (Visual Evidence → Geometry → Graph Facts → Governed Local LLM → Human Verification Gate).',
    metrics: [
      'SIH 2026 Industrial Workbench',
      '17-Suite Automated Verification Contract (zero fabricated pipe/valve connections)',
      '0.90 Confidence Quarantine Gate (ambiguous CAD junctions isolated for human sign-off)',
    ],
    pipeline: [
      'Visual Evidence',
      'Geometry Extraction',
      'NetworkX Graph Facts',
      'Governed Local Ollama LLM',
      '0.90 Human Quarantine Gate',
    ],
    stack: ['Next.js 16', 'React 19', 'Three.js', 'React Flow', 'FastAPI', 'NetworkX', 'Ollama'],
    liveUrl: 'https://topos-ai.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/Topos_AI',
    reelGif: '/assets/reels/topos_reel.gif',
    screens: [
      { src: '/assets/screens/topos/topos_01.png', label: 'Industrial Hero' },
      { src: '/assets/screens/topos/topos_02.png', label: 'P&ID Blueprint Transformation' },
      { src: '/assets/screens/topos/topos_03.png', label: '3D NetworkX Extrusion' },
      { src: '/assets/screens/topos/topos_04.png', label: 'Governed Agent Traversal' },
      { src: '/assets/screens/topos/topos_05.png', label: 'CAD Quarantine Desk' },
      { src: '/assets/screens/topos/topos_06.png', label: 'Workbench Cockpit' },
    ],
  },
  {
    id: 'campusiq',
    stationIndex: 4,
    code: '04',
    title: 'CAMPUSIQ',
    category: 'Next-Gen GGSIPU Student Academic OS',
    description:
      'Full-stack university platform built for MAIT and 13+ GGSIPU colleges—unifying a live attendance safe-bunk calculator, an indexed 776+ document & 142 clean-typed PYQ vault, an autonomous multi-source circular radar, and ExamWeb marksheet & SGPA simulation.',
    metrics: [
      '776+ Notes & PYQs · 142 Clean Typed Papers',
      '13+ GGSIPU Colleges Supported',
      'Autonomous Notice Ingestion across GGSIPU Central, Examination Division & MAIT',
    ],
    pipeline: [
      'GGSIPU / MAIT Notice Scrapers',
      'PyMuPDF Text & PYQ Indexer',
      'Safe-Bunk Attendance Solver',
      'ExamWeb SGPA Simulator',
      'Google OAuth Student Desk',
    ],
    stack: ['Python', 'REST API', 'PyMuPDF', 'Tailwind CSS', 'Google OAuth'],
    liveUrl: 'https://campusiq-ggsipu.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/CampusIQ',
    reelGif: '/assets/reels/campusiq_reel.gif',
    screens: [
      { src: '/assets/screens/campusiq/campusiq_01.png', label: 'Student Portal Hero' },
      { src: '/assets/screens/campusiq/campusiq_02.png', label: 'Live Bunk Calculator' },
      { src: '/assets/screens/campusiq/campusiq_03.png', label: '776+ Study Vault' },
      { src: '/assets/screens/campusiq/campusiq_04.png', label: 'Live Notice Radar' },
      { src: '/assets/screens/campusiq/campusiq_05.png', label: 'Academic Command Desk' },
    ],
  },
  {
    id: 'koshpramaan',
    stationIndex: 5,
    code: '05',
    title: 'KOSHPRAAMAN',
    category: 'AICTE Security Deposit & Living FDR Verification Portal',
    description:
      'Built on the axiom "A scanned FDR is a claim, not a proof." Treats institutional bank deposits as living proof objects with a 90-day half-life decay score, strict maker-checker segregation (HTTP 403), CBS bank attestation desks, and a SHA-256 append-only tamper-evident audit ledger.',
    metrics: [
      'Smart India Hackathon (SIH 2026) College Finalist (Shortlisted for National Nomination)',
      '10 Scoped RBAC Workspaces · 97 Pytest Tests',
      'Deterministic ClockService Time-Machine · 90-Day Half-Life Decay Score',
    ],
    pipeline: [
      'Maker FDR Claim',
      'HTTP 403 Segregation Gate',
      'Checker Approval Desk',
      'SBI CBS Attestation',
      'SHA-256 Append-Only Ledger',
    ],
    stack: [
      'React 18',
      'TypeScript',
      'Vite',
      'TanStack Query',
      'FastAPI',
      'SQLAlchemy',
      'SHA-256 Ledger',
    ],
    liveUrl: 'https://koshpramaan.vercel.app',
    githubUrl: 'https://github.com/TanmayJain-dev/KoshPramaan',
    reelGif: '/assets/reels/koshpramaan_reel.gif',
    screens: [
      { src: '/assets/screens/koshpramaan/koshpramaan_01.png', label: 'Maker Claim' },
      { src: '/assets/screens/koshpramaan/koshpramaan_02.png', label: 'Checker Approval' },
      { src: '/assets/screens/koshpramaan/koshpramaan_03.png', label: 'Regional Officer Decay Watchlist' },
      { src: '/assets/screens/koshpramaan/koshpramaan_04.png', label: 'SBI CBS Attestation' },
      { src: '/assets/screens/koshpramaan/koshpramaan_05.png', label: 'AICTE National Tamper Demo' },
    ],
  },
];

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
    proofImage: '/assets/certs/cert_cbsot_intern.png',
  },
  {
    role: 'AI Software Engineering Virtual Intern',
    organization: '1M1B & IBM SkillsBuild',
    period: 'May 2026 – Jun 2026',
    highlights: [
      'Engineered & deployed EcoSort AI V2.0 (RAG + UN SDG waste categorization), resolving 512MB RAM Render build limits.',
    ],
  },
];

export const CERTIFICATES: CertificateItem[] = [
  {
    id: 'cs50x',
    title: 'Harvard CS50x',
    issuer: 'Harvard University (CS50)',
    date: '2026',
    detail: 'Introduction to Computer Science — Verified Certificate',
    image: '/assets/certs/cert_cs50x.png',
    verifyUrl: 'https://cs50.harvard.edu/certificates/c2b398be-2304-49f3-916f-ad1c96716c93',
  },
  {
    id: 'iitb-cpp',
    title: 'BodhiCoder C++ Programming',
    issuer: 'IIT Bombay CSE & Tower Research Capital',
    date: 'Jun 2026',
    detail: 'Problem Solving Through C++ Programming',
    image: '/assets/certs/cert_iitb_cpp.png',
  },
  {
    id: 'infinity-hacks',
    title: 'HackerRank Infinity Hacks 2026',
    issuer: 'HackerRank — Team Aegis AI',
    date: '2026',
    detail: '#14 / 6,000+ Global Participants (Top 50 Finalist, Team Lead)',
    image: '/assets/certs/cert_infinity_hacks.jpg',
  },
  {
    id: 'cbsot-intern',
    title: 'AI Engineer Intern — Gen AI Certified',
    issuer: 'Coding Blocks School of Technology',
    date: 'Jun 2026 – Jul 2026',
    detail: 'Churn ML Pipeline (0.8354 ROC-AUC) & 15,000-Paper FAISS RAG (<3s Cold Boot)',
    image: '/assets/certs/cert_cbsot_intern.png',
  },
];

export const HACKATHON_HONORS = [
  'HackerRank Infinity Hacks 2026 — #14 / 6,000+ Global Participants (Team Lead)',
  'Dev2Hack 2026 @ Microsoft Sovereign Office — 5th Position Winner (Top 5 / 180+ Teams)',
  'HackIIITD ESYA \'26 — National Finalist (Top 180 / 2,000+)',
  'MAITRON 2026 — 5th Position across GGSIPU',
  'Smart India Hackathon (SIH 2026) — College Finalist (KoshPramaan)',
];

export const ARCHIVE_PROJECTS: ArchiveProject[] = [
  {
    id: 'vendorshield',
    title: 'VendorShield AI',
    tag: 'AI / ML',
    summary:
      'HackIIITD ESYA \'26 National Finalist; TinyFish web agents + modulo-36 GSTIN checksums + 75+ tests.',
    url: 'https://vendorshield-ai.vercel.app',
    urlLabel: 'Live Demo',
  },
  {
    id: 'drainnet',
    title: 'DrainNet',
    tag: 'Systems',
    summary:
      'MAITRON 5th Position across GGSIPU; Ward 14 Live Drain Map + PMRS flood readiness.',
    url: 'https://drainnet.vercel.app',
    urlLabel: 'Live Demo',
    screens: [
      '/assets/screens/drainnet_01_top.png',
      '/assets/screens/drainnet_s2_live_map.png',
    ],
  },
  {
    id: 'satquery',
    title: 'SatQuery AI',
    tag: 'AI / ML',
    summary: 'ISRO SIH26167 SAR + Optical <300ms CPU remote sensing analysis workbench.',
    url: 'https://satquery-engine.vercel.app',
    urlLabel: 'Live Demo',
    screens: ['/assets/screens/satquery_01_top.png'],
  },
  {
    id: 'arxiv-intel',
    title: 'ArXiv Paper Intelligence System',
    tag: 'AI / ML',
    summary: '15,000-paper FAISS semantic search + BART summarization + KeyBERT extraction.',
    url: 'https://github.com/TanmayJain-dev/ArXiv-Paper-Intelligence-System',
    urlLabel: 'GitHub',
  },
  {
    id: 'calcmethods',
    title: 'CalcMethods Visual',
    tag: 'Web & Viz',
    summary: '60fps geometric numerical methods canvas + interactive exam engine.',
    url: 'https://calcmethods.vercel.app',
    urlLabel: 'Live Demo',
    screens: ['/assets/screens/calcmethods_01_top.png'],
  },
  {
    id: 'ecosort',
    title: 'EcoSort AI (V2.0)',
    tag: 'AI / ML',
    summary: 'Agentic RAG waste categorization engine aligned to UN SDG guidelines.',
    url: 'https://ecosort-engine.vercel.app',
    urlLabel: 'Live Demo',
  },
  {
    id: 'case-closed',
    title: 'Case Closed',
    tag: 'Systems',
    summary: 'Standard C++17 OOP forensic mystery simulator built with deterministic state machines.',
    url: 'https://github.com/TanmayJain-dev/case-closed',
    urlLabel: 'GitHub',
  },
  {
    id: 'equiwatch',
    title: 'EquiWatch',
    tag: 'Web & Viz',
    summary: 'Workplace gender-equity statistical decision support platform.',
    url: 'https://equiwatch.vercel.app',
    urlLabel: 'Live Demo',
  },
  {
    id: 'agora',
    title: 'Agora AI',
    tag: 'AI / ML',
    summary: 'LLM fallacy-detection debate sparring engine with live argument telemetry.',
    url: 'https://agora-dialectic.vercel.app',
    urlLabel: 'Live Demo',
    screens: ['/assets/screens/agora_01_top.png'],
  },
];

export const SOCIAL_LINKS: SocialLink[] = [
  { label: 'Email', handle: 'jainptanmay@gmail.com', url: 'mailto:jainptanmay@gmail.com' },
  { label: 'GitHub', handle: 'github.com/TanmayJain-dev', url: 'https://github.com/TanmayJain-dev' },
  { label: 'LinkedIn', handle: 'in/tanmay-jain-dev', url: 'https://www.linkedin.com/in/tanmay-jain-dev/' },
  { label: 'LeetCode', handle: 'u/Cyber-DiGit', url: 'https://leetcode.com/u/Cyber-DiGit/' },
  { label: 'GeeksforGeeks', handle: 'user/jainptuw2v', url: 'https://www.geeksforgeeks.org/user/jainptuw2v/' },
];

export function getProjectByStation(stationIndex: number): FlagshipProject | undefined {
  return FLAGSHIP_PROJECTS.find((p) => p.stationIndex === stationIndex);
}
