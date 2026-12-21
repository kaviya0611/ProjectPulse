export const DEFAULT_RISK_WEIGHTS = {
  dependency: 30,
  deadline: 25,
  technicalChange: 20,
  requirementCoverage: 15,
  decisionConflict: 10
};

export function classifyRiskSeverity(score) {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
}

function isDoneStatus(statusCategory, statusName = '') {
  if (statusCategory === 'done') return true;
  return /^(done|closed|resolved|complete|completed)$/i.test(String(statusName).trim());
}

/**
 * Deterministic, configurable 0-100 risk-scoring engine.
 * Heuristic indicators only — never fabricates unsupported risk claims.
 */
export function calculateProjectRisks({
  projectKey = 'PROJECT',
  issues = [],
  decisions = [],
  impactReports = [],
  verifications = [],
  weights = DEFAULT_RISK_WEIGHTS,
  now = new Date()
}) {
  const analyzedAt = now.toISOString();
  const w = { ...DEFAULT_RISK_WEIGHTS, ...weights };
  const risks = [];

  // 1. Dependency Risk (default max 30)
  const blockingPairs = [];
  const openIssues = issues.filter((i) => !isDoneStatus(i.statusCategory, i.status));

  for (const issue of openIssues) {
    for (const link of issue.issueLinks || []) {
      const isBlockingLink = /block/i.test(link.outward || link.type || '');
      if (isBlockingLink && link.outwardIssue?.key) {
        blockingPairs.push({
          blocker: issue.key,
          blockerStatus: issue.status,
          blocked: link.outwardIssue.key,
          blockedSummary: link.outwardIssue.summary
        });
      }
    }
  }

  const dependencyScore = Math.min(w.dependency, blockingPairs.length * 15);
  if (blockingPairs.length > 0) {
    risks.push({
      id: `risk-dep-${projectKey}`,
      title: `${blockingPairs.length} Unresolved Blocking Dependency Chain(s)`,
      category: 'Dependency Risk',
      score: dependencyScore,
      maxScore: w.dependency,
      severity: classifyRiskSeverity(Math.round((dependencyScore / Math.max(w.dependency, 1)) * 100)),
      explanation: `Detected ${blockingPairs.length} open blocking relationship(s): ${blockingPairs
        .map((p) => `${p.blocker} (${p.blockerStatus}) blocks ${p.blocked}`)
        .join('; ')}.`,
      supportingEvidence: blockingPairs.map((p) => ({
        source: 'Jira Issue Link',
        id: `${p.blocker} -> ${p.blocked}`,
        title: `${p.blocker} blocks ${p.blocked}`,
        detail: p.blockedSummary
      })),
      relatedIssues: [...new Set(blockingPairs.flatMap((p) => [p.blocker, p.blocked]))],
      affectedProject: projectKey,
      recommendedAction: `Prioritize resolving ${blockingPairs[0].blocker} or decouple ${blockingPairs[0].blocked} to unblock downstream delivery.`,
      analyzedAt
    });
  }

  // 2. Deadline Risk (default max 25)
  const todayStr = now.toISOString().slice(0, 10);
  const overdueHighPriority = openIssues.filter((i) => {
    if (!i.dueDate) return false;
    const isHigh = /highest|critical|high/i.test(i.priority || '');
    return i.dueDate < todayStr && isHigh;
  });

  const upcomingSoon = openIssues.filter((i) => {
    if (!i.dueDate) return false;
    const diffDays = (new Date(i.dueDate).getTime() - now.getTime()) / 86400000;
    return diffDays >= 0 && diffDays <= 5;
  });

  const deadlineScore = Math.min(
    w.deadline,
    overdueHighPriority.length * 15 + upcomingSoon.length * 5
  );

  if (overdueHighPriority.length > 0 || upcomingSoon.length > 0) {
    const affected = [...overdueHighPriority, ...upcomingSoon];
    risks.push({
      id: `risk-deadline-${projectKey}`,
      title: overdueHighPriority.length
        ? `${overdueHighPriority.length} Overdue High-Priority Issue(s)`
        : `${upcomingSoon.length} Issue(s) Due Within 5 Days`,
      category: 'Deadline Risk',
      score: deadlineScore,
      maxScore: w.deadline,
      severity: classifyRiskSeverity(Math.round((deadlineScore / Math.max(w.deadline, 1)) * 100)),
      explanation: `${overdueHighPriority.length} high-priority open issue(s) are past their due date and ${upcomingSoon.length} issue(s) are due within 5 days.`,
      supportingEvidence: affected.map((i) => ({
        source: 'Jira Due Date',
        id: i.key,
        title: `${i.key}: ${i.summary}`,
        detail: `Priority: ${i.priority}, Due: ${i.dueDate}, Status: ${i.status}`
      })),
      relatedIssues: affected.map((i) => i.key),
      affectedProject: projectKey,
      recommendedAction: `Review delivery schedule for ${affected[0].key} and reassign or adjust sprint commitments.`,
      analyzedAt
    });
  }

  // 3. Technical Change Risk (default max 20)
  const riskyImpacts = impactReports.filter((r) => r.potentialRisks?.length > 0);
  const technicalChangeScore = Math.min(w.technicalChange, riskyImpacts.length * 15);
  if (riskyImpacts.length > 0) {
    const primary = riskyImpacts[0];
    risks.push({
      id: `risk-change-${projectKey}`,
      title: `Pull Request ${primary.pullRequestId} Impacts Documented Contract / Dependencies`,
      category: 'Technical Change Risk',
      score: technicalChangeScore,
      maxScore: w.technicalChange,
      severity: classifyRiskSeverity(
        Math.round((technicalChangeScore / Math.max(w.technicalChange, 1)) * 100)
      ),
      explanation: primary.changeSummary,
      supportingEvidence: primary.evidenceSources || [],
      relatedIssues: primary.affectedIssues?.map((i) => i.key) || [],
      affectedProject: projectKey,
      recommendedAction: primary.recommendedNextSteps?.[0] || 'Review PR against documented contract.',
      analyzedAt
    });
  }

  // 4. Requirement Coverage Risk (default max 15)
  const unverified = verifications.filter(
    (v) => v.status === 'NOT VERIFIED' || v.status === 'PARTIALLY VERIFIED'
  );
  const requirementCoverageScore = Math.min(w.requirementCoverage, unverified.length * 8);
  if (unverified.length > 0) {
    risks.push({
      id: `risk-coverage-${projectKey}`,
      title: `${unverified.length} Decision(s)/Requirement(s) Lack Complete Implementation Evidence`,
      category: 'Requirement Coverage Risk',
      score: requirementCoverageScore,
      maxScore: w.requirementCoverage,
      severity: classifyRiskSeverity(
        Math.round((requirementCoverageScore / Math.max(w.requirementCoverage, 1)) * 100)
      ),
      explanation: `Found ${unverified.length} Confluence decision(s) without complete implementation verification: ${unverified
        .map((u) => `${u.pageTitle} (${u.status})`)
        .join('; ')}.`,
      supportingEvidence: unverified.map((u) => ({
        source: 'Confluence Decision',
        id: u.pageId,
        title: u.pageTitle,
        detail: `Status: ${u.status}. ${u.evidenceLimitations}`
      })),
      relatedIssues: [...new Set(unverified.flatMap((u) => u.relatedIssueKeys || []))],
      affectedProject: projectKey,
      recommendedAction: `Link implementation Jira tasks and verification evidence to ${unverified[0].pageTitle}.`,
      analyzedAt
    });
  }

  // 5. Decision Conflict Risk (default max 10)
  const conflicting = verifications.filter((v) => v.status === 'CONFLICTING');
  const decisionConflictScore = Math.min(w.decisionConflict, conflicting.length * 10);
  if (conflicting.length > 0) {
    const first = conflicting[0];
    risks.push({
      id: `risk-conflict-${projectKey}`,
      title: `Potential Conflict With Documented Decision: ${first.pageTitle}`,
      category: 'Decision Conflict Risk',
      score: decisionConflictScore,
      maxScore: w.decisionConflict,
      severity: classifyRiskSeverity(
        Math.round((decisionConflictScore / Math.max(w.decisionConflict, 1)) * 100)
      ),
      explanation: first.summary,
      supportingEvidence: [
        ...(first.conflictingEvidence || []),
        ...(first.supportingEvidence || [])
      ],
      relatedIssues: first.relatedIssueKeys || [],
      affectedProject: projectKey,
      recommendedAction: `Create a Jira alignment task and confirm whether ${first.pageTitle} or the PR implementation should be updated.`,
      analyzedAt
    });
  }

  const totalScore = Math.min(
    100,
    dependencyScore +
      deadlineScore +
      technicalChangeScore +
      requirementCoverageScore +
      decisionConflictScore
  );

  const overallSeverity = classifyRiskSeverity(totalScore);
  const projectHealthScore = Math.max(0, 100 - totalScore);

  return {
    projectKey,
    totalScore,
    projectHealthScore,
    overallSeverity,
    analyzedAt,
    weights: w,
    factors: [
      { key: 'dependency', label: 'Dependency Risk', score: dependencyScore, max: w.dependency },
      { key: 'deadline', label: 'Deadline Risk', score: deadlineScore, max: w.deadline },
      { key: 'technicalChange', label: 'Technical Change Risk', score: technicalChangeScore, max: w.technicalChange },
      { key: 'requirementCoverage', label: 'Requirement Coverage Risk', score: requirementCoverageScore, max: w.requirementCoverage },
      { key: 'decisionConflict', label: 'Decision Conflict Risk', score: decisionConflictScore, max: w.decisionConflict }
    ],
    risks: risks.sort((a, b) => b.score - a.score)
  };
}
