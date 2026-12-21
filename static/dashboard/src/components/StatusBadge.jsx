import React from 'react';

const VARIANT_MAP = {
  critical: 'badge-critical',
  high: 'badge-high',
  conflicting: 'badge-critical',
  medium: 'badge-medium',
  'partially verified': 'badge-medium',
  'not verified': 'badge-high',
  low: 'badge-low',
  verified: 'badge-verified',
  connected: 'badge-connected',
  demo: 'badge-demo',
  muted: 'badge-muted'
};

export function StatusBadge({ value, variant }) {
  const key = (variant || String(value || '')).toLowerCase();
  const cls = VARIANT_MAP[key] || 'badge-muted';
  return <span className={`badge ${cls}`}>{value}</span>;
}
