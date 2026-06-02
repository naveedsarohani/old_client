import React from 'react';

function IssueDetailModal({ issue, onClose, onAssign, onIgnore }) {
  const handleAssign = () => {
    onAssign('assignee-id');
    onClose();
  };

  const handleIgnore = () => {
    onIgnore('User decided to ignore');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{issue.title}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <select className="form-input" style={{ width: '150px' }}>
              <option>Severity: {issue.severity}</option>
            </select>
            <select className="form-input" style={{ width: '150px' }}>
              <option>Status: {issue.status}</option>
            </select>
          </div>
          <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 16px' }}>
            Save View
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>Issue Name</div>
            <div style={{ fontSize: '14px', fontWeight: '500' }}>Detail</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>Severity</div>
            <span className={`badge badge-${issue.severity?.toLowerCase()}`}>{issue.severity}</span>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>Asset</div>
            <div style={{ fontSize: '14px' }}>{issue.asset}</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>Discovered</div>
            <div style={{ fontSize: '14px' }}>{issue.discovered}</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>SLA Due</div>
            <div style={{ fontSize: '14px' }}>{issue.slaDue}</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>Impact</div>
            <div style={{ fontSize: '14px' }}>{issue.impact}</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>CVE</div>
            <div style={{ fontSize: '14px' }}>{issue.cve || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>CVSS</div>
            <div style={{ fontSize: '14px' }}>{issue.cvss || 'N/A'}</div>
          </div>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>Description</div>
          <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
            {issue.description || 'Enable strong TLS cert-in disable weak ciphers, add HSTS, rotate secrets, rated automatically.'}
          </div>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>Evidence</div>
          <div style={{ fontSize: '14px' }}>
            {issue.evidence || 'Sample > Link'}
          </div>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>Remediation Plan</div>
          <ul style={{ marginLeft: '20px', lineHeight: '1.8' }}>
            <li>Prioritize by business impact and exploitability</li>
            <li>Apply controls: restart, attach proof of fix</li>
          </ul>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={handleIgnore} style={{ width: 'auto', padding: '10px 24px' }}>
            ❌ Create Fix
          </button>
          <button className="btn btn-primary" onClick={handleAssign} style={{ width: 'auto', padding: '10px 24px', background: '#10b981' }}>
            ✅ Create Certificate
          </button>
          <button className="btn btn-primary" onClick={onClose} style={{ width: 'auto', padding: '10px 24px', background: '#f59e0b' }}>
            🔔 Notify Risk
          </button>
        </div>
      </div>
    </div>
  );
}

export default IssueDetailModal;
