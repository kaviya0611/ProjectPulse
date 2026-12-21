import React from 'react';

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div
      className="card"
      style={{
        textAlign: 'center',
        padding: '40px 24px',
        borderStyle: 'dashed'
      }}
    >
      <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>{title}</h3>
      <p style={{ margin: '0 auto 18px', maxWidth: 520, color: 'var(--text-secondary)', fontSize: 13.5 }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
