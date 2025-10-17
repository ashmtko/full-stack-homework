import React, { useState } from 'react';
import { useCollaborativeSession } from '../hooks/useCollaborativeSession';
import UserList from './UserList';
import SharedCounter from './SharedCounter';
import Chat from './Chat';
import ActivityFeed from './ActivityFeed';

const CollaborativeDashboard: React.FC = () => {
  const {
    users,
    messages,
    counter,
    theme,
    currentUser,
    isConnected,
    error,
    isLoading,
    isSendingMessage,
    sendMessage,
    deleteMessage,
    updateCounter,
    markTyping,
    setUserName,
    setTheme
  } = useCollaborativeSession();

  const [userNameInput, setUserNameInput] = useState('');
  const [showUserNameForm, setShowUserNameForm] = useState(false);

  const handleUserNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userNameInput.trim()) {
      setUserName(userNameInput.trim());
      setUserNameInput('');
      setShowUserNameForm(false);
    }
  };

  if (isLoading || !isConnected) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>{isLoading ? 'Loading collaborative session...' : 'Connecting to collaborative session...'}</p>
      </div>
    );
  }

  return (
    <div className={`collaborative-dashboard ${theme}`}>
      <header className="dashboard-header">
        <h1>Cross-Tab Collaboration Dashboard</h1>
        <div className="header-controls">
          <div className="theme-toggle">
            <button 
              className="theme-toggle-btn"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>
          <div className="connection-status">
            <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}></div>
            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          </div>
        </div>
      </header>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="user-info-section">
        {currentUser && (
          <div className="current-user-info">
            <span>You are: <strong>{currentUser.name}</strong></span>
            <button 
              className="change-name-btn"
              onClick={() => setShowUserNameForm(!showUserNameForm)}
            >
              Change Name
            </button>
          </div>
        )}
        
        {showUserNameForm && (
          <form className="user-name-form" onSubmit={handleUserNameSubmit}>
            <input
              type="text"
              value={userNameInput}
              onChange={(e) => setUserNameInput(e.target.value)}
              placeholder="Enter new name"
              maxLength={20}
            />
            <button type="submit">Save</button>
            <button type="button" onClick={() => setShowUserNameForm(false)}>Cancel</button>
          </form>
        )}
      </div>

      <div className="dashboard-content">
        <div className="dashboard-left">
          <UserList users={users} currentUser={currentUser} />
          <SharedCounter counter={counter} onUpdate={updateCounter} />
          <ActivityFeed 
            users={users} 
            messages={messages} 
            counter={counter} 
            currentUser={currentUser} 
          />
        </div>
        
        <div className="dashboard-right">
          <Chat
            messages={messages}
            users={users}
            currentUser={currentUser}
            onSendMessage={sendMessage}
            onDeleteMessage={deleteMessage}
            onMarkTyping={markTyping}
            isSendingMessage={isSendingMessage}
          />
        </div>
      </div>

      <div className="dashboard-footer">
        <p>
          Open multiple tabs to test real-time collaboration! 
          All changes sync instantly across tabs.
        </p>
      </div>
    </div>
  );
};

export default CollaborativeDashboard;
