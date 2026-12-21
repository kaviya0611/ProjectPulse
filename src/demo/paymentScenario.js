/**
 * Clearly labeled DEMO DATA fixture for the end-to-end Payment API PR demonstration workflow.
 * Never presented as live Jira, Confluence, or Bitbucket records.
 */
export function getDemoScenarioData(referenceDate = new Date()) {
  const isoDaysOffset = (days) => {
    const d = new Date(referenceDate.getTime() + days * 86400000);
    return d.toISOString().slice(0, 10);
  };

  const project = {
    id: 'demo-proj-pay',
    key: 'PAY',
    name: 'Payments Platform (DEMO DATA)',
    projectTypeKey: 'software',
    isDemo: true
  };

  const issues = [
    {
      id: 'demo-101',
      key: 'PAY-101',
      summary: 'Refactor Payment Gateway v2 response payload structure',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      priority: 'Highest',
      dueDate: isoDaysOffset(-2), // overdue
      issueType: 'Story',
      assignee: 'Aarav Mehta',
      labels: ['payment-api', 'breaking-risk'],
      epicKey: 'PAY-100',
      epicSummary: 'Payment Gateway Modernization',
      updated: referenceDate.toISOString(),
      issueLinks: [
        {
          id: 'link-1',
          type: 'Blocks',
          inward: 'is blocked by',
          outward: 'blocks',
          outwardIssue: {
            key: 'PAY-104',
            summary: 'Update Checkout UI to consume Payment Gateway v2 response',
            status: 'To Do'
          },
          inwardIssue: null
        },
        {
          id: 'link-2',
          type: 'Blocks',
          inward: 'is blocked by',
          outward: 'blocks',
          outwardIssue: {
            key: 'PAY-105',
            summary: 'Reconcile Invoice Webhook consumer with Payment API schema',
            status: 'To Do'
          },
          inwardIssue: null
        }
      ],
      source: 'demo-data'
    },
    {
      id: 'demo-104',
      key: 'PAY-104',
      summary: 'Update Checkout UI to consume Payment Gateway v2 response',
      status: 'To Do',
      statusCategory: 'new',
      priority: 'High',
      dueDate: isoDaysOffset(3),
      issueType: 'Task',
      assignee: 'Priya Nair',
      labels: ['checkout', 'frontend'],
      epicKey: 'PAY-100',
      epicSummary: 'Payment Gateway Modernization',
      updated: referenceDate.toISOString(),
      issueLinks: [
        {
          id: 'link-1-in',
          type: 'Blocks',
          inward: 'is blocked by',
          outward: 'blocks',
          inwardIssue: {
            key: 'PAY-101',
            summary: 'Refactor Payment Gateway v2 response payload structure',
            status: 'In Progress'
          },
          outwardIssue: null
        }
      ],
      source: 'demo-data'
    },
    {
      id: 'demo-105',
      key: 'PAY-105',
      summary: 'Reconcile Invoice Webhook consumer with Payment API schema',
      status: 'To Do',
      statusCategory: 'new',
      priority: 'High',
      dueDate: isoDaysOffset(5),
      issueType: 'Task',
      assignee: 'Liam Chen',
      labels: ['billing', 'webhooks'],
      epicKey: 'PAY-100',
      epicSummary: 'Payment Gateway Modernization',
      updated: referenceDate.toISOString(),
      issueLinks: [],
      source: 'demo-data'
    },
    {
      id: 'demo-108',
      key: 'PAY-108',
      summary: 'Enforce OAuth2 bearer authentication on all Payment API endpoints',
      status: 'Done',
      statusCategory: 'done',
      priority: 'Highest',
      dueDate: isoDaysOffset(-5),
      issueType: 'Task',
      assignee: 'Sofia Garcia',
      labels: ['security', 'auth', 'payment-api'],
      epicKey: 'PAY-100',
      epicSummary: 'Payment Gateway Modernization',
      updated: referenceDate.toISOString(),
      issueLinks: [],
      source: 'demo-data'
    }
  ];

  const pages = [
    {
      id: 'demo-conf-1',
      title: 'ADR-014: Payment API v2 Response Contract & Backward Compatibility',
      spaceId: 'demo-space-arch',
      status: 'current',
      version: 4,
      updatedAt: isoDaysOffset(-10),
      webUrl: '/wiki/spaces/ARCH/pages/demo-conf-1',
      excerpt:
        'Decision: The Payment API v2 response MUST preserve top-level transactionId, currency, and amountCents fields until Q3 deprecation. Breaking field renames require versioned /v3 endpoints and PAY-104/PAY-105 sign-off.',
      fullText:
        'ADR-014: Payment API v2 Response Contract & Backward Compatibility.\n' +
        'Decision: The Payment API v2 response MUST preserve top-level transactionId, currency, and amountCents fields until Q3 deprecation.\n' +
        'Requirement: Any change to the Payment API response format must update Checkout UI (PAY-104) and Invoice Webhook consumer (PAY-105) before merge.\n' +
        'Related Jira: PAY-101, PAY-104, PAY-105.',
      source: 'demo-data'
    },
    {
      id: 'demo-conf-2',
      title: 'SEC-009: Payment API Authentication & Token Validation Standard',
      spaceId: 'demo-space-arch',
      status: 'current',
      version: 2,
      updatedAt: isoDaysOffset(-14),
      webUrl: '/wiki/spaces/ARCH/pages/demo-conf-2',
      excerpt:
        'Decision: All payment API requests MUST support OAuth2 bearer authentication and reject unauthenticated requests with HTTP 401. Related Jira: PAY-108.',
      fullText:
        'SEC-009: Payment API Authentication & Token Validation Standard.\n' +
        'Decision: All payment API requests MUST support OAuth2 bearer authentication and reject unauthenticated requests with HTTP 401.\n' +
        'Related Jira: PAY-108.',
      source: 'demo-data'
    },
    {
      id: 'demo-conf-3',
      title: 'REQ-022: Payment API Idempotency Key Audit Logging',
      spaceId: 'demo-space-arch',
      status: 'current',
      version: 1,
      updatedAt: isoDaysOffset(-7),
      webUrl: '/wiki/spaces/ARCH/pages/demo-conf-3',
      excerpt:
        'Requirement: All payment mutation endpoints MUST persist idempotency keys in the audit ledger for 30 days.',
      fullText:
        'REQ-022: Payment API Idempotency Key Audit Logging.\n' +
        'Requirement: All payment mutation endpoints MUST persist idempotency keys in the audit ledger for 30 days.',
      source: 'demo-data'
    }
  ];

  const pullRequests = [
    {
      id: 'PR-412',
      numericId: 412,
      title: 'PAY-101: Normalize payment API response format to nested data.settlement object',
      description:
        'Refactors /v2/payments/charge response format: replaces top-level amountCents and transactionId with nested data.settlement.amount and data.id. Updates unit tests for PAY-101.',
      state: 'OPEN',
      author: 'Aarav Mehta',
      sourceBranch: 'feature/PAY-101-payment-response-v2',
      destinationBranch: 'main',
      repository: 'acme-fintech/payment-gateway-service',
      changedFiles: [
        'src/api/v2/paymentResponseSerializer.js',
        'src/controllers/chargeController.js',
        'tests/paymentResponse.test.js'
      ],
      linkedIssueKeys: ['PAY-101'],
      updatedOn: referenceDate.toISOString(),
      url: 'https://bitbucket.org/acme-fintech/payment-gateway-service/pull-requests/412',
      source: 'demo-data'
    },
    {
      id: 'PR-398',
      numericId: 398,
      title: 'PAY-108: Add OAuth2 JWT middleware to payment routes',
      description:
        'Implements OAuth2 bearer token verification middleware for all /v2/payments/* routes per SEC-009.',
      state: 'MERGED',
      author: 'Sofia Garcia',
      sourceBranch: 'security/PAY-108-oauth2-middleware',
      destinationBranch: 'main',
      repository: 'acme-fintech/payment-gateway-service',
      changedFiles: [
        'src/middleware/oauth2Auth.js',
        'src/routes/paymentRoutes.js'
      ],
      linkedIssueKeys: ['PAY-108'],
      updatedOn: isoDaysOffset(-4),
      url: 'https://bitbucket.org/acme-fintech/payment-gateway-service/pull-requests/398',
      source: 'demo-data'
    }
  ];

  return {
    isDemo: true,
    projects: [project],
    issues,
    pages,
    pullRequests
  };
}
