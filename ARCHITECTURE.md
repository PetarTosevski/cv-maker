# CV Maker: architecture

Builds one tailored CV per target position from a single master profile, and
explains every choice. Decisions and tasks live in beads (`bd list`).

## Layout (pnpm workspace)

```
packages/protocol/   zod schemas shared by everything; imports only zod
packages/core/       CV rules and ports; no framework, database or AI imports
packages/backend/    Convex: data and server functions
apps/web/            Next.js app in English and Macedonian
```

Imports point one way: `protocol` <- `core` <- adapters <- hosts. Planned
adapters, each added with its feature: `ai-claude` (Claude API), `cv-import`
(PDF and DOCX reading), `cv-render` (PDF and DOCX output from one layout model).

## Decisions

| Date | Topic | Decision |
|---|---|---|
| 2026-12-24 | Audience | The owner first, public later |
| 2026-12-24 | Countries | Macedonia and the UK first, then the main European hubs, then the US and the East |
| 2026-12-24 | Languages | App and CVs in English and Macedonian |
| 2026-12-24 | Separate settings | App language, CV language, target country, layout and writing style are independent |
| 2026-12-24 | Writing style | Google XYZ is a bullet style, not a layout; used only with a number the user confirmed |
| 2026-12-24 | Stack | Next.js, Convex, Tailwind, next-intl, zod, Claude API |
| 2026-12-24 | Sign-in | Emailed code, in the first version: Convex functions are callable by anyone with the URL |
| 2026-12-24 | Macedonian CV photo | Optional, off by default |
| 2026-12-24 | Auth library | `@convex-dev/auth` 0.0.100, not 2.x: version 2 has no emailed codes and its email text can't be changed. Versions before 0.0.100 have critical vulnerabilities. Everything reaches it through `convex/lib/functions.ts`, so it can be replaced |
| 2026-12-24 | Master profile | One row per job, degree, skill and so on. Each fact stores its sources with it (typed by the user, a CV passage, or an answer); editing imported text makes it "typed". Own schema rather than JSON Resume, which has no place for sources |
