const JIRA_KEY_REGEX = /\b[A-Z][A-Z0-9]+-\d+\b/g;

const DECISION_KEYWORDS = [
  'decision:',
  'requirement:',
  'must ',
  'shall ',
  'required',
  'contract',
  'deprecated',
  'authentication',
  'backward compatibility',
  'idempotency'
];

/**
 * Extract structured architectural decisions and requirements from Confluence pages.
 */
export function extractDecisionsFromPages(pages = []) {
  const decisions = [];

  for (const page of pages) {
    const text = page.fullText || page.excerpt || '';
    const lines = text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);

    const linkedIssueKeys = [...new Set(text.match(JIRA_KEY_REGEX) || [])];

    const matchingStatements = lines.filter((line) => {
      const lower = line.toLowerCase();
      return DECISION_KEYWORDS.some((kw) => lower.includes(kw));
    });

    if (matchingStatements.length === 0 && !/adr|decision|req|spec|contract/i.test(page.title)) {
      continue;
    }

    const statement =
      matchingStatements[0] ||
      lines[0] ||
      page.title;

    const domainTags = [];
    const combinedLower = `${page.title} ${text}`.toLowerCase();
    if (/payment|charge|settlement|currency|amount/.test(combinedLower)) domainTags.push('payment-api');
    if (/auth|oauth|token|security|401/.test(combinedLower)) domainTags.push('authentication');
    if (/webhook|invoice|checkout/.test(combinedLower)) domainTags.push('downstream-consumers');
    if (/idempotency|audit|ledger/.test(combinedLower)) domainTags.push('auditability');

    decisions.push({
      id: `dec-${page.id}`,
      pageId: page.id,
      pageTitle: page.title,
      webUrl: page.webUrl || '',
      statement: statement.slice(0, 320),
      fullContext: text.slice(0, 800),
      linkedIssueKeys,
      domainTags,
      updatedAt: page.updatedAt || null,
      source: page.source || 'confluence-live'
    });
  }

  return decisions;
}

/**
 * Build a unified dependency graph across Projects, Jira Issues, Pull Requests, and Confluence Decisions.
 */
export function buildDependencyGraph({
  projectKey = 'PROJECT',
  issues = [],
  pullRequests = [],
  decisions = []
}) {
  const nodes = [];
  const edges = [];
  const nodeIds = new Set();

  const addNode = (node) => {
    if (!nodeIds.has(node.id)) {
      nodeIds.add(node.id);
      nodes.push(node);
    }
  };

  addNode({
    id: `project-${projectKey}`,
    type: 'project',
    label: projectKey,
    subtitle: 'Jira Project',
    status: 'Active',
    meta: { projectKey }
  });

  for (const issue of issues) {
    const isBlocked = (issue.issueLinks || []).some(
      (l) => l.inwardIssue && /block/i.test(l.inward || l.type)
    );
    const isBlocking = (issue.issueLinks || []).some(
      (l) => l.outwardIssue && /block/i.test(l.outward || l.type)
    );

    addNode({
      id: issue.key,
      type: 'issue',
      label: issue.key,
      subtitle: issue.summary,
      status: issue.status,
      priority: issue.priority,
      isBlocked,
      isBlocking,
      meta: issue
    });

    edges.push({
      id: `e-proj-${issue.key}`,
      source: `project-${projectKey}`,
      target: issue.key,
      relation: 'contains'
    });

    for (const link of issue.issueLinks || []) {
      if (link.outwardIssue?.key) {
        edges.push({
          id: `e-${issue.key}-out-${link.outwardIssue.key}`,
          source: issue.key,
          target: link.outwardIssue.key,
          relation: link.outward || 'blocks'
        });
      }
      if (link.inwardIssue?.key) {
        edges.push({
          id: `e-${link.inwardIssue.key}-in-${issue.key}`,
          source: link.inwardIssue.key,
          target: issue.key,
          relation: link.outward || 'blocks'
        });
      }
    }
  }

  for (const pr of pullRequests) {
    addNode({
      id: pr.id,
      type: 'pullRequest',
      label: pr.id,
      subtitle: pr.title,
      status: pr.state,
      meta: pr
    });

    for (const key of pr.linkedIssueKeys || []) {
      if (nodeIds.has(key)) {
        edges.push({
          id: `e-${pr.id}-${key}`,
          source: pr.id,
          target: key,
          relation: 'implements'
        });
      }
    }
  }

  for (const dec of decisions) {
    addNode({
      id: dec.id,
      type: 'decision',
      label: dec.pageTitle.split(':')[0],
      subtitle: dec.pageTitle,
      status: 'Documented',
      meta: dec
    });

    for (const key of dec.linkedIssueKeys || []) {
      if (nodeIds.has(key)) {
        edges.push({
          id: `e-${dec.id}-${key}`,
          source: dec.id,
          target: key,
          relation: 'governs'
        });
      }
    }
  }

  // Deduplicate edges by id
  const uniqueEdges = [];
  const edgeIds = new Set();
  for (const edge of edges) {
    if (!edgeIds.has(edge.id)) {
      edgeIds.add(edge.id);
      uniqueEdges.push(edge);
    }
  }

  return { nodes, edges: uniqueEdges };
}
