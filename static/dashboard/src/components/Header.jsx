import React from 'react';
import { RefreshCw, Bell, User } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';

export function Header({
  projects = [],
  activeProjectKey = '',
  onSelectProject,
  integrationStatus = {},
  syncedAt,
  isDemo,
  loading,
  onRefresh,
  alertCount = 0
}) {
  const jiraStatus = integrationStatus.jira?.status || 'unknown';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <label htmlFor="project-select" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Project
        </label>
        <select
          id="project-select"
          className="select-input"
          value={activeProjectKey}
          onChange={(e) => onSelectProject(e.target.value)}
        >
          {projects.length === 0 ? (
            <option value="">No projects available</option>
          ) : (
            projects.map((p) => (
              <option key={p.key} value={p.key}>
                {p.key} — {p.name}
              </option>
            ))
          )}
        </select>

        <StatusBadge
          value={
            isDemo
              ? 'DEMO DATA'
              : jiraStatus === 'connected'
                ? 'Atlassian Connected'
                : 'Check Permissions'
          }
          variant={isDemo ? 'demo' : jiraStatus === 'connected' ? 'connected' : 'high'}
        />
      </div>

      <div className="topbar-right">
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {syncedAt ? `Synced ${new Date(syncedAt).toLocaleTimeString()}` : 'Not synced'}
        </span>

        <button
          type="button"
          className="btn"
          onClick={onRefresh}
          disabled={loading}
          title="Synchronize Atlassian Context"
        >
          <RefreshCw size={14} />
          {loading ? 'Syncing...' : 'Sync'}
        </button>

        <div
          className="btn"
          style={{ cursor: 'default' }}
          title={`${alertCount} active risk alerts`}
        >
          <Bell size={14} />
          <span>{alertCount}</span>
        </div>

        <div className="btn" style={{ cursor: 'default' }} title="Atlassian User Context">
          <User size={14} />
        </div>
      </div>
    </header>
  );
}
