import test from 'node:test';
import assert from 'node:assert/strict';
import { getDemoScenarioData } from '../src/demo/paymentScenario.js';
import { extractDecisionsFromPages } from '../src/engines/contextEngine.js';
import { analyzePullRequestImpact } from '../src/engines/impactEngine.js';

test('PR-412 impact analysis separates detected facts from inferred impacts', () => {
  const demo = getDemoScenarioData(new Date('2026-12-21T00:00:00Z'));
  const decisions = extractDecisionsFromPages(demo.pages);
  const pr412 = demo.pullRequests.find((p) => p.id === 'PR-412');

  const report = analyzePullRequestImpact({
    pr: pr412,
    issues: demo.issues,
    decisions
  });

  assert.equal(report.pullRequestId, 'PR-412');
  assert.ok(report.detectedFacts.some((f) => f.includes('PAY-101')));
  assert.ok(report.affectedIssues.some((i) => i.key === 'PAY-104'));
  assert.ok(report.affectedIssues.some((i) => i.key === 'PAY-105'));
  assert.ok(report.inferredImpacts.length > 0);
  assert.equal(report.potentialRisks[0].confirmedBreakingChange, false);
});
