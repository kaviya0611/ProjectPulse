import React, { useCallback, useEffect, useState } from 'react';
import { apiClient } from './api/forgeClient.js';
import { Sidebar } from './components/Sidebar.jsx';
import { Header } from './components/Header.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { RiskIntelligencePage } from './pages/RiskIntelligencePage.jsx';
import { DependencyExplorerPage } from './pages/DependencyExplorerPage.jsx';
import { ChangeImpactPage } from './pages/ChangeImpactPage.jsx';
import { DecisionVerificationPage } from './pages/DecisionVerificationPage.jsx';
import { AiAssistantPage } from './pages/AiAssistantPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

export function App() {
  const [activePage, setActivePage] = useState('overview');
  const [selectedProjectKey, setSelectedProjectKey] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(
    async (projectKeyOverride) => {
      setLoading(true);
      setError('');
      try {
        const res = await apiClient.getDashboardData(
          projectKeyOverride !== undefined ? projectKeyOverride : selectedProjectKey
        );
        setData(res);
        if (res?.activeProject?.key && !projectKeyOverride) {
          setSelectedProjectKey(res.activeProject.key);
        }
      } catch (err) {
        setError(err?.message || 'Unable to load ProjectPulse data.');
      } finally {
        setLoading(false);
      }
    },
    [selectedProjectKey]
  );

  useEffect(() => {
    loadData();
  }, []);

  const handleProjectChange = async (key) => {
    setSelectedProjectKey(key);
    await loadData(key);
  };

  const renderPage = () => {
    if (!data && loading) {
      return (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Synchronizing Jira, Confluence, Bitbucket, and Teamwork Graph context...
          </p>
        </div>
      );
    }

    if (error && !data) {
      return (
        <div className="card" style={{ borderColor: 'rgba(239, 68, 68, 0.5)' }}>
          <h3 style={{ margin: '0 0 8px' }}>Unable to Connect to Forge Resolver</h3>
          <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)', fontSize: 13.5 }}>
            {error}
          </p>
          <button type="button" className="btn btn-primary" onClick={() => loadData()}>
            Retry
          </button>
        </div>
      );
    }

    const safeData = data || {};
    switch (activePage) {
      case 'overview':
        return <OverviewPage data={safeData} onNavigate={setActivePage} />;
      case 'risks':
        return <RiskIntelligencePage data={safeData} />;
      case 'dependencies':
        return <DependencyExplorerPage data={safeData} />;
      case 'impact':
        return <ChangeImpactPage data={safeData} onNavigate={setActivePage} />;
      case 'verification':
        return <DecisionVerificationPage data={safeData} onNavigate={setActivePage} />;
      case 'assistant':
        return <AiAssistantPage data={safeData} onRefresh={() => loadData()} />;
      case 'settings':
        return <SettingsPage data={safeData} onSaved={() => loadData()} />;
      default:
        return <OverviewPage data={safeData} onNavigate={setActivePage} />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        riskCount={data?.riskAnalysis?.risks?.length || 0}
      />
      <div className="main-area">
        <Header
          projects={data?.projects || []}
          activeProjectKey={data?.activeProject?.key || selectedProjectKey}
          onSelectProject={handleProjectChange}
          integrationStatus={data?.integrationStatus || {}}
          syncedAt={data?.syncedAt}
          isDemo={data?.isDemo}
          loading={loading}
          onRefresh={() => loadData()}
          alertCount={data?.riskAnalysis?.risks?.length || 0}
        />

        <main className="content-wrap">
          {data?.isDemo && (
            <div className="demo-banner">
              <span>
                <strong>DEMO DATA MODE ACTIVE:</strong> Displaying the Payment API PR-412
                demonstration scenario. No live Jira, Confluence, or Bitbucket records are being modified.
              </span>
              <button
                type="button"
                className="btn"
                onClick={() => setActivePage('settings')}
              >
                Switch to Live Mode
              </button>
            </div>
          )}

          {renderPage()}
        </main>
      </div>
    </div>
  );
}
export default App;
