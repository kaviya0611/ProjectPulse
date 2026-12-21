import React, { useMemo, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap } from 'reactflow';
import 'reactflow/dist/style.css';
import { StatusBadge } from '../components/StatusBadge.jsx';

const TYPE_COLORS = {
  project: '#3b82f6',
  issue: '#6366f1',
  pullRequest: '#10b981',
  decision: '#8b5cf6'
};

export function DependencyExplorerPage({ data }) {
  const graph = data?.dependencyGraph || { nodes: [], edges: [] };
  const [selectedNode, setSelectedNode] = useState(null);

  const { flowNodes, flowEdges } = useMemo(() => {
    const columns = { project: 0, decision: 1, issue: 2, pullRequest: 3 };
    const counts = { 0: 0, 1: 0, 2: 0, 3: 0 };

    const nodes = graph.nodes.map((n) => {
      const col = columns[n.type] ?? 2;
      const row = counts[col]++;
      const borderColor = n.isBlocked
        ? '#ef4444'
        : n.isBlocking
          ? '#f97316'
          : TYPE_COLORS[n.type] || '#334566';

      return {
        id: n.id,
        position: { x: col * 270 + 30, y: row * 120 + 30 },
        data: {
          label: `${n.label}\n${(n.subtitle || '').slice(0, 42)}`,
          raw: n
        },
        style: {
          background: '#172033',
          color: '#f1f5f9',
          border: `2px solid ${borderColor}`,
          borderRadius: 10,
          padding: '10px 12px',
          fontSize: 12,
          width: 210,
          whiteSpace: 'pre-line'
        }
      };
    });

    const edges = graph.edges.map((e) => {
      const isBlocking = /block/i.test(e.relation);
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.relation,
        animated: isBlocking,
        style: { stroke: isBlocking ? '#ef4444' : '#475569', strokeWidth: isBlocking ? 2 : 1.2 },
        labelStyle: { fill: '#94a3b8', fontSize: 10 }
      };
    });

    return { flowNodes: nodes, flowEdges: edges };
  }, [graph]);

  return (
    <div className="grid-2" style={{ gridTemplateColumns: '2.2fr 1fr' }}>
      <div className="card" style={{ padding: 0, overflow: 'hidden', height: 560 }}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          onNodeClick={(_, node) => setSelectedNode(node.data?.raw || null)}
          fitView
        >
          <Background color="#25324b" gap={18} />
          <Controls />
          <MiniMap nodeColor="#3b82f6" maskColor="rgba(11, 16, 27, 0.7)" />
        </ReactFlow>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Node Inspector</h3>
        {!selectedNode ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Click any Project, Jira Task, Pull Request, or Confluence Decision node in the graph to inspect its details and relationships.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>{selectedNode.label}</strong>
              <StatusBadge value={selectedNode.type} variant="violet" />
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {selectedNode.subtitle}
            </div>
            <div style={{ fontSize: 12.5 }}>
              <strong>Status:</strong> {selectedNode.status || 'N/A'}
            </div>
            {selectedNode.priority && (
              <div style={{ fontSize: 12.5 }}>
                <strong>Priority:</strong> {selectedNode.priority}
              </div>
            )}
            {selectedNode.isBlocked && (
              <StatusBadge value="Blocked by upstream issue" variant="critical" />
            )}
            {selectedNode.isBlocking && (
              <StatusBadge value="Blocking downstream tasks" variant="high" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
