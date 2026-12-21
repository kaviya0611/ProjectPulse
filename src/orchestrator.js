import {
  fetchJiraProjects,
  fetchJiraProjectIssues
} from './integrations/jiraClient.js';
import {
  fetchConfluenceSpaces,
  fetchConfluencePages
} from './integrations/confluenceClient.js';
import { fetchBitbucketPullRequests } from './integrations/bitbucketClient.js';
import { fetchTeamworkGraphContext } from './integrations/teamworkGraphClient.js';
import {
  extractDecisionsFromPages,
  buildDependencyGraph
} from './engines/contextEngine.js';
import { analyzePullRequestImpact } from './engines/impactEngine.js';
import { verifyDecisions } from './engines/verificationEngine.js';
import { calculateProjectRisks } from './engines/riskEngine.js';
import {
  getSettings,
  getStoredPrEvents,
  saveProjectSnapshot,
  getAuditLog
} from './storage/pulseStore.js';
import { getDemoScenarioData } from './demo/paymentScenario.js';

/**
 * Assemble complete cross-platform ProjectPulse intelligence for a project.
 */
export async function buildProjectIntelligence({
  projectKey: requestedKey,
  context = {},
  forceDemo = false
} = {}) {
  const settings = await getSettings();
  const useDemo = Boolean(forceDemo || settings.demoModeEnabled);

  if (useDemo) {
    const demo = getDemoScenarioData();
    const activeProject = demo.projects[0];
    const decisions = extractDecisionsFromPages(demo.pages);
    const impactReports = demo.pullRequests.map((pr) =>
      analyzePullRequestImpact({
        pr,
        issues: demo.issues,
        decisions
      })
    );
    const verifications = verifyDecisions({
      decisions,
      issues: demo.issues,
      pullRequests: demo.pullRequests,
      impactReports
    });
    const dependencyGraph = buildDependencyGraph({
      projectKey: activeProject.key,
      issues: demo.issues,
      pullRequests: demo.pullRequests,
      decisions
    });
    const riskAnalysis = calculateProjectRisks({
      projectKey: activeProject.key,
      issues: demo.issues,
      decisions,
      impactReports,
      verifications,
      weights: settings.riskWeights
    });
    const auditLog = await getAuditLog();

    return {
      isDemo: true,
      syncedAt: new Date().toISOString(),
      settings,
      projects: demo.projects,
      activeProject,
      issues: demo.issues,
      pages: demo.pages,
      pullRequests: demo.pullRequests,
      decisions,
      impactReports,
      verifications,
      dependencyGraph,
      riskAnalysis,
      auditLog,
      integrationStatus: {
        jira: { status: 'demo', label: 'DEMO DATA (Payment Scenario)' },
        confluence: { status: 'demo', label: 'DEMO DATA (Payment Scenario)' },
        bitbucket: { status: 'demo', label: 'DEMO DATA (Payment Scenario)' },
        teamworkGraph: {
          status: 'demo',
          label: 'DEMO DATA (Curated Graph Simulation)'
        }
      }
    };
  }

  // Live Atlassian Integration Mode
  const [jiraProjRes, confSpacesRes, confPagesRes, twgRes, storedPrEvents, auditLog] =
    await Promise.all([
      fetchJiraProjects(),
      fetchConfluenceSpaces(),
      fetchConfluencePages(settings.confluenceSpaceId || '', 25),
      fetchTeamworkGraphContext(context),
      getStoredPrEvents(),
      getAuditLog()
    ]);

  const projects = jiraProjRes.projects || [];
  const activeProjectKey =
    requestedKey ||
    settings.selectedProjectKey ||
    context?.extension?.project?.key ||
    projects[0]?.key ||
    '';

  const activeProject =
    projects.find((p) => p.key === activeProjectKey) ||
    (activeProjectKey ? { key: activeProjectKey, name: activeProjectKey } : null);

  const jiraIssuesRes = activeProjectKey
    ? await fetchJiraProjectIssues(activeProjectKey, 50)
    : { ok: false, issues: [], error: 'No Jira project selected.' };

  const bbRes = await fetchBitbucketPullRequests(
    settings.bitbucketWorkspace,
    settings.bitbucketRepo
  );

  // Merge live Bitbucket PRs with any stored PR trigger events (deduped by id)
  const prMap = new Map();
  for (const pr of bbRes.pullRequests || []) prMap.set(pr.id, pr);
  for (const pr of storedPrEvents || []) {
    if (!prMap.has(pr.id)) prMap.set(pr.id, pr);
  }
  const pullRequests = [...prMap.values()];

  const issues = jiraIssuesRes.issues || [];
  const pages = confPagesRes.pages || [];
  const decisions = extractDecisionsFromPages(pages);
  const impactReports = pullRequests.map((pr) =>
    analyzePullRequestImpact({ pr, issues, decisions })
  );
  const verifications = verifyDecisions({
    decisions,
    issues,
    pullRequests,
    impactReports
  });
  const dependencyGraph = buildDependencyGraph({
    projectKey: activeProjectKey || 'NONE',
    issues,
    pullRequests,
    decisions
  });
  const riskAnalysis = calculateProjectRisks({
    projectKey: activeProjectKey || 'NONE',
    issues,
    decisions,
    impactReports,
    verifications,
    weights: settings.riskWeights
  });

  const integrationStatus = {
    jira: jiraProjRes.ok
      ? { status: 'connected', label: `Connected (${projects.length} projects)` }
      : {
          status: jiraProjRes.permissionMissing ? 'permission_missing' : 'error',
          label: jiraProjRes.error || 'Jira unavailable'
        },
    confluence: confPagesRes.ok
      ? {
          status: 'connected',
          label: `Connected (${pages.length} pages, ${confSpacesRes.spaces?.length || 0} spaces)`
        }
      : {
          status: confPagesRes.permissionMissing ? 'permission_missing' : 'error',
          label: confPagesRes.error || 'Confluence unavailable'
        },
    bitbucket: bbRes.ok
      ? { status: 'connected', label: `Connected (${pullRequests.length} PRs)` }
      : bbRes.notConfigured
        ? {
            status: 'not_configured',
            label:
              storedPrEvents.length > 0
                ? `Trigger-only (${storedPrEvents.length} PR events)`
                : 'Workspace/Repo not configured in Settings'
          }
        : {
            status: bbRes.permissionMissing ? 'permission_missing' : 'error',
            label: bbRes.error || 'Bitbucket unavailable'
          },
    teamworkGraph: twgRes.ok
      ? { status: 'connected', label: `Connected (${twgRes.queryType})` }
      : {
          status: twgRes.permissionMissing ? 'permission_missing' : 'unavailable',
          label: twgRes.error || 'Teamwork Graph Preview / scope required'
        }
  };

  const result = {
    isDemo: false,
    syncedAt: new Date().toISOString(),
    settings,
    projects,
    activeProject,
    issues,
    pages,
    pullRequests,
    decisions,
    impactReports,
    verifications,
    dependencyGraph,
    riskAnalysis,
    auditLog,
    integrationStatus
  };

  if (activeProjectKey) {
    await saveProjectSnapshot(activeProjectKey, {
      riskScore: riskAnalysis.totalScore,
      healthScore: riskAnalysis.projectHealthScore,
      issueCount: issues.length
    });
  }

  return result;
}
