import { asUser } from '@forge/api';

/**
 * Query the Atlassian Teamwork Graph API using supported curated GraphQL queries.
 * Note: Never uses unsupported raw cypherQuery calls.
 */
export async function fetchTeamworkGraphContext(context = {}) {
  const accountId = context?.accountId;

  // Use a lightweight curated query when user accountId is present, or echo connectivity check.
  const userAri = accountId
    ? accountId.startsWith('ari:')
      ? accountId
      : `ari:cloud:identity::user/${accountId}`
    : null;

  const query = userAri
    ? `
      query ProjectPulseTeamworkContext($userId: ID!) {
        atlassianUserWorkQuery(userId: $userId, since: "P14D") {
          id
        }
      }
    `
    : `
      query ProjectPulseEcho {
        echo(myString: "projectpulse-twg-check")
      }
    `;

  const variables = userAri ? { userId: userAri } : undefined;

  try {
    const response = await asUser().requestTeamworkGraph(query, variables);
    const body = await response.json();

    if (body?.errors?.length) {
      const msg = body.errors.map((e) => e.message).join('; ');
      const permissionMissing =
        /permission|scope|unauthorized|forbidden|access/i.test(msg);
      return {
        ok: false,
        available: false,
        permissionMissing,
        error: msg,
        nodes: [],
        edges: []
      };
    }

    return {
      ok: true,
      available: true,
      permissionMissing: false,
      data: body?.data || null,
      nodes: [],
      edges: [],
      queryType: userAri ? 'curated:atlassianUserWorkQuery' : 'curated:echo'
    };
  } catch (err) {
    const msg = err?.message || 'Teamwork Graph API unavailable';
    return {
      ok: false,
      available: false,
      permissionMissing: /401|403|scope|permission/i.test(msg),
      error: msg,
      nodes: [],
      edges: []
    };
  }
}
