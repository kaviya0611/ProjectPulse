import { asApp, asUser, route } from '@forge/api';

function sanitizeProjectKey(key) {
  return String(key || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

function buildAdfDescription(text) {
  const paragraphs = String(text || '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return {
    type: 'doc',
    version: 1,
    content: (paragraphs.length ? paragraphs : ['Created by ProjectPulse AI.']).map((p) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: p }]
    }))
  };
}

async function requestJiraSmart(path, options = {}, preferApp = false) {
  const client = preferApp ? asApp() : asUser();
  try {
    const res = await client.requestJira(path, options);
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: res.status,
        permissionMissing: true,
        error: `Jira permission denied (HTTP ${res.status}). Verify read:jira-work / write:jira-work scopes and user access.`
      };
    }
    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        status: res.status,
        permissionMissing: false,
        error: `Jira API error (HTTP ${res.status}): ${errText.slice(0, 300)}`
      };
    }
    const data = await res.json();
    return { ok: true, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      permissionMissing: false,
      error: err?.message || 'Unknown Jira request error'
    };
  }
}

/**
 * Fetch accessible Jira projects.
 */
export async function fetchJiraProjects() {
  const result = await requestJiraSmart(
    route`/rest/api/3/project/search?maxResults=50&orderBy=name`
  );
  if (!result.ok) {
    return { ...result, projects: [] };
  }
  const projects = (result.data?.values || []).map((p) => ({
    id: p.id,
    key: p.key,
    name: p.name,
    projectTypeKey: p.projectTypeKey,
    url: p.self
  }));
  return { ok: true, status: result.status, projects };
}

/**
 * Fetch Jira issues for a project using the v3 /rest/api/3/search/jql endpoint.
 */
export async function fetchJiraProjectIssues(projectKey, maxResults = 50) {
  const safeKey = sanitizeProjectKey(projectKey);
  if (!safeKey) {
    return { ok: false, status: 400, issues: [], error: 'Missing valid Jira projectKey.' };
  }

  const jql = `project = "${safeKey}" ORDER BY updated DESC`;
  const result = await requestJiraSmart(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      jql,
      maxResults,
      fields: [
        'summary',
        'status',
        'priority',
        'duedate',
        'assignee',
        'issuetype',
        'issuelinks',
        'parent',
        'labels',
        'updated',
        'created'
      ]
    })
  });

  if (!result.ok) {
    return { ...result, issues: [] };
  }

  const issues = (result.data?.issues || []).map((issue) => ({
    id: issue.id,
    key: issue.key,
    summary: issue.fields?.summary || '',
    status: issue.fields?.status?.name || 'Unknown',
    statusCategory: issue.fields?.status?.statusCategory?.key || 'new',
    priority: issue.fields?.priority?.name || 'Medium',
    dueDate: issue.fields?.duedate || null,
    issueType: issue.fields?.issuetype?.name || 'Task',
    assignee: issue.fields?.assignee?.displayName || 'Unassigned',
    assigneeAccountId: issue.fields?.assignee?.accountId || null,
    labels: issue.fields?.labels || [],
    epicKey: issue.fields?.parent?.key || null,
    epicSummary: issue.fields?.parent?.fields?.summary || null,
    updated: issue.fields?.updated || null,
    created: issue.fields?.created || null,
    issueLinks: (issue.fields?.issuelinks || []).map((link) => ({
      id: link.id,
      type: link.type?.name || 'Relates',
      inward: link.type?.inward || 'relates to',
      outward: link.type?.outward || 'relates to',
      inwardIssue: link.inwardIssue
        ? {
            key: link.inwardIssue.key,
            summary: link.inwardIssue.fields?.summary || '',
            status: link.inwardIssue.fields?.status?.name || 'Unknown'
          }
        : null,
      outwardIssue: link.outwardIssue
        ? {
            key: link.outwardIssue.key,
            summary: link.outwardIssue.fields?.summary || '',
            status: link.outwardIssue.fields?.status?.name || 'Unknown'
          }
        : null
    })),
    source: 'jira-live'
  }));

  return { ok: true, status: result.status, issues };
}

/**
 * Create a Jira task (only invoked after explicit user confirmation).
 */
export async function createJiraIssue({
  projectKey,
  summary,
  description,
  priority = 'High',
  issueType = 'Task',
  labels = ['projectpulse-ai', 'risk-remediation']
}) {
  const safeKey = sanitizeProjectKey(projectKey);
  if (!safeKey || !summary) {
    return {
      ok: false,
      status: 400,
      error: 'projectKey and summary are required to create a Jira issue.'
    };
  }

  const payload = {
    fields: {
      project: { key: safeKey },
      summary: String(summary).slice(0, 250),
      description: buildAdfDescription(description),
      issuetype: { name: issueType },
      labels
    }
  };

  if (priority) {
    payload.fields.priority = { name: priority };
  }

  return requestJiraSmart(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
}
