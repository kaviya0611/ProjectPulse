import test from 'node:test';
import assert from 'node:assert/strict';
import { getDemoScenarioData } from '../src/demo/paymentScenario.js';
import { extractDecisionsFromPages } from '../src/engines/contextEngine.js';
import { analyzePullRequestImpact } from '../src/engines/impactEngine.js';
import { verifyDecisions } from '../src/engines/verificationEngine.js';

test('verifies Confluence decisions into VERIFIED, CONFLICTING, and NOT VERIFIED', () => {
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

  const adr14 = verifications.find((v) => v.pageId === 'demo-conf-1');
  const sec09 = verifications.find((v) => v.pageId === 'demo-conf-2');
  const req22 = verifications.find((v) => v.pageId === 'demo-conf-3');

  assert.equal(adr14.status, 'CONFLICTING');
  assert.equal(sec09.status, 'VERIFIED');
  assert.equal(req22.status, 'NOT VERIFIED');
  assert.ok(sec09.evidenceLimitations.length > 0);
});
