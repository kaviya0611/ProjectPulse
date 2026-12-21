# ProjectPulse AI — Deployment & Installation Guide

## Prerequisites

1. **Node.js 22.x / 24.x** (`node -v`) and **npm**.
2. **Atlassian Developer Account** with an API token from <https://id.atlassian.com/manage-profile/security/api-tokens>.
3. **Atlassian Cloud Developer Site** with Jira Cloud and Confluence Cloud enabled.
4. *(Optional for live Bitbucket triggers)* A **Bitbucket Cloud Team Workspace** (Forge apps do not run on personal Bitbucket accounts).
5. *(Optional for Teamwork Graph)* Site/Org Admin approval for `read:graph:*` scopes (Teamwork Graph is in Preview).

---

## 1. Authenticate Forge CLI

```bash
npx forge login
```

Enter your Atlassian email and API token when prompted.

## 2. Register the Forge App

Replace the placeholder `app.id` in `manifest.yml` by registering the app under your Atlassian developer account:

```bash
npx forge register
```

## 3. Build & Lint

```bash
npm run build
npm test
npx forge lint
```

## 4. Deploy to Development Environment

```bash
npx forge deploy
```

## 5. Install on Your Atlassian Test Site

Install on Jira (and optionally Confluence / Bitbucket team workspace):

```bash
npx forge install
```

Select your target product (`Jira`) and enter your site URL (e.g. `your-site.atlassian.net`).
Repeat `npx forge install` for `Confluence` and `Bitbucket` (team workspace) if testing cross-product triggers.

To install in **production** and generate a shareable installation link for hackathon judges:

```bash
npx forge deploy -e production
npx forge install -e production
npx forge install list
```

Enable app distribution in the Atlassian Developer Console (`Distribution -> Sharing`) to generate the public installation link.

---

## Known Limitations & Environment Notes

- **Teamwork Graph API (Preview)**: Requires site/org admin consent for `read:graph:issue:jira`, `read:graph:page:confluence`, and `read:graph:user:atlassian`. If unavailable or unconsented, ProjectPulse reports the exact permission status and continues using Jira/Confluence/Bitbucket REST APIs.
- **Bitbucket Cloud Triggers**: Require a Bitbucket **team workspace** installation. When unavailable in a demo environment, enable **DEMO DATA Mode** in ProjectPulse **Settings** to run the clearly labeled `PAY` / `PR-412` Payment API demonstration scenario.
