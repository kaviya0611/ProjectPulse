# ProjectPulse AI — Codegeist 2026 Demo Script (< 5 Minutes)

## Setup Before Recording
1. Open Jira Cloud -> **Apps -> ProjectPulse AI** (or open a Jira project -> **ProjectPulse AI** tab).
2. In **Settings**, either connect live Jira/Confluence/Bitbucket or enable **DEMO DATA Mode** for the Payment API PR-412 scenario.

---

## Scene-by-Scene Walkthrough

### 0:00 – 0:45 | The Problem & Overview Dashboard
- **Show**: **Overview** page.
- **Narration**: "Enterprise teams store tasks in Jira, architectural decisions in Confluence, and code changes in Bitbucket. ProjectPulse AI connects all three—plus Teamwork Graph—to detect delivery risks before they break production."
- Point out the Project Health Score, Open Issues, Critical/High Risks, Unverified Decisions, and Platform Integration Status cards.

### 0:45 – 1:45 | Change Impact: Payment API PR-412
- **Show**: **Change Impact** page.
- **Narration**: "A developer opens `PR-412` changing the Payment API response format (`PAY-101`). ProjectPulse separates **Detected Facts**—the branch, changed serializer files, and Confluence `ADR-014`—from **Inferred Impacts**, showing that downstream tasks `PAY-104` (Checkout UI) and `PAY-105` (Invoice Webhook) are at risk."

### 1:45 – 2:30 | Decision-to-Implementation Verification
- **Show**: **Decision Verification** page.
- **Narration**: "Unlike standard risk dashboards, ProjectPulse verifies Confluence decisions against implementation evidence. `SEC-009` (OAuth2 Auth) is `VERIFIED` via `PAY-108` and `PR-398`, `REQ-022` is `NOT VERIFIED`, and `ADR-014` is flagged `CONFLICTING` because `PR-412` modifies the documented response contract."

### 2:30 – 3:15 | Risk Intelligence & Dependency Explorer
- **Show**: **Risk Intelligence** (Recharts factor chart + explainable risk register) and **Dependency Explorer** (interactive React Flow graph).
- Click `PAY-101` and `PR-412` nodes to show upstream/downstream blockers.

### 3:15 – 4:30 | Rovo Agent & Confirmation-Gated Jira Action
- **Show**: **AI Assistant** page (and/or Atlassian Rovo Chat).
- Click starter: *"Which tasks may be affected by the latest pull request?"*
- **Narration**: "ProjectPulse Agent explains the risk with exact source citations and recommends a corrective Jira task. Crucially, it never modifies Jira automatically—I review the proposed summary and click **Approve & Create Jira Task**."
- Show the created Jira task confirmation and the **Action Audit Log** in **Settings**.
