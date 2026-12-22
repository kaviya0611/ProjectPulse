import { asApp, asUser, route } from '@forge/api';

const JIRA_KEY_REGEX = /\b[A-Z][A-Z0-9]+-\d+\b/g;

export function extractJiraKeysFromText(text = '') {
  const matches = String(text || '').match(JIRA_KEY_REGEX) || [];
  return [...new Set(matches)];
}

async function requestBitbucketSmart(path, useApp = true) {
  const client = useApp ? asApp() : asUser();
  try {
    const res = await client.requestBitbucket(path, {
      headers: { Accept: 'application/json' }
    });
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: res.status,
        permissionMissing: true,
        error: `Bitbucket permission denied (HTTP ${res.status}). Ensure app is installed in a Bitbucket team workspace with read:pullrequest:bitbucket and read:repository:bitbucket.`
      };
    }
    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        status: res.status,
        permissionMissing: false,
        error: `Bitbucket API error (HTTP ${res.status}): ${errText.slice(0, 300)}`
      };
    }
    const data = await res.json();
    return { ok: true, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      permissionMissing: false,
      error: err?.message || 'Bitbucket API unavailable in current installation context'
    };
  }
}

/**
 * Fetch open/recent pull requests from a configured Bitbucket workspace and repository.
 */
export async function fetchBitbucketPullRequests(workspaceSlug, repoSlug) {
  if (!workspaceSlug || !repoSlug) {
    return {
      ok: false,
      status: 0,
      pullRequests: [],
      notConfigured: true,
      error: 'Bitbucket workspace and repository are not configured in Settings.'
    };
  }

  const res = await requestBitbucketSmart(
    route`/2.0/repositories/${workspaceSlug}/${repoSlug}/pullrequests?pagelen=15`
  );

  if (!res.ok) {
    return { ...res, pullRequests: [] };
  }

  const pullRequests = await Promise.all(
    (res.data?.values || []).map(async (pr) => {
      let changedFiles = [];
      try {
        const diffRes = await requestBitbucketSmart(
          route`/2.0/repositories/${workspaceSlug}/${repoSlug}/pullrequests/${String(pr.id)}/diffstat?pagelen=30`
        );
        if (diffRes.ok) {
          changedFiles = (diffRes.data?.values || [])
            .map((entry) => entry.new?.path || entry.old?.path)
            .filter(Boolean);
        }
      } catch {
        // diffstat is optional; continue with available metadata
      }

      const combinedText = `${pr.title || ''} ${pr.description || ''} ${pr.source?.branch?.name || ''}`;
      return {
        id: `PR-${pr.id}`,
        numericId: pr.id,
        title: pr.title || '',
        description: pr.description || '',
        state: pr.state || 'OPEN',
        author: pr.author?.display_name || 'Unknown',
        sourceBranch: pr.source?.branch?.name || '',
        destinationBranch: pr.destination?.branch?.name || 'main',
        repository: `${workspaceSlug}/${repoSlug}`,
        changedFiles,
        linkedIssueKeys: extractJiraKeysFromText(combinedText),
        updatedOn: pr.updated_on || pr.created_on || new Date().toISOString(),
        url: pr.links?.html?.href || '',
        source: 'bitbucket-live'
      };
    })
  );

  return { ok: true, status: res.status, pullRequests };
}

/**
 * Normalize an incoming Bitbucket Forge trigger event payload.
 */
export function normalizeBitbucketTriggerPayload(event) {
  const pr = event?.pullrequest || event?.pullRequest || {};
  const repo = event?.repository || {};
  const title = pr.title || 'Pull Request Update';
  const description = pr.description || '';
  const sourceBranch = pr.source?.branch?.name || '';
  const destinationBranch = pr.destination?.branch?.name || 'main';
  const combined = `${title} ${description} ${sourceBranch}`;

  return {
    id: `PR-${pr.id || 'unknown'}`,
    numericId: pr.id || null,
    title,
    description,
    state: pr.state || 'OPEN',
    author: pr.author?.display_name || event?.actor?.displayName || 'Unknown',
    sourceBranch,
    destinationBranch,
    repository: repo.full_name || repo.name || 'bitbucket-repo',
    workspaceUuid: event?.workspace?.uuid || '',
    repoUuid: repo.uuid || '',
    changedFiles: [],
    linkedIssueKeys: extractJiraKeysFromText(combined),
    updatedOn: pr.updated_on || pr.created_on || new Date().toISOString(),
    url: pr.links?.html?.href || '',
    source: 'bitbucket-trigger'
  };
}
