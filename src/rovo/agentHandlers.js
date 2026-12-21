import { buildProjectIntelligence } from '../orchestrator.js';
import { createJiraIssue } from '../integrations/jiraClient.js';
import { appendAuditLog } from '../storage/pulseStore.js';

export async function handleGetProjectHealth(payload = {}, context = {}) {
  const intel = await buildProjectIntelligence({
    projectKey: payload.projectKey,
    context
  });

  const openIssues = intel.issues.filter((i) => i.statusCategory !== 'done');
  const blockedTasks = intel.issues.filter((i) =>
    (i.issueLinks || []).some((l) => l.inwardIssue && /block/i.test(l.inward || l.type))
  );
  const unverifiedDecisions = intel.verifications.filter(
    (v) => v.status !== 'VERIFIED'
  );

  return {
    isDemo: intel.isDemo,
    projectKey: intel.activeProject?.key || 'N/A',
    projectName: intel.activeProject?.name || 'No Project Selected',
    projectHealthScore: intel.riskAnalysis.projectHealthScore,
    riskScore: intel.riskAnalysis.totalScore,
    overallSeverity: intel.riskAnalysis.overallSeverity,
    openIssuesCount: openIssues.length,
    blockedTasksCount: blockedTasks.length,
    unverifiedDecisionsCount: unverifiedDecisions.length,
    recentPullRequestsCount: intel.pullRequests.length,
    topRisks: intel.riskAnalysis.risks.slice(0, 3),
    integrationStatus: intel.integrationStatus
  };
}

export async function handleGetProjectRisks(payload = {}, context = {}) {
  const intel = await buildProjectIntelligence({
    projectKey: payload.projectKey,
    context
  });

  let risks = intel.riskAnalysis.risks;
  if (payload.minSeverity) {
    const order = { Low: 1, Medium: 2, High: 3, Critical: 4 };
    const threshold = order[payload.minSeverity] || 1;
    risks = risks.filter((r) => (order[r.severity] || 1) >= threshold);
  }

  return {
    isDemo: intel.isDemo,
    projectKey: intel.activeProject?.key || 'N/A',
    totalScore: intel.riskAnalysis.totalScore,
    overallSeverity: intel.riskAnalysis.overallSeverity,
    factors: intel.riskAnalysis.factors,
    risks
  };
}

export async function handleGetDependencyAnalysis(payload = {}, context = {}) {
  const intel = await buildProjectIntelligence({
    projectKey: payload.projectKey,
    context
  });

  const blockingEdges = intel.dependencyGraph.edges.filter((e) =>
    /block/i.test(e.relation)
  );

  return {
    isDemo: intel.isDemo,
    projectKey: intel.activeProject?.key || 'N/A',
    totalNodes: intel.dependencyGraph.nodes.length,
    totalEdges: intel.dependencyGraph.edges.length,
    blockingChainsCount: blockingEdges.length,
    blockingChains: blockingEdges,
    blockedIssues: intel.dependencyGraph.nodes.filter((n) => n.isBlocked)
  };
}

export async function handleAnalyzeChangeImpact(payload = {}, context = {}) {
  const intel = await buildProjectIntelligence({
    projectKey: payload.projectKey,
    context
  });

  const target = payload.pullRequestId
    ? intel.impactReports.find(
        (r) =>
          r.pullRequestId.toLowerCase() === String(payload.pullRequestId).toLowerCase()
      )
    : intel.impactReports[0];

  if (!target) {
    return {
      isDemo: intel.isDemo,
      found: false,
      message: 'No pull request impact reports are available for the selected project.'
    };
  }

  return {
    isDemo: intel.isDemo,
    found: true,
    impactReport: target
  };
}

export async function handleGetDecisionVerification(payload = {}, context = {}) {
  const intel = await buildProjectIntelligence({
    projectKey: payload.projectKey,
    context
  });

  return {
    isDemo: intel.isDemo,
    projectKey: intel.activeProject?.key || 'N/A',
    totalDecisions: intel.verifications.length,
    verifications: intel.verifications
  };
}

