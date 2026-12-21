import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateProjectRisks, classifyRiskSeverity } from '../src/engines/riskEngine.js';
import { getDemoScenarioData } from '../src/demo/paymentScenario.js';
import { extractDecisionsFromPages } from '../src/engines/contextEngine.js';
import { analyzePullRequestImpact } from '../src/engines/impactEngine.js';
import { verifyDecisions } from '../src/engines/verificationEngine.js';

test('classifyRiskSeverity maps 0-100 scores accurately', () => {
  assert.equal(classifyRiskSeverity(0), 'Low');
  assert.equal(classifyRiskSeverity(24), 'Low');
  assert.equal(classifyRiskSeverity(25), 'Medium');
  assert.equal(classifyRiskSeverity(49), 'Medium');
  assert.equal(classifyRiskSeverity(50), 'High');
  assert.equal(classifyRiskSeverity(74), 'High');
  assert.equal(classifyRiskSeverity(75), 'Critical');
  assert.equal(classifyRiskSeverity(100), 'Critical');
});

test('empty project produces 0 risk score and no fabricated risks', () => {
  const result = calculateProjectRisks({
    projectKey: 'EMPTY',
    issues: [],
    decisions: [],
    impactReports: [],
    verifications: []
  });

  assert.equal(result.totalScore, 0);
  assert.equal(result.projectHealthScore, 100);
  assert.equal(result.overallSeverity, 'Low');
  assert.equal(result.risks.length, 0);
});

test('Payment API demo scenario yields deterministic High/Critical risk with evidence', () => {
  const demo = getDemoScenarioData(new Date('2026-12-21T00:00:00Z'));
  const decisions = extractDecisionsFromPages(demo.pages);
  const impactReports = demo.pullRequests.map((pr) =>
    analyzePullRequestImpact({ pr, issues: demo.issues, decisions })
  );
  const verifications = verifyDecisions({
    decisions,
    issues: demo.issues,
    pullRequests: demo.pullRequests,
    impactReports
  });

  const result = calculateProjectRisks({
    projectKey: 'PAY',
    issues: demo.issues,
    decisions,
    impactReports,
    verifications,
    now: new Date('2026-12-21T00:00:00Z')
  });

  assert.ok(result.totalScore >= 50, `Expected score >= 50, got ${result.totalScore}`);
  assert.ok(['High', 'Critical'].includes(result.overallSeverity));
  assert.ok(result.risks.length >= 4);
  for (const risk of result.risks) {
    assert.ok(risk.supportingEvidence.length > 0, `Risk ${risk.id} must have evidence`);
    assert.ok(risk.recommendedAction.length > 0);
  }
});

test('custom risk weights scale factor maximums', () => {
  const demo = getDemoScenarioData(new Date('2026-12-21T00:00:00Z'));
  const result = calculateProjectRisks({
    projectKey: 'PAY',
    issues: demo.issues,
    weights: { dependency: 10, deadline: 10, technicalChange: 10, requirementCoverage: 10, decisionConflict: 10 },
    now: new Date('2026-12-21T00:00:00Z')
  });
  const depFactor = result.factors.find((f) => f.key === 'dependency');
  assert.ok(depFactor.score <= 10);
});
