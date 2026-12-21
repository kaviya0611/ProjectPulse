/**
 * Decision-to-Implementation Verification Engine.
 * Evaluates Confluence decisions against Jira issues, Bitbucket PRs, and impact reports.
 * Statuses: VERIFIED | PARTIALLY VERIFIED | NOT VERIFIED | CONFLICTING
 */
export function verifyDecisions({
  decisions = [],
  issues = [],
  pullRequests = [],
  impactReports = []
}) {
  const issueMap = new Map(issues.map((i) => [i.key, i]));

  return decisions.map((decision) => {
    const relatedIssues = (decision.linkedIssueKeys || [])
      .map((k) => issueMap.get(k))
      .filter(Boolean);

    const relatedIssueKeys = [
      ...new Set([
        ...(decision.linkedIssueKeys || []),
        ...relatedIssues.map((i) => i.key)
      ])
    ];

    const relatedPrs = pullRequests.filter((pr) => {
      const keyOverlap = (pr.linkedIssueKeys || []).some((k) =>
        relatedIssueKeys.includes(k)
      );
      const textOverlap =
        decision.domainTags.includes('authentication') &&
        /auth|oauth|token/i.test(`${pr.title} ${pr.description}`);
      return keyOverlap || textOverlap;
    });

    const conflictingReports = impactReports.filter(
      (rep) =>
        rep.relatedRequirements?.some((r) => r.id === decision.id) &&
        rep.potentialRisks?.some((risk) => /conflict|divergence/i.test(risk.reason))
    );

    const supportingEvidence = [];
    const conflictingEvidence = [];

    for (const issue of relatedIssues) {
      supportingEvidence.push({
        source: issue.source === 'demo-data' ? 'Jira Issue (DEMO DATA)' : 'Jira Issue',
        id: issue.key,
        title: `${issue.key}: ${issue.summary}`,
        detail: `Status: ${issue.status}, Priority: ${issue.priority}`
      });
    }

    for (const pr of relatedPrs) {
      supportingEvidence.push({
        source: pr.source === 'demo-data' ? 'Bitbucket PR (DEMO DATA)' : 'Bitbucket PR',
        id: pr.id,
        title: pr.title,
        detail: `State: ${pr.state}, Branch: ${pr.sourceBranch}`
      });
    }

    for (const rep of conflictingReports) {
      conflictingEvidence.push({
        source: 'Change Impact Analysis',
        id: rep.pullRequestId,
        title: `PR ${rep.pullRequestId}: ${rep.title}`,
        detail: rep.inferredImpacts?.[0] || 'Potential contract conflict detected.'
      });
    }

    let status = 'NOT VERIFIED';
    let summary = '';
    let evidenceLimitations = '';

    if (conflictingEvidence.length > 0) {
      status = 'CONFLICTING';
      summary = `Available pull request evidence (${conflictingReports
        .map((r) => r.pullRequestId)
        .join(', ')}) appears to conflict with '${decision.pageTitle}'.`;
      evidenceLimitations =
        'Conflict is inferred from PR description/metadata against documented contract text; manual code review is required to confirm.';
    } else if (relatedIssues.length === 0 && relatedPrs.length === 0) {
      status = 'NOT VERIFIED';
      summary = `No linked Jira implementation tasks or Bitbucket pull requests were found for '${decision.pageTitle}'.`;
      evidenceLimitations =
        'Absence of linked artifacts does not prove the feature is unimplemented; it means traceability links are missing.';
    } else {
      const allIssuesDone =
        relatedIssues.length > 0 &&
        relatedIssues.every(
          (i) => i.statusCategory === 'done' || /^(done|closed|resolved)$/i.test(i.status)
        );
      const hasMergedPr = relatedPrs.some((pr) => /merged/i.test(pr.state));

      if (allIssuesDone && hasMergedPr) {
        status = 'VERIFIED';
        summary = `Linked Jira task(s) (${relatedIssues
          .map((i) => i.key)
          .join(', ')}) are complete and associated PR (${relatedPrs
          .map((p) => p.id)
          .join(', ')}) is merged.`;
        evidenceLimitations =
          'Verification reflects Jira completion and PR merge metadata; it does not independently prove runtime security or test pass status.';
      } else {
        status = 'PARTIALLY VERIFIED';
        summary = `Found ${relatedIssues.length} related Jira task(s) and ${relatedPrs.length} pull request(s), but implementation/completion evidence is incomplete.`;
        evidenceLimitations =
          'Some linked Jira tasks are still open or lack a merged pull request.';
      }
    }

    return {
      id: `ver-${decision.id}`,
      decisionId: decision.id,
      pageId: decision.pageId,
      pageTitle: decision.pageTitle,
      webUrl: decision.webUrl,
      statement: decision.statement,
      status,
      summary,
      evidenceLimitations,
      relatedIssueKeys,
      relatedIssues,
      relatedPullRequests: relatedPrs,
      supportingEvidence,
      conflictingEvidence,
      source: decision.source
    };
  });
}
