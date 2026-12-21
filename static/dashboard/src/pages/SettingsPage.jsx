import React, { useState } from 'react';
import { apiClient } from '../api/forgeClient.js';

export function SettingsPage({ data, onSaved }) {
  const initial = data?.settings || {};
  const [form, setForm] = useState({
    demoModeEnabled: Boolean(initial.demoModeEnabled),
    selectedProjectKey: initial.selectedProjectKey || '',
    bitbucketWorkspace: initial.bitbucketWorkspace || '',
    bitbucketRepo: initial.bitbucketRepo || '',
    confluenceSpaceId: initial.confluenceSpaceId || '',
    riskWeights: {
      dependency: initial.riskWeights?.dependency ?? 30,
      deadline: initial.riskWeights?.deadline ?? 25,
      technicalChange: initial.riskWeights?.technicalChange ?? 20,
      requirementCoverage: initial.riskWeights?.requirementCoverage ?? 15,
      decisionConflict: initial.riskWeights?.decisionConflict ?? 10
    }
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      await apiClient.saveSettings(form);
      setFeedback('Settings saved to Forge KVS.');
      if (onSaved) await onSaved();
    } catch (err) {
      setFeedback(`Failed to save settings: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <form className="card" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 15 }}>Integration &amp; Demo Configuration</h3>

        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={form.demoModeEnabled}
            onChange={(e) => setForm({ ...form, demoModeEnabled: e.target.checked })}
          />
          <span>
            Enable <strong>DEMO DATA Mode</strong> (Payment API PR-412 end-to-end scenario)
          </span>
        </label>

        <div className="grid-2">
          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
              Bitbucket Workspace Slug
            </label>
            <input
              type="text"
              className="text-input"
              style={{ width: '100%' }}
              placeholder="e.g., acme-engineering"
              value={form.bitbucketWorkspace}
              onChange={(e) => setForm({ ...form, bitbucketWorkspace: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
              Bitbucket Repository Slug
            </label>
            <input
              type="text"
              className="text-input"
              style={{ width: '100%' }}
              placeholder="e.g., payment-service"
              value={form.bitbucketRepo}
              onChange={(e) => setForm({ ...form, bitbucketRepo: e.target.value })}
            />
          </div>
        </div>

        <div className="grid-2">
          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
              Confluence Space ID (optional filter)
            </label>
            <input
              type="text"
              className="text-input"
              style={{ width: '100%' }}
              placeholder="Leave blank to scan accessible spaces"
              value={form.confluenceSpaceId}
              onChange={(e) => setForm({ ...form, confluenceSpaceId: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
              Default Jira Project Key
            </label>
            <input
              type="text"
              className="text-input"
              style={{ width: '100%' }}
              placeholder="e.g., PAY"
              value={form.selectedProjectKey}
              onChange={(e) => setForm({ ...form, selectedProjectKey: e.target.value })}
            />
          </div>
        </div>

        <div>
          <strong style={{ fontSize: 13 }}>Configurable Risk Factor Max Weights</strong>
          <div className="kpi-grid" style={{ marginTop: 8 }}>
            {[
              ['dependency', 'Dependency'],
              ['deadline', 'Deadline'],
              ['technicalChange', 'Tech Change'],
              ['requirementCoverage', 'Req Coverage'],
              ['decisionConflict', 'Decision Conflict']
            ].map(([key, label]) => (
              <div key={key}>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                  {label}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  className="text-input"
                  style={{ width: '100%' }}
                  value={form.riskWeights[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      riskWeights: {
                        ...form.riskWeights,
                        [key]: Number(e.target.value) || 0
                      }
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
          {feedback && <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{feedback}</span>}
        </div>
      </form>

      <div className="card">
        <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Action Audit Log</h3>
        {(data?.auditLog || []).length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No audit entries recorded yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>Mode</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {data.auditLog.slice(0, 10).map((entry) => (
                <tr key={entry.id}>
                  <td style={{ fontSize: 12 }}>{new Date(entry.timestamp).toLocaleString()}</td>
                  <td>{entry.action}</td>
                  <td>{entry.mode || 'LIVE'}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {entry.issueKey ? `${entry.issueKey}: ${entry.summary}` : entry.detail || entry.prId || ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
