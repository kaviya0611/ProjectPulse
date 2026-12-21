import React from 'react';
import {
  LayoutDashboard,
  ShieldAlert,
  GitFork,
  GitPullRequest,
  CheckCircle2,
  Bot,
  Settings
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'risks', label: 'Risk Intelligence', icon: ShieldAlert },
  { id: 'dependencies', label: 'Dependency Explorer', icon: GitFork },
  { id: 'impact', label: 'Change Impact', icon: GitPullRequest },
  { id: 'verification', label: 'Decision Verification', icon: CheckCircle2 },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export function Sidebar({ activePage, onNavigate, riskCount }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">PP</div>
        <div>
          <div className="brand-title">ProjectPulse AI</div>
          <div className="brand-sub">Risk &amp; Decision Intelligence</div>
        </div>
      </div>

      <nav className="nav-list" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={16} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.id === 'risks' && riskCount > 0 && (
                <span className="badge badge-high">{riskCount}</span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
