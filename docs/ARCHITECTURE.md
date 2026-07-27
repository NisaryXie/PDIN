# Pathfinder V1 Architecture

## Current V1 Scope

This repository starts with a browser-first Pathfinder prototype. It validates the essential product loop before adding a persistent backend:

- guided user intake through text and browser speech recognition
- per-client local profiles
- admin-controlled question weightage and relevance
- data source confidence configuration
- Pathfinder 0-10 layer report generation
- local report version history

## Frontend Structure

```text
index.html
src/
  app.js
  styles.css
docs/
  ARCHITECTURE.md
```

The current implementation intentionally has no build step. This keeps V1 easy to open, inspect, and validate with real users.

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
