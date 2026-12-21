import { useEffect, useState } from 'react';
import { connectionLabels, loadConnectionState } from '../services/healthApi.js';

export default function ApiConnectionStatus() {
  const [connection, setConnection] = useState({ state: 'checking', database: 'unknown' });

  useEffect(() => {
    let active = true;
    loadConnectionState().then(result => {
      if (active) setConnection(result);
    });
    return () => { active = false; };
  }, []);

  return (
    <span className={`api-connection api-connection-${connection.state}`} role="status" aria-live="polite">
      <i />
      {connectionLabels[connection.state]}
      {connection.state === 'connected' && connection.database !== 'connected' && (
        <small> · Database unavailable</small>
      )}
    </span>
  );
}
