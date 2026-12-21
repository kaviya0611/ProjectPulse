import React from 'react';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function ChangeImpactPage({ data, onNavigate }) {
  const reports = data?.impactReports || [];

  if (reports.length === 0) {
    return (
      <EmptyState
        title="No Bitbucket Pull Request Impacts Analyzed"
        description="Configure your Bitbucket workspace & repository in Settings, wait for a PR trigger, or enable Demo Mode to inspect the Payment API PR scenario."
        actionLabel="Configure in Settings"
        onAction={() => onNavigate('settings')}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {reports.map((rep) => (
        <div key={rep.pullRequestId} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {rep.pullRequestId}: {rep.title}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                {rep.repository} · Author: {rep.author} · State: {rep.state}
              </div>
            </div>
            <StatusBadge
              value={rep.potentialRisks?.[0]?.level || 'Low'}
              variant={rep.potentialRisks?.[0]?.level || 'low'}
            />
          </div>

          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '12px 0' }}>
            {rep.changeSummary}
          </p>

          <div className="grid-2" style={{ marginTop: 12 }}>
            <div style={{ background: 'var(--bg-elevated)', padding: 12, borderRadius: 8 }}>
              <strong style={{ fontSize: 12.5, color: '#93c5fd' }}>DETECTED FACTS</strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {(rep.detectedFacts || []).map((f, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>{f}</li>
                ))}
              </ul>
            </div>

            <div style={{ background: 'var(--bg-elevated)', padding: 12, borderRadius: 8 }}>
              <strong style={{ fontSize: 12.5, color: '#fdba74' }}>INFERRED IMPACTS</strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {(rep.inferredImpacts || []).length === 0 ? (
                  <li>No downstream impacts inferred.</li>
                ) : (
                  rep.inferredImpacts.map((imp, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{imp}</li>
                  ))
                )}
              </ul>
            </div>
          </div>

          <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12.5 }}>
            <div>
              <strong>Affected Issues:</strong>{' '}
              {(rep.affectedIssues || []).map((i) => i.key).join(', ') || 'None'}
            </div>
            <div>
              <strong>Related Requirements:</strong>{' '}
              {(rep.relatedRequirements || []).map((r) => r.pageTitle).join('; ') || 'None'}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
