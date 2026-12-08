# Tanmay Jain — Architectural 3D & Fast Read 2D Portfolio (V3)

Canonical URL: `https://tanmayjain-dev.vercel.app`

Built with **Vite 6, React 19, TypeScript 5, Tailwind CSS, Three.js (WebGL2 + `THREE.InstancedMesh`), GSAP ScrollTrigger, Lenis smooth scroll, pure Web Audio API Synth, and self-hosted Fontsource typography** (`Space Grotesk`, `Plus Jakarta Sans`, `JetBrains Mono`).

## Local Development & Verification

```bash
npm install
npm run dev
```

```bash
npm run typecheck
npm run build
npm run preview
```

## Architecture Summary

- **Zero Entry Gate & Audio Respect:** Opens directly onto Chapter 1 (`Arrival Plaza`) at `t = 0s` with Web Audio `SYNTH` muted by default until toggled via the top-right 5-bar waveform SVG equalizer.
- **Dual Color System (`Light | Dark`):** Synchronizes **Klein Ultramarine & Saffron Gold** (Dark) and **Chalk Concrete & Signal Crimson** (Light) across both the Three.js sky/fog/architecture materials and all React overlays + `Fast Read 2D` Bento mode.
- **3-Chapter 3D World:**
  1. **Chapter 1 — Arrival Plaza (`0%–22%`):** Reflective plaza with the Code-to-Portrait Monolith (`/assets/photos/portrait_studio.webp`) flanked by stage proof pedestals (`maitron_podium.webp`, `dev2hack_mic.webp`), left editorial rail, and a `0.85s` flipbook intro across the distant building bays.
  2. **Chapter 2 — 64-Room Society Cube (`22%–78%`):** `4×4 × 4`-face recessed-window building built with `THREE.InstancedMesh` (`<15` draw calls, `dpr <= 1.5`), 50 lived-in procedural architectural interiors, and 14 illuminated project suites (5 Flagships + 9 Lab Systems). Clicking any lit window flies smoothly up to the bay and fans 2–5 `.webp` screens horizontally with zero overlap above the docked Case Study bar.
  3. **Chapter 3 — Rooftop Crown (`78%–100%`):** Non-overlapping arc of all 6 Verified Certificates (`/assets/certs/*.webp`), Internships, 9-App Engineering Lab Archive, and direct contact links.
- **`Fast Read 2D` Bento & `<768px` Mobile:** One-click recruiter dossier with `IntersectionObserver`-synced bottom wing rail, expandable multi-screen `.webp` galleries, Resume PDF, and 1-click email copy (`jainptanmay@gmail.com`).
