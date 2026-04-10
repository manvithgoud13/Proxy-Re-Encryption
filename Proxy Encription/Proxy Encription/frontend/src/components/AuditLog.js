import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartLine, faHistory, faInfoCircle } from '@fortawesome/free-solid-svg-icons';

function AuditLog({ logs }) {
  if (logs.length === 0) {
    return (
      <div className="empty-state">
        <h3>No audit logs yet</h3>
        <p>Activity logs will appear here</p>
      </div>
    );
  }

  return (
    <div>
      <div className="section-header">
        <FontAwesomeIcon icon={faChartLine} className="section-icon" />
        <h2>Audit Log</h2>
      </div>
      <p className="section-description">
        <FontAwesomeIcon icon={faInfoCircle} /> Complete history of all actions performed in this session
      </p>
      
      <div className="audit-log">
        {logs.map((log) => (
          <div key={log.id} className="audit-entry">
            <div className="audit-header">
              <FontAwesomeIcon icon={faHistory} className="audit-icon" />
              <h4>{log.action}</h4>
            </div>
            <p><strong>Details:</strong> {log.details}</p>
            <p><strong>Time:</strong> {new Date(log.timestamp).toLocaleString()}</p>
            {log.account && (
              <p><strong>Account:</strong> {log.account.slice(0, 10)}...{log.account.slice(-8)}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default AuditLog;
