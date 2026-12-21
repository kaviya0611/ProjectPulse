import React from 'react';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function OverviewPage({ data, onNavigate }) {
  const {
    riskAnalysis,
    issues = [],
    verifications = [],
    pullRequests = [],
    integrationStatus = {},
    isDemo
  } = data;

  const openIssues = issues.filter((i) => i.statusCategory !== 'done');
  const blockedTasks = issues.filter((i) =>
    (i.issueLinks || []).some((l) => l.inwardIssue && /block/i.test(l.inward || l.type))
  );
  const highRisks = (riskAnalysis?.risks || []).filter(
    (r) => r.severity === 'Critical' || r.severity === 'High'
  );
  const unverifiedDecisions = verifications.filter((v) => v.status !== 'VERIFIED');
  const upcomingDeadlines = openIssues.filter((i) => Boolean(i.dueDate));

  if (!isDemo && issues.length === 0 && !data.activeProject) {
    return (
      <EmptyState
        title="No Jira Project Selected or Accessible"
        description="Connect a Jira project or enable the clearly labeled Payment API Demo Scenario in Settings to explore ProjectPulse AI."
        actionLabel="Open Settings"
        onAction={() => onNavigate('settings')}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="kpi-grid">
        <div className="card">
          <div className="card-title">Project Health Score</div>
          <div className="kpi-value">{riskAnalysis?.projectHealthScore ?? 100}/100</div>
          <div className="kpi-sub">
            Risk Index: {riskAnalysis?.totalScore ?? 0}/100 (
            <StatusBadge value={riskAnalysis?.overallSeverity || 'Low'} />)
          </div>
        </div>

        <div className="card">
          <div className="card-title">Open Jira Issues</div>
          <div className="kpi-value">{openIssues.length}</div>
          <div className="kpi-sub">{blockedTasks.length} blocked task(s)</div>
        </div>

        <div className="card">
          <div className="card-title">Critical &amp; High Risks</div>
          <div className="kpi-value">{highRisks.length}</div>
          <div className="kpi-sub">{riskAnalysis?.risks?.length || 0} total risk signals</div>
        </div>

        <div className="card">
          <div className="card-title">Unverified Decisions</div>
          <div className="kpi-value">{unverifiedDecisions.length}</div>
          <div className="kpi-sub">of {verifications.length} Confluence decisions</div>
        </div>

        <div className="card">
          <div className="card-title">Recent Pull Requests</div>
          <div className="kpi-value">{pullRequests.length}</div>
          <div className="kpi-sub">{upcomingDeadlines.length} tasks with due dates</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Top Prioritized Risks</h3>
            <button type="button" className="btn" onClick={() => onNavigate('risks')}>
              View All
            </button>
          </div>
          {(riskAnalysis?.risks || []).length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No risks detected for the active project.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {riskAnalysis.risks.slice(0, 4).map((risk) => (
                <div
                  key={risk.id}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: 13.5 }}>{risk.title}</strong>
                    <StatusBadge value={risk.severity} />
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {risk.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Platform Integration Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { name: 'Jira Cloud REST v3', info: integrationStatus.jira },
              { name: 'Confluence Cloud REST v2', info: integrationStatus.confluence },
              { name: 'Bitbucket Cloud / Triggers', info: integrationStatus.bitbucket },
              { name: 'Teamwork Graph API (Preview)', info: integrationStatus.teamworkGraph }
            ].map((item) => (
              <div
                key={item.name}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {item.info?.label || 'Not checked'}
                  </div>
                </div>
                <StatusBadge
                  value={item.info?.status || 'unknown'}
                  variant={
                    item.info?.status === 'connected'
                      ? 'connected'
                      : item.info?.status === 'demo'
                        ? 'demo'
                        : 'muted'
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