/**
 * Confirmation-gated Jira risk task creation.
 * Never creates a Jira issue unless confirmed === true.
 */
export async function handleCreateJiraRiskTask(payload = {}, context = {}) {
  const { projectKey, summary, description, priority = 'High', confirmed } = payload;

  if (!projectKey || !summary || !description) {
    return {
      status: 'INVALID_INPUT',
      created: false,
      message: 'projectKey, summary, and description are required.'
    };
  }

  if (confirmed !== true) {
    return {
      status: 'CONFIRMATION_REQUIRED',
      created: false,
      proposedTask: {
        projectKey,
        summary,
        description,
        priority
      },
      message:
        'User confirmation is required before creating a Jira issue. Please review the proposed task and confirm.'
    };
  }

  const intel = await buildProjectIntelligence({ projectKey, context });

  if (intel.isDemo) {
    const demoKey = `${projectKey}-${Math.floor(200 + Math.random() * 700)}`;
    const audit = await appendAuditLog({
      action: 'CREATE_JIRA_RISK_TASK',
      mode: 'DEMO DATA',
      projectKey,
      issueKey: demoKey,
      summary,
      priority,
      actor: context?.accountId || 'dashboard-user'
    });
    return {
      status: 'CREATED_DEMO',
      created: true,
      isDemo: true,
      issueKey: demoKey,
      summary,
      audit,
      message: `[DEMO DATA] Simulated Jira task ${demoKey} created and logged in audit trail.`
    };
  }

  const res = await createJiraIssue({
    projectKey,
    summary,
    description,
    priority
  });

  if (!res.ok) {
    return {
      status: 'ERROR',
      created: false,
      error: res.error,
      message: `Failed to create Jira task: ${res.error}`
    };
  }

  const audit = await appendAuditLog({
    action: 'CREATE_JIRA_RISK_TASK',
    mode: 'LIVE',
    projectKey,
    issueKey: res.data?.key,
    issueId: res.data?.id,
    summary,
    priority,
    actor: context?.accountId || 'rovo-user'
  });

  return {
    status: 'CREATED',
    created: true,
    isDemo: false,
    issueKey: res.data?.key,
    issueId: res.data?.id,
    summary,
    audit,
    message: `Created Jira task ${res.data?.key} in project ${projectKey}.`
  };
}

/**
 * In-dashboard AI Assistant conversational router backed by ProjectPulse Rovo handlers.
 */
