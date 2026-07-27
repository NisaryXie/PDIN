# Pathfinder V1 Architecture

## Current V1 Scope

This repository starts with a Next.js + TypeScript Pathfinder V1 application. It validates the essential product loop before adding a persistent backend:

- guided user intake through text and browser speech recognition
- per-client local profiles
- admin-controlled question weightage and relevance
- data source confidence configuration
- Pathfinder 0-10 layer report generation
- local report version history

## Frontend Structure

```text
src/
  app/
    app/page.tsx
    admin/page.tsx
    reports/[id]/page.tsx
    knowledge/page.tsx
    globals.css
  components/
    PathfinderWorkspace.tsx
  lib/
    pathfinder-data.ts
    pathfinder-report.ts
  types/
    pathfinder.ts
docs/
  ARCHITECTURE.md
```

The current implementation uses browser `localStorage` for state. This keeps phase 1 focused on routing, UI structure, and domain model migration. Phase 2 will replace local state with persistent API-backed storage.

## Routes

- `/login`: local prototype login
- `/register`: local prototype registration
- `/app`: user intake workspace
- `/admin`: admin question, weight, relevance, and source configuration
- `/reports/current`: report preview and version saving
- `/knowledge`: per-client memory and report version history

## Role Separation

Phase 1.5 introduces local prototype authentication:

- `client` users can access their own intake, report preview, and knowledge base.
- `admin` users can access admin configuration, select managed client profiles, save report versions, and inspect client knowledge.
- Auth state is still stored in browser `localStorage`; it is a product-flow prototype, not production security.
- Phase 2 must replace local passwords and sessions with server-side auth, password hashing, and database-backed sessions.

## Phase 2 Preparation Checklist

Before starting the database/API phase, prepare these decisions and resources:

- Database provider: local PostgreSQL, Supabase, Neon, Railway, Render, or another managed PostgreSQL host.
- Database URL: a `DATABASE_URL` connection string for local development.
- Auth model decision: email/password only for V1, or OAuth later.
- Initial admin email: the first production admin account to seed.
- Data retention policy: how long to keep user answers, reports, audio transcripts, and generated PDFs.
- Privacy boundary: confirm that Bazi/Qimen, financial, family, and personal decision data are treated as sensitive personal data.
- Deployment target: Vercel, self-hosted server, or another Node-compatible platform.
- File storage target: local disk for development, then S3-compatible storage for generated PDFs and uploads.
- OpenAI API key availability for later AI intake/report generation.
- Backup expectation: daily database backup for production-like pilot data.

Recommended local `.env` shape for phase 2:

```bash
DATABASE_URL="postgresql://user:password@localhost:5432/pdin"
AUTH_SECRET="replace-with-long-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
OPENAI_API_KEY="optional-for-phase-2-or-phase-3"
```

## Target Full-Stack Direction

The next engineering milestone is to preserve the current domain model while adding a real backend:

- `clients`
- `questions`
- `question_mappings`
- `answers`
- `data_sources`
- `knowledge_items`
- `reports`
- `report_sections`
- `feedback_logs`

Recommended stack:

- Next.js + TypeScript for the app shell
- PostgreSQL + Prisma for persistence
- OpenAI API for intake classification, report drafting, and voice transcription
- server-side HTML-to-PDF generation for formal reports

## Data Privacy

Client reports and sample PDFs are confidential and should not be committed unless explicitly sanitized.
