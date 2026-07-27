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

- `/app`: user intake workspace
- `/admin`: admin question, weight, relevance, and source configuration
- `/reports/current`: report preview and version saving
- `/knowledge`: per-client memory and report version history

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
