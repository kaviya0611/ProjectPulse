import { kvs } from '@forge/kvs';
import { DEFAULT_RISK_WEIGHTS } from '../engines/riskEngine.js';

export { DEFAULT_RISK_WEIGHTS };

const KEYS = {
  SETTINGS: 'pp:settings',
  AUDIT_LOG: 'pp:audit_log',
  PR_EVENTS: 'pp:pr_events',
  SYNC_PREFIX: 'pp:sync:',
  DEDUP_PREFIX: 'pp:dedup:'
};

export const DEFAULT_SETTINGS = {
  demoModeEnabled: false,
  selectedProjectKey: '',
  bitbucketWorkspace: '',
  bitbucketRepo: '',
  confluenceSpaceId: '',
  riskWeights: { ...DEFAULT_RISK_WEIGHTS }
};

/**
 * Safely retrieve app settings from Forge KVS.
 */
export async function getSettings() {
  try {
    const saved = await kvs.get(KEYS.SETTINGS);
    if (!saved) return { ...DEFAULT_SETTINGS, riskWeights: { ...DEFAULT_RISK_WEIGHTS } };
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      riskWeights: {
        ...DEFAULT_RISK_WEIGHTS,
        ...(saved.riskWeights || {})
      }
    };
  } catch (err) {
    console.warn('KVS getSettings fallback to defaults:', err?.message);
    return { ...DEFAULT_SETTINGS, riskWeights: { ...DEFAULT_RISK_WEIGHTS } };
  }
}

/**
 * Persist updated app settings to Forge KVS.
 */
export async function saveSettings(partial) {
  const current = await getSettings();
  const next = {
    ...current,
    ...partial,
    riskWeights: {
      ...current.riskWeights,
      ...(partial?.riskWeights || {})
    }
  };
  await kvs.set(KEYS.SETTINGS, next);
  return next;
}

/**
 * Check and mark an event key as processed to prevent duplicate trigger handling.
 * Returns true if the event is new, false if it was already processed.
 */
export async function markEventIfNew(eventKey, metadata = {}) {
  const safeKey = `${KEYS.DEDUP_PREFIX}${String(eventKey).replace(/[^a-zA-Z0-9:_-]/g, '_')}`;
  try {
    const existing = await kvs.get(safeKey);
    if (existing) {
      return false;
    }
    await kvs.set(safeKey, {
      processedAt: new Date().toISOString(),
      ...metadata
    });
    return true;
  } catch (err) {
    console.warn('KVS dedup check failed, proceeding:', err?.message);
    return true;
  }
}

/**
 * Append an entry to the ProjectPulse audit log (capped at 50 recent entries).
 */
export async function appendAuditLog(entry) {
  try {
    const existing = (await kvs.get(KEYS.AUDIT_LOG)) || [];
    const record = {
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    const updated = [record, ...existing].slice(0, 50);
    await kvs.set(KEYS.AUDIT_LOG, updated);
    return record;
  } catch (err) {
    console.warn('KVS appendAuditLog failed:', err?.message);
    return null;
  }
}

export async function getAuditLog() {
  try {
    return (await kvs.get(KEYS.AUDIT_LOG)) || [];
  } catch {
    return [];
  }
}

/**
 * Store an incoming Bitbucket PR analysis event for dashboard display.
 */
export async function savePrEvent(prAnalysis) {
  try {
    const existing = (await kvs.get(KEYS.PR_EVENTS)) || [];
    const filtered = existing.filter((item) => item.id !== prAnalysis.id);
    const updated = [prAnalysis, ...filtered].slice(0, 20);
    await kvs.set(KEYS.PR_EVENTS, updated);
    return updated;
  } catch (err) {
    console.warn('KVS savePrEvent failed:', err?.message);
    return [];
  }
}

export async function getStoredPrEvents() {
  try {
    return (await kvs.get(KEYS.PR_EVENTS)) || [];
  } catch {
    return [];
  }
}

/**
 * Cache last project analysis snapshot in Forge KVS.
 */
export async function saveProjectSnapshot(projectKey, snapshot) {
  if (!projectKey) return;
  try {
    await kvs.set(`${KEYS.SYNC_PREFIX}${projectKey}`, {
      syncedAt: new Date().toISOString(),
      ...snapshot
    });
  } catch (err) {
    console.warn('KVS saveProjectSnapshot failed:', err?.message);
  }
}

export async function getProjectSnapshot(projectKey) {
  if (!projectKey) return null;
  try {
    return await kvs.get(`${KEYS.SYNC_PREFIX}${projectKey}`);
  } catch {
    return null;
  }
}
