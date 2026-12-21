import React, { useState } from 'react';
import { Send, CheckCircle, AlertTriangle } from 'lucide-react';
import { apiClient } from '../api/forgeClient.js';
import { StatusBadge } from '../components/StatusBadge.jsx';

const STARTERS = [
  'Why is my project at risk?',
  'Which tasks may be affected by the latest pull request?',
  'Which decisions have not been verified?',
  'What are the critical blockers?'
];

export function AiAssistantPage({ data, onRefresh }) {
  const activeKey = data?.activeProject?.key || '';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am **ProjectPulse Agent**. Ask me about project risks, Bitbucket PR impacts, blockers, or Confluence decision verification. I will always cite evidence and request your explicit confirmation before creating any Jira task.'
    }
  ]);
  const [actionStatus, setActionStatus] = useState(null);

  const sendQuery = async (promptText) => {
    const q = (promptText || input).trim();
    if (!q || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const res = await apiClient.chatWithAgent(q, activeKey);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          riskSeverity: res.riskSeverity,
          sources: res.sources || [],
          proposedJiraTask: res.proposedJiraTask || null
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error querying ProjectPulse Agent: ${err.message}` }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const approveAndCreate = async (task) => {
    setLoading(true);
    try {
      const res = await apiClient.createApprovedJiraTask({
        ...task,
        confirmed: true
      });
      setActionStatus(res);
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionStatus({ created: false, message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              className="btn"
              onClick={() => sendQuery(s)}
              disabled={loading}
            >
              {s}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            maxHeight: 440,
            overflowY: 'auto',
            paddingRight: 4
          }}
        >
          {messages.map((m, idx) => (
            <div
              key={idx}
              style={{
                padding: 14,
                borderRadius: 10,
                background: m.role === 'user' ? 'rgba(59, 130, 246, 0.14)' : 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <strong style={{ fontSize: 12.5 }}>
                  {m.role === 'user' ? 'You' : 'ProjectPulse Agent (Rovo)'}
                </strong>
                {m.riskSeverity && <StatusBadge value={m.riskSeverity} />}
              </div>

              <div style={{ whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.55 }}>
                {m.text}
              </div>

              {m.sources?.length > 0 && (
                <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                  <strong>Sources:</strong>{' '}
                  {m.sources.map((s, i) => `[${s.source}] ${s.id}`).join(' · ')}
                </div>
              )}

              {m.proposedJiraTask && (
                <div
                  style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 8,
                    background: 'var(--bg-surface)',
                    border: '1px solid rgba(234, 179, 8, 0.4)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <AlertTriangle size={14} color="#fde047" />
                    <strong style={{ fontSize: 13 }}>Recommended Jira Action (Requires Approval)</strong>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
                    <strong>Project:</strong> {m.proposedJiraTask.projectKey} ·{' '}
                    <strong>Priority:</strong> {m.proposedJiraTask.priority}
                    <br />
                    <strong>Summary:</strong> {m.proposedJiraTask.summary}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={loading}
                    onClick={() => approveAndCreate(m.proposedJiraTask)}
                  >
                    <CheckCircle size={14} />
                    Approve &amp; Create Jira Task
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {actionStatus && (
          <div
            style={{
              marginTop: 12,
              padding: 10,
              borderRadius: 8,
              background: actionStatus.created ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)',
              border: '1px solid var(--border-subtle)',
              fontSize: 13
            }}
          >
            {actionStatus.message}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery();
          }}
          style={{ display: 'flex', gap: 10, marginTop: 14 }}
        >
          <input
            type="text"
            className="text-input"
            style={{ flex: 1 }}
            placeholder="Ask ProjectPulse Agent about risks, PR impacts, or decisions..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Send size={14} />
            {loading ? 'Analyzing...' : 'Ask Agent'}
          </button>
        </form>
      </div>
    </div>
  );
}
