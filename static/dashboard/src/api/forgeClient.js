import { invoke } from '@forge/bridge';

export async function callResolver(name, payload = {}) {
  try {
    return await invoke(name, payload);
  } catch (err) {
    throw new Error(err?.message || `Failed to invoke Forge resolver '${name}'`);
  }
}

export const apiClient = {
  getDashboardData: (projectKey) => callResolver('getDashboardData', { projectKey }),
  getSettings: () => callResolver('getSettings'),
  saveSettings: (settings) => callResolver('saveSettings', settings),
  chatWithAgent: (message, projectKey) =>
    callResolver('chatWithAgent', { message, projectKey }),
  createApprovedJiraTask: (taskPayload) =>
    callResolver('createApprovedJiraTask', taskPayload)
};
