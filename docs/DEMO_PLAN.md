# Pathfinder V1 Customer Demo Plan

## Demo Goal

Show the complete Pathfinder V1 loop in 10-15 minutes:

1. Admin creates a real client account.
2. Client logs in and enters real decision context.
3. The system maps answers into Pathfinder layers.
4. Admin reviews question weightage, relevance, and data source confidence.
5. The report preview generates a structured Pathfinder 0-10 layer report.
6. The knowledge base and report version history show continuous iteration.

## Time Plan

### 0-2 minutes: Positioning

Explain that V1 is not the final self-learning ecosystem. V1 proves the paid delivery loop:

- clients can provide truthful context
- the system structures decision data
- admin can control questions and weights
- the report follows the Pathfinder structure
- the same client can iterate over time

### 2-4 minutes: Admin Creates Real Client

Open:

```text
http://localhost:3000/login
```

Login:

```text
admin@pathfinder.local / admin123
```

Go to `/admin`, then create a real client account with the customer's actual demo name and email.

Do not pre-fill fake answers. The account can use a temporary password such as:

```text
client123
```

### 4-8 minutes: Client Enters Real Context

Logout and login as the newly created client.

Recommended live answers:

- Layer 0: the real decision to verify
- Layer 2: real constraints, time, capital, family, energy
- Layer 3: 24-month destination
- Layer 5: strategy options
- Layer 8: top 3 leverage points

It is acceptable to leave other layers blank during the live demo. This demonstrates iterative completion instead of pretending the data is complete.

### 8-11 minutes: Report Preview

Open `/reports/current`.

Show:

- click "生成 Pathfinder 报告" to create a saved report version
- the generated report banner with version, timestamp, and completion percentage
- the model-generated Executive Summary and 0-10 layer strategic report
- Executive Summary
- current success probability
- potential probability
- 0-10 layer report structure
- blank layers retained for future completion
- scoring driven by weightage, relevance, and answer depth

### 11-13 minutes: Admin Control

Login back as admin and open `/admin`, `/questions`, and `/knowledge` from the left navigation.

Show:

- client completion percentage
- client registry
- question CRUD, category mapping, weightage, and relevance controls
- admin-only knowledge base upload by input source
- data source confidence controls

Then open `/reports/current` and click "生成 Pathfinder 报告" or "保存版本" to create another iteration.

### 13-15 minutes: Continuous Iteration

Open `/knowledge`.

Show:

- each answered layer becomes a knowledge item
- report versions are retained
- the same client profile can continue evolving

## Demo Risk Controls

- If browser speech recognition does not work, use text input. Voice support depends on browser permissions.
- If the model API is slow or unavailable, the system will generate a deterministic fallback report and show a warning instead of breaking the demo.
- If the page behaves oddly after a production build, restart the dev server with `npm run dev`.
- If old local data gets confusing, use a fresh browser profile or clear site data for `localhost:3000`.
- Do not claim production security yet. Current login is local prototype auth. Phase 2 will add database-backed auth and server sessions.

## Commands

```bash
npm run lint
npm run typecheck
npm run build
npm run dev
```

## What Is Real vs Prototype

Real in V1:

- role-separated user/admin experience
- real typed user answers
- configurable questions, weightage, relevance, and data source confidence
- structured Pathfinder report generation
- OpenAI-compatible model API report generation through the server route
- per-client local memory and report versions

Prototype in V1:

- authentication is local browser state
- data persistence is localStorage
- scoring is deterministic logic, not AI reasoning yet
- PDF export uses browser print

Phase 2 replaces local state with PostgreSQL and backend APIs.