export async function handleDashboardAgentChat({ message = '', projectKey = '' }, context = {}) {
  const q = String(message || '').toLowerCase();
  const intel = await buildProjectIntelligence({ projectKey, context });
  const activeKey = intel.activeProject?.key || 'PAY';
  const demoTag = intel.isDemo ? ' [DEMO DATA]' : '';

  if (/pull request|pr-|change|impact|payment api|format/.test(q)) {
    const impact = intel.impactReports[0];
    if (!impact) {
      return {
        answer: `No pull requests were found for project ${activeKey}.${demoTag}`,
        sources: [],
        recommendedAction: null
      };
    }
    return {
      answer:
        `### Change Impact Analysis for ${impact.pullRequestId}${demoTag}\n\n` +
        `**Detected Facts:**\n- ${impact.detectedFacts.join('\n- ')}\n\n` +
        `**Inferred Impacts:**\n- ${
          impact.inferredImpacts.length
            ? impact.inferredImpacts.join('\n- ')
            : 'No downstream impacts inferred.'
        }\n\n` +
        `**Recommended Next Step:** ${impact.recommendedNextSteps[0]}`,
      riskSeverity: impact.potentialRisks[0]?.level || 'Medium',
      sources: impact.evidenceSources,
      proposedJiraTask: {
        projectKey: activeKey,
        summary: `Verify ${impact.pullRequestId} API contract compatibility with downstream tasks`,
        description:
          `Detected Facts:\n${impact.detectedFacts.join('\n')}\n\n` +
          `Inferred Impacts:\n${impact.inferredImpacts.join('\n')}\n\n` +
          `Recommended Action:\n${impact.recommendedNextSteps.join('\n')}`,
        priority: 'Highest'
      }
    };
  }

  if (/decision|verif|confluence|adr|conflict/.test(q)) {
    const ver = intel.verifications;
    const conflicting = ver.filter((v) => v.status === 'CONFLICTING');
    const unverified = ver.filter((v) => v.status === 'NOT VERIFIED');
    return {
      answer:
        `### Decision Verification Summary (${activeKey})${demoTag}\n\n` +
        ver
          .map((v) => `- **${v.pageTitle}**: \`${v.status}\` — ${v.summary}`)
          .join('\n') +
        `\n\n**Evidence Note:** ${ver[0]?.evidenceLimitations || ''}`,
      riskSeverity: conflicting.length ? 'High' : unverified.length ? 'Medium' : 'Low',
      sources: ver.flatMap((v) => v.supportingEvidence).slice(0, 6),
      proposedJiraTask: conflicting.length
        ? {
            projectKey: activeKey,
            summary: `Resolve decision conflict for ${conflicting[0].pageTitle}`,
            description: `${conflicting[0].summary}\n\nLimitation: ${conflicting[0].evidenceLimitations}`,
            priority: 'High'
          }
        : null
    };
  }

  if (/blocker|dependenc/.test(q)) {
    const dep = await handleGetDependencyAnalysis({ projectKey: activeKey }, context);
    return {
      answer:
        `### Dependency & Blocker Analysis (${activeKey})${demoTag}\n\n` +
        `Found **${dep.blockingChainsCount}** blocking dependency edge(s) across **${dep.totalNodes}** graph nodes.\n\n` +
        (dep.blockingChains.length
          ? dep.blockingChains.map((c) => `- \`${c.source}\` ${c.relation} \`${c.target}\``).join('\n')
          : 'No active blocking chains detected.'),
      riskSeverity: dep.blockingChainsCount > 0 ? 'High' : 'Low',
      sources: dep.blockingChains.map((c) => ({
        source: 'Jira Dependency',
        id: c.source,
        title: `${c.source} -> ${c.target}`,
        detail: c.relation
      })),
      proposedJiraTask: null
    };
  }

  // Default: Project health & top risks
  const topRisks = intel.riskAnalysis.risks;
  return {
    answer:
      `### Project Health & Risk Summary (${activeKey})${demoTag}\n\n` +
      `- **Health Score:** ${intel.riskAnalysis.projectHealthScore}/100 (Risk Score: ${intel.riskAnalysis.totalScore}/100 — **${intel.riskAnalysis.overallSeverity}**)\n` +
      `- **Open Issues:** ${intel.issues.filter((i) => i.statusCategory !== 'done').length}\n` +
      `- **Unverified / Conflicting Decisions:** ${intel.verifications.filter((v) => v.status !== 'VERIFIED').length}\n\n` +
      `**Top Risks:**\n` +
      (topRisks.length
        ? topRisks
            .slice(0, 3)
            .map((r) => `- **[${r.severity}] ${r.title}** (${r.score}/${r.maxScore}): ${r.explanation}`)
            .join('\n')
        : 'No risks detected.'),
    riskSeverity: intel.riskAnalysis.overallSeverity,
    sources: topRisks.flatMap((r) => r.supportingEvidence || []).slice(0, 6),
    proposedJiraTask: topRisks[0]
      ? {
          projectKey: activeKey,
          summary: `Mitigate ${topRisks[0].category}: ${topRisks[0].title}`,
          description: `${topRisks[0].explanation}\n\nRecommended Action: ${topRisks[0].recommendedAction}`,
          priority: 'High'
        }
      : null
  };
}
