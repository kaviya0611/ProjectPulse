/**
 * Intelligent Change Impact Analysis Engine.
 * Clearly separates DETECTED FACTS from INFERRED IMPACTS.
 * Never claims a breaking change is confirmed without explicit technical evidence.
 */
export function analyzePullRequestImpact({
  pr,
  issues = [],
  decisions = []
}) {
  const issueMap = new Map(issues.map((i) => [i.key, i]));
  const prText = `${pr.title || ''} ${pr.description || ''} ${(pr.changedFiles || []).join(' ')}`.toLowerCase();

  // 1. Detected Facts: Directly linked Jira tasks
  const directIssues = (pr.linkedIssueKeys || [])
    .map((key) => issueMap.get(key))
    .filter(Boolean);

  // 2. Detected Facts: Dependent downstream/upstream Jira tasks via issueLinks
  const dependentIssuesMap = new Map();
  for (const issue of directIssues) {
    for (const link of issue.issueLinks || []) {
      const targetKey = link.outwardIssue?.key || link.inwardIssue?.key;
      if (targetKey && !directIssues.some((d) => d.key === targetKey)) {
        const resolved = issueMap.get(targetKey) || {
          key: targetKey,
          summary: link.outwardIssue?.summary || link.inwardIssue?.summary || 'Linked issue',
          status: link.outwardIssue?.status || link.inwardIssue?.status || 'Unknown',
          priority: 'Unknown'
        };
        dependentIssuesMap.set(targetKey, {
          ...resolved,
          linkRelation: link.outwardIssue ? link.outward : link.inward
        });
      }
    }
  }
  const dependentIssues = [...dependentIssuesMap.values()];

  // 3. Related Confluence decisions/requirements
  const relatedRequirements = decisions.filter((dec) => {
    const mentionsDirectKey = dec.linkedIssueKeys.some((k) =>
      (pr.linkedIssueKeys || []).includes(k)
    );
    const mentionsDependentKey = dec.linkedIssueKeys.some((k) =>
      dependentIssues.some((d) => d.key === k)
    );
    const decLower = dec.fullContext.toLowerCase();
    const responseMatch =
      /response format|payload|schema|settlement|amountcents|transactionid/.test(prText) &&
      /response|payload|schema|backward compatibility|contract/.test(decLower);
    const authMatch =
      /auth|oauth|jwt|token/.test(prText) &&
      /auth|oauth|jwt|token/.test(decLower);
    return mentionsDirectKey || mentionsDependentKey || responseMatch || authMatch;
  });

  // 4. Detect potential contract/schema conflict signals
  const mentionsResponseOrContractChange =
    /response format|payload|nested|replaces|renames|breaking|schema/i.test(
      `${pr.title || ''} ${pr.description || ''}`
    );

  const contractDecision = relatedRequirements.find((r) =>
    /preserve|backward compatibility|response|contract/i.test(r.fullContext)
  );

  const detectedFacts = [
    `Pull Request ${pr.id} (${pr.state}) targets branch '${pr.destinationBranch}' from '${pr.sourceBranch}'.`,
    pr.linkedIssueKeys?.length
      ? `Explicitly references Jira issue(s): ${pr.linkedIssueKeys.join(', ')}.`
      : 'No explicit Jira issue key was found in the PR title, description, or branch name.',
    pr.changedFiles?.length
      ? `Changed files metadata (${pr.changedFiles.length}): ${pr.changedFiles.join(', ')}.`
      : 'Changed file diffstat metadata was not available in this payload.',
    ...relatedRequirements.map(
      (req) => `Matched Confluence document '${req.pageTitle}' (${req.pageId}).`
    )
  ];

  const inferredImpacts = [];
  const potentialRisks = [];

  if (dependentIssues.length > 0) {
    inferredImpacts.push(
      `Downstream Jira task(s) ${dependentIssues
        .map((d) => `${d.key} (${d.status})`)
        .join(', ')} are linked as blocked/dependent on ${pr.linkedIssueKeys.join(', ')} and may require updates before release.`
    );
  }

  if (mentionsResponseOrContractChange && contractDecision) {
    inferredImpacts.push(
      `PR description indicates a response payload/format change while '${contractDecision.pageTitle}' documents field preservation/compatibility requirements. Potential contract conflict requires engineering review.`
    );
    potentialRisks.push({
      level: 'High',
      reason: `Potential API contract divergence against ${contractDecision.pageTitle}`,
      confirmedBreakingChange: false
    });
  } else if (mentionsResponseOrContractChange) {
    potentialRisks.push({
      level: 'Medium',
      reason: 'PR metadata indicates payload/schema modification; verify downstream consumers.',
      confirmedBreakingChange: false
    });
  }

  const affectedComponents = [
    ...new Set(
      (pr.changedFiles || []).map((f) => {
        const parts = f.split('/');
        return parts.length > 1 ? parts.slice(0, 2).join('/') : f;
      })
    )
  ];

  const evidenceSources = [
    {
      source: pr.source === 'demo-data' ? 'Bitbucket PR (DEMO DATA)' : 'Bitbucket PR',
      id: pr.id,
      title: pr.title,
      detail: `Branch: ${pr.sourceBranch} -> ${pr.destinationBranch}`
    },
    ...directIssues.map((i) => ({
      source: i.source === 'demo-data' ? 'Jira Issue (DEMO DATA)' : 'Jira Issue',
      id: i.key,
      title: `${i.key}: ${i.summary}`,
      detail: `Status: ${i.status}, Priority: ${i.priority}`
    })),
    ...relatedRequirements.map((r) => ({
      source: r.source === 'demo-data' ? 'Confluence (DEMO DATA)' : 'Confluence',
      id: r.pageId,
      title: r.pageTitle,
      detail: r.statement
    }))
  ];

  const recommendedNextSteps = [];
  if (mentionsResponseOrContractChange && contractDecision) {
    recommendedNextSteps.push(
      `Create a Jira risk/alignment task to verify ${pr.id} against '${contractDecision.pageTitle}' before merging.`
    );
  }
  if (dependentIssues.length > 0) {
    recommendedNextSteps.push(
      `Notify owners of dependent tasks (${dependentIssues.map((d) => d.key).join(', ')}) to validate compatibility.`
    );
  }
  if (recommendedNextSteps.length === 0) {
    recommendedNextSteps.push(`Review ${pr.id} alongside linked Jira task(s) and confirm test coverage.`);
  }

  return {
    pullRequestId: pr.id,
    title: pr.title,
    state: pr.state,
    author: pr.author,
    repository: pr.repository,
    url: pr.url,
    source: pr.source,
    updatedOn: pr.updatedOn,
    changeSummary:
      potentialRisks.length > 0
        ? `${pr.id} modifies ${affectedComponents.join(', ') || 'service code'} and may impact ${dependentIssues.length} dependent Jira task(s) and ${relatedRequirements.length} Confluence requirement(s).`
        : `${pr.id} is linked to ${directIssues.length} Jira task(s) with ${dependentIssues.length} dependent issue(s).`,
    affectedComponents,
    relatedRequirements,
    affectedIssues: [...directIssues, ...dependentIssues],
    potentialRisks,
    detectedFacts,
    inferredImpacts,
    evidenceSources,
    recommendedNextSteps
  };
}
