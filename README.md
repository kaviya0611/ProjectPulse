# ProjectPulse AI — Autonomous Project Risk & Decision Intelligence

Built for **Atlassian Codegeist 2026** on **Atlassian Forge**.

> *"ProjectPulse doesn't just show project risks. It connects technical changes to organizational decisions, verifies available implementation evidence, explains potential delivery impact, and helps teams take corrective action."*

---

## Core Capabilities

1. **Cross-Platform Context Intelligence** (`src/integrations/*`, `src/engines/contextEngine.js`)
   - **Jira Cloud REST API v3**: Projects, issues, priorities, due dates, issue links, and blocking relationships.
   - **Confluence Cloud REST API v2**: Requirements, architecture decision records (ADRs), and technical specifications.
   - **Bitbucket Cloud REST API & Triggers**: Pull requests (`avi:bitbucket:created:pullrequest`, `avi:bitbucket:updated:pullrequest`), changed-file metadata, and linked Jira keys.
   - **Teamwork Graph API (Preview)**: Curated GraphQL queries via `api.asUser().requestTeamworkGraph()` with granular `read:graph:*` scopes and graceful permission handling.
2. **Intelligent Change Impact Analysis** (`src/engines/impactEngine.js`)
   - Clearly separates **Detected Facts** from **Inferred Impacts** without fabricating confirmed breaking changes.
3. **Explainable Deterministic Risk Engine** (`src/engines/riskEngine.js`)
   - 0–100 configurable scoring across Dependency (30), Deadline (25), Technical Change (20), Requirement Coverage (15), and Decision Conflict (10).
4. **Decision-to-Implementation Verification** (`src/engines/verificationEngine.js`)
   - Classifies Confluence decisions as `VERIFIED`, `PARTIALLY VERIFIED`, `NOT VERIFIED`, or `CONFLICTING` with explicit evidence limitations.
5. **ProjectPulse Rovo Agent** (`manifest.yml`, `src/rovo/agentHandlers.js`, `skills/projectpulse-risk-intelligence/SKILL.md`)
   - Implements `rovo:agent`, `rovo:skill`, and 6 executable `action` modules including confirmation-gated `create-jira-risk-task`.
6. **Enterprise Custom UI Dashboard** (`static/dashboard/`)
   - 7-page React dashboard featuring Recharts risk analytics, React Flow dependency explorer, change impact view, decision verification, in-app AI Assistant, and Settings + Audit Log.

---

## Quick Start

```bash
# 1. Install dependencies
npm install
cd static/dashboard && npm install && cd ../..

# 2. Run automated tests
npm test

# 3. Build Custom UI
npm run build

# 4. Validate Forge manifest
npx forge lint
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Forge registration, deployment, and Atlassian site installation, and [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for the end-to-end 5-minute Codegeist demo script.
