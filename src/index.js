import ResolverPkg from '@forge/resolver';
const Resolver = ResolverPkg?.default || ResolverPkg;
import { buildProjectIntelligence } from './orchestrator.js';
import {
  getSettings,
  saveSettings,
  markEventIfNew,
  savePrEvent,
  appendAuditLog
} from './storage/pulseStore.js';
import { normalizeBitbucketTriggerPayload } from './integrations/bitbucketClient.js';
import {
  handleGetProjectHealth,
  handleGetProjectRisks,
  handleGetDependencyAnalysis,
  handleAnalyzeChangeImpact,
  handleGetDecisionVerification,
  handleCreateJiraRiskTask,
  handleDashboardAgentChat
} from './rovo/agentHandlers.js';

const resolver = new Resolver();

resolver.define('getDashboardData', async ({ payload, context }) => {
  return buildProjectIntelligence({
    projectKey: payload?.projectKey,
    context
  });
});

resolver.define('getSettings', async () => {
  return getSettings();
});

resolver.define('saveSettings', async ({ payload }) => {
  const updated = await saveSettings(payload || {});
  await appendAuditLog({
    action: 'UPDATE_SETTINGS',
    mode: updated.demoModeEnabled ? 'DEMO DATA' : 'LIVE',
    detail: `Project=${updated.selectedProjectKey || 'auto'}, DemoMode=${updated.demoModeEnabled}`
  });
  return updated;
});

resolver.define('chatWithAgent', async ({ payload, context }) => {
  return handleDashboardAgentChat(payload || {}, context);
});

resolver.define('createApprovedJiraTask', async ({ payload, context }) => {
  return handleCreateJiraRiskTask(
    {
      ...payload,
      confirmed: payload?.confirmed === true
    },
    context
  );
});

export const resolverHandler = resolver.getDefinitions();

/**
 * Bitbucket PR trigger handler (avi:bitbucket:created:pullrequest / updated).
 */
export async function bitbucketPrTrigger(event) {
  const pr = normalizeBitbucketTriggerPayload(event);
  const dedupKey = `bb:${pr.id}:${pr.updatedOn}`;
  const isNew = await markEventIfNew(dedupKey, {
    eventType: event?.eventType,
    prId: pr.id
  });

  if (!isNew) {
    return { skipped: true, reason: 'Duplicate PR event already processed' };
  }

  await savePrEvent(pr);
  await appendAuditLog({
    action: 'BITBUCKET_PR_TRIGGER',
    mode: 'LIVE',
    prId: pr.id,
    repository: pr.repository,
    linkedIssueKeys: pr.linkedIssueKeys
  });

  return { processed: true, prId: pr.id };
}

// Rovo Agent Action Handlers
export async function actionGetProjectHealth(payload, context) {
  return handleGetProjectHealth(payload, context);
}

export async function actionGetProjectRisks(payload, context) {
  return handleGetProjectRisks(payload, context);
}

export async function actionGetDependencyAnalysis(payload, context) {
  return handleGetDependencyAnalysis(payload, context);
}

export async function actionAnalyzeChangeImpact(payload, context) {
  return handleAnalyzeChangeImpact(payload, context);
}

export async function actionGetDecisionVerification(payload, context) {
  return handleGetDecisionVerification(payload, context);
}

export async function actionCreateJiraRiskTask(payload, context) {
  return handleCreateJiraRiskTask(payload, context);
}
