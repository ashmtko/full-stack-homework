import React from 'react';
import { CounterState } from '../types';

interface SharedCounterProps {
  counter: CounterState;
  onUpdate: (delta: number) => void;
}

const SharedCounter: React.FC<SharedCounterProps> = ({ counter, onUpdate }) => {
  const formatTimestamp = (timestamp: number) => {
    if (timestamp === 0) return 'Never';
    
    const now = Date.now();
    const diff = now - timestamp;
    
    if (diff < 1000) return 'just now';
    if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return new Date(timestamp).toLocaleTimeString();
  };

  const handleIncrement = () => onUpdate(1);
  const handleDecrement = () => onUpdate(-1);
  const handleReset = () => onUpdate(-counter.value);

  return (
    <div className="shared-counter">
      <h3 className="counter-title">Shared Counter</h3>
      
      <div className="counter-display">
        <div className="counter-value">{counter.value}</div>
        <div className="counter-actions">
          <button 
            className="counter-btn decrement" 
            onClick={handleDecrement}
            aria-label="Decrement counter"
          >
            -
          </button>
          <button 
            className="counter-btn reset" 
            onClick={handleReset}
            aria-label="Reset counter"
          >
            Reset
          </button>
          <button 
            className="counter-btn increment" 
            onClick={handleIncrement}
            aria-label="Increment counter"
          >
            +
          </button>
        </div>
      </div>

      <div className="counter-info">
        <div className="last-updated">
          <strong>Last updated:</strong> {formatTimestamp(counter.lastUpdatedAt)}
        </div>
        {counter.lastUpdatedBy && (
          <div className="last-user">
            <strong>By:</strong> {counter.lastUpdatedBy}
          </div>
        )}
      </div>
    </div>
  );
};

export default SharedCounter;
