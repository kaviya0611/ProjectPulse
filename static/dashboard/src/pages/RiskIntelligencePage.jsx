import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function RiskIntelligencePage({ data }) {
  const { riskAnalysis } = data;
  const factors = riskAnalysis?.factors || [];
  const risks = riskAnalysis?.risks || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="kpi-grid">
        {factors.map((f) => (
          <div key={f.key} className="card">
            <div className="card-title">{f.label}</div>
            <div className="kpi-value">
              {f.score} <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>/ {f.max}</span>
            </div>
            <div className="kpi-sub">Deterministic heuristic factor</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 14px', fontSize: 15 }}>Risk Factor Distribution</h3>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={factors} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#25324b" />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111827',
                  borderColor: '#334566',
                  color: '#f1f5f9'
                }}
              />
              <Bar dataKey="score" name="Risk Score" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="max" name="Max Weight" fill="#25324b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Explainable Risk Register</h3>
        {risks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No active risks detected.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Risk &amp; Category</th>
                <th>Severity / Score</th>
                <th>Evidence &amp; Explanation</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {risks.map((risk) => (
                <tr key={risk.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{risk.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      {risk.category} · {risk.affectedProject}
                    </div>
                    <div className="pill-list" style={{ marginTop: 6 }}>
                      {(risk.relatedIssues || []).map((k) => (
                        <span key={k} className="pill">{k}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <StatusBadge value={risk.severity} />
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                      {risk.score} / {risk.maxScore} pts
                    </div>
                  </td>
                  <td style={{ maxWidth: 380 }}>
                    <div style={{ marginBottom: 6 }}>{risk.explanation}</div>
                    {(risk.supportingEvidence || []).map((ev, idx) => (
                      <div key={idx} style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        • [{ev.source}] {ev.title}
                      </div>
                    ))}
                  </td>
                  <td style={{ maxWidth: 260, color: 'var(--text-secondary)' }}>
                    {risk.recommendedAction}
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
