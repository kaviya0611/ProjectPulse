import api, { route } from '@forge/api';

/**
 * Strip Confluence storage HTML/XML into clean readable text.
 */
export function stripConfluenceHtml(html = '') {
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

async function requestConfluenceSmart(path) {
  try {
    const res = await api.asUser().requestConfluence(path, {
      headers: { Accept: 'application/json' }
    });
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: res.status,
        permissionMissing: true,
        error: `Confluence permission denied (HTTP ${res.status}). Verify Confluence read scopes.`
      };
    }
    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        status: res.status,
        permissionMissing: false,
        error: `Confluence API error (HTTP ${res.status}): ${errText.slice(0, 300)}`
      };
    }
    const data = await res.json();
    return { ok: true, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      permissionMissing: false,
      error: err?.message || 'Unknown Confluence request error'
    };
  }
}

/**
 * Fetch accessible Confluence spaces via REST API v2.
 */
export async function fetchConfluenceSpaces() {
  const result = await requestConfluenceSmart(route`/wiki/api/v2/spaces?limit=25`);
  if (!result.ok) {
    return { ...result, spaces: [] };
  }
  const spaces = (result.data?.results || []).map((s) => ({
    id: s.id,
    key: s.key,
    name: s.name,
    type: s.type,
    status: s.status
  }));
  return { ok: true, status: result.status, spaces };
}

/**
 * Fetch Confluence pages with storage body format via REST API v2.
 */
export async function fetchConfluencePages(spaceId = '', limit = 25) {
  const path = spaceId
    ? route`/wiki/api/v2/pages?space-id=${spaceId}&body-format=storage&limit=${limit}`
    : route`/wiki/api/v2/pages?body-format=storage&limit=${limit}`;

  const result = await requestConfluenceSmart(path);
  if (!result.ok) {
    return { ...result, pages: [] };
  }

  const pages = (result.data?.results || []).map((page) => {
    const rawHtml = page.body?.storage?.value || '';
    const text = stripConfluenceHtml(rawHtml);
    return {
      id: page.id,
      title: page.title || 'Untitled Page',
      spaceId: page.spaceId,
      status: page.status,
      version: page.version?.number || 1,
      updatedAt: page.version?.createdAt || page.createdAt || null,
      webUrl: page._links?.webui || '',
      excerpt: text.slice(0, 600),
      fullText: text,
      source: 'confluence-live'
    };
  });

  return { ok: true, status: result.status, pages };
}
