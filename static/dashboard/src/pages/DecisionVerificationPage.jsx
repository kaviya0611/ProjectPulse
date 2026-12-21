import React from 'react';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function DecisionVerificationPage({ data, onNavigate }) {
  const verifications = data?.verifications || [];

  if (verifications.length === 0) {
    return (
      <EmptyState
        title="No Confluence Decisions Extracted"
        description="Ensure Confluence pages containing architectural decisions or requirements are accessible, or enable Demo Mode in Settings."
        actionLabel="Open Settings"
        onAction={() => onNavigate('settings')}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {verifications.map((v) => (
        <div key={v.id} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{v.pageTitle}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                Page ID: {v.pageId} · Source: {v.source}
              </div>
            </div>
            <StatusBadge value={v.status} />
          </div>

          <p style={{ margin: '10px 0 8px', fontSize: 13, color: 'var(--text-primary)' }}>
            <strong>Decision / Requirement:</strong> {v.statement}
          </p>
          <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--text-secondary)' }}>
            {v.summary}
          </p>

          <div className="grid-2">
            <div style={{ background: 'var(--bg-elevated)', padding: 10, borderRadius: 8 }}>
              <strong style={{ fontSize: 12, color: '#86efac' }}>Supporting Evidence</strong>
              {(v.supportingEvidence || []).length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                  No supporting implementation artifacts linked.
                </div>
              ) : (
                <ul style={{ margin: '6px 0 0', paddingLeft: 16, fontSize: 12, color: 'var(--text-secondary)' }}>
                  {v.supportingEvidence.map((ev, idx) => (
                    <li key={idx}>[{ev.source}] {ev.title} — {ev.detail}</li>
                  ))}
                </ul>
              )}
            </div>

            <div style={{ background: 'var(--bg-elevated)', padding: 10, borderRadius: 8 }}>
              <strong style={{ fontSize: 12, color: '#fca5a5' }}>Conflicting Evidence &amp; Limitations</strong>
              {(v.conflictingEvidence || []).length > 0 && (
                <ul style={{ margin: '6px 0', paddingLeft: 16, fontSize: 12, color: '#fca5a5' }}>
                  {v.conflictingEvidence.map((ev, idx) => (
                    <li key={idx}>[{ev.source}] {ev.title} — {ev.detail}</li>
                  ))}
                </ul>
              )}
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                Limitation: {v.evidenceLimitations}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
